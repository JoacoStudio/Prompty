export type Prompt = {
  id: string
  title: string
  content: string
  tags: string[]
  projectId: string | null
  createdAt: string
  updatedAt: string
}

export type Project = {
  id: string
  name: string
  createdAt: string
}

export type PromptDraft = {
  title: string
  content: string
  tags: string[]
  projectId: string | null
}

export type PersistedState = {
  version: 1
  userName: string
  prompts: Prompt[]
  projects: Project[]
  selectedPromptId: string | null
}
