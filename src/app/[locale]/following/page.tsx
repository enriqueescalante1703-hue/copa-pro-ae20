import { notFound } from "next/navigation";
import { FollowingList } from "@/components/following-list";
import { getDictionary, isLocale } from "../dictionaries";

export default async function FollowingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return <FollowingList locale={locale} copy={getDictionary(locale).following} />;
}
