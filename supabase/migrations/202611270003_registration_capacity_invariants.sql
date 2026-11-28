-- Registration limits and relationships are enforced at the database boundary so
-- organizer actions, applicant actions and concurrent requests share one rule.

create or replace function copa_validate_entry_request()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  tournament_sport copa_sport;
  category_tournament_id uuid;
  team_owner_id uuid;
  team_sport copa_sport;
begin
  select sport into tournament_sport from copa_tournaments where id = new.tournament_id;
  select tournament_id into category_tournament_id from copa_categories where id = new.category_id;
  if tournament_sport is null or category_tournament_id is distinct from new.tournament_id then
    raise exception 'Category does not belong to this tournament';
  end if;
  if new.team_id is not null then
    select owner_user_id, sport into team_owner_id, team_sport from copa_teams where id = new.team_id;
    if team_owner_id is distinct from new.applicant_user_id then raise exception 'Applicant must own the applying team'; end if;
    if team_sport is distinct from tournament_sport then raise exception 'Team sport does not match the tournament'; end if;
  end if;
  return new;
end;
$$;
revoke all on function copa_validate_entry_request() from public;
drop trigger if exists copa_entry_request_valid on copa_entry_requests;
create trigger copa_entry_request_valid
before insert or update of tournament_id, category_id, applicant_user_id, team_id
on copa_entry_requests for each row execute function copa_validate_entry_request();

create or replace function copa_enforce_entry_capacity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  tournament_rules jsonb;
  category_capacity integer;
  tournament_capacity integer;
  accepted_in_tournament integer;
  accepted_in_category integer;
  check_tournament_capacity boolean;
  check_category_capacity boolean;
begin
  if new.status <> 'accepted' then
    if not exists (select 1 from copa_categories c where c.id = new.category_id and c.tournament_id = new.tournament_id) then
      raise exception 'Category does not belong to this tournament';
    end if;
    return new;
  end if;

  check_tournament_capacity := tg_op = 'INSERT';
  check_category_capacity := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    check_tournament_capacity := old.status <> 'accepted' or old.tournament_id <> new.tournament_id;
    check_category_capacity := old.status <> 'accepted' or old.category_id <> new.category_id or old.tournament_id <> new.tournament_id;
  end if;

  -- A stable lock order serializes every acceptance within a tournament.
  select rules into tournament_rules from copa_tournaments where id = new.tournament_id for update;
  select capacity into category_capacity from copa_categories
    where id = new.category_id and tournament_id = new.tournament_id for update;
  if not found then raise exception 'Category does not belong to this tournament'; end if;

  if coalesce(tournament_rules->>'entry_capacity', '') ~ '^[0-9]+$' then
    tournament_capacity := (tournament_rules->>'entry_capacity')::integer;
  end if;

  if check_tournament_capacity and tournament_capacity is not null then
    select count(*)::integer into accepted_in_tournament from copa_entries
      where tournament_id = new.tournament_id and status = 'accepted'
        and id <> new.id;
    if accepted_in_tournament >= tournament_capacity then raise exception 'Tournament capacity reached'; end if;
  end if;
  if check_category_capacity and category_capacity is not null then
    select count(*)::integer into accepted_in_category from copa_entries
      where category_id = new.category_id and status = 'accepted'
        and id <> new.id;
    if accepted_in_category >= category_capacity then raise exception 'Category capacity reached'; end if;
  end if;
  return new;
end;
$$;
revoke all on function copa_enforce_entry_capacity() from public;
drop trigger if exists copa_accepted_entry_capacity on copa_entries;
create trigger copa_accepted_entry_capacity
before insert or update of tournament_id, category_id, status
on copa_entries for each row execute function copa_enforce_entry_capacity();

create or replace function copa_require_players_before_roster_approval()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('approved', 'locked') and (tg_op = 'INSERT' or old.status not in ('approved', 'locked'))
    and not exists (select 1 from copa_roster_players where roster_version_id = new.id) then
    raise exception 'A tournament roster needs at least one player before approval';
  end if;
  return new;
end;
$$;
revoke all on function copa_require_players_before_roster_approval() from public;
create trigger copa_roster_approval_requires_players
before insert or update of status on copa_roster_versions for each row
execute function copa_require_players_before_roster_approval();

create or replace function copa_require_approved_rosters_before_live()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  ready_entries integer;
begin
  if new.status <> 'live' or (tg_op = 'UPDATE' and old.status = 'live') then return new; end if;
  if new.home_entry_id is null or new.away_entry_id is null then raise exception 'Both teams are required before a match can start'; end if;
  select count(*)::integer into ready_entries
    from copa_entries e
    where e.id in (new.home_entry_id, new.away_entry_id)
      and e.tournament_id = new.tournament_id and e.category_id = new.category_id and e.status = 'accepted'
      and exists (select 1 from copa_roster_versions rv where rv.entry_id = e.id and rv.status in ('approved', 'locked'));
  if ready_entries <> 2 then raise exception 'Both tournament rosters must be approved before a match can start'; end if;
  return new;
end;
$$;
revoke all on function copa_require_approved_rosters_before_live() from public;
create trigger copa_match_requires_approved_rosters
before insert or update of status on copa_matches for each row
execute function copa_require_approved_rosters_before_live();
