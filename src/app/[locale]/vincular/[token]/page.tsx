import Link from "next/link";
import { ArrowRight, Link2 } from "lucide-react";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";
import { claimTeamLink } from "./actions";

export default async function ClaimTeamPage({ params, searchParams }: {
  params: Promise<{ locale: string; token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ locale, token }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale) || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const next = `/${locale}/vincular/${token}`;

  if (!user) return <AuthShell locale={locale} brand="COPA PRO" tagline={spanish ? "Vincula tu club a un torneo" : "Link your club to a tournament"}>
    <p className="auth-kicker">{spanish ? "INVITACIÓN A TORNEO" : "TOURNAMENT INVITATION"}</p>
    <h1>{spanish ? "Vincula tu equipo" : "Link your team"}</h1>
    <p className="claim-description">{spanish ? "Inicia sesión para elegir uno de tus equipos. El enlace es de un solo uso y vence en 7 días." : "Sign in to choose one of your teams. This link can be used once and expires in 7 days."}</p>
    <Link className="kit-button primary claim-signin" href={`/${locale}/login?next=${encodeURIComponent(next)}`}>{spanish ? "Ingresar" : "Sign in"}<ArrowRight size={15} /></Link>
    <p className="auth-switch">{spanish ? "¿Todavía no tienes una cuenta?" : "Do not have an account yet?"} <Link href={`/${locale}/registro?next=${encodeURIComponent(next)}`}>{spanish ? "Crea una cuenta" : "Create an account"}</Link></p>
  </AuthShell>;

  const { data: teams } = await supabase.from("copa_teams").select("id,name,sport").eq("owner_user_id", user.id).order("name");
  const claimAction = claimTeamLink.bind(null, locale, token);
  return <main className="auth-screen"><header className="auth-header"><Link href={`/${locale}`} className="home-brand"><span className="home-brand-mark">CP</span><span><strong>COPA PRO</strong><small>{spanish ? "Vinculación de equipo" : "Team linking"}</small></span></Link><Link className="locale-switch" href={`/${locale === "es" ? "en" : "es"}`}>{locale === "es" ? "EN" : "ES"}</Link></header>
    <section className="auth-card-v2 claim-card"><p className="auth-kicker">{spanish ? "INVITACIÓN A TORNEO" : "TOURNAMENT INVITATION"}</p><h1>{spanish ? "Vincula tu equipo" : "Link your team"}</h1>
      <p className="claim-description">{spanish ? "Elige el club que quieres vincular. El organizador del torneo creará y administrará la plantilla de esta edición." : "Choose the club to link. The tournament organizer will create and manage this edition's roster."}</p>
      {query.error && <p className="auth-message" role="alert">{spanish ? "Este enlace venció, ya se usó o no corresponde a uno de tus equipos." : "This link expired, was already used, or does not match one of your teams."}</p>}
      {teams?.length ? <form className="auth-form-v2" action={claimAction}><label className="kit-field"><span>{spanish ? "Mi equipo" : "My team"}</span><select name="team_id" required defaultValue=""><option value="" disabled>{spanish ? "Elige un equipo" : "Choose a team"}</option>{teams.map((team) => <option value={team.id} key={team.id}>{team.name} · {team.sport}</option>)}</select></label><button className="kit-button primary" type="submit"><Link2 size={15} />{spanish ? "Vincular equipo" : "Link team"}</button></form>
        : <div className="claim-no-teams"><p>{spanish ? "Primero crea un equipo. Luego vuelve a abrir este enlace." : "Create a team first, then open this link again."}</p><Link className="kit-button primary" href={`/${locale}/admin/equipos/nuevo`}>{spanish ? "Crear equipo" : "Create team"}<ArrowRight size={15} /></Link></div>}
    </section>
  </main>;
}
