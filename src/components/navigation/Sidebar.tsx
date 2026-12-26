import { NavLink } from 'react-router'
import { AppLogo } from '@/components/common/AppLogo'
import { NavIcon } from '@/components/navigation/NavIcons'
import { DESKTOP_NAV } from '@/shared/constants/navigation'
import { cn } from '@/shared/utils/cn'

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh border-r border-[var(--border)] bg-[var(--surface)] lg:flex lg:flex-col">
      <div className="px-5 py-6">
        <AppLogo />
      </div>
      <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 px-3">
        {DESKTOP_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]',
              )
            }
          >
            <NavIcon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
