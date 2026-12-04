import { getCurrentWindow } from '@tauri-apps/api/window'

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

export async function runWindowAction(
  action: 'close' | 'minimize' | 'maximize',
): Promise<void> {
  if (!isTauriRuntime()) return

  try {
    const appWindow = getCurrentWindow()

    if (action === 'close') await appWindow.close()
    else if (action === 'minimize') await appWindow.minimize()
    else await appWindow.toggleMaximize()
  } catch {
    // Window controls are only available inside the Tauri shell.
  }
}
