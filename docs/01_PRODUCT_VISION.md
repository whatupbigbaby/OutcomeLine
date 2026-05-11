# OutcomeLine - Product Vision And Output Definition

## Agent Use

Use this document to protect product intent and prioritization. It answers what OutcomeLine is, who it serves, and what it must not become. Pair it with `docs/CURRENT_STATE.md` before implementation so current code reality and product intent stay aligned.

Update this document only when the product north star, target audience, MVP boundary, or strategic positioning changes. Do not update it for ordinary route, API, or styling changes.

## Current Product Identity

OutcomeLine is a roadmap plus business value storytelling application for aerospace-style operations. It is not a generic project tracker, KPI dashboard, admin console, or unsupported ROI tool.

Durable product truths:

- The core hierarchy is Program -> Initiative -> Incremental Value Item.
- Timeline/Gantt is the hero surface.
- Executive readability and screenshot-safe presentation/capture routes are first-class.
- ContributionClaim and EvidenceSignal are central to credible value realization.
- OutcomeLine maps contribution, evidence, attribution, review readiness, and benefit story credibility. External systems own live enterprise KPI baselines.
- Current Initiative Catalog and handoff surfaces should translate roadmap work into aerospace manufacturing value language: aircraft release readiness, material readiness, engineering response, supplier risk, working-capital exposure, AOG readiness, evidence posture, forecast validation, executive readiness, next proof step, sponsor attention, ready to brief, needs validation, evidence needed, and do not claim yet.
- Do not fabricate ROI, KPI deltas, financial precision, direct causation, or additive benefit math.

Legacy note: older sections may say "Incremental Value Tracker", "KPI Mapping", "Outcome Mapping", "Roadmap Value Governance", "Value Lineage", or "Roll-Up Dashboard." Treat those as historical MVP framing unless a newer current-state doc or addendum says otherwise. Current UI language should use OutcomeLine, operational impact, contribution/evidence, Executive Scorecard, Executive Benefit Summary, and Briefing Readiness where those concepts apply.

## Current Executive Surface Contract

OutcomeLine currently treats these outputs as first-class executive/product surfaces:

- Timeline: the hero roadmap/Gantt view for value over time.
- Executive Scorecard: the default dashboard reading path for portfolio value realization.
- Executive Benefit Summary: the executive benefit-realization front door at `/benefits`.
- Program Detail: the program-level command center for roadmap proof and value review.
- Briefing Readiness: the missing-value-link support surface at `/outcome-mapping`, showing only issues that block the Program -> Initiative -> Value Item -> KPI / Metric executive story while preserving governance/audit mechanics backstage.
- Managed Value Library: the reusable value taxonomy and template catalog.

`/benefits` is now where leaders should start for benefit realization, assurance, finance-validation caveats, and leadership decisions. `/outcome-mapping` supports that story as Briefing Readiness and backstage governance/audit drillback; it should not be treated as the executive front door or as a KPI baseline dashboard.

Older MVP framing below is retained as product-history context. It should not be read as permission to recast OutcomeLine as a generic project tracker, KPI dashboard, or admin console.

> **Legacy MVP Framing**
> The sections below preserve the original MVP framing for product history and intent. They remain useful for understanding why the app exists, but current implementation work should interpret generic dashboard, KPI mapping, admin, and export language through the executive surface contract above plus `docs/CURRENT_STATE.md`.

## Product Intent

Build a clean, executive-friendly web application that sits on top of roadmap items and allows teams to record, visualize, and communicate **incremental business value delivered over time**.

The core purpose is to translate project activity and technical delivery into **business-consumable outcomes** that leadership can understand at a glance.

---

## Problem Statement

Today, delivery teams often report progress in technical terms such as:

- servers deployed
- integrations completed
- data lake implemented
- workflow automated
- dashboards created

These outputs do not clearly communicate why the work matters to the business.

This application must help users express progress as **business value outcomes**, such as:

- reduced wait time for users
- improved response speed for critical workflows
- reduced turnaround time
- improved spare parts availability
- lower risk of service disruption
- increased operational visibility
- improved decision speed
- better support responsiveness

---

## Primary MVP Goal

Enable a user to place a value item on a roadmap timeline and describe **what business value became possible at that point in time**.

Each value item should be:

1. tied to a roadmap initiative, project, enhancement, or run-the-business effort
2. mapped to one or more predefined business value categories
3. easy to create without needing perfect quantified metrics
4. readable by executives in seconds
5. able to roll up into higher-level KPI/value views

---

## Core MVP Concept

Each dot, marker, or span on the timeline represents an **Incremental Value Item**.

An Incremental Value Item is not a technical milestone.
It is a business-facing outcome statement that answers:

**“What got better for the business because this happened?”**

Examples:

- planners can now identify shortages earlier
- field teams can access parts status faster
- aircraft-on-ground cases can be resolved with fewer delays
- customers experience fewer service escalations
- support teams have better visibility into case blockers
- operations can prioritize work using more accurate data

---

## Target Audience

### Primary

- enterprise architects
- portfolio managers
- transformation leaders
- PMO / strategic planning teams
- IT/business relationship managers

### Secondary

- program managers
- product owners
- operational leaders
- manufacturing leaders
- supply chain leaders
- customer support / MRO leaders

### Executive Consumer

The end audience for the outputs is a business executive audience.
The application must optimize for:

- low cognitive load
- minimal clutter
- fast interpretation
- concise business language
- clear visual indication of impact

---

## MVP Industry Focus

The initial target use case is **aerospace manufacturing and MRO/service operations**.

The predefined value library should be especially strong in:

- manufacturing operations
- supply chain and inventory
- spare parts availability
- field service / aircraft-on-ground support
- maintenance and repair operations
- customer support outcomes
- operational visibility
- efficiency and decision support

---

## What the Application Must Produce

> **Legacy MVP Framing**
> This five-output list is the original MVP output model. The current first-class output names are Timeline, Executive Scorecard, Executive Benefit Summary, Program Detail, Briefing Readiness, and Managed Value Library.

The application must produce five primary outputs:

### 1. Timeline View of Incremental Value

A roadmap/Gantt-style timeline where value markers can be added to initiatives over time.

Each marker or span should show:

- short business value title
- value category
- impact level
- timing
- linked initiative/project

### 2. Business-Friendly Value Statements

The app should help transform technical/project language into executive-friendly value language.

Example:

- input: “implemented supplier visibility dashboard”
- output suggestion: “improved visibility into supplier delays and potential part shortages”

Example:

- input: “deployed queue management upgrade”
- output suggestion: “reduced customer wait time and improved service responsiveness”

### 3. Predefined Value Library

A structured library of reusable value categories and templates users can select from, tweak, and reuse.

The library should support:

- category selection
- sub-value selection
- optional freeform edit
- optional use as template

### 4. Lightweight Impact Scoring

Users should not be forced to know exact percentages or financial values.

The MVP should allow simple value expression such as:

- anecdotal / qualitative value
- directional value
- estimated value
- optional quantified value

A lightweight 0.0-10.0 Needle Mover Score should be supported.

### 5. Roll-Up Dashboard

A simple dashboard should summarize:

- what types of business value are being delivered
- where value is concentrated
- which initiatives contribute to which enterprise KPIs
- relative value impact across the portfolio

---

## MVP Experience Principles

The UI must feel:

- modern
- clean
- intuitive
- lightweight
- enterprise-ready
- presentation-friendly

The application should avoid:

- overly technical wording
- dense forms
- walls of text
- complex scoring models at MVP stage
- cluttered dashboards
- executive-unfriendly detail overload

---

## Business Value Capture Model

Each incremental value item should support the following fields:

- Value Title
- Executive-Friendly Outcome Statement
- Linked Initiative / Roadmap Item
- Date or Time Span
- Business Value Category
- Sub-Value Type
- Needle Mover Score (0.0-10.0)
- Confidence Level (optional)
- Quantification Type:
  - qualitative
  - directional
  - estimated numeric
  - actual measured numeric
- Beneficiary / Audience:
  - internal operations
  - manufacturing
  - supply chain
  - field service
  - customer support
  - customer / operator
  - enterprise leadership
- KPI Mapping (optional)
- Notes / Evidence (optional)

---

## Business Value Suggestion Capability

A key differentiator of the app should be suggestion support.

Given:

- initiative title
- project description
- business area
- delivery type
- target users
- capability being improved

The app should suggest likely business value outcomes and business-friendly phrasing.

This is intended to solve the current problem where delivery teams describe work in IT language rather than business language.

The suggestion engine does not need to be perfect in MVP.
It only needs to:

- give users a strong starting point
- improve the wording
- map to likely value categories
- reduce blank-page friction

---

## Impact Model

The MVP should include a simple impact indicator, not a heavy financial model.

### Recommended scale

0.0-2.4 = Low impact  
2.5-4.9 = Emerging impact  
5.0-6.9 = Solid impact  
7.0-8.9 = High impact  
9.0-10.0 = Needle mover

This should be visualized with:

- color coding
- a premium half-circle speedometer gauge or compact badge
- very fast readability for executives

---

## Quantification Philosophy

The MVP must support both quantified and non-quantified value.

### Allowed forms of value

- anecdotal
- directional
- estimated
- measured

Examples:

- “faster issue triage”
- “fewer delays caused by missing parts”
- “better visibility into service blockers”
- “reduced time spent chasing updates”
- “improved first-time fix support capability”

Users should not be blocked if they do not know exact numbers.

---

## Initial High-Level Value Domains

The library must be designed to support a broad catalog of value types, including but not limited to:

- cost reduction
- time savings
- productivity
- operational efficiency
- risk reduction
- compliance
- customer satisfaction
- service responsiveness
- inventory optimization
- spare parts availability
- supply chain resilience
- supplier performance
- manufacturing throughput
- quality improvement
- decision speed
- visibility and traceability
- planning accuracy
- uptime / availability
- turnaround time
- field service effectiveness
- MRO performance
- employee experience
- scalability
- data quality
- standardization
- sustainability

---

## MVP Success Criteria

The MVP is successful if a user can:

1. create a roadmap item
2. attach one or more incremental value items to it
3. choose from predefined business value templates
4. translate technical work into business-facing language
5. assign a simple impact level
6. view the value on a timeline
7. show leadership a dashboard summarizing business impact
8. open an executive benefit summary that explains operational benefits,
   supporting evidence, assurance, financial validation status where relevant,
   and the next leadership decision

---

## Non-Goals for MVP

Do not over-engineer the first version with:

- advanced financial modeling
- deep benefits realization accounting
- overly complex Gantt dependencies
- excessive customization
- highly specialized industry math
- large-scale analytics complexity
- perfect AI inference requirements

The MVP should prove that value can be captured, translated, visualized, and communicated clearly.

---

## Product Positioning Statement

This application is a lightweight business value translation and tracking layer on top of roadmap execution.

It helps organizations answer:
**“What business value are we actually delivering over time?”**

instead of only answering:
**“What technical work did we complete?”**

The executive benefit layer answers the sharper leadership question:
**"What operational benefits have we realized from technology and process
investments, and what decisions should leadership make next?"**

`/benefits` is the executive-facing value realization layer. It leads with
Benefit Stories, evidence highlights, benefit assurance, realization stage,
finance validation status for financial benefits, and leadership decision
recommendations. `/outcome-mapping` remains Briefing Readiness: the missing-link
review and backstage audit workbench that validates the underlying
roadmap-to-outcome evidence.

The first-pass executive benefit layer is derived, not editable. Benefit
Stories are assembled from roadmap, outcome, contribution, and evidence data at
the grain of investment area, operating context, aerospace business area,
benefit category, evidence package, assurance, and leadership decision. Forecast
financial values must stay visibly labeled as Forecast until Finance validates
them, and operational proof must not be converted into realized dollars.

Primary Domain Concepts
Program
Initiative
Incremental Value Item
Business Area
Value Category
Value Subtype
Value Template
KPI
Evidence Note
User / Role

Programs contain initiatives.
Initiatives contain incremental value items.
Value items represent business-facing outcomes, not technical milestones.

UX Priorities
Hero Experience

The timeline/Gantt view is the hero surface.

It must support:

programs
initiatives
nested hierarchy
value markers on top of initiative timelines
filters
compact mode
presentation mode
recent/upcoming value emphasis
Contributor Experience

Contributors may need to enter 50–100 value items over a quarter or year.
The editing flow must therefore be:

quick
assisted
repeatable
minimally form-heavy
bulk-entry friendly later
Executive Experience

Executives should be able to:

scan the timeline quickly
understand recent delivered value
understand upcoming value
identify which initiatives matter most
use the app directly in a meeting
Visual Direction

The UI must feel:

sleek
modern
enterprise-premium
whitespace-rich
presentation-safe

Avoid:

clutter
toy-like UI
excessive gradients
decorative clutter
project-manager-style density
engineering-console aesthetics

Use:

light neutral background
restrained accent colors
sharp typography
subtle shadows
clear hierarchy
clean charting
elegant milestone markers
Timeline Requirements

The timeline must support:

program rows
initiative rows
expandable/collapsible hierarchy
milestone-style incremental value markers
point-in-time markers and optional spans
quarter / half-year / year / two-year views
sticky headers
sticky row labels
filters
display toggles
Important display modes
Full Roadmap
Value Focus
Recent Wins
Upcoming Value
Presentation
Important toggles
show programs only
show initiatives only
show value only
hide large projects
compact mode
show recent only
show upcoming only
show recent + upcoming
Suggestion Engine Requirements

The product should help users translate technical language into business-facing outcomes.

Example:

technical input: implemented supplier feed dashboard
suggestion: improved visibility into supplier delays and shortages
MVP suggestion engine approach

Use a hybrid rules-first engine:

keyword detection
delivery pattern detection
business area awareness
template matching
KPI suggestions
ranked suggestion output

LLM refinement may come later, but do not depend on it for MVP.

Key Value Domains

The out-of-box taxonomy should be especially strong in:

manufacturing operations execution
production completion and delivery readiness
manufacturing engineering effectiveness
service engineering effectiveness
supply chain performance
inventory and spare parts optimization
field service and MRO support
customer support effectiveness
visibility and traceability
decision support and planning
risk reduction and resilience
cost optimization
quality and compliance
workforce productivity
standardization
data quality and information reliability
Screen Inventory

> **Legacy MVP Framing**
> This compact inventory is historical. `Dashboard` now means Executive Scorecard, `KPI View` is compatibility/governance language, and `Export Builder`/deep `Admin` are deferred unless current route inventory says otherwise.

Login
Dashboard
Timeline
Initiative List
Initiative Detail
Value Entry Drawer
Value Library
KPI View
Presentation Mode
Export Builder
Admin
Build Order
Phase 1

Establish the shell:

auth
RBAC
layout shell
business areas
programs and initiatives CRUD
Phase 2

Add core value management:

value categories
value subtypes
value templates
value item CRUD
KPI CRUD + mappings
Phase 3

Build hero experiences:

timeline/Gantt view
dashboard
initiative detail
value markers
filters
Phase 4

Build differentiation:

suggestion engine
inline assisted authoring
presentation mode
export-ready views
Phase 5

Polish:

density handling
marker clustering
better presets
slide-ready export builder
audit trail
admin refinement
Non-Negotiables
Keep the UI clean and premium.
Keep the workflow fast for contributors.
Keep output readable for executives.
Business value must be the center of gravity.
Timeline and presentation mode must be first-class experiences.
Avoid overengineering the first release.
Prefer modular, extensible design over shortcuts that block enterprise-readiness.
What Good Looks Like

A strong MVP allows a user to:

create a program and initiative
add multiple value items fast
get helpful business wording suggestions
view those items on a beautiful timeline
filter to recent and upcoming value
present the result in a meeting confidently
export a visual that looks good in PowerPoint
Engineering Standards
typed contracts
modular services
clean DTOs
consistent response envelopes
basic auditability
reusable UI components
accessible, readable visual design
portable DB design
environment-based config
clean separation of domain logic and presentation logic
Agent Expectations

When making implementation decisions:

bias toward simplicity
preserve polish
optimize for real usability
keep the executive audience in mind
prefer business terminology in the UI
hide technical complexity from end users

When uncertain:

choose the path that improves clarity and presentation quality
do not add complexity unless it materially improves user value
Immediate Deliverables for the First Working Slice

The first meaningful vertical slice should include:

login
dashboard shell
timeline shell
program/initiative creation
value item creation
timeline marker rendering
basic filters
one small seeded taxonomy pack
one basic suggestion flow
