import { randomUUID } from "node:crypto";

export type Fixture = {
  id: string;
  stage_id: string;
  home_entry_id: string | null;
  away_entry_id: string | null;
  round_label: string;
  sport_state: Record<string, unknown>;
};

type Pair = { home: string; away: string; round: number; group?: string };

function roundRobinPairs(entryIds: string[], group?: string): Pair[] {
  const rotation: Array<string | null> = [...entryIds];
  if (rotation.length % 2) rotation.push(null);
  const roundCount = rotation.length - 1;
  const half = rotation.length / 2;
  const pairs: Pair[] = [];
  for (let round = 0; round < roundCount; round += 1) {
    for (let index = 0; index < half; index += 1) {
      const left = rotation[index];
      const right = rotation[rotation.length - 1 - index];
      if (!left || !right) continue;
      const swap = (round + index) % 2 === 1;
      pairs.push({ home: swap ? right : left, away: swap ? left : right, round, group });
    }
    const last = rotation.pop();
    if (last !== undefined) rotation.splice(1, 0, last);
  }
  return pairs;
}

export function createRoundRobinFixtures(entryIds: string[], stageId: string, doubleRound: boolean, group?: string, locale: string = "en"): Fixture[] {
  const firstLeg = roundRobinPairs(entryIds, group);
  const roundsPerLeg = entryIds.length % 2 ? entryIds.length : entryIds.length - 1;
  const pairs = doubleRound
    ? [...firstLeg, ...firstLeg.map((pair) => ({ ...pair, home: pair.away, away: pair.home, round: pair.round + roundsPerLeg }))]
    : firstLeg;
  return pairs.map((pair) => ({
    id: randomUUID(),
    stage_id: stageId,
    home_entry_id: pair.home,
    away_entry_id: pair.away,
    round_label: group ? locale === "es" ? `Grupo ${group} · Jornada ${pair.round + 1}` : `Group ${group} · Round ${pair.round + 1}`
      : locale === "es" ? `Jornada ${pair.round + 1}` : `Round ${pair.round + 1}`,
    sport_state: { format: group ? "groups" : "round_robin", group_key: group ?? "overall", round_index: pair.round },
  }));
}

export function createGroupFixtures(entryIds: string[], stageId: string, groupCount: number, doubleRound: boolean, locale: string): Fixture[] {
  const count = Math.max(1, Math.min(Math.floor(groupCount), Math.floor(entryIds.length / 2)));
  const groups = Array.from({ length: count }, () => [] as string[]);
  entryIds.forEach((id, index) => groups[index % count].push(id));
  return groups.flatMap((members, index) => {
    const group = String.fromCharCode(65 + index);
    return members.length > 1 ? createRoundRobinFixtures(members, stageId, doubleRound, group, locale) : [];
  });
}

export function createKnockoutFixtures(entryIds: string[], stageId: string, locale: string): Fixture[] {
  if (entryIds.length < 2) return [];
  let bracketSize = 1;
  while (bracketSize < entryIds.length) bracketSize *= 2;
  let seedOrder = [1, 2];
  while (seedOrder.length < bracketSize) seedOrder = seedOrder.flatMap((seed) => [seed, seedOrder.length * 2 + 1 - seed]);
  const seeds: Array<string | null> = Array(bracketSize).fill(null);
  entryIds.forEach((entryId, index) => { seeds[seedOrder[index] - 1] = entryId; });

  const roundCount = Math.log2(bracketSize);
  const fixtures: Fixture[] = [];
  type Node = { knownWinner: string | null; fixture: Fixture | null };
  let nodes: Array<Node | null> = seeds.map((entryId) => entryId ? { knownWinner: entryId, fixture: null } : null);
  for (let round = 0; round < roundCount; round += 1) {
    const nextNodes: Array<Node | null> = [];
    for (let index = 0; index < nodes.length / 2; index += 1) {
      const home = nodes[index * 2];
      const away = nodes[index * 2 + 1];
      if (!home) { nextNodes.push(away); continue; }
      if (!away) { nextNodes.push(home); continue; }
      const id = randomUUID();
      const finalRound = round === roundCount - 1;
      const fixture: Fixture = {
        id, stage_id: stageId, home_entry_id: home.knownWinner, away_entry_id: away.knownWinner,
        round_label: finalRound ? (locale === "es" ? "Final" : "Final")
          : round === 0 ? locale === "es" ? `Ronda de ${bracketSize}` : `Round of ${bracketSize}`
            : locale === "es" ? `Ronda ${round + 1}` : `Round ${round + 1}`,
        sport_state: { format: "knockout", bracket: { round_index: round, match_index: index, winner_target_match_id: null, winner_target_side: null } },
      };
      for (const [child, side] of [[home, "home"], [away, "away"]] as const) {
        if (!child.fixture) continue;
        const bracket = child.fixture.sport_state.bracket as Record<string, unknown>;
        bracket.winner_target_match_id = fixture.id;
        bracket.winner_target_side = side;
      }
      fixtures.push(fixture);
      nextNodes.push({ knownWinner: null, fixture });
    }
    nodes = nextNodes;
  }
  return fixtures;
}
