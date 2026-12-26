# Momentum — Implementation Phases

Work stops at the end of each phase for typecheck, tests, and review.

## Foundation (complete)

These phases delivered the current working v1 application.

### Phase 1 — Foundation

- Vite + React + TypeScript (strict)
- Tailwind CSS
- React Router
- PWA manifest, icons, service worker, offline shell
- Project folder structure
- Application layout, desktop sidebar, mobile bottom nav
- Light/dark theme
- Vitest + Playwright harness
- Specs in `docs/`

### Phase 2 — Domain and persistence

- Entities, value objects, repository interfaces
- Dexie schema v1 and v2 (`syncStatus`)
- IndexedDB repository implementations
- Database initialization and error handling
- Repository and transaction tests

### Phase 3 — Tasks

- Task CRUD (soft delete), completion, filters, search, sort
- Categories and subtasks
- Task UI and tests

### Phase 4 — Dashboard

- Real IndexedDB-backed metrics
- Today's priorities, upcoming deadlines, habit summary

### Phase 5 — Habits

- Habit CRUD, daily/weekly frequency
- Completion logs, duplicate prevention, streaks, history

### Phase 6 — Calendar, analytics, notes

- Calendar views and navigation
- Recharts analytics from real data
- Notes CRUD, search, task linking

### Phase 7 — Data management and hardening

- JSON export/import with validation
- Offline verification
- PWA installability checks
- Responsive and accessibility checks

## Enhancement (planned)

Do not start the next enhancement phase until the current one is verified. Existing IndexedDB data must survive every migration. Details: [ENHANCEMENT-PLAN.md](./ENHANCEMENT-PLAN.md).

### Enhancement Phase 1 — Tasks, subtasks, dashboard

- Schema v3: migrate `pending` → `todo`, `archived` → `cancelled`; add urgent priority and new task fields
- Status transitions, reopen, cancel, recurrence, dependencies
- List, Kanban, filters by project/date; overdue identification
- Dashboard today's tasks, overdue, completion, habit summary, quick-add task
- Tests for transitions, recurrence, and migration

### Enhancement Phase 2 — Goals and projects

- Goals, milestones, projects
- Task associations
- Calculated progress
- Dashboard active goals

### Enhancement Phase 3 — Habit tracker

- Start date, completion percentage, weekly/monthly views, heatmap
- Preserve historical logs on edit/archive

### Enhancement Phase 4 — Daily journal and Remember

- Date-based journal entries, tags, pins, search
- Reminders grouped by overdue/today/upcoming/pinned/completed
- In-app notifications; optional browser notifications after explicit opt-in
- Keep existing notes reachable

### Enhancement Phase 5 — Time tracker

- Start/stop timer, one active session, manual entries
- Persist an open session across refresh
- Daily/weekly summaries

### Enhancement Phase 6 — Analytics and reporting

- Date-range filters
- Time, goals, streaks, heatmaps from stored data

### Enhancement Phase 7 — Backup, data safety, PWA, polish

- Backup v2 for every store; import v1 and v2
- Restore flows, notification settings, navigation polish
- Migration, accessibility, offline, and PWA re-check

## Recurring tasks and persistent timer (complete)

This focused enhancement shipped on top of foundation v1 without replacing the existing task model.

- Schema v3: `recurringSeries`, `timerSessions`, optional task occurrence fields
- Deterministic recurrence generation with duplicate prevention and bounded catch-up
- Recurring create/edit/delete scopes, skip, pause, and resume
- Persistent start/pause/resume/stop/reset timer with IndexedDB timestamps
- Timer controls on task cards, task details, and a global widget
- Analytics for focus time, recurring occurrences, and estimated vs actual duration
- Backup v2 with version 1 import

**Current gate:** Broader life-tracking enhancement Phase 1 has not started.


