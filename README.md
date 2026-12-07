# Docollab

Docollab is a real-time collaborative rich-text editor built as a TypeScript monorepo. It uses Yjs + TipTap for conflict-free editing, Fastify + Hocuspocus for collaboration, PostgreSQL for persistence, Redis for horizontal scaling, and a Material Design 3 UI.

## Features

- Real-time collaborative editing (Yjs CRDT + TipTap/ProseMirror)
- Presence: avatars, remote cursors, typing/editing/viewing/idle status
- Auth: email/password, session cookie, owner/editor/viewer roles, share links
- Version history: automatic/manual revisions, restore
- Offline support: IndexedDB document mirror + metadata cache, reconnect sync
- i18n: English, Français, 日本語 (runtime switcher, persisted locale, IME-safe title input)
- Material Design 3: HCT seed color, light/dark/system theme, tokens, accessibility
- Observability: Prometheus metrics, provisioned Grafana dashboard, structured logs
- Quality: CRDT convergence/fuzz tests, benchmark harness, 3-client Playwright E2E, axe checks, CI

## Screenshots

### Authentication and documents

| Sign in | Create account | Documents |
|---|---|---|
| ![Sign in](screenshots/01-signin-en.png) | ![Create account](screenshots/02-signup-en.png) | ![Documents](screenshots/03-documents-en.png) |

### Editor and collaboration

| Editor | Share dialog | Version history |
|---|---|---|
| ![Editor](screenshots/04-editor-en.png) | ![Share dialog](screenshots/05-share-dialog-en.png) | ![Version history](screenshots/06-version-history-en.png) |

| Shared document | Not found | Settings |
|---|---|---|
| ![Shared document](screenshots/07-shared-en.png) | ![Not found](screenshots/08-not-found-en.png) | ![Settings](screenshots/09-settings-en.png) |

### Localization

| Documents (FR) | Settings (FR) | Editor (FR) |
|---|---|---|
| ![Documents FR](screenshots/10-documents-fr.png) | ![Settings FR](screenshots/11-settings-fr.png) | ![Editor FR](screenshots/12-editor-fr.png) |

| Documents (JA) | Settings (JA) | Editor (JA) |
|---|---|---|
| ![Documents JA](screenshots/13-documents-ja.png) | ![Settings JA](screenshots/14-settings-ja.png) | ![Editor JA](screenshots/15-editor-ja.png) |

### Observability

| Prometheus targets | Prometheus graph | Grafana dashboard |
|---|---|---|
| ![Prometheus targets](screenshots/16-prometheus-targets.png) | ![Prometheus graph](screenshots/17-prometheus-graph.png) | ![Grafana dashboard](screenshots/18-grafana-dashboard.png) |

<details>
<summary>Metrics endpoint (full page)</summary>

![Metrics endpoint](screenshots/19-metrics-endpoint.png)

</details>

### Product tour

![Docollab demo](screenshots/demo.gif)

## Architecture

```mermaid
flowchart LR
    subgraph Browser A
      A1[React + MUI\nTipTap/Yjs]
      A2[IndexedDB mirror]
      A1 <--> A2
    end
    subgraph Browser B
      B1[React + MUI\nTipTap/Yjs]
      B2[IndexedDB mirror]
      B1 <--> B2
    end

    A1 <-- WS /collab --> S1[Fastify + Hocuspocus\nServer 1]
    B1 <-- WS /collab --> S2[Fastify + Hocuspocus\nServer 2]

    S1 <--> R[(Redis pub/sub)]
    S2 <--> R
    S1 <--> P[(PostgreSQL)]
    S2 <--> P
```

## Project structure

```text
apps/
  server/        Fastify API + Hocuspocus WebSocket server + Dockerfile
  web/           React/Vite client + Dockerfile
packages/
  shared/        Shared types/schemas
  ui-theme/      Material 3 token generation + MUI theme
  crdt/          RGA/Logoot comparison, fuzz tests, benchmark harness
e2e/             Playwright collaboration + axe tests
perf/            k6 HTTP load test
docker/          Prometheus/Grafana provisioning and nginx config
scripts/         Screenshots, demo GIF, clean task
```

## Prerequisites

- Node.js >= 20.19
- Docker (for PostgreSQL + Redis)

## Run locally

```powershell
npm install
npm run db:up

# terminal 1
npm run dev:server

# terminal 2
npm run dev:web
```

- Web: http://localhost:5173
- API: http://localhost:3001
- Health: http://localhost:3001/healthz
- Metrics: http://localhost:3001/metrics

The server reads `apps/server/.env`. Start from `apps/server/.env.example` if needed.

### Two-instance scaling check (Redis)

```powershell
# terminal 1
$env:PORT='3001'; $env:INSTANCE_ID='server-1'; npm run dev -w @docollab/server

# terminal 2
$env:PORT='3002'; $env:INSTANCE_ID='server-2'; npm run dev -w @docollab/server

# terminal 3 (web proxying to server 2)
cd apps/web
$env:VITE_PROXY_TARGET='http://localhost:3002'; npx vite --port 5174 --strictPort
```

Open `http://localhost:5173/doc/<id>` and `http://localhost:5174/doc/<id>`: edits/presence should sync through Redis.

## Observability

The API exposes Prometheus metrics at `http://localhost:3001/metrics` and includes default process metrics plus HTTP request count/latency, WebSocket connections/events, and a documents gauge.

Prometheus and Grafana are provisioned in `docker-compose.yml`:

```powershell
npm run obs:up
```

- Prometheus: http://localhost:9090 (targets: http://localhost:9090/targets)
- Grafana: http://localhost:3003 (login `admin` / `docollab`)
- Dashboard: http://localhost:3003/d/docollab-overview

The provisioned dashboard is `docker/grafana/dashboards/docollab.json`; the datasource and dashboard provider live under `docker/grafana/provisioning/`. Prometheus scrapes both `server-1` (`3001`) and `server-2` (`3002`) when the two-instance setup is running.

## Tests and benchmarks

```powershell
npm run test                         # workspace tests (CRDT convergence + fuzz)
npm run bench                        # RGA/Logoot benchmark harness
npm run test:e2e                     # Playwright E2E + axe (servers must be running)
```

The Playwright suite uses `E2E_EMAIL`, `E2E_PASSWORD`, and `E2E_DOC` (defaults: demo account and `demo-atlas`) and forces the English locale. It covers:
- document list and editor pages with no serious/critical axe violations;
- three independent browser contexts editing the same document and seeing presence;
- the offline banner when the browser goes offline.

Use `npm run test:e2e:ui` for the interactive runner. Reports and traces are written to `playwright-report/` and `test-results/`.

## Load testing

`perf/http-load.js` is a [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) HTTP load test. It signs in once with the demo account, then ramps to 25 virtual users browsing `/healthz`, `/api/auth/me`, the document list, a document, and its revisions for roughly four minutes. Requests are tagged by endpoint, and the run fails if the error rate exceeds 1% or p95 latency exceeds 500 ms.

```powershell
npm run load:http

# target the second instance / another origin
$env:BASE_URL='http://localhost:3002'
npm run load:http
```

Environment overrides: `BASE_URL`, `LOAD_EMAIL`, `LOAD_PASSWORD`, `LOAD_DOC` (defaults: `http://localhost:3001`, `demo@docollab.dev`, `docollab-demo`, `demo-atlas`). The end-of-run summary is also written to `perf/results/last-summary.json`.

While the test runs, the provisioned Grafana dashboard shows HTTP request rate and p95 latency by route. k6 is an external binary and is not installed by `npm install`; install it from the link above (or `winget install k6`) before running the script.

## Production Docker

A production-oriented Compose stack builds the API and the static web app (nginx proxies `/api`, `/healthz`, and `/collab`):

```powershell
npm run docker:prod
# http://localhost:8080
```

Override the public origin/port when deploying elsewhere:

```powershell
$env:WEB_ORIGIN='https://docollab.example.com'
$env:WEB_PORT='8080'
npm run docker:prod
```

Stop it with `npm run docker:prod:down`. The dev infra stack (`docker-compose.yml`) and the production stack (`docker-compose.prod.yml`) use separate project names and volumes.

## CI

`.github/workflows/ci.yml` runs on pushes and pull requests:

- **quality**: `npm ci`, typecheck, workspace tests, build, CRDT benchmark;
- **e2e**: PostgreSQL + Redis service containers, production build, API + Vite preview, Playwright with Chromium and axe checks. Playwright reports are uploaded on failure.

## Demo accounts

- `demo@docollab.dev` / `docollab-demo`
- `teammate@docollab.dev` / `docollab-demo`

## Verify

```powershell
npm run typecheck
npm run test
npm run build
```

Manual checks:
- Open the same document in two tabs: typing and cursors sync.
- Settings -> Language: switch EN/FR/JA, reload, confirm persistence and translated UI.
- Japanese IME: compose text in the editor/title (composition should not be interrupted).
- Offline: open a visited doc, stop server, edit, restart server, confirm sync.
- Version history: restore a revision.

## Docs

- [Design notes](docs/DESIGN.md)
- [CRDT comparison](docs/CRDT.md)
- [README (Français)](README.fr.md)
- [README (日本語)](README.ja.md)
