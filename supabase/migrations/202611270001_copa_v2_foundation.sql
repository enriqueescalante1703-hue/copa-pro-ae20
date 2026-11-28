-- COPA PRO v2 foundation. Additive by design: legacy tables stay untouched.
create extension if not exists pgcrypto;

create type copa_sport as enum ('football', 'basketball', 'baseball');
create type copa_tournament_status as enum ('draft', 'registration', 'active', 'finished', 'cancelled');
create type copa_entry_status as enum ('invited', 'requested', 'accepted', 'waitlisted', 'rejected', 'withdrawn', 'disqualified');
create type copa_match_status as enum ('scheduled', 'live', 'paused', 'finished', 'postponed', 'cancelled');

create table copa_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  country_code char(2),
  locale text not null default 'es' check (locale in ('es', 'en')),
  timezone_iana text,
  timezone_inferred_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (country_code is null or country_code ~ '^[A-Z]{2}$')
);

create table copa_teams (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users(id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 80),
  short_name text check (short_name is null or length(short_name) <= 12),
  slug text not null unique,
  sport copa_sport not null,
  country_code char(2),
  logo_asset_id uuid,
  primary_color char(7) not null default '#176B50' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color char(7) not null default '#D8FF3E' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table copa_team_memberships (
  team_id uuid not null references copa_teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'manager')),
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

-- A club keeps its reusable roster. A tournament receives a separate, organizer-owned snapshot.
create table copa_team_players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references copa_teams(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  photo_asset_id uuid,
  default_jersey_number smallint check (default_jersey_number is null or default_jersey_number between 0 and 999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (team_id, default_jersey_number)
);

create table copa_tournaments (
  id uuid primary key default gen_random_uuid(),
  organizer_user_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  slug text not null unique,
  sport copa_sport not null,
  discipline text not null,
  country_code char(2) not null check (country_code ~ '^[A-Z]{2}$'),
  timezone_iana text not null,
  starts_on date,
  ends_on date,
  visibility text not null default 'public' check (visibility in ('public', 'private', 'unlisted')),
  registration_mode text not null default 'invitation' check (registration_mode in ('invitation', 'application', 'both')),
  status copa_tournament_status not null default 'draft',
  description text,
  cover_asset_id uuid,
  ruleset_version integer not null default 1 check (ruleset_version > 0),
  rules jsonb not null default '{}'::jsonb,
  rosters_public boolean not null default false,
  roster_photos_public boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create table copa_categories (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  division text,
  capacity integer check (capacity is null or capacity > 1),
  registration_rules jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (tournament_id, name)
);

create table copa_entries (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  category_id uuid not null references copa_categories(id) on delete restrict,
  team_id uuid references copa_teams(id) on delete set null,
  provisional_team_name text,
  team_snapshot jsonb not null default '{}'::jsonb,
  status copa_entry_status not null default 'requested',
  accepted_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((team_id is not null) or (length(trim(coalesce(provisional_team_name, ''))) > 0)),
  unique (category_id, team_id)
);

-- Applicant identity and one-time claim secrets are kept out of public entry rows.
create table copa_entry_requests (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  category_id uuid not null references copa_categories(id) on delete cascade,
  applicant_user_id uuid not null references auth.users(id) on delete cascade,
  team_id uuid references copa_teams(id) on delete set null,
  proposed_team_name text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'waitlisted', 'rejected', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, applicant_user_id),
  check (team_id is not null or length(trim(coalesce(proposed_team_name, ''))) > 0)
);

create table copa_entry_claims (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references copa_entries(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table copa_roster_versions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references copa_entries(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  status text not null default 'draft' check (status in ('draft', 'submitted', 'approved', 'rejected', 'locked')),
  submitted_at timestamptz,
  locked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (entry_id, version_number)
);
create unique index copa_one_editable_roster_per_entry on copa_roster_versions(entry_id) where status in ('draft', 'submitted');

create table copa_roster_players (
  id uuid primary key default gen_random_uuid(),
  roster_version_id uuid not null references copa_roster_versions(id) on delete cascade,
  player_key uuid not null default gen_random_uuid(),
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  photo_asset_id uuid,
  jersey_number smallint check (jersey_number is null or jersey_number between 0 and 999),
  position text,
  created_at timestamptz not null default now(),
  unique (roster_version_id, player_key),
  unique (roster_version_id, jersey_number)
);

create table copa_stages (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references copa_categories(id) on delete cascade,
  name text not null,
  stage_type text not null check (stage_type in ('league', 'groups', 'knockout', 'placement', 'custom')),
  sort_order integer not null default 0,
  rules jsonb not null default '{}'::jsonb,
  unique (category_id, sort_order)
);

create table copa_matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  category_id uuid not null references copa_categories(id) on delete cascade,
  stage_id uuid references copa_stages(id) on delete set null,
  home_entry_id uuid references copa_entries(id) on delete set null,
  away_entry_id uuid references copa_entries(id) on delete set null,
  scheduled_at timestamptz,
  timezone_iana text not null,
  venue_name text,
  round_label text,
  status copa_match_status not null default 'scheduled',
  score jsonb not null default '{}'::jsonb,
  sport_state jsonb not null default '{}'::jsonb,
  live_started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (home_entry_id is null or away_entry_id is null or home_entry_id <> away_entry_id)
);

create table copa_match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references copa_matches(id) on delete cascade,
  roster_player_id uuid references copa_roster_players(id) on delete set null,
  event_type text not null,
  period_label text,
  game_clock_seconds integer check (game_clock_seconds is null or game_clock_seconds >= 0),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  recorded_by uuid references auth.users(id) on delete set null,
  correction_of uuid references copa_match_events(id) on delete set null,
  retracted_at timestamptz
);

create table copa_team_standings (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  category_id uuid not null references copa_categories(id) on delete cascade,
  entry_id uuid not null references copa_entries(id) on delete cascade,
  group_key text not null default 'overall',
  rank integer,
  played integer not null default 0 check (played >= 0),
  wins integer not null default 0 check (wins >= 0),
  draws integer not null default 0 check (draws >= 0),
  losses integer not null default 0 check (losses >= 0),
  sport_totals jsonb not null default '{}'::jsonb,
  tiebreak_values jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (category_id, group_key, entry_id)
);

create table copa_player_statistics (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  category_id uuid not null references copa_categories(id) on delete cascade,
  entry_id uuid not null references copa_entries(id) on delete cascade,
  roster_player_id uuid not null references copa_roster_players(id) on delete cascade,
  sport copa_sport not null,
  stats_schema_version integer not null default 1 check (stats_schema_version > 0),
  stats jsonb not null default '{}'::jsonb,
  matches_counted integer not null default 0 check (matches_counted >= 0),
  events_counted integer not null default 0 check (events_counted >= 0),
  updated_at timestamptz not null default now(),
  unique (roster_player_id)
);

create table copa_follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  tournament_id uuid not null references copa_tournaments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, tournament_id)
);

create table copa_media_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_size integer not null check (byte_size between 1 and 5242880),
  created_at timestamptz not null default now()
);
alter table copa_team_players add constraint copa_team_player_photo_asset_fk foreign key (photo_asset_id) references copa_media_assets(id) on delete set null;
alter table copa_roster_players add constraint copa_roster_player_photo_asset_fk foreign key (photo_asset_id) references copa_media_assets(id) on delete set null;
alter table copa_teams add constraint copa_team_logo_asset_fk foreign key (logo_asset_id) references copa_media_assets(id) on delete set null;

create index copa_tournaments_discovery on copa_tournaments(status, visibility, sport, starts_on);
create index copa_entries_tournament_status on copa_entries(tournament_id, status);
create index copa_matches_live on copa_matches(status, scheduled_at);
create index copa_match_events_timeline on copa_match_events(match_id, occurred_at);

create or replace function copa_is_organizer(target_tournament uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from copa_tournaments t where t.id = target_tournament and t.organizer_user_id = auth.uid());
$$;

alter table copa_profiles enable row level security;
alter table copa_teams enable row level security;
alter table copa_team_memberships enable row level security;
alter table copa_team_players enable row level security;
alter table copa_tournaments enable row level security;
alter table copa_categories enable row level security;
alter table copa_entries enable row level security;
alter table copa_entry_requests enable row level security;
alter table copa_entry_claims enable row level security;
alter table copa_roster_versions enable row level security;
alter table copa_roster_players enable row level security;
alter table copa_stages enable row level security;
alter table copa_matches enable row level security;
alter table copa_match_events enable row level security;
alter table copa_team_standings enable row level security;
alter table copa_player_statistics enable row level security;
alter table copa_follows enable row level security;
alter table copa_media_assets enable row level security;

create policy "own profile read" on copa_profiles for select using (auth.uid() = user_id);
create policy "own profile insert" on copa_profiles for insert with check (auth.uid() = user_id);
create policy "own profile update" on copa_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "public teams read" on copa_teams for select using (is_public or owner_user_id = auth.uid());
create policy "owners create teams" on copa_teams for insert with check (owner_user_id = auth.uid());
create policy "owners update teams" on copa_teams for update using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());
create policy "owners delete teams" on copa_teams for delete using (owner_user_id = auth.uid());
create policy "team membership read" on copa_team_memberships for select using (user_id = auth.uid() or exists (select 1 from copa_teams t where t.id = team_id and t.owner_user_id = auth.uid()));
create policy "team owner manages membership" on copa_team_memberships for all using (exists (select 1 from copa_teams t where t.id = team_id and t.owner_user_id = auth.uid())) with check (exists (select 1 from copa_teams t where t.id = team_id and t.owner_user_id = auth.uid()));
create policy "team owner manages club roster" on copa_team_players for all using (exists (select 1 from copa_teams t where t.id = team_id and t.owner_user_id = auth.uid())) with check (exists (select 1 from copa_teams t where t.id = team_id and t.owner_user_id = auth.uid()));

create policy "public published tournament read" on copa_tournaments for select using ((visibility = 'public' and status <> 'draft' and published_at is not null) or organizer_user_id = auth.uid());
create policy "organizer creates tournament" on copa_tournaments for insert with check (organizer_user_id = auth.uid());
create policy "organizer updates tournament" on copa_tournaments for update using (organizer_user_id = auth.uid()) with check (organizer_user_id = auth.uid());
create policy "organizer deletes draft tournament" on copa_tournaments for delete using (organizer_user_id = auth.uid() and status = 'draft');

create policy "public categories read" on copa_categories for select using (exists (select 1 from copa_tournaments t where t.id = tournament_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null) or copa_is_organizer(tournament_id));
create policy "organizer manages categories" on copa_categories for all using (copa_is_organizer(tournament_id)) with check (copa_is_organizer(tournament_id));
create policy "public accepted entries read" on copa_entries for select using ((status = 'accepted' and exists (select 1 from copa_tournaments t where t.id = tournament_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null)) or copa_is_organizer(tournament_id));
create policy "organizer manages entries" on copa_entries for all using (copa_is_organizer(tournament_id)) with check (copa_is_organizer(tournament_id));
create policy "applicant reads own request" on copa_entry_requests for select using (applicant_user_id = auth.uid() or copa_is_organizer(tournament_id));
create policy "applicant creates request" on copa_entry_requests for insert with check (applicant_user_id = auth.uid() and exists (select 1 from copa_tournaments t where t.id = tournament_id and t.registration_mode in ('application', 'both') and t.status = 'registration' and t.visibility = 'public'));
create policy "applicant withdraws own request" on copa_entry_requests for update using (applicant_user_id = auth.uid()) with check (applicant_user_id = auth.uid() and status = 'withdrawn');
create policy "organizer manages requests" on copa_entry_requests for all using (copa_is_organizer(tournament_id)) with check (copa_is_organizer(tournament_id));
create policy "organizer manages claims" on copa_entry_claims for all using (exists (select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id))) with check (exists (select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)));

create policy "organizer reads roster versions" on copa_roster_versions for select using (exists (select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)));
create policy "organizer manages roster versions" on copa_roster_versions for all using (exists (select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id))) with check (exists (select 1 from copa_entries e where e.id = entry_id and copa_is_organizer(e.tournament_id)));
create policy "public approved roster read" on copa_roster_versions for select using (status in ('approved', 'locked') and exists (select 1 from copa_entries e join copa_tournaments t on t.id = e.tournament_id where e.id = entry_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public));
create policy "organizer reads roster players" on copa_roster_players for select using (exists (select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id where rv.id = roster_version_id and copa_is_organizer(e.tournament_id)));
create policy "public approved roster players read" on copa_roster_players for select using (exists (select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id join copa_tournaments t on t.id = e.tournament_id where rv.id = roster_version_id and rv.status in ('approved', 'locked') and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public));
create policy "organizer manages roster players" on copa_roster_players for all using (exists (select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id where rv.id = roster_version_id and copa_is_organizer(e.tournament_id))) with check (exists (select 1 from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id where rv.id = roster_version_id and copa_is_organizer(e.tournament_id)));

create or replace function copa_save_roster(target_version uuid, roster jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  target_status text;
  tournament_id uuid;
  old_photo_map jsonb;
begin
  if jsonb_typeof(roster) is distinct from 'array' then
    raise exception 'Roster must be a JSON array';
  end if;
  if jsonb_array_length(roster) < 1 or jsonb_array_length(roster) > 40 then
    raise exception 'Roster must contain between 1 and 40 players';
  end if;
  select rv.status, e.tournament_id into target_status, tournament_id
    from copa_roster_versions rv join copa_entries e on e.id = rv.entry_id
    where rv.id = target_version for update of rv;
  if target_status not in ('draft', 'submitted') or not copa_is_organizer(tournament_id) then
    raise exception 'Roster is unavailable or locked';
  end if;
  if exists (select 1 from jsonb_array_elements(roster) p where length(trim(coalesce(p->>'display_name', ''))) not between 1 and 80) then
    raise exception 'Player names must contain 1 to 80 characters';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', display_name, 'photo_asset_id', photo_asset_id)), '[]'::jsonb)
    into old_photo_map from copa_roster_players where roster_version_id = target_version and photo_asset_id is not null;
  delete from copa_roster_players where roster_version_id = target_version;
  insert into copa_roster_players (roster_version_id, display_name, jersey_number, photo_asset_id)
  select target_version, trim(p->>'display_name'),
    case when coalesce(p->>'jersey_number', '') ~ '^\d{1,3}$' then (p->>'jersey_number')::smallint else null end,
    (select (old_photo->>'photo_asset_id')::uuid from jsonb_array_elements(old_photo_map) old_photo
      where lower(trim(old_photo->>'name')) = lower(trim(p->>'display_name')) limit 1)
  from jsonb_array_elements(roster) p;
end;
$$;
revoke all on function copa_save_roster(uuid, jsonb) from public;
grant execute on function copa_save_roster(uuid, jsonb) to authenticated;

create or replace function copa_claim_team_entry(target_token_hash text, target_team_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  target_entry_id uuid;
  target_tournament_id uuid;
  target_sport copa_sport;
  selected_team_sport copa_sport;
  selected_team_name text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select e.id, e.tournament_id, t.sport, tm.sport, tm.name
    into target_entry_id, target_tournament_id, target_sport, selected_team_sport, selected_team_name
    from copa_entry_claims cl
    join copa_entries e on e.id = cl.entry_id
    join copa_tournaments t on t.id = e.tournament_id
    join copa_teams tm on tm.id = target_team_id and tm.owner_user_id = auth.uid()
    where cl.token_hash = target_token_hash
      and cl.consumed_at is null and cl.revoked_at is null and cl.expires_at > now()
      and e.team_id is null and e.status = 'accepted'
    for update of cl, e;
  if target_entry_id is null then raise exception 'This team link is invalid, expired or already used'; end if;
  if selected_team_sport <> target_sport then raise exception 'The team sport does not match this tournament'; end if;

  update copa_entries set team_id = target_team_id, provisional_team_name = null,
    team_snapshot = coalesce(team_snapshot, '{}'::jsonb) || jsonb_build_object('name', selected_team_name, 'team_id', target_team_id),
    updated_at = now()
    where id = target_entry_id;
  update copa_entry_claims set consumed_at = now() where token_hash = target_token_hash;
  return jsonb_build_object('entry_id', target_entry_id, 'tournament_id', target_tournament_id);
end;
$$;
revoke all on function copa_claim_team_entry(text, uuid) from public;
grant execute on function copa_claim_team_entry(text, uuid) to authenticated;

create or replace function copa_review_entry_request(target_request_id uuid, decision text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  request_row record;
  new_entry_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if decision not in ('accepted', 'waitlisted', 'rejected') then raise exception 'Invalid decision'; end if;
  select r.id, r.tournament_id, r.category_id, r.team_id, r.status, t.sport, tm.sport as team_sport, tm.name as team_name
    into request_row from copa_entry_requests r
    join copa_tournaments t on t.id = r.tournament_id
    left join copa_teams tm on tm.id = r.team_id
    where r.id = target_request_id for update of r;
  if request_row.id is null or request_row.status <> 'pending' or not copa_is_organizer(request_row.tournament_id) then
    raise exception 'Request is unavailable';
  end if;
  if decision = 'accepted' then
    if request_row.team_id is null or request_row.team_sport <> request_row.sport then raise exception 'Team does not match the tournament'; end if;
    insert into copa_entries (tournament_id, category_id, team_id, team_snapshot, status, accepted_at)
    values (request_row.tournament_id, request_row.category_id, request_row.team_id, jsonb_build_object('name', request_row.team_name), 'accepted', now())
    returning id into new_entry_id;
    insert into copa_roster_versions (entry_id, version_number, status) values (new_entry_id, 1, 'draft');
  end if;
  update copa_entry_requests set status = decision, updated_at = now() where id = target_request_id;
  return new_entry_id;
end;
$$;
revoke all on function copa_review_entry_request(uuid, text) from public;
grant execute on function copa_review_entry_request(uuid, text) to authenticated;

create or replace function copa_record_match_event(
  target_match_id uuid,
  target_event_type text,
  target_side text,
  target_player_id uuid default null,
  event_data jsonb default '{}'::jsonb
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
  if match_row.status <> 'live' then raise exception 'Match is not live'; end if;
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
    if target_event_type not in ('run', 'home_run', 'hit', 'rbi', 'walk', 'strikeout', 'error', 'stolen_base') then raise exception 'Unsupported baseball event'; end if;
    if target_event_type in ('run', 'home_run') then points_delta := 1; stat_key := 'runs';
    else stat_key := target_event_type; end if;
    if target_event_type = 'home_run' then stat_key := 'home_runs'; end if;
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
    new_player_match := not exists (select 1 from copa_match_events where match_id = target_match_id and roster_player_id = target_player_id and retracted_at is null);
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
  end if;
  return jsonb_build_object('event_id', event_id, 'score', next_score);
end;
$$;
revoke all on function copa_record_match_event(uuid, text, text, uuid, jsonb) from public;
grant execute on function copa_record_match_event(uuid, text, text, uuid, jsonb) to authenticated;

create or replace function copa_finish_match(target_match_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  match_row record;
  home_score integer;
  away_score integer;
  home_win integer;
  home_draw integer;
  home_loss integer;
  away_win integer;
  away_draw integer;
  away_loss integer;
  standings_group text;
  winner_entry uuid;
  bracket_target uuid;
  bracket_side text;
  updated_rows integer;
begin
  select m.id, m.tournament_id, m.category_id, m.stage_id, m.home_entry_id, m.away_entry_id, m.status, m.score, m.sport_state, s.stage_type
    into match_row from copa_matches m left join copa_stages s on s.id = m.stage_id where m.id = target_match_id for update of m;
  if match_row.id is null or not copa_is_organizer(match_row.tournament_id) then raise exception 'Match not found'; end if;
  if match_row.status not in ('live', 'paused') or match_row.home_entry_id is null or match_row.away_entry_id is null then raise exception 'Match cannot be finalized'; end if;
  home_score := coalesce((match_row.score->>'home')::integer, (match_row.score->>'home_score')::integer, 0);
  away_score := coalesce((match_row.score->>'away')::integer, (match_row.score->>'away_score')::integer, 0);
  if match_row.stage_type = 'knockout' and home_score = away_score then raise exception 'A knockout match needs a winner'; end if;
  home_win := case when home_score > away_score then 1 else 0 end;
  home_draw := case when home_score = away_score then 1 else 0 end;
  home_loss := case when home_score < away_score then 1 else 0 end;
  away_win := home_loss;
  away_draw := home_draw;
  away_loss := home_win;

  standings_group := coalesce(nullif(match_row.sport_state->>'group_key', ''), 'overall');
  if match_row.stage_type is distinct from 'knockout' then
    insert into copa_team_standings (tournament_id, category_id, entry_id, group_key, played, wins, draws, losses, sport_totals)
    values (match_row.tournament_id, match_row.category_id, match_row.home_entry_id, standings_group, 1, home_win, home_draw, home_loss, jsonb_build_object('scored', home_score, 'conceded', away_score, 'difference', home_score - away_score))
    on conflict (category_id, group_key, entry_id) do update set
      played = copa_team_standings.played + 1,
      wins = copa_team_standings.wins + excluded.wins,
      draws = copa_team_standings.draws + excluded.draws,
      losses = copa_team_standings.losses + excluded.losses,
      sport_totals = jsonb_build_object('scored', coalesce((copa_team_standings.sport_totals->>'scored')::integer, 0) + home_score, 'conceded', coalesce((copa_team_standings.sport_totals->>'conceded')::integer, 0) + away_score, 'difference', coalesce((copa_team_standings.sport_totals->>'scored')::integer, 0) + home_score - coalesce((copa_team_standings.sport_totals->>'conceded')::integer, 0) - away_score),
      updated_at = now();

    insert into copa_team_standings (tournament_id, category_id, entry_id, group_key, played, wins, draws, losses, sport_totals)
    values (match_row.tournament_id, match_row.category_id, match_row.away_entry_id, standings_group, 1, away_win, away_draw, away_loss, jsonb_build_object('scored', away_score, 'conceded', home_score, 'difference', away_score - home_score))
    on conflict (category_id, group_key, entry_id) do update set
      played = copa_team_standings.played + 1,
      wins = copa_team_standings.wins + excluded.wins,
      draws = copa_team_standings.draws + excluded.draws,
      losses = copa_team_standings.losses + excluded.losses,
      sport_totals = jsonb_build_object('scored', coalesce((copa_team_standings.sport_totals->>'scored')::integer, 0) + away_score, 'conceded', coalesce((copa_team_standings.sport_totals->>'conceded')::integer, 0) + home_score, 'difference', coalesce((copa_team_standings.sport_totals->>'scored')::integer, 0) + away_score - coalesce((copa_team_standings.sport_totals->>'conceded')::integer, 0) - home_score),
      updated_at = now();

    with ranked as (
      select id, row_number() over (partition by category_id, group_key order by wins desc, draws desc, coalesce((sport_totals->>'difference')::integer, 0) desc, coalesce((sport_totals->>'scored')::integer, 0) desc, entry_id) as new_rank
      from copa_team_standings where tournament_id = match_row.tournament_id and category_id = match_row.category_id and group_key = standings_group
    ) update copa_team_standings s set rank = ranked.new_rank from ranked where s.id = ranked.id;
  end if;

  winner_entry := case when home_score > away_score then match_row.home_entry_id else match_row.away_entry_id end;
  bracket_target := nullif(match_row.sport_state #>> '{bracket,winner_target_match_id}', '')::uuid;
  bracket_side := match_row.sport_state #>> '{bracket,winner_target_side}';
  if bracket_target is not null then
    if bracket_side = 'home' then
      update copa_matches set home_entry_id = winner_entry, updated_at = now()
        where id = bracket_target and tournament_id = match_row.tournament_id and status = 'scheduled' and home_entry_id is null;
    elsif bracket_side = 'away' then
      update copa_matches set away_entry_id = winner_entry, updated_at = now()
        where id = bracket_target and tournament_id = match_row.tournament_id and status = 'scheduled' and away_entry_id is null;
    else raise exception 'Invalid bracket target'; end if;
    get diagnostics updated_rows = row_count;
    if updated_rows <> 1 then raise exception 'Bracket progression target is unavailable'; end if;
  end if;

  update copa_matches set status = 'finished', finished_at = now(), updated_at = now() where id = target_match_id;
  return jsonb_build_object('home', home_score, 'away', away_score, 'status', 'finished');
end;
$$;
revoke all on function copa_finish_match(uuid) from public;
grant execute on function copa_finish_match(uuid) to authenticated;

create policy "public stages read" on copa_stages for select using (exists (select 1 from copa_categories c join copa_tournaments t on t.id = c.tournament_id where c.id = category_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null) or exists (select 1 from copa_categories c where c.id = category_id and copa_is_organizer(c.tournament_id)));
create policy "organizer manages stages" on copa_stages for all using (exists (select 1 from copa_categories c where c.id = category_id and copa_is_organizer(c.tournament_id))) with check (exists (select 1 from copa_categories c where c.id = category_id and copa_is_organizer(c.tournament_id)));
create policy "public matches read" on copa_matches for select using (exists (select 1 from copa_tournaments t where t.id = tournament_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null) or copa_is_organizer(tournament_id));
create policy "organizer manages matches" on copa_matches for all using (copa_is_organizer(tournament_id)) with check (copa_is_organizer(tournament_id));
create policy "public match events read" on copa_match_events for select using (exists (select 1 from copa_matches m join copa_tournaments t on t.id = m.tournament_id where m.id = match_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public) or exists (select 1 from copa_matches m where m.id = match_id and copa_is_organizer(m.tournament_id)));
create policy "organizer records match events" on copa_match_events for insert with check (recorded_by = auth.uid() and exists (select 1 from copa_matches m where m.id = match_id and copa_is_organizer(m.tournament_id)));
create policy "organizer corrects match events" on copa_match_events for update using (exists (select 1 from copa_matches m where m.id = match_id and copa_is_organizer(m.tournament_id))) with check (exists (select 1 from copa_matches m where m.id = match_id and copa_is_organizer(m.tournament_id)));
create policy "public tournament standings read" on copa_team_standings for select using (exists (select 1 from copa_tournaments t where t.id = tournament_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null) or copa_is_organizer(tournament_id));
create policy "organizer manages standings" on copa_team_standings for all using (copa_is_organizer(tournament_id)) with check (copa_is_organizer(tournament_id));
create policy "public player stats read" on copa_player_statistics for select using (exists (select 1 from copa_tournaments t where t.id = tournament_id and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null and t.rosters_public) or copa_is_organizer(tournament_id));
create policy "organizer manages player stats" on copa_player_statistics for all using (copa_is_organizer(tournament_id)) with check (copa_is_organizer(tournament_id));
create policy "own follows" on copa_follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "media owners read" on copa_media_assets for select using (user_id = auth.uid());
create policy "media owners create" on copa_media_assets for insert with check (user_id = auth.uid());
create policy "media owners delete" on copa_media_assets for delete using (user_id = auth.uid());
create policy "organizers read linked team media" on copa_media_assets for select using (exists (
  select 1 from copa_team_players tp join copa_entries e on e.team_id = tp.team_id
  where tp.photo_asset_id = id and copa_is_organizer(e.tournament_id)
));
create policy "public read approved roster media" on copa_media_assets for select using (exists (
  select 1 from copa_roster_players rp join copa_roster_versions rv on rv.id = rp.roster_version_id
  join copa_entries e on e.id = rv.entry_id join copa_tournaments t on t.id = e.tournament_id
  where rp.photo_asset_id = id and rv.status in ('approved', 'locked')
    and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null
    and t.rosters_public and t.roster_photos_public
));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('copa-media', 'copa-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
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
      where a.storage_path = object_path and rv.status in ('approved', 'locked')
        and t.visibility = 'public' and t.status <> 'draft' and t.published_at is not null
        and t.rosters_public and t.roster_photos_public
    );
$$;
drop policy "organizers read linked team media" on copa_media_assets;
create policy "authorized users read media metadata" on copa_media_assets for select using (copa_can_read_media(storage_path));
create policy "team owners upload media" on storage.objects for insert to authenticated
with check (bucket_id = 'copa-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "authorized users read media" on storage.objects for select to anon, authenticated
using (bucket_id = 'copa-media' and copa_can_read_media(name));
create policy "team owners replace media" on storage.objects for update to authenticated
using (bucket_id = 'copa-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'copa-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "team owners remove media" on storage.objects for delete to authenticated
using (bucket_id = 'copa-media' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function copa_import_team_roster(target_entry_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  target_team_id uuid;
  target_tournament_id uuid;
  target_version_id uuid;
  existing_players integer;
  imported_players integer;
begin
  select e.team_id, e.tournament_id into target_team_id, target_tournament_id
    from copa_entries e where e.id = target_entry_id;
  if target_team_id is null or not copa_is_organizer(target_tournament_id) then raise exception 'Linked team not found'; end if;
  select id into target_version_id from copa_roster_versions where entry_id = target_entry_id and status in ('draft', 'submitted') for update;
  if target_version_id is null then raise exception 'Tournament roster is locked'; end if;
  select count(*) into existing_players from copa_roster_players where roster_version_id = target_version_id;
  if existing_players > 0 then raise exception 'Save or clear the current roster before importing'; end if;
  insert into copa_roster_players (roster_version_id, display_name, photo_asset_id, jersey_number)
    select target_version_id, display_name, photo_asset_id, default_jersey_number
    from copa_team_players where team_id = target_team_id order by created_at limit 40;
  get diagnostics imported_players = row_count;
  return imported_players;
end;
$$;
revoke all on function copa_import_team_roster(uuid) from public;
grant execute on function copa_import_team_roster(uuid) to authenticated;

create or replace function copa_prevent_locked_roster_mutation()
returns trigger language plpgsql set search_path = public as $$
declare
  parent_version uuid;
  parent_status text;
begin
  if tg_op = 'UPDATE' then
    select status into parent_status from copa_roster_versions where id = old.roster_version_id;
    if parent_status in ('approved', 'locked') then
      raise exception 'A locked tournament roster cannot be changed';
    end if;
  end if;
  parent_version := case when tg_op = 'DELETE' then old.roster_version_id else new.roster_version_id end;
  select status into parent_status from copa_roster_versions where id = parent_version;
  if parent_status in ('approved', 'locked') then
    raise exception 'A locked tournament roster cannot be changed';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger copa_locked_roster_players_immutable
before insert or update or delete on copa_roster_players
for each row execute function copa_prevent_locked_roster_mutation();

create or replace function copa_prevent_locked_version_mutation()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.status in ('approved', 'locked') then
    raise exception 'A locked tournament roster version cannot be changed';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger copa_locked_roster_version_immutable
before update or delete on copa_roster_versions
for each row execute function copa_prevent_locked_version_mutation();

create or replace function copa_prevent_roster_reopening()
returns trigger language plpgsql set search_path = public as $$
begin
  if exists (select 1 from copa_roster_versions where entry_id = new.entry_id and status in ('approved', 'locked')) then
    raise exception 'An approved tournament roster cannot be replaced';
  end if;
  return new;
end;
$$;
create trigger copa_no_roster_version_after_approval
before insert on copa_roster_versions
for each row execute function copa_prevent_roster_reopening();

create or replace function copa_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into copa_profiles (user_id, first_name, last_name, country_code, locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    nullif(upper(new.raw_user_meta_data->>'country_code'), ''),
    case when new.raw_user_meta_data->>'locale' = 'en' then 'en' else 'es' end
  ) on conflict (user_id) do nothing;
  return new;
end;
$$;
create trigger copa_on_auth_user_created after insert on auth.users for each row execute procedure copa_handle_new_user();

create or replace function copa_save_team_roster(target_team_id uuid, roster jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare
  saved_count integer;
  old_photo_map jsonb;
begin
  if auth.uid() is null or not exists (
    select 1 from copa_teams where id = target_team_id and owner_user_id = auth.uid()
  ) then raise exception 'Team owner access required'; end if;
  if jsonb_typeof(roster) is distinct from 'array' then
    raise exception 'Roster must be a JSON array';
  end if;
  if jsonb_array_length(roster) > 40 then
    raise exception 'Roster must be an array of at most 40 players';
  end if;
  if exists (select 1 from jsonb_array_elements(roster) p where length(trim(coalesce(p->>'display_name', ''))) not between 1 and 80) then
    raise exception 'Player names must contain 1 to 80 characters';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', display_name, 'photo_asset_id', photo_asset_id)), '[]'::jsonb)
    into old_photo_map from copa_team_players where team_id = target_team_id and photo_asset_id is not null;
  delete from copa_team_players where team_id = target_team_id;
  insert into copa_team_players (team_id, display_name, default_jersey_number, photo_asset_id)
  select target_team_id, trim(p->>'display_name'),
    case when coalesce(p->>'default_jersey_number', '') ~ '^\d{1,3}$' then (p->>'default_jersey_number')::smallint else null end,
    (select (old_photo->>'photo_asset_id')::uuid from jsonb_array_elements(old_photo_map) old_photo
      where lower(trim(old_photo->>'name')) = lower(trim(p->>'display_name')) limit 1)
  from jsonb_array_elements(roster) p;
  get diagnostics saved_count = row_count;
  return saved_count;
end;
$$;
revoke all on function copa_save_team_roster(uuid, jsonb) from public;
grant execute on function copa_save_team_roster(uuid, jsonb) to authenticated;

alter table copa_matches replica identity full;
do $$
begin
  alter publication supabase_realtime add table copa_matches;
exception
  when duplicate_object then null;
  when undefined_object then raise notice 'Realtime publication is not available; tournament pages will use server refreshes.';
end;
$$;
