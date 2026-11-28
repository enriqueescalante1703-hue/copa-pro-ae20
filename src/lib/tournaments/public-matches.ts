import { createClient } from "@/lib/supabase/server";

export type PublicHubMatch = {
  id: string;
  competitionName: string;
  categoryName: string;
  homeName: string;
  awayName: string;
  scheduledAt: string | null;
  timezone: string;
  venue: string | null;
  roundLabel: string | null;
  status: string;
  score: Record<string, unknown>;
  detailHref: string;
};

export async function findPublicMatches(locale: string, statuses: string[], order: "recent" | "upcoming") {
  const supabase = await createClient();
  const { data: tournaments } = await supabase.from("copa_tournaments")
    .select("id,name,slug,timezone_iana").eq("visibility", "public").neq("status", "draft").not("published_at", "is", null);
  if (!tournaments?.length) return [] as PublicHubMatch[];
  const tournamentById = new Map(tournaments.map((tournament) => [tournament.id, tournament]));
  let query = supabase.from("copa_matches")
    .select("id,tournament_id,category_id,home_entry_id,away_entry_id,scheduled_at,timezone_iana,venue_name,round_label,status,score,updated_at")
    .in("tournament_id", tournaments.map((tournament) => tournament.id)).in("status", statuses);
  query = order === "upcoming"
    ? query.order("scheduled_at", { ascending: true, nullsFirst: false })
    : query.order("updated_at", { ascending: false });
  const { data: matches } = await query.limit(80);
  if (!matches?.length) return [] as PublicHubMatch[];

  const entryIds = [...new Set(matches.flatMap((match) => [match.home_entry_id, match.away_entry_id]).filter((id): id is string => Boolean(id)))];
  const categoryIds = [...new Set(matches.map((match) => match.category_id))];
  const [{ data: entries }, { data: categories }] = await Promise.all([
    entryIds.length ? supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name").in("id", entryIds) : Promise.resolve({ data: [] }),
    categoryIds.length ? supabase.from("copa_categories").select("id,name").in("id", categoryIds) : Promise.resolve({ data: [] }),
  ]);
  const entryNameById = new Map((entries ?? []).map((entry) => {
    const snapshot = entry.team_snapshot && typeof entry.team_snapshot === "object" ? entry.team_snapshot as Record<string, unknown> : {};
    return [entry.id, (typeof snapshot.name === "string" ? snapshot.name : entry.provisional_team_name) ?? (locale === "es" ? "Equipo" : "Team")];
  }));
  const categoryNameById = new Map((categories ?? []).map((category) => [category.id, category.name]));
  return matches.flatMap((match) => {
    const tournament = tournamentById.get(match.tournament_id);
    if (!tournament) return [];
    const spanish = locale === "es";
    return [{
      id: match.id,
      competitionName: tournament.name,
      categoryName: categoryNameById.get(match.category_id) ?? (spanish ? "Categoría" : "Category"),
      homeName: match.home_entry_id ? entryNameById.get(match.home_entry_id) ?? (spanish ? "Equipo" : "Team") : spanish ? "Por definir" : "TBD",
      awayName: match.away_entry_id ? entryNameById.get(match.away_entry_id) ?? (spanish ? "Equipo" : "Team") : spanish ? "Por definir" : "TBD",
      scheduledAt: match.scheduled_at,
      timezone: match.timezone_iana || tournament.timezone_iana || "UTC",
      venue: match.venue_name,
      roundLabel: match.round_label,
      status: match.status,
      score: match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {},
      detailHref: `/${locale}/${spanish ? "torneos" : "tournaments"}/${tournament.slug}/${spanish ? "partidos" : "matches"}/${match.id}`,
    }];
  });
}
