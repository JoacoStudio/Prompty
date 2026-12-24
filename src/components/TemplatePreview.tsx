import { tokenizeTemplate, type VariableValues } from "../lib/variables";

/**
 * Muestra el cuerpo de un prompt con sus variables resueltas:
 * valores aplicados en naranja y variables sin completar como chips punteados.
 */
export function TemplatePreview({
  body,
  values,
  className = "",
}: {
  body: string;
  values?: VariableValues;
  className?: string;
}) {
  const parts = tokenizeTemplate(body);
  const isEmpty = parts.length === 1 && parts[0].type === "text" && parts[0].text === "";

  return (
    <pre className={`whitespace-pre-wrap break-words font-mono ${className}`}>
      {isEmpty ? (
        <span className="text-[#FFFFFF]/20">Nada para previsualizar todavía.</span>
      ) : (
        parts.map((part, idx) => {
          if (part.type === "text") return <span key={idx}>{part.text}</span>;
          const value = values?.[part.name]?.trim();
          if (value) {
            return (
              <span
                key={idx}
                title={`{{${part.name}}}`}
                className="rounded bg-[#FF6200]/[0.14] px-1 text-[#FF8A3D]"
              >
                {value}
              </span>
            );
          }
          return (
            <span
              key={idx}
              className="rounded border border-dashed border-[#FF6200]/45 px-1 text-[#FF6200]/75"
            >
              {`{{${part.name}}}`}
            </span>
          );
        })
      )}
    </pre>
  );
}
