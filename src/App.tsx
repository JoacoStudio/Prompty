import { useEffect, useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import {
  DotFolderBars,
  DotNumber,
  DotWeeklyChart,
} from "./components/DotMatrix";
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
}

const WEEK_LABELS = ["L", "M", "M", "J", "V", "S", "D"];

const GREETINGS = [
  "Bienvenido, Joaco",
  "Buen día, Joaco",
  "Listo para crear, Joaco",
  "¿Qué construimos hoy, Joaco?",
  "Tu espacio de prompts, Joaco",
];

const NAV_ITEMS: { id: Exclude<Section, "ajustes">; label: string; icon: string }[] = [
  { id: "inicio", label: "Inicio", icon: "majesticons:home" },
  { id: "carpetas", label: "Carpetas", icon: "majesticons:folder" },
  { id: "borrador", label: "Borrador", icon: "majesticons:paper-fold" },
];

const INITIAL_FOLDERS = ["Desarrollo", "UI/UX", "Ideas"];

const INITIAL_PROMPTS: PromptItem[] = [
  {
    id: "1",
    title: "Arquitectura de app desktop",
    body: "Actuá como arquitecto senior. Necesito diseñar una aplicación desktop con Tauri v2, React, TypeScript y SQLite local. Detallá la estructura de carpetas, el modelo de datos mínimo y los primeros 3 pasos concretos.",
    folder: "Desarrollo",
    tags: ["tauri", "arquitectura"],
    isDraft: false,
    updatedAt: Date.now() - 86400_000,
  },
  {
    id: "2",
    title: "Revisar sistema de diseño",
    body: "Revisá esta interfaz dark mode con paleta #0E0E0E, #FFFFFF y acento #FF6200. Sugerí mejoras puntuales de jerarquía visual, contraste y espaciado sin agregar ruido innecesario.",
    folder: "UI/UX",
    tags: ["diseño", "ui"],
    isDraft: false,
    updatedAt: Date.now() - 3600_000 * 5,
  },
  {
    id: "3",
    title: "Refactorizar componente React",
    body: "Analizá este componente de React + TypeScript y simplificá la lógica de estado manteniendo exactamente el mismo comportamiento visual. Explicá brevemente qué cambiaste.",
    folder: "Desarrollo",
    tags: ["react", "refactor"],
    isDraft: true,
    updatedAt: Date.now() - 1800_000,
  },
];

const INITIAL_WEEKLY_COPIES = [2, 4, 1, 5, 3, 0, 2];

function formatRelative(ts: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d`;
}

function PromptyLogo() {
  return (
    <svg
      width="18"
      height="22"
      viewBox="0 0 24 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Prompty logo"
      className="shrink-0"
    >
      <line x1="4" y1="8.5" x2="4" y2="19.5" stroke="#FFFFFF" strokeWidth="0.8" />
      <circle cx="4" cy="8.5" r="2" fill="#FFFFFF" />
      <circle cx="4" cy="19.5" r="2" fill="#FFFFFF" />

      <line x1="12" y1="3" x2="12" y2="25" stroke="#FFFFFF" strokeWidth="0.8" />
      <circle cx="12" cy="3" r="2" fill="#FFFFFF" />
      <circle cx="12" cy="25" r="2" fill="#FFFFFF" />

      <line x1="20" y1="8.5" x2="20" y2="19.5" stroke="#FFFFFF" strokeWidth="0.8" />
      <circle cx="20" cy="8.5" r="2" fill="#FFFFFF" />
      <circle cx="20" cy="19.5" r="2" fill="#FFFFFF" />
    </svg>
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

  const [prompts, setPrompts] = useState<PromptItem[]>(() =>
    loadJson("prompty_prompts_v2", INITIAL_PROMPTS)
  );
  const [folders, setFolders] = useState<string[]>(() =>
    loadJson("prompty_folders_v2", INITIAL_FOLDERS)
  );
  const [weeklyCopies, setWeeklyCopies] = useState<number[]>(() =>
    loadJson("prompty_copies_v2", INITIAL_WEEKLY_COPIES)
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [greeting] = useState(
    () => GREETINGS[Math.floor(Math.random() * GREETINGS.length)]
  );

  useEffect(() => {
    localStorage.setItem("prompty_prompts_v2", JSON.stringify(prompts));
  }, [prompts]);

  useEffect(() => {
    localStorage.setItem("prompty_folders_v2", JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem("prompty_copies_v2", JSON.stringify(weeklyCopies));
  }, [weeklyCopies]);

  const selectedPrompt = useMemo(
    () => prompts.find((p) => p.id === selectedId) ?? null,
    [prompts, selectedId]
  );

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
    setNewFolderName("");
  }

  async function copyPrompt(item: PromptItem) {
    if (!item.body) return;
    try {
      await navigator.clipboard.writeText(item.body);
    } catch {
      // Fallback ignored in restricted environments
    }
    const todayIdx = (new Date().getDay() + 6) % 7;
    setWeeklyCopies((prev) => prev.map((v, i) => (i === todayIdx ? v + 1 : v)));
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1600);
  }

  function handleSectionChange(section: Section) {
    setActiveSection(section);
    if (section === "ajustes") {
      setSelectedId(null);
    } else if (section !== "carpetas") {
      setSelectedFolder(null);
    }
  }

  return (
    <div className="h-screen w-screen bg-[#0E0E0E] text-[#FFFFFF] flex overflow-hidden select-none">
      {/* Rail izquierdo minimalista */}
      <aside className="w-14 h-screen shrink-0 py-6 bg-[#0E0E0E] border-r border-[#FFFFFF]/[0.06] flex flex-col justify-between items-center">
        <div className="flex flex-col items-center gap-8">
          <button
            onClick={() => {
              setActiveSection("inicio");
              setSelectedId(null);
              setSelectedFolder(null);
            }}
            title="Prompty"
            className="size-8 flex items-center justify-center bg-transparent border-0 cursor-pointer opacity-90 hover:opacity-100 transition"
          >
            <PromptyLogo />
          </button>

          <nav className="flex flex-col items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSectionChange(item.id)}
                  title={item.label}
                  className={`size-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer border-0 ${
                    isActive
                      ? "text-[#FF6200]"
                      : "bg-transparent text-[#FFFFFF] hover:text-[#FF6200]"
                  }`}
                >
                  <Icon icon={item.icon} className="size-[18px]" />
                </button>
              );
            })}
          </nav>
        </div>

        <button
          onClick={() => handleSectionChange("ajustes")}
          title="Ajustes"
          className={`size-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer border-0 ${
            activeSection === "ajustes"
              ? "text-[#FF6200]"
              : "bg-transparent text-[#FFFFFF] hover:text-[#FF6200]"
          }`}
        >
          <Icon icon="majesticons:settings-cog" className="size-[18px]" />
        </button>
      </aside>

      {/* Panel lateral minimalista */}
      {panelOpen && activeSection !== "ajustes" && (
        <section
          key="side-panel"
          className="w-72 h-screen shrink-0 bg-[#0E0E0E] border-r border-[#FFFFFF]/[0.06] flex flex-col overflow-hidden anim-slide-left"
        >
          <div className="h-14 px-5 flex items-center justify-between">
            <h1 className="text-xs font-medium tracking-wide text-[#FFFFFF]/70 uppercase">
              {activeLabel}
            </h1>
            <div className="flex items-center gap-1">
              <button
                onClick={() => createPrompt()}
                title="Nuevo prompt"
                className="size-7 rounded-md flex items-center justify-center text-[#FFFFFF]/40 hover:text-[#FF6200] transition-colors cursor-pointer bg-transparent border-0"
              >
                <Icon icon="majesticons:plus" className="size-4" />
              </button>
              <button
                onClick={() => setPanelOpen(false)}
                title="Colapsar panel"
                className="size-7 rounded-md flex items-center justify-center text-[#FFFFFF]/40 hover:text-[#FFFFFF] transition-colors cursor-pointer bg-transparent border-0"
              >
                <Icon icon="majesticons:align-right" className="size-4" />
              </button>
            </div>
          </div>

          {/* Buscador plano */}
          <div className="px-4 pb-3">
            <div className="flex items-center gap-2 border-b border-[#FFFFFF]/[0.08] pb-2 focus-within:border-[#FF6200]/70 transition-colors">
              <Icon icon="majesticons:search-line" className="size-3.5 text-[#FFFFFF]/30 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="w-full bg-transparent text-xs text-[#FFFFFF] placeholder-[#FFFFFF]/25 focus:outline-none select-text"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="text-[#FFFFFF]/30 hover:text-[#FFFFFF] cursor-pointer bg-transparent border-0 text-xs"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-4 flex flex-col gap-3">
            {activeSection === "carpetas" && (
              <div className="flex flex-col gap-2 px-1">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSelectedFolder(null)}
                    className={`px-2 py-0.5 rounded text-[10px] cursor-pointer border-0 transition ${
                      selectedFolder === null
                        ? "text-[#FF6200] font-medium"
                        : "text-[#FFFFFF]/45 hover:text-[#FFFFFF]/80 bg-transparent"
                    }`}
                  >
                    Todas
                  </button>
                  {folders.map((folder) => (
                    <button
                      key={folder}
                      onClick={() =>
                        setSelectedFolder((cur) => (cur === folder ? null : folder))
                      }
                      className={`px-2 py-0.5 rounded text-[10px] cursor-pointer border-0 transition ${
                        selectedFolder === folder
                          ? "text-[#FF6200] font-medium"
                          : "text-[#FFFFFF]/45 hover:text-[#FFFFFF]/80 bg-transparent"
                      }`}
                    >
                      {folder}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addFolder()}
                  placeholder="+ Nueva carpeta"
                  className="w-full bg-transparent border-b border-[#FFFFFF]/[0.08] py-1 text-[11px] text-[#FFFFFF] placeholder-[#FFFFFF]/25 focus:outline-none focus:border-[#FF6200]/70 select-text"
                />
              </div>
            )}

            {/* Lista limpia sin cajas */}
            <div className="flex flex-col gap-0.5">
              {filteredPrompts.length === 0 ? (
                <p className="text-[11px] text-[#FFFFFF]/25 px-2 py-8 text-center">
                  Vacío
                </p>
              ) : (
                filteredPrompts.map((item) => {
                  const isSelected = item.id === selectedId;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`group rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#FFFFFF]/[0.06]"
                          : "hover:bg-[#FFFFFF]/[0.03]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-xs truncate ${
                            isSelected
                              ? "text-[#FFFFFF] font-medium"
                              : "text-[#FFFFFF]/75"
                          }`}
                        >
                          {item.title || "Sin título"}
                        </p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyPrompt(item);
                          }}
                          title="Copiar"
                          className={`shrink-0 text-[10px] transition cursor-pointer bg-transparent border-0 ${
                            copiedId === item.id
                              ? "text-[#FF6200]"
                              : "text-[#FFFFFF]/30 opacity-0 group-hover:opacity-100 hover:text-[#FF6200]"
                          }`}
                        >
                          {copiedId === item.id ? "✓" : "Copiar"}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-[#FFFFFF]/30">
                        <span>{item.folder}</span>
                        <span>·</span>
                        <span>{formatRelative(item.updatedAt)}</span>
                        {item.isDraft && (
                          <span className="text-[#FF6200]/80">· borrador</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      {/* Área principal */}
      <main className="flex-1 h-screen flex flex-col bg-[#0E0E0E] overflow-hidden">
        {!panelOpen && activeSection !== "ajustes" && (
          <div className="h-14 px-6 flex items-center justify-between">
            <button
              onClick={() => setPanelOpen(true)}
              title="Expandir panel"
              className="size-7 rounded-md flex items-center justify-center text-[#FFFFFF]/40 hover:text-[#FFFFFF] transition-colors cursor-pointer bg-transparent border-0"
            >
              <Icon icon="majesticons:align-right" className="size-4" />
            </button>
            <button
              onClick={() => createPrompt()}
              className="text-xs text-[#FF6200] hover:opacity-80 cursor-pointer bg-transparent border-0 font-medium transition"
            >
              + Nuevo
            </button>
          </div>
        )}

        {activeSection === "ajustes" ? (
          <div key="ajustes" className="flex-1 p-12 overflow-y-auto select-text anim-slide-up">
            <div className="max-w-md flex flex-col gap-8">
              <div>
                <h2 className="text-lg font-medium text-[#FFFFFF]">Ajustes</h2>
                <p className="text-xs text-[#FFFFFF]/35 mt-1">
                  Todo se guarda localmente en tu equipo.
                </p>
              </div>
              <div className="border-t border-[#FFFFFF]/[0.08] pt-6 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#FFFFFF]/80">Datos locales</p>
                  <p className="text-[11px] text-[#FFFFFF]/35 mt-0.5">
                    {prompts.length} prompts · {folders.length} carpetas
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPrompts(INITIAL_PROMPTS);
                    setFolders(INITIAL_FOLDERS);
                    setWeeklyCopies(INITIAL_WEEKLY_COPIES);
                    setSelectedId(null);
                  }}
                  className="text-xs text-[#FFFFFF]/50 hover:text-[#FF6200] cursor-pointer bg-transparent border-0 transition"
                >
                  Restaurar
                </button>
              </div>
            </div>
          </div>
        ) : selectedPrompt ? (
          /* Editor minimalista sin cajas */
          <div key={selectedPrompt.id} className="flex-1 flex flex-col overflow-hidden select-text anim-slide-up">
            <div className="h-14 px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSelectedId(null)}
                  title="Volver"
                  className="text-[#FFFFFF]/35 hover:text-[#FFFFFF] cursor-pointer bg-transparent border-0 flex items-center transition"
                >
                  <Icon icon="majesticons:arrow-left" className="size-4" />
                </button>
                <select
                  value={selectedPrompt.folder}
                  onChange={(e) =>
                    updatePrompt(selectedPrompt.id, { folder: e.target.value })
                  }
                  className="h-7 bg-[#161616] border border-[#FFFFFF]/15 rounded-md px-2.5 text-[11px] text-[#FFFFFF] focus:outline-none focus:border-[#FF6200] cursor-pointer"
                >
                  {folders.map((f) => (
                    <option key={f} value={f} className="bg-[#161616] text-[#FFFFFF]">
                      {f}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    updatePrompt(selectedPrompt.id, { isDraft: !selectedPrompt.isDraft })
                  }
                  className={`text-[11px] cursor-pointer bg-transparent border-0 transition ${
                    selectedPrompt.isDraft
                      ? "text-[#FF6200]"
                      : "text-[#FFFFFF]/35 hover:text-[#FFFFFF]/70"
                  }`}
                >
                  {selectedPrompt.isDraft ? "Borrador" : "Guardado"}
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => copyPrompt(selectedPrompt)}
                  className={`text-xs font-medium cursor-pointer bg-transparent border-0 transition flex items-center gap-1.5 ${
                    copiedId === selectedPrompt.id
                      ? "text-[#FFFFFF]"
                      : "text-[#FF6200] hover:opacity-80"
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
                  onClick={() => deletePrompt(selectedPrompt.id)}
                  title="Eliminar"
                  className="text-[#FFFFFF]/25 hover:text-red-400 cursor-pointer bg-transparent border-0 flex items-center transition"
                >
                  <Icon icon="majesticons:delete-bin" className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-12 py-8">
              <div className="max-w-2xl mx-auto flex flex-col gap-5">
                <input
                  type="text"
                  value={selectedPrompt.title}
                  onChange={(e) =>
                    updatePrompt(selectedPrompt.id, { title: e.target.value })
                  }
                  placeholder="Título..."
                  autoFocus
                  className="w-full bg-transparent text-2xl font-normal text-[#FFFFFF] placeholder-[#FFFFFF]/20 focus:outline-none border-0 p-0"
                />

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {selectedPrompt.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-[#FFFFFF]/50"
                    >
                      #{tag}
                      <button
                        onClick={() => removeTag(selectedPrompt, tag)}
                        className="text-[#FFFFFF]/25 hover:text-[#FF6200] cursor-pointer bg-transparent border-0 p-0 leading-none"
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
                    placeholder="+ tag"
                    className="bg-transparent text-[11px] text-[#FFFFFF]/70 placeholder-[#FFFFFF]/20 focus:outline-none w-24"
                  />
                </div>

                <textarea
                  value={selectedPrompt.body}
                  onChange={(e) =>
                    updatePrompt(selectedPrompt.id, { body: e.target.value })
                  }
                  placeholder="Escribí o pegá tu prompt acá..."
                  rows={16}
                  className="w-full bg-transparent text-sm text-[#FFFFFF]/85 placeholder-[#FFFFFF]/20 leading-relaxed resize-none focus:outline-none border-0 pt-2"
                />

                <div className="text-[10px] text-[#FFFFFF]/25 pt-4 border-t border-[#FFFFFF]/[0.05] flex justify-between">
                  <span>{selectedPrompt.body.length} caracteres</span>
                  <span>Auto-guardado</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Dashboard Dot-Matrix minimalista */
          <div key="dashboard" className="flex-1 overflow-y-auto px-12 py-10 flex flex-col justify-center">
            <div className="max-w-2xl w-full mx-auto flex flex-col gap-10">
              <div className="flex items-end justify-between gap-4 anim-slide-up">
                <h2 className="text-xl font-normal text-[#FFFFFF]">
                  {greeting}
                </h2>
                <button
                  onClick={() => createPrompt()}
                  className="text-xs text-[#FF6200] hover:opacity-80 transition cursor-pointer bg-transparent border-0 flex items-center gap-1.5 font-medium"
                >
                  <Icon icon="majesticons:plus" className="size-4" />
                  Nuevo
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#121212] p-6 flex flex-col justify-between gap-6 min-h-[175px] anim-slide-up anim-delay-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#FFFFFF]/45">Prompts</span>
                    <span className="text-[10px] text-[#FF6200]/80">
                      {draftsCount} borrador{draftsCount === 1 ? "" : "es"}
                    </span>
                  </div>
                  <DotNumber value={prompts.length} dotSize={6} gap={3} />
                </div>

                <div className="rounded-2xl bg-[#121212] p-6 flex flex-col justify-between gap-5 min-h-[175px] anim-slide-up anim-delay-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#FFFFFF]/45">Carpetas</span>
                    <button
                      onClick={() => handleSectionChange("carpetas")}
                      className="text-[10px] text-[#FFFFFF]/35 hover:text-[#FF6200] bg-transparent border-0 cursor-pointer transition"
                    >
                      Ver →
                    </button>
                  </div>
                  <DotFolderBars items={folderCounts} maxCols={11} />
                </div>

                <div className="md:col-span-2 rounded-2xl bg-[#121212] p-6 flex flex-col gap-6 anim-slide-up anim-delay-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[11px] text-[#FFFFFF]/45">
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
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
