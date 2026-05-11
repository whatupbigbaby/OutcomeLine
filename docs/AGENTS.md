# OutcomeLine Agent Guide

This is the durable "how to work here" guide for AI coding agents. Read this before changing code.

## Product Mission

OutcomeLine is a roadmap and business value storytelling application. It helps teams explain what business value is being delivered over time, using the hierarchy:

Program -> Initiative -> Incremental Value Item.

The app is not a generic project tracker, issue tracker, admin console, or financial benefits-accounting system. It should answer "What business value are we delivering over time?" more clearly than "What technical work did we complete?"

## Source-Of-Truth Read Order

Read these docs before implementation work:

1. `docs/00_INDEX.md`
2. `docs/AGENTS.md`
3. `docs/NOTES.md`
4. `docs/CURRENT_STATE.md`
5. `docs/01_PRODUCT_VISION.md`
6. `docs/02_FEATURES_AND_SCREENS.md`
7. `docs/06_UX_AND_WIREFRAMES.md`
8. `docs/03_DATA_MODEL.md`
9. `docs/04_API.md`
10. `docs/05_TAXONOMY.md`
11. `docs/SCREEN_AND_ROUTE_INVENTORY.md`

Use `docs/CURRENT_STATE.md` as the best compact implementation snapshot after this guide.

The numbered source-truth docs (`docs/01_PRODUCT_VISION.md` through `docs/06_UX_AND_WIREFRAMES.md`) preserve original MVP intent plus later addenda. Some older sections still use legacy phrases such as KPI Mapping or Outcome Mapping. For current implementation state, verify against `docs/CURRENT_STATE.md`, `docs/SCREEN_AND_ROUTE_INVENTORY.md`, and actual route/API files before editing.

## Agentic Work Loop

For implementation work, use this loop:

1. Read the task-specific docs listed in `docs/00_INDEX.md`.
2. Inspect the actual route/component/API/repository files before editing.
3. Make the smallest coherent change that preserves OutcomeLine's product identity.
4. Run the focused tests first, then `npm run build` and broader validation when relevant.
5. Update the current-state docs in the same pass when behavior, routes, tests, seed stories, or known gaps change.
6. In the final response, report files changed, behavior changed, validation, and remaining gaps.

If docs and implementation disagree, trust the implementation for current state and update docs to call out the product/implementation gap.

## Non-Negotiable Product Truths

- Timeline/Gantt is the hero surface.
- Executive readability and presentation-safe routes are first-class.
- Business value language must lead over technical delivery language.
- Programs are first-class persisted grouping objects, not only UI swimlanes.
- Incremental Value Items are business-facing proof points, not task milestones.
- ContributionClaim and EvidenceSignal are central to credible value storytelling.
- KPI/value work is a governance and value-realization layer, not lightweight decorative tags.
- Roadmap Value Governance (`/outcome-mapping`) audits benefit-story credibility; it is not a BI dashboard.
- OutcomeLine does not own enterprise KPI baselines. It maps roadmap contribution, attribution, evidence, and review readiness.
- Do not fabricate ROI, KPI deltas, financial precision, or direct causation.
- Seed data must stay aerospace-realistic and use real operational units when evidence is numeric.

## MVP Priority Order

1. Keep timeline, presentation, and capture surfaces clean and reliable.
2. Preserve executive scorecard value-realization storytelling.
3. Strengthen Program Detail as an editable program command center.
4. Preserve Roadmap Value Governance and outcome-assisted authoring semantics.
5. Keep the managed value-library catalog useful at 405 seeded templates.
6. Add deeper admin/configuration only after the hero flows remain polished.

## Implementation Behavior

- Inspect existing patterns before editing. This is an Angular + NestJS monorepo with shared `@value-trak/types`.
- Prefer narrow changes in the relevant route/component/service/repository.
- Keep business language in UI copy. Avoid implementation jargon in end-user surfaces.
- Preserve the shared query-state model in `apps/web/src/app/core/value-story-view-state.ts` for timeline, dashboard, presentation, capture, and review-pack routes.
- Preserve in-memory and PostgreSQL repository parity when changing API behavior.
- Keep local timeline edit sessions local until the user saves. Drag/create interactions must not spam writes.
- Treat legacy `impactScore` as Impact Index/Needle Mover context, not as the primary proof of value realization.
- When code changes alter behavior, update `docs/CURRENT_STATE.md`, `docs/NOTES.md`, and any relevant source-of-truth doc in the same pass.

## UX And Design Standards

- Surfaces should feel boardroom-ready: clean hierarchy, restrained color, compact controls, clear labels, no clutter.
- Presentation and capture routes must hide app chrome, editing controls, drawers, hover-only UI, and export-unfriendly elements.
- Dense timelines must remain readable through clustering, label prioritization, row expansion, and screenshot-safe defaults.
- Avoid generic card walls and admin-table drift on strategic surfaces.
- Use real operational units for outcome evidence where available, such as days, hours, percent readiness, dollars released, minutes, counts, or downtime.
- Use attribution-safe wording: direct, contributing, enabling, risk reduction, correlated signal, or unknown.

## Route And Component Map

- `/timeline` -> `apps/web/src/app/timeline/timeline.component.ts`
- `/capture/timeline` -> `apps/web/src/app/presentation/presentation.component.ts` with timeline capture route data
- `/presentation/timeline` -> `apps/web/src/app/presentation/presentation.component.ts`
- `/dashboard`, `/dashboard/executive`, `/executive-scorecard` -> `apps/web/src/app/executive-scorecard/executive-scorecard.component.ts`
- `/capture/dashboard`, `/presentation/dashboard` -> executive scorecard in capture/presentation mode
- `/benefits` -> `apps/web/src/app/benefits/benefits.component.ts`
- `/capture/benefits`, `/presentation/benefits` -> benefits component in capture/presentation mode
- `/programs` -> `apps/web/src/app/programs/program-gallery.component.ts`
- `/programs/:programId` -> `apps/web/src/app/programs/program-detail.component.ts`
- `/library` -> `apps/web/src/app/library/value-library.component.ts` in reusable catalog mode
- `/value-stories`, `/library/value-items` -> `apps/web/src/app/library/value-library.component.ts` in value-story inventory mode; `/library/value-items` is the legacy alias
- `/outcome-mapping` -> `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `/review-pack/:id` -> `apps/web/src/app/review-pack/review-pack.component.ts`
- `/initiatives` -> `apps/web/src/app/initiatives/initiatives.component.ts`
- `/settings` -> `apps/web/src/app/settings/settings.component.ts`

See `docs/SCREEN_AND_ROUTE_INVENTORY.md` for maturity, API dependencies, and gaps.

## Data Model Vocabulary

- Program: executive value-story container and timeline parent row.
- Initiative: roadmap workstream or child initiative under a program.
- IncrementalValueItem: dated business outcome/proof point attached to an initiative.
- ValueCategory, ValueSubType, ValueTemplate: managed value-library taxonomy and reusable authoring templates.
- Kpi: legacy-compatible operational measure link; increasingly treated as outcome/indicator compatibility data.
- BusinessOutcomeMetric: strategic outcome owned by external systems of record.
- LeadingOperationalIndicator: nearer-term operational signal roadmap work can plausibly influence.
- ContributionClaim: explicit mechanism linking roadmap work to business outcomes with attribution and realization status.
- EvidenceSignal: measured, estimated, qualitative, observed, adoption, control, risk, or realization-review proof.
- SavedCadenceView: named serialized storytelling state for recurring reviews.

## Validation Commands

- `npm run build` - builds shared types, API, and web app.
- `npm test` - runs API Jest tests.
- `npm run test:visual` - Playwright visual coverage for presentation-critical routes; starts local servers unless configured otherwise.
- Focused API examples: `npm --workspace @value-trak/api run test -- outcome-mapping.spec.ts --runInBand`, `npm --workspace @value-trak/api run test -- benefits-summary.spec.ts --runInBand`, `npm --workspace @value-trak/api run test -- in-memory-value-trak.repository.spec.ts --runInBand`, `npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand`.

## Drift Warnings

- Do not turn Program Detail into a generic project page. It is a program value workbench.
- Do not turn Roadmap Value Governance into a KPI baseline dashboard.
- Do not imply fake KPI ownership, direct causation, additive financial value, or unsupported ROI math.
- Do not let seed data regress to abstract scores or generic demo names.
- Do not bury timeline and presentation quality under admin/configuration work.
- Do not add docs that conflict with implementation. If implementation and product intent diverge, document the gap explicitly.
- Do not treat old MVP wording in the long numbered docs as permission to undo newer ContributionClaim, EvidenceSignal, BenefitStory, or Roadmap Value Governance semantics.

## Documentation Hygiene

When implementation changes:

- Update `docs/CURRENT_STATE.md` with the changed app shape.
- Update `docs/NOTES.md` with only the concise handoff facts a next agent needs.
- Update `docs/SCREEN_AND_ROUTE_INVENTORY.md` if routes, components, API dependencies, or maturity change.
- Update product docs (`01` through `06`) only when the source-of-truth product intent changes.
- Update quick references (`API.md`, `UX.md`, `TAXONOMY.md`, `DEVELOPMENT.md`) only when their short operational guidance would otherwise become misleading.
- Keep docs concise enough that future agents will actually read them.
