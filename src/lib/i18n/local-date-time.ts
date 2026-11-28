export function localDateTimeToIso(value: string, timezone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const target = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  const calendarCheck = new Date(target);
  if (calendarCheck.getUTCFullYear() !== Number(year) || calendarCheck.getUTCMonth() + 1 !== Number(month)
    || calendarCheck.getUTCDate() !== Number(day) || calendarCheck.getUTCHours() !== Number(hour) || calendarCheck.getUTCMinutes() !== Number(minute)) return null;
  let guess = target;
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    for (let pass = 0; pass < 3; pass += 1) {
      const parts = formatter.formatToParts(new Date(guess));
      const part = (name: string) => Number(parts.find((item) => item.type === name)?.value);
      const represented = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"));
      const difference = target - represented;
      guess += difference;
      if (difference === 0) break;
    }
    const resolvedParts = formatter.formatToParts(new Date(guess));
    const resolvedPart = (name: string) => Number(resolvedParts.find((item) => item.type === name)?.value);
    if (resolvedPart("year") !== Number(year) || resolvedPart("month") !== Number(month) || resolvedPart("day") !== Number(day)
      || resolvedPart("hour") !== Number(hour) || resolvedPart("minute") !== Number(minute)) return null;
    return new Date(guess).toISOString();
  } catch {
    return null;
  }
}

export function isoToLocalDateTime(value: string | null, timezone: string): string {
  if (!value) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(value));
    const part = (name: string) => parts.find((item) => item.type === name)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
  } catch { return ""; }
}
