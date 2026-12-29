import { useId, useRef } from "react";
import { useModal } from "../hooks/useModal";
import { Icon } from "./AppIcon";

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const containerRef = useModal<HTMLDivElement>(onCancel, cancelRef);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={containerRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#141414] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] anim-slide-up"
      >
        <div className="flex items-start gap-3 px-6 pb-3 pt-5">
          <span
            className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border ${
              danger
                ? "border-red-400/35 text-red-400"
                : "border-[#FF6200]/35 text-[#FF6200]"
            }`}
          >
            <Icon icon={danger ? "majesticons:delete-bin-line" : "majesticons:sparkles-line"} className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-[15px] font-medium text-[#FFFFFF]">
              {title}
            </h2>
            <p id={descId} className="mt-1.5 whitespace-pre-line text-[12px] leading-relaxed text-[#FFFFFF]/50">
              {message}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="flex h-8 cursor-pointer items-center rounded-lg border border-white/[0.10] bg-transparent px-3.5 text-[12px] text-[#FFFFFF]/60 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-[12px] font-medium transition-colors ${
              danger
                ? "border-red-400/45 bg-red-400/[0.08] text-red-300 hover:border-red-400/70 hover:bg-red-400/[0.15]"
                : "border-[#FF6200]/45 bg-[#FF6200]/[0.08] text-[#FF6200] hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.15]"
            }`}
          >
            <Icon icon={danger ? "majesticons:delete-bin-line" : "majesticons:check"} className="size-3.5" />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
