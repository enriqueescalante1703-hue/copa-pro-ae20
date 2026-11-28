import Link from "next/link";
import { ArrowRight, Radio } from "lucide-react";
import { LiveMatchList } from "@/components/live-match-list";
import { findLiveMatches } from "@/lib/tournaments/public";

export async function HomeLiveFeature({ locale, copy }: {
  locale: string;
  copy: { liveLabel: string; liveEmpty: string; liveEmptyDetail: string; liveAction: string };
}) {
  const { items, total } = await findLiveMatches();
  const spanish = locale === "es";

  if (!items.length) {
    return (
      <aside className="live-feature" aria-label={copy.liveLabel}>
        <div className="live-feature-top">
          <span className="live-indicator"><i />{copy.liveLabel}</span>
          <span className="live-count">00</span>
        </div>
        <div className="live-empty-mark"><Radio size={25} strokeWidth={1.6} /></div>
        <h2>{copy.liveEmpty}</h2>
        <p>{copy.liveEmptyDetail}</p>
        <Link href={`/${locale}/portal`}>{copy.liveAction}<ArrowRight size={15} /></Link>
        <div className="live-grid-lines" aria-hidden="true" />
      </aside>
    );
  }

  const first = items[0];
  const tournamentPath = `/${locale}/${spanish ? "torneos" : "tournaments"}/${first.tournamentSlug}`;
  const detailPath = `${tournamentPath}/${spanish ? "partidos" : "matches"}/${first.id}`;
  const display = {
    id: first.id,
    categoryName: first.categoryName,
    homeName: first.homeName,
    awayName: first.awayName,
    scheduledAt: first.scheduledAt,
    timezone: first.timezone,
    venue: first.venue,
    roundLabel: first.roundLabel,
    status: first.status,
    score: first.score,
    detailHref: detailPath,
  };

  return (
    <aside className="live-feature live-feature-has-match" aria-label={copy.liveLabel}>
      <div className="live-feature-top">
        <span className="live-indicator"><i />{copy.liveLabel}</span>
        <span className="live-count">{total > 99 ? "99+" : String(total).padStart(2, "0")}</span>
      </div>
      <p className="live-tournament-name">{first.tournamentName}</p>
      <LiveMatchList locale={locale} matches={[display]} />
      {total > 1 && <p className="live-more-count">{spanish ? `+${total - 1} partidos en vivo` : `+${total - 1} live matches`}</p>}
      <Link href={tournamentPath}>{spanish ? "Ver torneo" : "View tournament"}<ArrowRight size={15} /></Link>
      <div className="live-grid-lines" aria-hidden="true" />
    </aside>
  );
}
