import { APP_NAME } from '@/shared/constants/app'

export function AppLogo() {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.svg" alt="" className="h-9 w-9 rounded-xl" />
      <div>
        <p className="text-sm font-semibold tracking-tight text-[var(--text)]">
          {APP_NAME}
        </p>
        <p className="text-xs text-[var(--muted)]">Offline first</p>
      </div>
    </div>
  )
}
