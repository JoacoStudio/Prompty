// Variables de prompt: sintaxis canónica {{variable}} y detección de
// placeholders típicos de prompts generados por IA ([TEMA], <tono>, {tema}...).

import { stripAccents } from "./text";

export type VariableValues = Record<string, string>;

export interface VariableInfo {
  name: string;
  count: number;
}

export type TemplatePart =
  | { type: "text"; text: string }
  | { type: "var"; text: string; name: string };

export type DetectionFormat = "square" | "angle" | "curly";

export interface DetectedCandidate {
  raw: string;
  name: string;
  format: DetectionFormat;
  index: number;
  length: number;
}

export interface DetectionResult {
  original: string;
  converted: string;
  candidates: DetectedCandidate[];
  /** Mapeos únicos (texto original → nombre canónico) para mostrar en el diálogo. */
  variables: { raw: string; name: string }[];
  /** Cantidad de variables distintas. */
  uniqueCount: number;
  /** Cantidad de apariciones reemplazadas. */
  occurrenceCount: number;
}

const MAX_VAR_NAME_LENGTH = 48;

const CANONICAL_SOURCE = "\\{\\{\\s*([^{}\\n]+?)\\s*\\}\\}";

/** Normaliza un nombre de variable: sin acentos, minúsculas y separado por "_". */
export function normalizeVarName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+/, "")
    .slice(0, MAX_VAR_NAME_LENGTH)
    .replace(/_+$/, "");
}

/** Divide el cuerpo en texto plano y variables canónicas {{...}}. */
export function tokenizeTemplate(body: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  const re = new RegExp(CANONICAL_SOURCE, "g");
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(body))) {
    const name = normalizeVarName(match[1]);
    if (!name) continue;
    if (match.index > last) parts.push({ type: "text", text: body.slice(last, match.index) });
    parts.push({ type: "var", text: match[0], name });
    last = re.lastIndex;
  }
  if (last < body.length) parts.push({ type: "text", text: body.slice(last) });
  if (parts.length === 0) parts.push({ type: "text", text: body });
  return parts;
}

/** Variables canónicas del cuerpo, en orden de aparición y con su cantidad de usos. */
export function extractVariables(body: string): VariableInfo[] {
  const counts = new Map<string, number>();
  for (const part of tokenizeTemplate(body)) {
    if (part.type === "var") counts.set(part.name, (counts.get(part.name) ?? 0) + 1);
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count }));
}

export function isVariableFilled(name: string, values?: VariableValues): boolean {
  return Boolean(values?.[name]?.trim());
}

/** Deja solo los valores de variables que siguen existiendo en el cuerpo. */
export function pruneVariableValues(body: string, values?: VariableValues): VariableValues | undefined {
  if (!values) return undefined;
  const names = new Set(extractVariables(body).map((v) => v.name));
  const clean: VariableValues = {};
  for (const [key, value] of Object.entries(values)) {
    if (names.has(key) && typeof value === "string") clean[key] = value;
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

/** Variables del cuerpo que todavía no tienen un valor utilizable. */
export function missingVariables(body: string, values?: VariableValues): string[] {
  return extractVariables(body)
    .map((v) => v.name)
    .filter((name) => !isVariableFilled(name, values));
}

/** Reemplaza cada {{variable}} por su valor; las vacías quedan como {{variable}}. */
export function renderPrompt(body: string, values?: VariableValues): string {
  return tokenizeTemplate(body)
    .map((part) => {
      if (part.type === "text") return part.text;
      const value = values?.[part.name]?.trim();
      return value ? value : `{{${part.name}}}`;
    })
    .join("");
}

/* -------------------------------------------------------------------------- */
/*                              Detección / IA                                */
/* -------------------------------------------------------------------------- */

const VAR_INNER_RE = /^[\p{L}\p{N}][\p{L}\p{N} _\-'.]*$/u;
const HAS_LETTER_RE = /\p{L}/u;
const SINGLE_TOKEN_RE = /^[\p{L}\p{N}_-]+$/u;

// Palabras que suelen acompañar a un placeholder en prompts escritos por IA.
const HINT_RE =
  /\b(insert|inserta|inserte|ingresa|ingresar|escribe|escribi|coloque|coloca|poner|pone|pon|agrega|agregar|completar|completa|describe|descripcion|your|tu|tus|su|sus|aqui|here|variable|placeholder|input|topic|tema|name|nombre|audiencia|audience|tono|tone|rol|role|ejemplo|example|texto|text|pais|ciudad|idioma|formato|estilo|marca|producto)\b/;

const HTML_TAGS = new Set([
  "a", "abbr", "address", "area", "article", "aside", "audio", "b", "base", "bdi", "bdo",
  "blockquote", "body", "br", "button", "canvas", "caption", "cite", "code", "col", "colgroup",
  "data", "datalist", "dd", "del", "details", "dfn", "dialog", "div", "dl", "dt", "em", "embed",
  "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6",
  "head", "header", "hr", "html", "i", "iframe", "img", "input", "ins", "kbd", "label", "legend",
  "li", "link", "main", "map", "mark", "meta", "meter", "nav", "noscript", "object", "ol",
  "optgroup", "option", "output", "p", "param", "picture", "pre", "progress", "q", "rp", "rt",
  "ruby", "s", "samp", "script", "section", "select", "small", "source", "span", "strong",
  "style", "sub", "summary", "sup", "svg", "table", "tbody", "td", "template", "textarea",
  "tfoot", "th", "thead", "time", "title", "tr", "track", "u", "ul", "var", "video", "wbr",
  "path", "circle", "rect", "line", "polyline", "polygon", "g", "defs", "use",
]);

function isCandidateInner(inner: string, format: DetectionFormat): boolean {
  const value = inner.trim();
  if (value.length < 2 || value.length > 60) return false;
  if (!VAR_INNER_RE.test(value)) return false;
  if (!HAS_LETTER_RE.test(value)) return false;
  if (format === "angle" && HTML_TAGS.has(value.toLowerCase())) return false;

  const plain = stripAccents(value).toLowerCase();
  const words = value.trim().split(/\s+/);
  const allCaps =
    value === value.toUpperCase() &&
    value !== value.toLowerCase() &&
    words.length <= 6 &&
    value.length <= 48;
  const hasHint = HINT_RE.test(plain);
  const single = SINGLE_TOKEN_RE.test(value) && value.length <= 32;
  return allCaps || hasHint || single;
}

const LEAD_RE =
  /^(?:(?:insert|inserta|inserte|ingresa|ingresar|escribe|escribi|coloque|coloca|poner|pon|pone|agrega|agregar|completar|completa|your|tu|tus|su|sus|the|el|la|los|las|un|una)\s+)+/i;
const TRAIL_RE = /\s+(?:here|aqui|aquí)$/i;

/** Sugiere un nombre canónico a partir del texto interno de un placeholder. */
export function suggestVariableName(inner: string): string {
  const base = inner
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/(\.\.\.|…)+$/g, "")
    .trim();
  const cleaned = base.replace(LEAD_RE, "").replace(TRAIL_RE, "").trim();
  return normalizeVarName(cleaned || base) || "variable";
}

function protectedRanges(body: string): [number, number][] {
  const ranges: [number, number][] = [];

  // Placeholders canónicos {{...}}
  for (const match of body.matchAll(/\{\{[^{}\n]*\}\}/g)) {
    ranges.push([match.index, match.index + match[0].length]);
  }

  // Bloques de código cercados con ``` o ~~~
  let offset = 0;
  let fenceChar: string | null = null;
  let fenceStart = 0;
  for (const line of body.split("\n")) {
    const fence = line.match(/^\s*(```+|~~~+)/);
    if (fence) {
      const char = fence[1][0];
      if (!fenceChar) {
        fenceChar = char;
        fenceStart = offset;
      } else if (char === fenceChar) {
        ranges.push([fenceStart, offset + line.length]);
        fenceChar = null;
      }
    }
    offset += line.length + 1;
  }
  if (fenceChar) ranges.push([fenceStart, body.length]);

  return ranges;
}

function overlaps(start: number, end: number, ranges: [number, number][]): boolean {
  return ranges.some(([from, to]) => start < to && end > from);
}

function hasValidContext(body: string, index: number, length: number, format: DetectionFormat): boolean {
  const prev = index > 0 ? body[index - 1] : "";
  const next = index + length < body.length ? body[index + length] : "";
  const isWord = (ch: string) => /[\p{L}\p{N}_]/u.test(ch);
  if (isWord(prev) || isWord(next)) return false;

  if (format === "curly") {
    if (prev === "$" || prev === "\\" || prev === "{" || prev === "}") return false;
    if (next === "}" || next === "{") return false;
  }
  if (format === "square") {
    if (prev === "\\" || prev === "!" || prev === "]") return false;
    if (next === "(" || next === "[" || next === "]") return false;
  }
  if (format === "angle") {
    if (prev === "@" || next === "@" || prev === "\\" || next === "=" || next === "/") return false;
  }
  return true;
}

const FORMAT_PATTERNS: [DetectionFormat, RegExp][] = [
  ["curly", /\{([^{}\n]{1,60})\}/g],
  ["square", /\[([^\[\]\n]{1,60})\]/g],
  ["angle", /<([^<>\n]{1,60})>/g],
];

function findCandidates(body: string): DetectedCandidate[] {
  const ranges = protectedRanges(body);
  const found: DetectedCandidate[] = [];

  for (const [format, pattern] of FORMAT_PATTERNS) {
    for (const match of body.matchAll(pattern)) {
      const index = match.index;
      const raw = match[0];
      const end = index + raw.length;
      if (overlaps(index, end, ranges)) continue;
      if (!hasValidContext(body, index, raw.length, format)) continue;
      if (!isCandidateInner(match[1], format)) continue;
      found.push({
        raw,
        name: suggestVariableName(match[1]),
        format,
        index,
        length: raw.length,
      });
    }
  }

  found.sort((a, b) => a.index - b.index);

  // Evitar candidatos solapados entre formatos.
  const accepted: DetectedCandidate[] = [];
  let lastEnd = -1;
  for (const candidate of found) {
    if (candidate.index < lastEnd) continue;
    accepted.push(candidate);
    lastEnd = candidate.index + candidate.length;
  }
  return accepted;
}

/**
 * Busca placeholders no canónicos ([TEMA], <tono>, {tema}...) y devuelve el
 * cuerpo convertido a {{variable}}. No toca {{...}} existentes, code fences,
 * links markdown, citas numéricas, checkboxes ni etiquetas HTML.
 */
export function detectPlaceholders(body: string): DetectionResult {
  const candidates = findCandidates(body);
  let converted = "";
  let cursor = 0;
  for (const candidate of candidates) {
    converted += body.slice(cursor, candidate.index) + `{{${candidate.name}}}`;
    cursor = candidate.index + candidate.length;
  }
  converted += body.slice(cursor);

  const seen = new Set<string>();
  const variables: { raw: string; name: string }[] = [];
  for (const candidate of candidates) {
    const key = `${candidate.raw}\u0000${candidate.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    variables.push({ raw: candidate.raw, name: candidate.name });
  }

  return {
    original: body,
    converted,
    candidates,
    variables,
    uniqueCount: new Set(candidates.map((c) => c.name)).size,
    occurrenceCount: candidates.length,
  };
}
