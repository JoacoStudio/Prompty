import { useCallback, useEffect, useMemo, useState } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog'
import { EmptyState } from './components/EmptyState'
import { Header } from './components/Header'
import { ProjectsDialog } from './components/ProjectsDialog'
import { PromptDetail } from './components/PromptDetail'
import { PromptForm } from './components/PromptForm'
import { SettingsDialog } from './components/SettingsDialog'
import { Sidebar } from './components/Sidebar'
import { usePromptStore } from './hooks/usePromptStore'
import type { Project, Prompt, PromptDraft } from './types'

type ComposeMode = 'create' | 'edit' | null

type PendingIntent = { type: 'select'; promptId: string } | { type: 'create' } | null

function promptMatchesQuery(prompt: Prompt, query: string, projects: Project[]): boolean {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return true

  const projectName = projects.find((project) => project.id === prompt.projectId)?.name ?? ''

  return [prompt.title, prompt.content, projectName, ...prompt.tags].some((value) =>
    value.toLowerCase().includes(normalized),
  )
}

export default function App() {
  const store = usePromptStore()

  const [projectFilter, setProjectFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [composeMode, setComposeMode] = useState<ComposeMode>(null)
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null)
  const [draftDirty, setDraftDirty] = useState(false)
  const [pendingIntent, setPendingIntent] = useState<PendingIntent>(null)
  const [deleteTarget, setDeleteTarget] = useState<Prompt | null>(null)
  const [projectsOpen, setProjectsOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const filteredPrompts = useMemo(
    () =>
      store.state.prompts.filter((prompt) => {
        if (projectFilter && prompt.projectId !== projectFilter) return false
        return promptMatchesQuery(prompt, searchQuery, store.state.projects)
      }),
    [store.state.prompts, store.state.projects, projectFilter, searchQuery],
  )

  const activePrompt =
    filteredPrompts.find((prompt) => prompt.id === store.state.selectedPromptId) ??
    filteredPrompts[0] ??
    null

  const editingPrompt =
    editingPromptId !== null
      ? (store.state.prompts.find((prompt) => prompt.id === editingPromptId) ?? null)
      : null

  const composing = composeMode === 'create' || (composeMode === 'edit' && editingPrompt !== null)

  useEffect(() => {
    if (projectFilter && !store.state.projects.some((project) => project.id === projectFilter)) {
      setProjectFilter('')
    }
  }, [projectFilter, store.state.projects])

  useEffect(() => {
    if (composeMode !== null) return
    if (activePrompt && activePrompt.id !== store.state.selectedPromptId) {
      store.selectPrompt(activePrompt.id)
    }
  }, [activePrompt, composeMode, store.state.selectedPromptId, store.selectPrompt])

  useEffect(() => {
    if (composeMode !== 'edit' || editingPromptId === null) return
    if (store.state.prompts.some((prompt) => prompt.id === editingPromptId)) return

    setComposeMode(null)
    setEditingPromptId(null)
    setDraftDirty(false)
  }, [composeMode, editingPromptId, store.state.prompts])

  const startCreate = useCallback(() => {
    setComposeMode('create')
    setEditingPromptId(null)
    setDraftDirty(false)
  }, [])

  const cancelCompose = useCallback(() => {
    setComposeMode(null)
    setEditingPromptId(null)
    setDraftDirty(false)
  }, [])

  function startEdit(prompt: Prompt) {
    setComposeMode('edit')
    setEditingPromptId(prompt.id)
    setDraftDirty(false)
  }

  function requestSelectPrompt(promptId: string) {
    if (composeMode === 'edit' && editingPromptId === promptId) return

    if (composeMode !== null && draftDirty) {
      setPendingIntent({ type: 'select', promptId })
      return
    }

    cancelCompose()
    store.selectPrompt(promptId)
  }

  function requestNewPrompt() {
    if (composeMode !== null && draftDirty) {
      setPendingIntent({ type: 'create' })
      return
    }

    startCreate()
  }

  function handleDiscardChanges() {
    const intent = pendingIntent
    setPendingIntent(null)
    cancelCompose()

    if (intent?.type === 'select') store.selectPrompt(intent.promptId)
    else if (intent?.type === 'create') startCreate()
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'n') return
      if (
        composeMode !== null ||
        pendingIntent !== null ||
        projectsOpen ||
        settingsOpen ||
        deleteTarget !== null
      ) {
        return
      }

      event.preventDefault()
      startCreate()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [composeMode, pendingIntent, projectsOpen, settingsOpen, deleteTarget, startCreate])

  function handleSave(draft: PromptDraft) {
    let saved: Prompt

    if (composeMode === 'edit' && editingPrompt) {
      store.updatePrompt(editingPrompt.id, draft)
      saved = { ...editingPrompt, ...draft }
    } else {
      saved = store.addPrompt(draft)
    }

    if (projectFilter && draft.projectId !== projectFilter) setProjectFilter('')
    if (searchQuery.trim() && !promptMatchesQuery(saved, searchQuery, store.state.projects)) {
      setSearchQuery('')
    }

    store.selectPrompt(saved.id)
    cancelCompose()
  }

  function handleDeletePrompt() {
    if (!deleteTarget) return

    store.deletePrompt(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-950 font-mono text-white">
      {sidebarOpen && (
        <Sidebar
          prompts={filteredPrompts}
          projects={store.state.projects}
          activePromptId={
            composeMode === 'edit' ? (editingPrompt?.id ?? null) : (activePrompt?.id ?? null)
          }
          projectFilter={projectFilter}
          searchQuery={searchQuery}
          hasAnyPrompts={store.state.prompts.length > 0}
          onProjectFilterChange={setProjectFilter}
          onSearchChange={setSearchQuery}
          onSelect={requestSelectPrompt}
          onNew={requestNewPrompt}
          onOpenProjects={() => setProjectsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onCloseSidebar={() => {
            setSidebarOpen(false)
            setSearchQuery('')
          }}
        />
      )}

      <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-neutral-950">
        <Header
          userName={store.state.userName}
          sidebarOpen={sidebarOpen}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        {store.storageError && (
          <div
            role="alert"
            className="shrink-0 border-b border-red-900/70 bg-red-950/40 px-8 py-2 text-[10px] text-red-300"
          >
            Could not save changes to local storage. Export a backup from Settings before closing.
          </div>
        )}

        {composing ? (
          <PromptForm
            key={composeMode === 'create' ? 'create' : `edit-${editingPrompt?.id ?? 'unknown'}`}
            prompt={composeMode === 'edit' ? editingPrompt : null}
            projects={store.state.projects}
            defaultProjectId={projectFilter || null}
            onSave={handleSave}
            onCancel={cancelCompose}
            onDirtyChange={setDraftDirty}
          />
        ) : activePrompt ? (
          <PromptDetail
            key={activePrompt.id}
            prompt={activePrompt}
            onEdit={() => startEdit(activePrompt)}
            onDelete={() => setDeleteTarget(activePrompt)}
          />
        ) : (
          <EmptyState
            onCreate={requestNewPrompt}
            filtered={Boolean(projectFilter || searchQuery.trim())}
          />
        )}
      </main>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete prompt"
        message={`Delete "${deleteTarget?.title ?? ''}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDeletePrompt}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={pendingIntent !== null}
        title="Discard changes"
        message="You have unsaved changes. Discard them?"
        confirmLabel="Discard"
        onConfirm={handleDiscardChanges}
        onCancel={() => setPendingIntent(null)}
      />

      <ProjectsDialog
        open={projectsOpen}
        projects={store.state.projects}
        prompts={store.state.prompts}
        onAdd={store.addProject}
        onRename={store.renameProject}
        onDelete={store.deleteProject}
        onClose={() => setProjectsOpen(false)}
      />

      <SettingsDialog
        open={settingsOpen}
        state={store.state}
        onSaveName={store.setUserName}
        onImport={store.importState}
        onLoadDemo={store.loadDemoData}
        onReset={store.resetData}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  )
}
