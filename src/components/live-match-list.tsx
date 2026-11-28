"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Radio } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type MatchDisplay = {
  id: string;
  categoryName: string;
  homeName: string;
  awayName: string;
  scheduledAt: string | null;
  timezone: string;
  venue: string | null;
  roundLabel: string | null;
  status: string;
  score: Record<string, unknown>;
  detailHref?: string;
};

export function LiveMatchList({ tournamentId, locale, viewerTimezone, matches }: { tournamentId?: string; locale: string; viewerTimezone?: string; matches: MatchDisplay[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(matches);
  const spanish = locale === "es";

  useEffect(() => {
    setRows(matches);
  }, [matches]);

  useEffect(() => {
    const supabase = createClient();
    let change = supabase.channel(`tournament-matches:${tournamentId ?? "public"}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "copa_matches",
        ...(tournamentId ? { filter: `tournament_id=eq.${tournamentId}` } : {}),
      }, (payload) => {
        if (payload.eventType === "INSERT" || payload.eventType === "DELETE") {
          router.refresh();
          return;
        }
        const updated = payload.new as {
          id?: string;
          score?: Record<string, unknown>;
          status?: string;
          scheduled_at?: string | null;
          venue_name?: string | null;
          round_label?: string | null;
        };
        if (!updated.id) return;
        setRows((current) => current.map((row) => row.id === updated.id ? {
          ...row,
          score: updated.score ?? row.score,
          status: updated.status ?? row.status,
          scheduledAt: updated.scheduled_at === undefined ? row.scheduledAt : updated.scheduled_at,
          venue: updated.venue_name === undefined ? row.venue : updated.venue_name,
          roundLabel: updated.round_label === undefined ? row.roundLabel : updated.round_label,
        } : row));
        router.refresh();
      });
    const channel = change.subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [router, tournamentId]);

  const dateTime = (value: string, timezone: string) => new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: viewerTimezone || timezone || "UTC",
  }).format(new Date(value));

  return <div className="match-list" aria-live="polite">
    {rows.map((match) => {
      const homeScore = match.score.home ?? match.score.home_score ?? "—";
      const awayScore = match.score.away ?? match.score.away_score ?? "—";
      const live = match.status === "live" || match.status === "paused";
      return <article className={`match-row${live ? " is-live" : ""}`} key={match.id}>
        <div className="match-row-meta"><span>{match.categoryName}</span>{match.roundLabel && <span>{match.roundLabel}</span>}
          {live ? <time><Radio size={12} />{spanish ? "EN VIVO" : "LIVE"}</time> : match.scheduledAt && <time>{dateTime(match.scheduledAt, match.timezone)}</time>}
        </div>
        <div className="match-row-teams"><span>{match.homeName}</span><strong>{String(homeScore)} <i>:</i> {String(awayScore)}</strong><span>{match.awayName}</span></div>
        {match.venue && <p className="match-venue">{match.venue}</p>}
        {match.detailHref && <Link className="match-detail-link" href={match.detailHref}>{spanish ? "Ver partido y acciones" : "View match and events"}</Link>}
      </article>;
    })}
  </div>;
}
