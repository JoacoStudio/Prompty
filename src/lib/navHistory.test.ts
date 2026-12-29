import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT, initialHistory, moveHistory, pushHistory, type NavSnapshot } from "./navHistory";

function snap(section: NavSnapshot["section"], selectedId: string | null = null, folder: string | null = null): NavSnapshot {
  return { section, selectedId, folder };
}

describe("navHistory", () => {
  it("no duplica el snapshot actual", () => {
    let h = initialHistory(snap("inicio"));
    const same = pushHistory(h, snap("inicio"));
    expect(same).toBe(h);
    h = pushHistory(h, snap("carpetas"));
    expect(h.stack).toHaveLength(2);
    expect(h.idx).toBe(1);
  });

  it("trunca el futuro al empujar después de retroceder", () => {
    let h = initialHistory(snap("inicio"));
    h = pushHistory(h, snap("carpetas"));
    h = pushHistory(h, snap("borrador"));
    const moved = moveHistory(h, 1);
    expect(moved?.snapshot).toEqual(snap("carpetas"));
    h = pushHistory(moved!.history, snap("carpetas", "p1"));
    expect(h.stack).toEqual([snap("inicio"), snap("carpetas"), snap("carpetas", "p1")]);
    expect(h.idx).toBe(2);
  });

  it("respeta el límite de 50 entradas", () => {
    let h = initialHistory(snap("inicio", "0"));
    for (let i = 1; i <= 80; i++) h = pushHistory(h, snap("inicio", String(i)));
    expect(h.stack).toHaveLength(HISTORY_LIMIT);
    expect(h.stack[0].selectedId).toBe("31");
    expect(h.idx).toBe(HISTORY_LIMIT - 1);
  });

  it("moveHistory rechaza índices inválidos o iguales", () => {
    const h = initialHistory(snap("inicio"));
    expect(moveHistory(h, -1)).toBeNull();
    expect(moveHistory(h, 5)).toBeNull();
    expect(moveHistory(h, 0)).toBeNull();
  });
});
