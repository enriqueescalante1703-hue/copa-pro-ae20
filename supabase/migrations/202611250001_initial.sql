create extension if not exists pgcrypto;

create type app_role as enum ('public','scorer','referee','tournament_admin','organization_admin','super_admin');
create type tournament_status as enum ('draft','registration','active','finished','cancelled');
create type game_status as enum ('scheduled','preparation','live','finished','suspended','postponed');
create type roster_status as enum ('pending','approved','rejected','suspended');

create table organizations (
 id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null, logo_url text, created_at timestamptz default now()
);
create table profiles (
 id uuid primary key references auth.users(id) on delete cascade, full_name text, avatar_url text, role app_role not null default 'public', organization_id uuid references organizations(id), created_at timestamptz default now()
);
create table members (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, user_id uuid not null references profiles(id) on delete cascade, role app_role not null, created_at timestamptz default now(), unique(organization_id,user_id)
);
create table tournaments (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, name text not null, slug text not null, logo_url text, cover_url text, description text, organizer text, starts_at date, ends_at date, category text, branch text default 'mixta', competition_system text default 'round_robin', max_teams int default 16, status tournament_status default 'draft', rules jsonb default '{}'::jsonb, venues jsonb default '[]'::jsonb, created_at timestamptz default now(), unique(organization_id,slug)
);
create table tournament_categories (id uuid primary key default gen_random_uuid(), tournament_id uuid not null references tournaments(id) on delete cascade, name text not null, branch text, min_age int, max_age int);
create table teams (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, tournament_id uuid references tournaments(id) on delete set null, name text not null, slug text not null, logo_url text, photo_url text, description text, category text, coach text, delegate text, primary_uniform jsonb default '{}'::jsonb, visitor_uniform jsonb default '{}'::jsonb, created_at timestamptz default now(), unique(tournament_id,slug)
);
create table players (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, full_name text not null, photo_url text, birth_date date, document_id text, position text, height_cm int, weight_kg decimal(5,2), avatar_config jsonb default '{}'::jsonb, created_at timestamptz default now()
);
create table rosters (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references tournaments(id) on delete cascade, team_id uuid not null references teams(id) on delete cascade, player_id uuid not null references players(id) on delete cascade, jersey_number int, status roster_status default 'pending', uniform_override jsonb, unique(tournament_id,team_id,player_id)
);
create table player_avatars (id uuid primary key default gen_random_uuid(), player_id uuid not null references players(id) on delete cascade, config jsonb not null default '{}'::jsonb, preview_url text, updated_at timestamptz default now());
create table uniform_templates (id uuid primary key default gen_random_uuid(), organization_id uuid references organizations(id) on delete cascade, name text not null, config jsonb not null default '{}'::jsonb, created_at timestamptz default now());
create table team_uniforms (id uuid primary key default gen_random_uuid(), team_id uuid not null references teams(id) on delete cascade, name text not null, type text default 'local', config jsonb not null default '{}'::jsonb, created_at timestamptz default now());
create table venues (id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, name text not null, address text, capacity int);
create table referees (id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, profile_id uuid references profiles(id), full_name text not null);
create table tournament_stages (id uuid primary key default gen_random_uuid(), tournament_id uuid not null references tournaments(id) on delete cascade, name text not null, type text not null, sort_order int default 0);
create table groups (id uuid primary key default gen_random_uuid(), stage_id uuid not null references tournament_stages(id) on delete cascade, name text not null);
create table group_teams (group_id uuid references groups(id) on delete cascade, team_id uuid references teams(id) on delete cascade, primary key(group_id,team_id));
create table games (
 id uuid primary key default gen_random_uuid(), tournament_id uuid not null references tournaments(id) on delete cascade, stage_id uuid references tournament_stages(id), group_id uuid references groups(id), home_team_id uuid not null references teams(id), away_team_id uuid not null references teams(id), venue_id uuid references venues(id), referee_id uuid references referees(id), scheduled_at timestamptz, round int, status game_status default 'scheduled', home_score int default 0, away_score int default 0, period int default 1, period_seconds int default 600, possession_seconds int default 24, live_clock boolean default false, home_timeouts int default 5, away_timeouts int default 5, finished_at timestamptz, created_at timestamptz default now(), check(home_team_id<>away_team_id)
);
create table game_periods (id uuid primary key default gen_random_uuid(), game_id uuid not null references games(id) on delete cascade, period int not null, started_at timestamptz, ended_at timestamptz, unique(game_id,period));
create table game_events (
 id uuid primary key default gen_random_uuid(), game_id uuid not null references games(id) on delete cascade, team_id uuid references teams(id), player_id uuid references players(id), event_type text not null, period int not null default 1, points int default 0, payload jsonb default '{}'::jsonb, occurred_at timestamptz default now(), created_by uuid references profiles(id), reversed_at timestamptz
);
create table player_statistics (
 id uuid primary key default gen_random_uuid(), game_id uuid references games(id) on delete cascade, tournament_id uuid references tournaments(id) on delete cascade, player_id uuid not null references players(id) on delete cascade, team_id uuid references teams(id), points int default 0, rebounds int default 0, offensive_rebounds int default 0, defensive_rebounds int default 0, assists int default 0, steals int default 0, blocks int default 0, turnovers int default 0, fouls int default 0, minutes decimal(5,1) default 0, field_goals_made int default 0, field_goals_attempted int default 0, threes_made int default 0, threes_attempted int default 0, free_throws_made int default 0, free_throws_attempted int default 0, unique(game_id,player_id)
);
create table team_statistics (id uuid primary key default gen_random_uuid(), tournament_id uuid not null references tournaments(id) on delete cascade, team_id uuid not null references teams(id) on delete cascade, played int default 0, wins int default 0, losses int default 0, points_for int default 0, points_against int default 0, streak text, unique(tournament_id,team_id));
create table standings (id uuid primary key default gen_random_uuid(), tournament_id uuid not null references tournaments(id) on delete cascade, group_id uuid references groups(id) on delete cascade, team_id uuid not null references teams(id) on delete cascade, position int, played int default 0, wins int default 0, losses int default 0, points_for int default 0, points_against int default 0, ranking_points decimal(6,2) default 0, unique(tournament_id,group_id,team_id));
create table timeouts (id uuid primary key default gen_random_uuid(), game_id uuid not null references games(id) on delete cascade, team_id uuid not null references teams(id), period int not null, occurred_at timestamptz default now());
create table substitutions (id uuid primary key default gen_random_uuid(), game_id uuid not null references games(id) on delete cascade, team_id uuid not null references teams(id), player_in uuid references players(id), player_out uuid references players(id), period int not null, occurred_at timestamptz default now());

alter table organizations enable row level security;
alter table profiles enable row level security;
alter table tournaments enable row level security;
alter table teams enable row level security;
alter table players enable row level security;
alter table rosters enable row level security;
alter table games enable row level security;
alter table game_events enable row level security;
alter table standings enable row level security;

create policy "public read organizations" on organizations for select using(true);
create policy "public read tournaments" on tournaments for select using(true);
create policy "public read teams" on teams for select using(true);
create policy "public read players" on players for select using(true);
create policy "public read rosters" on rosters for select using(true);
create policy "public read games" on games for select using(true);
create policy "public read events" on game_events for select using(true);
create policy "public read standings" on standings for select using(true);
create policy "profiles own" on profiles for all using(auth.uid()=id) with check(auth.uid()=id);

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,full_name,role) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','Usuario'),'public') on conflict(id) do nothing; return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure handle_new_user();

insert into organizations(id,name,slug) values(gen_random_uuid(),'COPA PRO Demo','copa-pro-demo') on conflict do nothing;
