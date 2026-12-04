import { useState } from 'react'

type TagPillProps = {
  label: string
  interactive?: boolean
  title?: string
  onClick?: () => void
}

const pillClass =
  'inline-flex h-6 max-w-full items-center justify-center border border-stone-700 px-2 text-[10px] leading-none text-stone-300'

export function TagPill({ label, interactive = false, title, onClick }: TagPillProps) {
  if (interactive) {
    return (
      <button
        type="button"
        title={title}
        onClick={onClick}
        className={`${pillClass} transition-colors hover:border-accent hover:bg-accent hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
      >
        {label}
      </button>
    )
  }

  return (
    <span title={title} className={pillClass}>
      {label}
    </span>
  )
}

type TagListProps = {
  tags: string[]
  max?: number
  expandable?: boolean
  className?: string
}

export function TagList({ tags, max = 2, expandable = false, className = '' }: TagListProps) {
  const [expanded, setExpanded] = useState(false)

  if (tags.length === 0) return null

  const visibleTags = expanded ? tags : tags.slice(0, max)
  const hiddenCount = tags.length - visibleTags.length
  const hiddenTags = tags.slice(max)

  return (
    <span className={`flex flex-wrap items-center gap-[5px] ${className}`}>
      {visibleTags.map((tag) => (
        <TagPill key={tag} label={tag} />
      ))}

      {hiddenCount > 0 && (
        <TagPill
          label={`+${hiddenCount}`}
          interactive={expandable}
          title={hiddenTags.join(', ')}
          onClick={() => setExpanded(true)}
        />
      )}

      {expanded && tags.length > max && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Show fewer tags"
          className="px-1 text-[10px] text-stone-500 transition-colors hover:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
        >
          -
        </button>
      )}
    </span>
  )
}
