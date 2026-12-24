import { useEffect, useRef } from "react";
import { Icon } from "./AppIcon";
import {
  isVariableFilled,
  type VariableInfo,
  type VariableValues,
} from "../lib/variables";

interface VariablesBarProps {
  variables: VariableInfo[];
  values?: VariableValues;
  /** Variable que se está editando; null cuando ya están todas completas. */
  activeName: string | null;
  /** Se incrementa cuando el padre pide enfocar el campo activo. */
  focusTick: number;
  preview: boolean;
  copied: boolean;
  onChange: (name: string, value: string) => void;
  onActivate: (name: string) => void;
  onCopy: () => void;
  onCopyTemplate: () => void;
  onTogglePreview: (preview: boolean) => void;
}

const SMALL_BTN =
  "flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-transparent text-[#FFFFFF]/55 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF] disabled:cursor-default disabled:opacity-30";

export function VariablesBar({
  variables,
  values,
  activeName,
  focusTick,
  preview,
  copied,
  onChange,
  onActivate,
  onCopy,
  onCopyTemplate,
  onTogglePreview,
}: VariablesBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const copyBtnRef = useRef<HTMLButtonElement>(null);
  const lastTick = useRef(focusTick);

  const total = variables.length;
  const done = variables.filter((v) => isVariableFilled(v.name, values)).length;
  const allDone = done === total && activeName === null;
  const index = activeName
    ? variables.findIndex((v) => v.name === activeName)
    : -1;
  const activeVariable = index >= 0 ? variables[index] : null;

  useEffect(() => {
    if (focusTick === lastTick.current) return;
    lastTick.current = focusTick;
    const el = inputRef.current;
    if (el) {
      el.focus();
      el.select();
      return;
    }
    // Variables completas: el foco pasa al botón Copiar para que Enter copie.
    copyBtnRef.current?.focus();
  }, [focusTick, activeName]);

  function nextUnfilled(fromIndex: number): string | null {
    for (let step = 1; step <= total; step++) {
      const variable = variables[(fromIndex + step) % total];
      if (!isVariableFilled(variable.name, values)) return variable.name;
    }
    return null;
  }

  function nextInOrder(fromIndex: number): string {
    return variables[(fromIndex + 1) % total].name;
  }

  function prevInOrder(fromIndex: number): string {
    return variables[(fromIndex - 1 + total) % total].name;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (index < 0) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const next = nextUnfilled(index);
      // Si la actual sigue vacía o ya no falta ninguna, intentamos copiar:
      // si falta un valor, el padre avisa y enfoca la primera pendiente.
      if (!next || next === activeName) onCopy();
      else onActivate(next);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        onActivate(prevInOrder(index));
      } else {
        const next = nextUnfilled(index);
        onActivate(next && next !== activeName ? next : nextInOrder(index));
      }
      return;
    }
    if (e.key === "Escape") {
      e.currentTarget.blur();
    }
  }

  function goNext() {
    if (index < 0) return;
    const next = nextUnfilled(index);
    onActivate(next && next !== activeName ? next : nextInOrder(index));
  }

  return (
    <section
      aria-label="Variables del prompt"
      className="border-t border-white/[0.07] bg-[#0D0D0D] px-8 py-3"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-4 gap-y-2">
        {/* Progreso: un punto por variable, clicable para editarla */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            {variables.map((variable) => {
              const filled = isVariableFilled(variable.name, values);
              const isActive = variable.name === activeName;
              return (
                <button
                  key={variable.name}
                  type="button"
                  onClick={() => onActivate(variable.name)}
                  title={`${variable.name}${filled ? "" : " (falta)"}`}
                  aria-label={`Editar variable ${variable.name}`}
                  aria-pressed={isActive}
                  data-var-dot={variable.name}
                  data-filled={filled ? "true" : "false"}
                  className={`h-4 w-4 shrink-0 cursor-pointer border-0 bg-transparent p-0.5 transition-transform hover:scale-110 ${
                    filled ? "" : "opacity-100"
                  }`}
                >
                  <span
                    className={`block size-2 rounded-full transition-all ${
                      filled
                        ? "bg-[#FF6200]"
                        : "bg-transparent ring-1 ring-inset ring-[#FF6200]/55"
                    } ${isActive ? "ring-2 ring-[#FF6200]/40 ring-offset-2 ring-offset-[#0D0D0D]" : ""}`}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-[11px] tabular-nums text-[#FFFFFF]/40">
            {done}/{total}
          </span>
        </div>

        {/* Campo de la variable activa o estado completas */}
        {activeVariable ? (
          <label className="flex min-w-0 flex-1 basis-52 items-center gap-2">
            <span className="flex min-w-0 shrink-0 items-center gap-1 text-[12px]">
              <span className="max-w-[160px] truncate text-[#FF6200]/85">
                {`{{${activeVariable.name}}}`}
              </span>
              {activeVariable.count > 1 && (
                <span className="text-[10px] tabular-nums text-[#FFFFFF]/25">
                  ×{activeVariable.count}
                </span>
              )}
            </span>
            <input
              ref={inputRef}
              type="text"
              value={values?.[activeVariable.name] ?? ""}
              onChange={(e) => onChange(activeVariable.name, e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Valor para ${activeVariable.name.replace(/_/g, " ")}...`}
              aria-label={`Valor de ${activeVariable.name}`}
              data-var-input={activeVariable.name}
              spellCheck={false}
              autoComplete="off"
              className="h-8 min-w-0 flex-1 rounded-lg border border-[#FF6200]/35 bg-white/[0.03] px-3 text-[12px] text-[#FFFFFF]/90 caret-[#FF6200] placeholder-[#FFFFFF]/25 transition-colors focus:border-[#FF6200]/70 focus:outline-none select-text"
            />
          </label>
        ) : (
          <div
            aria-live="polite"
            className="flex min-w-0 flex-1 basis-52 items-center gap-2 text-[12px]"
          >
            <Icon
              icon="majesticons:check-circle-line"
              className="size-4 shrink-0 text-[#4ADE80]/80"
            />
            <span className="whitespace-nowrap text-[#4ADE80]/80">
              Variables completas
            </span>
            <span className="hidden whitespace-nowrap text-[10px] text-[#FFFFFF]/30 sm:inline">
              · Enter copia
            </span>
          </div>
        )}

        {/* Acciones */}
        <div className="flex shrink-0 items-center gap-1.5">
          {activeVariable && (
            <>
              <button
                type="button"
                onClick={() => index >= 0 && onActivate(prevInOrder(index))}
                title="Variable anterior (Shift+Tab)"
                aria-label="Variable anterior"
                className={SMALL_BTN}
              >
                <Icon
                  icon="majesticons:chevron-right-line"
                  className="size-3.5 rotate-180"
                />
              </button>
              <button
                type="button"
                onClick={goNext}
                title="Siguiente variable (Tab)"
                aria-label="Siguiente variable"
                className={SMALL_BTN}
              >
                <Icon icon="majesticons:chevron-right-line" className="size-3.5" />
              </button>
              <span className="mx-1 h-4 w-px bg-white/[0.08]" aria-hidden="true" />
            </>
          )}

          <div
            role="tablist"
            aria-label="Modo de edición"
            className="flex items-center rounded-lg border border-white/[0.08] bg-[#0D0D0D] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!preview}
              onClick={() => onTogglePreview(false)}
              title="Editar plantilla"
              className={`flex h-6 cursor-pointer items-center gap-1.5 rounded-md border-0 px-2 text-[11px] transition-colors ${
                !preview
                  ? "bg-white/[0.07] text-[#FFFFFF]"
                  : "bg-transparent text-[#FFFFFF]/45 hover:text-[#FFFFFF]/80"
              }`}
            >
              <Icon icon="majesticons:edit-pen-2-line" className="size-3.5" />
              <span className="hidden lg:inline">Editar</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={preview}
              onClick={() => onTogglePreview(true)}
              title="Vista previa"
              className={`flex h-6 cursor-pointer items-center gap-1.5 rounded-md border-0 px-2 text-[11px] transition-colors ${
                preview
                  ? "bg-white/[0.07] text-[#FFFFFF]"
                  : "bg-transparent text-[#FFFFFF]/45 hover:text-[#FFFFFF]/80"
              }`}
            >
              <Icon icon="majesticons:eye-line" className="size-3.5" />
              <span className="hidden lg:inline">Vista previa</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCopyTemplate}
            title="Copiar plantilla sin resolver"
            aria-label="Copiar plantilla"
            className={SMALL_BTN}
          >
            <Icon icon="majesticons:clipboard-copy" className="size-3.5" />
          </button>

          <button
            ref={copyBtnRef}
            type="button"
            onClick={onCopy}
            title={
              activeName || !allDone
                ? "Completá las variables para copiar"
                : "Copiar prompt con variables aplicadas (Enter)"
            }
            className={`flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border bg-transparent px-3 text-[12px] font-medium transition-colors ${
              copied
                ? "border-white/[0.20] text-[#FFFFFF]"
                : "border-[#FF6200]/40 text-[#FF6200] hover:border-[#FF6200]/70 hover:bg-[#FF6200]/[0.06]"
            }`}
          >
            <Icon
              icon={copied ? "majesticons:check" : "majesticons:clipboard-copy"}
              className="size-3.5"
            />
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
      </div>
    </section>
  );
}
