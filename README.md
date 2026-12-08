# ADM Flight Risk System

Aeronautical decision-making (ADM) tool for pilots: a preflight wizard that clears the flight or blocks it, and a DECIDE hazard log for anything that comes up in flight.

Live demo: https://adm-flight-risk-system.vercel.app/ (front end only; no backend needed)

## What it does

**Preflight wizard**

- IMSAFE self-assessment: illness, medication, stress, alcohol, fatigue, emotion, each rated LOW / MEDIUM / HIGH. Any HIGH answer blocks the wizard with "FLIGHT NOT AUTHORIZED - HIGH RISK". A composite risk score is shown.
- PAVE go/no-go: four sections (Pilot Readiness, Aircraft Airworthiness, enVironment, External Pressures), 36 checklist items in total, with per-section completion and an overall completion bar.
- The dashboard opens only once every item is confirmed.

**In-flight dashboard**

- Status strip: IMSAFE passed, PAVE cleared, event count, local time.
- DECIDE hazard log, six tap-only steps: DETECT (hazard type), EVALUATE (severity and likelihood, with a risk matrix result), CONSIDER (at least two alternatives), INTEGRATE (at least three constraints), DECIDE (commit to one action), EXECUTE (outcome, then log).
- Eight hazard categories: weather, traffic/TCAS, mechanical, fuel/endurance, navigation, ATC/comms, medical/IMSAFE, terrain/CFIT.
- Logged events list, plus an Export Report button.

All state lives in the browser session. The app makes no network calls and stores nothing on a server.

## What is in the repo

pnpm workspace (monorepo), nine packages:

| Path | What it is |
| --- | --- |
| `artifacts/adm-tool` | The React front end (Vite). This is the app. |
| `artifacts/api-server` | Express 5 API server. Today it serves only `GET /api/healthz`. |
| `artifacts/mockup-sandbox` | Vite sandbox used to preview UI in Replit. Not part of the app. |
| `lib/db` | PostgreSQL access through Drizzle ORM. The schema is empty (no tables yet). |
| `lib/api-spec` | OpenAPI spec plus Orval config for codegen. |
| `lib/api-client-react` | Generated typed API client. |
| `lib/api-zod` | Generated Zod schemas. |
| `scripts` | Workspace helper scripts. |

## Requirements

- Node.js 24. The repo targets Node 24 (`modules = ["nodejs-24"]` in `.replit`). Verified building and running on Node 22.23 LTS as well.
- pnpm 10. Verified with pnpm 10.18.3. On pnpm 12 the install stops with `Ignored build scripts: esbuild@0.27.3`; see Troubleshooting.
- PostgreSQL 14 or newer, only if you work on the database. The front end and the API run without it.

## Get the code

```
git clone https://github.com/MahmoudBayoumi-AI/ADM-Flight-Risk-System
cd ADM-Flight-Risk-System
```

## Install

```
npm install -g pnpm@10
pnpm install
```

With corepack instead of a global install: `corepack enable` then `corepack prepare pnpm@10.18.3 --activate`.

Do not use npm or yarn for the install. A `preinstall` guard in the root `package.json` rejects them with "Use pnpm instead".

## Run the front end (development)

```
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/adm-tool dev
```

Open http://localhost:5173.

PowerShell:

```
$env:PORT="5173"; $env:BASE_PATH="/"; pnpm --filter @workspace/adm-tool dev
```

`PORT` and `BASE_PATH` are both required: `artifacts/adm-tool/vite.config.ts` throws if either is missing.

## Build the front end (production)

```
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/adm-tool build
```

Output goes to `artifacts/adm-tool/dist/public`. To serve that build locally:

```
PORT=4173 BASE_PATH=/ pnpm --filter @workspace/adm-tool serve
```

`BASE_PATH` is the URL prefix the bundle is served under: `/` at a domain root, `/ADM-Flight-Risk-System/` for a GitHub Pages project site.

## Run the API

```
PORT=8080 pnpm --filter @workspace/api-server run dev
```

Then open http://localhost:8080/api/healthz, which returns `{"status":"ok"}`.

`dev` bundles the server with esbuild and then starts it. `pnpm --filter @workspace/api-server run build` followed by `run start` does the same in two steps. There is one route today: `GET /api/healthz`.

## Database (optional)

Nothing in the app reads or writes the database yet, and `lib/db/src/schema/index.ts` defines no tables. When you add tables:

1. Get a PostgreSQL connection string: a local PostgreSQL 14+ instance, or a hosted one such as Neon or Supabase.
2. Export it: `export DATABASE_URL="postgres://user:password@host:5432/dbname"`.
3. Apply the schema: `pnpm --filter @workspace/db run push` (runs `drizzle-kit push`).

`@workspace/db` throws `DATABASE_URL must be set` the moment it is imported without a connection string.

## Environment variables

| Variable | Used by | Required | Notes |
| --- | --- | --- | --- |
| `PORT` | front end dev/build/preview, API server | yes | any free port |
| `BASE_PATH` | front end dev/build/preview | yes | URL prefix, `/` at a domain root |
| `DATABASE_URL` | `lib/db`, `drizzle-kit` | only for database work | PostgreSQL connection string |

These are read from the shell environment. No `.env` file is loaded for them, so export them in your terminal before running a command.

## Deploy the front end

The front end is a static single-page app, so any static host works. The live demo runs on Vercel with these settings:

- Root Directory: `artifacts/adm-tool`
- Framework preset: Vite
- Build Command: `PORT=3000 BASE_PATH=/ pnpm --filter @workspace/adm-tool build`
- Output Directory: `dist/public`
- Environment variables: `PORT=3000`, `BASE_PATH=/`

## Troubleshooting

- **`PORT environment variable is required` or `BASE_PATH environment variable is required`**: both are read by `vite.config.ts` and neither has a default. Set them on the same line as the command.
- **`EADDRINUSE: address already in use`**: another process holds that port. Pick a different `PORT`.
- **`Ignored build scripts: esbuild@0.27.3` and a failed install on pnpm 12**: newer pnpm blocks dependency install scripts by default. Use pnpm 10, or run `pnpm approve-builds`, allow `esbuild`, and install again. The build itself still works, but a CI install can fail hard.
- **`Use pnpm instead`**: you ran `npm install` or `yarn`. Use pnpm.
- **`DATABASE_URL must be set. Did you forget to provision a database?`**: something imported `@workspace/db` without a connection string.
- **Blank page after a production build**: `BASE_PATH` does not match the path you serve the app from.

## Status

The front end is complete for the flows above and needs no backend. The API is a health-check scaffold with no domain routes, and the database schema has no tables yet, so nothing is persisted. All risk logic and hazard logging happen in the browser.

## Stack

TypeScript, pnpm workspaces, React 19, Vite 7, Express 5, PostgreSQL, Drizzle ORM, Zod, Orval, esbuild.
