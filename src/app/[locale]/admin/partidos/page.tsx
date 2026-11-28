import Link from "next/link";
import { ArrowUpRight, CalendarDays, Radio } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export default async function OrganizerMatchesPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: tournaments } = await supabase.from("copa_tournaments").select("id,name").eq("organizer_user_id", user.id);
  const ids = (tournaments ?? []).map((tournament) => tournament.id);
  const { data: matches } = ids.length ? await supabase.from("copa_matches")
    .select("id,tournament_id,category_id,home_entry_id,away_entry_id,scheduled_at,timezone_iana,venue_name,round_label,status,score")
    .in("tournament_id", ids).order("scheduled_at", { ascending: true }).limit(200) : { data: [] };
  const selectedStatus = query.status && ["scheduled", "live", "paused", "finished", "postponed", "cancelled"].includes(query.status) ? query.status : "all";
  const filtered = (matches ?? []).filter((match) => selectedStatus === "all" || match.status === selectedStatus);
  const entryIds = [...new Set(filtered.flatMap((match) => [match.home_entry_id, match.away_entry_id]).filter((id): id is string => Boolean(id)))];
  const [{ data: entries }, { data: categories }] = await Promise.all([
    entryIds.length ? supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name").in("id", entryIds) : Promise.resolve({ data: [] }),
    supabase.from("copa_categories").select("id,name").in("tournament_id", ids),
  ]);
  const tournamentNames = new Map((tournaments ?? []).map((item) => [item.id, item.name]));
  const teamNames = new Map((entries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    return [entry.id, (typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name) ?? (spanish ? "Equipo" : "Team")];
  }));
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, category.name]));
  const statusLabels: Record<string, string> = spanish ? { scheduled: "Programado", live: "En vivo", paused: "En pausa", finished: "Finalizado", postponed: "Aplazado", cancelled: "Cancelado" }
    : { scheduled: "Scheduled", live: "Live", paused: "Paused", finished: "Finished", postponed: "Postponed", cancelled: "Cancelled" };

  return <main className="organizer-page">
    <header className="organizer-page-heading team-list-heading"><div><p className="section-kicker">{spanish ? "OPERACIÓN" : "OPERATIONS"}</p><h1>{spanish ? "Partidos" : "Matches"}</h1><p>{spanish ? "Calendario y control en vivo de los torneos que organizas." : "Schedule and live controls for tournaments you organize."}</p></div><Link className="kit-button primary" href={`/${locale}/admin/torneos`}>{spanish ? "Elegir torneo" : "Choose tournament"}<ArrowUpRight size={15} /></Link></header>
    <nav className="match-status-filters">{[["all", spanish ? "Todos" : "All"], ["live", spanish ? "En vivo" : "Live"], ["scheduled", spanish ? "Programados" : "Scheduled"], ["finished", spanish ? "Finalizados" : "Finished"]].map(([value, label]) => <Link className={selectedStatus === value ? "active" : ""} href={value === "all" ? `/${locale}/admin/partidos` : `/${locale}/admin/partidos?status=${value}`} key={value}>{label}</Link>)}</nav>
    {filtered.length ? <div className="scheduled-match-list">{filtered.map((match) => {
      const score = match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {};
      const date = match.scheduled_at ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: match.timezone_iana || "UTC" }).format(new Date(match.scheduled_at)) : spanish ? "Hora por definir" : "Time to be set";
      const live = match.status === "live" || match.status === "paused";
      return <Link className="scheduled-match-card" href={`/${locale}/admin/torneos/${match.tournament_id}/partidos/${match.id}`} key={match.id}>
        <span className={`tournament-state${match.status === "live" ? " is-live" : ""}`}>{live && <Radio size={13} />}{statusLabels[match.status] ?? match.status}</span><small>{tournamentNames.get(match.tournament_id)} · {categoryNames.get(match.category_id)} · {date}</small>
        <div><strong>{match.home_entry_id ? teamNames.get(match.home_entry_id) : spanish ? "Por definir" : "TBD"}</strong><b>{String(score.home ?? 0)} : {String(score.away ?? 0)}</b><strong>{match.away_entry_id ? teamNames.get(match.away_entry_id) : spanish ? "Por definir" : "TBD"}</strong></div>
        {match.venue_name && <small>{match.venue_name}</small>}<ArrowUpRight size={16} />
      </Link>;
    })}</div> : <div className="organizer-empty"><CalendarDays size={20} /><p>{spanish ? "No hay partidos en este filtro. Abre un torneo para programar el calendario." : "No matches in this filter. Open a tournament to schedule its games."}</p><Link className="kit-button primary" href={`/${locale}/admin/torneos`}>{spanish ? "Ver mis torneos" : "View tournaments"}</Link></div>}
  </main>;
}
