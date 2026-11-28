import { notFound } from "next/navigation";
import { PrivacyPage } from "@/components/privacy-page";
import { isLocale } from "../dictionaries";

export default async function EnglishPrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "en" || !isLocale(locale)) notFound();
  return <PrivacyPage locale={locale} />;
}
