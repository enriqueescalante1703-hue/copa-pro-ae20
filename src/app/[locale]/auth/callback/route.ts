import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { inferTimezone } from "@/lib/i18n/inferred-timezone";
import { isLocale } from "../../dictionaries";

type CallbackContext = { params: Promise<{ locale: string }> };

function safeNextPath(value: string | null, locale: string) {
  if (!value || !value.startsWith(`/${locale}/`) || value.startsWith("//")) {
    return `/${locale}/admin`;
  }
  return value;
}

export async function GET(request: NextRequest, { params }: CallbackContext) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    return NextResponse.redirect(new URL("/es/login", request.url));
  }

  const code = request.nextUrl.searchParams.get("code");
  const nextPath = safeNextPath(request.nextUrl.searchParams.get("next"), locale);
  if (!code) {
    return NextResponse.redirect(new URL(`/${locale}/login?error=auth`, request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL(`/${locale}/login?error=auth`, request.url));
  }

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const countryCode = user?.user_metadata?.country_code;
  const isPasswordRecovery = nextPath === `/${locale}/recuperar/nueva`;
  if (!isPasswordRecovery && (typeof countryCode !== "string" || countryCode.length !== 2)) {
    const completion = new URL(`/${locale}/registro/pais`, request.url);
    completion.searchParams.set("next", nextPath);
    return NextResponse.redirect(completion);
  }

  if (!isPasswordRecovery && user && typeof countryCode === "string") {
    const profile = await supabase.from("copa_profiles").upsert({
      user_id: user.id,
      first_name: typeof user.user_metadata?.first_name === "string" ? user.user_metadata.first_name : "",
      last_name: typeof user.user_metadata?.last_name === "string" ? user.user_metadata.last_name : "",
      country_code: countryCode.toUpperCase(),
      locale,
      timezone_iana: inferTimezone(request.headers, countryCode),
      timezone_inferred_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (profile.error) {
      return NextResponse.redirect(new URL(`/${locale}/login?error=profile`, request.url));
    }
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
