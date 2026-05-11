# Iterative Improvement Log

## 2026-05-10 - Value Items Machine Proof Handoff

### Improvement Area

Executive Readability

### Problem Found

Recent passes made machine-readiness proof searchable and visually guarded, but `/value-stories` still only handed missing KPI / Metric cleanup into Briefing Readiness. Prep teams searching CMMS or maintenance-work-order proof had no direct, scoped route from visible machine proof gaps into the cleanup surface.

### Change Implemented

Added a compact `/value-stories` `Machine proof handoff` that appears only for active machine/CMMS/maintenance-work-order searches when visible machine-readiness Value Items still need Machine Telemetry / CMMS / Maintenance Work Order proof or source-owned KPI / Metric linkage. The handoff opens `/outcome-mapping` with scoped Program / Initiative / Value Item IDs, `focusSource=value-stories`, and `issue=machine-source-proof`; Briefing Readiness now labels that arrival as `Machine source proof cleanup` with source-proof-specific context. Added focused component coverage for the Value Items handoff and the Briefing Readiness route-context copy.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed; 2 spec files and 36 tests passed.
- `npm --workspace @value-trak/web run build` - passed; prebuild also ran `npm --workspace @value-trak/types run build`.
- `rg -n "[ \t]+$" apps/web/src/app/library/value-library.component.ts apps/web/src/app/library/value-library.component.spec.ts apps/web/src/app/outcome-mapping/outcome-mapping.component.ts apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts docs/NOTES.md docs/CURRENT_STATE.md docs/06_UX_AND_WIREFRAMES.md docs/SCREEN_AND_ROUTE_INVENTORY.md docs/ITERATIVE_IMPROVEMENT_LOG.md` - passed with no trailing whitespace matches.

### Next Good Iteration

- Add `/value-stories` visual coverage for the missing KPI / Metric filter and scoped Briefing Readiness link, keeping it distinct from machine proof handoff behavior.
- Add a Program Detail visual guard for the factory-machine proof-gap leadership card if card-face route coverage is needed beyond component tests.
- Add a supplier/material proof-gap handoff from `/value-stories` search into Briefing Readiness if prep teams need the same source-proof workflow for Supplier Portal / ASN / ERP cleanup.

## 2026-05-10 - Program Gallery Proof-Check Visual Guard

### Improvement Area

Tests

### Problem Found

Program Gallery supplier/material and factory-machine proof-check lines were visible product improvements with focused component coverage, but the browser visual suite did not protect the seeded `/programs` route. A regression could hide the `Source proof check` or `Machine proof check` card-face cues, strip the source-system proof wording, or introduce screenshot overflow without failing route-level coverage.

### Change Implemented

Added a focused Playwright visual guard that opens `/programs` and asserts the seeded Material Readiness and Factory Machine Readiness cards keep `Source proof check`, `Machine proof check`, source-system proof language, `Primary KPI / Metric`, and no document overflow visible on the executive card face. This is visual/test coverage only and does not change route behavior, API contracts, schemas, seed data, contributor drawers, contribution/evidence workflows, or governance support.

### Files Changed

- `tests/visual/executive-route-qa.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "program gallery"` - passed; the script ran `npm run build` first, then 1 Chromium visual test passed.
- `$env:PLAYWRIGHT_SKIP_VISUAL_BUILD='1'; npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "program gallery"` - passed after final test-file formatting; 1 Chromium visual test passed against the existing build artifact.
- `rg -n "[ \t]+$" tests/visual/executive-route-qa.visual.spec.ts docs/NOTES.md docs/CURRENT_STATE.md docs/SCREEN_AND_ROUTE_INVENTORY.md docs/ITERATIVE_IMPROVEMENT_LOG.md` - passed with no trailing whitespace matches.
- `git diff --check -- tests/visual/executive-route-qa.visual.spec.ts docs/NOTES.md docs/CURRENT_STATE.md docs/SCREEN_AND_ROUTE_INVENTORY.md docs/ITERATIVE_IMPROVEMENT_LOG.md` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a focused Briefing Readiness handoff pass for machine proof gaps from `/value-stories` if prep teams need direct source-proof cleanup routing beyond missing KPI / Metric links.
- Add `/value-stories` visual coverage for the missing KPI / Metric filter and scoped Briefing Readiness link, keeping it distinct from source-proof search.
- Add a Program Detail visual guard for the factory-machine proof-gap leadership card if card-face route coverage is needed beyond component tests.

## 2026-05-10 - Value Items Machine Proof Visual Guard

### Improvement Area

Tests

### Problem Found

The prior pass made `/value-stories` machine proof searches work for CMMS and maintenance-work-order terms, but the browser visual suite only protected the older AOG Support Desk source-proof path. A regression could remove the active machine proof cue, break the Factory Machine Readiness hierarchy, or introduce overflow on the executive Value Items surface without being caught by screenshot-level coverage.

### Change Implemented

Added a focused Playwright visual guard that opens `/value-stories`, searches `CMMS maintenance work orders`, and asserts the active machine proof cue, Factory Machine Readiness Program hierarchy, machine Value Item proof cards, `KPI / Metric source signal`, and no document overflow remain visible. This is visual/test coverage only and does not change route behavior, API contracts, schemas, seed data, contributor drawers, contribution/evidence workflows, or governance support.

### Files Changed

- `tests/visual/executive-route-qa.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "machine proof"` - passed; the script ran `npm run build` first, then 1 Chromium visual test passed.
- `rg -n "[ \t]+$" tests/visual/executive-route-qa.visual.spec.ts docs/NOTES.md docs/CURRENT_STATE.md docs/SCREEN_AND_ROUTE_INVENTORY.md` - passed with no trailing whitespace matches.
- `git diff --check -- tests/visual/executive-route-qa.visual.spec.ts docs/NOTES.md docs/CURRENT_STATE.md docs/SCREEN_AND_ROUTE_INVENTORY.md docs/ITERATIVE_IMPROVEMENT_LOG.md` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Program Gallery Playwright visual coverage for the supplier/material and machine proof-check card-face lines.
- Add a focused Briefing Readiness handoff pass for machine proof gaps from `/value-stories` if prep teams need direct source-proof cleanup routing beyond missing KPI / Metric links.
- Add `/value-stories` visual coverage for the missing KPI / Metric filter and scoped Briefing Readiness link, keeping it distinct from source-proof search.

## 2026-05-10 - Value Items Machine Source-Proof Search

### Improvement Area

Executive Readability

### Problem Found

The latest handoff had aligned factory-machine proof language across the drawer, Program Gallery, Program Detail, Metric Trends, Presentation Timeline, and the Value Library preview, but `/value-stories` still only had active source-proof search coverage for Supplier Portal. Prep teams searching the Value Items inventory for CMMS or maintenance-work-order proof could miss machine-readiness value stories when the canonical evidence source was stored as `Machine Telemetry`.

### Change Implemented

Added a machine-readiness alias family to the Value Items search document so CMMS and maintenance-work-order queries can find machine proof points without changing saved evidence source values. The settled active-search cue now names `Machine Telemetry, CMMS, and maintenance work orders` for machine proof searches, and the no-match guidance suggests those proof systems alongside AOG Support Desk, Supplier Portal, and MRB. Added focused component coverage proving a `CMMS maintenance work orders` search returns only the machine-readiness Value Item with Program, KPI / Metric, and source-proof context intact.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- Initial focused component run failed because the new test fixture used an invalid `beneficiaryType`; corrected it to the existing `manufacturing` enum value.
- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 19 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed, initial web bundle 565.42 kB with no budget warning.
- `npm run build` - passed.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.
- `git diff --check -- <changed files>` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Playwright visual coverage for `/value-stories` machine proof searches so the active cue and Program-grouped card layout are screenshot-protected.
- Add Program Gallery Playwright visual coverage for supplier/material and machine proof-check lines if card-face source proof needs visual regression protection.
- Add a focused Briefing Readiness handoff pass for machine proof gaps from `/value-stories` if reviewers need direct source-proof cleanup routing beyond missing KPI / Metric links.

## 2026-05-10 - Drawer Machine Proof Source Handoff

### Improvement Area

Contributor Workflow

### Problem Found

Factory-machine proof language was consistent on Program Gallery, Program Detail, Metric Trends, Presentation Timeline, and the Value Library preview, but the shared Value Entry Drawer still collapsed machine-capacity capture hints to a single source such as `Machine Telemetry`. Contributors starting from an OEE / CMMS pattern could miss that CMMS and maintenance-work-order proof are part of the expected evidence family before briefing.

### Change Implemented

Added a drawer display helper that keeps canonical source-system storage unchanged while showing machine-readiness hints as `Machine Telemetry / CMMS / Maintenance Work Order` in the `Current capture context` card, selected-pattern `Starting language`, optional proof hint, and `Save and add another` continuation message. Added focused drawer and Value Library component coverage proving machine-capacity patterns carry the proof-source family into capture and repeated entry while preserving the saved source-system cue.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts` - passed, 1 file / 28 tests.
- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 18 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed, initial web bundle 565.42 kB with no budget warning.
- `npm run build` - passed.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.
- `git diff --check -- <changed files>` - passed with no whitespace errors reported.

### Next Good Iteration

- Add machine-proof source search coverage on `/value-stories` so CMMS / Machine Telemetry proof-point inventory searches get the same active context cue as Supplier Portal.
- Add Program Gallery Playwright visual coverage for the supplier/material and machine proof-check lines if screenshot-level card protection is needed.
- Add cross-surface drawer handoff coverage for Timeline, Program Detail, and Initiative Catalog focused on route-return, accepted/skipped outcome link, and evidence/source hint state.

## 2026-05-10 - Program Gallery Machine Proof Cue

### Improvement Area

Executive Readability

### Problem Found

Factory Machine Readiness now had source-specific proof language in Metric Trends, Program Detail, the Value Library, and clean Timeline artifacts, but `/programs` only surfaced supplier/material source-proof gaps on the Program card face. Manufacturing leaders scanning the Program portfolio could miss that a machine-capacity or OEE story still needed Machine Telemetry / CMMS / Maintenance Work Order proof before briefing.

### Change Implemented

Extended the existing Program Gallery source-proof cue path to detect machine-readiness, OEE, downtime, CMMS, Machine Telemetry, maintenance-work-order, MTBF, MTTR, and constrained-equipment Value Items that lack current machine source proof, contribution context, or a source-owned KPI / Metric link. Machine programs can now show a compact `Machine proof check` line naming Machine Telemetry, CMMS, or Maintenance Work Order proof before briefing, while supplier/material `Source proof check` behavior and the four executive summary tiles remain unchanged. Added focused Program Gallery component coverage for the machine card cue.

### Files Changed

- `apps/web/src/app/programs/program-gallery.component.ts`
- `apps/web/src/app/programs/program-gallery.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-gallery.component.spec.ts` - passed, 1 file / 7 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed, initial web bundle 565.42 kB with no budget warning.
- `npm run build` - passed.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.
- `git diff --check -- <changed files>` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Program Gallery Playwright visual coverage for the supplier/material and machine proof-check lines if screenshot-level card protection is needed.
- Add machine-proof source search coverage on `/value-stories` so CMMS / Machine Telemetry proof-point inventory searches get the same active context cue as Supplier Portal.
- Add cross-surface drawer handoff coverage proving machine-capacity Value Library patterns preserve Machine Telemetry / CMMS source hints into Value Entry Drawer save payloads.

## 2026-05-10 - Presentation Timeline Machine Proof Caveat

### Improvement Area

Timeline / Executive Readability

### Problem Found

Factory Machine Readiness now had machine-specific proof language in Metric Trends, Program Detail, and the Value Library, but the clean `/presentation/timeline` and `/capture/timeline` artifacts still only used source-proof caveats for supplier/material forecast cards. An OEE, downtime, CMMS, or Machine Telemetry forecast could therefore look like ordinary upcoming value on the hero slide until a leader opened deeper proof detail.

### Change Implemented

Extended the existing presentation timeline source-proof view-model rules to recognize factory-machine readiness context and expected proof systems. Visible machine-readiness, OEE, downtime, CMMS, Machine Telemetry, or maintenance-work-order forecast cards can now show `Source proof`, the slide footer names `Machine Telemetry / CMMS / Maintenance Work Order` confirmation before briefing, supplier/material footer behavior remains intact, and mixed source-proof cards fall back to a general source-system confirmation footer. Added focused view-model, executive-briefing, and rendered component coverage.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- Initial focused presentation spec run failed on the newly added machine assertions because copied fixture claims still carried supplier/material hypothesis wording; the fixture language was corrected to machine/OEE/CMMS proof.
- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts` - passed, 1 file / 35 tests.
- `npm --workspace @value-trak/web run test -- --include src/app/presentation/executive-timeline-briefing-view-model.spec.ts` - passed, 1 file / 5 tests.
- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation.component.spec.ts` - passed, 1 file / 13 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed.
- `npm run build` - passed.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.
- `git diff --check -- <changed files>` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Program Detail Playwright visual coverage for the existing machine proof cue if the leadership-focus card needs screenshot-level protection.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library preserve template, source hint, and KPI / Metric context into repeated capture.
- Add a Value Library visual guard for the machine-capacity preview if stakeholders want screenshot-level protection for the catalog proof-fit cue.

## 2026-05-10 - Value Library Machine Proof Preview

### Improvement Area

Executive Readability

### Problem Found

The Factory Machine Readiness story now had a machine-capacity starter and Program Detail proof cue, but the Value Library preview still only had focused source-proof coverage for supplier patterns. OEE / CMMS / Machine Telemetry searches needed a regression guard, and maintenance-work-order language could make the machine starter look like a Service / MRO pattern instead of a manufacturing-capacity pattern.

### Change Implemented

Updated `/library` reusable-pattern matching so machine-capacity, OEE, CMMS, Machine Telemetry, MTBF, MTTR, and maintenance-work-order language resolves the preview `Source proof fit` to `Machine Telemetry / CMMS / Maintenance Work Order`. The Manufacturing operations domain lens now includes machine-capacity proof language and keeps those patterns out of Service / MRO unless true AOG/service context is present. Added focused component coverage proving OEE / CMMS search surfaces the machine-capacity starter and that the selected preview shows the source-proof fit before `Use this pattern`.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 17 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed.
- `npm run build` - passed.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.
- `git diff --check -- <changed files>` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Playwright visual coverage for the Value Library machine-capacity preview if screenshot-level protection is needed.
- Add Program Detail Playwright visual coverage for the existing machine proof cue if the leadership-focus card needs visual regression protection.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library preserve template, source hint, and KPI / Metric context into repeated capture.

## 2026-05-10 - Program Detail Machine Proof Focus

### Improvement Area

Program Detail / Executive Readability

### Problem Found

Factory Machine Readiness now had a reusable machine-capacity starter and Metric Trends proof language, but Program Detail Leadership focus still treated OEE, downtime, CMMS, Machine Telemetry, and maintenance-work-order readiness gaps like generic evidence or metric cleanup.

### Change Implemented

Added a Program Detail Leadership focus `Machine proof gap` item for machine-readiness Value Items that need current machine source proof or source-owned KPI / Metric linkage. The cue names `Machine Telemetry / CMMS / Maintenance Work Order`, keeps the Program > Initiative > Value Item > KPI / Metric hierarchy visible, and reuses the existing focused Briefing Readiness handoff with scoped Program, Initiative, and Value Item IDs. Added focused Program Detail component coverage for the machine proof cue and route query handoff.

### Files Changed

- `apps/web/src/app/programs/program-detail.component.ts`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-detail.component.spec.ts` - passed, 1 file / 29 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed.
- `npm run build` - passed.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.
- `git diff --check -- <changed files>` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Value Library component or visual coverage proving OEE / Machine Telemetry / CMMS searches surface the machine-capacity starter and show the briefing-fit preview.
- Add Program Detail Playwright visual coverage for the new machine proof cue if screenshot-level protection is needed.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library preserve template, source hint, and KPI / Metric context into repeated capture.

## 2026-05-10 - Machine-Capacity Library Starter

### Improvement Area

Seed Data

### Problem Found

Factory Machine Readiness stories had seed data, suggestion rules, and Metric Trends proof language, but the reusable Value Library catalog still exposed the matching downtime starter as the generic `Reduced operational downtime risk`. Contributors searching by OEE, Machine Telemetry, CMMS, maintenance work orders, MTBF, MTTR, or machine-capacity language did not get a crisp executive-ready starter that matched the factory-machine story.

### Change Implemented

Refined the existing Manufacturing Performance / Downtime Reduction seed template so it opens as `Machine capacity risk surfaced before downtime impact`, with constrained-machine capacity outcome copy, machine-readiness search aliases, Risk/Throughput impact metadata, and source-owned KPI / Metric suggestions for OEE, Unplanned Downtime, Critical Machine Connectivity, Predictive Maintenance Alert Effectiveness, and MTTR. The catalog count and stable source-template row are preserved.

### Files Changed

- `apps/api/src/data/taxonomy-pack.ts`
- `apps/api/src/data/taxonomy-pack.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/05_TAXONOMY.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/api run test -- taxonomy-pack.spec.ts --runInBand` - passed, 1 suite / 8 tests.
- `npm --workspace @value-trak/api run test -- taxonomy-pack.spec.ts in-memory-value-trak.repository.spec.ts --runInBand` - passed, 2 suites / 42 tests.
- `npm --workspace @value-trak/api run build` - passed.
- `npm run build` - passed.
- `npm test` - passed, 11 suites / 118 tests.

### Next Good Iteration

- Add Value Library visual or component coverage proving OEE / Machine Telemetry / CMMS searches surface the machine-capacity starter and show the briefing-fit preview.
- Add a Program Detail machine-readiness proof cue only if Factory Machine Readiness leadership focus still treats stale CMMS / Machine Telemetry proof like generic evidence refresh.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library preserve template, source hint, and KPI / Metric context into repeated capture.

## 2026-05-10 - Metric Trends Machine Proof Cue

### Improvement Area

Executive Readability

### Problem Found

Metric Trends Attention view already used source-specific forecast-only copy for supplier/material and AOG/service stories, but factory-machine, OEE, downtime, CMMS, and machine-telemetry forecast stories still fell back to generic actual-movement language. That made machine-readiness trends less clear for manufacturing executives reviewing whether upcoming value was safe to brief.

### Change Implemented

Added a factory-machine readiness branch to `/benefits/trends` Attention view. Forecast-only machine/OEE/downtime trends now stay labeled as upcoming value until Machine Telemetry, CMMS, or maintenance work-order proof confirms the movement. Added focused component coverage with a forecast-only Factory Machine Readiness trend.

### Files Changed

- `apps/web/src/app/benefits/benefit-trends.component.ts`
- `apps/web/src/app/benefits/benefit-trends.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/benefits/benefit-trends.component.spec.ts` - passed, 1 file / 15 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed.
- `git diff --check` - passed with no whitespace errors reported.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.

### Next Good Iteration

- Add Playwright visual coverage for the Program Gallery source-proof cue if screenshot-level protection is needed.
- Add a reusable Value Library starter for machine-capacity downtime risk if the Factory Machine Readiness seed still feels thin in contributor capture.
- Add cross-surface drawer handoff coverage proving Program Detail, Initiative Catalog, Timeline, and Value Library all preserve source-proof hints into repeated capture.

## 2026-05-10 - Program Gallery Source-Proof Cue

### Improvement Area

Executive Readability

### Problem Found

Program Detail and the presentation timeline already named supplier/material source-proof gaps, but the `/programs` card gallery still made executives open a Program or backstage comparison detail before seeing that a material-readiness story needed Supplier Portal / ASN / ERP confirmation.

### Change Implemented

Program Gallery cards now pass a compact source-proof cue into the shared Program value card when supplier/material Value Items lack source-confirming proof, supported contribution context, or a source-owned KPI / Metric link. The card face shows `Source proof check` with Supplier Portal, ASN, or ERP proof language while preserving the existing four executive summary tiles and comparison handoff behavior. Added focused component coverage for the new Program-card cue.

### Files Changed

- `apps/web/src/app/programs/program-value-card.component.ts`
- `apps/web/src/app/programs/program-gallery.component.ts`
- `apps/web/src/app/programs/program-gallery.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-gallery.component.spec.ts` - passed, 1 file / 6 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed.
- `git diff --check` - passed with no whitespace errors reported.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.

### Next Good Iteration

- Add Playwright visual coverage for the Program Gallery source-proof cue if screenshot-level protection is needed.
- Add a manufacturing-machine readiness suggestion rule or seed story if factory machine proof points remain thin compared with supplier and service examples.
- Add cross-surface drawer handoff coverage proving Program Detail, Initiative Catalog, Timeline, and Value Library all preserve source-proof hints into repeated capture.

## 2026-05-10 - Value Drawer Proof Source Context Cue

### Improvement Area

Contributor Workflow

### Problem Found

The Value Entry Drawer preserved and confirmed source-proof context after save, and the Value Library handoff showed proof hints in Starting language, but the top `Current capture context` card still showed only Program, Initiative, and Date before save. A contributor using a supplier-commitment pattern could therefore miss the expected proof source until later in the flow.

### Change Implemented

The `Current capture context` card now adds a compact `Proof source` tile when the active draft has a deterministic source hint from a selected pattern, draft language, or current evidence/source selection. Blank/default capture remains uncluttered. Focused drawer coverage asserts the supplier-commitment pattern shows `Supplier Portal` before save and default capture does not add the cue.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts` - passed, 1 file / 26 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `npm --workspace @value-trak/web run build` - passed.
- `git diff --check` - passed with no whitespace errors reported.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.

### Next Good Iteration

- Add cross-surface drawer handoff coverage proving Program Detail, Initiative Catalog, Timeline, and Value Library all preserve source-proof hints into repeated capture.
- Improve Program Gallery cards only if supplier/material Programs still lack source-proof readiness language on the card face.
- Add a manufacturing-machine readiness suggestion rule or seed story if factory machine proof points remain thin compared with supplier and service examples.

## 2026-05-10 - Value Drawer Source Hint Continuity

### Improvement Area

Contributor Workflow

### Problem Found

The Value Entry Drawer already preserved initiative, date, template, category, and KPI context after `Save and add another`, but source-proof context could split: the confirmation could identify a supplier-oriented proof source while the next blank draft fell back to a generic material source. When contributors intentionally skipped KPI / Metric capture, the continuation message could also imply a template metric was preserved even though the save payload correctly had no KPI / Metric.

### Change Implemented

`Save and add another` now derives one deterministic source-proof hint before resetting the form, shows it in the save confirmation, and applies the same hint to the next draft's evidence/source fields. The continuation message now uses only actually selected KPI / Metric IDs and explicitly reminds contributors that skipped KPI / Metric capture can be resolved later in Briefing Readiness. Added focused component coverage for supplier-commitment capture with `Supplier Portal`, skipped KPI / Metric capture, and truthful save payload creation.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts` - passed, 1 file / 25 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `git diff --check` - passed with no whitespace errors reported.
- `rg -n "[ \t]+$" <changed files>` - passed with no trailing whitespace matches.

### Next Good Iteration

- Add Playwright visual coverage for the presentation/capture source-proof footer cue if screenshot-level regression protection is needed.
- Add cross-surface drawer handoff coverage proving Program Detail, Initiative Catalog, Timeline, and Value Library all preserve source-proof hints into repeated capture.
- Improve Program Gallery cards only if supplier/material Programs still lack source-proof readiness language on the card face.

## 2026-05-10 - Presentation Timeline Source-Proof Caveat

### Improvement Area

Timeline / Executive Readability

### Problem Found

The clean presentation timeline already had finance-review and KPI / Metric gap caveats, but supplier/material forecast cards with weak or non-source-confirming proof could still read like ordinary upcoming value. A leadership screenshot needed a compact way to see that Supplier Portal, ASN, or ERP confirmation is still required before briefing the shortage story.

### Change Implemented

Added a source-proof caveat to the presentation timeline view model and clean slide footer. Visible supplier/material forecast cards can now show `Source proof` when proof exists but is not source-confirming, and the footer summarizes how many visible supplier/material value moments need Supplier Portal / ASN / ERP confirmation. Critical cards keep `Needs decision` on the card while still contributing to the footer cue. Added focused view-model, executive-briefing, and component coverage.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.ts`
- `apps/web/src/app/presentation/presentation.component.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts` - passed, 1 file / 34 tests.
- `npm --workspace @value-trak/web run test -- --include src/app/presentation/executive-timeline-briefing-view-model.spec.ts` - passed, 1 file / 4 tests.
- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation.component.spec.ts` - passed, 1 file / 12 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add Playwright visual coverage for the presentation/capture source-proof footer cue if screenshot-level regression protection is needed.
- Add a Value Entry Drawer save-flow guard proving Supplier Portal hints survive supplier-commitment template selection, skipped KPI / Metric capture, and save payload creation.
- Improve Program Gallery cards only if supplier/material Programs still lack source-proof readiness language on the card face.

## 2026-05-10 - Program Detail Supplier Proof Focus

### Improvement Area

Program Detail / Executive Readability

### Problem Found

Program Detail already handed generic KPI / Metric gaps to Briefing Readiness, but supplier and material-readiness proof gaps did not name the source systems leaders expect before a shortage story is briefable. That made supplier commitment, ASN, and purchase-order recovery issues read like ordinary missing metric cleanup.

### Change Implemented

Added a Leadership focus `Source proof gap` item for supplier/material Value Items that need source proof or source-owned KPI / Metric linkage. The cue names next proof systems such as `Supplier Portal / ASN / ERP`, keeps the Program > Initiative > Value Item > KPI / Metric hierarchy visible, and reuses the existing focused Briefing Readiness handoff with scoped Program, Initiative, and Value Item IDs. Added focused Program Detail component coverage for the supplier/ASN proof cue and route query handoff.

### Files Changed

- `apps/web/src/app/programs/program-detail.component.ts`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-detail.component.spec.ts` - passed, 1 file / 28 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add presentation timeline supplier/material forecast-card visual coverage for finance-review and source-proof caveats without changing slide selection logic.
- Add a Value Entry Drawer save-flow guard proving Supplier Portal hints survive supplier-commitment template selection, skipped KPI / Metric capture, and save payload creation.
- Improve Program Gallery cards only if supplier/material Programs still lack source-proof readiness language on the card face.

## 2026-05-10 - Value Library Supplier Source-Proof Fit

### Improvement Area

Value Item Storytelling / Contributor Workflow

### Problem Found

The supplier-commitment reusable pattern was seeded with sharper purchase-order and ASN language, but the `/library` preview still summarized only outcome, KPI / Metric, and proof posture. Contributors searching by Supplier Portal / ASN proof terms also depended on thinner local aliases before using the pattern.

### Change Implemented

Added a compact `Source proof fit` item to the selected reusable-pattern preview and mapped supplier commitment, purchase-order, PO confirmation, supplier-slip, and ASN language to `Supplier Portal / ERP / ASN Accuracy`. Expanded catalog and drawer reusable-pattern search aliases for Supplier Portal, supplier commitment, purchase order / PO confirmation, Past-Due PO Lines, ASN Accuracy, and supplier-slip terms. Added focused component coverage that the supplier starter is found by Supplier Portal / ASN and PO-confirmation searches and previews the source-proof fit before the existing `Use this pattern` handoff.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 16 tests.
- `npm --workspace @value-trak/web exec -- tsc -p tsconfig.app.json --noEmit` - passed.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a focused Value Entry Drawer save-flow guard for supplier-commitment recovery that verifies Supplier Portal source hints survive template selection, skipped KPI / Metric resolution, and save payload creation.
- Add a presentation timeline supplier/material forecast-card visual guard for finance-review and source-proof caveats without changing slide selection logic.
- Improve Program Detail's supplier/material proof-gap cue only if it lacks Supplier Portal / ASN next-proof wording for current seed stories.

## 2026-05-10 - Value Items Source-Proof Search Context

### Improvement Area

Executive Readability / Tests

### Problem Found

The Value Items inventory already indexed source-proof labels, but active searches did not explain that matches spanned source proof and hierarchy context. A prep team searching `Supplier Portal` could see filtered cards without a briefable confirmation of what was searched or why a source-label result was trustworthy.

### Change Implemented

Added a compact active-search context cue on `/value-stories` that states the matching Value Item count and names the searched fields: Value Item, Program, Initiative, KPI / Metric, source proof, and next proof step. Added focused component coverage for a Supplier Portal proof search that preserves the Material Readiness Program hierarchy and KPI / Metric link-needed fallback.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 16 tests.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a focused print-media guard for Review Pack section page breaks if clean deck screenshots show slide split risk.
- Strengthen the Value Library supplier-commitment starter coverage for Supplier Portal / ASN aliasing.
- Add Timeline presentation coverage for finance-review caveats on supplier/material forecast value cards if fixture data can isolate that story.

## 2026-05-10 - Metric Trends Supplier Forecast Attention Cue

### Improvement Area

Executive Readability / Tests

### Problem Found

Metric Trends Attention view already had domain-specific copy for forecast-only AOG/service-readiness stories, but supplier/material-readiness forecast cards still used the generic upcoming-value cue. In a supply-chain operating review, that made the next proof step less obvious for leaders reviewing shortages, supplier commitments, inventory, kit readiness, ASN, or part-availability movement.

### Change Implemented

Added a material-readiness classifier for Metric Trends cards and used it only for forecast-only Attention cues after the existing AOG/service classifier. Forecast-only supplier/material stories now say to keep the story as upcoming value until Supplier Portal, ERP, or inventory proof confirms the movement. Added focused component coverage for a forecast-only supplier shortage metric story.

### Files Changed

- `apps/web/src/app/benefits/benefit-trends.component.ts`
- `apps/web/src/app/benefits/benefit-trends.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/benefits/benefit-trends.component.spec.ts` - passed, 1 file / 14 tests.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a Supplier Portal variant for Value Items source-proof search if supply-chain source labels need separate visual coverage.
- Add focused print-media coverage for Review Pack section page breaks if route screenshots show slide split risk.
- Strengthen the Value Library supplier-commitment starter coverage for Supplier Portal / ASN aliasing.

## 2026-05-10 - Metric Trends AOG Forecast Attention Cue

### Improvement Area

Executive Readability / Tests

### Problem Found

Metric Trends Attention view pulled forecast-only stories forward, but AOG/service-readiness forecast cards used the same generic upcoming-value cue as inventory or finance forecast stories. In an operating review, that made the next proof step less obvious for leaders reviewing return-to-service or support-response metric movement.

### Change Implemented

Added a service-readiness classifier for Metric Trends cards and used it only for forecast-only Attention cues. Forecast-only AOG, MRO, field-service, support-desk, return-to-service, fleet-readiness, or spares-recovery stories now say to keep the story as upcoming value until AOG Support Desk or return-to-service source proof is available. Added focused component coverage for a forecast-only AOG metric story.

### Files Changed

- `apps/web/src/app/benefits/benefit-trends.component.ts`
- `apps/web/src/app/benefits/benefit-trends.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/benefits/benefit-trends.component.spec.ts` - passed, 1 file / 13 tests.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a Supplier Portal variant for Value Items source-proof search if supply-chain source labels need separate visual coverage.
- Add focused print-media coverage for Review Pack section page breaks if route screenshots show slide split risk.
- Improve Metric Trends Attention copy for supplier or material-readiness forecast-only stories without changing trend projections.

## 2026-05-10 - Customer Support Capture Empty Slide Guard

### Improvement Area

Timeline / Tests

### Problem Found

Customer Support / service-readiness empty slides had focused `/presentation/timeline` visual coverage, but the clean `/capture/timeline` route still depended on shared component behavior. A regression could make captured support artifacts generic, cluttered, or miss AOG, MRO, field-response, spares recovery, return-to-service, and source-owned KPI / Metric guidance.

### Change Implemented

Added a Playwright visual smoke that mocks a Customer Support / service-readiness program with no value moments, opens `/capture/timeline` with the Customer Support preset, and asserts the artifact remains 16:9 bounded, chrome-free, control-free, free of value cards/program groups, and specific about the service-readiness proof-point capture path.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "service-readiness empty guidance on the capture artifact"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Improve Metric Trends Attention view copy for forecast-only service/AOG stories without changing trend projections.
- Add a Supplier Portal variant for Value Items source-proof search if supply-chain source labels need separate visual coverage.
- Add focused print-media coverage for Review Pack section page breaks if route screenshots show slide split risk.

## 2026-05-10 - Value Items Source-Proof Search Guard

### Improvement Area

Tests / Executive Readability

### Problem Found

`/value-stories` already indexed source-proof fields and had component coverage for AOG Support Desk search, but there was no Playwright guard proving the actual route preserved Program hierarchy and KPI / Metric cues when a prep team searched by a source label instead of visible card text.

### Change Implemented

Added a focused visual smoke that opens `/value-stories`, searches `AOG Support Desk`, and asserts the AOG/MRO proof-point results remain visible with Program hierarchy, `KPI / Metric source signal`, the source-proof search placeholder, and no horizontal document overflow.

### Files Changed

- `tests/visual/executive-route-qa.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "value items source-proof search"` - initial run failed because a broad negative assertion matched unrelated Program option text in the filter list; the assertion was narrowed to result groups.
- Same command briefly failed before test execution while the runner cleared a stale dev listener on port 4200; PID 63796 was stopped.
- `npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "value items source-proof search"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a Customer Support capture-route empty-slide guard if capture parity is needed beyond Engineering and Supply Chain.
- Improve Metric Trends Attention view copy for forecast-only service/AOG stories without changing trend projections.
- Add a Supplier Portal variant for Value Items source-proof search if supply-chain source labels need separate visual coverage.

## 2026-05-10 - Engineering Capture Empty Slide Guard

### Improvement Area

Timeline / Tests

### Problem Found

Engineering / manufacturing-engineering-readiness empty slides had focused `/presentation/timeline` visual coverage, but the clean `/capture/timeline` route still depended on shared component behavior. A regression could make captured engineering artifacts generic, cluttered, or miss engineering response, routing, work-instruction, PLM-to-MES, disposition, and source-owned KPI / Metric guidance.

### Change Implemented

Added a Playwright visual smoke that mocks an Engineering / manufacturing-engineering-readiness program with no value moments, opens `/capture/timeline` with the Engineering preset, and asserts the artifact remains 16:9 bounded, chrome-free, free of value cards/program groups, and specific about the engineering proof-point capture path.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "engineering-readiness empty guidance on the capture artifact"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a Value Items inventory visual guard for source-proof search terms such as AOG Support Desk or Supplier Portal.
- Add a Customer Support capture-route empty-slide guard if capture parity is needed beyond Engineering and Supply Chain.
- Improve Metric Trends Attention view copy for forecast-only service/AOG stories without changing trend projections.

## 2026-05-10 - Metric Trends Source-Proof Search Guidance

### Improvement Area

Executive Readability / Tests

### Problem Found

Metric Trends local search indexed source-system context, but the visible search placeholder and no-result guidance still used older generic examples such as Finance, MRO, and IoT. That conflicted with the current aerospace source-proof vocabulary and made it less obvious that leaders and prep teams can search by labels like Supplier Portal, MRB System, AOG Support Desk, and Finance Validation.

### Change Implemented

Updated `/benefits/trends` search guidance to lead with KPI / Metric, Program, Value Item, and source proof; refreshed no-result examples to the current manufacturing source labels; and tuned local source alias text toward source-proof language. Added focused component assertions for the visible placeholder and no-result guidance.

### Files Changed

- `apps/web/src/app/benefits/benefit-trends.component.html`
- `apps/web/src/app/benefits/benefit-trends.component.ts`
- `apps/web/src/app/benefits/benefit-trends.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/benefits/benefit-trends.component.spec.ts` - passed, 1 file / 12 tests.
- `npm run build` - passed; types, API, and web built successfully with web initial total at 564.53 kB and no budget warnings.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add a focused capture-route variant for Engineering empty slides if capture parity is needed.
- Add a Value Items inventory visual guard for source-proof search terms such as AOG Support Desk or Supplier Portal.
- Improve Metric Trends Attention view copy for forecast-only service/AOG stories without changing trend projections.

## 2026-05-10 - Program Detail Trend Source Hierarchy Cue

### Improvement Area

Program Detail / Executive Readability

### Problem Found

Metric Trends drillbacks into Program Detail already highlighted linked proof and source records, but the `#trend-source` panel did not visibly restate the full Portfolio > Program > Initiative > Value Item > KPI / Metric hierarchy required for routed handoffs. Screenshots could read as a metric-support panel rather than part of the executive value-story chain.

### Change Implemented

Added a compact hierarchy cue to the Program Detail Metric Trends source panel and updated focused component/visual assertions so the routed source-proof handoff keeps the canonical hierarchy visible while preserving existing proof rows, links, and backstage contributor actions.

### Files Changed

- `apps/web/src/app/programs/program-detail.component.ts`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `tests/visual/timeline-density.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-detail.component.spec.ts` - passed, 1 file / 27 tests.
- `npm run test:visual -- tests/visual/timeline-density.visual.spec.ts --grep "trend-source drillback"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.
- `git diff --check` - passed with no whitespace errors reported.

### Next Good Iteration

- Add cross-surface value drawer handoff coverage for Timeline and Value Library context with template/source hints.
- Add a focused capture-route variant for Engineering empty slides if capture parity is needed.
- Add a Value Items inventory visual guard for source-proof search terms such as AOG Support Desk or Supplier Portal.

## 2026-05-10 - Engineering Empty Slide Visual Guard

### Improvement Area

Timeline / Tests

### Problem Found

Manufacturing, Supply Chain, and Customer Support preset empty timeline artifacts had focused visual coverage, but Engineering / manufacturing-engineering-readiness empty slides still depended on component/model assertions. A regression could make an engineering operating-review slide generic, cluttered, or missing the Program > Initiative > Value Item > source-owned KPI / Metric capture path.

### Change Implemented

Added a Playwright visual smoke that mocks an Engineering / manufacturing-engineering-readiness program with no value moments, opens `/presentation/timeline` with the Engineering preset, and asserts the slide remains bounded, chrome-free, free of value cards/program groups, and specific about engineering response, routing, work-instruction, PLM-to-MES, disposition, and source-owned KPI / Metric capture guidance.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "engineering-readiness empty guidance"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.
- `git diff --check` - passed with no whitespace errors reported; the touched repo files remain untracked in this workspace, consistent with the pre-existing broad untracked state.

### Next Good Iteration

- Add cross-surface value drawer handoff coverage for Timeline and Value Library context with template/source hints.
- Add a Program Detail normal-route visual guard for Metric Trends `#trend-source` arrivals if source panels need screenshot protection.
- Add a focused capture-route variant for Engineering empty slides if stakeholders need both presentation and capture parity.

## 2026-05-10 - Customer Support Empty Slide Visual Guard

### Improvement Area

Timeline / Tests

### Problem Found

Manufacturing and Supply Chain empty timeline artifacts had focused visual coverage, but Customer Support / service-readiness empty slides were only protected by component/model assertions. A regression could make an AOG/MRO leadership slide generic, cluttered, or missing the Program > Initiative > Value Item > source-owned KPI / Metric capture path.

### Change Implemented

Added a Playwright visual smoke that mocks a Customer Support / service-readiness program with no value moments, opens `/presentation/timeline` with the Customer Support preset, and asserts the slide remains bounded, chrome-free, free of value cards/program groups, and specific about AOG, MRO, field-response, spares recovery, return-to-service, and source-owned KPI / Metric capture guidance.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "service-readiness empty guidance"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add a focused visual guard for Engineering preset empty slides to complete the currently documented preset-empty coverage set.
- Add cross-surface value drawer handoff coverage for Timeline and Value Library context with template/source hints.
- Add a Program Detail normal-route visual guard for Metric Trends `#trend-source` arrivals if source panels need screenshot protection.

## 2026-05-10 - Metric Trends Clean Route Source Caveat Guard

### Improvement Area

Tests

### Problem Found

Metric Trends clean routes already hid controls and showed trend charts, but visual coverage only lightly asserted source-owned caveats on presentation and did not protect print-media or capture-route caveat visibility. A regression could make a clean artifact look like unsupported KPI / Metric movement or lose the forecast-influence warning.

### Change Implemented

Added a shared Playwright assertion for Metric Trends clean artifacts. The guard checks `/presentation/benefits/trends` under normal and print media plus `/capture/benefits/trends`, preserving the hierarchy cue, forecast/actual separation, source-owned operational metric/source-system caveats, roadmap value association copy, actual/forecast association labels, and no-direct-causation wording while keeping links/buttons/inputs suppressed.

### Files Changed

- `tests/visual/benefit-trends.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/benefit-trends.visual.spec.ts --grep "source caveats"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add a focused visual guard for Engineering or Customer Support preset empty slides if stakeholders need broader preset confidence beyond Manufacturing and Supply Chain.
- Add cross-surface value drawer handoff coverage for Timeline and Value Library context with template/source hints.
- Add a Program Detail normal-route visual guard for Metric Trends `#trend-source` arrivals if source panels need screenshot protection.

## 2026-05-10 - Program Gallery Readiness Handoff Visual Guard

### Improvement Area

Tests

### Problem Found

Program Gallery comparison already handed missing KPI / Metric link gaps into focused Briefing Readiness, and component coverage protected the route-context copy, but the Playwright visual route coverage did not assert the Program Gallery source banner and scoped issue list. A regression could make the comparison cleanup handoff generic or broad in screenshots.

### Change Implemented

Extended the Outcome Mapping visual smoke to open `/outcome-mapping` with `focusSource=program-gallery` plus Program / Initiative / Value Item IDs. The guard asserts the Program Gallery comparison source label, full hierarchy, scoped `Scope` and `Why` facts, missing KPI / Metric cleanup copy, and focused issue list that excludes unrelated readiness blockers.

### Files Changed

- `tests/visual/outcome-mapping.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/outcome-mapping.visual.spec.ts --grep "Program Gallery"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add a clean-route smoke for `/presentation/benefits/trends` KPI / Metric movement source caveats under print/capture.
- Add a focused visual guard for Engineering or Customer Support preset empty slides if stakeholders need broader preset confidence beyond Manufacturing and Supply Chain.
- Add cross-surface value drawer handoff coverage for Timeline and Value Library context with template/source hints.

## 2026-05-10 - Supply Chain Capture Empty Slide Guard

### Improvement Area

Timeline / Tests

### Problem Found

Presentation empty guidance had focused coverage for a Manufacturing no-value slide, and the capture route had general artifact safety checks, but there was no focused capture-route guard proving preset-specific empty guidance stayed visible and control-free when a material-readiness slide had matching programs but no value moments.

### Change Implemented

Added a Playwright visual smoke that mocks a Supply Chain / material-readiness program with no value moments, opens `/capture/timeline`, and asserts the capture artifact is 16:9 bounded, free of working controls/chrome/cards/program groups, and specific about supplier-risk, shortage, inventory, spares, and the Program > Initiative > Value Item > source-owned KPI / Metric capture path.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "material-readiness empty guidance"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add a Program Gallery visual handoff check for `focusSource=program-gallery` so comparison-row KPI / Metric cleanup stays screenshot-safe.
- Add a clean-route smoke for `/presentation/benefits/trends` KPI / Metric movement source caveats under print/capture.
- Add a focused visual guard for Engineering or Customer Support preset empty slides if stakeholders need broader preset confidence beyond Manufacturing and Supply Chain.

## 2026-05-10 - Timeline KPI Metric Footer Visual Guard

### Improvement Area

Timeline / Tests

### Problem Found

The presentation/capture timeline already rendered a compact KPI / Metric link-needed footer for visible value cards without source-owned measures, and component/model specs covered it, but there was no focused Playwright guard proving the cue stayed visible and slide-safe in both clean artifact routes.

### Change Implemented

Added a visual smoke that mocks a Supply Chain timeline with one visible value card missing KPI / Metric links, then asserts both `/presentation/timeline` and `/capture/timeline` show the `KPI / Metric link needed` footer cue, keep the value card visible, avoid working controls/chrome, and remain artifact-safe.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- First targeted run rebuilt types, API, and web successfully, then failed because the new guard expected a row-level `KPI / Metric: Link needed` label; actual product behavior keeps the link-needed cue in the slide footer. The overreaching assertion was corrected.
- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "KPI / Metric gap footer"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add focused capture-route coverage for preset empty states so `/capture/timeline` keeps the same no-control, 16:9 empty-slide behavior.
- Add a Program Gallery visual handoff check for `focusSource=program-gallery` so comparison-row KPI / Metric cleanup stays screenshot-safe.
- Add a clean-route smoke for `/presentation/benefits/trends` KPI / Metric movement source caveats under print/capture.

## 2026-05-10 - Review Pack Readiness Drillback Visual Guard

### Improvement Area

Tests

### Problem Found

Review Pack trust-check links already carried saved cadence Program / Initiative / Value Item query state into Briefing Readiness, but the visual route coverage stopped after Metric Trends and Value Items handoff banners. A future change could make the operating-review cleanup banner or scoped issue list regress without a boardroom-facing guard.

### Change Implemented

Extended the Outcome Mapping Playwright flow to assert a Review Pack readiness handoff URL. The guard checks the `Review Pack readiness check` source label, full hierarchy, scoped Program / Initiative / Value Item facts, `Operating-review cleanup` purpose, saved-cadence blocker copy, and a focused missing KPI / Metric issue list that excludes unrelated readiness blockers.

### Files Changed

- `tests/visual/outcome-mapping.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/outcome-mapping.visual.spec.ts --grep "Review Pack readiness context"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add a compact Timeline presentation/capture smoke that asserts the source-owned KPI / Metric footer cue still appears when selected cards lack metrics.
- Add focused capture-route coverage for preset empty states so `/capture/timeline` keeps the same no-control, 16:9 empty-slide behavior.
- Add a Program Gallery visual handoff check for `focusSource=program-gallery` so comparison-row KPI / Metric cleanup stays screenshot-safe.

## 2026-05-10 - Manufacturing Empty Slide Visual Guard

### Improvement Area

Timeline / Tests

### Problem Found

Manufacturing presentation empty-state copy already existed in the view model and component tests, but the clean boardroom slide did not have focused Playwright coverage for the case where a Manufacturing program matches the preset yet has no value moments to brief.

### Change Implemented

Added a visual test that mocks a matching Manufacturing production-readiness program with no value cards and asserts `/presentation/timeline` stays bounded, chrome-free, card-free, and specific about production completion, inspection, quality closure, machine-readiness, release-blocker proof points, and the Program > Initiative > Value Item > source-owned KPI / Metric capture path.

### Files Changed

- `tests/visual/presentation-timeline.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "manufacturing empty"` - failed twice while tightening the new test guard: first because the mocked single-program slide used `Production Completion Readiness Value Timeline` instead of the generic Manufacturing title, then because the test targeted a non-existent title class. Both failures were in the new assertions, not product behavior.
- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts --grep "manufacturing empty"` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add focused visual coverage for Review Pack trust-check drillbacks into Briefing Readiness with saved cadence query state.
- Add a compact Timeline presentation/capture smoke that asserts the source-owned KPI / Metric footer cue still appears when selected cards lack metrics.
- Add focused capture-route coverage for preset empty states so `/capture/timeline` keeps the same no-control, 16:9 empty-slide behavior.

## 2026-05-10 - Value Drawer Hierarchy Context

### Improvement Area

Contributor Workflow

### Problem Found

The shared Value Entry Drawer already named the launch surface for Timeline, Program Detail, Initiative Catalog, and Value Library handoffs, but its context card still reassured contributors only about `Program / Initiative` continuity. That underplayed the full executive hierarchy and did not remind contributors that KPI / Metric capture can be completed immediately or resolved through Briefing Readiness.

### Change Implemented

Updated the drawer context detail for launched capture flows to say the `Program > Initiative > Value Item` path stays intact and that contributors can add the source-owned KPI / Metric now or resolve it in Briefing Readiness. Updated focused specs for the shared drawer and the Program Detail, Initiative Catalog, and Value Library handoffs so the cross-surface context cue remains covered.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `apps/web/src/app/initiatives/initiatives.component.spec.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts --include src/app/programs/program-detail.component.spec.ts --include src/app/library/value-library.component.spec.ts --include src/app/initiatives/initiatives.component.spec.ts` - passed, 4 files / 112 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for the Manufacturing preset empty slide so the production-readiness empty-state copy stays screenshot-safe.
- Add focused visual coverage for Review Pack trust-check drillbacks into Briefing Readiness with saved cadence query state.
- Add a compact Timeline presentation/capture smoke that asserts the source-owned KPI / Metric footer cue still appears when selected cards lack metrics.

## 2026-05-10 - Value Items Readiness Handoff Context

### Improvement Area

Executive Readability

### Problem Found

Value Items already handed missing KPI / Metric proof points into focused Briefing Readiness, but the destination banner still used generic fallback detail for `focusSource=value-stories`. That made the scoped cleanup less clear in screenshots and left the exact routed handoff without visual coverage.

### Change Implemented

Added source-specific Value Items route-context detail on `/outcome-mapping`, so arrivals from `/value-stories` now explain that the checklist is for missing KPI / Metric cleanup across routed Value Item proof points and asks prep teams to attach a source-owned KPI / Metric before executive review. Updated the focused component spec and Outcome Mapping visual test to assert the exact `focusSource=value-stories&valueItemIds=<id>` banner.

### Files Changed

- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `tests/visual/outcome-mapping.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 1 file / 15 tests.
- `npm run test:visual -- tests/visual/outcome-mapping.visual.spec.ts` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library keep Program / Initiative / KPI / Metric context after save.
- Add visual coverage for the Manufacturing preset empty slide so the production-readiness empty-state copy stays screenshot-safe.
- Add focused visual coverage for Review Pack trust-check drillbacks into Briefing Readiness with saved cadence query state.

## 2026-05-10 - Metric Trends Readiness Banner Scope

### Improvement Area

Executive Readability

### Problem Found

Metric Trends already opened a scoped Briefing Readiness checklist, but the destination banner depended on paragraph copy to explain the scoped Program / Initiative / Value Item / KPI context. That made screenshots easier to misread during metric-movement prep, especially after multiple recent source-aware drillbacks started sharing the same banner pattern.

### Change Implemented

Added compact `Scope` and `Why` facts to the Briefing Readiness route-context banner. Metric Trends arrivals now visibly show the scoped hierarchy count and `Metric movement proof check` purpose alongside the existing source-proof and validation explanation. Updated focused component coverage and the Outcome Mapping visual test to assert the exact Metric Trends query-state banner.

### Files Changed

- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.html`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.css`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `tests/visual/outcome-mapping.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 1 file / 15 tests.
- `$env:PLAYWRIGHT_SKIP_VISUAL_BUILD='1'; npm run test:visual -- tests/visual/outcome-mapping.visual.spec.ts` - failed because the skip-build path used a stale browser bundle before the new banner facts were in the served artifact.
- `npm run test:visual -- tests/visual/outcome-mapping.visual.spec.ts` - passed, 1 visual test; the runner rebuilt types, API, and web successfully first.

### Next Good Iteration

- Add focused visual coverage for `/outcome-mapping?focusSource=value-stories&valueItemIds=<id>` so Value Items readiness drillbacks remain screenshot-safe.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library keep Program / Initiative / KPI / Metric context after save.
- Add visual coverage for the Manufacturing preset empty slide so the production-readiness empty-state copy stays screenshot-safe.

## 2026-05-10 - Review Pack Cover Hierarchy Cue

### Improvement Area

Executive Readability

### Problem Found

The Review Pack presentation cover now previewed all six operating-review sections, but the first slide still did not explicitly state the canonical `Portfolio > Program > Initiative > Value Item > KPI / Metric` hierarchy. In a boardroom screenshot, leaders could see the meeting agenda without the value-story spine that connects the deck back to OutcomeLine's executive model.

### Change Implemented

Added a compact `Value story hierarchy` cue to `/presentation/review-pack/:id` between the cover section navigation and saved-review metadata. The cue reads `Portfolio > Program > Initiative > Value Item > KPI / Metric`, stays inside the clean artifact with no controls or links, and is covered by the focused Review Pack component test plus the clean-route visual smoke.

### Files Changed

- `apps/web/src/app/review-pack/review-pack.component.ts`
- `apps/web/src/app/review-pack/review-pack.component.html`
- `apps/web/src/app/review-pack/review-pack.component.css`
- `apps/web/src/app/review-pack/review-pack.component.spec.ts`
- `tests/visual/executive-route-qa.visual.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/review-pack/review-pack.component.spec.ts` - passed, 1 file / 4 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.
- `$env:PLAYWRIGHT_SKIP_VISUAL_BUILD='1'; npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "print media"` - passed, 1 visual smoke test covering clean executive artifact print behavior including the Review Pack hierarchy cue and six cover summary cards.

### Next Good Iteration

- Add visual coverage for the Metric Trends Briefing Readiness source banner so the scoped KPI / Metric movement handoff stays screenshot-safe.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library keep Program / Initiative / KPI / Metric context after save.
- Add focused visual coverage for `/outcome-mapping?focusSource=value-stories&valueItemIds=<id>` so Value Items readiness drillbacks remain screenshot-safe.

## 2026-05-10 - Review Pack Presentation Cover Alignment

### Improvement Area

Executive Readability

### Problem Found

The clean Review Pack presentation route already rendered a six-slide operating-review narrative, but the cover still used shorter section labels and only four summary cards. The first slide did not preview KPI / Metric movement or leadership decisions as first-class review sections, which made the deck less aligned with the working Review Pack six-step meeting sequence.

### Change Implemented

Aligned `/presentation/review-pack/:id` cover navigation and first-slide summary cards to the exact six operating-review sections: Portfolio value summary, Timeline of recent/upcoming value, Program highlights, KPI / Metric movement, Briefing readiness / trust check, and Leadership decisions. The cover now opens with the same boardroom sequence leaders will use through the rest of the deck, while preserving routes, saved-view state, APIs, and backstage readiness support.

### Files Changed

- `apps/web/src/app/review-pack/review-pack.component.ts`
- `apps/web/src/app/review-pack/review-pack.component.html`
- `apps/web/src/app/review-pack/review-pack.component.css`
- `apps/web/src/app/review-pack/review-pack.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/review-pack/review-pack.component.spec.ts` - passed, 1 file / 4 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.
- `$env:PLAYWRIGHT_SKIP_VISUAL_BUILD='1'; npm run test:visual -- tests/visual/executive-route-qa.visual.spec.ts --grep "print media"` - passed, 1 visual smoke test covering clean executive artifact print behavior including Review Pack presentation.

### Next Good Iteration

- Add visual coverage for the Review Pack presentation cover at a 1440x900 boardroom viewport so the six-card cover readout stays screenshot-safe.
- Add visual coverage for the Metric Trends Briefing Readiness source banner so the scoped KPI / Metric movement handoff stays screenshot-safe.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library keep Program / Initiative / KPI / Metric context after save.

## 2026-05-10 - All Programs Focus Empty State

### Improvement Area

Timeline

### Problem Found

All Programs presentation timeline slides could have portfolio value moments in the selected horizon but render a generic filtered-empty message when the selected value focus hid every card. That left executives and prep teams without a clear explanation of which briefing focus caused the blank slide or whether sponsor-decision value was being hidden.

### Change Implemented

Added All Programs-specific filtered-empty copy in the presentation timeline view model. The empty state now says the portfolio slide is hidden by the selected value focus, names the selected focus such as `Recent delivered`, reports how many value moments exist in the horizon, and calls out hidden high-value `Needs decision` items with a concise action to include Needs decision or broaden the focus.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts` - passed, 1 file / 33 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for the recent Metric Trends Briefing Readiness source banner so the scoped KPI / Metric movement handoff stays screenshot-safe.
- Review whether the Review Pack presentation route summary labels should align more tightly with the current six-section operating-review sequence.
- Add cross-surface drawer handoff coverage proving Timeline, Program Detail, Initiative Catalog, and Value Library keep Program / Initiative / KPI / Metric context after save.

## 2026-05-10 - Manufacturing Timeline Empty State

### Improvement Area

Timeline

### Problem Found

Presentation Timeline empty states already used specific business frames for Supply Chain, Engineering, and Customer Support, but Manufacturing slides with matching programs and no value moments still fell back to generic blank-slide copy. That made production review gaps harder to act on before an executive briefing.

### Change Implemented

Added Manufacturing-specific presentation timeline empty-state copy for matching-program/no-value-card cases. Manufacturing slides now name production completion, inspection, quality closure, machine-readiness, and release-blocker proof points, and direct prep teams to widen the horizon or capture a Program > Initiative > Value Item with a source-owned KPI / Metric.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 2 files / 44 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for the Manufacturing preset empty slide so the production-readiness copy stays screenshot-safe.
- Add visual coverage for the recent Metric Trends Briefing Readiness route-context banner if source-aware handoffs need screenshot protection.
- Review whether the presentation timeline All Programs empty state should name the selected filters more explicitly without changing preset-specific empty states.

## 2026-05-10 - Metric Trends Readiness Handoff

### Improvement Area

Executive Readability

### Problem Found

Metric Trends showed source proof and validation posture, but working trend cards only linked to Program Detail or Timeline. Prep teams did not get a scoped Briefing Readiness handoff for the metric movement story, and `/outcome-mapping` treated `focusSource=metric-trends` as generic route context.

### Change Implemented

Added a scoped `Briefing Readiness` link to Metric Trends working card footers that carries Program, Initiative, Value Item, KPI / Metric, and `focusSource=metric-trends` query state. Briefing Readiness now labels Metric Trends arrivals and explains that the scoped checklist is for source-proof and validation blockers before leadership uses the metric movement story.

### Files Changed

- `apps/web/src/app/benefits/benefit-trends.component.html`
- `apps/web/src/app/benefits/benefit-trends.component.ts`
- `apps/web/src/app/benefits/benefit-trends.component.spec.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/benefits/benefit-trends.component.spec.ts --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 2 files / 27 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for `/benefits/trends` working route with the scoped Briefing Readiness link visible in a trend card footer.
- Add visual coverage for `/outcome-mapping?focusSource=metric-trends&kpiId=<id>&programIds=<id>&initiativeIds=<id>&valueItemIds=<id>` so the Metric Trends route-context banner stays screenshot-safe.
- Review whether Benefits detail drawer `Open scoped proof package` should add a `focusSource=benefits` source-aware arrival banner without changing its existing backstage audit behavior.

## 2026-05-10 - Metric Links Readiness Arrival Context

### Improvement Area

Executive Readability

### Problem Found

Metric Links already sent scoped Program / Initiative / Value Item IDs and `kpiId` into Briefing Readiness, but the destination banner still used the generic previous-screen wording. Prep teams could not immediately tell that the checklist came from KPI / Metric contribution-path support.

### Change Implemented

Added Metric Links-specific Briefing Readiness banner copy for `governanceSource=kpi-mapping` arrivals. The banner now names `Metric Links`, includes the scoped KPI / Metric in the hierarchy count when `kpiId` is present, and tells prep teams to confirm source-owned measures before the executive brief.

### Files Changed

- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 1 file / 14 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for `/outcome-mapping?governanceSource=kpi-mapping&kpiId=<id>&programIds=<id>&initiativeIds=<id>&valueItemIds=<id>` so the Metric Links banner stays screenshot-safe.
- Add source-aware Briefing Readiness banner copy for Metric Trends handoffs if current screenshots still read too generic.
- Consider a specific unlinked KPI / Metric backstage handoff from Metric Links that passes `kpiId` for one unlinked record without exposing KPI baseline or ownership claims.

## 2026-05-10 - Review Pack Readiness Scope Handoff

### Improvement Area

Executive Readability

### Problem Found

Review Pack already preserved saved cadence filters, but its Briefing Readiness trust-check links arrived at `/outcome-mapping` without an explicit Review Pack source cue. Prep teams could land in a scoped checklist that still read like a generic previous-screen handoff instead of recurring operating-review cleanup.

### Change Implemented

Added a Review Pack-specific Briefing Readiness query helper that preserves saved Program / Initiative / Value Item cadence state and adds `focusSource=review-pack`. Briefing Readiness now labels those arrivals as `Review Pack readiness check` and explains that the checklist is narrowed to recurring meeting blockers that need source-owned measures before the operating review.

### Files Changed

- `apps/web/src/app/review-pack/review-pack.component.ts`
- `apps/web/src/app/review-pack/review-pack.component.spec.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/review-pack/review-pack.component.spec.ts --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 2 files / 17 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for `/outcome-mapping?focusSource=review-pack&programIds=<id>&initiativeIds=<id>&valueItemIds=<id>` so the Review Pack source banner remains screenshot-safe.
- Add source-aware Briefing Readiness banner copy for Metric Links or Metric Trends handoffs if current screenshots still read too generic.
- Review whether Review Pack presentation copy should align the route summary labels with the current six-section sequence in `docs/06_UX_AND_WIREFRAMES.md`.

## 2026-05-10 - Program Detail Readiness Arrival Context

### Improvement Area

Program Detail

### Problem Found

Program Detail already handed multiple missing KPI / Metric blockers to `/outcome-mapping` with Program, Initiative, Value Item, and `focusSource=program-detail` query state, but Briefing Readiness treated that source as a generic previous screen.

### Change Implemented

Added Program Detail leadership-focus source labeling and source-specific banner copy to Briefing Readiness. Program Detail arrivals now explain that the focused checklist is for missing KPI / Metric links found in the Program leadership focus band, while preserving the existing scoped issue narrowing and backstage governance support.

### Files Changed

- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 1 file / 12 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add Review Pack briefing-readiness drillbacks that carry saved cadence Program / Initiative / Value Item context into `/outcome-mapping`.
- Add visual coverage for `/outcome-mapping?focusSource=program-detail&programIds=<id>&initiativeIds=<id>&valueItemIds=<id>` so the source-aware banner stays screenshot-safe.
- Add source-aware Briefing Readiness banner copy for Metric Links or Metric Trends handoffs if current screenshots still read too generic.

## 2026-05-09 - Timeline Readiness Scope Handoff

### Improvement Area

Timeline

### Problem Found

The `/timeline` hero surface already detected visible Value Items missing source-owned KPI / Metric links, but its main `Open Briefing Readiness` action only sent a generic issue flag. Prep teams landed in Briefing Readiness without the affected Program, Initiative, and Value Item scope from the visible timeline.

### Change Implemented

Extended the timeline render model's KPI / Metric gap summary with scoped Briefing Readiness query params for affected Program IDs, Initiative IDs, and Value Item IDs. The timeline panel now uses those params, and Briefing Readiness labels `focusSource=timeline` arrivals as `Timeline briefing support` with source-specific copy about visible value moments missing KPI / Metric links.

### Files Changed

- `apps/web/src/app/timeline/timeline-render-model.ts`
- `apps/web/src/app/timeline/timeline-render-model.spec.ts`
- `apps/web/src/app/timeline/timeline.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/timeline-render-model.spec.ts --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 2 files / 23 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add source-aware Briefing Readiness banner copy for `/programs/:programId` Program Detail handoffs that still arrive as a generic previous screen.
- Add Review Pack briefing-readiness drillbacks that carry saved cadence Program / Initiative / Value Item context into `/outcome-mapping`.
- Add visual coverage for the timeline briefing-support panel expanded on `/timeline` so the scoped handoff remains screenshot-safe.

## 2026-05-09 - Program Gallery Arrival Context

### Improvement Area

Executive Readability

### Problem Found

Program Gallery comparison could now open Briefing Readiness with affected Program, Initiative, and Value Item IDs, but the destination banner still treated unknown sources as a generic previous screen. A user landing from comparison did not get immediate confirmation that the checklist was focused on missing KPI / Metric links found in the Program portfolio review.

### Change Implemented

Added a Program Gallery comparison source label and source-specific banner detail to Briefing Readiness route context. When `/outcome-mapping` receives `focusSource=program-gallery`, the banner now explains that Program comparison identified missing KPI / Metric links across the routed Program / Initiative / Value Item scope and tells prep teams to attach source-owned measures before the executive brief. Existing query-state narrowing and governance support mechanics are unchanged.

### Files Changed

- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 1 file / 10 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add focused visual coverage for `/outcome-mapping?focusSource=program-gallery&programIds=<id>&initiativeIds=<id>&valueItemIds=<id>` so the source-aware banner and scoped checklist stay screenshot-safe.
- Add a source-aware route-context label for Program Detail handoffs if that destination copy still reads too generic in a current screenshot.
- Add a route-local computed index for Program Gallery comparison rows if large Program portfolios make repeated Initiative / Value Item scans noticeable.

## 2026-05-09 - Program Gallery Readiness Handoff

### Improvement Area

Executive Readability

### Problem Found

Program Gallery comparison could now identify and label Programs with missing KPI / Metric links, but prep teams still had to leave the comparison panel and manually find the affected readiness blockers.

### Change Implemented

Extended Program comparison rows with affected missing-link Initiative and Value Item IDs, then added a `Review in Briefing Readiness` action on comparison cue cards. The action opens `/outcome-mapping` with the Program ID, affected Initiative IDs, affected Value Item IDs, and `focusSource=program-gallery`, using existing Briefing Readiness query-state narrowing.

### Files Changed

- `apps/web/src/app/programs/program-comparison.ts`
- `apps/web/src/app/programs/program-comparison.spec.ts`
- `apps/web/src/app/programs/program-gallery.component.ts`
- `apps/web/src/app/programs/program-gallery.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-comparison.spec.ts --include src/app/programs/program-gallery.component.spec.ts --include src/app/programs/program-value-card.component.spec.ts` - passed, 3 files / 10 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for `/programs` with the Program comparison detail opened and the Briefing Readiness handoff visible.
- Add visual coverage for `/outcome-mapping?focusSource=program-gallery&valueItemIds=<id>` so the focused cleanup state stays screenshot-safe.
- Add a route-local computed index for Program Gallery comparison rows if large Program portfolios make repeated Initiative/Value Item scans noticeable.

## 2026-05-09 - Program Gallery Metric Link Clarity

### Improvement Area

Executive Readability

### Problem Found

Program Gallery's collapsed comparison panel still compressed proof gaps into `Missing link` and older evidence/supported-outcome wording, so leaders scanning Programs did not see whether the missing hierarchy piece was the source-owned KPI / Metric link.

### Change Implemented

Added a route-local missing KPI / Metric link count to Program comparison rows, changed the comparison metric label to `KPI / Metric links`, promoted a `Link KPI / Metric` focus cue before generic evidence work, and made Program cards say the KPI / Metric relationship needs a source-owned link when pending.

### Files Changed

- `apps/web/src/app/programs/program-comparison.ts`
- `apps/web/src/app/programs/program-comparison.spec.ts`
- `apps/web/src/app/programs/program-gallery.component.ts`
- `apps/web/src/app/programs/program-gallery.component.spec.ts`
- `apps/web/src/app/programs/program-value-card.component.ts`
- `apps/web/src/app/programs/program-value-card.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-comparison.spec.ts --include src/app/programs/program-gallery.component.spec.ts --include src/app/programs/program-value-card.component.spec.ts` - passed, 3 files / 9 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add visual coverage for `/programs` with the Program comparison detail opened so the KPI / Metric link count stays screenshot-safe.
- Add a Program Detail drillback from the Program Gallery comparison cue to Briefing Readiness for affected Value Items.
- Add route-local computed indexing for Program Gallery missing-link and comparison rollups if large Program portfolios become sluggish.

## 2026-05-09 - Finance Validation Source Hint

### Improvement Area

Contributor Workflow

### Problem Found

Finance-adjacent capture language such as forecast savings, capital release, working capital, carrying cost, or cost avoidance could receive a generic ERP/material proof hint before Finance Validation, making it less obvious that financial benefit stays forecast until finance proof exists.

### Change Implemented

Updated the shared Value Entry Drawer source-hint rules so finance-adjacent capture language prefers `Finance Validation`, uses realization-review evidence type, and says to keep value as Forecast unless Finance can validate actual release or savings.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/05_TAXONOMY.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts` - passed, 1 file / 24 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add cross-surface regression coverage that Timeline, Program Detail, Initiative Catalog, and Value Library all pass context into the shared drawer and preserve it after save.
- Add focused visual coverage for the Value Entry Drawer fast-capture face at desktop and laptop widths.
- Add rules-first suggestion coverage for non-spares finance-adjacent working-capital phrases in `packages/types/src/value-suggestions.ts`.

## 2026-05-09 - Drawer Missing Link Guidance

### Improvement Area

Other

### Problem Found

The shared Value Entry Drawer allowed contributors to skip a KPI / Metric link and noted that save could continue, but the empty metric state did not explain that the skipped link would later surface in Briefing Readiness as a briefing blocker. That made fast capture safe but slightly ambiguous for contributors preparing executive proof points.

### Change Implemented

Updated the drawer's KPI / Metric empty state to say that Briefing Readiness will flag an unlinked proof point as a `Missing value link` before executive review. The save path remains non-blocking, and advanced evidence/governance mechanics remain behind existing disclosures.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts` - passed, 1 file / 23 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB.

### Next Good Iteration

- Add cross-surface regression coverage that Timeline, Program Detail, Initiative Catalog, and Value Library all pass context into the shared drawer and preserve it after save.
- Add focused visual coverage for the Value Entry Drawer fast-capture face at desktop and laptop widths.
- Add source-proof hint coverage for finance-adjacent value items so forecast language stays validation-safe during capture.

## 2026-05-09 - Program Detail Metric Gap Handoff

### Improvement Area

Program Detail / Executive Readability

### Problem Found

Program Detail already showed a plain-language `Missing value link` item in Leadership focus, but when a Program had multiple Value Items without source-owned KPI / Metric links, the card only pointed at one example and did not hand the affected proof points to focused Briefing Readiness.

### Change Implemented

Updated the Program Detail Leadership focus missing-link card to count multiple Value Items missing KPI / Metric links and show `Review in Briefing Readiness`. The action opens `/outcome-mapping` with the Program ID, affected Initiative IDs, affected Value Item IDs, and `focusSource=program-detail`, using existing query-state wiring and current Briefing Readiness route-context narrowing.

### Files Changed

- `apps/web/src/app/programs/program-detail.component.ts`
- `apps/web/src/app/programs/program-detail-brief.component.css`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-detail.component.spec.ts` - passed, 1 file / 27 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB; Program Detail lazy chunk is 232.54 kB.

### Next Good Iteration

- Add visual coverage for a seeded `/programs/:programId` Leadership focus state with the Briefing Readiness handoff visible.
- Add visual coverage for `/outcome-mapping?focusSource=program-detail&valueItemIds=<ids>` so Program-scoped readiness handoffs stay screenshot-safe.
- Add contributor-drawer guidance that a skipped KPI / Metric link will later surface in Briefing Readiness.

## 2026-05-09 - Value Items Briefing Readiness Handoff

### Improvement Area

Executive Readability / Value Item Storytelling

### Problem Found

Value Items could isolate proof points missing source-owned KPI / Metric links, and Briefing Readiness could now honor routed Value Item IDs, but prep teams still had to navigate manually from the missing-link lens to the focused readiness checklist.

### Change Implemented

Added a compact `Briefing readiness handoff` on `/value-stories` and the legacy `/library/value-items` alias when the `Missing KPI / Metric link` lens is active. The action opens `/outcome-mapping` with `focusSource=value-stories` and the visible missing Value Item IDs so Briefing Readiness lands on the relevant KPI / Metric cleanup issues without changing API, schema, seed, or governance behavior.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 15 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB; Value Library lazy chunk is 76.43 kB.

### Next Good Iteration

- Add visual coverage for `/outcome-mapping?focusSource=value-stories&valueItemIds=<id>` so the focused checklist stays screenshot-safe.
- Add a Program Detail handoff for programs with multiple Value Items missing KPI / Metric links.
- Add contributor-drawer guidance that reminds users a skipped KPI / Metric link will appear in Briefing Readiness.

## 2026-05-09 - Briefing Readiness Context Narrowing

### Improvement Area

Executive Readability / Program Detail

### Problem Found

Briefing Readiness accepted existing `programIds`, `initiativeIds`, `valueItemIds`, and `focusSource` drillback params and told users that blockers were narrowed around that context, but the default checklist only reliably narrowed by selected Program. Value Item or Initiative drillbacks could still show unrelated blockers, making support handoffs noisier during executive prep.

### Change Implemented

Updated `/outcome-mapping` so its default blocker checklist filters by routed Program, Initiative, and Value Item IDs, including generated issue source contexts. Initiative-only contexts now show the route-context banner too. This keeps existing route params and support mechanics intact while making drillbacks from Value Items, Program Detail, Metric Links, and other surfaces land on the relevant briefing blockers.

### Files Changed

- `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts`
- `apps/web/src/app/outcome-mapping/outcome-mapping.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/outcome-mapping/outcome-mapping.component.spec.ts` - passed, 1 file / 9 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB; Briefing Readiness lazy chunk is 123.82 kB.

### Next Good Iteration

- Add a direct Value Items action from the `Missing KPI / Metric link` lens to Briefing Readiness with the visible missing Value Item IDs.
- Add visual coverage for `/outcome-mapping?focusSource=value-stories&valueItemIds=<id>` so routed context stays screenshot-safe.
- Add Program Detail drillbacks to Value Items or Briefing Readiness for programs with multiple unlinked Value Item proof points.

## 2026-05-09 - Value Items Missing Metric Filter

### Improvement Area

Executive Readability / Value Item Storytelling

### Problem Found

The Value Items inventory already showed source-owned KPI / Metric cues on cards, but the KPI / Metric filter could only narrow to linked measures. Prep teams could not directly isolate Program-grouped Value Items that still needed a metric link before an executive briefing.

### Change Implemented

Added a `Missing KPI / Metric link` option to the `/value-stories` KPI / Metric filter and its legacy `/library/value-items` alias. The route now filters to Value Item cards with no source-owned metric link and switches the inventory summary to a concise briefing-prep cleanup cue. The change is route-local over existing Value Item KPI link data and preserves routes, APIs, schemas, seed data, contributor drawers, suggestion logic, contribution/evidence support, and governance workflows.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 15 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB; Value Library lazy chunk is 75.59 kB.

### Next Good Iteration

- Add focused visual coverage for `/value-stories` with the missing KPI / Metric filter selected.
- Add source-aware Briefing Readiness arrival copy for Program Detail handoffs that already carry affected Value Item IDs.
- Add Review Pack briefing-readiness drillbacks that carry saved cadence Program / Initiative / Value Item context into `/outcome-mapping`.

## 2026-05-09 - Timeline KPI / Metric Prep Cue

### Improvement Area

Timeline / Executive Readability

### Problem Found

The presentation timeline now flags KPI / Metric link gaps on clean slide artifacts, but prep teams using the working `/timeline` still had to discover those missing source-owned measures one marker at a time or later in Briefing Readiness. That made the hero surface less useful for cleaning the hierarchy before a leadership review.

### Change Implemented

Added a compact KPI / Metric prep cue to the working Timeline `Briefing support` panel. The timeline render model now summarizes visible value moments without source-owned KPI / Metric links, selects the top affected examples, and the working route shows that count with a restrained link to Briefing Readiness. The cue is derived from visible timeline markers only and does not change route contracts, APIs, schemas, seed data, presentation/capture artifacts, contributor drawers, suggestion logic, contribution/evidence support, or governance workflows.

### Files Changed

- `apps/web/src/app/timeline/timeline-render-model.ts`
- `apps/web/src/app/timeline/timeline-render-model.spec.ts`
- `apps/web/src/app/timeline/timeline.component.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/timeline-render-model.spec.ts` - first run caught strict optional Program/Initiative context handling in the new example text; fixed fallback copy and reran successfully, 1 file / 12 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 564.53 kB; Timeline lazy chunk is 144.53 kB.

### Next Good Iteration

- Add a working Timeline visual check with the `Briefing support` panel open and KPI / Metric prep cue visible.
- Add source-aware Briefing Readiness banner copy for Program Detail handoffs that still arrive as a generic previous screen.
- Add Review Pack briefing-readiness drillbacks that carry saved cadence Program / Initiative / Value Item context into `/outcome-mapping`.

## 2026-05-09 - Presentation KPI / Metric Gap Cue

### Improvement Area

Timeline / Executive Readability

### Problem Found

The clean presentation timeline already warned when visible value cards carried finance-review posture, but visible value moments without a source-owned KPI / Metric link could still appear in the slide without a compact briefing-readiness cue. The row label also shortened the hierarchy language to `Metric:`, which made the final `KPI / Metric` layer less explicit on the hero artifact.

### Change Implemented

Added a slide-level KPI / Metric link-needed footer cue for `/presentation/timeline` and `/capture/timeline` when selected visible value cards have no source-owned KPI / Metric link. The summary count is derived from already selected slide value cards, and the row label now reads `KPI / Metric:`. This keeps the slide clean while making the hierarchy gap presentation-safe, without changing routes, APIs, schemas, seed data, value-card selection, contributor workflows, contribution/evidence support, or governance workflows.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.ts`
- `apps/web/src/app/presentation/presentation.component.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 2 files / 42 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.94 kB; Presentation lazy chunk is 166.73 kB.

### Next Good Iteration

- Add focused visual coverage for `/presentation/timeline` when the KPI / Metric gap footer cue and finance-review footer cue are both present.
- Add a contributor-drawer hint that suggests adding a source-owned KPI / Metric before saving a presentation-bound value moment.
- Add a Timeline working-route filter for value moments missing KPI / Metric links so prep teams can resolve them before creating slides.

## 2026-05-09 - Program Engineering Proof Cue

### Improvement Area

Program Detail / Executive Readability

### Problem Found

Program Detail already had a stronger Program Value Journey and Leadership focus, but programs with manufacturing-engineering proof gaps did not get a concise program-level cue on the normal route. Engineering response, routing quality, instruction readiness, PLM-to-MES, disposition, or production-support gaps could stay buried in individual Value Items or backstage readiness detail.

### Change Implemented

Added a compact Manufacturing engineering proof cue to the normal `/programs/:programId` Program Value Brief. The cue appears only when multiple engineering-readiness proof gaps are visible across program initiatives and summarizes affected initiatives, KPI / Metric link gaps, proof-refresh needs, top engineering topics, and the next source-owned proof step using existing manufacturing-engineering readiness and TimelineMarker data. The capture artifact, routes, APIs, schemas, seed data, contributor drawers, suggestion behavior, contribution/evidence support, and governance workflows are unchanged.

### Files Changed

- `apps/web/src/app/programs/program-detail.component.ts`
- `apps/web/src/app/programs/program-detail-brief.component.css`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-detail.component.spec.ts` - passed, 1 file / 26 tests after tightening one whitespace-sensitive assertion from the first run.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB; Program Detail lazy chunk is 231.54 kB.

### Next Good Iteration

- Add focused visual coverage for Program Detail when the Manufacturing engineering proof cue is present at desktop and tablet widths.
- Add a Value Items inventory source-proof filter for engineering response, routing quality, disposition, or production-support terms.
- Add a Program Gallery second-read rollup cue for programs with engineering proof gaps without changing the default card face.

## 2026-05-09 — Review Pack Domain Proof Gaps

### Improvement Area

Timeline / Executive Readability

### Problem Found

The `/review-pack/:id` Initiative packet support detail still grouped aircraft release, material readiness, and manufacturing engineering into one blocker section. That made supplier/material proof gaps and engineering-response/routing/work-instruction proof gaps harder to brief separately in a manufacturing operating review.

### Change Implemented

Split the Review Pack Initiative packet into distinct Material readiness proof gaps and Engineering readiness proof gaps counts and backstage example sections. The packet now labels KPI / Metric link-needed, source-proof, validation, forecast, and Finance-caveat needs by domain while keeping aircraft release and at-risk operating blockers in their own section. This is derived from existing saved cadence filters, Initiative Catalog context, value items, taxonomy, readiness, contribution/evidence, repair actions, and domain lens helpers only.

### Files Changed

- `apps/web/src/app/review-pack/review-pack-initiative-packet.ts`
- `apps/web/src/app/review-pack/review-pack.component.html`
- `apps/web/src/app/review-pack/review-pack.component.css`
- `apps/web/src/app/review-pack/review-pack.component.spec.ts`
- `apps/web/src/app/review-pack/review-pack-initiative-packet.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/review-pack/review-pack.component.spec.ts --include src/app/review-pack/review-pack-initiative-packet.spec.ts` - passed, 2 files / 5 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB; Review Pack lazy chunk is 71.13 kB.

### Next Good Iteration

- Add focused visual coverage for `/initiatives?engineeringReadiness=1` at desktop and mobile widths so the engineering proof-check band is screenshot-guarded.
- Add a concise Program Detail engineering-readiness cue for programs with multiple engineering proof gaps, separate from the Review Pack packet.
- Add presentation Review Pack visual coverage that opens the clean `/presentation/review-pack/:id` route with an engineering-focused saved context.

## 2026-05-09 - Manufacturing Engineering Proof Check

### Improvement Area

Initiative Catalog / Executive Readability

### Problem Found

The `/initiatives` Manufacturing Engineering / Digital Thread lens could filter the catalog to engineering-readiness initiatives, but the filtered view did not give the same immediate board-prep check that Material Readiness now has. Leaders could see engineering response, routing, work-instruction, PLM-to-MES, disposition, or change-incorporation stories without knowing which ones still needed source-owned KPI / Metric linkage or validation before briefing.

### Change Implemented

Added a compact Manufacturing engineering proof-check band that appears only when the Manufacturing Engineering / Digital Thread lens is active. It summarizes filtered engineering-readiness initiatives, source-owned KPI / Metric gaps, forecast/validation/evidence-review posture, and top engineering topics, using existing Initiative Catalog view data only. No route, API, schema, seed, drawer, suggestion, contribution/evidence, or governance workflow changed.

### Files Changed

- `apps/web/src/app/initiatives/initiatives.component.ts`
- `apps/web/src/app/initiatives/initiatives.component.html`
- `apps/web/src/app/initiatives/initiatives-toolbar.component.css`
- `apps/web/src/app/initiatives/initiatives-responsive.component.css`
- `apps/web/src/app/initiatives/initiatives.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/initiatives/initiatives.component.spec.ts` - passed, 1 file / 46 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB; Initiative Catalog lazy chunk is 252.69 kB.

### Next Good Iteration

- Add focused visual coverage for `/initiatives?engineeringReadiness=1` at desktop and mobile widths so the engineering proof-check band is screenshot-guarded.
- Add review-pack packet context that distinguishes engineering-readiness proof gaps from material-readiness proof gaps without changing saved-view persistence.
- Add a concise Program Detail engineering-readiness cue for programs with multiple engineering proof gaps, separate from the Initiative Catalog band.

## 2026-05-09 - Initiative Workbench Tab Label Alignment

### Improvement Area

Initiative Catalog / Executive Readability / Tests

### Problem Found

The Initiative Catalog workbench source of truth and visual guardrail expected executive-friendly tab labels (`Value items`, `Briefing support`, and `Edit details`), but the app rendered stale technical/contributor labels (`Value Items`, `Source proof & validation`, and `Contributor detail`). This made the drawer navigation more jargon-heavy and kept the focused visual check red after the previous material-readiness pass.

### Change Implemented

Renamed only the visible Initiative workbench tab labels while preserving the existing tab values, panels, routes, data, and contributor workflows. Added a focused component assertion that the tab list uses the executive-support labels and does not regress to the stale source-proof/contributor wording. Updated handoff docs and refreshed the Initiative Catalog visual baseline after inspecting the intended text-only drawer diff.

### Files Changed

- `apps/web/src/app/initiatives/initiatives.component.ts`
- `apps/web/src/app/initiatives/initiatives.component.spec.ts`
- `tests/visual/__screenshots__/initiative-catalog-default.png`
- `tests/visual/__screenshots__/initiative-catalog-dense-compact.png`
- `tests/visual/__screenshots__/initiative-catalog-empty.png`
- `tests/visual/__screenshots__/initiative-catalog-mobile.png`
- `tests/visual/__screenshots__/initiative-catalog-workbench.png`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/02_FEATURES_AND_SCREENS.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/initiatives/initiatives.component.spec.ts` - passed, 1 file / 45 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB.
- `npm run test:visual -- tests/visual/initiative-catalog.visual.spec.ts` - initially passed the text assertions but failed the workbench screenshot because the intended tab label change altered the baseline.
- `npm run test:visual:update -- tests/visual/initiative-catalog.visual.spec.ts` - passed, 5/5, after inspecting the workbench diff; the first targeted update attempt was blocked by a lingering Angular dev listener on port 4200, which was confirmed as `ng serve` and stopped before retry.
- `npm run test:visual -- tests/visual/initiative-catalog.visual.spec.ts` - passed, 5/5 after the baseline refresh.

### Next Good Iteration

- Add focused visual coverage for `/initiatives?materialReadiness=1` so the material-readiness proof-check band is covered at desktop and mobile widths.
- Add a distinct Manufacturing Engineering / Digital Thread proof-check cue for metric gaps without reusing the material-readiness copy.
- Add cross-surface drawer context coverage for Timeline and Value Library launches, separate from Initiative workbench tab language.

## 2026-05-09 — Material Readiness Proof Check

### Improvement Area

Initiative Catalog / Executive Readability

### Problem Found

The `/initiatives` Supply / Material Readiness lens could filter the catalog to supplier/material-risk initiatives, but the filtered view did not give an immediate board-prep check for source-owned KPI / Metric gaps or forecast/evidence-review posture. A leader could see material-readiness stories without knowing which ones still needed a source metric before briefing.

### Change Implemented

Added a compact Material readiness proof-check band that appears only when the Material readiness lens is active. It summarizes filtered material-readiness initiatives, source-owned KPI / Metric gaps, forecast/validation/evidence-review posture, and top material/supplier topics, using existing Initiative Catalog view data only. No route, API, schema, seed, drawer, suggestion, contribution/evidence, or governance workflow changed.

### Files Changed

- `apps/web/src/app/initiatives/initiatives.component.ts`
- `apps/web/src/app/initiatives/initiatives.component.html`
- `apps/web/src/app/initiatives/initiatives-toolbar.component.css`
- `apps/web/src/app/initiatives/initiatives-responsive.component.css`
- `apps/web/src/app/initiatives/initiatives.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/initiatives/initiatives.component.spec.ts` - passed, 1 file / 45 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB.
- `npm run test:visual -- tests/visual/initiative-catalog.visual.spec.ts` - failed after rebuilding production artifacts: 4 of 5 Chromium checks passed, but the existing contributor workbench check expected stale tab text (`Value items` / `Briefing support`) while the app renders `Value Items`, `Source proof & validation`, and `Contributor detail`. This failure is outside the new material-readiness proof-check band.

### Next Good Iteration

- Align the Initiative Catalog workbench visual assertion and docs around the current tab labels, or intentionally rename the tabs if the UX source of truth should win.
- Add focused visual coverage for `/initiatives?materialReadiness=1` so the new proof-check band is covered at desktop and mobile widths.
- Add a similar proof-check cue for Manufacturing Engineering / Digital Thread lens metric gaps, distinct from material readiness.

## 2026-05-09 — Program Brief Finance Guardrail

### Improvement Area

Program Detail / Executive Readability

### Problem Found

`/programs/:programId?programBrief=capture` already showed proof, forecast, and review caveats, but a program-level board screenshot could still include working-capital, savings, cost-avoidance, or capital-release forecast proof without a specific Finance-validation guardrail.

### Change Implemented

Added a Program Detail capture-only finance caveat derived from existing `TimelineMarker` contribution/evidence data through the shared finance-confidence helper. The board-ready Program brief now calls out Finance-reviewed forecasts, operational proof without Finance validation, or validated financial claims so forecast financial value stays labeled Forecast until actual release or savings are validated. Routes, APIs, schemas, seed data, contributor drawers, suggestion behavior, contribution/evidence support, and governance workflows are unchanged.

### Files Changed

- `apps/web/src/app/programs/program-detail.component.ts`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/programs/program-detail.component.spec.ts` - passed, 1 file / 25 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB.
- `npm run test:visual -- tests/visual/timeline-density.visual.spec.ts --grep "program detail capture brief"` - passed, 1 Chromium visual test. This command rebuilt production artifacts first; web initial bundle remained 562.86 kB.

### Next Good Iteration

- Improve Timeline quick-create route-return coverage for value capture opened from `/timeline?quickCreate=value`.
- Add an Initiative Catalog filtered-state polish for the Supply Chain / Material Readiness lens when matching initiatives lack source-owned KPI / Metric links.
- Improve Program Detail normal-route trend-source arrival context from Metric Trends without changing the clean `programBrief=capture` artifact.

## 2026-05-09 - Slide-Level Finance Review Caveat

### Improvement Area

Timeline / Executive Readability

### Problem Found

The presentation timeline could show visible `Finance review` value-card labels for forecast savings or capital-release language, but a boardroom screenshot still relied on each tiny card label to explain that those financial values were not yet validated.

### Change Implemented

Added a derived finance-review count and compact footer caveat to the presentation timeline briefing view model. When `/presentation/timeline` or `/capture/timeline` renders visible `Finance review` value cards, the slide footer now says `Finance review: forecast savings or capital release need Finance validation.` No route, API, schema, seed, value-card selection, drawer, suggestion, contribution/evidence, or governance behavior changed.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.ts`
- `apps/web/src/app/presentation/presentation.component.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/executive-timeline-briefing-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 3 files / 43 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.86 kB.
- `npm run test:visual -- presentation-timeline.visual.spec.ts` - passed, 8 Chromium visual tests. This command rebuilt production artifacts first; web initial bundle remained 562.86 kB.

### Next Good Iteration

- Improve Timeline quick-create route-return coverage for value capture opened from `/timeline?quickCreate=value`.
- Add a Program Detail capture-state polish for one finance-validation-needed value story without changing backend finance confidence logic.
- Add an Initiative Catalog filtered-state polish for the Supply Chain / Material Readiness lens when matching initiatives lack source-owned KPI / Metric links.

## 2026-05-09 - Value Library Catalog Lookup Index

### Improvement Area

Performance

### Problem Found

The `/library` route is expected to stay scan-friendly with a 405-template reusable pattern catalog, but the component repeatedly scanned category, subtype, KPI, and template arrays while filtering, grouping, counting, and building search metadata.

### Change Implemented

Added route-local computed lookup indexes for category/subtype labels, KPI names, subtype groups, template counts, grouped filtered templates, and cached reusable-pattern search/domain metadata. This preserves the same catalog UX, preview, filters, search behavior, Use Template drawer handoff, APIs, schema, seeds, and governance workflows while reducing repeated catalog scans.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 14 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.77 kB.

### Next Good Iteration

- Add focused presentation/capture visual coverage for finance-review cue placement in dense supply-chain timelines.
- Add Timeline component-level coverage for quick-create query-param drawer opening and return refresh behavior.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.

## 2026-05-09 - Value Entry Launch Continuity Cue

### Improvement Area

Contributor Workflow

### Problem Found

The shared Value Entry Drawer preserved Program, Initiative, date, template, and route context across Timeline, Program Detail, Initiative Catalog, and Value Library launches, but the `Current capture context` card still used generic copy. Contributors could miss that they would remain in the originating workflow after save.

### Change Implemented

Updated the drawer's `Current capture context` card to name the launch surface when provided and state that save keeps the contributor in that workflow with Program / Initiative context intact. Added focused coverage for the shared drawer plus Program Detail, Initiative Catalog, and Value Library launch paths. No route, API, schema, seed, suggestion, template snapshot, contribution/evidence, or governance behavior changed.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `apps/web/src/app/programs/program-detail.component.spec.ts`
- `apps/web/src/app/initiatives/initiatives.component.spec.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts --include src/app/programs/program-detail.component.spec.ts --include src/app/initiatives/initiatives.component.spec.ts --include src/app/library/value-library.component.spec.ts` - passed, 4 files / 104 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.77 kB.

### Next Good Iteration

- Improve `/library` large-catalog performance with a route-level computed lookup map for categories, subtypes, and reusable pattern metadata.
- Add focused presentation/capture visual coverage for finance-review cue placement in dense supply-chain timelines.
- Add Timeline component-level coverage for quick-create query-param drawer opening and return refresh behavior.

## 2026-05-09 - Presentation Timeline Finance Review Cue

### Improvement Area

Timeline / Executive Readability

### Problem Found

Finance-adjacent material, spares, inventory, and working-capital value moments could appear on the clean executive timeline with the same generic timing/status treatment as normal upcoming value. That made forecast capital release or savings language easier to misread as validated business benefit during a slide review.

### Change Implemented

Added a presentation view-model cue that labels forecast/pending finance-validation value cards as `Finance review` when the marker text combines finance/working-capital language with material, spares, inventory, supplier, MRB/BFE, or procurement context. The reusable presentation card now renders custom status labels only when they differ from the default status wording, preserving existing status/tone behavior. No route, API, schema, seed, suggestion-engine, drawer, contribution/evidence, or governance behavior changed.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation-value-card.component.ts`
- `apps/web/src/app/presentation/presentation-value-card.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/presentation-value-card.component.spec.ts` - passed, 2 files / 32 tests.
- `npm run build` - passed; types, API, and web built successfully. Web initial bundle is 562.77 kB.

### Next Good Iteration

- Add cross-surface drawer route-return coverage for Timeline, Program Detail, and Initiative Catalog value-capture openings.
- Improve `/library` large-catalog performance with a route-level computed lookup map for categories, subtypes, and reusable pattern metadata.
- Add focused presentation/capture visual coverage for finance-review cue placement in dense supply-chain timelines.

## 2026-05-09 - Value Library Preview Fit Summary

### Improvement Area

Value Item Storytelling / Contributor Workflow

### Problem Found

The Value Library preview panel already showed outcome language, fit tags, evidence expectations, and KPI mapping detail, but a contributor still had to scan several sections to answer the executive reuse question: what outcome does this pattern support, which KPI / Metric does it fit, and what proof posture should it carry?

### Change Implemented

Added a compact briefing-fit strip to the selected reusable-pattern preview with `Outcome focus`, `KPI / Metric fit`, and `Proof posture`. The values come from existing operational mappings, KPI / Metric suggestions, and evidence-posture helpers, including keyword-sensitive metric selection so a material shortage pattern can surface Shortage Advance Warning Days. Added focused component coverage that selects a Supply Chain pattern and verifies the preview surfaces Schedule Adherence, Shortage Advance Warning Days, and Forecast evidence before the existing `Use this pattern` handoff. No route, API, schema, seed, source-template snapshot, drawer handoff, contribution/evidence, or governance behavior changed.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 13 tests.
- `npm run build` - passed; web initial bundle is 562.77 kB.

### Next Good Iteration

- Add cross-surface drawer route-return coverage for Timeline, Program Detail, and Initiative Catalog value-capture openings.
- Add a presentation-safe empty or watch state for finance-validation-pending material/spares programs without changing suggestion logic.
- Improve `/library` large-catalog performance with a route-level computed lookup map for categories, subtypes, and reusable pattern metadata.

## 2026-05-09 - Forecast Spares Finance Caveat

### Improvement Area

Suggestion Engine / Value Item Storytelling

### Problem Found

The rules-first suggestion engine already translated spare-parts availability and service-parts stockout language into operational recovery stories, and working-capital language had a finance-validation posture. But rough inputs that combined spares availability with forecast savings, carrying cost, or capital-release language could still produce a clean operational spares outcome without explicitly saying the financial impact remained forecast until Finance validated it.

### Change Implemented

Added a shared finance-review caveat trigger for supply-chain spares, service spares, and generic inventory/spares suggestions. When the rough input mentions forecast savings, carrying cost, capital release, working capital, finance review, or similar financial-impact language, the suggested outcome keeps the operational spares title and KPI / Metric context while adding that financial impact stays forecast until Finance validates actual release or savings. Added focused web suggestion coverage for both supply-chain and service-support spares drafts. No API, schema, route, seed, Value Library, contributor drawer, contribution/evidence, or governance behavior changed.

### Files Changed

- `packages/types/src/value-suggestions.ts`
- `packages/types/dist/value-suggestions.js`
- `apps/web/src/app/core/value-suggestions.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/05_TAXONOMY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/types run build` - passed.
- `npm --workspace @value-trak/web run test -- --include src/app/core/value-suggestions.spec.ts` - passed, 1 file / 94 tests.
- `npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand` - passed, 1 suite / 8 tests.
- `npm run build` - passed; web initial bundle remains 560.87 kB.
- `npm test` - passed, 11 suites / 117 tests.

### Next Good Iteration

- Improve the Value Library preview panel's compact KPI compatibility summary without changing drawer handoff or template snapshot behavior.
- Add cross-surface drawer route-return coverage for Timeline, Program Detail, and Initiative Catalog value-capture openings.
- Add a presentation-safe empty or watch state for finance-validation-pending material/spares programs without changing suggestion logic.

## 2026-05-09 — Value Pattern Handoff Proof Cues

### Improvement Area

Contributor Workflow / Value Item Storytelling

### Problem Found

The Value Library `Use this pattern` flow correctly prefilled the shared Value Entry Drawer, including KPI / Metric tags and optional manufacturing source hints, but the selected `Starting language` card only showed the template title and business-value statement. Contributors had to look elsewhere in the drawer to confirm the source-owned KPI / Metric and likely proof source before saving the Value Item.

### Change Implemented

Added compact proof cues to the selected reusable-pattern card in the shared Value Entry Drawer. A selected pattern now shows its primary KPI / Metric and optional proof source hint beside the starting business-value language, using existing template/KPI/source-hint logic and existing chip styling. Added a Value Library integration test that applies a pattern and verifies the drawer handoff keeps the KPI / Metric and ERP proof hint visible. No route, API, schema, seed, source-template snapshot, contribution/evidence, or governance behavior changed.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 13 tests.
- `npm run build` - passed; web initial bundle is 560.87 kB and no component CSS budget warning remains after trimming the cue styling.

### Next Good Iteration

- Add cross-surface drawer route-return coverage for Timeline, Program Detail, and Initiative Catalog value-capture openings, focused on preserving route context after save/cancel.
- Add one rules-first suggestion edge case for finance-validation caveats on forecast working-capital or spares-availability claims.
- Improve the Value Library preview panel's compact KPI compatibility summary without changing the drawer handoff or template snapshot behavior.

## 2026-05-09 — Certification Readiness Suggestion Rule

### Improvement Area

Suggestion Engine / Timeline

### Problem Found

The existing aerospace suggestion and presentation-copy rules covered supplier risk, production completion blockers, MRB/BFE, AOG/MRO, machine downtime, and engineering response, but rough contributor phrases about certification packages, FAA conformity, certificate of conformity, AS9100, and airworthiness release fell back to generic completion or visibility language.

### Change Implemented

Added a deterministic certification/conformity readiness pattern that translates those inputs into `Certification readiness surfaced before release risk`, maps them to Production Completion and Delivery Readiness / Inspection and Acceptance Readiness, and carries Final Acceptance Cycle Time as source-owned KPI / Metric context. Presentation timeline copy now compresses matching technical artifact language into the same slide-safe value wording.

### Files Changed

- `packages/types/src/value-suggestions.ts`
- `packages/types/dist/value-suggestions.js`
- `packages/types/dist/value-suggestions.d.ts`
- `apps/web/src/app/core/value-suggestions.spec.ts`
- `apps/web/src/app/presentation/presentation-copy.ts`
- `apps/web/src/app/presentation/presentation-copy.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/05_TAXONOMY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/types run build` — passed.
- `npm --workspace @value-trak/web run test -- --include src/app/core/value-suggestions.spec.ts --include src/app/presentation/presentation-copy.spec.ts` — passed, 2 files / 99 tests. First run before rebuilding `@value-trak/types` failed because the web workspace was still using the previous generated `dist` package; rerun passed after rebuilding types.
- `npm --workspace @value-trak/api run test -- value-suggestions.spec.ts --runInBand` — passed, 1 suite / 8 tests.
- `npm run build` — passed; web initial bundle remains 560.40 kB.

### Next Good Iteration

- Add a small route-level visual or component guard that verifies certification/conformity value copy appears cleanly in the Value Entry Drawer suggestion panel.
- Review the Managed Value Library for a certification/conformity reusable pattern if the taxonomy pack lacks one.
- Improve one presentation/capture empty state for certification or release-readiness programs without adding new data fields.

## 2026-05-09 — Certification Readiness Value Library Pattern

### Improvement Area

Value Item Storytelling / Seed Data

### Problem Found

Certification and conformity language existed in the deterministic suggestion rule, but the reusable Value Library still had only generic inspection/acceptance starters. Contributors searching the library for FAA, AS9100, conformity, or airworthiness release language would not reliably find the same executive-ready release-readiness story.

### Change Implemented

Refined one generic Inspection and Acceptance Readiness seed template into `Certification readiness surfaced before release risk` while preserving the 405-template catalog count and stable category/subtype structure. The template now carries Compliance/Risk scan metadata, Completion / Final Acceptance Cycle Time context, and certification/conformity search aliases for API and `/library` searches.

### Files Changed

- `apps/api/src/data/taxonomy-pack.ts`
- `apps/api/src/data/taxonomy-pack.spec.ts`
- `apps/api/src/repositories/in-memory-value-trak.repository.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/05_TAXONOMY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/api run test -- taxonomy-pack.spec.ts in-memory-value-trak.repository.spec.ts --runInBand` - passed, 2 suites / 37 tests. First run failed because the generated keyword aliases were truncated and Final Acceptance Cycle Time was not prioritized; metadata generation was corrected and the rerun passed.
- `npm run build` - passed; web initial bundle remains 560.40 kB.

### Next Good Iteration

- Add a Value Entry Drawer component guard showing that applying the certification pattern keeps title, business value, KPI / Metric, and optional value-story link language clean.
- Improve one presentation/capture empty state for release-readiness programs without adding fields or new routes.
- Add a non-certification Value Library pattern for manufacturing engineering or supplier commitment recovery if a search gap is found.

## 2026-05-09 - Supplier Commitment Recovery Library Pattern

### Improvement Area

Value Item Storytelling / Seed Data

### Problem Found

The rules-first suggestion engine could produce `Faster shortage recovery from supplier commitment gaps`, but the Managed Value Library still exposed the matching supplier story as generic vendor-commitment visibility. Contributors searching reusable patterns by purchase order, ASN, or Supplier Portal language would not reliably see the sharper business-value recovery story.

### Change Implemented

Added a focused default-title/outcome mapping for the existing Supplier Visibility vendor-commitment seed row so it opens as `Faster shortage recovery from supplier commitment gaps` while preserving the 405-template catalog count and stable source-template row. The pattern now carries late-purchase-order recovery copy, risk/revenue scan metadata, supplier commitment / purchase order / ASN / Supplier Portal search aliases, and Past-Due PO Lines, PO Confirmation Cycle Time, ASN Accuracy, and Supplier Slip Warning Days as source-owned KPI / Metric context.

### Files Changed

- `apps/api/src/data/taxonomy-pack.ts`
- `apps/api/src/data/taxonomy-pack.spec.ts`
- `apps/api/src/repositories/in-memory-value-trak.repository.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/05_TAXONOMY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/api run test -- taxonomy-pack.spec.ts in-memory-value-trak.repository.spec.ts --runInBand` - first run failed because Supplier Portal phrase search and risk metadata were not tight enough; corrected the alias ordering and risk tagging.
- `npm --workspace @value-trak/api run test -- taxonomy-pack.spec.ts in-memory-value-trak.repository.spec.ts --runInBand` - passed, 2 suites / 39 tests.
- `npm run build` - passed; web initial bundle remains 560.40 kB.
- `npm test` - passed, 11 suites / 115 tests.

### Next Good Iteration

- Add a Value Entry Drawer component guard showing that applying the supplier-commitment recovery pattern keeps title, business value, KPI / Metric, and optional source hint language clean.
- Improve one presentation/capture empty state for material-readiness or supplier-risk timelines without adding fields or route changes.
- Add a distinct manufacturing-engineering library pattern for routing/work-instruction readiness if a reusable catalog search gap is found.

## 2026-05-09 - Presentation Timeline Metric Row Cue

### Improvement Area

Timeline / Executive Readability

### Problem Found

The presentation timeline selected rows by outcome/KPI relevance and each value card carried score or KPI context, but the row label itself stopped at Program, Initiative, and business outcome. In a boardroom screenshot, leaders could miss which source-owned KPI / Metric made a row briefing-ready.

### Change Implemented

Added a compact `Metric: <source-owned KPI / Metric>` cue beside each selected presentation/capture timeline row when the visible Value Items provide KPI / Metric tags. The cue is derived from the prioritized slide value cards, remains static inside the artifact, and preserves the clean slide surface without adding controls, fake KPI deltas, or backend fields.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.ts`
- `apps/web/src/app/presentation/presentation.component.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/executive-timeline-briefing-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `apps/web/src/styles.css`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/executive-timeline-briefing-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 3 files / 35 tests.
- `npm run build` - passed; web initial bundle is 560.72 kB.
- `npm run test:visual -- tests/visual/presentation-timeline.visual.spec.ts` - passed, 8/8; command rebuild also passed.

### Next Good Iteration

- Add a cross-route drawer guard showing that Timeline, Program Detail, Initiative Catalog, and Value Library template handoffs preserve Program / Initiative / KPI / Metric context.
- Improve one presentation/capture empty state for material-readiness or supplier-risk timelines without adding fields or route changes.
- Add a distinct manufacturing-engineering library pattern for routing/work-instruction readiness if a reusable catalog search gap is found.

## 2026-05-09 - Save-and-Add-Another Context Confirmation

### Improvement Area

Contributor Workflow

### Problem Found

`Save and Add Another` preserved initiative/date/template/category context internally, but the visible confirmation only showed the saved title, attachment, and readiness label. The separate `Ready for another proof point` text was hidden when save feedback was present, so contributors could not see which context carried forward during high-volume capture.

### Change Implemented

Added optional continuation detail to the shared save-feedback view model and rendered it in the drawer confirmation. Save-and-add-another now says `Ready for another proof point. Next draft keeps ... context`, using the current Initiative or Program, capture date, selected template or category, and primary KPI / Metric when available. The persistence model, API contract, standard Save close behavior, advanced fields, and source-template handoff remain unchanged.

### Files Changed

- `apps/web/src/app/timeline/value-entry-drawer.component.ts`
- `apps/web/src/app/timeline/value-entry-drawer-view-model.ts`
- `apps/web/src/app/timeline/value-entry-drawer.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/value-entry-drawer.component.spec.ts --include src/app/timeline/value-entry-drawer-view-model.spec.ts` - passed, 2 files / 30 tests.
- `npm run build` - passed; web initial bundle remains 560.72 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Improve one presentation/capture empty state for material-readiness or supplier-risk timelines without changing routes, schema, or data contracts.
- Add a distinct manufacturing-engineering reusable pattern for routing or work-instruction readiness if the library search gap is still present.

## 2026-05-09 - Supply Chain Slide Empty State

### Improvement Area

Timeline / Executive Readability

### Problem Found

Presentation timeline empty states were slide-safe, but the Supply Chain / material-readiness preset still used generic `Programs match, but no value moments are in scope` copy when matching programs had no visible value cards. In a boardroom screenshot, that did not tell leaders or contributors whether the missing story was supplier risk, material readiness, inventory, spares, or KPI / Metric linkage.

### Change Implemented

Added a preset-specific empty state for Supply Chain presentation/capture timeline slides when matching programs have no value moments in the selected horizon. The slide now says `No material-readiness value moments in scope`, names supplier-risk, shortage, inventory, and spares proof points, and points the next action to widening the horizon or adding a Program > Initiative > Value Item with a source-owned KPI / Metric. Generic no-program, filtered-status, and compressed-out states remain preserved.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 2 files / 35 tests.
- `npm run build` - passed; web initial bundle remains 560.72 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Add a distinct manufacturing-engineering reusable pattern for routing or work-instruction readiness if the library search gap is still present.
- Add similar preset-specific empty states for Engineering or Customer Support presentation slides only if current screenshots prove the generic copy is still ambiguous.

## 2026-05-09 - Work Instruction Readiness Library Pattern

### Improvement Area

Value Item Storytelling / Seed Data

### Problem Found

The rules-first suggestion engine and Engineering presentation preset already understood work-instruction readiness, but the Managed Value Library still exposed the matching reusable starter as generic `quality and usability` copy. Contributors searching by operator instruction, traveler, PLM/MES, revision aging, or standard work did not get the same crisp executive-ready build-execution story.

### Change Implemented

Refined the existing Work Instruction Quality seed row so it opens as `Clearer work instructions for build execution` while preserving the 405-template catalog count and stable source-template workflow. The pattern now carries operator-instruction outcome copy, Instruction Quality / Routing Quality scan tags, PLM/MES/traveler/revision-aging search aliases, and Work Instruction Accuracy / Usability, Standard Work Adoption Rate, and Routing Accuracy as source-owned KPI / Metric context.

### Files Changed

- `apps/api/src/data/taxonomy-pack.ts`
- `apps/api/src/data/taxonomy-pack.spec.ts`
- `apps/api/src/repositories/in-memory-value-trak.repository.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/05_TAXONOMY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/api run test -- taxonomy-pack.spec.ts in-memory-value-trak.repository.spec.ts --runInBand` - passed, 2 suites / 41 tests.
- `npm run build` - passed; web initial bundle remains 560.72 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Improve one Engineering or Customer Support presentation/capture empty state only if current screenshots show the generic empty copy is ambiguous.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.

## 2026-05-09 - Engineering Slide Empty State

### Improvement Area

Timeline / Executive Readability

### Problem Found

Presentation timeline empty states were slide-safe, but the Engineering preset still used generic `Programs match, but no value moments are in scope` copy when matching engineering programs had no visible value cards. In a boardroom screenshot, that did not tell leaders or contributors whether the missing story was engineering response, routing/work-instruction readiness, PLM-to-MES flow, disposition proof, or KPI / Metric linkage.

### Change Implemented

Added a preset-specific empty state for Engineering presentation/capture timeline slides when matching programs have no value moments in the selected horizon. The slide now says `No engineering-readiness value moments in scope`, names engineering response, routing, work-instruction, PLM-to-MES, and disposition proof points, and points the next action to widening the horizon or adding a Program > Initiative > Value Item with a source-owned KPI / Metric. Generic no-program, filtered-status, compressed-out, and Supply Chain material-readiness states remain preserved.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 2 files / 37 tests.
- `npm run build` - passed; web initial bundle remains 560.72 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Improve Customer Support presentation/capture empty state only if current screenshots show generic copy is still ambiguous.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.

## 2026-05-09 - Customer Support Slide Empty State

### Improvement Area

Timeline / Executive Readability

### Problem Found

Presentation timeline empty states were slide-safe, but the Customer Support preset still used generic `Programs match, but no value moments are in scope` copy when matching service, MRO, or AOG programs had no visible value cards. In a boardroom screenshot, that did not tell leaders or contributors whether the missing story was AOG recovery, MRO support, field response, spares recovery, return-to-service proof, or KPI / Metric linkage.

### Change Implemented

Added a preset-specific empty state for Customer Support presentation/capture timeline slides when matching programs have no value moments in the selected horizon. The slide now says `No service-readiness value moments in scope`, names AOG, MRO, field-response, spares recovery, and return-to-service proof points, and points the next action to widening the horizon or adding a Program > Initiative > Value Item with a source-owned KPI / Metric. Generic no-program, filtered-status, compressed-out, Supply Chain material-readiness, and Engineering engineering-readiness states remain preserved.

### Files Changed

- `apps/web/src/app/presentation/presentation-timeline-view-model.ts`
- `apps/web/src/app/presentation/presentation-timeline-view-model.spec.ts`
- `apps/web/src/app/presentation/presentation.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/presentation/presentation-timeline-view-model.spec.ts --include src/app/presentation/presentation.component.spec.ts` - passed, 2 files / 39 tests.
- `npm run build` - passed; web initial bundle remains 560.72 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.
- Add focused Value Items inventory coverage for service/AOG proof-point search and empty-query Program hierarchy preservation.

## 2026-05-09 - Value Items Source-Proof Search

### Improvement Area

Value Item Storytelling / Executive Readability

### Problem Found

The Value Items inventory was grouped by Program and card copy was executive-readable, but route search did not deeply index source-proof fields such as evidence source system, source label, operating unit, customer segment, next proof step, or contribution interpretation. A service/AOG proof point backed by `AOG Support Desk` evidence could be missed unless the visible card text happened to repeat that source language.

### Change Implemented

Expanded `/value-stories` and `/library/value-items` search documents to include source template title, KPI / Metric cue, category/subtype labels, contribution claim summary/hypothesis/leadership interpretation, evidence signal name/summary, source system, source label, operating unit, customer segment, and next proof step. Updated the Value Items search placeholder and no-match guidance so source-proof terms such as `AOG Support Desk`, `return-to-service`, `Supplier Portal`, and `MRB` are discoverable while empty-query results stay grouped by Program.

### Files Changed

- `apps/web/src/app/library/value-library.component.ts`
- `apps/web/src/app/library/value-library.component.spec.ts`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/library/value-library.component.spec.ts` - passed, 1 file / 13 tests.
- `npm run build` - passed; web initial bundle remains 560.72 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.
- Add one rules-first suggestion edge case for finance-validation caveats on forecast working-capital or spares-availability claims.

## 2026-05-09 - Timeline Summary Value Cues

### Improvement Area

Timeline / Executive Readability

### Problem Found

The working `/timeline` selected-story panel and marker popover now showed the full hierarchy, but the adjacent `Recent wins` and `Upcoming value` summary cards still leaned on Impact Index, date, and category. That made the quick side-panel scan less useful in executive review because leaders could not see the source-owned KPI / Metric or owning Program / Initiative without opening each marker.

### Change Implemented

Added a reusable timeline summary cue helper that formats `KPI / Metric` plus `Program / Initiative` context with explicit missing-link fallbacks. The `/timeline` right-side `Recent wins` and `Upcoming value` cards now render that cue, recent cards keep Actual / observed timing, and long hierarchy labels wrap safely inside the existing card style. No route, API, schema, seed data, presentation/capture artifact, drawer workflow, contribution/evidence behavior, or governance capability changed.

### Files Changed

- `apps/web/src/app/timeline/timeline.component.ts`
- `apps/web/src/app/timeline/timeline-render-model.ts`
- `apps/web/src/app/timeline/timeline-render-model.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/timeline-render-model.spec.ts` - passed, 1 file / 11 tests.
- `npm run build` - passed; web initial bundle is 560.87 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.
- Add one rules-first suggestion edge case for finance-validation caveats on forecast working-capital or spares-availability claims.

## 2026-05-09 - Timeline Marker Hierarchy Readout

### Improvement Area

Timeline / Executive Readability

### Problem Found

The working `/timeline` cards already showed Program grouping and compact KPI / Metric cues, but the selected-story panel and marker popover did not clearly repeat the full `Portfolio > Program > Initiative > Value Item > KPI / Metric` path. In a live executive review, a clicked proof point could read like an isolated marker rather than a value item anchored in the portfolio hierarchy.

### Change Implemented

Added a timeline hierarchy helper that builds an executive-readable marker path down to the source-owned KPI / Metric, including `KPI / Metric link needed` when the proof point lacks a metric. Rendered that path in the selected-story panel and marker drilldown, added a KPI / Metric row to both second-read surfaces, and added wrap-safe styling for long aerospace program/initiative/value names. No route, API, schema, seed data, presentation/capture artifact, drawer workflow, contribution/evidence behavior, or governance capability changed.

### Files Changed

- `apps/web/src/app/timeline/timeline.component.ts`
- `apps/web/src/app/timeline/timeline-render-model.ts`
- `apps/web/src/app/timeline/timeline-render-model.spec.ts`
- `apps/web/src/styles.css`
- `docs/NOTES.md`
- `docs/CURRENT_STATE.md`
- `docs/06_UX_AND_WIREFRAMES.md`
- `docs/SCREEN_AND_ROUTE_INVENTORY.md`
- `docs/ITERATIVE_IMPROVEMENT_LOG.md`

### Validation

- `npm --workspace @value-trak/web run test -- --include src/app/timeline/timeline-render-model.spec.ts` - passed, 1 file / 9 tests.
- `npm run build` - passed; web initial bundle is 560.83 kB.

### Next Good Iteration

- Add cross-surface drawer handoff coverage for Timeline, Program Detail, Initiative Catalog, and Value Library focused on template, route-return, accepted/skipped outcome link, and evidence/source hint state.
- Add a Value Library component guard showing that applying the work-instruction pattern keeps title, business value, KPI / Metric, and optional source hint language clean.
- Add one rules-first suggestion edge case for finance-validation caveats on forecast working-capital or spares-availability claims.
