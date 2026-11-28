import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { getDictionary, isLocale } from "../../dictionaries";

export default async function NewPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = getDictionary(locale);

  return (
    <AuthShell locale={locale} brand={copy.brand} tagline={copy.tagline}>
      <NewPasswordForm locale={locale} passwordLabel={copy.auth.password} />
    </AuthShell>
  );
}
