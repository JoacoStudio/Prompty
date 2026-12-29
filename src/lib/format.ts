export function formatRelative(ts: number, now: number = Date.now()): string {
  const diffMin = Math.max(0, Math.floor((now - ts) / 60_000));
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return `${diffD}d`;
  return new Date(ts).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

/** Fecha larga en español (AR), con inicial mayúscula. */
export function longDateLabel(date: Date): string {
  const raw = date.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
