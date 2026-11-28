import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import { FollowToggle } from "@/components/follow-toggle";
import type { PublicTournament } from "@/lib/tournaments/public";

type Props = { tournament: PublicTournament; locale: string; viewerTimezone?: string };

export function TournamentCard({ tournament, locale, viewerTimezone }: Props) {
  const spanish = locale === "es";
  const sportName = tournament.sport === "football"
    ? spanish ? "Fútbol" : "Football"
    : tournament.sport === "basketball" ? spanish ? "Baloncesto" : "Basketball" : spanish ? "Béisbol" : "Baseball";
  const date = tournament.starts_on
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: viewerTimezone || tournament.timezone_iana || "UTC" })
      .format(new Date(`${tournament.starts_on}T12:00:00Z`))
    : spanish ? "Fecha por anunciar" : "Date to be announced";
  const live = tournament.isLive === true;
  const path = `/${locale}/${spanish ? "torneos" : "tournaments"}/${tournament.slug}`;
  const followLabels = spanish
    ? { follow: "Seguir torneo", following: "Siguiendo", unavailable: "No se pudo guardar en este navegador." }
    : { follow: "Follow tournament", following: "Following", unavailable: "Could not save in this browser." };

  return (
    <article className="tournament-card">
      <div className="tournament-card-top">
        <span className={`tournament-sport sport-${tournament.sport}`}>{sportName}</span>
        <span className={live ? "tournament-state is-live" : "tournament-state"}>
          {live && <Radio size={13} />}
          {live ? spanish ? "EN VIVO" : "LIVE NOW" : tournament.status === "active" ? spanish ? "EN CURSO" : "IN PROGRESS" : tournament.status === "registration" ? spanish ? "INSCRIPCIÓN ABIERTA" : "REGISTRATION OPEN" : spanish ? "FINALIZADO" : "COMPLETED"}
        </span>
      </div>
      <Link className="tournament-card-main" href={path}>
        <p className="tournament-discipline">{tournament.discipline}</p>
        <h2>{tournament.name}</h2>
        <p className="tournament-date">{date}</p>
        {tournament.description && <p className="tournament-description">{tournament.description}</p>}
        <span className="tournament-open">{spanish ? "Ver torneo" : "View tournament"}<ArrowUpRight size={15} /></span>
      </Link>
      <div className="tournament-card-actions">
        <FollowToggle tournament={{ tournamentId: tournament.id, name: tournament.name, sport: sportName, href: path }} labels={followLabels} />
      </div>
    </article>
  );
}
