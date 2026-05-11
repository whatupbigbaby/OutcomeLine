# OutcomeLine - Data Model And Entity Schema Breakdown

## Agent Use

Use this document when changing shared contracts, repository persistence, seed shape, contribution/evidence semantics, or API DTOs. Always cross-check actual contracts in `packages/types/src/index.ts` and `packages/types/src/operational-impact.ts` before editing code.

Update this document when entity relationships, field expectations, seed model rules, or value-realization vocabulary change. Do not rewrite product intent to match accidental implementation drift; document the gap in `docs/CURRENT_STATE.md` first.

## Current Canonical Model

The current OutcomeLine model centers on:

- Program: top-level executive value-story container and timeline parent row.
- Initiative: roadmap workstream under a program, with lightweight child initiative nesting where useful.
- IncrementalValueItem: business-facing proof point attached to an initiative.
- BusinessOutcomeMetric: externally owned strategic outcome.
- LeadingOperationalIndicator: nearer-term operational signal the roadmap can plausibly influence.
- ContributionClaim: explicit claim linking roadmap work to outcomes through a business mechanism, attribution strength, realization status, review cadence, and additive-safety posture.
- EvidenceSignal: measured, estimated, qualitative, observed, adoption, control, risk, or realization-review proof.
- BenefitStory: derived executive projection, not a new source-of-truth table in this pass.

Compatibility note: `Kpi`, KPI mappings, `impactScore`, and Needle Mover fields remain in the model for compatibility, authoring emphasis, and sorting. Executive value realization should lead with outcome, contribution, evidence, assurance, and attribution-safe language, not score-first KPI ownership.

Current persistence note: ContributionClaim and EvidenceSignal now have first-class in-memory and PostgreSQL persistence records. Existing value-item API responses still embed `contributionClaims` with nested `evidenceSignals` for web compatibility, and the legacy PostgreSQL `incremental_value_items.contribution_claims` JSONB column is kept synchronized as a compatibility payload.

Evidence source metadata note: `EvidenceSignal` now supports a compact manufacturing source-system vocabulary and optional business-readable source context. Source systems include MES, ERP, PLM, QMS, CMMS, Supplier Portal, MRB System, AOG Support Desk, Machine Telemetry, Quality Inspection, Finance Validation, Inventory/Spares System, and Maintenance Work Order System, with legacy labels still accepted for compatibility. Evidence records may carry freshness, operational unit, site/plant/line/cell, supplier, product family, customer segment, review owner, and next proof step. These fields support trust and drillback; they do not create KPI baselines, ROI math, or financial validation by themselves.

Finance confidence note: Initiative Catalog derives finance-confidence display posture client-side from existing `IncrementalValueItem`, `ContributionClaim`, `ForecastedImpact`, and `EvidenceSignal` fields. The derived labels are `Financially validated`, `Finance-reviewed forecast`, `Operationally evidenced`, `Forecast hypothesis`, `Needs validation`, `Needs evidence`, `Do not claim yet`, and `Not financial / operational value only`. This is not a persisted enum or API contract. Forecast savings, working-capital exposure, cost avoidance, or dollar-value language remains forecast/validation-needed until a validated contribution claim has explicit Finance Validation evidence; operational proof alone does not create financially validated benefit.

## Purpose of This Document

This document defines the MVP data model for OutcomeLine so the coding team can design:

- the database schema
- entity relationships
- backend service boundaries
- future enterprise extensibility

The model is intentionally normalized enough for clean reporting and governance, while remaining simple enough for fast MVP delivery.

---

# 1. Data Modeling Goals

The schema must support:

1. roadmap initiatives
2. incremental value items attached to initiatives
3. reusable value taxonomy and templates
4. lightweight impact scoring
5. optional KPI mapping
6. executive roll-up reporting
7. auditability and enterprise security readiness

The schema should also be designed so it can later support:

- SSO / enterprise identity
- richer role-based access
- configurable taxonomies
- multiple deployment models
- multiple DB engines

---

# 2. Core Entity List

## Primary Business Entities

- User
- Role
- UserRole
- BusinessArea
- Program
- Initiative
- InitiativeTag
- Tag
- ValueCategory
- ValueSubType
- ValueTemplate
- IncrementalValueItem
- IncrementalValueItemKPI
- KPI
- SavedCadenceView
- BeneficiaryType
- EvidenceNote
- AuditLog

## Optional Configuration / Extensibility Entities

- QuantificationType
- ConfidenceLevel
- InitiativeType
- InitiativeStatus
- ImpactScaleDefinition
- SystemSetting

For MVP, some of these may be implemented as enums or lookup tables rather than full admin-managed entities.

---

# 3. High-Level Relationship Overview

## Core Relationships

- one BusinessArea to many Initiatives
- one BusinessArea to many Programs
- one Program to many Initiatives
- one Initiative to many IncrementalValueItems
- one ValueCategory to many ValueSubTypes
- one ValueCategory to many ValueTemplates
- one ValueSubType to many ValueTemplates
- one IncrementalValueItem may map to one ValueCategory
- one IncrementalValueItem may map to one ValueSubType
- one IncrementalValueItem may optionally originate from one ValueTemplate
- one IncrementalValueItem may map to many KPIs
- one Initiative may have many Tags
- one User may create many Initiatives
- one User may create many IncrementalValueItems
- one User may save many SavedCadenceViews
- one IncrementalValueItem may have many EvidenceNotes
- one User may have many Roles through UserRole

---

# 4. Entity-by-Entity Schema Breakdown

# 4.1 User

## Purpose

Represents an authenticated application user.

## Fields

- id (UUID, PK)
- external_identity_id (string, nullable)
- email (string, unique, required)
- first_name (string, required)
- last_name (string, required)
- display_name (string, required)
- is_active (boolean, default true)
- auth_provider (string, nullable)
- created_at (timestamp, required)
- updated_at (timestamp, required)
- last_login_at (timestamp, nullable)

## Notes

`external_identity_id` supports future SAML/OIDC/AD integration.

---

# 4.2 Role

## Purpose

Represents a security role.

## Fields

- id (UUID, PK)
- role_key (string, unique, required)
- role_name (string, required)
- description (string, nullable)
- created_at (timestamp)

## Recommended Seed Roles

- admin
- contributor
- viewer

---

# 4.3 UserRole

## Purpose

Maps users to roles.

## Fields

- id (UUID, PK)
- user_id (UUID, FK -> User.id, required)
- role_id (UUID, FK -> Role.id, required)
- created_at (timestamp)

## Constraints

- unique(user_id, role_id)

---

# 4.4 BusinessArea

## Purpose

Represents a business function or domain used to classify initiatives.

## Fields

- id (UUID, PK)
- name (string, unique, required)
- code (string, nullable)
- description (string, nullable)
- industry_context (string, nullable)
- is_active (boolean, default true)
- created_at (timestamp)
- updated_at (timestamp)

## Examples

- Manufacturing Operations
- Supply Chain
- MRO Support
- Customer Support
- Field Service
- Enterprise IT

---

# 4.5 Program

## Purpose

Represents a top-level program, transformation, or portfolio workstream used to group initiatives for executive storytelling and timeline swimlanes.

Programs are first-class persisted domain objects in the MVP. They are not just UI groups.

## Fields

- id (UUID, PK)
- name (string, required)
- description (text, nullable)
- business_area_id (UUID, FK -> BusinessArea.id, required)
- sponsor_name (string, nullable)
- start_date (date, required)
- end_date (date, required)
- created_at (timestamp, required)
- updated_at (timestamp, required)
- is_archived (boolean, default false)

## Relationships

- one Program belongs to one BusinessArea
- one Program has many Initiatives
- Program rollups are derived from its initiatives and incremental value items

## Notes

Programs provide the parent row for the MVP timeline/Gantt hierarchy:

Program -> Initiative -> IncrementalValueItem

---

# 4.6 Initiative

## Purpose

Represents a roadmap item, project, enhancement, or run-the-business effort.

## Fields

- id (UUID, PK)
- program_id (UUID, FK -> Program.id, required)
- parent_initiative_id (UUID, FK -> Initiative.id, nullable)
- title (string, required)
- short_title (string, nullable)
- description (text, nullable)
- initiative_type (enum/string, required)
- status (enum/string, required)
- business_area_id (UUID, FK -> BusinessArea.id, required)
- owner_user_id (UUID, FK -> User.id, nullable)
- sponsor_name (string, nullable)
- beneficiary_summary (string, nullable)
- start_date (date, required)
- end_date (date, nullable)
- created_by_user_id (UUID, FK -> User.id, required)
- updated_by_user_id (UUID, FK -> User.id, required)
- created_at (timestamp, required)
- updated_at (timestamp, required)
- is_archived (boolean, default false)

`parent_initiative_id` is used for lightweight roadmap nesting from the timeline planning surface. It does not introduce a separate dependency or work-breakdown model in the MVP.

## Recommended InitiativeType Values

- project
- enhancement
- run_business
- transformation
- pilot

## Recommended Status Values

- planned
- in_progress
- completed
- on_hold
- cancelled

---

# 4.7 Tag

## Purpose

Generic tagging for initiatives.

## Fields

- id (UUID, PK)
- name (string, unique, required)
- created_at (timestamp)

---

# 4.8 InitiativeTag

## Purpose

Join table between initiatives and tags.

## Fields

- id (UUID, PK)
- initiative_id (UUID, FK -> Initiative.id, required)
- tag_id (UUID, FK -> Tag.id, required)

## Constraints

- unique(initiative_id, tag_id)

---

# 4.9 ValueCategory

## Purpose

Top-level business value classification used for roll-up reporting.

## Fields

- id (UUID, PK)
- category_key (string, unique, required)
- category_name (string, required)
- description (text, nullable)
- sort_order (integer, nullable)
- is_active (boolean, default true)
- icon_name (string, nullable)
- color_token (string, nullable)
- created_at (timestamp)
- updated_at (timestamp)

## Example Categories

- operational_efficiency
- customer_support
- supply_chain
- inventory_optimization
- manufacturing_performance
- visibility_traceability
- risk_reduction
- compliance
- decision_support
- cost_optimization

---

# 4.10 ValueSubType

## Purpose

Represents a more specific value type under a category.

## Fields

- id (UUID, PK)
- value_category_id (UUID, FK -> ValueCategory.id, required)
- subtype_key (string, required)
- subtype_name (string, required)
- description (text, nullable)
- sort_order (integer, nullable)
- is_active (boolean, default true)
- created_at (timestamp)
- updated_at (timestamp)

## Constraints

- unique(value_category_id, subtype_key)

## Example Subtypes

Under Supply Chain:

- supplier_visibility
- spare_parts_availability
- lead_time_reduction
- stockout_reduction
- forecast_accuracy

Under Customer Support:

- escalation_reduction
- first_time_fix_support
- turnaround_time_improvement
- service_responsiveness

---

# 4.11 ValueTemplate

## Purpose

Reusable starting template for creating value items.

## Fields

- id (UUID, PK)
- value_category_id (UUID, FK -> ValueCategory.id, required)
- value_subtype_id (UUID, FK -> ValueSubType.id, nullable)
- template_name (string, required)
- short_label (string, nullable)
- default_title (string, nullable)
- default_outcome_statement (text, required)
- default_quantification_type (enum/string, nullable)
- default_beneficiary_type (enum/string, nullable)
- suggested_kpi_keywords (text/json, nullable)
- industry_scope (string, nullable)
- functional_scope (string, nullable)
- is_active (boolean, default true)
- is_system_template (boolean, default true)
- created_by_user_id (UUID, FK -> User.id, nullable)
- created_at (timestamp)
- updated_at (timestamp)

## Notes

This entity powers the predefined value library and fast-entry UX.

---

# 4.12 KPI

> **Legacy MVP Framing**
> `KPI` remains compatibility data for operational measures and seed links. Current value-realization modeling should lead with BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, EvidenceSignal, BenefitStory, and Briefing Readiness where the UI needs missing-link review.

## Purpose

Represents an enterprise KPI or metric that value items can support.

## Fields

- id (UUID, PK)
- kpi_key (string, unique, required)
- kpi_name (string, required)
- description (text, nullable)
- business_area_id (UUID, FK -> BusinessArea.id, nullable)
- unit_of_measure (string, nullable)
- owner_name (string, nullable)
- target_value (decimal/string, nullable)
- is_active (boolean, default true)
- created_at (timestamp)
- updated_at (timestamp)

## Examples

- aircraft_turnaround_time
- first_time_fix_rate
- inventory_turns
- supplier_on_time_delivery
- manufacturing_throughput
- stockout_rate
- support_escalation_rate

---

# 4.13 IncrementalValueItem

## Purpose

The central entity of the application.
Represents a business-facing value outcome delivered at a point or span in time.

## Fields

- id (UUID, PK)
- initiative_id (UUID, FK -> Initiative.id, required)
- source_template_id (UUID, FK -> ValueTemplate.id, nullable)
- value_category_id (UUID, FK -> ValueCategory.id, required)
- value_subtype_id (UUID, FK -> ValueSubType.id, nullable)

- title (string, required)
- outcome_statement (text, required)
- technical_input_summary (text, nullable)

- impact_score (decimal 3,1, required; Needle Mover Score 0.0-10.0)
- impact_label (string, nullable; Low impact, Emerging impact, Solid impact, High impact, Needle mover)

- quantification_type (enum/string, required)
- confidence_level (enum/string, nullable)
- beneficiary_type (enum/string, nullable)

- start_date (date, required)
- end_date (date, nullable)
- is_point_in_time (boolean, default true)

- evidence_summary (text, nullable)
- notes (text, nullable)

- created_by_user_id (UUID, FK -> User.id, required)
- updated_by_user_id (UUID, FK -> User.id, required)
- created_at (timestamp, required)
- updated_at (timestamp, required)
- is_deleted (boolean, default false)

## Constraints

- impact_score should be between 0.0 and 10.0 and stored/displayed at one decimal place

## Recommended QuantificationType Values

- qualitative
- directional
- estimated_numeric
- measured_numeric

## Recommended ConfidenceLevel Values

- low
- medium
- high

## Recommended BeneficiaryType Values

- internal_operations
- manufacturing
- supply_chain
- field_service
- customer_support
- customer_operator
- enterprise_leadership

## Notes

This table should be heavily indexed because it drives timeline queries, dashboard roll-ups, and drill-down views.

---

# 4.14 IncrementalValueItemKPI

## Purpose

Join table between IncrementalValueItems and KPIs.

## Fields

- id (UUID, PK)
- incremental_value_item_id (UUID, FK -> IncrementalValueItem.id, required)
- kpi_id (UUID, FK -> KPI.id, required)
- contribution_note (string, nullable)
- created_at (timestamp)

## Constraints

- unique(incremental_value_item_id, kpi_id)

---

# 4.15 SavedCadenceView

## Purpose

Stores a named storytelling state for recurring leadership cadence meetings.

The MVP implementation keeps this intentionally lightweight: it is user-scoped, stores a surface type, and stores the serialized filter/view state as structured JSON so live, presentation, and capture routes can reopen the same story without manual setup.

## Fields

- id (UUID, PK)
- user_id (UUID, FK -> User.id, nullable for shared demo seed views)
- name (string, required)
- surface_type (string, required)
- state_json (jsonb, required)
- created_at (timestamp, required)
- updated_at (timestamp, required)

## Recommended Surface Type Values

- timeline
- dashboard
- presentation-timeline
- presentation-dashboard
- capture-timeline
- capture-dashboard

## Notes

`state_json` should include only the current storytelling state, such as preset, view scale, start/end dates, business area, selected program IDs, value category, and Needle Mover threshold. Sharing, folders, permissions, and scheduled distribution are intentionally deferred.

---

# 4.16 EvidenceNote

## Purpose

Stores optional supporting notes or evidence attached to a value item.

## Fields

- id (UUID, PK)
- incremental_value_item_id (UUID, FK -> IncrementalValueItem.id, required)
- note_type (enum/string, nullable)
- note_text (text, required)
- source_reference (string, nullable)
- created_by_user_id (UUID, FK -> User.id, required)
- created_at (timestamp, required)

## Recommended Note Types

- evidence
- commentary
- source_link
- assumption

---

# 4.17 AuditLog

## Purpose

Provides lightweight auditability for key entity changes.

## Fields

- id (UUID, PK)
- entity_type (string, required)
- entity_id (UUID/string, required)
- action_type (string, required)
- changed_by_user_id (UUID, FK -> User.id, required)
- old_value_json (json/jsonb, nullable)
- new_value_json (json/jsonb, nullable)
- changed_at (timestamp, required)

## Recommended Action Types

- create
- update
- archive
- delete
- publish

---

# 4.18 SystemSetting

## Purpose

Stores configurable system values for admin and deployment flexibility.

## Fields

- id (UUID, PK)
- setting_key (string, unique, required)
- setting_value (text/json, nullable)
- description (string, nullable)
- updated_by_user_id (UUID, FK -> User.id, nullable)
- updated_at (timestamp)

## Example Settings

- default_time_granularity
- enable_sso
- default_impact_scale
- max_dashboard_cards
- theme_branding

---

# 5. Recommended Enum / Lookup Definitions

For MVP, these can be implemented as:

- DB enums
- lookup tables
- strongly typed application enums

Recommended approach:

- use lookup tables if admin configurability is desired soon
- use app enums for stable/internal values where governance is simple

## Candidate Enum Sets

- initiative_type
- initiative_status
- quantification_type
- confidence_level
- beneficiary_type
- note_type
- audit_action_type

---

# 6. Suggested Table Design Summary

## Core Transactional Tables

- users
- roles
- user_roles
- business_areas
- programs
- initiatives
- tags
- initiative_tags
- value_categories
- value_subtypes
- value_templates
- kpis
- incremental_value_items
- incremental_value_item_kpis
- saved_views
- evidence_notes
- audit_logs
- system_settings

---

# 7. Reporting and Query Model

The schema must support the following common queries efficiently:

## Timeline Queries

- all programs with initiatives and value markers inside the visible time window
- all initiatives within date range
- value items by initiative across a visible time window
- value items filtered by category, impact, business area, program, owner
- support one or many selected programs for LT cadence views

## Dashboard Queries

- count of value items by category
- count of value items by Needle Mover Score
- trend of value items by month/quarter
- top initiatives by number of value items
- top initiatives by average Needle Mover Score
- KPI coverage by initiative or business area

## Detail Queries

- all value items for an initiative
- all evidence notes for a value item
- all KPIs linked to a value item
- all templates under a category/subtype

---

# 8. Recommended Index Strategy

## Initiative

Create indexes on:

- program_id
- business_area_id
- owner_user_id
- status
- start_date
- end_date
- is_archived

## Program

Create indexes on:

- business_area_id
- start_date
- end_date
- is_archived

## IncrementalValueItem

Create indexes on:

- initiative_id
- value_category_id
- value_subtype_id
- impact_score
- start_date
- end_date
- created_by_user_id
- quantification_type
- beneficiary_type
- is_deleted

## KPI Mapping

> **Legacy MVP Framing**
> Read this indexing guidance as legacy KPI compatibility support. Current governance/audit projections derive outcome and evidence readiness from contribution claims and evidence signals, not owned KPI baselines.

Create indexes on:

- incremental_value_item_id
- kpi_id

## Templates

Create indexes on:

- value_category_id
- value_subtype_id
- is_active
- industry_scope

## AuditLog

Create indexes on:

- entity_type
- entity_id
- changed_at

## SavedCadenceView

Create indexes on:

- user_id
- surface_type

---

# 9. Multi-Database Compatibility Guidance

Because the product may later support PostgreSQL, SQL Server, Oracle, MySQL, or managed cloud DBs:

## Design Guidance

- prefer UUID primary keys
- avoid vendor-specific SQL in core logic where possible
- isolate advanced JSON usage behind repository/service abstraction
- keep migrations portable
- use standard timestamps and date types
- avoid over-dependence on DB-specific enum behavior unless abstracted

## MVP Default Recommendation

Use PostgreSQL as the default development database.

Why:

- excellent support for structured relational modeling
- good JSON support if needed
- mature ecosystem
- easy local development
- easy containerization

---

# 10. Suggested API-Oriented DTO Shapes

These are not final APIs, but they show the intended object structure.

## Initiative DTO

- id
- programId
- parentInitiativeId
- title
- description
- initiativeType
- status
- businessArea
- owner
- startDate
- endDate
- tags
- valueItemCount
- averageImpactScore

## Program DTO

- id
- name
- description
- businessAreaId
- sponsorName
- startDate
- endDate
- valueItemCount
- averageImpactScore

## Incremental Value Item DTO

- id
- initiativeId
- title
- outcomeStatement
- technicalInputSummary
- valueCategory
- valueSubType
- sourceTemplate
- impactScore
- impactLabel
- quantificationType
- confidenceLevel
- beneficiaryType
- startDate
- endDate
- isPointInTime
- linkedKPIs
- evidenceSummary
- notes
- createdBy
- updatedAt

## Value Template DTO

- id
- category
- subtype
- templateName
- defaultTitle
- defaultOutcomeStatement
- defaultQuantificationType
- defaultBeneficiaryType

## Saved Cadence View DTO

- id
- name
- surfaceType
- state
- createdAt
- updatedAt

---

# 11. Suggested Seed Data for MVP

## Business Areas

- Manufacturing Operations
- Supply Chain
- Inventory Management
- MRO Services
- Customer Support
- Field Service
- Enterprise IT

## Programs

- MRO and AOG Service Readiness
- Production Completion Readiness
- Material Readiness and Supply Constraints
- MRB, BFE, and Working Capital Readiness
- Manufacturing Engineering Response
- Factory Machine Readiness
- Customer Response Excellence

## Saved Cadence Views

- Supply Chain LT value review
- Dense LT portfolio review
- Factory Machine Readiness program review

## Value Categories

- Operational Efficiency
- Customer Support
- Supply Chain
- Inventory Optimization
- Manufacturing Performance
- Visibility and Traceability
- Risk Reduction
- Compliance
- Decision Support
- Cost Optimization

## Example Value SubTypes

- turnaround_time_reduction
- spare_parts_availability
- supplier_visibility
- escalation_reduction
- stockout_reduction
- throughput_improvement
- first_time_fix_support
- planning_accuracy
- response_time_improvement
- data_visibility

## Example KPIs

- Aircraft Turnaround Time
- First-Time Fix Rate
- Stockout Rate
- Supplier On-Time Delivery
- Inventory Turns
- Manufacturing Throughput
- Support Escalation Rate

---

# 12. Suggested Validation Rules

## Initiative

- program required
- title required
- business_area required
- initiative_type required
- status required
- start_date required
- end_date cannot be before start_date

## IncrementalValueItem

- initiative required
- title required
- outcome_statement required
- category required
- impact_score required
- impact_score must be 0.0-10.0
- start_date required
- if end_date exists, end_date >= start_date
- if is_point_in_time = true, end_date may be null or equal to start_date

## ValueTemplate

- category required
- template_name required
- default_outcome_statement required

---

# 13. Audit and Soft-Delete Guidance

## Recommendation

Use soft-delete only where it matters for user-facing continuity and reporting:

- initiatives
- incremental_value_items

Use hard delete sparingly for:

- truly disposable configuration rows in non-production contexts

For production credibility:

- preserve audit trail for create/update/archive/delete actions

---

# 14. Suggested Future-Ready Extensions

These are not required for MVP but the schema should not block them.

## Potential Future Entities

- Portfolio
- StrategicObjective
- InitiativeDependency
- OrganizationUnit
- ScenarioPlan
- BenefitRealizationRecord
- EvidenceAttachment
- NarrativeSummary
- ExternalSystemLink

## Future Functional Support

- AI suggestion history
- multi-tenant architecture
- environment-level branding
- export packs for executive reporting
- benefits realization maturity over time

---

# 15. MVP Data Model Design Recommendation

## Build Order

1. User / Role
2. BusinessArea
3. Program
4. Initiative
5. ValueCategory / ValueSubType
6. ValueTemplate
7. KPI
8. IncrementalValueItem
9. IncrementalValueItemKPI
10. SavedCadenceView
11. EvidenceNote
12. AuditLog
13. Admin settings

This order supports early vertical slices:

- auth
- initiative CRUD
- value item CRUD
- timeline
- dashboard
- taxonomy admin

---

# 16. Definition of Done for This Step

This step is complete when the coding team has:

1. a finalized entity list
2. a clear relationship model
3. table definitions with required fields
4. validation rules
5. index guidance
6. seed data direction
7. enough clarity to design migrations, repositories, and API contracts

---

# 17. Program Workspace Model Additions

The Program entity now supports the Program Gallery and Program Detail workspace with a small set of business-facing fields in addition to the original grouping fields:

- `objective`
- `owner_name`
- `status`
- `strategic_theme`

These fields support executive framing and do not change the canonical hierarchy:

Program -> Initiative -> IncrementalValueItem

Program rollups remain derived from initiatives, incremental value items, KPI mappings, value categories, confidence, status, and timing windows. Child initiative support continues to use `initiatives.parent_initiative_id`; this is lightweight roadmap nesting, not a dependency model.

Program Detail projections should include:

- program
- initiatives in the program
- child initiative relationships
- value markers under initiatives
- KPI/value measure rollups
- value category rollups
- delivered, upcoming, and at-risk counts
- average Needle Mover Score

Program Detail routing uses the stable `Program.id` field as the route identifier (`/programs/:programId`). Program names, display titles, acronyms, and array positions are not stable identifiers and should not be used for navigation.

# 18. Managed Value Template Catalog Additions

Value taxonomy entities now support compact display fields for library navigation while preserving canonical names:

- `ValueCategory.shortName`, `displayName`, `iconKey`, `sortOrder`, `isSeeded`, `createdAt`, `updatedAt`
- `ValueSubType.shortName`, `displayName`, `sortOrder`, `isSeeded`, `createdAt`, `updatedAt`

`ValueTemplate` now carries richer catalog metadata:

- `shortTitle` / `displayTitle` for specific card titles while keeping `defaultTitle`
- `defaultDescription`
- `impactTypes`
- `evidenceType`
- `measureStyle`
- `kpiTags`
- `suggestedKpis`
- `defaultNeedleMoverScore`
- `isSeeded`
- `isActive`
- `version`
- `createdBy`, `createdAt`, `updatedAt`

Suggested KPI objects include `key`, `label`, `unitOfMeasure`, `direction`, and optional description/example value.

Incremental value items created from templates are snapshots. They store copied value fields plus origin metadata:

- `sourceTemplateId`
- `sourceTemplateVersion`
- `sourceTemplateTitle`
- `createdFromTemplateAt`

Editing a template increments its version and affects only future value item snapshots. Existing initiative value items retain user-edited titles, statements, KPIs, scores, dates, evidence, and notes.

## 2026-05-01 Addendum: Operational Impact Measures

OutcomeLine now supports `OperationalImpactMeasure` as the executive KPI model for aerospace operations. Each measure keeps a real operational primary unit in front of leaders and uses any normalized index only as secondary comparison context.

Required fields:

- `name`, `businessCapability`, `executiveFamily`, `operationalDomain`, `measureCategory`
- `primaryMeasure` with real `unitOfMeasure`, baseline/current/forecast/target when available, direction, display value, delta, and time window
- optional `supportingMeasures`
- `evidenceType`: `measured`, `estimated`, `qualitative_proof`, or `directional_signal`
- `confidence`, `evidenceStrength`, `status`, source/time-window metadata, and contributing program/initiative/value-item ids
- optional `impactIndex`, labeled only as `Impact Index`

Legacy value-item `impactScore` and template `defaultNeedleMoverScore` remain persisted for backward compatibility and normalized visual emphasis, but executive KPI cards must not use them as the primary KPI value.

## 2026-05-01 Addendum: Outcome Contribution Model

Operational Impact Measures are now modeled as value-realization evidence, not OutcomeLine-owned enterprise KPIs.

- `BusinessOutcomeMetric` catalogs strategic aerospace outcomes such as Schedule Adherence, First-Pass Yield, AOG Downtime, OEE, and Working Capital Released. Baseline/latest/target snapshots are optional and must carry a `systemOfRecord`, source label, cadence, aggregation level, and confidence.
- `LeadingOperationalIndicator` captures nearer-term signals that roadmap work can realistically influence, such as Blocked WIP Aging, Shortage Advance Warning Days, Engineering Response Cycle Time, MRB Disposition Cycle Time, AOG Engineering Response Time, and IoT Data Usability.
- `ContributionClaim` links programs, initiatives, or value items to one or more outcomes and indicators through an explicit business mechanism, value hypothesis, attribution strength, realization status, confidence, and additive-safety warning.
- `EvidenceSignal` stores measured, estimated, qualitative, directional, observed outcome, adoption, control, risk, or realization review evidence. Baseline/current/forecast/target values belong here or on optional outcome snapshots, not on every value item.
- Forecasted impact and realized or validated impact are separate. Forecasts are not summed unless `additiveSafe` is true.

Backward compatibility: existing KPI/value measure records continue to map into outcome metrics and leading indicators through lookup helpers. Legacy `OperationalImpactMeasure` remains as a compatibility view model only.

## 2026-05-01 Addendum: Value Realization Workflow Persistence

Value items still expose lightweight realization workflow data directly in the value-item payload for web compatibility:

- `contributionClaims`: one or more `ValueItemContributionClaim` records linked to a value item.
- `evidenceSignals`: stored under each claim so measured, estimated, qualitative, observed, adoption, control, risk, and realization review evidence can travel with the story.
- `revisionHistory`: lightweight claim revisions preserving previous realization status and forecast assumptions when the expected impact changes.

Behind the repository boundary, claims and evidence also persist as first-class records:

- `contribution_claims`: one row per claim, keyed by stable claim id and linked to `value_item_id`, with outcome, contribution type, attribution, realization status, confidence, cadence, review owner/date metadata, additive-safety posture, forecast payload, evidence id list, and source-order metadata.
- `evidence_signals`: one row per evidence signal, keyed by stable evidence id and linked to both `contribution_claim_id` and `value_item_id`, with evidence type, signal name, source label/system, time window, confidence, evidence strength, payload, and source-order metadata.

The repositories assemble these normalized rows back into `IncrementalValueItem.contributionClaims[]` so existing web routes, projections, and DTOs keep working. Numeric baseline/current/target fields remain optional and belong to evidence signals or externally sourced outcome snapshots.

## 2026-05-01 Addendum: Value Realization Review Fields

Contribution claims now support lightweight review cadence metadata:

- `reviewCadence`: `weekly`, `monthly`, `quarterly`, `program_gate`, or `ad_hoc`
- `nextReviewDate`
- `lastReviewedDate`
- `reviewOwner`
- `reviewNotes`

These fields help OutcomeLine prepare recurring executive value reviews without becoming a project task tracker or enterprise KPI system of record.

Briefing readiness is derived, not stored as a business KPI. The helper evaluates evidence presence, evidence recency, realization status, attribution strength, confidence, evidence strength, leadership interpretation, forecast/observed signal coverage, stale evidence, and unknown attribution. Returned states are:

- `ready`
- `needs_evidence`
- `needs_validation`
- `needs_revision`
- `at_risk`
- `not_ready`

Review state is also derived from review cadence and next review date:

- `current`
- `due_soon`
- `overdue`
- `no_review_set`

Realization reviews use the existing claim revision history. When status, confidence, or forecast assumptions change, the prior forecast/status context is preserved instead of overwritten.

## 2026-05-03 Addendum: Governance Repair Records

`RepairAction` is a persisted governance record for value-story readiness defects. It is scoped to value items, contribution claims, evidence signals, outcomes, programs, or initiatives and carries evidence/attribution/forecast/review issue type, owner, due date, status, priority, business context, and audit events.

The implemented first slice supports listing, assignment/review owner, next proof due date, review notes, resolve, reopen, narrow contribution-claim review patches, and evidence add/update paths. Review notes are stored as `RepairActionAuditEvent` entries so the record remains auditable without becoming a task log. Resolved and reopened states use `resolvedAt` and `reopenedAt`; resolved records are excluded from normal lists unless `includeResolved` is requested.

The working Briefing Readiness backstage route can update only those narrow record fields. Generated readiness guidance remains derived and separate until an existing saved-record workflow creates a persisted `RepairAction`. These records are not generic work-management records; use them to track governance repair around evidence quality, attribution safety, forecast validation, and executive-story readiness.

## 2026-05-01 Addendum: Outcome Mapping Workbench PASS 1 and PASS 2

> **Legacy MVP Framing**
> Outcome Mapping is the underlying derived audit/projection model. The current screen identity is Briefing Readiness, and `/benefits` is the executive benefit-realization front door.

Outcome Mapping is now a first-class derived view model over the existing
roadmap and value-realization data. It does not introduce a separate KPI
dashboard model and does not require OutcomeLine to own enterprise KPI baselines.

The PASS 1 view model is assembled from:

- `BusinessOutcomeMetric`
- `LeadingOperationalIndicator`
- `ContributionClaim`
- `EvidenceSignal`
- `Program`
- `Initiative`
- `IncrementalValueItem`
- `ValueTemplate`

The grouped `OutcomeMappingResponse` contains:

- `summary`
- `outcomes`
- `gaps`
- `templateRules`
- `coverageMatrix`
- `evidenceLedger`
- `filters`

Outcome cards roll up influenced-by counts, leading indicators, evidence mix,
attribution mix, realization status mix, review flags, linked roadmap records,
contribution claims, strongest evidence signals, and attribution-safe executive
interpretation.

Outcome Map card semantics are intentionally deduped and executive-readable:

- `uniqueProgramCount`, `uniqueInitiativeCount`, `uniqueValueItemCount`,
  `uniqueContributionClaimCount`, and `uniqueEvidenceSignalCount` count stable
  IDs, not repeated claim links.
- Reused evidence signals are aggregated into `strongestEvidenceSignals` with a
  `linkedClaimCount`.
- `evidenceTypeMix` is separate from `signalRoleMix`. Evidence type describes
  proof form such as Measured, Estimated, Observed, or Qualitative. Signal role
  describes how the proof is used, such as Risk Signal, Control Signal,
  Adoption Signal, Readiness Signal, or Financial Signal.
- `contributionTypeMix` is separate from `attributionStrengthMix`.
  Contribution type describes the value mechanism; attribution strength
  describes the causal posture.
- `primaryReviewReadiness`, `reviewWarnings`, `executiveSummary`, and
  `primaryOutcomeChain` are derived display fields for the Outcome Map story
  surface.
- Outcomes with no active contributors remain available outcome areas and carry
  the non-baseline ownership disclaimer.

The Briefing Readiness reframing keeps this projection intact but changes the
default grain. The first read now derives only missing value links that block an
executive review: Program value-story gaps, Initiatives without Value Items,
Value Items without KPI / Metric links, upcoming Value Items without dates,
recent Value Items without business-value statements, and items needing
executive decision. Raw unit, lag type, cadence, evidence type mix, signal role
mix, contribution type mix, attribution strength mix, realization mix, claim
detail, and full linked work remain expanded audit detail. Legacy
`risk_reduction` attribution values are normalized for display as
`Contributing`; `Risk Reduction` remains a contribution type, not an attribution
strength.

Mapping gaps are derived, not stored. PASS 1 detects unmapped value items,
claims without evidence, unknown attribution, forecasted claims without observed
signals, stale evidence, at-risk claims, outcomes with no active contributors,
leading indicators without evidence, missing template defaults, and weak
cross-level alignment.

Future normalization of program-level outcome theses, standalone claim tables,
and standalone evidence ledgers remains compatible with this projection.

PASS 2 adds two derived read-only view model branches:

- `OutcomeMappingCoverageMatrix`: program rows by business outcome columns,
  with strong, emerging, weak, or gap status derived from claim count, evidence
  count, briefing readiness, and review flags.
- `OutcomeMappingEvidenceLedger`: flattened evidence signals with claim,
  outcome, leading-indicator, program, initiative, value-item, source,
  freshness, confidence, strength, and executive-use context.

Neither branch stores KPI deltas or baseline ownership in OutcomeLine. They are
governance views over contribution claims and evidence signals.

PASS 3 extends creation-time suggestion payloads. `ValueSuggestion` may include
`outcomeContributionSuggestion`, a transient recommendation object derived from
the value library, program context, parent outcomes, initiative wording, and KPI
names. When a contributor applies the suggestion, the value drawer creates a
normal `ContributionClaim` draft on the `IncrementalValueItem`; skipping the
suggestion leaves the roadmap item unmapped for later review.

## 2026-05-01 Addendum: BenefitStory v2 Executive Projection

`BenefitStory` is a derived executive view model, not a new source-of-truth
table in this pass. It is built from the outcome-mapping / Briefing Readiness support projection and
groups proof by investment area, aerospace business area, benefit category, and
operating context rather than raw outcome name.

The executive grain is:

Investment -> Operating Context -> Benefit Story -> Evidence Package -> Benefit
Assurance -> Leadership Decision.

BenefitStory v2 is derived, not persisted. Do not add a `benefit_stories`
table for the current implementation; the API assembles these fields from
roadmap/program/initiative/value item data, contribution claims, evidence
signals, outcome metrics, taxonomy/template context, and Roadmap Value
Governance. The projection exists for executive benefit storytelling and
presentation-safe summaries.

### BenefitStory v2 Contract

| Group                  | Field/concept                                                                                                                                                                     | Meaning                                                                        | Source / derived from                                                                             | Executive display note                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Story identity         | `id`, `title`, `executiveSummary`, `benefitStatement`                                                                                                                             | Stable derived story and the plain-language benefit narrative.                 | Deterministic grouping over roadmap contribution/evidence data.                                   | Use as the card identity and first-read story; avoid raw mapping labels.                                      |
| Investment context     | `investmentAreaId`, `investmentAreaName`, `investmentType`, `primaryProgramIds`, `primaryProgramNames`, `linkedInitiativeIds`, `linkedValueItemIds`                               | Which roadmap investments and proof points contribute.                         | Program, initiative, and IncrementalValueItem records.                                            | Show investment/program names before mechanics so leaders know what produced the benefit.                     |
| Operating context      | `businessSegment`, `businessArea`, `benefitCategory`, `benefitType`, `impactedSiteOrLine`, `impactedProgramOrAircraftFamily`, `impactedFleetOrCustomerSegment`, `whereItShowedUp` | Where the benefit appeared operationally and how it should be categorized.     | Business area, taxonomy/template metadata, outcome/indicator context, and evidence wording.       | Prefer aerospace operating language over generic KPI/dashboard language.                                      |
| Claim readiness        | `claimReadinessLane`, `claimReadinessSummary`, `operationalChange`, `neededBeforeClaim`, `primaryInvestmentName`, `supportingContributorNames`, `affectedOperatingArea`           | Executive trust posture, operational so-what, story scope, and missing proof.  | Benefit assurance rules, warning flags, scoped program/value-item evidence, and story definition. | Use lanes to keep claim-ready, validating, and do-not-claim stories visibly separate.                         |
| Evidence package       | `evidenceHighlights`, `operationalImpacts`, `baseline`, `current`, `target`, `timeWindow`, `sourceSystems`, `primarySourceOfTruth`                                                | The proof bundle, units, source credibility, and measurement window.           | EvidenceSignal records, value item evidence summaries, external outcome snapshots when present.   | Display source, unit, and window; do not invent baselines or deltas.                                          |
| Assurance / confidence | `realizationStage`, `confidence`, `benefitAssurance`, `operationsReviewStatus`, `lastReviewedAt`, `reviewCadence`, `reviewWarnings`                                               | Whether the story is realized, forecast, directional, stale, or evidence-weak. | ContributionClaim status/confidence, evidence freshness, review metadata, governance warnings.    | Make confidence and caveats visible before leadership acts on the story.                                      |
| Leadership decision    | `accountableOwner`, `decisionOwner`, `decisionRecommendation`, `decisionRationale`, `nextAction`                                                                                  | Scale/continue/validate/fix posture and next accountable step.                 | Benefit assurance rules, claim status, evidence posture, owner/sponsor context.                   | Executive surfaces should lead with decision posture, not claim counts.                                       |
| Finance validation     | `financialImpact`, `financeValidationStatus`, `financialImpact.stage`, `financialImpact.financeValidated`, `financialImpact.caveat`                                               | Financial benefit status and whether Finance has validated it.                 | Forecast/financial impact fields on derived story evidence and governance context.                | Keep forecast financial values labeled Forecast until Finance validates them.                                 |
| Audit drillback        | `linkedOutcomeIds`, `linkedLeadingIndicatorIds`, `linkedContributionClaimIds`, `linkedValueItemIds`                                                                               | Traceability back to the governance source data.                               | Outcome metrics, leading indicators, claims, evidence, and value-item IDs.                        | Keep drillback available through Briefing Readiness backstage support; do not expose mechanics on clean executive routes. |

Core fields:

- `title`, `executiveSummary`, and `benefitStatement`
- investment area, investment type, primary programs, linked initiatives, and
  linked value items
- business segment, business area, benefit category, and benefit type
- where the benefit showed up operationally
- operational change, claim-readiness lane, missing-proof line, primary
  investment, supporting contributors, and affected operating area
- realization stage, confidence, and benefit assurance
- deduped `evidenceHighlights` with evidence type, source credibility,
  freshness, time window, linked-record reuse wording, comparison context, and
  concentration-risk flag
- operational impacts and optional financial impact
- source systems and primary source of truth
- finance validation status and operations review status
- leadership decision recommendation, rationale, and next action
- linked outcome, leading indicator, and source mapping IDs for audit drillback

`BenefitSummary` contains headline impacts, portfolio counts, benefit area
summaries, top stories, and attention items. Headline impacts must be backed by
evidence highlights. Forecast financial values remain forecast until Finance
validates them. Operational benefit and financial benefit are deliberately
separate so OutcomeLine does not imply realized dollars from operational evidence
alone.

Benefit Stories are derived from scoped roadmap work, not from the static
outcome catalog. A story requires matching contribution claims or matching
evidence signals; catalog-level outcome definitions are only context for audit
drillback and must not create executive-ready cards on their own.

Implementation note: the shared contract keeps backward-compatible display
aliases while exposing the preferred BenefitStory v2 fields. Headline impacts
include `linkedBenefitStoryId`, confidence, assurance, realization stage, and an
optional forecast marker. Benefit area summaries include `businessArea` and
cover all eight aerospace executive benefit areas, even when an area has no
active story yet. Financial impact summaries carry `stage` and
`financeValidated`; forecast working-capital values remain `stage: Forecast` and
`financeValidated: false`.

## 2026-05-01 Addendum: Seeded Aerospace Value Story Structure

Demo seed data now treats each major program as a coherent aerospace value story:

- Program: owns the operational domain and the expected executive outcomes.
- Initiative: describes the mechanism of change and carries inherited outcome suggestions from the program or parent initiative.
- Incremental value item: captures the specific proof point or expected operational improvement.
- Contribution claim: links the work to one primary Business Outcome Metric and one primary Leading Operational Indicator, with optional supporting links.
- Evidence signal: stores measured, estimated, qualitative, risk, adoption, or realization-review evidence.

Major seeded programs cover Production Completion Readiness, Material Readiness and Supply Constraints, MRB, BFE, and Working Capital Readiness, Manufacturing Engineering Response, MRO and AOG Service Readiness, and Factory Machine Readiness.

Seeded claims use conservative attribution by default. Most claims are `contributing`, `enabling`, or `risk_reduction`; `direct` is reserved for evidence that clearly supports direct operational ownership. Realization status is explicit and usually `forecasted`, `in_progress`, `partially_realized`, or `validated`.

OutcomeLine does not seed random enterprise KPI baselines or arbitrary `+X.X` primary KPI values. Enterprise outcomes can have external snapshots when the source system is known, but most demo proof lives in Evidence Signals such as Blocked WIP Aging, Material Availability at Start of Work, MRB Disposition Cycle Time, AOG Engineering Response Time, or Critical Machine Connectivity.

## 2026-05-01 Addendum: Suggestion Persistence Defaults

New value items may persist a generated contribution-claim draft when a user creates them from a value-library template or category. The draft stores:

- likely Business Outcome Metric
- likely Leading Operational Indicator
- contribution type
- attribution strength
- evidence type and unit suggestions
- claim summary, value hypothesis, and leadership interpretation
- review cadence and next review date

New initiatives do not require KPI linking before save. The create workflow may show inherited or recommended outcome links from the selected program, selected parent initiative, value-library category, or initiative text, but those suggestions remain editable and optional.

Legacy KPI/value measure records remain backward compatible. Old KPI names and tags map to Leading Operational Indicators where possible; old value categories map to likely Business Outcome Metrics; legacy impact scores may be preserved only as `legacyImpactIndex` or secondary visual emphasis.

## 2026-05-01 Addendum: Outcome-Assisted Value Item Authoring

The value item drawer now uses the same contribution-claim persistence model for
accepted or edited outcome suggestions. The mapping remains optional:

- accepting a suggestion creates a `ValueItemContributionClaim` draft on the
  value item payload
- editing the suggestion updates the same draft fields before save
- skipping leaves `contributionClaims` empty and does not block the value item
- editing an existing mapped value item updates the matching outcome claim
  instead of creating duplicate claims

Suggested evidence types, source systems, and unit options are display defaults
for assisted authoring. They are persisted only when the contributor creates a
claim or evidence signal field supported by the current value-item payload.
Program-level and initiative-level outcome planning remain future passes.
