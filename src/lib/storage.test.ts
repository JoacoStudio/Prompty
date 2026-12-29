import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadJson,
  sanitizeFolders,
  sanitizePrompts,
  saveJson,
} from "./storage";

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      data.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      data.delete(key);
    }),
    clear: vi.fn(() => data.clear()),
    key: vi.fn(() => null),
    get length() {
      return data.size;
    },
  };
}

describe("loadJson / saveJson", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hace round-trip de un objeto", () => {
    expect(saveJson("k", { a: 1 })).toEqual({ ok: true });
    expect(loadJson("k", { a: 0 })).toEqual({ a: 1 });
  });

  it("devuelve el fallback si el JSON está corrupto", () => {
    localStorage.setItem("k", "{roto");
    expect(loadJson("k", { a: 0 })).toEqual({ a: 0 });
  });

  it("devuelve el fallback y aplica sanitizador", () => {
    localStorage.setItem("k", JSON.stringify({ mal: true }));
    expect(loadJson("k", [], sanitizePrompts)).toEqual([]);
  });

  it("informa error cuando el almacenamiento falla (cuota)", () => {
    vi.stubGlobal("localStorage", {
      ...createMemoryStorage(),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    });
    const res = saveJson("k", { a: 1 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("QuotaExceededError");
  });
});

describe("sanitizePrompts", () => {
  it("descarta entradas inválidas y duplicadas y normaliza campos", () => {
    const raw = [
      {
        id: "1",
        title: "Uno",
        body: "hola",
        folder: "",
        tags: ["#a", "a", "  ", 3],
        isDraft: false,
        updatedAt: 10,
        variableValues: { a: "x", b: 4 },
      },
      { id: "1", title: "duplicado", body: "", folder: "X", tags: [], isDraft: true, updatedAt: 1 },
      { id: 2, title: "malo" },
      null,
    ];
    const result = sanitizePrompts(raw);
    expect(result).toHaveLength(1);
    expect(result[0].folder).toBe("General");
    expect(result[0].tags).toEqual(["#a", "a"]);
    expect(result[0].variableValues).toEqual({ a: "x" });
  });

  it("devuelve [] si no es array", () => {
    expect(sanitizePrompts({})).toEqual([]);
  });
});

describe("sanitizeFolders", () => {
  it("limpia, deduplica por mayúsculas y descarta inválidos", () => {
    expect(sanitizeFolders([" Marketing ", "marketing", 2, "", "Ventas"])).toEqual([
      "Marketing",
      "Ventas",
    ]);
  });
});
