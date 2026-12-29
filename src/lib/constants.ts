import type { PromptItem, Section } from "./types";

export const GREETINGS = [
  "Bienvenido, Joaco",
  "Buen día, Joaco",
  "Listo para crear, Joaco",
  "¿Qué construimos hoy, Joaco?",
  "Tu espacio de prompts, Joaco",
];

export const NAV_ITEMS: { id: Exclude<Section, "ajustes">; label: string; icon: string }[] = [
  { id: "inicio", label: "Inicio", icon: "majesticons:home-line" },
  { id: "carpetas", label: "Carpetas", icon: "majesticons:folder-line" },
  { id: "borrador", label: "Borrador", icon: "majesticons:paper-fold-line" },
];

export const FOLDER_COLORS = [
  "text-[#FF6200]",
  "text-[#5B9DFF]",
  "text-[#4ADE80]",
  "text-[#A78BFA]",
  "text-[#F87171]",
];

export const WEEK_LABELS = ["L", "M", "M", "J", "V", "S", "D"];

export const INITIAL_PROMPTS: PromptItem[] = [];

export const BTN_ACCENT =
  "flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF6200]/40 bg-transparent px-3 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.06]";

export const BTN_ICON =
  "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]";
