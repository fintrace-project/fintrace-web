# CLAUDE.md — fintrace-web

The fintrace web UI: a single-page React app, the pilot's only UI, served through the BFF. This
repository is one checkout of the fintrace workspace; the workspace's `CLAUDE.md` and `docs/` hold
the architecture. The decisions behind this repository are `docs/design-decisions.md` §3.6 (the UI)
and §3.3 (the BFF as the edge), and spike 4.1 (`docs/spikes/4.1-frontend-framework.md`).

## How work happens here

**Agent-oriented development.** An agent writes the code; the owner plans, reviews and approves
every step. So: propose a plan per task before writing, keep each diff small enough to review,
and explain the React or TypeScript pattern a change introduces in the reply — not in code
comments. One task at a time; no running ahead.

## The stack — pinned, do not swap

- **React 19** with **TypeScript `strict`**, built by **Vite**.
- **React Router** (data router: `createBrowserRouter`) for routing.
- **TanStack Query** for all server data. No global store: nearly all state is server state; the
  session and the current user go in React context when they arrive.
- **shadcn/ui** (Radix, Nova preset) over **Tailwind 4**. Add components with
  `./run.sh npx shadcn@4.22.0 add <name>`; they live in `src/components/ui` as our own code. When it
  asks to overwrite an existing component it waits for an answer `./run.sh` cannot give: add
  `--overwrite`, then `git checkout` the files that were already ours (`button.tsx`).
- **ECharts** for charts (from 4.9), loaded only on the screens that show them.
- **lucide-react** for icons.
- **i18next** for messages, read through **react-i18next** in the UI (agreed 2026-10-30).
- **react-cookie-consent** for the cookie notice, its own styles off (agreed 2026-10-31).
- **Playwright** (`@playwright/test`, a dev dependency) for the checks with no backend (agreed 2026-11-01).
- **Vitest** (a dev dependency) for unit tests of `src/core/`, run in CI (agreed 2026-12-16).

Adding a library outside this list needs the owner's agreement first.

## Layers

- `src/core/` — **framework-free**: the API client (`src/core/api/`, generated), formatting, dates,
  request and state logic. It must not import React or any UI code; `oxlint` enforces that. It is
  what a mobile app (M7) would reuse unchanged.
- Everything else is the UI layer: `src/pages/` (one file per route), `src/components/` (app
  components), `src/components/ui/` (shadcn/ui), `src/lib/` (UI helpers), `src/hooks/`.

## Rules

- **No UI text in the code.** Every string the user sees or hears — labels, buttons, empty states,
  client-side errors, `aria-label`s, `title`s — is a key in `src/core/i18n/en.yml`, read with
  `useTranslation()` in the UI and `t` from `@/core/i18n` in `src/core`. Emphasis inside a sentence is
  `<b>` in the message and `<Trans>` in the component; plurals are `key_one` / `key_other`. Pass whole
  sentences, never fragments to concatenate. After editing the YAML, run `npm run generate:messages`:
  it rewrites `en.d.yml.ts`, the keys' type, and CI fails on a stale one. Server text (Core's
  `detail`, the importer's messages) and what `Intl` formats are not ours to translate. **The exception:** the
  privacy policy, the terms and the help are documents, one YAML file each per language in `src/content/`
  (agreed 2026-12-25). Change them with the behaviour they describe, and the date of the first two with them.
- **No money arithmetic in the client,** with four exceptions, all for showing only and never sent anywhere: a collapsed
  run's total in the feeds, and a day's spending where Core's converted figure cannot be had, summed from what is on
  screen (agreed 2026-11-05, 2026-12-31), the rate a
  transfer form's two typed amounts imply (agreed 2026-11-08), the balance a deleted anchor leaves —
  the current one less that anchor's difference, exact by §10.4 (agreed 2026-11-10), and the balance
  widget's rate chip and the Statistics picker's rates line turning Core's rate round, so every currency reads
  as one unit of the target: `1 € = 117.78` for RSD rather than `× 0.0085` (`formatInverseRate`, agreed
  2026-12-05, the picker 2026-12-13). Core computes every
  other balance, total and conversion; the client formats what it receives. An operation's amount is a magnitude plus a `kind` on the
  wire — show the sign from the kind, never compute it into a figure.
- **The API client is generated from Core's `openapi.json`, never hand-written.** Call Core through
  `api` from `@/core/api`; the types come from the Core release pinned as `coreApiVersion` in
  `package.json`. Two calls are written by hand: `importDump`, the upload to an importer — outside Core's
  spec — whose 422 carries the failed job as the result to show; and `getSession`, the BFF's own
  `/auth/session`, asked once on entry to send a visitor with no session to `/welcome`. A new
  import source is an entry in `src/core/import-sources.ts` and a route in the BFF.
- **A time travels with its offset** (§6.4, §6.5), through `src/core/time-zone.ts` only: sent with the
  offset its own date has in the browser's zone (`withOffset`), an edit's untouched time sent back as it
  came (`sentAt`), shown and grouped as written (`localDateOf`, `formatDateTime`), compared by instant
  (`compareInstants`) — never through a `Date` in the browser's zone. Every call that has a "today" or
  "now" carries `timeZone=browserZone()`.
- **No token in JavaScript.** The BFF holds the session; the browser has only a cookie.
- **Mobile-first**: lay out for a phone first, widen from `md`. No hover-only controls; touch
  targets about 44 px. On a touch screen a chart must let one finger scroll the page (spike 4.1).
- **Effects depend on primitives** (ids, strings), not objects that are refetched — a new object
  re-runs the effect. React's hook lint rules are on; fix what they report rather than silencing it.

## Commands

Node runs in Docker only — `./run.sh` wraps `node:22` as the calling user:

```bash
./run.sh npm install
./run.sh dev                    # http://localhost:5173
./run.sh npm run format         # Prettier
./run.sh npm run lint           # oxlint, warnings fail
./run.sh npm run build          # type-check and production build
./run.sh npm run generate:api   # src/core/api/schema.d.ts from the pinned Core release
./run.sh npm run generate:messages   # src/core/i18n/en.d.yml.ts from en.yml
```

For an unreleased spec, copy it inside this repository first — `./run.sh` mounts only this
directory — and name it: `cp ../fintrace-core/openapi.json core-openapi.json && ./run.sh npm run
generate:api -- core-openapi.json`. `core-openapi.json` is git-ignored; CI regenerates from the pin.

**Verify with `./run.sh npm run format:check && ./run.sh npm run lint && ./run.sh npm run build &&
./run.sh npm run check:bundle-limits`** — CI runs the same four.

**The bundle limits** (§3.6): about 200 kB of gzipped JavaScript in the first load, about 50 kB for
what each lazy chunk adds, and a first paint within 2.5 s on the phone profile. **Every page, the
shell and the workspace layout are lazy routes in `router.tsx`**, so the welcome page never loads the
shell; a new page is added the same way, and named in `scripts/check-bundle-limits.ts`'s `INSIDE`
with the layouts it renders in. First paint is measured on the production image, by Playwright in its
own image — CI does the same:

```bash
docker build -t fintrace-web:prod . && docker run -d --rm --name fw-prod -p 8180:8080 fintrace-web:prod
docker run --rm --network host -u "$(id -u):$(id -g)" -e HOME=/tmp -e WEB_URL=http://localhost:8180 \
  -v "$PWD":/w -w /w mcr.microsoft.com/playwright:v1.66.1-noble npm run check:first-paint
docker stop fw-prod
```

The Playwright image's version follows `@playwright/test` in `package.json`. Only checks with no
backend live here (`perf/`); flows through the running stack live in `fintrace-tests` (§3.6), run by the
workspace's `run-web-ui-tests.sh` — `--spec heatmap` for one spec file (repeatable), `--no-logout` to keep the
session.

**The dev loop is the BFF's origin**: from the workspace root, `./run-local.sh core bff web -d`
builds the `Dockerfile`'s `dev` stage — Vite over this working tree — and serves the app at
`http://localhost:8100`, with login, `/api` and hot reload. The BFF's dev CSP allows Vite's inline
scripts and styles only there; the production policy does not. `./run.sh dev` on port 5173 shows the
UI alone, with no session and no API.

## Not here yet

Whether a session exists, without being sent to sign-in, and its expiry (5.2h's `/auth/session`, the
last of 4.2e). A second language is post-MVP: a second YAML file beside `en.yml`.
