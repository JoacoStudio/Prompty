import { IconSidebarOpen } from './icons'
import { useNow } from '../hooks/useNow'
import { formatClock, getGreeting } from '../lib/time'
import { runWindowAction } from '../lib/window'
import { WindowControls } from './WindowControls'

type HeaderProps = {
  userName: string
  sidebarOpen: boolean
  onOpenSidebar: () => void
}

export function Header({ userName, sidebarOpen, onOpenSidebar }: HeaderProps) {
  const now = useNow()
  const greeting = userName ? `${getGreeting(now)}, ${userName}` : getGreeting(now)

  return (
    <div
      data-tauri-drag-region
      onDoubleClick={() => void runWindowAction('maximize')}
      className="flex h-14 shrink-0 select-none items-stretch justify-between border-b border-stone-900 pl-8"
    >
      <div className="flex min-w-0 items-center gap-3">
        {!sidebarOpen && (
          <button
            type="button"
            title="Open sidebar"
            aria-label="Open sidebar"
            onClick={onOpenSidebar}
            onDoubleClick={(event) => event.stopPropagation()}
            className="flex size-4 shrink-0 items-center justify-center text-stone-400 transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
          >
            <IconSidebarOpen className="size-3.5" aria-hidden="true" />
          </button>
        )}

        <span
          data-tauri-drag-region
          className="min-w-0 truncate text-[10px] uppercase tracking-[0.2em] text-stone-400"
        >
          {greeting}
        </span>
      </div>

      <div className="flex shrink-0 items-stretch">
        <span
          data-tauri-drag-region
          className="flex items-center px-4 text-xs font-light tabular-nums text-stone-400"
        >
          {formatClock(now)}
        </span>

        <WindowControls />
      </div>
    </div>
  )
}
