import { useEffect, type ReactNode } from 'react'
import { ServicesProvider } from '@/app/services-context'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { ToastViewport } from '@/components/ui/ToastViewport'
import { applyTheme, useThemeStore } from '@/shared/stores/themeStore'

interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    applyTheme(theme)

    if (theme !== 'system') {
      return
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])

  return (
    <ErrorBoundary>
      <ServicesProvider>{children}</ServicesProvider>
      <ToastViewport />
    </ErrorBoundary>
  )
}
