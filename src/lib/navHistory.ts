import type { Section } from "./types";

export interface NavSnapshot {
  section: Section;
  selectedId: string | null;
  folder: string | null;
}

export interface NavHistory {
  stack: NavSnapshot[];
  idx: number;
}

export const HISTORY_LIMIT = 50;

export function sameSnapshot(a: NavSnapshot, b: NavSnapshot): boolean {
  return a.section === b.section && a.selectedId === b.selectedId && a.folder === b.folder;
}

export function initialHistory(snapshot: NavSnapshot): NavHistory {
  return { stack: [snapshot], idx: 0 };
}

/** Agrega un snapshot si difiere del actual; trunca el futuro y limita a HISTORY_LIMIT. */
export function pushHistory(history: NavHistory, snapshot: NavSnapshot): NavHistory {
  const current = history.stack[history.idx];
  if (current && sameSnapshot(current, snapshot)) return history;
  const stack = [...history.stack.slice(0, history.idx + 1), snapshot].slice(-HISTORY_LIMIT);
  return { stack, idx: stack.length - 1 };
}

/** Devuelve el historial con el índice movido y el snapshot destino, o null si es inválido. */
export function moveHistory(history: NavHistory, target: number): { history: NavHistory; snapshot: NavSnapshot } | null {
  if (target < 0 || target >= history.stack.length || target === history.idx) return null;
  return {
    history: { ...history, idx: target },
    snapshot: history.stack[target],
  };
}
