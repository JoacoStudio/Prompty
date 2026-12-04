import { isTauriRuntime, runWindowAction } from '../lib/window'
import { IconClose } from './icons'

const controlClass =
  'flex w-11 items-center justify-center text-stone-400 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent'

export function WindowControls() {
  const desktop = isTauriRuntime()

  return (
    <div className="flex items-stretch border-l border-stone-900">
      <button
        type="button"
        title={desktop ? 'Minimize' : 'Minimize (desktop app only)'}
        aria-label="Minimize window"
        onClick={() => void runWindowAction('minimize')}
        onDoubleClick={(event) => event.stopPropagation()}
        className={`${controlClass} hover:bg-stone-900 hover:text-white`}
      >
        <span className="h-px w-2.5 bg-current" aria-hidden="true" />
      </button>

      <button
        type="button"
        title={desktop ? 'Maximize or restore' : 'Maximize (desktop app only)'}
        aria-label="Maximize or restore window"
        onClick={() => void runWindowAction('maximize')}
        onDoubleClick={(event) => event.stopPropagation()}
        className={`${controlClass} hover:bg-stone-900 hover:text-white`}
      >
        <span className="size-2.5 border border-current" aria-hidden="true" />
      </button>

      <button
        type="button"
        title={desktop ? 'Close' : 'Close (desktop app only)'}
        aria-label="Close window"
        onClick={() => void runWindowAction('close')}
        onDoubleClick={(event) => event.stopPropagation()}
        className={`${controlClass} hover:bg-red-600 hover:text-white`}
      >
        <IconClose className="size-3" aria-hidden="true" />
      </button>
    </div>
  )
}
