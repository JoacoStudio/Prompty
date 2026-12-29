export function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Normaliza para búsquedas: sin acentos, minúsculas y espacios colapsados. */
export function normalizeSearch(value: string): string {
  return stripAccents(value).toLowerCase().trim();
}

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
