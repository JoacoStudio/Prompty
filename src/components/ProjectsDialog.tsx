import { useEffect, useState, type FormEvent } from 'react'
import type { Project, Prompt } from '../types'
import { ActionButton } from './ActionButton'
import { ConfirmDialog } from './ConfirmDialog'
import { IconEdit, IconTrash } from './icons'
import { Modal } from './Modal'

type ProjectsDialogProps = {
  open: boolean
  projects: Project[]
  prompts: Prompt[]
  onAdd: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onClose: () => void
}

const inputClass =
  'w-full border border-stone-800 bg-stone-950 px-3 py-2 text-sm font-light text-white outline-none transition-colors placeholder:text-stone-500 focus:border-accent'

export function ProjectsDialog({
  open,
  projects,
  prompts,
  onAdd,
  onRename,
  onDelete,
  onClose,
}: ProjectsDialogProps) {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)

  useEffect(() => {
    if (!open) return

    setNewName('')
    setEditingId(null)
    setEditingName('')
    setError('')
    setPendingDelete(null)
  }, [open])

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const name = newName.trim()
    if (!name) return

    if (projects.some((project) => project.name.toLowerCase() === name.toLowerCase())) {
      setError('A project with that name already exists.')
      return
    }

    onAdd(name)
    setNewName('')
    setError('')
  }

  function startEditing(project: Project) {
    setEditingId(project.id)
    setEditingName(project.name)
    setError('')
  }

  function commitEditing() {
    if (!editingId) return

    const name = editingName.trim()
    if (!name) {
      setEditingId(null)
      return
    }

    if (
      projects.some(
        (project) =>
          project.id !== editingId && project.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setError('A project with that name already exists.')
      return
    }

    onRename(editingId, name)
    setEditingId(null)
    setError('')
  }

  function confirmDelete() {
    if (!pendingDelete) return

    onDelete(pendingDelete.id)
    setPendingDelete(null)
  }

  function closeDialog() {
    if (pendingDelete) {
      setPendingDelete(null)
      return
    }

    onClose()
  }

  return (
    <>
      <Modal
        open={open}
        title="Projects"
        onClose={closeDialog}
        width="max-w-xl"
        footer={<ActionButton onClick={onClose}>Done</ActionButton>}
      >
        <div className="flex flex-col gap-4">
          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value)
                setError('')
              }}
              maxLength={60}
              placeholder="New project name"
              aria-label="New project name"
              className={inputClass}
            />
            <ActionButton type="submit" tone="solid" className="h-9 shrink-0 px-4">
              Add
            </ActionButton>
          </form>

          {error && (
            <p role="alert" className="text-[10px] text-red-400">
              {error}
            </p>
          )}

          {projects.length === 0 ? (
            <p className="py-6 text-center text-xs font-light text-stone-400">
              No projects yet. Create one to group your prompts.
            </p>
          ) : (
            <ul className="divide-y divide-stone-900 border-y border-stone-900">
              {projects.map((project) => {
                const count = prompts.filter((prompt) => prompt.projectId === project.id).length

                return (
                  <li key={project.id} className="flex min-h-11 items-center gap-2 py-2">
                    {editingId === project.id ? (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault()
                          commitEditing()
                        }}
                        className="flex flex-1 items-center gap-2"
                      >
                        <input
                          autoFocus
                          value={editingName}
                          onChange={(event) => setEditingName(event.target.value)}
                          onBlur={commitEditing}
                          maxLength={60}
                          aria-label="Project name"
                          className={`${inputClass} h-8 py-1`}
                        />
                        <span className="shrink-0 text-[10px] text-stone-400">
                          {count} {count === 1 ? 'prompt' : 'prompts'}
                        </span>
                      </form>
                    ) : (
                      <>
                        <span className="min-w-0 flex-1 truncate text-sm text-white">
                          {project.name}
                        </span>
                        <span className="shrink-0 text-[10px] text-stone-400">
                          {count} {count === 1 ? 'prompt' : 'prompts'}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditing(project)}
                          aria-label={`Rename ${project.name}`}
                          title="Rename"
                          className="text-stone-400 transition-colors hover:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                        >
                          <IconEdit className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(project)}
                          aria-label={`Delete ${project.name}`}
                          title="Delete"
                          className="text-stone-400 transition-colors hover:text-red-400 focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                        >
                          <IconTrash className="size-3.5" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <p className="text-[10px] font-light text-stone-400">
            Deleting a project keeps its prompts. They move to No project.
          </p>
        </div>
      </Modal>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete project"
        message={`Delete "${pendingDelete?.name ?? ''}"? Its prompts will be kept and moved to No project.`}
        confirmLabel="Delete project"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
