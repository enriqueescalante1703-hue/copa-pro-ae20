-- Let a club owner see only the tournament entries linked to their own club.
-- The RPC exposes a compact status summary without granting broad access to
-- private tournament rows or roster data.
create or replace function copa_list_team_tournaments(target_team_id uuid)
returns table (
  entry_id uuid,
  tournament_id uuid,
  tournament_name text,
  tournament_slug text,
  tournament_visibility text,
  tournament_status text,
  category_name text,
  entry_status text,
  roster_status text,
  roster_player_count bigint,
  starts_on date,
  ends_on date
)
language sql stable security definer set search_path = public as $$
  select e.id,
    t.id,
    t.name,
    t.slug,
    t.visibility,
    t.status::text,
    c.name,
    e.status::text,
    coalesce(latest_roster.status, 'not_started'),
    coalesce(latest_roster.player_count, 0),
    t.starts_on,
    t.ends_on
  from copa_teams tm
  join copa_entries e on e.team_id = tm.id
  join copa_tournaments t on t.id = e.tournament_id
  join copa_categories c on c.id = e.category_id
  left join lateral (
    select rv.status::text as status, count(rp.id) as player_count
    from copa_roster_versions rv
    left join copa_roster_players rp on rp.roster_version_id = rv.id
    where rv.entry_id = e.id
    group by rv.id, rv.status, rv.version_number
    order by rv.version_number desc
    limit 1
  ) latest_roster on true
  where tm.id = target_team_id and tm.owner_user_id = auth.uid()
  order by t.starts_on desc nulls last, t.created_at desc, c.sort_order, c.name;
$$;
revoke all on function copa_list_team_tournaments(uuid) from public, anon;
grant execute on function copa_list_team_tournaments(uuid) to authenticated;
