import { describe, expect, it } from "vitest";
import {
  ensureCurrentWeek,
  incrementWeekly,
  mondayOf,
  normalizeWeekly,
  weekStartKey,
  weeklyTotal,
} from "./weekly";

describe("weekly", () => {
  it("calcula el lunes de la semana (domingo pertenece a la semana anterior)", () => {
    expect(weekStartKey(new Date(2026, 11, 28, 15, 0))).toBe("2026-12-28"); // lunes
    expect(weekStartKey(new Date(2026, 11, 29, 23, 59))).toBe("2026-12-28"); // martes
    expect(weekStartKey(new Date(2027, 0, 3, 12, 0))).toBe("2026-12-28"); // domingo
    expect(mondayOf(new Date(2027, 0, 4, 0, 0)).getDay()).toBe(1);
  });

  it("incrementa el día correcto y suma el total", () => {
    const now = new Date(2026, 11, 30, 10, 0); // miércoles = índice 2
    let w = ensureCurrentWeek(normalizeWeekly(null, now), now);
    w = incrementWeekly(w, now);
    w = incrementWeekly(w, now);
    expect(w.days).toEqual([0, 0, 2, 0, 0, 0, 0]);
    expect(weeklyTotal(w)).toBe(2);
  });

  it("reinicia los días al cambiar de semana", () => {
    const sunday = new Date(2027, 0, 3, 20, 0);
    const monday = new Date(2027, 0, 4, 9, 0);
    let w = ensureCurrentWeek(normalizeWeekly(null, sunday), sunday);
    w = incrementWeekly(w, sunday);
    expect(weeklyTotal(w)).toBe(1);
    const next = ensureCurrentWeek(w, monday);
    expect(next.weekStart).toBe("2027-01-04");
    expect(weeklyTotal(next)).toBe(0);
    expect(incrementWeekly(w, monday).days).toEqual([1, 0, 0, 0, 0, 0, 0]);
  });

  it("migra el formato viejo (number[7]) conservando los números", () => {
    const now = new Date(2026, 11, 30, 10, 0);
    const w = normalizeWeekly([1, 2, 3, 0, 0, 0, 0], now);
    expect(w.weekStart).toBe("2026-12-28");
    expect(w.days).toEqual([1, 2, 3, 0, 0, 0, 0]);
  });

  it("tolera datos corruptos", () => {
    const now = new Date(2026, 11, 30, 10, 0);
    expect(normalizeWeekly({ days: ["x", -1, 2] }, now).days).toEqual([0, 0, 2, 0, 0, 0, 0]);
    expect(normalizeWeekly("basura", now).days).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});
