import Link from "next/link";
import { ArrowRight, Flag, Radio } from "lucide-react";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { LiveMatchList } from "@/components/live-match-list";
import { findPublicMatches } from "@/lib/tournaments/public-matches";
import { getDictionary, isLocale } from "../../dictionaries";
import { headers } from "next/headers";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";

export default async function PublicResultsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const copy = getDictionary(locale);
  const requestHeaders = await headers();
  const viewerTimezone = inferTimezone(requestHeaders, requestHeaders.get("x-vercel-ip-country"));
  const matches = await findPublicMatches(locale, ["live", "paused", "finished"], "recent");
  const liveCount = matches.filter((match) => match.status === "live").length;
  const pausedCount = matches.filter((match) => match.status === "paused").length;
  const finishedCount = matches.filter((match) => match.status === "finished").length;

  return <main className="public-home match-hub-page">
    <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />
    <header className="match-hub-heading"><p className="section-kicker">{spanish ? "PULSO DE LOS TORNEOS" : "TOURNAMENT PULSE"}</p><div><h1>{spanish ? "En vivo y resultados" : "Live and results"}</h1><p>{spanish ? "Marcadores actualizados de competiciones públicas. Sigue el partido y revisa sus acciones." : "Updated scores from public competitions. Follow the match and review its events."}</p><p className="match-hub-timezone">{spanish ? `Horarios en tu zona aproximada: ${viewerTimezone}.` : `Times shown in your approximate local zone: ${viewerTimezone}.`}</p></div><div className="match-hub-statuses">{liveCount > 0 && <span className="tournament-state is-live"><Radio size={13} />{spanish ? `${liveCount} EN VIVO` : `${liveCount} LIVE`}</span>}{pausedCount > 0 && <span className="tournament-state">{spanish ? `${pausedCount} EN PAUSA` : `${pausedCount} PAUSED`}</span>}{finishedCount > 0 && <span className="tournament-state">{spanish ? `${finishedCount} FINALIZADOS` : `${finishedCount} FINISHED`}</span>}{liveCount + pausedCount === 0 && <span className="tournament-state">{spanish ? "SIN PARTIDOS ACTIVOS" : "NO ACTIVE MATCHES"}</span>}</div></header>
    {matches.length ? <LiveMatchList locale={locale} viewerTimezone={viewerTimezone} matches={matches} /> : <section className="match-hub-empty"><Flag size={21} /><div><h2>{spanish ? "Todavía no hay resultados públicos" : "No public results yet"}</h2><p>{spanish ? "Cuando un torneo publique sus partidos, el marcador y el historial aparecerán aquí." : "Once a tournament publishes matches, scores and event history will appear here."}</p><Link href={`/${locale}/portal`}>{spanish ? "Explorar torneos" : "Explore tournaments"}<ArrowRight size={14} /></Link></div></section>}
  </main>;
}
