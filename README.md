# Momentum

Offline-first personal productivity and life-tracking Progressive Web App. Data stays in IndexedDB and is structured so cloud sync can be added later without a rewrite.

## Current status

Foundation phases 1–7 are complete: application shell, domain model, IndexedDB persistence, tasks, dashboard, habits, calendar, analytics, notes, JSON backup/restore, and PWA/offline hardening.

Flexible recurring tasks and a persistent task timer are now implemented on schema v3. The broader life-tracking program for goals, projects, journal, and reminders remains planned in [docs/ENHANCEMENT-PLAN.md](./docs/ENHANCEMENT-PLAN.md).

See [docs/PHASES.md](./docs/PHASES.md).

The app is prepared for static hosting on Vercel and Netlify.

## Specs

- [Product and technical specification](./docs/SPEC.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Implementation phases](./docs/PHASES.md)
- [Enhancement assessment and plan](./docs/ENHANCEMENT-PLAN.md)
- [User guide PDF](./docs/Momentum_User_Guide.pdf)

## Requirements

- Node.js 22.12 or newer
- npm 10 or newer

## Setup

```bash
npm install
npx playwright install chromium
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Typecheck and create a production build with the service worker |
| `npm run preview` | Preview the production build (needed to verify PWA install/offline shell) |
| `npm run typecheck` | Run TypeScript project checks |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit and component tests |
| `npm run test:e2e` | Build, preview, and run Playwright tests |
| `npm run generate-pwa-assets` | Regenerate PWA icons from `public/logo.svg` |
| `npm run generate-guide` | Rebuild `docs/Momentum_User_Guide.pdf` from the current app screenshots |

## Verify the app

1. `npm run typecheck`
2. `npm run lint`
3. `npm test`
4. `npm run build`
5. `npm run preview`
6. Open the preview URL. Create a task, habit, and note, then reload and confirm they persist.
7. Refresh a nested route such as `/tasks` and confirm it still loads.
8. In Chromium, check Application → Manifest and Service Workers.
9. After the service worker is active, go offline, reload, and confirm the shell and IndexedDB data still load.
10. Export a JSON backup from Settings, then restore it.

User records live in IndexedDB. Screens show empty states until you create data. There is no mock productivity dataset.

## Deployment

`npm run build` writes a static site to `dist/`, including:

- `index.html`
- hashed files in `assets/`
- `manifest.webmanifest`
- `sw.js`

The site works as a normal HTTPS website and as an installed PWA. Both Vercel and Netlify provide HTTPS automatically, which is required for service workers and installation.

User data is never stored on the host. Persistence uses the browser's IndexedDB for the deployed origin. Clearing site data in the browser deletes that local data. IndexedDB does not depend on Vercel or Netlify APIs.

### SPA routing

Refreshing `/tasks`, `/settings`, or any other client route must return `index.html` instead of a host 404.

- Vercel: [`vercel.json`](./vercel.json) rewrites extensionless routes to `/index.html`
- Netlify: [`netlify.toml`](./netlify.toml) and [`public/_redirects`](./public/_redirects) rewrite `/*` to `/index.html`

Existing files such as `/sw.js`, `/manifest.webmanifest`, and `/assets/*` are still served as files.

### Caching

Hashed files in `/assets/` and hashed Workbox runtime files can be cached for a long time.

These files must stay uncached so new deployments are discovered quickly:

- `/`
- `/index.html`
- `/sw.js`
- `/manifest.webmanifest`

The service worker uses `autoUpdate`, `skipWaiting`, and `clientsClaim`. The app also checks for a new worker when the tab becomes visible and once an hour.

### Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Vercel, import the project.
3. Confirm the detected settings:
   - Framework: Vite
   - Build command: `npm run build`
   - Output directory: `dist`
   - Node.js: 22.x
4. Deploy.
5. Open the production URL over HTTPS.

`vercel.json` already sets the build output, SPA rewrites, manifest MIME type, and cache headers.

### Deploy to Netlify

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Netlify, create a site from the repository.
3. Confirm:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Node.js: 22
4. Deploy.
5. Open the production URL over HTTPS.

`netlify.toml` already sets the publish directory, SPA rewrite, manifest MIME type, and cache headers.

### Verify a deployment

1. Open `/` and confirm the app loads.
2. Visit `/tasks`, refresh the page, and confirm the Tasks screen still loads.
3. In Chromium DevTools, confirm:
   - Application → Manifest shows Momentum
   - Application → Service Workers shows `/sw.js` activated
4. Install the app from the browser install prompt or menu.
5. After a new deployment, reload the site or return to the tab. The new service worker should activate and the updated shell should load.
6. Confirm that no application records are created on the host. Task, habit, and note data remains in IndexedDB on the device.
