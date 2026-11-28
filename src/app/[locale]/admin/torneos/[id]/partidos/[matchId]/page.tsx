import Link from "next/link";
import { ArrowLeft, Check, CirclePause, CirclePlay, Flag, Radio } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";
import { changeMatchStatus, updateTournamentMatchSchedule } from "../../actions";
import { isoToLocalDateTime } from "@/lib/i18n/local-date-time";
import { LiveOperator } from "@/components/organizer/live-operator";
import { EventCorrectionControl } from "@/components/organizer/event-correction-control";
import { BaseballLineScore } from "@/components/baseball-line-score";

export default async function MatchControlPage({ params, searchParams }: {
  params: Promise<{ locale: string; id: string; matchId: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const [{ locale, id, matchId }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const [{ data: tournament }, { data: match }] = await Promise.all([
    supabase.from("copa_tournaments").select("id,name,sport").eq("id", id).maybeSingle(),
    supabase.from("copa_matches").select("id,category_id,home_entry_id,away_entry_id,home_roster_version_id,away_roster_version_id,scheduled_at,timezone_iana,venue_name,round_label,status,score,sport_state").eq("id", matchId).eq("tournament_id", id).maybeSingle(),
  ]);
  if (!tournament || !match) notFound();
  const entryIds = [match.home_entry_id, match.away_entry_id].filter((value): value is string => Boolean(value));
  const { data: entries } = entryIds.length ? await supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name").in("id", entryIds) : { data: [] };
  const entryNames = new Map((entries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    return [entry.id, (typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name) ?? (spanish ? "Equipo" : "Team")];
  }));
  const versionIds = [match.home_roster_version_id, match.away_roster_version_id].filter((value): value is string => Boolean(value));
  const { data: versions } = versionIds.length ? await supabase.from("copa_roster_versions").select("id,entry_id")
    .in("id", versionIds) : { data: [] };
  const [{ data: players }, { data: events }, { data: corrections }] = await Promise.all([
    versionIds.length ? supabase.from("copa_roster_players").select("id,roster_version_id,display_name,jersey_number").in("roster_version_id", versionIds).order("jersey_number") : Promise.resolve({ data: [] }),
    supabase.from("copa_match_events").select("id,event_type,period_label,inning_number,game_clock_seconds,payload,occurred_at,roster_player_id").eq("match_id", matchId).order("occurred_at", { ascending: false }).limit(50),
    supabase.from("copa_match_event_corrections").select("id,original_event_id,replacement_event_id,correction_reason,created_at").eq("match_id", matchId).order("created_at", { ascending: false }),
  ]);
  const correctionByEvent = new Map((corrections ?? []).map((correction) => [correction.original_event_id, correction]));
  const correctionOriginByReplacement = new Map((corrections ?? []).flatMap((correction) => correction.replacement_event_id
    ? [[correction.replacement_event_id, correction.original_event_id] as const] : []));
  const playerNames = new Map((players ?? []).map((player) => [player.id, player.jersey_number === null ? player.display_name : `${player.jersey_number} · ${player.display_name}`]));
  const playersForOperator = (players ?? []).flatMap((player) => {
    const version = (versions ?? []).find((item) => item.id === player.roster_version_id);
    return version ? [{ id: player.id, entryId: version.entry_id, name: player.display_name, number: player.jersey_number }] : [];
  });
  const statusAction = changeMatchStatus.bind(null, locale, id, matchId);
  const scheduleAction = updateTournamentMatchSchedule.bind(null, locale, id, matchId);
  const score = match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {};
  const eventLabels: Record<string, string> = spanish ? {
    goal: "Gol", penalty_goal: "Gol de penal", own_goal: "Autogol", yellow_card: "Tarjeta amarilla", red_card: "Tarjeta roja", assist: "Asistencia", save: "Atajada", shot: "Tiro", foul: "Falta", substitution: "Cambio",
    score_1: "Tiro libre", score_2: "Canasta", score_3: "Triple", rebound: "Rebote", steal: "Robo", block: "Bloqueo", turnover: "Pérdida", timeout: "Tiempo fuera",
    inning_end: "Fin de mitad de entrada", run: "Carrera", home_run: "Jonrón", hit: "Hit", rbi: "RBI", walk: "Base por bolas", strikeout: "Ponche", error: "Error", stolen_base: "Base robada",
  } : {
    goal: "Goal", penalty_goal: "Penalty goal", own_goal: "Own goal", yellow_card: "Yellow card", red_card: "Red card", assist: "Assist", save: "Save", shot: "Shot", foul: "Foul", substitution: "Substitution",
    score_1: "Free throw", score_2: "Two-point shot", score_3: "Three-point shot", rebound: "Rebound", steal: "Steal", block: "Block", turnover: "Turnover", timeout: "Timeout",
    inning_end: "End of half-inning", run: "Run", home_run: "Home run", hit: "Hit", rbi: "RBI", walk: "Walk", strikeout: "Strikeout", error: "Error", stolen_base: "Stolen base",
  };
  const sideName = (payload: unknown) => {
    const side = payload && typeof payload === "object" ? (payload as Record<string, unknown>).side : null;
    return side === "home" ? entryNames.get(match.home_entry_id ?? "") : entryNames.get(match.away_entry_id ?? "");
  };
  const approvedRosterEntries = new Set((versions ?? []).map((version) => version.entry_id));
  const hasApprovedRosters = Boolean(match.home_entry_id && match.away_entry_id
    && approvedRosterEntries.has(match.home_entry_id) && approvedRosterEntries.has(match.away_entry_id));
  const errorMessage = query.error === "teams" ? spanish ? "Este cruce espera al ganador de una ronda anterior." : "This fixture is waiting for a previous-round winner."
    : query.error === "roster" ? spanish ? "Aprueba las dos plantillas de esta edición antes de iniciar o reanudar el partido." : "Approve both tournament rosters before starting or resuming the match."
      : query.error === "overtime" ? spanish ? "El baloncesto no termina empatado. Reanuda el partido, registra la prórroga y finalízalo cuando haya un ganador." : "Basketball cannot finish tied. Resume the match, record overtime and finalize it when there is a winner."
    : query.error === "status" ? spanish ? "No se pudo cambiar el estado del partido." : "Could not change the match status." : "";
  const hasTeams = Boolean(match.home_entry_id && match.away_entry_id);
  const scheduleMessage = query.error === "schedule" ? spanish ? "Revisa la fecha y vuelve a guardar." : "Check the date and try again."
    : query.error === "schedule_locked" ? spanish ? "Solo puedes reprogramar un partido que aún no ha empezado." : "Only a match that has not started can be rescheduled."
      : query.saved ? spanish ? "Calendario actualizado." : "Schedule updated." : "";
  const spanishStatus = match.status === "scheduled" ? "Programado" : match.status === "live" ? "En vivo" : match.status === "paused" ? "En pausa" : match.status === "finished" ? "Finalizado" : match.status;
  const englishStatus = match.status === "scheduled" ? "Scheduled" : match.status === "live" ? "Live" : match.status === "paused" ? "Paused" : match.status === "finished" ? "Finished" : match.status;

  return <main className="organizer-page">
    <Link href={`/${locale}/admin/torneos/${id}/partidos`} className="organizer-back"><ArrowLeft size={15} />{spanish ? "Calendario" : "Schedule"}</Link>
    <header className="match-control-heading"><div><p className="section-kicker">{tournament.name} · {match.round_label ?? (spanish ? "PARTIDO" : "MATCH")}</p><h1>{entryNames.get(match.home_entry_id ?? "") ?? (spanish ? "Local" : "Home")} <span>vs</span> {entryNames.get(match.away_entry_id ?? "") ?? (spanish ? "Visitante" : "Away")}</h1><p>{match.scheduled_at ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: match.timezone_iana || "UTC" }).format(new Date(match.scheduled_at)) : spanish ? "Hora por definir" : "Time to be set"}{match.venue_name ? ` · ${match.venue_name}` : ""}</p></div><span className={`tournament-state${match.status === "live" ? " is-live" : ""}`}>{match.status === "live" && <Radio size={13} />}{spanish ? spanishStatus : englishStatus}</span></header>
    {errorMessage && <p className="organizer-flash is-error" role="alert">{errorMessage}</p>}
    {scheduleMessage && <p className={`organizer-flash${query.error ? " is-error" : ""}`} role="status">{scheduleMessage}</p>}
    {["scheduled", "postponed"].includes(match.status) && <section className="organizer-section match-schedule-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "PROGRAMACIÓN" : "SCHEDULING"}</p><h2>{spanish ? "Fecha, sede y ronda" : "Date, venue and round"}</h2><p>{spanish ? `Hora local del torneo: ${match.timezone_iana || "UTC"}.` : `Tournament local time: ${match.timezone_iana || "UTC"}.`}</p></div></div><form className="match-schedule-form" action={scheduleAction}>
      <label className="kit-field"><span>{spanish ? "Fecha y hora" : "Date and time"}</span><input type="datetime-local" name="scheduled_at" defaultValue={isoToLocalDateTime(match.scheduled_at, match.timezone_iana || "UTC")} /></label>
      <label className="kit-field"><span>{spanish ? "Jornada o ronda" : "Round"}</span><input name="round_label" maxLength={80} defaultValue={match.round_label ?? ""} /></label>
      <label className="kit-field"><span>{spanish ? "Sede" : "Venue"}</span><input name="venue_name" maxLength={120} defaultValue={match.venue_name ?? ""} /></label>
      <button className="kit-button primary" type="submit">{spanish ? "Guardar programación" : "Save schedule"}</button>
    </form></section>}
    {match.status === "scheduled" && <form className="match-start-bar" action={statusAction}><span>{!hasTeams ? spanish ? "Este cruce se habilita cuando termine la ronda anterior." : "This fixture unlocks when the previous round is complete." : !hasApprovedRosters ? spanish ? "Aprueba ambas plantillas para habilitar el partido." : "Approve both rosters to enable the match." : spanish ? "Todo listo para iniciar el marcador en vivo." : "Ready to start live scoring."}</span>{hasTeams && <button className="kit-button primary" name="status" value="live" disabled={!hasApprovedRosters}><CirclePlay size={15} />{spanish ? "Iniciar partido" : "Start match"}</button>}</form>}
    {(match.status === "live" || match.status === "paused") && <>
      <div className="match-status-actions">
        {match.status === "live" && <form action={statusAction}><button className="kit-button secondary" name="status" value="paused"><CirclePause size={15} />{spanish ? "Pausar" : "Pause"}</button></form>}
        {match.status === "paused" && <form action={statusAction}><button className="kit-button primary" name="status" value="live" disabled={!hasApprovedRosters}><CirclePlay size={15} />{spanish ? "Reanudar" : "Resume"}</button></form>}
        <form action={statusAction}><button className="kit-button secondary" name="status" value="finished"><Check size={15} />{spanish ? "Finalizar partido" : "Finish match"}</button></form>
      </div>
      {match.status === "live" ? <LiveOperator locale={locale} endpoint={`/${locale}/admin/torneos/${id}/partidos/${matchId}/events`} sport={tournament.sport} homeEntryId={match.home_entry_id} awayEntryId={match.away_entry_id} homeName={entryNames.get(match.home_entry_id ?? "") ?? (spanish ? "Local" : "Home")} awayName={entryNames.get(match.away_entry_id ?? "") ?? (spanish ? "Visitante" : "Away")} players={playersForOperator} score={score} sportState={match.sport_state && typeof match.sport_state === "object" ? match.sport_state as Record<string, unknown> : {}} />
        : <div className="match-paused-score"><strong>{String(score.home ?? 0)} : {String(score.away ?? 0)}</strong><span>{spanish ? "Partido en pausa" : "Match paused"}</span></div>}
    </>}
    {match.status === "finished" && <div className="match-finished-score"><Check size={18} /><strong>{String(score.home ?? 0)} : {String(score.away ?? 0)}</strong><span>{spanish ? "Resultado final" : "Final score"}</span></div>}
    {tournament.sport === "baseball" && match.status !== "live" && <BaseballLineScore value={match.sport_state && typeof match.sport_state === "object" && (match.sport_state as Record<string, unknown>).baseball && typeof (match.sport_state as Record<string, unknown>).baseball === "object" ? ((match.sport_state as Record<string, unknown>).baseball as Record<string, unknown>).line_score : null} locale={locale} homeName={entryNames.get(match.home_entry_id ?? "") ?? (spanish ? "Local" : "Home")} awayName={entryNames.get(match.away_entry_id ?? "") ?? (spanish ? "Visitante" : "Away")} />}
    <section className="organizer-section match-events-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "REGISTRO OFICIAL" : "OFFICIAL LOG"}</p><h2>{spanish ? "Acciones del partido" : "Match events"}</h2></div></div>
      {events?.length ? <ol className="match-event-feed organizer-event-feed">{events.map((event) => {
        const eventSide = event.payload && typeof event.payload === "object" ? (event.payload as Record<string, unknown>).side : null;
        const correction = correctionByEvent.get(event.id);
        const endpoint = `/${locale}/admin/torneos/${id}/partidos/${matchId}/events/${event.id}`;
        const corrected = Boolean(correction);
        const payload = event.payload && typeof event.payload === "object" ? event.payload as Record<string, unknown> : {};
        const eventRunsScored = typeof payload.runs_scored === "number" && payload.runs_scored >= 1 && payload.runs_scored <= 4 ? payload.runs_scored : 1;
        return <li className={corrected ? "is-retracted" : ""} key={event.id}>
          <time>{new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: match.timezone_iana || "UTC" }).format(new Date(event.occurred_at))}</time>
          <span>{event.period_label ?? (spanish ? "Partido" : "Match")}</span>
          <div><strong>{event.roster_player_id ? playerNames.get(event.roster_player_id) : ""}</strong><span>{sideName(event.payload)}</span><b>{eventLabels[event.event_type] ?? event.event_type.replaceAll("_", " ")}</b>{correctionOriginByReplacement.has(event.id) && <i className="event-corrected-public">{spanish ? "Reemplazo" : "Replacement"}</i>}</div>
          <small>{event.game_clock_seconds !== null ? `${Math.floor(event.game_clock_seconds / 60)}:${String(event.game_clock_seconds % 60).padStart(2, "0")}` : ""}</small>
          {correction ? <span className="event-retracted-note">{spanish ? `Retirada: ${correction.correction_reason}` : `Retracted: ${correction.correction_reason}`}</span>
            : ["live", "paused", "finished"].includes(match.status) && (eventSide === "home" || eventSide === "away") && <EventCorrectionControl
              locale={locale} endpoint={endpoint} sport={tournament.sport} homeEntryId={match.home_entry_id ?? ""} awayEntryId={match.away_entry_id ?? ""}
              homeName={entryNames.get(match.home_entry_id ?? "") ?? (spanish ? "Local" : "Home")} awayName={entryNames.get(match.away_entry_id ?? "") ?? (spanish ? "Visitante" : "Away")}
              players={playersForOperator} eventId={event.id} eventSide={eventSide} eventInning={event.inning_number} eventRunsScored={eventRunsScored}
            />}
        </li>;
      })}</ol> : <div className="organizer-empty"><Flag size={19} /><p>{spanish ? "Las acciones que registres aparecerán aquí." : "Events you record will appear here."}</p></div>}
    </section>
  </main>;
}
