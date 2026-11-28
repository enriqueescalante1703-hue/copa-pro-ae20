-- Basketball games must have a decisive result; organizers can keep scoring in
-- overtime before finalizing the match.
create or replace function copa_require_decisive_basketball_result()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  match_sport copa_sport;
  home_score integer;
  away_score integer;
begin
  if new.status <> 'finished' then return new; end if;
  select sport into match_sport from copa_tournaments where id = new.tournament_id;
  if match_sport = 'basketball' then
    home_score := coalesce((new.score->>'home')::integer, (new.score->>'home_score')::integer, 0);
    away_score := coalesce((new.score->>'away')::integer, (new.score->>'away_score')::integer, 0);
    if home_score = away_score then raise exception 'Basketball games need overtime until one team leads'; end if;
  end if;
  return new;
end;
$$;
revoke all on function copa_require_decisive_basketball_result() from public;
create trigger copa_basketball_final_score_must_decide
before insert or update of status on copa_matches for each row
execute function copa_require_decisive_basketball_result();
