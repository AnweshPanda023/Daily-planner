# Momentum — Enhancement Assessment and Implementation Plan

This document records the inspection of the current Momentum v1 codebase and the plan for evolving it into a personal productivity and life-tracking system. Application code is unchanged until this plan is approved.

## 1. Current implementation assessment

Momentum v1 is a working offline-first PWA. The shell, persistence, tasks, dashboard, habits, calendar, analytics, notes, and JSON backup are implemented and covered by unit, component, and Playwright tests.

The architecture already matches the enhancement constraints:

- React 19 + TypeScript strict, Vite, Tailwind v4, React Router
- Dexie 4 / IndexedDB as the source of truth
- Zustand only for theme, toasts, and data-revision UI state
- React Hook Form + Zod, Recharts, vite-plugin-pwa
- Presentation → application → domain ← infrastructure
- UI never imports Dexie; the composition root in `src/app/services.ts` owns the database

The current product answers “what do I need to do?” and partially “what have I accomplished?”. It does not yet answer “am I making progress towards my goals?” because goals, projects, journal, reminders, and time tracking do not exist.

## 2. Existing architecture and database overview

### Layers

| Layer | Location | Role |
| --- | --- | --- |
| Presentation | `src/app`, `src/features`, `src/components` | Routes, pages, layout, UI primitives |
| Application | `src/application` | Task, habit, note, category, dashboard, analytics, backup use cases |
| Domain | `src/domain` | Entities, ports, query/streak/progress/analytics rules, Zod records |
| Infrastructure | `src/infrastructure` | Dexie schema v1–v2, repositories, unit of work |

### Database

- Name: `momentum`
- Version: 2 (`syncStatus` added to every store)
- Stores: `tasks`, `categories`, `habits`, `habitLogs`, `notes`, `subtasks`

### Current task model

| Field | Current value |
| --- | --- |
| priority | `low \| medium \| high` |
| status | `pending \| completed \| archived` |
| dates | `dueDate` ISO datetime, `scheduledDate` `YYYY-MM-DD` |
| missing | project, goal, start date, durations, recurrence, dependencies, in-progress/cancelled |

### Current habit model

Daily or weekly frequency, `targetDays`, archive via `archivedAt`, unique `[habitId+date]` logs, daily/weekly streak rules. No start date, heatmap, or monthly view.

### Current notes model

Title, content, optional `linkedTaskId`. Not date-based. No tags or pins.

### Navigation

Desktop: Dashboard, Tasks, Calendar, Habits, Analytics, Notes, Settings.  
Mobile: Dashboard, Tasks, Calendar, Habits, More.

### Design system

In-house primitives: `Button`, `Card`, `Field`, `PageHeader`, `EmptyState`, `LoadingState`, `ConfirmDialog`, toasts. CSS variables for light/dark. Focus-visible outlines. 44×44 targets on primary controls.

## 3. Features already implemented

- Task create, edit, complete/reopen, soft delete, subtasks, search, status/priority/category filters, due-date and priority sort
- Dashboard totals, completion percent, high-priority today tasks, 7-day deadlines, habit completion
- Habits with duplicate-log prevention, streaks, history, archive
- Calendar day/week/month of `scheduledDate`
- Analytics: daily completion, weekly trend, completed over time, habit consistency, pending/overdue
- Notes CRUD, search, task link
- Theme, JSON export/import with Zod validation and replace-all confirmation
- PWA shell, offline reload, IndexedDB persistence across refresh

## 4. Missing features

### Dashboard

Today’s task list, overdue list, reminders, goals, time spent, weekly overview, multi-type quick add.

### Tasks

Urgent priority; Todo / In Progress / Completed / Cancelled; project and goal links; start date; estimated/actual duration; recurrence; dependencies; Kanban; date filters; drag-and-drop; global quick add; restore from trash.

### Goals and projects

Entire module is absent.

### Habits

Start date, monthly view, completion percentage, calendar heatmap. Editing currently preserves logs, which must remain true.

### Journal

Date-based entries, tags, pins, calendar navigation. Existing notes are not a journal.

### Reminders

Entire module is absent, including in-app notification center and opt-in browser notifications.

### Time tracker

Entire module is absent. No active-timer persistence.

### Analytics

Date-range filter, monthly trends, time by project/category, goal progress, activity heatmaps, habit streaks on the analytics page.

### Navigation

Goals & Projects, Time Tracker, Remember, Daily Journal. Notes currently occupy a primary slot that the new IA does not list.

## 5. Potential architectural problems

| Issue | Why it matters | Plan |
| --- | --- | --- |
| Task status/priority vocabularies differ from the enhancement | Existing IndexedDB rows use `pending`/`archived` | Schema v3 migrates values; UI and queries switch together |
| Backup format is version 1 and lists six stores | New stores would be dropped or rejected | Backup v2; import still accepts v1 and migrates it |
| `DexieUnitOfWork` hardcodes current tables | New entities would be omitted from export/replace | Expand unit of work with each new store |
| Dashboard/analytics assume `pending` means open work | In Progress and Cancelled would be miscounted | Update domain progress rules in Phase 1 |
| Notes are not journal entries | Mixing them would corrupt either model | Keep `notes`; add `journalEntries`; keep Notes reachable |
| No restore UI for soft-deleted tasks/notes | Enhancement asks for restoration | Add trash/restore without hard-deleting history |
| Ten desktop destinations | Sidebar can scroll; mobile bottom bar cannot hold ten items | Desktop sidebar; mobile keeps 4 primaries + More |
| Browser notifications cannot run reliably in the background | Spec must not over-promise | In-app due checks while the app is open; optional Notification API after explicit opt-in |
| Recurring generation can duplicate | Completing twice or importing could clone instances | Generate next occurrence in a transaction keyed by series id + occurrence date |
| Goal progress stored as a field | Would drift from tasks/milestones | Calculate progress in domain services |

## 6. Recommended database schema changes

Keep all existing stores and records. Add schema **version 3** first, then later versions per phase so each migration is reviewable.

### Version 3 — task model expansion (Enhancement Phase 1)

Upgrade existing tasks in place:

- `pending` → `todo`
- `archived` → `cancelled`
- `completed` stays `completed`
- add optional `startDate` (`YYYY-MM-DD`), `estimatedMinutes`, `actualMinutes`, `projectId`, `goalId`, `recurrence`, `dependsOnTaskIds`, `seriesId`, `occurrenceDate`

Indexes to add: `projectId`, `goalId`, `startDate`, `seriesId`.

Keep `priority` values and add `urgent` in validation. Existing low/medium/high remain valid.

### Version 4 — goals and projects (Enhancement Phase 2)

New stores:

- `goals`: `id, status, targetDate, updatedAt, deletedAt, syncStatus`
- `milestones`: `id, goalId, updatedAt, deletedAt, syncStatus`
- `projects`: `id, goalId, status, targetDate, updatedAt, deletedAt, syncStatus`

### Version 5 — habits (Enhancement Phase 3)

Add optional `startDate` on habits. Do not rewrite `habitLogs`.

### Version 6 — journal and reminders (Enhancement Phase 4)

- `journalEntries`: `id, journalDate, pinned, updatedAt, deletedAt, syncStatus` plus multi-entry index `[journalDate+updatedAt]`
- `reminders`: `id, status, dueAt, pinned, updatedAt, deletedAt, syncStatus`

### Version 7 — time tracking (Enhancement Phase 5)

- `timeSessions`: `id, taskId, projectId, startedAt, endedAt, updatedAt, deletedAt, syncStatus`
- At most one record with missing `endedAt`

### Unchanged stores

`notes` remains. Backup/export includes notes so existing user data is never dropped. Notes stay available from More / Settings even after Daily Journal ships.

### Date rules

| Value | Storage |
| --- | --- |
| Journal date, habit log date, task start/scheduled/occurrence dates, goal/project dates | `YYYY-MM-DD` local |
| Reminder due, task due, created/updated/completed/deleted, timer start/end | epoch ms |

## 7. Phased implementation plan

Do not start a phase until the previous phase has typecheck, tests, and a short verification summary. Preserve current behavior unless a listed migration replaces it.

### Enhancement Phase 1 — Tasks, subtasks, dashboard

**Schema:** v3 task migration.

**Domain / application**

- Status transitions: todo ↔ in_progress ↔ completed; cancel; reopen completed/cancelled to todo
- Completing sets `completedAt`; reopening clears it
- Recurrence: on complete, create the next occurrence once per series/date
- Dependencies: block complete when unfinished prerequisites exist
- Derived overdue and today lists

**UI**

- Expand task form and filters
- List + Kanban; calendar already exists and should include new statuses
- Drag-and-drop on Kanban where practical; status control remains available without DnD
- Dashboard: today’s tasks, overdue, completion, habit summary, quick-add task
- Global quick-add task from the shell

**Tests:** status transitions, recurrence generation, migration of `pending`/`archived`, dashboard overdue counts.

**Out of scope this phase:** goals, journal, reminders, timers. Dashboard must not show dead buttons for those.

### Enhancement Phase 2 — Goals and projects

CRUD, milestones, associations, calculated progress from milestones and/or completed tasks. Task form gains project/goal selectors. Dashboard gains active goals.

**Tests:** progress calculation with mixed completed/open tasks and milestones.

### Enhancement Phase 3 — Habit tracker

Start date, completion percentage, weekly/monthly views, heatmap. Keep existing streak rules and log uniqueness. Archive/edit must not rewrite historical logs.

**Tests:** history preservation after edit/archive; percentage and heatmap aggregation.

### Enhancement Phase 4 — Daily journal and Remember

Journal: multiple entries per `YYYY-MM-DD`, tags, pin, search, calendar navigation.  
Reminders: overdue/today/upcoming/pinned/completed, recurrence, in-app due notices. Browser notifications only after Settings opt-in; document that closed-app delivery is not guaranteed.

Notes remain readable and editable.

**Tests:** reminder categorization; journal date grouping; recurrence of reminders.

### Enhancement Phase 5 — Time tracker

Start/stop, one running timer, per-task saved clocks, task/project association, manual entries, edit/delete, daily/weekly summaries. Starting another task pauses the previous clock without resetting it. Active session is written to IndexedDB immediately so refresh restores it. Task `actualMinutes` is derived from sessions when sessions exist.

**Tests:** duration math, single active timer, persistence of an open session.

### Enhancement Phase 6 — Analytics

Date-range filters, monthly trends, time by project/category, goal progress, habit streaks, activity heatmaps. All series from stored records.

**Tests:** range filtering and aggregation against fixture repositories, not hardcoded chart data.

### Enhancement Phase 7 — Backup, safety, PWA, polish

Backup v2 including every store; import v1 and v2; migration tests; trash restore confirmation; notification settings; navigation polish; accessibility and responsive pass; PWA/offline re-check.

**Tests:** import/export of v1 and v2 files; migration does not drop tasks, habits, notes, or logs.

## 8. Compatibility rules

- Never delete the `momentum` database as part of an upgrade.
- Never hard-delete user content during migration.
- Existing backups remain importable.
- Notes, habits, habit logs, categories, tasks, and subtasks survive every phase.
- No sample productivity data.
- No backend, auth, or cloud sync in this enhancement.

## 9. Approval gate

Implementation of Enhancement Phase 1 starts only after this plan is approved. Specs in `docs/SPEC.md`, `docs/ARCHITECTURE.md`, and `docs/PHASES.md` describe the target product and the phase sequence.
