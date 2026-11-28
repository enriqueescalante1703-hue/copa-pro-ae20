"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";
import { isLocale } from "@/app/[locale]/dictionaries";

const disciplines = {
  football: ["football_11", "football_7", "futsal"],
  basketball: ["basketball_5x5", "basketball_3x3"],
  baseball: ["baseball"],
} as const;

const formats = ["round_robin", "groups", "knockout", "groups_playoffs"] as const;
const registrationModes = ["invitation", "application", "both"] as const;

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64) || "tournament";
}

export async function createTournamentAction(localeValue: string, formData: FormData): Promise<void> {
  const locale = isLocale(localeValue) ? localeValue : "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const categoryName = String(formData.get("category") ?? "").trim().slice(0, 80);
  const sport = String(formData.get("sport") ?? "") as keyof typeof disciplines;
  const discipline = String(formData.get("discipline") ?? "");
  const format = String(formData.get("format") ?? "round_robin");
  const registrationMode = String(formData.get("registration_mode") ?? "both");
  const division = String(formData.get("division") ?? "").trim().slice(0, 80) || null;
  const startsOn = String(formData.get("starts_on") ?? "") || null;
  const endsOn = String(formData.get("ends_on") ?? "") || null;
  const visibility = formData.get("visibility") === "private" ? "private" : "public";
  const capacityRaw = Number(formData.get("capacity"));
  const capacity = Number.isInteger(capacityRaw) && capacityRaw > 1 ? capacityRaw : null;
  const groupCount = Number(formData.get("group_count") ?? 4);
  const qualifiersPerGroup = Number(formData.get("qualifiers_per_group") ?? 2);
  const doubleRoundRobin = formData.get("double_round_robin") === "on";

  if (!name || !categoryName || !disciplines[sport]?.includes(discipline as never)
    || !formats.includes(format as (typeof formats)[number])
    || !registrationModes.includes(registrationMode as (typeof registrationModes)[number])
    || !Number.isInteger(groupCount) || groupCount < 2 || groupCount > 16
    || !Number.isInteger(qualifiersPerGroup) || qualifiersPerGroup < 1 || qualifiersPerGroup > 8
    || (startsOn && endsOn && endsOn < startsOn)) {
    redirect(`/${locale}/admin/torneos/nuevo?error=invalid`);
  }

  const { data: profile, error: profileError } = await supabase.from("copa_profiles")
    .select("country_code,timezone_iana").eq("user_id", user.id).maybeSingle();
  if (profileError || !profile?.country_code) redirect(`/${locale}/registro/pais?next=/${locale}/admin/torneos/nuevo`);

  const requestHeaders = await headers();
  const timezone = inferTimezone(requestHeaders, profile.country_code);
  const suffix = randomUUID().slice(0, 8);
  const { data: tournament, error: tournamentError } = await supabase.from("copa_tournaments").insert({
    organizer_user_id: user.id,
    name,
    slug: `${slugify(name)}-${suffix}`,
    sport,
    discipline,
    country_code: profile.country_code,
    timezone_iana: timezone,
    starts_on: startsOn,
    ends_on: endsOn,
    visibility,
    rosters_public: formData.get("rosters_public") === "on",
    roster_photos_public: formData.get("roster_photos_public") === "on",
    registration_mode: registrationMode,
    status: "draft",
    ruleset_version: 1,
    rules: {
      format,
      group_count: groupCount,
      qualifiers_per_group: qualifiersPerGroup,
      double_round_robin: doubleRoundRobin,
      entry_capacity: capacity,
      division,
      advanced: {
        tie_breakers: formData.getAll("tie_breakers"),
        notes: String(formData.get("advanced_notes") ?? "").trim().slice(0, 2000),
      },
    },
  }).select("id").single();
  if (tournamentError || !tournament) redirect(`/${locale}/admin/torneos/nuevo?error=save`);

  const { data: category, error: categoryError } = await supabase.from("copa_categories").insert({
    tournament_id: tournament.id,
    name: categoryName,
    division,
    capacity,
    registration_rules: { mode: registrationMode },
    sort_order: 0,
  }).select("id").single();
  if (categoryError || !category) {
    await supabase.from("copa_tournaments").delete().eq("id", tournament.id);
    redirect(`/${locale}/admin/torneos/nuevo?error=save`);
  }

  const stageTypes = format === "groups_playoffs" ? ["groups", "knockout"] : [format === "round_robin" ? "league" : format];
  const { error: stageError } = await supabase.from("copa_stages").insert(stageTypes.map((stageType, index) => ({
    category_id: category.id,
    name: stageType === "groups" ? locale === "es" ? "Fase de grupos" : "Group stage"
      : stageType === "knockout" ? locale === "es" ? "Eliminatorias" : "Knockout stage"
        : locale === "es" ? "Fase de liga" : "League stage",
    stage_type: stageType,
    sort_order: index,
    rules: { format, group_count: groupCount, qualifiers_per_group: qualifiersPerGroup, double_round_robin: doubleRoundRobin },
  })));
  if (stageError) {
    await supabase.from("copa_tournaments").delete().eq("id", tournament.id);
    redirect(`/${locale}/admin/torneos/nuevo?error=save`);
  }

  redirect(`/${locale}/admin/torneos/${tournament.id}`);
}
