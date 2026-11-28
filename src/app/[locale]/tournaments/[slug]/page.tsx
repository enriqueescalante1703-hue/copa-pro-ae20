import { TournamentDetail } from "@/components/tournament-detail";

export default async function TournamentPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ requested?: string; error?: string }> }) {
  const { locale, slug } = await params;
  return <TournamentDetail locale={locale} slug={slug} query={await searchParams} />;
}
