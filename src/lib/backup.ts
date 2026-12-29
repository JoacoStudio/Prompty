import { sanitizeFolders, sanitizePrompts } from "./storage";
import { normalizeWeekly } from "./weekly";
import type { PromptItem, WeeklyCopies } from "./types";

export interface BackupData {
  prompts: PromptItem[];
  folders: string[];
  weeklyCopies: WeeklyCopies;
}

export interface BackupState extends BackupData {
  exportedAt: string;
}

export type ParseBackupResult =
  | { ok: true; data: BackupData }
  | { ok: false; error: string };

export function serializeBackup(state: BackupState): string {
  return JSON.stringify(
    {
      app: "prompty",
      version: 1,
      exportedAt: state.exportedAt,
      prompts: state.prompts,
      folders: state.folders,
      weeklyCopies: state.weeklyCopies,
    },
    null,
    2,
  );
}

export function parseBackup(text: string, now: Date = new Date()): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "El archivo no es un JSON válido" };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: "El backup no tiene el formato esperado" };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.app !== undefined && obj.app !== "prompty") {
    return { ok: false, error: "El archivo no pertenece a Prompty" };
  }
  if (!Array.isArray(obj.prompts) || !Array.isArray(obj.folders)) {
    return { ok: false, error: "Faltan los prompts o las carpetas del backup" };
  }
  if (typeof obj.version === "number" && obj.version > 1) {
    return { ok: false, error: "El backup fue creado con una versión más nueva de Prompty" };
  }
  const prompts = sanitizePrompts(obj.prompts);
  if (obj.prompts.length > 0 && prompts.length === 0) {
    return { ok: false, error: "No se encontraron prompts válidos en el backup" };
  }
  return {
    ok: true,
    data: {
      prompts,
      folders: sanitizeFolders(obj.folders),
      weeklyCopies: normalizeWeekly(obj.weeklyCopies, now),
    },
  };
}
