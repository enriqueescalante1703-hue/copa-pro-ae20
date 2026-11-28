type InningScore = { inning: number; home: number; away: number };

function readInnings(value: unknown): InningScore[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const record = row as Record<string, unknown>;
    const inning = Number(record.inning);
    if (!Number.isInteger(inning) || inning < 1) return [];
    return [{ inning, home: Number(record.home) || 0, away: Number(record.away) || 0 }];
  }).sort((a, b) => a.inning - b.inning);
}

export function BaseballLineScore({ value, locale, homeName, awayName }: {
  value: unknown; locale: string; homeName: string; awayName: string;
}) {
  const innings = readInnings(value);
  if (!innings.length) return null;
  const spanish = locale === "es";
  return <div className="sport-line-score-wrap"><table className="sport-line-score">
    <thead><tr><th>{spanish ? "Equipo" : "Team"}</th>{innings.map((row) => <th scope="col" key={row.inning}>{row.inning}</th>)}<th scope="col">{spanish ? "C" : "R"}</th></tr></thead>
    <tbody><tr><th scope="row">{awayName}</th>{innings.map((row) => <td key={row.inning}>{row.away}</td>)}<td className="line-score-total">{innings.reduce((sum, row) => sum + row.away, 0)}</td></tr>
      <tr><th scope="row">{homeName}</th>{innings.map((row) => <td key={row.inning}>{row.home}</td>)}<td className="line-score-total">{innings.reduce((sum, row) => sum + row.home, 0)}</td></tr></tbody>
  </table></div>;
}
