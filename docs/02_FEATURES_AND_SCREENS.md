# OutcomeLine - Feature Breakdown And Screen / Module List

## Agent Use

Use this document when a prompt changes screen scope, module boundaries, or feature maturity. It is the product-level feature map; for exact current routes and files, cross-check `docs/SCREEN_AND_ROUTE_INVENTORY.md` and `apps/web/src/app/app.routes.ts`.

Update this document when a feature changes product meaning or screen responsibility. For small implementation fixes, prefer updating `docs/CURRENT_STATE.md`, `docs/NOTES.md`, or `docs/SCREEN_AND_ROUTE_INVENTORY.md`.

## Current Implemented Product Map

Current first-class surfaces are grouped by product responsibility:

| Group                    | Current surfaces                                                                                                          | Route ownership                                                                                                                                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Executive surfaces       | Timeline/Gantt, Executive Scorecard, Executive Benefit Summary, Program Detail                                            | `/timeline`, `/presentation/timeline`, `/capture/timeline`, `/dashboard`, `/dashboard/executive`, `/executive-scorecard`, `/presentation/dashboard`, `/capture/dashboard`, `/benefits`, `/presentation/benefits`, `/capture/benefits`, `/programs/:programId` |
| Contributor surfaces     | Value entry / outcome-assisted authoring, program and initiative workflows, Value Library, Value Stories                  | Timeline value drawer, `/programs`, `/programs/:programId`, `/initiatives`, `/library`, `/value-stories`, `/library/value-items`                                                                                                                              |
| Governance surfaces      | Briefing Readiness, backstage evidence / coverage / audit views, read-only repair guidance, KPI contribution-path mapping | `/outcome-mapping`, `/kpi-mapping`                                                                                                                                                                                                                            |
| Support / admin surfaces | Manufacturing Review Pack launcher and presentation pack, basic settings, managed taxonomy editing in the Value Library   | `/review-pack/:id`, `/presentation/review-pack/:id`, `/settings`, `/library`                                                                                                                                                                                  |

Current feature ownership:

- `/benefits` is the executive front door for benefit realization.
- `/outcome-mapping` is Briefing Readiness: missing Program -> Initiative -> Value Item -> KPI / Metric links first, with audit, coverage, evidence, and mapping oversight preserved backstage behind benefit-story credibility.
- `/kpi-mapping` is KPI Contribution Map: a clean contribution-path view over existing KPI compatibility records, linked programs, initiatives, and Incremental Value Items. It must show Forecast / Validated or ready / Needs evidence posture and source-system KPI caveats rather than acting as a KPI baseline dashboard.
- Timeline/Gantt remains the hero storytelling surface and now leads as an executive decision instrument: it must show what to believe, challenge, validate, unblock, fund, de-scope, accelerate, or escalate.
- Program Detail is a program command center, not a generic project page.
- `/initiatives` is the Initiative Catalog: a grouped tile-based portfolio workbench for all initiatives, not a setup form or thin roadmap-anchor list.
- Value Library (`/library`) is the reusable business value pattern catalog and taxonomy/template authoring surface, not a KPI administration table or dense value-item database.
- Value Items (`/value-stories`) is the separated inventory of existing Incremental Value Items. `/library/value-items` remains a legacy alias for this inventory.
- `/review-pack/:id` is a manufacturing operating-review meeting home for saved cadence views and Initiative Catalog weekly packet context. It structures the review as Portfolio value summary, Timeline of recent/upcoming value, Program highlights, KPI / Metric movement, Briefing readiness / trust check, and Leadership decisions while preserving saved/query state, secondary drillbacks, capture-safe artifact routes, and backstage support detail. The backstage Initiative packet distinguishes material-readiness proof gaps from manufacturing-engineering proof gaps before aircraft release / operating blockers; it is not an export builder or report-builder system.
- `/presentation/review-pack/:id` is the clean Manufacturing Operating Review Pack narrative. It strings together the same six executive meeting sections from existing projections as a slide-clean artifact without buttons, links, form controls, app chrome, new persistence, fake KPI movement, ROI claims, or unsupported value claims.
- Outcome-assisted authoring is optional; it creates conservative ContributionClaim and EvidenceSignal context when accepted.
- Support/admin concepts are partial unless the route inventory and code show a working surface. The live admin-like capabilities are managed-library taxonomy editing and basic settings.

Compatibility note: older sections may refer to KPI Mapping, Admin, Export Builder, or generic dashboard modules. Treat those as compatibility or future/deferred concepts unless `CURRENT_STATE.md`, `SCREEN_AND_ROUTE_INVENTORY.md`, and code show them as active surfaces.

Current-state reading rule: sections labeled with **Legacy MVP Framing** preserve earlier planning context. They should not override the current product map above.

## Purpose of This Document

This document translates the agreed product vision into a practical feature breakdown and screen/module inventory for the coding team.

The goal is to make the MVP buildable in a phased, low-risk way while preserving the core product idea:

- track incremental business value over time
- attach value to roadmap initiatives
- translate technical work into business language
- keep the experience executive-friendly and low-friction

---

# 1. MVP Functional Scope Summary

The MVP should allow a user to:

1. create and manage roadmap initiatives
2. place incremental value items on a timeline
3. choose value from a predefined value library
4. translate technical descriptions into business-friendly outcomes
5. score business impact with a lightweight 0.0-10.0 Needle Mover Score
6. visualize value across a roadmap and dashboard
7. review and edit value items without complexity overload

The MVP should feel like a lightweight strategic planning and value communication tool, not a heavy project management suite.

---

# 2. Primary User Roles

## 2.1 Value Contributor

A user who creates roadmap items and adds incremental value entries.
Examples:

- enterprise architect
- program manager
- product owner
- transformation lead

Key needs:

- easy data entry
- guided value selection
- business language suggestions
- minimal friction

## 2.2 Portfolio / Leadership Viewer

A user who consumes the outputs, usually at a dashboard or roadmap level.
Examples:

- executive leader
- PMO leader
- business sponsor
- operations leader

Key needs:

- concise summaries
- visual impact understanding
- quick drill-down
- no clutter

## 2.3 Admin / Configuration User

> **Legacy MVP Framing**
> Admin/configuration remains useful as a future role concept. The current implemented admin-like surface is the Managed Value Library plus basic Settings, not a mature enterprise admin console.

A user who manages templates, categories, KPI mappings, and enterprise settings.

Key needs:

- value library management
- taxonomy governance
- identity/configuration management
- environment/admin controls

---

# 3. Core Domain Objects

## 3.1 Initiative

A roadmap item, project, enhancement, capability improvement, or run-the-business effort.

Key fields:

- title
- description
- business area
- owner
- start date
- end date
- status
- initiative type
- audience / beneficiary group

## 3.2 Incremental Value Item

A business-facing value outcome delivered at a point or period in time.

Key fields:

- short title
- outcome statement
- linked initiative
- value category
- sub-value type
- Needle Mover Score
- quantification type
- confidence level
- target audience / beneficiary
- date or date range
- evidence / notes
- KPI mappings

## 3.3 Value Category

Top-level taxonomy bucket used for classification and roll-up.

Examples:

- operational efficiency
- customer support
- supply chain
- manufacturing
- risk reduction
- visibility and traceability

## 3.4 Value Template

Reusable starting point for a value item.

Examples:

- improved spare parts availability
- reduced support escalation delays
- improved supplier delay visibility
- reduced turnaround bottlenecks

## 3.5 KPI Mapping

> **Legacy MVP Framing**
> Read KPI Mapping as compatibility language for outcome/indicator contribution data. Current work should lead with BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, EvidenceSignal, BenefitStory, and Briefing Readiness where missing value links affect executive review.

Optional mapping from a value item to an enterprise metric or strategic KPI.

Examples:

- aircraft turnaround time
- on-time delivery
- inventory turns
- first-time fix rate
- manufacturing throughput

---

# 4. MVP Feature Breakdown by Capability Area

# 4.1 Initiative Management

## Goal

Give users a lightweight way to define roadmap items that value entries can attach to.

## Features

- create initiative
- draft initiative directly on the timeline by dragging and stretching a planned date bar
- edit initiative
- archive initiative
- assign business area
- assign owner
- assign date range
- optionally nest an initiative under another initiative for lightweight roadmap planning context
- classify initiative type:
  - project
  - enhancement
  - run-the-business
  - transformation effort
- add short description
- optional tags

## Notes

This should be simple and not try to compete with enterprise PPM tools.
The initiative is mainly a container and timeline anchor for value.

---

# 4.2 Timeline / Roadmap Visualization

## Goal

Show when business value is being delivered across initiatives and make the leadership decision posture unavoidable.

## Features

- roadmap timeline view
- initiatives displayed as rows
- value items displayed as markers or spans on each row
- timeline zoom options:
  - month
  - quarter
  - year
- click marker to view value details
- drag or resize value item dates if feasible in MVP
- filter timeline by business area, category, owner, impact
- executive decision strip for decisions needed, action risks, validated wins, weak evidence, forecast-only value, blocked/late value, and finance / operations / quality validation needs
- operations-pressure summary that connects value moments to aerospace constraints such as aircraft delivery impact, line disruption, WIP blockers, material readiness, shortage recovery, MRB aging, AOG turnaround, quality containment, audit readiness, certification dependency, and working-capital exposure
- marker and cluster posture labels for validated, finance-reviewed, forecast-only, directional, weak evidence, stale evidence, needs validation, not financial, and operational proof only
- drilldowns that lead with `Why this work changes the outcome`, then show operating consequence, evidence posture/source/freshness, finance posture, owner, validation state, decision needed, linked initiative/program, customer/program consequence, and next review cue
- saved cadence and presentation views should show a concise changed-since-last-review signal or an honest no-prior-snapshot fallback
- default working toolbar limited to Program scope, Time horizon, Value timing, and Presentation; story mode, business area, Impact Index, Time Scale, exact date ranges, display toggles, reset/copy utilities, and saved cadence controls stay behind More options or Cadence disclosures
- working Timeline `Briefing support` should summarize visible value moments that still need source-owned KPI / Metric links and offer a restrained drillback to Briefing Readiness, so teams can clean the hierarchy before creating presentation artifacts
- `/presentation/timeline` and `/capture/timeline` support deterministic executive horizon modes via `mode=near-term`, `mode=annual`, and `mode=strategic` so recurring reviews can use a near-term execution slide, annual operating review slide, or long-range strategic value slide without adding artifact controls
- `/presentation/timeline` is now a program-first PowerPoint-ready briefing surface: it renders Program groups with nested initiative/project rows, readable value cards with Impact Index-derived 1.0-10.0 score badges, recent delivered / near-term upcoming / sponsor-attention summaries, portfolio presets for Manufacturing, Supply Chain, Engineering, Customer Support, and concise All Programs, and a working configuration panel with Regenerate plus Export image outside the slide canvas
- clean presentation/capture timeline artifacts should flag visible value moments that still need source-owned KPI / Metric links in the slide footer, while row labels use `KPI / Metric:` so the `Portfolio > Program > Initiative > Value Item > KPI / Metric` hierarchy stays explicit without adding chips to every card
- `/capture/timeline`, export image, browser print, and screenshot capture must contain only the fixed-light slide artifact. Configuration controls, edit affordances, raw governance mechanics, fake KPI deltas, fake ROI, and unsupported financial or KPI claims stay out of the presentation content.

## Notes

The timeline should be one of the signature views of the product.
It should prioritize executive readability and decision usefulness over project scheduling sophistication.
It must not imply all value is equally credible, and it must not turn Impact Index or high-impact counts into fake financial value.

---

# 4.3 Incremental Value Item Creation

## Goal

Make it very easy to create a value item with minimal effort.

## Features

- quick-add value item from timeline
- add value item from initiative detail page
- point-in-time or time-span entry
- choose value category
- choose sub-value type
- choose template
- edit suggested wording
- assign a 0.0-10.0 Needle Mover Score
- optional evidence / notes
- optional KPI mapping
- save draft / publish

## Notes

This is the core action of the product and must be low-friction.

---

# 4.4 Predefined Value Library

## Goal

Provide a reusable, structured set of business value types so users are not starting from scratch.

## Features

- browse categories
- browse sub-values within category
- select template as-is
- clone and edit template
- search value templates
- filter templates by:
  - industry area
  - function
  - beneficiary
  - quantification style
- mark favorite / commonly used templates

## Notes

The value library is one of the main differentiators of the application.

---

# 4.5 Business Language Suggestion / Translation

## Goal

Help users translate technical work into business-facing value language.

## Features

- user enters technical/project description
- system suggests:
  - business-friendly title
  - business-friendly outcome statement
  - likely value categories
  - likely KPI mappings
- user can accept, edit, or ignore suggestions
- support multiple suggestions ranked by relevance

## Example

Input:
“Implemented supplier visibility dashboard and data integration layer”

Suggested outcomes:

- supplier shortage risk surfaced before line impact
- reduced time spent chasing vendor status updates
- improved supply chain coordination for critical materials

## Notes

For MVP, rules-based or lightweight inference is acceptable.
Does not need to be full generative AI initially, though the architecture should allow it later.

---

# 4.6 Impact Scoring

## Goal

Support fast, executive-friendly value assessment without forcing hard ROI calculations.

## Features

- assign a 0.0-10.0 Needle Mover Score
- show simple Needle Mover band labels
- optionally assign confidence level
- support quantification type:
  - qualitative
  - directional
  - estimated
  - measured
- show a color-coded Needle Mover gauge or badge

## Recommended Needle Mover bands

- 0.0-2.4 = Low impact
- 2.5-4.9 = Emerging impact
- 5.0-6.9 = Solid impact
- 7.0-8.9 = High impact
- 9.0-10.0 = Needle mover

## Notes

Keep this intentionally lightweight.

---

# 4.7 Dashboard / Roll-Up View

> **Legacy MVP Framing**
> Generic dashboard language now maps to the Executive Scorecard. Do not rebuild a generic dashboard tile wall unless current route inventory and product state explicitly call for it.

## Goal

Summarize business value delivered across the roadmap as an executive scorecard.

The default dashboard surface is the Executive Value Scorecard. It is designed to answer five leadership questions first:

- what value arrived recently
- what value is coming next
- what value is on watch
- what value is missing a clear value link
- what needs a leadership decision

## Features

- compact executive header with date range/scope context and controls kept visually secondary
- first-screen Executive Brief with concise takeaways, recent/upcoming timing, proof-needed posture, and highest needs-decision item
- one four-card leadership-state strip: Upcoming value, Delivered value, Watch value, and Needs decision value
- value-posture Timeline Snapshot immediately after the leadership strip
- timeline-backed value support lanes for Recently delivered, Coming next, Watch, Missing value link, and Needs decision below the first executive summary on the working route
- supporting metric strip for Recent Value Gains, Upcoming Value Gains, Value Needing Attention, and Program Value Status below the primary read
- narrative cards for Recently Delivered, Upcoming Value Moments, and Sponsor Action Required
- compact contribution rollups for enterprise priorities, outcome proof, and programs driving value
- right-side detail drawer for KPI, value item, and leadership-attention drilldowns
- presentation and clean capture routes that render the boardroom-safe scorecard without app chrome, filters, readiness strips, drilldowns, drawers, buttons, links, or review controls
- action-oriented drilldown strip on the working scorecard for full timeline, value proof, leadership briefing, and benefit-readiness review follow-up
- denser capture/presentation framing that preserves the executive story while reducing screenshot whitespace and nonessential chrome
- fallback wording when financial value is unavailable, using honest count or directional value labels
- empty, loading, partial-error, and full-error states that preserve the scorecard layout
- value by beneficiary group
- value trend over time
- KPI contribution summary with linked outcome counts, realized / forecast / at-risk contribution, and measure units where available
- working filters for time period, area, owner, and category, kept compact or behind disclosure so they do not compete with the executive story

## Notes

The dashboard must be clean and presentation-friendly. The working scorecard may include benefit-readiness review and executive briefing queue surfaces below the executive story, but the first viewport must lead with timeline-backed value delivery and evidence posture rather than a generic KPI/status grid. Presentation and capture variants should keep only the boardroom-safe scorecard composition.

---

# 4.7.1 Executive Benefit Summary

## Goal

Give executives a benefit-first view of operational value realized from
technology and process investments.

The `/benefits` route is not a KPI dashboard and not the Outcome Mapping
workbench. It derives Benefit Stories from roadmap, outcome, contribution, and
evidence data, then presents the story at the executive grain:

Investment -> Operating Context -> Benefit Story -> Evidence Package -> Benefit
Assurance -> Leadership Decision.

## Features

- primary shell navigation labeled `Metrics` routes to `/benefits`; the route title remains `Executive Benefit Summary`
- page title `Executive Benefit Summary`
- executive briefing note and leadership decision snapshot so the first read
  answers what to scale, continue, validate, or fix
- executive impact strip with evidence-backed headline impacts only
- headline impacts separated into Ready to claim and Needs validation before
  claim so forecast, stale, directional, ownerless, or warning-bearing proof is
  visually demoted from realized/current proof
- portfolio summary for Executive-Ready, Operationally Credible, Forecast,
  Needs Evidence, At-Risk, and Decisions Needed
- benefit area breakdown across aerospace operating areas such as Delivery &
  Rate Readiness, Material & Supplier Readiness, Working Capital & Inventory
  Control, Product Support / MRO Responsiveness, and Labor, Tooling & Asset
  Productivity
- top Benefit Story cards with investment area, business area, where the
  benefit showed up, benefit statement, evidence highlights, confidence,
  benefit assurance, realization stage, financial validation status where
  relevant, and leadership decision recommendation
- Benefit Story claim-readiness lanes for Ready to brief, Credible still
  validating, and Do not claim yet / needs proof, with operational change,
  primary investment, supporting contributors, affected operating area, owner,
  evidence credibility, and Needed before claim copy
- Needs Leadership Attention section for forecast financial benefits, stale
  evidence, weak evidence, at-risk stories, and benefits needing validation
- detail panel with evidence package, source systems, financial validation
  caveat, decision rationale, next action, and link back to Roadmap Value
  Governance source audit detail
- `/presentation/benefits` and `/capture/benefits` variants that reuse the same
  Benefit Summary projection but suppress governance controls, detail drawers,
  and live-workbench actions for screenshot-safe leadership review

## Notes

Financial values must be clearly labeled `Forecast` until Finance validates
them. Executive cards must not lead with contribution claim counts, evidence
signal taxonomies, attribution mixes, raw outcome mechanics, fake KPI baselines,
or fake KPI deltas.

Current first-pass behavior: `/benefits` derives seven seeded aerospace Benefit
Stories and shows all eight executive benefit business areas, including quiet
zero-story areas. The screen now leads with a boardroom-style briefing note,
readout cues, and decision posture counts before the impact strip. Headline
impacts are selected only from story evidence highlights and include
operational proof such as shortage warning, completion blocker closure,
downtime avoided, AOG response, and a clearly labeled forecast working-capital
value.

---

# 4.8 Search, Filter, and Drill-Down

## Goal

Allow fast retrieval of initiatives and value items.

## Features

- global search
- filter by:
  - initiative
  - business area
  - value category
  - date range
  - impact level
  - owner
  - KPI mapping
- click-through from dashboard to detail
- click-through from timeline marker to detail panel

---

# 4.9 Admin / Taxonomy Management

> **Legacy MVP Framing**
> Admin and taxonomy management are historical/future framing. The live taxonomy management surface is the Managed Value Library; enterprise identity, permissions, and broad settings remain deferred.

## Goal

Allow enterprise governance over the value taxonomy and settings.

## Features

- manage value categories
- manage sub-value taxonomy
- manage value templates
- manage KPI definitions
- manage business areas
- manage users / roles
- manage branding / environment settings
- manage identity/auth configuration placeholders

## Notes

Admin should exist in MVP but can be basic.

---

# 4.10 Evidence / Notes / Traceability

## Goal

Allow users to support claims without turning the product into an audit system.

## Features

- attach notes to value item
- add optional supporting evidence text
- link to source system or initiative record
- track created by / updated by
- track timestamps
- version history light

## Notes

Useful for leadership credibility and change history.

---

# 5. Screen List

# 5.1 Login / Authentication Screen

## Purpose

Allow secure access to the application.

## MVP Contents

- username/email
- password or SSO button
- company branding area
- forgot password if local auth is supported

## Future Enterprise Considerations

- SAML SSO
- OIDC
- AD / Entra / Okta integration

---

# 5.2 Home / Landing Dashboard

> **Legacy MVP Framing**
> The current default dashboard route is the Executive Scorecard. Treat this older home/landing language as planning context, not a separate generic landing-page requirement.

## Purpose

Provide a fast executive-friendly overview.

## Key Elements

- top summary cards
- recent value delivered
- initiatives in progress
- value by category snapshot
- Needle Mover profile
- quick links to roadmap and create value item

## Target User

Leadership viewer, contributor

---

# 5.3 Roadmap Timeline Screen

## Purpose

Primary visualization of initiatives and value delivery over time.

## Key Elements

- timeline axis
- initiative rows
- value markers/spans
- single-line sticky filter rail
- compact collapsible title/header region
- collapsible story summary
- quick-add button
- detail side panel on click

## Target User

Contributor, leadership viewer

---

# 5.4 Initiative Catalog Screen

## Purpose

Show all initiatives as an executive-readable business-value catalog.

## Key Elements

- Program-first tile catalog by default, with alternate grouping modes behind More filters rather than competing with program ownership
- one portfolio summary sentence plus a collapsed `Contributor filters and signals` panel for portfolio rollups, contributor lenses, and domain cues
- compact default filter row for Search, Program scope, and More filters
- active-filter summary row with Clear filters when filters are applied
- collapsed advanced filters for business area, roadmap state, grouping, sorting, density, taxonomy/outcome/value-type, proof-count, impact, forecast/actual, high-impact-low-readiness, and domain lenses such as aircraft release, material readiness, manufacturing engineering, and quality/rework
- lens-specific proof-check bands when Material readiness or Manufacturing engineering is active, summarizing source-owned KPI / Metric gaps, forecast/validation/evidence-review posture, and the top operating topics without changing the underlying route or data contracts
- initiative tiles with title, clear parent Program ownership, one business outcome line, recent Value Items, upcoming Value Items, primary KPI / Metric, and simple status (`On track`, `Watch`, `Needs decision`, `Complete`)
- card-level `More context` for roadmap timing/state, briefing readiness, owner/source cues, Impact Index context, outcome/value chips, parent/child relationships, quality/rework evidence context, and attention reasons
- New Program and New Initiative actions in drawers so forms do not dominate the first screen
- tile click or `View value brief` opens the tabbed initiative workbench overlay

---

# 5.5 Initiative Detail Screen

## Purpose

Show one initiative and all attached value items.

## Key Elements

- tabbed executive workbench overlay that defaults to `Overview`
- Overview tab with business outcome summary, program, roadmap timing, readiness/trust state, top linked Incremental Value Items, and next best action
- Value items tab with linked Incremental Value Items plus add/open/edit actions where supported
- Briefing support tab with validation, trust, evidence, and forecast posture in business-facing language before raw mechanics
- Edit details tab for dense roadmap/admin fields
- empty state when no value items exist that explains the missing value story and offers an Add value item CTA
- program, parent/child initiative, related initiative, and timeline context where available without crowding the default Overview

Current implementation note: `/initiatives` reuses the shared value-entry drawer for add/edit value item flows and preselects the current initiative when launched from the workbench overlay.

---

# 5.6 Create / Edit Value Item Screen or Drawer

## Purpose

Main form for creating incremental value.

## Key Elements

- value headline / rough contributor input
- linked Program / Initiative context, prefilled from Timeline, Program Detail, Initiative Catalog, or Value Library when available
- timing
- business outcome
- category / subtype
- optional concise evidence/readiness prompt
- collapsed assisted suggestions for business-facing title, outcome, category/subtype, and measure tags
- Advanced sections for template search, KPI/measure tags, Impact Index, confidence, quantification, beneficiary, value-story mapping, ContributionClaim/EvidenceSignal mechanics, notes, and detailed evidence
- save / cancel

## UX Recommendation

Use the shared Value Entry Drawer and keep the default create path fast-capture first. Advanced metadata must remain available but should not dominate the first contributor read.

---

# 5.7 Value Library Screen

## Purpose

Browse, search, and manage reusable value templates.

## Key Elements

- category navigation
- template cards/list
- search bar
- filters
- preview of suggested wording
- “use template” action
- admin edit controls if authorized
- separate Value Stories navigation for existing reusable value-story inventory

---

# 5.8 Dashboard / Analytics Screen

> **Legacy MVP Framing**
> This older analytics-screen framing is superseded by the Executive Scorecard and Executive Benefit Summary. KPI/analytics language here should be interpreted as compatibility context, not permission to add fake baselines or score-first KPI tiles.

## Purpose

Provide roll-up insights for leadership.

## Key Elements

- value counts by category
- impact heatmap or chart
- trend over time
- top initiatives by value count / impact
- KPI alignment summary
- business area distribution

---

# 5.8.1 Executive Benefit Summary Screen

## Purpose

Provide the executive front door for benefit realization at `/benefits`.

This screen leads with operational benefits, credible proof, assurance, finance
validation status where applicable, and leadership decisions. It is derived from
the same outcome-mapping support data now surfaced as Briefing Readiness, but hides
raw outcome-mapping mechanics unless a user opens source audit detail.

## Key Elements

- executive benefit movement summary
- 4 primary benefit metrics or fewer, with explicit Actual/Observed and Forecast labels
- strongest program driver and top attention item
- Executive Briefing Note and Leadership Decision Snapshot
- Metric Trends, review detail, headline impact groups, Benefit Area Breakdown, readiness lanes, and full Sponsor Attention queue behind supporting-detail disclosures on the working route
- Top Benefit Stories with readiness, evidence posture, next proof step, and roadmap support visible before source mechanics
- Benefit Detail side panel with source systems, evidence package, decision
  rationale, next action, and link back to Briefing Readiness
- clean presentation and capture routes for executive review without nav,
  governance actions, or detail-drawer interactions

---

# 5.9 Briefing Readiness Screen

## Purpose

Show only the missing value links that block executive briefing clarity.

Briefing Readiness keeps the Outcome Mapping machinery intact but changes the
default read to a concise Program -> Initiative -> Value Item -> KPI / Metric
blocker checklist. It is not the executive benefit front door. The screen helps
product owners preparing an executive review see which Programs lack a clear
value story, which Initiatives have no Value Items, which Value Items lack KPI /
Metric links, which upcoming Value Items have no date, which recent Value Items
lack a business-value statement, and which items need executive decision.
Governance/audit mechanics remain backstage under supporting detail.

## Key Elements

- Program selector
- simple summary cards for briefing blockers, missing value links, timing/story gaps, and decisions
- issue sections for Program value-story gaps, Initiative Value Item gaps, Value Item KPI / Metric gaps, missing dates, missing business-value statements, and executive decisions
- action links back to the relevant Program, Initiative, Value Item, or KPI / Metric source where stable IDs exist
- routed Program, Initiative, and Value Item context from drillbacks narrows the issue sections by stable IDs/source context so support reads stay focused
- collapsed `Backstage data integrity checks` for value stories, attention support,
  missing links, support records, coverage detail, and value-language rules
- contribution claims, attribution strength, realization status, review cadence,
  owner, confidence, evidence mix, leading indicators, strongest evidence
  signals, coverage matrix, and template rules inside backstage support rather
  than the default top read

## Notes

The current implementation is `/outcome-mapping` with the visible label Briefing
Readiness. The route path remains for compatibility, and the backend projection
remains the existing outcome-mapping/governance projection.

PASS 2 is implemented with read-only Coverage Matrix and Evidence Register views
in the same grouped backend projection. Coverage Matrix is now optimized for
executive review: outcome columns are grouped by domain/capability/strategic
outcome, the program thesis column is sticky and readable, pure empty gaps are
muted, actionable gaps carry a clear reason, and focus modes support All
Coverage, Strong + Emerging, Gaps Only, Needs Evidence, and Executive Ready
views.

Mapping Rules remains read-only in this pass. It now explains how
value-library categories generate suggested outcome mappings, which evidence
and source systems are expected, and whether a rule is strong, broad,
evidence-sensitive, missing defaults, or needing review. Full editing is
deferred. Confidence describes mapping likelihood; rule health describes
governance completeness. Broad rules require user confirmation, and
evidence-sensitive rules should not be used as briefing-ready stories without
measured or observed proof.

Benefit Story Audit has been refined as a governance story surface rather than
a raw rollup export. Collapsed cards lead with Investment -> Operating Context
-> Benefit Story -> Evidence Package -> Benefit Assurance -> Leadership
Decision. Raw outcome metadata, claim counts, evidence/signal mixes,
contribution types, attribution strength, and realization details move into
expanded audit detail. Program, initiative, value item, claim, and evidence
counts remain deduped by stable IDs. Reused evidence signals are aggregated once
with a linked-claim count. Evidence type and signal role are separate concepts,
and contribution type is displayed separately from attribution strength.

PASS 3 is implemented for creation-flow mapping suggestions. Initiative
creation shows optional recommended business outcomes and leading indicators
from program/parent context. Value item creation shows a recommended outcome
mapping panel, and contributors can either apply the suggested contribution
claim draft or add the outcome link later. Editable template rules remain a
later governance capability unless they become trivial within the existing
managed value-library workflow.

Outcome-assisted value item creation is now part of the contributor drawer.
`Suggested Outcome Mapping` translates value item title, description, selected
category/template, program context, initiative context, operating domain, and
template rules into an optional contribution claim draft. Users can accept,
edit, or skip the mapping without blocking save. Accepted/edited mappings are
persisted as contribution claims, and existing matching claims are updated
instead of duplicated.

Briefing Readiness and its backstage support detail support the app's dark mode
across all current workbench sections. Value stories, missing links, value
language rules, coverage detail, and support records use dark-mode-compatible
surfaces, chips, matrix headers, gap states, and evidence cards while preserving
the same non-BI value-story semantics.

---

# 5.10 Admin Settings Screen

> **Legacy MVP Framing**
> Current `/settings` is a basic support route. Deep admin, enterprise configuration, and KPI-management consoles are deferred beyond the current executive surface contract.

## Purpose

Support governance and configuration.

## Key Elements

- category manager
- sub-value manager
- template manager
- KPI manager
- user and role management
- environment settings
- auth/integration placeholders

---

# 6. Module List

# 6.1 UI Modules

## App Shell Module

Responsibilities:

- navigation
- top bar
- side nav
- global layout
- route guards

## Dashboard Module

> **Legacy MVP Framing**
> The routed dashboard module responsibility is now owned by Executive Scorecard.

Responsibilities:

- summary widgets
- charts
- leadership view

## Timeline Module

Responsibilities:

- roadmap rendering
- date scaling
- marker rendering
- interaction handling

## Initiative Module

Responsibilities:

- initiative CRUD
- initiative detail
- initiative list

## Value Item Module

Responsibilities:

- create/edit value item
- validation
- suggestion display
- scoring UI

## Value Library Module

Responsibilities:

- taxonomy browsing
- template search
- template selection

## KPI Module

> **Legacy MVP Framing**
> KPI module language is compatibility framing. Current value-realization work should use outcome, indicator, contribution claim, evidence signal, and governance semantics.

Responsibilities:

- KPI mapping
- KPI roll-up display

## Admin Module

> **Legacy MVP Framing**
> Admin module language is future/deferred except for currently implemented Managed Value Library and basic Settings support.

Responsibilities:

- settings
- taxonomy maintenance
- governance features

---

# 6.2 Backend Service Modules

## Auth Service

Responsibilities:

- login/session handling
- role checks
- enterprise SSO extensibility

## Initiative Service

Responsibilities:

- initiative CRUD
- filtering
- association logic

## Value Item Service

Responsibilities:

- value item CRUD
- validation
- scoring metadata
- timeline placement

## Value Library Service

Responsibilities:

- category retrieval
- template retrieval
- search/filter logic

## Suggestion Service

Responsibilities:

- translate technical wording into business wording
- category suggestion
- KPI suggestion

## KPI Service

Responsibilities:

- KPI management
- KPI/value association
- roll-up queries

## Dashboard Aggregation Service

Responsibilities:

- summary metrics
- trend calculations
- category counts
- impact summaries

## Admin Configuration Service

Responsibilities:

- taxonomy config
- business area config
- environment settings

## Audit / Activity Service

Responsibilities:

- created by / updated by
- change log
- optional history tracking

---

# 6.3 Data / Persistence Modules

## Initiative Repository

## Value Item Repository

## Value Category Repository

## Value Template Repository

## KPI Repository

## User / Role Repository

## Audit Log Repository

These should be abstracted so the application can support different enterprise database backends later.

---

# 7. Recommended MVP Navigation

> **Legacy MVP Framing**
> This navigation list is historical. Use `docs/SCREEN_AND_ROUTE_INVENTORY.md` and `apps/web/src/app/app.routes.ts` for current route parity. The current primary shell labels are Portfolio, Programs, Timeline, Initiatives, Value Items, Metrics, and Presentation; dashboard, governance, KPI mapping, library, and admin wording should be interpreted through that newer hierarchy.

Top navigation or side nav should include:

- Dashboard
- Roadmap
- Initiatives
- Value Library
- KPIs
- Admin

A prominent global action button should exist:

- Add Value Item

---

# 8. Recommended MVP UX Flow

## Flow A: Add Value from Timeline

1. user opens roadmap
2. clicks initiative row at a date
3. create value drawer opens
4. user selects template or enters technical description
5. system suggests business wording
6. user selects Needle Mover Score
7. user saves
8. marker appears on timeline

## Flow B: Add Value from Initiative

1. user opens initiative detail
2. clicks add value item
3. selects category/template
4. refines wording
5. saves
6. value appears under initiative and on timeline

## Flow C: Executive Review

1. executive opens dashboard
2. reviews value by category and impact
3. clicks major initiative
4. views concise initiative detail and value timeline

---

# 9. MVP Prioritization

## Must Have

- authentication
- initiative CRUD
- value item CRUD
- timeline screen
- timeline pan/zoom and inline roadmap edit popups
- value library
- impact scoring
- dashboard summary
- filters/search
- basic admin for taxonomy

## Should Have

- suggestion engine
- KPI mapping
- notes/evidence
- simple audit history

## Could Have Later

- dependency-aware timeline planning beyond lightweight nesting
- richer analytics
- AI-assisted narrative generation
- portfolio export packs
- scenario modeling
- benefits realization tracking
- integration to PPM/ERP systems

---

# 10. Technical Architecture Direction for the Build Team

## Front End

Recommended:

- Angular
- Tailwind CSS
- component library as needed for polished enterprise UI
- responsive web app

## Back End

Recommended:

- Node.js
- REST API first
- service-oriented modular backend

## Database

Default:

- PostgreSQL

Design for future compatibility with:

- SQL Server
- Oracle
- MySQL

## Security / Enterprise Readiness Direction

- RBAC
- secure session/auth handling
- SAML / OIDC extensibility
- container-friendly deployment
- cloud or on-prem support
- auditability
- secrets/config externalization

---

# 11. Design Principles for the Coding Team

The build should optimize for:

- clarity
- speed
- executive readability
- low friction data entry
- clean visual hierarchy
- minimal clutter
- scalable taxonomy design
- modular architecture

The build should avoid:

- overcomplicated workflow logic
- dense enterprise forms
- technical jargon in end-user UI
- heavy PPM complexity
- analytics overload

---

# 12. Definition of Done for This Step

This step is complete when the team has:

1. a clear screen inventory
2. a clear module inventory
3. a clear separation between MVP and later-phase features
4. a practical navigation model
5. a concrete foundation for architecture and data model design

---

# 13. Program Gallery and Program Detail Screens

Programs are first-class business value workspaces. They should not be represented primarily as a filtered Initiatives page.

## 13.1 Program Gallery (`/programs`)

Purpose: give leaders and contributors a clean tile-based entry point into each program value story.

Key elements:

- compact portfolio rollup band for Programs, Recent value, Upcoming value, and Needs attention
- Program cards that make the Program name the strongest visual element
- business area and one-line value story before internal metadata
- recent value delivered, upcoming value expected, primary KPI / Metric, initiative count, and simple executive status on every card
- explicit `Open Program Detail` action on every card
- visually secondary `Add Program` action for contributor creation
- simple search by Program, value story, owner/sponsor, Initiative, and KPI / Metric context
- collapsed `More filters` for business area, roadmap state, and sort
- collapsed `Program comparison detail` for readiness, attention, and near-term value sorting
- polished empty state that prompts first program creation
- filtered-empty state with a Clear Filters action

Default Program cards should not lead with proof coverage, outcome chip clouds, Impact Index tiles, raw evidence/claim/governance detail, or mini proof-point timelines. Those support details belong in Program Detail, Backstage routes, or collapsed comparison/support sections.

## 13.2 Program Detail (`/programs/:programId`)

Purpose: open as a Program Value Brief that answers "what is this Program delivering, which Initiatives are driving it, what Value Items are recent/upcoming, and which KPI / Metric is moving?"

The route identifier is the stable `program.id`. Program cards must link to `/programs/:programId` with that ID, and Program Detail must read the same `programId` route parameter before calling the program detail API.

Key elements:

- first viewport with Program name, one-line business value story, Business area, simple executive status, Recent Value Items, Upcoming Value Items, Initiative list, and KPI / Metric impact summary
- Leadership focus should count multiple Value Items missing source-owned KPI / Metric links and hand those Program / Initiative / Value Item IDs to focused Briefing Readiness instead of leaving prep teams to hunt for the blockers
- optional Manufacturing engineering proof cue when multiple engineering-readiness proof gaps are visible across the program, summarizing affected Initiatives, KPI / Metric link gaps, proof-refresh needs, top engineering topics, and the next source-owned proof step
- Value Item cards showing short description, business value, owning Initiative, timing, and KPI / Metric signal
- Initiative rows with names clearly visible, recent/upcoming Value Item counts, primary KPI / Metric, and plain executive status
- `Edit Program`, `Add Initiative`, and `Add Value Item` as visually secondary contributor actions
- the prior Program Value Workbench preserved under `Contributor workbench`, not deleted
- program-specific roadmap briefing as a secondary story/workbench surface, below the executive brief
- workstream cards for parent initiatives, with child initiatives visibly nested underneath and proof points attached to their relevant initiative
- delivered, upcoming, forecast, ready-to-brief, needs-evidence, and at-risk proof cues in trust-safe language
- contributor proof coverage, scoped search/filter controls, review controls, outcome comparisons, relationship management, and evidence ledger detail behind the collapsed contributor workbench or lower-page drill-ins
- scoped filters with active filter chips, result count, clear-all action, and business-facing empty state for filtered proof points
- right-side or lower workspace aid for objective, owner/sponsor context, value measure mix, recent delivered value, upcoming proof, and quieter shortcuts
- low-friction edit drawer for core program fields
- program-scoped creation drawers for Add Initiative, Add Child, and Add Value Item, kept visually secondary to the executive read path

Creation behavior:

- Add Initiative preselects the current program, business area, sponsor, and program date range.
- Add Child preselects the current program and selected parent initiative, and uses parent business area/sponsor/date context when available.
- Add Value Item limits initiative selection to the current program; launching from an initiative card preselects that initiative.
- After saving a child initiative or value item, Program Detail refreshes the visible hierarchy/proof points without a manual page reload.

# 14. Value Library And Value Stories (`/library`, `/value-stories`, `/library/value-items`)

The Value Library is now split by responsibility:

- `/library` is the managed reusable value pattern catalog. It opens directly to the 405 seeded templates across 81 subtypes and 19 categories, plus custom categories, subtypes, templates, and suggested KPIs.
- `/value-stories` is the Value Items inventory from existing Incremental Value Items.
- `/library/value-items` is a compatibility alias for `/value-stories`; new navigation and docs should prefer `/value-stories`.

## 14.0 Value Items Inventory

- Default cards show the Value Item title as the delivered/upcoming proof point, business value statement, Program + Initiative hierarchy, Delivered/Upcoming timing with date, source-owned KPI / Metric signal, compact value score when present, and attention only when meaningful.
- Program grouping is the default read path so Value Items remain tied to the Program -> Initiative -> Incremental Value Item hierarchy.
- Visible filters are limited to Portfolio / Program, Recent vs Upcoming, KPI / Metric, and Search; the KPI / Metric filter includes a `Missing KPI / Metric link` option so prep teams can isolate Value Items that still need a source-owned measure before briefing, then open a focused Briefing Readiness checklist for the visible missing Value Item IDs.
- `Copy brief` reuses the shared roadmap narrative helper and keeps Forecast, Needs evidence, Needs validation, and Ready to brief language explicit.
- Readiness/trust state, manufacturing value-chain bucket, taxonomy chips, evidence summary, contributor notes, technical context, and other advanced metadata stay behind card-level disclosure.

## 14.1 Catalog UX

- `/library` should show the reusable pattern catalog as the primary page content, not as a secondary section under story cards.
- Left taxonomy panel stays visible, uses viewport-aware height, and keeps category/subtype rows compact with one-line labels, ellipsis, and native title tooltips.
- Category rows have an obvious chevron, active accent stripe, count badge, hover state, and click target for expand/collapse.
- The main catalog is a three-area workspace: taxonomy rail, compact results list, and sticky right preview/details panel.
- Result rows use category color coding, concise display titles, one-line outcome statements, and only the highest-value metadata chips so 405 templates remain scannable.
- The preview panel is the primary place for full outcome language, longer description, impact/evidence/measure metadata, suggested KPIs, and source/admin actions.
- A sticky toolbar filters by search, category, subtype, KPI family, source, and sort while keeping the row compact.

## 14.2 Template Management

- Users can create and edit templates in a drawer without leaving the library.
- Users can duplicate seeded templates into custom templates before tailoring.
- Users can add new categories and subtypes from the template drawer.
- Result rows and preview panels show source, category/subtype context, impact types, evidence type, measure style, and suggested KPI chips with detail progressively disclosed.
- Adding a template to an initiative uses the right-side Use Template flow and creates a copied value item snapshot.

## 2026-05-01 Addendum: Operational Impact Measures Screens

Executive Scorecard now uses the executive-facing label `Operational Impact Measures`. Measure cards show business capability, primary KPI, real metric value and unit when externally sourced, source-safe movement/trend cues when available, realized/forecast/at-risk contribution posture, proof type mix, contributing programs/initiatives/value items, and supporting KPIs.

Program Detail includes `Program Impact Measures` for the strongest program-linked KPIs, using real units such as `% tasks completed on schedule`, `jobs/week`, `median queue days`, `dollars released`, `rework hours`, and `median AOG downtime hours`.

Initiative cards and value proof points use compact real-unit KPI chips. Normalized scores remain available only as `Impact Index` context and must never replace the primary operational unit.

## 2026-05-01 Addendum: Outcome Contribution Screens

Executive Scorecard now presents Operational Impact Measures as outcome influence. Cards show the Business Outcome Metric, optional externally sourced snapshot, system of record, influenced-by counts, contribution themes, strongest leading indicators, evidence mix, attribution mix, forecasted impact, realization status, confidence, and leadership interpretation.

Program Detail now uses `Outcome Contributions`. Program rows show strategic outcomes influenced, contribution type, attribution strength, leading indicators, evidence signals, forecasted impact where available, realization status, confidence, related initiatives, and related value items.

Initiative cards and value item details use compact contribution chips such as `Contributing Schedule Adherence`, `9.6d Blocked WIP Aging`, `Forecast: $420K Working Capital Release`, or `Observed Signal: 87% Schedule Adherence`. Enterprise KPI movement is shown as an observed signal or external snapshot, not as automatic proof of causation.

## 2026-05-01 Addendum: Link Outcome Workflow

The value item drawer now includes `Link Business Outcome`, a guided Value Realization Workflow:

- select a Business Outcome Metric from the catalog
- select suggested Leading Operational Indicators based on value-library taxonomy
- choose contribution type and attribution strength
- edit generated claim summary, value hypothesis, and leadership interpretation
- add Evidence Signals without forcing numeric fields for qualitative proof
- update realization status with actions such as forecasted, partially realized, validated, at risk, or not realized

Program Detail includes an evidence ledger inside Outcome Contributions. It groups claims by outcome, showing contribution count, attribution mix, realization mix, strongest indicators, latest evidence, review badges, and at-risk claims.

Executive Scorecard includes `Outcome Influence Summary`, focused on strategic outcomes most influenced by the roadmap and the quality of supporting evidence.

## 2026-05-01 Addendum: Value Realization Review Screens

Executive Scorecard now includes `Value Realization Review`, a monthly or quarterly briefing layer over contribution claims and evidence signals. The section summarizes:

- forecasts awaiting evidence
- evidence emerging
- partially realized claims
- validated impact
- at-risk claims
- claims needing review

This is a workflow-readiness and storytelling surface, not a KPI scorecard. Counts describe claim maturity and review state only.

The scorecard also includes an `Executive Briefing Queue`. Queue items show the linked business outcome, source program/initiative/value item, contribution claim summary, strongest evidence signal, realization status, attribution strength, confidence, briefing readiness, review state, and a recommended executive talking point. Users can record a lightweight `Realization Review` from the queue without entering a project-management task workflow.

Program Detail now includes a compact `Program Value Review` rollup above the outcome evidence ledger. It shows claims ready for briefing, claims needing evidence, stale claims, at-risk claims, partially realized claims, validated claims, and the next review date when available.

The value item drawer now shows linked outcome lifecycle context, evidence timeline entries, latest review note, review state, and the next recommended action for each contribution claim.

## 2026-05-01 Addendum: Executive Scorecard Review Polish

Executive Scorecard now composes the realization review surface from focused presentation components:

- `OutcomeInfluenceSummaryComponent`
- `ValueRealizationReviewComponent`
- `ExecutiveBriefingQueueComponent`
- `ScorecardTimelineSupportComponent`

The parent scorecard remains responsible for data loading, filtering, view-model assembly, and realization review persistence. Child components own section layout and styling so the page reads in a clearer executive sequence:

1. portfolio value headline
2. outcome influence summary
3. value realization review
4. executive briefing queue
5. supporting trend and timeline details

The briefing queue is grouped by readiness states such as Ready for Briefing, Needs Evidence, Validation Needed, Forecast Needs Review, At Risk, and Attribution Unclear. Queue cards are intentionally curated and screenshot-safe, showing only the outcome, source context, evidence signal, attribution/confidence, and recommended talking point.

The value item drawer keeps linked outcomes contributor-friendly by placing Add Evidence, Record Review, Revise Claim, and Link Another Outcome actions next to the existing lifecycle chips instead of sending contributors into a full administration screen.

## 2026-05-03 Addendum: Executive Scorecard Value-Over-Time Restoration

The working dashboard route now acts as the Portfolio front door while preserving the Executive Scorecard component and dashboard aliases. `/dashboard`, `/dashboard/executive`, and `/executive-scorecard` open with a five-panel portfolio value briefing: Portfolio value headline, Recent value gains, Upcoming value gains, Programs needing executive attention, and KPI / Metric movement summary tied to Value Items. The scorecard/readiness/timeline/governance detail remains backstage under Briefing support detail. `/presentation/dashboard` and `/capture/dashboard` continue to use the clean scorecard artifact.

The first screen now leads with executive meaning:

- portfolio scope and Executive Scorecard copy
- one to three executive takeaways
- readiness/evidence posture
- recent and upcoming value timing
- highest sponsor attention item
- compact trust-state labels

Benefit readiness is visible before supporting metrics through Ready to brief, Forecast, Needs validation, Needs evidence, At risk, and No value story states. These labels describe briefing readiness and evidence confidence; they must not imply realized financial value unless the underlying claim is validated.

Timeline-backed value support is a required scorecard surface. It uses business-facing lanes for Recently delivered, Coming next, Needs evidence, At risk, and Sponsor attention. Each item should show the value item or initiative title, program/initiative context, timing, readiness state, evidence cue, and next action or decision cue.

KPI/outcome content remains valuable but subordinate. Use safer labels such as supported outcomes, outcome signals, evidence signals, forecast contribution, validated contribution, and benefit readiness. Do not add fake KPI deltas, fake ROI, direct causation claims, or additive financial totals unless they are explicitly validated by source data.

`/presentation/dashboard` and `/capture/dashboard` should render fixed-light, slide-safe scorecard compositions with app chrome, filters, edit affordances, drawers, drilldown controls, briefing queues, and review controls hidden. They should preserve the title, scope/date, readiness legend, takeaways, timeline support, top program drivers, and forecast/evidence caveats.

## 2026-05-01 Addendum: Suggested Outcome Linking

Initiative creation now supports optional outcome suggestions:

- selected program business area and domain suggest likely Business Outcome Metrics
- selected parent initiative can contribute inherited outcome suggestions to child initiatives
- selected category, subtype, initiative type, and text can suggest Leading Operational Indicators
- users can save without linking KPIs and return through `Add outcome link later`

Value item creation now uses value-library taxonomy to suggest:

- likely outcome
- likely leading indicator
- contribution type
- attribution strength
- evidence type
- unit options
- suggested claim summary
- value hypothesis
- leadership interpretation
- review cadence

Example: a Material Readiness value item should suggest Schedule Adherence, Material Availability at Start of Work, risk reduction or contributing contribution language, measured or estimated evidence, percent/warning-days/count units, and an evidence prompt such as percent of jobs starting with materials staged.

## 2026-05-01 Addendum: Value Library Outcome Mapping

Value Library cards show compact outcome guidance without turning the library into a KPI admin screen:

- likely outcome
- likely leading indicator
- evidence type
- attribution default

The full preview panel remains the place for longer descriptions, template metadata, suggested KPI families, and source/admin actions. Adding a template to an initiative stores a copied value-item snapshot plus a starter contribution-claim draft when a mapping is available.

## 2026-05-01 Addendum: Link Business Outcome Recommendations

The Link Business Outcome workflow should prioritize recommended suggestions first and explain why they were recommended. Recommendations are grouped by:

- Business Outcome
- Leading Indicator
- Evidence Type

Manual browse/search remains available, and skipping the link remains valid. The workflow must not block value-item creation when the user does not yet have evidence or when the outcome owner has not validated the claim.

## 2026-05-01 Addendum: KPI Mapping Seed Expectations

> **Legacy MVP Framing**
> Keep these seed-quality rules, but read "KPI Mapping" as legacy KPI compatibility feeding ContributionClaim/EvidenceSignal and Briefing Readiness backstage support.

The KPI Mapping screen depends on seeded contribution claims and evidence signals that are semantically clean enough to read as realistic aerospace examples.

- Canonical base programs provide the executive story examples.
- Dense demo programs provide scoped scenario variants with distinct business-facing names.
- Seeded value items should not appear accidentally unmapped; forecast-only items still need a conservative contribution claim and review cadence.
- KPI Mapping should surface evidence, attribution, status, review readiness, and source metadata before any legacy score context.
- Forecasted contribution claims must stay non-additive unless an operations or finance owner explicitly validates additive treatment.
- The summary strip includes Source Data Quality so users can see whether the projection contains duplicate program names, unmapped value work, claims without evidence, missing evidence source metadata, or additive-safe forecast issues.
