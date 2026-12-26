# Infrastructure layer

Persistence and future synchronization adapters live here.

- `database/` — Dexie schema and initialization
- `repositories/` — IndexedDB implementations of domain ports
- `sync/` — reserved for a later cloud adapter; no network sync in v1

IndexedDB is the source of truth. Zustand is not used for domain persistence.
