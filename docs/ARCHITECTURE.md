# Momentum — Architecture

## 1. Inspection result

The application implements a React PWA with Dexie/IndexedDB persistence, repository ports, and no backend. Cloud sync remains a reserved extension point. Foundation phases 1–7 are live. The enhancement plan in [ENHANCEMENT-PLAN.md](./ENHANCEMENT-PLAN.md) extends this architecture; it does not replace it.

## 2. Implementation status

Foundation phases 1–7 are complete:

1. **Phase 1** — toolchain, routing, PWA shell, layout, navigation, theme, testing harness.
2. **Phase 2** — domain model, Dexie schema, repositories, repository tests.
3. **Phase 3** — task management and subtasks.
4. **Phase 4** — dashboard wired to real data.
5. **Phase 5** — habits and streaks.
6. **Phase 6** — calendar, analytics, notes.
7. **Phase 7** — backup/restore, offline/PWA verification, accessibility pass.

Schema v3 is live. It adds `recurringSeries` and `timerSessions` and keeps existing v1/v2 records. Broader enhancement phases for goals, journal, and reminders remain planned.

## 3. Layering

```
Presentation  →  Application  →  Domain  ←  Infrastructure
 (React/Zustand)   (use cases)    (entities,     (Dexie, repos,
                                   ports)         future sync)
```

Dependency rule: inner layers do not import outer layers.

| Layer | Responsibility | May import |
| --- | --- | --- |
| Presentation | Pages, components, hooks, UI state | Application, shared, domain types |
| Application | Use cases, DTOs, orchestration | Domain, shared |
| Domain | Entities, value objects, repository ports, business rules | shared only |
| Infrastructure | Dexie, repository implementations, sync adapter stubs | Domain, shared |

### Hard rules

1. React components never import Dexie or repository implementations.
2. Persistence goes through repository interfaces.
3. Business rules live in domain/application code.
4. Zustand holds UI state (theme, filters, toasts). IndexedDB is the source of truth.
5. Prefer explicit types over abstractions that do not pay for themselves.

## 4. Folder structure

```
src/
  app/                 # composition root, router, providers, layouts
  components/          # ui, common, navigation
  features/            # live: dashboard, tasks, habits, calendar, analytics, notes, settings, more
                       # planned: goals, reminders, journal
  domain/              # entities, repositories, value-objects
  application/         # use cases
  infrastructure/      # database, repositories, sync
  shared/              # hooks, utils, constants, types
  test/                # test setup
  main.tsx
e2e/                   # Playwright specs
docs/                  # specs
```

Feature folders own their pages and presentational pieces. Cross-feature UI lives in `components/`.

## 5. Composition root

`src/app/services.ts` constructs infrastructure once:

- Dexie database instance
- Repository implementations
- Application services

`ServicesProvider` opens the database and exposes services through React context. Presentation code calls `useServices()` and never imports Dexie or repository implementations. The Dexie instance stays private to the composition root.

## 6. State management

| State | Home |
| --- | --- |
| Live stores: tasks, habits, notes, categories, habit logs, subtasks, recurring series, timer sessions | IndexedDB |
| Planned stores: goals, milestones, projects, journal entries, reminders | IndexedDB |
| Theme, sidebar, toasts, ephemeral filters | Zustand |
| Form draft state | React Hook Form |
| Route state | React Router |

Zustand persist is allowed only for UI preferences such as theme.

## 7. Persistence and future sync

Records use UUIDs, `createdAt`, `updatedAt`, `deletedAt` tombstones, and `syncStatus`.

`infrastructure/sync/` is reserved for:

- An outbox of local changes
- A remote adapter interface
- Conflict policy (last-write-wins as a starting point)

The folder currently contains a placeholder README. No network calls.

## 8. PWA and offline

- Precache the application shell (HTML, JS, CSS, icons).
- SPA navigations fall back to `index.html`.
- Do not add runtime caches for user data.
- IndexedDB is unaffected by the Cache API; the service worker must not intercept IndexedDB (it cannot) and must not rewrite navigation in a way that blocks the app shell.
- After install, the shell loads offline and repositories continue to read/write IndexedDB.

## 9. Architectural decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| No backend | Local-only v1 | Matches the product goal; avoids premature API design |
| Dexie over raw IndexedDB | Dexie | Versioned schemas, indexes, transactions, TypeScript |
| Repository ports | Domain interfaces | Swap Dexie for a syncing repo later |
| Soft delete | `deletedAt` | Required for future sync tombstones |
| Local dates | `YYYY-MM-DD` in the user's timezone | Habits and calendar are day-based |
| Timestamps | epoch milliseconds | Sortable, timezone-agnostic storage |
| UI kit | In-house Tailwind primitives | Avoid a heavy component library for a focused app |
| React Router 8 | `react-router` + `react-router/dom` | Current package layout |
| Tailwind v4 | `@tailwindcss/vite` | Current Vite integration |
| Theme | class strategy + CSS variables | Light/dark without duplicating components |
| IDs | `crypto.randomUUID()` | Stable, offline-capable |

## 10. Potential problems and mitigations

| Risk | Mitigation |
| --- | --- |
| Components reaching into Dexie | Repository-only data access; lint-friendly folder boundaries |
| Zustand becoming a second database | Domain writes always go to IndexedDB; UI reads via hooks/use cases |
| Timezone bugs in “today” | Central date utilities; store calendar dates as local `YYYY-MM-DD` |
| Duplicate habit logs | Unique `[habitId+date]` index plus application-level check |
| Schema evolution dropping v1 data | Versioned Dexie upgrades; in-place value migration; backup v1 still imports |
| Duplicate recurring instances | Transactional generation keyed by `seriesId` + `occurrenceDate` |
| Goal progress drift | Calculate from milestones/tasks; do not treat a stored percent as source of truth |
| Multiple running timers | Persist one running `timeSessions` row; pause the previous task and keep its elapsed time |
| Timer day rollover | Complete open sessions from a previous local date, keep their saved duration, and start the new day at zero |
| Background notification assumptions | In-app checks while open; browser notifications only after opt-in |
| Import wiping data | Validate with Zod; transactional replace; explicit confirmation |
| Service worker serving stale shells | `registerType: 'autoUpdate'` and `cleanupOutdatedCaches` |
| iOS PWA install limits | Still provide Apple touch icons and standalone manifest |
| IndexedDB quota / private mode | `openDatabase` throws and `ServicesProvider` shows a local-storage unavailable screen |
| Overengineering | Implement ports only where a later swap is realistic (repositories, sync) |
| Test isolation | `fake-indexeddb` and a fresh Dexie name per test suite; Playwright resets IndexedDB before each e2e test |

## 11. Error and loading conventions

- Async screens expose `idle | loading | success | error`.
- User-facing errors use toasts or inline form messages.
- Unexpected render errors are caught by an app-level error boundary.
- Destructive actions require confirmation.

## 12. Accessibility baseline

- Semantic landmarks (`nav`, `main`, `header`).
- Visible focus styles.
- Buttons and links have accessible names.
- Color is not the only status indicator.
- `prefers-reduced-motion` disables non-essential transitions.
