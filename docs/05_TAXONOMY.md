# OutcomeLine - Taxonomy, Suggestion, And Value-Story Mapping Guide

## Agent Use

Use this document when changing value categories, subtypes, templates, suggestion rules, outcome/indicator mapping defaults, or seed story language. Cross-check `apps/api/src/data/taxonomy-pack.ts`, `apps/api/src/data/seed-data.ts`, and `packages/types/src/operational-impact.ts`.

Update this document when taxonomy semantics or suggestion behavior changes. Do not use it to justify fake KPI baselines, ROI math, direct causation, or additive forecast benefits.

## Current One-Page Taxonomy Summary

OutcomeLine uses taxonomy in three connected layers:

- Value Library taxonomy: categories, subtypes, and templates that help contributors create business-readable Incremental Value Items.
- Outcome/indicator taxonomy: BusinessOutcomeMetric and LeadingOperationalIndicator concepts that explain which externally owned outcomes the roadmap may influence.
- Contribution/evidence taxonomy: ContributionClaim, attribution strength, realization status, EvidenceSignal type, source quality, review readiness, and additive-safety posture.

Current canonical aerospace seed stories:

- Production Completion Readiness
- Material Readiness and Supply Constraints
- MRB, BFE, and Working Capital Readiness
- Manufacturing Engineering Response
- MRO and AOG Service Readiness
- Factory Machine Readiness

Dense scenario variants keep distinct display names and should not collapse into the base stories.

Suggestion rules must favor exact taxonomy language, then template/category intent, then parent/program context. Defaults should be conservative: direct attribution is only appropriate when evidence supports direct operational ownership. Qualitative proof remains valid, but it must be labeled as qualitative proof and never converted into fabricated numeric performance.

Compatibility note: older sections use "KPI Mapping" as shorthand. Current work should map value items to outcome/indicator contribution suggestions and preserve KPI fields as compatibility metadata.

Current taxonomy language for new work: BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, EvidenceSignal, BenefitStory, and Briefing Readiness where missing value links affect executive review. KPI mapping packs below are retained only as legacy compatibility mappings and seed-language aids.

Current evidence source-system vocabulary should stay compact and manufacturing-specific: MES, ERP, PLM, QMS, CMMS, Supplier Portal, MRB System, AOG Support Desk, Machine Telemetry, Quality Inspection, Finance Validation, Inventory/Spares System, and Maintenance Work Order System. Legacy labels such as MRO, CRM, Finance, BI Dashboard, Manual Review, and IoT Platform remain readable compatibility inputs, but new suggestions and seeds should prefer the manufacturing-specific labels. Source metadata should help leaders understand trust, freshness, and operating context without turning evidence into raw data plumbing.

Value-entry source hints should use the same vocabulary and prefer strong manufacturing context over broad category defaults. Examples: MES for production completion, WIP, cycle, and release proof; ERP for shortages, inventory, procurement, and material-readiness proof; Finance Validation for forecast savings, capital release, working capital, carrying cost, or cost-avoidance language; PLM for engineering release, BFE, configuration, routing, and digital-thread proof; QMS / MRB System / Quality Inspection for inspection, FPY, disposition, nonconformance, and rework proof; CMMS / Machine Telemetry / Maintenance Work Order System for downtime, OEE, maintenance, and asset readiness proof; Supplier Portal for supplier commitments and ASN quality; AOG Support Desk for AOG, MRO, field-service, and return-to-service proof. These hints are optional contributor aids, not required evidence or claims of direct KPI ownership. Finance Validation hints should keep the value as Forecast unless Finance can validate actual release or savings.

Current seed story language should include serious aerospace operating-review examples such as inspection escape prevention, repeat defect family review, first-pass yield posture, AOG spares readiness, service-parts stockout days, dispatch readiness, and next proof steps. These are contribution/evidence stories; they should not be rewritten as owned KPI baselines, fake ROI, or additive benefit totals.

Rules-first value suggestions now include stronger aerospace manufacturing operations coverage for rough contributor phrases about shop-floor execution, production orders, travelers, MES status, completion blockers, late operations, constraints, bottlenecks, work centers, dispatch, schedule recovery, takt, production readiness, line clearance, WIP visibility, nonconformance, rework, and first-pass yield. Suggested wording should translate those inputs into executive-readable value such as schedule protection, production flow, blocker removal, reduced delay, completion visibility, faster issue resolution, and throughput confidence. These rules should prefer existing taxonomy mappings: Manufacturing Operations Execution / Production Flow Improvement, Schedule Adherence, Bottleneck Reduction, Work-in-Progress Control; Production Completion and Delivery Readiness / Build Completion Readiness, Inspection and Acceptance Readiness, Nonconformance / Rework Closure, Delivery Commitment Support; and Manufacturing Engineering Effectiveness / Yield and Rework Improvement Support. KPI compatibility tags should stay operational, such as Throughput, Schedule Adherence, Work-in-Progress Aging, Queue Time Between Operations, Build Completion On Time, Final Acceptance Cycle Time, Rework Closure Time, First Pass Yield, and Rework Rate.

Rules-first value suggestions now include a focused certification/conformity readiness pattern for rough contributor phrases about certification packages, FAA conformity, certificate of conformity, AS9100, regulatory release, quality record packages, and airworthiness release. Suggested wording should translate those inputs into `Certification readiness surfaced before release risk`, prefer Production Completion and Delivery Readiness / Inspection and Acceptance Readiness, and use Final Acceptance Cycle Time as compatibility KPI / Metric context. The managed Value Library also exposes this as an Inspection and Acceptance Readiness seed pattern with conformity, FAA, AS9100, and airworthiness search keywords so contributors can start from the same reusable release-readiness story. This is a release-readiness story only; it must not imply OutcomeLine owns certification approval, compliance signoff, KPI baselines, or financial realization.

Rules-first value suggestions now also include stronger manufacturing engineering and production-support coverage for rough contributor phrases about engineering disposition, MRB, nonconformance disposition, drawing clarification, planning issues, work instructions, routing updates, tooling issues, fixtures, NC/deviation/waiver decisions, build breaks, producibility, manufacturing plans, design-for-manufacturing, and process changes. Suggested wording should translate those inputs into executive-readable value such as faster engineering response to production issues, reduced waiting time for dispositions, fewer recurring blockers, improved producibility, clearer work instructions, and better readiness for build execution. These rules should prefer existing taxonomy mappings: Manufacturing Engineering Effectiveness / Engineering Response to Production Issues, Process Definition and Routing Quality, Work Instruction Quality, Process Optimization, Tooling, Fixture, and Method Readiness, Change Incorporation and Engineering Release, and Yield and Rework Improvement Support. KPI compatibility tags should stay operational, such as Engineering Response Time to Production Issues, Technical Disposition Turnaround Time, Work Instruction Accuracy / Usability, Routing Accuracy, Tooling Availability, Manufacturing Change Incorporation Time, Process Yield, First Pass Yield, Rework Rate, and Standard Work Adoption Rate. The managed Value Library also exposes `Clearer work instructions for build execution` as a Work Instruction Quality seed pattern with operator-instruction, traveler, revision-aging, standard-work, PLM, MES, and routing-clarification search keywords so contributors can start from the same reusable build-execution story. This remains a manufacturing-engineering readiness story only; it must not imply OutcomeLine owns routing approval, work-instruction release, KPI baselines, FPY movement, or financial realization.

Rules-first value suggestions now also include stronger service engineering, MRO, field support, product support, and customer support coverage for rough contributor phrases about AOG, aircraft on ground, grounded aircraft, service bulletins, field issues, maintenance delays, depot repair, repair turnaround, spare parts, service engineering, customer support, field escalations, field escalation aging, technical response, troubleshooting, maintenance planning, product support, warranty issues, operator support, field technicians, sustainment, service recovery, fleet readiness, and return-to-service decisions. Suggested wording should translate those inputs into executive-readable value such as faster AOG response, reduced service delay, improved fleet readiness, faster technical support resolution, better spares availability, improved customer support confidence, faster return-to-service decisions, and reduced field escalation aging. These rules should prefer existing taxonomy mappings: Field Service and MRO Support / Aircraft-on-Ground Response Support, Maintenance Turnaround Support, First-Time Fix Enablement, and Field Service Coordination; Service Engineering Effectiveness / Technical Disposition Speed, Repair Scheme / Repair Instruction Support, Service Documentation Quality, Field Issue Resolution Support, and AOG / Urgent Service Engineering Support; Inventory and Spare Parts Optimization / Spare Parts Availability and Stockout Reduction; and Customer Support Effectiveness / Response Time Improvement, Escalation Reduction, and Case Visibility. KPI compatibility tags should stay operational, such as AOG Duration, AOG Engineering Response Time, Return-to-Service Time, Aircraft Turnaround Time, Maintenance Cycle Time, Service Readiness Rate, Field Issue Resolution Time, Technical Disposition Turnaround Time, Repair Instruction Turnaround Time, Service Documentation Accuracy, Spare Parts Availability, Service Parts Fill Rate, Average Response Time, Escalation Rate, and Case Aging.

Rules-first value suggestions now also include stronger supply chain, inventory, supplier performance, shortage recovery, and spare-parts coverage for rough contributor phrases about supplier delay, supplier quality, shortages, material constraints, late PO / purchase order follow-up, inventory, spare parts, stockouts, safety stock, kitting, warehouse, receiving, dock-to-stock, expediting, buyers, lead time, demand signals, allocation, and part availability. Suggested wording should translate those inputs into executive-readable value such as supplier shortage risk surfaced before line impact, reduced schedule risk from material constraints, faster shortage recovery from supplier commitment gaps, better inventory confidence, improved replenishment planning, stronger spare-parts availability, and more reliable production readiness. These rules should prefer existing taxonomy mappings: Supply Chain Performance / Supplier Visibility, Lead Time Improvement, Vendor Coordination, and Supply Chain Resilience; Inventory and Spare Parts Optimization / Spare Parts Availability, Stockout Reduction, Inventory Visibility, and Forecasting and Replenishment; and Manufacturing Operations Execution / Material Readiness for Production. The managed Value Library also exposes `Faster shortage recovery from supplier commitment gaps` as a Supplier Visibility seed pattern with purchase order, ASN, Supplier Portal, and supplier commitment search aliases so contributors can start from the same reusable supply-risk story. KPI compatibility tags should stay operational, such as Supplier On-Time Delivery, Supplier Lead Time, Supplier Slip Warning Days, ASN Accuracy, Shortage Advance Warning Days, Past-Due PO Lines, PO Confirmation Cycle Time, Expedite Rate, Material Readiness Rate, Material Availability at Start of Work, Inventory Accuracy, Inventory Turns, Stockout Rate, Spare Parts Availability, and Service Parts Fill Rate.

Finance-adjacent spares-availability suggestions must stay operational first and financial second. When rough contributor language combines spare-parts availability, service-parts fill, stockout, support inventory, or inventory/spares terms with forecast savings, carrying cost, capital release, working capital, finance review, or similar financial-impact language, keep the title and KPI / Metric context aligned to Spare Parts Availability / Service Parts Fill Rate style operational measures, and add a short caveat that financial impact stays forecast until Finance validates actual release or savings. Do not convert spares readiness into realized savings, ROI, additive benefits, or owned finance baselines.

Suggestion quality guardrails should prevent low-value implementation-output phrases from becoming primary value titles. Rough inputs such as implemented dashboard, completed integration, migrated database, built API, created report, or added screen should route into business-value draft families such as specific business consequence in the operating area, improved coordination through more reliable operational data, reduced delay caused by the constraint, or faster response to the issue type. Low-confidence suggestions should still be useful editable drafts, never raw milestone echoes, and rationale text should explain the source language in contributor-friendly terms such as suggested from shortage language, production blocker language, service response language, operational data language, or visibility language.

Current rules should translate rough technical artifacts into short manufacturing value headlines before they reach the default drawer. Completion dashboards, workflow routing, inspection holds, and document-gap trackers should become language like `Reduced delay caused by open completion blockers`. Certification, conformity, quality-record-package, FAA, AS9100, and airworthiness release artifacts should become `Certification readiness surfaced before release risk`. Supplier integrations and ASN feeds should become `Supplier shortage risk surfaced before line impact`. Engineering queues should become `Faster engineering response to production issues`. AOG, MRO, warranty, and operator-support artifacts should become return-to-service or technical-response language. Inventory reports, warehouse migrations, spares screens, and stockout dashboards should become inventory-confidence or spare-parts-availability language, with working-capital / blocked-inventory language framed as review focus rather than validated financial release. MRB, BFE, nonconformance, inspection, and quality dashboards should become quality-blocker, disposition, BFE-readiness, or release-readiness language. Machine, OEE, downtime, predictive-maintenance, and capacity screens should become machine-capacity and downtime-risk language. Explanations should include a concise `Why it matters` phrase so contributors understand the business consequence behind the deterministic suggestion. These suggestions remain deterministic editable drafts; category, subtype, KPI compatibility tags must stay aligned to the existing taxonomy and must not create ROI, KPI deltas, direct causation, or enterprise baseline ownership.

The managed Value Library also exposes `Machine capacity risk surfaced before downtime impact` as a Manufacturing Performance / Downtime Reduction seed pattern. It is searchable through machine capacity, OEE, Machine Telemetry, CMMS, maintenance work orders, MTBF, MTTR, critical-machine, and asset-health terms, and should suggest OEE, Unplanned Downtime, Critical Machine Connectivity, Predictive Maintenance Alert Effectiveness, and MTTR as source-owned KPI / Metric context. This remains a factory-machine readiness story only; it must not imply OutcomeLine owns OEE baselines, downtime reduction, maintenance effectiveness, direct causation, or financial realization.

## Aircraft Release Readiness Lens Mapping

The Initiative Catalog Aircraft Release Readiness lens is a client-side, rules-first grouping over existing fields. It should not add schema fields, seed-only claims, or fake aircraft release KPIs.

The current rules look for evidence-safe release-readiness contribution signals around:

- shortages and supplier/material blockers
- MRB aging and disposition
- engineering holds, PLM release dependencies, routing clarification, and work-instruction aging
- inspection closeout and closeout-record completeness
- supplier commitments, ASN accuracy, past-due purchase order lines, and supplier-slip warnings
- AOG readiness, return-to-service support, repair instructions, and technical disposition
- material readiness before work/release, kit readiness, inventory accuracy, and parts staged
- production completion blockers, blocked WIP, late-stage high-risk blockers, and finished-to-released cycle time
- quality closure, nonconformance, rework, FPY, and quality escape language
- explicit aircraft release, release blocker, ready-to-ship, or readiness-to-ship wording

Mapping should prefer exact taxonomy, outcome/indicator, evidence, source-system, category/subtype, and specific manufacturing-language matches. Avoid broad words that create false positives, such as generic "release" in working-capital language or generic "configuration" without an engineering-release context.

Display language must say `supports`, `contributes to`, `reduces blocker risk`, or `improves readiness`. Evidence posture must remain separate: validated, forecast, needs validation, and evidence needed are not interchangeable.

## Supply Chain / Material Readiness Lens Mapping

The Initiative Catalog Supply Chain / Material Readiness lens is a client-side, rules-first grouping over existing fields. It should not add schema fields, seed-only claims, BI-style totals, fake ROI, or owned inventory/working-capital KPI baselines.

The current rules look for evidence-safe material and supplier-risk contribution signals around:

- kit readiness, kitting, material availability at start of work, parts staged, and point-of-use material
- shortage visibility, shortage aging, constrained parts, stockout risk, missing parts, and material constraints
- shortage advance warning, early warning, warning days, risk signals, and earlier identification before impact
- supplier commitment confidence, PO confirmation, ASN accuracy, past-due PO lines, supplier promises, and recovery dates
- supplier constraint visibility, supplier delay/slip signals, constrained supplier status, and recovery logs
- inventory exposure, buffer days, aged inventory, inventory accuracy, carrying cost, inventory movement, and GI/GR discrepancy
- working-capital exposure and finance-review language, kept forecast/finance-review labeled unless Finance validation evidence exists
- MRB aging, disposition cycle time, age buckets, aged MRB, and MRB inventory exposure
- BFE / material release readiness, receipt readiness, missing-document flags, late BFE, and BFE status visibility
- spares readiness, service-parts fill, service-parts stockout, MRO/AOG material, replenishment, and support inventory

Mapping should prefer exact taxonomy, outcome/indicator, evidence, category/subtype, and specific manufacturing-language matches. Source-system names such as `Supplier Portal`, `ERP`, `MRB System`, `Inventory/Spares System`, or `Finance Validation` can support a match, but source-system text alone is intentionally too weak to make an initiative relevant.

Display language should use `improves`, `supports`, `contributes to`, `exposure visibility`, `forecast contribution`, and `needs validation`. Working-capital and inventory exposure should show `Finance review pending` or forecast language unless Finance validation evidence and a validated/realized claim are present.

## Manufacturing Engineering / Digital Thread Lens Mapping

The Initiative Catalog Manufacturing Engineering / Digital Thread lens is a client-side, rules-first grouping over existing fields. It should not add schema fields, seed-only claims, generic system-migration status, or technical-delivery labels that do not explain operational value.

The current rules look for evidence-safe manufacturing-engineering contribution signals around:

- engineering response time, shop-floor engineering SLA, production issue intake, response aging, and engineering support queues
- routing quality, routing clarification loops, routing ambiguity, production routing, and process-definition reliability
- work-instruction readiness, instruction aging, outdated instructions, digital work instructions, and operator instruction packages
- PLM-to-MES readiness, digital thread flow, PLM release to MES readiness, engineering-to-shop-floor handoffs, and shop-floor adoption
- repair instruction availability, approved repair guidance, repair schemes, service documentation, and return-to-service instruction readiness
- technical or MRB disposition cycle time, disposition queues, reusable disposition patterns, and NCR disposition history
- dependency risk, engineering dependencies, blocker owner routing, release dependencies, configuration dependencies, and dependency checklists
- engineering release holds, release gates, PLM/configuration release, work release, production release, and release-hold risk
- engineering change readiness, change aging, change incorporation, change control, configuration change, and manufacturing-impacting changes
- production support response, shop-floor support, line/station support, support queues, and production blocker response

Mapping should prefer exact taxonomy, outcome/indicator, evidence, category/subtype, and specific manufacturing-language matches. Source systems such as `PLM`, `MES`, `QMS`, `MRB System`, `AOG Support Desk`, `Maintenance Work Order System`, or `Manual Review` can support a match, but source-system text alone is intentionally too weak to make an initiative relevant.

Display language should translate technical/digital-thread work into operational value language such as `Improves engineering response`, `Improves instruction readiness`, `Reduces routing dependency risk`, `Supports PLM-to-MES readiness`, and `Improves repair instruction availability`. Evidence posture must remain separate: validated, forecast, needs validation, and evidence needed are not interchangeable. Dependency-risk cues should appear when release/dependency language is present or the evidence posture is weak.

## Manufacturing Value Chain Lens Mapping

The Manufacturing Value Chain Lens is a deterministic client-side grouping over existing Incremental Value Items. It is not a new source-of-truth data model and does not replace Program -> Initiative -> Incremental Value Item ownership.

The lens buckets value into:

- Plan: schedule, planning, roadmap, capacity, cadence, prioritization, and commitment language.
- Source: supplier, material readiness, shortages, PO/ASN, kit readiness, inventory availability, receiving, stockout, replenishment, and supply-chain language.
- Build: production, shop-floor, WIP, throughput, routing, work instructions, engineering response, digital thread, PLM/MES, tooling, machine, OEE, and downtime language.
- Quality: quality, MRB, BFE, nonconformance, inspection, FPY, rework, scrap, defects, escapes, disposition, and audit finding language.
- Deliver: delivery, aircraft release, ready-to-ship, shipment, dispatch, final acceptance, completion readiness, documentation closeout, and delivery commitment language.
- Support: AOG, MRO, field/product/customer support, warranty, return-to-service, repair instructions, technical disposition, spares, fleet readiness, and operator support language.
- Finance / Working Capital: working capital, capital release, finance validation, inventory carrying cost, cost avoidance, buffer/excess inventory, and dollars language.

Mapping should prefer category, subtype, KPI / operational measure names, value title, outcome statement, evidence summary, and contribution-claim language. Evidence source-system text may support classification, but the lens must not imply OutcomeLine owns enterprise KPI baselines or financial realization. Readiness mix must stay trust-safe: Ready, Needs evidence, and Forecast.

## Purpose of This Document

This document defines:

1. the MVP design for the business value suggestion engine
2. the initial taxonomy structure for reusable value categories, subtypes, and templates
3. the rules for translating technical delivery language into business-facing value language
4. the seed pack that makes the product useful out of the box

This is one of the most important differentiators of the application.

The product should not only let users record value.
It should help them **discover and phrase value in business language**.

---

# 1. Suggestion Engine Goals

The suggestion engine should help users move from:

- technical delivery language
- implementation language
- vague milestone language
- tool-centric descriptions

to:

- business-friendly outcomes
- executive-readable statements
- reusable value categories
- likely KPI mappings
- reasonable impact suggestions

## Core User Problem

Many users describe work like this:

- implemented dashboard
- migrated database
- integrated ERP feed
- automated workflow
- deployed new system
- upgraded infrastructure
- improved reporting
- consolidated applications

That language is too technical and too weak for executive value communication.

The engine should help convert that into phrasing like:

- clearer line of sight into operational bottlenecks
- reduced manual effort required for planning
- shortened time to identify and respond to service issues
- improved spare parts coordination for support teams
- enabled faster decision-making using more timely data

---

# 2. MVP Suggestion Engine Scope

The MVP engine should provide:

## Inputs

- initiative title
- initiative description
- technical input summary
- business area
- target users / beneficiary
- optional selected category or subcategory

## Outputs

- 3–5 ranked suggested business value titles
- 3–5 ranked suggested outcome statements
- likely value category
- likely value subtype
- suggested KPI mappings
- optional impact hint
- optional quantification type hint

## MVP Constraints

The engine does not need to be perfect.
It should be:

- fast
- explainable
- useful
- editable by the user
- safe to ignore

The user remains in control.

---

# 3. Recommended MVP Engine Approach

## Recommendation

Use a **hybrid rules-first suggestion engine** for MVP.

That means:

1. keyword and phrase detection
2. business area awareness
3. template matching
4. beneficiary-aware phrasing
5. lightweight scoring/ranking
6. optional LLM plug-in later

## Why

This approach is:

- faster to build
- easier to test
- more predictable for enterprise use
- cheaper than full AI from day one
- good enough to create strong initial suggestions

---

# 4. Suggestion Engine Pipeline

# Step 1 — Normalize Input

Take raw user text and normalize it.

## Actions

- lowercase
- trim whitespace
- remove obvious filler wording
- detect common delivery verbs
- extract nouns, process terms, tool terms, user groups, and operational domains

## Example

Input:
“Implemented supplier feed integration and dashboard for field service planners to track shortages”

Normalized signals:

- action: implemented, integration, dashboard
- domain: supplier, shortages, field service, planners
- likely areas: supply chain, visibility, planning, customer support/MRO

---

# Step 2 — Detect Delivery Pattern

Classify what kind of technical work is being described.

## Common Delivery Patterns

- automation
- integration
- reporting/dashboard
- visibility/monitoring
- workflow redesign
- data consolidation
- predictive capability
- system modernization
- self-service enablement
- standardization
- inventory/parts optimization
- field support enablement
- quality/compliance improvement

## Why

The delivery pattern helps choose the correct business translation.

Example:

- “dashboard” usually maps to visibility, decision speed, monitoring, traceability
- “automation” usually maps to manual effort reduction, cycle time reduction, consistency
- “integration” usually maps to coordination, handoff reduction, data timeliness, visibility

---

# Step 3 — Detect Business Context

Use business area and key nouns to establish context.

## Example Context Buckets

- manufacturing operations
- supply chain
- inventory / spare parts
- MRO / aircraft support
- field service
- customer support
- enterprise planning
- compliance / quality

## Why

The same technical change means different business value depending on context.

Example:
“new visibility dashboard”

- in manufacturing: better line performance visibility
- in supply chain: earlier awareness of shortages or supplier delays
- in customer support: faster identification of blocker trends or ticket bottlenecks

---

# Step 4 — Match Candidate Templates

Search the value taxonomy for templates matching:

- business area
- delivery pattern
- beneficiary
- keywords
- KPI affinity

The engine should generate a candidate set of likely templates and score each one.

---

# Step 5 — Generate Suggested Phrasing

Using the matched templates, generate:

- short value titles
- executive-friendly outcome statements
- likely KPI suggestions
- default quantification hint
- impact suggestion hint

The engine should produce phrasing that is:

- concise
- business-facing
- clear
- non-technical
- believable

---

# Step 6 — Rank Suggestions

Rank outputs using weighted scoring.

## Recommended MVP Ranking Inputs

- keyword match strength
- business area match
- beneficiary match
- template confidence
- KPI alignment score
- phrase quality score
- duplicate suppression

Return top 3–5.

---

# 5. Suggestion Engine Output Rules

# 5.1 Title Rules

Suggested titles should be:

- short
- executive-readable
- action/outcome oriented
- not tool-centric
- not jargon heavy

## Good Examples

- Improved visibility into part shortages
- Reduced time spent chasing status updates
- Faster identification of support blockers
- Improved supplier delay awareness
- Better coordination of field service needs

## Avoid

- Dashboard implementation complete
- ERP feed integrated
- Data platform modernization
- Workflow solution deployed

---

# 5.2 Outcome Statement Rules

Outcome statements should:

- describe what got better
- mention who benefits when useful
- avoid deep technical terminology
- remain plausible even when exact metrics are unknown

## Formula

`[Beneficiary] can now [do something better/faster/more consistently], resulting in [business improvement].`

## Example

“MRO planners can now identify material shortages earlier, reducing reactive coordination and helping prevent service delays.”

---

# 5.3 Legacy KPI Compatibility Suggestion Rules

> **Legacy MVP Framing**
> KPI suggestions are compatibility metadata for older fields and seed examples. Preferred current vocabulary is BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, EvidenceSignal, BenefitStory, and Briefing Readiness where the UI is reviewing missing executive value links.

The engine should only suggest KPIs when the mapping is reasonable.

## Example

If input contains:

- turnaround, service delay, AOG -> suggest Aircraft Turnaround Time
- shortage, stock, part availability -> suggest Stockout Rate, Spare Parts Availability, Inventory Turns
- supplier delay, vendor feed -> suggest Supplier On-Time Delivery
- first-time fix, diagnostic support -> suggest First-Time Fix Rate

---

# 5.4 Quantification Hint Rules

Suggested quantification type should be based on the nature of the claim.

## Examples

- qualitative: clearer operating context, better coordination, reduced friction
- directional: fewer delays, faster triage, improved responsiveness
- estimated_numeric: reduced manual effort by estimated hours
- measured_numeric: actual lead time reduction, actual stockout reduction

---

# 5.5 Needle Mover Hint Rules

The engine may suggest a default Needle Mover Score, but the user should confirm it.

## Suggested Heuristics

0.0-2.4 = local team convenience only
2.5-4.9 = small localized improvement
5.0-6.9 = meaningful operational improvement
7.0-8.9 = cross-team or customer-facing improvement
9.0-10.0 = strategic, enterprise-wide, or mission-critical needle mover

---

# 6. Translation Rules Library

These rules are the heart of the engine.

# 6.1 Translate Technical Verb to Business Meaning

## Technical-to-Business Translation Patterns

### Implemented / deployed / built

Potential business framing:

- enabled
- improved
- accelerated
- reduced effort
- increased visibility
- strengthened control

### Integrated / connected / consolidated

Potential business framing:

- improved coordination
- reduced handoff friction
- improved data timeliness
- reduced manual reconciliation
- improved end-to-end visibility

### Automated

Potential business framing:

- reduced manual effort
- shortened cycle time
- improved consistency
- reduced rework
- improved throughput

### Dashboard / reporting / monitoring

Potential business framing:

- clearer operating context
- faster issue detection
- improved decision speed
- reduced time spent gathering status
- better operational awareness

### Predictive / AI / analytics

Potential business framing:

- earlier identification of issues
- better prioritization
- reduced unplanned disruption
- improved planning confidence
- more proactive intervention

### Standardized / harmonized

Potential business framing:

- improved consistency
- reduced variation
- easier governance
- improved comparability
- lower operational risk

---

# 7. Suggestion Engine Components

# 7.1 Input Interpreter

Responsibilities:

- normalize text
- extract signals
- identify domain terms
- detect delivery patterns

# 7.2 Taxonomy Matcher

Responsibilities:

- search categories, subtypes, templates
- compute candidate scores
- return best-fit matches

# 7.3 Phrase Generator

Responsibilities:

- generate short titles
- generate outcome statements
- adjust phrasing by beneficiary and business area

# 7.4 KPI Mapper

Responsibilities:

- infer likely KPI relationships
- return ranked KPI matches

# 7.5 Suggestion Ranker

Responsibilities:

- deduplicate
- score relevance
- choose top results

# 7.6 Admin Tuning Layer

> **Legacy MVP Framing**
> This describes future tuning capability. Current implemented tuning lives in managed-library taxonomy/template workflows and code-backed governance rules, not a broad admin console.

Responsibilities:

- maintain keywords
- tune rules
- enable/disable templates
- adjust synonyms and mappings

---

# 8. Suggestion Engine Data Objects

## SuggestionRule

Represents a pattern-based rule used for inference.

Fields:

- id
- rule_key
- name
- business_area_scope
- trigger_keywords
- excluded_keywords
- delivery_pattern
- suggested_category_id
- suggested_subtype_id
- suggested_title_pattern
- suggested_outcome_pattern
- default_kpi_ids
- default_quantification_type
- default_impact_hint
- priority
- is_active

## SuggestionSynonym

Represents alternate words that should map to common intent.

Fields:

- id
- term
- normalized_term
- semantic_group
- business_area_scope
- is_active

## SuggestionResult

Temporary response object:

- suggestedTitle
- suggestedOutcomeStatement
- category
- subtype
- suggestedKPIs
- suggestedQuantificationType
- suggestedImpactHint
- confidence
- explanation

---

# 9. Optional LLM Extension Path

Not required for MVP, but the architecture should support it.

## Future Design

After the rules engine produces candidate templates, an optional LLM provider can:

- refine wording
- generate more natural executive phrasing
- tailor tone by audience
- summarize in a more polished way

## Safe Pattern

Use LLM only to enhance phrasing after structured template selection.
Do not rely on freeform LLM generation alone for core taxonomy mapping.

---

# 10. Value Taxonomy Design Principles

The taxonomy pack should be:

- broad enough to be useful immediately
- structured enough to roll up cleanly
- editable by admins later
- specific enough for aerospace manufacturing and MRO MVP

Each template should be:

- reusable
- easy to understand
- adaptable
- business-facing
- not dependent on exact numeric proof

---

# 11. Taxonomy Structure

## Level 1 — Value Category

Broad value domain used for roll-up reporting.

## Level 2 — Value Subtype

Specific value pattern inside a category.

## Level 3 — Value Template

Reusable business value phrasing and metadata.

---

# 12. Initial Value Categories

1. Operational Efficiency
2. Time Savings and Cycle Time
3. Supply Chain Performance
4. Inventory and Spare Parts Optimization
5. Manufacturing Performance
6. Field Service and MRO Support
7. Customer Support Effectiveness
8. Visibility and Traceability
9. Decision Support and Planning
10. Cost Optimization
11. Risk Reduction and Resilience
12. Quality and Compliance
13. Workforce Productivity and Experience
14. Standardization and Process Consistency
15. Data Quality and Information Reliability

---

# 13. Value-Template Taxonomy Pack

Below is the recommended MVP seed pack.

---

# Category 1 — Operational Efficiency

## Subtype 1.1 Manual Effort Reduction

Templates:

- Reduced manual coordination effort
- Reduced time spent chasing updates
- Reduced duplicate administrative work
- Reduced manual status reconciliation
- Reduced effort required to compile operational information

## Subtype 1.2 Workflow Friction Reduction

Templates:

- Reduced handoff friction between teams
- Improved flow across operational steps
- Reduced bottlenecks in routine work
- Simplified operational workflow execution
- Reduced unnecessary process steps

## Subtype 1.3 Faster Operational Response

Templates:

- Faster response to operational issues
- Reduced delay in issue triage
- Improved response coordination across teams
- Faster escalation handling
- Improved speed of operational follow-through

---

# Category 2 — Time Savings and Cycle Time

## Subtype 2.1 Turnaround Time Reduction

Templates:

- Reduced aircraft turnaround delays
- Reduced maintenance cycle delays
- Shortened time to complete support actions
- Improved speed of service fulfillment
- Reduced time to close operational blockers

## Subtype 2.2 Planning Cycle Improvement

Templates:

- Reduced planning cycle time
- Faster identification of material gaps
- Faster readiness assessment for scheduled work
- Reduced lead time for planning decisions
- Improved speed of schedule adjustment

## Subtype 2.3 Faster Issue Identification

Templates:

- Faster identification of shortages
- Faster detection of service blockers
- Faster recognition of supplier delays
- Faster visibility into work-in-progress issues
- Faster identification of at-risk commitments

---

# Category 3 — Supply Chain Performance

## Subtype 3.1 Supplier Visibility

Templates:

- Supplier shortage risk surfaced before line impact
- Improved awareness of supplier performance risk
- Earlier identification of inbound material issues
- Better visibility into vendor commitments
- Reduced uncertainty around supplier status

## Subtype 3.2 Lead Time Improvement

Templates:

- Reduced supplier lead-time delays
- Improved predictability of inbound supply timing
- Reduced disruption from long-lead parts
- Faster response to supply timing changes
- Improved lead-time management for critical materials

## Subtype 3.3 Vendor Coordination

Templates:

- Improved vendor coordination for urgent needs
- Reduced lag in supplier communication
- Improved responsiveness from critical suppliers
- Better coordination around service-driven part demand
- Reduced friction in vendor follow-up

## Subtype 3.4 Supply Chain Resilience

Templates:

- Improved ability to respond to supply disruptions
- Reduced operational exposure to supplier issues
- Improved contingency visibility for constrained parts
- Better prioritization during supply shortages
- Stronger resilience for critical materials planning

---

# Category 4 — Inventory and Spare Parts Optimization

## Subtype 4.1 Spare Parts Availability

Templates:

- Improved availability of critical spare parts
- Earlier identification of parts shortages
- Reduced risk of delay due to missing parts
- Better readiness of high-priority support inventory
- Improved supportability through better parts visibility

## Subtype 4.2 Stockout Reduction

Templates:

- Reduced stockout risk for critical parts
- Improved monitoring of low-stock conditions
- Better prevention of service-impacting shortages
- Reduced emergency sourcing pressure
- Improved inventory coverage for high-value items

## Subtype 4.3 Inventory Visibility

Templates:

- Improved visibility into parts location and status
- Better visibility into inventory movement
- Reduced time spent locating critical materials
- Improved traceability of spare parts across sites
- More reliable understanding of on-hand inventory

## Subtype 4.4 Forecasting and Replenishment

Templates:

- Improved replenishment planning accuracy
- Better anticipation of spare parts demand
- Improved inventory planning for service needs
- Reduced reactive replenishment activity
- Stronger alignment between usage patterns and stock levels

---

# Category 5 — Manufacturing Performance

## Subtype 5.1 Throughput Improvement

Templates:

- Improved production throughput visibility
- Reduced operational delay on the shop floor
- Improved flow through critical manufacturing steps
- Reduced disruption caused by missing materials
- Better prioritization of production constraints

## Subtype 5.2 Downtime Reduction

Templates:

- Reduced operational downtime risk
- Faster identification of equipment issues
- Improved readiness for maintenance intervention
- Better visibility into recurring production interruptions
- Improved ability to act before disruption worsens

## Subtype 5.3 Work-in-Progress Visibility

Templates:

- Improved visibility into work-in-progress status
- Better awareness of stalled or delayed work
- Reduced uncertainty in manufacturing progress tracking
- Improved traceability of work across production stages
- Faster identification of production bottlenecks

## Subtype 5.4 Yield and Quality Support

Templates:

- Improved visibility into recurring quality issues
- Better ability to identify defect patterns
- Reduced rework risk through earlier issue detection
- Improved quality response coordination
- Stronger support for process quality improvement

---

# Category 6 — Field Service and MRO Support

## Subtype 6.1 Aircraft-on-Ground Response Support

Templates:

- Improved response readiness for aircraft-on-ground cases
- Faster identification of support constraints for urgent repairs
- Better coordination of parts and service actions during AOG events
- Reduced delay risk for urgent maintenance support
- Improved visibility into blockers affecting return-to-service

## Subtype 6.2 First-Time Fix Enablement

Templates:

- Improved support for first-time fix success
- Better access to required service information
- Reduced rework caused by incomplete support readiness
- Improved coordination of materials and information for field work
- Better preparation for successful service execution

## Subtype 6.3 Maintenance Turnaround Support

Templates:

- Improved maintenance turnaround coordination
- Reduced delay caused by missing readiness information
- Better visibility into maintenance blockers
- Improved prioritization of urgent support needs
- Faster recovery from service interruptions

## Subtype 6.4 Field Service Coordination

Templates:

- Improved coordination between field teams and support functions
- Reduced time spent resolving service handoff issues
- Better visibility into service request status
- Improved readiness for remote or distributed support needs
- Reduced friction across service support workflows

---

# Category 7 — Customer Support Effectiveness

## Subtype 7.1 Escalation Reduction

Templates:

- Reduced avoidable service escalations
- Improved handling of support issues before escalation
- Better visibility into recurring escalation drivers
- Faster response to customer-impacting blockers
- Reduced uncertainty during support case resolution

## Subtype 7.2 Response Time Improvement

Templates:

- Improved support responsiveness
- Reduced waiting time for support action
- Faster triage of incoming support issues
- Reduced lag in addressing customer-impacting problems
- Better prioritization of urgent support cases

## Subtype 7.3 Case Visibility

Templates:

- Improved visibility into support case blockers
- Better awareness of case aging and stalled issues
- Reduced time spent gathering support status
- Improved clarity into support workflow progress
- Better coordination around open support issues

## Subtype 7.4 Service Experience Improvement

Templates:

- Improved customer confidence in support responsiveness
- More consistent support experience
- Better transparency into service progress
- Improved communication around issue resolution
- Reduced friction in customer-facing support processes

---

# Category 8 — Visibility and Traceability

## Subtype 8.1 End-to-End Visibility

Templates:

- Improved end-to-end operational visibility
- Better line of sight across process stages
- Reduced blind spots in cross-functional workflows
- Better visibility into status across teams
- Improved ability to spot issues before they escalate

## Subtype 8.2 Asset / Material Traceability

Templates:

- Improved traceability of critical assets and materials
- Better ability to locate high-value items
- Improved chain-of-custody visibility
- Reduced uncertainty around item location and state
- Stronger tracking across operational handoffs

## Subtype 8.3 Status Transparency

Templates:

- Improved transparency into work status
- Reduced time spent requesting updates
- Better visibility into delays and blockers
- Improved confidence in current-state information
- Stronger operational awareness for leadership and teams

---

# Category 9 — Decision Support and Planning

## Subtype 9.1 Faster Decision-Making

Templates:

- Improved speed of operational decision-making
- Reduced time needed to gather decision inputs
- Better visibility for prioritization decisions
- Faster recognition of emerging issues
- Improved confidence in day-to-day decisions

## Subtype 9.2 Planning Accuracy

Templates:

- Improved planning accuracy
- Better alignment between demand and readiness
- Reduced risk of planning based on stale information
- Improved forecast-driven coordination
- Better prioritization using more reliable inputs

## Subtype 9.3 Scenario Awareness

Templates:

- Improved awareness of alternative response options
- Better understanding of likely operational impacts
- Improved readiness for changing demand conditions
- Stronger ability to anticipate downstream effects
- Better support for proactive planning

---

# Category 10 — Cost Optimization

## Subtype 10.1 Avoided Operational Waste

Templates:

- Reduced waste from reactive work
- Reduced effort lost to rework and re-coordination
- Lower operational drag from missing information
- Better use of existing labor capacity
- Reduced unnecessary expediting activity

## Subtype 10.2 Inventory Cost Optimization

Templates:

- Improved balance between availability and carrying cost
- Reduced excess inventory risk
- Better targeting of stock where it matters most
- Lower emergency procurement pressure
- Better support for cost-aware replenishment decisions

## Subtype 10.3 Service Cost Avoidance

Templates:

- Reduced cost exposure from service delays
- Lower disruption cost from avoidable blockers
- Better support for timely service execution
- Reduced unnecessary repeat effort in support delivery
- Improved cost control through earlier issue detection

---

# Category 11 — Risk Reduction and Resilience

## Subtype 11.1 Operational Risk Reduction

Templates:

- Reduced risk of operational disruption
- Improved awareness of emerging operational risks
- Reduced exposure to preventable delays
- Stronger control over critical dependencies
- Improved resilience in high-priority workflows

## Subtype 11.2 Supply Risk Reduction

Templates:

- Reduced risk from supplier instability
- Improved early warning of supply issues
- Better prioritization of constrained materials
- Stronger response to part availability risk
- Improved resilience for critical support inventory

## Subtype 11.3 Service Continuity

Templates:

- Improved continuity of customer and service support
- Reduced risk of prolonged support interruption
- Better ability to maintain service performance under strain
- Improved response readiness during disruption
- Stronger support continuity for urgent operational needs

---

# Category 12 — Quality and Compliance

## Subtype 12.1 Compliance Readiness

Templates:

- Improved compliance readiness
- Better access to traceable operational records
- Reduced effort required for audit support
- Improved confidence in process adherence
- Stronger visibility into required controls

## Subtype 12.2 Quality Visibility

Templates:

- Improved visibility into recurring quality issues
- Faster detection of nonconformance patterns
- Better support for corrective action prioritization
- Reduced delay in identifying quality-related blockers
- Improved coordination around quality response

## Subtype 12.3 Process Adherence

Templates:

- Improved consistency in process execution
- Reduced variation in operational practice
- Better support for standard work adherence
- Improved control over critical process steps
- Stronger governance of repeatable workflows

---

# Category 13 — Workforce Productivity and Experience

## Subtype 13.1 Productivity Improvement

Templates:

- Improved productivity for planners and coordinators
- Reduced administrative burden on operational teams
- More time available for higher-value work
- Reduced effort spent on low-value status gathering
- Better focus on exception handling and decision-making

## Subtype 13.2 Frustration Reduction

Templates:

- Reduced day-to-day operational frustration
- Improved ease of finding required information
- Reduced manual chasing across teams and systems
- Better support for smoother daily work
- More reliable access to critical operational data

## Subtype 13.3 Cross-Team Collaboration

Templates:

- Improved collaboration across operational teams
- Better shared understanding of status and blockers
- Reduced misalignment across planning and execution groups
- Improved coordination between support functions
- Better visibility for joint problem-solving

---

# Category 14 — Standardization and Process Consistency

## Subtype 14.1 Standard Work

Templates:

- Improved consistency in how work is performed
- Reduced reliance on informal workarounds
- Better support for repeatable operational execution
- Improved control over key workflow steps
- Reduced variation across teams or locations

## Subtype 14.2 Data Standardization

Templates:

- Improved consistency in operational data usage
- Reduced confusion caused by inconsistent definitions
- Better comparability across teams or systems
- Improved trust in shared operational metrics
- Stronger foundation for enterprise reporting

## Subtype 14.3 Governance Support

Templates:

- Improved governance of operational processes
- Better visibility into process adherence
- Improved control of required workflow checkpoints
- Reduced ambiguity in ownership and execution
- Stronger support for enterprise operating discipline

---

# Category 15 — Data Quality and Information Reliability

## Subtype 15.1 Timeliness of Information

Templates:

- Improved timeliness of operational information
- Reduced lag in status visibility
- Better access to current-state data
- Improved ability to act on more recent information
- Reduced decisions made on stale updates

## Subtype 15.2 Accuracy and Reliability

Templates:

- Improved reliability of operational data
- Reduced confusion caused by conflicting information
- Better confidence in status and planning inputs
- Improved trust in source data used for decisions
- Reduced effort spent validating information manually

## Subtype 15.3 Single Source of Truth

Templates:

- Improved access to a more unified operational view
- Reduced fragmentation across systems and reports
- Better alignment around current operational status
- Reduced time spent reconciling multiple sources
- Stronger foundation for shared decision-making

---

# 14. Legacy KPI Compatibility Mapping Pack

> **Legacy MVP Framing**
> This section was formerly "Suggested KPI Mapping Pack." Keep it as compatibility metadata for legacy KPI fields and seed examples; current governance should express roadmap influence through BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, EvidenceSignal, BenefitStory, and Briefing Readiness backstage support.

Below are starter compatibility mappings.

## Supply Chain / Inventory

- Supplier On-Time Delivery
- Supplier Lead Time
- Stockout Rate
- Inventory Turns
- Spare Parts Availability
- Expedite Rate
- Material Readiness Rate

## Manufacturing

- Throughput
- Downtime
- OEE
- Work-in-Progress Aging
- Rework Rate
- Schedule Adherence

## MRO / Field Service

- Aircraft Turnaround Time
- AOG Duration
- First-Time Fix Rate
- Maintenance Cycle Time
- Service Readiness Rate
- Return-to-Service Time

## Customer Support

- Average Response Time
- Escalation Rate
- Case Aging
- Resolution Time
- Customer Satisfaction / NPS
- First Contact Resolution

## Enterprise / Planning / Quality

- Forecast Accuracy
- Audit Preparation Time
- Nonconformance Closure Time
- Decision Cycle Time
- Data Accuracy Rate

---

# 15. Example Suggestion Engine Scenarios

# Scenario A

## Input

“Implemented parts status dashboard and supplier feed integration for MRO planners”

## Expected Suggestions

1. Supplier shortage risk surfaced before line impact
2. MRO planners can identify parts constraints earlier, reducing reactive coordination and support delays
3. Suggested category: Inventory and Spare Parts Optimization
4. Suggested subtype: Spare Parts Availability or Supplier Visibility
5. Suggested KPIs: Stockout Rate, Spare Parts Availability, Supplier On-Time Delivery

---

# Scenario B

## Input

“Automated routing and triage for support tickets”

## Expected Suggestions

1. Improved support responsiveness
2. Faster triage of incoming support issues, reducing delay in handling urgent cases
3. Suggested category: Customer Support Effectiveness
4. Suggested subtype: Response Time Improvement
5. Suggested KPIs: Average Response Time, Escalation Rate

---

# Scenario C

## Input

“Consolidated three manufacturing reports into one real-time operational view”

## Expected Suggestions

1. Improved visibility into manufacturing performance
2. Teams can identify production bottlenecks faster and spend less time reconciling conflicting reports
3. Suggested category: Visibility and Traceability
4. Suggested subtype: End-to-End Visibility or Single Source of Truth
5. Suggested KPIs: Throughput, Downtime, Work-in-Progress Aging

---

# 16. Admin Tuning Requirements

> **Legacy MVP Framing**
> This is future tuning guidance. Current implemented governance should stay in Briefing Readiness backstage support and Managed Value Library patterns, not a broad KPI/admin console.

Admins should eventually be able to:

- add new keywords
- tune synonyms
- add or disable templates
- adjust category mappings
- tune phrase patterns
- add business-area-specific rules
- review poor suggestion patterns

This should not be required in full for MVP, but the data model should allow it.

---

# 17. Recommended Build Sequence

## Phase 1

- seed taxonomy categories
- seed subtypes
- seed value templates
- seed KPI mappings

## Phase 2

- build rules-based matcher
- build keyword/synonym layer
- return ranked suggestion results

## Phase 3

- build explanation metadata
- build admin tuning surface
- tune based on user feedback

## Phase 4

- optional LLM phrasing refinement
- optional organization-specific tuning packs

---

# 18. Definition of Done for This Step

This step is complete when the coding team has:

1. a clear suggestion-engine architecture
2. a rules-first MVP inference model
3. translation rules from technical language to business language
4. a seeded value taxonomy structure
5. a usable starter pack of value templates
6. a KPI starter mapping pack
7. enough detail to implement the differentiating capability of the product

# Category 16 — Manufacturing Operations Execution

## Intent

Capture business value created directly on the shop floor through better production flow, labor coordination, asset readiness, execution control, and completion performance.

---

## Subtype 16.1 Production Flow Improvement

Templates:

- Improved production flow across critical work centers
- Reduced disruption to in-process manufacturing work
- Improved continuity of production execution
- Better flow through constrained manufacturing steps
- Reduced operational drag during production execution

## Subtype 16.2 Schedule Adherence

Templates:

- Improved adherence to the production schedule
- Reduced risk of missed production commitments
- Better visibility into schedule-impacting issues
- Improved ability to keep builds on plan
- Reduced schedule slippage during execution

## Subtype 16.3 Bottleneck Reduction

Templates:

- Faster identification of production bottlenecks
- Reduced constraint impact at critical operations
- Improved response to line or cell bottlenecks
- Better prioritization of bottleneck resolution
- Reduced throughput loss caused by constrained resources

## Subtype 16.4 Labor Productivity and Coordination

Templates:

- Improved labor productivity on the shop floor
- Reduced time lost to coordination friction
- Labor aligned to production priorities before queue growth
- Improved workforce effectiveness during execution
- Reduced wasted effort caused by poor operational visibility

## Subtype 16.5 Material Readiness for Production

Templates:

- Improved material readiness for scheduled production
- Reduced disruption caused by missing production materials
- Earlier visibility into material gaps affecting builds
- Better coordination of materials to the point of use
- Improved production continuity through better material readiness

## Subtype 16.6 Tooling and Asset Readiness

Templates:

- Improved readiness of production tooling and equipment
- Reduced delay caused by unavailable tooling
- Better visibility into asset constraints affecting production
- Improved coordination of critical manufacturing assets
- Reduced interruption caused by tooling or equipment readiness issues

## Subtype 16.7 Setup and Changeover Efficiency

Templates:

- Reduced setup and changeover disruption
- Improved speed of transitioning between production runs
- Reduced lost time during equipment or line changeovers
- Improved readiness for new production configurations
- Better coordination of setup-dependent operations

## Subtype 16.8 Work-in-Progress Control

Templates:

- Improved visibility into work-in-progress across production
- Better control of stalled or aging WIP
- Reduced uncertainty around build status
- Faster identification of blocked in-process work
- Improved prioritization of in-flight production work

## Subtype 16.9 Completion Rate and Output Reliability

Templates:

- Improved reliability of production completion performance
- Increased confidence in planned output delivery
- Reduced variability in completed production output
- Better alignment between planned and completed work
- Improved consistency of execution against production targets

---

# Category 17 — Production Completion and Delivery Readiness

## Intent

Capture value associated with getting product fully completed, inspected, documented, closed out, and ready for delivery, release, or downstream use.

---

## Subtype 17.1 Build Completion Readiness

Templates:

- Improved readiness to complete builds on schedule
- Reduced delay in final build completion
- Better visibility into open items preventing completion
- Faster closure of remaining completion blockers
- Improved confidence in build completion timing

## Subtype 17.2 Inspection and Acceptance Readiness

Templates:

- Improved readiness for inspection and acceptance activities
- Reduced delay caused by incomplete inspection preparation
- Better visibility into quality gates affecting completion
- Faster closure of inspection-related blockers
- Certification readiness surfaced before release risk

## Subtype 17.3 Documentation and Record Completion

Templates:

- Improved completeness of required production documentation
- Reduced delay caused by missing closeout records
- Faster preparation of completion-ready documentation
- Better control of records needed for product release
- Improved traceability at final completion

## Subtype 17.4 Release-to-Next-Step Readiness

Templates:

- Improved readiness to release completed work downstream
- Reduced delay moving completed work to the next stage
- Better visibility into completion-to-release blockers
- Faster transition from finished work to delivery or installation
- Improved continuity at the handoff from production completion

## Subtype 17.5 Nonconformance / Rework Closure

Templates:

- Faster closure of nonconformance items impacting completion
- Reduced completion delay caused by open rework actions
- Better visibility into unresolved quality blockers
- Improved prioritization of closure work needed for completion
- Reduced drag on completion caused by unresolved defects

## Subtype 17.6 Delivery Commitment Support

Templates:

- Improved support for on-time delivery commitments
- Reduced risk of missing delivery dates due to completion gaps
- Better visibility into late-stage completion risk
- Improved coordination to protect customer delivery timelines
- Stronger confidence in final completion and release timing

---

# Category 18 — Manufacturing Engineering Effectiveness

## Intent

Capture value created when manufacturing engineering improves producibility, process quality, work instructions, methods, tooling, routings, and responsiveness to production issues.

---

## Subtype 18.1 Process Definition and Routing Quality

Templates:

- Improved clarity and reliability of manufacturing process definitions
- Better alignment of routings to actual production needs
- Reduced execution friction caused by unclear process steps
- Improved confidence in how work should be performed
- Stronger production support through better process definition

## Subtype 18.2 Work Instruction Quality

Templates:

- Improved quality and usability of work instructions
- Reduced confusion at the point of execution
- Better support for consistent production execution
- Reduced variation caused by incomplete instruction clarity
- Improved readiness for operators to perform work correctly

## Subtype 18.3 Engineering Response to Production Issues

Templates:

- Faster manufacturing engineering response to shop-floor issues
- Reduced production delay while awaiting engineering support
- Engineering support prioritized by aircraft impact for execution blockers
- Better coordination between production and manufacturing engineering
- Reduced disruption caused by slow engineering resolution

## Subtype 18.4 Process Optimization

Templates:

- Improved efficiency of manufacturing methods
- Reduced waste in how production work is performed
- Improved manufacturability of production processes
- Better support for streamlined process execution
- Reduced operational burden through process refinement

## Subtype 18.5 Tooling, Fixture, and Method Readiness

Templates:

- Improved readiness of engineered tooling and fixtures
- Reduced delay caused by incomplete manufacturing methods support
- Production methods ready before inefficient execution spreads through engineered solutions
- Improved availability of production-ready methods and tools
- Reduced disruption caused by late engineering readiness

## Subtype 18.6 Change Incorporation and Engineering Release

Templates:

- Faster incorporation of manufacturing engineering changes
- Reduced lag between engineering updates and shop-floor use
- Improved control of manufacturing-impacting changes
- Better visibility into pending engineering changes affecting execution
- Reduced confusion caused by delayed or inconsistent engineering release

## Subtype 18.7 Yield and Rework Improvement Support

Templates:

- Improved manufacturing engineering support for yield improvement
- Better identification of process-driven rework causes
- Reduced recurring process inefficiencies affecting quality
- Improved engineering prioritization of repeat execution issues
- Stronger support for first-pass success in production

## Subtype 18.8 Standardization Across Production

Templates:

- Improved consistency of manufacturing methods across work centers
- Reduced variation in production execution approaches
- Better support for standard process adoption
- Improved comparability across lines, cells, or sites
- Stronger operational discipline through manufacturing engineering standards

---

# Category 19 — Service Engineering Effectiveness

## Intent

Capture value created when service engineering improves field supportability, repair guidance, technical disposition speed, service documentation, and engineering support for maintenance and in-service issues.

---

## Subtype 19.1 Technical Disposition Speed

Templates:

- Faster engineering disposition of service issues
- Reduced delay while awaiting technical resolution guidance
- Improved turnaround of engineering support for field problems
- Better responsiveness to service-driven engineering needs
- Reduced service interruption caused by slow technical disposition

## Subtype 19.2 Repair Scheme / Repair Instruction Support

Templates:

- Improved availability of repair guidance for service events
- Faster readiness of approved repair instructions
- Reduced disruption caused by missing engineering repair support
- Better support for timely repair execution
- Improved service continuity through stronger repair engineering readiness

## Subtype 19.3 Service Documentation Quality

Templates:

- Improved clarity and usability of service documentation
- Reduced ambiguity in maintenance and repair guidance
- Better support for consistent service execution
- Improved confidence in field-facing engineering instructions
- Reduced service friction caused by incomplete documentation

## Subtype 19.4 Field Issue Resolution Support

Templates:

- Improved engineering support for field issue resolution
- Faster coordination between service teams and engineering
- Reduced delay in resolving complex technical service problems
- Better support for urgent maintenance decision-making
- Improved responsiveness to in-service technical events

## Subtype 19.5 Maintainability Improvement

Templates:

- Improved maintainability of supported products
- Reduced effort required to perform service actions
- Better engineering support for easier maintenance execution
- Improved serviceability through better design or repair guidance
- Reduced maintenance burden through engineering improvements

## Subtype 19.6 Reliability and Recurrence Reduction

Templates:

- Improved identification of recurring service issue patterns
- Better engineering response to repeat failure modes
- Reduced exposure to repeat service disruptions
- Improved prioritization of long-term corrective actions
- Stronger support for service reliability improvement

## Subtype 19.7 AOG / Urgent Service Engineering Support

Templates:

- Improved service engineering support for urgent aircraft return-to-service needs
- Faster technical support during aircraft-on-ground events
- Reduced engineering-related delay in urgent service cases
- Better coordination of engineering actions for high-priority service disruptions
- Improved readiness to support critical field recovery events

## Subtype 19.8 Parts Substitution / Alternate Supportability

Templates:

- Improved engineering support for approved alternates and substitutions
- Reduced delay when original parts are unavailable
- Better support for service continuity under material constraints
- Improved flexibility in resolving parts-driven service blockers
- Reduced support disruption through stronger alternate-path engineering support

---

# Legacy KPI Compatibility Mapping Pack Addendum

> **Legacy MVP Framing**
> This section was formerly "Added KPI Mapping Pack." Treat these names as operational-measure compatibility hints, not as owned KPI baselines or executive-ready deltas.

## Manufacturing Operations

- Schedule Adherence
- Throughput
- Completion Rate
- Work-in-Progress Aging
- Labor Productivity
- Setup / Changeover Time
- Tooling Availability
- Material Readiness Rate
- OEE
- Downtime
- Queue Time Between Operations

## Production Completion

- Build Completion On Time
- Final Acceptance Cycle Time
- Documentation Closeout Time
- Release-to-Ship / Release-to-Next-Step Time
- Open Nonconformance Aging
- Rework Closure Time
- Delivery Commitment Attainment

## Manufacturing Engineering

- Engineering Response Time to Production Issues
- Manufacturing Change Incorporation Time
- Work Instruction Accuracy / Usability
- Routing Accuracy
- Process Yield
- First Pass Yield
- Rework Rate
- Standard Work Adoption Rate

## Service Engineering

- Technical Disposition Turnaround Time
- Repair Instruction Turnaround Time
- AOG Engineering Response Time
- Repeat Failure Rate
- Field Issue Resolution Time
- Service Documentation Accuracy
- Maintainability Improvement Measures
- Return-to-Service Time

---

# Example Suggestion Scenarios to Add

## Scenario D

Input:
“Created digital work instructions and standardized routings for composite assembly”

Expected:

- Production execution variation reduced before repeat rework
- Reduced confusion and variation at the point of work
- Category: Manufacturing Engineering Effectiveness
- Subtype: Work Instruction Quality or Standardization Across Production
- KPIs: First Pass Yield, Rework Rate, Standard Work Adoption Rate

## Scenario E

Input:
“Implemented completion dashboard for open quality items, inspection holds, and document gaps”

Expected:

- Improved visibility into blockers preventing final build completion
- Faster closure of open items required for product completion and release
- Category: Production Completion and Delivery Readiness
- Subtype: Build Completion Readiness or Documentation and Record Completion
- KPIs: Build Completion On Time, Documentation Closeout Time, Rework Closure Time

## Scenario F

Input:
“Built workflow for fast service engineering disposition of urgent field repair issues”

Expected:

- Faster engineering support for urgent service events
- Reduced delay in resolving field-driven technical blockers
- Category: Service Engineering Effectiveness
- Subtype: Technical Disposition Speed or AOG / Urgent Service Engineering Support
- KPIs: Technical Disposition Turnaround Time, AOG Engineering Response Time, Return-to-Service Time

# Managed Catalog Metadata Addendum

The seeded taxonomy remains canonical, but the library UI now renders compact labels and outcome-specific browse titles:

- Long category and subtype names keep their canonical `name` fields.
- `shortName` / `displayName` provide compact navigation labels such as `Mfg. Engineering`, `Inventory & Spares`, `Completion Readiness`, and `Support Experience`.
- Template `shortTitle` / `displayTitle` should read as specific business outcomes in compact result rows, not generic metric names.

Template browse rows and preview panels should avoid vague chips such as `Directional`, `Operations`, or `Qualitative`. Use scan metadata that helps a business user decide quickly:

- Impact type: Time, Cost, Quality, Risk, Revenue, Compliance, Customer, Visibility, Throughput, Inventory
- Evidence type: Forecast, Realized, Estimated, Qualitative Proof
- Measure style: Quantified, Partially Quantified, Narrative
- KPI family: Cycle Time, Labor Hours, Downtime, Backlog, SLA, Rework, Inventory, Completion, On-Time Delivery

Suggested KPI seeds should cover common business measures including cycle time reduction, labor hours avoided, downtime hours avoided, rework rate, scrap rate, on-time delivery, backlog reduction, completion blocker count, SLA attainment, first-time-right rate, inventory turns, stockout incidents, expedite cost avoided, supplier delay days, engineering response time, mean time to repair, mean time between failures, customer wait time, escalation volume, and audit finding reduction.

## 2026-05-01 Addendum: Aerospace Operational KPI Taxonomy

The executive KPI taxonomy is now anchored on Operational Impact Measures across these families: Program Performance, Production Performance, Completion Readiness, Material & Inventory Performance, Labor / Facilities / Equipment Performance, Supplier Performance, Digital Thread Performance, Quality Performance, Operations Technology Performance, Connected Customer / Product Support Performance, and Data Aggregation & Visibility.

## 2026-05-01 Addendum: Outcome, Indicator, and Claim Taxonomy

The aerospace taxonomy now distinguishes:

- Business Outcome Metrics: lagging or strategic outcomes leadership already reviews in MES, ERP, PLM, QMS, finance, supplier, customer support, MRO, IoT, or BI systems.
- Leading Operational Indicators: nearer-term operational signals that value items can plausibly influence.
- Contribution Claims: mechanism-based links from roadmap work to outcomes through leading indicators.
- Evidence Signals: proof, estimates, adoption signals, control improvements, risk reduction signals, observed outcome signals, or realization review findings.

Attribution is mandatory and uses `direct`, `contributing`, `enabling`, `risk_reduction`, `correlated_signal`, or `unknown`. UI and reports must not imply direct causation unless attribution is `direct`.

Value Library mappings now resolve templates to likely outcomes, leading indicators, contribution types, attribution defaults, evidence patterns, and unit options. Examples include Material Readiness to Schedule Adherence and Aircraft Delivery Performance through Material Availability at Start and Shortage Advance Warning Days; Work Instruction Quality to First-Pass Yield through revision aging and routing clarification signals; AOG Response to AOG Downtime through engineering response time and repair instruction availability.

## 2026-05-01 Addendum: Taxonomy-Driven Contribution Suggestions

The suggestion helper `suggestOutcomeContributionFromValueItem` uses category, subtype, template, value text, and KPI names to propose:

- likely Business Outcome Metrics
- likely Leading Operational Indicators
- default contribution type
- default attribution strength
- suggested evidence types
- leadership interpretation and value hypothesis text

Specific mappings are required for Material Readiness, Build Completion Readiness, Engineering Response, AOG Engineering, Inventory Cost, Yield & Rework, and Supply Risk Reduction. The matcher favors exact taxonomy phrases over broad domain terms so, for example, Material Readiness selects material readiness outcomes before generic production-flow outcomes.

Seeded KPI definitions use real aerospace operations measures such as Schedule Adherence, Aircraft Build Rate, Throughput, Material Availability at Start of Work, Bottleneck Wait Time, Working Capital Released, Past-Due PO Lines, PO Confirmation Cycle Time, First-Pass Yield, OEE, AOG Downtime, Service Turn Time, Case Resolution Time, and Manufacturing Analytics Coverage.

Value Library mappings now resolve category/subtype intent into this taxonomy. Examples:

- Production Flow Improvement -> Production: Throughput, Schedule Adherence, Bottleneck Wait Time
- Material Readiness -> Production / Inventory: Material Availability at Start of Work, Inventory Accuracy, Buffer Level Reduction
- Work Instruction Quality -> Digital Thread / Quality: Work Instruction Clarity, Quality Error Reduction
- AOG Response / AOG Engineering -> Connected Customer: AOG Downtime, AOG SLA Performance
- Supply Risk Reduction -> Supplier Performance: Past-Due PO Lines, Supplier Commitment Risk, ASN Accuracy
- Inventory Cost -> Inventory and Material Management: Inventory Turns, Buffer Level Reduction, Carrying Cost Reduction

## 2026-05-01 Addendum: Briefing Readiness and Talking Point Rules

Briefing readiness is a review-workflow signal only. It must not be presented as business performance or as a normalized benefit score.

Readiness logic should classify contribution claims as:

- Ready for Briefing when evidence, attribution, confidence, review cadence, and leadership interpretation are strong enough for executive discussion.
- Evidence Needed when no evidence signals support forecasted or in-progress claims.
- Validation Needed when evidence exists but realization, confidence, or evidence strength is not yet sufficient.
- Forecast Needs Review when forecasted impact lacks observed outcome evidence or evidence is stale.
- At Risk when the realization status is at risk.
- Attribution Unclear when attribution is unknown or leadership interpretation is missing.

Talking points must be attribution-safe:

- Direct attribution may say the work is improving an outcome only when `attributionStrength` is `direct`.
- Contributing attribution should say `contributing to` or `expected to support`.
- Enabling attribution should say `enabling future improvement`.
- Risk-reduction attribution should say `reducing risk around`.
- Forecasted impact should be labeled as forecasted or expected.
- Qualitative proof should be introduced as qualitative evidence.
- Measured evidence may mention the strongest real metric signal.

Observed outcome movement is still an evidence signal, not automatic proof of causation.

Outcome Map display taxonomy keeps four concepts separate:

- Evidence type: Measured, Estimated, Observed, or Qualitative.
- Signal role: Risk Signal, Control Signal, Adoption Signal, Readiness Signal,
  or Financial Signal.
- Contribution type: Risk Reduction, Cycle Time Reduction, Cost Avoidance,
  Working Capital Release, Throughput Improvement, Quality Improvement,
  Downtime Reduction, Control Improvement, or another governed value mechanism.
- Attribution strength: Direct, Contributing, Enabling, Influencing, or Unknown.

Cards must not display contribution types such as `Risk Reduction` as
attribution strength. Reused evidence can support multiple contribution claims,
but the Outcome Map should show that evidence once with a linked-claim count.
Unmapped outcomes remain available business outcome areas, not OutcomeLine-owned
enterprise KPI baselines.

Briefing Readiness keeps this benefit-assurance display layer backstage over the
same taxonomy:

- Benefit Assurance: Executive Ready, Operationally Credible, Directional Only,
  Forecast Only, Evidence Weak, Stale / Needs Review, or No Active Contributor.
- Leadership Decision: Scale / Continue, Continue, Validate, Validate with
  Finance, Refresh Evidence, Fix Evidence, or Connect Roadmap Work.
- `Risk Reduction` remains a contribution type only. If legacy data contains
  `risk_reduction` in an attribution field, display it as `Contributing` so the
  attribution taxonomy remains causal rather than value-mechanism language.

## 2026-05-01 Addendum: Outcome Mapping Template Rules

> **Legacy MVP Framing**
> "Outcome Mapping" here names the underlying rule/audit mechanics. The current screen identity is Briefing Readiness, and executive benefit storytelling belongs on `/benefits`.

Outcome Mapping displays read-only code-backed value-library mapping rules.
These rules connect aerospace value templates and categories to likely business
outcomes, leading indicators, conservative contribution types, attribution
defaults, evidence types, units, source systems, review cadence, and leadership
interpretation language.

The Template Rules view is a read-only governance surface in this pass. It
explains how value-library categories generate suggested outcome mappings during
initiative and value item creation. Rule definitions include:

- operating domain and template family
- `used when` recommendation logic
- likely outcomes and primary outcome
- leading indicators and primary indicator candidates
- contribution, attribution, confidence, review cadence, evidence type, unit,
  and source-system defaults
- proof examples and suggested leadership wording
- a suggestion preview showing what the creation flow would recommend

Rule health indicates whether a rule is strong, broad, evidence-sensitive,
missing defaults, or needing governance review. Evidence-sensitive rules should
not be treated as briefing-ready without measured or observed proof. Editable
rule management remains deferred unless it can fit naturally into the managed
value-library workflow.

Confidence and rule health are intentionally separate:

- Confidence means the likelihood that the value-library phrase maps to the
  suggested outcomes and indicators without much user correction.
- Rule health means the completeness and governance quality of the rule:
  outcomes, indicators, evidence expectations, source systems, interpretation
  copy, and review posture.
- Broad rules are allowed, but they should ask the user to confirm the specific
  mechanism before creating a contribution claim.
- Evidence-sensitive rules should not be considered briefing-ready until
  measured or observed evidence is attached.

Naming normalization for Template Rules:

- Use `Service Parts Stockout Days`; avoid standalone `Stockout Days` in rule
  display.
- Use `Working Capital Released` for the outcome; reserve Working Capital
  Release for contribution type language.
- Use `Technical Disposition Cycle Time` for the indicator; treat Technical
  Disposition Speed as the template/rule phrase.
- Use `Operations Throughput` for the outcome.
- Use `Throughput Improvement` as contribution type language.

Required PASS 1 rule domains include:

- Production Completion / Final Assembly Readiness
- Material Readiness / Supply Constraint Visibility
- MRB, BFE, and Working Capital Readiness
- Manufacturing Engineering Response / Digital Thread
- Quality / Inspection / Nonconformance
- MRO and AOG Service Readiness
- Factory Machine Readiness

Rules should keep attribution conservative. Default language should say
`contributing`, `enabling`, or `risk reduction` unless direct causation is
supported by evidence.

## 2026-05-01 Addendum: Seeded Program Outcome Stories

The demo taxonomy now supports six named aerospace value stories:

- Production Completion Readiness: Aircraft Delivery Performance, Schedule Adherence, and Completion Readiness through blocked WIP aging, blocker closure, inspection readiness, closeout record completeness, and finished-to-released cycle time.
- Material Readiness and Supply Constraints: Schedule Adherence, Aircraft Delivery Performance, Production Stability, and Supplier Commitment Performance through material availability, shortage warning, past-due PO lines, ASN accuracy, inventory accuracy, and supplier slip warning.
- MRB, BFE, and Working Capital Readiness: Working Capital Released, Inventory Carrying Cost Reduction, MRB Inventory Reduction, and BFE Visibility and Control through MRB inventory value, aged MRB, BFE status visibility, disposition cycle time, and inventory buffer days.
- Manufacturing Engineering Response: Schedule Adherence, First-Pass Yield, Rework and Scrap Reduction, and Engineering Change Cycle Time through engineering response cycle time, work instruction aging, routing clarification issue rate, released-change readiness, and incorporation lag.
- MRO and AOG Service Readiness: AOG Downtime, Aircraft Availability, Service Turn Time, First-Time Fix Rate, and Service Parts Fill Rate through AOG engineering response, urgent-service response aging, technical disposition, repair instruction readiness, first-time-fix readiness, and service parts stockout days.
- Factory Machine Readiness: OEE, Production Stability, Unplanned Downtime Reduction, and Labor Efficiency through critical machine connectivity, machine-readiness warnings, unplanned downtime, MTBF, MTTR, and maintenance alert effectiveness.

Seeded evidence uses real operational units such as days, hours, percent readiness, count, minutes per month, dollars forecasted, and dollars released. Abstract impact scores are not part of the primary outcome taxonomy.

## 2026-05-01 Addendum: Value Library Mapping Coverage

`suggestOutcomeContributionFromValueItem` returns likely Business Outcome Metrics, likely Leading Operational Indicators, default contribution type, default attribution strength, suggested evidence types, suggested units, claim summary, value hypothesis, leadership interpretation, and review cadence.

Required value-library coverage includes:

- Production Flow Improvement
- Schedule Adherence
- Bottleneck Reduction
- Labor Productivity
- Material Readiness
- Tooling & Asset Readiness
- Setup & Changeover Efficiency
- Work-in-Progress Control
- Build Completion Readiness
- Inspection Readiness
- Record Completion
- Release Readiness
- Nonconformance / Rework Closure
- Delivery Commitment Support
- Engineering Response
- Routing Quality
- Work Instruction Quality
- Change Release
- Yield & Rework
- AOG Response
- AOG Engineering
- First-Time Fix Enablement
- Maintenance Turnaround Support
- Repair Instructions
- Technical Disposition Speed
- Service Continuity
- Supply Risk Reduction
- Inventory Cost
- Asset / Material Traceability
- Parts Substitution
- Avoided Operational Waste

Suggestion matching should favor exact taxonomy language, then template/category intent, then parent/program context. Parent and program context may promote likely outcomes, but it must not erase a strong category match such as Material Readiness, AOG Engineering, or Inventory Cost.

## 2026-05-01 Addendum: Dense Scenario Mapping Rules

Base seed programs are the canonical executive value stories. Dense demo programs are scoped scenario variants and must keep distinct display names so KPI Mapping, program browse, and executive review screens do not collapse separate demo records into one apparent story.

Dense scenario KPI ordering is program-aware:

- Final Assembly / completion variants favor Aircraft Delivery Performance, Completion Readiness, Blocked WIP Aging, Completion Blockers Closed, Inspection Package Readiness, and Finished-to-Released Cycle Time.
- Material readiness variants favor Supplier Commitment Performance, Schedule Adherence, Material Availability at Start of Work, Shortage Advance Warning Days, Past-Due PO Lines, ASN Accuracy, and Supplier Slip Warning Days.
- Manufacturing engineering response variants favor First-Pass Yield, Schedule Adherence, Engineering Change Cycle Time, Engineering Response Cycle Time, Work Instruction Revision Aging, Routing Clarification Issue Rate, released-change readiness, and Engineering Change Incorporation Lag.
- Factory machine readiness variants favor OEE, Critical Machine Connectivity, Unplanned Downtime, MTBF, MTTR, machine health signal usability, and maintenance alert effectiveness.

The first KPI on a seeded value item is treated as the primary compatibility mapping into ContributionClaim creation, so dense scenario generators must order KPI ids by semantic fit rather than by generic value-kind defaults.

Outcome Mapping PASS 2 uses this taxonomy in two additional read-only ways:

- Coverage Matrix groups program contribution claims by likely business
  outcomes without turning those outcomes into OutcomeLine-owned scorecards.
- Evidence Ledger preserves evidence type, source system, freshness, and
  attribution-safe wording so template/category defaults remain explainable in
  executive review.

Outcome Mapping PASS 3 uses the same taxonomy during creation:

- Initiative drawers promote parent/program outcome context as optional
  suggestions.
- Value item drawers use value category, subtype, template, KPI names, program
  context, and parent outcomes to recommend outcome metrics, leading
  indicators, evidence types, units, attribution, contribution type, and review
  cadence.
- Applying a suggestion creates a draft contribution claim. Skipping the
  suggestion is allowed and does not block saving roadmap work.

Outcome-assisted value item creation uses deterministic ranking only. The
ranking favors exact template/category matches, then parent initiative outcome
context, program outcome thesis, operating domain, value item title/description
keywords, and existing program outcome coverage. Low-confidence fallback
suggestions are labeled for review and require user confirmation.

The implemented aerospace keyword families include Material Readiness,
Completion / Bottleneck, Engineering Response, AOG / Product Support, Inventory
/ Working Capital, Operations Technology / Predictive Maintenance, and Quality
/ Rework. Suggested source systems and evidence expectations are part of the
rule output so contributors know what proof would make the claim credible.
