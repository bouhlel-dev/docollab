# Design Notes

## Goals

- Production-quality collaborative editor UX with clear system status.
- Material Design 3 visual system with dynamic color (single HCT seed).
- Accessible, keyboard-friendly, responsive layout (compact/medium/expanded).
- Offline-tolerant editing with CRDT convergence.

## UI / Material 3

- **Color**: `packages/ui-theme` generates Material 3 role tokens from a seed using `@material/material-color-utilities` (HCT). Components consume CSS variables (`--md-sys-color-*`), not hard-coded hex values.
- **Theme**: light/dark/system preference is persisted; seed color is user-selectable in Settings.
- **Typography**: Roboto Flex + Noto Sans JP.
- **Icons**: Material Symbols Outlined.
- **Shape/Elevation/Motion**: M3 radius scale, elevation tokens, standard easing/durations; `prefers-reduced-motion` disables non-essential motion.
- **Layout**: navigation rail/drawer on larger screens, bottom navigation on compact screens; editor uses a paper-style canvas.

## Collaboration model

- The source of truth for document content is a Yjs document.
- TipTap binds editor state to Yjs; Hocuspocus relays updates over WebSocket.
- Presence/awareness (name, color, role, cursor, activity) is carried through provider awareness.
- Server enforces roles: viewers are read-only connections.

## Persistence

- PostgreSQL stores users, sessions, documents, memberships, share links, snapshots, and revisions.
- Snapshots are Yjs state updates (`bytea`). Revisions are periodic/manual snapshots with metadata.
- Redis (optional) broadcasts updates/awareness across server instances.

## Offline

- Each opened document is mirrored into IndexedDB (`y-indexeddb`) keyed by viewer+document.
- The editor binds to the local Yjs doc first; when the server reconnects, Yjs merges states.
- Document metadata is cached locally for offline open/fallback.
- Server-only actions (share, rename, version history/restore) are disabled or guarded when offline.

## i18n

- Locales: `en`, `fr`, `ja`.
- A typed message catalog (`MessageKey`) keeps EN/FR/JA in sync at compile time.
- Locale is detected (`localStorage` -> `navigator.languages` -> `en`), persisted, and applied to `<html lang>`.
- Dates/numbers use `Intl`; CJK-aware word counting treats CJK characters as words.

## Observability

- Structured logs via pino.
- Prometheus metrics at `/metrics` (HTTP request count/latency, WS connections/events, documents, process/default metrics).
- `/healthz` reports storage/scaling mode and instance.
- Prometheus + Grafana run in Docker Compose; the dashboard is provisioned from versioned JSON and scrapes both local API instances.
- Screenshots of Prometheus targets/graph and the Grafana dashboard are checked into `screenshots/`.

## Testing

- CRDT convergence tests plus seeded property/fuzz tests across 3 and 5 replicas (`packages/crdt`).
- Benchmark harness for sequential, concurrent-merge, and delete-heavy workloads.
- k6 HTTP load test (`perf/http-load.js`) mixing health, session, document list/detail, and revision reads with latency/error thresholds; traffic feeds the Grafana dashboard.
- Playwright E2E with three independent browser contexts for edit/presence sync.
- axe accessibility checks on the document list and editor pages; serious/critical violations fail the suite.
- CI runs typecheck, tests, build, and benchmarks; a second job starts PostgreSQL/Redis and runs Playwright against a production build.

## Packaging

- `docker-compose.yml` provides local PostgreSQL, Redis, Prometheus, and Grafana.
- `docker-compose.prod.yml` builds the API and static web images; nginx serves the SPA and proxies REST/WebSocket traffic to the API.
- Prometheus/Grafana provisioning lives under `docker/` and is mounted read-only into the containers.
