import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { createTeamAction } from "../actions";
import { isLocale } from "@/app/[locale]/dictionaries";

export default async function NewTeamPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const action = createTeamAction.bind(null, locale);
  const error = query.error === "invalid" ? spanish ? "Revisa el nombre, deporte y colores." : "Check the name, sport and colors."
    : query.error === "roster" ? spanish ? "No se pudo guardar el plantel inicial." : "Could not save the initial roster."
      : query.error === "save" ? spanish ? "No se pudo crear el equipo." : "Could not create the team." : "";

  return <main className="organizer-page">
    <Link href={`/${locale}/admin/equipos`} className="organizer-back"><ArrowLeft size={15} />{spanish ? "Mis equipos" : "My teams"}</Link>
    <header className="organizer-page-heading"><p className="section-kicker">{spanish ? "CLUBES" : "CLUBS"}</p><h1>{spanish ? "Crea tu equipo." : "Create your team."}</h1><p>{spanish ? "Guarda la identidad y el plantel base del club. Cada torneo tendrá su propia copia administrada por su organizador." : "Save your club identity and base roster. Each tournament gets a separate copy managed by its organizer."}</p></header>
    <form className="team-create-form" action={action}>
      <label className="kit-field wide"><span>{spanish ? "Nombre del equipo" : "Team name"}</span><input name="name" required minLength={2} maxLength={80} placeholder={spanish ? "Ej. Las Águilas" : "e.g. The Eagles"} /></label>
      <label className="kit-field"><span>{spanish ? "Deporte principal" : "Primary sport"}</span><select name="sport" defaultValue="football"><option value="football">{spanish ? "Fútbol" : "Football"}</option><option value="basketball">{spanish ? "Baloncesto" : "Basketball"}</option><option value="baseball">{spanish ? "Béisbol" : "Baseball"}</option></select></label>
      <div className="team-color-fields"><label className="kit-field"><span>{spanish ? "Color principal" : "Primary color"}</span><input type="color" name="primary_color" defaultValue="#176B50" /></label><label className="kit-field"><span>{spanish ? "Color secundario" : "Secondary color"}</span><input type="color" name="secondary_color" defaultValue="#D8FF3E" /></label></div>
      <label className="kit-field wide"><span>{spanish ? "Plantel base · una persona por línea; número opcional después de |" : "Base roster · one person per line; optional number after |"}</span><textarea name="players" rows={7} placeholder={spanish ? "Valeria Pérez | 10\nMaría Gómez | 7" : "Alex Morgan | 10\nJordan Lee | 7"} /></label>
      <p className="team-form-note"><Sparkles size={15} />{spanish ? "El dueño del equipo puede editar este plantel base. No cambia las plantillas de torneos ya aprobadas." : "The team owner can edit this base roster. It never changes an already approved tournament roster."}</p>
      {error && <p className="auth-message" role="alert">{error}</p>}
      <button className="kit-button primary" type="submit">{spanish ? "Crear equipo" : "Create team"}</button>
    </form>
  </main>;
}
