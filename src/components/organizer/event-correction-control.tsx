"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RotateCcw } from "lucide-react";

type Sport = "football" | "basketball" | "baseball";
type Player = { id: string; entryId: string; name: string; number: number | null };

export function EventCorrectionControl({
  locale, endpoint, sport, homeEntryId, awayEntryId, homeName, awayName, players, eventId, eventSide, eventInning, eventRunsScored,
}: {
  locale: string; endpoint: string; sport: Sport; homeEntryId: string; awayEntryId: string;
  homeName: string; awayName: string; players: Player[]; eventId: string; eventSide: "home" | "away"; eventInning: number | null; eventRunsScored: number;
}) {
  const spanish = locale === "es";
  const router = useRouter();
  const [side, setSide] = useState<"home" | "away">(eventSide);
  const [replacementType, setReplacementType] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const eventOptions: Record<Sport, { value: string; label: string }[]> = {
    football: [
      ["goal", "Gol", "Goal"], ["penalty_goal", "Gol de penal", "Penalty goal"], ["own_goal", "Autogol", "Own goal"],
      ["yellow_card", "Tarjeta amarilla", "Yellow card"], ["red_card", "Tarjeta roja", "Red card"], ["assist", "Asistencia", "Assist"],
      ["save", "Atajada", "Save"], ["shot", "Tiro", "Shot"], ["foul", "Falta", "Foul"], ["substitution", "Cambio", "Substitution"],
    ].map(([value, es, en]) => ({ value, label: spanish ? es : en })),
    basketball: [
      ["score_1", "Tiro libre · 1 punto", "Free throw · 1 point"], ["score_2", "Canasta · 2 puntos", "Field goal · 2 points"],
      ["score_3", "Triple · 3 puntos", "Three-pointer · 3 points"], ["rebound", "Rebote", "Rebound"], ["assist", "Asistencia", "Assist"],
      ["steal", "Robo", "Steal"], ["block", "Bloqueo", "Block"], ["turnover", "Pérdida", "Turnover"], ["foul", "Falta", "Foul"], ["timeout", "Tiempo fuera", "Timeout"],
    ].map(([value, es, en]) => ({ value, label: spanish ? es : en })),
    baseball: [
      ["inning_end", "Cerrar mitad de entrada", "End half-inning"],
      ["run", "Carrera", "Run"], ["home_run", "Jonrón", "Home run"], ["hit", "Hit", "Hit"], ["rbi", "RBI", "RBI"],
      ["walk", "Base por bolas", "Walk"], ["strikeout", "Ponche", "Strikeout"], ["error", "Error", "Error"], ["stolen_base", "Base robada", "Stolen base"],
    ].map(([value, es, en]) => ({ value, label: spanish ? es : en })),
  };
  const sidePlayers = players.filter((player) => player.entryId === (side === "home" ? homeEntryId : awayEntryId));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const eventType = String(form.get("replacement_event_type") ?? "");
    const minute = Number(form.get("clock_minutes"));
    const second = Number(form.get("clock_seconds"));
    const inningNumber = Number(form.get("inning_number"));
    const runsScored = Number(form.get("runs_scored"));
    const clockSeconds = Number.isFinite(minute) && Number.isFinite(second) && (minute > 0 || second > 0) ? minute * 60 + second : null;
    const inningHalf = side === "away" ? spanish ? "Alta" : "Top" : spanish ? "Baja" : "Bottom";
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reason: String(form.get("reason") ?? "").trim(),
          replacement: eventType ? {
            eventType, side, playerId: eventType === "inning_end" ? null : String(form.get("player_id") ?? "") || null,
            periodLabel: sport === "baseball" ? `${spanish ? "Entrada" : "Inning"} ${inningNumber} · ${inningHalf}` : String(form.get("period_label") ?? "").trim(),
            clockSeconds, inningNumber: sport === "baseball" ? inningNumber : null,
            runsScored: sport === "baseball" && eventType === "home_run" ? runsScored : null,
          } : null,
        }),
      });
      if (!response.ok) throw new Error("correction_rejected");
      setMessage(spanish ? "Corrección guardada en el historial." : "Correction saved to the audit history.");
      router.refresh();
    } catch {
      setMessage(spanish ? "No se pudo corregir. Revisa el estado del partido y que el evento no se haya corregido antes." : "Could not correct this event. Check the match status and confirm the event has not already been corrected.");
    } finally { setBusy(false); }
  }

  return <details className="event-correction-control">
    <summary>{spanish ? "Corregir" : "Correct"}</summary>
    <form onSubmit={submit}>
      <label className="kit-field"><span>{spanish ? "Motivo (queda en el historial)" : "Reason (saved to history)"}</span><input name="reason" maxLength={500} required placeholder={spanish ? "Ej. Se registró al equipo equivocado" : "e.g. Wrong team was selected"} /></label>
      <label className="kit-field"><span>{spanish ? "Acción corregida" : "Corrected action"}</span><select name="replacement_event_type" value={replacementType} onChange={(change) => setReplacementType(change.target.value)}><option value="">{spanish ? "Solo retirar esta acción" : "Retract this event only"}</option>{eventOptions[sport].map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      {replacementType && <>
        <div className="event-replacement-fields">
          <label className="kit-field"><span>{spanish ? "Equipo" : "Team"}</span><select value={side} onChange={(change) => setSide(change.target.value as "home" | "away")}><option value="home">{homeName}</option><option value="away">{awayName}</option></select></label>
          <label className="kit-field"><span>{spanish ? "Jugador" : "Player"}</span><select key={side} name="player_id" defaultValue=""><option value="">{spanish ? "Sin jugador" : "No player"}</option>{sidePlayers.map((player) => <option key={player.id} value={player.id}>{player.number !== null ? `${player.number} · ` : ""}{player.name}</option>)}</select></label>
          {sport === "baseball" ? <label className="kit-field"><span>{spanish ? "Entrada" : "Inning"}</span><input type="number" name="inning_number" min={1} max={999} defaultValue={eventInning ?? 1} required /></label>
            : <label className="kit-field"><span>{spanish ? "Periodo" : "Period"}</span><input name="period_label" maxLength={30} /></label>}
          {sport === "baseball" && replacementType === "home_run" && <label className="kit-field"><span>{spanish ? "Carreras en el jonrón" : "Runs on home run"}</span><input type="number" name="runs_scored" min={1} max={4} defaultValue={eventRunsScored} required /></label>}
        </div>
        {sport !== "baseball" && <label className="kit-field"><span>{spanish ? "Reloj · min:seg" : "Clock · min:sec"}</span><span className="live-clock-inputs"><input type="number" name="clock_minutes" min={0} max={999} /><i>:</i><input type="number" name="clock_seconds" min={0} max={59} /></span></label>}
      </>}
      <button className="kit-button secondary" type="submit" disabled={busy}>{busy ? <LoaderCircle size={14} /> : <RotateCcw size={14} />}{busy ? spanish ? "Guardando…" : "Saving…" : spanish ? "Guardar corrección" : "Save correction"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  </details>;
}
