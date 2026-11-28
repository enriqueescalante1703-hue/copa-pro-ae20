import Link from "next/link";
import { ArrowUpRight, Plus, Shield } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export default async function MyTeamsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ linked?: string }> }) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: teams } = user ? await supabase.from("copa_teams")
    .select("id,name,sport,primary_color,secondary_color,is_public,created_at")
    .eq("owner_user_id", user.id).order("created_at", { ascending: false }) : { data: [] };
  const ids = (teams ?? []).map((team) => team.id);
  const { data: players } = ids.length ? await supabase.from("copa_team_players").select("team_id").in("team_id", ids) : { data: [] };
  const rosterCounts = new Map<string, number>();
  for (const player of players ?? []) rosterCounts.set(player.team_id, (rosterCounts.get(player.team_id) ?? 0) + 1);

  return <main className="organizer-page">
    <header className="organizer-page-heading team-list-heading"><div><p className="section-kicker">{spanish ? "ESPACIO DE CLUB" : "CLUB SPACE"}</p><h1>{spanish ? "Mis equipos" : "My teams"}</h1><p>{spanish ? "Administra identidad, colores y plantel base. Tus plantillas de torneo quedan bajo control del organizador." : "Manage identity, colors and base roster. Tournament rosters stay under the organizer's control."}</p></div><Link className="kit-button primary" href={`/${locale}/admin/equipos/nuevo`}><Plus size={16} />{spanish ? "Crear equipo" : "Create team"}</Link></header>
    {query.linked && <p className="organizer-flash" role="status">{spanish ? "Tu equipo quedó vinculado. El organizador completará la plantilla de este torneo." : "Your team is linked. The tournament organizer will complete this tournament's roster."}</p>}
    {teams?.length ? <div className="team-card-grid">{teams.map((team) => {
      const sport = team.sport === "football" ? spanish ? "Fútbol" : "Football" : team.sport === "basketball" ? spanish ? "Baloncesto" : "Basketball" : spanish ? "Béisbol" : "Baseball";
      return <Link className="team-card" href={`/${locale}/admin/equipos/${team.id}`} key={team.id}>
        <div className="team-card-colors"><i style={{ background: team.primary_color }} /><i style={{ background: team.secondary_color }} /></div>
        <div className="team-card-heading"><span className="team-card-icon"><Shield size={18} /></span><ArrowUpRight size={17} /></div>
        <p>{sport} · {team.is_public ? spanish ? "Público" : "Public" : spanish ? "Privado" : "Private"}</p>
        <h2>{team.name}</h2>
        <span className="team-card-roster">{rosterCounts.get(team.id) ?? 0} {spanish ? "jugadores en el plantel base" : "players in base roster"}</span>
      </Link>;
    })}</div> : <section className="organizer-empty team-list-empty"><Shield size={23} /><p>{spanish ? "Todavía no tienes equipos. Crea uno y guarda su identidad y plantel base para reutilizarlo en tus torneos." : "You have no teams yet. Create one and save its identity and base roster to reuse across tournaments."}</p><Link className="kit-button primary" href={`/${locale}/admin/equipos/nuevo`}>{spanish ? "Crear mi primer equipo" : "Create my first team"}</Link></section>}
  </main>;
}
