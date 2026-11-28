"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export async function requestTournamentEntry(localeValue: string, slug: string, tournamentId: string, formData: FormData) {
  const locale = isLocale(localeValue) ? localeValue : "es";
  const detail = `/${locale}/${locale === "es" ? "torneos" : "tournaments"}/${slug}`;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(detail)}`);
  const categoryId = String(formData.get("category_id") ?? "");
  const teamId = String(formData.get("team_id") ?? "");
  const { data: tournament } = await supabase.from("copa_tournaments").select("id,sport,status,visibility,registration_mode")
    .eq("id", tournamentId).maybeSingle();
  if (!tournament || tournament.visibility !== "public" || tournament.status !== "registration" || !["application", "both"].includes(tournament.registration_mode)) redirect(`${detail}?error=closed`);
  const [{ data: team }, { data: category }] = await Promise.all([
    supabase.from("copa_teams").select("id,name,sport").eq("id", teamId).eq("owner_user_id", user.id).maybeSingle(),
    supabase.from("copa_categories").select("id").eq("id", categoryId).eq("tournament_id", tournamentId).maybeSingle(),
  ]);
  if (!team || team.sport !== tournament.sport || !category) redirect(`${detail}?error=team`);
  const { error } = await supabase.from("copa_entry_requests").insert({
    tournament_id: tournamentId,
    category_id: categoryId,
    applicant_user_id: user.id,
    team_id: teamId,
    proposed_team_name: team.name,
    status: "pending",
  });
  if (error) redirect(`${detail}?error=already`);
  redirect(`${detail}?requested=1`);
}
