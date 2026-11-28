import Link from "next/link";
import { ArrowLeft, ChevronDown, Info, ShieldCheck, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { createTournamentAction } from "./actions";
import { getDictionary, isLocale } from "@/app/[locale]/dictionaries";
import { SportDisciplineFields } from "@/components/organizer/sport-discipline-fields";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function NewTournamentPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const copy = getDictionary(locale);
  const action = createTournamentAction.bind(null, locale);
  const error = query.error === "invalid"
    ? spanish ? "Revisa los campos y las fechas del torneo." : "Check the tournament fields and dates."
    : query.error === "save" ? spanish ? "No se pudo guardar. Inténtalo de nuevo." : "We could not save the tournament. Try again."
      : "";

  return (
    <main className="organizer-page">
      <Link href={`/${locale}/admin/torneos`} className="organizer-back"><ArrowLeft size={15} />{spanish ? "Mis torneos" : "My tournaments"}</Link>
      <header className="organizer-page-heading">
        <p className="section-kicker">{spanish ? "CREADOR DE TORNEOS" : "TOURNAMENT BUILDER"}</p>
        <h1>{spanish ? "Tu competencia empieza aquí." : "Your competition starts here."}</h1>
        <p>{spanish ? "Configura lo esencial. Después podrás ajustar calendario, equipos y reglas desde el espacio del torneo." : "Set up the essentials. You can fine-tune the schedule, teams and rules inside your tournament."}</p>
      </header>

      <form className="organizer-form" action={action}>
        <section className="builder-section">
          <div className="builder-section-title"><span>01</span><div><h2>{spanish ? "Identidad" : "Identity"}</h2><p>{spanish ? "Dale un nombre y define la categoría inicial." : "Name the competition and set its first category."}</p></div></div>
          <div className="builder-fields">
            <label className="kit-field wide"><span>{spanish ? "Nombre del torneo" : "Tournament name"}</span><input name="name" placeholder={spanish ? "Ej. Copa de la ciudad" : "e.g. City Cup"} minLength={3} maxLength={120} required /></label>
            <label className="kit-field"><span>{spanish ? "Categoría inicial" : "First category"}</span><input name="category" placeholder={spanish ? "Ej. Abierta" : "e.g. Open"} maxLength={80} required /></label>
            <label className="kit-field"><span>{spanish ? "División (opcional)" : "Division (optional)"}</span><input name="division" placeholder={spanish ? "Ej. Sub-18, femenina, mixta" : "e.g. U18, women's, mixed"} maxLength={80} /></label>
          </div>
        </section>

        <section className="builder-section">
          <div className="builder-section-title"><span>02</span><div><h2>{spanish ? "Deporte y formato" : "Sport and format"}</h2><p>{spanish ? "Elige una modalidad. El sistema preparará una estructura editable." : "Choose a discipline. We will prepare an editable competition structure."}</p></div></div>
          <div className="builder-fields">
            <SportDisciplineFields locale={locale} />
            <label className="kit-field wide"><span>{spanish ? "Formato guiado" : "Guided format"}</span><select name="format" defaultValue="round_robin" required>
              <option value="round_robin">{spanish ? "Todos contra todos" : "Round robin"}</option>
              <option value="groups">{spanish ? "Fase de grupos" : "Groups"}</option>
              <option value="knockout">{spanish ? "Eliminación directa" : "Knockout"}</option>
              <option value="groups_playoffs">{spanish ? "Grupos y eliminatorias" : "Groups and playoffs"}</option>
            </select><small>{spanish ? "Después podrás configurar desempates, jornadas y clasificación en Avanzado." : "You can set tiebreakers, rounds and qualification under Advanced later."}</small></label>
          </div>
        </section>

        <section className="builder-section">
          <div className="builder-section-title"><span>03</span><div><h2>{spanish ? "Fechas e inscripción" : "Dates and registration"}</h2><p>{spanish ? "Las fechas se muestran con la zona horaria inferida para tu país y ubicación." : "Dates use the timezone inferred from your country and location."}</p></div></div>
          <div className="builder-fields">
            <label className="kit-field"><span>{spanish ? "Inicio" : "Start date"}</span><input type="date" name="starts_on" /></label>
            <label className="kit-field"><span>{spanish ? "Fin" : "End date"}</span><input type="date" name="ends_on" /></label>
            <label className="kit-field"><span>{spanish ? "Inscripción" : "Registration"}</span><select name="registration_mode" defaultValue="both"><option value="both">{spanish ? "Invitación y solicitud pública" : "Invitations and public applications"}</option><option value="invitation">{spanish ? "Solo invitaciones" : "Invitations only"}</option><option value="application">{spanish ? "Solicitudes públicas" : "Public applications"}</option></select></label>
            <label className="kit-field"><span>{spanish ? "Cupo de equipos (opcional)" : "Team capacity (optional)"}</span><input type="number" name="capacity" min={2} max={512} placeholder={spanish ? "Sin límite" : "No limit"} /></label>
          </div>
        </section>

        <section className="builder-section">
          <div className="builder-section-title"><span>04</span><div><h2>{spanish ? "Visibilidad" : "Visibility"}</h2><p>{spanish ? "El descubrimiento público está activado por defecto." : "Public discovery is on by default."}</p></div></div>
          <div className="visibility-options">
            <label><input type="radio" name="visibility" value="public" defaultChecked /><span><strong>{spanish ? "Público" : "Public"}</strong><small>{spanish ? "Aparece en Explorar; cualquiera puede seguirlo." : "Appears in Explore; anyone can follow it."}</small></span></label>
            <label><input type="radio" name="visibility" value="private" /><span><strong>{spanish ? "Privado" : "Private"}</strong><small>{spanish ? "Solo quien tenga acceso podrá verlo." : "Only people with access can see it."}</small></span></label>
          </div>
          <label className="roster-visibility-option"><input type="checkbox" name="rosters_public" /><span><strong>{spanish ? "Mostrar plantillas aprobadas" : "Show approved rosters"}</strong><small>{spanish ? "Solo se mostrarán las plantillas aprobadas. Las fotos de jugadores se podrán controlar después." : "Only approved rosters will be visible. Player photos can be managed separately."}</small></span></label>
          <label className="roster-visibility-option"><input type="checkbox" name="roster_photos_public" /><span><strong>{spanish ? "Mostrar fotos de jugadores" : "Show player photos"}</strong><small>{spanish ? "Es opcional e independiente de mostrar la plantilla. Por privacidad, comienza desactivado." : "Optional and separate from showing the roster. It starts disabled for privacy."}</small></span></label>
        </section>
        <details className="builder-advanced">
          <summary><span><ChevronDown size={16} />{spanish ? "Opciones avanzadas" : "Advanced options"}</span><small>{spanish ? "Desempates y notas" : "Tiebreakers and notes"}</small></summary>
          <div className="advanced-content">
            <p>{spanish ? "Este orden se aplica a la tabla de la categoria. Futbol usa 3 puntos por victoria y 1 por empate; juego limpio solo aplica a sus tarjetas." : "This order applies to the category table. Football uses 3 points for a win and 1 for a draw; fair play uses its card events."}</p>
            <div className="advanced-checks">
              {[spanish ? "Enfrentamiento directo" : "Head-to-head", spanish ? "Diferencia de puntos o goles" : "Points or goal difference", spanish ? "Puntos o goles a favor" : "Points or goals scored", spanish ? "Resultado disciplinario" : "Fair play"].map((label, index) => <label key={label}><input type="checkbox" name="tie_breakers" value={["head_to_head", "difference", "scored", "fair_play"][index]} defaultChecked={index < 3} /><span>{label}</span></label>)}
            </div>
            <label className="kit-field"><span>{spanish ? "Notas internas" : "Internal notes"}</span><textarea name="advanced_notes" rows={3} maxLength={2000} placeholder={spanish ? "Solo las verá el equipo organizador." : "Only tournament organizers can see this."} /></label>
            <div className="builder-fields builder-format-options">
              <label className="kit-field"><span>{spanish ? "Cantidad de grupos" : "Number of groups"}</span><input type="number" name="group_count" min={2} max={16} defaultValue={2} /><small>{spanish ? "Se ajusta si hay menos equipos; el avance automático usa dos grupos." : "Automatically reduced if fewer teams register; automatic playoffs use two groups."}</small></label>
              <label className="kit-field"><span>{spanish ? "Clasifican por grupo" : "Qualifiers per group"}</span><input type="number" name="qualifiers_per_group" min={1} max={8} defaultValue={2} /></label>
              <label className="roster-visibility-option"><input type="checkbox" name="double_round_robin" /><span><strong>{spanish ? "Partido de ida y vuelta" : "Home and away"}</strong><small>{spanish ? "Duplica cada cruce y alterna localía." : "Creates a second leg and reverses home/away."}</small></span></label>
            </div>
          </div>
        </details>

        <div className="builder-notice"><ShieldCheck size={17} /><span>{spanish ? "Se guardará como borrador. Tú decides cuándo publicar y operar los partidos en vivo." : "This saves as a draft. You decide when to publish and operate live matches."}</span><Info size={15} /></div>
        {error && <p className="auth-message" role="alert">{error}</p>}
        <div className="builder-actions"><span><Sparkles size={15} />{spanish ? "Configuración guiada" : "Guided setup"}</span><button className="kit-button primary" type="submit">{spanish ? "Crear torneo" : "Create tournament"}</button></div>
      </form>
    </main>
  );
}
