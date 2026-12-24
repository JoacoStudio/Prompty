import { useEffect } from "react";
import { Icon } from "./AppIcon";
import { TemplatePreview } from "./TemplatePreview";
import type { DetectionResult } from "../lib/variables";

interface ConvertVariablesDialogProps {
  detection: DetectionResult;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConvertVariablesDialog({
  detection,
  onCancel,
  onConfirm,
}: ConvertVariablesDialogProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const count = detection.uniqueCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="convert-vars-title"
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121212] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] anim-slide-up"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#FF6200]/35 text-[#FF6200]">
              <Icon icon="majesticons:sparkles-line" className="size-4" />
            </span>
            <div>
              <h2
                id="convert-vars-title"
                className="text-[15px] font-medium text-[#FFFFFF]"
              >
                Variables detectadas
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-[#FFFFFF]/45">
                Encontramos {count} variable{count === 1 ? "" : "s"} en el texto.
                Convertilas al formato de Prompty para completarlas y reutilizarlas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/55 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
          >
            <Icon icon="majesticons:close-line" className="size-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-5">
          <div className="flex flex-wrap gap-2">
            {detection.variables.map((variable) => (
              <span
                key={`${variable.raw}-${variable.name}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0D0D0D] px-2.5 py-1.5 text-[11px]"
              >
                <span className="text-[#FFFFFF]/45">{variable.raw}</span>
                <Icon
                  icon="majesticons:arrow-right-line"
                  className="size-3 text-[#FFFFFF]/25"
                />
                <span className="text-[#FF6200]">{`{{${variable.name}}}`}</span>
              </span>
            ))}
          </div>

          <div>
            <p className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-[#FFFFFF]/30">
              Así quedaría el prompt
            </p>
            <div className="max-h-56 overflow-y-auto rounded-xl border border-white/[0.07] bg-[#0D0D0D] px-4 py-3 select-text">
              <TemplatePreview
                body={detection.converted}
                className="text-[12px] leading-[1.9] text-[#FFFFFF]/75"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 cursor-pointer items-center rounded-lg border border-white/[0.10] bg-transparent px-3.5 text-[12px] text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
          >
            Mantener texto
          </button>
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF6200]/40 bg-[#FF6200]/[0.08] px-3.5 text-[12px] font-medium text-[#FF6200] transition-colors hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.14]"
          >
            <Icon icon="majesticons:sparkles-line" className="size-3.5" />
            Convertir {count} variable{count === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    </div>
  );
}
