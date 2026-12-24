import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { Icon } from "./components/AppIcon";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  DotFolderBars,
  DotNumber,
  DotWeeklyChart,
} from "./components/DotMatrix";
import { VariablesBar } from "./components/VariablesBar";
import { ConvertVariablesDialog } from "./components/ConvertVariablesDialog";
import { TemplatePreview } from "./components/TemplatePreview";
import {
  detectPlaceholders,
  extractVariables,
  missingVariables as findMissingVariables,
  renderPrompt,
  type DetectionResult,
  type VariableValues,
} from "./lib/variables";
import "./App.css";

type Section = "inicio" | "carpetas" | "borrador" | "ajustes";

interface PromptItem {
  id: string;
  title: string;
  body: string;
  folder: string;
  tags: string[];
  isDraft: boolean;
  updatedAt: number;
  /** Valores cargados para las variables {{...}} del cuerpo. */
  variableValues?: VariableValues;
}

const APP_VERSION = "2.3.2";

const WEEK_LABELS = ["L", "M", "M", "J", "V", "S", "D"];

const GREETINGS = [
  "Bienvenido, Joaco",
  "Buen día, Joaco",
  "Listo para crear, Joaco",
  "¿Qué construimos hoy, Joaco?",
  "Tu espacio de prompts, Joaco",
];

const NAV_ITEMS: { id: Exclude<Section, "ajustes">; label: string; icon: string }[] = [
  { id: "inicio", label: "Inicio", icon: "majesticons:home-line" },
  { id: "carpetas", label: "Carpetas", icon: "majesticons:folder-line" },
  { id: "borrador", label: "Borrador", icon: "majesticons:paper-fold-line" },
];

const FOLDER_COLORS = [
  "text-[#FF6200]",
  "text-[#5B9DFF]",
  "text-[#4ADE80]",
  "text-[#A78BFA]",
  "text-[#F87171]",
];

interface NavSnapshot {
  section: Section;
  selectedId: string | null;
  folder: string | null;
}

const INITIAL_FOLDERS: string[] = [];

const INITIAL_PROMPTS: PromptItem[] = [];

const INITIAL_WEEKLY_COPIES = [0, 0, 0, 0, 0, 0, 0];

function formatRelative(ts: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d`;
}

const BTN_ACCENT =
  "flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF6200]/40 bg-transparent px-3 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.06]";

const BTN_ICON =
  "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]";

function PanelShell({
  toolbar,
  children,
  footer,
}: {
  toolbar: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0D0D0D] anim-slide-up">
      <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">{toolbar}</div>
      <div className="flex-1 overflow-y-auto px-8 pb-10 pt-6">{children}</div>
      {footer && (
        <div className="flex items-center justify-between border-t border-white/[0.06] px-8 py-3 text-[11px] text-[#FFFFFF]/30">
          {footer}
        </div>
      )}
    </div>
  );
}

function ToolbarTitle({
  icon,
  label,
  badge,
}: {
  icon: string;
  label: string;
  badge?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.10] text-[#FF6200]">
        <Icon icon={icon} className="size-[16px]" />
      </span>
      <span className="truncate text-[13px] font-medium text-[#FFFFFF]/90">{label}</span>
      {badge !== undefined && (
        <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.10] px-1.5 text-[11px] tabular-nums text-[#FFFFFF]/45">
          {badge}
        </span>
      )}
    </div>
  );
}

function SidebarToggleIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3.5" />
      <line x1="9" y1="4" x2="9" y2="20" />
      {open && (
        <rect x="4.5" y="5.5" width="3.4" height="13" rx="1.7" fill="currentColor" stroke="none" opacity="0.45" />
      )}
    </svg>
  );
}

function SideRow({
  icon,
  label,
  active = false,
  onClick,
  iconClassName,
  trailing,
}: {
  icon: string;
  label: string;
  active?: boolean;
  onClick: () => void;
  iconClassName?: string;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 px-3 text-left text-[14px] transition-colors ${
        active
          ? "bg-white/[0.06] text-[#FFFFFF]"
          : "bg-transparent text-[#FFFFFF]/80 hover:bg-white/[0.04] hover:text-[#FFFFFF]"
      }`}
    >
      <Icon
        icon={icon}
        className={`size-[17px] shrink-0 transition-colors ${
          iconClassName ?? (active ? "text-[#FF6200]" : "text-[#FFFFFF]/55 group-hover:text-[#FFFFFF]/80")
        }`}
      />
      <span className="flex-1 truncate">{label}</span>
      {trailing}
    </button>
  );
}

type ResizeDirection =
  | "North"
  | "South"
  | "East"
  | "West"
  | "NorthEast"
  | "NorthWest"
  | "SouthEast"
  | "SouthWest";

function inTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function windowAction(action: "minimize" | "close" | "fullscreen"): Promise<boolean | null> {
  if (!inTauri()) return null;
  try {
    const win = getCurrentWindow();
    if (action === "minimize") {
      await win.minimize();
      return null;
    }
    if (action === "close") {
      await win.close();
      return null;
    }
    const fullscreen = await win.isFullscreen();
    await win.setFullscreen(!fullscreen);
    return !fullscreen;
  } catch {
    return null;
  }
}

function startWindowDrag(e: ReactMouseEvent<HTMLElement>) {
  if (e.button !== 0 || !inTauri()) return;
  if ((e.target as HTMLElement).closest("button")) return;
  void getCurrentWindow().startDragging().catch(() => {});
}

function toggleWindowMaximize(e: ReactMouseEvent<HTMLElement>) {
  if (!inTauri()) return;
  if ((e.target as HTMLElement).closest("button")) return;
  void getCurrentWindow().toggleMaximize().catch(() => {});
}

function startWindowResize(e: ReactMouseEvent<HTMLElement>, direction: ResizeDirection) {
  if (e.button !== 0 || !inTauri()) return;
  e.preventDefault();
  void getCurrentWindow().startResizeDragging(direction).catch(() => {});
}

function ResizeHandles() {
  return (
    <>
      <div
        onMouseDown={(e) => startWindowResize(e, "North")}
        className="fixed left-3 right-3 top-0 z-50 h-1.5 cursor-ns-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "South")}
        className="fixed bottom-0 left-3 right-3 z-50 h-1.5 cursor-ns-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "West")}
        className="fixed bottom-3 left-0 top-3 z-50 w-1.5 cursor-ew-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "East")}
        className="fixed bottom-3 right-0 top-3 z-50 w-1.5 cursor-ew-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "NorthWest")}
        className="fixed left-0 top-0 z-50 size-3 cursor-nwse-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "NorthEast")}
        className="fixed right-0 top-0 z-50 size-3 cursor-nesw-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "SouthWest")}
        className="fixed bottom-0 left-0 z-50 size-3 cursor-nesw-resize"
      />
      <div
        onMouseDown={(e) => startWindowResize(e, "SouthEast")}
        className="fixed bottom-0 right-0 z-50 size-3 cursor-nwse-resize"
      />
    </>
  );
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [activeSection, setActiveSection] = useState<Section>("inicio");
  const [panelOpen, setPanelOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [viewFolderOpen, setViewFolderOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [navHist, setNavHist] = useState<{ stack: NavSnapshot[]; idx: number }>(() => ({
    stack: [{ section: "inicio", selectedId: null, folder: null }],
    idx: 0,
  }));
  const skipHistRef = useRef(false);
  const firstHistRef = useRef(true);

  const [prompts, setPrompts] = useState<PromptItem[]>(() =>
    loadJson("prompty_prompts_v3", INITIAL_PROMPTS)
  );
  const [folders, setFolders] = useState<string[]>(() =>
    loadJson("prompty_folders_v3", INITIAL_FOLDERS)
  );
  const [weeklyCopies, setWeeklyCopies] = useState<number[]>(() =>
    loadJson("prompty_copies_v3", INITIAL_WEEKLY_COPIES)
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [activeVar, setActiveVar] = useState<string | null>(null);
  const [varFocusTick, setVarFocusTick] = useState(0);
  const gutterMirrorRef = useRef<HTMLDivElement>(null);
  const [gutter, setGutter] = useState({ rows: 1, lineHeight: 27 });
  const pendingFocusRef = useRef<string | null>(null);
  const [detectDialog, setDetectDialog] = useState<{
    detection: DetectionResult;
    source: "paste" | "manual";
  } | null>(null);
  const pendingPasteRef = useRef<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [greeting] = useState(
    () => GREETINGS[Math.floor(Math.random() * GREETINGS.length)]
  );

  useEffect(() => {
    localStorage.setItem("prompty_prompts_v3", JSON.stringify(prompts));
  }, [prompts]);

  useEffect(() => {
    localStorage.setItem("prompty_folders_v3", JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem("prompty_copies_v3", JSON.stringify(weeklyCopies));
  }, [weeklyCopies]);

  const selectedPrompt = useMemo(
    () => prompts.find((p) => p.id === selectedId) ?? null,
    [prompts, selectedId]
  );

  const selectedBody = selectedPrompt?.body ?? "";
  const selectedVarValues = selectedPrompt?.variableValues;
  const selectedVariables = useMemo(() => extractVariables(selectedBody), [selectedBody]);
  const selectedMissing = useMemo(
    () => findMissingVariables(selectedBody, selectedVarValues),
    [selectedBody, selectedVarValues]
  );
  const selectedPreview = useMemo(
    () => renderPrompt(selectedBody, selectedVarValues),
    [selectedBody, selectedVarValues]
  );

  const activeVariableName = useMemo(() => {
    if (selectedVariables.length === 0) return null;
    if (activeVar && selectedVariables.some((v) => v.name === activeVar)) {
      return activeVar;
    }
    return selectedMissing[0] ?? null;
  }, [activeVar, selectedVariables, selectedMissing]);

  useEffect(() => {
    setPreviewMode(false);
    setActiveVar(null);
  }, [selectedId]);

  const previewActive =
    previewMode && selectedVariables.length > 0 && Boolean(selectedPrompt);
  const mirrorText = previewActive ? selectedPreview : selectedBody;
  const mirrorLines = useMemo(() => mirrorText.split("\n"), [mirrorText]);

  // Mide el alto real de cada línea lógica en un espejo invisible con la misma
  // tipografía y ancho que el cuerpo: así los números de línea cubren también
  // las filas que genera el ajuste de línea (soft wrap).
  function measureGutter() {
    const mirror = gutterMirrorRef.current;
    if (!mirror) return;
    const lh = parseFloat(getComputedStyle(mirror).lineHeight) || 27;
    let total = 0;
    for (const child of Array.from(mirror.children) as HTMLElement[]) {
      const h = child.getBoundingClientRect().height;
      total += Math.max(1, Math.round(h / lh));
    }
    const rows = Math.max(1, total);
    setGutter((prev) =>
      prev.rows === rows && prev.lineHeight === lh ? prev : { rows, lineHeight: lh }
    );
  }

  useLayoutEffect(() => {
    const mirror = gutterMirrorRef.current;
    if (!mirror) return;
    measureGutter();
    const observer = new ResizeObserver(() => measureGutter());
    observer.observe(mirror);
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) measureGutter();
    });
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [mirrorText, previewActive, selectedId, panelOpen]);

  // Cuando se copia desde la lista y faltan variables, esperamos a que el
  // prompt quede montado para enfocar su primera variable pendiente.
  useEffect(() => {
    const name = pendingFocusRef.current;
    if (!name || !selectedPrompt) return;
    if (!extractVariables(selectedPrompt.body).some((v) => v.name === name)) {
      pendingFocusRef.current = null;
      return;
    }
    pendingFocusRef.current = null;
    setActiveVar(name);
    setVarFocusTick((t) => t + 1);
  }, [selectedId, selectedPrompt]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    []
  );

  function showToast(message: string) {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }

  const activeLabel =
    activeSection === "ajustes"
      ? "Ajustes"
      : NAV_ITEMS.find((i) => i.id === activeSection)?.label ?? "Inicio";

  const filteredPrompts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prompts
      .filter((p) => {
        if (activeSection === "borrador" && !p.isDraft) return false;
        if (activeSection === "carpetas" && selectedFolder && p.folder !== selectedFolder) {
          return false;
        }
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.body.toLowerCase().includes(q) ||
          p.folder.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [prompts, search, activeSection, selectedFolder]);

  const totalCopies = weeklyCopies.reduce((sum, v) => sum + v, 0);
  const draftsCount = prompts.filter((p) => p.isDraft).length;
  const folderCounts = useMemo(
    () =>
      folders.map((name) => ({
        name,
        count: prompts.filter((p) => p.folder === name).length,
      })),
    [folders, prompts]
  );

  function createPrompt(asDraft = activeSection === "borrador") {
    const id = String(Date.now());
    const newItem: PromptItem = {
      id,
      title: "",
      body: "",
      folder: selectedFolder ?? folders[0] ?? "General",
      tags: [],
      isDraft: asDraft,
      updatedAt: Date.now(),
    };
    setPrompts((prev) => [newItem, ...prev]);
    setSelectedId(id);
    if (activeSection === "ajustes") setActiveSection("inicio");
  }

  function updatePrompt(id: string, patch: Partial<PromptItem>) {
    setPrompts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p))
    );
  }

  function deletePrompt(id: string) {
    setPrompts((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function addTag(prompt: PromptItem) {
    const clean = tagInput.trim().toLowerCase().replace(/^#/, "");
    if (!clean || prompt.tags.includes(clean)) {
      setTagInput("");
      return;
    }
    updatePrompt(prompt.id, { tags: [...prompt.tags, clean] });
    setTagInput("");
  }

  function removeTag(prompt: PromptItem, tag: string) {
    updatePrompt(prompt.id, { tags: prompt.tags.filter((t) => t !== tag) });
  }

  function addFolder() {
    const clean = newFolderName.trim();
    if (!clean || folders.includes(clean)) return;
    setFolders((prev) => [...prev, clean]);
    setSelectedFolder(clean);
    setActiveSection("carpetas");
    setNewFolderName("");
    setNewFolderOpen(false);
    setViewFolderOpen(false);
  }

  function setVariableValue(prompt: PromptItem, name: string, value: string) {
    updatePrompt(prompt.id, {
      variableValues: { ...(prompt.variableValues ?? {}), [name]: value },
    });
  }

  async function writeToClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  type CopyResult = "copied" | "missing" | "empty";

  async function copyPrompt(item: PromptItem): Promise<CopyResult> {
    if (!item.body.trim()) return "empty";
    if (findMissingVariables(item.body, item.variableValues).length > 0) return "missing";

    await writeToClipboard(renderPrompt(item.body, item.variableValues));
    const todayIdx = (new Date().getDay() + 6) % 7;
    setWeeklyCopies((prev) => prev.map((v, i) => (i === todayIdx ? v + 1 : v)));
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1600);
    return "copied";
  }

  async function copyTemplate(prompt: PromptItem) {
    const ok = await writeToClipboard(prompt.body);
    showToast(ok ? "Plantilla copiada" : "No se pudo copiar la plantilla");
  }

  function focusVariable(name?: string) {
    if (!name) return;
    setPreviewMode(false);
    setActiveVar(name);
    setVarFocusTick((t) => t + 1);
  }

  function activateVariable(name: string) {
    setActiveVar(name);
    setVarFocusTick((t) => t + 1);
  }

  async function handleEditorCopy() {
    if (!selectedPrompt) return;
    const result = await copyPrompt(selectedPrompt);
    if (result === "empty") {
      showToast("Escribí algo para copiar");
      return;
    }
    if (result === "missing") {
      showToast("Completá las variables para copiar");
      focusVariable(selectedMissing[0]);
      return;
    }
    setActiveVar(null);
    setVarFocusTick((t) => t + 1);
    showToast("Prompt copiado al portapapeles");
  }

  async function handleListCopy(item: PromptItem) {
    const result = await copyPrompt(item);
    if (result === "empty") {
      showToast("Este prompt está vacío");
      return;
    }
    if (result === "missing") {
      const firstMissing = findMissingVariables(item.body, item.variableValues)[0];
      setPreviewMode(false);
      showToast("Completá las variables para copiar");
      if (selectedId === item.id) {
        focusVariable(firstMissing);
      } else {
        pendingFocusRef.current = firstMissing ?? null;
        setSelectedId(item.id);
      }
    }
  }

  function runDetection() {
    if (!selectedPrompt) return;
    const detection = detectPlaceholders(selectedPrompt.body);
    if (detection.candidates.length === 0) {
      showToast(
        selectedVariables.length > 0
          ? "Las variables ya están en formato Prompty"
          : "No se detectaron variables en el texto"
      );
      return;
    }
    pendingPasteRef.current = null;
    setDetectDialog({ detection, source: "manual" });
  }

  function confirmDetection() {
    if (!selectedPrompt || !detectDialog) return;
    const { detection, source } = detectDialog;
    pendingPasteRef.current = null;
    setDetectDialog(null);
    updatePrompt(selectedPrompt.id, { body: detection.converted });
    setPreviewMode(false);
    const count = detection.uniqueCount;
    if (source === "paste") {
      showToast(
        `${count} variable${count === 1 ? "" : "s"} detectada${count === 1 ? "" : "s"} y convertida${count === 1 ? "" : "s"} a {{variable}}`
      );
    } else {
      showToast(
        `${count} variable${count === 1 ? "" : "s"} convertida${count === 1 ? "" : "s"}`
      );
    }
  }

  function cancelDetection() {
    const dialog = detectDialog;
    const rawPaste = pendingPasteRef.current;
    pendingPasteRef.current = null;
    setDetectDialog(null);
    if (dialog?.source === "paste" && rawPaste !== null && selectedPrompt) {
      updatePrompt(selectedPrompt.id, { body: rawPaste });
    }
  }

  function handleBodyPaste(e: ReactClipboardEvent<HTMLTextAreaElement>) {
    if (!selectedPrompt) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;

    const el = e.currentTarget;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const nextBody = el.value.slice(0, start) + text + el.value.slice(end);
    const detection = detectPlaceholders(nextBody);
    if (detection.candidates.length === 0) return;

    e.preventDefault();
    pendingPasteRef.current = nextBody;
    setDetectDialog({ detection, source: "paste" });
  }

  useEffect(() => {
    if (!inTauri()) return;
    void getCurrentWindow()
      .isFullscreen()
      .then(setIsFullscreen)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const next = { section: activeSection, selectedId, folder: selectedFolder };
    if (firstHistRef.current) {
      firstHistRef.current = false;
      setNavHist((h) => ({ ...h, stack: [next], idx: 0 }));
      return;
    }
    if (skipHistRef.current) {
      skipHistRef.current = false;
      return;
    }
    setNavHist((h) => {
      const last = h.stack[h.idx];
      if (last && last.section === next.section && last.selectedId === next.selectedId && last.folder === next.folder) {
        return h;
      }
      const stack = [...h.stack.slice(0, h.idx + 1), next].slice(-50);
      return { stack, idx: stack.length - 1 };
    });
  }, [activeSection, selectedId, selectedFolder]);

  function gotoHist(target: number) {
    if (target < 0 || target >= navHist.stack.length) return;
    const snapshot = navHist.stack[target];
    skipHistRef.current = true;
    setNavHist((h) => ({ ...h, idx: target }));
    setActiveSection(snapshot.section);
    setSelectedId(snapshot.selectedId);
    setSelectedFolder(snapshot.folder);
  }

  const viewMeta =
    activeSection === "ajustes"
      ? { icon: "majesticons:settings-cog-line", label: "Ajustes" }
      : selectedPrompt
        ? { icon: "majesticons:edit-pen-2-line", label: selectedPrompt.title || "Sin título" }
        : {
            icon: NAV_ITEMS.find((i) => i.id === activeSection)?.icon ?? "majesticons:home-line",
            label: activeLabel,
          };

  function handleSectionChange(section: Section) {
    setActiveSection(section);
    setSelectedId(null);
    if (section !== "carpetas") {
      setSelectedFolder(null);
    }
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0E0E0E] text-[#FFFFFF] select-none">
      <ResizeHandles />
      {/* Barra superior: semáforo, toggle de sidebar, historial y vista actual */}
      <header
        className="flex h-11 shrink-0 items-stretch"
        onMouseDown={startWindowDrag}
        onDoubleClick={toggleWindowMaximize}
      >
        <div
          className={`flex shrink-0 items-center gap-3 overflow-hidden pl-4 transition-[width,background-color] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            panelOpen ? "w-[280px] bg-[#121212]" : "w-[190px] bg-transparent"
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Cerrar ventana"
              title="Cerrar"
              onClick={() => void windowAction("close")}
              className="size-3 cursor-pointer rounded-full border-0 bg-[#FF5F57] p-0 transition hover:brightness-110 active:scale-90"
            >
            </button>
            <button
              type="button"
              aria-label="Minimizar"
              title="Minimizar"
              onClick={() => void windowAction("minimize")}
              className="size-3 cursor-pointer rounded-full border-0 bg-[#FFBD2E] p-0 transition hover:brightness-110 active:scale-90"
            >
            </button>
            <button
              type="button"
              aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
              title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
              onClick={() =>
                void windowAction("fullscreen").then((state) => {
                  if (state !== null) setIsFullscreen(state);
                })
              }
              className="size-3 cursor-pointer rounded-full border-0 bg-[#28C840] p-0 transition hover:brightness-110 active:scale-90"
            >
            </button>
          </div>

          <div className="ml-1.5 flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setPanelOpen((o) => !o)}
              title={panelOpen ? "Cerrar sidebar" : "Expandir sidebar"}
              aria-label={panelOpen ? "Cerrar sidebar" : "Expandir sidebar"}
              aria-expanded={panelOpen}
              className="flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[#FFFFFF]/55 transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF]"
            >
              <SidebarToggleIcon open={panelOpen} />
            </button>
            <button
              type="button"
              onClick={() => gotoHist(navHist.idx - 1)}
              disabled={navHist.idx <= 0}
              title="Atrás"
              aria-label="Atrás"
              className="flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[#FFFFFF]/55 transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#FFFFFF]/55"
            >
              <Icon icon="majesticons:arrow-left-line" className="size-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => gotoHist(navHist.idx + 1)}
              disabled={navHist.idx >= navHist.stack.length - 1}
              title="Adelante"
              aria-label="Adelante"
              className="flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[#FFFFFF]/55 transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#FFFFFF]/55"
            >
              <Icon icon="majesticons:arrow-right-line" className="size-[18px]" />
            </button>
          </div>
        </div>

        <div
          className="flex min-w-0 flex-1 items-center gap-2.5 border-b border-l border-white/[0.07] px-5"
        >
          <Icon icon={viewMeta.icon} className="size-[18px] shrink-0 text-[#FF6200]" />
          <span className="truncate text-[13px] font-medium text-[#FFFFFF]/90">
            {viewMeta.label}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside
          aria-hidden={!panelOpen}
          inert={!panelOpen}
          className={`sidebar-shell flex shrink-0 flex-col overflow-hidden border-r bg-[#121212] ${
            panelOpen ? "w-[280px] border-white/[0.07]" : "w-0 border-r-0 border-transparent"
          }`}
        >
          <div
            className={`flex min-h-0 w-[280px] flex-1 flex-col overflow-hidden transition-[opacity,transform] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              panelOpen ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0"
            }`}
          >
            <div className="flex items-center justify-between px-5 pb-3 pt-3">
              <span className="flex items-center gap-1.5 text-[18px] font-semibold leading-none tracking-[-0.02em] text-[#FFFFFF]">
                Prompty
                <Icon icon="majesticons:chevron-down-line" className="size-4 text-[#FFFFFF]/40" />
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((o) => !o);
                    if (searchOpen) setSearch("");
                  }}
                  title="Buscar"
                  aria-label="Buscar"
                  aria-expanded={searchOpen}
                  className={`flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF] ${
                    searchOpen ? "text-[#FF6200]" : "text-[#FFFFFF]/55"
                  }`}
                >
                  <Icon icon="majesticons:search-line" className="size-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => setBellOpen((o) => !o)}
                  title="Novedades"
                  aria-label="Novedades"
                  aria-expanded={bellOpen}
                  className={`relative flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF] ${
                    bellOpen ? "text-[#FF6200]" : "text-[#FFFFFF]/55"
                  }`}
                >
                  <Icon icon="majesticons:bell-line" className="size-[18px]" />
                  {draftsCount > 0 && (
                    <span className="absolute right-1 top-1 size-1.5 rounded-full bg-[#FF6200]" />
                  )}
                </button>
              </div>
            </div>

            {bellOpen && (
              <div className="mx-5 mb-3 rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[10px] text-[#FFFFFF]/55">
                {draftsCount > 0
                  ? `Tenés ${draftsCount} borrador${draftsCount === 1 ? "" : "es"} sin publicar.`
                  : "Todo al día."}
              </div>
            )}

            {(searchOpen || search) && (
              <div className="px-5 pb-3">
                <div className="flex h-8 items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 transition-colors focus-within:border-[#FF6200]/50">
                  <input
                    type="text"
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar..."
                    className="w-full bg-transparent text-[11px] text-[#FFFFFF] placeholder-[#FFFFFF]/25 focus:outline-none select-text"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Limpiar búsqueda"
                      className="cursor-pointer border-0 bg-transparent text-xs text-[#FFFFFF]/30 hover:text-[#FFFFFF]"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-2.5 pb-5">
              <nav className="flex flex-col gap-0.5" aria-label="Secciones">
                <SideRow
                  icon="majesticons:edit-pen-2-line"
                  label="Nuevo prompt"
                  onClick={() => createPrompt()}
                />
                {NAV_ITEMS.map((item) => (
                  <SideRow
                    key={item.id}
                    icon={item.icon}
                    label={item.label}
                    active={activeSection === item.id}
                    onClick={() => handleSectionChange(item.id)}
                  />
                ))}
                <SideRow
                  icon="majesticons:settings-cog-line"
                  label="Ajustes"
                  active={activeSection === "ajustes"}
                  onClick={() => handleSectionChange("ajustes")}
                />
              </nav>

              <div className="mt-7">
                <p className="px-3 pb-1.5 text-[12px] text-[#FFFFFF]/35">Carpetas</p>
                <div className="flex flex-col gap-0.5">
                  <SideRow
                    icon="majesticons:folder-line"
                    label="Todas"
                    active={activeSection === "carpetas" && selectedFolder === null}
                    iconClassName="text-[#FFFFFF]/45"
                    onClick={() => {
                      setActiveSection("carpetas");
                      setSelectedFolder(null);
                      setSelectedId(null);
                    }}
                  />
                  {folders.map((folder, idx) => (
                    <SideRow
                      key={folder}
                      icon="majesticons:folder-line"
                      label={folder}
                      active={activeSection === "carpetas" && selectedFolder === folder}
                      iconClassName={FOLDER_COLORS[idx % FOLDER_COLORS.length]}
                      onClick={() => {
                        setActiveSection("carpetas");
                        setSelectedId(null);
                        setSelectedFolder((cur) => (cur === folder ? null : folder));
                      }}
                      trailing={
                        <span className="text-[10px] tabular-nums text-[#FFFFFF]/30">
                          {prompts.filter((p) => p.folder === folder).length}
                        </span>
                      }
                    />
                  ))}

                  {newFolderOpen ? (
                    <input
                      type="text"
                      autoFocus
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addFolder();
                        if (e.key === "Escape") {
                          setNewFolderName("");
                          setNewFolderOpen(false);
                        }
                      }}
                      onBlur={() => {
                        if (!newFolderName.trim()) setNewFolderOpen(false);
                      }}
                      placeholder="Nombre de carpeta..."
                      className="mx-1 mt-1 h-8 rounded-lg border border-[#FF6200]/40 bg-white/[0.03] px-3 text-[12px] text-[#FFFFFF] placeholder-[#FFFFFF]/25 focus:outline-none select-text"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setNewFolderOpen(true)}
                      className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 text-left text-[14px] text-[#FFFFFF]/40 transition-colors hover:bg-white/[0.04] hover:text-[#FFFFFF]/75"
                    >
                      <Icon icon="majesticons:plus" className="size-[18px] shrink-0" />
                      <span>Nueva carpeta</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => setRecentsOpen((o) => !o)}
                  aria-expanded={recentsOpen}
                  className="flex w-full cursor-pointer items-center gap-1 border-0 bg-transparent px-3 pb-1.5 text-[12px] text-[#FFFFFF]/35 transition-colors hover:text-[#FFFFFF]/60"
                >
                  Recientes
                  <Icon
                    icon="majesticons:chevron-right-line"
                    className={`size-4 transition-transform ${recentsOpen ? "rotate-90" : ""}`}
                  />
                </button>

                {recentsOpen && (
                  <div className="flex flex-col gap-0.5">
                    {filteredPrompts.length === 0 ? (
                      <p className="px-3 py-4 text-[11px] text-[#FFFFFF]/25">
                        No hay prompts acá todavía
                      </p>
                    ) : (
                      filteredPrompts.map((item) => {
                        const isSelected = item.id === selectedId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className={`group flex w-full cursor-pointer flex-col gap-0.5 rounded-lg border-0 px-3 py-2 text-left transition-colors ${
                              isSelected ? "bg-white/[0.06]" : "bg-transparent hover:bg-white/[0.04]"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`size-1.5 shrink-0 rounded-full ${
                                  item.isDraft
                                    ? "bg-[#FF6200]"
                                    : isSelected
                                      ? "bg-white/70"
                                      : "bg-white/20"
                                }`}
                              />
                              <span
                                className={`truncate text-[12px] ${
                                  isSelected ? "text-[#FFFFFF]" : "text-[#FFFFFF]/80 group-hover:text-[#FFFFFF]"
                                }`}
                              >
                                {item.title || "Sin título"}
                              </span>
                            </span>
                            <span className="pl-3.5 text-[10px] text-[#FFFFFF]/30">
                              {formatRelative(item.updatedAt)}
                              {item.isDraft ? " · borrador" : ""}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Área principal */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0E0E0E]">
        {activeSection === "ajustes" ? (
          <PanelShell
            key="ajustes"
            toolbar={
              <>
                <ToolbarTitle icon="majesticons:settings-cog-line" label="Ajustes" />
                <span className="text-[11px] text-[#FFFFFF]/30">v{APP_VERSION}</span>
              </>
            }
            footer={
              <>
                <span>Todo se guarda localmente en tu equipo</span>
                <span>Prompty v{APP_VERSION}</span>
              </>
            }
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">
              <div>
                <h2 className="text-[28px] font-normal leading-tight tracking-[-0.01em] text-[#FFFFFF]">
                  Ajustes
                </h2>
                <p className="mt-2 text-[12px] text-[#FFFFFF]/35">
                  Configuración y datos de tu espacio de prompts.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] text-[#FFFFFF]/85">Datos locales</p>
                    <p className="mt-1 text-[11px] text-[#FFFFFF]/35">
                      {prompts.length} prompts · {folders.length} carpetas
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPrompts(INITIAL_PROMPTS);
                      setFolders(INITIAL_FOLDERS);
                      setWeeklyCopies(INITIAL_WEEKLY_COPIES);
                      setSelectedId(null);
                    }}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.10] bg-transparent px-3 text-[12px] text-[#FFFFFF]/60 transition-colors hover:border-red-400/40 hover:text-red-400"
                  >
                    <Icon icon="majesticons:delete-bin-line" className="size-3.5" />
                    Restaurar
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-6">
                  <div>
                    <p className="text-[22px] tabular-nums text-[#FFFFFF]/90">
                      {prompts.length}
                    </p>
                    <p className="mt-1 text-[11px] text-[#FFFFFF]/35">Prompts</p>
                  </div>
                  <div>
                    <p className="text-[22px] tabular-nums text-[#FFFFFF]/90">
                      {folders.length}
                    </p>
                    <p className="mt-1 text-[11px] text-[#FFFFFF]/35">Carpetas</p>
                  </div>
                  <div>
                    <p className="text-[22px] tabular-nums text-[#FFFFFF]/90">
                      {totalCopies}
                    </p>
                    <p className="mt-1 text-[11px] text-[#FFFFFF]/35">Copias totales</p>
                  </div>
                </div>

                <div className="mt-6 flex items-start gap-3 border-t border-white/[0.06] pt-6">
                  <Icon
                    icon="majesticons:sparkles-line"
                    className="mt-0.5 size-4 shrink-0 text-[#FF6200]"
                  />
                  <div>
                    <p className="text-[12px] text-[#FFFFFF]/75">Variables en prompts</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#FFFFFF]/35">
                      Escribí{" "}
                      <span className="text-[#FF6200]/80">{"{{variable}}"}</span> en el
                      cuerpo y completá su valor en el editor. Al pegar un prompt con{" "}
                      <span className="text-[#FFFFFF]/55">[TEMA]</span>,{" "}
                      <span className="text-[#FFFFFF]/55">&lt;tono&gt;</span> o{" "}
                      <span className="text-[#FFFFFF]/55">{"{tema}"}</span>, Prompty te
                      ofrece convertirlos automáticamente al formato de variables.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </PanelShell>
        ) : selectedPrompt ? (
          /* Editor: panel flotante estilo lienzo de código */
          <div key={selectedPrompt.id} className="flex min-h-0 flex-1 flex-col select-text anim-slide-up">
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0D0D0D]">
              {/* Toolbar */}
              <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-2">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    title="Volver"
                    aria-label="Volver"
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
                  >
                    <Icon icon="majesticons:arrow-left-line" className="size-[16px]" />
                  </button>

                  <div className="relative">
                    <select
                      value={selectedPrompt.folder}
                      onChange={(e) =>
                        updatePrompt(selectedPrompt.id, { folder: e.target.value })
                      }
                      aria-label="Carpeta"
                      className="h-8 cursor-pointer appearance-none rounded-lg border border-white/[0.10] bg-transparent pl-3 pr-8 text-[12px] text-[#FFFFFF]/85 transition-colors hover:border-white/[0.20] focus:border-[#FF6200]/60 focus:outline-none"
                    >
                      {(folders.includes(selectedPrompt.folder)
                        ? folders
                        : [selectedPrompt.folder, ...folders]
                      ).map((f) => (
                        <option key={f} value={f} className="bg-[#161616] text-[#FFFFFF]">
                          {f}
                        </option>
                      ))}
                    </select>
                    <Icon
                      icon="majesticons:chevron-down-line"
                      className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#FFFFFF]/40"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updatePrompt(selectedPrompt.id, { isDraft: !selectedPrompt.isDraft })
                    }
                    title="Cambiar estado"
                    className={`flex h-8 cursor-pointer items-center gap-2 rounded-lg border bg-transparent px-3 text-[12px] transition-colors ${
                      selectedPrompt.isDraft
                        ? "border-[#FF6200]/40 text-[#FF6200] hover:border-[#FF6200]/70"
                        : "border-white/[0.10] text-[#FFFFFF]/60 hover:border-white/[0.20] hover:text-[#FFFFFF]/90"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        selectedPrompt.isDraft ? "bg-[#FF6200]" : "bg-[#FFFFFF]/35"
                      }`}
                    />
                    {selectedPrompt.isDraft ? "Borrador" : "Guardado"}
                  </button>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={runDetection}
                    title="Detectar variables ([TEMA], <tono>, {tema}...)"
                    aria-label="Detectar variables en el texto"
                    className={BTN_ICON}
                  >
                    <Icon icon="majesticons:sparkles-line" className="size-[16px]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleEditorCopy()}
                    title={
                      selectedVariables.length > 0 && selectedMissing.length > 0
                        ? "Completá las variables para copiar"
                        : "Copiar prompt con variables aplicadas"
                    }
                    className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border bg-transparent px-3 text-[12px] font-medium transition-colors ${
                      copiedId === selectedPrompt.id
                        ? "border-white/[0.20] text-[#FFFFFF]"
                        : "border-[#FF6200]/40 text-[#FF6200] hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.06]"
                    }`}
                  >
                    <Icon
                      icon={
                        copiedId === selectedPrompt.id
                          ? "majesticons:check"
                          : "majesticons:clipboard-copy"
                      }
                      className="size-3.5"
                    />
                    {copiedId === selectedPrompt.id ? "Copiado" : "Copiar"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPanelOpen((o) => !o)}
                    title={panelOpen ? "Modo enfoque" : "Mostrar sidebar"}
                    aria-label={panelOpen ? "Modo enfoque" : "Mostrar sidebar"}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
                  >
                    <Icon
                      icon={panelOpen ? "majesticons:menu-expand-left-line" : "majesticons:menu-expand-right-line"}
                      className="size-[16px]"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => deletePrompt(selectedPrompt.id)}
                    title="Eliminar"
                    aria-label="Eliminar prompt"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/45 transition-colors hover:border-red-400/40 hover:text-red-400"
                  >
                    <Icon icon="majesticons:delete-bin" className="size-[16px]" />
                  </button>
                </div>
              </div>

              {/* Lienzo */}
              <div className="flex-1 overflow-y-auto px-8 pb-10 pt-6">
                <div className="mx-auto flex w-full max-w-3xl flex-col">
                  <input
                    type="text"
                    value={selectedPrompt.title}
                    onChange={(e) =>
                      updatePrompt(selectedPrompt.id, { title: e.target.value })
                    }
                    placeholder="Título..."
                    autoFocus
                    className="w-full border-0 bg-transparent p-0 text-[28px] font-normal leading-tight tracking-[-0.01em] text-[#FFFFFF] caret-[#FF6200] placeholder-[#FFFFFF]/20 focus:outline-none selection:bg-[#FF6200]/30"
                  />

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px]">
                    {selectedPrompt.tags.map((tag) => (
                      <span
                        key={tag}
                        className="group inline-flex items-center gap-1 text-[#FFFFFF]/55"
                      >
                        <span className="text-[#FF6200]/70">#</span>
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(selectedPrompt, tag)}
                          aria-label={`Quitar etiqueta ${tag}`}
                          className="cursor-pointer border-0 bg-transparent p-0 leading-none text-[#FFFFFF]/25 opacity-0 transition group-hover:opacity-100 hover:text-[#FF6200]"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addTag(selectedPrompt);
                        }
                      }}
                      placeholder="+ etiqueta"
                      className="w-24 border-0 bg-transparent text-[12px] text-[#FFFFFF]/70 caret-[#FF6200] placeholder-[#FFFFFF]/25 focus:outline-none"
                    />
                  </div>

                  {/* Cuerpo con números de línea (incluye filas por wrap) */}
                  <div className="mt-6 flex items-start gap-5">
                    <div
                      aria-hidden="true"
                      className="w-6 shrink-0 select-none text-right text-[12px] tabular-nums text-[#FFFFFF]/20"
                    >
                      {Array.from({ length: gutter.rows }, (_, i) => (
                        <div
                          key={i}
                          style={{
                            height: gutter.lineHeight,
                            lineHeight: `${gutter.lineHeight}px`,
                          }}
                        >
                          {i + 1}
                        </div>
                      ))}
                    </div>

                    <div className="relative min-w-0 flex-1">
                      {/* Espejo invisible para medir filas visuales */}
                      <div
                        ref={gutterMirrorRef}
                        aria-hidden="true"
                        className="pointer-events-none invisible absolute inset-x-0 top-0 select-none whitespace-pre-wrap break-words text-[13.5px] leading-[2]"
                      >
                        {mirrorLines.map((line, i) => (
                          <div key={i}>{line === "" ? "\u200b" : line}</div>
                        ))}
                      </div>

                      {previewActive ? (
                        <div
                          aria-label="Vista previa del prompt"
                          className="min-h-[300px] min-w-0 flex-1 select-text"
                        >
                          <TemplatePreview
                            body={selectedPrompt.body}
                            values={selectedPrompt.variableValues}
                            className="text-[13.5px] leading-[2] text-[#FFFFFF]/85"
                          />
                        </div>
                      ) : (
                        <textarea
                          value={selectedPrompt.body}
                          onChange={(e) =>
                            updatePrompt(selectedPrompt.id, { body: e.target.value })
                          }
                          onPaste={handleBodyPaste}
                          placeholder="Escribí o pegá tu prompt acá... Usá {{variable}} para crear variables editables."
                          spellCheck={false}
                          wrap="soft"
                          style={{
                            height: Math.max(300, gutter.rows * gutter.lineHeight),
                          }}
                          className="block min-h-[300px] w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-[13.5px] leading-[2] text-[#FFFFFF]/85 caret-[#FF6200] placeholder-[#FFFFFF]/20 focus:outline-none selection:bg-[#FF6200]/30"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {selectedVariables.length > 0 && (
                <VariablesBar
                  variables={selectedVariables}
                  values={selectedPrompt.variableValues}
                  activeName={activeVariableName}
                  focusTick={varFocusTick}
                  preview={previewMode}
                  copied={copiedId === selectedPrompt.id}
                  onChange={(name, value) =>
                    setVariableValue(selectedPrompt, name, value)
                  }
                  onActivate={activateVariable}
                  onCopy={() => void handleEditorCopy()}
                  onCopyTemplate={() => void copyTemplate(selectedPrompt)}
                  onTogglePreview={setPreviewMode}
                />
              )}

              {/* Pie */}
              <div className="flex items-center justify-between border-t border-white/[0.06] px-8 py-3 text-[11px] text-[#FFFFFF]/30">
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 tabular-nums">
                  <span>
                    {selectedPrompt.body.trim()
                      ? selectedPrompt.body.trim().split(/\s+/).length
                      : 0}{" "}
                    palabras · {selectedPrompt.body.length} caracteres
                  </span>
                  {selectedVariables.length > 0 && (
                    <span
                      className={
                        selectedMissing.length > 0
                          ? "text-[#FF6200]/75"
                          : "text-[#4ADE80]/65"
                      }
                    >
                      · {selectedVariables.length} variable
                      {selectedVariables.length === 1 ? "" : "s"}
                      {selectedMissing.length > 0
                        ? ` · ${selectedMissing.length} sin completar`
                        : " · completas"}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-[#FF6200]/70" />
                  Auto-guardado · {formatRelative(selectedPrompt.updatedAt)}
                </span>
              </div>
            </section>
          </div>
        ) : activeSection === "carpetas" ? (
          <PanelShell
            key="carpetas"
            toolbar={
              <>
                <ToolbarTitle
                  icon="majesticons:folder-line"
                  label="Carpetas"
                  badge={folders.length}
                />
                <button
                  type="button"
                  onClick={() => setViewFolderOpen(true)}
                  className={BTN_ACCENT}
                >
                  <Icon icon="majesticons:plus" className="size-4" />
                  Nueva carpeta
                </button>
              </>
            }
            footer={
              <>
                <span>
                  {folders.length} carpetas · {prompts.length} prompts
                </span>
                <span>{selectedFolder ?? "Todas las carpetas"}</span>
              </>
            }
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {folders.map((folder, idx) => {
                  const count = prompts.filter((p) => p.folder === folder).length;
                  const isActive = selectedFolder === folder;
                  return (
                    <button
                      key={folder}
                      type="button"
                      onClick={() => {
                        setSelectedFolder((cur) => (cur === folder ? null : folder));
                        setSelectedId(null);
                      }}
                      className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                        isActive
                          ? "border-[#FF6200]/40 bg-[#FF6200]/[0.06]"
                          : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16]"
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] ${
                          FOLDER_COLORS[idx % FOLDER_COLORS.length]
                        }`}
                      >
                        <Icon icon="majesticons:folder-line" className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-[#FFFFFF]/90">
                          {folder}
                        </span>
                        <span className="block text-[11px] text-[#FFFFFF]/35">
                          {count} prompt{count === 1 ? "" : "s"}
                        </span>
                      </span>
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-md border border-white/[0.10] px-1.5 text-[11px] tabular-nums text-[#FFFFFF]/45">
                        {count}
                      </span>
                    </button>
                  );
                })}

                {viewFolderOpen ? (
                  <input
                    type="text"
                    autoFocus
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addFolder();
                      if (e.key === "Escape") {
                        setNewFolderName("");
                        setViewFolderOpen(false);
                      }
                    }}
                    onBlur={() => {
                      if (!newFolderName.trim()) setViewFolderOpen(false);
                    }}
                    placeholder="Nombre de carpeta..."
                    className="min-h-[70px] rounded-2xl border border-[#FF6200]/40 bg-white/[0.03] px-4 text-[13px] text-[#FFFFFF] placeholder-[#FFFFFF]/25 focus:outline-none select-text"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setViewFolderOpen(true)}
                    className="flex min-h-[70px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-white/[0.12] bg-transparent text-[13px] text-[#FFFFFF]/40 transition-colors hover:border-white/[0.25] hover:text-[#FFFFFF]/75"
                  >
                    <Icon icon="majesticons:plus" className="size-4" />
                    Nueva carpeta
                  </button>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[12px] text-[#FFFFFF]/35">
                    {selectedFolder ? `Prompts en ${selectedFolder}` : "Todos los prompts"}
                  </p>
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-md border border-white/[0.10] px-1.5 text-[11px] tabular-nums text-[#FFFFFF]/45">
                    {filteredPrompts.length}
                  </span>
                </div>

                {filteredPrompts.length === 0 ? (
                  <p className="rounded-2xl border border-white/[0.06] px-6 py-10 text-center text-[12px] text-[#FFFFFF]/30">
                    No hay prompts en esta carpeta todavía.
                  </p>
                ) : (
                  <div className="flex flex-col">
                    {filteredPrompts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className="group flex w-full cursor-pointer items-center gap-3 border-0 border-b border-white/[0.05] bg-transparent px-1 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
                      >
                        <span
                          className={`size-1.5 shrink-0 rounded-full ${
                            item.isDraft ? "bg-[#FF6200]" : "bg-white/20"
                          }`}
                        />
                        <span className="min-w-0 flex-1 truncate text-[14px] text-[#FFFFFF]/85 group-hover:text-[#FFFFFF]">
                          {item.title || "Sin título"}
                        </span>
                        <span className="hidden shrink-0 text-[11px] text-[#FFFFFF]/30 sm:block">
                          {formatRelative(item.updatedAt)}
                        </span>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-[#FFFFFF]/40 opacity-0 transition group-hover:opacity-100">
                          <Icon icon="majesticons:arrow-right-line" className="size-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </PanelShell>
        ) : activeSection === "borrador" ? (
          <PanelShell
            key="borrador"
            toolbar={
              <>
                <ToolbarTitle
                  icon="majesticons:paper-fold-line"
                  label="Borradores"
                  badge={filteredPrompts.length}
                />
                <button
                  type="button"
                  onClick={() => createPrompt(true)}
                  className={BTN_ACCENT}
                >
                  <Icon icon="majesticons:plus" className="size-4" />
                  Nuevo borrador
                </button>
              </>
            }
            footer={
              <>
                <span>
                  {filteredPrompts.length} borrador{filteredPrompts.length === 1 ? "" : "es"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-[#FF6200]/70" />
                  Auto-guardado local
                </span>
              </>
            }
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
              {filteredPrompts.length === 0 ? (
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-white/[0.10] px-6 py-16 text-center">
                  <span className="flex size-11 items-center justify-center rounded-xl border border-white/[0.08] text-[#FFFFFF]/40">
                    <Icon icon="majesticons:paper-fold-line" className="size-5" />
                  </span>
                  <div>
                    <p className="text-[15px] text-[#FFFFFF]/80">No hay borradores</p>
                    <p className="mt-1 text-[12px] text-[#FFFFFF]/35">
                      Los prompts sin terminar aparecen acá.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => createPrompt(true)}
                    className={BTN_ACCENT}
                  >
                    <Icon icon="majesticons:plus" className="size-4" />
                    Nuevo borrador
                  </button>
                </div>
              ) : (
                <div className="flex flex-col">
                  {filteredPrompts.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-center gap-3 border-b border-white/[0.05] py-4"
                    >
                      <span className="size-1.5 shrink-0 rounded-full bg-[#FF6200]" />
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left"
                      >
                        <span className="block truncate text-[15px] text-[#FFFFFF]/90 transition-colors group-hover:text-[#FFFFFF]">
                          {item.title || "Sin título"}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#FFFFFF]/35">
                          {item.folder} · {formatRelative(item.updatedAt)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleListCopy(item)}
                        title="Copiar"
                        aria-label={`Copiar ${item.title || "prompt"}`}
                        className={BTN_ICON}
                      >
                        <Icon
                          icon={
                            copiedId === item.id
                              ? "majesticons:check"
                              : "majesticons:clipboard-copy"
                          }
                          className="size-4"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        title="Abrir"
                        aria-label="Abrir"
                        className={BTN_ICON}
                      >
                        <Icon icon="majesticons:arrow-right-line" className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </PanelShell>
        ) : (
          <PanelShell
            key="inicio"
            toolbar={
              <>
                <ToolbarTitle icon="majesticons:home-line" label="Inicio" />
                <button
                  type="button"
                  onClick={() => createPrompt()}
                  className={BTN_ACCENT}
                >
                  <Icon icon="majesticons:plus" className="size-4" />
                  Nuevo prompt
                </button>
              </>
            }
            footer={
              <>
                <span>
                  {prompts.length} prompts · {folders.length} carpetas
                </span>
                <span className="tabular-nums">
                  {totalCopies} copias esta semana
                </span>
              </>
            }
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
              <div>
                <h2 className="text-[28px] font-normal leading-tight tracking-[-0.01em] text-[#FFFFFF]">
                  {greeting}
                </h2>
                <p className="mt-2 text-[12px] capitalize text-[#FFFFFF]/35">
                  {new Date().toLocaleDateString("es-AR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex min-h-[165px] flex-col justify-between gap-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 anim-slide-up anim-delay-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#FFFFFF]/45">Prompts</span>
                    <span className="text-[10px] text-[#FF6200]/80">
                      {draftsCount} borrador{draftsCount === 1 ? "" : "es"}
                    </span>
                  </div>
                  <DotNumber value={prompts.length} dotSize={6} gap={3} />
                </div>

                <div className="flex min-h-[165px] flex-col justify-between gap-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 anim-slide-up anim-delay-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#FFFFFF]/45">Carpetas</span>
                    <button
                      type="button"
                      onClick={() => handleSectionChange("carpetas")}
                      className="cursor-pointer border-0 bg-transparent text-[10px] text-[#FFFFFF]/35 transition hover:text-[#FF6200]"
                    >
                      Ver →
                    </button>
                  </div>
                  <DotFolderBars items={folderCounts} maxCols={11} />
                </div>

                <div className="flex flex-col gap-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 md:col-span-2 anim-slide-up anim-delay-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[12px] text-[#FFFFFF]/45">
                      Copias esta semana
                    </span>
                    <DotNumber value={totalCopies} dotSize={4} gap={2} accentLast />
                  </div>
                  <DotWeeklyChart
                    data={WEEK_LABELS.map((label, idx) => ({
                      label,
                      count: weeklyCopies[idx] ?? 0,
                    }))}
                    maxRows={6}
                    dotSize={6}
                    gap={4}
                  />
                </div>
              </div>
            </div>
          </PanelShell>
        )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="anim-slide-up pointer-events-none fixed bottom-28 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-lg border border-white/[0.12] bg-[#1A1A1A] px-4 py-2 text-[12px] text-[#FFFFFF]/85 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.9)]"
        >
          <span className="size-1.5 shrink-0 rounded-full bg-[#FF6200]" />
          {toast}
        </div>
      )}

      {detectDialog && (
        <ConvertVariablesDialog
          detection={detectDialog.detection}
          onCancel={cancelDetection}
          onConfirm={confirmDetection}
        />
      )}
    </div>
  );
}

export default App;
