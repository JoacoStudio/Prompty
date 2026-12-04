import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { formatMonthYear } from '../lib/time'
import type { Project, Prompt, PromptDraft } from '../types'
import { ActionButton } from './ActionButton'
import { IconClose } from './icons'

type PromptFormProps = {
  prompt: Prompt | null
  projects: Project[]
  defaultProjectId: string | null
  onSave: (draft: PromptDraft) => void
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}

const labelTextClass = 'text-[10px] uppercase tracking-widest text-stone-400'

export function PromptForm({
  prompt,
  projects,
  defaultProjectId,
  onSave,
  onCancel,
  onDirtyChange,
}: PromptFormProps) {
  const initialTitle = prompt?.title ?? ''
  const initialContent = prompt?.content ?? ''
  const initialProjectId = prompt?.projectId ?? defaultProjectId ?? ''
  const initialTags = prompt?.tags ?? []

  const [title, setTitle] = useState(initialTitle)
  const [content, setContent] = useState(initialContent)
  const [tags, setTags] = useState<string[]>(prompt ? [...prompt.tags] : [])
  const [tagInput, setTagInput] = useState('')
  const [projectId, setProjectId] = useState(initialProjectId)
  const [error, setError] = useState('')
  const tagInputRef = useRef<HTMLInputElement>(null)

  const dirty =
    title !== initialTitle ||
    content !== initialContent ||
    projectId !== initialProjectId ||
    tagInput.trim() !== '' ||
    tags.length !== initialTags.length ||
    tags.some((tag, index) => tag !== initialTags[index])

  useEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])

  function addTag(rawValue: string) {
    const value = rawValue.trim().replace(/,+$/, '')
    if (!value) return

    setTags((current) =>
      current.some((tag) => tag.toLowerCase() === value.toLowerCase())
        ? current
        : [...current, value],
    )
    setTagInput('')
    window.requestAnimationFrame(() => {
      if (tagInputRef.current) tagInputRef.current.scrollLeft = 0
    })
  }

  function handleTagKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') return

    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag(tagInput)
      return
    }

    if (event.key === 'Backspace' && tagInput === '' && tags.length > 0) {
      setTags((current) => current.slice(0, -1))
    }
  }

  function handleFormKeyDown(event: ReactKeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
      return
    }

    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      event.currentTarget.requestSubmit()
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanTitle = title.trim()
    const cleanContent = content.trim()

    if (!cleanTitle) {
      setError('A title is required.')
      return
    }

    if (!cleanContent) {
      setError('Prompt content is required.')
      return
    }

    const pendingTag = tagInput.trim()
    const finalTags =
      pendingTag && !tags.some((tag) => tag.toLowerCase() === pendingTag.toLowerCase())
        ? [...tags, pendingTag]
        : tags

    onSave({
      title: cleanTitle,
      content: cleanContent,
      tags: finalTags,
      projectId: projectId || null,
    })
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col px-10 py-8">
      <form
        onSubmit={handleSubmit}
        onKeyDown={handleFormKeyDown}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex shrink-0 items-end justify-between gap-6 border-b border-stone-900 pb-5">
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={90}
            placeholder="Prompt title"
            aria-label="Prompt title"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-2xl font-extrabold tracking-tight text-white outline-none placeholder:text-stone-700"
          />

          <span className="shrink-0 pb-1 text-[10px] uppercase tracking-[0.18em] text-stone-400">
            {prompt ? formatMonthYear(prompt.createdAt) : 'New'}
          </span>
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto py-6">
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write the instructions you want to reuse..."
            aria-label="Prompt content"
            spellCheck={false}
            className="scroll-thin h-full min-h-[240px] w-full resize-none bg-transparent text-sm font-light leading-[1.85] text-stone-300 outline-none placeholder:text-stone-500"
          />
        </div>

        <div className="flex shrink-0 flex-col gap-4 border-t border-stone-900 pt-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
              <span className={labelTextClass}>Tags</span>

              <div className="flex min-h-9 flex-wrap items-center gap-1.5 border border-stone-800 bg-stone-950 px-2 py-1.5 focus-within:border-accent">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex h-6 items-center gap-1 border border-stone-700 px-2 text-[10px] text-stone-300"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() =>
                        setTags((current) => current.filter((item) => item !== tag))
                      }
                      aria-label={`Remove ${tag}`}
                      className="text-stone-500 transition-colors hover:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                    >
                      <IconClose className="size-2.5" aria-hidden="true" />
                    </button>
                  </span>
                ))}

                <input
                  ref={tagInputRef}
                  value={tagInput}
                  onChange={(event) => setTagInput(event.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={() => addTag(tagInput)}
                  placeholder={tags.length === 0 ? 'Type a tag and press Enter' : 'Add tag'}
                  spellCheck={false}
                  className="min-w-[140px] flex-1 bg-transparent text-sm font-light text-white outline-none placeholder:text-stone-500"
                />
              </div>
            </div>

            <label className="flex w-44 shrink-0 flex-col gap-1.5">
              <span className={labelTextClass}>Project</span>
              <select
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
                className="h-9 w-full cursor-pointer border border-stone-800 bg-stone-950 px-2 text-xs text-white outline-none transition-colors focus:border-accent"
              >
                <option value="" className="bg-stone-950">
                  No project
                </option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id} className="bg-stone-950">
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <p role="alert" className="text-[10px] text-red-400">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[10px] font-light text-stone-400">
              Ctrl + Enter to save · Esc to cancel
            </p>

            <div className="flex items-center gap-2">
              <ActionButton onClick={onCancel}>Cancel</ActionButton>
              <ActionButton type="submit" tone="solid">
                {prompt ? 'Save changes' : 'Create prompt'}
              </ActionButton>
            </div>
          </div>
        </div>
      </form>
    </section>
  )
}
