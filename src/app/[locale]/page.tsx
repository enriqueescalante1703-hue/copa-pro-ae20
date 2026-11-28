import Link from "next/link";
import { ArrowDownRight, ArrowRight, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { HomeLiveFeature } from "@/components/home-live-feature";
import { TournamentCard } from "@/components/tournament-card";
import { findPublicTournaments } from "@/lib/tournaments/public";
import { headers } from "next/headers";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";
import { getDictionary, isLocale } from "./dictionaries";

export default async function HomePage({
  params,
}: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const copy = getDictionary(locale);
  const requestHeaders = await headers();
  const viewerTimezone = inferTimezone(requestHeaders, requestHeaders.get("x-vercel-ip-country"));
  const tournaments = await findPublicTournaments({ sort: "hot" });
  return (
    <main className="public-home">
      <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />

      <section className="home-hero" aria-labelledby="home-title">
        <div className="hero-copy">
          <p className="home-kicker"><span />{copy.hero.kicker}</p>
          <h1 id="home-title">{copy.hero.title.split("\n").map((line, index) => (
            <span key={line} className={index === 1 ? "hero-title-accent" : undefined}>{line}</span>
          ))}</h1>
          <p className="hero-description">{copy.hero.description}</p>
          <div className="hero-actions">
            <Link className="button-dark" href={`/${locale}/portal`}>
              {copy.hero.browse}<ArrowRight size={17} />
            </Link>
            <Link className="button-text" href={`/${locale}/registro`}>
              {copy.hero.create}<ArrowDownRight size={17} />
            </Link>
          </div>
          <div className="sport-line" aria-label={copy.discovery.all}>
            <span>FOOTBALL</span><i /> <span>BASKETBALL</span><i /> <span>BASEBALL</span>
          </div>
        </div>

        <HomeLiveFeature locale={locale} copy={copy.hero} />
      </section>

      <section id="producto" className="discovery-section" aria-labelledby="discovery-title">
        <div className="discovery-heading">
          <div>
            <p className="section-kicker">{copy.discovery.eyebrow}</p>
            <h2 id="discovery-title">{copy.discovery.title}</h2>
          </div>
          <Link className="all-tournaments" href={`/${locale}/portal`}>
            {copy.nav.tournaments}<ArrowRight size={16} />
          </Link>
        </div>

        <div className="discovery-body">
          <nav className="sport-filters" aria-label={copy.discovery.all}>
            <Link className="sport-filter active" href={`/${locale}/portal`}><Trophy size={15} />{copy.discovery.all}</Link>
            <Link className="sport-filter" href={`/${locale}/portal?sport=football`}>{copy.discovery.football}</Link>
            <Link className="sport-filter" href={`/${locale}/portal?sport=basketball`}>{copy.discovery.basketball}</Link>
            <Link className="sport-filter" href={`/${locale}/portal?sport=baseball`}>{copy.discovery.baseball}</Link>
            <span className="filter-spacer" />
            <span className="local-follow-note">{copy.discovery.localNote}</span>
          </nav>

          {tournaments.length ? <div className="home-discovery-grid">
            {tournaments.slice(0, 3).map((tournament) => <TournamentCard key={tournament.id} tournament={tournament} locale={locale} viewerTimezone={viewerTimezone} />)}
          </div> : <div className="discovery-empty">
            <span className="empty-rule" />
            <div><h3>{copy.discovery.emptyTitle}</h3><p>{copy.discovery.emptyDetail}</p></div>
            <Link href={`/${locale}/registro`}>{copy.hero.create}<ArrowRight size={14} /></Link>
          </div>}
        </div>
      </section>

      <footer className="home-footer">
        <span>© COPA PRO</span>
        <span>{copy.footer.copyright}</span>
        <div><Link href={`/${locale}#producto`}>{copy.footer.about}</Link><Link href={`/${locale}/${locale === "es" ? "privacidad" : "privacy"}`}>{copy.footer.privacy}</Link></div>
      </footer>
    </main>
  );
}
