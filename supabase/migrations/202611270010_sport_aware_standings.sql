-- Apply the tournament's selected tiebreak order consistently for live
-- finishes, corrections and a full standings rebuild. Football earns 3/1/0;
-- basketball and baseball rank by wins before their selected tiebreakers.
create or replace function copa_recompute_standings_ranks(
  target_tournament_id uuid,
  target_category_id uuid,
  target_group_key text
)
returns void language plpgsql security definer set search_path = public as $$
declare
  tournament_sport copa_sport;
  tournament_rules jsonb;
  tie_order text[];
begin
  select t.sport, t.rules into tournament_sport, tournament_rules
    from copa_tournaments t where t.id = target_tournament_id;
  if tournament_sport is null then return; end if;

  select array_agg(selected.value order by selected.ordinality)
    into tie_order
    from (
      select distinct on (rule.value) rule.value, rule.ordinality
      from jsonb_array_elements_text(coalesce(tournament_rules #> '{advanced,tie_breakers}', '[]'::jsonb)) with ordinality as rule(value, ordinality)
      where rule.value in ('head_to_head', 'difference', 'scored', 'fair_play')
      order by rule.value, rule.ordinality
    ) selected;
  if coalesce(cardinality(tie_order), 0) = 0 then
    tie_order := array['head_to_head', 'difference', 'scored'];
  end if;

  with scoped_matches as (
    select m.id, m.home_entry_id, m.away_entry_id,
      coalesce(nullif(m.sport_state->>'group_key', ''), 'overall') as group_key,
      coalesce((m.score->>'home')::integer, (m.score->>'home_score')::integer, 0) as home_score,
      coalesce((m.score->>'away')::integer, (m.score->>'away_score')::integer, 0) as away_score
    from copa_matches m
    left join copa_stages st on st.id = m.stage_id
    where m.tournament_id = target_tournament_id and m.category_id = target_category_id
      and m.status = 'finished' and st.stage_type is distinct from 'knockout'
  ), fair_play as (
    select case when e.payload->>'side' = 'home' then m.home_entry_id else m.away_entry_id end as entry_id,
      coalesce(sum(case e.event_type when 'yellow_card' then 1 when 'red_card' then 3 else 0 end), 0)::integer as penalty
    from scoped_matches m join copa_match_events e on e.match_id = m.id
    where m.group_key = target_group_key and e.event_type in ('yellow_card', 'red_card')
      and e.payload->>'side' in ('home', 'away') and copa_match_event_is_current(e.id)
    group by 1
  ), metrics as (
    select s.id, s.entry_id, s.wins, s.draws,
      coalesce(nullif(s.sport_totals->>'difference', '')::integer, 0) as difference,
      coalesce(nullif(s.sport_totals->>'scored', '')::integer, 0) as scored,
      case when tournament_sport = 'football' then s.wins * 3 + s.draws else s.wins end as league_points,
      coalesce(fp.penalty, 0) as fair_play,
      coalesce((
        select sum(case
          when m.home_entry_id = s.entry_id then
            case when m.home_score > m.away_score then case when tournament_sport = 'football' then 3 else 1 end
              when m.home_score = m.away_score and tournament_sport = 'football' then 1 else 0 end
          else
            case when m.away_score > m.home_score then case when tournament_sport = 'football' then 3 else 1 end
              when m.home_score = m.away_score and tournament_sport = 'football' then 1 else 0 end
          end)
        from scoped_matches m
        where m.group_key = target_group_key and (m.home_entry_id = s.entry_id or m.away_entry_id = s.entry_id)
          and exists (select 1 from copa_team_standings opponent
            where opponent.tournament_id = target_tournament_id and opponent.category_id = target_category_id
              and opponent.group_key = target_group_key
              and opponent.entry_id = case when m.home_entry_id = s.entry_id then m.away_entry_id else m.home_entry_id end
              and (case when tournament_sport = 'football' then opponent.wins * 3 + opponent.draws else opponent.wins end)
                = (case when tournament_sport = 'football' then s.wins * 3 + s.draws else s.wins end))
      ), 0)::integer as head_to_head
    from copa_team_standings s
    left join fair_play fp on fp.entry_id = s.entry_id
    where s.tournament_id = target_tournament_id and s.category_id = target_category_id and s.group_key = target_group_key
  ), ranked as (
    select id, row_number() over (order by league_points desc,
      case tie_order[1] when 'head_to_head' then head_to_head when 'difference' then difference when 'scored' then scored when 'fair_play' then -fair_play end desc nulls last,
      case tie_order[2] when 'head_to_head' then head_to_head when 'difference' then difference when 'scored' then scored when 'fair_play' then -fair_play end desc nulls last,
      case tie_order[3] when 'head_to_head' then head_to_head when 'difference' then difference when 'scored' then scored when 'fair_play' then -fair_play end desc nulls last,
      case tie_order[4] when 'head_to_head' then head_to_head when 'difference' then difference when 'scored' then scored when 'fair_play' then -fair_play end desc nulls last,
      entry_id) as new_rank,
      jsonb_build_object('league_points', league_points, 'head_to_head', head_to_head,
        'difference', difference, 'scored', scored, 'fair_play_penalty', fair_play) as computed_tiebreak_values
    from metrics
  )
  update copa_team_standings s set rank = ranked.new_rank, tiebreak_values = ranked.computed_tiebreak_values
    from ranked where s.id = ranked.id
      and (s.rank is distinct from ranked.new_rank or s.tiebreak_values is distinct from ranked.computed_tiebreak_values);
end;
$$;
revoke all on function copa_recompute_standings_ranks(uuid, uuid, text) from public;

create or replace function copa_refresh_standings_rank_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform copa_recompute_standings_ranks(new.tournament_id, new.category_id, new.group_key);
  return new;
end;
$$;
revoke all on function copa_refresh_standings_rank_trigger() from public;
drop trigger if exists copa_sport_aware_standings_rank on copa_team_standings;
create trigger copa_sport_aware_standings_rank
after insert or update of rank, wins, draws, losses, sport_totals on copa_team_standings
for each row execute function copa_refresh_standings_rank_trigger();

do $$
declare standings_group record;
begin
  for standings_group in
    select distinct tournament_id, category_id, group_key from copa_team_standings
  loop
    perform copa_recompute_standings_ranks(standings_group.tournament_id, standings_group.category_id, standings_group.group_key);
  end loop;
end;
$$;
