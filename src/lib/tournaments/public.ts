import { createClient } from "@/lib/supabase/server";

export type PublicTournament = {
  id: string;
  name: string;
  slug: string;
  sport: "football" | "basketball" | "baseball";
  discipline: string;
  starts_on: string | null;
  status: "registration" | "active" | "finished";
  isLive?: boolean;
  description: string | null;
  timezone_iana: string;
};

export async function findPublicTournaments(filters: {
  sport?: string;
  query?: string;
  sort?: "hot" | "recent";
} = {}): Promise<PublicTournament[]> {
  try {
    const supabase = await createClient();
    let request = supabase
      .from("copa_tournaments")
      .select("id,name,slug,sport,discipline,starts_on,status,description,timezone_iana,updated_at")
      .eq("visibility", "public")
      .not("published_at", "is", null)
      .in("status", ["registration", "active", "finished"])
      .order("updated_at", { ascending: false })
      .limit(100);

    if (filters.sport && filters.sport !== "all") request = request.eq("sport", filters.sport);
    const term = filters.query?.trim().replace(/[%_*(),]/g, " ").slice(0, 80);
    if (term) request = request.ilike("name", `%${term}%`);

    const { data, error } = await request;
    if (error || !data) return [];

    const tournaments = data as unknown as (PublicTournament & { updated_at: string })[];
    const tournamentIds = tournaments.map((tournament) => tournament.id);
    const [{ data: liveMatches }, { data: acceptedEntries }] = tournamentIds.length
      ? await Promise.all([
        supabase.from("copa_matches").select("tournament_id").in("tournament_id", tournamentIds).eq("status", "live"),
        filters.sort === "recent"
          ? Promise.resolve({ data: [] })
          : supabase.from("copa_entries").select("tournament_id").in("tournament_id", tournamentIds).eq("status", "accepted"),
      ])
      : [{ data: [] }, { data: [] }];
    const liveTournamentIds = new Set((liveMatches ?? []).map((match) => match.tournament_id));
    const interest = new Map<string, number>();
    for (const match of liveMatches ?? []) interest.set(match.tournament_id, (interest.get(match.tournament_id) ?? 0) + 10);
    for (const entry of acceptedEntries ?? []) interest.set(entry.tournament_id, (interest.get(entry.tournament_id) ?? 0) + 1);
    tournaments.sort((a, b) => {
      if (filters.sort === "recent") return b.updated_at.localeCompare(a.updated_at);
      return (interest.get(b.id) ?? 0) - (interest.get(a.id) ?? 0)
        || (a.status === "active" ? 0 : a.status === "registration" ? 1 : 2) - (b.status === "active" ? 0 : b.status === "registration" ? 1 : 2)
        || (a.starts_on ?? "9999-12-31").localeCompare(b.starts_on ?? "9999-12-31");
    });
    return tournaments.slice(0, 24).map((tournament) => ({ ...tournament, isLive: liveTournamentIds.has(tournament.id) }));
  } catch {
    return [];
  }
}

export async function findPublicTournament(slug: string) {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("copa_tournaments")
      .select("id,name,slug,sport,discipline,country_code,timezone_iana,starts_on,ends_on,status,description,rosters_public,roster_photos_public,registration_mode")
      .eq("slug", slug)
      .eq("visibility", "public")
      .not("published_at", "is", null)
      .maybeSingle();
    return error ? null : data;
  } catch {
    return null;
  }
}

export async function findLiveMatches(limit = 4) {
  try {
    const supabase = await createClient();
    const { data: matchData, error, count } = await supabase.from("copa_matches")
      .select("id,tournament_id,category_id,home_entry_id,away_entry_id,scheduled_at,timezone_iana,venue_name,round_label,status,score", { count: "exact" })
      .eq("status", "live").order("live_started_at", { ascending: false }).limit(limit);
    if (error || !matchData?.length) return { items: [], total: count ?? 0 };

    const tournamentIds = [...new Set(matchData.map((match) => match.tournament_id))];
    const entryIds = [...new Set(matchData.flatMap((match) => [match.home_entry_id, match.away_entry_id]).filter((id): id is string => Boolean(id)))];
    const [{ data: tournaments }, { data: entries }, { data: categories }] = await Promise.all([
      supabase.from("copa_tournaments").select("id,name,slug").in("id", tournamentIds),
      entryIds.length ? supabase.from("copa_entries").select("id,team_snapshot,provisional_team_name").in("id", entryIds) : Promise.resolve({ data: [] }),
      supabase.from("copa_categories").select("id,name").in("id", [...new Set(matchData.map((match) => match.category_id))]),
    ]);

    const tournamentNames = new Map((tournaments ?? []).map((item) => [item.id, { name: item.name, slug: item.slug }]));
    const categoryNames = new Map((categories ?? []).map((item) => [item.id, item.name]));
    const entryNames = new Map((entries ?? []).map((item) => {
      const snapshot = item.team_snapshot && typeof item.team_snapshot === "object" ? item.team_snapshot as Record<string, unknown> : {};
      return [item.id, (typeof snapshot.name === "string" ? snapshot.name : item.provisional_team_name) || "Team"];
    }));
    const items = matchData.flatMap((match) => {
      const tournament = tournamentNames.get(match.tournament_id);
      if (!tournament) return [];
      return [{
        id: match.id,
        tournamentId: match.tournament_id,
        tournamentName: tournament.name,
        tournamentSlug: tournament.slug,
        categoryName: categoryNames.get(match.category_id) ?? "",
        homeName: match.home_entry_id ? entryNames.get(match.home_entry_id) ?? "Team" : "TBD",
        awayName: match.away_entry_id ? entryNames.get(match.away_entry_id) ?? "Team" : "TBD",
        scheduledAt: match.scheduled_at,
        timezone: match.timezone_iana,
        venue: match.venue_name,
        roundLabel: match.round_label,
        status: match.status,
        score: match.score && typeof match.score === "object" ? match.score as Record<string, unknown> : {},
      }];
    });
    return { items, total: count ?? items.length };
  } catch {
    return { items: [], total: 0 };
  }
}
