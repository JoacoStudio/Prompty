import { useEffect, useId, useRef, type ReactNode } from 'react'
import { IconClose } from './icons'

type ModalProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: string
}

const modalStack: symbol[] = []

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  width = 'max-w-2xl',
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const modalId = useRef(Symbol('modal'))
  const titleId = useId()
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return

    const id = modalId.current
    modalStack.push(id)
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current

    const getFocusable = (): HTMLElement[] => {
      if (!dialog) return []

      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null)
    }

    const focusFirst = () => {
      const items = getFocusable()
      const target = items[0] ?? dialog
      target?.focus()
    }

    const frame = window.requestAnimationFrame(focusFirst)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== id) return

      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab') return

      const items = getFocusable()
      if (!dialog || items.length === 0) {
        event.preventDefault()
        dialog?.focus()
        return
      }

      const first = items[0]
      const last = items[items.length - 1]

      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('keydown', handleKeyDown)

      const index = modalStack.indexOf(id)
      if (index >= 0) modalStack.splice(index, 1)

      previousFocus?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-[90vh] w-full ${width} flex-col border border-stone-800 bg-stone-950 shadow-2xl outline-none`}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-stone-900 px-6 py-4">
          <h2
            id={titleId}
            className="text-xs font-extrabold uppercase tracking-[0.18em] text-white"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-stone-400 transition-colors hover:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
          >
            <IconClose className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>

        {footer && (
          <footer className="flex shrink-0 justify-end gap-2 border-t border-stone-900 px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  )
}
