# Development Notes

Agent use: use this document for local run, persistence, seed reset, visual regression, and demo-flow commands. If scripts, seed names, saved views, or visual coverage change, update this file along with `docs/NOTES.md` and `docs/CURRENT_STATE.md`.

## Run The First Slice

Install dependencies:

```bash
npm install
```

Run both apps:

```bash
npm run dev
```

Open:

- Web app: `http://localhost:4200`
- API Swagger: `http://localhost:3000/api/docs`
- Health: `http://localhost:3000/api/v1/health`

## Run With Postgres Persistence

Start the database:

```bash
docker compose up postgres
```

Configure the API environment:

```bash
cp .env.example .env
```

The default `.env.example` points to:

```bash
DATABASE_URL=postgresql://valuetrak:valuetrak@localhost:5432/valuetrak
```

On first container startup, Docker initializes the database with:

- `infra/postgres/001_schema.sql`
- `infra/postgres/002_seed.sql`
- `infra/postgres/003_dense_seed.sql`

Then run the apps:

```bash
npm run dev
```

Confirm the active repository mode:

```bash
curl http://localhost:3000/api/v1/version
```

The response includes `repositoryMode`. It should be `postgres` when `DATABASE_URL` is configured and reachable.

## In-Memory Fallback

If `DATABASE_URL` is not configured, or Postgres is unavailable during API boot, the API falls back to the in-memory repository so the polished demo flow remains runnable.

This fallback is intended for quick local demos only. The primary development path is Postgres.

## Reset Seed Data

If the Docker volume already exists and seed changes are not visible, reset the local database volume and start Postgres again:

```bash
docker compose down -v
docker compose up postgres
```

## Dense Demo Scenario

The default demo seed now includes a repeatable dense LT-review scenario for testing the hero timeline under realistic portfolio load. The Postgres path loads it from `infra/postgres/003_dense_seed.sql`; the in-memory fallback mirrors the same dense programs and value items through the API seed data.

Dense scenario scope:

- Material Readiness - Wing Line Constraint Cell
- Factory Machine Readiness - Critical Machining Cell
- Production Completion Readiness - Final Assembly Line 2
- Manufacturing Engineering Response - Structures

The scenario adds multiple initiatives per program, clustered recent/upcoming value windows, mixed impact scores, KPI mappings, and saved cadence views for portfolio and program-level review. It is intentionally part of the default seed so a fresh developer can validate normal and dense storytelling without a separate fixture step.

Useful seeded cadence views:

- `Dense LT portfolio review`
- `Factory Machine Readiness program review`

## Frontend Unit Regression

Run the Angular/Vitest regression specs:

```bash
npm --workspace @value-trak/web test
```

Current focused coverage includes the value-entry drawer shared contract: `outcomeContext` input binding, required-field and suggestion-error guards, program/outcome context in suggestion requests, auto-applying suggestions, accept/edit/skip mapping flows, creating and updating value items with accepted contribution claims, Program Detail drawer context and mocked suggestion-to-save handoff, the API suggestion request envelope, deterministic outcome-contribution helper defaults, local search, and existing library/gallery/governance search behaviors. Latest run: 8 spec files / 32 tests passed without a running backend.

## Visual Regression

Install Playwright browsers once if needed:

```bash
npx playwright install chromium
```

Run the curated visual regression suite:

```bash
npm run test:visual
```

Refresh screenshot baselines only after intentionally reviewing the rendered output:

```bash
npm run test:visual:update
```

The suite covers normal and dense timeline states, executive timeline slides, capture-safe timeline, dashboard presentation, benefits presentation/capture, saved cadence view restore, Review Pack launchers for Machine Visibility and Dense LT reviews, a one-program Machine Visibility review, and a dense print/PDF artifact. Baselines live in `tests/visual/__screenshots__`; transient Playwright output lives under `test-results`.

`npm run test:visual` uses the stabilized visual wrapper. It probes `test-results/visual`, `test-results/visual-report`, and `test-results/visual-server` for write access, assigns high dynamic `127.0.0.1` API/web ports when none are supplied, records per-port server state, serves the built Angular app through a local API proxy, clears scoped ports/state before build and again immediately before Playwright startup, and scopes teardown cleanup to the current run. After a fresh `npm run build`, set `PLAYWRIGHT_SKIP_VISUAL_BUILD=1` to reuse already-built artifacts for focused reruns.

Focused reruns for the current long-running visual paths:

```bash
npm run test:visual -- tests/visual/timeline-density.visual.spec.ts
npm run test:visual -- tests/visual/outcome-mapping.visual.spec.ts
```

Direct `npx playwright test -c tests/visual/playwright.config.ts ...` still starts the same cooperative webServer, but the npm wrapper is preferred because it performs artifact write probes, pre-run cleanup, build reuse setup, and post-run cleanup.

The timeline-density visual spec targets current dense seed program names. If visual tests fail on screenshot diffs after intentional UI or seed-name changes, inspect the rendered output before updating snapshots.

Focused API/domain checks:

```bash
npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand
npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts --runInBand
npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts --runInBand
npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand
```

Known validation note: `npm test` runs API Jest tests only. Use `npm --workspace @value-trak/web test` for Angular unit regressions. `npm run test:visual` starts local API/web servers and is heavier than Jest.

## Recommended LT Demo Flow

Use a seeded saved cadence view to show the meeting-prep workflow:

1. Open the Timeline or Dashboard.
2. Select `Factory Machine Readiness program review` or `Dense LT portfolio review`.
3. Open the Review Pack for the selected saved cadence view.
4. Launch the Timeline Slide from the primary Review Pack card.

Timeline planning smoke path:

1. Open `/timeline` without query params and confirm the date rail spans from one year before today through three years after today.
2. Use the Range filter to switch between the rolling horizon, next 12 months, next 24 months, calendar year, and custom dates.
3. Drag the timeline viewport horizontally and vertically; program names should remain anchored on the left while the time grid pans.
4. Click `Draft Initiative`, drag the draft bar to move it, stretch either edge, optionally choose a parent initiative, then save.
5. Use the screen-only presentation toolbar to Print / Save PDF.
6. Return to the Review Pack and open the Executive Scorecard.
7. Copy the Review Pack or presentation link to prove the scoped view can be reused without rebuilding filters.

These actions are browser-native conveniences. They do not create PPTX files, PNG export jobs, or shared saved-view permissions.

## Current Local Demo Coverage

The current local demo covers:

- `/benefits` as the Executive Benefit Summary front door, including briefing note, leadership decision snapshot, BenefitStory v2 fields, attention items, and finance forecast caveats.
- `/presentation/benefits` and `/capture/benefits` as clean executive-review variants with app chrome hidden, static impact cards, no detail drawer, and print-hidden utility actions.
- Roadmap Value Governance at `/outcome-mapping`, including Benefit Story Audit, read-only Repair Queue, Benefit Gaps, Evidence Register, Coverage Matrix, and Mapping Rules.
- Program Detail at `/programs/:programId`, including executive briefing, roadmap-first proof hierarchy, Program Value Review, outcome ledger, scoped filters, and program-scoped creation.
- Outcome-assisted authoring in the value drawer and initiative/library flows, with optional conservative ContributionClaim and EvidenceSignal defaults.
- Executive Scorecard dashboard routes, timeline/Gantt hero surface, Program Gallery, Managed Value Library at the current 405-template catalog scale, saved cadence views, and Review Pack launchers.
- Current dense demo coverage for portfolio load, multi-program saved cadence views, timeline density, benefits, governance, Program Detail, Review Pack, and presentation/capture visual paths.

The demo still uses local/browser-native presentation, capture, and print/PDF flows. It does not include a PPTX export job, sharing permissions model, or mature enterprise admin console.

## Persistence Foundation

The MVP service layer now uses repository abstractions for the active vertical-slice domains:

- Program
- Initiative
- Incremental Value Item
- Value Category
- Value SubType
- Value Template
- KPI
- Dashboard and timeline projections
- Saved Cadence View

Postgres is backed by the schema and seed scripts in `infra/postgres`. The repository adapter preserves the current API response shapes used by the Angular slice.

Saved cadence views are persisted in `saved_views`. They store a name, surface type, and serialized view state, including multi-program `programIds`, so presentation and capture routes can reopen the same meeting view without manual reconfiguration.
