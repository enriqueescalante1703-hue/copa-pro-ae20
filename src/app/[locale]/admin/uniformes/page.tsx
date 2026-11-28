import { redirect } from "next/navigation";

export default async function LegacyAreaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/admin/equipos`);
}
