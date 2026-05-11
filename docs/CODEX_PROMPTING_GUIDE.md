# Codex Prompting Guide

This is a repo-specific operating playbook for writing stronger Codex 5.5 Extra High prompts for OutcomeLine.

Use it to compose implementation, critique, seed, UX, API, verification, and documentation prompts that preserve the current product identity.

## How To Use This Guide

This guide helps the user write future Codex prompts. It does not replace `docs/AGENTS.md`, `docs/CURRENT_STATE.md`, or `docs/SCREEN_AND_ROUTE_INVENTORY.md`.

Before writing a prompt, decide the exact surface and workflow. Strong OutcomeLine prompts should always name:

- route or surface
- files likely involved
- product truth to preserve
- implementation scope
- acceptance criteria
- validation commands
- docs to update if behavior changes

Default read block for implementation prompts:

```text
Read first:
1. docs/00_INDEX.md
2. docs/AGENTS.md
3. docs/NOTES.md
4. docs/CURRENT_STATE.md
5. docs/SCREEN_AND_ROUTE_INVENTORY.md
6. docs/06_UX_AND_WIREFRAMES.md
```

Add these when relevant:

```text
For data/API/taxonomy work, also read:
7. docs/03_DATA_MODEL.md
8. docs/04_API.md
9. docs/05_TAXONOMY.md
```

## Current Route Anchors For Prompts

Use `docs/SCREEN_AND_ROUTE_INVENTORY.md` for full detail, but start future prompts from these current route anchors:

- Timeline: `/timeline`, `/presentation/timeline`, `/capture/timeline`
- Executive scorecard: `/dashboard`, `/dashboard/executive`, `/executive-scorecard`, `/presentation/dashboard`, `/capture/dashboard`
- Executive benefits: `/benefits`, `/presentation/benefits`, `/capture/benefits`
- Programs: `/programs`, `/programs/:programId`
- Value Library / Value Stories: `/library`, `/value-stories`, `/library/value-items`
- Governance and review: `/outcome-mapping`, `/review-pack/:id`
- Supporting routes: `/initiatives`, `/settings`

If a requested route is not in this list or `apps/web/src/app/app.routes.ts`, ask Codex to verify the current route map before inventing a new surface.

## What Context To Include

Include:

- exact route, component, endpoint, repository, seed file, or shared type to change
- OutcomeLine identity to preserve: roadmap plus business value storytelling, not project tracking
- whether the route must remain presentation/capture safe
- likely files from `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- validation commands expected for the slice
- docs that must be updated if behavior changes
- seed story or attribution/evidence constraints when value realization is involved

Do not include:

- broad requests like "make the app better" with no route or workflow
- instructions to fabricate ROI, KPI deltas, baselines, or direct causation
- requests that turn the app into a task board, admin console, generic KPI dashboard, or unsupported ROI calculator
- long pasted copies of docs that already exist in the repo unless you are explicitly overriding them

## Context Packs

Copy one or more of these blocks into future prompts.

### Product Identity Context

```text
Product identity to preserve:
- OutcomeLine is a roadmap + business value storytelling application.
- It is not a generic project tracker, KPI dashboard, admin console, or unsupported ROI tool.
- The hierarchy is Program -> Initiative -> Incremental Value Item.
- The timeline/Gantt is the hero surface.
- Executive readability, screenshot-safe presentation routes, and business-value language are first-class.
- ContributionClaim and EvidenceSignal are central to credible value realization.
- OutcomeLine maps contribution, evidence, attribution, review readiness, and benefit story credibility. It does not own live enterprise KPI baselines.
- Do not fabricate ROI, KPI deltas, financial precision, direct causation, or additive benefit math.
```

### Timeline / Gantt Context

```text
Timeline context:
- Route: /timeline.
- Purpose: hero roadmap/Gantt and contributor planning surface.
- Files: apps/web/src/app/timeline/timeline.component.ts, apps/web/src/app/timeline/timeline-editing.ts, apps/web/src/app/timeline/value-entry-drawer.component.ts, apps/web/src/app/core/timeline-density.ts.
- APIs: roadmap/timeline, programs, initiatives, value-items, taxonomy, templates, KPIs, saved-views.
- Preserve URL-backed filters, shared query state, saved cadence views, meeting actions, density handling, edit-mode locality, and Program -> Initiative -> Incremental Value Item hierarchy.
- Product risk: turning the timeline into a generic schedule editor instead of a business-value roadmap.
```

### Executive Scorecard Context

```text
Executive scorecard context:
- Routes: /dashboard, /dashboard/executive, /executive-scorecard.
- Capture/presentation aliases: /capture/dashboard and /presentation/dashboard.
- Files: apps/web/src/app/executive-scorecard/executive-scorecard.component.ts plus child components in apps/web/src/app/executive-scorecard/*.
- APIs: GET /api/v1/dashboard/summary, roadmap/timeline, value-items, programs, categories.
- Preserve value-realization reading path: headline cards, outcome influence, realization review, briefing queue, supporting timeline context.
- Keep Impact Index / Needle Mover secondary to operational proof on executive surfaces.
- Product risk: score-first KPI dashboard drift or unsupported causal claims.
```

### Executive Benefits Context

```text
Executive benefits context:
- Routes: /benefits, /presentation/benefits, /capture/benefits.
- File: apps/web/src/app/benefits/benefits.component.ts.
- Route config: apps/web/src/app/app.routes.ts.
- API: GET /api/v1/benefits/summary, built from apps/api/src/benefits-summary.ts.
- Tests: apps/api/src/benefits-summary.spec.ts and tests/visual/benefits.visual.spec.ts.
- Purpose: executive front door for benefit realization stories, assurance, attention items, and decision guidance.
- Preserve forecast/finance-validation caveats and separation between operational benefit and financial benefit.
- Current gap: presentation/capture variants reuse the same content projection; there is no bespoke benefit-slide composer yet.
- Product risk: presenting forecast dollars, operational indicators, or evidence signals as realized financial ROI.
```

### Roadmap Value Governance Context

```text
Roadmap Value Governance context:
- Route: /outcome-mapping.
- File: apps/web/src/app/outcome-mapping/outcome-mapping.component.ts.
- API: GET /api/v1/outcome-mapping and POST /api/v1/outcome-mapping/suggest-value-item.
- Backend: apps/api/src/outcome-mapping.ts and apps/api/src/outcome-mapping.spec.ts.
- Purpose: governance/audit workbench for benefit story readiness, gaps, evidence register, coverage matrix, and mapping rules.
- Keep it read-only unless the prompt explicitly scopes repair actions.
- Product risk: turning governance into a BI dashboard, admin table, or KPI baseline owner.
```

### Program Gallery / Program Detail Context

```text
Program context:
- Routes: /programs and /programs/:programId.
- Files: apps/web/src/app/programs/program-gallery.component.ts and apps/web/src/app/programs/program-detail.component.ts.
- APIs: programs, initiatives, value-items, business areas, categories, KPIs, PATCH /programs/:id.
- Program Gallery is the portfolio value-story tile view.
- Program Detail is an editable program command center/workbench, not a generic project page.
- Preserve hierarchy, scoped filters, child initiatives, value proof points, Program Value Review, and outcome contribution ledger.
- Product risk: PM-board drift, excessive task detail, or losing executive readability.
```

### Value Library Context

```text
Value Library context:
- Routes: /library for reusable patterns; /value-stories for reusable story inventory; /library/value-items is the legacy Value Stories alias.
- File: apps/web/src/app/library/value-library.component.ts.
- APIs: value categories, subtypes, templates, value items, programs, initiatives, KPIs, template snapshot creation.
- Purpose: /library is the managed business value template catalog with 19 categories, 81 subtypes, and 405 seeded templates; /value-stories is the reusable business value story inventory from existing Incremental Value Items.
- Preserve compact taxonomy rail, scan-friendly results, sticky preview panel, and Use Template snapshot flow.
- Product risk: recombining story inventory and pattern authoring into one crowded default page, admin table drift, or long KPI lists that make either surface hard to scan.
```

### Value Item Drawer / Needle Mover / Outcome Mapping Context

```text
Value item authoring context:
- Primary file: apps/web/src/app/timeline/value-entry-drawer.component.ts.
- Shared display: apps/web/src/app/shared/components/needle-mover-gauge/needle-mover-gauge.component.ts.
- APIs: suggestions/value-items, value-items create/update, value templates, outcome-mapping/suggest-value-item.
- Purpose: low-friction authoring of Incremental Value Items with optional outcome contribution mapping.
- Preserve suggestion-assisted wording, Impact Index/Needle Mover capture, optional Suggested Outcome Mapping, ContributionClaim, EvidenceSignal, review notes, and skip flow.
- Product risk: making outcome mapping mandatory KPI admin, duplicating claims, or treating Impact Index as primary proof.
```

### Seed Data / Aerospace Story Context

```text
Seed data context:
- Files: apps/api/src/data/seed-data.ts, apps/api/src/data/dense-demo-data.ts, apps/api/src/data/taxonomy-pack.ts, infra/postgres/*.sql.
- Tests: apps/api/src/repositories/in-memory-value-trak.repository.spec.ts, apps/api/src/benefits-summary.spec.ts, apps/api/src/outcome-mapping.spec.ts.
- Seed programs should tell aerospace-realistic stories across production completion, material readiness, MRB/BFE/working capital, manufacturing engineering, MRO/AOG, machine visibility, predictive maintenance, supply chain, inventory/spares, field service, and customer support.
- Use real operational units where numeric evidence exists.
- Forecasts must remain non-additive unless externally validated.
- Product risk: generic demo names, fake deltas, fake ROI, or abstract score-only evidence.
```

### API / Repository Context

```text
API/repository context:
- NestJS API lives in apps/api.
- Shared contracts and operational-impact helpers live in packages/types.
- Controller/service/repository files: apps/api/src/value-trak.controller.ts, apps/api/src/value-trak.service.ts, apps/api/src/repositories/*.
- Repository implementations: in-memory and PostgreSQL. Preserve parity when changing behavior.
- Frontend API client: apps/web/src/app/core/api.service.ts.
- Product risk: changing API shape without updating shared types, repository parity, docs, and focused tests.
```

### Testing / Validation Context

```text
Testing context:
- npm run build builds shared types, API, and web.
- npm test runs API Jest tests.
- npm run test:visual runs Playwright visual coverage for timeline density, presentation/capture, scorecard, Program Detail, Review Pack, benefits including presentation/capture variants, governance, and outcome creation flow.
- Focused API examples:
  - npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand
  - npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts --runInBand
  - npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts --runInBand
  - npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand
- Check docs/NOTES.md for current build warnings and visual-test caveats before promising a green visual suite.
```

### Documentation Update Context

```text
Documentation update context:
- Update docs/CURRENT_STATE.md when app shape, routes, data model, seed stories, tests, or known gaps change.
- Update docs/NOTES.md with concise handoff facts only.
- Update docs/SCREEN_AND_ROUTE_INVENTORY.md when route purpose, files, API dependencies, maturity, gaps, or presentation/capture relevance change.
- Update docs/00_INDEX.md only when document roles or read order change.
- Do not turn NOTES.md into a long archive.
```

## Route-Specific Implementation Prompt Starters

Use these starters as copy-ready scaffolds. Replace bracketed placeholders.

### `/timeline`

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read first:
1. docs/AGENTS.md
2. docs/CURRENT_STATE.md
3. docs/SCREEN_AND_ROUTE_INVENTORY.md
4. docs/06_UX_AND_WIREFRAMES.md

Surface:
/timeline, the hero roadmap/Gantt and contributor planning surface.

Likely files:
- apps/web/src/app/timeline/timeline.component.ts
- apps/web/src/app/timeline/timeline-editing.ts
- apps/web/src/app/timeline/value-entry-drawer.component.ts
- apps/web/src/app/core/timeline-density.ts
- apps/web/src/app/core/value-story-view-state.ts

Task:
[Implement or fix the specific timeline behavior.]

Product risk to avoid:
Do not turn the timeline into a generic schedule editor. Preserve Program -> Initiative -> Incremental Value Item, business-value labels, URL-backed filters, saved cadence views, density handling, and local edit sessions.

Acceptance criteria:
[List exact user-visible outcomes.]

Validation:
- npm run build
- npm test
- npm run test:visual if timeline density, presentation, capture, or screenshots changed

Docs:
Update docs/CURRENT_STATE.md, docs/NOTES.md, and docs/SCREEN_AND_ROUTE_INVENTORY.md if behavior, maturity, or known gaps change.
```

### `/presentation/timeline` And `/capture/timeline`

```text
Surface:
/presentation/timeline and /capture/timeline, screenshot-safe executive timeline routes.

Likely files:
- apps/web/src/app/presentation/presentation.component.ts
- apps/web/src/app/timeline/timeline.component.ts
- apps/web/src/app/core/value-story-view-state.ts
- apps/web/src/app/core/meeting-actions.ts

Task:
[Implement or fix the specific presentation/capture timeline behavior.]

Product risk to avoid:
Do not expose app chrome, edit controls, drawers, hover-only affordances, or dense admin metadata. The route must remain deck/screenshot safe.

Acceptance criteria:
[Define screenshot-safe outcome, query state preservation, and visual density expectations.]

Validation:
- npm run build
- npm test
- npm run test:visual

Docs:
Update current-state and route inventory docs if presentation/capture behavior changes.
```

### `/dashboard`, `/dashboard/executive`, `/executive-scorecard`

```text
Surface:
Executive Scorecard routes: /dashboard, /dashboard/executive, /executive-scorecard.

Likely files:
- apps/web/src/app/executive-scorecard/executive-scorecard.component.ts
- apps/web/src/app/executive-scorecard/outcome-influence-summary.component.ts
- apps/web/src/app/executive-scorecard/value-realization-review.component.ts
- apps/web/src/app/executive-scorecard/executive-briefing-queue.component.ts
- apps/web/src/app/executive-scorecard/scorecard-timeline-support.component.ts
- apps/web/src/app/core/value-story-view-state.ts

Task:
[Implement or fix the scorecard behavior.]

Product risk to avoid:
Avoid score-first KPI dashboard drift. Lead with value realization, evidence, attribution-safe talking points, and executive attention.

Acceptance criteria:
[Define the scorecard reading path and proof/caveat behavior.]

Validation:
- npm run build
- npm test
- npm run test:visual if scorecard layout or presentation/capture behavior changes

Docs:
Update docs/CURRENT_STATE.md and docs/SCREEN_AND_ROUTE_INVENTORY.md if scorecard behavior or maturity changes.
```

### `/presentation/dashboard` And `/capture/dashboard`

```text
Surface:
/presentation/dashboard and /capture/dashboard, screenshot-safe Executive Scorecard routes.

Likely files:
- apps/web/src/app/executive-scorecard/executive-scorecard.component.ts
- apps/web/src/app/executive-scorecard/*.component.ts
- apps/web/src/app/core/value-story-view-state.ts
- apps/web/src/app/core/meeting-actions.ts

Task:
[Implement or fix the presentation/capture scorecard behavior.]

Product risk to avoid:
Do not show filters, edit actions, app chrome, dense widgets, or unsupported KPI/ROI math in capture/presentation mode.

Acceptance criteria:
[Define clean route behavior, query preservation, and screenshot-safe rendering.]

Validation:
- npm run build
- npm test
- npm run test:visual

Docs:
Update current-state and route inventory docs if route behavior changes.
```

### `/benefits`, `/presentation/benefits`, And `/capture/benefits`

```text
Surface:
/benefits, Executive Benefit Summary.
Clean variants: /presentation/benefits and /capture/benefits.

Likely files:
- apps/web/src/app/benefits/benefits.component.ts
- apps/web/src/app/app.routes.ts if route behavior changes
- apps/api/src/benefits-summary.ts
- apps/api/src/benefits-summary.spec.ts
- packages/types/src/index.ts if contracts change
- tests/visual/benefits.visual.spec.ts if UI behavior changes

Task:
[Implement or fix the specific benefit-summary behavior.]

Product risk to avoid:
Do not present forecast financial value as realized. Do not turn benefit stories into raw mapping mechanics, fake ROI, or KPI baseline ownership.
Do not expose governance CTAs, details drawers, app chrome, or unfinished workflow controls on presentation/capture variants.

Acceptance criteria:
[Define benefit-story, evidence, assurance, finance-caveat, leadership-decision, and screenshot-safe route outcomes.]

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand
- npm run test:visual if UI changes

Docs:
Update docs/CURRENT_STATE.md, docs/NOTES.md, and docs/SCREEN_AND_ROUTE_INVENTORY.md if maturity, gaps, or route behavior changes.
```

### `/programs`

```text
Surface:
/programs, Program Gallery portfolio value-story view.

Likely files:
- apps/web/src/app/programs/program-gallery.component.ts
- apps/web/src/app/core/api.service.ts if API use changes

Task:
[Implement or fix the Program Gallery behavior.]

Product risk to avoid:
Do not create a generic portfolio admin grid. Preserve program value-story tiles, rollups, proof-point dots, filters, and executive scanning.

Acceptance criteria:
[Define portfolio scanning, filtering, rollup, and create-program outcomes.]

Validation:
- npm run build
- npm test
- npm run test:visual if gallery layout or screenshots change

Docs:
Update route inventory and current-state docs if behavior changes.
```

### `/programs/:programId`

```text
Surface:
/programs/:programId, Program Detail command center/workbench.

Likely files:
- apps/web/src/app/programs/program-detail.component.ts
- apps/web/src/app/timeline/value-entry-drawer.component.ts if scoped value authoring changes
- apps/web/src/app/core/api.service.ts
- apps/api/src/value-trak.service.ts and repositories if projection changes

Task:
[Implement or refine the specific Program Detail workflow.]

Product risk to avoid:
Do not turn Program Detail into a generic project page. Preserve roadmap briefing, child initiatives, value proof points, Program Value Review, outcome contribution ledger, and screenshot-safe program-review readability.

Acceptance criteria:
[Define command-center behavior and business-value reading path.]

Validation:
- npm run build
- npm test
- npm run test:visual if Program Detail visual behavior changes

Docs:
Update docs/CURRENT_STATE.md and docs/SCREEN_AND_ROUTE_INVENTORY.md if Program Detail maturity or gaps change.
```

### `/library`, `/value-stories`, And `/library/value-items`

```text
Surface:
/library, reusable Value Library pattern catalog.
/value-stories, reusable business value story inventory.
/library/value-items, legacy alias for /value-stories.

Likely file:
- apps/web/src/app/library/value-library.component.ts

APIs:
value categories, value subtypes, value templates, value items, programs, initiatives, KPIs, template snapshot create.

Task:
[Implement or fix the specific library behavior.]

Product risk to avoid:
Do not turn the library into a dense admin table and do not bury the reusable pattern catalog under value-story cards. Preserve compact taxonomy rail, scan-friendly result rows, sticky preview, and Use Template snapshot flow on /library. Keep value-story cards, Program grouping, story filters, and Copy brief on /value-stories.

Acceptance criteria:
[Define template scanning, filtering, preview, authoring, or snapshot behavior.]

Validation:
- npm run build
- npm test
- npm run test:visual if library layout needs visual coverage

Docs:
Update current-state and route inventory docs if route behavior changes.
```

### `/outcome-mapping`

```text
Surface:
/outcome-mapping, Roadmap Value Governance.

Likely files:
- apps/web/src/app/outcome-mapping/outcome-mapping.component.ts
- apps/api/src/outcome-mapping.ts
- apps/api/src/outcome-mapping.spec.ts
- packages/types/src/index.ts and packages/types/src/operational-impact.ts if contracts change

Task:
[Implement or fix the specific governance behavior.]

Product risk to avoid:
Do not turn governance into a BI dashboard, KPI baseline owner, or admin table. Preserve benefit-story audit, gaps, evidence register, coverage matrix, mapping rules, and attribution-safe language.

Acceptance criteria:
[Define governance view, repair action, evidence, or mapping-rule outcome.]

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts --runInBand
- npm run test:visual if UI changes

Docs:
Update current-state and route inventory docs if maturity or known gaps change.
```

### `/review-pack/:id`

```text
Surface:
/review-pack/:id, saved cadence meeting launcher.

Likely files:
- apps/web/src/app/review-pack/review-pack.component.ts
- apps/web/src/app/core/meeting-actions.ts
- apps/web/src/app/core/value-story-view-state.ts

Task:
[Implement or fix the Review Pack behavior.]

Product risk to avoid:
Do not turn Review Pack into an export builder or permissions console. It is a compact meeting launcher for saved storytelling state.

Acceptance criteria:
[Define saved state restoration, launch cards, links, and query preservation.]

Validation:
- npm run build
- npm test
- npm run test:visual if review-pack behavior changes

Docs:
Update current-state and route inventory docs if behavior changes.
```

### Value Item Drawer / Outcome-Assisted Authoring

```text
Surface:
Value item drawer and outcome-assisted authoring.

Likely files:
- apps/web/src/app/timeline/value-entry-drawer.component.ts
- apps/web/src/app/shared/components/needle-mover-gauge/needle-mover-gauge.component.ts
- apps/web/src/app/core/api.service.ts
- packages/types/src/operational-impact.ts
- apps/api/src/value-trak.service.ts if suggestion/persistence behavior changes

Task:
[Implement or fix the authoring workflow.]

Product risk to avoid:
Do not make outcome mapping mandatory KPI administration. Keep Suggested Outcome Mapping optional, conservative, editable, and attribution safe.

Acceptance criteria:
[Define drawer fields, claim/evidence behavior, skip/edit/accept flow, and no-duplicate-claim rules.]

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand
- npm run test:visual if outcome creation flow changes

Docs:
Update current-state docs if authoring behavior or contribution/evidence semantics change.
```

### Seed Data / Dense Demo Data

```text
Surface:
Seed data and dense demo data.

Likely files:
- apps/api/src/data/seed-data.ts
- apps/api/src/data/dense-demo-data.ts
- apps/api/src/data/taxonomy-pack.ts
- infra/postgres/002_seed.sql
- infra/postgres/003_dense_seed.sql
- packages/types/src/operational-impact.ts if taxonomy/helpers change

Task:
[Implement or repair the specific seed story, evidence, claim, or dense scenario.]

Product risk to avoid:
Do not add generic demo filler, fake KPI deltas, fake ROI, or abstract score-only evidence. Keep aerospace stories credible and conservative.

Acceptance criteria:
[Define program/initiative/value-item/claim/evidence expectations.]

Validation:
- npm test
- npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts benefits-summary.spec.ts outcome-mapping.spec.ts --runInBand
- npm run build
- npm run test:visual if visual seed assumptions changed

Docs:
Update docs/CURRENT_STATE.md, docs/NOTES.md, docs/03_DATA_MODEL.md, docs/04_API.md, and docs/05_TAXONOMY.md only where seed expectations or examples changed.
```

### API Projection Changes

```text
Surface:
API projection or repository behavior.

Likely files:
- apps/api/src/value-trak.controller.ts
- apps/api/src/value-trak.service.ts
- apps/api/src/repositories/value-trak.repository.ts
- apps/api/src/repositories/in-memory-value-trak.repository.ts
- apps/api/src/repositories/postgres-value-trak.repository.ts
- packages/types/src/index.ts
- packages/types/src/operational-impact.ts
- apps/web/src/app/core/api.service.ts if frontend calls change

Task:
[Implement or fix the specific projection, endpoint, DTO, or repository behavior.]

Product risk to avoid:
Do not change one repository without preserving parity. Do not alter shared contracts without updating API, web, tests, and docs.

Acceptance criteria:
[Define endpoint response, repository parity, frontend compatibility, and attribution/evidence semantics.]

Validation:
- npm run build
- npm test
- focused API tests: [list exact specs]

Docs:
Update docs/04_API.md, docs/03_DATA_MODEL.md, docs/CURRENT_STATE.md, and route inventory docs if API shape or route dependencies change.
```

## Improved General Templates

### Implementation Prompt Template

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read first:
1. docs/00_INDEX.md
2. docs/AGENTS.md
3. docs/NOTES.md
4. docs/CURRENT_STATE.md
5. docs/SCREEN_AND_ROUTE_INVENTORY.md
6. docs/06_UX_AND_WIREFRAMES.md

Task:
Implement [specific behavior] on [route/component/API].

Likely files:
- [file]
- [file]

Product constraints:
- Preserve OutcomeLine as roadmap + business value storytelling, not generic project tracking.
- Preserve Program -> Initiative -> Incremental Value Item.
- Use ContributionClaim and EvidenceSignal correctly where value realization is involved.
- Do not fabricate KPI ownership, ROI, baselines, direct causation, or additive benefit math.
- Keep presentation/capture routes screenshot-safe if touched.

Implementation scope:
- [scope item]
- [scope item]
- Avoid unrelated refactors.

Acceptance criteria:
- [observable result]
- [observable result]

Validation:
- npm run build
- npm test
- [focused tests]
- npm run test:visual if UI/presentation/capture/timeline density changed

Docs:
Update docs/CURRENT_STATE.md, docs/NOTES.md, and docs/SCREEN_AND_ROUTE_INVENTORY.md if behavior, route maturity, tests, or known gaps change.
```

### Critique / Iteration Prompt Template

```text
You are Codex 5.5 Extra High reviewing OutcomeLine.

Read:
1. docs/AGENTS.md
2. docs/CURRENT_STATE.md
3. docs/SCREEN_AND_ROUTE_INVENTORY.md
4. docs/06_UX_AND_WIREFRAMES.md

Surface:
[route/component/files]

Critique goal:
Assess whether this surface supports executive business value storytelling.

Focus on:
- business-value clarity
- presentation/capture safety if relevant
- avoidance of generic PM/admin-console drift
- attribution-safe KPI/outcome wording
- ContributionClaim/EvidenceSignal use where relevant
- UI density, hierarchy, polish, and screenshot safety
- missing tests, stale docs, or seed assumptions

Do not implement unless you find a small obvious bug that blocks inspection.

Return:
1. Findings ordered by severity with file/line references
2. Product risks
3. Suggested next implementation slice
4. Verification gaps
```

### Seed Data / Data-Model Prompt Template

```text
You are Codex 5.5 Extra High working on OutcomeLine seed/data-model quality.

Read:
1. docs/AGENTS.md
2. docs/CURRENT_STATE.md
3. docs/03_DATA_MODEL.md
4. docs/05_TAXONOMY.md
5. docs/SCREEN_AND_ROUTE_INVENTORY.md

Task:
Update seed/data-model support for [specific aerospace story or model].

Seed story constraints:
- Keep aerospace-realistic language.
- Use Program -> Initiative -> Incremental Value Item.
- Use ContributionClaim and EvidenceSignal for credible value stories.
- Use real operational units when numeric evidence exists.
- Forecasts must remain non-additive unless explicitly validated.
- Do not create fake KPI baselines, fake ROI, arbitrary score deltas, or direct causation.

Likely files:
- apps/api/src/data/seed-data.ts
- apps/api/src/data/dense-demo-data.ts
- apps/api/src/data/taxonomy-pack.ts
- packages/types/src/operational-impact.ts
- apps/api/src/repositories/*
- relevant API specs

Validation:
- npm test
- npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts benefits-summary.spec.ts outcome-mapping.spec.ts --runInBand
- npm run build

Docs:
Update docs/CURRENT_STATE.md and docs/NOTES.md if seed expectations, visual assumptions, or known gaps change.
```

### UX Polish Prompt Template

```text
You are Codex 5.5 Extra High polishing a OutcomeLine UX surface.

Read:
1. docs/AGENTS.md
2. docs/CURRENT_STATE.md
3. docs/06_UX_AND_WIREFRAMES.md
4. docs/SCREEN_AND_ROUTE_INVENTORY.md

Surface:
[route/component]

Goal:
Improve [specific UX problem] while preserving executive readability and business value storytelling.

Design constraints:
- No generic admin table/card-wall drift.
- Keep hierarchy and labels scan-friendly.
- Keep text inside containers across mobile and desktop.
- Preserve presentation/capture cleanliness if those routes are touched.
- Use operational evidence and attribution-safe wording when showing outcome/KPI value.
- Do not make broad visual theme changes outside the surface.

Acceptance criteria:
- [layout/readability result]
- [interaction result]
- [responsive or screenshot-safe result]

Validation:
- npm run build
- focused manual/Playwright check for [route]
- npm run test:visual if presentation/capture/timeline/dense behavior changed

Docs:
Update docs only if current behavior, maturity, or design standards changed.
```

### Tests / Verification Prompt Template

```text
You are Codex 5.5 Extra High strengthening OutcomeLine verification.

Read:
1. docs/AGENTS.md
2. docs/CURRENT_STATE.md
3. docs/SCREEN_AND_ROUTE_INVENTORY.md
4. docs/NOTES.md

Testing goal:
Add or repair tests for [behavior].

Preserve:
- timeline/presentation/capture safety
- contribution claim and evidence semantics
- seed data realism
- attribution-safe outcome/KPI wording
- Program -> Initiative -> Incremental Value Item hierarchy

Likely test areas:
- apps/api/src/*.spec.ts for backend/domain logic
- apps/api/src/repositories/*.spec.ts for repository and seed integrity
- tests/visual/*.visual.spec.ts for UI/presentation/capture routes

Validation:
- Run the focused test first.
- Then run npm test and npm run build when relevant.
- If visual baselines change, explain why and do not update snapshots unless requested.
```

### Docs-After-Implementation Prompt Add-On

```text
After implementation, update docs:
- docs/CURRENT_STATE.md if app shape, routes, data model, seed stories, tests, or known gaps changed.
- docs/NOTES.md with a concise handoff note only if future agents need to know it.
- docs/SCREEN_AND_ROUTE_INVENTORY.md if route/component maturity, API dependencies, or gaps changed.
- docs/03_DATA_MODEL.md, docs/04_API.md, or docs/05_TAXONOMY.md only if source-truth data/API/taxonomy guidance changed.

Do not turn NOTES.md into an archive.
```

## Bad Prompt -> Better Prompt

### 1. Dashboard

Bad:

```text
Make the dashboard better.
```

Better:

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/AGENTS.md, docs/CURRENT_STATE.md, docs/SCREEN_AND_ROUTE_INVENTORY.md, and docs/06_UX_AND_WIREFRAMES.md.

Surface:
/dashboard, /dashboard/executive, and /executive-scorecard.

Task:
Improve the Executive Scorecard reading path so leaders can scan value realization, outcome influence, realization review, briefing queue, and timeline support without score-first KPI dashboard drift.

Likely files:
- apps/web/src/app/executive-scorecard/executive-scorecard.component.ts
- apps/web/src/app/executive-scorecard/*.component.ts

Acceptance criteria:
- Headline cards still lead.
- Outcome/evidence/attribution language stays conservative.
- Impact Index / Needle Mover remains secondary.
- Presentation/capture aliases are not degraded.

Validation:
- npm run build
- npm test
- npm run test:visual if layout changes
```

Why better: It names the routes, files, product risk, reading path, and validation.

### 2. Timeline

Bad:

```text
Fix the timeline.
```

Better:

```text
Surface:
/timeline.

Task:
Fix [specific timeline issue] while preserving URL-backed filters, saved cadence views, local edit sessions, density clustering, and Program -> Initiative -> Incremental Value Item hierarchy.

Likely files:
- apps/web/src/app/timeline/timeline.component.ts
- apps/web/src/app/timeline/timeline-editing.ts
- apps/web/src/app/core/timeline-density.ts
- apps/web/src/app/core/value-story-view-state.ts

Acceptance criteria:
- [specific broken behavior no longer occurs]
- Query state remains shareable.
- Capture/presentation timeline routes do not show edit controls.

Validation:
- npm run build
- npm test
- npm run test:visual
```

Why better: It turns a vague fix request into a route-scoped behavioral repair.

### 3. KPIs

Bad:

```text
Add KPIs.
```

Better:

```text
Task:
Add [specific operational outcome or leading indicator behavior] using OutcomeLine's contribution/evidence model.

Read docs/03_DATA_MODEL.md, docs/05_TAXONOMY.md, and packages/types/src/operational-impact.ts.

Constraints:
- OutcomeLine maps contribution and evidence; it does not own live enterprise KPI baselines.
- Use BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, and EvidenceSignal where value realization is involved.
- Do not fabricate KPI deltas, ROI, baselines, or direct causation.

Likely files:
- packages/types/src/operational-impact.ts
- apps/api/src/data/seed-data.ts
- apps/api/src/outcome-mapping.ts
- apps/api/src/benefits-summary.ts

Validation:
- npm test
- npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts benefits-summary.spec.ts --runInBand
- npm run build
```

Why better: It uses the current governance model instead of generic KPI admin.

### 4. Benefits Page

Bad:

```text
Make the benefits page nicer.
```

Better:

```text
Surface:
/benefits, Executive Benefit Summary.

Task:
Polish [specific section] so executives can understand benefit assurance, evidence, forecast caveats, and leadership decision guidance faster.

Likely files:
- apps/web/src/app/benefits/benefits.component.ts
- apps/api/src/benefits-summary.ts if projection copy or fields change
- tests/visual/benefits.visual.spec.ts if UI behavior changes

Constraints:
- Keep operational benefit separate from financial benefit.
- Forecast financial values must remain clearly labeled Forecast.
- Do not expose raw mapping mechanics or fake ROI.

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand
- npm run test:visual if UI changes
```

Why better: It preserves benefit-story credibility and names the test surface.

### 5. Seed Data

Bad:

```text
Improve seed data.
```

Better:

```text
Task:
Harden seed data for [specific aerospace story, such as MRO/AOG response or material readiness].

Likely files:
- apps/api/src/data/seed-data.ts
- apps/api/src/data/dense-demo-data.ts
- apps/api/src/data/taxonomy-pack.ts

Acceptance criteria:
- Program -> Initiative -> Incremental Value Item hierarchy remains intact.
- Every new value item has realistic contribution/evidence context.
- Numeric evidence uses real operational units.
- Forecasts remain non-additive and finance-caveated where relevant.

Validation:
- npm test
- npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts benefits-summary.spec.ts outcome-mapping.spec.ts --runInBand
- npm run build
```

Why better: It anchors seed changes to a business story and testable evidence rules.

### 6. Program Detail

Bad:

```text
Make Program Detail more useful.
```

Better:

```text
Surface:
/programs/:programId, Program Detail command center.

Task:
Improve [specific Program Detail workflow] so program leads can review roadmap briefing, child initiatives, proof points, Program Value Review, and outcome contribution ledger from one executive-readable workbench.

Likely file:
- apps/web/src/app/programs/program-detail.component.ts

Product risk:
Do not turn this into a generic project-management page or task board.

Acceptance criteria:
- [specific workflow] is easier to scan and act on.
- Business-value proof remains more prominent than task status.
- Program-scoped creation/editing remains intact.

Validation:
- npm run build
- npm test
- npm run test:visual if visual behavior changes
```

Why better: It names the command-center role and the PM-drift risk.

### 7. Value Library

Bad:

```text
Clean up the value library.
```

Better:

```text
Surface:
/library for reusable patterns; /value-stories for reusable story inventory; /library/value-items as the legacy story alias.

Task:
Improve [specific filtering, preview, template editing, or Use Template flow] while keeping the 405-template catalog compact and scan-friendly.

Likely file:
- apps/web/src/app/library/value-library.component.ts

Acceptance criteria:
- Taxonomy rail remains compact.
- Result rows remain readable.
- Preview panel keeps outcome, evidence, and suggested KPI context without long admin lists.
- Use Template continues to create a value item snapshot.
- Value Stories inventory stays on /value-stories instead of competing with the /library first read.

Validation:
- npm run build
- npm test
```

Why better: It protects catalog ergonomics and the snapshot model.

### 8. Presentation Mode

Bad:

```text
Fix presentation mode.
```

Better:

```text
Surface:
/presentation/timeline and /presentation/dashboard.

Task:
Fix [specific presentation issue] while preserving screenshot-safe, deck-ready output and query-state restoration.

Likely files:
- apps/web/src/app/presentation/presentation.component.ts
- apps/web/src/app/executive-scorecard/executive-scorecard.component.ts
- apps/web/src/app/core/value-story-view-state.ts
- apps/web/src/app/core/meeting-actions.ts

Acceptance criteria:
- No app chrome or edit controls appear.
- Scope/date/story state matches the working route query.
- Output remains clean for screenshot or print/PDF.

Validation:
- npm run build
- npm test
- npm run test:visual
```

Why better: It names the presentation routes and screenshot-safety rules.

### 9. Edit Mode

Bad:

```text
Add edit mode.
```

Better:

```text
Surface:
/timeline edit mode.

Task:
Add [specific edit gesture or save behavior] to the existing timeline edit session model.

Likely files:
- apps/web/src/app/timeline/timeline.component.ts
- apps/web/src/app/timeline/timeline-editing.ts

Constraints:
- Keep drags and creates local until Save changes.
- Show pending state without writing immediately.
- Do not expose edit controls in capture or presentation routes.
- Preserve Program -> Initiative -> Incremental Value Item.

Validation:
- npm run build
- npm test
- npm run test:visual if timeline edit visuals changed
```

Why better: It acknowledges edit mode already exists and scopes the extension.

### 10. Executive Look

Bad:

```text
Make it look executive.
```

Better:

```text
Surface:
[specific route].

Task:
Polish [specific section/component] for executive readability.

Design constraints:
- Clean hierarchy, restrained color, compact controls, clear labels.
- No generic card wall, task board, or admin table drift.
- Use operational evidence and attribution-safe wording.
- Keep text inside containers across desktop and mobile.
- Preserve capture/presentation cleanliness if those routes are touched.

Acceptance criteria:
- [specific executive scanning outcome]
- [specific screenshot/capture outcome]
- [specific responsive outcome]

Validation:
- npm run build
- npm run test:visual if presentation/capture/timeline/dense behavior changed
```

Why better: It turns style preference into concrete, testable design standards.

## Acceptance Criteria Patterns

Copy these into prompts as needed.

### Executive Readability

```text
Acceptance criteria:
- A leader can understand the business value story in under 30 seconds.
- Business outcome, evidence, confidence/assurance, and recommended decision are visible before implementation detail.
- Labels use business-facing language, not engineering/internal jargon.
- Impact Index / Needle Mover is secondary to operational proof on executive surfaces.
```

### Screenshot / Capture Safety

```text
Acceptance criteria:
- Presentation/capture routes show no app chrome, edit controls, drawer controls, hover-only UI, or unfinished workflow affordances.
- The route renders cleanly at desktop presentation width and common screenshot sizes.
- Print/PDF utility controls are hidden in print output.
- The visual story is understandable without hover.
```

### Attribution-Safe Value Language

```text
Acceptance criteria:
- Copy uses conservative language such as contributes to, enables, reduces risk around, supports, or provides evidence for unless direct attribution is proven.
- Forecast values are labeled Forecast.
- Financial values are not shown as realized unless finance validation is explicit.
- No fake KPI deltas, ROI, baselines, direct causation, or additive benefit math are introduced.
```

### Route Query-State Preservation

```text
Acceptance criteria:
- Existing query parameters for date range, viewport, preset, selected programs, business area, category, and Needle Mover threshold continue to round-trip.
- Saved cadence views, Review Pack launch links, presentation links, capture links, and copied links preserve the same story state.
- Shared logic in apps/web/src/app/core/value-story-view-state.ts is reused when applicable.
```

### Timeline Density / Presentation Behavior

```text
Acceptance criteria:
- Low-density rows remain readable without unnecessary clustering.
- Dense rows stagger, prioritize, or cluster markers without label overlap.
- Presentation/capture timeline routes stay curated and do not auto-expand dense rows.
- Direct labels emphasize strongest proof points; secondary items remain accessible through expansion or detail.
```

### Seed Data Realism

```text
Acceptance criteria:
- Seed stories use aerospace-realistic program, initiative, and value-item language.
- Numeric evidence uses real operational units such as days, hours, percent readiness, dollars, minutes, counts, downtime, or cycle time.
- ContributionClaim and EvidenceSignal records support credible value storytelling.
- Forecast claims remain conservative and non-additive unless externally validated.
```

### Program -> Initiative -> Incremental Value Item Hierarchy

```text
Acceptance criteria:
- Programs remain first-class value-story containers.
- Initiatives remain roadmap workstreams under programs, including lightweight child initiatives where already supported.
- Incremental Value Items remain business-facing proof points attached to initiatives.
- No route or API change flattens the hierarchy into generic tasks or milestones.
```

### Docs Alignment

```text
Acceptance criteria:
- docs/CURRENT_STATE.md reflects changed routes, app shape, tests, seed stories, or known gaps.
- docs/NOTES.md contains only concise handoff facts.
- docs/SCREEN_AND_ROUTE_INVENTORY.md reflects route maturity, primary files, API dependencies, and gaps.
- Source-truth docs are updated only when product/data/API/taxonomy intent changes.
```

### Build / Test Validation

```text
Acceptance criteria:
- npm run build completes, or the remaining warnings/failures are explained.
- npm test completes for API/domain changes.
- Focused API tests run for benefits, outcome mapping, seed integrity, or suggestions when those areas change.
- npm run test:visual runs for timeline, presentation, capture, scorecard, Program Detail, benefits, governance, or outcome-creation UI changes.
- Visual snapshots are not updated unless explicitly requested.
```

## Codex Self-Review Checklist

Append this to implementation prompts:

```text
Before final response, self-review:
- Did the change preserve roadmap + business value storytelling?
- Did it avoid generic PM/admin-console drift?
- Did it preserve Program -> Initiative -> Incremental Value Item?
- Did it keep timeline/presentation/capture routes clean if touched?
- Did it avoid fake KPI ownership, fake ROI, fake deltas, financial precision, or unsupported causation?
- Did it use ContributionClaim and EvidenceSignal correctly where value realization is involved?
- Did it keep Impact Index / Needle Mover secondary to operational proof on executive surfaces?
- Did it preserve shared query-state behavior through apps/web/src/app/core/value-story-view-state.ts when relevant?
- Did it update docs when behavior, route maturity, tests, data model, API shape, or known gaps changed?
- Did it run npm run build and the focused tests appropriate to the slice?
```

## Current Best Next Prompts

These are scoped prompts that fit the current state.

### 1. Program Detail Command-Center Refinement

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/AGENTS.md, docs/CURRENT_STATE.md, docs/SCREEN_AND_ROUTE_INVENTORY.md, and docs/06_UX_AND_WIREFRAMES.md.

Task:
Refine /programs/:programId as an editable program command center without adding broad new features.

Likely file:
- apps/web/src/app/programs/program-detail.component.ts

Focus:
Improve the reading path from program objective to roadmap briefing, child initiatives, delivered/upcoming proof points, Program Value Review, and outcome contribution ledger.

Constraints:
- Do not turn Program Detail into a generic project-management page.
- Preserve program-scoped creation/editing.
- Keep business proof points more prominent than task status.

Acceptance criteria:
- Program review content is easier to scan.
- Child initiative hierarchy remains clear.
- Contribution/evidence language remains attribution safe.
- Existing route behavior and API dependencies remain intact.

Validation:
- npm run build
- npm test
- npm run test:visual if visual layout changes

Update docs/CURRENT_STATE.md and docs/SCREEN_AND_ROUTE_INVENTORY.md if maturity or gaps change.
```

### 2. Executive Benefit Summary Presentation / Capture Hardening

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/AGENTS.md, docs/CURRENT_STATE.md, docs/SCREEN_AND_ROUTE_INVENTORY.md, and docs/06_UX_AND_WIREFRAMES.md.

Task:
Harden the existing /benefits, /presentation/benefits, and /capture/benefits routes after first executive-review feedback. Focus on one specific issue such as copy density, attention-item priority, screenshot safety, or whether a dedicated benefit-slide layout is needed beyond the clean content projection.

Likely files:
- apps/web/src/app/benefits/benefits.component.ts
- apps/web/src/app/app.routes.ts
- apps/web/src/app/shell/shell.component.ts if shell behavior changes
- tests/visual/benefits.visual.spec.ts if route coverage changes

Constraints:
- Preserve forecast and finance-validation caveats.
- Do not turn /benefits into Roadmap Value Governance.
- No fake ROI or unsupported benefit math.

Acceptance criteria:
- Live, presentation, and capture benefit routes remain aligned with the same evidence-backed story.
- Presentation/capture variants hide governance CTAs, details drawers, app chrome, and workflow controls.
- Any dedicated slide-layout recommendation is documented clearly if it is not implemented in the slice.
- Existing /benefits behavior is not degraded.

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand
- npm run test:visual if UI route behavior changes

Update docs/CURRENT_STATE.md, docs/NOTES.md, and docs/SCREEN_AND_ROUTE_INVENTORY.md.
```

### 3. Roadmap Value Governance Repair-Action Maturity

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/AGENTS.md, docs/CURRENT_STATE.md, docs/SCREEN_AND_ROUTE_INVENTORY.md, docs/06_UX_AND_WIREFRAMES.md, and docs/05_TAXONOMY.md.

Task:
Design and implement one narrow Roadmap Value Governance repair action for /outcome-mapping without admin-console drift.

Likely files:
- apps/web/src/app/outcome-mapping/outcome-mapping.component.ts
- apps/api/src/outcome-mapping.ts
- apps/api/src/outcome-mapping.spec.ts
- packages/types/src/index.ts if contracts change

Constraints:
- Keep /outcome-mapping as governance/audit, not the executive front door.
- Repair action must preserve attribution-safe language.
- Do not introduce KPI baseline ownership.

Acceptance criteria:
- One specific gap or evidence issue has a clear non-destructive action path.
- Read-only governance views remain screenshot-safe.
- Tests cover the projection or UI behavior changed.

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts --runInBand
- npm run test:visual if UI changes

Update current-state and route inventory docs if maturity changes.
```

### 4. Value Item Drawer Full Edit / Needle Mover Gauge Repair

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/AGENTS.md, docs/CURRENT_STATE.md, docs/SCREEN_AND_ROUTE_INVENTORY.md, docs/06_UX_AND_WIREFRAMES.md, and docs/03_DATA_MODEL.md.

Task:
Repair or complete [specific] Value Item drawer edit behavior, including Impact Index / Needle Mover display, without weakening outcome-assisted authoring.

Likely files:
- apps/web/src/app/timeline/value-entry-drawer.component.ts
- apps/web/src/app/shared/components/needle-mover-gauge/needle-mover-gauge.component.ts
- apps/web/src/app/timeline/timeline.component.ts if drawer launch state changes
- apps/api/src/value-trak.service.ts if persistence changes

Constraints:
- Outcome mapping stays optional.
- Existing mapped items update matching claims instead of creating duplicates.
- ContributionClaim and EvidenceSignal data remains attribution safe.
- Impact Index remains secondary to operational proof on executive surfaces.

Acceptance criteria:
- [specific edit behavior] works for new and existing value items.
- Skip, accept, and edit mapping paths remain clear.
- No duplicate contribution claims are created.

Validation:
- npm run build
- npm test
- npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand
- npm run test:visual if outcome creation UI changes

Update docs if authoring semantics change.
```

### 5. Seed Data Contribution / Evidence Integrity Hardening

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/AGENTS.md, docs/CURRENT_STATE.md, docs/03_DATA_MODEL.md, docs/05_TAXONOMY.md, and docs/SCREEN_AND_ROUTE_INVENTORY.md.

Task:
Harden seed data contribution/evidence integrity for [specific aerospace domain], keeping the demo stories realistic and executive-readable.

Likely files:
- apps/api/src/data/seed-data.ts
- apps/api/src/data/dense-demo-data.ts
- apps/api/src/data/taxonomy-pack.ts
- infra/postgres/002_seed.sql or 003_dense_seed.sql if SQL seed parity is in scope

Constraints:
- Use Program -> Initiative -> Incremental Value Item.
- Every new or changed value story needs credible ContributionClaim and EvidenceSignal context.
- Use real operational units.
- Forecast financial values stay forecast until finance validation exists.
- Do not add generic demo filler.

Acceptance criteria:
- Seed stories support benefit summary and governance projections.
- No duplicate display names.
- No fake KPI deltas, fake ROI, or score-only evidence.

Validation:
- npm test
- npm --workspace @value-trak/api run test -- repositories/in-memory-value-trak.repository.spec.ts benefits-summary.spec.ts outcome-mapping.spec.ts --runInBand
- npm run build

Update docs/CURRENT_STATE.md and docs/NOTES.md if seed expectations change.
```

### 6. Documentation Consolidation Pass

```text
You are Codex 5.5 Extra High working in OutcomeLine.

Read docs/00_INDEX.md, docs/AGENTS.md, docs/NOTES.md, docs/CURRENT_STATE.md, docs/SCREEN_AND_ROUTE_INVENTORY.md, and the target docs before editing.

Task:
Consolidate one long source-truth doc so it is easier for future agents to use without changing product behavior.

Likely files:
- docs/01_PRODUCT_VISION.md
- docs/02_FEATURES_AND_SCREENS.md
- docs/03_DATA_MODEL.md
- docs/04_API.md
- docs/05_TAXONOMY.md
- docs/06_UX_AND_WIREFRAMES.md

Acceptance criteria:
- Add or improve a short current-state summary near the top.
- Preserve OutcomeLine product identity and current route inventory.
- Move legacy MVP/KPI wording behind clear compatibility or future-intent labels when needed.
- Do not rewrite source-truth product intent to match accidental implementation drift.

Validation:
- npm run build
- npm test
- npm run test:visual only if visual behavior or test files changed

Update docs/00_INDEX.md only if document roles or read order change.
```
