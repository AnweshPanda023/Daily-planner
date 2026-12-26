import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { APP_NAME } from '@/shared/constants/app'
import { getErrorMessage } from '@/shared/errors/AppError'
import { useTheme } from '@/shared/hooks/useTheme'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'
import type { ThemePreference } from '@/shared/types/theme'
import { cn } from '@/shared/utils/cn'

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const services = useServices()
  const pushToast = useToastStore((state) => state.push)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<string | null>(null)

  async function handleExport() {
    const json = await services.backup.exportJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `momentum-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    pushToast({ title: 'Backup exported', tone: 'success' })
  }

  async function handleFile(file: File | undefined) {
    if (!file) return
    try {
      const raw = await file.text()
      services.backup.parse(raw)
      setPendingImport(raw)
    } catch (error) {
      pushToast({
        title: 'Import failed',
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Appearance and local data controls for this device."
      />
      <Card>
        <fieldset>
          <legend className="text-sm font-semibold text-[var(--text)]">Theme</legend>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Choose a light, dark, or system appearance. This preference stays on this device.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {THEME_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  'inline-flex min-h-11 cursor-pointer items-center rounded-xl border px-4 text-sm font-medium',
                  theme === option.value
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--text)]',
                )}
              >
                <input
                  type="radio"
                  name="theme"
                  value={option.value}
                  checked={theme === option.value}
                  onChange={() => setTheme(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Card>
      <Card>
        <h2 className="text-sm font-semibold text-[var(--text)]">Help</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Read or download the Momentum user guide for the features available in this version.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/help">
            <Button variant="secondary">Open help</Button>
          </Link>
          <a
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-white dark:text-[#042f2e]"
            href="/Momentum_User_Guide.pdf"
            download
          >
            Download user guide
          </a>
        </div>
      </Card>
      <Card>
        <h2 className="text-sm font-semibold text-[var(--text)]">Data</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Export or restore a JSON backup of everything stored in IndexedDB.
          {APP_NAME} does not send your data to a server.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void handleExport()}>Export JSON</Button>
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Import JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="sr-only"
            aria-label="Import backup file"
            onChange={(event) => {
              void handleFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </div>
      </Card>
      {pendingImport ? (
        <ConfirmDialog
          open
          title="Replace local data?"
          description="Importing a backup replaces the current tasks, habits, notes, and categories on this device."
          confirmLabel="Import"
          onCancel={() => setPendingImport(null)}
          onConfirm={() => {
            void services.backup
              .importJson(pendingImport)
              .then(() => {
                bumpDataRevision()
                setPendingImport(null)
                pushToast({ title: 'Backup imported', tone: 'success' })
              })
              .catch((error: unknown) => {
                pushToast({
                  title: 'Import failed',
                  description: getErrorMessage(error),
                  tone: 'error',
                })
              })
          }}
        />
      ) : null}
    </div>
  )
}
