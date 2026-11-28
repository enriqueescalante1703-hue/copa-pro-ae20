create table copa_match_event_corrections (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references copa_matches(id) on delete cascade,
  original_event_id uuid not null references copa_match_events(id) on delete restrict,
  replacement_event_id uuid references copa_match_events(id) on delete set null,
  correction_reason text not null check (length(btrim(correction_reason)) between 1 and 500),
  corrected_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (original_event_id)
);
create index copa_match_event_corrections_by_match on copa_match_event_corrections(match_id, created_at desc);

-- Event and revision ledgers are immutable: referenced matches, players and entries
-- cannot be hard-deleted, and account deletion must not rewrite historical actor IDs.
alter table copa_match_events drop constraint copa_match_events_match_id_fkey;
alter table copa_match_events add constraint copa_match_events_match_id_fkey
  foreign key (match_id) references copa_matches(id) on delete restrict;
alter table copa_match_events drop constraint copa_match_events_roster_player_id_fkey;
alter table copa_match_events add constraint copa_match_events_roster_player_id_fkey
  foreign key (roster_player_id) references copa_roster_players(id) on delete restrict;
alter table copa_match_events drop constraint copa_match_events_recorded_by_fkey;

alter table copa_match_event_corrections drop constraint copa_match_event_corrections_match_id_fkey;
alter table copa_match_event_corrections add constraint copa_match_event_corrections_match_id_fkey
  foreign key (match_id) references copa_matches(id) on delete restrict;
alter table copa_match_event_corrections drop constraint copa_match_event_corrections_replacement_event_id_fkey;
alter table copa_match_event_corrections add constraint copa_match_event_corrections_replacement_event_id_fkey
  foreign key (replacement_event_id) references copa_match_events(id) on delete restrict;
alter table copa_match_event_corrections drop constraint copa_match_event_corrections_corrected_by_fkey;

alter table copa_match_event_corrections enable row level security;
create policy "organizer reads match event corrections" on copa_match_event_corrections
  for select using (exists (
    select 1 from copa_matches m where m.id = match_id and copa_is_organizer(m.tournament_id)
  ));

create or replace function copa_match_event_is_current(target_event_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from copa_match_event_corrections c where c.original_event_id = target_event_id
  );
$$;
revoke all on function copa_match_event_is_current(uuid) from public;
grant execute on function copa_match_event_is_current(uuid) to anon, authenticated;

drop policy if exists "public match events read" on copa_match_events;
drop policy if exists "organizer records match events" on copa_match_events;
drop policy if exists "organizer corrects match events" on copa_match_events;
create policy "public match events read" on copa_match_events for select using (
  (exists (select 1 from copa_matches m join copa_tournaments t on t.id = m.tournament_id
    where m.id = match_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public)
    and copa_match_event_is_current(copa_match_events.id))
  or exists (select 1 from copa_matches m where m.id = match_id and copa_is_organizer(m.tournament_id))
);

create or replace function copa_rebuild_team_standings(target_tournament_id uuid, target_category_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  rebuilt_count integer;
begin
  if not copa_is_organizer(target_tournament_id) then raise exception 'Tournament not found'; end if;
  delete from copa_team_standings where tournament_id = target_tournament_id and category_id = target_category_id;
  with completed as (
    select m.tournament_id, m.category_id,
      coalesce(nullif(m.sport_state->>'group_key', ''), 'overall') as group_key,
      m.home_entry_id, m.away_entry_id,
      coalesce((m.score->>'home')::integer, (m.score->>'home_score')::integer, 0) as home_score,
      coalesce((m.score->>'away')::integer, (m.score->>'away_score')::integer, 0) as away_score
    from copa_matches m left join copa_stages s on s.id = m.stage_id
    where m.tournament_id = target_tournament_id and m.category_id = target_category_id
      and m.status = 'finished' and m.home_entry_id is not null and m.away_entry_id is not null
      and s.stage_type is distinct from 'knockout'
  ), side_rows as (
    select tournament_id, category_id, group_key, home_entry_id as entry_id,
      case when home_score > away_score then 1 else 0 end as wins,
      case when home_score = away_score then 1 else 0 end as draws,
      case when home_score < away_score then 1 else 0 end as losses,
      home_score as scored, away_score as conceded
    from completed
    union all
    select tournament_id, category_id, group_key, away_entry_id,
      case when away_score > home_score then 1 else 0 end,
      case when away_score = home_score then 1 else 0 end,
      case when away_score < home_score then 1 else 0 end,
      away_score, home_score
    from completed
  ), aggregate_rows as (
    select tournament_id, category_id, group_key, entry_id, count(*)::integer as played,
      sum(wins)::integer as wins, sum(draws)::integer as draws, sum(losses)::integer as losses,
      sum(scored)::integer as scored, sum(conceded)::integer as conceded
    from side_rows group by tournament_id, category_id, group_key, entry_id
  ), ranked as (
    select *, row_number() over (partition by category_id, group_key
      order by wins desc, draws desc, scored - conceded desc, scored desc, entry_id) as rank
    from aggregate_rows
  )
  insert into copa_team_standings (tournament_id, category_id, entry_id, group_key, rank, played, wins, draws, losses, sport_totals)
  select tournament_id, category_id, entry_id, group_key, rank, played, wins, draws, losses,
    jsonb_build_object('scored', scored, 'conceded', conceded, 'difference', scored - conceded)
  from ranked;
  get diagnostics rebuilt_count = row_count;
  return rebuilt_count;
end;
$$;
revoke all on function copa_rebuild_team_standings(uuid, uuid) from public;
grant execute on function copa_rebuild_team_standings(uuid, uuid) to authenticated;

drop function if exists copa_record_match_event(uuid, text, text, uuid, jsonb);
create or replace function copa_record_match_event_internal(
  target_match_id uuid,
  target_event_type text,
  target_side text,
  target_player_id uuid default null,
  event_data jsonb default '{}'::jsonb,
  allow_historical boolean default false
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  match_row record;
  points_delta integer := 0;
  stat_key text;
  stat_delta integer := 1;
  next_score jsonb;
  event_id uuid;
  score_side text;
  new_player_match boolean := false;
  period_value text;
  clock_value integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select m.id, m.tournament_id, m.category_id, m.home_entry_id, m.away_entry_id, m.status, m.score, t.sport
    into match_row from copa_matches m join copa_tournaments t on t.id = m.tournament_id
    where m.id = target_match_id for update of m;
  if match_row.id is null or not copa_is_organizer(match_row.tournament_id) then raise exception 'Match not found'; end if;
  if match_row.status <> 'live' and not (allow_historical and match_row.status in ('paused', 'finished')) then raise exception 'Match is not accepting events'; end if;
  if target_side is null or target_side not in ('home', 'away') then raise exception 'Select a team'; end if;

  if match_row.sport = 'football' then
    if target_event_type not in ('goal', 'penalty_goal', 'own_goal', 'yellow_card', 'red_card', 'assist', 'save', 'shot', 'foul', 'substitution') then raise exception 'Unsupported football event'; end if;
    if target_event_type in ('goal', 'penalty_goal') then points_delta := 1; stat_key := 'goals';
    elsif target_event_type = 'own_goal' then points_delta := 1; stat_key := 'own_goals';
    elsif target_event_type = 'yellow_card' then stat_key := 'yellow_cards';
    elsif target_event_type = 'red_card' then stat_key := 'red_cards';
    else stat_key := target_event_type; end if;
  elsif match_row.sport = 'basketball' then
    if target_event_type not in ('score_1', 'score_2', 'score_3', 'rebound', 'assist', 'steal', 'block', 'turnover', 'foul', 'timeout') then raise exception 'Unsupported basketball event'; end if;
    if target_event_type = 'score_1' then points_delta := 1; stat_key := 'points';
    elsif target_event_type = 'score_2' then points_delta := 2; stat_key := 'points';
    elsif target_event_type = 'score_3' then points_delta := 3; stat_key := 'points';
    else stat_key := target_event_type; end if;
    stat_delta := case target_event_type when 'score_2' then 2 when 'score_3' then 3 else 1 end;
  else
    if target_event_type not in ('run', 'home_run', 'hit', 'rbi', 'walk', 'strikeout', 'error', 'stolen_base', 'inning_end') then raise exception 'Unsupported baseball event'; end if;
    if target_event_type = 'run' then points_delta := 1; stat_key := 'runs';
    elsif target_event_type = 'home_run' then
      if coalesce(event_data->>'runs_scored', '1') !~ '^[1-4]$' then raise exception 'A home run must score between one and four runs'; end if;
      points_delta := coalesce(event_data->>'runs_scored', '1')::integer;
      stat_key := 'home_runs';
    else stat_key := target_event_type; end if;
    if target_event_type = 'inning_end' and target_player_id is not null then raise exception 'An inning marker cannot be assigned to a player'; end if;
  end if;

  if target_player_id is not null and not exists (
    select 1 from copa_roster_players rp join copa_roster_versions rv on rv.id = rp.roster_version_id
    join copa_entries e on e.id = rv.entry_id
    where rp.id = target_player_id and rv.status in ('approved', 'locked')
      and e.id = case when target_side = 'home' then match_row.home_entry_id else match_row.away_entry_id end
  ) then raise exception 'Player is not on this match roster'; end if;

  next_score := coalesce(match_row.score, '{}'::jsonb);
  score_side := case when target_event_type = 'own_goal' then case when target_side = 'home' then 'away' else 'home' end else target_side end;
  if points_delta > 0 then
    next_score := jsonb_set(next_score, array[score_side], to_jsonb(coalesce((next_score->>score_side)::integer, 0) + points_delta), true);
  end if;
  period_value := nullif(event_data->>'period_label', '');
  clock_value := case when coalesce(event_data->>'game_clock_seconds', '') ~ '^\d+$' then (event_data->>'game_clock_seconds')::integer else null end;

  if target_player_id is not null then
    new_player_match := not exists (
      select 1 from copa_match_events e where e.match_id = target_match_id
        and e.roster_player_id = target_player_id and copa_match_event_is_current(e.id)
    );
  end if;
  insert into copa_match_events (match_id, roster_player_id, event_type, period_label, game_clock_seconds, payload, recorded_by)
  values (target_match_id, target_player_id, target_event_type, period_value, clock_value,
    coalesce(event_data, '{}'::jsonb) || jsonb_build_object('side', target_side), auth.uid())
  returning id into event_id;
  update copa_matches set score = next_score, updated_at = now() where id = target_match_id;

  if target_player_id is not null then
    insert into copa_player_statistics (tournament_id, category_id, entry_id, roster_player_id, sport, stats, matches_counted, events_counted)
    select match_row.tournament_id, match_row.category_id, e.id, target_player_id, match_row.sport,
      jsonb_build_object(stat_key, stat_delta), case when new_player_match then 1 else 0 end, 1
    from copa_roster_players rp join copa_roster_versions rv on rv.id = rp.roster_version_id
    join copa_entries e on e.id = rv.entry_id where rp.id = target_player_id
    on conflict (roster_player_id) do update set
      stats = copa_player_statistics.stats || jsonb_build_object(stat_key, coalesce((copa_player_statistics.stats->>stat_key)::integer, 0) + stat_delta),
      matches_counted = copa_player_statistics.matches_counted + case when new_player_match then 1 else 0 end,
      events_counted = copa_player_statistics.events_counted + 1,
      updated_at = now();
    if match_row.sport = 'baseball' and target_event_type = 'home_run' then
      update copa_player_statistics set stats = stats || jsonb_build_object('runs', coalesce((stats->>'runs')::integer, 0) + 1), updated_at = now()
        where roster_player_id = target_player_id and tournament_id = match_row.tournament_id;
    end if;
  end if;
  return jsonb_build_object('event_id', event_id, 'score', next_score);
end;
$$;
revoke all on function copa_record_match_event_internal(uuid, text, text, uuid, jsonb, boolean) from public;
create or replace function copa_record_match_event(
  target_match_id uuid,
  target_event_type text,
  target_side text,
  target_player_id uuid default null,
  event_data jsonb default '{}'::jsonb
) returns jsonb language sql security definer set search_path = public as $$
  select copa_record_match_event_internal(target_match_id, target_event_type, target_side, target_player_id, event_data, false);
$$;
revoke all on function copa_record_match_event(uuid, text, text, uuid, jsonb) from public;
grant execute on function copa_record_match_event(uuid, text, text, uuid, jsonb) to authenticated;

create or replace function copa_correct_match_event(
  target_match_id uuid,
  target_event_id uuid,
  correction_reason text,
  replacement_event_type text default null,
  replacement_side text default null,
  replacement_player_id uuid default null,
  replacement_data jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  match_row record;
  event_row record;
  next_match record;
  score_home integer;
  score_away integer;
  previous_home integer;
  previous_away integer;
  previous_winner uuid;
  corrected_winner uuid;
  event_stat_key text;
  event_stat_delta integer;
  last_player_event boolean;
  replacement_result jsonb;
  replacement_id uuid;
  audit_id uuid;
  next_score jsonb;
  bracket_target uuid;
  bracket_side text;
  knockout_stage_id uuid;
  playoff_match_count integer;
  active_playoff_count integer;
  standings_group_count integer;
  a_first uuid;
  a_second uuid;
  b_first uuid;
  b_second uuid;
  updated_rows integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if correction_reason is null or length(btrim(correction_reason)) not between 1 and 500 then
    raise exception 'A correction reason is required';
  end if;

  select m.id, m.tournament_id, m.category_id, m.status, m.score, m.sport_state,
      m.stage_id, m.home_entry_id, m.away_entry_id, t.sport, t.rules, s.stage_type
    into match_row
    from copa_matches m join copa_tournaments t on t.id = m.tournament_id
      left join copa_stages s on s.id = m.stage_id
    where m.id = target_match_id for update of m;
  if match_row.id is null or not copa_is_organizer(match_row.tournament_id) then raise exception 'Match not found'; end if;
  if match_row.status not in ('live', 'paused', 'finished') then raise exception 'Match events cannot be corrected in this status'; end if;

  select e.* into event_row from copa_match_events e
    where e.id = target_event_id and e.match_id = target_match_id for update;
  if event_row.id is null or not copa_match_event_is_current(event_row.id) then
    raise exception 'Event is unavailable for correction';
  end if;
  previous_home := coalesce((match_row.score->>'home')::integer, (match_row.score->>'home_score')::integer, 0);
  previous_away := coalesce((match_row.score->>'away')::integer, (match_row.score->>'away_score')::integer, 0);
  previous_winner := case when previous_home > previous_away then match_row.home_entry_id
    when previous_away > previous_home then match_row.away_entry_id else null end;

  if match_row.sport = 'football' then
    event_stat_key := case when event_row.event_type in ('goal', 'penalty_goal') then 'goals'
      when event_row.event_type = 'own_goal' then 'own_goals' else event_row.event_type end;
    event_stat_delta := 1;
  elsif match_row.sport = 'basketball' then
    event_stat_key := case when event_row.event_type in ('score_1', 'score_2', 'score_3') then 'points' else event_row.event_type end;
    event_stat_delta := case event_row.event_type when 'score_2' then 2 when 'score_3' then 3 else 1 end;
  else
    event_stat_key := case when event_row.event_type = 'run' then 'runs' when event_row.event_type = 'home_run' then 'home_runs' else event_row.event_type end;
    event_stat_delta := 1;
  end if;

  if event_row.roster_player_id is not null then
    select not exists (
      select 1 from copa_match_events e where e.match_id = target_match_id
        and e.roster_player_id = event_row.roster_player_id and e.id <> event_row.id and copa_match_event_is_current(e.id)
    ) into last_player_event;
    update copa_player_statistics set
      stats = jsonb_set(stats, array[event_stat_key], to_jsonb(greatest(coalesce((stats->>event_stat_key)::integer, 0) - event_stat_delta, 0)), true),
      matches_counted = greatest(matches_counted - case when last_player_event then 1 else 0 end, 0),
      events_counted = greatest(events_counted - 1, 0),
      updated_at = now()
    where roster_player_id = event_row.roster_player_id and tournament_id = match_row.tournament_id;
    if match_row.sport = 'baseball' and event_row.event_type = 'home_run' then
      update copa_player_statistics set
        stats = jsonb_set(stats, '{runs}', to_jsonb(greatest(coalesce((stats->>'runs')::integer, 0) - 1, 0)), true),
        updated_at = now()
      where roster_player_id = event_row.roster_player_id and tournament_id = match_row.tournament_id;
    end if;
  end if;

  select
    coalesce(sum(case when scored.side = 'home' then scored.points else 0 end), 0)::integer,
    coalesce(sum(case when scored.side = 'away' then scored.points else 0 end), 0)::integer
    into score_home, score_away
    from (
      select case when e.event_type = 'own_goal' then
          case e.payload->>'side' when 'home' then 'away' else 'home' end
        else e.payload->>'side' end as side,
        case
          when match_row.sport = 'football' and e.event_type in ('goal', 'penalty_goal', 'own_goal') then 1
          when match_row.sport = 'basketball' and e.event_type = 'score_1' then 1
          when match_row.sport = 'basketball' and e.event_type = 'score_2' then 2
          when match_row.sport = 'basketball' and e.event_type = 'score_3' then 3
          when match_row.sport = 'baseball' and e.event_type = 'run' then 1
          when match_row.sport = 'baseball' and e.event_type = 'home_run' then
            case when coalesce(e.payload->>'runs_scored', '1') ~ '^[1-4]$' then (e.payload->>'runs_scored')::integer else 1 end
          else 0
        end as points
      from copa_match_events e where e.match_id = target_match_id and e.id <> event_row.id and copa_match_event_is_current(e.id)
    ) scored;
  update copa_matches set score = jsonb_build_object('home', score_home, 'away', score_away), updated_at = now()
    where id = target_match_id;

  if replacement_event_type is not null then
    if replacement_side not in ('home', 'away') then raise exception 'Select the replacement team'; end if;
    replacement_result := copa_record_match_event_internal(
      target_match_id, replacement_event_type, replacement_side, replacement_player_id,
      coalesce(replacement_data, '{}'::jsonb) || jsonb_build_object('corrected_event', true), true
    );
    replacement_id := nullif(replacement_result->>'event_id', '')::uuid;
    if replacement_player_id is not null and replacement_player_id = event_row.roster_player_id and last_player_event then
      update copa_player_statistics set matches_counted = matches_counted + 1, updated_at = now()
        where roster_player_id = replacement_player_id and tournament_id = match_row.tournament_id;
    end if;
  elsif replacement_side is not null or replacement_player_id is not null then
    raise exception 'Replacement details require an event type';
  end if;

  insert into copa_match_event_corrections (
    match_id, original_event_id, replacement_event_id, correction_reason, corrected_by
  ) values (target_match_id, target_event_id, replacement_id, btrim(correction_reason), auth.uid())
  returning id into audit_id;

  select score into next_score from copa_matches where id = target_match_id;
  score_home := coalesce((next_score->>'home')::integer, (next_score->>'home_score')::integer, 0);
  score_away := coalesce((next_score->>'away')::integer, (next_score->>'away_score')::integer, 0);
  corrected_winner := case when score_home > score_away then match_row.home_entry_id
    when score_away > score_home then match_row.away_entry_id else null end;

  if match_row.status = 'finished' and match_row.stage_type = 'knockout' then
    if corrected_winner is null then raise exception 'A knockout match needs a winner'; end if;
    if corrected_winner is distinct from previous_winner then
      bracket_target := nullif(match_row.sport_state #>> '{bracket,winner_target_match_id}', '')::uuid;
      bracket_side := match_row.sport_state #>> '{bracket,winner_target_side}';
      if bracket_target is not null then
        select id, status, home_entry_id, away_entry_id into next_match
          from copa_matches where id = bracket_target and tournament_id = match_row.tournament_id for update;
        if next_match.id is null or next_match.status not in ('scheduled', 'postponed') then
          raise exception 'A downstream bracket match has already started';
        end if;
        if bracket_side = 'home' and next_match.home_entry_id = previous_winner then
          update copa_matches set home_entry_id = corrected_winner, updated_at = now() where id = bracket_target;
        elsif bracket_side = 'away' and next_match.away_entry_id = previous_winner then
          update copa_matches set away_entry_id = corrected_winner, updated_at = now() where id = bracket_target;
        else raise exception 'The downstream bracket slot no longer matches this event'; end if;
      end if;
    end if;
  end if;

  if match_row.status = 'finished' and match_row.stage_type is distinct from 'knockout' then
    -- Rebuild before reading qualifiers so group-playoff seeding uses the corrected result.
    perform copa_rebuild_team_standings(match_row.tournament_id, match_row.category_id);
    if coalesce(match_row.rules->>'format', '') = 'groups_playoffs' then
      select s.id into knockout_stage_id from copa_stages s
        where s.category_id = match_row.category_id and s.stage_type = 'knockout' limit 1;
      if knockout_stage_id is not null then
        select count(*)::integer, count(*) filter (where m.status not in ('scheduled', 'postponed'))::integer
          into playoff_match_count, active_playoff_count
          from copa_matches m where m.category_id = match_row.category_id and m.stage_id = knockout_stage_id;
        if active_playoff_count > 0 then raise exception 'Playoff matches have already started'; end if;
        select count(distinct group_key)::integer into standings_group_count
          from copa_team_standings where tournament_id = match_row.tournament_id and category_id = match_row.category_id;
        if standings_group_count <> 2 then raise exception 'Automatic reseeding requires exactly two groups'; end if;
        select entry_id into a_first from copa_team_standings where tournament_id = match_row.tournament_id and category_id = match_row.category_id and group_key = 'A' and rank = 1;
        select entry_id into a_second from copa_team_standings where tournament_id = match_row.tournament_id and category_id = match_row.category_id and group_key = 'A' and rank = 2;
        select entry_id into b_first from copa_team_standings where tournament_id = match_row.tournament_id and category_id = match_row.category_id and group_key = 'B' and rank = 1;
        select entry_id into b_second from copa_team_standings where tournament_id = match_row.tournament_id and category_id = match_row.category_id and group_key = 'B' and rank = 2;
        if a_first is null or a_second is null or b_first is null or b_second is null then raise exception 'Both groups need two ranked teams'; end if;
        update copa_matches set
          home_entry_id = case (sport_state #>> '{bracket,match_index}')::integer when 0 then a_first when 1 then a_second else home_entry_id end,
          away_entry_id = case (sport_state #>> '{bracket,match_index}')::integer when 0 then b_second when 1 then b_first else away_entry_id end,
          updated_at = now()
        where stage_id = knockout_stage_id and status in ('scheduled', 'postponed')
          and sport_state #>> '{bracket,round_index}' = '0'
          and sport_state #>> '{bracket,match_index}' in ('0', '1');
        get diagnostics updated_rows = row_count;
        if playoff_match_count > 0 and updated_rows <> 2 then raise exception 'The playoff bracket cannot be reseeded'; end if;
      end if;
    end if;
  end if;

  return jsonb_build_object('correction_id', audit_id, 'retracted_event_id', target_event_id,
    'replacement_event_id', replacement_id, 'score', next_score);
end;
$$;

revoke all on function copa_correct_match_event(uuid, uuid, text, text, text, uuid, jsonb) from public;
grant execute on function copa_correct_match_event(uuid, uuid, text, text, text, uuid, jsonb) to authenticated;
