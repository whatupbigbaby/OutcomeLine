# OutcomeLine Simplification Roadmap

Created: 2026-05-08

## Purpose

This document is the simplification baseline for future OutcomeLine UI work. It does not delete data, remove API fields, change routes, or alter implementation. It maps the current app to one executive-readable hierarchy:

Portfolio > Program > Initiative > Value Item > KPI / Metric

OutcomeLine is not a generic project tracker, issue tracker, PMO status board, KPI baseline dashboard, admin console, or ROI calculator. It is a roadmap plus business value storytelling app for briefing aerospace manufacturing executives on recent and upcoming incremental value gains.

Future simplification work should preserve business data and proof mechanics backstage while making every first read answer: what value landed, what value is coming, where it sits in the portfolio, how confident we are, and what leadership should do next.

## Canonical Executive Hierarchy

| Level        | Executive meaning                                                                                        | Default surface language                                                             | Boundary                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Portfolio    | The scoped executive review view across programs. It may be all programs or a saved/preset review slice. | Portfolio view, review scope, operating review horizon, recent and upcoming value.   | Portfolio is a briefing scope, not a new project hierarchy or financial rollup model.                                         |
| Program      | The executive value-story container and primary ownership row.                                           | Program, value thesis, executive status, needs-decision cue, next proof question.    | Programs should not collapse into generic initiative filters or PMO comparison tables.                                        |
| Initiative   | The roadmap workstream under a program.                                                                  | Initiative, workstream, roadmap timing, business outcome, next value proof.          | Initiative status is context; it is not the main story.                                                                       |
| Value Item   | The dated incremental business value proof point attached to an initiative.                              | Value Item, proof point, value moment, business outcome, Delivered, Upcoming, Watch. | A Value Item is not a technical milestone or task.                                                                            |
| KPI / Metric | An externally owned operational measure or signal that the roadmap may influence.                        | Operational metric, KPI compatibility, source-backed signal, outcome/indicator.      | OutcomeLine must not claim KPI ownership, invented baselines, fake deltas, ROI precision, or direct causation without evidence. |

Short display rule: every executive screen should be readable as "Portfolio scope contains Programs; Programs contain Initiatives; Initiatives land Value Items; Value Items may support KPI / Metric signals."

## Concept Priority

### Primary Concepts

These belong on first-read executive surfaces when they directly support the briefing:

- Portfolio scope, review horizon, and recent/upcoming timing.
- Program name, value thesis, executive status, needs-decision cue, and next leadership action.
- Initiative name, business outcome, roadmap timing, and owning program.
- Value Item title, business outcome, target/actual timing, executive status, and next proof step.
- KPI / Metric name only as an externally owned operational signal, with source, unit, confidence, or caveat when shown.
- Simple visible status vocabulary: `On track`, `Watch`, `Needs decision`, `Delivered`, `Upcoming`, and `Missing value link`.
- Detailed trust, evidence, claim, finance, and readiness labels may remain backstage for contributor, validation, governance, and admin workflows, but should not be the default executive-facing label.
- One concise executive brief or "so what" statement.

### Secondary Concepts

These may appear below the first read, inside compact supporting lanes, or behind a light disclosure:

- Business area, value category, subtype, manufacturing value-chain bucket, and domain lenses.
- Impact Index / Needle Mover score, confidence level, owner, sponsor, cadence, and saved review scope.
- Program comparison, timeline snapshot, recent-vs-upcoming buckets, and copy-ready brief actions.
- Forecast/actual benefit trend summaries when they explain current value movement.
- Capped chips or badges that add business context without repeating the same readiness idea.

### Hidden Or Backstage Concepts

These should not appear on default executive first reads unless the route is explicitly a governance/audit workbench:

- ContributionClaim field mechanics, attribution enums, realization-status internals, additive-safety flags, and claim IDs.
- EvidenceSignal taxonomy, source plumbing, source metadata grids, evidence IDs, signal role mixes, and full evidence ledgers.
- RepairAction records, review notes, audit events, owner assignment controls, resolve/reopen controls, and repair queues.
- Outcome Mapping internals, coverage matrices, mapping rules, template defaults, rule health, and unmapped-outcome mechanics.
- KPI mapping administration, KPI baseline/current/target editing, fake KPI deltas, source-of-record ownership, and BI-style scorecards.
- Dense filters for taxonomy, source system, grouping, sorting, density, proof counts, impact thresholds, and admin fields.
- Generic project status fields when they do not explain business value timing or proof.

### Drawer-Only Or Detail-Only Concepts

These may remain available for contributors and analysts, but should be drawer-only, tab-only, or lower-page detail:

- Program, Initiative, and Value Item create/edit forms.
- Value Entry Drawer outcome suggestions, KPI compatibility tags, source hints, evidence capture, and advanced metadata.
- Initiative workbench Briefing support and Edit details tabs.
- Program workbench contributor coverage, scoped filters, review controls, evidence ledger detail, and creation shortcuts.
- Benefit story source system detail, financial validation detail, decision rationale, and trend proof trail.
- Briefing Readiness backstage support: saved records, generated guidance, source support, coverage detail, and value-language rules.
- Global search edit forms and relationship management.

### Removed From Main Surfaces

Do not add these to executive surfaces:

- Generic task queues, Kanban boards, issue lists, dependency schedulers, admin tables, and PMO status grids.
- Unvalidated financial totals, additive benefit math, ROI precision, KPI deltas, or performance baselines owned by OutcomeLine.
- Wall-of-filter headers, large chip clouds, repeated rollup strips, duplicate readiness queues, and broad disabled admin placeholders.
- Export-builder, sharing-permission, or scheduled-delivery controls unless a future roadmap explicitly scopes them.

## Route Simplification Map

| Route / screen                                               | One-sentence executive answer                                                                                                                                | Hierarchy map                                                                                                                                                                                                                          | Complexity to demote                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/timeline`                                                  | What value has landed or is coming next across the portfolio, by Program and Initiative, and what is not yet safe to brief?                                  | Portfolio scope controls the window; Program lanes own the story; Initiative rows show workstreams; Value Items are dated proof markers/cards; KPI / Metric signals appear only as trust-safe support.                                 | Only Program scope, time horizon, recent/upcoming timing, and Presentation stay in the default toolbar; story mode, business area, Impact Index, time scale, exact dates, copy/reset, saved cadence, edit mode, and evidence/source/finance mechanics stay backstage. |
| `/presentation/timeline`                                     | Which recent delivered value and near-term upcoming value fit on one board-ready timeline slide?                                                             | Portfolio preset selects scope; Program sections are primary; Initiative rows are nested; Value Item cards carry timing and value; KPI / Metric appears only through caveats or concise source-backed labels.                          | Default route is artifact-only. Optional `?configure=true` keeps generator controls, value-status checkboxes, row/card caps, density tuning, export controls, and filter detail outside the slide canvas and behind More filters.                                     |
| `/capture/timeline`                                          | What clean timeline artifact can be captured without working-route controls?                                                                                 | Same as `/presentation/timeline`, with the artifact as the only main surface.                                                                                                                                                          | All controls, drawers, links, edit affordances, hover-only detail, and dense filter state are hidden from the artifact.                                                                                                                                               |
| `/dashboard`, `/dashboard/executive`, `/executive-scorecard` | What incremental business value is this portfolio delivering recently and what value is coming next?                                                         | Portfolio is the page identity; recent and upcoming Value Items show the value timing; Programs appear only where leadership attention is needed; KPI / Metric summaries are tied to Value Items.                                      | All-program galleries, scorecard strips, readiness mechanics, filters, evidence counts, governance indicators, queues, and outcome rollups sit behind `Briefing support: source proof and value links`.                                                               |
| `/presentation/dashboard`                                    | What one-slide scorecard should leadership see without dashboard controls?                                                                                   | Portfolio value headline first; recent/upcoming Value Items, Programs needing attention, and source-owned KPI / Metric movement summary follow with caveats.                                                                            | Filters, links, buttons, review queues, contribution rollups, timeline drilldowns, readiness strips, and editable mechanics are removed from the artifact.                                                                                                            |
| `/capture/dashboard`                                         | What screenshot-safe scorecard artifact captures the current executive value posture?                                                                        | Same as `/presentation/dashboard`, with capture context allowed only if it improves readability.                                                                                                                                       | Utility chrome, filters, drawers, clickable controls, readiness strips, and lower working-route queues stay hidden.                                                                                                                                                   |
| `/benefits`                                                  | Which operational outcomes are moving, which roadmap Value Items support that movement, what is coming next, and where does leadership need attention?       | Portfolio outcome view rolls up Programs; Programs and Initiatives identify investment context; recent/upcoming Value Items support each operational benefit story; KPI / Metric cues stay source-owned and caveated.                    | Metric trend detail, source systems, needs-decision queues, headline impact groups, readiness lanes, source proof packages, financial validation detail, and drawer content stay secondary.                                                                            |
| `/presentation/benefits`                                     | What one-page executive benefit board is safe for leadership review?                                                                                         | Portfolio benefit summary leads; Program drivers and Value Items are sampled; KPI / Metric signals are caveated and source-owned.                                                                                                      | Navigation, governance actions, drawers, controls, dense lanes, and raw evidence/source mechanics are hidden.                                                                                                                                                         |
| `/capture/benefits`                                          | What fuller but still screenshot-safe benefit summary can be captured?                                                                                       | Same as `/benefits`, but without working controls.                                                                                                                                                                                     | Utility chrome, local nav, trend CTA controls, drawers, and interactions stay out of capture.                                                                                                                                                                         |
| `/benefits/trends`                                           | What outcomes are improving over time, and which recent or upcoming Value Items are influencing each KPI / Metric?                                           | Portfolio trend scope rolls into Program groups; Initiative links and Value Item markers connect movement to roadmap increments; KPI / Metric series stay source-owned and actual/forecast-labeled.                                    | Category/measure coverage, advanced status filters, source/proof support, operating-review reasons, proof-trail wording, and live marker drillbacks are collapsed as `Source proof and validation support` or working-route links.                                    |
| `/presentation/benefits/trends`                              | Which KPI / Metric movements and Value Item markers belong in a clean trend artifact?                                                                        | Portfolio trend summary plus Program-grouped KPI / Metric cards and recent/upcoming Value Item markers; actual / observed and forecast paths stay separate.                                                                            | Controls, live links, detail drawers, source/proof support, and dense proof mechanics are hidden.                                                                                                                                                                     |
| `/capture/benefits/trends`                                   | What trend movement can be captured without interactive review controls?                                                                                     | Same as `/presentation/benefits/trends`, with capture-safe context.                                                                                                                                                                    | Working controls, live marker links, source/proof support, and utility chrome are hidden.                                                                                                                                                                             |
| `/programs`                                                  | Which Programs are delivering value and where should leadership focus?                                                                                       | Portfolio gallery shows Programs as the primary cards; each card maps to Initiative count, recent/upcoming Value Items, and one source-owned KPI / Metric signal.                                                                      | Program comparison, impacted KPI counts, average score, status/sort/filter controls, chip rows, proof coverage, and large rollup bands stay collapsed or secondary.                                                                                                   |
| `/programs/:programId`                                       | What is this Program delivering, which Initiatives are driving it, what Value Items are recent/upcoming, and which KPI / Metric is moving?                   | Program is the page identity; Initiatives are workstreams; recent/upcoming Value Items are the proof; KPI / Metric signals support Program impact without implying baseline ownership.                                                 | Contributor coverage, scoped filters, review controls, outcome comparisons, evidence ledger detail, relationship management, and dense proof mechanics belong in the collapsed contributor workbench.                                                                 |
| `/programs/:programId?programBrief=capture`                  | What board-ready Program value thesis can be captured?                                                                                                       | Program summary leads; Initiatives and Value Items are sampled as proof; KPI / Metric caveats remain concise.                                                                                                                          | Working actions, drawers, filters, and deep evidence mechanics are hidden.                                                                                                                                                                                            |
| `/initiatives`                                               | Which Initiatives belong to which Programs, and what value are they expected to deliver?                                                                     | Program grouping is the default surface; Initiative cards show parent Program, one business outcome sentence, recent/upcoming Value Item counts, primary KPI / Metric, and simple status.                                              | Portfolio rollups, quick readiness lenses, advanced filters, alternate grouping, domain lenses, finance confidence, governance context, briefing-support detail, and edit fields stay collapsed, tabbed, or drawer-only.                                              |
| Initiative workbench drawer                                  | What business outcome does this Initiative drive, what Value Items are recent/upcoming, which KPI / Metric is influenced, and what attention is needed next? | Parent Program and Initiative are the drawer identity; Value Items are split into recent/upcoming proof; KPI / Metric appears as the single executive signal; evidence and governance remain supporting tabs.                          | Evidence ledger, claim lifecycle, contribution mechanics, relationship maps, repair queue detail, finance confidence, release/material/engineering lenses, taxonomy chips, governance records, and edit details are backstage.                                        |
| `/library`                                                   | Which reusable value pattern helps a contributor create an executive-readable Value Item?                                                                    | Portfolio and Program context are optional handoff filters; templates create Value Items under Initiatives; KPI / Metric suggestions are compatibility metadata.                                                                       | Taxonomy administration, mapping previews, suggested KPI families, template metadata, and source/admin actions stay in preview/detail, not the catalog first read.                                                                                                    |
| `/value-stories`                                             | What incremental value was or will be delivered, which Program and Initiative owns it, and which KPI / Metric does it influence?                             | Portfolio/Program filter scopes the inventory; Value Items are the cards; each card shows Parent Program, Parent Initiative, date, business value, KPI / Metric, value score, and Recent/Upcoming.                                     | Value-chain buckets, readiness/trust states, evidence summary, contributor notes, taxonomy chips, source detail, and mapping mechanics stay in card disclosure or backstage routes.                                                                                   |
| `/library/value-items`                                       | Compatibility alias for `/value-stories`; it should answer the same Value Item inventory question.                                                           | Same as `/value-stories`; do not introduce a separate hierarchy.                                                                                                                                                                       | Same as `/value-stories`; new docs and navigation should prefer `/value-stories`.                                                                                                                                                                                     |
| `/outcome-mapping`                                           | Which missing value links block executive briefing clarity, and what should a product owner fix before the review?                                           | Portfolio support scope rolls into Programs; issue sections map directly to Program value stories, Initiative Value Item coverage, Value Item KPI / Metric links, date clarity, business-value statements, and leadership decisions. Each issue card should show hierarchy, why it blocks the brief, recommended next action, and a route/drillback action when available. | Contribution claim mechanics, evidence signal mechanics, template rules, repair records, coverage matrices, source support, and audit detail remain preserved in `Briefing readiness support checks`.                                                                 |
| `/kpi-mapping`                                               | Which KPI / Metric outcomes are connected to roadmap value, and what recent or upcoming Value Items support them?                                            | KPI / Metric is the screen subject but remains source-owned; each visible card shows Business area, linked Programs, linked Initiatives, recent/upcoming Value Items, and cautious trend/forecast language.                            | Unlinked KPI records are hidden from the executive surface; family/timing filters, readiness mix, support paths, and mapping gaps are backstage. No deltas, ROI, attribution math, or BI dashboard behavior.                                                          |
| `/review-pack/:id`                                           | What operating-review sequence should brief portfolio value, timing, Program highlights, KPI / Metric movement, trust, and leadership decisions?             | Saved Portfolio scope controls the pack; Program/Initiative/Value Item examples populate the six meeting sections; KPI / Metric signals stay source-owned and tied to Value Items.                                                       | Drillbacks, capture links, Initiative Catalog packet detail, governance readiness, and support records stay secondary/backstage so the page does not become a report-builder hub.                                                                                     |
| `/presentation/review-pack/:id`                              | What clean slide sequence should leadership see for this saved review?                                                                                       | Portfolio review scope leads; Program, Initiative, and Value Item examples are curated per slide; KPI / Metric appears only as source-owned/caveated support.                                                                          | Filters, edit controls, drawers, hover-only affordances, links, buttons, raw evidence/claim mechanics, and report-builder controls are hidden.                                                                                                                        |
| `/settings`                                                  | Which local workspace preferences affect executive review readability?                                                                                       | Backstage support only; it should not create new Portfolio/Program/Initiative/Value Item/KPI concepts.                                                                                                                                 | Broad admin placeholders, KPI management, enterprise configuration, disabled controls, and generic settings sprawl stay off the route.                                                                                                                                |
| `/login`                                                     | What is OutcomeLine and what executive value-story workspace is being opened?                                                                                  | Introduces the product promise; it should name roadmap value over time and evidence without exposing full hierarchy mechanics.                                                                                                         | Avoid extra proof chips, governance language, or generic demo/admin copy that distracts from the value-story promise.                                                                                                                                                 |
| Shell navigation and global search                           | How can a user move directly to the right Portfolio, Program, Initiative, Value Item, KPI / Metric, or support surface?                                      | Primary navigation reinforces Portfolio, Programs, Timeline, Initiatives, Value Items, Metrics, and Presentation; support routes live under Backstage.                                                                                 | Global search editing, relationship management, KPI relationship edits, governance, library templates, metric-trend drillbacks, and generic form fields remain command-drawer/backstage interactions.                                                                 |
| Value Entry Drawer                                           | How can a contributor turn rough work into a business-facing Value Item under the right Initiative and Program?                                              | Program and Initiative context must be prefilled; Value Item business outcome is primary; KPI / Metric suggestions are optional; evidence capture supports trust.                                                                      | Outcome suggestions, contribution claims, attribution, evidence source metadata, finance/source hints, and advanced fields stay progressive and should not slow first-value capture.                                                                                  |

## Implemented Surface Simplifications

- 2026-05-09 Drillback continuity pass: executive route links now preserve lightweight context across Portfolio/Program/Initiative/Value Item/Timeline/KPI surfaces without introducing a new state-management layer. Program Detail links to Timeline and Value Items with selected Program, timing, and focused Value Item context; Value Item cards link back to Program Detail and Initiative context; Timeline markers retain selected Program, Initiative, and Value Item on Program Detail; Metric Trends carries Program/Initiative/Value Item focus into related working routes; Metric Links hands unresolved KPI / Metric context to Briefing Readiness. Existing route compatibility, query params, contributor workflows, and backstage evidence/governance data remain intact.
- 2026-05-09 Global Search hierarchy pass: shell search now groups results by Programs, Initiatives, Value Items, KPI / Metrics, and Backstage support instead of presenting one flat admin-style list. Result copy leads with hierarchy context, business value/why-it-matters language, recent/upcoming timing cues, and source-owned KPI / Metric cues. KPI / Metric results open Metric Links; backstage support results open Briefing Readiness; normal Program/Initiative/Value Item results preserve existing timeline/program/initiative drillbacks and contributor detail. Backstage source proof, validation, contribution/evidence, and value-link fields remain searchable without exposing raw internal terms on normal result cards.
- 2026-05-09 backstage trust support pass: secondary governance/trust disclosures were made more findable and business-readable without moving them back onto executive first-read surfaces. Dashboard support now says `Briefing support: source proof and value links`; Program Detail says `Contributor workbench: source proof and value link support`; Initiative drawer says `Source proof & validation`; Metric Trends says `Source proof and validation support`; Briefing Readiness says `Briefing readiness support checks`; and KPI / Metric mapping says `Briefing support: source proof and value paths`. Saved support records, source proof, value link support, validation support, contributor detail, existing routes, `RepairAction` data, evidence/claim/mapping workflows, and contributor actions remain preserved backstage.
- 2026-05-09 Review Pack operating-review sequence pass: `/review-pack/:id` now leads with six executive meeting steps: Portfolio value summary, Timeline of recent/upcoming value, Program highlights, KPI / Metric movement, Briefing readiness / trust check, and Leadership decisions. Curated examples appear before drillbacks, while existing Timeline/Dashboard/Benefits/Metric Trends/Briefing Readiness/capture links remain secondary. The Initiative Catalog packet and support records are preserved backstage behind a disclosure. `/presentation/review-pack/:id` uses the same sequence as a clean artifact with no links, buttons, forms, app chrome, or raw evidence/claim mechanics on the slide face. No Review Pack data, saved-view behavior, route, API contract, contributor workflow, or governance/evidence/claim capability was deleted.
- 2026-05-09 Value Item proof-point card pass: `/value-stories`, Program Detail Value Item sections, Initiative Brief Value Item lanes, Timeline markers, and presentation/capture timeline cards now treat Value Items as the proof-point heart of the product. The shared executive briefing model exposes hierarchy labels, Delivered/Upcoming timing labels, source-owned KPI / Metric cue labels, compact value-score support, and helpful missing-link flags for business value, KPI / Metric, Program, Initiative, and unclear upcoming dates. Contributor detail disclosures, edit/open paths, raw evidence/claim mechanics, governance data, routes, APIs, seeds, and backstage workflows were preserved.
- 2026-05-08 final simplification audit and release polish: the app was rechecked against `Portfolio > Program > Initiative > Value Item > KPI / Metric` so default surfaces read as an executive roadmap value briefing tool, not a generic project tracker or governance console. Final copy cleanup moved lingering `Benefit Trends` language to `Metric Trends`, changed default evidence-heavy labels to source-proof/value-link language, reframed Initiative support as `Briefing support`, and kept internal contribution/evidence/governance mechanics behind backstage panels, drawers, or secondary routes. Review Pack deck CSS was hardened for screenshot/print safety with fixed rem-based typography, card overflow guards, and responsive deck grids. No business data, API contract, route, seed, contributor workflow, evidence/claim capability, or governance capability was deleted.
- 2026-05-08 status-language simplification pass: default executive surfaces now normalize visible labels to `On track`, `Watch`, `Needs decision`, `Delivered`, `Upcoming`, and `Missing value link` across Portfolio/Program/Initiative/Value Item cards, Timeline markers and presentation cards, Dashboard/Scorecard panels, KPI / Metric movement, Benefits/Trends, Value Lineage/Briefing Readiness, Review Pack, global search, and shared executive primitives. Internal contribution-claim, evidence, finance-confidence, domain-readiness, and repair/governance labels remain available backstage or in advanced contributor/admin sections for compatibility and validation.
- 2026-05-08 Timeline executive hero pass: `/timeline` now opens with the hierarchy sentence `Portfolio > Program > Initiative > Value Item > KPI / Metric`, a one-sentence explanation of the timeline, visible recent/upcoming legend, Program-grouped lanes, Initiative names inside the bars, value-bearing Initiative rows sorted above quiet planning rows, and readable Value Item cards showing title, business value summary, KPI / Metric or value score, and Recent/Upcoming timing. The prior recent/upcoming rollup, decision strip, dense filter wall, story-mode controls, business area/program filters, cadence views, saved meeting actions, edit mode, marker source/finance/evidence mechanics, and contributor create/edit paths were not deleted; they remain collapsed under `Briefing support`, `Leadership attention`, `More options`, `Cadence views and meeting actions`, marker drilldowns, edit mode, and the shared Value Entry Drawer.
- 2026-05-08 Timeline control simplification pass: the default `/timeline` toolbar now exposes only Program scope, Time horizon, Value timing (`All`, `Recent`, `Upcoming`), and a direct `Presentation` link. Business area, advanced focus/story mode, Impact Index, Time Scale, exact date fields, executive review presets, header/summary toggles, reset, and copy-link utility controls moved behind `More options`; cadence saved views and meeting launches remain in the separate `Cadence views and meeting actions` disclosure. No routes, query params, timeline edit mode, saved-view behavior, marker drilldowns, evidence/claim/governance data, or Value Entry Drawer workflows were deleted.
- 2026-05-08 Metric Trends simplification pass: `/benefits/trends` now defaults to `Metric Trends` and answers `What outcomes are improving over time?` The visible surface leads with four portfolio movement cards, Program-grouped KPI / Metric cards, Business area, Program/Initiative links, actual / observed versus forecast chart labels, and recent/upcoming Value Item markers. The former coverage strip, readiness/evidence chips, dense filter row, source-system/trust summary, operating-review readout, proof-marker language, and support drillbacks were not deleted; they moved behind `Backstage trend coverage`, `Refine view`, per-card `Source proof and validation support`, and working-route value-support links. `/presentation/benefits/trends` and `/capture/benefits/trends` keep the same artifact-safe chart/value-marker story without app chrome, controls, or live links.
- 2026-05-08 Initiative Catalog Program grouping pass: `/initiatives` now opens as `Initiatives by Program` instead of a roadmap value command surface. The default card path keeps Initiative name, Parent Program, one business outcome sentence, recent/upcoming Value Item counts, one primary KPI / Metric, and simple status (`On track`, `Watch`, `Needs decision`, `Complete`). The former default command strip, readiness quick filters, leadership-state/time-horizon selects, quality/rework card strip, and next-action card block are not deleted; they are demoted into `Contributor filters and signals`, `More filters`, card `More context`, and the existing Initiative value workbench. Contributor actions remain as secondary `View value brief`, `Add Value Item`, and `Edit` controls.
- 2026-05-08 Initiative Brief drawer pass: selecting an Initiative now opens with a concise Initiative Brief before the contributor workbench. The first read shows Initiative name, Parent Program, business outcome statement, timeline dates, recent/upcoming Value Items, one KPI / Metric influenced, simple status, and a decision/attention note. Briefing-support detail, claim/contribution mechanics, governance follow-up, relationship maps, quality/rework detail, finance confidence, and edit metadata remain available only through advanced detail tabs.
- 2026-05-08 KPI / Metric value movement pass: `/kpi-mapping` now renders only KPI / Metric records with mapped roadmap value on the default executive surface. Cards lead with metric name, Business area, source-system caveat, linked Programs, linked Initiatives, Recent Value Items, Upcoming Value Items, and a cautious trend/forecast label derived from existing dates. Unlinked KPI records are not deleted; they are hidden from the executive card grid with a backstage count and handoff to Briefing Readiness. Readiness mix and contribution support paths remain in `Briefing support: source proof and value paths`; no KPI baselines, KPI deltas, ROI, or attribution math were added.
- 2026-05-09 KPI / Metric trust-safe polish: `/kpi-mapping` now makes the source-system caveat and plain trend/forecast interpretation visible on each mapped KPI / Metric card, adds Program / Initiative context to each recent/upcoming Value Item row, and shows a `Missing value link` handoff to Briefing Readiness when mapped Value Items need source support. Unlinked KPI / Metric records still do not render as executive-ready cards; they appear only in a backstage handoff with count and brief-ready requirements. No baseline/current/target ownership, fake performance delta, ROI, attribution math, API contract, seed data, or governance workflow was added or removed.
- 2026-05-08 Briefing Readiness simplification pass: `/outcome-mapping` keeps the route path and existing outcome-mapping/governance projection but reframes the default screen as `Briefing Readiness`. The first read now surfaces only blockers that affect executive briefing clarity: Programs without clear value stories, Initiatives without Value Items, Value Items without KPI / Metric links, upcoming Value Items missing dates, recent Value Items missing business-value statements, and items needing executive decision. Contribution claim terminology, evidence signal terminology, template rules, repair queues, coverage matrices, saved governance records, and audit mechanics were not deleted; they moved behind `Briefing readiness support checks` with saved support records, source proof, coverage detail, and value-language rules preserved for governance users. Shell and local benefit navigation now label the support route `Briefing Readiness`.
- 2026-05-09 Briefing Readiness action-center polish: `/outcome-mapping` keeps the same six missing-link sections, now with issue cards that show hierarchy context, why the issue blocks the executive brief, recommended next action, and the existing route/drillback action. The upcoming-date section now uses `Upcoming Value Items missing date clarity`, and recent-story gaps use `Recent Value Items missing business value statement`. Backstage saved support records, source proof, coverage detail, value-language rules, generated guidance, evidence/claim, repair, and mapping mechanics remain preserved behind `Briefing readiness support checks`.

## Component Overuse Watchlist

These components are not wrong; they are where future simplification should be most careful.

| Component / area                                                                                | Risk                                                                                                                                                               | Simplification direction                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `timeline/timeline.component.ts`                                                                | Many controls, saved views, edit paths, drilldowns, marker details, and summary panels can compete with the Program > Initiative > Value Item timeline read.       | Keep timeline as hero; keep controls compact; move evidence/source/finance mechanics behind marker details and readiness disclosure.                                                                                                                       |
| `presentation/presentation.component.ts` and `presentation/presentation-timeline-view-model.ts` | Generator controls and dense priority/budget logic can leak into the artifact.                                                                                     | Keep `/presentation/timeline` artifact-only by default; preserve setup/export controls behind `?configure=true`; artifact shows only Program, Initiative, Value Item, timing, and trust labels.                                                            |
| `executive-scorecard/executive-scorecard.component.*`                                           | Scorecard can accumulate ledgers, attention queues, readiness strips, value lanes, program rollups, and secondary proof detail.                                    | First read is one executive brief, up to four metrics, and value timing; queues and rollups move below or into drill-ins.                                                                                                                                  |
| `benefits/benefits.component.ts`                                                                | Benefit Summary can become a report with trend previews, headline impact groups, readiness lanes, attention items, source detail, and financial validation detail. | Lead with benefit movement, four metrics or fewer, strongest Program driver, top attention, and top Benefit Stories; source mechanics stay in disclosure/drawer.                                                                                           |
| `benefits/benefit-trends.component.*`                                                           | Trend controls, coverage strips, chips, proof markers, and source details can read like a BI page.                                                                 | Keep the default as Metric Trends over KPI / Metric, Program, Initiative, and recent/upcoming Value Items; keep coverage, advanced filters, source/proof support, and proof trail mechanics backstage.                                                     |
| `programs/program-gallery.component.ts`                                                         | Program comparison, KPI chips, rollup counts, sort modes, and scores can drift into PMO ranking.                                                                   | Compare Programs by value readiness and near-term proof only; keep financial ranking and dense status-grid behavior out.                                                                                                                                   |
| `programs/program-detail.component.ts`                                                          | Program Detail is large enough to bury the executive thesis under proof mechanics and contributor workflows.                                                       | Keep Program value thesis, primary metrics, timing snapshot, attention item, and next proof question above all filters, ledgers, and edit actions.                                                                                                         |
| `initiatives/initiatives.component.*`                                                           | Initiative Catalog has many domain lenses, readiness scans, chips, filters, finance labels, and governance context panels.                                         | Default to Program-grouped executive cards with recent/upcoming Value Items and one KPI / Metric; selected Initiative opens to an Initiative Brief, with readiness/evidence/governance mechanics in collapsed filters, overflow, and advanced drawer tabs. |
| `outcome-mapping/outcome-mapping.component.*`                                                   | Repair actions, generated guidance, coverage matrix, evidence register, and mapping rules are intentionally complex but can look like the product front door.      | Default to Briefing Readiness over missing Program > Initiative > Value Item > KPI / Metric links; keep saved records, support records, coverage detail, and value-language rules collapsed backstage.                                                     |
| `kpi-mapping/kpi-contribution-map.component.*`                                                  | KPI naming can imply OutcomeLine owns baselines or performance deltas, or show unmapped records as if they were executive-ready.                                     | Keep cards as KPI / Metric value-movement maps over Business area, Programs, Initiatives, and recent/upcoming Value Items; hide unmapped records and place readiness/support detail backstage.                                                             |
| `library/value-library.component.ts`                                                            | Catalog, story inventory, filters, tags, mapping previews, and template admin can blur responsibilities.                                                           | Keep `/library` as reusable patterns and `/value-stories` as Program-grouped Value Items; hide mapping/admin detail in previews.                                                                                                                           |
| `review-pack/review-pack.component.*`                                                           | Review Pack can become a report-builder with too many drillbacks and artifact links, or become too thin if it only launches other routes.                           | Keep the six-step meeting sequence visible: Portfolio value summary, timeline of recent/upcoming value, Program highlights, KPI / Metric movement, briefing readiness/trust check, and leadership decisions. Keep drillbacks and Initiative packet detail backstage. |
| `search/global-search.component.*`                                                              | Search drawer includes edit and relationship workflows that can resemble a hidden admin console.                                                                   | Keep it as backstage navigation and quick correction, not a primary executive review surface.                                                                                                                                                              |
| `shell/shell.component.ts`                                                                      | Navigation can overemphasize governance/KPI/support routes as peers of the value story.                                                                            | Timeline and executive value surfaces lead; governance and KPI contribution are clearly supporting routes.                                                                                                                                                 |

## Simplification Rules For Future Screens

1. Start every new screen brief with the one-sentence question it answers for an aerospace manufacturing executive.
2. Map the screen to Portfolio > Program > Initiative > Value Item > KPI / Metric before adding any controls.
3. Limit the first read to one executive brief, one primary hierarchy anchor, up to four metrics, one timing/readiness view, and one next action.
4. Collapse advanced filters by default. Search, portfolio/program scope, horizon, and one readiness focus are usually enough on the main surface.
5. Prefer Program grouping unless the route is explicitly a Value Item inventory, governance workbench, or KPI contribution map.
6. Use Value Items as proof points. Do not let Initiative status, impact score, or KPI labels replace the value story.
7. Keep KPI / Metric language source-owned and caveated. Show source-backed operational signals, not baseline ownership or fake movement.
8. Keep readiness visible but simple. Readiness should explain trust, not become the content of the screen.
9. Treat governance, evidence, claims, repair actions, and mapping rules as backstage credibility machinery.
10. Preserve all existing business data until a separate implementation plan explicitly states what data model or UI surface will change.

## First Implementation Candidates

No implementation is authorized by this roadmap. If a future prompt asks for simplification work, start with these low-risk UI-only directions:

1. Audit first viewports for repeated metric strips, queues, and chip rows on `/dashboard`, `/benefits`, `/programs`, `/programs/:programId`, and `/initiatives`.
2. Move duplicate readiness, governance, and evidence language below first-read sections or into existing disclosures.
3. Cap visible chips to the few trust labels that answer the executive question.
4. Reword route headers so each one names the hierarchy anchor: Portfolio, Program, Initiative, Value Item, or KPI / Metric.
5. Preserve data, APIs, tests, and saved query behavior until a route-specific implementation brief is approved.

## Simplification Implementation Log

### 2026-05-09 Performance And Regression Hardening

Scope: keep the executive-rich UI protected after re-enrichment while reducing first-load cost without removing useful product context.

What changed:

- Deferred the desktop Global Search component from the initial shell render. The first shell read now shows a small hierarchy-aware search placeholder; the full search drawer still loads as a lazy `global-search-component` chunk and keeps Program, Initiative, Value Item, KPI / Metric, and Backstage support search capability.
- Removed the shell-only Angular Forms dependency by changing the workspace title edit field to a native input event. Create/edit forms and contributor drawers still use their existing form capabilities.
- Re-profiled the production build with `--stats-json`. The previous initial bundle warning was driven by eager shell search, Angular Forms, global CSS, Angular framework/router chunks, and the shared operational-impact helper being pulled in through search. After deferring search and removing unused legacy global-search CSS, the profiled initial bundle fell from 785.85 kB to 560.40 kB and the 700 kB initial budget warning disappeared.
- Added focused regression guards so future work protects against both over-simplifying and over-cluttering: executive-rich cards must keep business consequence and hierarchy cues, default Program/Portfolio/Value Item surfaces must avoid governance-noise terms, presentation/capture timeline artifacts must stay control-free and business-readable, and the shell search placeholder remains discoverable before the lazy drawer loads.

Deleted or collapsed UI paths:

- Deleted: none.
- Changed: Global Search moved from eager shell render to deferred loading. Search behavior, indexed backstage records, route compatibility, contributor workflows, governance workflows, evidence/claim capability, and data contracts remain preserved.

Validation:

- `npm --workspace @value-trak/web run test -- --include src/app/shell/shell.component.spec.ts --include src/app/executive-scorecard/portfolio-landing.component.spec.ts --include src/app/programs/program-gallery.component.spec.ts --include src/app/library/value-library.component.spec.ts --include src/app/presentation/presentation.component.spec.ts --include src/app/presentation/presentation-value-card.component.spec.ts` passed 6 files / 30 tests.
- `npm --workspace @value-trak/web run test` passed 57 files / 455 tests.
- `npm test` passed API Jest 11 suites / 111 tests.
- `npm run build` passed with initial total 560.40 kB and no initial or CSS budget warnings.
- `npm run test:visual -- tests/visual/executive-language-safety.visual.spec.ts tests/visual/presentation-timeline.visual.spec.ts tests/visual/timeline-density.visual.spec.ts` passed 32/32 after accepting refreshed presentation/review-pack baselines that reflect the current executive-rich seed ordering and copy.

### 2026-05-08 Executive-Rich Re-Enrichment Pass

Scope: correct the risk that the simplification pass made first-read executive surfaces too sparse or generic while preserving the non-destructive simplification architecture.

What changed:

- Extended shared executive briefing view models with curated second-read context: `whyItMatters`, top active Initiative, recent delivered value story, next expected value story, leadership attention, next value moment, and KPI / Metric interpretation.
- Re-enriched Portfolio, Program, Initiative, and Value Item cards so default surfaces still answer what changed, why it matters, which hierarchy node drove it, which KPI / Metric is affected, and where leadership should pay attention.
- Kept the richer context business-facing and aerospace-specific, using consequence language for completion blockers, supplier shortages, engineering response, quality/rework, machine capacity, AOG/service recovery, working capital, and schedule adherence.
- Preserved the simplified surface rules: no dense chip stacks, no default contribution-claim/evidence-signal/repair-queue mechanics, no fake ROI, no invented KPI deltas, and no schema/API/backstage workflow deletion.

Deleted or collapsed UI paths:

- Deleted: none.
- Changed: cards now show a stronger curated business-consequence layer before users open backstage detail. Existing contributor, governance, evidence, claim, and value-entry capabilities remain preserved behind advanced surfaces and drawers.

Validation:

- `npm --workspace @value-trak/web run test` passed 54 files / 421 tests.
- `npm run build` passed with the existing initial bundle warning at 747.03 kB vs the 700.00 kB budget and no CSS/component budget warnings.
- `npm run test:visual -- tests/visual/executive-language-safety.visual.spec.ts` passed 2/2 for working executive surfaces and clean presentation/capture artifacts.

### 2026-05-08 Final Simplification Audit And Release Polish

Scope: final code, CSS, copy, route, and regression-test polish across the executive surfaces before release handoff.

What changed:

- Reaffirmed the canonical hierarchy across the visible product language: Portfolio -> Program -> Initiative -> Value Item -> KPI / Metric.
- Renamed the remaining executive-facing `Benefit Trends` surfaces to `Metric Trends` where the route is explaining KPI / Metric movement over time.
- Reframed default proof/readiness copy away from internal evidence-signal and claim mechanics. Visible surfaces now talk about source proof, proof support, missing value links, and briefing readiness; raw mechanics remain backstage.
- Reframed Initiative detail support from `Evidence / readiness` to `Briefing support` so the drawer opens as an Initiative Brief before contributor/governance detail.
- Tightened Program Detail, Review Pack, Benefits, Metric Trends, Briefing Readiness, Value Item drawer, Timeline decision, KPI / Metric support, and global search labels so business value remains more prominent than internal metadata.
- Hardened `ReviewPackComponent` deck CSS for PowerPoint-safe capture with fixed rem-based typography, overflow guards, wrapped decision/metric cards, and responsive deck grids.
- Updated docs to make the final simplified product direction explicit and to keep the non-destructive implementation rule visible for future work.

Deleted or collapsed UI paths:

- Deleted: no business capability, data model field, API contract, backend service, route, seed entity, test, contributor workflow, evidence/claim workflow, governance workflow, taxonomy logic, or suggestion-engine behavior was deleted.
- Removed from default executive wording: `Benefit Trends` as the route label for metric movement, `Evidence / readiness`, `Evidence signal`, contribution-claim wording, repair/mapping jargon, and dense validation phrasing.
- Collapsed or preserved backstage: proof/source records, contribution and claim lifecycle mechanics, validation/readiness detail, saved governance records, metric support detail, and contributor edit/create flows.

Validation:

- `npm --workspace @value-trak/web run test` passed 54 files / 421 tests.
- `npm test` passed API Jest 11 suites / 110 tests.
- `npm run build` passed with only the existing initial bundle warning at 745.93 kB vs the 700.00 kB budget and no CSS/component budget warnings.
- `npm run test:visual -- tests/visual/benefit-trends.visual.spec.ts tests/visual/benefits.visual.spec.ts tests/visual/executive-language-safety.visual.spec.ts tests/visual/outcome-mapping.visual.spec.ts` passed 10/10 and rebuilt with the same existing initial bundle warning only.

### 2026-05-08 Executive Surface Regression Guardrails

Scope: Playwright visual regression coverage for default executive surfaces and clean capture/presentation artifacts.

What changed:

- Expanded `tests/visual/executive-language-safety.visual.spec.ts` to cover `/programs` and `/value-stories` alongside Portfolio/Dashboard aliases, Timeline, Initiatives, Program Detail, Benefits, Briefing Readiness, and dashboard/timeline presentation/capture artifacts.
- Added explicit guards that default executive surfaces expose Program, Initiative, Value Item, and KPI / Metric language with recent/upcoming value cues where appropriate.
- Added readable Initiative label checks for the working Timeline and presentation/capture Timeline artifacts, avoiding brittle screenshot-only assertions.
- Added a shared internal-noise denylist for default surfaces: `Contribution claim`, `Evidence signal`, `Repair queue`, `Mapping rule`, `Coverage matrix`, `Unsupported story`, and `Forecast needs review`.
- Kept the clean-artifact checks for hidden app chrome, hidden buttons/links/forms/details, light-theme safety, and bounded screenshot width.

Deleted or collapsed UI paths:

- Deleted: none.
- Changed: test expectations only. No data model field, API contract, route, seeded entity, contributor workflow, evidence/claim capability, governance workflow, or backstage detail was removed.

Validation:

- `npm run test:visual -- tests/visual/executive-language-safety.visual.spec.ts` passed 2/2.
- `npm --workspace @value-trak/web run test` passed 54 files / 421 tests.
- `npm test` passed API Jest 11 suites / 110 tests.
- `npm run build` passed with only the existing initial bundle warning at 745.93 kB vs the 700.00 kB budget and no CSS/component budget warnings.

### 2026-05-08 Executive Briefing View Models

Scope: frontend display mapping for Portfolio summary, Program cards, Initiative cards, Value Item cards, KPI / Metric summaries, and Timeline row/marker cards.

What changed:

- Added a shared executive briefing mapper in `apps/web/src/app/core/executive-briefing-view-model.ts`.
- The mapper converts existing Program, Initiative, Incremental Value Item, KPI, and Timeline data into simple briefing models with only names, parent relationships, dates, business value statement, KPI / Metric link, simple status, and recent/upcoming timing.
- `/dashboard` Portfolio landing now builds its Portfolio/Program/Value Item/KPI card data through the shared mapper instead of assembling the same executive story inside the large scorecard component.
- `/programs` Program cards now consume the shared Program briefing card model for value story, recent/upcoming Value Item counts, Initiative count, KPI / Metric link, and simple executive status.
- Timeline render rows now carry simplified briefing rows and marker cards alongside the raw timeline model, and the working timeline uses those fields for default row and marker copy.
- Initiative Catalog and the Value Items inventory now attach shared executive cards to their route-local models while keeping existing contributor/governance fields available in backstage detail.

Deleted or collapsed UI paths:

- Deleted: no product capability, data model field, API contract, route, seed, evidence/claim workflow, or governance workflow was deleted.
- Collapsed by model boundary: raw ContributionClaim, EvidenceSignal, RepairAction, readiness mix, and source mechanics are not part of the shared executive card models; they remain available only through existing detailed/backstage route data.

### 2026-05-08 Capture And Presentation Artifact Cleanup

Scope: `/capture/timeline`, `/presentation/timeline`, `/capture/dashboard`, and `/presentation/dashboard`.

What changed:

- The default `/presentation/timeline` route is now artifact-only, matching `/capture/timeline` for full-page screenshots. The generator shell is preserved non-destructively behind `?configure=true`, where Portfolio preset, horizon, density, More filters, Regenerate, and Export image remain available outside the slide canvas.
- Timeline artifact footer copy now uses executive-safe brief-ready/forecast posture language instead of evidence-readiness mechanics.
- Dashboard presentation/capture artifacts hide the readiness strip and use the current static board contract: Portfolio value headline, recent/upcoming Value Items, Programs needing attention, source-owned KPI / Metric movement, and a compact simple-status legend.
- Dashboard artifact header/status copy now uses delivered/upcoming/watch/needs-decision language instead of readiness/evidence states.
- Visual guards now assert that clean timeline/dashboard routes do not expose generator controls, readiness strips, form controls, buttons, links, app chrome, or raw governance mechanics.

Deleted or collapsed UI paths:

- Deleted: no product capability, data field, API contract, seed data, contributor workflow, governance workflow, evidence/claim workflow, or route was deleted.
- Hidden by default: `/presentation/timeline` generator controls, dashboard readiness strip, dashboard drilldowns, review queues, drawers, buttons, links, and working filters on capture/presentation routes.
- Preserved backstage: timeline slide generator controls through `?configure=true`; dashboard readiness, proof, governance, and contributor workflows through normal working routes and collapsed/detail surfaces.

### 2026-05-08 Executive Scorecard First Pass

Scope: `/dashboard`, `/dashboard/executive`, `/executive-scorecard`, `/presentation/dashboard`, and `/capture/dashboard`.

What changed:

- The working dashboard still loads the same dashboard, timeline, value-item, program, category, repair-action, and saved-scope data. No data model fields, API contracts, seed entities, route aliases, contributor workflows, governance workflows, or tests were deleted.
- The default working route keeps the executive brief, manufacturing value-chain summary, leadership review states, timeline snapshot, and recent/upcoming value read path visible.
- The Leadership Decision Ledger and Executive Attention Queue moved from always-visible dashboard sections into a collapsed `Advanced decision detail` panel. This preserves the deeper decision/governance workflows backstage while reducing the first-read executive surface.
- The readiness strip was extracted from `ExecutiveScorecardComponent` into `ScorecardReadinessStripComponent`.
- The clean presentation/capture board was extracted from `ExecutiveScorecardComponent` into `ScorecardPresentationBoardComponent`.
- CSS for the extracted readiness strip and presentation board moved with those components; the previous parent-level readiness/presentation CSS selectors were removed from the scorecard route styles to avoid dead style paths and keep style budgets clean.
- Added focused component tests to preserve the simplified visible surface, cap presentation samples, keep empty states explicit, and guard against raw `ContributionClaim`, `EvidenceSignal`, or `RepairAction` terms leaking into the executive readiness strip.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: dashboard decision-ledger and executive-attention details are now backstage under `Advanced decision detail` on working routes.
- Moved: presentation dashboard slide markup and readiness-strip markup moved into smaller presentational components.
- Preserved: presentation/capture routes remain clean artifacts; route compatibility remains unchanged.

### 2026-05-09 Dashboard Artifact Scorecard Polish

Scope: `/presentation/dashboard` and `/capture/dashboard`.

What changed:

- The clean dashboard artifact now presents a board-ready executive scorecard around five static panels: Portfolio value headline, Recent value delivered, Upcoming value expected, Programs needing attention, and KPI / Metric movement summary.
- The artifact board now carries the executive interpretation directly in the slide body and keeps source-owned KPI / Metric labels tied to Value Item counts instead of showing Program health as a separate score strip.
- Recent and upcoming Value Item samples are capped, leadership attention is capped, and KPI / Metric movement is capped so the slide has substance without reintroducing dashboard density.
- A compact Delivered / Upcoming / Watch / Needs decision / Missing value link legend is static and print-safe.

Deleted or collapsed UI paths:

- Deleted: no product capability, data field, API contract, route, seed data, contributor workflow, governance workflow, evidence/claim workflow, or test was deleted.
- Hidden by default: app chrome, filters, links, buttons, drawers, review queues, readiness strips, and working-route drilldowns remain excluded from the artifact.
- Preserved backstage: the working `/dashboard` Briefing support detail continues to carry deeper scorecard, proof, review, and governance support.

### 2026-05-08 Shell Navigation Simplification

Scope: app shell primary navigation, command-bar language, quick pattern action, and route inventory documentation.

What changed:

- The primary navigation was shortened from the expanded scorecard/benefits/trends/governance/library rail into seven hierarchy-first entries: `Portfolio`, `Programs`, `Timeline`, `Initiatives`, `Value Items`, `Metrics`, and `Presentation`.
- Existing route paths remain unchanged. `Portfolio` still routes to `/dashboard`; `Metrics` still routes to `/benefits`; `Value Items` still routes to `/value-stories`; `Presentation` still routes to `/presentation/timeline`.
- Support routes moved into a secondary `Backstage` disclosure: `Value Patterns` (`/library`), `Metric Trends` (`/benefits/trends`), `Briefing Readiness` (`/outcome-mapping`), and `Metric Links` (`/kpi-mapping`).
- The shell hierarchy hint and command-bar subtitle now state `Portfolio > Program > Initiative > Value Item > KPI / Metric`.
- The quick library action was reframed from `Use Value Library` to `Use Value Pattern` so contributor creation still works without making the primary shell read like a data-management catalog.
- Added a shell component test that locks the seven primary nav labels and confirms governance/template utilities remain backstage.

Deleted or collapsed UI paths:

- Deleted: no product capability, route, API contract, data model, seed, contributor workflow, governance workflow, evidence workflow, or validation workflow was deleted.
- Collapsed: Value Patterns, Metric Trends, Briefing Readiness, and Metric Links are no longer primary rail peers of the executive hierarchy.
- Preserved: `/outcome-mapping`, `/kpi-mapping`, `/library`, `/benefits/trends`, `/dashboard`, `/benefits`, `/value-stories`, and `/presentation/timeline` remain directly routable.

### 2026-05-08 Portfolio Landing First Read

Scope: `/dashboard`, `/dashboard/executive`, and `/executive-scorecard` working routes.

What changed:

- The working dashboard now opens as the Portfolio front door instead of a scorecard-first surface.
- Added `PortfolioLandingComponent` to render the portfolio headline, recent value gains, upcoming value gains, attention Programs, and KPI / Metric movement tied to Value Items.
- Each Program card shows only Program name, one-line value story, recent Value Item count, upcoming Value Item count, one top KPI / Metric, and a plain executive status such as `On track`, `Watch`, `Needs decision`, `Delivered`, `Upcoming`, or `Missing value link`.
- The previous scorecard, readiness strip, timeline support, value-chain lens, decision ledger, attention queue, outcome rollups, and briefing queue remain available under `Briefing support detail` rather than being deleted.
- Portfolio scope filters are now behind a compact `Portfolio scope` disclosure instead of a full-width default filter line.
- Presentation and capture dashboard routes continue to render the clean scorecard artifact using the existing route flags.

Deleted or collapsed UI paths:

- Deleted: no data model fields, API contracts, seeded data, route aliases, scorecard data loading, contributor workflows, governance workflows, evidence workflows, or validation workflows were deleted.
- Collapsed: readiness mechanics, evidence/governance detail, score strips, support lanes, outcome rollups, and review queues are backstage under `Briefing support detail` on the working Portfolio route.
- Preserved: value item drawers, timeline drillbacks, presentation/capture dashboard routes, dashboard aliases, and existing scorecard support components.

### 2026-05-08 Executive Dashboard Five-Panel Briefing

Scope: `/dashboard`, `/dashboard/executive`, and `/executive-scorecard` working routes.

What changed:

- The working dashboard default now uses a strict five-panel executive briefing: Portfolio value headline, Recent value gains, Upcoming value gains, Programs needing executive attention, and KPI / Metric movement summary.
- The previous all-Program gallery is no longer the default dashboard surface. Program cards now appear on the dashboard only when the Program needs executive attention, has a missing value link, or should be watched.
- The KPI / Metric summary is built from existing Value Item links and contribution metadata. It shows Value Item counts and recent/upcoming timing, not fake ROI, OutcomeLine-owned baselines, or unsupported KPI deltas.
- The support disclosure was renamed from `Portfolio support detail` to `Briefing support detail` with business-facing copy. The underlying scorecard, timing, proof, review, readiness, evidence, and governance support remains available backstage.
- No data model fields, API contracts, seeded entities, route aliases, contributor workflows, governance workflows, evidence workflows, or validation workflows were deleted.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: dense scorecard mechanics, all-Program gallery behavior, long review queues, evidence mechanics, claim lifecycle detail, repair action detail, outcome/program rollups, and readiness strips remain backstage under `Briefing support detail` on working routes.
- Preserved: drawer edits, value detail selection, dashboard aliases, presentation/capture dashboard artifacts, and deeper contributor/governance support.

### 2026-05-08 Programs Portfolio Card Simplification

Scope: `/programs`.

What changed:

- The Programs route now opens as a clean Program portfolio card view for choosing a Program by business value story.
- The default header uses `Program portfolio` language, a smaller contributor-facing `Add Program` action, and four concise rollups: Programs, Recent value, Upcoming value, and Needs attention.
- Search remains visible and useful; Business area, Status, and Sort controls moved into a collapsed `Refine view` disclosure.
- Each Program card now leads with Program name and Business area, then one concise value story, Recent value delivered, Upcoming value expected, Primary KPI / Metric, Initiative count, and one simple executive status.
- The previous Program Comparison grid remains available under `Program comparison detail` rather than competing with the card scan.
- KPI / Metric language is source-owned and value-linked. The cards show one primary metric label from existing KPI/contribution links and show `Metric link pending` when the link is not supported.
- No data model fields, API contracts, seeded entities, route aliases, contributor workflows, evidence/governance workflows, or Program Detail capabilities were deleted.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: Program comparison sorting, readiness comparison metrics, near-term/attention comparison views, and multi-dimensional filter controls are backstage under `Program comparison detail` or `Refine view`.
- Removed from default Program cards: proof coverage copy, child-work count, proof-point count, at-risk count, Impact Index tile, sponsor/window metadata grid, outcome-signal chip rows, and proof-point dot timelines.
- Preserved: Program Detail navigation, Program creation drawer, local search, business-area/status/sort filters, comparison read model, and contributor/governance data behind existing routes.

### 2026-05-08 Program Card Component Reduction

Scope: `/programs` component complexity and dead Program Gallery UI paths.

What changed:

- The executive Program card face moved out of `ProgramGalleryComponent` into `ProgramValueCardComponent`, a small presentational component that consumes the simplified Program briefing view model plus highlight segments, status tone, accent color, and owner label.
- The parent Program Gallery route now owns data loading, search/filter/sort, Program comparison detail, and Program creation only; it no longer carries the card face markup or card stylesheet rules.
- Dead pre-simplification card helper paths were removed from the parent component, including unused one-line value-thesis adapters, recent/upcoming cue helpers, primary metric card helper, strongest/next proof helper paths, and related local truncation/date formatting utilities.
- The extracted card keeps the same visible executive content: Program name, Business area, one-line value story, recent Value Item count, upcoming Value Item count, Primary KPI / Metric, Initiative count, simple executive status, owner/sponsor cue, and Program Detail link.
- No data model fields, API contracts, seeded entities, route aliases, Program creation behavior, Program Detail navigation, search indexing, comparison read model, evidence data, claim data, or governance workflows were deleted.

Deleted or collapsed UI paths:

- Deleted from parent component: dead display helper functions and dead parent-level Program card CSS selectors made obsolete by the extracted presentational card.
- Moved: Program card markup and styles moved into `ProgramValueCardComponent`.
- Preserved: the default `/programs` visual surface, Program comparison backstage detail, Program creation drawer, existing search/filter behavior, and deeper contributor/governance data paths.

### 2026-05-08 Program Detail Value Brief

Scope: `/programs/:programId`.

What changed:

- Program Detail now opens with a Program Value Brief instead of the dense workbench. The first read shows Program name, one-line business value story, Business area, simple executive status, Recent Value Items, Upcoming Value Items, Initiatives driving value, and KPI / Metric impact.
- Value Item cards show short description, business value, owning Initiative, timing, and one KPI / Metric signal from existing contribution/KPI links.
- Initiative rows show names prominently, tie each Initiative to recent/upcoming Value Item counts, and use simple status language such as `On track`, `Watch`, `Upcoming`, `Needs decision`, or `Missing value link`.
- The contributor actions `Edit Program`, `Add Initiative`, and `Add Value Item` remain available in the header, but they are visually secondary.
- The prior Program Detail workbench, including proof/readiness posture, timing story, manufacturing value-chain lens, leadership decision ledger, executive attention queue, scoped search/filters, hierarchy management, outcome readiness matrix, evidence review, and sidebar shortcuts, remains accessible under a collapsed `Contributor workbench` disclosure.
- No data model fields, API contracts, seeded entities, routes, contributor workflows, evidence/governance workflows, trend drillbacks, or validation capabilities were deleted.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: dense workbench sections, relationship/hierarchy management, claim/evidence lifecycle detail, review filters, outcome matrices, leadership ledgers, attention queues, and secondary rollups are backstage under `Contributor workbench`.
- Preserved: `?programBrief=capture`, Metric Trends `#trend-source` arrivals, Program edit drawer, Add Initiative drawer, Value Entry Drawer create/edit, proof-point rows, search/filter state, hierarchy create/link/unlink tools, and governance/evidence read models.

### 2026-05-08 Initiative Brief Drawer Simplification

Scope: `/initiatives` selected Initiative drawer/workbench.

What changed:

- Selecting an Initiative now opens a concise `Initiative Brief` instead of leading with the contributor workbench.
- The first read shows Initiative name, Parent Program, business outcome statement, timeline dates, Recent Value Items, Upcoming Value Items, one KPI / Metric influenced, simple executive status, and a decision/attention note.
- Recent and upcoming Value Item lanes are derived from the existing Value Item dates and open the existing shared Value Entry Drawer for edits. Empty lanes stay explicit without exposing repair/evidence mechanics.
- Contributor actions remain available as `Edit Initiative`, `Add Value Item`, `Link KPI / Metric`, and `Close`.
- Briefing-support detail, contribution/claim mechanics, quality/rework signals, finance confidence, release/material/engineering lenses, saved/generated governance follow-up, and roadmap relationships remain available through the advanced detail tabs. They do not appear before the business value brief.
- No data model fields, API contracts, seeded entities, routes, contributor workflows, governance workflows, evidence workflows, claim/validation logic, or taxonomy logic were deleted.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: the former overview workbench scan, readiness status, value coverage gap mechanics, suggested contributor action, quality/rework card, governance follow-up, relationship map, and edit metadata are backstage behind `Value items`, `Briefing support`, and `Edit details`.
- Removed from the default drawer surface: evidence ledger, claim lifecycle detail, contribution mechanics, repair queue detail, relationship maps, excessive taxonomy chips, readiness explanations, and source-system proof mechanics.
- Preserved: Value Entry Drawer create/edit, KPI / Metric linking via value-story action, Initiative edit drawer, briefing-support note action, governance drillback, Timeline/Program links, keyboard tab navigation, and drawer close behavior.

### 2026-05-08 Value Item Inventory Simplification

Scope: `/value-stories` and legacy alias `/library/value-items`.

What changed:

- The Value Items route now opens as an incremental value inventory rather than a reusable story registry.
- Default cards show short Value Item title, Parent Initiative, Parent Program, achieved/expected date, prominent business value statement, KPI / Metric influenced, value score when present, and a `Recent` or `Upcoming` label.
- Visible filters are limited to Search, Portfolio / Program, Recent vs Upcoming, and KPI / Metric.
- Program grouping remains so each Value Item stays tied to the Portfolio > Program > Initiative > Value Item > KPI / Metric hierarchy.
- Contributor lookup still works through `Copy brief`, `Open program`, and a collapsed contributor-detail disclosure.
- No value items, taxonomy records, contribution claims, evidence signals, API contracts, route aliases, or template workflows were deleted.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: readiness/trust state, value-chain bucket, category/subtype tags, evidence summary, contributor notes, and technical context are no longer on the default card face; they live in `Contributor detail`.
- Removed from visible filters: value-chain bucket and readiness filters. The underlying read-model fields remain available for search/detail and future backstage use.
- Preserved: `/library` reusable pattern catalog, `/value-stories`, `/library/value-items`, copy-brief behavior, Program drillback, local search, KPI / Metric links, existing Value Entry Drawer/template handoffs, and all existing data contracts.

### 2026-05-08 Value Item Create/Edit Drawer Simplification

Scope: shared Value Entry Drawer used by Timeline, Program Detail, Initiative Catalog, and Value Library template handoffs.

What changed:

- The default drawer now behaves as quick Value Item capture rather than a governance form.
- Primary fields are Value Item title, Program, Initiative, achieved/expected date, Recent/Upcoming status, business value statement, KPI / Metric impacted, optional value score, and notes.
- Assisted authoring is collapsed under `Need help wording this?`; rough contributor text can still generate editable suggestions for title, business value, category/subtype, and KPI / Metric.
- Program and Initiative are both visible in the first read, while the saved payload still stores the existing Initiative-backed Value Item relationship.
- The optional value score remains the existing Impact Index field, reframed as a quiet comparison aid.
- No data model fields, API contracts, seeded entities, template handoffs, suggestion logic, evidence/claim logic, or contributor route integrations were removed.

Deleted or collapsed UI paths:

- Deleted: no product capability was deleted.
- Collapsed: evidence details, source-system hints, reusable value-language search, taxonomy metadata, date-range/validation fields, readiness explanation, Value Story link, ContributionClaim/EvidenceSignal editing, attribution mechanics, claim lifecycle, and quality diagnostics now live in advanced disclosures.
- Removed from the default first read: rough technical input, category/subtype selection, evidence prompt, source systems, validation states, outcome-link suggestions, and detailed governance controls.
- Preserved: save, edit, save-and-add-another, template prefill, source-template metadata, KPI tags, value score, notes, optional evidence/source capture, optional outcome/value-story link, claim/evidence draft editing, and existing create/update payload compatibility.

### 2026-05-08 Search, Filters, And Chips Consistency Pass

Scope: `/dashboard`, `/programs`, `/initiatives`, `/benefits`, `/benefits/trends`, `/value-stories`, `/timeline`, `/outcome-mapping`, and `/kpi-mapping`.

What changed:

- Default filter language now reinforces the hierarchy: Search, Portfolio / Program, Recent vs Upcoming, KPI / Metric, Business area, and simple Status remain the visible or first-level controls where useful.
- Portfolio scope keeps date range and Program scope first; Business priority and Confidence are still preserved but moved inside `Advanced backstage filters`.
- Program search now names Programs, value stories, and KPI / Metric instead of owner/evidence mechanics. Business area, Status, and Sort live behind `Refine view`.
- Initiative search now names Initiative, Program, Value Item, and KPI / Metric. The collapsed support panel was reframed as `Contributor filters and signals` and the advanced filter intro now describes contributor/domain/validation lenses as backstage.
- Benefits search now names KPI / Metric, Program, Initiative, and Value Item instead of evidence/source-system mechanics, and the visible attention button is business-facing.
- Metric Trends now shows only Search in the visible control bar. Sort, Program/Attention view, and status chips moved under `Refine view`; source-system/trust chips remain per-card backstage.
- KPI / Metric mapping cards now show Business area on the card face; metric family and source-system caveats moved into `Briefing support detail`.

Deleted or collapsed UI paths:

- Deleted: no product capability, data field, API contract, route, seed, contributor workflow, evidence workflow, governance workflow, taxonomy logic, or saved filter behavior was deleted.
- Collapsed: readiness/status chip rows, evidence/source-system search framing, category/subtype search framing, owner/source filter language, metric family chips, priority/sort/view controls, and dense status filters are hidden behind `Advanced backstage filters`, `Refine view`, `Contributor filters and signals`, card `More context`, or per-card `Backstage support`.
- Preserved: all deeper searches still index contributor/governance/evidence/source context so backstage workflows can find their records without making those mechanics the executive default.

### 2026-05-09 Metric Trends Source-Owned Movement Polish

Scope: `/benefits/trends`, `/presentation/benefits/trends`, and `/capture/benefits/trends`.

What changed:

- Trend card faces now say `Source-owned operational metric`, `Roadmap value associated with this signal`, and `Forecast influence, not confirmed causation` so KPI / Metric movement remains attribution-safe.
- Chart legends and inline labels now distinguish `Actual / observed path` from `Forecast path`.
- Value Item marker rows show Program / Initiative context plus actual/forecast association language, keeping recent and upcoming roadmap value visibly connected to the metric signal.
- Plain-English interpretations explain whether a metric is delivered, watch, upcoming, or missing a clearer value link without implying OutcomeLine owns the operational baseline.

Deleted or collapsed UI paths:

- Deleted: no route, API contract, source/trust detail, evidence/claim support, trend coverage, Program drillback, marker drillback, or presentation/capture artifact path was deleted.
- Preserved: backstage trend coverage, source-system/trust detail, operating-review support, and proof/support trail mechanics remain behind the existing disclosures and working-route links.

### 2026-05-09 Timeline Density Guardrails

Scope: `/timeline`, `/presentation/timeline`, `/capture/timeline`, and shared Timeline density/view-model helpers.

What changed:

- Working Timeline marker labels are now capped per Initiative row so dense seed scenarios do not turn into competing card stacks.
- Label selection preserves the strongest recent and upcoming value anchors where possible, then fills remaining label budget by executive value priority.
- Nearby dense Value Items cluster into compact business summaries that include timing plus one KPI / Metric or dominant value theme, rather than showing only a numeric count.
- Density placement clamps marker and cluster nodes inside the timeline track bounds to avoid clipped edge cards.
- Timeline marker business-value copy is shortened before rendering on the card face while full Value Item detail stays available through hover/click drilldowns, row expansion, edit mode, and the shared Value Entry Drawer.
- Presentation and capture timeline artifacts now have explicit visual assertions for non-overlapping value cards in dense scenarios.

Deleted or collapsed UI paths:

- Deleted: no seed data, Value Items, Program/Initiative relationships, data model fields, API contracts, routes, marker drilldowns, edit flows, contributor workflows, evidence/claim workflows, or governance capabilities were deleted.
- Collapsed: excess visible marker labels in dense Initiative rows are suppressed behind cluster summaries and drilldowns instead of removed from the timeline story.
- Preserved: zoom/pan behavior, marker hover/click detail, row expansion, presentation/capture artifacts, Value Entry Drawer edit paths, and existing dense demonstration data.

### 2026-05-09 Presentation Timeline Artifact Polish

Scope: `/presentation/timeline`, `/capture/timeline`, shared presentation timeline view model, presentation Value Item cards, global artifact CSS, and focused visual baselines.

What changed:

- `/presentation/timeline` remains artifact-only by default; generator controls still appear only outside the slide when `?configure=true` is present.
- The slide first read now has a stronger executive title block, visible selected Portfolio/Program scope, concise story headline, and an explicit recent/upcoming legend.
- Program rows are more clearly separated while keeping Initiative names readable and duration bars secondary to Value Item proof cards.
- Presentation Value Item cards now show short value label, business value line, status/timing cue, and score/KPI cue in a compact screenshot-safe pattern.
- Visual coverage now checks the 16:9 slide, common browser-width artifact, `/capture/timeline`, and print emulation for hidden controls, no app chrome, bounded slide layout, and non-overlapping value cards.

Deleted or collapsed UI paths:

- Deleted: no route, data model field, API contract, seed record, contributor workflow, governance workflow, evidence/claim capability, generator setting, or visual-test route was deleted.
- Hidden by default: generator controls, buttons, links, form controls, drawers, hover-only controls, working filters, app chrome, and raw governance mechanics remain outside the default slide artifact.
- Preserved: `?configure=true` slide generator controls, Portfolio preset/horizon/density/filter configuration, `/capture/timeline`, print/export behavior, and deeper Timeline drilldowns on the working `/timeline` route.

### 2026-05-09 Presentation Timeline Configure-Mode Polish

Scope: `/presentation/timeline?configure=true`, shared presentation timeline configuration, global generator-shell CSS, and focused component/visual tests.

What changed:

- Default `/presentation/timeline` remains artifact-only; the slide-builder controls appear only when `?configure=true` is present and remain outside the slide canvas.
- The Portfolio preset selector now appears in the executive build order: Customer Support, Manufacturing, Supply Chain, Engineering, and All Programs concise.
- The visible builder controls now cover Portfolio preset, Horizon, Recent delivered / Near-term upcoming inclusion, Slide density, concise preview guidance, Regenerate, Export image, and Open capture.
- Advanced controls stay collapsed under `More filters`: additional value emphasis, maximum visible rows, and maximum value cards per row.
- The Open capture action preserves the current compatible query state while removing configure-mode chrome from the capture artifact.
- Tests now assert configure controls appear only with `?configure=true` and remain outside the artifact surface.

Deleted or collapsed UI paths:

- Deleted: no route, query parameter, preset alias, data model field, API contract, seed data, contributor workflow, governance workflow, evidence/claim capability, or export behavior was deleted.
- Collapsed: row/card caps and extra value-emphasis filters stay behind `More filters` so configure mode does not become a dense export console.
- Preserved: existing preset aliases, horizon modes, value-focus params, density params, max row/card params, Regenerate, Export image, `/capture/timeline`, and artifact-only default rendering.
