import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { CountryCompletionForm } from "@/components/auth/country-completion-form";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, isLocale } from "../../dictionaries";

type CountryPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
};

export default async function CountryCompletionPage({ params, searchParams }: CountryPageProps) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) redirect("/es/login");

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/${locale}/login`);

  const metadata = data.user.user_metadata ?? {};
  const nextPath = query.next?.startsWith(`/${locale}/`) && !query.next.startsWith("//")
    ? query.next
    : `/${locale}/admin`;
  const copy = getDictionary(locale);

  return (
    <AuthShell locale={locale} brand={copy.brand} tagline={copy.tagline}>
      <h1>{copy.auth.completeCountryTitle}</h1>
      <CountryCompletionForm
        locale={locale}
        nextPath={nextPath}
        firstName={typeof metadata.first_name === "string" ? metadata.first_name : ""}
        lastName={typeof metadata.last_name === "string" ? metadata.last_name : ""}
        copy={copy.auth}
      />
    </AuthShell>
  );
}
