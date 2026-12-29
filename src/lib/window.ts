import type { MouseEvent as ReactMouseEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

export type ResizeDirection =
  | "North"
  | "South"
  | "East"
  | "West"
  | "NorthEast"
  | "NorthWest"
  | "SouthEast"
  | "SouthWest";

export function inTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function windowAction(action: "minimize" | "close" | "fullscreen"): Promise<boolean | null> {
  if (!inTauri()) return null;
  try {
    const win = getCurrentWindow();
    if (action === "minimize") {
      await win.minimize();
      return null;
    }
    if (action === "close") {
      await win.close();
      return null;
    }
    const fullscreen = await win.isFullscreen();
    await win.setFullscreen(!fullscreen);
    return !fullscreen;
  } catch {
    return null;
  }
}

export function startWindowDrag(e: ReactMouseEvent<HTMLElement>) {
  if (e.button !== 0 || !inTauri()) return;
  if ((e.target as HTMLElement).closest("button")) return;
  void getCurrentWindow().startDragging().catch(() => {});
}

export function toggleWindowMaximize(e: ReactMouseEvent<HTMLElement>) {
  if (!inTauri()) return;
  if ((e.target as HTMLElement).closest("button")) return;
  void getCurrentWindow().toggleMaximize().catch(() => {});
}

export function startWindowResize(e: ReactMouseEvent<HTMLElement>, direction: ResizeDirection) {
  if (e.button !== 0 || !inTauri()) return;
  e.preventDefault();
  void getCurrentWindow().startResizeDragging(direction).catch(() => {});
}
