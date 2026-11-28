-- All match mutations now pass through organizer-checked commands. Direct
-- PostgREST updates cannot skip finalization, bracket advancement or score RPCs.
create or replace function copa_change_match_status(target_match_id uuid, target_status copa_match_status)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  match_row record;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select m.id, m.tournament_id, m.status into match_row
    from copa_matches m where m.id = target_match_id for update;
  if match_row.id is null or not copa_is_organizer(match_row.tournament_id) then raise exception 'Match not found'; end if;
  if match_row.status = target_status then raise exception 'Match is already in this status'; end if;
  if not (
    (match_row.status = 'scheduled' and target_status in ('live', 'postponed', 'cancelled'))
    or (match_row.status = 'postponed' and target_status in ('scheduled', 'cancelled'))
    or (match_row.status = 'live' and target_status in ('paused', 'finished'))
    or (match_row.status = 'paused' and target_status in ('live', 'finished'))
  ) then raise exception 'Invalid match status transition'; end if;

  if target_status = 'finished' then
    return copa_finish_match(target_match_id);
  end if;

  update copa_matches set status = target_status,
    live_started_at = case when target_status = 'live' and match_row.status = 'scheduled' then now() else live_started_at end,
    updated_at = now()
    where id = target_match_id;
  return jsonb_build_object('match_id', target_match_id, 'status', target_status);
end;
$$;
revoke all on function copa_change_match_status(uuid, copa_match_status) from public;
grant execute on function copa_change_match_status(uuid, copa_match_status) to authenticated;

create or replace function copa_update_match_schedule(
  target_match_id uuid,
  target_scheduled_at timestamptz,
  target_venue_name text,
  target_round_label text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  match_row record;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(coalesce(target_venue_name, '')) > 120 or length(coalesce(target_round_label, '')) > 80 then
    raise exception 'Schedule details are too long';
  end if;
  select m.id, m.tournament_id, m.status, t.timezone_iana into match_row
    from copa_matches m join copa_tournaments t on t.id = m.tournament_id
    where m.id = target_match_id for update of m;
  if match_row.id is null or not copa_is_organizer(match_row.tournament_id) then raise exception 'Match not found'; end if;
  if match_row.status not in ('scheduled', 'postponed') then raise exception 'Match schedule is locked'; end if;

  update copa_matches set scheduled_at = target_scheduled_at, timezone_iana = match_row.timezone_iana,
    venue_name = nullif(btrim(target_venue_name), ''), round_label = nullif(btrim(target_round_label), ''),
    status = case when match_row.status = 'postponed' and target_scheduled_at is not null then 'scheduled'::copa_match_status else match_row.status end,
    updated_at = now()
    where id = target_match_id;
  return jsonb_build_object('match_id', target_match_id, 'status', case when match_row.status = 'postponed' and target_scheduled_at is not null then 'scheduled' else match_row.status end);
end;
$$;
revoke all on function copa_update_match_schedule(uuid, timestamptz, text, text) from public;
grant execute on function copa_update_match_schedule(uuid, timestamptz, text, text) to authenticated;

revoke update on copa_matches from public, anon, authenticated;
revoke update (scheduled_at, timezone_iana, venue_name, round_label, status, live_started_at, updated_at)
  on copa_matches from public, anon, authenticated;
