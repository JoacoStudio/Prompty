import type { WeeklyCopies } from "./types";

const DAYS = 7;

/** Lunes de la semana local de `date` (00:00). */
export function mondayOf(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (copy.getDay() + 6) % 7; // lunes = 0 … domingo = 6
  copy.setDate(copy.getDate() - offset);
  return copy;
}

export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function weekStartKey(date: Date): string {
  return dateKey(mondayOf(date));
}

export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

function cleanDays(raw: unknown): number[] {
  const arr = Array.isArray(raw) ? raw : [];
  return Array.from({ length: DAYS }, (_, i) => {
    const value = arr[i];
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  });
}

export function emptyWeekly(now: Date = new Date()): WeeklyCopies {
  return { weekStart: weekStartKey(now), days: Array.from({ length: DAYS }, () => 0) };
}

/** Acepta el modelo nuevo ({weekStart, days}) o el viejo (number[7]) y devuelve algo válido. */
export function normalizeWeekly(raw: unknown, now: Date = new Date()): WeeklyCopies {
  if (Array.isArray(raw)) {
    return { weekStart: weekStartKey(now), days: cleanDays(raw) };
  }
  if (typeof raw === "object" && raw !== null) {
    const obj = raw as Record<string, unknown>;
    const weekStart = typeof obj.weekStart === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.weekStart)
      ? obj.weekStart
      : weekStartKey(now);
    return { weekStart, days: cleanDays(obj.days) };
  }
  return emptyWeekly(now);
}

/** Si la semana guardada ya pasó, reinicia los días. */
export function ensureCurrentWeek(weekly: WeeklyCopies, now: Date = new Date()): WeeklyCopies {
  const current = weekStartKey(now);
  if (weekly.weekStart === current && weekly.days.length === DAYS) return weekly;
  return { weekStart: current, days: Array.from({ length: DAYS }, () => 0) };
}

export function incrementWeekly(weekly: WeeklyCopies, now: Date = new Date()): WeeklyCopies {
  const current = ensureCurrentWeek(weekly, now);
  const idx = weekdayIndex(now);
  return {
    ...current,
    days: current.days.map((v, i) => (i === idx ? v + 1 : v)),
  };
}

export function weeklyTotal(weekly: WeeklyCopies): number {
  return weekly.days.reduce((sum, v) => sum + v, 0);
}
