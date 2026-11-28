"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

const sports = ["football", "basketball", "baseball"] as const;
function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "team";
}
function parsePlayers(value: string) {
  return value.split(/\r?\n/).map((line) => {
    const [rawName, rawNumber] = line.split("|");
    const display_name = rawName.trim().slice(0, 80);
    const number = rawNumber?.trim() ? Number(rawNumber.trim()) : null;
    return { display_name, default_jersey_number: number !== null && Number.isInteger(number) && number >= 0 && number <= 999 ? number : null };
  }).filter((player) => player.display_name);
}
function hasDuplicateNumbers(players: ReturnType<typeof parsePlayers>) {
  const numbers = players.map((player) => player.default_jersey_number).filter((number): number is number => number !== null);
  return new Set(numbers).size !== numbers.length;
}

export async function createTeamAction(localeValue: string, formData: FormData) {
  const locale = isLocale(localeValue) ? localeValue : "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const sport = String(formData.get("sport") ?? "football");
  const primaryColor = String(formData.get("primary_color") ?? "#176B50");
  const secondaryColor = String(formData.get("secondary_color") ?? "#D8FF3E");
  const players = parsePlayers(String(formData.get("players") ?? ""));
  if (!name || players.length > 40 || hasDuplicateNumbers(players) || !sports.includes(sport as (typeof sports)[number]) || !/^#[0-9A-Fa-f]{6}$/.test(primaryColor) || !/^#[0-9A-Fa-f]{6}$/.test(secondaryColor)) {
    redirect(`/${locale}/admin/equipos/nuevo?error=invalid`);
  }

  const { data: team, error } = await supabase.from("copa_teams").insert({
    owner_user_id: user.id,
    name,
    slug: `${slugify(name)}-${randomUUID().slice(0, 8)}`,
    sport,
    country_code: user.user_metadata?.country_code ?? null,
    primary_color: primaryColor.toUpperCase(),
    secondary_color: secondaryColor.toUpperCase(),
    is_public: true,
  }).select("id").single();
  if (error || !team) redirect(`/${locale}/admin/equipos/nuevo?error=save`);

  const { error: membershipError } = await supabase.from("copa_team_memberships").insert({ team_id: team.id, user_id: user.id, role: "owner" });
  if (membershipError) {
    await supabase.from("copa_teams").delete().eq("id", team.id);
    redirect(`/${locale}/admin/equipos/nuevo?error=save`);
  }
  if (players.length) {
    const { error: rosterError } = await supabase.from("copa_team_players").insert(players.map((player) => ({ team_id: team.id, ...player })));
    if (rosterError) {
      await supabase.from("copa_teams").delete().eq("id", team.id);
      redirect(`/${locale}/admin/equipos/nuevo?error=roster`);
    }
  }
  redirect(`/${locale}/admin/equipos/${team.id}`);
}

async function ownerContext(localeValue: string, teamId: string) {
  const locale = isLocale(localeValue) ? localeValue : "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { data: team } = await supabase.from("copa_teams").select("id,owner_user_id").eq("id", teamId).maybeSingle();
  if (!team || team.owner_user_id !== user.id) redirect(`/${locale}/admin/equipos`);
  return { locale, supabase, team };
}

export async function updateTeamAction(localeValue: string, teamId: string, formData: FormData) {
  const { locale, supabase, team } = await ownerContext(localeValue, teamId);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const primaryColor = String(formData.get("primary_color") ?? "");
  const secondaryColor = String(formData.get("secondary_color") ?? "");
  if (!name || !/^#[0-9A-Fa-f]{6}$/.test(primaryColor) || !/^#[0-9A-Fa-f]{6}$/.test(secondaryColor)) redirect(`/${locale}/admin/equipos/${team.id}?error=invalid`);
  const { error } = await supabase.from("copa_teams").update({
    name,
    primary_color: primaryColor.toUpperCase(),
    secondary_color: secondaryColor.toUpperCase(),
    is_public: formData.get("is_public") === "on",
    updated_at: new Date().toISOString(),
  }).eq("id", team.id);
  if (error) redirect(`/${locale}/admin/equipos/${team.id}?error=save`);
  redirect(`/${locale}/admin/equipos/${team.id}?saved=1`);
}

export async function saveTeamRosterAction(localeValue: string, teamId: string, formData: FormData) {
  const { locale, supabase, team } = await ownerContext(localeValue, teamId);
  const players = parsePlayers(String(formData.get("players") ?? ""));
  if (players.length > 40 || hasDuplicateNumbers(players)) redirect(`/${locale}/admin/equipos/${team.id}?error=roster`);
  const { error } = await supabase.rpc("copa_save_team_roster", {
    target_team_id: team.id,
    roster: players.map((player) => ({ display_name: player.display_name, default_jersey_number: player.default_jersey_number })),
  });
  if (error) redirect(`/${locale}/admin/equipos/${team.id}?error=roster`);
  redirect(`/${locale}/admin/equipos/${team.id}?rosterSaved=1`);
}
