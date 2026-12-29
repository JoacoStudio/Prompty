import type { PromptItem, VariableValues } from "./types";

export type SaveResult = { ok: true } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isVariableValues(value: unknown): value is VariableValues {
  if (!isRecord(value)) return false;
  return Object.values(value).every((v) => typeof v === "string");
}

export function isPromptItem(value: unknown): value is PromptItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.body === "string" &&
    typeof value.folder === "string" &&
    Array.isArray(value.tags) &&
    typeof value.isDraft === "boolean" &&
    typeof value.updatedAt === "number" &&
    Number.isFinite(value.updatedAt) &&
    (value.variableValues === undefined || isRecord(value.variableValues))
  );
}

/** Filtra elementos corruptos sin descartar toda la biblioteca. */
export function sanitizePrompts(value: unknown): PromptItem[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: PromptItem[] = [];
  for (const raw of value) {
    if (!isPromptItem(raw) || seen.has(raw.id)) continue;
    const item: PromptItem = {
      id: raw.id,
      title: raw.title,
      body: raw.body,
      folder: raw.folder || "General",
      tags: Array.from(
        new Set(
          raw.tags
            .filter((t): t is string => typeof t === "string")
            .map((t) => t.trim())
            .filter(Boolean),
        ),
      ),
      isDraft: raw.isDraft,
      updatedAt: raw.updatedAt,
    };
    if (raw.variableValues) {
      const clean: VariableValues = {};
      for (const [k, v] of Object.entries(raw.variableValues)) {
        if (typeof v === "string") clean[k] = v;
      }
      if (Object.keys(clean).length > 0) item.variableValues = clean;
    }
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export function sanitizeFolders(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of value) {
    if (typeof raw !== "string") continue;
    const name = raw.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }
  return result;
}

export function sanitizeStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

/** Lee y parsea JSON de localStorage de forma segura; aplica un sanitizador opcional. */
export function loadJson<T>(key: string, fallback: T, sanitize?: (value: unknown) => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return sanitize ? sanitize(parsed) : (parsed as T);
  } catch {
    return fallback;
  }
}

/** Guarda JSON en localStorage capturando cualquier error (p. ej. cuota excedida). */
export function saveJson(key: string, value: unknown): SaveResult {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "No se pudo guardar en el almacenamiento local";
    return { ok: false, error: message };
  }
}
