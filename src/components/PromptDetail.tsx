import { useEffect, useRef, useState } from 'react'
import { copyText } from '../lib/clipboard'
import { formatMonthYear } from '../lib/time'
import type { Prompt } from '../types'
import { ActionButton } from './ActionButton'
import { IconCheck, IconCopy, IconEdit, IconTrash } from './icons'
import { TagList } from './TagPill'

type PromptDetailProps = {
  prompt: Prompt
  onEdit: () => void
  onDelete: () => void
}

type CopyState = 'idle' | 'copied' | 'error'

export function PromptDetail({ prompt, onEdit, onDelete }: PromptDetailProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const resetTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    }
  }, [])

  async function handleCopy() {
    const copied = await copyText(prompt.content)
    setCopyState(copied ? 'copied' : 'error')

    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    resetTimer.current = window.setTimeout(() => setCopyState('idle'), 1600)
  }

  const copyLabel = copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Error' : 'Copy'

  return (
    <section className="flex min-h-0 flex-1 flex-col px-10 py-8">
      <div className="flex shrink-0 items-end justify-between gap-6 border-b border-stone-900 pb-5">
        <h2 className="min-w-0 truncate text-2xl font-extrabold tracking-tight text-white">
          {prompt.title}
        </h2>

        <span className="shrink-0 pb-1 text-[10px] uppercase tracking-[0.18em] text-stone-400">
          {formatMonthYear(prompt.createdAt)}
        </span>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto py-6">
        <p className="max-w-4xl whitespace-pre-wrap break-words text-sm font-light leading-[1.85] text-stone-300">
          {prompt.content || 'This prompt has no content yet. Use Edit to add it.'}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-stone-900 pt-5">
        <TagList tags={prompt.tags} max={3} expandable />

        <div className="flex items-center gap-2">
          <ActionButton onClick={onEdit}>
            <IconEdit className="size-3" aria-hidden="true" />
            Edit
          </ActionButton>
          <ActionButton
            onClick={() => void handleCopy()}
            title="Copy prompt to clipboard"
            aria-live="polite"
          >
            {copyState === 'copied' ? (
              <IconCheck className="size-3 text-accent" aria-hidden="true" />
            ) : (
              <IconCopy className="size-3" aria-hidden="true" />
            )}
            {copyLabel}
          </ActionButton>
          <ActionButton tone="danger" onClick={onDelete}>
            <IconTrash className="size-3" aria-hidden="true" />
            Delete
          </ActionButton>
        </div>
      </div>
    </section>
  )
}
