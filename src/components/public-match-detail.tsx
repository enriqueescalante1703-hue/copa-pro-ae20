import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, Flag, Radio } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PublicHeader } from "@/components/public-header";
import { LiveMatchList, type MatchDisplay } from "@/components/live-match-list";
import { findPublicTournament } from "@/lib/tournaments/public";
import { getDictionary, isLocale } from "@/app/[locale]/dictionaries";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";
import { BaseballLineScore } from "@/components/baseball-line-score";

export async function PublicMatchDetail({ locale, slug, matchId }: { locale: string; slug: string; matchId: string }) {
  if (!isLocale(locale)) notFound();
  const tournament = await findPublicTournament(slug);
  if (!tournament) notFound();
  const copy = getDictionary(locale);
  const spanish = locale === "es";
  const requestHeaders = await headers();
  const viewerTimezone = inferTimezone(requestHeaders, requestHeaders.get("x-vercel-ip-country"));
  const supabase = await createClient();
  const { data: match } = await supabase.from("copa_matches")
    .select("id,tournament_id,category_id,home_entry_id,away_entry_id,scheduled_at,timezone_iana,venue_name,round_label,status,score,sport_state")
    .eq("id", matchId).eq("tournament_id", tournament.id).maybeSingle();
  if (!match) notFound();

  const entryIds = [match.home_entry_id, match.away_entry_id].filter((id): id is string => Boolean(id));
  const [{ data: entries }, { data: category }] = await Promise.all([
    entryIds.length ? supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name").in("id", entryIds) : Promise.resolve({ data: [] }),
    supabase.from("copa_categories").select("id,name").eq("id", match.category_id).maybeSingle(),
  ]);
  const entryNames = new Map((entries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    return [entry.id, (typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name) ?? (spanish ? "Equipo" : "Team")];
  }));
  const display: MatchDisplay = {
    id: match.id,
    categoryName: category?.name ?? (spanish ? "Categoría" : "Category"),
    homeName: match.home_entry_id ? entryNames.get(match.home_entry_id) ?? (spanish ? "Equipo" : "Team") : spanish ? "Por definir" : "TBD",
    awayName: match.away_entry_id ? entryNames.get(match.away_entry_id) ?? (spanish ? "Equipo" : "Team") : spanish ? "Por definir" : "TBD",
    scheduledAt: match.scheduled_at,
    timezone: match.timezone_iana || tournament.timezone_iana || "UTC",
    venue: match.venue_name,
    roundLabel: match.round_label,
    status: match.status,
    score: match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {},
  };
  const { data: events } = tournament.rosters_public
    ? await supabase.from("copa_match_events").select("id,event_type,period_label,game_clock_seconds,occurred_at,roster_player_id,payload")
      .eq("match_id", match.id).is("retracted_at", null).order("occurred_at", { ascending: false }).limit(100)
    : { data: [] };
  const playerIds = [...new Set((events ?? []).map((event) => event.roster_player_id).filter((id): id is string => Boolean(id)))];
  const { data: players } = playerIds.length
    ? await supabase.from("copa_roster_players").select("id,display_name,jersey_number").in("id", playerIds)
    : { data: [] };
  const playerNames = new Map((players ?? []).map((player) => [player.id, player.jersey_number === null ? player.display_name : `${player.jersey_number} · ${player.display_name}`]));
  const eventLabels: Record<string, string> = spanish ? {
    goal: "Gol", penalty_goal: "Gol de penal", own_goal: "Autogol", yellow_card: "Tarjeta amarilla", red_card: "Tarjeta roja", assist: "Asistencia", save: "Atajada", shot: "Tiro", foul: "Falta", substitution: "Cambio",
    score_1: "Tiro libre", score_2: "Canasta", score_3: "Triple", rebound: "Rebote", steal: "Robo", block: "Bloqueo", turnover: "Pérdida", timeout: "Tiempo fuera",
    inning_end: "Fin de mitad de entrada", run: "Carrera", home_run: "Jonrón", hit: "Hit", rbi: "RBI", walk: "Base por bolas", strikeout: "Ponche", error: "Error", stolen_base: "Base robada",
  } : {
    goal: "Goal", penalty_goal: "Penalty goal", own_goal: "Own goal", yellow_card: "Yellow card", red_card: "Red card", assist: "Assist", save: "Save", shot: "Shot", foul: "Foul", substitution: "Substitution",
    score_1: "Free throw", score_2: "Two point shot", score_3: "Three point shot", rebound: "Rebound", steal: "Steal", block: "Block", turnover: "Turnover", timeout: "Timeout",
    inning_end: "End of half-inning", run: "Run", home_run: "Home run", hit: "Hit", rbi: "RBI", walk: "Walk", strikeout: "Strikeout", error: "Error", stolen_base: "Stolen base",
  };
  const sideName = (payload: unknown) => {
    const side = payload && typeof payload === "object" ? (payload as Record<string, unknown>).side : null;
    return side === "home" ? display.homeName : side === "away" ? display.awayName : "";
  };
  const tournamentHref = `/${locale}/${spanish ? "torneos" : "tournaments"}/${tournament.slug}`;
  const statusLabel = match.status === "live" ? spanish ? "EN VIVO" : "LIVE"
    : match.status === "paused" ? spanish ? "EN PAUSA" : "PAUSED"
      : match.status === "finished" ? spanish ? "FINALIZADO" : "FINAL"
        : match.status === "scheduled" ? spanish ? "PROGRAMADO" : "SCHEDULED"
          : match.status === "postponed" ? spanish ? "APLAZADO" : "POSTPONED"
            : match.status === "cancelled" ? spanish ? "CANCELADO" : "CANCELLED" : match.status.toUpperCase();

  return <main className="public-home public-match-page">
    <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />
    <Link className="detail-back" href={tournamentHref}><ArrowLeft size={15} />{tournament.name}</Link>
    <header className="public-match-heading">
      <div><p className="section-kicker">{tournament.name}{category?.name ? ` · ${category.name}` : ""}</p><h1>{match.round_label ?? (spanish ? "Partido" : "Match")}</h1><p>{match.venue_name ?? (spanish ? "Sede por confirmar" : "Venue to be confirmed")}</p><p className="match-hub-timezone">{spanish ? `Horas en tu zona aproximada: ${viewerTimezone}.` : `Times shown in your approximate local zone: ${viewerTimezone}.`}</p></div>
      <span className={`tournament-state${match.status === "live" ? " is-live" : ""}`}>{match.status === "live" && <Radio size={13} />}{statusLabel}</span>
    </header>
    <section className="detail-section public-match-score-section">
      <div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "MARCADOR" : "SCOREBOARD"}</p><h2>{spanish ? "Seguimiento del partido" : "Match tracker"}</h2></div></div>
      <LiveMatchList tournamentId={tournament.id} locale={locale} viewerTimezone={viewerTimezone} matches={[display]} />
      {tournament.sport === "baseball" && <BaseballLineScore value={match.sport_state && typeof match.sport_state === "object" && (match.sport_state as Record<string, unknown>).baseball && typeof (match.sport_state as Record<string, unknown>).baseball === "object" ? ((match.sport_state as Record<string, unknown>).baseball as Record<string, unknown>).line_score : null} locale={locale} homeName={display.homeName} awayName={display.awayName} />}
    </section>
    <section className="detail-section public-event-section">
      <div className="detail-section-heading"><div><p className="section-kicker">{spanish ? "CRONOLOGÍA" : "PLAY BY PLAY"}</p><h2>{spanish ? "Acciones del partido" : "Match events"}</h2></div></div>
      {!tournament.rosters_public
        ? <div className="detail-empty"><Flag size={19} /><p>{spanish ? "El marcador en vivo está disponible. El organizador mantiene privada la actividad individual." : "The live score is available. The organizer keeps player activity private."}</p></div>
        : events?.length ? <ol className="match-event-feed">{events.map((event) => <li key={event.id}>
          <time>{new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: viewerTimezone }).format(new Date(event.occurred_at))}</time>
          <span>{event.period_label ?? (spanish ? "Partido" : "Match")}</span>
          <div><strong>{event.roster_player_id ? playerNames.get(event.roster_player_id) : ""}</strong><span>{sideName(event.payload)}</span><b>{eventLabels[event.event_type] ?? event.event_type.replaceAll("_", " ")}</b>{event.payload && typeof event.payload === "object" && (event.payload as Record<string, unknown>).corrected_event === true && <i className="event-corrected-public">{spanish ? "Corregido" : "Corrected"}</i>}</div>
          <small>{event.game_clock_seconds !== null ? `${Math.floor(event.game_clock_seconds / 60)}:${String(event.game_clock_seconds % 60).padStart(2, "0")}` : ""}</small>
        </li>)}</ol> : <div className="detail-empty"><Flag size={19} /><p>{spanish ? "Las acciones aparecerán aquí cuando el organizador las registre." : "Events will appear here as the organizer records them."}</p></div>}
    </section>
  </main>;
}
