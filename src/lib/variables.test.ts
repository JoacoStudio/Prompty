import { describe, expect, it } from "vitest";
import {
  detectPlaceholders,
  extractVariables,
  missingVariables,
  normalizeVarName,
  renderPrompt,
  suggestVariableName,
  tokenizeTemplate,
} from "./variables";

describe("normalizeVarName", () => {
  it("pasa a minúsculas, sin acentos y con guiones bajos", () => {
    expect(normalizeVarName("Tono de voz")).toBe("tono_de_voz");
    expect(normalizeVarName("  TEMA  ")).toBe("tema");
    expect(normalizeVarName("¿Qué años?")).toBe("que_anos");
    expect(normalizeVarName("__nombre__")).toBe("nombre");
    expect(normalizeVarName("!!!")).toBe("");
  });
});

describe("extractVariables", () => {
  it("detecta variables canónicas en orden y cuenta sus usos", () => {
    const body = "Hola {{nombre}}, contame sobre {{ Tema }} para {{nombre}}. {{Tema}}";
    expect(extractVariables(body)).toEqual([
      { name: "nombre", count: 2 },
      { name: "tema", count: 2 },
    ]);
  });

  it("ignora llaves vacías o sin letras", () => {
    expect(extractVariables("Esto {{ }} y {{ -- }} no es variable")).toEqual([]);
    expect(extractVariables("Texto normal")).toEqual([]);
  });
});

describe("tokenizeTemplate / renderPrompt", () => {
  it("reemplaza variables por su valor y deja las vacías como placeholder", () => {
    const body = "Hola {{nombre}}, escribí sobre {{tema}} para {{audiencia}}.";
    expect(
      renderPrompt(body, { nombre: "  Joaco ", tema: "React", audiencia: "" })
    ).toBe("Hola Joaco, escribí sobre React para {{audiencia}}.");
  });

  it("soporta variables repetidas y valores con caracteres especiales", () => {
    const body = "{{a}} + {{a}} = {{b}}";
    expect(renderPrompt(body, { a: "$&", b: "{{a}}" })).toBe("$& + $& = {{a}}");
  });

  it("separa correctamente texto y variables", () => {
    expect(tokenizeTemplate("Hola {{nombre}}!")).toEqual([
      { type: "text", text: "Hola " },
      { type: "var", text: "{{nombre}}", name: "nombre" },
      { type: "text", text: "!" },
    ]);
  });

  it("missingVariables devuelve solo las que no tienen valor", () => {
    const body = "{{a}} {{b}} {{c}}";
    expect(missingVariables(body, { a: "1", b: "   " })).toEqual(["b", "c"]);
    expect(missingVariables("sin variables", {})).toEqual([]);
  });
});

describe("suggestVariableName", () => {
  it("limpia prefijos y sufijos instruccionales", () => {
    expect(suggestVariableName("INSERT TOPIC HERE")).toBe("topic");
    expect(suggestVariableName("Your Name")).toBe("name");
    expect(suggestVariableName("Tu tema aquí")).toBe("tema");
    expect(suggestVariableName("TEMA")).toBe("tema");
    expect(suggestVariableName("Tono de voz")).toBe("tono_de_voz");
    expect(suggestVariableName("...")).toBe("variable");
  });
});

describe("detectPlaceholders", () => {
  it("convierte placeholders típicos de un prompt generado por IA", () => {
    const body =
      "Actuá como [ROL]. Escribí sobre <TEMA> para {audiencia} con [TONO DE VOZ]. Insertá [INSERT TOPIC HERE].";
    const result = detectPlaceholders(body);
    expect(result.converted).toBe(
      "Actuá como {{rol}}. Escribí sobre {{tema}} para {{audiencia}} con {{tono_de_voz}}. Insertá {{topic}}."
    );
    expect(result.uniqueCount).toBe(5);
    expect(result.occurrenceCount).toBe(5);
    expect(result.variables).toEqual([
      { raw: "[ROL]", name: "rol" },
      { raw: "<TEMA>", name: "tema" },
      { raw: "{audiencia}", name: "audiencia" },
      { raw: "[TONO DE VOZ]", name: "tono_de_voz" },
      { raw: "[INSERT TOPIC HERE]", name: "topic" },
    ]);
  });

  it("no toca variables canónicas y unifica con placeholders equivalentes", () => {
    const body = "Hola {{tema}} y [TEMA] y [Tema aquí].";
    const result = detectPlaceholders(body);
    expect(result.converted).toBe("Hola {{tema}} y {{tema}} y {{tema}}.");
    expect(result.uniqueCount).toBe(1);
  });

  it("ignora bloques de código cercados", () => {
    const body = "```json\n{\"nombre\": \"x\"}\n[TEMA]\n```\nUsá [TEMA] acá.";
    const result = detectPlaceholders(body);
    expect(result.converted).toBe(
      "```json\n{\"nombre\": \"x\"}\n[TEMA]\n```\nUsá {{tema}} acá."
    );
    expect(result.candidates).toHaveLength(1);
  });

  it("no confunde links markdown, citas, checkboxes, etiquetas HTML ni JSON", () => {
    const body = [
      "Mirá [documentación](https://ejemplo.com) y [1] y [x].",
      'Un JSON {"clave": "valor"} y otro { "a": 1 }.',
      "Etiquetas <div> y <span class=\"x\">, código `${VAR}` y objeto{clave}.",
      "Un email <nombre@ejemplo.com> y una comparación a < b > c.",
    ].join("\n");
    const result = detectPlaceholders(body);
    expect(result.candidates).toEqual([]);
    expect(result.converted).toBe(body);
  });

  it("no modifica texto normal ni placeholders de una sola letra o numéricos", () => {
    const body = "Escribí un resumen ejecutivo en 3 párrafos. [2] [a] {x} <b>";
    const result = detectPlaceholders(body);
    expect(result.candidates).toEqual([]);
    expect(result.converted).toBe(body);
  });

  it("reconoce placeholders entre signos de puntuación", () => {
    const body = "Hola [NOMBRE], ¿cómo estás? Tema: <TEMA>; público: {Audiencia}.";
    expect(detectPlaceholders(body).converted).toBe(
      "Hola {{nombre}}, ¿cómo estás? Tema: {{tema}}; público: {{audiencia}}."
    );
  });

  it("conserva variables canónicas con mayúsculas o espacios", () => {
    const body = "Hola {{Nombre}} y {{ tono de voz }}";
    expect(detectPlaceholders(body).converted).toBe(body);
    expect(extractVariables(body)).toEqual([
      { name: "nombre", count: 1 },
      { name: "tono_de_voz", count: 1 },
    ]);
  });
});
