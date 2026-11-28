import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plus, Radio, Shield, Trophy, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export default async function OrganizerDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const [{ data: tournaments }, { data: teams }] = await Promise.all([
    supabase.from("copa_tournaments").select("id,name,status").eq("organizer_user_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("copa_teams").select("id").eq("owner_user_id", user.id),
  ]);
  const tournamentIds = (tournaments ?? []).map((tournament) => tournament.id);
  const [{ data: entries }, { data: matches }] = tournamentIds.length ? await Promise.all([
    supabase.from("copa_entries").select("id,tournament_id").in("tournament_id", tournamentIds),
    supabase.from("copa_matches").select("id,tournament_id,status,scheduled_at,timezone_iana,home_entry_id,away_entry_id,score").in("tournament_id", tournamentIds).order("scheduled_at", { ascending: true }).limit(50),
  ]) : [{ data: [] }, { data: [] }];
  const entryIds = (entries ?? []).map((entry) => entry.id);
  const { data: rosters } = entryIds.length ? await supabase.from("copa_roster_versions").select("id,entry_id,status").in("entry_id", entryIds) : { data: [] };
  const approvedRosters = (rosters ?? []).filter((roster) => roster.status === "approved" || roster.status === "locked").length;
  const activeTournaments = (tournaments ?? []).filter((item) => item.status === "registration" || item.status === "active").length;
  const finishedMatches = (matches ?? []).filter((match) => match.status === "finished").length;
  const liveMatches = (matches ?? []).filter((match) => match.status === "live");
  const nextMatches = (matches ?? []).filter((match) => match.status === "scheduled" && (!match.scheduled_at || new Date(match.scheduled_at).getTime() >= Date.now())).slice(0, 5);
  const homeMatchEntryIds = [...new Set(nextMatches.flatMap((match) => [match.home_entry_id, match.away_entry_id]).filter((id): id is string => Boolean(id)))];
  const { data: matchEntries } = homeMatchEntryIds.length ? await supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name").in("id", homeMatchEntryIds) : { data: [] };
  const names = new Map((matchEntries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    return [entry.id, (typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name) ?? (spanish ? "Equipo" : "Team")];
  }));
  const formatDate = (value: string | null, timezone: string) => value
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: timezone || "UTC" }).format(new Date(value))
    : spanish ? "Hora por definir" : "Time to be set";
  const metrics = [
    { label: spanish ? "Torneos activos" : "Active tournaments", value: activeTournaments, detail: spanish ? `${tournaments?.length ?? 0} en total` : `${tournaments?.length ?? 0} total`, Icon: Trophy },
    { label: spanish ? "Equipos propios" : "My teams", value: teams?.length ?? 0, detail: spanish ? "Clubes que administras" : "Clubs you manage", Icon: Shield },
    { label: spanish ? "Plantillas cerradas" : "Rosters approved", value: approvedRosters, detail: spanish ? `${entries?.length ?? 0} equipos en torneos` : `${entries?.length ?? 0} tournament teams`, Icon: Users },
    { label: spanish ? "Partidos finalizados" : "Matches completed", value: finishedMatches, detail: spanish ? `${liveMatches.length} en vivo ahora` : `${liveMatches.length} live now`, Icon: CalendarDays },
  ];

  return <main className="organizer-page dashboard-v2">
    <header className="dashboard-v2-heading"><div><p className="section-kicker">{new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p><h1>{spanish ? "Tu centro de torneo" : "Your tournament desk"}</h1><p>{spanish ? "Las acciones de hoy, en el mismo lugar." : "Today's work, all in one place."}</p></div><Link className="kit-button primary" href={`/${locale}/admin/torneos/nuevo`}><Plus size={16} />{spanish ? "Crear torneo" : "Create tournament"}</Link></header>
    <section className="dashboard-v2-metrics">{metrics.map(({ label, value, detail, Icon }) => <article key={label}><span><Icon size={17} /></span><div><small>{label}</small><strong>{value}</strong><p>{detail}</p></div></article>)}</section>
    <section className="dashboard-v2-columns">
      <article className="dashboard-v2-panel"><header><div><p className="section-kicker">{spanish ? "SIGUIENTE EN CALENDARIO" : "NEXT ON THE SCHEDULE"}</p><h2>{spanish ? "Partidos próximos" : "Upcoming matches"}</h2></div><Link href={`/${locale}/admin/torneos`}>{spanish ? "Ver torneos" : "View tournaments"}<ArrowUpRight size={15} /></Link></header>
        {nextMatches.length ? <ul className="dashboard-match-list">{nextMatches.map((match) => <li key={match.id}><time>{formatDate(match.scheduled_at, match.timezone_iana)}</time><div><strong>{match.home_entry_id ? names.get(match.home_entry_id) : spanish ? "Por definir" : "TBD"}</strong><span>vs</span><strong>{match.away_entry_id ? names.get(match.away_entry_id) : spanish ? "Por definir" : "TBD"}</strong></div><Link href={`/${locale}/admin/torneos/${match.tournament_id}`} aria-label={spanish ? "Abrir torneo" : "Open tournament"}><ArrowUpRight size={15} /></Link></li>)}</ul> : <div className="dashboard-v2-empty"><CalendarDays size={20} /><p>{spanish ? "No hay partidos programados. Agrega equipos y crea el calendario de una competencia." : "No scheduled matches. Add teams and build a tournament schedule."}</p><Link href={`/${locale}/admin/torneos`}>{spanish ? "Abrir mis torneos" : "Open my tournaments"}</Link></div>}
      </article>
      <article className="dashboard-v2-panel dashboard-live-panel"><header><div><p className="section-kicker"><Radio size={13} /> {spanish ? "EN OPERACIÓN" : "LIVE NOW"}</p><h2>{spanish ? "Partidos en vivo" : "Live matches"}</h2></div></header>
        {liveMatches.length ? <ul className="dashboard-live-list">{liveMatches.slice(0, 4).map((match) => <li key={match.id}><span>{match.score && typeof match.score === "object" ? String((match.score as Record<string, unknown>).home ?? (match.score as Record<string, unknown>).home_score ?? 0) : 0} : {match.score && typeof match.score === "object" ? String((match.score as Record<string, unknown>).away ?? (match.score as Record<string, unknown>).away_score ?? 0) : 0}</span><Link href={`/${locale}/admin/torneos/${match.tournament_id}`}>{spanish ? "Abrir control" : "Open controls"}<ArrowUpRight size={14} /></Link></li>)}</ul> : <div className="dashboard-v2-empty"><Radio size={20} /><p>{spanish ? "Cuando inicies un partido, aparecerá aquí para actualizar el marcador." : "When you start a match, it will appear here for score updates."}</p></div>}
      </article>
    </section>
    <section className="dashboard-v2-recent"><header><div><p className="section-kicker">{spanish ? "TU ACTIVIDAD" : "YOUR ACTIVITY"}</p><h2>{spanish ? "Torneos recientes" : "Recent tournaments"}</h2></div><Link href={`/${locale}/admin/torneos`}>{spanish ? "Ver todos" : "View all"}<ArrowUpRight size={15} /></Link></header>
      {tournaments?.length ? <div>{tournaments.slice(0, 4).map((tournament) => <Link key={tournament.id} href={`/${locale}/admin/torneos/${tournament.id}`}><span><Trophy size={16} /></span><strong>{tournament.name}</strong><small>{tournament.status}</small><ArrowUpRight size={15} /></Link>)}</div> : <p>{spanish ? "Crea tu primer torneo para comenzar." : "Create your first tournament to get started."}</p>}
    </section>
  </main>;
}
