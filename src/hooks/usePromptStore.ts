import { useCallback, useEffect, useMemo, useState } from 'react'
import { createDemoState } from '../data/seed'
import { createId } from '../lib/id'
import { loadState, parseStateFile, resetStoredState, saveState } from '../lib/storage'
import type { PersistedState, Prompt, PromptDraft } from '../types'

export type ImportResult = {
  ok: boolean
  error?: string
}

export function usePromptStore() {
  const [state, setState] = useState<PersistedState>(() => loadState())
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    setStorageError(!saveState(state))
  }, [state])

  const selectedPrompt = useMemo(
    () => state.prompts.find((prompt) => prompt.id === state.selectedPromptId) ?? null,
    [state.prompts, state.selectedPromptId],
  )

  const selectPrompt = useCallback((id: string | null) => {
    setState((current) => ({ ...current, selectedPromptId: id }))
  }, [])

  const addPrompt = useCallback((draft: PromptDraft): Prompt => {
    const now = new Date().toISOString()
    const prompt: Prompt = {
      id: createId('prompt'),
      ...draft,
      createdAt: now,
      updatedAt: now,
    }

    setState((current) => ({
      ...current,
      prompts: [prompt, ...current.prompts],
      selectedPromptId: prompt.id,
    }))

    return prompt
  }, [])

  const updatePrompt = useCallback((id: string, draft: PromptDraft) => {
    setState((current) => ({
      ...current,
      prompts: current.prompts.map((prompt) =>
        prompt.id === id
          ? { ...prompt, ...draft, updatedAt: new Date().toISOString() }
          : prompt,
      ),
    }))
  }, [])

  const deletePrompt = useCallback((id: string) => {
    setState((current) => {
      const prompts = current.prompts.filter((prompt) => prompt.id !== id)
      const selectedPromptId =
        current.selectedPromptId === id
          ? (prompts[0]?.id ?? null)
          : current.selectedPromptId

      return { ...current, prompts, selectedPromptId }
    })
  }, [])

  const setUserName = useCallback((userName: string) => {
    setState((current) => ({ ...current, userName: userName.trim() }))
  }, [])

  const addProject = useCallback((name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return

    setState((current) => ({
      ...current,
      projects: [
        ...current.projects,
        {
          id: createId('project'),
          name: trimmed,
          createdAt: new Date().toISOString(),
        },
      ],
    }))
  }, [])

  const renameProject = useCallback((id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return

    setState((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === id ? { ...project, name: trimmed } : project,
      ),
    }))
  }, [])

  const deleteProject = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      projects: current.projects.filter((project) => project.id !== id),
      prompts: current.prompts.map((prompt) =>
        prompt.projectId === id ? { ...prompt, projectId: null } : prompt,
      ),
    }))
  }, [])

  const importState = useCallback((text: string): ImportResult => {
    const parsed = parseStateFile(text)
    if (!parsed) {
      return { ok: false, error: 'That file is not a valid Prompty backup.' }
    }

    setState(parsed)
    return { ok: true }
  }, [])

  const loadDemoData = useCallback(() => {
    setState((current) => ({ ...createDemoState(), userName: current.userName }))
  }, [])

  const resetData = useCallback(() => {
    const fresh = resetStoredState()
    setState((current) => ({ ...fresh, userName: current.userName }))
  }, [])

  return {
    state,
    selectedPrompt,
    storageError,
    selectPrompt,
    addPrompt,
    updatePrompt,
    deletePrompt,
    setUserName,
    addProject,
    renameProject,
    deleteProject,
    importState,
    loadDemoData,
    resetData,
  }
}

export type PromptStore = ReturnType<typeof usePromptStore>
