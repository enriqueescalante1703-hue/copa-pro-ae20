import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/app/[locale]/dictionaries";

type Body = { eventType?: string; side?: string; playerId?: string; periodLabel?: string; clockSeconds?: number; inningNumber?: number | null; runsScored?: number | null };

export async function POST(request: NextRequest, { params }: { params: Promise<{ locale: string; id: string; matchId: string }> }) {
  const { locale, id, matchId } = await params;
  if (!isLocale(locale)) return NextResponse.json({ error: "invalid_locale" }, { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: tournament } = await supabase.from("copa_tournaments").select("id,organizer_user_id").eq("id", id).maybeSingle();
  if (!tournament || tournament.organizer_user_id !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  let body: Body;
  try {
    body = await request.json() as Body;
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  if (!body.eventType || !["home", "away"].includes(body.side ?? "")) return NextResponse.json({ error: "invalid_event" }, { status: 400 });
  const eventData = {
    period_label: typeof body.periodLabel === "string" ? body.periodLabel.slice(0, 30) : null,
    game_clock_seconds: Number.isInteger(body.clockSeconds) && (body.clockSeconds ?? -1) >= 0 ? body.clockSeconds : null,
    inning_number: Number.isInteger(body.inningNumber) ? body.inningNumber : null,
    runs_scored: Number.isInteger(body.runsScored) ? body.runsScored : null,
  };
  const { data, error } = await supabase.rpc("copa_record_match_event", {
    target_match_id: matchId,
    target_event_type: body.eventType,
    target_side: body.side,
    target_player_id: body.playerId || null,
    event_data: eventData,
  });
  if (error) return NextResponse.json({ error: "event_rejected" }, { status: 400 });
  return NextResponse.json({ ok: true, result: data });
}
