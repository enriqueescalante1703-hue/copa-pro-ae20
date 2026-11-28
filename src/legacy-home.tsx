import Link from "next/link";
import { ArrowRight, CalendarDays, Radio, Trophy, Users } from "lucide-react";

export default function Home() {
  return (
    <main className="landing">
      <header className="public-header">
        <Link href="/" className="brand">
          <span className="brand-mark">CP</span>
          <div>
            <b>COPA PRO</b>
            <small>BY AE20</small>
          </div>
        </Link>
        <nav>
          <Link href="/portal">Torneos</Link>
          <Link href="/portal/calendario">Calendario</Link>
          <Link href="/portal/resultados">Resultados</Link>
          <Link className="button secondary" href="/login">
            Ingresar
          </Link>
        </nav>
      </header>
      <section className="hero">
        <div>
          <span className="eyebrow">Gestión profesional de baloncesto</span>
          <h1>
            Organiza cada partido.
            <br />
            <em>Controla cada victoria.</em>
          </h1>
          <p>
            La plataforma completa para torneos, equipos, jugadores, estadísticas
            y transmisiones en vivo.
          </p>
          <div className="hero-actions">
            <Link
              className="button primary"
              href="/admin"
            >
              Abrir panel{" "}
              <ArrowRight size={18} />
            </Link>
            <Link className="button ghost" href="/portal">
              Ver portal público
            </Link>
          </div>
        </div>
        <div className="hero-card">
          <div className="live-pill">
            <Radio size={14} /> EN VIVO
          </div>
          <div className="scoreboard">
            <div>
              <span className="team-dot blue" />
              <b>ÁGUILAS</b>
              <strong>68</strong>
            </div>
            <div>
              <span className="team-dot red" />
              <b>TIGRES</b>
              <strong>63</strong>
            </div>
          </div>
          <div className="clock">Q4 · 02:18</div>
        </div>
      </section>
      <section className="feature-grid">
        <article>
          <Trophy />
          <b>Torneos</b>
          <span>Formatos, categorías y fases</span>
        </article>
        <article>
          <Users />
          <b>Jugadores</b>
          <span>Plantillas y avatares únicos</span>
        </article>
        <article>
          <CalendarDays />
          <b>Calendarios</b>
          <span>Encuentros organizados</span>
        </article>
        <article>
          <Radio />
          <b>Marcador en vivo</b>
          <span>Acciones en tiempo real</span>
        </article>
      </section>
    </main>
  );
}
