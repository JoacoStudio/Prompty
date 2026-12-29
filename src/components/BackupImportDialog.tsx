import { useId, useRef, useState, type ChangeEvent } from "react";
import { useModal } from "../hooks/useModal";
import { parseBackup, type BackupData } from "../lib/backup";
import { Icon } from "./AppIcon";

export interface BackupImportDialogProps {
  onCancel: () => void;
  onImport: (data: BackupData) => void;
}

export function BackupImportDialog({ onCancel, onImport }: BackupImportDialogProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<BackupData | null>(null);
  const titleId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useModal<HTMLDivElement>(onCancel, textareaRef);

  function analyze(raw: string) {
    const res = parseBackup(raw, new Date());
    if (!res.ok) {
      setParsed(null);
      setError(res.error);
      return;
    }
    setError(null);
    setParsed(res.data);
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setText(content);
      analyze(content);
    };
    reader.onerror = () => setError("No se pudo leer el archivo");
    reader.readAsText(file);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#141414] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] anim-slide-up"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
          <div>
            <h2 id={titleId} className="text-[15px] font-medium text-[#FFFFFF]">
              Importar copia de seguridad
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#FFFFFF]/50">
              Elegí un archivo `.json` exportado por Prompty o pegá su contenido. Importar reemplaza
              los datos actuales.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-[#FFFFFF]/45 transition-colors hover:bg-white/[0.06] hover:text-[#FFFFFF]"
          >
            <Icon icon="majesticons:close-line" className="size-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 px-6 pb-4">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.14] bg-white/[0.02] px-4 py-3 text-[12px] text-[#FFFFFF]/60 transition-colors hover:border-[#FF6200]/40 hover:text-[#FFFFFF]/85">
            <Icon icon="majesticons:upload-line" className="size-4" />
            Seleccionar archivo JSON
            <input type="file" accept="application/json,.json" onChange={handleFile} className="sr-only" />
          </label>

          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setParsed(null);
              setError(null);
            }}
            spellCheck={false}
            placeholder='O pegá acá el JSON: {"app":"prompty", ...}'
            aria-label="Contenido JSON del backup"
            className="h-32 w-full resize-none rounded-lg border border-white/[0.10] bg-white/[0.03] p-3 text-[11px] leading-relaxed text-[#FFFFFF]/80 placeholder-[#FFFFFF]/25 focus:border-[#FF6200]/60 focus:outline-none select-text"
          />

          {error && (
            <p role="alert" className="flex items-center gap-2 text-[12px] text-red-300">
              <Icon icon="majesticons:alert-circle-line" className="size-4 shrink-0" />
              {error}
            </p>
          )}

          {parsed && (
            <div className="rounded-lg border border-[#4ADE80]/25 bg-[#4ADE80]/[0.06] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#4ADE80]">
              Backup válido: {parsed.prompts.length} prompt{parsed.prompts.length === 1 ? "" : "s"} y{" "}
              {parsed.folders.length} carpeta{parsed.folders.length === 1 ? "" : "s"}. Confirmá para
              reemplazar los datos actuales.
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 cursor-pointer items-center rounded-lg border border-white/[0.10] bg-transparent px-3.5 text-[12px] text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
          >
            Cancelar
          </button>
          {parsed ? (
            <button
              type="button"
              onClick={() => onImport(parsed)}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF6200]/45 bg-[#FF6200]/[0.08] px-3.5 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.15]"
            >
              <Icon icon="majesticons:check" className="size-3.5" />
              Reemplazar datos
            </button>
          ) : (
            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => analyze(text)}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF6200]/45 bg-[#FF6200]/[0.08] px-3.5 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.15] disabled:cursor-default disabled:opacity-40"
            >
              Analizar backup
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
