-- Tighten write paths around approved tournament snapshots and matches that have
-- entered play. Constraints remain authoritative even when callers bypass the UI.

drop policy if exists "organizer manages roster versions" on copa_roster_versions;
create policy "organizer creates editable roster versions" on copa_roster_versions
  for insert with check (status in ('draft', 'submitted') and exists (
    select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)
  ));
create policy "organizer updates roster versions" on copa_roster_versions
  for update using (status in ('draft', 'submitted') and exists (
    select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)
  )) with check (status in ('draft', 'submitted', 'approved', 'locked', 'rejected') and exists (
    select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)
  ));
create policy "organizer deletes editable roster versions" on copa_roster_versions
  for delete using (status in ('draft', 'submitted') and exists (
    select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)
  ));

drop policy if exists "organizer manages roster players" on copa_roster_players;
create policy "organizer inserts players into editable rosters" on copa_roster_players
  for insert with check (exists (
    select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = roster_version_id and rv.status in ('draft', 'submitted') and copa_is_organizer(e.tournament_id)
  ));
create policy "organizer updates players in editable rosters" on copa_roster_players
  for update using (exists (
    select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = roster_version_id and rv.status in ('draft', 'submitted') and copa_is_organizer(e.tournament_id)
  )) with check (exists (
    select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = roster_version_id and rv.status in ('draft', 'submitted') and copa_is_organizer(e.tournament_id)
  ));
create policy "organizer deletes players from editable rosters" on copa_roster_players
  for delete using (exists (
    select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = roster_version_id and rv.status in ('draft', 'submitted') and copa_is_organizer(e.tournament_id)
  ));

create or replace function copa_prevent_locked_roster_mutation()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  parent_status text;
begin
  if tg_op = 'UPDATE' and new.roster_version_id is distinct from old.roster_version_id then
    raise exception 'A tournament player cannot be moved between roster snapshots';
  end if;
  if tg_op in ('UPDATE', 'DELETE') then
    select status into parent_status from copa_roster_versions where id = old.roster_version_id for update;
    if parent_status is null or parent_status not in ('draft', 'submitted') then
      raise exception 'A locked tournament roster cannot be changed';
    end if;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    select status into parent_status from copa_roster_versions where id = new.roster_version_id for update;
    if parent_status is null or parent_status not in ('draft', 'submitted') then
      raise exception 'A locked tournament roster cannot be changed';
    end if;
    return new;
  end if;
  return old;
end;
$$;
revoke all on function copa_prevent_locked_roster_mutation() from public;
drop trigger if exists copa_locked_roster_players_immutable on copa_roster_players;
create trigger copa_locked_roster_players_immutable
before insert or update or delete on copa_roster_players
for each row execute function copa_prevent_locked_roster_mutation();

create or replace function copa_protect_roster_version_identity()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.entry_id is distinct from old.entry_id or new.version_number is distinct from old.version_number then
    raise exception 'A roster version cannot move to another entry or version number';
  end if;
  return new;
end;
$$;
revoke all on function copa_protect_roster_version_identity() from public;
create trigger copa_roster_version_identity_immutable
before update of entry_id, version_number on copa_roster_versions for each row
execute function copa_protect_roster_version_identity();

create or replace function copa_validate_entry_mutation()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  entry_sport copa_sport;
  linked_team_sport copa_sport;
  has_matches boolean;
  has_roster boolean;
begin
  select t.sport into entry_sport from copa_tournaments t where t.id = new.tournament_id;
  if not exists (select 1 from copa_categories c where c.id = new.category_id and c.tournament_id = new.tournament_id) then
    raise exception 'Entry category does not belong to its tournament';
  end if;
  if new.team_id is not null then
    select sport into linked_team_sport from copa_teams where id = new.team_id;
    if linked_team_sport is distinct from entry_sport then raise exception 'Team sport does not match the tournament'; end if;
  end if;

  if tg_op = 'UPDATE' then
    select exists (select 1 from copa_matches m where m.home_entry_id = old.id or m.away_entry_id = old.id) into has_matches;
    select exists (select 1 from copa_roster_versions rv where rv.entry_id = old.id and rv.status in ('approved', 'locked')) into has_roster;
    if has_matches and (new.tournament_id is distinct from old.tournament_id or new.category_id is distinct from old.category_id
      or new.provisional_team_name is distinct from old.provisional_team_name or new.team_snapshot is distinct from old.team_snapshot) then
      raise exception 'An entry used in a match cannot change its category or tournament identity';
    end if;
    if has_matches and old.status = 'accepted' and new.status is distinct from 'accepted'
      and exists (select 1 from copa_matches m where (m.home_entry_id = old.id or m.away_entry_id = old.id) and m.status <> 'cancelled') then
      raise exception 'Cancel this team schedule before withdrawing the entry';
    end if;
    if has_matches and old.team_id is not null and new.team_id is distinct from old.team_id then
      raise exception 'A linked team cannot be replaced after it enters the schedule';
    end if;
    if has_roster and (new.category_id is distinct from old.category_id or new.tournament_id is distinct from old.tournament_id
      or new.provisional_team_name is distinct from old.provisional_team_name or new.team_snapshot is distinct from old.team_snapshot) then
      raise exception 'An approved roster freezes this tournament entry identity';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function copa_validate_entry_mutation() from public;
create trigger copa_entry_identity_and_schedule_guard
before insert or update of tournament_id, category_id, team_id, provisional_team_name, team_snapshot, status
on copa_entries for each row execute function copa_validate_entry_mutation();

create or replace function copa_claim_team_entry(target_token_hash text, target_team_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  target_entry_id uuid;
  target_tournament_id uuid;
  target_sport copa_sport;
  selected_team_sport copa_sport;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select e.id, e.tournament_id, t.sport, tm.sport
    into target_entry_id, target_tournament_id, target_sport, selected_team_sport
    from copa_entry_claims cl join copa_entries e on e.id = cl.entry_id
    join copa_tournaments t on t.id = e.tournament_id
    join copa_teams tm on tm.id = target_team_id and tm.owner_user_id = auth.uid()
    where cl.token_hash = target_token_hash and cl.consumed_at is null and cl.revoked_at is null
      and cl.expires_at > now() and e.team_id is null and e.status = 'accepted'
    for update of cl, e;
  if target_entry_id is null then raise exception 'This team link is invalid, expired or already used'; end if;
  if selected_team_sport <> target_sport then raise exception 'The team sport does not match this tournament'; end if;
  update copa_entries set team_id = target_team_id, updated_at = now() where id = target_entry_id;
  update copa_entry_claims set consumed_at = now() where token_hash = target_token_hash;
  return jsonb_build_object('entry_id', target_entry_id, 'tournament_id', target_tournament_id);
end;
$$;
revoke all on function copa_claim_team_entry(text, uuid) from public;
grant execute on function copa_claim_team_entry(text, uuid) to authenticated;

create or replace function copa_require_approved_rosters_before_live()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  ready_entries integer;
begin
  if tg_op = 'INSERT' and new.status not in ('scheduled', 'postponed') then
    raise exception 'A match must be created before it can start or finish';
  end if;
  if tg_op = 'INSERT' and (
    coalesce((new.score->>'home')::integer, (new.score->>'home_score')::integer, 0) <> 0
    or coalesce((new.score->>'away')::integer, (new.score->>'away_score')::integer, 0) <> 0
  ) then raise exception 'A new match must start at zero'; end if;
  if tg_op = 'INSERT' and new.sport_state ? 'baseball' then
    raise exception 'Baseball line score state is derived from match events';
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status and not (
    (old.status = 'scheduled' and new.status in ('live', 'postponed', 'cancelled'))
    or (old.status = 'postponed' and new.status in ('scheduled', 'cancelled'))
    or (old.status = 'live' and new.status in ('paused', 'finished'))
    or (old.status = 'paused' and new.status in ('live', 'finished'))
  ) then raise exception 'Invalid match status transition'; end if;
  -- Serialize match creation/assignment against changes to either entry. Sort IDs
  -- so two simultaneous fixtures cannot deadlock while locking opposite sides.
  perform e.id from copa_entries e where e.id in (new.home_entry_id, new.away_entry_id)
    order by e.id for update;
  if not exists (select 1 from copa_categories c where c.id = new.category_id and c.tournament_id = new.tournament_id) then
    raise exception 'Match category does not belong to its tournament';
  end if;
  if new.home_entry_id is not null and not exists (
    select 1 from copa_entries e where e.id = new.home_entry_id and e.tournament_id = new.tournament_id
      and e.category_id = new.category_id and e.status = 'accepted'
  ) then raise exception 'Home team is not accepted in this match category'; end if;
  if new.away_entry_id is not null and not exists (
    select 1 from copa_entries e where e.id = new.away_entry_id and e.tournament_id = new.tournament_id
      and e.category_id = new.category_id and e.status = 'accepted'
  ) then raise exception 'Away team is not accepted in this match category'; end if;

  if tg_op = 'UPDATE' and old.status in ('live', 'paused', 'finished') and (
    new.tournament_id is distinct from old.tournament_id or new.category_id is distinct from old.category_id
    or new.home_entry_id is distinct from old.home_entry_id or new.away_entry_id is distinct from old.away_entry_id
  ) then raise exception 'Teams and category cannot change after match play begins'; end if;

  if new.status = 'live' then
    if new.home_entry_id is null or new.away_entry_id is null then raise exception 'Both teams are required before a match can start'; end if;
    select count(*)::integer into ready_entries from copa_entries e
      where e.id in (new.home_entry_id, new.away_entry_id)
        and e.tournament_id = new.tournament_id and e.category_id = new.category_id and e.status = 'accepted'
        and exists (select 1 from copa_roster_versions rv where rv.entry_id = e.id and rv.status in ('approved', 'locked'));
    if ready_entries <> 2 then raise exception 'Both tournament rosters must be approved before a match can start'; end if;
  end if;
  return new;
end;
$$;
revoke all on function copa_require_approved_rosters_before_live() from public;
drop trigger if exists copa_match_requires_approved_rosters on copa_matches;
create trigger copa_match_relationships_and_rosters
before insert or update of tournament_id, category_id, home_entry_id, away_entry_id, status
on copa_matches for each row execute function copa_require_approved_rosters_before_live();

-- Score, bracket progression and derived totals are written only by the definer
-- RPCs that also append events/finalize matches; authenticated clients may only
-- update the organizer-facing schedule and lifecycle columns.
revoke update on copa_matches from public, anon, authenticated;
grant update (scheduled_at, timezone_iana, venue_name, round_label, status, live_started_at, updated_at)
  on copa_matches to authenticated;
drop policy if exists "organizer manages standings" on copa_team_standings;
drop policy if exists "organizer manages player stats" on copa_player_statistics;
revoke insert, update, delete on copa_team_standings, copa_player_statistics from public, anon, authenticated;

drop trigger if exists copa_basketball_final_score_must_decide on copa_matches;
create trigger copa_basketball_final_score_must_decide
before insert or update of status, score on copa_matches for each row
execute function copa_require_decisive_basketball_result();

create or replace function copa_prevent_capacity_below_occupancy()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  raw_capacity text;
  global_capacity integer;
  accepted_count integer;
begin
  if not (new.rules ? 'entry_capacity') or new.rules->'entry_capacity' = 'null'::jsonb then return new; end if;
  if jsonb_typeof(new.rules->'entry_capacity') <> 'number' then raise exception 'Invalid tournament capacity'; end if;
  raw_capacity := new.rules->>'entry_capacity';
  if raw_capacity !~ '^[0-9]{1,4}$' or raw_capacity::integer < 2 then raise exception 'Invalid tournament capacity'; end if;
  global_capacity := raw_capacity::integer;
  select count(*)::integer into accepted_count from copa_entries where tournament_id = new.id and status = 'accepted';
  if accepted_count > global_capacity then raise exception 'Tournament capacity cannot be lower than accepted entries'; end if;
  return new;
end;
$$;
revoke all on function copa_prevent_capacity_below_occupancy() from public;
create trigger copa_tournament_capacity_above_occupancy
before update of rules on copa_tournaments for each row
execute function copa_prevent_capacity_below_occupancy();

create or replace function copa_prevent_category_capacity_below_occupancy()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  accepted_count integer;
begin
  if new.capacity is null then return new; end if;
  select count(*)::integer into accepted_count from copa_entries where category_id = new.id and status = 'accepted';
  if accepted_count > new.capacity then raise exception 'Category capacity cannot be lower than accepted entries'; end if;
  return new;
end;
$$;
revoke all on function copa_prevent_category_capacity_below_occupancy() from public;
create trigger copa_category_capacity_above_occupancy
before update of capacity on copa_categories for each row
execute function copa_prevent_category_capacity_below_occupancy();
