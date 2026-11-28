import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CalendarPlus, Radio } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";
import { createTournamentMatch, generateTournamentSchedule, seedTournamentPlayoffs } from "../actions";
import { MatchEntryFields } from "@/components/organizer/match-entry-fields";

export default async function TournamentMatchesPage({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ error?: string; created?: string; generated?: string; playoffs?: string }>;
}) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: tournament } = await supabase.from("copa_tournaments").select("id,name,sport,timezone_iana,rules").eq("id", id).maybeSingle();
  if (!tournament) notFound();
  const [{ data: categories }, { data: entries }, { data: matches }] = await Promise.all([
    supabase.from("copa_categories").select("id,name").eq("tournament_id", id).order("sort_order"),
    supabase.from("copa_entries").select("id,category_id,team_snapshot,provisional_team_name,status").eq("tournament_id", id).eq("status", "accepted").order("created_at"),
    supabase.from("copa_matches").select("id,category_id,stage_id,home_entry_id,away_entry_id,scheduled_at,timezone_iana,venue_name,round_label,status,score").eq("tournament_id", id).order("scheduled_at", { ascending: true }),
  ]);
  const entriesById = new Map((entries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    return [entry.id, (typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name) ?? (spanish ? "Equipo" : "Team")];
  }));
  const createAction = createTournamentMatch.bind(null, locale, id);
  const generateAction = generateTournamentSchedule.bind(null, locale, id);
  const playoffsAction = seedTournamentPlayoffs.bind(null, locale, id);
  const formError = query.error === "invalid" ? spanish ? "Elige dos equipos distintos y revisa la fecha." : "Choose two different teams and check the date."
    : query.error === "entries" ? spanish ? "Ambos equipos deben estar aceptados en la misma categoría." : "Both teams must be accepted in the same category."
      : query.error === "category" ? spanish ? "La categoría no pertenece a este torneo." : "That category does not belong to this tournament."
        : query.error === "save" ? spanish ? "No se pudo guardar el partido." : "Could not save the match."
          : query.error === "teams" ? spanish ? "Acepta al menos dos equipos antes de generar el calendario." : "Accept at least two teams before generating a schedule."
            : query.error === "capacity" ? spanish ? "El generador admite hasta 64 equipos por categorÃ­a." : "The generator supports up to 64 teams per category."
              : query.error === "existing" ? spanish ? "Esta categorÃ­a ya tiene partidos. No se generÃ³ un calendario duplicado." : "This category already has matches. No duplicate schedule was created."
                : query.error === "format" ? spanish ? "No hay una fase compatible con el formato de esta categorÃ­a." : "No stage matches this category's tournament format."
                  : query.error === "generate" ? spanish ? "No se pudo generar el calendario." : "Could not generate the schedule."
                  : query.error === "playoff_teams" ? spanish ? "Se necesitan al menos cuatro equipos aceptados para grupos y eliminatorias." : "Groups and playoffs needs at least four accepted teams."
                    : query.generated ? spanish ? `Se generaron ${query.generated} partidos.` : `Generated ${query.generated} matches.`
                      : query.playoffs ? spanish ? `Se generaron ${query.playoffs} partidos de eliminatoria.` : `Generated ${query.playoffs} playoff matches.`
                        : query.error === "playoff_format" ? spanish ? "La clasificación automática requiere exactamente dos grupos y dos clasificados por grupo." : "Automatic seeding requires exactly two groups and two qualifiers per group."
                          : query.error === "playoff_pending" ? spanish ? "Termina todos los partidos de grupos antes de crear las eliminatorias." : "Finish every group match before creating the playoffs."
                            : query.error === "playoff_standings" ? spanish ? "Cada grupo debe tener dos equipos clasificados." : "Each group must have two ranked teams."
                              : query.created ? spanish ? "Partido agregado al calendario." : "Match added to the schedule." : "";

  return <main className="organizer-page">
    <Link href={`/${locale}/admin/torneos/${id}`} className="organizer-back"><ArrowLeft size={15} />{tournament.name}</Link>
    <header className="organizer-page-heading"><p className="section-kicker">{spanish ? "CALENDARIO" : "SCHEDULE"}</p><h1>{spanish ? "Partidos del torneo" : "Tournament matches"}</h1><p>{spanish ? `Las horas se guardan en ${tournament.timezone_iana} y se muestran automáticamente según la zona inferida.` : `Times are stored in ${tournament.timezone_iana} and displayed using the inferred timezone.`}</p></header>
    {formError && <p className={`organizer-flash${query.error ? " is-error" : ""}`} role="status">{formError}</p>}
    <section className="organizer-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "CREACIÓN GUIADA" : "GUIDED SETUP"}</p><h2>{spanish ? "Programar partido" : "Schedule a match"}</h2><p>{spanish ? "Solo puedes enfrentar equipos aceptados de una misma categoría." : "Only accepted teams from the same category can play each other."}</p></div></div>
      <form className="schedule-match-form" action={createAction}>
        <MatchEntryFields categories={categories ?? []} entries={(entries ?? []).map((entry) => ({ id: entry.id, category_id: entry.category_id, name: entriesById.get(entry.id) ?? (spanish ? "Equipo" : "Team") }))} spanish={spanish} />
        <label className="kit-field"><span>{spanish ? "Fecha y hora" : "Date and time"}</span><input type="datetime-local" name="scheduled_at" /></label>
        <label className="kit-field"><span>{spanish ? "Jornada o ronda" : "Round"}</span><input name="round_label" maxLength={80} placeholder={spanish ? "Ej. Jornada 1" : "e.g. Round 1"} /></label>
        <label className="kit-field"><span>{spanish ? "Sede" : "Venue"}</span><input name="venue_name" maxLength={120} /></label>
        <button className="kit-button primary" type="submit"><CalendarPlus size={15} />{spanish ? "Agregar partido" : "Add match"}</button>
      </form>
    </section>
    <section className="organizer-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "GENERADOR" : "FIXTURE BUILDER"}</p><h2>{spanish ? "Crear el calendario por formato" : "Generate matches from the format"}</h2><p>{spanish ? "Distribuye los equipos aceptados y crea cada cruce de una sola vez. No se duplicará si ya hay partidos en la categoría." : "Distribute accepted teams and create each pairing once. Generation is blocked when a category already has matches."}</p></div></div>
      <form className="generate-schedule-form" action={generateAction}>
        <label className="kit-field"><span>{spanish ? "Categoría" : "Category"}</span><select name="category_id" required>{(categories ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="kit-field"><span>{spanish ? "Sede para los partidos" : "Venue for these matches"}</span><input name="venue_name" maxLength={120} /></label>
        <label className="kit-field"><span>{spanish ? "Inicio del calendario" : "Schedule starts"}</span><input type="datetime-local" name="first_match_at" /></label>
        <label className="kit-field"><span>{spanish ? "Días entre rondas" : "Days between rounds"}</span><input type="number" name="round_gap_days" min={1} max={30} defaultValue={1} /></label>
        <label className="kit-field"><span>{spanish ? "Minutos entre partidos de una ronda" : "Minutes between matches in a round"}</span><input type="number" name="slot_minutes" min={30} max={1440} defaultValue={120} /></label>
        <button className="kit-button primary" type="submit"><CalendarPlus size={15} />{spanish ? "Generar calendario" : "Generate schedule"}</button>
      </form>
      <p className="generator-explainer">{spanish ? "Si defines el inicio, agenda cada ronda con los intervalos indicados; las horas quedan en la zona del torneo y luego puedes ajustar partido por partido. Eliminación directa avanza ganadores automáticamente. En grupos y eliminatorias, el avance está disponible para dos grupos con dos clasificados por grupo." : "Set a start time to schedule each round using these intervals; times use the tournament timezone and can be adjusted match by match. Knockout advances winners automatically. Group playoffs support two groups with two qualifiers each."}</p>
      {tournament.rules && typeof tournament.rules === "object" && (tournament.rules as Record<string, unknown>).format === "groups_playoffs" && <form className="generate-schedule-form playoff-seed-form" action={playoffsAction}>
        <label className="kit-field"><span>{spanish ? "Categoría con fase de grupos terminada" : "Category with completed group stage"}</span><select name="category_id" required>{(categories ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="kit-field"><span>{spanish ? "Inicio de eliminatorias" : "Playoffs start"}</span><input type="datetime-local" name="first_match_at" /></label>
        <label className="kit-field"><span>{spanish ? "Días entre rondas" : "Days between rounds"}</span><input type="number" name="round_gap_days" min={1} max={30} defaultValue={1} /></label>
        <label className="kit-field"><span>{spanish ? "Minutos entre partidos de una ronda" : "Minutes between matches in a round"}</span><input type="number" name="slot_minutes" min={30} max={1440} defaultValue={120} /></label>
        <button className="kit-button secondary" type="submit">{spanish ? "Crear cuadro de eliminatorias" : "Create playoff bracket"}</button>
      </form>}
    </section>
    <section className="organizer-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "CENTRO DE PARTIDOS" : "MATCH CENTER"}</p><h2>{spanish ? "Calendario y control en vivo" : "Schedule and live controls"}</h2></div></div>
      {matches?.length ? <div className="scheduled-match-list">{matches.map((match) => {
        const category = categories?.find((item) => item.id === match.category_id)?.name ?? (spanish ? "Categoría" : "Category");
        const live = match.status === "live" || match.status === "paused";
        const score = match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {};
        const date = match.scheduled_at ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: match.timezone_iana || tournament.timezone_iana || "UTC" }).format(new Date(match.scheduled_at)) : spanish ? "Hora por definir" : "Time to be set";
        return <Link className="scheduled-match-card" href={`/${locale}/admin/torneos/${id}/partidos/${match.id}`} key={match.id}>
          <span className={`tournament-state${live ? " is-live" : ""}`}>{live && <Radio size={13} />}{live ? spanish ? "EN VIVO" : "LIVE" : match.status.toUpperCase()}</span><small>{category} · {date}{match.round_label ? ` · ${match.round_label}` : ""}</small>
          <div><strong>{match.home_entry_id ? entriesById.get(match.home_entry_id) : spanish ? "Por definir" : "TBD"}</strong><b>{String(score.home ?? score.home_score ?? 0)} : {String(score.away ?? score.away_score ?? 0)}</b><strong>{match.away_entry_id ? entriesById.get(match.away_entry_id) : spanish ? "Por definir" : "TBD"}</strong></div>
          {match.venue_name && <small>{match.venue_name}</small>}<ArrowUpRight size={16} />
        </Link>;
      })}</div> : <div className="organizer-empty"><CalendarPlus size={20} /><p>{spanish ? "Todavía no hay partidos. Agrega equipos a una categoría y programa el primero." : "No matches yet. Add teams to a category and schedule the first one."}</p></div>}
    </section>
  </main>;
}
