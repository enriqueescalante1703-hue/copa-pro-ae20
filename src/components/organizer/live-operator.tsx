"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CirclePlay, LoaderCircle } from "lucide-react";
import { BaseballLineScore } from "@/components/baseball-line-score";

type RosterPlayer = { id: string; entryId: string; name: string; number: number | null };
type EventDefinition = { value: string; label: string };

export function LiveOperator({
  locale, endpoint, sport, homeEntryId, awayEntryId, homeName, awayName, players, score, sportState,
}: {
  locale: string; endpoint: string; sport: "football" | "basketball" | "baseball";
  homeEntryId: string | null; awayEntryId: string | null; homeName: string; awayName: string; players: RosterPlayer[];
  score: Record<string, unknown>; sportState: Record<string, unknown>;
}) {
  const spanish = locale === "es";
  const router = useRouter();
  const baseballState = sportState.baseball && typeof sportState.baseball === "object" ? sportState.baseball as Record<string, unknown> : {};
  const lineScoreRows = Array.isArray(baseballState.line_score) ? baseballState.line_score as Record<string, unknown>[] : [];
  const lastInning = lineScoreRows.reduce((highest, row) => Math.max(highest, Number(row.inning) || 0), 0);
  const storedInning = Number(baseballState.current_inning);
  const currentInning = Number.isInteger(storedInning) && storedInning >= 1 && storedInning <= 999 ? storedInning : Math.max(lastInning, 1);
  const [side, setSide] = useState<"home" | "away">(sport === "baseball" && baseballState.batting_side === "home" ? "home" : sport === "baseball" ? "away" : "home");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const homeScore = Number(score.home ?? score.home_score ?? 0);
  const awayScore = Number(score.away ?? score.away_score ?? 0);
  const [inningNumber, setInningNumber] = useState(currentInning);
  useEffect(() => {
    if (sport !== "baseball") return;
    setInningNumber(currentInning);
    if (baseballState.batting_side === "home" || baseballState.batting_side === "away") setSide(baseballState.batting_side);
  }, [sport, currentInning, baseballState.batting_side]);
  const events: Record<typeof sport, EventDefinition[]> = {
    football: [
      { value: "goal", label: spanish ? "Gol" : "Goal" }, { value: "penalty_goal", label: spanish ? "Gol de penal" : "Penalty goal" },
      { value: "own_goal", label: spanish ? "Autogol" : "Own goal" }, { value: "yellow_card", label: spanish ? "Tarjeta amarilla" : "Yellow card" },
      { value: "red_card", label: spanish ? "Tarjeta roja" : "Red card" }, { value: "assist", label: spanish ? "Asistencia" : "Assist" },
      { value: "save", label: spanish ? "Atajada" : "Save" }, { value: "shot", label: spanish ? "Tiro" : "Shot" },
      { value: "foul", label: spanish ? "Falta" : "Foul" }, { value: "substitution", label: spanish ? "Cambio" : "Substitution" },
    ],
    basketball: [
      { value: "score_1", label: spanish ? "Tiro libre · 1 punto" : "Free throw · 1 point" }, { value: "score_2", label: spanish ? "Canasta · 2 puntos" : "Field goal · 2 points" },
      { value: "score_3", label: spanish ? "Triple · 3 puntos" : "Three-pointer · 3 points" }, { value: "rebound", label: spanish ? "Rebote" : "Rebound" },
      { value: "assist", label: spanish ? "Asistencia" : "Assist" }, { value: "steal", label: spanish ? "Robo" : "Steal" },
      { value: "block", label: spanish ? "Bloqueo" : "Block" }, { value: "turnover", label: spanish ? "Pérdida" : "Turnover" },
      { value: "foul", label: spanish ? "Falta" : "Foul" }, { value: "timeout", label: spanish ? "Tiempo fuera" : "Timeout" },
    ],
    baseball: [
      { value: "inning_end", label: spanish ? "Cerrar mitad de entrada" : "End half-inning" },
      { value: "run", label: spanish ? "Carrera" : "Run" }, { value: "home_run", label: spanish ? "Jonrón" : "Home run" },
      { value: "hit", label: spanish ? "Hit" : "Hit" }, { value: "rbi", label: "RBI" },
      { value: "walk", label: spanish ? "Base por bolas" : "Walk" }, { value: "strikeout", label: spanish ? "Ponche" : "Strikeout" },
      { value: "error", label: spanish ? "Error" : "Error" }, { value: "stolen_base", label: spanish ? "Base robada" : "Stolen base" },
    ],
  };
  const [eventType, setEventType] = useState(events[sport][0].value);
  const teamEntryId = side === "home" ? homeEntryId : awayEntryId;
  const sidePlayers = players.filter((player) => player.entryId === teamEntryId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const minute = Number(form.get("clock_minutes"));
    const second = Number(form.get("clock_seconds"));
    const inningNumber = Number(form.get("inning_number"));
    const runsScored = Number(form.get("runs_scored"));
    const clockSeconds = Number.isFinite(minute) && Number.isFinite(second) && (minute > 0 || second > 0) ? minute * 60 + second : null;
    const inningHalf = side === "away" ? spanish ? "Alta" : "Top" : spanish ? "Baja" : "Bottom";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          side,
          eventType,
          playerId: eventType === "inning_end" ? null : String(form.get("player_id") ?? "") || null,
          periodLabel: sport === "baseball" ? `${spanish ? "Entrada" : "Inning"} ${inningNumber} · ${inningHalf}` : String(form.get("period_label") ?? "").trim(),
          clockSeconds,
          inningNumber: sport === "baseball" ? inningNumber : null,
          runsScored: sport === "baseball" && eventType === "home_run" ? runsScored : null,
        }),
      });
      if (!response.ok) throw new Error("event_rejected");
      if (sport === "baseball" && eventType === "inning_end") {
        if (side === "away") setSide("home");
        else { setSide("away"); setInningNumber((current) => Math.min(current + 1, 999)); }
      }
      setMessage(spanish ? "Acción registrada." : "Event recorded.");
      router.refresh();
    } catch {
      setMessage(spanish ? "No se pudo registrar. Verifica el estado del partido y la plantilla." : "Could not record this event. Check match status and roster.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="live-operator">
    <div className="live-scoreboard"><div><span>{spanish ? "LOCAL" : "HOME"}</span><strong>{homeScore}</strong></div><b>:</b><div><span>{spanish ? "VISITANTE" : "AWAY"}</span><strong>{awayScore}</strong></div></div>
    {sport === "baseball" && <BaseballLineScore value={baseballState.line_score} locale={locale} homeName={homeName} awayName={awayName} />}
    <form className="live-event-form" onSubmit={submit}>
      <div className="live-side-switch"><button type="button" className={side === "home" ? "active" : ""} onClick={() => setSide("home")}>{spanish ? "Local" : "Home"}</button><button type="button" className={side === "away" ? "active" : ""} onClick={() => setSide("away")}>{spanish ? "Visitante" : "Away"}</button></div>
      <label className="kit-field"><span>{spanish ? "Acción" : "Event"}</span><select value={eventType} onChange={(event) => setEventType(event.target.value)}>{events[sport].map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label className="kit-field"><span>{spanish ? "Jugador (opcional)" : "Player (optional)"}</span><select key={side} name="player_id" defaultValue=""><option value="">{spanish ? "Sin jugador" : "No player"}</option>{sidePlayers.map((player) => <option key={player.id} value={player.id}>{player.number !== null ? `${player.number} · ` : ""}{player.name}</option>)}</select></label>
      {sport === "baseball" ? <div className="live-event-timing"><label className="kit-field"><span>{spanish ? "Entrada" : "Inning"}</span><output className="kit-readout">{inningNumber}</output><input type="hidden" name="inning_number" value={inningNumber} /></label>{eventType === "home_run" && <label className="kit-field"><span>{spanish ? "Carreras en el jonrón" : "Runs on home run"}</span><input type="number" name="runs_scored" min={1} max={4} defaultValue={1} required /></label>}<p className="baseball-half-note">{spanish ? `Bateando: ${side === "away" ? "parte alta" : "parte baja"} de la entrada.` : `At bat: ${side === "away" ? "top" : "bottom"} of the inning.`}</p></div>
        : <div className="live-event-timing"><label className="kit-field"><span>{spanish ? "Periodo" : "Period"}</span><input name="period_label" maxLength={30} placeholder={spanish ? "Periodo 1" : "Period 1"} /></label><label className="kit-field"><span>{spanish ? "Reloj · min:seg" : "Clock · min:sec"}</span><span className="live-clock-inputs"><input type="number" name="clock_minutes" min={0} max={999} /><i>:</i><input type="number" name="clock_seconds" min={0} max={59} /></span></label></div>}
      <button className="kit-button primary" type="submit" disabled={busy}>{busy ? <LoaderCircle size={15} /> : <CirclePlay size={15} />}{busy ? spanish ? "Guardando…" : "Saving…" : spanish ? "Registrar acción" : "Record event"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  </div>;
}
