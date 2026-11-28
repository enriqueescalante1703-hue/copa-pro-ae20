import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getDictionary, isLocale } from "../dictionaries";

export default async function RegisterPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const nextPath = query.next?.startsWith(`/${locale}/`) && !query.next.startsWith("//") ? query.next : `/${locale}/admin`;

  const copy = getDictionary(locale);
  return (
    <AuthShell locale={locale} brand={copy.brand} tagline={copy.tagline}>
      <RegisterForm locale={locale} copy={copy.auth} nextPath={nextPath} />
    </AuthShell>
  );
}
