import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  getAppServices,
  peekAppServices,
  type AppServices,
} from '@/app/services'
import { ServicesContext } from '@/app/services-context-value'
import { LoadingState } from '@/components/ui/LoadingState'
import { getErrorMessage } from '@/shared/errors/AppError'

interface ServicesProviderProps {
  children: ReactNode
}

export function ServicesProvider({ children }: ServicesProviderProps) {
  const [services, setServices] = useState<AppServices | null>(peekAppServices)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getAppServices()
      .then((value) => {
        if (!cancelled) setServices(value)
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(getErrorMessage(caught))
      })
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo(() => services, [services])

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h1 className="text-xl font-semibold">Local storage unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{error}</p>
        </div>
      </div>
    )
  }

  if (!value) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <LoadingState label="Opening local storage" />
      </div>
    )
  }

  return (
    <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>
  )
}
