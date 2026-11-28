import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const locales = ["es", "en"] as const;
type Locale = (typeof locales)[number];

function preferredLocale(request: NextRequest): Locale {
  const savedLocale = request.cookies.get("copa-locale")?.value;
  if (savedLocale === "en" || savedLocale === "es") return savedLocale;

  const languagePreferences = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((value, order) => {
      const [tag, quality] = value.trim().split(";q=");
      return {
        language: tag?.toLowerCase().split("-")[0] ?? "",
        quality: quality ? Number(quality) : 1,
        order,
      };
    })
    .sort((left, right) => right.quality - left.quality || left.order - right.order);

  const matchedLanguage = languagePreferences.find(({ language }) =>
    locales.includes(language as Locale),
  )?.language;

  return matchedLanguage === "en" ? "en" : "es";
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname.split("/")[1];
  const hasLocale = locales.includes(firstSegment as Locale);
  let destination: URL | null = null;

  if (!hasLocale) {
    destination = request.nextUrl.clone();
    destination.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  }

  let response = destination ? NextResponse.redirect(destination) : NextResponse.next({ request });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseAnonKey) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = destination ? NextResponse.redirect(destination) : NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    await supabase.auth.getUser();
  }

  if (hasLocale) {
    response.cookies.set("copa-locale", firstSegment, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
