"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CirclePause, Radio } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type MatchDisplay = {
  id: string;
  competitionName?: string;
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
  const [connection, setConnection] = useState<"connecting" | "live" | "offline">("connecting");
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const spanish = locale === "es";

  useEffect(() => {
    setRows(matches);
  }, [matches]);

  useEffect(() => {
    const supabase = createClient();
    const publicMatchIds = new Set(matches.map((match) => match.id));
    let change = supabase.channel(`tournament-matches:${tournamentId ?? "public"}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "copa_matches",
        ...(tournamentId ? { filter: `tournament_id=eq.${tournamentId}` } : {}),
      }, (payload) => {
        if (payload.eventType === "INSERT" || payload.eventType === "DELETE") {
          const changedId = payload.eventType === "INSERT"
            ? (payload.new as { id?: string }).id
            : (payload.old as { id?: string }).id;
          if (payload.eventType === "DELETE" && (!changedId || !publicMatchIds.has(changedId))) return;
          setLastSync(Date.now());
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
        if (!updated.id || !publicMatchIds.has(updated.id)) return;
        setLastSync(Date.now());
        setRows((current) => current.map((row) => row.id === updated.id ? {
          ...row,
          score: updated.score ?? row.score,
          status: updated.status ?? row.status,
          scheduledAt: updated.scheduled_at === undefined ? row.scheduledAt : updated.scheduled_at,
          venue: updated.venue_name === undefined ? row.venue : updated.venue_name,
          roundLabel: updated.round_label === undefined ? row.roundLabel : updated.round_label,
        } : row));
        router.refresh();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "copa_match_events" }, (payload) => {
        const event = payload.new as { match_id?: string };
        if (!event.match_id || !publicMatchIds.has(event.match_id)) return;
        setLastSync(Date.now());
        router.refresh();
      });
    const channel = change.subscribe((status) => {
      if (status === "SUBSCRIBED") setConnection("live");
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setConnection("offline");
    });
    const refreshTimer = window.setInterval(() => { router.refresh(); setLastCheck(Date.now()); }, 25_000);
    return () => { window.clearInterval(refreshTimer); void supabase.removeChannel(channel); };
  }, [router, tournamentId, matches]);

  const dateTime = (value: string, timezone: string) => new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: viewerTimezone || timezone || "UTC",
  }).format(new Date(value));

  const lastSyncLabel = lastSync === null ? null : new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: viewerTimezone || "UTC" }).format(lastSync);
  const lastCheckLabel = lastCheck === null ? null : new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: viewerTimezone || "UTC" }).format(lastCheck);
  return <div className="match-list-shell"><p className={`match-list-connection ${connection === "live" ? "connected" : ""}`} role="status"><i />{connection === "live" ? spanish ? "Canal de actualizaciones conectado" : "Updates channel connected" : connection === "offline" ? spanish ? "Canal desconectado · comprobación cada 25 s" : "Channel disconnected · checking every 25 s" : spanish ? "Conectando · comprobación cada 25 s" : "Connecting · checking every 25 s"}{lastSyncLabel && <span>{spanish ? `Última actualización recibida ${lastSyncLabel}` : `Last realtime update ${lastSyncLabel}`}</span>}{lastCheckLabel && <span>{spanish ? `Última comprobación solicitada ${lastCheckLabel}` : `Last refresh requested ${lastCheckLabel}`}</span>}</p><div className="match-list" aria-live="polite">
    {rows.map((match) => {
      const homeScore = match.score.home ?? match.score.home_score ?? "—";
      const awayScore = match.score.away ?? match.score.away_score ?? "—";
      const live = match.status === "live" || match.status === "paused";
      return <article className={`match-row${match.status === "live" ? " is-live" : match.status === "paused" ? " is-paused" : ""}`} key={match.id}>
        <div className="match-row-meta">{match.competitionName && <span>{match.competitionName}</span>}<span>{match.categoryName}</span>{match.roundLabel && <span>{match.roundLabel}</span>}
          {live ? <time>{match.status === "paused" ? <CirclePause size={12} /> : <Radio size={12} />}{match.status === "paused" ? spanish ? "EN PAUSA" : "PAUSED" : spanish ? "EN VIVO" : "LIVE"}</time>
            : match.status === "finished" ? <time>{spanish ? "FINALIZADO" : "FINAL"}</time>
              : match.status === "postponed" ? <time>{spanish ? "APLAZADO" : "POSTPONED"}</time>
                : match.scheduledAt && <time>{dateTime(match.scheduledAt, match.timezone)}</time>}
        </div>
        <div className="match-row-teams"><span>{match.homeName}</span><strong>{String(homeScore)} <i>:</i> {String(awayScore)}</strong><span>{match.awayName}</span></div>
        {match.venue && <p className="match-venue">{match.venue}</p>}
        {match.detailHref && <Link className="match-detail-link" href={match.detailHref}>{spanish ? "Ver partido y acciones" : "View match and events"}</Link>}
      </article>;
    })}
  </div></div>;
}
