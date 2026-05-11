# OutcomeLine Documentation Index

This index tells implementation agents and human contributors what to read, what each document controls, and how to resolve conflicts.

OutcomeLine should be built from these docs plus the actual implementation. If docs and code disagree, document the gap rather than silently changing product intent.

## Read Order

Implementation agents should read this index first, then documents in this order:

1. `00_INDEX.md`
2. `AGENTS.md`
3. `NOTES.md`
4. `CURRENT_STATE.md`
5. `01_PRODUCT_VISION.md`
6. `02_FEATURES_AND_SCREENS.md`
7. `06_UX_AND_WIREFRAMES.md`
8. `03_DATA_MODEL.md`
9. `04_API.md`
10. `05_TAXONOMY.md`
11. `SCREEN_AND_ROUTE_INVENTORY.md`
12. `CODEX_PROMPTING_GUIDE.md` when writing or improving future prompts

The order is intentional: first understand how to work, then current state, then product/UX/data/API/taxonomy source truth, then detailed implementation inventory.

The long numbered source-truth docs (`01` through `06`) include original MVP framing plus later addenda. Treat their top-level intent as durable, but use `CURRENT_STATE.md`, `SCREEN_AND_ROUTE_INVENTORY.md`, and actual implementation files to verify what is live today.

Root-level `INDEX.md`, `AGENTS.md`, and `NOTES.md` are short pointers for agents that look in the repository root. The canonical docs live in this `docs/` folder.

## Agent Task Packs

Use these smaller read packs after the required first four docs. They keep agentic coding sessions focused without losing source truth.

| Task type                  | Add these docs/files                                                                                                                                                         | Why                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Route/UI implementation    | `SCREEN_AND_ROUTE_INVENTORY.md`, `06_UX_AND_WIREFRAMES.md`, target component files                                                                                           | Route purpose, UX rules, maturity, known gaps        |
| API/projection work        | `04_API.md`, `03_DATA_MODEL.md`, `packages/types/src/index.ts`, `apps/api/src/value-trak.controller.ts`, `apps/api/src/value-trak.service.ts`, `apps/api/src/repositories/*` | Contract, shared types, service/repository parity    |
| KPI/value realization work | `03_DATA_MODEL.md`, `05_TAXONOMY.md`, `packages/types/src/operational-impact.ts`                                                                                             | Outcome/indicator/claim/evidence semantics           |
| Seed data work             | `03_DATA_MODEL.md`, `05_TAXONOMY.md`, `apps/api/src/data/seed-data.ts`, `apps/api/src/data/dense-demo-data.ts`, `infra/postgres/*_seed.sql`                                  | Aerospace story realism and seed parity              |
| Presentation/capture work  | `06_UX_AND_WIREFRAMES.md`, `SCREEN_AND_ROUTE_INVENTORY.md`, `tests/visual/*.visual.spec.ts`                                                                                  | Screenshot safety and visual regression expectations |
| Prompt-writing work        | `CODEX_PROMPTING_GUIDE.md`                                                                                                                                                   | Copy-ready context packs and route starters          |

## Agent Staleness Checks

Before a substantial implementation pass, quickly check for drift:

```bash
rg -n "missing /benefits|no capture/presentation variant|TODO|FIXME" docs tests apps
rg -n "MRO and AOG Service Readiness|Factory Machine Readiness|Material Readiness and Supply Constraints|Production Completion Readiness|Manufacturing Engineering Response" tests/visual apps/api/src/data
rg -n "path: 'presentation|path: 'capture|path: 'benefits|presentation/benefits|capture/benefits" apps/web/src/app/app.routes.ts docs tests
```

If a check finds stale docs, update the current-state layer before or alongside code changes.

## Doc Update Decision Tree

Use the smallest doc update that keeps future agents oriented:

1. Route, file, API dependency, maturity, or presentation/capture relevance changed: update `SCREEN_AND_ROUTE_INVENTORY.md`.
2. Current app shape, validation status, seed status, known gap, or recommended next work changed: update `CURRENT_STATE.md` and, if useful for handoff, `NOTES.md`.
3. Product intent, feature ownership, UX principle, data model, API contract, or taxonomy semantics changed: update the relevant numbered source-truth doc.
4. Run commands, seed reset, local development, or visual-test workflow changed: update `DEVELOPMENT.md`.
5. Prompt-writing guidance changed: update `CODEX_PROMPTING_GUIDE.md`.
6. Read order, document roles, or source-of-truth rules changed: update this index.

Do not copy every implementation detail into every doc. Prefer one authoritative update plus a short pointer from related quick-reference docs.

## Document Roles

### `AGENTS.md`

Durable AI-agent guide for mission, non-negotiables, implementation behavior, validation, route map, vocabulary, and drift warnings.

### `NOTES.md`

Concise current handoff: recently implemented work, strengths, weaknesses, next priorities, seed status, governance status, and known validation risks.

### `CURRENT_STATE.md`

Best "start here after AGENTS" implementation snapshot. Use it to avoid cold starts before editing code.

### `SCREEN_AND_ROUTE_INVENTORY.md`

Route-by-route implementation inventory with purpose, primary files, API dependencies, maturity, gaps, and presentation/capture relevance.

### `CODEX_PROMPTING_GUIDE.md`

Repo-specific Codex operating playbook with copy-ready context packs, route-specific implementation starters, improved templates, bad-to-better prompt examples, acceptance criteria patterns, a self-review checklist, and current best next prompts.

### `SIMPLIFICATION_ROADMAP.md`

Executive hierarchy simplification baseline for future UI work. It maps every major screen to Portfolio > Program > Initiative > Value Item > KPI / Metric, classifies primary/secondary/backstage concepts, and identifies where governance, evidence, repair, claim, mapping, chip, filter, and secondary-rollup complexity should move out of first-read executive surfaces.

### `01_PRODUCT_VISION.md`

Product intent, positioning, target audience, MVP boundaries, and success criteria.

### `02_FEATURES_AND_SCREENS.md`

Feature breakdown, screen inventory, and module boundaries. Later addenda capture current scorecard, program, value-library, and Value Lineage directions.

### `06_UX_AND_WIREFRAMES.md`

Source of truth for frontend behavior, visual direction, timeline/Gantt interaction, presentation/capture surfaces, Program Detail UX, managed library UX, and Value Lineage UX.

### `03_DATA_MODEL.md`

Source of truth for entity relationships, field expectations, value-realization model, outcome/indicator/claim/evidence vocabulary, and seed expectations.

### `04_API.md`

REST endpoint inventory, service boundaries, repository expectations, and backend projection contracts.

### `05_TAXONOMY.md`

Value taxonomy, suggestion rules, operational KPI/outcome taxonomy, template-to-outcome mapping rules, and seed story expectations.

### Quick Reference Docs

`API.md`, `UX.md`, `TAXONOMY.md`, and `DEVELOPMENT.md` are short operational references. They do not supersede the numbered source-of-truth docs. Keep them aligned when commands, route coverage, seed names, or quick-start guidance changes.

## Source-Of-Truth Rules

For product identity and priorities, follow:

1. `AGENTS.md`
2. `CURRENT_STATE.md`
3. `NOTES.md`
4. `01_PRODUCT_VISION.md`

For UX and frontend behavior, follow:

1. `06_UX_AND_WIREFRAMES.md`
2. `CURRENT_STATE.md`
3. `SCREEN_AND_ROUTE_INVENTORY.md`
4. `02_FEATURES_AND_SCREENS.md`

For data model and persistence, follow:

1. `03_DATA_MODEL.md`
2. `packages/types/src/index.ts`
3. `packages/types/src/operational-impact.ts`
4. `04_API.md`

For API behavior, follow:

1. `04_API.md`
2. `apps/api/src/value-trak.controller.ts`
3. `apps/api/src/value-trak.service.ts`
4. `apps/api/src/repositories/*`

For taxonomy and suggestions, follow:

1. `05_TAXONOMY.md`
2. `packages/types/src/operational-impact.ts`
3. `apps/api/src/data/taxonomy-pack.ts`
4. `apps/api/src/data/seed-data.ts`

## Conflict Resolution

If documents overlap, prefer the interpretation that:

- preserves OutcomeLine as roadmap plus business value storytelling
- keeps Program -> Initiative -> Incremental Value Item intact
- keeps timeline, presentation, and capture surfaces first-class
- avoids fake KPI ownership, fake ROI math, and unsupported causation
- uses contribution claims and evidence signals for credible value realization
- keeps aerospace seed stories realistic and business-readable
- preserves executive-clean UI polish

If implementation conflicts with product source truth, update the current-state docs to call out the gap. Do not rewrite product intent to match accidental code drift.

## Current Build Target

The current application is beyond the first shell slice. It includes working timeline, executive scorecard, Executive Benefit Summary, program gallery/detail, managed value library, outcome-assisted value item authoring, Value Lineage, saved cadence views, review packs, and dense visual test coverage.

Check `NOTES.md` before trusting visual status; some existing Playwright specs may be red while docs and API tests remain current.

The next implementation prompt should focus on a specific slice, not broad feature expansion.

## Future Doc Maintenance

When adding or changing docs:

- add them to this index
- state what they control
- mark whether they supersede older guidance
- keep `NOTES.md` concise
- keep `CURRENT_STATE.md` accurate to the actual repo

When changing implementation:

| Change                                        | Docs to check                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| Route, component, or screen behavior          | `CURRENT_STATE.md`, `SCREEN_AND_ROUTE_INVENTORY.md`, `06_UX_AND_WIREFRAMES.md` |
| API endpoint, DTO, repository, or shared type | `04_API.md`, `03_DATA_MODEL.md`, `CURRENT_STATE.md`                            |
| Benefit/KPI/outcome contribution semantics    | `03_DATA_MODEL.md`, `05_TAXONOMY.md`, `CURRENT_STATE.md`, `NOTES.md`           |
| Seed data or dense demo stories               | `03_DATA_MODEL.md`, `05_TAXONOMY.md`, `DEVELOPMENT.md`, `NOTES.md`             |
| Validation status or known failures           | `NOTES.md`, `CURRENT_STATE.md`                                                 |
