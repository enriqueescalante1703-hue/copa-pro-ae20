import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, CirclePlus, LockKeyhole, Radio, ShieldCheck, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";
import { ClaimLinkButton } from "@/components/organizer/claim-link-button";
import { addTournamentEntry, approveTournamentRoster, cancelTournamentRosterAmendment, importClubRoster, reviewTournamentRequest, saveTournamentRoster, startTournamentRosterAmendment, toggleTournamentPublication } from "./actions";

type Props = { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ error?: string; added?: string; saved?: string; approved?: string; amendment?: string; amendment_cancelled?: string; publication?: string; reviewed?: string; imported?: string }> };

export default async function OrganizerTournamentPage({ params, searchParams }: Props) {
  const [{ locale, id }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: tournament } = await supabase.from("copa_tournaments")
    .select("id,organizer_user_id,name,sport,discipline,country_code,timezone_iana,starts_on,ends_on,visibility,registration_mode,status,rules,published_at")
    .eq("id", id).maybeSingle();
  if (!tournament) notFound();
  if (!user || user.id !== tournament.organizer_user_id) notFound();

  const [{ data: categories }, { data: entries }, { data: teams }, { data: matches }] = await Promise.all([
    supabase.from("copa_categories").select("id,name,division").eq("tournament_id", id).order("sort_order"),
    supabase.from("copa_entries").select("id,category_id,team_id,provisional_team_name,team_snapshot,status,accepted_at").eq("tournament_id", id).order("created_at"),
    supabase.from("copa_teams").select("id,name,sport").eq("owner_user_id", user.id).eq("sport", tournament.sport).order("name").limit(100),
    supabase.from("copa_matches").select("id,status").eq("tournament_id", id),
  ]);
  const { data: requests } = await supabase.from("copa_entry_requests")
    .select("id,category_id,proposed_team_name,created_at,status").eq("tournament_id", id).eq("status", "pending").order("created_at");
  const entryIds = (entries ?? []).map((entry) => entry.id);
  const { data: versions } = entryIds.length
    ? await supabase.from("copa_roster_versions").select("id,entry_id,version_number,status,locked_at").in("entry_id", entryIds).order("version_number", { ascending: false })
    : { data: [] };
  const versionIds = (versions ?? []).map((version) => version.id);
  const { data: players } = versionIds.length
    ? await supabase.from("copa_roster_players").select("id,roster_version_id,display_name,jersey_number,photo_asset_id").in("roster_version_id", versionIds).order("jersey_number")
    : { data: [] };
  const { data: amendments } = versionIds.length
    ? await supabase.from("copa_roster_amendments").select("replacement_version_id,previous_version_id,reason,created_at,approved_at,cancelled_at").in("replacement_version_id", versionIds).order("created_at", { ascending: false })
    : { data: [] };
  const mediaAssetIds = (players ?? []).map((player) => player.photo_asset_id).filter((assetId): assetId is string => Boolean(assetId));
  const { data: mediaAssets } = mediaAssetIds.length
    ? await supabase.from("copa_media_assets").select("id,storage_path").in("id", mediaAssetIds)
    : { data: [] };
  const rosterPhotoUrls = new Map<string, string>();
  for (const asset of mediaAssets ?? []) {
    const { data } = await supabase.storage.from("copa-media").createSignedUrl(asset.storage_path, 3600);
    if (data?.signedUrl) rosterPhotoUrls.set(asset.id, data.signedUrl);
  }

  const newestVersion = new Map<string, NonNullable<typeof versions>[number]>();
  const editableVersion = new Map<string, NonNullable<typeof versions>[number]>();
  const approvedVersion = new Map<string, NonNullable<typeof versions>[number]>();
  for (const version of versions ?? []) {
    if (!newestVersion.has(version.entry_id)) newestVersion.set(version.entry_id, version);
    if (!editableVersion.has(version.entry_id) && ["draft", "submitted"].includes(version.status)) editableVersion.set(version.entry_id, version);
    if (!approvedVersion.has(version.entry_id) && ["approved", "locked"].includes(version.status)) approvedVersion.set(version.entry_id, version);
  }
  const displayVersion = new Map<string, NonNullable<typeof versions>[number]>();
  for (const entry of entries ?? []) {
    const version = editableVersion.get(entry.id) ?? approvedVersion.get(entry.id) ?? newestVersion.get(entry.id);
    if (version) displayVersion.set(entry.id, version);
  }
  const rosterByVersion = new Map<string, string[]>();
  for (const player of players ?? []) {
    const line = player.jersey_number === null ? player.display_name : `${player.display_name} | ${player.jersey_number}`;
    rosterByVersion.set(player.roster_version_id, [...(rosterByVersion.get(player.roster_version_id) ?? []), line]);
  }
  const amendmentByVersion = new Map((amendments ?? []).map((amendment) => [amendment.replacement_version_id, amendment]));
  const versionById = new Map((versions ?? []).map((item) => [item.id, item]));
  const amendmentsByEntry = new Map<string, NonNullable<typeof amendments>>();
  for (const item of amendments ?? []) {
    const entryId = versionById.get(item.replacement_version_id)?.entry_id;
    if (entryId) amendmentsByEntry.set(entryId, [...(amendmentsByEntry.get(entryId) ?? []), item]);
  }
  const sportName = tournament.sport === "football" ? spanish ? "Fútbol" : "Football"
    : tournament.sport === "basketball" ? spanish ? "Baloncesto" : "Basketball" : spanish ? "Béisbol" : "Baseball";
  const statusLabel = tournament.status === "draft" ? spanish ? "Borrador" : "Draft"
    : tournament.status === "registration" ? spanish ? "Inscripción abierta" : "Registration open"
      : tournament.status === "active" ? spanish ? "En curso" : "In progress"
        : tournament.status === "finished" ? spanish ? "Finalizado" : "Finished" : spanish ? "Cancelado" : "Cancelled";
  const message = query.error === "capacity" ? spanish ? "El torneo o la categoría ya alcanzó su cupo. Libera una plaza o ajusta el cupo antes de aceptar otro equipo." : "The tournament or category is full. Free a place or adjust the limit before accepting another team."
    : query.error === "entry" ? spanish ? "No se pudo agregar el equipo. Revisa el nombre y la categoría." : "Could not add the team. Check its name and category."
    : query.error === "team" ? spanish ? "El equipo no existe o pertenece a otro deporte." : "That team was not found or uses another sport."
      : query.error === "roster" ? spanish ? "Añade al menos un jugador y revisa los números repetidos." : "Add at least one player and check for duplicate numbers."
        : query.error === "locked" ? spanish ? "La plantilla aprobada está bloqueada y ya no se puede editar." : "The approved roster is locked and cannot be changed."
          : query.added ? spanish ? "Equipo agregado. Completa y aprueba su plantilla." : "Team added. Complete and approve its roster."
            : query.saved ? spanish ? "Plantilla guardada." : "Roster saved."
                : query.approved ? spanish ? "Plantilla aprobada y bloqueada para este torneo." : "Roster approved and locked for this tournament."
                  : query.publication === "live" ? spanish ? "El torneo ya es público y aparece en Explorar." : "The tournament is public and appears in Explore."
                    : query.publication === "draft" ? spanish ? "El torneo volvió a borrador y ya no aparece en público." : "The tournament is back in draft and hidden from public listings."
              : query.error === "publish" ? spanish ? "No se pudo actualizar la publicación." : "Could not update tournament publication."
                : query.error === "request" ? spanish ? "No se pudo revisar la solicitud." : "Could not review the application."
                  : query.error === "import" ? spanish ? "No se pudo importar el plantel base. Verifica que exista y que la plantilla del torneo esté vacía." : "Could not import the base roster. Make sure it exists and the tournament roster is empty."
                    : query.imported ? spanish ? `Se importaron ${query.imported} jugadores al borrador del torneo.` : `Imported ${query.imported} players to the tournament draft.`
                  : query.error === "amendment_reason" ? spanish ? "Escribe un motivo de al menos 8 caracteres." : "Enter a reason with at least 8 characters."
                    : query.error === "amendment" ? spanish ? "No se pudo preparar una nueva versión. Comprueba que no haya otro borrador abierto." : "Could not prepare a new version. Check that no other draft is open."
                      : query.error === "amendment_live" ? spanish ? "Espera a que terminen o se pausen todos los partidos activos del equipo antes de cambiar su plantilla." : "Wait until all of this team's active matches finish or pause before changing its roster."
                  : query.amendment_cancelled ? spanish ? "Borrador de enmienda descartado; la plantilla aprobada y el historial se conservaron." : "Amendment draft discarded; the approved roster and history were preserved."
                    : query.error === "amendment_cancel" ? spanish ? "No se pudo descartar el borrador. Puede que ya haya sido aprobado o que el partido esté activo." : "Could not discard the draft. It may already be approved or a match may be active."
                      : query.amendment ? spanish ? "Borrador de cambio creado desde la plantilla aprobada. Revisa y aprueba la nueva versión." : "Change draft created from the approved roster. Review and approve the new version."
                        : query.reviewed ? spanish ? "Solicitud revisada." : "Application reviewed."
                : "";

  const addAction = addTournamentEntry.bind(null, locale, id);
  const liveCount = (matches ?? []).filter((match) => match.status === "live").length;
  const approvedCount = approvedVersion.size;
  const publicationAction = toggleTournamentPublication.bind(null, locale, id);

  return (
    <main className="organizer-page">
      <Link href={`/${locale}/admin/torneos`} className="organizer-back"><ArrowLeft size={15} />{spanish ? "Mis torneos" : "My tournaments"}</Link>
      <header className="tournament-admin-heading">
        <div><p className="section-kicker">{sportName} · {tournament.discipline.replaceAll("_", " ")}</p><h1>{tournament.name}</h1><p>{statusLabel} · {tournament.visibility === "public" ? spanish ? "Público" : "Public" : spanish ? "Privado" : "Private"}</p></div>
        <Link className="kit-button secondary organizer-matches-link" href={`/${locale}/admin/torneos/${id}/partidos`}>{spanish ? "Partidos" : "Matches"} <ArrowRight size={14} /></Link>
        <form action={publicationAction}><button className={`kit-button ${tournament.published_at && tournament.status !== "draft" ? "secondary" : "primary"}`} type="submit">{tournament.published_at && tournament.status !== "draft" ? spanish ? "Ocultar torneo" : "Unpublish tournament" : spanish ? "Publicar torneo" : "Publish tournament"}</button></form>
        <span className={`tournament-state${liveCount ? " is-live" : ""}`}>{liveCount > 0 && <Radio size={13} />}{liveCount ? spanish ? `${liveCount} EN VIVO` : `${liveCount} LIVE` : spanish ? "SIN PARTIDOS EN VIVO" : "NO LIVE MATCHES"}</span>
      </header>
      {message && <p className={`organizer-flash${query.error ? " is-error" : ""}`} role="status">{message}</p>}

      <section className="organizer-metrics">
        <div><Users size={17} /><strong>{entries?.length ?? 0}</strong><span>{spanish ? "equipos" : "teams"}</span></div>
        <div><ShieldCheck size={17} /><strong>{approvedCount}</strong><span>{spanish ? "plantillas cerradas" : "rosters approved"}</span></div>
        <div><CalendarDays size={17} /><strong>{matches?.length ?? 0}</strong><span>{spanish ? "partidos" : "matches"}</span></div>
      </section>

      {requests?.length ? <section className="organizer-section"><div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "SOLICITUDES" : "APPLICATIONS"}</p><h2>{spanish ? "Equipos pendientes" : "Teams to review"}</h2></div></div><div className="entry-request-list">{requests.map((request) => {
        const reviewAction = reviewTournamentRequest.bind(null, locale, id, request.id);
        return <article className="entry-request-card" key={request.id}><div><span>{categories?.find((category) => category.id === request.category_id)?.name}</span><h3>{request.proposed_team_name ?? (spanish ? "Equipo" : "Team")}</h3><small>{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(request.created_at))}</small></div><form action={reviewAction}><button className="request-accept" name="decision" value="accepted">{spanish ? "Aceptar" : "Accept"}</button><button name="decision" value="waitlisted">{spanish ? "Lista de espera" : "Waitlist"}</button><button name="decision" value="rejected">{spanish ? "Rechazar" : "Reject"}</button></form></article>;
      })}</div></section> : null}

      <section className="organizer-section">
        <div className="organizer-section-heading"><div><p className="section-kicker">{spanish ? "PARTICIPANTES" : "PARTICIPANTS"}</p><h2>{spanish ? "Equipos y plantillas" : "Teams and rosters"}</h2><p>{spanish ? "El organizador administra cada plantilla de esta edición. Al aprobarla, queda congelada." : "The organizer manages each roster for this edition. Approval freezes it."}</p></div></div>
        <form className="add-entry-form" action={addAction}>
          <label className="kit-field"><span>{spanish ? "Vincular un club existente" : "Link an existing club"}</span><select name="team_id" defaultValue=""><option value="">{spanish ? "O crea un equipo para este torneo" : "Or create a team for this tournament"}</option>{(teams ?? []).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>
          <label className="kit-field"><span>{spanish ? "Nombre del equipo del torneo" : "Tournament team name"}</span><input name="team_name" maxLength={80} placeholder={spanish ? "Ej. Las Águilas" : "e.g. The Eagles"} /></label>
          <label className="kit-field"><span>{spanish ? "Categoría" : "Category"}</span><select name="category_id" required>{(categories ?? []).map((category) => <option value={category.id} key={category.id}>{category.name}{category.division ? ` · ${category.division}` : ""}</option>)}</select></label>
          <button className="kit-button primary" type="submit"><CirclePlus size={16} />{spanish ? "Agregar equipo" : "Add team"}</button>
          <p>{spanish ? "Puedes dejar el equipo provisional y vincularlo a un club después. El nombre del club se guarda como foto histórica de esta edición." : "You can add a provisional team and link a club later. Its tournament name is saved as an edition snapshot."}</p>
        </form>

        {entries?.length ? <div className="entry-roster-list">{entries.map((entry) => {
          const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
          const teamName = typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name ?? (spanish ? "Equipo" : "Team");
          const version = displayVersion.get(entry.id);
          const approved = version?.status === "approved" || version?.status === "locked";
          const saveAction = saveTournamentRoster.bind(null, locale, id, entry.id);
          const approveAction = approveTournamentRoster.bind(null, locale, id, entry.id);
          const amendmentAction = startTournamentRosterAmendment.bind(null, locale, id, entry.id);
          const cancelAmendmentAction = cancelTournamentRosterAmendment.bind(null, locale, id, entry.id);
          const importAction = importClubRoster.bind(null, locale, id, entry.id);
          const initialRoster = version ? (rosterByVersion.get(version.id) ?? []).join("\n") : "";
          const amendment = version ? amendmentByVersion.get(version.id) : undefined;
          const entryAmendments = amendmentsByEntry.get(entry.id) ?? [];
          const currentRosterRows = version ? rosterByVersion.get(version.id) ?? [] : [];
          const priorRosterRows = amendment ? rosterByVersion.get(amendment.previous_version_id) ?? [] : [];
          const addedRosterRows = currentRosterRows.filter((row) => !priorRosterRows.includes(row));
          const removedRosterRows = priorRosterRows.filter((row) => !currentRosterRows.includes(row));
          return <article className="entry-roster-card" id={`entry-${entry.id}`} key={entry.id}>
            <div className="entry-roster-heading"><div><span>{categories?.find((category) => category.id === entry.category_id)?.name}</span><h3>{teamName}</h3></div><div className="entry-roster-heading-actions">{!entry.team_id && <ClaimLinkButton locale={locale} endpoint={`/${locale}/admin/torneos/${id}/entries/${entry.id}/claim`} />}<span className={approved ? "roster-lock-status" : "roster-draft-status"}>{approved ? <><LockKeyhole size={13} />{spanish ? "PLANTILLA CERRADA" : "ROSTER LOCKED"}</> : spanish ? "BORRADOR" : "DRAFT"}</span></div></div>
            {amendment && <p className="roster-amendment-reason"><strong>{spanish ? "Motivo de la enmienda:" : "Amendment reason:"}</strong> {amendment.reason}{amendment.approved_at ? ` · ${spanish ? "Aprobada" : "Approved"}` : ` · ${spanish ? "Pendiente de aprobación" : "Awaiting approval"}`}</p>}
            {amendment && <details className="roster-amendment-details" open={!amendment.approved_at}><summary>{spanish ? `Revisar diferencias · +${addedRosterRows.length} / −${removedRosterRows.length}` : `Review changes · +${addedRosterRows.length} / −${removedRosterRows.length}`}</summary><div className="roster-amendment-diff"><div><strong>{spanish ? "Agregados o modificados" : "Added or changed"}</strong><ul>{addedRosterRows.length ? addedRosterRows.map((row) => <li key={`add-${row}`}>+ {row}</li>) : <li>{spanish ? "Sin cambios" : "No changes"}</li>}</ul></div><div><strong>{spanish ? "Retirados o reemplazados" : "Removed or replaced"}</strong><ul>{removedRosterRows.length ? removedRosterRows.map((row) => <li key={`remove-${row}`}>− {row}</li>) : <li>{spanish ? "Sin cambios" : "No changes"}</li>}</ul></div></div></details>}
            {entryAmendments.length > 0 && <details className="roster-amendment-details"><summary>{spanish ? `Historial de cambios · ${entryAmendments.length}` : `Change history · ${entryAmendments.length}`}</summary><ol className="roster-amendment-history">{entryAmendments.map((item) => <li key={item.replacement_version_id}><strong>{spanish ? "Versión" : "Version"} {versionById.get(item.replacement_version_id)?.version_number}</strong><span>{item.reason}</span><small>{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))} · {item.approved_at ? spanish ? "Aprobada" : "Approved" : item.cancelled_at ? spanish ? "Descartada" : "Discarded" : spanish ? "Pendiente" : "Pending"}</small></li>)}</ol></details>}
            {approved ? <div className="approved-roster"><p><LockKeyhole size={15} />{spanish ? "Esta versión queda archivada para los partidos disputados. Para una excepción, prepara una nueva versión con motivo; el historial se conserva." : "This version stays archived for past matches. For an exception, prepare a new version with a reason; history is preserved."}</p><ul>{(rosterByVersion.get(version?.id ?? "") ?? []).map((name, index) => <li key={`${name}-${index}`}>{name}</li>)}</ul><details className="roster-amendment-details"><summary>{spanish ? "Preparar cambio autorizado" : "Prepare an authorized change"}</summary><form className="roster-amendment-form" action={amendmentAction}><label className="kit-field"><span>{spanish ? "Motivo del cambio" : "Reason for the change"}</span><textarea name="reason" minLength={8} maxLength={500} rows={2} required placeholder={spanish ? "Describe por qué se necesita esta excepción" : "Explain why this exception is needed"} /></label><button className="kit-button secondary" type="submit">{spanish ? "Crear borrador de cambio" : "Create change draft"}</button></form></details></div> : <>
              {entry.team_id && !initialRoster && <form className="roster-import-form" action={importAction}><span>{spanish ? "Usar el plantel base como borrador; podrás ajustarlo antes de aprobarlo." : "Use the club roster as a draft; you can adjust it before approval."}</span><button className="kit-button secondary" type="submit">{spanish ? "Importar plantel del club" : "Import club roster"}</button></form>}
              <form className="roster-edit-form" action={saveAction}>
                <label className="kit-field"><span>{spanish ? "Una persona por línea · puedes agregar el número después de |" : "One person per line · add the number after |"}</span><textarea name="roster" defaultValue={initialRoster} rows={5} placeholder={spanish ? "Valeria Pérez | 10\nMaría Gómez | 7" : "Alex Morgan | 10\nJordan Lee | 7"} required /></label>
                <div><button className="kit-button secondary" type="submit">{spanish ? "Guardar plantilla" : "Save roster"}</button></div>
              </form>
              {initialRoster && <form className="roster-approve-form" action={approveAction}><span>{spanish ? "Al aprobarla, los nombres y números quedan congelados para esta edición." : "Approval freezes these names and numbers for this edition."}</span><button className="kit-button primary" type="submit"><ShieldCheck size={15} />{spanish ? "Aprobar y cerrar plantilla" : "Approve and lock roster"}</button></form>}
              {amendment && !amendment.approved_at && <details className="roster-amendment-cancel"><summary>{spanish ? "Descartar este borrador" : "Discard this draft"}</summary><form action={cancelAmendmentAction}><input type="hidden" name="version_id" value={version?.id ?? ""} /><p>{spanish ? "La versión aprobada seguirá activa. El borrador descartado se conservará en el historial." : "The approved version will remain active. The discarded draft will stay in history."}</p><button className="kit-button secondary" type="submit">{spanish ? "Confirmar descarte" : "Confirm discard"}</button></form></details>}
            </>}
          </article>;
        })}</div> : <div className="organizer-empty"><Users size={22} /><p>{spanish ? "Todavía no has agregado equipos. Puedes crearlos aquí o vincular un club existente." : "No teams yet. Create a tournament team here or link an existing club."}</p></div>}
      </section>
    </main>
  );
}
