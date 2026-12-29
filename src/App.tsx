import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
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
import { ConfirmDialog } from "./components/ConfirmDialog";
import { RenameFolderDialog } from "./components/RenameFolderDialog";
import { BackupImportDialog } from "./components/BackupImportDialog";
import {
  BTN_ACCENT,
  BTN_ICON,
  FOLDER_COLORS,
  GREETINGS,
  NAV_ITEMS,
  WEEK_LABELS,
} from "./lib/constants";
import {
  PanelShell,
  ResizeHandles,
  SideRow,
  SidebarToggleIcon,
  ToolbarTitle,
} from "./components/ui";
import {
  detectPlaceholders,
  extractVariables,
  missingVariables as findMissingVariables,
  pruneVariableValues,
  renderPrompt,
  type DetectionResult,
} from "./lib/variables";
import { loadJson, saveJson, sanitizeFolders, sanitizePrompts } from "./lib/storage";
import {
  emptyWeekly,
  ensureCurrentWeek,
  incrementWeekly,
  normalizeWeekly,
  weeklyTotal,
} from "./lib/weekly";
import {
  DEFAULT_FOLDER,
  addFolderToList,
  deleteFolder,
  ensureDefaultFolder,
  folderCounts as countFolderPrompts,
  renameFolder,
} from "./lib/folders";
import { serializeBackup, type BackupData } from "./lib/backup";
import {
  initialHistory,
  moveHistory,
  pushHistory,
  sameSnapshot,
  type NavHistory,
  type NavSnapshot,
} from "./lib/navHistory";
import { formatRelative, longDateLabel } from "./lib/format";
import { newId, normalizeSearch } from "./lib/text";
import { dateKey } from "./lib/weekly";
import {
  inTauri,
  startWindowDrag,
  toggleWindowMaximize,
  windowAction,
} from "./lib/window";
import { useNow } from "./hooks/useNow";
import type { PromptItem, Section, WeeklyCopies } from "./lib/types";
import "./App.css";

const APP_VERSION = __APP_VERSION__;

type ConfirmAction =
  | { type: "restore" }
  | { type: "delete-prompt"; id: string; title: string }
  | { type: "delete-folder"; name: string; count: number };

function loadInitialData(): { prompts: PromptItem[]; folders: string[]; weekly: WeeklyCopies } {
  const prompts = loadJson<PromptItem[]>("prompty_prompts_v3", [], sanitizePrompts);
  const rawFolders = loadJson<string[]>("prompty_folders_v3", [], sanitizeFolders);
  const folders = ensureDefaultFolder(rawFolders, prompts);
  const weekly = ensureCurrentWeek(
    normalizeWeekly(loadJson<unknown>("prompty_copies_v3", null)),
    new Date(),
  );
  return { prompts, folders, weekly };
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
  const [navHist, setNavHist] = useState<NavHistory>(() =>
    initialHistory({ section: "inicio", selectedId: null, folder: null }),
  );
  const pendingSnapRef = useRef<NavSnapshot | null>(null);
  const now = useNow();

  const [initialData] = useState(loadInitialData);
  const [prompts, setPrompts] = useState<PromptItem[]>(initialData.prompts);
  const [folders, setFolders] = useState<string[]>(initialData.folders);
  const [weeklyCopies, setWeeklyCopies] = useState<WeeklyCopies>(initialData.weekly);
  const [storageError, setStorageError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const pendingSaveRef = useRef<{
    prompts: PromptItem[];
    folders: string[];
    weekly: WeeklyCopies;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [folderDialog, setFolderDialog] = useState<{ mode: "rename" | "delete"; name: string } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [storageWarningDismissed, setStorageWarningDismissed] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  // Persistencia con debounce + flush al cerrar la ventana; avisa si falla la cuota.
  useEffect(() => {
    pendingSaveRef.current = { prompts, folders, weekly: weeklyCopies };
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const data = pendingSaveRef.current;
      if (!data) return;
      let error: string | null = null;
      const results = [
        saveJson("prompty_prompts_v3", data.prompts),
        saveJson("prompty_folders_v3", data.folders),
        saveJson("prompty_copies_v3", data.weekly),
      ];
      for (const res of results) {
        if (!res.ok && !error) error = res.error;
      }
      setStorageError(error);
      if (error) setStorageWarningDismissed(false);
    }, 250);
  }, [prompts, folders, weeklyCopies]);

  useEffect(() => {
    const flush = () => {
      const data = pendingSaveRef.current;
      if (!data) return;
      saveJson("prompty_prompts_v3", data.prompts);
      saveJson("prompty_folders_v3", data.folders);
      saveJson("prompty_copies_v3", data.weekly);
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", flush);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Mantiene los datos de copias al día si la app queda abierta al cambiar la semana.
  useEffect(() => {
    setWeeklyCopies((prev) => {
      const next = ensureCurrentWeek(prev, new Date());
      return next === prev ? prev : next;
    });
  }, [now]);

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
    const q = normalizeSearch(search);
    return prompts
      .filter((p) => {
        if (activeSection === "borrador" && !p.isDraft) return false;
        if (activeSection === "carpetas" && selectedFolder && p.folder !== selectedFolder) {
          return false;
        }
        if (!q) return true;
        return (
          normalizeSearch(p.title).includes(q) ||
          normalizeSearch(p.body).includes(q) ||
          normalizeSearch(p.folder).includes(q) ||
          p.tags.some((t) => normalizeSearch(t).includes(q))
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [prompts, search, activeSection, selectedFolder]);

  const totalCopies = weeklyTotal(weeklyCopies);
  const draftsCount = prompts.filter((p) => p.isDraft).length;
  const folderCounts = useMemo(() => countFolderPrompts(folders, prompts), [folders, prompts]);
  const folderCountMap = useMemo(
    () => new Map(folderCounts.map((f) => [f.name, f.count] as const)),
    [folderCounts],
  );

  function createPrompt(asDraft = activeSection === "borrador") {
    const id = newId();
    const folder =
      selectedFolder && folders.includes(selectedFolder)
        ? selectedFolder
        : folders[0] ?? DEFAULT_FOLDER;
    const newItem: PromptItem = {
      id,
      title: "",
      body: "",
      folder,
      tags: [],
      isDraft: asDraft,
      updatedAt: Date.now(),
    };
    setPrompts((prev) => [newItem, ...prev]);
    setSelectedId(id);
    if (activeSection === "ajustes") setActiveSection("inicio");
  }
  const createPromptRef = useRef(createPrompt);
  createPromptRef.current = createPrompt;

  function updatePrompt(id: string, patch: Partial<PromptItem>) {
    setPrompts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next: PromptItem = { ...p, ...patch, updatedAt: Date.now() };
        if (patch.body !== undefined) {
          const pruned = pruneVariableValues(
            patch.body,
            patch.variableValues ?? p.variableValues,
          );
          if (pruned === undefined) delete next.variableValues;
          else next.variableValues = pruned;
        }
        return next;
      }),
    );
  }

  function deletePrompt(id: string) {
    setPrompts((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
    setConfirmAction(null);
    showToast("Prompt eliminado");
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
    const res = addFolderToList(folders, newFolderName);
    if (!res.ok) {
      if (newFolderName.trim()) showToast(res.error ?? "No se pudo crear la carpeta");
      return;
    }
    setFolders(res.folders);
    setSelectedFolder(res.name ?? null);
    setActiveSection("carpetas");
    setNewFolderName("");
    setNewFolderOpen(false);
    setViewFolderOpen(false);
  }

  function applyRenameFolder(oldName: string, rawNewName: string) {
    const res = renameFolder(folders, prompts, oldName, rawNewName);
    if (!res.ok) {
      showToast(res.error ?? "No se pudo renombrar la carpeta");
      return false;
    }
    setFolders(res.folders);
    setPrompts(res.prompts);
    if (selectedFolder === oldName) setSelectedFolder(res.name ?? rawNewName.trim());
    setFolderDialog(null);
    setRenameValue("");
    showToast("Carpeta renombrada");
    return true;
  }

  function applyDeleteFolder(name: string) {
    const res = deleteFolder(folders, prompts, name);
    if (!res.ok) {
      showToast(res.error ?? "No se pudo eliminar la carpeta");
      return;
    }
    setFolders(res.folders);
    setPrompts(res.prompts);
    if (selectedFolder === name) setSelectedFolder(null);
    setConfirmAction(null);
    setFolderDialog(null);
    showToast(`Carpeta «${name}» eliminada · sus prompts pasaron a ${DEFAULT_FOLDER}`);
  }

  function restoreAll() {
    setPrompts([]);
    setFolders([DEFAULT_FOLDER]);
    setWeeklyCopies(emptyWeekly(new Date()));
    setSelectedId(null);
    setSelectedFolder(null);
    setSearch("");
    setSearchOpen(false);
    setDetectDialog(null);
    setPreviewMode(false);
    setActiveVar(null);
    setImportOpen(false);
    setConfirmAction(null);
    setStorageError(null);
    showToast("Datos restaurados");
  }

  function handleExportBackup() {
    const json = serializeBackup({
      exportedAt: new Date().toISOString(),
      prompts,
      folders,
      weeklyCopies,
    });
    if (inTauri()) {
      void writeToClipboard(json).then((ok) =>
        showToast(
          ok
            ? "Backup copiado al portapapeles"
            : "No se pudo copiar el backup",
        ),
      );
      return;
    }
    try {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `prompty-backup-${dateKey(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Backup exportado");
    } catch {
      void writeToClipboard(json).then((ok) =>
        showToast(ok ? "Backup copiado al portapapeles" : "No se pudo exportar el backup"),
      );
    }
  }

  function handleImportBackup(data: BackupData) {
    setPrompts(data.prompts);
    setFolders(ensureDefaultFolder(data.folders, data.prompts));
    setWeeklyCopies(ensureCurrentWeek(data.weeklyCopies, new Date()));
    setSelectedId(null);
    setSelectedFolder(null);
    setSearch("");
    setDetectDialog(null);
    setImportOpen(false);
    showToast(`Backup importado: ${data.prompts.length} prompt${data.prompts.length === 1 ? "" : "s"} y ${data.folders.length} carpeta${data.folders.length === 1 ? "" : "s"}`);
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

  type CopyResult = "copied" | "missing" | "empty" | "error";

  async function copyPrompt(item: PromptItem): Promise<CopyResult> {
    if (!item.body.trim()) return "empty";
    if (findMissingVariables(item.body, item.variableValues).length > 0) return "missing";

    const ok = await writeToClipboard(renderPrompt(item.body, item.variableValues));
    if (!ok) return "error";
    const stamp = new Date();
    setWeeklyCopies((prev) => incrementWeekly(ensureCurrentWeek(prev, stamp), stamp));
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
    if (result === "error") {
      showToast("No se pudo copiar al portapapeles");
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
      return;
    }
    if (result === "error") {
      showToast("No se pudo copiar al portapapeles");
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
    const next: NavSnapshot = { section: activeSection, selectedId, folder: selectedFolder };
    const pending = pendingSnapRef.current;
    if (pending) {
      if (sameSnapshot(pending, next)) {
        pendingSnapRef.current = null;
        return;
      }
      pendingSnapRef.current = null;
    }
    setNavHist((h) => pushHistory(h, next));
  }, [activeSection, selectedId, selectedFolder]);

  function gotoHist(target: number) {
    const moved = moveHistory(navHist, target);
    if (!moved) return;
    pendingSnapRef.current = moved.snapshot;
    setNavHist(moved.history);
    setActiveSection(moved.snapshot.section);
    setSelectedId(moved.snapshot.selectedId);
    setSelectedFolder(moved.snapshot.folder);
  }

  // Atajos globales: Ctrl/Cmd+K busca, Ctrl/Cmd+N nuevo prompt, Escape cierra búsqueda.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "k") {
        e.preventDefault();
        setPanelOpen(true);
        setSearchOpen(true);
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
        return;
      }
      if (mod && key === "n") {
        const target = e.target as HTMLElement | null;
        const typing =
          !!target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable);
        if (typing || detectDialog || confirmAction || folderDialog || importOpen) return;
        e.preventDefault();
        createPromptRef.current();
        return;
      }
      if (e.key === "Escape" && !detectDialog && !confirmAction && !folderDialog && !importOpen) {
        if (searchOpen || search) {
          setSearch("");
          setSearchOpen(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, search, detectDialog, confirmAction, folderDialog, importOpen]);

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
              className="relative size-3 cursor-pointer rounded-full border-0 bg-[#FF5F57] p-0 transition after:absolute after:-inset-2 after:content-[''] hover:brightness-110 active:scale-90"
            >
            </button>
            <button
              type="button"
              aria-label="Minimizar"
              title="Minimizar"
              onClick={() => void windowAction("minimize")}
              className="relative size-3 cursor-pointer rounded-full border-0 bg-[#FFBD2E] p-0 transition after:absolute after:-inset-2 after:content-[''] hover:brightness-110 active:scale-90"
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
              className="relative size-3 cursor-pointer rounded-full border-0 bg-[#28C840] p-0 transition after:absolute after:-inset-2 after:content-[''] hover:brightness-110 active:scale-90"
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
              <span className="flex items-center gap-1.5 text-[18px] font-bold leading-none tracking-[-0.02em] text-[#FFFFFF]">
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
                    ref={searchInputRef}
                    type="text"
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Buscar prompts"
                    placeholder="Buscar..."
                    className="w-full bg-transparent text-[11px] text-[#FFFFFF] placeholder-[#FFFFFF]/40 focus:outline-none select-text"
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
                        <span className="text-[10px] tabular-nums text-[#FFFFFF]/40">
                          {folderCountMap.get(folder) ?? 0}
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
                              {formatRelative(item.updatedAt, now)}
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
                <span className="text-[11px] text-[#FFFFFF]/40">v{APP_VERSION}</span>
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
                <p className="mt-2 text-[12px] text-[#FFFFFF]/40">
                  Configuración y datos de tu espacio de prompts.
                </p>
              </div>

              {storageError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border border-red-400/35 bg-red-400/[0.07] px-5 py-4 text-[12px] leading-relaxed text-red-200"
                >
                  <Icon icon="majesticons:alert-circle-line" className="mt-0.5 size-4 shrink-0 text-red-300" />
                  <div>
                    <p className="font-medium text-red-200">No se pudo guardar en el almacenamiento local</p>
                    <p className="mt-1 text-red-200/70">
                      Es posible que el espacio esté lleno. Exportá una copia de seguridad para no perder
                      tus datos. Detalle: {storageError}
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] text-[#FFFFFF]/85">Datos locales</p>
                    <p className="mt-1 text-[11px] text-[#FFFFFF]/40">
                      {prompts.length} prompts · {folders.length} carpetas
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: "restore" })}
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

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[13px] text-[#FFFFFF]/85">Copia de seguridad</p>
                    <p className="mt-1 max-w-md text-[11px] leading-relaxed text-[#FFFFFF]/40">
                      Exportá tus prompts, carpetas y estadísticas a un archivo JSON, o importalos en
                      otro equipo. Importar reemplaza los datos actuales.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button type="button" onClick={handleExportBackup} className={BTN_ACCENT}>
                      <Icon icon="majesticons:download-line" className="size-4" />
                      Exportar
                    </button>
                    <button type="button" onClick={() => setImportOpen(true)} className={BTN_ICON + " w-auto gap-1.5 px-3 text-[12px]"}>
                      <Icon icon="majesticons:upload-line" className="size-4" />
                      Importar
                    </button>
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
                    onClick={() =>
                      setConfirmAction({
                        type: "delete-prompt",
                        id: selectedPrompt.id,
                        title: selectedPrompt.title || "Sin título",
                      })
                    }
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
                          className="cursor-pointer border-0 bg-transparent p-0 leading-none text-[#FFFFFF]/45 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 hover:text-[#FF6200]"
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
                  const count = folderCountMap.get(folder) ?? 0;
                  const isActive = selectedFolder === folder;
                  const isDefault = folder.toLowerCase() === DEFAULT_FOLDER.toLowerCase();
                  return (
                    <div
                      key={folder}
                      className={`group flex items-center gap-2 rounded-2xl border p-2 pr-2.5 transition-colors ${
                        isActive
                          ? "border-[#FF6200]/40 bg-[#FF6200]/[0.06]"
                          : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFolder((cur) => (cur === folder ? null : folder));
                          setSelectedId(null);
                        }}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent p-2 text-left"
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
                          <span className="block text-[11px] text-[#FFFFFF]/40">
                            {count} prompt{count === 1 ? "" : "s"}
                          </span>
                        </span>
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-md border border-white/[0.10] px-1.5 text-[11px] tabular-nums text-[#FFFFFF]/45">
                          {count}
                        </span>
                      </button>
                      {!isDefault && (
                        <span className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setRenameValue(folder);
                              setFolderDialog({ mode: "rename", name: folder });
                            }}
                            title={`Renombrar ${folder}`}
                            aria-label={`Renombrar carpeta ${folder}`}
                            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-[#FFFFFF]/40 transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF]"
                          >
                            <Icon icon="majesticons:edit-pen-2-line" className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFolderDialog({ mode: "delete", name: folder })
                            }
                            title={`Eliminar ${folder}`}
                            aria-label={`Eliminar carpeta ${folder}`}
                            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-[#FFFFFF]/40 transition-colors hover:bg-red-400/[0.08] hover:text-red-400"
                          >
                            <Icon icon="majesticons:delete-bin-line" className="size-4" />
                          </button>
                        </span>
                      )}
                    </div>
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
                          {formatRelative(item.updatedAt, now)}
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
                          {item.folder} · {formatRelative(item.updatedAt, now)}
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
                <p className="mt-2 text-[12px] text-[#FFFFFF]/40">
                  {longDateLabel(new Date(now))}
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
                      count: weeklyCopies.days[idx] ?? 0,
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

      {storageError && !storageWarningDismissed && (
        <div
          role="alert"
          className="anim-slide-up fixed left-1/2 top-14 z-[65] flex max-w-[min(92vw,620px)] -translate-x-1/2 items-start gap-3 rounded-xl border border-red-400/35 bg-[#1C1414] px-4 py-3 text-[12px] leading-relaxed text-red-200 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.9)]"
        >
          <Icon icon="majesticons:alert-circle-line" className="mt-0.5 size-4 shrink-0 text-red-300" />
          <span className="flex-1">
            No se pudo guardar en el almacenamiento local. Exportá tus datos desde Ajustes para no
            perderlos.
          </span>
          <button
            type="button"
            onClick={() => setStorageWarningDismissed(true)}
            aria-label="Cerrar aviso"
            className="-mr-1 cursor-pointer border-0 bg-transparent px-1 text-sm leading-none text-red-200/60 hover:text-red-200"
          >
            ×
          </button>
        </div>
      )}

      {detectDialog && (
        <ConvertVariablesDialog
          detection={detectDialog.detection}
          onCancel={cancelDetection}
          onConfirm={confirmDetection}
        />
      )}

      {confirmAction?.type === "restore" && (
        <ConfirmDialog
          title="¿Restaurar todos los datos?"
          message={`Se borrarán ${prompts.length} prompt${prompts.length === 1 ? "" : "s"}, ${folders.length} carpeta${folders.length === 1 ? "" : "s"} y las estadísticas de copias. Esta acción no se puede deshacer.`}
          confirmLabel="Restaurar todo"
          onConfirm={restoreAll}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {confirmAction?.type === "delete-prompt" && (
        <ConfirmDialog
          title={`¿Eliminar «${confirmAction.title}»?`}
          message="El prompt se eliminará de tu biblioteca. Esta acción no se puede deshacer."
          confirmLabel="Eliminar"
          onConfirm={() => deletePrompt(confirmAction.id)}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {confirmAction?.type === "delete-folder" && (
        <ConfirmDialog
          title={`¿Eliminar la carpeta «${confirmAction.name}»?`}
          message={`Sus ${folderCountMap.get(confirmAction.name) ?? 0} prompt${(folderCountMap.get(confirmAction.name) ?? 0) === 1 ? "" : "s"} se moverán a ${DEFAULT_FOLDER}. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar carpeta"
          onConfirm={() => applyDeleteFolder(confirmAction.name)}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {folderDialog?.mode === "rename" && (
        <RenameFolderDialog
          initialName={renameValue}
          onCancel={() => {
            setFolderDialog(null);
            setRenameValue("");
          }}
          onConfirm={(name) => applyRenameFolder(folderDialog.name, name)}
        />
      )}

      {folderDialog?.mode === "delete" && (
        <ConfirmDialog
          title={`¿Eliminar la carpeta «${folderDialog.name}»?`}
          message={`Sus ${folderCountMap.get(folderDialog.name) ?? 0} prompt${(folderCountMap.get(folderDialog.name) ?? 0) === 1 ? "" : "s"} se moverán a ${DEFAULT_FOLDER}. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar carpeta"
          onConfirm={() => applyDeleteFolder(folderDialog.name)}
          onCancel={() => setFolderDialog(null)}
        />
      )}

      {importOpen && (
        <BackupImportDialog
          onCancel={() => setImportOpen(false)}
          onImport={handleImportBackup}
        />
      )}
    </div>
  );
}

export default App;
