import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";
import { isLocale } from "../../dictionaries";

export async function POST(request: NextRequest, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return NextResponse.json({ error: "invalid_locale" }, { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const countryCode = user.user_metadata?.country_code;
  const firstName = user.user_metadata?.first_name;
  const lastName = user.user_metadata?.last_name;
  if (typeof countryCode !== "string" || !/^[A-Za-z]{2}$/.test(countryCode)
    || typeof firstName !== "string" || typeof lastName !== "string") {
    return NextResponse.json({ error: "profile_incomplete" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("copa_profiles").upsert({
    user_id: user.id,
    first_name: firstName.trim(),
    last_name: lastName.trim(),
    country_code: countryCode.toUpperCase(),
    locale,
    timezone_iana: inferTimezone(request.headers, countryCode),
    timezone_inferred_at: now,
    updated_at: now,
  });
  if (error) return NextResponse.json({ error: "profile_save_failed" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
