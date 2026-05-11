# OutcomeLine - UI/UX Wireframe Specification And Interaction Flows

## Agent Use

Use this document when changing visual hierarchy, interaction behavior, route presentation, capture safety, timeline density, Program Detail UX, Value Library UX, Briefing Readiness UX, or Executive Benefit Summary UX. Cross-check `docs/SCREEN_AND_ROUTE_INVENTORY.md` for current files and `tests/visual/*.visual.spec.ts` for visual coverage.

Update this document when UX principles, screen behavior, or design standards change. For implementation-only state, update `docs/CURRENT_STATE.md` and `docs/NOTES.md` instead.

## Current Route UX Summary

Current route priorities:

- `/timeline` is the hero roadmap/Gantt surface, the main contributor planning workspace, and the primary executive decision instrument.
- `/presentation/timeline` and `/capture/timeline` must stay deck/screenshot safe while preserving decision strip, evidence warnings, and operations-pressure context.
- `/dashboard`, `/dashboard/executive`, and `/executive-scorecard` use the Executive Scorecard reading path.
- `/presentation/dashboard` and `/capture/dashboard` must hide chrome, filters, actions, and dense widgets.
- `/benefits` is the Executive Benefit Summary front door.
- `/presentation/benefits` renders a dedicated one-page executive benefit board; `/capture/benefits` keeps the fuller fixed-light benefit-summary capture readout.
- `/benefits/trends`, `/presentation/benefits/trends`, and `/capture/benefits/trends` show forecast-vs-actual benefit movement from achieved proof points; forecast-only points must remain visually distinct from actual evidence. Working-route Attention view should use source-specific proof cues for supplier/material, AOG/service, and factory-machine stories instead of generic forecast-only language when context is clear.
- `/outcome-mapping` is Briefing Readiness, a missing-value-link support surface that shows only Program -> Initiative -> Value Item -> KPI / Metric issues blocking executive briefing clarity while preserving governance/audit detail backstage; it is not the executive front door. Routed handoff banners should name the source, keep the full hierarchy visible, and show compact `Scope` / `Why` facts so Metric Trends, Metric Links, Timeline, Program Detail, Program Gallery, Review Pack, and Value Items drillbacks stay screenshot-safe. When Value Items sends `issue=machine-source-proof`, the banner should read as machine source-proof cleanup with Machine Telemetry / CMMS / Maintenance Work Order context instead of generic metric cleanup.
- `/kpi-mapping` is KPI Contribution Map, a clean governance companion that shows roadmap contribution paths to operational KPIs without becoming a KPI baseline dashboard.
- `/programs` is Program Gallery plus Program Comparison. The gallery should stay visually rich and program-readable; supplier/material proof gaps may show a compact `Source proof check` line and factory-machine proof gaps may show a compact `Machine proof check` line on the Program card before leaders open detail; the comparison panel should help leadership compare readiness and attention across programs without becoming a dense PMO reporting grid.
- `/programs/:programId` is a program command center; keep roadmap briefing and value proof above task detail. `?programBrief=capture` is the lightweight board-ready capture state for the top program value thesis, not a new report/export builder.
- `/initiatives` is the Initiative Catalog: a Program-grouped executive card surface for initiatives, with backstage filters, board-prep queue, and workbench detail for ready-to-brief, forecast-only, proof-needed, sponsor-attention, do-not-claim, and at-risk stories plus direct Value Item and initiative editing. It is not an admin table, setup form, project-status page, or task board.
- `/review-pack/:id` is the manufacturing operating-review launcher and weekly leadership packet home. It can accept Initiative Catalog context for release readiness, material readiness, engineering response, blocked value, proof-needed stories, sponsor decisions, forecast risk, and governance concerns while preserving saved cadence query state. Its Briefing Readiness drillbacks should carry the saved cadence Program / Initiative / Value Item context plus a Review Pack source cue so the destination opens as recurring operating-review cleanup, not a broad audit screen. The Initiative packet support detail should keep material-readiness proof gaps and manufacturing-engineering proof gaps separate so the packet does not blur supplier/material evidence needs with engineering-response, routing, work-instruction, PLM-to-MES, or disposition proof needs.
- `/presentation/review-pack/:id` is the clean Manufacturing Operating Review Pack narrative. It should read like the same six-section leadership briefing sequence as the working Review Pack launcher: Portfolio value summary, Timeline of recent/upcoming value, Program highlights, KPI / Metric movement, Briefing readiness / trust check, and Leadership decisions. The cover should also carry one compact `Portfolio > Program > Initiative > Value Item > KPI / Metric` hierarchy cue so the deck's first slide is self-orienting in screenshots and boardroom review.
- `/library` is the reusable Value Library catalog. It should open directly to reusable value patterns, taxonomy/template search, preview, and `Use this pattern` handoff without leading with existing value-story cards. The selected pattern preview should give a compact briefing-fit read for outcome focus, KPI / Metric fit, proof posture, and source proof fit before the longer fit/evidence sections. Machine-capacity / OEE / CMMS patterns should resolve source proof fit to `Machine Telemetry / CMMS / Maintenance Work Order`, carry that same proof-source family into the shared Value Entry Drawer handoff, and remain under Manufacturing operations unless they carry explicit AOG/service context.
- `/value-stories` is the Value Items inventory from existing Incremental Value Items. It should lead with Program-grouped Incremental Value cards showing the proof-point title, business value, Program + Initiative hierarchy, Delivered/Upcoming timing with date, source-owned KPI / Metric signal, compact value score when supported, and meaningful attention only when needed while keeping readiness, taxonomy, evidence/source, and contributor detail behind card disclosure. When the missing KPI / Metric lens opens Briefing Readiness, the destination context should name Value Items, preserve the scoped Value Item count, and explain that source-owned KPI / Metric cleanup is needed before executive review. When a machine-readiness source-proof search exposes visible Value Items that still need Machine Telemetry / CMMS / Maintenance Work Order proof or source-owned KPI / Metric linkage, a compact machine-proof handoff may route the scoped Program / Initiative / Value Item IDs into Briefing Readiness. `/library/value-items` is a legacy alias for this route.

Page-native local search behavior:

- Search belongs inside existing page workflows; do not introduce a universal page-search component, global-search dependency, or backend search for these surfaces.
- Empty search should preserve the page's normal order and hierarchy. Matching child initiatives, proof points, evidence, or governance records should keep enough parent context visible for the story to read correctly.
- Result counts, filtered-by-search copy, and empty states should say what page-specific fields were searched.
- Highlight only compact readable text, such as titles, proof rows, value statements, and result labels. Do not clutter executive scan sections or turn cards into highlighted keyword dumps.
- Search indexes should prefer business outcomes, proof points, programs, initiatives, evidence, readiness language, source-system labels, and contextual manufacturing operating terms. Manufacturing aliases must be contextual, not blanket vocabulary that makes every route match every aerospace term.
- Value Items inventory search should find source-proof terms without exposing raw mechanics by default. `/value-stories` should index source template title, KPI / Metric cue, contribution interpretation, evidence signal summary, source system, source label, operating unit, customer segment, and next proof step so searches such as `AOG Support Desk`, `Supplier Portal`, `MRB`, `return-to-service`, `Machine Telemetry`, `CMMS`, or `maintenance work orders` find relevant proof points while empty-query results remain grouped by Program. Machine-readiness results may show a compact active-search cue that names the proof family without exposing raw evidence mechanics, and only when visible results still need cleanup should they show a machine-proof Briefing Readiness handoff.

## Executive Surface UX Checklist

Use this checklist when reviewing Timeline, Executive Scorecard, Executive Benefit Summary, Program Detail, and presentation/capture variants:

- Decision-first hierarchy: lead with the decision, assurance, realized/forecast posture, and next leadership action before mechanism detail.
- Timeline/Gantt remains the hero storytelling surface; supporting scorecards and summaries should point back to value over time instead of replacing it with generic analytics.
- Timeline markers and clusters must not hide bad news: stale evidence, weak evidence, blocked/late value, forecast-only value, validation needs, and finance-validation gaps should survive clustering and presentation mode.
- Dense working timeline rows should cap visible marker labels per Initiative row, preserve the strongest recent/upcoming value anchors, and cluster nearby Value Items with a short business summary such as timing plus KPI / Metric or dominant value theme. Full detail stays available through hover/click drilldown, row expansion, drawers, or edit mode; do not solve density by deleting seed data or rendering an empty dot-only timeline.
- Timeline marker second-read detail should keep the full hierarchy visible. The selected-story panel and marker popover should show `Portfolio > Program > Initiative > Value Item > KPI / Metric`, using a clear `KPI / Metric link needed` fallback when a proof point is not yet tied to a source-owned metric.
- Timeline side-panel summary lists should remain brief but hierarchy-aware. `Recent wins` and `Upcoming value` cards should show KPI / Metric plus Program / Initiative context so a leader can understand the owning workstream without opening every marker.
- Timeline briefing support may call out visible value moments missing source-owned KPI / Metric links, but keep it compact and corrective: count the affected visible moments, show only a few examples, and link to Briefing Readiness with the affected Program, Initiative, and Value Item IDs instead of adding filter walls or KPI administration to the hero surface.
- No raw mapping mechanics on executive surfaces: hide claim-count jargon, attribution enums, evidence taxonomies, template-rule internals, and governance repair mechanics.
- No fake deltas or fake baselines: never invent KPI movement, realized dollars, ROI precision, additive benefit math, or direct causation.
- Forecast labeling and confidence visibility: label forecasts visibly, show confidence/assurance, and keep forecast financial values separate from realized benefit.
- Finance validation caveats: show finance validation state wherever financial benefit appears.
- Capture/presentation hygiene: hide app chrome, drawers, hover-only controls, edit affordances, utility clutter, and unfinished workflow actions.
- Dark-mode compatibility: executive and governance surfaces must remain readable and intentional in dark mode.
- Executive-readable evidence: show source, time window, operational unit, confidence, and why the evidence matters.
- Source-system cues should be business-readable manufacturing labels, not raw integration plumbing. Prefer MES, ERP, PLM, QMS, CMMS, Supplier Portal, MRB System, AOG Support Desk, Machine Telemetry, Quality Inspection, Finance Validation, Inventory/Spares System, and Maintenance Work Order System where evidence is available. Contributor capture may suggest these labels, but executive pages should keep them compact and trust-oriented.
- Screenshot-safe spacing and typography: avoid clipped labels, overlapping chips, awkward card splits, or dense text blocks that fail in 1440px desktop screenshots and browser print/PDF.
- Avoid generic admin-console density: no table-first control centers, wall-of-filters headers, or score-first KPI grids on strategic surfaces.
- Keep contributor mechanics low-friction and out of the leader's first read; drill back to Briefing Readiness backstage support only when audit detail is requested.

Capture/presentation checklist:

- Hide app chrome, editing controls, detail drawers, hover-only UI, and unfinished workflow controls.
- Keep clean routes fixed-light and free of visible buttons, links, inputs, selects, dropdowns, and utility form controls unless a route explicitly documents static navigation outside the artifact canvas.
- Preserve shared query state and saved cadence view scope.
- Use business-value language and attribution-safe wording.
- Keep Impact Index / Needle Mover secondary to operational proof.
- Do not show fake KPI deltas, fake baselines, unsupported ROI, or raw mapping mechanics on executive surfaces.

Print and screenshot artifact expectations:

- `/presentation/timeline`, `/capture/timeline`, `/presentation/dashboard`, and `/capture/dashboard` should remain fixed-light, 16:9-oriented artifacts for screenshots and browser print/PDF. Print styles must preserve backgrounds, borders, readiness colors, and typography with exact color adjustment.
- Printing clean dashboard or timeline artifacts must suppress shell chrome, filters, edit actions, drawers, hover-only popovers, toolbars, and drilldown utility controls. The printed output should contain the executive story and trust/readiness caveats, not working-route mechanics.
- Timeline and dashboard capture surfaces should avoid document-level overflow at common 1366x768, 1440x900, and 1920x1080 capture sizes. Timeline may use internal Gantt semantics on working routes, but presentation/capture artifacts must stay within the slide frame.
- `/presentation/review-pack/:id` should print as a sequence of page-separated 16:9 leadership slides. Section navigation and working-route drillback links may exist on screen where useful, but print output should hide them and avoid splitting slide cards across pages.
- Avoid print-only simplifications that remove trust labels such as Forecast, Ready to brief, Needs evidence, Needs validation, or At risk. Clean artifacts are allowed to compress detail, but not to make unsupported claims look validated.

Presentation timeline rebuild contract:

- `/presentation/timeline` should be a PowerPoint-ready one-page landscape briefing, not an initiative-heavy copy of the working Gantt. The first read should explain recent delivered value and upcoming near-term value at the program/portfolio level.
- Program is the primary visual grouping. Initiatives must sit under their Program and show the project/initiative name clearly enough that an executive can connect each value item to its owning workstream.
- Program groups should read as clean executive lanes: lead with the Program name and one concise business theme, avoid repeated "Program" kicker labels, long wrapped descriptions, multiple count pills, dense separators, and heavy borders. In All Programs, the Program lane itself can carry the name/theme when a separate header would waste slide height.
- Slide row labels are intentionally sparse: show only the Program/initiative name and one concise business outcome subtitle. Repeated delivered/upcoming/sponsor count pills, category fragments, dense row metadata, and status chips that duplicate card state stay out of the export canvas.
- Value items should render as readable cards or boxes, not only dots. Each card should include a concise value title or description in the top row, a compact status/timing cue, a visible 1.0-10.0 value score badge or source-safe KPI / Metric cue, a clear divider, and the business value statement in the bottom row. Forecast, Ready to brief, Needs evidence, Needs validation, and At risk cues must remain visible through compact executive language, subtle border/accent treatment, and accessible labels without becoming a chip stack.
- Forecast financial benefit must stay visibly cautious on presentation cards. Material, spares, inventory, supplier, MRB/BFE, or working-capital value moments with forecast/pending finance-validation language can show a compact `Finance review` cue instead of a generic timing label, so executives do not read savings or capital release as validated benefit. When those cards are visible, the slide footer should also carry a compact finance-review caveat so screenshots remain understandable without presenter narration.
- Source proof must stay visible on clean timeline artifacts. Forecast cards tied to supplier commitments, ASN, purchase orders, shortages, material readiness, inventory, or spares that lack source-confirming proof can show a compact `Source proof` cue and name `Supplier Portal / ASN / ERP` in the footer. Forecast cards tied to machine readiness, OEE, downtime, CMMS, Machine Telemetry, or maintenance-work-order proof can use the same compact cue and name `Machine Telemetry / CMMS / Maintenance Work Order` in the footer. If the card is already critical, preserve `Needs decision` on the card and use the footer caveat. The footer should summarize the visible source-proof count without exposing raw evidence mechanics.
- KPI / Metric link gaps must stay visible without crowding the slide body. If selected value cards have no source-owned KPI / Metric link, the presentation footer should carry a compact count-based `KPI / Metric link needed` cue, and row-level metric labels should use the full `KPI / Metric:` wording.
- Presentation value-card copy should be compressed before layout, not left to CSS truncation. Titles should stay near 45-55 characters, business-value statements near 65-80 characters, and implementation-output phrases such as "implemented dashboard", "completed integration", or "migrated database" should be translated into deterministic business-outcome language without inventing KPI deltas, ROI, or unsupported financial claims.
- Portfolio presets should be explicit and screenshot-safe: Manufacturing, Supply Chain, Engineering, Customer Support, and All Programs concise one-page view. Presets should apply smart defaults for program scope, horizon, density, and value-card count without introducing fake KPI ownership or financial totals.
- Presentation timeline empty states should use the selected preset's business frame when possible. For Manufacturing slides, matching programs with no value cards should explain that production completion, inspection, quality closure, machine-readiness, or release-blocker proof points are missing and point users toward Program > Initiative > Value Item > KPI / Metric capture or a wider horizon, not a generic blank-slide message. For Supply Chain / material-readiness slides, matching programs with no value cards should explain that supplier-risk, shortage, inventory, or spares proof points are missing and point users toward the same hierarchy capture path. For Engineering / manufacturing-engineering readiness slides, matching programs with no value cards should explain that engineering response, routing, work-instruction, PLM-to-MES, or disposition proof points are missing. For Customer Support / service-readiness slides, matching programs with no value cards should explain that AOG, MRO, field-response, spares recovery, or return-to-service proof points are missing.
- All Programs filtered-empty states should name the selected value focus when the portfolio has value moments but current Include timing / Additional emphasis choices hide them all, and should call out hidden high-value `Needs decision` items before briefing.
- All Programs should favor portfolio readability over completeness: render selected major programs as executive story lanes rather than an initiative-row stack. Each lane should show the Program name, one concise business theme, and at most two selected value cards: recent delivered proof plus the strongest near-term upcoming or sponsor-attention moment. Dense initiative metadata, row chips, and repeated Program summary pills stay out of this slide mode; the footer carries the small "selected from X value moments" disclosure.
- Value-card selection should be deterministic story curation before rendering, not a template/layout side effect. Prioritize high-value recent delivered proof with evidence ready, high-value near-term upcoming value ready to brief, high-value sponsor-attention or validation decisions, balanced program coverage, non-duplicative business-value themes, and strong business-value copy; lower-value or redundant moments should become grouped/omitted disclosure instead of competing for slide space.
- The slide has hard presentation budgets before rendering so it cannot overfill: All Programs concise caps at 5 program story lanes, 8 visible value cards, 2 visible cards per lane, 1 sponsor-attention highlight per program, 5 legend items, no rendered row status labels, and 3 header metric cards. Focused portfolio presets cap at 4 program groups, 6 initiative rows, 10 visible value cards, 2 visible cards per row, 1 material sponsor-attention highlight per program, 5 legend items, no rendered row status labels, and 3 header metric cards. Focused presets should show only relevant Programs, add initiative/project rows only when they carry a strong delivered, near-term, high-value, or material sponsor-attention story, and keep low-value sponsor-only moments in grouped/omitted disclosure. Card title and business-value copy are truncated by the same budget before layout; excess value moments are grouped or omitted with concise disclosure rather than allowed to clip or overlap.
- Grouped value cards should reduce clutter rather than become dense mini summaries. A grouped card should show only `+N` plus one dominant business theme, one top-score badge, one short business line, and optional status accent. Do not show raw item names, multiple chips, long status labels, or extra counts beyond `+N`; examples include `+3 material readiness gains`, `+4 engineering response improvements`, and `+2 support readiness risks`.
- Value-card layout should use dedicated callout placement rules, not free-floating boxes inside the same tiny row space. Cards anchor to their timeline date with a small connector, may shift left/right within safe timeline bounds, and may use one or two row callout lanes. All Programs stays one-lane and groups aggressively; focused presets may use two lanes for material cards. Lower-priority overflow must group before any card can overlap another card, the left rail, header, footer, or slide edge.
- The route should support configurable filters and a regenerate action with smart defaults. Regenerate should rebuild the artifact from the current query/filter state and selected preset, not mutate source roadmap data or create a saved report model.
- The default `/presentation/timeline` route should render only the exportable slide artifact. When `?configure=true` is present, the working route separates a compact generator shell from the slide canvas; that shell is limited to Portfolio preset, Horizon, Recent delivered / Near-term upcoming inclusion, Slide density, concise preview guidance, Regenerate, Export image, Open capture, and a quiet current-state label. Portfolio presets should appear in the builder as Customer Support, Manufacturing, Supply Chain, Engineering, and All Programs concise. Additional value emphasis, row/card caps, readiness tuning, and other detailed controls belong behind `More filters` so the slide remains the visual focus.
- Export safety is part of the contract: fixed-light styling, deterministic one-page bounds, no visible app chrome, no working controls, no hover-only dependencies, no internal overflow, and readable output at 1366x768, 1440x900, 1920x1080, browser print/PDF, and PowerPoint screenshot capture sizes.
- The working `/presentation/timeline` route may expose an `Export image` action outside the slide canvas. The exported image should contain only the completed slide artifact, use the fixed-light presentation palette, and target a PowerPoint-friendly 16:9 PNG resolution.
- Timeline grids in presentation mode should use a clean annual/quarterly horizon by default: legible quarter or year labels, subtle dividers, a restrained today marker, compact fixed row heights, and secondary duration bars so value cards remain the primary story.
- The implementation should preserve shared `ValueStoryFilters`, saved cadence query state, timeline API payloads, evidence/readiness semantics, and attribution-safe wording. The current rebuild uses a presentation-specific `PresentationTimelineViewModel` derived from Program -> Initiative -> Incremental Value Item, not a separate export data source or working-route edit model.
- The slide template should render from the second-stage `ExecutiveTimelineBriefingViewModel`, generated after preset filtering, prioritization, hard budget enforcement, and card collision layout. That executive model should contain only the briefing title, preset/horizon, story headline, three highlights, selected program story groups, selected value cards, omitted/grouped summary, and export metadata needed for the finished slide; broader raw/focused collections stay internal to generation, filters, and details.
- The slide header should be compact but deliberate: a small executive briefing eyebrow, title, visible selected Portfolio/Program scope, one bold story sentence, compact right-aligned metadata, and three tiny summary chips/cards for Recently delivered, Near-term value, and Sponsor attention. These header summaries should show only the essential count and selected story label; detailed value-card copy belongs in the timeline body, not repeated in the header.

## Executive Declutter Contract

Use this contract for every normal executive or mixed executive/contributor route before adding filters, metric cards, chips, badges, side panels, or raw mechanics. The default screen must answer "What business value are we delivering over time?" in the first read. It must not become a generic project tracker, KPI dashboard, admin console, or evidence-mechanics workbench.

Progressive disclosure model:

- 30 seconds: executives see the value thesis, timing, trust/readiness posture, and next leadership action without opening controls or reading mechanics. The first viewport should be complete enough for a meeting readout.
- 3 minutes: directors can scan the main supporting lanes, top proof points, forecast/evidence caveats, and focused program or outcome drivers with light filtering.
- 10 minutes: analysts can open drill-ins, advanced filters, evidence detail, contribution claims, repair guidance, admin fields, and audit context.

Default executive page rules:

- Show no more than 4 primary metrics at the top of normal executive pages. A route may show fewer, and presentation/capture variants should usually show only the few metrics that support the story.
- Advanced filters are collapsed by default. The visible default controls should be limited to search/scope controls that preserve the route's business-value story. Additional taxonomy, readiness, density, grouping, sort, source-system, and admin controls belong behind an `Advanced filters` or equivalent disclosure.
- Default cards should show only business outcome, timing, trust/readiness, and next action. Program/initiative context is welcome when it explains where value showed up; raw IDs, internal enums, source plumbing, and repair mechanics are not default-card content.
- Initiative next-action labels should be deterministic, short, and business-facing: `Add value item`, `Clarify value story`, `Attach evidence`, `Review forecast`, `Resolve blocker`, or `Ready to brief`. Longer proof-step guidance, contribution-claim mechanics, and evidence-review detail belong in workbench tabs or disclosures.
- Initiatives with no linked Incremental Value Items should get a calm first-value nudge, not an aggressive warning: `Add the first value item to show what business value lands over time.` The action should open the Value Entry Drawer with Program/Initiative context prefilled and should disappear once value coverage exists.
- Initiative Catalog should keep Program as the preferred default grouping so leaders can see ownership before opening cards. Program group headers should act as compact executive summaries: program name, initiative count, recent Value Items, upcoming Value Items, and needs-decision count. Per-program collapse/expand is acceptable for scan control; alternate grouping modes belong behind More filters and should not visually compete with Program ownership.
- Initiative Catalog detail should open as a tabbed workbench, not a full data dump. Default to `Overview` with business outcome summary, program, roadmap timing, readiness/trust posture, top linked Incremental Value Items, and next best action. Put linked proof-point work in `Value items`, validation and trust detail in `Briefing support`, and dense roadmap/admin fields in `Edit details`.
- Chips and badges must earn their space. Default executive surfaces should use the small visible status vocabulary `On track`, `Watch`, `Needs decision`, `Delivered`, `Upcoming`, and `Missing value link`. Detailed readiness, evidence, finance, and claim posture labels belong in advanced/backstage contributor or governance sections.
- Program and portfolio health labels must summarize readiness and attention without financial scoring. Use `On track`, `Watch`, or `Needs decision` for visible health; use `Delivered`, `Upcoming`, and `Missing value link` for value-item timing/proof posture. Do not show a numeric health score, ROI score, or financial ranking.
- Supporting metrics are evidence for the value-over-time story, not the story itself. Do not lead with score-first KPI grids, raw claim counts, additive forecast totals, or fake movement.
- Raw evidence mechanics, ContributionClaim fields, EvidenceSignal taxonomies, attribution enums, source metadata, template-rule internals, governance repair fields, and admin fields must stay behind drill-in surfaces unless a route is explicitly a governance/audit workbench.
- Empty, loading, and error states should preserve the business-value frame. They should explain missing value stories, missing proof, or unavailable evidence rather than falling back to generic data-table language.

Reusable route patterns to preserve:

- Shared storytelling query state lives in `apps/web/src/app/core/value-story-view-state.ts`. Future route prompts should reuse it for timeline, dashboard, presentation, capture, and review-pack scope instead of inventing one-off filter state.
- Lightweight executive review presets live in `apps/web/src/app/core/executive-review-presets.ts` and render through `ivt-executive-review-preset-selector` on supported working routes. Use this pattern for common review slices such as Quarterly Operating Review, Manufacturing Readiness Review, Material Constraint Review, AOG / Product Support Review, and Evidence Gap Review. Presets should remain URL-backed and should apply existing route filters/lenses rather than creating a new saved-view model; persisted `SavedCadenceView` remains the user/API-backed meeting-prep mechanism.
- Page-native search should reuse `apps/web/src/app/core/search/local-search.ts` for weighted local search and safe highlighting. Keep search scoped to the route's business outcome, proof point, evidence, readiness, and manufacturing context.
- Initiative Catalog is the current clearest route pattern for progressive disclosure: `apps/web/src/app/initiatives/initiatives.component.html` has a compact header, Program-scoped primary toolbar, collapsed portfolio/contributor signal detail, and a `More filters` disclosure; route styles are split through `initiatives-command-strip.component.css` and `initiatives-toolbar.component.css`.
- Executive Scorecard uses a compact sticky header and inline filter band in `apps/web/src/app/executive-scorecard/executive-scorecard.component.html`. Future scorecard-like pages should reuse the same "brief first, metric support second, filters compact or hidden" hierarchy rather than introducing a tall control header.
- Executive Scorecard's first read should contain one Executive Brief and one four-card leadership-state strip only: Upcoming value, Delivered value, Watch value, and Needs decision value. Timeline Snapshot may immediately support the value-over-time story, but secondary queues, lane lists, outcome rollups, and review mechanics belong below that summary or off clean presentation/capture routes.
- Program health classification uses `apps/web/src/app/core/program-health.ts`. Reuse it for Program Gallery, Program Detail, Dashboard, Initiative Catalog program group headers, and any future portfolio/program comparison surface. The helper is deterministic and should explain the label in business language; UI should expose the label and short reason, not a hidden numeric score.
- Program Gallery comparison uses `apps/web/src/app/programs/program-comparison.ts` and the shared executive-safe value-item rollup helper. Reuse this pattern when comparing programs: show initiative count, Incremental Value Items, Ready to brief, KPI / Metric links still needed, Needs evidence, attention-needed, near-term value, and the shared health label; support sorting by Attention, Readiness, and Near-term value; link each program to its workbench; avoid financial rankings, ROI math, and dense PMO tables. When a Program has Value Items missing source-owned metrics, prefer `Link KPI / Metric` before generic evidence work so leadership sees the hierarchy gap, and hand affected Program / Initiative / Value Item IDs into focused Briefing Readiness instead of leaving prep teams to hunt for blockers.
- Recent vs upcoming value storytelling uses `apps/web/src/app/core/value-timing-story.ts` and `ivt-value-timing-story`. Reuse it on executive pages that need a concise value-over-time readout: Recently delivered, Landing this quarter, Upcoming, and Watch. Classification must use existing dates plus readiness/evidence posture, link items back to Program/Initiative context when available, and keep Delivered / Upcoming / Watch / Missing value link language visible instead of implying unsupported actual benefit.
- Copy-ready roadmap narrative briefs use `apps/web/src/app/core/roadmap-narrative-brief.ts` plus `copyTextToClipboard` in `apps/web/src/app/core/meeting-actions.ts`. Reuse this helper for compact `Copy brief` actions on executive pages; generated copy should include name, business outcome, timing, readiness/trust state, and any evidence caveat, while avoiding raw mechanics, fake ROI, KPI deltas, or direct-causation language.
- Program Detail keeps program value thesis, proof/readiness posture, and next proof question above hierarchy management in `apps/web/src/app/programs/program-detail.component.ts`. Future program work should reuse that ordering and move creation/linking mechanics below the executive scan.
- Manufacturing Value Chain Lens uses `ivt-manufacturing-value-chain-summary` plus the deterministic helper in `apps/web/src/app/core/manufacturing-value-chain-lens.ts`. It groups existing value items into Plan, Source, Build, Quality, Deliver, Support, and Finance / Working Capital, showing item count, Ready / Needs evidence / Forecast mix, and one business outcome example. Use it as a lens on `/dashboard`, `/benefits`, and `/programs/:programId`; do not use it to replace Program -> Initiative -> Incremental Value Item hierarchy or to imply KPI/financial ownership.
- Leadership Decision Ledger uses `ivt-leadership-decision-ledger` plus the derived helper in `apps/web/src/app/core/leadership-decision-ledger.ts`. It should summarize business actions, not tasks: Scale, Validate, Re-scope, Unblock, Defer, or Retire, with the target value story, reason, owner if known, status, and review window. Use it on `/dashboard`, `/programs/:programId`, and `/outcome-mapping` when leaders need to act on value readiness. Keep saved `RepairAction` mechanics, review notes, and evidence/claim details in Briefing Readiness backstage support.
- Executive Attention Queue uses `ivt-executive-attention-queue` plus the deterministic helper in `apps/web/src/app/core/executive-attention-queue.ts`. Use it on `/dashboard`, `/programs/:programId`, and `/outcome-mapping` when leaders need the few value stories that require action before a briefing. It should show only the top 3-5 items, with business outcome, reason, next action, and detail link. Scoring is based on high-impact value due soon but not ready, missing evidence, forecast review, at-risk posture, no linked value items, and stale evidence. It is not a backlog, task queue, or governance repair table.
- Readiness explanations use `ivt-readiness-explanation` plus `apps/web/src/app/core/readiness-explanation.ts`. Reuse this collapsed drilldown anywhere users see Delivered, Upcoming, Missing value link, Watch, or Needs decision and need to understand the state. Each explanation must stay short and show current state, why it is in that state, what moves it forward, and evidence status without exposing raw ContributionClaim, EvidenceSignal, review-badge, or internal field names.

Current implemented declutter behavior:

- Initiative Catalog (`/initiatives`) defaults to one summary sentence, compact Search/Program controls, collapsed More filters, Program-first grouping, and Initiative cards showing parent Program, business outcome, recent/upcoming Value Items, primary KPI / Metric, and simple status. Program group headers use simple executive status (`On track`, `Watch`, `Needs decision`, `Complete`) with recent/upcoming value counts before opening cards. Selecting an Initiative opens an `Initiative Brief` first: Initiative name, Parent Program, business outcome statement, timeline dates, recent/upcoming Value Items, KPI / Metric influenced, and a decision/attention note. Portfolio rollups, detailed filters, roadmap/admin metadata, quality/rework context, governance follow-up, relationship maps, and raw evidence/readiness mechanics are still available but not default-first.
- Program Detail (`/programs/:programId`) is a Program Value Brief by default. The first viewport is reserved for Program name, one-line value story, Business area, simple executive status, Recent Value Items, Upcoming Value Items, Initiatives driving value, and KPI / Metric impact. The Leadership focus band may count multiple Value Items missing source-owned KPI / Metric links; supplier/material proof gaps should name the next source systems such as Supplier Portal / ASN / ERP; and factory-machine proof gaps should name Machine Telemetry / CMMS / Maintenance Work Order before handing scoped IDs to focused Briefing Readiness. Edit Program / Add Initiative / Add Value Item stay available as quieter contributor affordances, and the denser workbench, ledgers, comparisons, review controls, and hierarchy mechanics sit behind the collapsed `Contributor workbench`.
- Program Detail may show a compact Manufacturing engineering proof cue on the normal working route when multiple engineering-readiness proof gaps span the program. It should stay below the Program Value Journey, summarize KPI / Metric link gaps, proof-refresh needs, top engineering topics, and the next source-owned proof step, and avoid technical delivery status, fake KPI movement, direct causation, ROI, or owned baseline claims.
- Executive Scorecard (`/dashboard` aliases) leads with the Executive Brief, four leadership-state metrics, and Timeline Snapshot on the working route. Supporting lanes and review queues are working-route detail only; presentation/capture dashboard routes recompose the story into one clean artifact with executive summary, recent vs upcoming value, leadership attention, and shared program health snapshot while removing readiness strips, filters, links, buttons, timeline drilldowns, and review controls.
- Executive Benefit Summary (`/benefits`) leads with benefit movement, 4 primary metrics or fewer, Actual/Observed vs Forecast labels, strongest program driver, and top attention item. Dense trend explanations, sponsor queues, and evidence/source detail are supporting disclosures or drawer content.
- Briefing Readiness (`/outcome-mapping`) opens with missing value links only: Programs without clear value stories, Initiatives without Value Items, Value Items without KPI / Metric links, upcoming Value Items missing dates, recent Value Items missing business-value statements, and items needing executive decision. Routed Program, Initiative, Value Item, and KPI / Metric drillback context should narrow those issue sections by stable IDs/source context so a support handoff opens on the relevant blockers. Program Gallery comparison, Program Detail leadership-focus, Timeline briefing-support, Review Pack readiness-check, Metric Links, Value Items, and Metric Trends handoffs should name their source and explain why the scoped checklist exists, with a compact `Scope` count and `Why` label so prep teams understand whether they are fixing source-owned measures before an executive brief, metric movement story, value-item cleanup, or recurring operating review. Generated guidance, saved repair records, coverage matrix, evidence register, value-story rules, and audit mechanics remain collapsed backstage.
- Timeline (`/timeline`) remains the value-over-time hero surface. Program lane headers should include a compact summary using the current filtered window: lane name, initiative count, visible value item count, brief-ready versus needs-attention counts, and next value landing date when available. Default label priority favors high-impact, recent/upcoming, decision-needed, evidence-gap, forecast-only, validation, quality, and compliance moments while lower-priority labels use hover/click/keyboard-focus detail, row expansion, clustering, and overflow summaries. Value marker popovers should stay compact: value item title, business outcome, Program / Initiative context, target or actual/observed timing, readiness/trust state, and one primary workbench link first; source, finance, and evidence mechanics belong behind readiness disclosure. `/presentation/timeline` and `/capture/timeline` are fixed-light 16:9 artifacts with no working controls.
- Manufacturing Value Chain Lens is available on `/dashboard`, `/benefits`, and `/programs/:programId` as a compact operating-area readout. It should stay below the primary executive brief/readiness strip and above deeper drill-in sections, helping leaders see where value is landing across manufacturing operations without adding a new analytics dashboard.
- Leadership Decision Ledger is available on `/dashboard`, `/programs/:programId`, and `/outcome-mapping` as a compact action readout. It stays below the primary executive brief/readiness strip, avoids task-board language, and converts existing contribution-readiness and governance records into decision posture without adding new persistence.
- Executive Attention Queue is available on `/dashboard`, `/programs/:programId`, and `/outcome-mapping` as a capped leadership-action queue. It reuses existing value items, timeline markers, contribution readiness, evidence freshness, generated governance gaps, and program initiative coverage. It surfaces only evidence gaps, stale proof, forecast review needs, blockers, high-impact due-soon stories, or workstreams with no linked value item; detail links lead back to the relevant working route while raw mechanics remain in drill-in surfaces.
- Readiness explanation drilldowns are available in Initiative detail, Value Entry Drawer evidence/readiness capture, Briefing Readiness backstage story cards, and Executive Benefit Summary story cards. They explain why a value story is Ready to brief, Forecast, Needs evidence, Needs validation, or At risk; what moves it forward; and the evidence posture. These explanations should reinforce trust-safe business language and must not imply unsupported realized benefit, KPI ownership, ROI, or direct causation.
- KPI / Metric value movement (`/kpi-mapping`) shows source-owned KPI / Metric records only when they have mapped roadmap value. The first read should use cards rather than a dense table and show metric name, Business area, linked Programs, linked Initiatives, Recent Value Items, Upcoming Value Items, and cautious trend/forecast language from existing Value Item dates. Unlinked KPI records, readiness mix, contribution support paths, and mapping gaps stay backstage through collapsed detail or Briefing Readiness. Keep source-system ownership caveats visible anywhere KPI names appear, and do not add KPI baselines, ROI, fake deltas, attribution math, or BI-dashboard behavior.
- `/timeline`, `/dashboard`, `/benefits`, and `/initiatives` expose the compact `Review view` selector on working routes only. The selector should not appear on presentation/capture artifacts, should not replace route-native filters, and should keep descriptions short enough to support quick executive mode switching without adding a default filter wall.
- `/presentation/review-pack/:id` should reuse existing saved cadence, scorecard, timeline, benefit, governance, and leadership-decision projections rather than duplicating business logic. Keep it screenshot/PPT-oriented: no filters, edit controls, drawers, hover-only affordances, raw evidence mechanics, or report-builder controls. Section anchors and restrained drillback links are acceptable when they preserve the leadership narrative and do not crowd the artifact.

## Contributor Workflow Contract

This contract applies to the shared Value Entry Drawer, Initiative Catalog, Program Detail add/edit flows, Value Library, Value Stories, and suggestion/taxonomy helpers. These surfaces should help contributors turn technical or project work into business-facing incremental value, not into task status.

Contributor fast-capture goal:

- A routine proof point should be captured from an existing context in about 20 seconds when the contributor has a rough value phrase and date.
- A quarterly capture session should support repeated entry without fatigue by preserving initiative/date/template/category context after `Save and Add Another`.
- Repeated capture should preserve source-proof confidence as well as location context. When a source hint is available, `Save and Add Another` feedback should name the next draft's `Source proof hint`, prefill the next draft evidence/source cue with the same system, and explicitly say skipped KPI / Metric capture can be resolved later through Briefing Readiness.
- The default copy should say Incremental Value Item where the canonical object name matters, and use compact contributor labels such as proof point, value story, supported outcome, evidence posture, next proof step, Ready to brief, Forecast, Actual/Observed, Needs validation, Evidence gap, or sponsor attention. Avoid mainline user copy such as task, milestone, ticket, issue, project status, or technical deliverable unless quoting user input.

Program -> Initiative -> Incremental Value Item flow:

- Program is the executive value-story container. Program-scoped flows should prefill business area, sponsor/owner context, date range, and current program scope.
- Initiative is the roadmap workstream. Initiative-scoped flows should preselect the initiative, inherit program/parent context where available, and keep parent/child nesting lightweight.
- Incremental Value Item is the business-facing proof point. It must attach to an initiative and describe what improved, who benefits, when it happens, how strong the claim is, and what evidence or next proof step supports it.
- Capture may start from Timeline, Initiative Catalog, Program Detail, Value Library, or Value Stories, but saving should refresh the originating workflow and keep the contributor in the same business-value context.

Suggestion assistance behavior:

- Suggestions are optional, one-click, and editable. They should reduce blank-page friction, not interrupt typing or block save.
- Use deterministic, rules-first taxonomy assistance before any future LLM refinement. Ranking should favor exact taxonomy/template language, then selected category/subtype/template, then program/parent/initiative context.
- Suggested language must translate technical delivery into operational consequence. Prefer aerospace operating terms such as material readiness, release blockers, engineering response, inspection readiness, AOG readiness, supplier commitment, working-capital exposure, source evidence, and review cadence.
- Suggested outcome links should remain conservative. Direct attribution is only appropriate when evidence clearly supports direct operational ownership; otherwise use contributing, enabling, risk reduction, visibility improvement, or control improvement language.

Context prefill behavior:

- Timeline quick capture preselects the clicked initiative and date. Timeline quick-create should clear helper query params after the drawer opens.
- Program Detail Add proof point limits initiative choices to the current program and preselects the clicked workstream when launched from an initiative card. Add Initiative and Add Child inherit program, business area, sponsor, parent, and date context where available.
- Initiative Catalog Add proof point preselects the selected initiative and preserves catalog route state, including selected initiative, search, grouping, density, advanced-filter state, readiness, program scope, and value lens when practical.
- The shared drawer's `Current capture context` card should name the launch surface when available and reassure contributors that save keeps the Program > Initiative > Value Item path intact. It should also make the KPI / Metric path explicit by reminding contributors that the source-owned KPI / Metric can be added now or resolved in Briefing Readiness. When a deterministic source hint is already clear from a selected pattern or draft language, the card may add one compact `Proof source` cue such as Supplier Portal, ERP, PLM, AOG Support Desk, or `Machine Telemetry / CMMS / Maintenance Work Order`; blank/default capture should stay quiet. This cue is for capture confidence only; route compatibility, save behavior, and backstage evidence/governance controls remain unchanged.
- Value Library Use Template preselects a relevant initiative when possible, copies template language into an editable Incremental Value Item snapshot, and offers but does not force a starter contribution claim.
- Evidence/source hints may prefill source-system fields when the current template/category/text strongly suggests MES, ERP, PLM, QMS, MRB System, AOG Support Desk, Machine Telemetry, CMMS, Supplier Portal, Inventory/Spares System, Finance Validation, Quality Inspection, or Maintenance Work Order System. Hints are optional and must not make evidence capture mandatory. Finance-adjacent capture language such as forecast savings, capital release, working capital, carrying cost, or cost avoidance should prefer a Finance Validation hint with a Forecast caveat; the hint must not make financial benefit read as validated.

Current drawer default:

- The first create/edit view exposes only the fast-capture essentials: Value Item title, Program, Initiative, achieved/expected date, Recent/Upcoming status, business value statement, KPI / Metric impacted, optional value score, and notes.
- The KPI / Metric field is helpful when known but must remain non-blocking. When no KPI / Metric is selected, the empty-state copy should say Briefing Readiness will flag the proof point as a `Missing value link` before executive review, so the contributor knows the gap is safe to save but not invisible.
- Assisted suggestions stay collapsed, concise, editable, and grounded in the current Program / Initiative context. They may suggest title, business value statement, category/subtype, and KPI / Metric tags without forcing a value-story link.
- Evidence details, source systems, validation details, taxonomy metadata beyond helpful suggestions, reusable template search, ContributionClaim/EvidenceSignal mechanics, attribution fields, value-story mapping, and quality diagnostics belong behind disclosures by default.

Claim readiness and evidence language during entry:

- Show claim readiness as a contributor aid: Ready to brief, Forecast, Actual/Observed, Needs validation, Evidence gap, At risk, Do not claim yet, or similar evidence posture. Do not present readiness as business performance or financial certainty.
- Evidence prompts should ask for source, time window, operational unit, confidence, freshness, review owner, and next proof step when available, while allowing qualitative proof.
- Financial, savings, cost-avoidance, inventory-exposure, or working-capital claims must stay forecast or validation-needed unless the accepted claim has explicit Finance Validation evidence.
- A skipped outcome link is valid. The UI should make clear that Briefing Readiness can surface the gap later, without blocking the proof point.

MVP vs future:

- MVP: shared value drawer create/edit, `Save and Add Another`, optional value-story link, optional evidence/source hints, Program Detail program-scoped initiative/value creation, Initiative Catalog add/edit handoff with route-state continuity, Value Library template management and template-to-value-item snapshots, separated Value Stories inventory, page-native local search/filter behavior, and rules-first taxonomy suggestions.
- Future: bulk-entry table, richer collaboration/assignment, standalone ContributionClaim and EvidenceSignal CRUD, deeper enterprise workflow integration, LLM refinement, dependency-aware scheduling, export builder, scheduled delivery, and permissions. These should not be added until the contributor capture loop remains fast and the executive value story remains clear.

## Purpose of This Document

This document defines the desired user experience, visual direction, screen structure, wireframe logic, and core interaction flows for the OutcomeLine web application.

This app must do two things equally well:

1. make it extremely easy for contributors to capture large volumes of incremental value
2. make it extremely effective for leaders to consume, present, and discuss value in a polished executive setting

This is not just a CRUD app.
It is a **value storytelling application** with a sleek, modern, enterprise-grade UX.

---

# 1. UX Vision

## Product Experience Goal

Create a web experience that feels:

- modern
- sleek
- strategic
- polished
- intuitive
- low-friction
- visually impressive without being flashy
- presentation-ready

The app should feel like a blend of:

- modern enterprise planning software
- a clean strategy dashboard
- an elegant roadmap/timeline tool
- a business storytelling layer

## Experience Priorities

The interface must optimize for:

- very fast scanning
- simple editing
- low visual noise
- smooth navigation
- strong visual hierarchy
- elegant use of whitespace
- clear distinction between initiatives and value delivered
- seamless movement between contributor mode and executive mode

---

# 2. Core UX Principles

## Principle 1 — Timeline First

The roadmap/Gantt experience is the hero surface of the application.

The primary UI should make it effortless to understand:

- what initiatives exist
- how they are structured
- when value is being delivered
- what value was recently delivered
- what value is expected next

## Principle 2 — Executive Readability

Everything shown to executives should be:

- concise
- visual
- business-facing
- uncluttered
- interpretation-ready in seconds

## Principle 3 — Low-Friction Authoring

Contributors may need to enter 50–100 value items across long planning horizons.
The creation experience must therefore be:

- lightweight
- fast
- suggestion-rich
- minimally repetitive
- easy to edit inline

## Principle 4 — Beautiful, but Practical

The UI should be aesthetically pleasing, but the beauty should come from:

- spacing
- typography
- hierarchy
- subtle motion
- clean charting
- polished timeline rendering

Not from:

- heavy gradients
- novelty visuals
- decorative clutter
- flashy animations

## Principle 5 — Presentation Native

The app should support business review meetings directly.
It must include:

- presentation mode
- clean fullscreen timeline presentation
- dashboard presentation mode
- PowerPoint-slide-ready export layouts
- visuals that look strong when screenshotted or copied into decks

---

# 3. Visual Design Direction

## Look and Feel

Use a refined enterprise-modern design system.

### Recommended visual traits

- white or very light neutral base
- subtle gray structure panels
- restrained accent color palette
- crisp typography
- rounded but not overly soft cards
- thin borders
- understated shadows
- minimal iconography
- strong contrast for important signals

## Tone

Should feel closer to:

- boardroom-ready SaaS
- strategy product
- premium enterprise dashboard

Not like:

- playful consumer software
- dense project management admin panel
- overly technical engineering console

## Recommended UI style references

The intended feel is:

- premium planning workspace
- elegant analytics product
- polished enterprise presentation surface

---

# 4. Layout Architecture

## Global App Shell

> **Legacy MVP Framing**
> The nav labels below are historical planning language. Current route inventory defines the live shell: Dashboard means Executive Scorecard, KPIs are compatibility/governance data, and Admin is not a mature first-class route.

Use a modern application shell with:

### Left Navigation Rail

Persistent, clean, icon + label nav:

- Dashboard
- Timeline
- Initiatives
- Value Library
- KPIs
- Presentation
- Admin

### Top Command Bar

Contains:

- global search
- date range selector
- business area filter
- presentation mode toggle
- add value item CTA
- user/profile menu

### Main Content Area

Flexible canvas depending on screen:

- timeline
- dashboard
- list/detail
- fullscreen presentation

### Right Context Panel

Contextual only when needed:

- detail preview
- edit drawer
- suggestion panel
- filters panel
- quick metrics

---

# 5. Information Hierarchy Model

The application should visually distinguish between these layers:

## Layer 1 — Portfolio / Program

Highest-level grouping for major strategic efforts.

## Layer 2 — Initiative / Project

A project, enhancement, or run-the-business effort inside a program.

## Layer 3 — Incremental Value Item

A milestone-like value marker attached to a project timeline or shown as a time-span.

## Layer 4 — Supporting Metadata

Category, KPI tags, Needle Mover Score, confidence, beneficiary, notes.

This hierarchy must be clear on the timeline and in detail views.

---

# 6. Timeline / Gantt Experience Specification

# 6.1 Timeline as the Signature Screen

## Purpose

Provide a stunning, executive-friendly roadmap/Gantt view where:

- major initiatives are visible over time
- programs can contain nested initiatives
- incremental value markers sit on top of initiative timelines
- users can filter or simplify the view based on audience

## Structural Model

The timeline should support:

### Program Rows

Collapsible parent containers.

### Initiative Rows

Child rows nested under programs.

### Incremental Value Markers

Placed on top of initiative bars or aligned to their row.
Typically shown:

- at milestone points
- at phase completion
- at expected outcome dates
- optionally as small spans for sustained value periods

### Swimlanes

Use swimlanes by:

- business area
- program
- strategic objective
- beneficiary group
- optionally custom grouping later

You said “swim lessons”; this should be implemented as **swimlanes**.

---

# 6.2 Timeline Visual Behavior

## Initiative Bars

Each initiative should render as a sleek horizontal bar with:

- start/end boundaries
- subtle fill
- status color cue
- hover state
- optional completion progress hint

## Timeline Edit Mode

The working timeline includes an Edit Timeline action in the interactive toolbar. When active, a compact sticky edit bar appears with an Edit mode pill, pending-change count, Save changes, and Cancel.

Edit mode behavior:

- program rows expose a lightweight `+ Initiative` action
- initiative rows expose a lightweight `+ Value Item` action
- clicking an editable program lane opens an anchored value-item popover prefilled with the clicked date and an inline target-initiative selector
- clicking an initiative lane in edit mode opens an anchored value-item popover prefilled with the clicked date
- initiative creation remains available from the program quick action and secondary lane action
- new items appear immediately on the timeline with a dashed unsaved outline
- dragged initiative bars and value markers show pending rings until saved
- drags and creates remain local to the edit session until Save changes
- invalid draft items show warning outlines and block Save
- presentation and capture routes never show edit controls

Creation and detail popovers should use viewport-safe fixed positioning. They should preserve the clicked-date anchor feeling, flip away from right/bottom edges, clamp below app chrome, and scroll internally when content is taller than the available viewport.

Initiative bars support three edit gestures:

- left-edge drag changes start date only
- right-edge drag changes end date only
- body drag moves the full range while preserving duration

Value markers remain discrete milestones. Horizontal drag changes the value item date only; lane reassignment is out of scope for this slice.

## Program Rows

Programs should appear as larger structured headers with:

- expandable/collapsible children
- summary counts
- summary value indicators
- subtle grouping background

## Incremental Value Markers

Value should appear as elegant milestone icons or markers placed on or just above the timeline bar.

### Marker options

- diamond marker
- circular milestone marker
- value badge with icon
- compact labeled chip for important items

### Marker design goals

- highly readable
- visually distinct from project milestones
- color-coded by impact or category
- elegant enough for executive viewing
- never visually noisy even with many markers

## Marker Interaction

On hover/click:

- show short title
- business value statement
- Needle Mover Score
- category
- date
- linked initiative
- beneficiary
- optional KPI tag strip

---

# 6.3 Timeline Time Controls

## Views

Support:

- Quarter view
- Half-year view
- 1-year view
- 2-year view

MVP must be especially strong for:

- quarter-over-quarter
- annual view
- 2-year planning view

## Zoom Behavior

Allow smooth switching between:

- month granularity
- quarter granularity
- annual summary scale

The live timeline separates the stable roadmap horizon from the visible viewport. The horizon defaults to today minus one year through today plus three years and stays intact while the user zooms or pans. The viewport is the visible window inside that horizon and is persisted in share links as `viewportStart` and `viewportEnd`.

Zoom is anchor-based: wheel and pinch zoom around the pointer/finger position on the time grid. The minimum viewport is roughly one week; the maximum is the full roadmap horizon, up to the eight-year roadmap cap. The semantic zoom label is derived from duration:

- Roadmap: multi-year horizon with quarter ticks
- Year: 12-24 months with month ticks
- Half-year: 6-11 months with month ticks
- Quarter: 3-5 months with month ticks
- Month: 1-2 months with week ticks
- Weeks: 7-30 days with daily or two-day ticks

The zoom control bar stays visible above the timeline canvas. "Fit roadmap" restores the full horizon in one click, while "Quarter" and "Month" jump to common working windows centered near today. The native browser scrollbar is visually hidden on the timeline canvas for a clean executive surface, but overflow, keyboard navigation, vertical scroll, and drag panning remain available.

## Sticky Time Header

The timeline should keep the calendar axis sticky when scrolling.

## Sticky Row Labels

Program and initiative names should remain visible while horizontally scrolling.

---

# 6.4 Timeline Filters and Display Modes

Users should be able to quickly toggle between clean views.

## Core Filters

- default visible: program scope, time horizon, recent/upcoming value timing, and presentation mode
- backstage / More options: business area, value category, impact level, time scale, exact date range, review presets, header/summary display toggles, reset, and copy link

Older or future contributor filters should remain available only when they help a working review:

- business area
- program, including a compact multi-select for one or several programs
- initiative type
- value category
- impact level
- KPI
- owner
- beneficiary
- date range

## Display Toggles

The default executive surface should not show a wall of display toggles. It should keep only recent/upcoming value timing and presentation mode visible, while deeper display mechanics stay in More options or contributor disclosures.

- show programs only
- show initiatives only
- show value only
- show completed value only
- show upcoming value only
- show recent + upcoming value
- hide large projects
- hide metadata
- compact mode
- presentation mode

## Recommended Executive Toggle Set

The default top-of-timeline segmented control:

- All
- Recent
- Upcoming

`Presentation` should be a direct route action rather than another segmented state. Advanced focus presets such as Full Roadmap and Value Focus can remain in More options for contributor or analyst review.

This is important because it lets the same data tell different stories without rebuilding the view.

## MVP Storytelling Controls

The implemented timeline should keep these controls compact and meeting-friendly:

- program filter
- time horizon selector
- recent/upcoming value timing
- presentation route action
- More options disclosure for business area, advanced focus/story mode, value category, Impact Index, time scale, exact date range, display toggles, reset, and copy-link utilities

Filter state should be stored in URL query parameters so a leadership-ready view can be refreshed or shared without losing context.

The MVP program filter must support a selected set of programs without turning into an admin-heavy control. Selected program names should appear as concise scope chips on presentation and capture surfaces.

The live roadmap timeline viewport should feel directly manipulable. Users can scroll normally or drag the timeline canvas vertically and horizontally to pan through dense program rows and wider date windows. Buttons, markers, row actions, and popovers keep their normal click behavior; panning belongs to the timeline canvas itself. Keyboard arrow, Page Up/Page Down, Home, and End movement should also work when the timeline viewport has focus.

## Compact Timeline Shell

The timeline route should default to a compact executive-workspace layout:

- left navigation collapses into an icon rail with tooltips, active-state clarity, and recognizable app-style icons
- the title/header region starts collapsed into a small sticky header
- the sticky header keeps the current title, scope/date context, and primary actions visible without a large hero block
- story summary starts collapsed so the timeline owns the primary canvas
- users can reopen the header/title region and the story summary from the compact header
- the sticky toolbar is limited to Program scope, Time horizon, Value timing, and Presentation so the first read is the Program-grouped value timeline instead of a configuration surface
- advanced filters and display utilities stay behind `More options`
- saved cadence views and meeting actions sit behind a compact disclosure so meeting workflows remain available without consuming first-load vertical space

The default desktop experience should show the roadmap timeline immediately on load. The screen should feel like a focused executive app surface, not a tall admin page.

On mobile and narrow tablet widths, the working timeline may become read-oriented, but it must not collapse into an undifferentiated card stack. Add a compact `Value over time` chronology cue before or with the value cards: show the current visible date scope, Recent delivered / Current review / Next forecast / Later cadence sections, top proof or forecast cues, and at-risk/evidence-needed markers when present. This mobile chronology should supplement the cards, preserve URL-backed filters and viewport state, avoid horizontal overflow, and stay lighter than a dense scheduling tool.

Refined shell behavior:

- collapsed navigation remains a left-side vertical rail on narrow browser widths instead of becoming a top nav
- collapsed nav icons show delayed hover/focus labels after roughly half a second
- the command bar roadmap story name is editable inline; current persistence is local until a canonical story-name model is added
- top create actions are compact icon buttons: a scored value-marker plus action and an initiative-bar plus action
- normal timeline story mode controls content framing only; executive presentation is launched through the dedicated Timeline Slide route
- the normal timeline header is a compact metadata strip with lightweight Header/Summary toggles, not a page hero
- the working timeline itself is the hero surface: Program lanes are primary, value-bearing Initiative rows rise above quiet planning rows, Initiative bars carry readable names, and Value Item markers render as visible cards with business-value copy plus KPI / Metric or value-score context
- recent/upcoming rollups and leadership attention remain available as collapsed briefing support instead of pushing the Gantt below the fold
- filter popovers should overlay the page and stay readable without creating a scrollbar inside the toolbar

## Saved Cadence Views

Timeline and dashboard should include a compact saved-view control for recurring LT meetings.

Users should be able to:

- save the current storytelling state with a name
- reopen it later
- overwrite it after refining filters
- delete it
- open the saved view as a Review Pack meeting home
- open the saved state in working, presentation, or capture-safe routes
- launch a saved cadence view directly into the executive timeline slide, dashboard scorecard, clean capture, or working view
- copy a shareable link that preserves the exact meeting state

This is not a saved-report builder. The control should feel like meeting-prep convenience, not a management console.

## Review Pack Launcher

Each saved cadence view should also open as a compact manufacturing operating Review Pack surface at `/review-pack/:id`.

The Review Pack is the meeting home for recurring LT reviews. It should show:

- saved view name
- Initiative Catalog source/lens context when launched from `/initiatives`
- intended surface label
- generated / reviewed date
- date range
- preset
- selected program scope
- business area and value category when selected
- Needle Mover threshold when selected
- included executive surfaces
- readiness legend for Delivered proof, Forecast contribution, Evidence gaps, At risk, and Decisions needed
- lightweight summary signals from existing Timeline, Executive Scorecard, Benefits, Metric Trends, and Governance data
- Initiative Catalog-derived weekly packet sections for ready-to-brief initiatives, value stories needing proof, sponsor attention, and release/material/engineering blockers
- compact packet metrics for upcoming proof, weak evidence, forecast risk, sponsor decisions, and persisted governance concerns

The primary content should be a meeting-launch agenda, not an export-builder workflow:

- Initiative Catalog leadership packet
- Timeline Review
- Executive Scorecard
- Executive Benefits
- Metric Trends
- Briefing Readiness

Each card should use business-facing operating-review language and launch the existing presentation or working route with the exact saved cadence state. Initiative packet links should return to the same filtered catalog context, including selected initiative and release/material/engineering lens when present. Briefing Readiness links should add the Review Pack source cue while preserving saved Program / Initiative / Value Item context so the cleanup surface opens on the meeting scope. Supporting links should stay restrained and include working views, capture-safe artifact views, Print / Save PDF, and Copy Link. Governance should appear as an audit/readiness drillback, not the executive front door. The surface should feel like a COO/CIO/SVP Manufacturing meeting launcher, not an export builder, report builder, or saved-report admin page.

## Meeting Action Bar

Working timeline and dashboard views should expose a compact action area for recurring leadership preparation:

- Open Timeline Slide
- Open Executive Scorecard
- Open Clean Capture
- Open Review Pack when a saved cadence view is selected
- Open Review Pack from Initiative Catalog with current catalog filters, selected initiative, and active value lens
- Copy Shareable Link

Saved cadence views should show their intended surface and provide one-click launch actions without requiring users to reconstruct filters. Dedicated presentation and capture artifact routes should keep the visible canvas free of app chrome and utility controls; print, copy, and route-launch actions belong in the upstream working or review-pack launch surfaces unless a route explicitly uses a non-artifact, print-hidden utility area outside the captured canvas.

## Recent and Upcoming Definitions

Use one shared definition across dashboard, timeline, and timeline summary panels:

- recent value = value item start date in the last 90 days through today
- upcoming value = value item start date from tomorrow through the next 180 days

The Recent Wins and Upcoming Value presets should be backed by API filtering, not front-end-only hiding.

## Timeline Summary Panel

The timeline screen should include a lightweight executive summary next to the hero surface. It should show:

- visible value item count
- top Needle Mover visible value item count
- recent wins for mixed/recent modes
- upcoming value for mixed/upcoming modes
- selected marker detail when a value marker is clicked

This panel is a storytelling aid, not a full dashboard replacement.

## Timeline Drilldowns

Initiative rows and value markers should provide clean hover/click popovers.

Initiative popovers should summarize:

- title
- parent program
- date range
- status
- visible value count
- top Needle Mover value count
- top value categories

Value marker popovers should summarize:

- title and outcome statement
- `Why this work changes the outcome` as the first narrative line
- decision needed, using leadership verbs such as Accelerate, Unblock, Fund, Validate, De-scope, Escalate, Refresh evidence, Assign owner, or Confirm review when relevant
- operating consequence and aerospace consequence chips
- evidence posture, evidence source type, evidence source, last updated date, owner, confidence, validation state, and stale evidence warning when applicable
- finance posture: Not financial, Forecast only, Finance-reviewed, or Validated
- date and recent/upcoming timing
- impact
- category/subtype where available
- linked initiative
- concise KPI tags

Popovers must be compact, readable, and presentation-grade. They should improve interpretability without becoming a drawer or obscuring the full timeline.

---

## 2026-05-03 Addendum: Timeline Executive Decision Instrument

The Timeline should feel less like a polished roadmap and more like a boardroom decision surface. It must answer:

- what value has been validated
- what value is forecast or directional only
- what is late, blocked, weak, stale, or unsupported
- which aerospace operating consequence each value moment affects
- what leadership needs to decide today

Required first read:

- a compact Executive Decision Strip above the timeline for decisions needed, risks requiring action, validated wins, weak-evidence claims, forecast-only value, blocked/late value, and finance / operations / quality validation needs
- an operations-pressure layer that names the constraint, the value relief, when relief is expected, and confidence
- changed-since-last-review signal for saved cadence or presentation contexts; if no durable prior snapshot exists, say so quietly instead of fabricating history

Marker and cluster behavior:

- markers should visibly separate Validated, Finance-reviewed, Forecast only, Directional, Evidence weak, Evidence stale, Needs validation, Not financial, and Operational proof only
- clusters must summarize negative states, for example `5 value moments: 2 validated, 1 forecast, 1 stale, 1 blocked`
- quality/compliance markers should carry stronger posture such as Audit readiness, Containment evidence, Certification dependency, Release-critical, Unresolved risk, Compliance review needed, Escape risk, or Inspection readiness
- presentation/capture routes should keep the decision strip, evidence warnings, and operations pressure screenshot-safe while hiding contributor edit controls

Aerospace consequence labels should use plain operating language such as Delivery protection, Shortage risk, Supplier recovery, BFE visibility, Long-lead constraint, MRB aging, AOG response, Quality containment, Audit readiness, Certification dependency, Engineering response, Working capital exposure, Customer commitment, Fleet impact, and Service-parts readiness.

Do not invent aircraft, fleet, customer, contract, or finance details. Use exact seeded/source data when available; otherwise use generic program-safe language.

---

# 6.5 Timeline Density Strategy

The product must handle a large number of value items without becoming unreadable.

## Density tactics

- smart marker stacking
- collision avoidance
- abbreviated labels
- label-on-hover for dense mode
- expand row for full detail
- automatic clustering when zoomed out
- selective marker emphasis for highest Needle Mover Score items

## Marker Prioritization

When many items exist in one time window:

- show the most important 1–3 visibly
- cluster the rest as a small count badge
- allow expansion to see all

Example:
`+6 more value items`

This is essential for 50–100 value items across 1–2 years.

---

## Locked MVP Density Behavior

Timeline density is handled as an information-design layer over the existing roadmap payload.

The live timeline should:

- keep low-density rows nearly unchanged
- stagger nearby markers into collision-safe lanes
- cluster nearby value events only when row/time-scale density requires it
- preserve x-axis date accuracy for both individual markers and clusters
- show direct labels only for the strongest proof points when density rises
- expose a polished `Show more` row expansion for dense initiatives

Cluster semantics:

- cluster count communicates how many value events are represented
- cluster color communicates recent-heavy, upcoming-heavy, or mixed value timing
- top Needle Mover clusters receive stronger visual weight
- hover/click reveals a curated list of contained value items without dumping unstructured metadata

Presentation/capture density behavior:

- presentation timeline rows stay curated and do not auto-expand
- presentation timeline artifacts support deterministic review-cadence horizons through `mode=near-term`, `mode=annual`, and `mode=strategic`; the default is annual, explicit date/query filters remain honored, and mode is shown only as static slide metadata
- presentation timeline rows are selected by executive story priority, not source order; prioritize high-impact value, recent delivery, upcoming value, sponsor/risk attention, evidence readiness, outcome/KPI relevance, strategic program context, and parent initiative rows when space is limited
- clustered markers may appear on the executive slide when needed; near-term mode clusters less aggressively to preserve recent/upcoming contrast, while strategic mode clusters and suppresses labels more aggressively for board-level readability
- the headline should state the simple value story in CIO/SVP briefing language: what value was recently delivered and what near-term value is coming next
- slide-level business callouts are capped at 3 and should answer Recently delivered, Near-term value, and Sponsor attention with short value phrases, not paragraph cards or truncated text boxes
- direct marker labels remain limited to the strongest proof points, with marker priority favoring delivered or soon-to-deliver value, strong evidence, decision-required/at-risk posture, validation needs, and operational-measure relevance
- working Timeline labels should use the same executive-value priority: high-impact value, recent/upcoming value, decision-required posture, missing/stale/weak evidence, forecast-only value, validation needs, and quality/compliance attention should win label budget before routine lower-priority milestones
- print and screenshot output should remain clean, with a fixed 16:9 artifact box, no app chrome, no hover-only UI required to understand the main story, no page/internal scrollbars, and no page breaks inside the slide.

Dense demo and regression expectations:

- the product must be validated against a realistic seeded portfolio with 50+ value items, clustered milestone windows, mixed Needle Mover Score levels, and both recent and upcoming outcomes
- live dense rows should prioritize staggered markers and one strongest direct label before asking the user to expand
- row expansion should reveal additional markers without changing date placement or turning the row into a scatter plot
- clusters should stay elegant and business-facing; they should communicate concentrated value activity rather than rendering internals
- the dashboard presentation scorecard should remain curated under density, using representative recent/upcoming proof points instead of full lists
- print and capture routes should hide hover-dependent UI, preserve slide spacing, and avoid splitting cards or timeline rows awkwardly

---

# 7. Dashboard UX Specification

> **Legacy MVP Framing**
> Generic dashboard language below now resolves to the Executive Scorecard. Do not introduce a broad BI dashboard, score-first KPI grid, or fake KPI baseline treatment from this older language.

# 7.1 Dashboard Intent

The dashboard should feel like a polished executive summary layer.

It should answer:

- what value has been delivered recently
- what value is coming next
- where value is concentrated
- which initiatives are contributing most
- what categories of business value are being realized
- what evidence/readiness gaps need sponsor action

---

# 7.2 Dashboard Layout

Use a modular but restrained layout. The working dashboard now defaults to the Executive Value Scorecard, with `/dashboard`, `/dashboard/executive`, `/executive-scorecard`, `/capture/dashboard`, and `/presentation/dashboard` serving the same executive-facing scorecard surface.

## Executive Scorecard Hierarchy

The scorecard should fit cleanly into a 1440px-wide leadership screenshot and prioritize:

- recently delivered value
- value expected next
- value at risk
- value needing evidence or validation
- leadership attention required

## Layout

- compact header with title, date subtitle, filters, present action, and a single export menu
- first-screen executive brief with portfolio scope, concise takeaways, readiness/evidence posture, recent/upcoming timing, and highest sponsor attention
- compact benefit-readiness strip for Ready to brief, Forecast, Needs validation, Needs evidence, At risk, and No value story
- timeline-backed value support board with Delivered Value Proof, Next Forecast Contribution, Needs Evidence / Validation, At-risk Value Markers, and Sponsor Attention lanes
- compact supporting metric strip with four small cards: Recent Value Gains, Upcoming Value Gains, Value Needing Attention, and Program Value Status
- executive narrative row with Recently Delivered, Upcoming Value Moments, and Sponsor Action Required
- strategic contribution row with Enterprise Priorities, Outcome Proof Summary, and Programs Driving Value
- drilldown strip with action-oriented next steps: Open Full Timeline, Review Value Proof, Brief Leadership, and Record Benefit Readiness Review

The working scorecard may include Benefit Readiness Review, Executive Briefing Queue, Timeline Snapshot, and proof/forecast cadence support below the executive story. These patterns must stay subordinate to the first-screen value-over-time narrative and must use business readiness language instead of control tower, task queue, or admin framing.

The supporting metric strip should not behave like a wall of large dashboard tiles. Each card should show one dominant value, one short explanatory line, and a restrained accent/status treatment so leaders can scan the portfolio signal while the timeline-backed story remains visible higher on the page.

The working scorecard header should be compact: date range, program scope, business priority, confidence, and presentation/export controls remain visible as an inline control band instead of a tall form-like header. Capture and presentation variants should compress the header, score strip, narrative cards, and contribution rows into a tighter boardroom frame while preserving the same simplified story.

## KPI / Value Measures

The executive scorecard should show which enterprise KPIs are being moved by the current value story. The KPI / Value Measures card rolls up mapped value items into a concise leadership view:

- KPI name
- unit of measure when available
- linked outcome count
- realized, forecast, and at-risk contribution counts

Seeded demo data must include at least one related KPI per meaningful value item, with stronger examples carrying multiple relevant KPI mappings so leadership can see how incremental value connects to enterprise measures.

## Leadership Attention Model

Sponsor Action Required should stay intentionally selective. Items appear only when a deterministic sponsor trigger exists:

- value date slipped beyond the configured threshold
- confidence dropped below the threshold for a high-impact outcome
- blocker severity is high enough to threaten value
- owner or sponsor decision is due soon
- material future value is not backed by high confidence

Each attention item should show the trigger reason and the needed action. This card must never become a general exception report or a filler list.

## Presentation Mode

Presentation mode should:

- hide low-priority filter chrome
- hide edit, drawer, drilldown, review, queue, and management controls
- cap narrative cards to three items
- avoid internal scroll regions
- use fixed-light, high-contrast scorecard styling for PowerPoint capture
- preserve date range, program, priority, confidence, and presentation/capture state when opening timeline or detail routes
- remain screenshot-safe as a single executive scorecard frame where practical

## Incomplete ROI Data

When financial value is unavailable, the scorecard must not fabricate currency precision. It should use count-based or directional labels such as delivered outcomes, forecast value moments, or high-impact outcomes, with copy that makes the fallback clear.

---

# 7.3 Dashboard Visual Behavior

Use charts that are:

- crisp
- minimal
- readable in meetings
- screenshot friendly

Recommended chart types:

- horizontal bar charts
- stacked bars
- clean donut only when it truly helps
- timeline trend strips
- ranked cards

Avoid:

- overly decorative charts
- radar charts
- cluttered legends
- excessive colors

---

# 8. Presentation Mode Specification

# 8.1 Purpose

The app must support live business reviews.

Presentation mode should allow the user to confidently present in front of executives without awkward UI clutter.

## Goals

- fullscreen clean view
- minimal controls
- maximum readability
- strong visual storytelling
- no admin noise
- easy stepping between views

---

# 8.2 Presentation Mode Types

## Timeline Presentation Mode

Shows a clean roadmap/value view with:

- large time scale
- bigger row spacing
- larger marker labels
- hidden editing controls
- hidden admin panels
- optional highlight of recent and upcoming value

## Dashboard Presentation Mode

Shows a curated executive dashboard with:

- only the most relevant widgets
- larger typography
- cleaner spacing
- presentation-safe card layout

## MVP Presentation and Capture Routes

The current implementation supports focused clean web surfaces:

- `/presentation/timeline` for a dedicated 16:9 executive timeline slide
- `/presentation/dashboard` for a curated dashboard summary slide
- `/presentation/benefits` for a one-page executive benefit board
- `/presentation/benefits/trends` for forecast-vs-actual benefit movement
- `/capture/timeline` for clean current-view timeline capture
- `/capture/dashboard` for clean current-view dashboard capture
- `/capture/benefits` for clean benefit summary capture
- `/capture/benefits/trends` for clean benefit trend capture

These routes preserve the same query-param state as the live timeline, scorecard, benefits, and trends filters where applicable, including multi-program `programIds`. They hide the normal app shell, visible working controls, edit controls, filter clutter, popovers, drawers, and utility form controls so the browser itself can be used for screenshots or print-to-PDF. They should remain light-safe even when working dark mode is enabled and should not introduce horizontal overflow at 1440x900 or common 16:9 screenshot sizes.

The current implementation also provides one-click launch affordances from working views and saved cadence views into these routes. Users should be able to tune a Machine Visibility or Material Readiness review once, then open the timeline slide, executive scorecard, executive benefits, metric trends, clean capture, print flow, or shareable link without manual route editing.

Saved cadence views can also be opened through `/review-pack/:id`, a frontend-led manufacturing operating review launcher that preserves the saved query-param state and ties Timeline Review, Executive Scorecard, Executive Benefits, Metric Trends, Briefing Readiness, and capture-safe artifact routes into one repeatable meeting path. It is the recommended entry point for repeat LT reviews when the saved view already represents the meeting scope.

## Narrative Focus Mode

Optional guided view where the app spotlights:

- recent wins
- current delivery
- upcoming value
- top impact areas

---

# 8.3 Presentation Controls

In presentation mode, provide a simple floating mini-toolbar:

- next view
- previous view
- exit presentation
- date range selector
- audience mode selector
- export current view

Nothing more.

---

# 9. PowerPoint-Ready Output Specification

# 9.1 Objective

The app should generate visuals that can be copied or screenshotted directly into PowerPoint and still look polished.

This is a major differentiator.

---

# 9.2 Export Type A — Executive Timeline Slide

A designed, infographic-style slide view generated from timeline data for a chosen time range.

## Contents

- title
- subtitle/time range
- selected business area / portfolio scope
- concise timeline visual
- 3–6 key recent value items
- 3–6 upcoming value items
- key callout chips
- optional KPI/value category summary

## MVP Slide Composition

The implemented executive timeline slide includes:

- a fixed 16:9 white slide canvas with no app chrome or working-page filters
- presentation/capture timeline artifacts render the slide only; navigation links, print/copy buttons, filter controls, edit affordances, hover-only controls, and working-route chrome belong upstream of the artifact, not inside or above the captured canvas
- a strong executive headline area with a slide title, mode/horizon/generated metadata, query-scope context, and one concise value sentence that names the recently delivered value and the near-term value
- deterministic horizon modes: `near-term` emphasizes last/current/next-quarter execution and recent-vs-upcoming contrast, `annual` emphasizes the current operating year, and `strategic` emphasizes multi-year portfolio value with fewer direct marker labels
- three executive value callouts for Recently delivered, Near-term value, and Sponsor attention; these support the Gantt body and must remain a quiet briefing strip rather than dashboard metric cards
- a dominant program > initiative Gantt body where initiative bars remain the hero and value proof markers sit directly on the timing surface
- each selected slide row may show one compact source-owned KPI / Metric cue beside the business outcome line when linked Value Items provide it, preserving the hierarchy without turning the slide into a KPI dashboard
- distinct marker treatments for delivered, forecast/upcoming, at-risk/decision-needed, needs-validation, evidence-ready, and clustered value milestones
- density limits that cap the slide to the highest-priority initiative lanes and markers instead of trying to show every detail
- deterministic executive story-priority selection that keeps one strongest lane per selected program before supplemental lanes, then favors high-impact, near-term, attention-needed, evidence-ready, outcome/KPI-relevant, parent initiative stories, and the selected horizon mode
- a concise legend for duration, delivered value, forecast value, decision-needed value, validation-needed proof, and grouped value moments, plus a footer note that value statements reflect current brief-ready support and forecast posture
- PowerPoint-safe capture hardening: presentation/capture timeline slides use a fixed-light 16:9 artifact class, centered preview sizing, chrome-free capture sizing, print rules for `13.333in 7.5in`, no internal controls, no page/internal scrollbars, no page breaks inside the slide, and screenshots validated at 1440x900 plus full-HD bounds
- shortened program-scoped titles, concise callout copy, and aligned row labels so seeded dense and one-program views avoid clipped or truncated executive text at 1440x900 and common 16:9 screenshot sizes
- quarter/major time dividers should be visible enough for orientation in a pasted slide, while month/secondary dividers stay quiet; direct marker labels should be short, clamped, and staggered so they do not overlap badly in a 16:9 screenshot

Current density rules:

- show up to 6 initiative lanes on the executive slide
- show up to 4 value milestones per lane in near-term and annual modes, and up to 3 in strategic mode
- show no more than 3 primary slide-level callouts
- label only the strongest markers with short presentation-safe labels
- summarize lower-priority hidden proof as `+N value moments` on lanes and as additional initiatives/value milestones in the footer
- `/capture/timeline` uses the same renderer without browser preview padding or slide shadow

## Purpose

This should read like:

- a strategy slide
- a quarterly value summary
- an elegant roadmap infographic

Not like a raw app screenshot.

## Layout Style

Should be:

- wide-format
- balanced
- whitespace rich
- readable when pasted into a deck

---

# 9.3 Export Type B — Dashboard Slide

A clean slide-ready summary derived from dashboard data.

## Contents

- title
- date range
- value summary numbers
- category distribution
- Needle Mover summary
- recent delivered value
- upcoming value
- top initiatives

## MVP Slide Composition

The implemented dashboard slide includes:

- an executive scorecard hero for visible outcomes and top needle mover signal
- summary cards for programs, initiatives, and average Needle Mover Score
- category and impact visuals sized for screenshot/PDF legibility
- recent delivered value and upcoming value lists
- top programs by visible value contribution

## Behavior

Should be exportable as:

- PNG
- PDF snapshot later
- copyable image block
- “PowerPoint-ready canvas”

---

# 9.4 Export Type C — Current View Capture

Allow user to export exactly what they are seeing:

- timeline
- dashboard
- presentation mode surface

This should be optimized so exports do not include:

- nav bars
- editing controls
- hover junk
- side panels

The implemented clean capture routes retain a compact context header and summary strip while hiding app chrome and authoring controls. They are intentionally web-native capture surfaces, not a full export-builder pipeline.

---

# 10. Contributor Creation Experience

# 10.1 Authoring Goals

The contributor workflow must be extremely efficient because users may enter many items.

The creation layer should feel:

- fast
- light
- guided
- intelligent
- not form-heavy

---

# 10.2 Primary Add Flows

## Flow A — Add from Timeline

User clicks directly on a time location in a project row.
A right-side drawer opens.

## Flow B — Add from Initiative Detail

User opens project and clicks “Add Value”.

## Flow C — Bulk Entry Mode

User enters many value items in a fast-entry interface.

This bulk mode is especially important for adoption.

---

# 10.3 Value Entry Drawer Design

Use a right-side drawer, not a full page, for most create/edit actions.

## Needle Mover Score Control

The value entry drawer uses a reusable Needle Mover Score gauge instead of the old segmented 1-5 impact picker.

- scale: 0.0-10.0, stored and displayed to one decimal place
- form: interactive top half-circle speedometer gauge
- mapping: 0.0 = -180deg, 5.0 = -90deg, 10.0 = 0deg
- input: click, drag, touch, and keyboard slider semantics
- keyboard: Arrow keys adjust by 0.1, Shift+Arrow adjusts by 0.5, Home sets 0.0, End sets 10.0
- visual behavior: needle, arc fill, center score, and interpolated impact gradient update live while dragging
- band labels: Low impact, Emerging impact, Solid impact, High impact, Needle mover

This control should feel like a polished business-impact interaction, not a generic form field. Error and disabled states must preserve the score color system while remaining accessible.

## Drawer sections

### Section 1 — Basics

- title
- linked initiative
- date / date range
- point-in-time vs span

### Section 2 — Business Value

- category
- subtype
- template
- outcome statement

Template search should stay lightweight and keyboard-friendly. It should rank templates by title/outcome first, then category/subtype, source-system labels, evidence posture, and contextual manufacturing terms such as AOG, MRB, shortage, supplier, forecast, or finance when those terms are relevant to the template. Empty search copy should help contributors find templates by outcome or source system without making the drawer feel heavy.

When a reusable value pattern is selected, the drawer's `Starting language` card should keep the handoff brief but proof-aware: selected template title, concise business-value statement, one primary `KPI / Metric` cue, and an optional `Proof source hint` from deterministic source-hint rules. Machine-capacity patterns should show the compact proof family `Machine Telemetry / CMMS / Maintenance Work Order` even when the saved evidence source defaults to one canonical source such as Machine Telemetry. Do not turn this into a claim/evidence editor; detailed evidence capture and value-link mapping remain in the existing advanced sections.

For high-volume capture, `Save and Add Another` should keep the current initiative/date/template/category context, refresh the surrounding workflow, clear only the value-item-specific story/evidence fields, and show a short non-blocking saved message. When context is available, that message should name the Initiative, date, pattern/category, and KPI / Metric kept for the next draft. Normal Save should keep its existing close/return behavior.

Evidence/source hints should be optional and lightweight. When template, category, outcome, KPI, or rough delivery language strongly suggests a manufacturing proof source, show a compact cue such as MES, ERP, PLM, QMS, MRB System, AOG Support Desk, Machine Telemetry, CMMS, Supplier Portal, Inventory/Spares System, or the machine proof family `Machine Telemetry / CMMS / Maintenance Work Order`, with a single Use hint action. The hint can prefill evidence source fields but must not make evidence capture mandatory.

### Section 3 — Suggestions

Live suggestions based on what user types

### Section 4 — Metadata

- impact
- KPI tags
- beneficiary
- confidence
- notes

### Section 5 — Save Actions

- Save
- Save and Add Another
- Duplicate
- Cancel

---

# 10.4 Live Suggestion UX

Suggestions should feel seamless and intelligent.

## As user types

The system should suggest:

- better business title
- sharper outcome statement
- likely category
- likely KPI tags
- possible beneficiary

## Suggestion UI pattern

Inline suggestion cards just below the edited field or in a lightweight side suggestion panel.

## Required behavior

- non-intrusive
- one-click accept
- easy dismiss
- easy partial apply
- does not interrupt typing

## Example

User types:
“implemented inventory dashboard for parts shortages”

Suggestions appear:

- Improved visibility into parts shortages
- Faster identification of inventory risks affecting support readiness
- Suggested tags: Spare Parts Availability, Stockout Risk, Material Readiness

This should feel more like assisted authoring than AI chat.

---

# 10.5 Fast Tagging UX

Important metadata should be assignable in one or two clicks.

## Use

- chips
- pills
- inline selectors
- quick multiselect

## Best candidates for chip tagging

- value category
- KPI mapping
- beneficiary
- Needle Mover Score
- recent/upcoming flag
- confidence

Avoid requiring deep dropdown navigation for common actions.

---

# 10.6 Bulk Entry Mode

This is likely essential for real enterprise usage.

## Purpose

Allow a contributor to rapidly enter many incremental value items across a quarter/year view.

## UX shape

A spreadsheet-like or structured list-entry panel with:

- project
- date
- title
- business value suggestion
- impact
- category
- KPI tag

## Features

- add row quickly
- duplicate prior row
- paste from structured text
- inline suggestions
- keyboard-friendly editing
- save in batches

This should dramatically reduce friction for large-scale capture.

---

# 11. Initiative and Program Management UX

# 11.1 Hierarchy Support

The UI should support:

- program
- initiative/project
- optional nested project or workstream

For MVP:

- program > initiative
- optional child initiative later

## Visual cues

- indentation
- expand/collapse chevrons
- row tinting
- count badges

---

# 11.2 Initiative Detail Page

Should balance detail with readability.

## Sections

- title/header
- dates/status
- business area
- summary of value delivered
- mini timeline
- value items list
- recent vs upcoming split
- related KPIs
- notes/history

---

# 12. Screen-by-Screen Wireframe Specification

# 12.1 Dashboard Screen

## Layout

- top summary band
- center analytics grid
- lower storytelling cards
- right optional insights panel

## Primary actions

- filter by date/business area
- open presentation mode
- jump to timeline
- export dashboard slide

---

# 12.2 Timeline Screen

## Layout

- top toolbar
- sticky filters row
- left hierarchy panel
- central timeline grid
- right detail drawer on selection

## Primary actions

- expand/collapse program
- select project
- add value marker
- toggle view mode
- filter/hide/show layers
- enter presentation mode
- export executive slide

---

# 12.3 Initiative List Screen

## Layout

- clean searchable table
- saved filters
- status chips
- value count and Needle Mover summary

## Primary actions

- open detail
- create initiative
- archive
- group by business area/program

---

# 12.4 Initiative Detail Screen

## Layout

- summary header
- mini timeline strip
- value tab
- KPI tab
- notes tab
- edit drawer

## Primary actions

- add value
- edit dates
- review recent/upcoming value
- export initiative view

---

# 12.5 Value Entry Drawer

## Layout

- step-light form in one panel
- live suggestion section
- tag chips
- metadata footer

## Primary actions

- accept suggestion
- save
- save and add another while preserving initiative/date/template context
- duplicate

---

# 12.6 Presentation Screen

## Layout

- fullscreen content
- hidden navigation
- minimal toolbar
- slide-like spacing
- audience-safe typography

## Primary actions

- next view
- previous view
- change time range
- export current scene

---

# 12.7 PowerPoint Export Builder

> **Legacy MVP Framing**
> A full Export Builder is deferred. Current output paths are presentation/capture routes, browser print/PDF, Review Pack launch links, and visual-regression-safe screenshots.

## Layout

- choose export type
- choose date range
- choose business area / scope
- preview slide canvas
- export / copy image

## Export templates

- Timeline infographic
- Dashboard summary
- Current view capture

---

# 13. Interaction Flow Specification

# Flow 1 — Quick Value Capture on Timeline

1. user opens Timeline
2. clicks on initiative row at date position
3. value drawer opens prefilled with initiative and date
4. user types rough technical phrase
5. suggestions appear live
6. user clicks suggested title/outcome
7. user taps category and KPI chips
8. user chooses Needle Mover Score
9. user saves
10. marker appears immediately on timeline

Goal:
completed in under 20 seconds for routine entry

---

# Flow 2 — Bulk Quarterly Capture

1. user opens bulk entry mode
2. selects quarter or year
3. filters to one business area or program
4. enters multiple value items row by row
5. system suggests titles/categories inline
6. user accepts/refines quickly
7. saves all
8. timeline refreshes with new markers

Goal:
support 20–50 entries in one sitting without fatigue

---

# Flow 3 — Executive Review of Recent and Upcoming Value

1. user selects time range
2. chooses “Recent + Upcoming” display mode
3. timeline reorients to emphasize value markers
4. right insights panel summarizes:
   - recent value delivered
   - upcoming value expected
   - top programs
5. user enters presentation mode
6. view becomes clean fullscreen
7. user exports slide-ready timeline

Goal:
make quarterly storytelling seamless

---

# Flow 4 — Build Slide for PowerPoint

> **Legacy MVP Framing**
> This flow describes an older export-builder concept. Current demo behavior uses presentation/capture routes and browser-native print/PDF rather than a PPTX generation workflow.

1. user opens Export Builder
2. selects “Executive Timeline Slide”
3. chooses:
   - quarter or custom time range
   - business area
   - optional program
4. app auto-selects most pertinent recent and upcoming value items
5. user reviews slide preview
6. exports image or slide-ready canvas
7. pastes into deck

Goal:
save major manual PowerPoint effort

---

# Flow 5 — Dashboard Presentation

1. user opens Dashboard
2. filters to target scope
3. clicks Presentation Mode
4. dashboard simplifies automatically
5. only key cards/charts remain
6. user uses in meeting or exports visual

---

# 14. Usability Requirements

## Must Be Easy for Editors

Editors should not need training to:

- add a value item
- adjust a date
- update title/outcome
- tag KPI/category
- switch between views
- present to leadership

## Must Be Easy for Viewers

Executives should understand:

- what the initiative is
- what value was delivered
- what’s coming next
- how big the value is
- where to focus

within seconds.

---

# 15. Motion and Interaction Style

Use motion sparingly and elegantly.

## Good motion

- drawer slide-in
- subtle hover states
- gentle timeline highlight
- smooth expand/collapse
- clean fullscreen transitions

## Avoid

- excessive animation
- bouncing cards
- distracting motion
- flashy transitions

---

# 16. Responsive Behavior

Primary target is desktop/laptop.
This is where editing and presenting will mostly happen.

## Desktop

Full experience.

## Tablet

Readable presentation and review mode, lighter editing.

## Mobile

Minimal read-oriented experience only, unless later expanded.

---

# 17. Accessibility and Legibility

Because this is for business review:

- high contrast text
- strong type scale
- keyboard navigation for key flows
- visible focus states
- readable chart labels
- export-safe visuals

Presentation mode especially must remain legible from a distance.

---

# 18. Design System Tokens Direction

## Typography

- modern sans-serif
- clear hierarchy
- slightly tighter heading style
- restrained weight variation

## Spacing

- generous whitespace
- consistent 8px rhythm or similar

## Corners

- mildly rounded

## Borders

- subtle, light, crisp

## Shadows

- soft and minimal

## Color Usage

- neutral foundation
- 1 primary accent
- a restrained status palette
- Needle Mover colors used carefully and consistently

---

# 19. MVP UX Prioritization

## Must Have

- polished dashboard
- aesthetically strong timeline/Gantt view
- nested program > initiative hierarchy
- value milestone markers
- filter and display toggles
- quick entry drawer
- inline suggestions
- presentation mode
- recent and upcoming value emphasis
- export-ready visual surfaces

## Should Have

- bulk entry mode
- clustered marker logic
- slide preview builder
- curated executive view presets

## Could Have Later

- storyboard mode
- auto-generated narrative commentary
- multi-slide export packs
- meeting playlist mode

---

# 20. Timeline Interaction Hardening

The compact Timeline route now treats the roadmap as a pan-and-zoom workspace with a stable planning horizon and a visible viewport:

- the loaded planning horizon covers today minus one year through today plus three years and is never destructively rewritten by zoom gestures
- the visible viewport is the date window currently rendered on screen; zoom and pan operate on the viewport within the horizon bounds
- zoom levels are bounded and semantic: roadmap (3-8 years), year, half-year, quarter, month, and weeks (down to 7 days); the semantic level is derived automatically from the viewport duration
- the zoom control bar above the timeline canvas provides one-click "Fit roadmap" (restores full horizon), "Quarter" (centers ~91 days around today), and "Month" (centers ~30 days around today) quick-access buttons
- the current semantic zoom level label is displayed in both the zoom control bar and the axis label
- mouse wheel zoom uses a dampened exponential factor accumulated across 16ms animation ticks, so each 100px of delta produces approximately 8% range change; this prevents the jumpy feel of per-event large range mutations
- mobile pinch zoom follows the same bounded architecture as wheel zoom, anchored around the finger midpoint
- the native browser scrollbar is hidden on the timeline canvas (`scrollbar-width: none`) for a premium planning-surface feel; scroll/drag-pan, keyboard navigation, and accessibility continue to work normally
- the filter rail includes one-line date range presets plus custom start/end dates
- the timeline viewport supports drag panning vertically and horizontally; horizontal drag shifts the visible viewport dates within the loaded horizon instead of rewriting the planning horizon itself
- program headers and the left axis label remain sticky while the time grid scrolls
- users can add a draft initiative from the timeline, drag it across the time axis, and stretch either edge before saving
- draft initiatives can be saved as their own program initiative or nested under another initiative for lightweight planning context
- double-clicking an existing initiative row or duration bar opens a compact edit popup for title, label, status, date range, and business context
- double-clicking a value milestone opens a compact edit popup for outcome title, outcome statement, date, Needle Mover Score, category, and subtype
- saved date changes should visibly move the milestone or shift/stretch the initiative bar after the persisted roadmap refresh
- dashboard Timeline Snapshot markers and rows are actionable detail affordances: clicking either opens a dark, slide-safe value item drawer with full business context plus editable title, outcome, date, impact, confidence, evidence, and notes. Save updates the underlying value item and refreshes the dashboard; Cancel closes the drawer and discards draft edits.

The interaction should feel like an executive roadmap editor, not a dense scheduling tool. The timeline remains the hero surface and draft controls should stay compact enough that screenshots still read cleanly.

---

# 21. Definition of Done for This Step

This step is complete when the coding/design team has:

1. a clear visual direction
2. a defined timeline/Gantt interaction model
3. a clean hierarchy model for programs and initiatives
4. a contributor-friendly value-entry UX
5. a presentation-mode concept
6. a PowerPoint-ready export concept
7. enough wireframe-level clarity to begin design mockups and front-end implementation

---

# 22. Program Workspace UX

## 22.1 Program Gallery

The `/programs` surface is a standalone tile gallery. It should feel like an executive portfolio of program value stories, not an initiatives admin table.

The top of the surface should behave like a compact portfolio command band rather than a decorative hero. It includes the Programs title, a short business-value subtitle, New Program action, and operational-value rollups for program count, active/planned work, initiatives, delivered value, upcoming value, impacted operating signals, and average Impact Index / Needle Mover score.

Filters should stay in a tight toolbar: search, business area, roadmap state, and sort. Search should match program name, sponsor, owner, business area, strategic objective, value summary, initiative names, proof-point headlines, outcome/evidence signals, readiness language, source-system labels, and manufacturing operating context. Show compact filtered-result copy when search is active, and make the empty state explain those searched fields. The toolbar should wrap cleanly on smaller screens without turning into a tall admin panel.

Program comparison detail is backstage support for review prep. It should show missing source-owned KPI / Metric links as an explicit `KPI / Metric links` count, use `Link KPI / Metric` as the focus cue before generic evidence work when that is the briefing blocker, and provide a compact `Review in Briefing Readiness` action that opens focused cleanup for the affected Program / Initiative / Value Item IDs.

Program cards should keep the default first read concise: Program name, Business area, value story, Why it matters, top active Initiative, recent value delivered, next expected value, primary KPI / Metric, and action strip. When supplier/material Value Items still need source-confirming proof, a compact `Source proof check` line may name Supplier Portal, ASN, or ERP before briefing without adding another dense card tile. When factory-machine Value Items still need source-confirming proof, a compact `Machine proof check` line may name Machine Telemetry, CMMS, or Maintenance Work Order proof before briefing with the same one-line treatment.

Each tile uses:

- compact program identity and objective
- business area, owner, sponsor, dates, theme, and roadmap state
- compact signal blocks for initiatives, child initiatives, proof points, delivered value, upcoming value, at-risk value, and average Needle Mover score
- top 2-3 operating-signal/value measure chips with linked proof-point counts
- a visual category/initial marker, business-area accent, state color, and a subtle delivered/upcoming proof-point strip
- an explicit bottom action strip with delivered/upcoming proof-point summary and `Open program ->`

Responsive behavior:

- wide desktop: up to four columns
- desktop: three columns when space allows
- tablet: two columns
- mobile: one column

## 22.2 Program Detail

The `/programs/:programId` surface is a program-level business value command center.

Layout:

- executive decision header with program title, concise business objective, one primary value statement, proof package status, realization posture, leadership recommendation, and the next proof question
- compact Program Value Review / evidence maturity strip directly below the header, answering whether the value story is safe for leadership review
- scoped workbench toolbar for searching within the program and filtering by proof timing, initiative state, and impacted operating measure
- active filter chips and a result summary such as "Showing 6 of 14 proof points" so the current story scope is explicit
- primary main column for a proof-first workstream comparison, with outcome evidence detail as a supporting section lower on the page
- sidebar for quieter workspace shortcuts, objective recap, owner/sponsor context, outcome focus, value measure mix, recent delivered proof, and upcoming proof points

Program Detail search should match program framing, child initiatives, proof-point headlines/outcomes, proof-point language, readiness, source systems, outcome/operating-signal terms, and manufacturing operating context. Child or proof-point matches must preserve the parent initiative/workstream context instead of flattening the program story into disconnected rows. Highlight proof rows and compact titles where it helps scanning, but keep the executive header and review scan readable.

The program roadmap briefing must stay visually distinct from the global timeline. Use nested initiative cards and compact milestone rows instead of a full-width Gantt canvas. Parent initiatives appear as primary cards, child initiatives nest under one parent only, and proof points sit under the initiative they support.

The roadmap briefing is the visual hero after the decision header and review strip. It should read as: program objective -> proof package posture -> workstream value contribution -> next proof moment -> supported business outcomes. Parent workstream cards should lead with the proof statement, status, evidence maturity, next proof question, and supported outcomes. Metrics and internal priority cues support the proof; they should not lead the card. Child initiative cards should be visibly nested with a subtle rail or indentation and inherit program/parent context when created from the workstream.

Value proof points should feel like business evidence, not task rows. Delivered, upcoming, forecast, needs-evidence, and at-risk proof points use restrained badge/dot/accent treatments, keep business outcome chips near the proof statement, and remain compact enough for screenshot-safe program reviews.

Manufacturing engineering proof cues on Program Detail should be a lens over existing value proof, not a technical delivery board. Use them only when engineering response, routing quality, instruction readiness, PLM-to-MES, disposition, production support, release hold, or engineering change proof gaps are material enough to brief at program level; keep the next action tied to source-owned KPI / Metric linkage or dated PLM, MES, QMS, MRB, or production-support proof.

Metric Trends drillback is a first-class Program Detail reading path. When `/programs/:programId` opens with `#trend-source` and source query parameters, the page should show a compact `Metric trend source` panel explaining why the user landed there, count linked proof points and proof records, state the review/proof posture when available, offer Review proof / Open proof point / Back to Metric Trends actions, and handle missing source IDs with the honest message `The trend source could not be matched to current proof records.` Highlighted proof rows must include a visible label such as `Metric movement proof`, not only a color treatment.

The view should also be operational enough to run the program from the page: users can add program initiatives, add child initiatives, add proof points against the selected initiative, and edit core program fields without leaving the workspace. Repeated creation and edit controls should live in quiet `Manage` menus or equivalent secondary affordances so the default readout state remains screenshot-safe and executive-readable: enough detail for a program review, less density than a PM board.

Do not show boardroom-null states such as "No review cue set" in the executive header, review strip, or workstream cards. Translate missing review evidence into an action recommendation, such as setting the next value review, assigning a validation owner, confirming the upcoming proof date, or establishing an evidence cadence. Impact Index / Needle Mover style scores are allowed only as secondary internal comparison signals lower in the page, not as the primary executive measure.

Creation drawers are program-scoped. Add Initiative preselects the program, business area, sponsor, and program date range. Add Child preselects the parent initiative and uses that parent initiative's context where available. Add proof point limits the initiative picker to the current program and preselects the initiative when launched from an initiative card.

## 22.3 Initiative Catalog

The `/initiatives` surface should feel like a roadmap-value catalog of all initiatives. It is for scanning and enriching the initiative portfolio, not for showing large create forms or a plain vertical list.

Layout:

- compact header with `Initiatives by Program`, business-value subtitle, Open Review Pack, New Program, and New Initiative actions
- collapsed `Contributor filters and signals` detail for total initiatives, Ready to brief, Needs validation / evidence, unsupported stories, high-impact initiatives, due-this-quarter initiatives, attention needs, Aircraft release, Material readiness, Mfg engineering, average Impact Index, and contributor capture lenses
- sticky first-line toolbar for search, program scope, More filters, and clear; search should match initiative title, business value headline, program, sponsor/owner, Value Item title, evidence posture text, readiness language, saved governance record text, aircraft-release, material-readiness, manufacturing-engineering, quality/rework labels, outcome/operating-signal text, source-system labels, and manufacturing domain while preserving grouped sections and showing a compact result count
- collapsible advanced filters for program, business area, manufacturing domain/value chain, outcome/operating signal, value type, timing/quarter, proof-point count, impact band, readiness state, and high-impact/low-readiness work
- grouped tile sections by program, business area, outcome/operating-signal link, value type, roadmap state, quarter, impact band, or readiness state
- responsive tile grid with executive-readable initiative cards

Initiative tiles show:

- title, Parent Program, and business area
- one concise operational consequence line, such as release blockers, material readiness, engineering response, supplier commitment, AOG readiness, working capital exposure, or inspection/closeout readiness
- recent Value Item count, upcoming Value Item count, primary KPI / Metric, and simple status (`On track`, `Watch`, `Needs decision`, `Complete`)
- card-level `More context` for roadmap timing/state, briefing readiness, manufacturing domain, Impact Index, owner/sponsor attention, proof next step, contributor next step, outcome/value chips, quality/rework evidence context, and parent/child relationship indicators only when meaningful
- no always-visible readiness badge, proof/evidence grid, quality/rework strip, or next-action block on the default card
- primary `View value brief` action, plus `Add Value Item` and `Edit` as secondary contributor actions

The detail drill-in is the primary workhorse surface and should feel like a page-like initiative workbench, not a cramped quick-edit side panel. It should use a wide overlay with a roomy executive header, sticky action strip, section navigation, summary strip, main proof-point workspace, and a separate readiness/coverage/relationship rail. The proof-point workspace should lead the body before the executive brief, with a compact readiness/coverage/evidence/proof-step posture strip so the user can immediately see whether the initiative is briefable. The first-screen scan should show supported outcome, readiness/evidence, value coverage, next proof step, owner/sponsor attention, manufacturing domain/source, aircraft release readiness when relevant, supply/material readiness when relevant, manufacturing-engineering readiness when relevant, saved governance context when weak value stories have persisted evidence/readiness records, and quarterly review cue. It should show an executive brief, business outcome coverage, linked outcomes/operating signals, value type coverage, readiness language, aircraft-release contribution/related proof/evidence state/next proof step when relevant, supply/material contribution/related proof/evidence state/next proof step when relevant, manufacturing-engineering contribution/related proof/evidence state/dependency-risk cue/next proof step when relevant, saved governance records or generated readiness guidance when relevant, all proof points, parent/child/related initiatives, program link, and timeline context. Proof-point cards should show title, timing, roadmap state, value type, Impact Index, outcome/signal cue, evidence/readiness cue, and edit/open action. Empty initiatives should say `No value proof points attached yet.`, explain why that weakens the story, and offer `Add proof point to this initiative`. Actions should include Add proof point, Edit initiative, Open program, Open governance context when relevant, Timeline context, and Close.

Aircraft release readiness must remain a lens over existing value evidence, not a generic dashboard. It can group initiatives/proof points around shortages, MRB aging, engineering holds, inspection closeout, supplier commitments, AOG readiness, material readiness, production completion blockers, quality closure, and release blockers. Use evidence-safe copy such as `contributes to`, `supports`, `reduces blocker risk`, or `improves readiness`, and keep validated, forecast, needs-validation, and evidence-needed states visually distinct.

Supply / material readiness must also remain a lens over existing value evidence, not a BI dashboard. It can group initiatives/proof points around kit readiness, shortage visibility and warning, supplier commitments and constraints, inventory exposure, working-capital exposure, MRB aging, BFE/material release readiness, and spares readiness. Forecasted and validated value must stay visually distinct; working-capital and inventory exposure should read as `Finance review pending`, `Forecast`, or `Needs validation` unless Finance validation evidence supports a validated/realized claim.

When the Material readiness lens is active, the Initiative Catalog may show a compact proof-check band above the grouped cards. It should summarize filtered material-readiness initiatives, source-owned KPI / Metric gaps, forecast/validation/evidence-review posture, and top supplier/material topics such as shortage advance warning, supplier commitment confidence, MRB aging, or kit readiness. The band should guide users toward source-owned operational measures before briefing; it must not introduce BI totals, fake KPI movement, ROI, or working-capital validation.

Manufacturing Engineering / Digital Thread readiness must remain a lens over existing value evidence, not a technical delivery status board. It can group initiatives/proof points around engineering response, routing quality, work-instruction readiness, PLM-to-MES readiness, repair instruction availability, disposition cycle time, dependency risk, release holds, engineering change readiness, and production support response. Labels should translate delivery work into operational language such as `Improves engineering response`, `Improves instruction readiness`, `Reduces routing dependency risk`, `Supports PLM-to-MES readiness`, and `Improves repair instruction availability`; source-system-only PLM/MES/QMS/MRB mentions should not be enough without operational readiness context.

When the Manufacturing Engineering / Digital Thread lens is active, the Initiative Catalog may show a compact proof-check band above the grouped cards. It should summarize filtered engineering-readiness initiatives, source-owned KPI / Metric gaps, forecast/validation/evidence-review posture, and top engineering topics such as engineering response, instruction readiness, routing quality, PLM-to-MES readiness, disposition cycle time, or engineering change readiness. The band should guide users toward source-owned operational measures before briefing; it must not introduce technical delivery status, fake KPI movement, direct causation, ROI, or owned engineering-baseline claims.

Creation and editing stay in drawers. New Program and New Initiative remain available, but forms do not consume the initial catalog view. Add proof point from an initiative detail preselects the current initiative and passes program/initiative context into the shared value-entry drawer.

The workbench action loop should preserve operating context. `/initiatives` may store the selected initiative, search, grouping, density, advanced-filter visibility, and active filters in route query params so returning from drawer saves or external drillbacks restores the same detail view when that initiative still exists. Add proof point refreshes catalog rollups after save and returns to the same selected detail. Edit initiative refreshes the selected tile and workbench after save. Open Program routes to the related Program Detail; browser back plus the catalog URL is sufficient return context unless a broader shared return-state pattern is introduced elsewhere. Timeline context should use the shared value-story query-state helpers with `value_focus`, the current `programIds`, and optional `initiativeIds` / strongest proof-point `valueItemIds`; if Timeline cannot focus an exact proof point, it should open the closest filtered initiative/value context instead of dropping the user into an unrelated default. Open Review Pack should preserve the current selected program, business area, value type, search, readiness, active release/material/engineering lens, and selected initiative so the weekly packet and catalog drillbacks stay connected.

Governance repair context from Initiative Catalog should stay read-only and evidence/readiness focused. Persisted records may show `Persisted governance record`, review owner, next review date, evidence gap, review-note summary/history, resolution posture, and reopened state where available, with an `Open governance context` action into Briefing Readiness backstage support. Generated recommendations must stay separately badged as `Generated readiness guidance` with explicit `No saved record created` copy. Do not expose owner/date/review-note/resolve/reopen controls from Initiative Catalog, and avoid task-board language such as task, ticket, workflow lane, or assigned work.

# 23. Value Library And Value Stories UX

The Value Library is split into two related route responsibilities:

- `/library` is the reusable value pattern catalog and authoring surface. It should feel like a compact contributor accelerator for selecting, previewing, editing, duplicating, and using reusable business-value language.
- `/value-stories` is the Value Items inventory from existing Incremental Value Items. It should help leaders and contributors find incremental value gains worth briefing without turning into a dense registry, item database, or admin table.
- `/library/value-items` is a legacy alias for `/value-stories`; new navigation and docs should prefer `/value-stories`.

Layout:

- Value Items first read: grouped Incremental Value cards from existing Incremental Value Items, with short proof-point title, business value statement, Program + Initiative hierarchy, Delivered/Upcoming timing with date, source-owned KPI / Metric signal, compact value score if available, attention only when meaningful, and `Copy brief`
- visible Value Item filters are limited to Portfolio / Program, Recent vs Upcoming, KPI / Metric, and Search; the KPI / Metric select may include `Missing KPI / Metric link` as a cleanup lens for proof points that need a source-owned measure before briefing, with a direct Briefing Readiness handoff for the visible missing Value Item IDs; machine source-proof searches may also offer a compact Briefing Readiness handoff when visible machine-readiness Value Items need Machine Telemetry / CMMS / Maintenance Work Order proof or metric-link cleanup
- Value Item groups default to Program context so the inventory stays tied to the Program -> Initiative -> Incremental Value Item hierarchy
- advanced value-story detail such as readiness/trust state, manufacturing value-chain bucket, taxonomy chips, evidence summary, contributor notes, source detail, and technical context stays behind card-level disclosure
- Value Library first read: reusable template catalog as the primary page content, not buried under value-story inventory
- left taxonomy panel with viewport-aware height and one-line category/subtype rows
- category rows with visible chevron, count badge, active accent stripe, hover state, and clear expanded/collapsed animation
- sticky single-line filter toolbar above the catalog detail area
- center compact results list with category color accents, selected/hover states, concise titles, one-line outcome statements, and restrained chips
- sticky right preview/details panel for the selected template
- drawer-based template creation/editing
- right-side Use Template flow that creates a value item snapshot without losing catalog context, and the shared drawer handoff should repeat the selected pattern's primary KPI / Metric plus optional proof source hint so contributors can keep the business-value story source-owned before saving

Filter toolbar:

- search across title, outcome statement, category, subtype, functional scope, KPI tags, suggested KPI labels, source-system language, evidence posture, and manufacturing operating domain
- category filter
- dependent subtype filter
- KPI family filter
- source filter for All / Seeded / Custom
- sort by Most relevant, Most used, Recently updated, Alphabetical, or Newest custom
- clear action and count summary

Value Item cards:

- Value Item cards should not expose raw ContributionClaim, EvidenceSignal, admin, or source-plumbing fields on the default card face
- business value statement is more prominent than metadata; Parent Initiative, Parent Program, achieved/expected date, KPI / Metric, value score, and Recent/Upcoming remain compact supporting fields
- source/evidence/contributor/taxonomy detail stays behind card-level disclosure

Reusable pattern result rows:

- category color gives visual context without heavy repeated label bars
- title should be a specific business outcome and fit on one line where possible
- body should be a one-line value statement
- show at most one impact chip, one evidence/measure chip, and up to two KPI chips
- source badge distinguishes Seeded and Custom
- Use Template is the primary contributor action; Edit and Duplicate remain available but secondary

Preview panel:

- full template title, category, and subtype
- complete outcome statement and longer/default description
- impact types, evidence type, measure style, and suggested KPIs
- Use Template, Edit, and Duplicate actions

## 2026-05-01 Addendum: Operational Impact Measures UX

Executive visuals should feel like a polished aerospace operations scorecard: compact real-unit signals, source/readiness cues, proof tags, and stacked contribution views. When a sourced enterprise snapshot is available, the primary display can show that real measure; when it is not, lead with the contribution claim, evidence signal, review posture, and source caveat rather than inventing a baseline or delta.

Do not expose playful score language in executive-facing surfaces. The normalized comparison value may appear only as `Impact Index`, and only as secondary visual treatment or sorting context.

## 2026-05-01 Addendum: Contribution Storytelling UX

Operational Impact Measures should feel like an executive value-realization narrative, not a BI dashboard clone.

- Outcome snapshots are visually separated from contribution evidence and labeled with their system of record.
- Leading indicators are shown as compact real-unit signals close to the contribution claim.
- Forecasted, observed, partially realized, realized, and validated impact use separate labels.
- Attribution strength is always visible; contributing, enabling, risk reduction, and correlated signals must not be worded as sole-source causation.
- Qualitative proof remains available, but it is labeled as qualitative proof and never converted into fake numeric performance.
- `Impact Index` may support visual emphasis and sorting, but the hero content on executive cards is the outcome, evidence signal, or sourced snapshot.

## 2026-05-01 Addendum: Guided Realization Capture UX

The `Link Business Outcome` workflow should feel like assisted business storytelling:

- Step labels guide contributors without turning the panel into KPI administration.
- Outcome and indicator suggestions are prefilled from the value library category, subtype, template, and KPI tags.
- Contribution type and attribution default to conservative options such as contributing, enabling, or risk reduction.
- Claim text is generated as editable narrative: claim summary, value hypothesis, and leadership interpretation.
- Evidence capture adapts to proof type. Qualitative proof starts with the proof statement and hides numeric-only fields.
- Lifecycle actions create a revision trail instead of erasing the earlier claim.
- Review badges use plain executive language: Evidence Needed, Forecast Needs Review, Attribution Unclear, Stale Evidence, At Risk, Validation Needed, and Additive Warning.

Qualitative proof remains valid when a real numeric measure is not available, but it must be labeled as `Qualitative proof` and not converted into fabricated numeric performance.

## 2026-05-01 Addendum: Value Realization Review UX

The review experience should feel like a polished executive business-value review, not a task list.

Executive Scorecard:

- `Value Realization Review` sits near `Outcome Influence Summary`.
- Cards summarize claim maturity such as Forecasts Awaiting Evidence, Evidence Emerging, Partially Realized, Validated Impact, At-Risk Claims, and Needs Review.
- Each card shows count, top affected outcomes, top programs, strongest evidence signal, and an action cue.

Executive Briefing Queue:

- Cards show business outcome, contribution claim, strongest evidence signal, realization status, attribution, confidence, briefing readiness, review state, and recommended talking point.
- Talking points must use careful attribution language and avoid unsupported causation.
- `Record Realization Review` opens a focused drawer with status, confidence, review note, optional realization-review evidence, forecast-changed marker, and next review date.

Program Detail:

- `Program Value Review` appears near the top as a compact proof-package readiness strip before the full workstream list. It summarizes claims ready for briefing, needing evidence, stale, at risk, partially realized, validated, and the next review date.
- The strongest outcomes influenced should be easy to scan, but Impact Index stays a quiet prioritization cue rather than the headline.
- Claims needing attention, at-risk claims, and next review dates should appear as review cues that help run the program value story, not as a task-board queue.
- Missing review posture becomes an executive recommendation, not an empty/null state.
- The evidence ledger remains outcome-grouped, scan-friendly, and presentation-safe.
- The program brief capture pattern stays on `/programs/:programId` through `?programBrief=capture`. It should show only the board-ready top story: program title and scope/date context, objective/value thesis, proof/readiness posture, realization posture, strongest supported outcomes, evidence/forecast caveats, leadership recommendation, and next proof question.
- Program brief capture should add a compact finance-validation guardrail when existing program proof points contain financial forecast, savings, cost-avoidance, working-capital, or capital-release language. Finance-reviewed forecasts stay labeled Forecast until actual release or savings are validated; operational proof without Finance validation should be briefed as operational evidence, not realized financial benefit.
- Program brief capture must use fixed-light, screenshot/print-safe styling and hide app chrome, workbench filters/search, edit/add/manage buttons, hierarchy management, dense matrices, drawers/popovers, hover-only controls, and form inputs. It should preserve Metric Trends query/fragment drillback behavior on the normal route and must not become a PPTX generator, export job, report builder, or duplicate full-page Program Detail.

Value Item Drawer:

- Linked outcomes show lifecycle status, review state, review badges, next recommended action, latest review note, and a chronological evidence timeline.
- Evidence timeline items show proof type, signal value or qualitative proof text, source, confidence, and review time window.

## 2026-05-01 Addendum: Executive Review Polish

The Executive Scorecard reading path should start with the executive brief, readiness/evidence posture, benefit-readiness strip, and timeline-backed value support, then move into supporting metric cards, outcome influence, benefit readiness review, executive briefing queue, and finally lower trend/program details.

Outcome Influence Summary:

- Show the outcome name and externally sourced metric/snapshot cue first.
- Use compact chips for program count, realization mix, and review needs.
- Keep supporting evidence to the strongest one or two leading signals.

Value Realization Review:

- Use maturity cards rather than a task-board layout.
- Emphasize counts, affected outcomes, affected programs, and the next review cue.
- Make at-risk and needs-review states visible without making them feel like project tasks.

Executive Briefing Queue:

- Group cards by briefing readiness.
- Keep each card screenshot-safe: outcome, claim summary, strongest evidence, compact context chips, talking point, and Record Realization Review action.

Value Item Linked Outcomes:

- Keep linked-outcome actions compact and adjacent to the claim chips.
- Present Add Evidence, Record Review, Revise Claim, and Link Another Outcome as contributor actions, not administration steps.
- Preserve attribution-safe wording in the latest evidence, review note, and recommended next action copy.
- Preserve attribution-safe language in every card.

Supporting Trend and Timeline:

- The delivery trend and mini timeline are supporting context, now isolated into a dedicated presentation component so they do not dominate the review flow.

## 2026-05-01 Addendum: Outcome Mapping UX PASS 1 and PASS 2

> **Legacy MVP Framing**
> The implementation identity is Roadmap Value Governance. "Outcome Mapping" remains the underlying governance/audit mechanism and should not be presented as the executive benefit front door.

`/outcome-mapping` is a strategic governance workbench, not a BI dashboard and
not the executive benefit front door. The screen now presents as `Roadmap Value
Governance` and audits whether roadmap evidence can support executive benefit
stories.

PASS 1 UX includes:

- compact governance header titled `Roadmap Value Governance`
- subtitle: `Audit and strengthen the evidence behind executive benefit stories.`
- non-destructive placeholder actions for Add Outcome Area, Link Roadmap Work to
  Benefit, Review Benefit Gaps, and a planned Open Executive Benefits CTA
- summary strip for Executive-Ready Benefit Stories, Benefit Stories Needing
  Evidence, Forecast Benefits Needing Validation, Stale / Needs Review,
  Unmapped Value Work, and Governance Inventory
- segmented tabs for Benefit Story Audit, Benefit Gaps, Evidence Register,
  Coverage Matrix, and Value Story Rules
- expandable outcome cards with linked programs, initiatives, proof points,
  contribution claims, strongest evidence, review warnings, and executive
  interpretation
- gap cards with severity, affected programs/outcomes, sample records, and
  placeholder action buttons
- read-only Value Story Rules workbench with rule briefing, filters, operating
  domain groups, rule health chips, evidence/source chips, proof examples,
  `Why this rule maps here` explanations, and suggestion previews
- Coverage Matrix view with program theses as sticky story-anchor rows and
  business outcomes as grouped heatmap columns, using strong, emerging, weak,
  at-risk, needs-evidence, and quiet gap states
- Evidence Register view with evidence cards showing source, freshness, claim
  context, roadmap proof point, and executive-use wording

The screen should feel executive-friendly, analytical, and screenshot-safe. It
must avoid fake KPI deltas, fake baselines, score-first displays, dense admin
tables, and generic dashboard charting.

Coverage Matrix and Evidence Register are implemented in PASS 2 as read-only
derived workbench views. The Coverage Matrix is a prioritized coverage heatmap,
not a raw pivot table: empty gaps are intentionally quiet unless actionable,
outcome columns can be grouped by operating domain, business capability, or
strategic outcome, and matrix focus modes help teams prepare executive reviews
around strong stories, emerging contributions, evidence needs, and strategic
gaps.

Value Story Rules is also read-only in this pass, but it should feel like a rules
governance workbench rather than a glossary. Users can search and filter rules
by domain, outcome, indicator, evidence type, source system, confidence, and
rule health. Each rule explains when it applies, why the mapping is
recommended, what evidence and sources are credible, and what suggestion would
appear during assisted creation.

Roadmap Value Governance also supports route-local search across the audit and
readiness surfaces: benefit story names, evidence gaps, evidence register
entries, saved governance records, coverage rows, source-system labels,
owner/reviewer text, and linked program/initiative/value item names. Search
should keep this route as an audit/readiness workbench, not an executive front
door or generic work tracker.

Value Story Rules content quality expectations:

- Confidence communicates mapping likelihood, not business impact strength.
- Rule health communicates completeness and governance quality.
- Broad rules require user confirmation before the suggested claim is treated
  as a value story.
- Evidence-sensitive rules should show measured or observed proof expectations
  and must not be interpreted as briefing-ready without that evidence.
- Leadership interpretation copy should be domain-specific aerospace language,
  not generic KPI configuration copy.

PASS 3 implements creation-flow mapping suggestions:

- Initiative creation displays optional recommended Business Outcome Metrics and
  Leading Operational Indicators from the program and selected parent
  initiative.
- Proof-point creation displays a recommended value-story link panel before the
  full realization story link.
- Contributors can apply the suggested link as a draft contribution claim or
  choose `Add outcome link later`.
- Suggestions are guidance, not required fields; contributor workflows remain
  unblocked.

Roadmap Value Governance readability refinement:

- The `/outcome-mapping` route now presents as `Roadmap Value Governance`.
  Outcome Mapping remains the underlying governance mechanism, not the page's
  primary product identity.
- The route participates in the same local benefit navigation as the executive
  benefit surfaces: `Benefit Summary`, `Metric Trends`, and active `Benefit
Governance`. The navigation helps leaders return to summary or movement
  story views, but the screen itself stays audit/governance-first.
- The default workbench tab is `Benefit Story Audit`. Collapsed cards should
  lead with Investment -> Operating Context -> Benefit Story -> Evidence
  Package -> Benefit Assurance -> Leadership Decision.
- Keep raw outcome metadata, contribution claim counts, evidence/signal mixes,
  contribution type, attribution strength, realization status, and full linked
  work in expanded audit detail.
- Display compact focus controls for Executive Ready, Operationally Credible,
  Directional Only, Forecast Only, Evidence Weak, Stale / Needs Review, and
  Unmapped.
- Generated Evidence Readiness Guidance should show compact source-context
  actions only when the backend provides stable drillback IDs. Use labels such
  as `Review evidence`, `Open proof point`, `View source context`, or `Review
value-story rule`; do not show placeholder links for aggregate guidance without
  IDs. These actions should lead back to Program Detail proof context, the
  Evidence Register, Benefit Story Audit, or Value Story Rules while generated
  guidance remains visibly distinct from saved governance records.
- Saved governance records may expose only compact working-route controls for
  review owner, next proof step due date, review note, resolve, and reopen.
  The posture language should read `Evidence needed`, `Needs validation`,
  `Ready for executive story`, `Resolved after review`, or `Reopened for
evidence review`; avoid generic work-management or assignee framing.
- Rename Available Outcome Areas to `Outcome Areas Not Yet Connected to Active
Benefit Stories` and keep the disclaimer that OutcomeLine maps roadmap
  contribution but does not own enterprise KPI baselines.
- Rename governance tabs to Benefit Gaps, Evidence Register, Coverage Matrix,
  and Value Story Rules. Coverage Matrix and Value Story Rules remain governance views,
  not executive front-door experiences.
- Roadmap Value Governance supports dark mode across Benefit Story Audit,
  Benefit Gaps, Value Story Rules, Coverage Matrix, and Evidence Register. Cards,
  chips, sticky matrix headers, gap states, and evidence register entries
  should use theme tokens rather than light-only surfaces.

## 2026-05-01 Addendum: Executive Benefit Summary UX

`/benefits` is the executive front door for benefit realization. It should feel
cleaner and easier to read than Roadmap Value Governance because it leads with
operational benefit stories, not mapping mechanics.

Header:

- Title: `Executive Benefit Summary`
- Subtitle: `Operational benefits realized from technology and process
investments across manufacturing, product support, and supply chain.`
- Local benefit navigation: `Metrics Summary`, `Metric Trends`, and
  `Value Lineage`. The active route should be obvious, and the navigation
  should stay off clean presentation/capture artifacts.
- Working actions: `Present`, `Clean Capture`, and `Review Benefits Needing
Evidence`. Governance and trend movement belong in the local navigation and
  the Metric Trends CTA rather than duplicative header buttons.

Required layout:

- Executive Briefing Note that summarizes the leadership readout in plain
  language before any card grid
- Metric Trends entry section that says `Compare forecast KPI / Metric movement
against actual value delivered from achieved roadmap increments.`, uses
  `GET /api/v1/benefits/trends` for compact rollups, and links to the working
  trends page with ready-to-brief, behind-forecast, and evidence-needed filter
  context.
- Leadership Decision Snapshot for Scale / Continue, Validate, Fix Evidence,
  and Watch / Reassess posture
- Executive Impact Strip with evidence-backed operational proof cards
- Benefit Portfolio Summary for Executive Ready, Operationally Credible,
  Forecast, Needs Evidence, At Risk, and Decisions Needed
- Benefit Area Breakdown grouped by aerospace operating area
- Top Benefit Stories with investment area, business area, where it showed up,
  benefit statement, evidence highlights, confidence, assurance, realization
  stage, finance status where relevant, and leadership decision
- Needs Leadership Attention for forecast financial benefits, stale evidence,
  weak evidence, and validation needs
- Benefit Detail side panel with evidence package, source systems, financial
  validation caveat, decision rationale, next action, and source audit link

Presentation and capture variants:

- `/presentation/benefits` uses the same Benefit Summary data in a dedicated
  one-page executive benefit board, while `/capture/benefits` keeps the fuller
  screenshot-safe benefit-summary readout.
- Hide local navigation, Metric Trends CTA/rollup, governance actions, detail
  buttons, detail drawers, and source-audit drilldowns in these clean routes
  while retaining the briefing note and decision snapshot.
- Keep the generated/scope/evidence metadata, readiness legend, executive
  impact strip, portfolio coverage, curated stories, and attention items visible
  without app chrome. At 1440x900, the presentation board may condense repeated
  story/attention items, but it must not lose forecast/evidence/readiness
  caveats.
- These routes are screenshot-safe first-pass surfaces, not a PowerPoint export
  builder.

Visual rules:

- Lead with plain-English Benefit Stories and proof highlights.
- Do not show raw claim counts, evidence-signal taxonomy, attribution mixes,
  template-rule mechanics, fake KPI baselines, or fake KPI deltas.
- Label forecast financial values as Forecast.
- Keep operational impact separate from financial impact.
- Use theme tokens so the page works in dark mode alongside Roadmap Value
  Governance.

Current first-pass UX behavior:

- The page opens with a concise executive briefing note and decision posture
  snapshot so leaders see which benefits can scale, which should continue, and
  which forecast or stale stories need validation or repair before the card
  grids begin.
- The working page connects the story path through local Metrics Summary /
  Metric Trends / Value Lineage navigation and a trends preview that
  summarizes improving trends, behind-forecast movement, Actual/Observed value, and
  evidence gaps from the backend trend projection. This preview is an entry
  point, not a second analytics dashboard.
- The movement-detail disclosure may include compact benefit trend small
  multiples for major benefit categories. These cards should show benefit name,
  forecast vs validated/observed paths, linked value item count, readiness mix,
  and a directional story only. They must label forecast separately from actual
  proof and must not imply OutcomeLine owns enterprise KPI actuals.
- The impact strip is split into `Ready to claim` and `Needs validation before
claim` so realized/current proof is not visually equivalent to forecast,
  stale, ownerless, directional, or warning-bearing proof.
- Benefit stories are grouped into `Ready to brief`, `Credible, still
validating`, and `Do not claim yet / needs proof` lanes. Any stale evidence,
  validation warning, forecast-only posture, weak/unclear attribution, missing
  owner, missing review date, manual estimate headline, or evidence reuse risk
  must downgrade the visible assurance and decision posture.
- Story cards show the operational change, primary investment, supporting
  contributors, affected operating area, specific evidence credibility, linked
  evidence reuse wording, and `Needed before claim` lines for non-ready stories.
- Working-capital stories must separate operational control proof such as MRB
  disposition, BFE visibility, aged MRB, release mechanism, and ownership from
  the financial hypothesis. Forecast dollars remain forecast until Finance
  validation.
- The impact strip still prioritizes executive-readable proof cards such as
  shortage warning, completion blockers closed, downtime avoided, AOG response,
  forecast working capital, and engineering response, but forecast or stale
  impacts live in the validation group.
- Stale machine-visibility evidence can appear as an impact only with a Needs
  Review cue; it must not be styled as executive-ready scale proof.
- Benefit details show the benefit statement, evidence package, operational
  impacts, finance caveat where relevant, confidence and assurance explanation,
  leadership decision, and a Value Lineage drillback.
- Needs Leadership Attention items spell out the issue, why it matters, the
  recommended action, and the likely owner.

## 2026-05-03 Addendum: Benefit Realization Trends UX

`/benefits/trends` is an executive storytelling page for whether promised
benefits are improving over time and which proof points caused the
movement. It must not read as a generic analytics dashboard. The first screen
should make the question explicit: `Are promised benefits improving, and what
explains the movement?`

Required layout:

- Header title: `Benefit Realization Trends`
- Subtitle/copy should explain that forecast paths stay visibly separate from
  actual improvement backed by achieved proof points, contribution claims, and
  source-labeled evidence.
- Working routes should show the same local benefit navigation as `/benefits`:
  `Metrics Summary`, `Metric Trends`, and `Value Lineage`, with Metric Trends
  active. This provides the clean return path to the executive benefit
  front door without adding global-nav clutter.
- Command strip for improving benefits, behind forecast, Actual/Observed value,
  evidence gaps, strongest improving program, and largest variance. Cards
  should include short explanatory support text and avoid implementation words
  such as series count or record count.
- Working-route filter chips for All, Ready to brief, Validating, Behind
  forecast, Forecast only, and Evidence needed. Presentation/capture routes
  should suppress these working filters.
- Working-route controls now include a compact local search box, executive sort
  selector, and Program view / Attention view toggle. Search is scoped to
  benefit metric/title, program, proof-point support, variance explanation,
  evidence state, forecast/actual status, source-system labels, related
  proof-point labels, and manufacturing context; sort options are Highest
  variance, Most ready to brief, Most evidence gaps, Strongest actual
  improvement, and Program order.
- Filter, search, sort, and view state may persist in lightweight query
  parameters on the working route so a review view can be refreshed or shared.
  Presentation/capture variants intentionally ignore noisy working controls.
- Attention view pulls behind-forecast, evidence-needed, and forecast-only
  trends into an `Executive attention` section with language such as `Needs
validation before briefing`; it should stay calm and review-oriented, not
  alarmist or dashboard-like.
- Program groups need a compact section rollup for tracked trends, actuals
  validated, behind forecast, and evidence gaps, plus a one-sentence program
  benefit story.
- Trend cards grouped by program, with each card showing the metric, program,
  business interpretation, trend result, forecast-vs-actual variance, evidence
  posture, forecast line, actual line where actual evidence exists, proof-point
  markers, program detail link, and related proof point link.
- Trend cards should also surface the backend trust summary as a compact badge,
  one-line trust reason, evidence source-system chips, and a last-evidence date
  when available. Use this to answer how briefable the actual line is, not to
  introduce a new score or fake precision.
- Trend cards should include a compact operating-review readout for current
  movement, forecast-vs-actual posture, behind/ahead reason, decision
  implication, and next proof step. Reasons should use safe language such as
  evidence gap, late proof point, forecast-only posture, stale proof,
  operational blocker, validated improvement, sponsor attention needed, or
  finance validation pending. This readout explains the meeting implication; it
  must not become a task board, BI dashboard, or financial validation claim.

Visual rules:

- Forecast/predicted lines must be visually distinct from actual lines and
  labeled directly on the chart.
- Actual points may appear only when backed by realized or validated claims
  with usable evidence and source metadata.
- Evidence-needed trend states must explain why the actual line is not
  populated, for example weak proof, unsupported evidence type, or a proof point
  that is not yet realized or validated.
- Forecast-only series must stay labeled forecast and should not be styled as
  realized benefit. Their actual path should communicate that proof is pending,
  not missing because of a rendering failure.
- Proof markers are the causal reading path: on the working route they
  link back to Program Detail with proof/evidence query context, land on
  the `#trend-source` source panel, and highlight the proof rows that support
  the movement. Program Detail should explain the arrival context, show linked
  proof/evidence counts, label highlighted rows as benefit-movement proof,
  and provide Review proof, Open proof point, and Back to Metric Trends actions;
  presentation/capture variants render those same markers as static artifact
  content.
- Working-route series-level proof actions should carry the same stable
  value-item, initiative, and evidence-signal context when available; clean
  presentation/capture routes may show static proof context but no live
  proof-trail controls.
- Achieved/validated actual markers should read as proof points; forecast-only
  markers should read as tentative.
- Behind-forecast states should be visible and reviewable without using
  alarmist styling.
- Presentation and capture variants hide app chrome, edit controls, dense
  filters, local benefit navigation, proof-trail links, live marker links, and utility chrome while
  keeping the executive trend story screenshot-safe.

## 2026-05-01 Addendum: Recommended Outcome Link UX

Recommended outcome linking should be visible, compact, and explicitly optional.

Link Business Outcome:

- Put `Recommended` Business Outcome Metrics before browse/search options.
- Put recommended Leading Operational Indicators before manual indicator entry.
- Show a short reason such as `Recommended because this value item uses the Material Readiness template`.
- Group recommendations by Business Outcome, Leading Indicator, and Evidence Type.
- Keep `Add outcome link later` available in the action row.
- Use attribution-safe copy in generated claim summaries and leadership interpretation.

Initiative creation:

- Use a guided drawer flow, not a dense setup form. Default-visible fields are Program, Initiative title, Business problem / opportunity, Expected outcome, Time horizon, and Suggested value category / KPI tags.
- Program Detail launches must prefill the current Program plus business area, sponsor, and program date context; child initiative launches should also prefill the selected parent context.
- Keep parent initiative, roadmap state, initiative type, business area, sponsor, and other admin/roadmap mechanics behind an `Advanced details` disclosure by default.
- Show suggested outcomes and indicators in a compact panel when program, parent, category, or text context is available.
- Label suggestions as editable and optional.
- Inherit parent/program outcomes as suggestions for child initiatives, not mandatory links.
- After a new initiative is created, offer a compact follow-up to add the first Incremental Value Item so the workstream can show value landing over time. This should be optional and should reuse the same contextual value-entry drawer.

Proof-point creation:

- Prefill claim draft fields from the value-library template when possible.
- Suggest evidence fields based on indicator unit.
- Hide numeric-only fields for qualitative evidence.
- Keep the default attribution conservative unless the template and evidence clearly support direct attribution.
- Show `Suggested Value Story Link` after the basic proof-point details and Impact
  Index.
- Present the recommendation as a compact card, not a KPI form: outcome,
  indicator, contribution type, attribution, evidence expectation, review
  cadence, confidence, leadership interpretation, and why it was suggested.
- Provide Accept Link, Edit Link, and Skip for Now. Skipping must remain
  calm and non-blocking.
- Use a compact edit state with selects/chips for outcome, indicator,
  contribution, attribution, evidence type, source system, review cadence, and
  leadership interpretation.
- Existing linked proof points should read as `Current Value Story Link` and avoid
  duplicate claims on save.

Value Library cards:

- Add one compact row for likely outcome, indicator, evidence, and attribution.
- Avoid long KPI lists in the card body; use the preview panel for expanded mapping details.
- Keep the library readable for scanning and selection.

## 2026-05-03 Addendum: Dashboard Executive Brief And Timeline Evidence

The Executive Scorecard dashboard should not read as a stack of unrelated
cards or a generic KPI/status dashboard. The first working view should compress
controls, present one executive brief, then show benefit readiness and
timeline-backed value support before supporting metrics:

- recently delivered value proof
- next major value moments
- sponsor/leadership attention
- evidence or validation needs
- at-risk value

The brief should use concise row text and compact chips for program, value
category, confidence, and Impact Index. Avoid repeating the same program/title
copy across multiple lines.

The benefit-readiness strip should distinguish Ready to brief, Forecast, Needs
validation, Needs evidence, At risk, and No value story. These are evidence and
briefing-readiness labels, not financial realization claims.

Timeline support is the primary evidence surface below the brief. The scorecard
should include lanes for Delivered Value Proof, Next Forecast Contribution,
Needs Evidence / Validation, At-risk Value Markers, and Sponsor Attention,
followed by the Timeline Snapshot with numbered markers, value-posture
readouts, a clear time axis, and compact matching rows. Proof/forecast cadence
can remain as a secondary companion, but it should not compete with timeline
comprehension.

`/presentation/dashboard` should recompose the same story as a clean
boardroom slide: static compact header, scope/date, readiness legend,
executive takeaways, timeline-backed value support, prominent Timeline
Snapshot, and top program drivers. Hide filters, edit controls, drilldown
utility controls, drawers, management controls, briefing queues, review panels,
and dense contribution rollups in presentation mode.

`/capture/dashboard` should use the same fixed-light, screenshot-safe posture
with print-safe spacing and no app chrome. It should paste cleanly into
PowerPoint while preserving forecast, evidence, readiness, and attribution
caveats.
