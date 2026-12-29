import { describe, expect, it } from "vitest";
import { parseBackup, serializeBackup } from "./backup";
import type { PromptItem } from "./types";

const prompt: PromptItem = {
  id: "p1",
  title: "Hola",
  body: "Texto {{x}}",
  folder: "General",
  tags: ["tag"],
  isDraft: false,
  updatedAt: 100,
  variableValues: { x: "y" },
};

describe("backup", () => {
  it("serializa y parsea un backup correctamente", () => {
    const now = new Date(2026, 11, 30, 10, 0);
    const json = serializeBackup({
      exportedAt: now.toISOString(),
      prompts: [prompt],
      folders: ["General"],
      weeklyCopies: { weekStart: "2026-12-28", days: [1, 0, 0, 0, 0, 0, 0] },
    });
    const res = parseBackup(json, now);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.prompts).toEqual([prompt]);
      expect(res.data.folders).toEqual(["General"]);
      expect(res.data.weeklyCopies.weekStart).toBe("2026-12-28");
    }
  });

  it("acepta backups con copias semanales en formato viejo", () => {
    const res = parseBackup(
      JSON.stringify({ app: "prompty", version: 1, prompts: [], folders: ["General"], weeklyCopies: [1, 1, 1, 1, 1, 1, 1] }),
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.weeklyCopies.days).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it("rechaza JSON inválido, apps ajenas y versiones futuras", () => {
    expect(parseBackup("{nope").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "otra", prompts: [], folders: [] })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "prompty", version: 99, prompts: [], folders: [] })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "prompty", prompts: "x", folders: [] })).ok).toBe(false);
  });

  it("rechaza backups con prompts todos inválidos", () => {
    expect(parseBackup(JSON.stringify({ app: "prompty", prompts: [{ id: 1 }], folders: [] })).ok).toBe(false);
  });
});
