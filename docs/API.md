# API

The source-of-truth contract remains `docs/04_API.md`.

Agent use: treat this as a quick implementation reference only. If this file conflicts with `docs/04_API.md` or `apps/api/src/value-trak.controller.ts`, update this file after verifying the implementation.

The implemented MVP API is exposed by the Nest app at `/api/v1` with Swagger at `/api/docs`.

The current implementation is repository-backed. It uses Postgres when `DATABASE_URL` is configured and falls back to the in-memory demo repository when no database is available. `GET /api/v1/version` returns the active `repositoryMode`.

Timeline and dashboard summary support the current storytelling filters:

- `preset`
- `view`
- `startDate`
- `endDate`
- `businessAreaId`
- `programId`
- `programIds`
- `valueCategoryId`
- `impactScore`
- `recentWindowDays`
- `upcomingWindowDays`

`preset` supports `full`, `value_focus`, `recent_wins`, `upcoming`, and `presentation`. `displayMode` remains accepted by the timeline endpoint as a backwards-compatible alias.

`programIds` is the preferred multi-program query parameter. It is serialized as a comma-separated list so one LT cadence view can target a handpicked program set. `programId` is still parsed for older links.

Default story windows:

- recent value: value item `startDate` from today back 90 days
- upcoming value: value item `startDate` from tomorrow through the next 180 days

Default live timeline horizon:

- roadmap timeline views default to a rolling window from today minus one year through today plus three years when no explicit `startDate` or `endDate` is supplied

Implemented vertical-slice surfaces:

- `POST /api/v1/auth/login`
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/roadmap/timeline`
- `GET /api/v1/programs`
- `POST /api/v1/programs`
- `GET /api/v1/initiatives`
- `POST /api/v1/initiatives`
- `PATCH /api/v1/initiatives/:id`
- `GET /api/v1/value-items`
- `POST /api/v1/value-items`
- `PATCH /api/v1/value-items/:id`
- `GET /api/v1/value-categories`
- `GET /api/v1/value-subtypes`
- `GET /api/v1/value-templates`
- `POST /api/v1/suggestions/value-items`
- `GET /api/v1/kpis`
- `GET /api/v1/benefits/summary`
- `GET /api/v1/outcome-mapping`
- `POST /api/v1/outcome-mapping/suggest-value-item`
- `GET /api/v1/saved-views`
- `POST /api/v1/saved-views`
- `PATCH /api/v1/saved-views/:id`
- `DELETE /api/v1/saved-views/:id`

Implemented hierarchy:

```text
Program -> Initiative -> Incremental Value Item
```

`POST /api/v1/initiatives` accepts optional `parentInitiativeId` so a newly drafted roadmap initiative can be saved as a lightweight child of another initiative while still belonging to the same persisted program hierarchy.

`PATCH /api/v1/initiatives/:id` and `PATCH /api/v1/value-items/:id` support the live timeline edit popups. Initiative date changes shift or stretch duration bars after the roadmap refresh; value item date changes move milestone markers. PATCH payloads are partial updates and preserve omitted fields.

The dashboard and roadmap timeline endpoints load their data through this persisted hierarchy in the Postgres path.

Presentation and capture surfaces are currently frontend routes backed by the existing timeline, dashboard, and benefits APIs. No presentation-specific backend contract is required for this slice.

Implemented presentation/capture routes:

- `/presentation/timeline`
- `/presentation/dashboard`
- `/presentation/benefits`
- `/capture/timeline`
- `/capture/dashboard`
- `/capture/benefits`
- `/review-pack/:id`

The presentation and capture routes preserve the same query parameters listed above and are intended for screenshot or browser print-to-PDF capture. `/review-pack/:id` is a frontend meeting-home route for a saved cadence view; it loads the saved state through the saved-view API and launches the existing working, presentation, and capture routes with that exact serialized state.

The Angular app uses a shared view-state parser/serializer for these query parameters so live timeline/dashboard views, clean capture routes, and presentation routes stay in parity.

Timeline density management is frontend-led and does not add a backend response contract. The roadmap timeline endpoint still returns the full filtered marker set; the Angular timeline applies deterministic collision lanes, clustering, label suppression, and row expansion rules for boardroom readability.

Dense-demo hardening does not add an API contract. The same roadmap and dashboard endpoints now serve a richer seeded portfolio scenario in both Postgres and in-memory modes, including saved cadence views that exercise multi-program and one-program review scopes. Visual regression tests use the existing API filters and saved-view endpoints rather than a special test-only backend.

Saved cadence views persist the same serialized view state plus a surface type:

- `timeline`
- `dashboard`
- `presentation-timeline`
- `presentation-dashboard`
- `capture-timeline`
- `capture-dashboard`

Loading a saved view restores the route query state and lets the user open the same scope directly in working, presentation, or capture-safe surfaces.

Meeting-action convenience is frontend-led and does not add an API contract. Working views, saved cadence views, presentation routes, and capture routes all reuse the same serialized query state when opening timeline slides, dashboard scorecards, clean capture views, print/PDF browser flow, and copied shareable links.

Review Pack convenience is also frontend-led and does not add an API contract. The route uses `GET /api/v1/saved-views` to resolve the saved view, then reuses `GET /api/v1/dashboard/summary` and `GET /api/v1/roadmap/timeline` for lightweight meeting context. There is no PPTX, PNG, deck-generation, or export-job backend in this slice.

Focused API/domain specs to run when touching these areas:

- Benefits projection: `npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand`
- Roadmap Value Governance projection: `npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts --runInBand`
- Seed/repository integrity: `npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts --runInBand`
- Outcome suggestions: `npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand`

Edit this quick reference when implemented endpoints, route-backed API dependencies, or focused validation commands change. Edit `docs/04_API.md` when the source-of-truth API contract or projection semantics change.
