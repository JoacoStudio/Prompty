import { Icon } from "./AppIcon";
import {
  isVariableFilled,
  type VariableInfo,
  type VariableValues,
} from "../lib/variables";

interface VariablesPanelProps {
  variables: VariableInfo[];
  values?: VariableValues;
  preview: boolean;
  onTogglePreview: (preview: boolean) => void;
  onChange: (name: string, value: string) => void;
  onCopyTemplate: () => void;
}

export function VariablesPanel({
  variables,
  values,
  preview,
  onTogglePreview,
  onChange,
  onCopyTemplate,
}: VariablesPanelProps) {
  const missing = variables.filter((v) => !isVariableFilled(v.name, values)).length;

  return (
    <section
      aria-label="Variables del prompt"
      className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.02]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-3.5">
        <div className="flex min-w-0 items-center gap-2 text-[12px]">
          <Icon icon="majesticons:sparkles-line" className="size-4 shrink-0 text-[#FF6200]" />
          <span className="font-medium text-[#FFFFFF]/85">Variables</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-md border border-white/[0.10] px-1.5 text-[10px] tabular-nums text-[#FFFFFF]/45">
            {variables.length}
          </span>
          {missing > 0 ? (
            <span className="text-[11px] text-[#FF6200]/80">
              {missing} sin completar
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-[#4ADE80]/75">
              <Icon icon="majesticons:check-circle-line" className="size-3.5" />
              Listas
            </span>
          )}
        </div>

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
            className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-0 px-2.5 text-[11px] transition-colors ${
              !preview
                ? "bg-white/[0.07] text-[#FFFFFF]"
                : "bg-transparent text-[#FFFFFF]/45 hover:text-[#FFFFFF]/80"
            }`}
          >
            <Icon icon="majesticons:edit-pen-2-line" className="size-3.5" />
            Editar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={preview}
            onClick={() => onTogglePreview(true)}
            className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-0 px-2.5 text-[11px] transition-colors ${
              preview
                ? "bg-white/[0.07] text-[#FFFFFF]"
                : "bg-transparent text-[#FFFFFF]/45 hover:text-[#FFFFFF]/80"
            }`}
          >
            <Icon icon="majesticons:eye-line" className="size-3.5" />
            Vista previa
          </button>
        </div>
      </div>

      {!preview && (
        <>
          <div className="grid grid-cols-1 gap-2.5 px-4 pb-3 pt-1.5 sm:grid-cols-2">
            {variables.map((variable) => {
              const filled = isVariableFilled(variable.name, values);
              return (
                <label key={variable.name} className="flex min-w-0 flex-col gap-1.5">
                  <span className="flex items-center gap-1.5 text-[11px]">
                    <span className="truncate text-[#FF6200]/85">
                      {`{{${variable.name}}}`}
                    </span>
                    {variable.count > 1 && (
                      <span className="shrink-0 text-[10px] tabular-nums text-[#FFFFFF]/25">
                        ×{variable.count}
                      </span>
                    )}
                    {!filled && (
                      <span className="ml-auto shrink-0 text-[10px] text-[#FF6200]/70">
                        falta
                      </span>
                    )}
                  </span>
                  <input
                    type="text"
                    value={values?.[variable.name] ?? ""}
                    onChange={(e) => onChange(variable.name, e.target.value)}
                    placeholder={`Valor para ${variable.name.replace(/_/g, " ")}...`}
                    data-var-input={variable.name}
                    spellCheck={false}
                    autoComplete="off"
                    className={`h-8 w-full rounded-lg border bg-[#0D0D0D] px-3 text-[12px] text-[#FFFFFF]/90 caret-[#FF6200] placeholder-[#FFFFFF]/20 transition-colors focus:border-[#FF6200]/60 focus:outline-none select-text ${
                      filled
                        ? "border-white/[0.08] hover:border-white/[0.16]"
                        : "border-[#FF6200]/30 hover:border-[#FF6200]/50"
                    }`}
                  />
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/[0.05] px-4 py-2.5">
            <p className="min-w-0 truncate text-[10px] text-[#FFFFFF]/30">
              Escribí <span className="text-[#FF6200]/70">{"{{variable}}"}</span> en el
              cuerpo para crear una variable.
            </p>
            <button
              type="button"
              onClick={onCopyTemplate}
              className="flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.10] bg-transparent px-2.5 text-[11px] text-[#FFFFFF]/55 transition-colors hover:border-white/[0.20] hover:text-[#FFFFFF]"
            >
              <Icon icon="majesticons:clipboard-copy" className="size-3.5" />
              Copiar plantilla
            </button>
          </div>
        </>
      )}
    </section>
  );
}
