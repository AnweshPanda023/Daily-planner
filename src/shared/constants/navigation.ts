export type NavIconName =
  | 'dashboard'
  | 'tasks'
  | 'calendar'
  | 'habits'
  | 'analytics'
  | 'notes'
  | 'settings'
  | 'help'
  | 'more'

export interface NavItem {
  to: string
  label: string
  icon: NavIconName
}

export const DESKTOP_NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/tasks', label: 'Tasks', icon: 'tasks' },
  { to: '/calendar', label: 'Calendar', icon: 'calendar' },
  { to: '/habits', label: 'Habits', icon: 'habits' },
  { to: '/analytics', label: 'Analytics', icon: 'analytics' },
  { to: '/notes', label: 'Notes', icon: 'notes' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

export const MOBILE_NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/tasks', label: 'Tasks', icon: 'tasks' },
  { to: '/calendar', label: 'Calendar', icon: 'calendar' },
  { to: '/habits', label: 'Habits', icon: 'habits' },
  { to: '/more', label: 'More', icon: 'more' },
]

export const MORE_NAV: NavItem[] = [
  { to: '/analytics', label: 'Analytics', icon: 'analytics' },
  { to: '/notes', label: 'Notes', icon: 'notes' },
  { to: '/help', label: 'Help', icon: 'help' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]
