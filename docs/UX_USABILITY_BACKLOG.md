# OutcomeLine UX & Usability Backlog

## Current Reconciliation Status

Last reconciled: 2026-05-04. Login cleanup closed: 2026-05-08.

Antigravity's current-state reconciliation found the original P0/P1 UX backlog to be highly stale. The former Top 14 items are completed, verified, or superseded by the current implementation and must not be copied into new Codex prompts. The final remaining item, Login OutcomeLine Identity Cleanup, is also complete as of 2026-05-08.

Read this status before using any older critique in this file:

- Use `docs/CURRENT_STATE.md` and `docs/SCREEN_AND_ROUTE_INVENTORY.md` as the source of truth for current route maturity.
- Treat sections marked historical as preserved audit context, not as active implementation recommendations.
- Do not reintroduce stale active prompts such as `Executive Scorecard Timeline Evidence Restoration`, `Review Pack Executive Benefits Artifact Pass`, or broad presentation/capture slide-safety audits.
- Product do-not-do rules remain unchanged: no generic PM board behavior, no KPI baseline ownership, no fake ROI/math, no admin-console drift, and no demotion of Timeline as the hero surface.

## Current Backlog Status

There are no active UX backlog prompts to consider from this reconciled document unless a current regression is proven against `docs/CURRENT_STATE.md`, `docs/SCREEN_AND_ROUTE_INVENTORY.md`, and source.

| Priority | Copy-ready prompt title | Scope | Acceptance cues | Likely files |
|---|---|---|---|---|
| Done | Login OutcomeLine Identity Cleanup | Completed 2026-05-08: replaced legacy login identity and external hero dependency without changing auth behavior. | `/login` uses OutcomeLine naming consistently, has no visible `Incremental Value Tracker` / `IV` login identity, renders without a remote hero image, and keeps demo auth behavior unchanged. | `apps/web/src/app/login/login.component.ts`, `apps/web/src/app/login/login.component.spec.ts`, `tests/visual/login.visual.spec.ts` |

## Completed / Do Not Re-Prompt

The former Top 14 P0/P1 items are retained here only as reconciliation evidence. Do not send these as implementation prompts unless a new regression is proven against current code.

| Former rank | Stale prompt title | Current status / evidence |
|---|---|---|
| 1 | Executive Scorecard Timeline Evidence Restoration | Completed. `docs/CURRENT_STATE.md` describes timeline-backed value support, value lanes, Timeline Snapshot, Executive Brief, readiness strip, and clean scorecard artifacts; focused scorecard/dashboard visual coverage is recorded green. |
| 2 | Value Item Drawer Fast Capture Pass | Completed/superseded. The shared drawer now uses `Save proof point`, optional suggested value-story links, source/evidence hints, ranked template search, and `Save and add another`; web specs cover source-hint/save-continuity behavior. |
| 3 | Timeline Executive Readability Polish | Completed. Timeline now exposes executive decision context, operations pressure, evidence/finance posture, leadership asks, cluster caution summaries, and focused Timeline visual coverage. |
| 4 | Timeline Presentation and Capture Slide-Safety Pass | Completed. `/presentation/timeline` and `/capture/timeline` share a 16:9 fixed-light artifact with metadata, legend, density caps, no working controls, and passing focused presentation/capture visual coverage. |
| 5 | Program Detail Workbench Scan Path Upgrade | Completed. Program Detail now opens with a C-suite decision header, proof package status, executive scan, strongest outcomes, readiness, attention, next proof step, and passing smoke/visual checks. |
| Active P2 | Program Detail Presentation Snapshot Option | Completed. `/programs/:programId?programBrief=capture` now renders a fixed-light board-ready program brief with value thesis, proof/readiness posture, strongest outcomes, evidence/forecast caveats, leadership recommendation, and next proof question while hiding shell chrome, working controls, edit/add/manage affordances, hierarchy controls, drawers, and dense matrices. No backend endpoint, report builder, PPTX/export job, or duplicate route was added; focused Program Detail visual coverage passes 3/3. |
| Active P2 | Settings Product Language Cleanup | Completed. `/settings` now reads as Workspace Review Defaults / local review-display preferences instead of a generic admin console, removes disabled broad-admin placeholders, and keeps finance copy forecast/validation-oriented. |
| Active P2 | Mobile Timeline Chronology Pass | Completed. The working `/timeline` mobile layout preserves chronology/value-over-time context without changing desktop, presentation, or capture artifacts. |
| Active P2 | Global Search Review Continuity Pass | Completed. Shell search result selection is now read-first, shows match reasons, explains Program -> Initiative -> Value Item context, readiness/evidence posture, timing, and next review step before edit forms, and routes through existing Timeline, Program Detail, and Initiative Catalog focus hooks while keeping `Edit details` secondary. |
| 6 | Executive Benefits Takeaway Hierarchy Pass | Completed. `/benefits` has scorecard-aligned takeaways, readiness/decision snapshot, Benefit Trends entry, evidence/source detail, and passing focused Benefits visual coverage. |
| 7 | Roadmap Value Governance Simplification Pass | Completed. Governance now uses Roadmap Value Governance / Evidence Readiness Guidance language, generated/saved badges, saved governance records, source-context drillback, and passing focused visual coverage. |
| 8 | Initiative Catalog Scan Path Polish | Completed. Initiative Catalog now has a value command strip, default review filters, advanced filters behind disclosure, briefing queue, finance posture, saved governance context, and passing focused visual coverage. |
| 9 | Value Library Contributor Scan and Template Use Pass | Completed/superseded. The library has taxonomy rail, compact results, sticky preview, ranked search across value/evidence/source language, and explicit Use Template snapshot flow. |
| 10 | Review Pack Executive Benefits Artifact Pass | Completed. Review Pack now treats Executive Benefits as a first-class artifact with presentation/capture links and freshness/context copy. |
| 11 | App Shell OutcomeLine Navigation Copy Pass | Completed. The shell now leads with Timeline, labels Dashboard as Executive Scorecard, labels `/library` as Value Library, and separates `Capture Value Item`, `Add Initiative`, and `Use Value Library`. |
| 12 | Executive Scorecard Readiness Hierarchy Pass | Completed. Scorecard first read now emphasizes value posture, Ready to brief, Forecast/tracking, Evidence gaps, Sponsor attention, readiness strip, and value-over-time support before lower detail. |
| 13 | Program Gallery Executive Scan Polish | Completed. Program Gallery uses value-story tiles, rollups, proof-point dots, ranked search, operating-signal language, filtered-count copy, and business-readable program context. |
| 14 | Benefits Presentation Slide Density Pass | Completed. `/presentation/benefits` now renders a dedicated one-page executive board with generated metadata, readiness legend, curated stories, fixed-light palette, and clean-route visual coverage. |

## 1. Executive Summary

OutcomeLine's current UX health is strong for the former P0/P1 backlog. The timeline remains the hero surface, Executive Scorecard now carries timeline-backed value support, Program Detail behaves as an executive value workbench, Executive Benefits and Benefit Trends are first-class board surfaces, Roadmap Value Governance separates generated guidance from saved governance records, Review Pack connects the major review artifacts, and Login now presents OutcomeLine identity without a remote hero dependency.

There is no active UX backlog item from this reconciled document. Historical support-surface concerns for Login, Settings, Global Search, mobile Timeline, and Program Detail presentation capture are now implemented and recorded above.

Historical critique below is preserved because it explains why the completed work mattered. Do not treat old P0/P1 rows as an active queue without first proving a regression against current code and docs.

## 2. Product UX Principles

- Business value over technical completion: every executive-facing surface should answer what business value is being delivered, when it becomes credible, and what decision it supports.
- Timeline as hero: roadmap chronology is OutcomeLine's main product shape; dashboards and scorecards should support the timeline story, not replace it.
- Executive readability: a VP, CIO, or SVP should understand the top 1-3 takeaways in 10 seconds without decoding implementation language.
- Evidence trust without governance clutter: confidence, readiness, evidence, attribution, and gaps should be visible in plain business language without turning the app into a ticket queue or audit console.
- Low-friction contributor entry: contributors should be able to capture a credible value item quickly, then enrich evidence and mapping as needed.
- Screenshot-safe presentation surfaces: presentation and capture routes should be stable, uncluttered, high contrast, and safe to paste into PowerPoint.
- Aerospace/manufacturing operational relevance: language and visuals should support program cadence, operational constraints, production readiness, supplier/customer implications, and executive review rhythms.

## 3. Historical Screen Inventory From Original UX Audit

Historical note: this inventory is preserved to explain the original audit context. Use `docs/SCREEN_AND_ROUTE_INVENTORY.md` for current route status, primary files, API dependencies, maturity, and visual coverage.

| Route | Screen | Purpose | Primary User | Executive-Facing? | Presentation/Capture Relevance | UX Confidence |
|---|---|---|---|---|---|---|
| Global | App Shell and Navigation | Main navigation, compact shell behavior, quick actions, and route continuity. | Executive, contributor | Yes | High because shell is hidden or compacted on clean routes | Needs polish |
| Global | Global Search | Search programs, initiatives, value items, and open detail/edit context. | Contributor, reviewer | Partly | Low direct relevance, but affects live demos | Needs polish |
| `/login` | Login | Authentication and first product impression. | All users | No | None | Needs polish |
| `/` | Root Redirect | Sends users to the roadmap timeline. | All users | Yes | Indirectly reinforces timeline as hero | Strong |
| `/timeline` | Timeline / Roadmap Gantt | Primary roadmap and value-over-time working surface. | Executive, contributor, reviewer | Yes | Source surface for timeline presentation/capture | Strong |
| `/presentation` | Presentation Redirect | Sends presentation entry to timeline presentation. | Executive, presenter | Yes | High | Strong |
| `/presentation/timeline` | Timeline Presentation | Slide-style timeline artifact. | Executive, presenter | Yes | Primary slide route | Strong |
| `/capture/timeline` | Timeline Capture | Screenshot/print-safe timeline artifact. | Presenter, analyst | Yes | Primary capture route | Strong |
| `/dashboard` | Executive Scorecard | Executive scorecard and portfolio value summary. | Executive, reviewer | Yes | Source for dashboard presentation/capture | Needs polish |
| `/dashboard/executive` | Executive Scorecard Alias | Alias for executive scorecard. | Executive, reviewer | Yes | Source for dashboard presentation/capture | Needs polish |
| `/executive-scorecard` | Executive Scorecard Alias | Alias for executive scorecard. | Executive, reviewer | Yes | Source for dashboard presentation/capture | Needs polish |
| `/presentation/dashboard` | Scorecard Presentation | Slide-style executive scorecard artifact. | Executive, presenter | Yes | Primary scorecard slide route | Needs polish |
| `/capture/dashboard` | Scorecard Capture | Screenshot/print-safe scorecard artifact. | Presenter, analyst | Yes | Primary scorecard capture route | Needs polish |
| `/benefits` | Executive Benefit Summary | Benefit realization front door and executive-ready benefit narrative. | Executive, reviewer | Yes | Source for benefits presentation/capture | Strong |
| `/presentation/benefits` | Benefits Presentation | Board-style benefit summary artifact. | Executive, presenter | Yes | Primary benefits slide route | Strong |
| `/capture/benefits` | Benefits Capture | Clean benefit summary capture route. | Presenter, analyst | Yes | Primary benefits capture route | Needs polish |
| `/programs` | Program Gallery | Portfolio scanning and program value thesis discovery. | Executive, contributor | Yes | Medium, often used in live review | Strong |
| `/programs/:programId` | Program Detail | Business value workbench for one program. | Executive, contributor, reviewer | Yes | Medium, likely review-room surface | Strong |
| `/initiatives` | Initiative Catalog | Initiative portfolio, value coverage, and initiative detail drawer. | Contributor, reviewer, executive | Partly | Medium for working reviews | Needs polish |
| `/library` | Managed Value Library | Browse, manage, and use value templates. | Contributor, admin/reviewer | No | Low | Strong |
| `/library/value-items` | Value Items Library Alias | Alias for managed value library. | Contributor, admin/reviewer | No | Low | Strong |
| Shared drawer | Value Item Creation Drawer | Capture or edit incremental value items and governance mapping. | Contributor | No | Indirect, supplies story data | Needs polish |
| `/outcome-mapping` | Roadmap Value Governance | Benefit story audit, evidence register, benefit gaps, coverage matrix, and mapping rules. | Governance/reviewer, contributor | Partly | Medium, source for evidence trust | Strong |
| `/review-pack/:id` | Review Pack | Saved cadence review launcher for timeline and scorecard artifacts. | Presenter, executive sponsor | Yes | High | Needs polish |
| `/settings` | Settings | Workspace preferences, timeline presets, scorecard thresholds, and risk settings. | Admin/reviewer | No | Low | Needs redesign |
| `**` | Wildcard Redirect | Sends unknown routes to timeline. | All users | Yes | Indirect | Strong |

## 4. Historical Cross-App UX Findings

Historical note: many P0/P1 findings in this section have been implemented or superseded. Use the "Current Backlog Status" section at the top before treating any historical finding as current work.

### Navigation and information architecture

- Finding: Timeline is correctly the default route, but the nav still gives "Dashboard" a generic label and equal conceptual weight.
  Why it matters: OutcomeLine should orient around roadmap value over time. "Dashboard" can imply a generic KPI product.
  Affected screens: App Shell, Executive Scorecard, Review Pack.
  Recommended direction: Rename and position the route as "Executive Scorecard" or "Value Scorecard" while keeping Timeline visibly primary.
  Priority: P1

- Finding: Executive Benefits and Roadmap Value Governance are both high-value but their relationship is not always obvious.
  Why it matters: Users need to understand that Benefits is the executive front door and Governance is the evidence/readiness workspace.
  Affected screens: Benefits, Outcome Mapping, Shell, Review Pack.
  Recommended direction: Add reciprocal labels and links that say Benefits is for executive narrative and Governance is for benefit story quality.
  Priority: P1

- Finding: Quick-create behavior in the shell can be ambiguous because the value button links to the library in some contexts but creates a timeline value item in another.
  Why it matters: Contributor trust depends on actions behaving predictably.
  Affected screens: App Shell, Timeline, Value Library.
  Recommended direction: Separate "Use Value Library" from "Capture Value Item" or make the tooltip and disabled states context-aware.
  Priority: P1

### Executive storytelling

- Finding: Some surfaces lead with metrics, filters, or operational controls before the top business takeaway.
  Why it matters: An executive must know the decision, benefit, readiness, and timing before inspecting mechanics.
  Affected screens: Executive Scorecard, Program Detail, Initiative Catalog, Program Gallery.
  Recommended direction: Put a compact executive readout above controls: value thesis, strongest outcome, evidence/readiness, next decision.
  Priority: P1

- Finding: Scorecard code contains timeline support and realization-review concepts, but the current routed template does not surface them clearly.
  Why it matters: The scorecard can feel like a KPI dashboard unless timeline-backed value delivery is visible.
  Affected screens: Executive Scorecard, Scorecard Presentation, Scorecard Capture.
  Recommended direction: Render a curated timeline/value realization section or remove stale computed concepts if not intended.
  Priority: P0

- Finding: Some labels still lean toward KPI mechanics rather than value-story language.
  Why it matters: OutcomeLine should show evidence-backed contribution, not imply external-system KPI ownership or direct causation.
  Affected screens: Executive Scorecard, Program Gallery, Value Library, Value Item Drawer, Settings.
  Recommended direction: Prefer "supported outcome", "evidence signal", "benefit readiness", and "validated/forecast contribution" over raw KPI-centric language.
  Priority: P1

### Timeline comprehension

- Finding: Timeline density handling is advanced, but label collisions and detail popovers can still overwhelm the first read.
  Why it matters: The timeline must remain the hero surface even for dense portfolios.
  Affected screens: Timeline, Timeline Presentation, Timeline Capture.
  Recommended direction: Strengthen marker prioritization, overflow summaries, compact legends, and drilldown hierarchy.
  Priority: P1

- Finding: Mobile timeline behavior shifts toward cards, which helps usability but can reduce the sense of value over time.
  Why it matters: Even on mobile, users should not lose chronology and delivery cadence.
  Affected screens: Timeline.
  Recommended direction: Add a compact time strip or mini-Gantt companion above mobile cards.
  Priority: P2

### Contributor workflow friction

- Finding: The value item drawer asks contributors to engage with title, outcome, quantification, confidence, evidence, KPI tags, mapping, workflow, notes, and dates in one long path.
  Why it matters: Contributors may abandon capture if they cannot save a credible first draft quickly.
  Affected screens: Value Item Creation Drawer, Timeline, Initiative Catalog, Value Library.
  Recommended direction: Create a fast path with required business title, outcome, timing, initiative, and confidence; reveal governance depth progressively.
  Priority: P1

- Finding: The Value Library is useful, but template management actions compete with contributor "use this" scanning.
  Why it matters: Contributors need the library to improve value language quickly, not feel like a taxonomy admin page.
  Affected screens: Managed Value Library.
  Recommended direction: Separate browse/use mode from manage-template mode, with edit/duplicate actions visually subordinate.
  Priority: P1

- Finding: Initiative Catalog filters are rich enough for power users but may dominate the default workflow.
  Why it matters: Contributors and reviewers should first see initiative value coverage and evidence gaps.
  Affected screens: Initiative Catalog.
  Recommended direction: Keep default filters focused on status, readiness, and attention; collapse advanced relationship/taxonomy filters.
  Priority: P1

### Data trust/evidence clarity

- Finding: OutcomeLine generally avoids fake certainty, but several screens still mix score, impact, forecast, evidence, and validation language tightly.
  Why it matters: Executives need to trust what is validated, forecast, at risk, or evidence-needed.
  Affected screens: Executive Scorecard, Timeline, Benefits, Program Detail, Governance.
  Recommended direction: Use a consistent four-state legend across executive and clean routes: validated, forecast, at risk, evidence-needed.
  Priority: P1

- Finding: Governance correctly separates generated guidance from persisted governance state, but the screen still uses "Repair Queue" language that can feel like task management.
  Why it matters: Governance should protect story quality, not become a ticket queue.
  Affected screens: Roadmap Value Governance.
  Recommended direction: Rename and structure repair areas as evidence guidance, benefit story gaps, and saved governance records.
  Priority: P1

### Visual consistency

- Finding: The application has strong modern components, but density varies sharply between executive surfaces and workbench/admin-like surfaces.
  Why it matters: Sudden shifts can make the app feel like several products stitched together.
  Affected screens: Program Detail, Initiative Catalog, Value Library, Settings.
  Recommended direction: Standardize section rhythm, card density, chip caps, and hierarchy tokens for working surfaces.
  Priority: P2

- Finding: Some button labels and controls use text where icon or compact controls would better fit repeated work.
  Why it matters: Tool-heavy surfaces should stay sleek and scan-friendly.
  Affected screens: Timeline, Program Detail, Initiative Catalog, Value Library.
  Recommended direction: Convert repeated row actions to compact icon+tooltip controls where the meaning is familiar and keep text for primary commands.
  Priority: P2

### Presentation/capture readiness

- Finding: Presentation and capture routes exist for timeline, scorecard, and benefits, but they need a unified slide-safety standard.
  Why it matters: Screenshot safety and presentation quality are first-class product requirements.
  Affected screens: All `/presentation/*` and `/capture/*` routes.
  Recommended direction: Define route-level rules for chrome, toolbar visibility, fixed palette, title/meta treatment, text caps, and overflow notes.
  Priority: P1

- Finding: Review Pack does not currently elevate Executive Benefits as a first-class review artifact.
  Why it matters: Benefits is the executive benefit-realization front door and should be part of saved review workflows.
  Affected screens: Review Pack, Benefits.
  Recommended direction: Add a benefits presentation/capture artifact alongside Timeline and Scorecard.
  Priority: P1

### Responsive/mobile usability

- Finding: Global search is hidden on mobile and some dense working surfaces rely on controls that are difficult to scan on small screens.
  Why it matters: Mobile may be used for hallway review, quick lookup, or contributor follow-up.
  Affected screens: Shell, Timeline, Initiative Catalog, Program Detail, Value Library.
  Recommended direction: Provide a mobile command/search entry and ensure dense filters become clear bottom-sheet or disclosure patterns.
  Priority: P2

- Finding: Clean routes are likely desktop-slide oriented, but capture routes still need explicit small-screen behavior.
  Why it matters: A user may open a capture URL on a laptop or tablet before pasting into a deck.
  Affected screens: Capture Timeline, Capture Dashboard, Capture Benefits.
  Recommended direction: Add responsive capture breakpoints with stable section order and no horizontal overflow.
  Priority: P2

### Terminology consistency

- Finding: The app alternates between "Impact Score", "Impact Index", KPI impact, outcome mapping, governance, repair, and realization workflow.
  Why it matters: Inconsistent terms make trust and workflow harder to learn.
  Affected screens: Timeline, Value Item Drawer, Program Gallery, Governance, Settings.
  Recommended direction: Establish a short terminology map and update UI labels to OutcomeLine's preferred business language.
  Priority: P1

- Finding: Login still uses legacy "Incremental Value Tracker" branding.
  Why it matters: First impression should preserve OutcomeLine's product identity.
  Affected screens: Login.
  Recommended direction: Replace legacy copy and initials with OutcomeLine branding and value-over-time positioning.
  Priority: P1

## 5. Historical Screen-by-Screen Backlog

Historical note: the tables in this section preserve useful UX critique, but many P0/P1 rows have already been implemented. Do not copy rows from this section into Codex prompts unless they match the current remaining backlog above or a fresh regression is verified.

### App Shell and Navigation — Global

#### Current UX Assessment
- What works well: The shell gives clear access to Timeline, Executive Benefits, Governance, Programs, Initiatives, Value Items, Presentation, and Settings. It recognizes compact presentation/capture contexts and keeps the app visually modern.
- What feels weak/confusing: "Dashboard" is generic, quick-create semantics vary by route, and search is not available in the compact mobile header.
- Where the screen may drift from product identity: Equal-weight dashboard/admin labels can make OutcomeLine feel like an operations console instead of a value-over-time storytelling app.

#### User Jobs
- Executive job-to-be-done: Find the roadmap, benefits, and scorecard quickly before or during a review.
- Contributor job-to-be-done: Capture or locate value items without hunting through navigation.
- Governance/reviewer job-to-be-done: Move between Benefits and Governance while preserving context.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| SHELL-01 | P1 | S | Rename Dashboard nav to Executive Scorecard. | Executives understand the screen is a value readout, not a generic dashboard. | Change nav label and related tooltip text from "Dashboard" to "Executive Scorecard" or "Value Scorecard". | Navigation uses the new label everywhere; route aliases remain unchanged; no generic dashboard copy appears in primary nav. | `apps/web/src/app/shell/shell.component.ts` |
| SHELL-02 | P1 | S | Clarify quick-create behavior. | Contributors know whether they are capturing value or opening the library. | Separate "Capture Value Item" from "Use Value Library" or make the tooltip and destination route-aware. | Quick action labels/tooltips match the action on every route; timeline create remains fast. | `apps/web/src/app/shell/shell.component.ts`, `apps/web/src/app/timeline/timeline.component.ts` |
| SHELL-03 | P2 | M | Add mobile search entry. | Reviewers can look up programs, initiatives, and value items during quick mobile checks. | Provide a compact search icon or command entry in the mobile shell. | Mobile widths expose search without crowding route navigation; result drawer remains usable. | `apps/web/src/app/shell/shell.component.ts`, `apps/web/src/app/global-search/*` |
| SHELL-04 | P2 | S | Add Benefits/Governance relationship hints. | Users understand which surface is the executive front door and which is the evidence workspace. | Add concise hover/subtitle copy or nav grouping that pairs Executive Benefits with Roadmap Value Governance. | Nav copy reinforces Benefits as board narrative and Governance as story quality; no admin-console wording. | `apps/web/src/app/shell/shell.component.ts` |

### Global Search — App Shell Command Bar

#### Current UX Assessment
- What works well: Global Search spans programs, initiatives, and value items, and it can focus matching items on the timeline.
- What feels weak/confusing: Search results open an edit-capable drawer quickly, which can feel like a hidden admin surface.
- Where the screen may drift from product identity: If editing dominates search, it becomes a data-management tool instead of a continuity tool for value stories.

#### User Jobs
- Executive job-to-be-done: Locate a program or value item during a review and understand its business relevance.
- Contributor job-to-be-done: Find the right record and update it when necessary.
- Governance/reviewer job-to-be-done: Trace a value claim back to program, initiative, and evidence context.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| SEARCH-01 | P1 | M | Make search read-first by default. | Users can inspect context safely before editing. | Open a read-oriented detail state first, with a distinct "Edit details" action for contributors. | Selecting a result shows value thesis, relationship, readiness, and source route before forms. | `apps/web/src/app/global-search/*` |
| SEARCH-02 | P2 | S | Show why each result matched. | Users trust search results faster. | Add small match hints such as "Program sponsor", "Value title", "Outcome", or "Initiative". | Each result exposes one concise match reason without increasing row height substantially. | `apps/web/src/app/global-search/global-search.component.ts` |
| SEARCH-03 | P2 | M | Improve drilldown continuity. | Reviewers can move from search to the correct screen without losing context. | Preserve result focus across Timeline, Program Detail, and Initiative Catalog when possible. | Result navigation highlights the selected entity and provides a clear back/close path. | `apps/web/src/app/global-search/*`, `apps/web/src/app/timeline/*`, `apps/web/src/app/program-detail/*` |

### Login — `/login`

#### Current UX Assessment
- What works well: The login surface is visually polished and provides a clear authentication entry.
- What feels weak/confusing: It still uses legacy "Incremental Value Tracker" and "IV" identity, and the hero image depends on an external Wikimedia URL.
- Where the screen may drift from product identity: Legacy naming weakens OutcomeLine's executive storytelling promise before users enter the app.

#### User Jobs
- Executive job-to-be-done: Sign in and immediately recognize OutcomeLine as the roadmap value review product.
- Contributor job-to-be-done: Access the workspace without confusion about environment or credentials.
- Governance/reviewer job-to-be-done: Confirm they are entering the right evidence/readiness workspace.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| LOGIN-01 | P1 | S | Replace legacy branding. | First impression matches the product identity. | Change "Incremental Value Tracker" and "IV" to OutcomeLine naming and the OL logo mark. | Login uses OutcomeLine naming consistently; no legacy product name appears. | `apps/web/src/app/login/login.component.ts`, `apps/web/src/app/login/login.component.html` |
| LOGIN-02 | P2 | S | Remove external hero dependency. | Login remains stable and presentation-safe offline. | Use a local asset, generated asset, or CSS/photo fallback that does not rely on a remote URL. | Login renders cleanly without network access; visual tone remains aerospace/manufacturing appropriate. | `apps/web/src/app/login/login.component.ts`, assets if added |
| LOGIN-03 | P2 | S | Clarify demo/auth states. | Users understand whether a failure is credentials, API, or demo configuration. | Make error copy concise and business-safe without implementation jargon. | Failed login states provide one clear next action and do not expose technical noise. | `apps/web/src/app/login/login.component.ts` |

### Timeline / Roadmap Gantt — `/timeline`

#### Current UX Assessment
- What works well: Timeline is correctly the default and hero surface. It shows initiatives, value markers, decision context, operational pressure, changed-since-review cues, density handling, drilldowns, and value capture.
- What feels weak/confusing: Advanced controls, popovers, and edit affordances can compete with the 10-second executive read. Detail popovers sometimes expose too much mechanics before the value consequence. Mobile cards reduce timeline comprehension.
- Where the screen may drift from product identity: If filters, edit controls, and marker density dominate, the hero roadmap can feel like a planning board instead of value over time.

#### User Jobs
- Executive job-to-be-done: Understand what business value is arriving over time, what is at risk, and what decision is needed next.
- Contributor job-to-be-done: Add or refine initiatives and value items without leaving the roadmap context.
- Governance/reviewer job-to-be-done: Verify that value markers have credible confidence, evidence, ownership, and review readiness.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| TL-01 | P1 | M | Strengthen executive first-read hierarchy. | Executives see the top takeaway before controls. | Promote a compact "what changed / what is next / what needs decision" strip directly above the Gantt and visually subordinate secondary filters. | Above the fold includes 1-3 business takeaways, date scope, and decision cue before advanced controls. | `apps/web/src/app/timeline/timeline.component.ts`, `apps/web/src/app/timeline/timeline.component.css` |
| TL-02 | P1 | M | Simplify marker drilldown default state. | Users understand business consequence before evidence mechanics. | In marker popovers, lead with outcome, readiness state, evidence status, next decision, and owner; move detailed tags/edit fields behind disclosure. | Popover first viewport fits without scrolling and answers outcome, timing, evidence, decision, and owner. | `apps/web/src/app/timeline/timeline.component.ts`, `apps/web/src/app/timeline/timeline.component.css` |
| TL-03 | P1 | L | Improve dense Gantt label collision strategy. | Dense portfolios remain presentation-readable. | Add prioritization rules for labels, marker clustering, and overflow summaries by value magnitude/readiness/review relevance. | Dense timelines do not overlap labels; hidden markers are summarized with a clear count and meaning. | `apps/web/src/app/timeline/timeline.component.ts`, `apps/web/src/app/timeline/timeline-density.service.ts`, `apps/web/src/app/timeline/timeline.component.css` |
| TL-04 | P2 | S | Normalize impact terminology. | Users learn one trust model. | Replace "Impact Score" references with "Impact Index" or the chosen OutcomeLine term. | Timeline and edit popovers use one term consistently. | `apps/web/src/app/timeline/timeline.component.ts` |
| TL-05 | P2 | M | Preserve chronology on mobile. | Mobile users still perceive value over time. | Add a compact quarter strip or mini-Gantt above mobile upcoming cards. | Mobile timeline shows temporal context plus cards without horizontal overflow. | `apps/web/src/app/timeline/timeline.component.ts`, `apps/web/src/app/timeline/timeline.component.css` |
| TL-06 | P2 | M | Separate executive review mode from edit mode visually. | Working edits do not pollute review readability. | Make edit controls visually quiet until Edit Mode is active and keep review mode optimized for scan. | In non-edit mode, add/edit controls are not visually dominant; edit mode remains discoverable. | `apps/web/src/app/timeline/timeline.component.ts`, `apps/web/src/app/timeline/timeline.component.css` |

### Timeline Presentation — `/presentation/timeline`

#### Current UX Assessment
- What works well: The route is dedicated, slide-like, and curated around executive decisions, pressure, lanes, markers, and legend.
- What feels weak/confusing: Presentation mode still exposes utility toolbar behavior and needs explicit overflow, text cap, and slide-fit guarantees.
- Where the screen may drift from product identity: If the slide becomes a screenshot of a working tool, it loses presentation quality.

#### User Jobs
- Executive job-to-be-done: Read the roadmap story in a board/deck context without interaction.
- Contributor job-to-be-done: Share a clean roadmap artifact without manual cleanup.
- Governance/reviewer job-to-be-done: Ensure forecast/readiness/evidence language remains visible and safe.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| TLP-01 | P1 | M | Make toolbar slide-safe. | Presenters do not accidentally capture controls. | Keep toolbar outside the slide frame and hide it under print/capture CSS. | Browser print/screenshot of the slide area contains no utility buttons. | `apps/web/src/app/timeline/presentation.component.ts`, `apps/web/src/app/timeline/presentation.component.css` |
| TLP-02 | P1 | M | Add clear slide metadata. | Viewers understand scope, date, and generated context. | Standardize title, subtitle, date generated, filter scope, and evidence legend. | Slide includes readable scope/date and trust-state legend at 16:9. | `apps/web/src/app/timeline/presentation.component.ts`, `apps/web/src/app/timeline/presentation.component.css` |
| TLP-03 | P2 | M | Define overflow behavior for dense roadmaps. | Dense data stays polished. | Add maximum visible lanes/markers and a concise "additional value items summarized" treatment. | Dense portfolios do not produce overlapping labels or off-slide content. | `apps/web/src/app/timeline/presentation.component.ts` |

### Timeline Capture — `/capture/timeline`

#### Current UX Assessment
- What works well: Capture mode is designed to remove app chrome and create a clean timeline artifact.
- What feels weak/confusing: Capture rules should be explicit and tested for light palette, print behavior, and no hidden working controls.
- Where the screen may drift from product identity: If capture output varies by viewport or includes controls, it stops being deck-safe.

#### User Jobs
- Executive job-to-be-done: Receive a clean pasted artifact that reads as a OutcomeLine roadmap.
- Contributor job-to-be-done: Generate a screenshot without manual cropping.
- Governance/reviewer job-to-be-done: Preserve trust-state language in static output.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| TLC-01 | P1 | S | Guarantee no working chrome. | Captures remain executive-safe. | Audit capture route selectors so no toolbar, edit action, or shell element appears. | `/capture/timeline` contains only slide/capture content across desktop widths. | `apps/web/src/app/timeline/presentation.component.ts`, `apps/web/src/app/timeline/presentation.component.css`, `apps/web/src/app/shell/*` |
| TLC-02 | P2 | S | Add capture-safe title/subtitle treatment. | Pasted images retain context. | Use the same title, scope, generated date, and legend treatment as presentation mode. | Captured image is understandable without surrounding app context. | `apps/web/src/app/timeline/presentation.component.ts` |
| TLC-03 | P2 | M | Add print/page sizing rules. | Users can save PDF or paste without layout breaks. | Add print CSS for fixed light palette, page size, and no horizontal overflow. | Browser print preview produces a stable one-page or intentional multi-page artifact. | `apps/web/src/app/timeline/presentation.component.css` |

### Executive Scorecard — `/dashboard`, `/dashboard/executive`, `/executive-scorecard`

#### Current UX Assessment
- What works well: The scorecard has executive brief copy, portfolio value rollups, enterprise priority cards, outcome influence summary, program drivers, filters, and detail drawers.
- What feels weak/confusing: It still feels closest to a generic dashboard because KPI/status cards dominate early. The TypeScript builds timeline snapshot, briefing queue, and realization-review models, but the current template does not visibly render those supporting surfaces.
- Where the screen may drift from product identity: If it remains KPI-forward, it can compete with or bury the timeline hero instead of explaining value delivery over time.

#### User Jobs
- Executive job-to-be-done: Understand portfolio value, benefit readiness, value needing attention, and the next sponsor decision.
- Contributor job-to-be-done: See which claims need better evidence or readiness work.
- Governance/reviewer job-to-be-done: Verify that scorecard claims connect to timeline, evidence, and benefit review posture.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| SCORE-01 | P0 | M | Restore visible timeline/value support. | Scorecard shows value delivery over time instead of only summary metrics. | Render the existing timeline snapshot/support component or remove stale computed model if intentionally unused. | Scorecard includes a visible timeline-backed section that answers recent, upcoming, at-risk, and evidence-needed value. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.html`, `apps/web/src/app/executive-scorecard/executive-scorecard.component.ts`, `apps/web/src/app/executive-scorecard/scorecard-timeline-support.component.ts` |
| SCORE-02 | P1 | M | Promote benefit readiness above KPI detail. | Executives know what can be briefed, what is forecast, and what needs evidence. | Move readiness/evidence posture into the first executive brief area before detailed priority or KPI grids. | First viewport distinguishes validated, forecast, at-risk, and evidence-needed value. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.html`, `apps/web/src/app/executive-scorecard/executive-scorecard.component.css` |
| SCORE-03 | P1 | S | Rename dashboard-facing language. | Product feels like OutcomeLine, not a generic KPI dashboard. | Use "Executive Scorecard" in headers, nav labels, export labels, and review pack cards. | No primary UI label calls the routed scorecard simply "Dashboard" except in route compatibility docs. | `apps/web/src/app/executive-scorecard/*`, `apps/web/src/app/shell/shell.component.ts`, `apps/web/src/app/review-pack/review-pack.component.ts` |
| SCORE-04 | P1 | M | Reintroduce realization review with safer language. | Reviewers can see benefit review readiness without control-tower/admin framing. | If using the existing realization review component, rename "Realization Control Tower" and place it below the executive brief as readiness support. | Review queue language avoids "control tower" and task-board framing; saved/review-ready states are clear. | `apps/web/src/app/executive-scorecard/value-realization-review.component.ts`, `apps/web/src/app/executive-scorecard/executive-scorecard.component.html` |
| SCORE-05 | P2 | S | Soften management actions. | Executive surfaces stay uncluttered. | Rename "Manage Realization Reviews" to "Record Realization Review" or move it into a reviewer action group. | Top-level actions read as review support, not administration. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.html` |

### Scorecard Presentation — `/presentation/dashboard`

#### Current UX Assessment
- What works well: The same scorecard component supports a clean presentation mode and can reuse executive summary data.
- What feels weak/confusing: The route inherits scorecard hierarchy issues and needs a dedicated slide composition rather than a compressed working dashboard.
- Where the screen may drift from product identity: A KPI-forward slide can make OutcomeLine look like a generic dashboard tool.

#### User Jobs
- Executive job-to-be-done: See the board-level value posture and next decision in one slide.
- Contributor job-to-be-done: Provide a scorecard artifact without manual editing.
- Governance/reviewer job-to-be-done: Preserve validation/evidence caveats in static form.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| SCOREP-01 | P1 | M | Create slide-specific scorecard hierarchy. | Scorecard slide tells a value story quickly. | Compose slide around executive brief, readiness/attention strip, timeline support, and top program drivers. | `/presentation/dashboard` fits in 16:9 and answers what value arrived, what is next, what needs action. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.html`, `apps/web/src/app/executive-scorecard/executive-scorecard.component.css` |
| SCOREP-02 | P1 | S | Hide edit and drilldown controls. | Captures are board-safe. | Suppress export, filter, drawer, edit, and management controls in presentation mode unless explicitly in presenter toolbar. | Slide content contains no working controls. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.html` |
| SCOREP-03 | P2 | S | Add scope/date/evidence legend. | Viewers can trust the artifact after it leaves the app. | Add generated date, selected scope, and forecast/readiness legend. | Slide remains understandable as a standalone image. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.html` |

### Scorecard Capture — `/capture/dashboard`

#### Current UX Assessment
- What works well: Capture routing exists and can use scorecard data for screenshot/PDF workflows.
- What feels weak/confusing: Capture needs explicit layout and print rules once the scorecard hierarchy is corrected.
- Where the screen may drift from product identity: If capture includes dense KPI grids or drawers, it will feel like exported admin data.

#### User Jobs
- Executive job-to-be-done: Receive a clean scorecard image with business value posture.
- Contributor job-to-be-done: Produce a capture without manual cropping or cleanup.
- Governance/reviewer job-to-be-done: Keep caveats and readiness states visible.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| SCOREC-01 | P1 | M | Apply capture-specific scorecard layout. | Capture output is deck-ready. | Reuse the slide-specific hierarchy with print-safe spacing and no interactive controls. | `/capture/dashboard` renders a stable clean artifact at common desktop and tablet widths. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.css` |
| SCOREC-02 | P2 | S | Add fixed light palette. | Captures paste cleanly into PowerPoint. | Ensure capture mode does not depend on theme or shell background. | Capture output has consistent contrast in light-mode screenshots and print preview. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.css` |
| SCOREC-03 | P2 | M | Define page-break behavior. | PDF capture does not split key cards awkwardly. | Add print rules for executive brief, score strip, and program driver sections. | Print preview keeps key sections together or breaks intentionally. | `apps/web/src/app/executive-scorecard/executive-scorecard.component.css` |

### Executive Benefit Summary — `/benefits`

#### Current UX Assessment
- What works well: Benefits is correctly positioned as the executive benefit-realization front door. It separates briefing note, decision snapshot, ready versus validating value, portfolio summary, areas, claim readiness, and attention.
- What feels weak/confusing: The page can become dense because it includes board narrative, claim lanes, detail drawer, evidence, source signals, and attention in one route.
- Where the screen may drift from product identity: If claim mechanics dominate, the screen becomes an evidence register instead of an executive benefit story.

#### User Jobs
- Executive job-to-be-done: Know which benefits are ready to brief, forecast, at risk, or need validation.
- Contributor job-to-be-done: Understand what evidence is missing to improve benefit readiness.
- Governance/reviewer job-to-be-done: Confirm benefit claims remain attribution-safe and evidence-backed.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| BEN-01 | P1 | M | Add top 3 executive takeaways. | Executives understand the benefit story in 10 seconds. | Lead with three concise takeaways: ready to brief, needs validation, sponsor action/decision. | First viewport contains clear takeaways before claim lane detail. | `apps/web/src/app/benefits/benefits.component.ts` |
| BEN-02 | P1 | M | Reduce claim lane density. | Users can scan readiness without reading every claim. | Show primary claim title, benefit state, evidence status, and next action; move deep details into drawer. | Claim lanes remain legible with many claims and do not exceed intended card density. | `apps/web/src/app/benefits/benefits.component.ts`, `apps/web/src/app/benefits/benefits.component.css` |
| BEN-03 | P1 | S | Clarify relationship to Governance. | Users know where to fix story quality. | Add one concise link/copy pattern: "Use Roadmap Value Governance to repair evidence and mapping gaps." | Benefits remains the front door; Governance is clearly the quality workspace. | `apps/web/src/app/benefits/benefits.component.ts`, `apps/web/src/app/outcome-mapping/*` |
| BEN-04 | P2 | S | Add generated/scope metadata to working view. | Benefit numbers and states have context. | Show date generated, portfolio scope, and filtered conditions near the brief. | Users can screenshot the top area and preserve context. | `apps/web/src/app/benefits/benefits.component.ts` |
| BEN-05 | P2 | M | Make evidence drawer more executive-readable. | Reviewers see why a claim is credible without decoding raw signals. | Group drawer content into business outcome, evidence basis, attribution caveat, next proof step. | Drawer avoids raw implementation terms and keeps evidence caveats prominent. | `apps/web/src/app/benefits/benefits.component.ts` |

### Benefits Presentation — `/presentation/benefits`

#### Current UX Assessment
- What works well: The board view is a strong clean artifact with narrative, decision snapshot, and ready/validating value.
- What feels weak/confusing: Dense benefit portfolios can produce too much text for one slide.
- Where the screen may drift from product identity: Too many claim details can make a board artifact feel like a report dump.

#### User Jobs
- Executive job-to-be-done: Read benefit realization posture in a board slide.
- Contributor job-to-be-done: Share an executive-ready benefits artifact.
- Governance/reviewer job-to-be-done: Preserve caveats and readiness states.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| BENP-01 | P1 | M | Add slide text caps. | The board slide stays legible. | Limit visible benefit claims and add a summarized overflow note by readiness state. | `/presentation/benefits` does not overflow at 16:9 with dense data. | `apps/web/src/app/benefits/benefits.component.ts`, `apps/web/src/app/benefits/benefits.component.css` |
| BENP-02 | P2 | S | Standardize slide metadata. | Slide can stand alone in a deck. | Add consistent title, date, scope, and readiness legend treatment. | Slide metadata matches timeline and scorecard presentation routes. | `apps/web/src/app/benefits/benefits.component.ts` |
| BENP-03 | P2 | S | Hide all working controls. | Artifact is screenshot-safe. | Audit presentation route for buttons, drawers, and hover-only details. | Slide contains no edit, filter, or manage controls. | `apps/web/src/app/benefits/benefits.component.ts`, `apps/web/src/app/benefits/benefits.component.css` |

### Benefits Capture — `/capture/benefits`

#### Current UX Assessment
- What works well: The capture route provides a fuller clean readout than the board slide.
- What feels weak/confusing: It needs explicit page-break and capture sizing rules for longer benefit summaries.
- Where the screen may drift from product identity: If it becomes a long report, it loses presentation quality.

#### User Jobs
- Executive job-to-be-done: Receive a clean benefit summary that can be pasted or saved.
- Contributor job-to-be-done: Capture evidence-backed benefit posture without manual cleanup.
- Governance/reviewer job-to-be-done: Keep readiness and attribution caveats visible.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| BENC-01 | P1 | M | Add capture layout rules. | Longer benefits output remains usable. | Define section order, page breaks, and maximum card density for capture mode. | Print preview and screenshots avoid awkward splits and horizontal overflow. | `apps/web/src/app/benefits/benefits.component.css` |
| BENC-02 | P2 | S | Preserve clean route context. | Captures remain understandable outside the app. | Show date, scope, and readiness legend in capture mode. | Capture output has visible context without app chrome. | `apps/web/src/app/benefits/benefits.component.ts` |
| BENC-03 | P2 | M | Validate light palette and contrast. | PowerPoint paste quality improves. | Ensure capture mode has fixed background, high contrast labels, and print-friendly chips. | Captured image is readable at slide size. | `apps/web/src/app/benefits/benefits.component.css` |

### Program Gallery — `/programs`

#### Current UX Assessment
- What works well: Program cards communicate objective, sponsor, area, timeline, initiatives, value items, confidence, risk, value, and mini timelines.
- What feels weak/confusing: Card metrics can compete with the program value thesis. KPI impact language can overemphasize measurement mechanics.
- Where the screen may drift from product identity: It can read as a portfolio admin list if business outcomes and evidence readiness are not visually dominant.

#### User Jobs
- Executive job-to-be-done: Scan programs and decide which value story needs attention or review.
- Contributor job-to-be-done: Find the right program to update initiatives and value items.
- Governance/reviewer job-to-be-done: Identify programs with weak evidence or review readiness.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| PG-01 | P1 | M | Promote program value thesis on cards. | Executives understand why each program matters. | Add a concise business value thesis line above metrics and reduce secondary metadata weight. | Each card's first read is objective, value thesis, readiness, and next review cue. | `apps/web/src/app/program-gallery/program-gallery.component.ts`, `apps/web/src/app/program-gallery/program-gallery.component.css` |
| PG-02 | P1 | S | Replace KPI impact language. | Program scan stays attribution-safe. | Change "KPI impact" style labels to "supported outcomes" or "outcome signals" where appropriate. | Card copy avoids implying OutcomeLine owns KPI baselines or direct causation. | `apps/web/src/app/program-gallery/program-gallery.component.ts` |
| PG-03 | P1 | M | Add evidence/readiness chip. | Reviewers quickly see which programs are executive-ready. | Add a compact readiness state derived from evidence and benefit readiness. | Cards distinguish ready, validating, at-risk, and evidence-needed states. | `apps/web/src/app/program-gallery/program-gallery.component.ts` |
| PG-04 | P2 | M | Improve search/sort explanation. | Users understand portfolio ordering. | Label sorting around executive review needs, not admin fields. | Sort/filter controls use business-facing terms and do not dominate the header. | `apps/web/src/app/program-gallery/program-gallery.component.ts` |

### Program Detail — `/programs/:programId`

#### Current UX Assessment
- What works well: This is one of the best-aligned screens. It combines executive recommendation, value review, proof package, realization posture, initiatives, hierarchy, evidence matrix, and next proof questions.
- What feels weak/confusing: The page is dense and can make filters, hierarchy management, and evidence matrices compete with the first-screen executive workbench.
- Where the screen may drift from product identity: If the matrix, hierarchy organizer, and controls dominate, Program Detail can become a governance dashboard instead of a business value workbench.

#### User Jobs
- Executive job-to-be-done: Understand the program's value thesis, strongest outcomes, evidence gaps, and next review decision.
- Contributor job-to-be-done: Update initiative/value details and understand where the story is weak.
- Governance/reviewer job-to-be-done: Validate evidence readiness, attribution posture, and benefit coverage.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| PD-01 | P1 | M | Build a compact first-screen scan path. | Executives get the business story before workbench mechanics. | Arrange decision panel, top outcomes, evidence readiness, and next proof question above filters and matrices. | First viewport answers value thesis, strongest outcome, readiness, attention, and next decision. | `apps/web/src/app/program-detail/program-detail.component.ts`, `apps/web/src/app/program-detail/program-detail-workbench.css` |
| PD-02 | P1 | M | Move hierarchy organizer behind manage intent. | Workbench stays executive-readable. | Keep hierarchy management accessible but visually subordinate under "Manage structure" or a secondary section. | Default read view emphasizes story and evidence over structural editing. | `apps/web/src/app/program-detail/program-detail.component.ts` |
| PD-03 | P1 | M | Reframe evidence matrix around readiness. | Reviewers see trust gaps without decoding a score table. | Make the matrix first show benefit/story readiness, evidence strength, and attribution caveat; keep lower-level details expandable. | Matrix rows use business language and clear trust states. | `apps/web/src/app/program-detail/program-detail.component.ts`, `apps/web/src/app/program-detail/program-detail-proof-row.component.ts` |
| PD-04 | P2 | S | Reduce sticky toolbar weight. | Page feels less like an admin console. | Make workbench filters visually quieter after the first-screen executive summary. | Filters remain usable but do not dominate scroll position. | `apps/web/src/app/program-detail/program-detail-workbench.css` |
| PD-05 | P2 | M | Add presentation-safe program snapshot option. | Program Detail can support executive review without ad hoc screenshots. | Add a clean top-section capture layout or link to a future program review artifact. | Program Detail top area can be screenshotted without controls or cramped content. | `apps/web/src/app/program-detail/*` |

### Initiative Catalog — `/initiatives`

#### Current UX Assessment
- What works well: The route provides broad initiative visibility, grouping, value coverage, readiness, evidence, relationships, and a detailed drawer.
- What feels weak/confusing: Advanced filters and controls can dominate the default scan. The detail drawer is powerful but can feel form-heavy before the initiative value headline is fully understood.
- Where the screen may drift from product identity: It can become a project catalog if initiative delivery mechanics appear before business consequence and value coverage.

#### User Jobs
- Executive job-to-be-done: Understand which initiatives drive value, which need evidence, and which require attention.
- Contributor job-to-be-done: Find an initiative, add or edit value items, and understand coverage gaps.
- Governance/reviewer job-to-be-done: Check readiness, relationships, and value item coverage.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| INIT-01 | P1 | M | Separate default scan from advanced filters. | Users see value coverage before filter complexity. | Keep status/readiness/attention filters visible and collapse taxonomy/relationship filters behind advanced controls. | Default viewport shows initiative groups and value readiness without a large filter wall. | `apps/web/src/app/initiatives/initiatives.component.html`, `apps/web/src/app/initiatives/initiatives.component.css` |
| INIT-02 | P1 | M | Lead drawer with value headline. | Users understand business consequence before forms. | Put initiative value headline, supported outcome, readiness, evidence gap, and next proof step at drawer top. | Drawer first screen answers why the initiative matters and what proof is needed. | `apps/web/src/app/initiatives/initiatives.component.html` |
| INIT-03 | P1 | M | Add low-friction value gap actions. | Contributors can repair coverage quickly. | Where an initiative lacks value items or evidence, show one clear "Add value item" or "Use template" action. | Gap states explain the business consequence and provide one primary action. | `apps/web/src/app/initiatives/initiatives.component.ts`, `apps/web/src/app/value-library/*` |
| INIT-04 | P2 | S | Cap chips and relationship rows. | Cards stay scannable. | Limit visible chips and relationships on tiles, with overflow count or drawer detail. | Initiative cards remain uniform and do not stretch unpredictably. | `apps/web/src/app/initiatives/initiatives.component.html`, `apps/web/src/app/initiatives/initiatives.component.css` |
| INIT-05 | P2 | M | Add visual regression coverage. | Future polish does not regress layout. | Create focused screenshot coverage for dense, empty, mobile, and drawer states. | Tests or documented visual checks cover the major Initiative Catalog states. | `apps/web/src/app/initiatives/*`, test files if added later |

### Managed Value Library — `/library`, `/library/value-items`

#### Current UX Assessment
- What works well: The library provides taxonomy, templates, preview, search/filter, use-template flow, and starter governance mapping.
- What feels weak/confusing: Contributor template use and template management share the same visual weight. Collapsed category behavior and dense metadata can make the library feel more administrative than assistive.
- Where the screen may drift from product identity: It can become a taxonomy manager unless templates primarily help contributors write better business value language.

#### User Jobs
- Executive job-to-be-done: Indirect; trust that value language is consistent and executive-readable.
- Contributor job-to-be-done: Find a strong value pattern and add it to an initiative quickly.
- Governance/reviewer job-to-be-done: Maintain categories, evidence expectations, and mapping quality.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| LIB-01 | P1 | M | Separate contributor use mode from manage mode. | Contributors find and use templates faster. | Make "Use template" the primary row action and move edit/duplicate/delete behind a manage mode or secondary menu. | Default library view is optimized for browsing and using templates, not administration. | `apps/web/src/app/value-library/value-library.component.ts`, `apps/web/src/app/value-library/value-library.component.css` |
| LIB-02 | P1 | S | Improve initial category scan. | Library does not feel empty or collapsed. | Keep top categories expanded, show category counts clearly, or remember last open category. | First load exposes useful templates without requiring category expansion. | `apps/web/src/app/value-library/value-library.component.ts` |
| LIB-03 | P1 | M | Make template rows one-line-first. | Contributors can scan business value language quickly. | Show title, outcome pattern, readiness/evidence expectation, and Use action; move metadata into preview. | Rows remain compact; supporting metadata is available but visually subordinate. | `apps/web/src/app/value-library/value-library.component.ts`, `apps/web/src/app/value-library/value-library.component.css` |
| LIB-04 | P2 | M | Allow mapping refinement during use-template flow. | Contributors can accept a template without losing governance quality. | Add a lightweight edit option for starter mapping before creating the value item or clearly route to full drawer after create. | Use flow supports accept, edit, and skip without becoming form-heavy. | `apps/web/src/app/value-library/value-library.component.ts` |
| LIB-05 | P2 | S | Replace KPI-heavy labels where possible. | Library teaches safer value language. | Prefer "outcome indicators" or "supporting measures" when exact KPI ownership is not needed. | Template browse copy avoids implying direct KPI causation. | `apps/web/src/app/value-library/value-library.component.ts` |

### Value Item Creation Drawer — Shared Drawer

#### Current UX Assessment
- What works well: The drawer is comprehensive and aligned with OutcomeLine's model: timing, initiative, title, outcome, category, impact, confidence, evidence, indicators, suggested mapping, and realization workflow.
- What feels weak/confusing: The flow is too long for a contributor who just needs to capture a credible value item quickly. Suggested Outcome Mapping and Value Realization Workflow can feel like two different governance systems.
- Where the screen may drift from product identity: If the drawer feels like a compliance form, contributors will avoid capturing value early.

#### User Jobs
- Executive job-to-be-done: Indirect; receive better-written, better-evidenced value items later.
- Contributor job-to-be-done: Capture a value claim quickly and improve it over time.
- Governance/reviewer job-to-be-done: Ensure claims have enough evidence, confidence, and mapping context for benefit readiness.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| VID-01 | P1 | M | Create progressive fast-capture flow. | Contributors can save credible value items without fatigue. | Make required path title, outcome, initiative, timing, confidence, and category; move evidence/mapping/finance detail behind "Strengthen readiness". | A new value item can be saved from the first drawer viewport with clear optional enrichment. | `apps/web/src/app/timeline/value-entry-drawer.component.ts`, `apps/web/src/app/timeline/value-entry-drawer.component.css` |
| VID-02 | P1 | M | Merge mapping mental models. | Contributors understand one governance path. | Combine Suggested Outcome Mapping and Value Realization Workflow into one "Benefit readiness" area with accept/edit/skip states. | Drawer no longer presents two competing mapping sections; saved state and suggestions are distinct. | `apps/web/src/app/timeline/value-entry-drawer.component.ts` |
| VID-03 | P1 | S | Reword skipped mapping copy. | Users do not think skipped mapping is failure or hidden admin work. | Replace "Outcome Mapping skipped" language with "Roadmap Value Governance can review this later" or similar. | Skip state is plain business language and points to Governance as quality workspace. | `apps/web/src/app/timeline/value-entry-drawer.component.ts` |
| VID-04 | P1 | M | Adapt evidence fields to value type. | Forms stay low-friction and trustworthy. | Keep qualitative fields light, show quantification only when the category/subtype needs it, and explain optionality. | Drawer does not ask for unnecessary numeric precision on qualitative value items. | `apps/web/src/app/timeline/value-entry-drawer.component.ts` |
| VID-05 | P2 | S | Normalize KPI tag language. | Contributors write attribution-safe value. | Rename "KPI tags" to "Outcome indicators" or "Supporting measures" where appropriate. | Drawer avoids implying OutcomeLine directly owns KPI measurement. | `apps/web/src/app/timeline/value-entry-drawer.component.ts` |

### Roadmap Value Governance — `/outcome-mapping`

#### Current UX Assessment
- What works well: The route is correctly framed as Roadmap Value Governance, with benefit story audit, repair guidance, benefit gaps, evidence register, coverage matrix, and mapping rules. It explicitly separates generated suggestions from persisted governance records.
- What feels weak/confusing: "Repair Queue" can feel like task/ticket language. Coverage and audit details may become dense without a stronger benefit-story scan path.
- Where the screen may drift from product identity: The route should protect evidence quality and attribution safety, not become generic workflow administration.

#### User Jobs
- Executive job-to-be-done: Indirect; trust that benefit claims are ready, caveated, and evidence-backed.
- Contributor job-to-be-done: Understand what value story gap to fix next.
- Governance/reviewer job-to-be-done: Audit benefit story quality, distinguish suggestions from saved records, and guide repairs without creating tasks.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| GOV-01 | P1 | M | Reframe repair language. | Governance feels like story-quality guidance, not tickets. | Rename "Repair Queue" to "Evidence Repair Guidance" or "Value Story Readiness" and update action verbs. | No tab or primary heading suggests generic task/ticket workflow. | `apps/web/src/app/outcome-mapping/outcome-mapping.component.html`, `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts` |
| GOV-02 | P1 | M | Strengthen suggested vs persisted split. | Users trust what is saved and what is generated guidance. | Use distinct section headers, badges, and explanatory copy for persisted records versus generated recommendations. | Each guidance card clearly states whether it is saved governance state or generated suggestion. | `apps/web/src/app/outcome-mapping/outcome-mapping.component.html` |
| GOV-03 | P1 | M | Simplify Benefit Story Audit cards. | Reviewers see the value story gap quickly. | Structure cards as investment, expected benefit, evidence basis, attribution caveat, next readiness step. | Audit card first read answers story completeness and next readiness step. | `apps/web/src/app/outcome-mapping/outcome-mapping.component.html`, `apps/web/src/app/outcome-mapping/outcome-mapping.component.css` |
| GOV-04 | P2 | M | Make Coverage Matrix more visual. | Users identify gaps faster. | Use compact heatmap/readiness cells rather than dense text rows where possible. | Matrix highlights coverage gaps and evidence maturity at a glance. | `apps/web/src/app/outcome-mapping/outcome-mapping.component.html`, `apps/web/src/app/outcome-mapping/outcome-mapping.component.css` |
| GOV-05 | P2 | S | Add drillback breadcrumbs. | Users can repair gaps in the right source context. | Add clear links back to Benefits, Program Detail, Initiative, or Value Item source. | Each gap/guidance item has one obvious source path. | `apps/web/src/app/outcome-mapping/outcome-mapping.component.ts` |

### Review Pack — `/review-pack/:id`

#### Current UX Assessment
- What works well: Review Pack gives saved cadence context and launches timeline and scorecard presentation/capture artifacts.
- What feels weak/confusing: Executive Benefits is not currently first-class in the review artifact list, and scorecard language still uses dashboard framing.
- Where the screen may drift from product identity: A review pack that omits Benefits underplays benefit realization and makes the review feel more like a status meeting.

#### User Jobs
- Executive job-to-be-done: Open a saved review and move through the right executive artifacts.
- Contributor job-to-be-done: Prepare the right deck/capture links for a review.
- Governance/reviewer job-to-be-done: Confirm review artifacts reflect current evidence and benefit readiness.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| RP-01 | P1 | M | Add Executive Benefits artifact. | Review pack covers the benefit-realization front door. | Add Benefits presentation and capture links alongside Timeline and Executive Scorecard. | Review pack includes `/presentation/benefits` and `/capture/benefits` artifacts with saved context where available. | `apps/web/src/app/review-pack/review-pack.component.ts`, route/query handling if needed |
| RP-02 | P1 | S | Rename Dashboard card to Executive Scorecard. | Review flow uses OutcomeLine language. | Update artifact card labels and descriptions. | No review pack card uses generic dashboard wording. | `apps/web/src/app/review-pack/review-pack.component.ts` |
| RP-03 | P2 | S | Fix print/save action wording. | Users understand what each link opens. | Distinguish presentation view, capture view, and print/save/PDF guidance accurately. | Link labels match destination and user action. | `apps/web/src/app/review-pack/review-pack.component.ts` |
| RP-04 | P2 | M | Add saved-state freshness. | Executives trust review artifacts. | Show generated date, saved filter scope, and whether data may have changed since pack creation. | Review Pack clearly distinguishes saved cadence context from current app data. | `apps/web/src/app/review-pack/review-pack.component.ts` |

### Settings — `/settings`

#### Current UX Assessment
- What works well: Settings are limited to appearance, timeline presets, scorecard thresholds, and risk intelligence, which is healthier than a sprawling admin console.
- What feels weak/confusing: Disabled Team Access, API Tokens, and Integrations imply generic admin-console growth. "Show Financials" can imply financial certainty or unsupported ROI mechanics.
- Where the screen may drift from product identity: Settings can easily become generic configuration instead of review defaults for value storytelling.

#### User Jobs
- Executive job-to-be-done: Indirect; trust that review defaults do not distort value claims.
- Contributor job-to-be-done: Configure personal/workspace defaults without affecting product meaning.
- Governance/reviewer job-to-be-done: Tune thresholds and risk signals safely.

#### Backlog Items

| ID | Priority | Effort | Improvement | User Value | Specific Recommendation | Acceptance Criteria | Files Likely Affected |
|---|---|---|---|---|---|---|---|
| SET-01 | P1 | S | Reframe settings as review defaults. | Settings support product identity. | Rename "Application Settings" copy toward "Workspace Review Defaults" or "OutcomeLine Settings". | Header and section copy reinforce value review configuration, not generic admin. | `apps/web/src/app/settings/settings.component.ts`, `apps/web/src/app/settings/settings.component.css` |
| SET-02 | P1 | S | Remove or soften disabled admin placeholders. | App avoids generic admin-console bloat. | Hide disabled Team Access/API Tokens/Integrations or label them as future workspace administration outside executive flow. | Settings page does not visually advertise generic admin features as current product scope. | `apps/web/src/app/settings/settings.component.ts` |
| SET-03 | P1 | S | Make financial display language safer. | Users do not infer fake ROI certainty. | Rename "Show Financials" to "Show finance-validated forecast fields" or similar. | Financial copy distinguishes forecast/validated fields and avoids unsupported certainty. | `apps/web/src/app/settings/settings.component.ts` |
| SET-04 | P2 | S | Align settings with actual behavior. | Users trust configuration. | Audit toggles such as weekend visibility against implemented timeline behavior and remove or clarify unsupported options. | Every visible setting has an observable effect or clear future-state label. | `apps/web/src/app/settings/settings.component.ts`, timeline files if behavior exists |

## 6. Current Prioritized UX Backlog (Empty)

The former Top 20 table has been reconciled. Former ranks 1-14 are completed/stale and are recorded in the "Completed / Do Not Re-Prompt" section near the top. Former rank 18 and rank 20 are also not active recommendations because the current clean-route and Initiative Catalog visual coverage already address the broad risk. Login OutcomeLine Identity Cleanup is complete, so the active backlog is empty:

| Rank | Priority | Effort | Screen | Improvement | Why It Matters | Dependencies | Suggested Next Prompt |
|---|---|---|---|---|---|---|---|
| Done | P2 | S | Login | OutcomeLine identity cleanup. | Removed legacy first-impression copy and remote hero fragility. | Completed without auth behavior changes. | Completed 2026-05-08 |

## 7. Quick Prompts For Remaining Work (None)

There are no remaining copy-ready prompts from this reconciled backlog. The preserved prompt below is historical closure evidence, not active work.

### Login OutcomeLine Identity Cleanup

Completed 2026-05-08. `/login` uses OutcomeLine naming consistently, visible legacy "Incremental Value Tracker" / "IV" login identity is gone, the visual treatment has no remote image dependency, and demo/auth behavior is unchanged.

## 8. Historical Larger Redesign Candidates

These ideas remain background only. They are not current prompts unless a future discovery pass proves a fresh need.

- Timeline/Gantt major UX upgrades: current Timeline is strong and has focused visual coverage. Do deeper redesign only from real mobile or dense-review evidence.
- Program Detail structural redesign: current Program Detail already has a first-screen executive scan and lightweight `?programBrief=capture` brief. Reopen only for a proven regression in the command-center or capture artifact.
- Value Library information architecture: contributor scan/template-use concerns are currently implemented or superseded by the compact catalog and Use Template snapshot flow.
- Governance screen simplification: current Roadmap Value Governance already separates generated guidance, saved records, audit cards, drillback, and value-story rules.
- Presentation/capture route system: broad timeline/scorecard/benefits slide-safety work is complete; only route-specific regressions should reopen it.
- Initiative Catalog visual and workflow redesign: current catalog has scan hierarchy, advanced filters behind disclosure, continuity, and visual coverage.
- Shared value item drawer progressive disclosure redesign: current drawer flow has been improved; reopen only for proven contributor-capture friction.

## 9. Do-Not-Do List

- Do not turn Roadmap Value Governance into tickets, tasks, assignments, or a generic workflow queue.
- Do not overload executive dashboards with raw KPI mechanics or external-system measurement detail.
- Do not add generic PM board behavior such as kanban columns, sprint boards, backlog grooming, or dependency-task management.
- Do not bury Timeline behind dashboards or make scorecards the primary product shape.
- Do not add dense admin controls to executive screens.
- Do not make contributor value entry too form-heavy or require governance completeness before first save.
- Do not overstate forecast/ROI confidence, direct causation, additive financial value, or KPI ownership.
- Do not use technical implementation language in executive views.
- Do not make Benefits an evidence register; keep it the executive benefit-realization front door.
- Do not make Settings a broad admin console with disabled enterprise placeholders competing for attention.
- Do not make presentation routes look like screenshots of working screens.
- Do not replace business-value language with generic project status language.
- Do not reintroduce the completed Top 14 UX backlog items as active work without proving a current regression.

## 10. Recommended Next Implementation Prompts

Recommended prompts, in order: none from this reconciled UX backlog.

Avoid the old prompt list. In particular, do not prompt future agents with `Executive Scorecard Timeline Evidence Restoration` or other completed Top 14 items from the historical audit.
