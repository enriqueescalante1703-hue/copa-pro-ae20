import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { TournamentCard } from "@/components/tournament-card";
import { getDictionary, isLocale } from "../dictionaries";
import { findPublicTournaments } from "@/lib/tournaments/public";
import { headers } from "next/headers";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";

type ExplorePageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; sport?: string; sort?: string }>;
};

const sports = ["all", "football", "basketball", "baseball"] as const;

export default async function ExplorePage({ params, searchParams }: ExplorePageProps) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();

  const copy = getDictionary(locale);
  const requestHeaders = await headers();
  const viewerTimezone = inferTimezone(requestHeaders, requestHeaders.get("x-vercel-ip-country"));
  const selectedSport = sports.includes(query.sport as (typeof sports)[number]) ? query.sport : "all";
  const selectedSort = query.sort === "recent" ? "recent" : "hot";
  const tournaments = await findPublicTournaments({ sport: selectedSport, query: query.q, sort: selectedSort });

  return (
    <main className="public-home explore-page">
      <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />
      <section className="explore-heading">
        <p className="section-kicker">{copy.explore.eyebrow}</p>
        <div className="explore-title-row">
          <div>
            <h1>{copy.explore.title}</h1>
            <p>{copy.explore.description}</p>
          </div>
          <Link className="home-create-link" href={`/${locale}/registro`}>
            {copy.nav.createTournament}<ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <form className="explore-controls" action={`/${locale}/portal`} method="get">
        <label className="explore-search">
          <span>{copy.explore.searchLabel}</span>
          <div>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={copy.explore.searchPlaceholder}
            />
          </div>
        </label>
        <label className="explore-select">
          <span>{copy.explore.sportLabel}</span>
          <select name="sport" defaultValue={selectedSport}>
            <option value="all">{copy.explore.allSports}</option>
            <option value="football">{copy.explore.football}</option>
            <option value="basketball">{copy.explore.basketball}</option>
            <option value="baseball">{copy.explore.baseball}</option>
          </select>
        </label>
        <label className="explore-select">
          <span>{copy.explore.sortLabel}</span>
          <select name="sort" defaultValue={selectedSort}>
            <option value="hot">{copy.explore.hot}</option>
            <option value="recent">{copy.explore.recent}</option>
          </select>
        </label>
        <button className="explore-submit" type="submit">{copy.explore.searchAction}</button>
      </form>

      {tournaments.length ? (
        <section className="tournament-grid" aria-label={copy.explore.title}>
          {tournaments.map((tournament) => <TournamentCard key={tournament.id} tournament={tournament} locale={locale} viewerTimezone={viewerTimezone} />)}
        </section>
      ) : (
        <section className="explore-results" aria-live="polite">
          <span className="empty-rule" />
          <div>
            <h2>{copy.explore.emptyTitle}</h2>
            <p>{copy.explore.emptyDetail}</p>
          </div>
          {(query.q || selectedSport !== "all" || selectedSort !== "hot") && (
            <Link href={`/${locale}/portal`} className="explore-clear">{copy.explore.clear}</Link>
          )}
        </section>
      )}
    </main>
  );
}
