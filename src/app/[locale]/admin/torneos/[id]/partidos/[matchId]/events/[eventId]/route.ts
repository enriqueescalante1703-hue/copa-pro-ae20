import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

type ReplacementBody = { eventType?: string; side?: string; playerId?: string | null; periodLabel?: string; clockSeconds?: number | null; inningNumber?: number | null; runsScored?: number | null };
type Body = { reason?: string; replacement?: ReplacementBody | null };

export async function POST(request: NextRequest, { params }: { params: Promise<{ locale: string; id: string; matchId: string; eventId: string }> }) {
  const { locale, id, matchId, eventId } = await params;
  if (!isLocale(locale)) return NextResponse.json({ error: "invalid_locale" }, { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: tournament } = await supabase.from("copa_tournaments").select("id,organizer_user_id").eq("id", id).maybeSingle();
  if (!tournament || tournament.organizer_user_id !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  let body: Body;
  try { body = await request.json() as Body; }
  catch { return NextResponse.json({ error: "invalid_request" }, { status: 400 }); }
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (!reason || (body.replacement && (!body.replacement.eventType || !["home", "away"].includes(body.replacement.side ?? "")))) {
    return NextResponse.json({ error: "invalid_correction" }, { status: 400 });
  }
  const replacement = body.replacement;
  const { data, error } = await supabase.rpc("copa_correct_match_event", {
    target_match_id: matchId,
    target_event_id: eventId,
    correction_reason: reason,
    replacement_event_type: replacement?.eventType ?? null,
    replacement_side: replacement?.side ?? null,
    replacement_player_id: replacement?.playerId || null,
    replacement_data: replacement ? {
      period_label: typeof replacement.periodLabel === "string" ? replacement.periodLabel.trim().slice(0, 30) : null,
      game_clock_seconds: Number.isInteger(replacement.clockSeconds) && (replacement.clockSeconds ?? -1) >= 0 ? replacement.clockSeconds : null,
      inning_number: Number.isInteger(replacement.inningNumber) ? replacement.inningNumber : null,
      runs_scored: Number.isInteger(replacement.runsScored) ? replacement.runsScored : null,
    } : {},
  });
  if (error) return NextResponse.json({ error: "correction_rejected" }, { status: 400 });
  return NextResponse.json({ ok: true, result: data });
}
