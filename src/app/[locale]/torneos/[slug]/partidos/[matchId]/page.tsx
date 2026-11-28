import { PublicMatchDetail } from "@/components/public-match-detail";

export default async function PublicSpanishMatchPage({ params }: { params: Promise<{ locale: string; slug: string; matchId: string }> }) {
  const { locale, slug, matchId } = await params;
  return <PublicMatchDetail locale={locale} slug={slug} matchId={matchId} />;
}
