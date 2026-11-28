"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { localDateTimeToIso } from "@/lib/i18n/local-date-time";
import { isLocale } from "@/app/[locale]/dictionaries";
import { createGroupFixtures, createKnockoutFixtures, createRoundRobinFixtures } from "@/lib/tournaments/fixtures";

async function organizerContext(localeValue: string, tournamentId: string) {
  const locale = isLocale(localeValue) ? localeValue : "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { data: tournament } = await supabase.from("copa_tournaments")
    .select("id,organizer_user_id,sport,timezone_iana,rules").eq("id", tournamentId).maybeSingle();
  if (!tournament || tournament.organizer_user_id !== user.id) redirect(`/${locale}/admin/torneos`);
  return { locale, supabase, tournament, user };
}

export async function generateTournamentSchedule(localeValue: string, tournamentId: string, formData: FormData) {
  const { locale, supabase, tournament } = await organizerContext(localeValue, tournamentId);
  const categoryId = String(formData.get("category_id") ?? "");
  const venue = String(formData.get("venue_name") ?? "").trim().slice(0, 120) || null;
  const firstMatchAt = String(formData.get("first_match_at") ?? "");
  const roundGapDays = Number(formData.get("round_gap_days") ?? 1);
  const slotMinutes = Number(formData.get("slot_minutes") ?? 120);
  const firstMatchIso = firstMatchAt ? localDateTimeToIso(firstMatchAt, tournament.timezone_iana) : null;
  if ((firstMatchAt && !firstMatchIso) || !Number.isInteger(roundGapDays) || roundGapDays < 1 || roundGapDays > 30 || !Number.isInteger(slotMinutes) || slotMinutes < 30 || slotMinutes > 1440) {
    redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=generate`);
  }
  const category = await supabase.from("copa_categories").select("id,tournament_id").eq("id", categoryId).eq("tournament_id", tournamentId).maybeSingle();
  if (category.error || !category.data) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=category`);
  const [{ data: entries }, { count: existingMatchCount }, { data: stages }] = await Promise.all([
    supabase.from("copa_entries").select("id").eq("tournament_id", tournamentId).eq("category_id", categoryId).eq("status", "accepted").order("created_at"),
    supabase.from("copa_matches").select("id", { count: "exact", head: true }).eq("tournament_id", tournamentId).eq("category_id", categoryId),
    supabase.from("copa_stages").select("id,stage_type,sort_order").eq("category_id", categoryId).order("sort_order"),
  ]);
  if (existingMatchCount) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=existing`);
  if (!entries || entries.length < 2) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=teams`);
  if (entries.length > 64) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=capacity`);

  const rules = tournament.rules && typeof tournament.rules === "object" ? tournament.rules as Record<string, unknown> : {};
  const format = typeof rules.format === "string" ? rules.format : "round_robin";
  if (format === "groups_playoffs" && entries.length < 4) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=playoff_teams`);
  const groupCount = Number(rules.group_count ?? 4);
  const doubleRound = rules.double_round_robin === true;
  const entryIds = entries.map((entry) => entry.id);
  const stageFor = (type: string) => (stages ?? []).find((stage) => stage.stage_type === type);
  const fixtures = format === "knockout"
    ? stageFor("knockout") ? createKnockoutFixtures(entryIds, stageFor("knockout")!.id, locale) : []
    : format === "groups" || format === "groups_playoffs"
      ? stageFor("groups") ? createGroupFixtures(entryIds, stageFor("groups")!.id, groupCount, doubleRound, locale) : []
      : stageFor("league") ? createRoundRobinFixtures(entryIds, stageFor("league")!.id, doubleRound, undefined, locale) : [];
  if (!fixtures.length) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=format`);
  const scheduledByRound = new Map<number, number>();
  const { error } = await supabase.from("copa_matches").insert(fixtures.map((fixture) => {
    const state = fixture.sport_state;
    const bracket = state.bracket && typeof state.bracket === "object" ? state.bracket as Record<string, unknown> : {};
    const round = Number(bracket.round_index ?? state.round_index ?? 0);
    const slot = scheduledByRound.get(round) ?? 0;
    scheduledByRound.set(round, slot + 1);
    const scheduledAt = firstMatchIso
      ? new Date(new Date(firstMatchIso).getTime() + round * roundGapDays * 86_400_000 + slot * slotMinutes * 60_000).toISOString()
      : null;
    return {
      id: fixture.id,
      tournament_id: tournamentId,
      category_id: categoryId,
      stage_id: fixture.stage_id,
      home_entry_id: fixture.home_entry_id,
      away_entry_id: fixture.away_entry_id,
      timezone_iana: tournament.timezone_iana,
      scheduled_at: scheduledAt,
      venue_name: venue,
      round_label: fixture.round_label,
      status: "scheduled",
      score: { home: 0, away: 0 },
      sport_state: fixture.sport_state,
    };
  }));
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=generate`);
  redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?generated=${fixtures.length}`);
}

export async function seedTournamentPlayoffs(localeValue: string, tournamentId: string, formData: FormData) {
  const { locale, supabase, tournament } = await organizerContext(localeValue, tournamentId);
  const categoryId = String(formData.get("category_id") ?? "");
  const firstMatchAt = String(formData.get("first_match_at") ?? "");
  const roundGapDays = Number(formData.get("round_gap_days") ?? 1);
  const slotMinutes = Number(formData.get("slot_minutes") ?? 120);
  const firstMatchIso = firstMatchAt ? localDateTimeToIso(firstMatchAt, tournament.timezone_iana) : null;
  if ((firstMatchAt && !firstMatchIso) || !Number.isInteger(roundGapDays) || roundGapDays < 1 || roundGapDays > 30 || !Number.isInteger(slotMinutes) || slotMinutes < 30 || slotMinutes > 1440) {
    redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=generate`);
  }
  const category = await supabase.from("copa_categories").select("id").eq("id", categoryId).eq("tournament_id", tournamentId).maybeSingle();
  if (category.error || !category.data) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=category`);
  const rules = tournament.rules && typeof tournament.rules === "object" ? tournament.rules as Record<string, unknown> : {};
  if (rules.format !== "groups_playoffs" || Number(rules.qualifiers_per_group ?? 0) !== 2) {
    redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=playoff_format`);
  }
  const [{ data: matches }, { data: standings }, { data: stages }] = await Promise.all([
    supabase.from("copa_matches").select("id,status,stage_id").eq("tournament_id", tournamentId).eq("category_id", categoryId),
    supabase.from("copa_team_standings").select("entry_id,group_key,rank").eq("tournament_id", tournamentId).eq("category_id", categoryId).order("rank"),
    supabase.from("copa_stages").select("id,stage_type").eq("category_id", categoryId),
  ]);
  const groupStage = (stages ?? []).find((stage) => stage.stage_type === "groups");
  const knockoutStage = (stages ?? []).find((stage) => stage.stage_type === "knockout");
  if (!groupStage || !knockoutStage || !matches?.length || matches.some((match) => match.stage_id !== groupStage.id || match.status !== "finished")) {
    redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=playoff_pending`);
  }
  const groupA = (standings ?? []).filter((row) => row.group_key === "A").sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const groupB = (standings ?? []).filter((row) => row.group_key === "B").sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const groupKeys = new Set((standings ?? []).map((row) => row.group_key));
  if (groupKeys.size !== 2 || !groupKeys.has("A") || !groupKeys.has("B") || groupA.length !== 2 || groupB.length !== 2 || !groupA.every((row) => row.rank) || !groupB.every((row) => row.rank)) {
    redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=playoff_standings`);
  }
  const fixtures = createKnockoutFixtures([groupA[0].entry_id, groupB[0].entry_id, groupB[1].entry_id, groupA[1].entry_id], knockoutStage.id, locale);
  if (!fixtures.length) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=format`);
  const scheduledByRound = new Map<number, number>();
  const { error } = await supabase.from("copa_matches").insert(fixtures.map((fixture) => {
    const bracket = fixture.sport_state.bracket as Record<string, unknown>;
    const round = Number(bracket.round_index ?? 0);
    const slot = scheduledByRound.get(round) ?? 0;
    scheduledByRound.set(round, slot + 1);
    return {
      id: fixture.id, tournament_id: tournamentId, category_id: categoryId, stage_id: fixture.stage_id,
      home_entry_id: fixture.home_entry_id, away_entry_id: fixture.away_entry_id,
      timezone_iana: tournament.timezone_iana,
      scheduled_at: firstMatchIso ? new Date(new Date(firstMatchIso).getTime() + round * roundGapDays * 86_400_000 + slot * slotMinutes * 60_000).toISOString() : null,
      status: "scheduled", score: { home: 0, away: 0 }, round_label: fixture.round_label, sport_state: fixture.sport_state,
    };
  }));
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=generate`);
  redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?playoffs=${fixtures.length}`);
}

function rosterRows(raw: string) {
  return raw.split(/\r?\n/).map((line) => {
    const [rawName, rawNumber] = line.split("|");
    const display_name = rawName.trim().slice(0, 80);
    const number = rawNumber?.trim() ? Number(rawNumber.trim()) : null;
    return { display_name, jersey_number: number !== null && Number.isInteger(number) && number >= 0 && number <= 999 ? number : null };
  }).filter((player) => player.display_name).slice(0, 40);
}
function hasDuplicateNumbers(players: ReturnType<typeof rosterRows>) {
  const numbers = players.map((player) => player.jersey_number).filter((number): number is number => number !== null);
  return new Set(numbers).size !== numbers.length;
}
function hasDuplicateNames(players: ReturnType<typeof rosterRows>) {
  const names = players.map((player) => player.display_name.toLocaleLowerCase());
  return new Set(names).size !== names.length;
}

export async function addTournamentEntry(localeValue: string, tournamentId: string, formData: FormData) {
  const { locale, supabase, tournament, user } = await organizerContext(localeValue, tournamentId);
  const categoryId = String(formData.get("category_id") ?? "");
  const teamId = String(formData.get("team_id") ?? "") || null;
  const teamName = String(formData.get("team_name") ?? "").trim().slice(0, 80);
  const category = await supabase.from("copa_categories").select("id").eq("id", categoryId).eq("tournament_id", tournament.id).maybeSingle();
  if (category.error || !category.data || (!teamId && !teamName)) redirect(`/${locale}/admin/torneos/${tournamentId}?error=entry`);

  let name = teamName;
  if (teamId) {
    const team = await supabase.from("copa_teams").select("id,name,sport,owner_user_id").eq("id", teamId).maybeSingle();
    if (team.error || !team.data || team.data.sport !== tournament.sport || team.data.owner_user_id !== user.id) redirect(`/${locale}/admin/torneos/${tournamentId}?error=team`);
    name = team.data.name;
  }
  const { data: entry, error } = await supabase.from("copa_entries").insert({
    tournament_id: tournamentId,
    category_id: categoryId,
    team_id: teamId,
    provisional_team_name: teamId ? null : name,
    team_snapshot: { name },
    status: "accepted",
    accepted_at: new Date().toISOString(),
  }).select("id").single();
  if (error?.message.toLowerCase().includes("capacity")) redirect(`/${locale}/admin/torneos/${tournamentId}?error=capacity`);
  if (error || !entry) redirect(`/${locale}/admin/torneos/${tournamentId}?error=entry`);

  const { error: rosterError } = await supabase.from("copa_roster_versions").insert({
    entry_id: entry.id,
    version_number: 1,
    status: "draft",
  });
  if (rosterError) {
    await supabase.from("copa_entries").delete().eq("id", entry.id);
    redirect(`/${locale}/admin/torneos/${tournamentId}?error=entry`);
  }
  redirect(`/${locale}/admin/torneos/${tournamentId}?added=1`);
}

export async function saveTournamentRoster(localeValue: string, tournamentId: string, entryId: string, formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const { data: entry } = await supabase.from("copa_entries").select("id,tournament_id").eq("id", entryId).eq("tournament_id", tournamentId).maybeSingle();
  if (!entry) redirect(`/${locale}/admin/torneos/${tournamentId}`);
  const names = rosterRows(String(formData.get("roster") ?? ""));
  if (!names.length || hasDuplicateNumbers(names) || hasDuplicateNames(names)) redirect(`/${locale}/admin/torneos/${tournamentId}?error=roster`);
  const { data: version } = await supabase.from("copa_roster_versions").select("id,status").eq("entry_id", entryId).in("status", ["draft", "submitted"]).maybeSingle();
  if (!version) redirect(`/${locale}/admin/torneos/${tournamentId}?error=locked`);
  const { error } = await supabase.rpc("copa_save_roster", {
    target_version: version.id,
    roster: names.map((player) => ({ display_name: player.display_name, jersey_number: player.jersey_number })),
  });
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}?error=roster`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?saved=1`);
}

export async function importClubRoster(localeValue: string, tournamentId: string, entryId: string, _formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const { data: entry } = await supabase.from("copa_entries").select("id,team_id")
    .eq("id", entryId).eq("tournament_id", tournamentId).maybeSingle();
  if (!entry?.team_id) redirect(`/${locale}/admin/torneos/${tournamentId}?error=import`);
  const { data: imported, error } = await supabase.rpc("copa_import_team_roster", { target_entry_id: entryId });
  if (error || !imported) redirect(`/${locale}/admin/torneos/${tournamentId}?error=import`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?imported=${imported}`);
}

export async function approveTournamentRoster(localeValue: string, tournamentId: string, entryId: string, _formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const { data: entry } = await supabase.from("copa_entries").select("id").eq("id", entryId).eq("tournament_id", tournamentId).maybeSingle();
  if (!entry) redirect(`/${locale}/admin/torneos/${tournamentId}`);
  const { data: version } = await supabase.from("copa_roster_versions").select("id,status").eq("entry_id", entryId).in("status", ["draft", "submitted"]).maybeSingle();
  if (!version) redirect(`/${locale}/admin/torneos/${tournamentId}?error=locked`);
  const { count } = await supabase.from("copa_roster_players").select("id", { count: "exact", head: true }).eq("roster_version_id", version.id);
  if (!count) redirect(`/${locale}/admin/torneos/${tournamentId}?error=roster`);
  const { error } = await supabase.rpc("copa_approve_roster_version", { target_version_id: version.id });
  if (error?.message.toLowerCase().includes("at least one player")) redirect(`/${locale}/admin/torneos/${tournamentId}?error=roster`);
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}?error=locked`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?approved=1`);
}

export async function startTournamentRosterAmendment(localeValue: string, tournamentId: string, entryId: string, formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (reason.length < 8) redirect(`/${locale}/admin/torneos/${tournamentId}?error=amendment_reason`);
  const { data: version, error } = await supabase.rpc("copa_start_roster_amendment", {
    target_entry_id: entryId,
    amendment_reason: reason,
  });
  if (error?.message.toLowerCase().includes("matches is active")) redirect(`/${locale}/admin/torneos/${tournamentId}?error=amendment_live`);
  if (error || !version) redirect(`/${locale}/admin/torneos/${tournamentId}?error=amendment`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?amendment=1`);
}

export async function cancelTournamentRosterAmendment(localeValue: string, tournamentId: string, entryId: string, formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const versionId = String(formData.get("version_id") ?? "");
  const { error } = await supabase.rpc("copa_cancel_roster_amendment", { target_version_id: versionId });
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}?error=amendment_cancel`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?amendment_cancelled=1#entry-${entryId}`);
}

export async function toggleTournamentPublication(localeValue: string, tournamentId: string, _formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const { data: current } = await supabase.from("copa_tournaments").select("status,published_at").eq("id", tournamentId).single();
  if (!current) redirect(`/${locale}/admin/torneos`);
  const publishing = !current.published_at || current.status === "draft";
  const { error } = await supabase.from("copa_tournaments").update(publishing
    ? { status: "registration", published_at: new Date().toISOString() }
    : { status: "draft", published_at: null }).eq("id", tournamentId);
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}?error=publish`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?publication=${publishing ? "live" : "draft"}`);
}

export async function reviewTournamentRequest(localeValue: string, tournamentId: string, requestId: string, formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const decision = String(formData.get("decision") ?? "");
  if (!["accepted", "waitlisted", "rejected"].includes(decision)) redirect(`/${locale}/admin/torneos/${tournamentId}?error=request`);
  const { error } = await supabase.rpc("copa_review_entry_request", { target_request_id: requestId, decision });
  if (error?.message.toLowerCase().includes("capacity")) redirect(`/${locale}/admin/torneos/${tournamentId}?error=capacity`);
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}?error=request`);
  redirect(`/${locale}/admin/torneos/${tournamentId}?reviewed=${decision}`);
}

export async function createTournamentMatch(localeValue: string, tournamentId: string, formData: FormData) {
  const { locale, supabase, tournament } = await organizerContext(localeValue, tournamentId);
  const categoryId = String(formData.get("category_id") ?? "");
  const homeEntryId = String(formData.get("home_entry_id") ?? "");
  const awayEntryId = String(formData.get("away_entry_id") ?? "");
  const dateTime = String(formData.get("scheduled_at") ?? "");
  const venue = String(formData.get("venue_name") ?? "").trim().slice(0, 120) || null;
  const roundLabel = String(formData.get("round_label") ?? "").trim().slice(0, 80) || null;
  const schedule = dateTime ? localDateTimeToIso(dateTime, tournament.timezone_iana) : null;
  if (!categoryId || !homeEntryId || !awayEntryId || homeEntryId === awayEntryId || (dateTime && !schedule)) {
    redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=invalid`);
  }
  const { data: entries } = await supabase.from("copa_entries").select("id,category_id,status")
    .in("id", [homeEntryId, awayEntryId]).eq("tournament_id", tournamentId).eq("category_id", categoryId).eq("status", "accepted");
  if (entries?.length !== 2) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=entries`);
  const { data: category } = await supabase.from("copa_categories").select("id").eq("id", categoryId).eq("tournament_id", tournamentId).maybeSingle();
  if (!category) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=category`);

  const { error } = await supabase.from("copa_matches").insert({
    tournament_id: tournamentId,
    category_id: categoryId,
    home_entry_id: homeEntryId,
    away_entry_id: awayEntryId,
    scheduled_at: schedule,
    timezone_iana: tournament.timezone_iana,
    venue_name: venue,
    round_label: roundLabel,
    status: "scheduled",
    score: { home: 0, away: 0 },
    sport_state: { format: tournament.sport },
  });
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?error=save`);
  redirect(`/${locale}/admin/torneos/${tournamentId}/partidos?created=1`);
}

export async function updateTournamentMatchSchedule(localeValue: string, tournamentId: string, matchId: string, formData: FormData) {
  const { locale, supabase, tournament } = await organizerContext(localeValue, tournamentId);
  const { data: match } = await supabase.from("copa_matches").select("id,status").eq("id", matchId).eq("tournament_id", tournamentId).maybeSingle();
  if (!match || !["scheduled", "postponed"].includes(match.status)) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=schedule_locked`);
  const dateTime = String(formData.get("scheduled_at") ?? "");
  const schedule = dateTime ? localDateTimeToIso(dateTime, tournament.timezone_iana) : null;
  if (dateTime && !schedule) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=schedule`);
  const venue = String(formData.get("venue_name") ?? "").trim().slice(0, 120) || null;
  const roundLabel = String(formData.get("round_label") ?? "").trim().slice(0, 80) || null;
  const { error } = await supabase.rpc("copa_update_match_schedule", {
    target_match_id: matchId, target_scheduled_at: schedule, target_venue_name: venue, target_round_label: roundLabel,
  });
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=schedule`);
  redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?saved=1`);
}

export async function changeMatchStatus(localeValue: string, tournamentId: string, matchId: string, formData: FormData) {
  const { locale, supabase } = await organizerContext(localeValue, tournamentId);
  const nextStatus = String(formData.get("status") ?? "");
  const { data: match } = await supabase.from("copa_matches").select("status,home_entry_id,away_entry_id").eq("id", matchId).eq("tournament_id", tournamentId).maybeSingle();
  if (!match) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos`);
  if (nextStatus === "live" && (!match.home_entry_id || !match.away_entry_id)) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=teams`);
  const transitions: Record<string, string[]> = { scheduled: ["live", "postponed", "cancelled"], paused: ["live", "finished"], live: ["paused", "finished"] };
  if (!transitions[match.status]?.includes(nextStatus)) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=status`);
  if (nextStatus === "live") {
    const entryIds = [match.home_entry_id, match.away_entry_id].filter((entryId): entryId is string => Boolean(entryId));
    const { data: rosters } = entryIds.length === 2
      ? await supabase.from("copa_roster_versions").select("entry_id").in("entry_id", entryIds).in("status", ["approved", "locked"])
      : { data: [] };
    if (new Set((rosters ?? []).map((roster) => roster.entry_id)).size !== 2) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=roster`);
  }
  const { error } = await supabase.rpc("copa_change_match_status", { target_match_id: matchId, target_status: nextStatus });
  if (error?.message.toLowerCase().includes("overtime")) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=overtime`);
  if (error?.message.toLowerCase().includes("rosters must be approved")) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=roster`);
  if (error) redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}?error=status`);
  redirect(`/${locale}/admin/torneos/${tournamentId}/partidos/${matchId}`);
}
