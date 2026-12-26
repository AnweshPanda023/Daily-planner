import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppLayout } from '@/app/layouts/AppLayout'
import { AppProviders } from '@/app/providers'
import { NotFoundPage } from '@/app/pages/NotFoundPage'
import { AnalyticsPage } from '@/features/analytics/pages/AnalyticsPage'
import { CalendarPage } from '@/features/calendar/pages/CalendarPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { HabitDetailPage } from '@/features/habits/pages/HabitDetailPage'
import { HabitsPage } from '@/features/habits/pages/HabitsPage'
import { HelpPage } from '@/features/help/pages/HelpPage'
import { MorePage } from '@/features/more/pages/MorePage'
import { NoteCreatePage } from '@/features/notes/pages/NoteCreatePage'
import { NoteEditPage } from '@/features/notes/pages/NoteEditPage'
import { NotesPage } from '@/features/notes/pages/NotesPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { TaskCreatePage } from '@/features/tasks/pages/TaskCreatePage'
import { TaskEditPage } from '@/features/tasks/pages/TaskEditPage'
import { TasksPage } from '@/features/tasks/pages/TasksPage'

export function renderApp(initialPath = '/') {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'tasks', element: <TasksPage /> },
          { path: 'tasks/new', element: <TaskCreatePage /> },
          { path: 'tasks/:id', element: <TaskEditPage /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'habits', element: <HabitsPage /> },
          { path: 'habits/:id', element: <HabitDetailPage /> },
          { path: 'analytics', element: <AnalyticsPage /> },
          { path: 'notes', element: <NotesPage /> },
          { path: 'notes/new', element: <NoteCreatePage /> },
          { path: 'notes/:id', element: <NoteEditPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: 'help', element: <HelpPage /> },
          { path: 'more', element: <MorePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
    { initialEntries: [initialPath] },
  )

  return render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
}

export function renderWithProviders(ui: ReactElement) {
  return render(<AppProviders>{ui}</AppProviders>)
}
