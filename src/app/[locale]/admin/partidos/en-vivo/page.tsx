import { redirect } from "next/navigation";

export default async function LiveMatchesAlias({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/admin/partidos?status=live`);
}
