import { useState } from "react";
import { Icon } from "@iconify/react";
import "./App.css";

type Section = "inicio" | "carpetas" | "borrador" | "ajustes";

const NAV_ITEMS: { id: Exclude<Section, "ajustes">; label: string; icon: string }[] = [
  { id: "inicio", label: "Inicio", icon: "majesticons:home" },
  { id: "carpetas", label: "Carpetas", icon: "majesticons:folder" },
  { id: "borrador", label: "Borrador", icon: "majesticons:paper-fold" },
];

const SAMPLE_FOLDERS = [
  {
    name: "Desarrollo",
    items: [{ title: "Arquitectura de app desktop...", time: "1d" }],
  },
  {
    name: "UI/UX",
    items: [{ title: "Revisar sistema de diseño...", time: "23h" }],
  },
];

const SAMPLE_RECENTS = [
  { title: "Prompt para refactorizar código...", time: "22m" },
  { title: "Explicar bug en TypeScript...", time: "1h" },
  { title: "Estructura de base de datos SQLite...", time: "2d" },
];

function PromptyLogo() {
  return (
    <svg
      width="20"
      height="24"
      viewBox="0 0 24 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Prompty logo"
      className="shrink-0"
    >
      {/* Left bar */}
      <line x1="4" y1="8.5" x2="4" y2="19.5" stroke="#EDEDED" strokeWidth="0.8" />
      <circle cx="4" cy="8.5" r="2" fill="#EDEDED" />
      <circle cx="4" cy="19.5" r="2" fill="#EDEDED" />

      {/* Center bar */}
      <line x1="12" y1="3" x2="12" y2="25" stroke="#EDEDED" strokeWidth="0.8" />
      <circle cx="12" cy="3" r="2" fill="#EDEDED" />
      <circle cx="12" cy="25" r="2" fill="#EDEDED" />

      {/* Right bar */}
      <line x1="20" y1="8.5" x2="20" y2="19.5" stroke="#EDEDED" strokeWidth="0.8" />
      <circle cx="20" cy="8.5" r="2" fill="#EDEDED" />
      <circle cx="20" cy="19.5" r="2" fill="#EDEDED" />
    </svg>
  );
}

function App() {
  const [activeSection, setActiveSection] = useState<Section>("inicio");
  const [panelOpen, setPanelOpen] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");

  const activeLabel =
    activeSection === "ajustes"
      ? "Ajustes"
      : NAV_ITEMS.find((i) => i.id === activeSection)?.label ?? "Inicio";

  return (
    <div className="h-screen w-screen bg-[#0E0E0E] text-[#EDEDED] flex overflow-hidden select-none">
      {/* Rail izquierdo de íconos */}
      <aside className="w-14 h-screen shrink-0 py-5 bg-[#0E0E0E] border-r border-[#EDEDED]/10 flex flex-col justify-between items-center">
        <div className="flex flex-col items-center gap-6">
          <div className="size-9 flex items-center justify-center">
            <PromptyLogo />
          </div>

          <nav className="flex flex-col items-center gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  title={item.label}
                  className={`size-9 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer border-0 ${
                    isActive
                      ? "bg-[#EDEDED]/[0.1] text-[#FF6200]"
                      : "bg-transparent text-[#EDEDED]/50 hover:bg-[#EDEDED]/[0.06] hover:text-[#EDEDED]"
                  }`}
                >
                  <Icon icon={item.icon} className="size-5" />
                </button>
              );
            })}
          </nav>
        </div>

        <button
          onClick={() => setActiveSection("ajustes")}
          title="Ajustes"
          className={`size-9 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer border-0 ${
            activeSection === "ajustes"
              ? "bg-[#EDEDED]/[0.1] text-[#FF6200]"
              : "bg-transparent text-[#EDEDED]/50 hover:bg-[#EDEDED]/[0.06] hover:text-[#EDEDED]"
          }`}
        >
          <Icon icon="majesticons:settings-cog" className="size-5" />
        </button>
      </aside>

      {/* Panel lateral de contenido (colapsable) */}
      {panelOpen && (
        <section className="w-80 h-screen shrink-0 bg-[#121212] border-r border-[#EDEDED]/10 flex flex-col overflow-hidden">
          {/* Header del panel */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-[#EDEDED]/[0.06]">
            <h1 className="text-sm font-medium text-[#EDEDED]">{activeLabel}</h1>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowForm(true)}
                title="Nuevo prompt"
                className="size-8 rounded-lg flex items-center justify-center text-[#EDEDED]/60 hover:text-[#FF6200] hover:bg-[#EDEDED]/[0.06] transition-colors cursor-pointer bg-transparent border-0"
              >
                <Icon icon="majesticons:plus" className="size-4" />
              </button>
              <button
                onClick={() => setPanelOpen(false)}
                title="Colapsar panel"
                className="size-8 rounded-lg flex items-center justify-center text-[#EDEDED]/60 hover:text-[#EDEDED] hover:bg-[#EDEDED]/[0.06] transition-colors cursor-pointer bg-transparent border-0"
              >
                <Icon icon="majesticons:align-right" className="size-4" />
              </button>
            </div>
          </div>

          {/* Lista de carpetas y recientes */}
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
            {SAMPLE_FOLDERS.map((folder) => (
              <div
                key={folder.name}
                className="rounded-xl bg-[#181818] border border-[#EDEDED]/[0.07] p-3 flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#EDEDED]/90">
                  <Icon icon="majesticons:folder" className="size-4 text-[#FF6200]" />
                  <span>{folder.name}</span>
                </div>
                {folder.items.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => {
                      setTitle(item.title);
                      setShowForm(true);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#EDEDED]/[0.05] transition-colors cursor-pointer bg-transparent border-0"
                  >
                    <p className="text-xs text-[#EDEDED]/85 truncate">{item.title}</p>
                    <p className="text-[11px] text-[#EDEDED]/40 mt-0.5">{item.time}</p>
                  </button>
                ))}
              </div>
            ))}

            <div className="pt-2 px-1 flex flex-col gap-1">
              <span className="text-[11px] text-[#EDEDED]/40 px-2 pb-1">Recientes</span>
              {SAMPLE_RECENTS.map((item) => (
                <button
                  key={item.title}
                  onClick={() => {
                    setTitle(item.title);
                    setShowForm(true);
                  }}
                  className="w-full text-left px-2 py-2 rounded-lg hover:bg-[#EDEDED]/[0.05] transition-colors cursor-pointer bg-transparent border-0"
                >
                  <p className="text-xs text-[#EDEDED]/85 truncate">{item.title}</p>
                  <p className="text-[11px] text-[#EDEDED]/40 mt-0.5">{item.time}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Área principal */}
      <main className="flex-1 h-screen flex flex-col bg-[#0E0E0E] overflow-hidden">
        {!panelOpen && (
          <div className="h-14 px-4 flex items-center border-b border-[#EDEDED]/[0.06]">
            <button
              onClick={() => setPanelOpen(true)}
              title="Expandir panel"
              className="size-8 rounded-lg flex items-center justify-center text-[#EDEDED]/60 hover:text-[#EDEDED] hover:bg-[#EDEDED]/[0.06] transition-colors cursor-pointer bg-transparent border-0"
            >
              <Icon icon="majesticons:align-right" className="size-4" />
            </button>
          </div>
        )}

        <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto select-text">
          {!showForm ? (
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-3 rounded-lg bg-[#FF6200] text-[#0E0E0E] font-medium text-xs hover:brightness-110 transition cursor-pointer"
            >
              + Nuevo prompt
            </button>
          ) : (
            <div className="w-full max-w-2xl bg-[#121212] border border-[#EDEDED]/10 rounded-xl p-6 flex flex-col gap-4">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título del prompt"
                autoFocus
                className="w-full bg-[#0E0E0E] border border-[#EDEDED]/10 rounded-lg px-4 py-2.5 text-[#EDEDED] placeholder-[#EDEDED]/35 text-sm font-medium focus:outline-none focus:border-[#FF6200] transition-colors"
              />

              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Escribí o pegá tu prompt acá..."
                rows={12}
                className="w-full bg-[#0E0E0E] border border-[#EDEDED]/10 rounded-lg px-4 py-3 text-[#EDEDED] placeholder-[#EDEDED]/35 text-xs leading-relaxed resize-y focus:outline-none focus:border-[#FF6200] transition-colors"
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
