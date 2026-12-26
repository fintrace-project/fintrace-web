# fintrace-web

The web UI for [fintrace](https://github.com/fintrace-project/fintrace-core), a personal finance ledger. It is
designed for a phone first: record an expense in a few taps, see every account's balance, and find out where
the money went.

A single-page app in React 19 and TypeScript, built with Vite. It uses React Router, TanStack Query, ECharts,
and shadcn/ui over Tailwind 4.

## Run it

You only need Docker: `run.sh` runs Node in a container.

```bash
./run.sh npm install
./run.sh dev            # http://localhost:5173
```

This serves the UI alone. **There is no sign-in and no data without the rest of the stack**, because the app
is meant to be served through [`fintrace-bff`](https://github.com/fintrace-project/fintrace-bff), which holds
the session and proxies the API.

To work with real data, use the developer workspace, a private repository that runs all the services together.
From its root, this serves the app at <http://localhost:8100>, with sign-in, the API and hot reload:

```bash
./run-local.sh core bff web -d
```

## Before you push

CI runs these checks:

```bash
./run.sh npm run format:check          # Prettier; `npm run format` fixes it
./run.sh npm run lint
./run.sh npm run test                  # unit tests
./run.sh npm run build                 # type-check and production build
./run.sh npm run check:bundle-limits   # how much JavaScript each page loads
```

It also checks that the generated files are current, and measures the first paint of the production image.
Browser tests against the whole stack live in
[`fintrace-tests`](https://github.com/fintrace-project/fintrace-tests).

## Finding your way around

| Directory        | What is there                                                |
| ---------------- | ------------------------------------------------------------ |
| `src/pages`      | One file per route; the routes are in `src/router.tsx`       |
| `src/components` | The app's components; `ui` has the shadcn/ui ones            |
| `src/hooks`      | Reading and changing server data                             |
| `src/core`       | Logic with no React in it: the API client, dates, formatting |
| `src/core/i18n`  | Every text the user sees                                     |
| `src/content`    | The help, privacy and terms pages                            |
| `perf`           | The first-paint check                                        |

## Good to know

- **Text goes in `src/core/i18n/en.yml`**, never in a component. After editing it, run
  `./run.sh npm run generate:messages`.
- **The API types are generated** from the Core release named by `coreApiVersion` in `package.json`. After
  changing it, run `./run.sh npm run generate:api`.
- **Core does the maths.** The UI formats the balances and totals it receives; it does not work them out.
- **Pages load lazily**, to keep the first load small. A new page is a lazy route too, and is added to
  `scripts/check-bundle-limits.ts`.

[`CLAUDE.md`](CLAUDE.md) has the full set of rules, [`PRODUCT.md`](PRODUCT.md) says who the app is for, and
[`DESIGN.md`](DESIGN.md) describes the design system.

## Docker and releases

`docker build -t fintrace-web .` builds the app and serves it with nginx on port 8080. Pushing a `vX.Y.Z` tag
publishes `ghcr.io/fintrace-project/fintrace-web`.

## Licence

No licence has been chosen yet, so all rights are reserved.
