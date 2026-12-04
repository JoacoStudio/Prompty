import type { PersistedState, Project, Prompt } from '../types'

const DEMO_PROJECTS: Project[] = [
  {
    id: 'project-metropolitan',
    name: 'Metropolitan University',
    createdAt: '2024-05-02T10:00:00.000Z',
  },
  {
    id: 'project-personal',
    name: 'Personal',
    createdAt: '2024-01-15T09:00:00.000Z',
  },
  {
    id: 'project-open-source',
    name: 'Open Source',
    createdAt: '2024-03-10T14:30:00.000Z',
  },
]

const DEMO_PROMPTS: Prompt[] = [
  {
    id: 'prompt-metropolitan',
    title: 'Metropolitan University',
    content: `Write the landing page copy for the Metropolitan University 2024 admissions campaign.

Tone: confident, warm and academic, never salesy.
Audience: high school students and their parents.

Deliver:
- A hero headline (max 8 words) and a supporting subheadline (max 25 words).
- Three value pillars: academic excellence, campus life and career outcomes.
- A 60-word program finder intro.
- Two calls to action for the application deadline.
- Meta title (max 60 characters) and meta description (max 155 characters).

Avoid cliches like "unlock your potential". Use concrete, verifiable claims and keep the reading level accessible.`,
    tags: ['Next.js', 'Copywriting', 'Landing Page', 'SEO'],
    projectId: 'project-metropolitan',
    createdAt: '2024-05-08T15:20:00.000Z',
    updatedAt: '2024-05-08T15:20:00.000Z',
  },
  {
    id: 'prompt-button',
    title: 'Button design',
    content: `Design a reusable Button component for a React Native design system.

Requirements:
- Variants: primary, secondary, ghost and destructive.
- Sizes: sm, md and lg with a minimum touch target of 44x44.
- States: default, pressed, focused, loading and disabled.
- Support an optional leading icon and a loading spinner that replaces the label without changing the button width.
- Accept an accessibilityLabel, and announce the loading state to screen readers.
- Use the design tokens for color, radius, spacing and typography; do not hardcode values.
- Export TypeScript types for every prop and include usage examples for each variant.

Return the component, the token mapping and a short accessibility checklist.`,
    tags: [
      'React Native',
      'UI Design',
      'Accessibility',
      'TypeScript',
      'Design Systems',
      'Components',
    ],
    projectId: 'project-personal',
    createdAt: '2024-02-14T10:30:00.000Z',
    updatedAt: '2024-02-18T08:10:00.000Z',
  },
  {
    id: 'prompt-onboarding',
    title: 'Onboarding flow',
    content: `Map a three-step onboarding flow for a habit-tracking mobile app.

For each step include:
- The single job the screen has to do.
- The primary action and the skip path.
- The copy for the title, body and button.
- What we ask for and why, with a privacy rationale for any permission.

Constraints: no more than 12 words per title, no account required before the first habit is created, and every step must be dismissible. Finish with the empty state for the home screen.`,
    tags: ['Product', 'UX Writing', 'Mobile'],
    projectId: 'project-metropolitan',
    createdAt: '2024-06-21T09:15:00.000Z',
    updatedAt: '2024-06-21T09:15:00.000Z',
  },
  {
    id: 'prompt-api-errors',
    title: 'API error messages',
    content: `Audit these API error responses and rewrite them for developers.

For every error provide:
- A stable machine-readable code in SCREAMING_SNAKE_CASE.
- A one-sentence human message that says what happened.
- A next step that tells the developer how to fix it.
- The HTTP status and whether the request can be retried safely.

Never expose stack traces, internal hostnames or raw database errors. Keep messages under 140 characters and include one example request per error.`,
    tags: ['API', 'DX', 'Copywriting', 'Docs'],
    projectId: 'project-open-source',
    createdAt: '2024-07-03T18:40:00.000Z',
    updatedAt: '2024-07-03T18:40:00.000Z',
  },
  {
    id: 'prompt-review',
    title: 'Design review checklist',
    content: `Create a design review checklist for a component library.

Group the checks into accessibility, responsiveness, states, motion, content and API design. Each check must be answerable with yes or no and link to the relevant guideline. Flag the five checks that most often block a release and explain how to verify them in under a minute.`,
    tags: ['Design Systems', 'Review', 'Checklist'],
    projectId: 'project-personal',
    createdAt: '2024-08-12T12:05:00.000Z',
    updatedAt: '2024-08-12T12:05:00.000Z',
  },
]

export function createDemoState(): PersistedState {
  return {
    version: 1,
    userName: '',
    prompts: DEMO_PROMPTS.map((prompt) => ({ ...prompt, tags: [...prompt.tags] })),
    projects: DEMO_PROJECTS.map((project) => ({ ...project })),
    selectedPromptId: 'prompt-button',
  }
}
