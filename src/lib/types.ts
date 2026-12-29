export type Section = "inicio" | "carpetas" | "borrador" | "ajustes";

export type VariableValues = Record<string, string>;

export interface PromptItem {
  id: string;
  title: string;
  body: string;
  folder: string;
  tags: string[];
  isDraft: boolean;
  updatedAt: number;
  /** Valores cargados para las variables {{...}} del cuerpo. */
  variableValues?: VariableValues;
}

export interface WeeklyCopies {
  /** Lunes de la semana en formato YYYY-MM-DD (hora local). */
  weekStart: string;
  /** Copias por día, índice 0 = lunes … 6 = domingo. */
  days: number[];
}
