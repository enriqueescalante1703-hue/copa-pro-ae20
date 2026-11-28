const countryDefaults: Record<string, string> = {
  AR: "America/Argentina/Buenos_Aires", AU: "Australia/Sydney", BR: "America/Sao_Paulo",
  CA: "America/Toronto", CL: "America/Santiago", CN: "Asia/Shanghai", CO: "America/Bogota",
  CR: "America/Costa_Rica", CU: "America/Havana", DE: "Europe/Berlin", DO: "America/Santo_Domingo",
  EC: "America/Guayaquil", ES: "Europe/Madrid", FR: "Europe/Paris", GB: "Europe/London",
  GT: "America/Guatemala", HN: "America/Tegucigalpa", IN: "Asia/Kolkata", IT: "Europe/Rome",
  JP: "Asia/Tokyo", KR: "Asia/Seoul", MX: "America/Mexico_City", NI: "America/Managua",
  PA: "America/Panama", PE: "America/Lima", PH: "Asia/Manila", PR: "America/Puerto_Rico",
  PY: "America/Asuncion", RU: "Europe/Moscow", SV: "America/El_Salvador", US: "America/New_York",
  UY: "America/Montevideo", VE: "America/Caracas",
};

function validIanaZone(value: string | null | undefined): string | null {
  if (!value || value.length > 80) return null;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function inferTimezone(headers: Headers, countryCode: string | null | undefined): string {
  const fromIp = validIanaZone(headers.get("x-vercel-ip-timezone"));
  if (fromIp) return fromIp;
  const country = countryCode?.toUpperCase();
  return validIanaZone(country ? countryDefaults[country] : null) ?? "UTC";
}
