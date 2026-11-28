import Link from "next/link";
import { ArrowLeft, LockKeyhole, Save, Shield } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";
import { saveTeamRosterAction, updateTeamAction } from "../actions";
import { PlayerPhotoUploader } from "@/components/organizer/player-photo-uploader";
import { TeamLogoUploader } from "@/components/organizer/team-logo-uploader";

export default async function TeamSettingsPage({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; rosterSaved?: string }>;
}) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: team } = await supabase.from("copa_teams").select("id,name,sport,primary_color,secondary_color,is_public,logo_asset_id")
    .eq("id", id).maybeSingle();
  if (!team) notFound();
  const { data: players } = await supabase.from("copa_team_players")
    .select("id,display_name,default_jersey_number,photo_asset_id").eq("team_id", id).order("default_jersey_number");
  const { data: tournaments } = await supabase.rpc("copa_list_team_tournaments", { target_team_id: id });
  const updateAction = updateTeamAction.bind(null, locale, id);
  const rosterAction = saveTeamRosterAction.bind(null, locale, id);
  const playerLines = (players ?? []).map((player) => player.default_jersey_number === null ? player.display_name : `${player.display_name} | ${player.default_jersey_number}`).join("\n");
  const photoIds = (players ?? []).map((player) => player.photo_asset_id).filter((assetId): assetId is string => Boolean(assetId));
  const { data: photoAssets } = photoIds.length
    ? await supabase.from("copa_media_assets").select("id,storage_path").in("id", [...photoIds, ...(team.logo_asset_id ? [team.logo_asset_id] : [])])
    : team.logo_asset_id
      ? await supabase.from("copa_media_assets").select("id,storage_path").eq("id", team.logo_asset_id)
      : { data: [] };
  const photoUrlByAsset = new Map<string, string>();
  for (const asset of photoAssets ?? []) {
    const { data } = await supabase.storage.from("copa-media").createSignedUrl(asset.storage_path, 3600);
    if (data?.signedUrl) photoUrlByAsset.set(asset.id, data.signedUrl);
  }
  const teamLogoUrl = team.logo_asset_id ? photoUrlByAsset.get(team.logo_asset_id) : undefined;
  const message = query.saved ? spanish ? "Identidad del equipo guardada." : "Team identity saved."
    : query.rosterSaved ? spanish ? "Plantel base actualizado." : "Base roster updated."
      : query.error === "invalid" ? spanish ? "Revisa el nombre y los colores." : "Check the name and colors."
        : query.error === "roster" ? spanish ? "No se pudo actualizar el plantel." : "Could not update the roster."
          : query.error === "save" ? spanish ? "No se pudieron guardar los cambios." : "Could not save your changes." : "";
  const sport = team.sport === "football" ? spanish ? "Fútbol" : "Football" : team.sport === "basketball" ? spanish ? "Baloncesto" : "Basketball" : spanish ? "Béisbol" : "Baseball";

  return <main className="organizer-page">
    <Link href={`/${locale}/admin/equipos`} className="organizer-back"><ArrowLeft size={15} />{spanish ? "Mis equipos" : "My teams"}</Link>
    <header className="team-detail-heading"><span className="team-detail-mark" style={{ background: team.primary_color, color: team.secondary_color }}>{teamLogoUrl ? <img src={teamLogoUrl} alt="" /> : <Shield size={27} />}</span><div><p className="section-kicker">{sport}</p><h1>{team.name}</h1><p>{spanish ? "Perfil de club" : "Club profile"}</p></div></header>
    {message && <p className={`organizer-flash${query.error ? " is-error" : ""}`} role="status">{message}</p>}
    <section className="team-settings-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "IDENTIDAD" : "IDENTITY"}</p><h2>{spanish ? "Datos del equipo" : "Team details"}</h2><p>{spanish ? "Nombre, colores y visibilidad del perfil del club." : "Name, colors and visibility of your club profile."}</p></div></div>
      <form className="team-settings-form" action={updateAction}>
        <div className="team-logo-setting"><span><strong>{spanish ? "Escudo del equipo" : "Team logo"}</strong><small>{spanish ? "Aparece junto a la identidad del club." : "Shown with your club identity."}</small></span><TeamLogoUploader teamId={id} imageUrl={teamLogoUrl} locale={locale} /></div>
        <label className="kit-field wide"><span>{spanish ? "Nombre" : "Name"}</span><input name="name" defaultValue={team.name} required maxLength={80} /></label>
        <label className="kit-field"><span>{spanish ? "Color principal" : "Primary color"}</span><input type="color" name="primary_color" defaultValue={team.primary_color} /></label>
        <label className="kit-field"><span>{spanish ? "Color secundario" : "Secondary color"}</span><input type="color" name="secondary_color" defaultValue={team.secondary_color} /></label>
        <label className="team-public-setting"><input type="checkbox" name="is_public" defaultChecked={team.is_public} /><span><strong>{spanish ? "Perfil público" : "Public profile"}</strong><small>{spanish ? "El nombre y los colores se pueden ver en torneos públicos. El plantel base sigue privado." : "Name and colors can appear in public tournaments. The base roster stays private."}</small></span></label>
        <button className="kit-button primary" type="submit"><Save size={15} />{spanish ? "Guardar identidad" : "Save identity"}</button>
      </form>
    </section>
    <section className="team-settings-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "PLANTEL DEL CLUB" : "CLUB ROSTER"}</p><h2>{spanish ? "Plantel base" : "Base roster"}</h2><p>{spanish ? "Este plantel es una referencia reutilizable. Cada organizador crea y aprueba una plantilla diferente para su torneo." : "This roster is a reusable starting point. Each tournament organizer creates and approves a separate roster for their tournament."}</p></div><span className="private-badge"><LockKeyhole size={13} />{spanish ? "PRIVADO" : "PRIVATE"}</span></div>
      <div className="team-player-photo-list">{(players ?? []).map((player) => <article className="team-player-photo-row" key={player.id}>
        <PlayerPhotoUploader teamId={id} playerId={player.id} imageUrl={player.photo_asset_id ? photoUrlByAsset.get(player.photo_asset_id) : undefined} locale={locale} />
        <span><strong>{player.display_name}</strong>{player.default_jersey_number !== null && <small>#{player.default_jersey_number}</small>}</span>
      </article>)}</div>
      <form className="team-roster-form" action={rosterAction}>
        <label className="kit-field"><span>{spanish ? "Una persona por línea · número opcional después de |" : "One person per line · optional number after |"}</span><textarea name="players" rows={10} defaultValue={playerLines} placeholder={spanish ? "Valeria Pérez | 10\nMaría Gómez | 7" : "Alex Morgan | 10\nJordan Lee | 7"} /></label>
        <p>{spanish ? "Máximo 40 jugadores. Los nombres y números de una plantilla aprobada en un torneo no cambian al editar este plantel." : "Up to 40 players. Editing this roster never changes names or numbers in an approved tournament roster."}</p>
        <button className="kit-button primary" type="submit"><Save size={15} />{spanish ? "Guardar plantel base" : "Save base roster"}</button>
      </form>
    </section>
    <section className="team-settings-section team-tournament-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "EDICIONES" : "TOURNAMENTS"}</p><h2>{spanish ? "Este equipo compite en" : "This team competes in"}</h2><p>{spanish ? "Cada torneo guarda su propia plantilla. Los cambios del plantel base no afectan las ediciones vinculadas." : "Each tournament keeps its own roster. Base roster changes do not affect linked editions."}</p></div><span className="team-tournament-count">{tournaments?.length ?? 0}</span></div>
      {tournaments?.length ? <div className="team-tournament-list">{tournaments.map((entry) => {
        const rosterReady = entry.roster_status === "approved" || entry.roster_status === "locked";
        const tournamentStatus = entry.tournament_status === "registration" ? spanish ? "Inscripciones" : "Registration"
          : entry.tournament_status === "active" ? spanish ? "En curso" : "In progress"
            : entry.tournament_status === "finished" ? spanish ? "Finalizado" : "Finished"
              : entry.tournament_status === "cancelled" ? spanish ? "Cancelado" : "Cancelled"
                : spanish ? "Borrador" : "Draft";
        const entryStatus = entry.entry_status === "accepted" ? spanish ? "Participación confirmada" : "Entry accepted"
          : entry.entry_status === "invited" ? spanish ? "Invitación pendiente" : "Invitation pending"
            : entry.entry_status === "requested" ? spanish ? "Solicitud pendiente" : "Application pending"
              : entry.entry_status === "waitlisted" ? spanish ? "En lista de espera" : "Waitlisted"
                : entry.entry_status === "withdrawn" ? spanish ? "Retirado" : "Withdrawn"
                  : entry.entry_status === "disqualified" ? spanish ? "Descalificado" : "Disqualified"
                    : entry.entry_status === "rejected" ? spanish ? "Rechazado" : "Rejected"
                      : spanish ? "Pendiente" : "Pending";
        const startDate = entry.starts_on ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(`${entry.starts_on}T12:00:00`)) : null;
        const content = <><div className="team-tournament-main"><div><span>{entry.category_name}</span><h3>{entry.tournament_name}</h3></div><span className={`team-tournament-roster ${rosterReady ? "is-approved" : ""}`}>{rosterReady ? spanish ? "Plantilla aprobada" : "Roster approved" : entry.roster_status === "draft" || entry.roster_status === "submitted" ? spanish ? "Plantilla en preparación" : "Roster in progress" : spanish ? "Sin plantilla" : "No roster yet"}</span></div><div className="team-tournament-meta"><span>{entryStatus}</span><span>{tournamentStatus}</span><span>{entry.roster_player_count} {spanish ? "jugadores" : "players"}</span>{startDate && <span>{startDate}</span>}</div></>;
        return entry.tournament_visibility === "public" && entry.tournament_status !== "draft"
          ? <Link className="team-tournament-card" href={`/${locale === "es" ? "torneos" : "tournaments"}/${entry.tournament_slug}`} key={entry.entry_id}>{content}</Link>
          : <article className="team-tournament-card is-private" key={entry.entry_id}>{content}<span className="private-badge"><LockKeyhole size={12} />{spanish ? "Acceso restringido" : "Restricted access"}</span></article>;
      })}</div> : <div className="team-tournaments-empty"><p>{spanish ? "Todavía no hay participaciones vinculadas. Cuando un organizador invite a este equipo y aceptes el enlace, verás aquí el estado de su edición." : "No linked entries yet. Once an organizer invites this team and you accept the link, its tournament status will appear here."}</p></div>}
    </section>
  </main>;
}
