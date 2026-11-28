"use client";

import { useState } from "react";

type Sport = "football" | "basketball" | "baseball";

const disciplines: Record<Sport, string[]> = {
  football: ["football_11", "football_7", "futsal"],
  basketball: ["basketball_5x5", "basketball_3x3"],
  baseball: ["baseball"],
};

export function SportDisciplineFields({ locale }: { locale: string }) {
  const spanish = locale === "es";
  const [sport, setSport] = useState<Sport>("football");
  const [discipline, setDiscipline] = useState(disciplines.football[0]);
  const labels: Record<string, string> = {
    football_11: spanish ? "Fútbol 11" : "11-a-side",
    football_7: spanish ? "Fútbol 7" : "7-a-side",
    futsal: "Futsal",
    basketball_5x5: "5 × 5",
    basketball_3x3: "3 × 3",
    baseball: spanish ? "Béisbol" : "Baseball",
  };

  return <>
    <label className="kit-field"><span>{spanish ? "Deporte" : "Sport"}</span><select name="sport" value={sport} onChange={(event) => {
      const nextSport = event.target.value as Sport;
      setSport(nextSport);
      setDiscipline(disciplines[nextSport][0]);
    }} required>
      <option value="football">{spanish ? "Fútbol" : "Football"}</option>
      <option value="basketball">{spanish ? "Baloncesto" : "Basketball"}</option>
      <option value="baseball">{spanish ? "Béisbol" : "Baseball"}</option>
    </select></label>
    <label className="kit-field"><span>{spanish ? "Modalidad" : "Discipline"}</span><select name="discipline" value={discipline} onChange={(event) => setDiscipline(event.target.value)} required>
      {disciplines[sport].map((discipline) => <option key={discipline} value={discipline}>{labels[discipline]}</option>)}
    </select></label>
  </>;
}
