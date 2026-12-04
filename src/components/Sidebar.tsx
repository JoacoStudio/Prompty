import { useEffect, useRef, useState } from 'react'
import { formatMonthYear } from '../lib/time'
import { runWindowAction } from '../lib/window'
import type { Project, Prompt } from '../types'
import {
  IconAdd,
  IconClose,
  IconFolder,
  IconSearch,
  IconSettings,
  IconSidebarClose,
} from './icons'

type SidebarProps = {
  prompts: Prompt[]
  projects: Project[]
  activePromptId: string | null
  projectFilter: string
  searchQuery: string
  hasAnyPrompts: boolean
  onProjectFilterChange: (projectId: string) => void
  onSearchChange: (query: string) => void
  onSelect: (promptId: string) => void
  onNew: () => void
  onOpenProjects: () => void
  onOpenSettings: () => void
  onCloseSidebar: () => void
}

const squareControlClass =
  'flex size-4 shrink-0 items-center justify-center transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent'

const footerButtonClass =
  'flex h-12 items-center justify-center gap-2 text-[10px] uppercase tracking-[0.16em] text-stone-400 transition-colors hover:bg-stone-900 hover:text-accent focus-visible:bg-stone-900 focus-visible:text-accent focus-visible:outline-none'

export function Sidebar({
  prompts,
  projects,
  activePromptId,
  projectFilter,
  searchQuery,
  hasAnyPrompts,
  onProjectFilterChange,
  onSearchChange,
  onSelect,
  onNew,
  onOpenProjects,
  onOpenSettings,
  onCloseSidebar,
}: SidebarProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  function toggleSearch() {
    if (searchOpen) onSearchChange('')
    setSearchOpen((current) => !current)
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-stone-900 bg-stone-950">
      <header
        data-tauri-drag-region
        onDoubleClick={() => void runWindowAction('maximize')}
        className="flex h-14 shrink-0 select-none items-center justify-between border-b border-stone-900 px-5 py-2.5"
      >
        <div
          data-tauri-drag-region
          className="flex items-center gap-2.5 text-base leading-none text-white"
        >
          <img
            src="/Icono.png"
            alt=""
            draggable={false}
            data-tauri-drag-region
            className="size-5 shrink-0 select-none"
          />
          <span data-tauri-drag-region>
            <span className="font-extrabold">Prompty</span>
          </span>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            title={searchOpen ? 'Close search' : 'Search prompts'}
            aria-label={searchOpen ? 'Close search' : 'Search prompts'}
            aria-pressed={searchOpen}
            onClick={toggleSearch}
            onDoubleClick={(event) => event.stopPropagation()}
            className={`${squareControlClass} ${searchOpen ? 'text-accent' : 'text-stone-400'}`}
          >
            <IconSearch className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Close sidebar"
            aria-label="Close sidebar"
            onClick={onCloseSidebar}
            onDoubleClick={(event) => event.stopPropagation()}
            className={`${squareControlClass} text-stone-400`}
          >
            <IconSidebarClose className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {searchOpen && (
        <div className="flex h-11 shrink-0 items-center gap-3 border-b border-stone-900 px-6">
          <IconSearch className="size-3 shrink-0 text-stone-400" aria-hidden="true" />

          <input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              onSearchChange('')
              setSearchOpen(false)
            }}
            placeholder="Search prompts"
            aria-label="Search prompts"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-stone-500"
          />

          {searchQuery && (
            <button
              type="button"
              title="Clear search"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
              className="shrink-0 text-stone-500 transition-colors hover:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
            >
              <IconClose className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onNew}
        className="flex h-11 shrink-0 items-center gap-3 px-6 text-sm text-white transition-colors hover:bg-stone-900 focus-visible:bg-stone-900 focus-visible:outline-none"
      >
        <IconAdd className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
        New prompt
      </button>

      <div className="flex shrink-0 items-center justify-between gap-3 border-y border-stone-900 px-6 py-2.5">
        <span className="text-[10px] uppercase tracking-[0.22em] text-stone-400">Prompts</span>

        <select
          value={projectFilter}
          onChange={(event) => onProjectFilterChange(event.target.value)}
          aria-label="Filter prompts by project"
          className="max-w-[136px] cursor-pointer truncate border-none bg-transparent text-right text-[10px] uppercase tracking-wider text-stone-400 outline-none transition-colors hover:text-stone-300 focus-visible:text-accent"
        >
          <option value="" className="bg-stone-950 text-stone-300">
            All projects
          </option>
          {projects.map((project) => (
            <option key={project.id} value={project.id} className="bg-stone-950 text-stone-300">
              {project.name}
            </option>
          ))}
        </select>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        {prompts.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-xs text-stone-400">
              {searchQuery
                ? 'No prompts match your search.'
                : hasAnyPrompts
                  ? 'No prompts in this project.'
                  : 'No prompts yet.'}
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="text-[10px] uppercase tracking-[0.16em] text-accent underline underline-offset-4 transition-colors hover:text-accent/80 focus-visible:text-accent/80 focus-visible:outline-none"
              >
                Clear search
              </button>
            ) : (
              <button
                type="button"
                onClick={onNew}
                className="text-[10px] uppercase tracking-[0.16em] text-accent underline underline-offset-4 transition-colors hover:text-accent/80 focus-visible:text-accent/80 focus-visible:outline-none"
              >
                Create one
              </button>
            )}
          </div>
        ) : (
          <ul>
            {prompts.map((prompt, index) => {
              const isActive = prompt.id === activePromptId
              const project = projects.find((item) => item.id === prompt.projectId)

              return (
                <li key={prompt.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(prompt.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex w-full flex-col gap-1 border-b border-l-2 border-stone-900/70 px-6 py-3 text-left transition-colors focus-visible:bg-stone-900 focus-visible:outline-none ${
                      isActive
                        ? 'border-l-accent bg-accent/10'
                        : 'border-l-transparent hover:bg-stone-900/40'
                    }`}
                  >
                    <span className="flex w-full items-center gap-2.5">
                      <span
                        className={`shrink-0 text-[10px] tabular-nums ${
                          isActive ? 'text-accent' : 'text-stone-500'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <span className="min-w-0 flex-1 truncate text-sm text-stone-100">
                        {prompt.title}
                      </span>
                    </span>

                    <span className="flex w-full items-center justify-between gap-3 pl-[22px]">
                      <span className="truncate text-[10px] uppercase tracking-wider text-stone-400">
                        {project?.name ?? 'No project'}
                      </span>

                      <span className="shrink-0 text-[10px] text-stone-400">
                        {formatMonthYear(prompt.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <footer className="grid shrink-0 grid-cols-2 border-t border-stone-900">
        <button
          type="button"
          onClick={onOpenProjects}
          className={`${footerButtonClass} border-r border-stone-900`}
        >
          <IconFolder className="size-3" aria-hidden="true" />
          Projects
        </button>

        <button type="button" onClick={onOpenSettings} className={footerButtonClass}>
          <IconSettings className="size-3" aria-hidden="true" />
          Settings
        </button>
      </footer>
    </aside>
  )
}
