import { describe, expect, it } from "vitest";
import {
  DEFAULT_FOLDER,
  addFolderToList,
  deleteFolder,
  ensureDefaultFolder,
  folderCounts,
  renameFolder,
} from "./folders";
import type { PromptItem } from "./types";

function prompt(id: string, folder: string): PromptItem {
  return { id, title: id, body: "", folder, tags: [], isDraft: false, updatedAt: 0 };
}

describe("folders", () => {
  it("asegura General y carpetas usadas por prompts", () => {
    expect(ensureDefaultFolder(["Marketing"], [prompt("a", "Ventas")])).toEqual([
      "General",
      "Marketing",
      "Ventas",
    ]);
    expect(ensureDefaultFolder(["General", "general"], [])).toEqual(["General"]);
  });

  it("cuenta prompts por carpeta sin distinguir mayúsculas", () => {
    const list = folderCounts(["General", "Marketing"], [prompt("a", "general"), prompt("b", "Marketing"), prompt("c", "Marketing")]);
    expect(list).toEqual([
      { name: "General", count: 1 },
      { name: "Marketing", count: 2 },
    ]);
  });

  it("agrega carpetas válidas y rechaza vacías o duplicadas", () => {
    expect(addFolderToList(["General"], "  Ventas ")).toMatchObject({ ok: true, name: "Ventas", folders: ["General", "Ventas"] });
    expect(addFolderToList(["General"], "  ").ok).toBe(false);
    expect(addFolderToList(["General", "Ventas"], "ventas").ok).toBe(false);
  });

  it("renombra carpeta y mueve sus prompts", () => {
    const res = renameFolder(["General", "Ventas"], [prompt("a", "Ventas")], "Ventas", "Clientes");
    expect(res.ok).toBe(true);
    expect(res.folders).toEqual(["General", "Clientes"]);
    expect(res.prompts[0].folder).toBe("Clientes");
    expect(res.name).toBe("Clientes");
  });

  it("rechaza renombrar General, nombres vacíos o duplicados", () => {
    expect(renameFolder(["General"], [], "General", "Otro").ok).toBe(false);
    expect(renameFolder(["General", "Ventas"], [], "Ventas", " ").ok).toBe(false);
    expect(renameFolder(["General", "Ventas"], [], "Ventas", "general").ok).toBe(false);
  });

  it("elimina carpeta moviendo sus prompts a General y no permite borrar General", () => {
    const res = deleteFolder(["General", "Ventas"], [prompt("a", "Ventas"), prompt("b", "General")], "Ventas");
    expect(res.ok).toBe(true);
    expect(res.folders).toEqual(["General"]);
    expect(res.prompts.map((p) => p.folder)).toEqual(["General", "General"]);
    expect(deleteFolder(["General"], [], DEFAULT_FOLDER).ok).toBe(false);
  });
});
