import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

export async function POST(request: NextRequest, { params }: { params: Promise<{ locale: string; id: string; entryId: string }> }) {
  const { locale, id, entryId } = await params;
  if (!isLocale(locale)) return NextResponse.json({ error: "invalid_locale" }, { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: tournament } = await supabase.from("copa_tournaments").select("id,organizer_user_id").eq("id", id).maybeSingle();
  if (!tournament || tournament.organizer_user_id !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data: entry } = await supabase.from("copa_entries").select("id,team_id").eq("id", entryId).eq("tournament_id", id).maybeSingle();
  if (!entry || entry.team_id) return NextResponse.json({ error: "entry_not_claimable" }, { status: 409 });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await supabase.from("copa_entry_claims").insert({
    entry_id: entryId,
    token_hash: tokenHash,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    created_by: user.id,
  });
  if (error) return NextResponse.json({ error: "claim_link_failed" }, { status: 500 });
  return NextResponse.json({ url: `${request.nextUrl.origin}/${locale}/vincular/${token}` });
}
