import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getDictionary, isLocale } from "../dictionaries";

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const copy = getDictionary(locale);
  const nextPath = query.next?.startsWith(`/${locale}/`) && !query.next.startsWith("//") ? query.next : `/${locale}/admin`;

  return (
    <AuthShell locale={locale} brand={copy.brand} tagline={copy.tagline}>
      <LoginForm locale={locale} copy={copy.auth} nextPath={nextPath} />
    </AuthShell>
  );
}
