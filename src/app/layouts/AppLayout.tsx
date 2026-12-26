import { Outlet } from 'react-router'
import { BottomNav } from '@/components/navigation/BottomNav'
import { Sidebar } from '@/components/navigation/Sidebar'
import { FloatingTimer } from '@/components/timer/FloatingTimer'
import { useLocalDateChange } from '@/shared/hooks/useLocalDateChange'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'

export function AppLayout() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  useLocalDateChange()

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--surface)] focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[240px_1fr]">
        {isDesktop ? <Sidebar /> : null}
        <div className="flex min-h-dvh flex-col">
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(13.5rem+env(safe-area-inset-bottom))] pt-6 outline-none sm:px-6 lg:px-8 lg:pb-28"
          >
            <Outlet />
          </main>
        </div>
      </div>
      <FloatingTimer />
      {isDesktop ? null : <BottomNav />}
    </div>
  )
}
