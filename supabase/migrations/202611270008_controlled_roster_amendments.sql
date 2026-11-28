-- Keep every approved tournament roster as a historical snapshot. A tournament
-- organizer can prepare and approve a replacement snapshot with an audit reason.
create table copa_roster_amendments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references copa_entries(id) on delete restrict,
  previous_version_id uuid not null references copa_roster_versions(id) on delete restrict,
  replacement_version_id uuid not null unique references copa_roster_versions(id) on delete restrict,
  reason text not null check (length(trim(reason)) between 8 and 500),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete restrict,
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users(id) on delete restrict
);
alter table copa_roster_amendments enable row level security;
create policy "organizer reads roster amendments" on copa_roster_amendments for select
  using (exists (select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)));
revoke all on copa_roster_amendments from public, anon, authenticated;
grant select on copa_roster_amendments to authenticated;

-- Approval status transitions are confined to the validated RPC so audit rows
-- cannot be skipped with a direct PostgREST UPDATE.
drop policy if exists "organizer updates roster versions" on copa_roster_versions;
revoke update on copa_roster_versions from public, anon, authenticated;

create or replace function copa_prevent_roster_reopening()
returns trigger language plpgsql set search_path = public as $$
begin
  if exists (select 1 from copa_roster_versions where entry_id = new.entry_id and status in ('approved', 'locked'))
    and current_setting('copa.roster_amendment', true) is distinct from 'on' then
    raise exception 'An approved tournament roster can only be replaced through an audited amendment';
  end if;
  return new;
end;
$$;

create or replace function copa_save_roster(target_version uuid, roster jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  target_status text;
  tournament_id uuid;
  old_player_map jsonb;
begin
  if jsonb_typeof(roster) is distinct from 'array' then raise exception 'Roster must be a JSON array'; end if;
  if jsonb_array_length(roster) < 1 or jsonb_array_length(roster) > 40 then raise exception 'Roster must contain between 1 and 40 players'; end if;
  select rv.status, e.tournament_id into target_status, tournament_id
    from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = target_version for update of rv;
  if target_status not in ('draft', 'submitted') or not copa_is_organizer(tournament_id) then raise exception 'Roster is unavailable or locked'; end if;
  if exists (select 1 from jsonb_array_elements(roster) p where length(trim(coalesce(p->>'display_name', ''))) not between 1 and 80) then
    raise exception 'Player names must contain 1 to 80 characters';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', display_name, 'player_key', player_key, 'photo_asset_id', photo_asset_id)), '[]'::jsonb)
    into old_player_map from copa_roster_players where roster_version_id = target_version;
  delete from copa_roster_players where roster_version_id = target_version;
  insert into copa_roster_players (roster_version_id, player_key, display_name, jersey_number, photo_asset_id)
  select target_version,
    coalesce((select (old_player->>'player_key')::uuid from jsonb_array_elements(old_player_map) old_player
      where lower(trim(old_player->>'name')) = lower(trim(p->>'display_name')) limit 1), gen_random_uuid()),
    trim(p->>'display_name'),
    case when coalesce(p->>'jersey_number', '') ~ '^\d{1,3}$' then (p->>'jersey_number')::smallint else null end,
    (select nullif(old_player->>'photo_asset_id', '')::uuid from jsonb_array_elements(old_player_map) old_player
      where lower(trim(old_player->>'name')) = lower(trim(p->>'display_name')) limit 1)
  from jsonb_array_elements(roster) p;
end;
$$;
revoke all on function copa_save_roster(uuid, jsonb) from public;
grant execute on function copa_save_roster(uuid, jsonb) to authenticated;

create or replace function copa_start_roster_amendment(target_entry_id uuid, amendment_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  entry_row record;
  prior_version record;
  new_version_id uuid;
  next_version_number integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(amendment_reason, ''))) not between 8 and 500 then raise exception 'A reason between 8 and 500 characters is required'; end if;
  select e.id, e.tournament_id into entry_row from copa_entries e where e.id = target_entry_id for update;
  if entry_row.id is null or not copa_is_organizer(entry_row.tournament_id) then raise exception 'Entry not found'; end if;
  if exists (select 1 from copa_matches where (home_entry_id = target_entry_id or away_entry_id = target_entry_id) and status in ('live', 'paused')) then
    raise exception 'A roster cannot change while one of its matches is active';
  end if;
  if exists (select 1 from copa_roster_versions where entry_id = target_entry_id and status in ('draft', 'submitted')) then
    raise exception 'Finish or remove the editable roster before starting an amendment';
  end if;
  select id, version_number into prior_version from copa_roster_versions
    where entry_id = target_entry_id and status in ('approved', 'locked') order by version_number desc limit 1 for update;
  if prior_version.id is null then raise exception 'There is no approved roster to amend'; end if;
  select coalesce(max(version_number), 0) + 1 into next_version_number from copa_roster_versions where entry_id = target_entry_id;

  perform set_config('copa.roster_amendment', 'on', true);
  insert into copa_roster_versions(entry_id, version_number, status, created_by)
    values (target_entry_id, next_version_number, 'draft', auth.uid()) returning id into new_version_id;
  insert into copa_roster_players(roster_version_id, player_key, display_name, photo_asset_id, jersey_number, position)
    select new_version_id, player_key, display_name, photo_asset_id, jersey_number, position
      from copa_roster_players where roster_version_id = prior_version.id;
  insert into copa_roster_amendments(entry_id, previous_version_id, replacement_version_id, reason, created_by)
    values (target_entry_id, prior_version.id, new_version_id, trim(amendment_reason), auth.uid());
  return new_version_id;
end;
$$;
revoke all on function copa_start_roster_amendment(uuid, text) from public;
grant execute on function copa_start_roster_amendment(uuid, text) to authenticated;

create or replace function copa_approve_roster_version(target_version_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  target_entry uuid;
  tournament_id uuid;
  roster_status text;
  player_count integer;
  amendment_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select rv.entry_id, rv.status, e.tournament_id into target_entry, roster_status, tournament_id
    from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = target_version_id for update of rv, e;
  if target_entry is null or not copa_is_organizer(tournament_id) then raise exception 'Roster not found'; end if;
  if roster_status not in ('draft', 'submitted') then raise exception 'Roster is not editable'; end if;
  if exists (select 1 from copa_matches where (home_entry_id = target_entry or away_entry_id = target_entry) and status in ('live', 'paused')) then
    raise exception 'A roster cannot change while one of its matches is active';
  end if;
  select count(*) into player_count from copa_roster_players where roster_version_id = target_version_id;
  if player_count < 1 then raise exception 'Roster must include at least one player'; end if;

  select id into amendment_id from copa_roster_amendments where replacement_version_id = target_version_id for update;
  -- Keep the prior approved version unchanged. Match-level roster pinning below
  -- prevents players from crossing into games they were not approved for.
  update copa_roster_versions set status = 'approved', locked_at = now() where id = target_version_id;
  if amendment_id is not null then
    update copa_roster_amendments set approved_at = now(), approved_by = auth.uid() where id = amendment_id;
  end if;
  return jsonb_build_object('version_id', target_version_id, 'player_count', player_count, 'amendment', amendment_id is not null);
end;
$$;
revoke all on function copa_approve_roster_version(uuid) from public;
grant execute on function copa_approve_roster_version(uuid) to authenticated;

create or replace function copa_cancel_roster_amendment(target_version_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  target_entry uuid;
  tournament_id uuid;
  roster_status text;
  amendment_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select rv.entry_id, rv.status, e.tournament_id into target_entry, roster_status, tournament_id
    from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = target_version_id for update of rv, e;
  if target_entry is null or not copa_is_organizer(tournament_id) then raise exception 'Roster not found'; end if;
  if roster_status not in ('draft', 'submitted') then raise exception 'Amendment is not open'; end if;
  select id into amendment_id from copa_roster_amendments where replacement_version_id = target_version_id for update;
  if amendment_id is null then raise exception 'This roster is not an amendment'; end if;
  if exists (select 1 from copa_matches where (home_entry_id = target_entry or away_entry_id = target_entry) and status in ('live', 'paused')) then
    raise exception 'A roster cannot change while one of its matches is active';
  end if;
  update copa_roster_versions set status = 'rejected' where id = target_version_id;
  update copa_roster_amendments set cancelled_at = now(), cancelled_by = auth.uid() where id = amendment_id;
  return jsonb_build_object('version_id', target_version_id, 'cancelled', true);
end;
$$;
revoke all on function copa_cancel_roster_amendment(uuid) from public;
grant execute on function copa_cancel_roster_amendment(uuid) to authenticated;

-- A match pins one immutable roster version per side when it first goes live.
-- Corrections and late events can then only reference eligible players from
-- that match, even after the team submits a later tournament roster version.
alter table copa_matches
  add column home_roster_version_id uuid references copa_roster_versions(id) on delete restrict,
  add column away_roster_version_id uuid references copa_roster_versions(id) on delete restrict;

create or replace function copa_public_roster_version(target_version_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from copa_roster_versions rv
    join copa_entries e on e.id = rv.entry_id
    join copa_tournaments t on t.id = e.tournament_id
    where rv.id = target_version_id and rv.status in ('approved', 'locked')
      and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public
      and (
        rv.version_number = (select max(current_rv.version_number) from copa_roster_versions current_rv
          where current_rv.entry_id = rv.entry_id and current_rv.status in ('approved', 'locked'))
        or exists (select 1 from copa_matches m where m.status in ('live', 'paused', 'finished')
          and (m.home_roster_version_id = rv.id or m.away_roster_version_id = rv.id))
      )
  );
$$;
revoke all on function copa_public_roster_version(uuid) from public;
grant execute on function copa_public_roster_version(uuid) to anon, authenticated;

drop policy if exists "public approved roster read" on copa_roster_versions;
create policy "public current or match roster read" on copa_roster_versions for select
  using (copa_public_roster_version(id));
drop policy if exists "public approved roster players read" on copa_roster_players;
create policy "public current or match roster players read" on copa_roster_players for select
  using (copa_public_roster_version(roster_version_id));
drop policy if exists "public player stats read" on copa_player_statistics;
create policy "public visible roster stats read" on copa_player_statistics for select using (
  exists (select 1 from copa_tournaments t where t.id = tournament_id
    and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public)
  and exists (select 1 from copa_roster_players rp where rp.id = roster_player_id
    and copa_public_roster_version(rp.roster_version_id))
);
drop policy if exists "public read approved roster media" on copa_media_assets;
create policy "public read visible roster media" on copa_media_assets for select using (exists (
  select 1 from copa_roster_players rp join copa_roster_versions rv on rv.id = rp.roster_version_id
  join copa_entries e on e.id = rv.entry_id join copa_tournaments t on t.id = e.tournament_id
  where rp.photo_asset_id = id and copa_public_roster_version(rv.id) and t.roster_photos_public
));

create or replace function copa_can_read_media(object_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from copa_media_assets a where a.storage_path = object_path and a.user_id = auth.uid())
    or exists (
      select 1 from copa_media_assets a join copa_team_players tp on tp.photo_asset_id = a.id
      join copa_entries e on e.team_id = tp.team_id
      where a.storage_path = object_path and copa_is_organizer(e.tournament_id)
    )
    or exists (
      select 1 from copa_media_assets a join copa_teams tm on tm.logo_asset_id = a.id
      where a.storage_path = object_path and tm.is_public
    )
    or exists (
      select 1 from copa_media_assets a join copa_roster_players rp on rp.photo_asset_id = a.id
      join copa_roster_versions rv on rv.id = rp.roster_version_id
      join copa_entries e on e.id = rv.entry_id join copa_tournaments t on t.id = e.tournament_id
      where a.storage_path = object_path and copa_public_roster_version(rv.id) and t.roster_photos_public
    );
$$;

update copa_matches m set
  home_roster_version_id = (select rv.id from copa_roster_versions rv where rv.entry_id = m.home_entry_id and rv.status in ('approved', 'locked') order by rv.version_number desc limit 1),
  away_roster_version_id = (select rv.id from copa_roster_versions rv where rv.entry_id = m.away_entry_id and rv.status in ('approved', 'locked') order by rv.version_number desc limit 1)
where m.status in ('live', 'paused', 'finished') and m.home_entry_id is not null and m.away_entry_id is not null;

create or replace function copa_require_approved_rosters_before_live()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  home_version_id uuid;
  away_version_id uuid;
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
  if tg_op = 'INSERT' and (new.home_roster_version_id is not null or new.away_roster_version_id is not null) then
    raise exception 'Match roster snapshots are assigned only when play starts';
  end if;
  if tg_op = 'UPDATE' and old.status in ('scheduled', 'postponed') and new.status <> 'live'
    and (new.home_roster_version_id is not null or new.away_roster_version_id is not null) then
    raise exception 'Match roster snapshots are assigned only when play starts';
  end if;
  -- Serialize start/resume against roster amendments using the same stable lock order.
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
    new.home_roster_version_id is distinct from old.home_roster_version_id
    or new.away_roster_version_id is distinct from old.away_roster_version_id
  ) then raise exception 'A match roster snapshot cannot change after play begins'; end if;

  if new.status = 'live' then
    if new.home_entry_id is null or new.away_entry_id is null then raise exception 'Both teams are required before a match can start'; end if;
    if new.home_roster_version_id is null then
      select rv.id into home_version_id from copa_roster_versions rv
        where rv.entry_id = new.home_entry_id and rv.status in ('approved', 'locked')
        order by rv.version_number desc limit 1 for update;
      new.home_roster_version_id := home_version_id;
    end if;
    if new.away_roster_version_id is null then
      select rv.id into away_version_id from copa_roster_versions rv
        where rv.entry_id = new.away_entry_id and rv.status in ('approved', 'locked')
        order by rv.version_number desc limit 1 for update;
      new.away_roster_version_id := away_version_id;
    end if;
    if not exists (select 1 from copa_roster_versions rv where rv.id = new.home_roster_version_id and rv.entry_id = new.home_entry_id and rv.status in ('approved', 'locked'))
      or not exists (select 1 from copa_roster_versions rv where rv.id = new.away_roster_version_id and rv.entry_id = new.away_entry_id and rv.status in ('approved', 'locked')) then
      raise exception 'Both tournament rosters must be approved before a match can start';
    end if;
  end if;
  return new;
end;
$$;

create or replace function copa_match_roster_snapshot_immutable()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.status in ('live', 'paused', 'finished') and (
    new.home_roster_version_id is distinct from old.home_roster_version_id
    or new.away_roster_version_id is distinct from old.away_roster_version_id
  ) then raise exception 'A match roster snapshot cannot change after play begins'; end if;
  return new;
end;
$$;
revoke all on function copa_match_roster_snapshot_immutable() from public;
create trigger copa_match_roster_snapshot_immutable
before update of home_roster_version_id, away_roster_version_id on copa_matches
for each row execute function copa_match_roster_snapshot_immutable();

create or replace function copa_validate_match_roster_event()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  expected_version uuid;
  match_status copa_match_status;
begin
  select m.status,
    case when new.payload->>'side' = 'home' then m.home_roster_version_id
      when new.payload->>'side' = 'away' then m.away_roster_version_id else null end
    into match_status, expected_version
    from copa_matches m where m.id = new.match_id;
  if match_status is null or coalesce(new.payload->>'side' not in ('home', 'away'), true) then raise exception 'The match has no valid team side for this event'; end if;
  if expected_version is null then
    if new.roster_player_id is null then return new; end if;
    raise exception 'The match has no roster snapshot for player events';
  end if;
  if new.roster_player_id is not null and not exists (
    select 1 from copa_roster_players rp where rp.id = new.roster_player_id and rp.roster_version_id = expected_version
  ) then raise exception 'Player does not belong to the roster used in this match'; end if;
  return new;
end;
$$;
revoke all on function copa_validate_match_roster_event() from public;
drop trigger if exists copa_event_player_matches_match_roster on copa_match_events;
create trigger copa_event_player_matches_match_roster
before insert on copa_match_events for each row execute function copa_validate_match_roster_event();
revoke insert, update, delete on copa_match_events from public, anon, authenticated;
revoke insert, update, delete on copa_match_event_corrections from public, anon, authenticated;
