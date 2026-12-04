import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ImportResult } from '../hooks/usePromptStore'
import { serializeState } from '../lib/storage'
import type { PersistedState } from '../types'
import { ActionButton } from './ActionButton'
import { ConfirmDialog } from './ConfirmDialog'
import { IconDownload, IconReset, IconUpload } from './icons'
import { Modal } from './Modal'

type SettingsDialogProps = {
  open: boolean
  state: PersistedState
  onSaveName: (name: string) => void
  onImport: (text: string) => ImportResult
  onLoadDemo: () => void
  onReset: () => void
  onClose: () => void
}

type Message = {
  tone: 'ok' | 'error'
  text: string
}

const inputClass =
  'w-full border border-stone-800 bg-stone-950 px-3 py-2 text-sm font-light text-white outline-none transition-colors placeholder:text-stone-500 focus:border-accent'

const sectionTitleClass = 'text-[10px] uppercase tracking-widest text-stone-400'

const hintClass = 'text-[10px] font-light text-stone-400'

export function SettingsDialog({
  open,
  state,
  onSaveName,
  onImport,
  onLoadDemo,
  onReset,
  onClose,
}: SettingsDialogProps) {
  const [name, setName] = useState(state.userName)
  const [message, setMessage] = useState<Message | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmDemo, setConfirmDemo] = useState(false)
  const [pendingImport, setPendingImport] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return

    setName(state.userName)
    setMessage(null)
    setConfirmReset(false)
    setConfirmDemo(false)
    setPendingImport(null)
  }, [open])

  function handleSaveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = name.trim()
    onSaveName(trimmed)
    setMessage({
      tone: 'ok',
      text: trimmed ? 'Display name updated.' : 'Display name cleared.',
    })
  }

  function handleExport() {
    const blob = new Blob([serializeState(state)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `prompty-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)

    setMessage({ tone: 'ok', text: 'Backup downloaded.' })
  }

  async function handleImport(file: File) {
    try {
      const text = await file.text()
      const result = onImport(text)

      setMessage(
        result.ok
          ? { tone: 'ok', text: 'Backup imported.' }
          : { tone: 'error', text: result.error ?? 'Import failed.' },
      )
    } catch {
      setMessage({ tone: 'error', text: 'Could not read that file.' })
    }
  }

  function handleLoadDemo() {
    onLoadDemo()
    setConfirmDemo(false)
    setMessage({ tone: 'ok', text: 'Demo data loaded.' })
  }

  function handleReset() {
    onReset()
    setConfirmReset(false)
    setMessage({ tone: 'ok', text: 'All prompts and projects were removed.' })
  }

  function closeDialog() {
    if (confirmReset) {
      setConfirmReset(false)
      return
    }

    if (confirmDemo) {
      setConfirmDemo(false)
      return
    }

    if (pendingImport) {
      setPendingImport(null)
      return
    }

    onClose()
  }

  return (
    <>
      <Modal
        open={open}
        title="Settings"
        onClose={closeDialog}
        width="max-w-xl"
        footer={<ActionButton onClick={onClose}>Done</ActionButton>}
      >
        <div className="flex flex-col gap-7">
          <section className="flex flex-col gap-2">
            <h3 className={sectionTitleClass}>Profile</h3>

            <form onSubmit={handleSaveName} className="flex gap-2">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
                aria-label="Display name"
                placeholder="Your name (optional)"
                className={inputClass}
              />
              <ActionButton type="submit" tone="solid" className="h-9 shrink-0 px-4">
                Save
              </ActionButton>
            </form>

            <p className={hintClass}>Shown in the greeting. Leave empty to hide it.</p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className={sectionTitleClass}>Data</h3>

            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={handleExport} className="h-8 gap-1.5 px-3">
                <IconDownload className="size-3" aria-hidden="true" />
                Export backup
              </ActionButton>

              <ActionButton
                onClick={() => fileInputRef.current?.click()}
                className="h-8 gap-1.5 px-3"
              >
                <IconUpload className="size-3" aria-hidden="true" />
                Import backup
              </ActionButton>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setPendingImport(file)
                  event.target.value = ''
                }}
              />
            </div>

            <p className={hintClass}>Backups include prompts, projects and your display name.</p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className={sectionTitleClass}>Sample data</h3>

            <ActionButton
              onClick={() => setConfirmDemo(true)}
              className="h-8 w-fit gap-1.5 px-3"
            >
              Load demo data
            </ActionButton>

            <p className={hintClass}>
              Replaces all current prompts and projects with the example library. Your display
              name is kept.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className={sectionTitleClass}>Danger zone</h3>

            <ActionButton
              tone="danger"
              onClick={() => setConfirmReset(true)}
              className="h-8 w-fit gap-1.5 px-3"
            >
              <IconReset className="size-3" aria-hidden="true" />
              Reset all data
            </ActionButton>

            <p className={hintClass}>
              Deletes every prompt and project. Your display name is kept. This cannot be undone.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className={sectionTitleClass}>About</h3>

            <p className={hintClass}>Prompty v1.0.0 — a local-first prompt library.</p>
            <p className={hintClass}>
              Icons: Solar by 480 Design (CC BY 4.0). Font: JetBrains Mono (SIL OFL 1.1).
            </p>
            <p className={hintClass}>
              Not affiliated with Microsoft Prompty or other products named Prompty.
            </p>
          </section>

          {message && (
            <p
              role="status"
              className={`text-[10px] ${message.tone === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {message.text}
            </p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all data"
        message="This deletes every prompt and project. Your display name is kept. This action cannot be undone."
        confirmLabel="Reset data"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={confirmDemo}
        title="Load demo data"
        message="This replaces all current prompts and projects with the example library. Your display name is kept."
        confirmLabel="Load demo"
        onConfirm={handleLoadDemo}
        onCancel={() => setConfirmDemo(false)}
      />

      <ConfirmDialog
        open={pendingImport !== null}
        title="Import backup"
        message="Importing this backup replaces all current prompts and projects. Export a backup first if you want to keep them."
        confirmLabel="Import"
        onConfirm={() => {
          if (!pendingImport) return
          const file = pendingImport
          setPendingImport(null)
          void handleImport(file)
        }}
        onCancel={() => setPendingImport(null)}
      />
    </>
  )
}
