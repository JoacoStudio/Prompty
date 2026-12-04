import { IconDocument } from './icons'
import { ActionButton } from './ActionButton'

type EmptyStateProps = {
  onCreate: () => void
  filtered: boolean
}

export function EmptyState({ onCreate, filtered }: EmptyStateProps) {
  return (
    <section className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-10 text-center">
      <div className="flex size-10 items-center justify-center border border-accent/40 text-accent">
        <IconDocument className="size-4" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <p className="text-base font-extrabold text-white">
          {filtered ? 'Nothing here yet' : 'No prompts yet'}
        </p>
        <p className="max-w-xs text-xs font-light leading-relaxed text-stone-400">
          {filtered
            ? 'No prompts match the current filter. Create one or clear it.'
            : 'Create your first prompt and it will show up here.'}
        </p>
      </div>

      <ActionButton onClick={onCreate} className="h-8 px-4">
        New prompt
      </ActionButton>
    </section>
  )
}
