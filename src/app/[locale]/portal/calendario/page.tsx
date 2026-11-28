import Link from "next/link";
import { ArrowRight, CalendarDays, Flag } from "lucide-react";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { LiveMatchList } from "@/components/live-match-list";
import { findPublicMatches } from "@/lib/tournaments/public-matches";
import { getDictionary, isLocale } from "../../dictionaries";
import { headers } from "next/headers";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";

export default async function PublicCalendarPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const copy = getDictionary(locale);
  const requestHeaders = await headers();
  const viewerTimezone = inferTimezone(requestHeaders, requestHeaders.get("x-vercel-ip-country"));
  const matches = await findPublicMatches(locale, ["scheduled", "live", "paused", "postponed"], "upcoming");

  return <main className="public-home match-hub-page">
    <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />
    <header className="match-hub-heading"><p className="section-kicker">{spanish ? "AGENDA ABIERTA" : "OPEN FIXTURES"}</p><div><h1>{spanish ? "Calendario público" : "Public calendar"}</h1><p>{spanish ? "Partidos en curso y próximos encuentros de torneos publicados." : "Ongoing matches and upcoming fixtures from published tournaments."}</p><p className="match-hub-timezone">{spanish ? `Horarios en tu zona aproximada: ${viewerTimezone}.` : `Times shown in your approximate local zone: ${viewerTimezone}.`}</p></div></header>
    {matches.length ? <LiveMatchList locale={locale} viewerTimezone={viewerTimezone} matches={matches} /> : <section className="match-hub-empty"><CalendarDays size={21} /><div><h2>{spanish ? "No hay partidos próximos" : "No upcoming matches"}</h2><p>{spanish ? "Los próximos encuentros públicos aparecerán aquí cuando los organizadores publiquen sus calendarios." : "Upcoming public fixtures will appear here once organizers publish their schedules."}</p><Link href={`/${locale}/portal`}>{spanish ? "Explorar torneos" : "Explore tournaments"}<ArrowRight size={14} /></Link></div></section>}
  </main>;
}
