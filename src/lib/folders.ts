import type { PromptItem } from "./types";

export const DEFAULT_FOLDER = "General";

export interface FolderMutationResult {
  ok: boolean;
  error?: string;
  folders: string[];
  prompts: PromptItem[];
  /** Nombre final de la carpeta (para renombres). */
  name?: string;
}

/** Garantiza que "General" exista y que toda carpeta usada por un prompt esté en la lista. */
export function ensureDefaultFolder(folders: string[], prompts: PromptItem[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const add = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };
  add(DEFAULT_FOLDER);
  folders.forEach(add);
  // Prompts con carpetas que no estaban en la lista (p. ej. datos viejos)
  for (const p of prompts) {
    const exists = result.some((f) => f.toLowerCase() === p.folder.trim().toLowerCase());
    if (!exists && p.folder.trim()) add(p.folder);
  }
  return result;
}

export function folderCounts(folders: string[], prompts: PromptItem[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of prompts) counts.set(p.folder.toLowerCase(), (counts.get(p.folder.toLowerCase()) ?? 0) + 1);
  return folders.map((name) => ({ name, count: counts.get(name.toLowerCase()) ?? 0 }));
}

export function addFolderToList(folders: string[], rawName: string): { ok: boolean; error?: string; folders: string[]; name?: string } {
  const clean = rawName.trim();
  if (!clean) return { ok: false, error: "Escribí un nombre para la carpeta", folders };
  if (folders.some((f) => f.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, error: "Ya existe una carpeta con ese nombre", folders };
  }
  return { ok: true, folders: [...folders, clean], name: clean };
}

export function renameFolder(
  folders: string[],
  prompts: PromptItem[],
  oldName: string,
  rawNewName: string,
): FolderMutationResult {
  const clean = rawNewName.trim();
  if (oldName.toLowerCase() === DEFAULT_FOLDER.toLowerCase()) {
    return { ok: false, error: "No se puede renombrar la carpeta General", folders, prompts };
  }
  if (!clean) return { ok: false, error: "Escribí un nombre para la carpeta", folders, prompts };
  if (clean === oldName) return { ok: true, folders, prompts, name: clean };
  if (folders.some((f) => f.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, error: "Ya existe una carpeta con ese nombre", folders, prompts };
  }
  if (!folders.includes(oldName)) {
    return { ok: false, error: "La carpeta ya no existe", folders, prompts };
  }
  return {
    ok: true,
    folders: folders.map((f) => (f === oldName ? clean : f)),
    prompts: prompts.map((p) => (p.folder === oldName ? { ...p, folder: clean } : p)),
    name: clean,
  };
}

export function deleteFolder(
  folders: string[],
  prompts: PromptItem[],
  name: string,
): FolderMutationResult {
  if (name.toLowerCase() === DEFAULT_FOLDER.toLowerCase()) {
    return { ok: false, error: "No se puede eliminar la carpeta General", folders, prompts };
  }
  if (!folders.includes(name)) {
    return { ok: false, error: "La carpeta ya no existe", folders, prompts };
  }
  return {
    ok: true,
    folders: folders.filter((f) => f !== name),
    prompts: prompts.map((p) => (p.folder === name ? { ...p, folder: DEFAULT_FOLDER } : p)),
  };
}
