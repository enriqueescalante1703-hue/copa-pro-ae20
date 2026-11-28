import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { RecoveryForm } from "@/components/auth/recovery-form";
import { getDictionary, isLocale } from "../dictionaries";

export default async function RecoveryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = getDictionary(locale);

  return (
    <AuthShell locale={locale} brand={copy.brand} tagline={copy.tagline}>
      <RecoveryForm locale={locale} copy={copy.auth} />
    </AuthShell>
  );
}
