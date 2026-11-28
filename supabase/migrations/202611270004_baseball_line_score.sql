-- Baseball events use a structured inning and publish a team line score without
-- exposing player-level events when the tournament keeps rosters private.
alter table copa_match_events add column inning_number smallint;
alter table copa_match_events add constraint copa_match_events_valid_inning
  check (inning_number is null or inning_number between 1 and 999);

update copa_match_events e set inning_number = (regexp_match(e.period_label, '^(Entrada|Inning) ([0-9]{1,3})( |$)'))[2]::smallint
from copa_matches m join copa_tournaments t on t.id = m.tournament_id
where e.match_id = m.id and t.sport = 'baseball'
  and e.period_label ~ '^(Entrada|Inning) [0-9]{1,3}( |$)'
  and (regexp_match(e.period_label, '^(Entrada|Inning) ([0-9]{1,3})( |$)'))[2]::integer between 1 and 999;

create or replace function copa_rebuild_baseball_line_score(target_match_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  match_sport copa_sport;
  match_state jsonb;
  line_score jsonb;
  latest_inning smallint;
  last_side text;
  last_end_inning smallint;
  last_end_side text;
  current_inning smallint := 1;
  batting_side text := 'away';
begin
  select t.sport, m.sport_state into match_sport, match_state from copa_matches m join copa_tournaments t on t.id = m.tournament_id
    where m.id = target_match_id;
  if match_sport is distinct from 'baseball' then return; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'inning', inning_number, 'home', home_runs, 'away', away_runs
  ) order by inning_number), '[]'::jsonb) into line_score
  from (
    select e.inning_number,
      coalesce(sum(case when e.payload->>'side' = 'home' and e.event_type in ('run', 'home_run') then
        case when e.event_type = 'home_run' then greatest(1, least(4, coalesce(nullif(e.payload->>'runs_scored', '')::integer, 1))) else 1 end
        else 0 end), 0)::integer as home_runs,
      coalesce(sum(case when e.payload->>'side' = 'away' and e.event_type in ('run', 'home_run') then
        case when e.event_type = 'home_run' then greatest(1, least(4, coalesce(nullif(e.payload->>'runs_scored', '')::integer, 1))) else 1 end
        else 0 end), 0)::integer as away_runs
    from copa_match_events e
    where e.match_id = target_match_id and e.inning_number is not null
      and copa_match_event_is_current(e.id)
    group by e.inning_number
  ) inning_rows;

  select max(e.inning_number) into latest_inning from copa_match_events e
    where e.match_id = target_match_id and copa_match_event_is_current(e.id);
  select e.inning_number, e.payload->>'side' into last_end_inning, last_end_side
    from copa_match_events e where e.match_id = target_match_id and e.event_type = 'inning_end'
      and copa_match_event_is_current(e.id) order by e.occurred_at desc, e.id desc limit 1;
  if last_end_inning is not null then
    if last_end_side = 'away' then
      current_inning := last_end_inning;
      batting_side := 'home';
    elsif last_end_side = 'home' then
      if last_end_inning >= 999 then raise exception 'Maximum supported inning reached'; end if;
      current_inning := last_end_inning + 1;
      batting_side := 'away';
    end if;
  elsif latest_inning is not null then
    select e.inning_number, e.payload->>'side' into current_inning, last_side
      from copa_match_events e where e.match_id = target_match_id and copa_match_event_is_current(e.id)
      order by e.occurred_at desc, e.id desc limit 1;
    batting_side := case when last_side in ('home', 'away') then last_side else 'away' end;
  end if;

  match_state := coalesce(match_state, '{}'::jsonb);
  if jsonb_typeof(match_state) is distinct from 'object' then match_state := '{}'::jsonb; end if;
  if jsonb_typeof(match_state->'baseball') is distinct from 'object' then
    match_state := jsonb_set(match_state, '{baseball}', '{}'::jsonb, true);
  end if;
  match_state := jsonb_set(match_state, '{baseball,line_score}', line_score, true);
  match_state := jsonb_set(match_state, '{baseball,current_inning}', to_jsonb(current_inning), true);
  match_state := jsonb_set(match_state, '{baseball,batting_side}', to_jsonb(batting_side), true);

  update copa_matches set sport_state = match_state, updated_at = now() where id = target_match_id;
end;
$$;
revoke all on function copa_rebuild_baseball_line_score(uuid) from public;

create or replace function copa_set_event_inning()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  event_sport copa_sport;
  payload_inning text;
  label_match text[];
begin
  select t.sport into event_sport from copa_matches m join copa_tournaments t on t.id = m.tournament_id
    where m.id = new.match_id;
  if event_sport = 'baseball' then
    payload_inning := new.payload->>'inning_number';
    if new.inning_number is null and payload_inning ~ '^[0-9]{1,3}$' then new.inning_number := payload_inning::smallint; end if;
    if new.inning_number is null and new.period_label is not null then
      label_match := regexp_match(new.period_label, '^(Entrada|Inning) ([0-9]{1,3})( |$)');
      if label_match is not null then new.inning_number := label_match[2]::smallint; end if;
    end if;
    if new.inning_number is null or new.inning_number not between 1 and 999 then
      raise exception 'Baseball events require an inning from 1 to 999';
    end if;
  elsif new.inning_number is not null then
    raise exception 'Inning number is only valid for baseball';
  end if;
  return new;
end;
$$;
revoke all on function copa_set_event_inning() from public;
create trigger copa_match_event_inning_required
before insert or update of match_id, period_label, payload, inning_number on copa_match_events
for each row execute function copa_set_event_inning();

create or replace function copa_refresh_baseball_line_score_after_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform copa_rebuild_baseball_line_score(new.match_id);
  return new;
end;
$$;
revoke all on function copa_refresh_baseball_line_score_after_event() from public;
create trigger copa_refresh_baseball_line_score_after_event
after insert on copa_match_events for each row execute function copa_refresh_baseball_line_score_after_event();

create or replace function copa_refresh_baseball_line_score_after_correction()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform copa_rebuild_baseball_line_score(new.match_id);
  return new;
end;
$$;
revoke all on function copa_refresh_baseball_line_score_after_correction() from public;
create trigger copa_refresh_baseball_line_score_after_correction
after insert on copa_match_event_corrections for each row execute function copa_refresh_baseball_line_score_after_correction();

do $$
declare
  target_match record;
begin
  for target_match in
    select m.id from copa_matches m join copa_tournaments t on t.id = m.tournament_id where t.sport = 'baseball'
  loop
    perform copa_rebuild_baseball_line_score(target_match.id);
  end loop;
end;
$$;
