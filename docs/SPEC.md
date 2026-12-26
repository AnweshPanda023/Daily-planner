# Momentum — Product & Technical Specification

**Momentum** is an offline-first personal productivity and life-tracking Progressive Web App. It stores all user data locally in IndexedDB. The architecture is prepared for later cloud synchronization without a rewrite.

This document is the source of truth for scope, behavior, and constraints. Current implementation status and the enhancement sequence live in [PHASES.md](./PHASES.md). Architecture details live in [ARCHITECTURE.md](./ARCHITECTURE.md). The inspection notes and migration plan live in [ENHANCEMENT-PLAN.md](./ENHANCEMENT-PLAN.md).

## 1. Product vision

Momentum helps users answer:

1. What do I need to do?
2. What have I accomplished?
3. Am I making progress towards my goals?

It combines task management, habit tracking, goals, daily journaling, reminders, time tracking, and productivity analytics.

## 2. Goals

- Installable on Android and desktop browsers (Windows, macOS, Linux).
- Fully functional offline after first load.
- Persistent local storage via IndexedDB (Dexie.js).
- Mobile-first, responsive UI with light and dark themes.
- Modular feature architecture that can later accept a sync adapter.
- No backend.

## 3. Non-goals

- Cloud sync, accounts, or multi-device conflict resolution.
- Reliable background or push notifications while the app is closed.
- Collaborative sharing.
- Native app wrappers.

## 4. Technology

| Concern | Choice |
| --- | --- |
| UI | React + TypeScript (strict) |
| Bundler | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Persistence | IndexedDB through Dexie.js |
| UI state | Zustand (never the source of truth for domain data) |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| PWA | vite-plugin-pwa |
| Unit / component tests | Vitest + React Testing Library |
| E2E tests | Playwright |

## 5. Information architecture

### Desktop navigation

Dashboard, My Tasks, Goals & Projects, Calendar, Habits, Time Tracker, Remember, Daily Journal, Analytics, Settings.

### Mobile navigation

Bottom bar: Dashboard, Tasks, Calendar, Habits, More.

More contains Goals & Projects, Time Tracker, Remember, Daily Journal, Analytics, Notes, and Settings.

Notes remain available so existing note records stay reachable. Daily Journal is the date-based writing surface.

### Routes

| Path | Screen |
| --- | --- |
| `/` | Dashboard |
| `/tasks` | Task list / Kanban |
| `/tasks/new` | Create task |
| `/tasks/:id` | Edit task |
| `/goals` | Goals and projects |
| `/goals/:id` | Goal detail |
| `/projects/:id` | Project detail |
| `/calendar` | Calendar |
| `/habits` | Habits |
| `/habits/:id` | Habit detail / history |
| `/time` | Time tracker |
| `/reminders` | Remember |
| `/journal` | Daily journal |
| `/journal/:date` | Journal day |
| `/analytics` | Analytics |
| `/notes` | Notes list (legacy capture, preserved) |
| `/notes/new` | Create note |
| `/notes/:id` | Edit note |
| `/settings` | Theme, notifications, backup, about |

Enhancement routes land with their phase. Until a phase ships, the live application still uses the v1 routes: `/`, `/tasks`, `/calendar`, `/habits`, `/analytics`, `/notes`, `/settings`, `/more`. `scheduledDate` remains the calendar placement field even though the enhancement request did not rename it.

## 6. Database design

Database name: `momentum`. Current schema version is 3. Records use stable UUIDs and timestamps so a future sync adapter can identify and reconcile them.

Existing user data must survive every upgrade. Migrations rewrite values in place and add stores; they do not delete the database.

### Common record fields

- `id: string` (UUID)
- `createdAt: number` (epoch ms)
- `updatedAt: number` (epoch ms)
- `deletedAt?: number` (tombstone; soft delete)
- `syncStatus: local | pending | synced`

### Date and time storage

| Kind | Storage |
| --- | --- |
| Journal date, habit log date, task start/scheduled/occurrence, goal/project dates | `YYYY-MM-DD` in the user's local timezone |
| Reminder due, task due, created/updated/completed/deleted, timer start/end | epoch milliseconds |

### Tasks

| Field | Type | Notes |
| --- | --- | --- |
| title | string | required, trimmed |
| description | string? | |
| categoryId | UUID? | |
| projectId | UUID? | |
| goalId | UUID? | |
| priority | `low \| medium \| high \| urgent` | default `medium` |
| status | `todo \| in_progress \| completed \| cancelled` | default `todo` |
| startDate | `YYYY-MM-DD`? | |
| dueDate | ISO datetime? | |
| scheduledDate | `YYYY-MM-DD`? | calendar placement |
| estimatedMinutes | number? | |
| actualMinutes | number? | derived from time sessions when sessions exist |
| recurrence | object? | see Recurrence |
| seriesId | UUID? | shared by generated occurrences |
| occurrenceDate | `YYYY-MM-DD`? | unique per series |
| dependsOnTaskIds | UUID[]? | unfinished dependencies block completion |
| completedAt | timestamp? | set when status becomes completed; cleared on reopen |
| deletedAt | timestamp? | soft delete |

Indexes: `id`, `status`, `priority`, `categoryId`, `projectId`, `goalId`, `dueDate`, `startDate`, `scheduledDate`, `seriesId`, `updatedAt`, `deletedAt`.

**Migration from v1/v2 values**

- `pending` → `todo`
- `archived` → `cancelled`
- `completed` stays `completed`

### Recurrence

Implemented task recurrence uses a series plus generated occurrences:

- Types: daily, selected weekdays, weekly, monthly, custom interval
- Interval, optional weekdays, start date, timezone, and one optional end condition: an end date or a maximum occurrence count
- Occurrences are tasks with `seriesId` and `occurrenceDate`
- Unique identity is `seriesId + occurrenceDate`
- Catch-up generates at most the last 30 days plus 14 days ahead
- Completing or skipping one occurrence does not change future occurrences
- Recurrence options appear only when creating a new task. Existing tasks do not show recurrence configuration.
- Editing an existing occurrence updates that occurrence. Delete still offers this occurrence, this and future, or the entire series.
- Completed historical occurrences stay intact

Reminder recurrence remains planned with the Remember module.

### Categories

`id`, `name`, `color`, `createdAt`, `updatedAt`.

### Subtasks

`id`, `taskId`, `title`, `completed`, `createdAt`, `updatedAt`, `deletedAt?`.

Indexes: `taskId`, `[taskId+createdAt]`.

### Goals

| Field | Type | Notes |
| --- | --- | --- |
| title | string | required |
| description | string? | |
| startDate | `YYYY-MM-DD`? | |
| targetDate | `YYYY-MM-DD`? | |
| status | `active \| completed \| cancelled` | |
| progress | derived | calculated, not independently edited |

### Milestones

`id`, `goalId`, `title`, `completed`, `dueDate?`, timestamps, `deletedAt?`.

### Projects

| Field | Type | Notes |
| --- | --- | --- |
| name | string | required |
| description | string? | |
| goalId | UUID? | |
| startDate | `YYYY-MM-DD`? | |
| targetDate | `YYYY-MM-DD`? | |
| status | `active \| completed \| cancelled` | |
| progress | derived | completed tasks / visible project tasks |

Goal progress is calculated from milestones when milestones exist; otherwise from associated tasks. Project progress is calculated from project tasks. Cancelled and deleted tasks do not count as completed work.

### Habits

| Field | Type | Notes |
| --- | --- | --- |
| name | string | required |
| description | string? | |
| frequency | `daily \| weekly` | |
| targetDays | number | daily: 1; weekly: 1–7 completions per week |
| startDate | `YYYY-MM-DD`? | streaks and percentages ignore dates before start |
| archivedAt | timestamp? | archive hides the habit; logs stay |

Editing or archiving a habit must not rewrite or delete `habitLogs`.

### HabitLogs

`id`, `habitId`, `date` (`YYYY-MM-DD`), `completed`, `createdAt`, `updatedAt`.

Unique compound index: `[habitId+date]`. Duplicate completion for the same habit and date is rejected.

### Journal entries

| Field | Type | Notes |
| --- | --- | --- |
| journalDate | `YYYY-MM-DD` | required; each entry belongs to one day |
| title | string? | |
| content | string | structured/plain text |
| tags | string[] | |
| pinned | boolean | |

Multiple entries per date are allowed.

### Notes

Existing v1 notes remain: `id`, `title`, `content`, `linkedTaskId?`, timestamps, `deletedAt?`. Notes are not journal entries.

### Reminders

| Field | Type | Notes |
| --- | --- | --- |
| title | string | required |
| description | string? | |
| dueAt | timestamp | required |
| priority | `low \| medium \| high \| urgent` | |
| status | `pending \| completed \| dismissed` | |
| pinned | boolean | |
| recurrence | object? | |

### Time sessions

| Field | Type | Notes |
| --- | --- | --- |
| taskId | UUID? | |
| projectId | UUID? | |
| label | string? | for general activities |
| startedAt | timestamp | |
| endedAt | timestamp? | missing means the timer is active |
| source | `timer \| manual` | |

Only one session may be running. Each task keeps its own paused stopwatch time in IndexedDB. Starting a timer writes the open session immediately.

### Sync preparation (not implemented)

- Stable UUIDs.
- `createdAt` / `updatedAt` on every record.
- Tombstones via `deletedAt` instead of hard deletes for user content.
- `syncStatus` on every store.
- Reserved outbox design described in ARCHITECTURE.md.

## 7. Features

### 7.1 Dashboard

Personalized daily overview:

- Today's tasks
- Completed vs pending/open tasks
- Daily completion percentage
- Overdue tasks
- Upcoming reminders
- Habit completion summary
- Active goals and progress
- Time spent today
- Weekly productivity overview
- Quick-add task, reminder, journal entry, and habit

Quick-add actions appear only after the corresponding module exists. The dashboard stays scannable: summary numbers first, then short lists.

### 7.2 Tasks

Create, edit, soft-delete, restore, complete, reopen, cancel. Subtasks. Dependencies. Recurrence. Search, sort, and filter by priority, status, category, project, and date. List, Kanban, and calendar views. Drag-and-drop where practical. Overdue identification. Quick task creation from the shell.

### 7.3 Goals and projects

Goal and project CRUD, milestones, associations, calculated progress.

### 7.4 Habits

Daily completion, weekly/monthly views, streaks, completion percentage, history, calendar heatmap, weekly targets. Non-daily habits use `targetDays`.

**Streak rules**

- Daily: consecutive calendar days with a completed log, counting backward from today. If today is incomplete, the streak may still include yesterday. A missed yesterday breaks the streak.
- Weekly: consecutive weeks that met `targetDays`. The current week counts only after the target is reached.

### 7.5 Daily journal

Multiple entries per date, date selector, optional title, content, tags, pin, edit, delete, search, calendar navigation, previous-day review.

### 7.6 Remember / reminders

Organize into Overdue, Today, Upcoming, Pinned, and Completed. In-app notifications. Optional browser notifications only after the user enables them in Settings. The app checks due reminders while it is open. Closed-app delivery is not guaranteed.

### 7.7 Time tracker

Implemented as a persistent task focus timer:

- Start, pause, resume, stop, and confirmed reset
- IndexedDB timestamps are the source of truth; a UI interval only refreshes the clock
- One running timer globally. Starting another task pauses the current task and keeps that task’s elapsed time.
- Each task clock is saved locally. Returning to a task on the same day resumes from the saved time unless Reset is used.
- Resume and Reset apply only to today’s clock for the current task.
- When the local date changes, previous-day timers are saved to history, hidden from the live clock, and not carried into the new day. The previous day’s recorded time stays intact.
- Sessions survive refresh, navigation, and PWA restart
- Stop saves the current task time and hides the floating stopwatch. The task clock stays saved for Resume. Reset is the only action that clears today’s clock for that task.
- Starting another task pauses the current timer and starts the new one without a stop prompt.
- Stopping or resetting succeeds if the timed task was deleted. Deleting a timed task saves the active session and clears the stopwatch.
- The floating stopwatch can expand, open full screen, zoom back out, and minimize. Changing primary tabs collapses the expanded or fullscreen timer.
- Manual entries append and do not overwrite history
- Analytics reports focus time from stored sessions

A dedicated Time Tracker page and project association remain planned. Until projects exist, time is grouped by category.

### 7.8 Calendar

Daily, weekly, and monthly views of scheduled tasks, with date navigation. Later phases may also surface reminders and journal days.

### 7.9 Analytics

From real stored data, with date-range filters:

- Daily task completion
- Weekly and monthly task trends
- Completed vs open tasks
- Habit consistency and streaks
- Time by project and category
- Goal progress
- Daily and weekly activity heatmaps

### 7.10 Notes

Existing notes remain creatable, searchable, and linkable to tasks.

### 7.11 Settings / data

- Light / dark / system theme
- Notification opt-in
- JSON export of all local data
- JSON import with schema validation and safe error handling
- Data survives reloads because IndexedDB is the source of truth

## 8. UX requirements

- Minimal, clean, professional visual design
- Consistent spacing and typography
- Responsive layouts; touch targets at least 44×44 CSS pixels on mobile
- Desktop sidebar; mobile bottom navigation plus More
- Light and dark themes with accessible contrast
- Subtle transitions only
- Empty, loading, error, confirmation, toast, and validation states
- Information hierarchy over decoration

## 9. PWA requirements

- Manifest name: Momentum
- Standalone display
- Theme color
- Icons: 64, 192, 512 (`any`) and 512 maskable; Apple touch icon
- Service worker with an offline application shell
- Precache static assets only. Do not cache IndexedDB contents
- User data remains in IndexedDB and is available offline independently of the Cache API

## 10. Backup and data safety

- Export all stores as JSON
- Import validates with Zod before writing
- Backup version 2 includes new stores; version 1 files remain importable and are migrated on read
- Confirm before replace-all import, delete, and other destructive actions
- Soft delete with restoration where the UI exposes trash
- Clear success and error feedback

## 11. Testing requirements

- Task status transitions
- Recurring task generation
- Habit streak calculation and history preservation
- Goal and project progress
- Reminder categorization
- Timer calculations and active-session persistence
- Data import/export, including v1 backups
- Database migrations
- Repository implementations and multi-record transactions
- Component tests for critical UI
- E2E workflows for primary journeys, offline reload, and PWA signals

## 12. Constraints

- Evolve the existing app; do not rewrite it from scratch
- React components never access IndexedDB directly
- Database operations go through repository interfaces
- Business logic does not live in React components
- No `any` unless a third-party type forces a narrow exception
- No mock data as a substitute for persistence
- No backend and no cloud sync
- No placeholder controls that do nothing
