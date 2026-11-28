import Link from "next/link";
import { ArrowUpRight, Plus, Radio, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export default async function OrganizerTournamentsPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  let request = supabase.from("copa_tournaments").select("id,name,sport,discipline,status,visibility,starts_on,ends_on,published_at,created_at")
    .eq("organizer_user_id", user.id).order("created_at", { ascending: false }).limit(100);
  const term = query.q?.trim().replace(/[%_*(),]/g, " ").slice(0, 80);
  if (term) request = request.ilike("name", `%${term}%`);
  if (["draft", "registration", "active", "finished", "cancelled"].includes(query.status ?? "")) request = request.eq("status", query.status as never);
  const { data: tournaments } = await request;
  const tournamentIds = (tournaments ?? []).map((tournament) => tournament.id);
  const [{ data: entries }, { data: matches }] = tournamentIds.length ? await Promise.all([
    supabase.from("copa_entries").select("tournament_id").in("tournament_id", tournamentIds),
    supabase.from("copa_matches").select("tournament_id,status").in("tournament_id", tournamentIds),
  ]) : [{ data: [] }, { data: [] }];
  const entryCounts = new Map<string, number>();
  for (const entry of entries ?? []) entryCounts.set(entry.tournament_id, (entryCounts.get(entry.tournament_id) ?? 0) + 1);
  const liveCounts = new Map<string, number>();
  for (const match of matches ?? []) if (match.status === "live") liveCounts.set(match.tournament_id, (liveCounts.get(match.tournament_id) ?? 0) + 1);
  const labels: Record<string, string> = {
    draft: spanish ? "Borrador" : "Draft",
    registration: spanish ? "Inscripción abierta" : "Registration open",
    active: spanish ? "En curso" : "In progress",
    finished: spanish ? "Finalizado" : "Finished",
    cancelled: spanish ? "Cancelado" : "Cancelled",
  };

  return <main className="organizer-page">
    <header className="organizer-page-heading team-list-heading"><div><p className="section-kicker">{spanish ? "CENTRO DE COMPETICIÓN" : "COMPETITION DESK"}</p><h1>{spanish ? "Mis torneos" : "My tournaments"}</h1><p>{spanish ? "Crea competencias y administra participantes, plantillas y partidos en un solo lugar." : "Create competitions and manage teams, rosters and matches from one place."}</p></div><Link className="kit-button primary" href={`/${locale}/admin/torneos/nuevo`}><Plus size={16} />{spanish ? "Crear torneo" : "Create tournament"}</Link></header>
    <form className="tournament-list-filters" action={`/${locale}/admin/torneos`}><input type="search" name="q" defaultValue={query.q ?? ""} placeholder={spanish ? "Buscar torneo" : "Search tournaments"} /><select name="status" defaultValue={query.status ?? "all"}><option value="all">{spanish ? "Todos los estados" : "All statuses"}</option>{Object.entries(labels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select><button className="kit-button secondary" type="submit">{spanish ? "Filtrar" : "Filter"}</button></form>
    {tournaments?.length ? <div className="tournament-admin-list">{tournaments.map((tournament) => {
      const sport = tournament.sport === "football" ? spanish ? "Fútbol" : "Football" : tournament.sport === "basketball" ? spanish ? "Baloncesto" : "Basketball" : spanish ? "Béisbol" : "Baseball";
      const dates = tournament.starts_on ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${tournament.starts_on}T12:00:00Z`)) : spanish ? "Fechas por definir" : "Dates not set";
      return <Link className="tournament-admin-list-item" href={`/${locale}/admin/torneos/${tournament.id}`} key={tournament.id}>
        <span className="tournament-admin-list-icon"><Trophy size={19} /></span>
        <div className="tournament-admin-list-copy"><span>{sport} · {tournament.discipline.replaceAll("_", " ")}</span><h2>{tournament.name}</h2><small>{dates} · {entryCounts.get(tournament.id) ?? 0} {spanish ? "equipos" : "teams"}</small></div>
        <span className={`tournament-status-pill status-${tournament.status}`}>{liveCounts.has(tournament.id) && <Radio size={12} />}{liveCounts.get(tournament.id) ? spanish ? "EN VIVO" : "LIVE" : labels[tournament.status] ?? tournament.status}</span>
        <ArrowUpRight size={17} />
      </Link>;
    })}</div> : <section className="organizer-empty team-list-empty"><Trophy size={22} /><p>{spanish ? "No hay torneos que coincidan. Crea uno y empieza a organizar equipos y partidos." : "No tournaments match. Create one and start organizing teams and matches."}</p><Link className="kit-button primary" href={`/${locale}/admin/torneos/nuevo`}>{spanish ? "Crear mi primer torneo" : "Create my first tournament"}</Link></section>}
  </main>;
}
