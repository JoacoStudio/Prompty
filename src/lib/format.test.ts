import { describe, expect, it } from "vitest";

import { formatRelative, longDateLabel } from "./format";
import { normalizeSearch, stripAccents } from "./text";
import { pruneVariableValues } from "./variables";

describe("formatRelative", () => {
  const now = 1_800_000_000_000;
  it("usa el now inyectado", () => {
    expect(formatRelative(now - 20_000, now)).toBe("ahora");
    expect(formatRelative(now - 5 * 60_000, now)).toBe("5m");
    expect(formatRelative(now - 3 * 3_600_000, now)).toBe("3h");
    expect(formatRelative(now - 2 * 86_400_000, now)).toBe("2d");
    expect(formatRelative(now + 60_000, now)).toBe("ahora");
  });

  it("formatea fecha larga en español con mayúscula", () => {
    const label = longDateLabel(new Date(2026, 11, 30));
    expect(label.toLowerCase()).toContain("miércoles");
    expect(label[0]).toBe(label[0].toUpperCase());
  });
});

describe("búsqueda sin acentos", () => {
  it("normaliza tildes y mayúsculas", () => {
    expect(stripAccents("Canción MAÑANA")).toBe("Cancion MANANA");
    expect(normalizeSearch("  Canción  ")).toBe("cancion");
    expect(normalizeSearch("Canción de cuna").includes(normalizeSearch("cancion"))).toBe(true);
  });
});

describe("pruneVariableValues", () => {
  it("conserva solo variables presentes en el cuerpo", () => {
    expect(pruneVariableValues("Hola {{tema}} y {{tema}}", { tema: "x", viejo: "y" })).toEqual({ tema: "x" });
    expect(pruneVariableValues("Sin variables", { tema: "x" })).toBeUndefined();
    expect(pruneVariableValues("{{a}}", undefined)).toBeUndefined();
  });
});
