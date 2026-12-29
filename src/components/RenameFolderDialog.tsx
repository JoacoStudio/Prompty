import { useId, useRef, useState, type FormEvent } from "react";
import { useModal } from "../hooks/useModal";

export interface RenameFolderDialogProps {
  initialName: string;
  onConfirm: (name: string) => boolean;
  onCancel: () => void;
}

export function RenameFolderDialog({ initialName, onConfirm, onCancel }: RenameFolderDialogProps) {
  const [value, setValue] = useState(initialName);
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useModal<HTMLFormElement>(onCancel, inputRef);

  function submit(e: FormEvent) {
    e.preventDefault();
    onConfirm(value);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <form
        ref={containerRef}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#141414] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] anim-slide-up"
      >
        <div className="px-6 pb-2 pt-5">
          <h2 id={titleId} className="text-[15px] font-medium text-[#FFFFFF]">
            Renombrar carpeta
          </h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#FFFFFF]/50">
            Los prompts de la carpeta se mueven con ella.
          </p>
        </div>
        <div className="px-6 pb-4 pt-3">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={60}
            aria-label="Nuevo nombre de la carpeta"
            placeholder="Nombre de carpeta..."
            className="h-9 w-full rounded-lg border border-white/[0.10] bg-white/[0.03] px-3 text-[12px] text-[#FFFFFF] placeholder-[#FFFFFF]/30 focus:border-[#FF6200]/60 focus:outline-none select-text"
          />
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 cursor-pointer items-center rounded-lg border border-white/[0.10] bg-transparent px-3.5 text-[12px] text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!value.trim()}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF6200]/45 bg-[#FF6200]/[0.08] px-3.5 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.15] disabled:cursor-default disabled:opacity-40"
          >
            Guardar nombre
          </button>
        </div>
      </form>
    </div>
  );
}
