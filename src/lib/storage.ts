import type { PersistedState, Project, Prompt } from '../types'

const STORAGE_KEY = 'prompty:v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function readTags(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  const tags = value
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.trim())
    .filter(Boolean)

  return [...new Set(tags)]
}

function readProject(value: unknown): Project | null {
  if (!isRecord(value)) return null

  const id = readString(value.id).trim()
  const name = readString(value.name).trim()
  if (!id || !name) return null

  return {
    id,
    name,
    createdAt: readString(value.createdAt, new Date().toISOString()),
  }
}

function readPrompt(value: unknown, projectIds: Set<string>): Prompt | null {
  if (!isRecord(value)) return null

  const id = readString(value.id).trim()
  const title = readString(value.title).trim()
  if (!id || !title) return null

  const projectId = readString(value.projectId)
  const createdAt = readString(value.createdAt, new Date().toISOString())

  return {
    id,
    title,
    content: readString(value.content),
    tags: readTags(value.tags),
    projectId: projectIds.has(projectId) ? projectId : null,
    createdAt,
    updatedAt: readString(value.updatedAt, createdAt),
  }
}

export function createEmptyState(): PersistedState {
  return {
    version: 1,
    userName: '',
    prompts: [],
    projects: [],
    selectedPromptId: null,
  }
}

export function sanitizeState(value: unknown): PersistedState | null {
  if (!isRecord(value)) return null
  if (!Array.isArray(value.prompts) || !Array.isArray(value.projects)) return null

  const projects = value.projects
    .map(readProject)
    .filter((project): project is Project => project !== null)

  const projectIds = new Set(projects.map((project) => project.id))

  const prompts = value.prompts
    .map((prompt) => readPrompt(prompt, projectIds))
    .filter((prompt): prompt is Prompt => prompt !== null)

  const requestedSelection = readString(value.selectedPromptId)
  const selectedPromptId = prompts.some((prompt) => prompt.id === requestedSelection)
    ? requestedSelection
    : (prompts[0]?.id ?? null)

  const userName = readString(value.userName).trim()

  return {
    version: 1,
    userName,
    prompts,
    projects,
    selectedPromptId,
  }
}

function backupCorruptState(raw: string): void {
  try {
    window.localStorage.setItem(`${STORAGE_KEY}:corrupt`, raw)
  } catch {
    // The corrupt payload is already unreadable; never fail the app over a backup.
  }
}

export function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyState()

    try {
      const parsed = sanitizeState(JSON.parse(raw))
      if (parsed) return parsed
    } catch {
      // Fall through to the corrupt-state backup below.
    }

    backupCorruptState(raw)
    return createEmptyState()
  } catch {
    return createEmptyState()
  }
}

export function saveState(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    // Storage can fail in private mode or when the quota is exhausted.
    return false
  }
}

export function serializeState(state: PersistedState): string {
  return JSON.stringify(state, null, 2)
}

export function parseStateFile(text: string): PersistedState | null {
  try {
    return sanitizeState(JSON.parse(text))
  } catch {
    return null
  }
}

export function resetStoredState(): PersistedState {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }

  return createEmptyState()
}
