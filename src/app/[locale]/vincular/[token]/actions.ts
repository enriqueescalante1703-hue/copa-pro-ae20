"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export async function claimTeamLink(localeValue: string, token: string, formData: FormData) {
  const locale = isLocale(localeValue) ? localeValue : "es";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/vincular/${token}`)}`);
  const teamId = String(formData.get("team_id") ?? "");
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token) || !teamId) redirect(`/${locale}/vincular/${token}?error=invalid`);
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await supabase.rpc("copa_claim_team_entry", { target_token_hash: tokenHash, target_team_id: teamId });
  if (error) redirect(`/${locale}/vincular/${token}?error=invalid`);
  redirect(`/${locale}/admin/equipos?linked=1`);
}
