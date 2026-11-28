import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PublicHeader } from "@/components/public-header";
import { FollowToggle } from "@/components/follow-toggle";
import { LiveMatchList, type MatchDisplay } from "@/components/live-match-list";
import { findPublicTournament } from "@/lib/tournaments/public";
import { getDictionary, isLocale } from "@/app/[locale]/dictionaries";
import { requestTournamentEntry } from "@/lib/tournaments/registration-actions";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";

type Props = { locale: string; slug: string; query?: { requested?: string; error?: string } };

export async function TournamentDetail({ locale, slug, query }: Props) {
  if (!isLocale(locale)) notFound();
  const tournament = await findPublicTournament(slug);
  if (!tournament) notFound();
  const copy = getDictionary(locale);
  const spanish = locale === "es";
  const requestHeaders = await headers();
  const viewerTimezone = inferTimezone(requestHeaders, requestHeaders.get("x-vercel-ip-country"));
  const supabase = await createClient();
  const [{ data: categories }, { data: matches }, { data: entries }] = await Promise.all([
    supabase.from("copa_categories").select("id,name,division").eq("tournament_id", tournament.id).order("sort_order"),
    supabase.from("copa_matches").select("id,category_id,home_entry_id,away_entry_id,scheduled_at,timezone_iana,venue_name,round_label,status,score")
      .eq("tournament_id", tournament.id).order("scheduled_at", { ascending: true }).limit(80),
    supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name,status,category_id").eq("tournament_id", tournament.id).eq("status", "accepted").order("created_at"),
  ]);

  const entryIds = (entries ?? []).map((entry) => entry.id);
  const { data: rosterVersions } = entryIds.length && tournament.rosters_public
    ? await supabase.from("copa_roster_versions").select("id,entry_id,version_number").in("entry_id", entryIds).in("status", ["approved", "locked"]).order("version_number", { ascending: false })
    : { data: [] };
  const rosterVersionIds = (rosterVersions ?? []).map((version) => version.id);
  const { data: rosterPlayers } = rosterVersionIds.length
    ? await supabase.from("copa_roster_players").select("id,player_key,roster_version_id,display_name,jersey_number,photo_asset_id").in("roster_version_id", rosterVersionIds).order("jersey_number")
    : { data: [] };
  const publicPhotoAssetIds = tournament.roster_photos_public
    ? (rosterPlayers ?? []).map((player) => player.photo_asset_id).filter((assetId): assetId is string => Boolean(assetId))
    : [];
  const { data: publicPhotoAssets } = publicPhotoAssetIds.length
    ? await supabase.from("copa_media_assets").select("id,storage_path").in("id", publicPhotoAssetIds)
    : { data: [] };
  const publicPhotoUrlByAsset = new Map<string, string>();
  for (const asset of publicPhotoAssets ?? []) {
    const { data } = await supabase.storage.from("copa-media").createSignedUrl(asset.storage_path, 3600);
    if (data?.signedUrl) publicPhotoUrlByAsset.set(asset.id, data.signedUrl);
  }
  const { data: playerStatistics } = rosterVersionIds.length
    ? await supabase.from("copa_player_statistics").select("roster_player_id,stats").eq("tournament_id", tournament.id)
    : { data: [] };
  const statsByPlayer = new Map((playerStatistics ?? []).map((stat) => [stat.roster_player_id, stat.stats as Record<string, unknown>]));
  const entryNames = new Map((entries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    const name = typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name;
    return [entry.id, name || (spanish ? "Equipo" : "Team")];
  }));
  const latestRosterVersionByEntry = new Map<string, string>();
  for (const version of rosterVersions ?? []) if (!latestRosterVersionByEntry.has(version.entry_id)) latestRosterVersionByEntry.set(version.entry_id, version.id);
  const { data: standings } = await supabase.from("copa_team_standings")
    .select("id,category_id,entry_id,group_key,rank,played,wins,draws,losses,sport_totals,tiebreak_values")
    .eq("tournament_id", tournament.id).order("group_key").order("rank", { ascending: true });
  const rosterPlayersByEntry = new Map<string, { id: string; name: string; number: number | null; photoUrl?: string }[]>();
  for (const player of rosterPlayers ?? []) {
    const version = (rosterVersions ?? []).find((candidate) => candidate.id === player.roster_version_id);
    if (!version || latestRosterVersionByEntry.get(version.entry_id) !== version.id) continue;
    rosterPlayersByEntry.set(version.entry_id, [...(rosterPlayersByEntry.get(version.entry_id) ?? []), {
      id: player.id, name: player.display_name, number: player.jersey_number,
      photoUrl: player.photo_asset_id ? publicPhotoUrlByAsset.get(player.photo_asset_id) : undefined,
    }]);
  }
  const statNames: Record<string, string> = tournament.sport === "football"
    ? spanish ? { goals: "Goles", assist: "Asistencias", yellow_cards: "Amarillas", red_cards: "Rojas" } : { goals: "Goals", assist: "Assists", yellow_cards: "Yellow cards", red_cards: "Red cards" }
    : tournament.sport === "basketball"
      ? spanish ? { points: "Puntos", rebound: "Rebotes", assist: "Asistencias", steal: "Robos", block: "Bloqueos" } : { points: "Points", rebound: "Rebounds", assist: "Assists", steal: "Steals", block: "Blocks" }
      : spanish ? { runs: "Carreras", home_runs: "Jonrones", hit: "Hits", rbi: "RBI", strikeout: "Ponches" } : { runs: "Runs", home_runs: "Home runs", hit: "Hits", rbi: "RBI", strikeout: "Strikeouts" };
  const primaryStatKey = tournament.sport === "football" ? "goals" : tournament.sport === "basketball" ? "points" : "runs";
  const leaderboard = new Map<string, { id: string; name: string; team: string; stat: number }>();
  for (const player of rosterPlayers ?? []) {
    const version = (rosterVersions ?? []).find((candidate) => candidate.id === player.roster_version_id);
    const stat = Number(statsByPlayer.get(player.id)?.[primaryStatKey] ?? 0);
    if (!version || stat <= 0) continue;
    const current = leaderboard.get(player.player_key);
    leaderboard.set(player.player_key, {
      id: player.player_key,
      name: !current || latestRosterVersionByEntry.get(version.entry_id) === version.id ? player.display_name : current.name,
      team: entryNames.get(version.entry_id) ?? "Team",
      stat: (current?.stat ?? 0) + stat,
    });
  }
  const topPlayers = [...leaderboard.values()].sort((a, b) => b.stat - a.stat || a.name.localeCompare(b.name)).slice(0, 8);
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, category.name]));
  const path = `/${locale}/${spanish ? "torneos" : "tournaments"}/${tournament.slug}`;
  const matchRows: MatchDisplay[] = (matches ?? []).map((match) => ({
    id: match.id,
    categoryName: categoryNames.get(match.category_id) ?? (spanish ? "Categoría" : "Category"),
    homeName: match.home_entry_id ? entryNames.get(match.home_entry_id) ?? (spanish ? "Equipo" : "Team") : spanish ? "Por definir" : "TBD",
    awayName: match.away_entry_id ? entryNames.get(match.away_entry_id) ?? (spanish ? "Equipo" : "Team") : spanish ? "Por definir" : "TBD",
    scheduledAt: match.scheduled_at,
    timezone: match.timezone_iana || tournament.timezone_iana || "UTC",
    venue: match.venue_name,
    roundLabel: match.round_label,
    status: match.status,
    score: match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {},
    detailHref: `${path}/${spanish ? "partidos" : "matches"}/${match.id}`,
  }));
  const sport = tournament.sport === "football" ? spanish ? "Fútbol" : "Football"
    : tournament.sport === "basketball" ? spanish ? "Baloncesto" : "Basketball" : spanish ? "Béisbol" : "Baseball";
  const dateFormat = (value: string | null, options?: Intl.DateTimeFormatOptions) => value
    ? new Intl.DateTimeFormat(locale, options ?? { dateStyle: "medium", timeZone: viewerTimezone }).format(new Date(value))
    : null;
  const followLabels = spanish
    ? { follow: "Seguir torneo", following: "Siguiendo", unavailable: "No se pudo guardar en este navegador." }
    : { follow: "Follow tournament", following: "Following", unavailable: "Could not save in this browser." };
  const { data: { user } } = await supabase.auth.getUser();
  const { data: ownerTeams } = user && tournament.registration_mode !== "invitation" && tournament.status === "registration"
    ? await supabase.from("copa_teams").select("id,name").eq("owner_user_id", user.id).eq("sport", tournament.sport).order("name")
    : { data: [] };
  const applicationAction = requestTournamentEntry.bind(null, locale, tournament.slug, tournament.id);
  const registrationMessage = query?.requested ? spanish ? "Solicitud enviada. El organizador la revisará." : "Request sent. The organizer will review it."
    : query?.error === "closed" ? spanish ? "La inscripción no está abierta." : "Registration is closed."
      : query?.error === "team" ? spanish ? "Elige un equipo válido de este deporte y categoría." : "Choose a valid team for this sport and category."
        : query?.error === "already" ? spanish ? "Ya enviaste una solicitud para este torneo." : "You already requested entry to this tournament."
          : "";

  return (
    <main className="public-home tournament-detail-page">
      <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />
      <Link className="detail-back" href={`/${locale}/portal`}><ArrowLeft size={15} />{copy.nav.tournaments}</Link>
      <section className="tournament-detail-hero">
        <div className="detail-title-copy">
          <span className={`tournament-sport sport-${tournament.sport}`}>{sport}</span>
          <p className="tournament-discipline">{tournament.discipline}</p>
          <h1>{tournament.name}</h1>
          <p className="detail-date">{dateFormat(tournament.starts_on)}{tournament.ends_on && ` — ${dateFormat(tournament.ends_on)}`}</p>
          {tournament.description && <p className="detail-description">{tournament.description}</p>}
        </div>
        <div className="detail-follow"><FollowToggle tournament={{ tournamentId: tournament.id, name: tournament.name, sport, href: path }} labels={followLabels} /></div>
      </section>

      {tournament.status === "registration" && tournament.registration_mode !== "invitation" && <section className="detail-section registration-section">
        <div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "INSCRIPCIONES" : "REGISTRATION"}</p><h2>{spanish ? "Solicitar participación" : "Request entry"}</h2><p>{spanish ? "El organizador revisará la solicitud y administrará la plantilla del torneo." : "The organizer reviews each request and manages the tournament roster."}</p></div></div>
        {registrationMessage && <p className="organizer-flash" role="status">{registrationMessage}</p>}
        {user ? ownerTeams?.length ? <form className="application-form" action={applicationAction}>
          <label className="kit-field"><span>{spanish ? "Tu equipo" : "Your team"}</span><select name="team_id" required>{ownerTeams.map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label>
          <label className="kit-field"><span>{spanish ? "Categoría" : "Category"}</span><select name="category_id" required>{(categories ?? []).map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <button className="kit-button primary" type="submit">{spanish ? "Enviar solicitud" : "Submit request"}</button>
        </form> : <div className="detail-empty"><p>{spanish ? "Crea un equipo de este deporte para solicitar una plaza." : "Create a team in this sport before requesting entry."}</p><Link className="kit-button primary" href={`/${locale}/admin/equipos/nuevo`}>{spanish ? "Crear equipo" : "Create team"}</Link></div>
          : <Link className="kit-button primary" href={`/${locale}/login?next=${encodeURIComponent(path)}`}>{spanish ? "Ingresar para solicitar plaza" : "Sign in to request entry"}</Link>}
      </section>}

      <section className="detail-section">
        <div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "CALENDARIO Y MARCADORES" : "SCHEDULE AND SCORES"}</p><h2>{spanish ? "Partidos" : "Matches"}</h2></div></div>
        {matchRows.length ? <LiveMatchList tournamentId={tournament.id} locale={locale} viewerTimezone={viewerTimezone} matches={matchRows} /> : <div className="detail-empty"><Trophy size={20} /><p>{spanish ? "El organizador todavía no ha publicado partidos." : "The organizer has not published matches yet."}</p></div>}
      </section>

      {standings?.length ? <section className="detail-section"><div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "CLASIFICACIÓN" : "STANDINGS"}</p><h2>{spanish ? "Tabla de posiciones" : "League table"}</h2></div></div><div className="standings-group-list">{Array.from(new Set(standings.map((row) => row.group_key))).map((groupKey) => <div className="standings-table-wrap" key={groupKey}>{groupKey !== "overall" && <h3>{spanish ? `Grupo ${groupKey}` : `Group ${groupKey}`}</h3>}<table className="standings-table"><thead><tr><th>#</th><th>{spanish ? "Equipo" : "Team"}</th><th>{spanish ? "PJ" : "P"}</th><th>{spanish ? "G" : "W"}</th><th>{spanish ? "E" : "D"}</th><th>{spanish ? "P" : "L"}</th>{tournament.sport === "football" && <th>Pts</th>}<th>{spanish ? "A favor" : "Scored"}</th><th>{spanish ? "Diferencia" : "Diff."}</th></tr></thead><tbody>{standings.filter((row) => row.group_key === groupKey).map((row) => { const totals = row.sport_totals && typeof row.sport_totals === "object" ? row.sport_totals as Record<string, unknown> : {}; const tieValues = row.tiebreak_values && typeof row.tiebreak_values === "object" ? row.tiebreak_values as Record<string, unknown> : {}; return <tr key={row.id}><td>{row.rank ?? "—"}</td><th scope="row">{entryNames.get(row.entry_id) ?? (spanish ? "Equipo" : "Team")}</th><td>{row.played}</td><td>{row.wins}</td><td>{row.draws}</td><td>{row.losses}</td>{tournament.sport === "football" && <td>{String(tieValues.league_points ?? (row.wins * 3 + row.draws))}</td>}<td>{String(totals.scored ?? 0)}</td><td>{String(totals.difference ?? 0)}</td></tr>; })}</tbody></table></div>)}</div></section> : null}

      <section className="detail-section">
        <div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "PARTICIPANTES" : "PARTICIPANTS"}</p><h2>{spanish ? "Equipos" : "Teams"}</h2></div></div>
        {entries?.length ? <div className="public-team-list">{entries.map((entry) => {
          const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
          const teamName = typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name ?? (spanish ? "Equipo" : "Team");
          const players = rosterPlayersByEntry.get(entry.id) ?? [];
          return <article className="public-team-card" key={entry.id}><h3>{teamName}</h3><span>{categories?.find((category) => category.id === entry.category_id)?.name}</span>
            {tournament.rosters_public && players.length > 0 && <ul>{players.map((player) => {
              const stats = statsByPlayer.get(player.id) ?? {};
              const highlighted = Object.entries(statNames).filter(([key]) => Number(stats[key] ?? 0) > 0);
              return <li key={player.id}><span className="public-player-name">{player.photoUrl && <img src={player.photoUrl} alt="" loading="lazy" />}{player.number !== null && <b>{player.number}</b>}{player.name}</span>{highlighted.length > 0 && <small>{highlighted.map(([key, label]) => `${label} ${stats[key]}`).join(" · ")}</small>}</li>;
            })}</ul>}
          </article>;
        })}</div> : <div className="detail-empty"><p>{spanish ? "Los equipos aparecerán cuando el organizador los agregue." : "Teams will appear once the organizer adds them."}</p></div>}
      </section>

      {topPlayers.length > 0 && <section className="detail-section player-leaders-section"><div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "LÍDERES INDIVIDUALES" : "INDIVIDUAL LEADERS"}</p><h2>{spanish ? `Líderes en ${statNames[primaryStatKey]}` : `Leaders in ${statNames[primaryStatKey]}`}</h2></div></div><ol className="player-leader-list">{topPlayers.map((player, index) => <li key={player.id}><b>{String(index + 1).padStart(2, "0")}</b><span><strong>{player.name}</strong><small>{player.team}</small></span><em>{player.stat}</em></li>)}</ol></section>}

      <section className="detail-section categories-section">
        <div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "COMPETENCIA" : "COMPETITION"}</p><h2>{spanish ? "Categorías" : "Categories"}</h2></div></div>
        {categories?.length ? <ul className="category-list">{categories.map((category) => <li key={category.id}><span>{category.name}</span>{category.division && <small>{category.division}</small>}</li>)}</ul> : <div className="detail-empty"><p>{spanish ? "Las categorías se anunciarán aquí." : "Categories will be listed here."}</p></div>}
      </section>
    </main>
  );
}
