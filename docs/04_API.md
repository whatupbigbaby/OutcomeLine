# OutcomeLine - API Contract And Backend Service Breakdown

## Agent Use

Use this document when changing REST endpoints, DTOs, backend projections, service behavior, or repository contracts. Always verify implementation in `apps/api/src/value-trak.controller.ts`, `apps/api/src/value-trak.service.ts`, `apps/api/src/repositories/*`, `packages/types/src/index.ts`, and `apps/web/src/app/core/api.service.ts`.

Update this document when API shape, query parameters, response projections, repository expectations, or frontend route dependencies change. Preserve in-memory and PostgreSQL repository parity.

## Current Implemented API Shape

Current implementation is a NestJS REST API under `/api/v1` with controller/service/repository layering. `ValueTrakRepository` has in-memory and PostgreSQL implementations; preserve parity when changing behavior.

Frontend API base URL configuration:

- Local development defaults to `http://localhost:3000/api/v1` through `apps/web/src/environments/environment.ts`.
- Production/demo builds default to same-origin `/api/v1` through `apps/web/src/environments/environment.prod.ts`, which works with a reverse proxy or colocated API.
- Deployed shells can override the base URL without rebuilding source by replacing `apps/web/public/value-trak-config.js` in the served artifact with:

```js
window.__VALUE_TRAK_CONFIG__ = {
  apiBaseUrl: "https://api.example.com/api/v1",
};
```

The web API client resolves runtime config first, then Angular environment config, then the local demo default. Tests should inject `VALUE_TRAK_API_BASE_URL` rather than depend on developer-machine configuration.

High-use implemented projections:

- `GET /api/v1/roadmap/timeline`
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/benefits/summary`
- `GET /api/v1/benefits/trends`
- `GET /api/v1/outcome-mapping`
- `POST /api/v1/outcome-mapping/suggest-value-item`
- `GET/POST/PATCH /api/v1/repair-actions`, `POST /api/v1/repair-actions/:id/reviews`
- `POST /api/v1/suggestions/value-items`
- Program, initiative, value-item, taxonomy/template, KPI compatibility, and saved-view CRUD routes documented below.

## Currently Implemented API Surface

This table is the current implementation contract. It is sourced from `apps/api/src/value-trak.controller.ts`, `apps/api/src/value-trak.service.ts`, and `apps/web/src/app/core/api.service.ts`.

| Route                                                                                                                                                                     | Purpose                                                                                                    | Primary controller/service                                                                                              | Current frontend consumers                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/v1/auth/login`, `GET /api/v1/auth/me`                                                                                                                          | Demo login and current-user shell identity                                                                 | `AuthController` -> `login`, `currentUser`                                                                              | Login, app shell                                                                                                                                                           |
| `GET /api/v1/business-areas`                                                                                                                                              | Seeded business-area reference data                                                                        | `BusinessAreasController` -> `listBusinessAreas`                                                                        | Timeline, Scorecard, Initiatives, Program Gallery/Detail, Library, Search, Review Pack                                                                                     |
| `GET/POST/PATCH /api/v1/programs`, `GET /api/v1/programs/:id`                                                                                                             | Program list, creation, update, and Program Detail workspace                                               | `ProgramsController` -> `listPrograms`, `createProgram`, `getProgramDetail`, `updateProgram`                            | Timeline, Program Gallery, Program Detail, Initiatives, Library, Search, Scorecard, Review Pack                                                                            |
| `GET/POST/PATCH /api/v1/initiatives`, `GET /api/v1/initiatives/:id`, `GET /api/v1/initiatives/:id/value-items`                                                            | Initiative browse/create/update/detail and initiative-scoped value items                                   | `InitiativesController` -> `listInitiatives`, `createInitiative`, `updateInitiative`, `getInitiative`, `listValueItems` | Timeline, Initiatives, Program Detail, Library, Search                                                                                                                     |
| `GET/POST/PATCH /api/v1/value-items`                                                                                                                                      | Incremental Value Item browse/create/update, including contribution/evidence payloads                      | `ValueItemsController` -> `listValueItems`, `createValueItem`, `updateValueItem`                                        | Timeline, value drawer, Executive Scorecard, Program Gallery/Detail, Library, Search                                                                                       |
| `PATCH /api/v1/value-items/:valueItemId/contribution-claims/:claimId/review`, `POST/PATCH /api/v1/value-items/:valueItemId/contribution-claims/:claimId/evidence-signals` | Narrow value-story governance edits for claim review fields and evidence source/strength updates           | `ValueItemsController` -> `patchClaimReview`, `addEvidenceSignal`, `patchEvidenceSignal`                                | Briefing Readiness backstage API service methods; persisted repair-action follow-up paths                                                                                  |
| `GET /api/v1/roadmap/timeline`                                                                                                                                            | Program -> initiative -> value marker timeline projection                                                  | `RoadmapController` -> `timeline`                                                                                       | Timeline, presentation/capture timeline, Executive Scorecard, Review Pack                                                                                                  |
| `GET/POST/PATCH /api/v1/value-categories`, `GET /api/v1/value-categories/:id/subtypes`                                                                                    | Value category taxonomy and category-scoped subtypes                                                       | `ValueLibraryController` -> `listCategories`, `createCategory`, `updateCategory`, `listSubTypes`                        | Timeline/value drawer, Library, Program Detail, Search, Scorecard                                                                                                          |
| `GET/POST/PATCH /api/v1/value-subtypes`                                                                                                                                   | Value subtype taxonomy                                                                                     | `ValueLibraryController` -> `listSubTypes`, `createSubType`, `updateSubType`                                            | Timeline/value drawer, Library, Program Detail                                                                                                                             |
| `GET/POST/PATCH /api/v1/value-templates`, `POST /api/v1/value-templates/:id/duplicate`, `POST /api/v1/value-templates/:id/value-items`                                    | Managed value-library templates, duplication, and template-to-value-item snapshots                         | `ValueLibraryController` -> template and snapshot methods                                                               | Library, Timeline/value drawer, Program Detail                                                                                                                             |
| `POST /api/v1/suggestions/value-items`                                                                                                                                    | Business-language suggestions with optional outcome contribution suggestion                                | `SuggestionsController` -> `generateSuggestions`                                                                        | Timeline value drawer, outcome-assisted authoring                                                                                                                          |
| `GET /api/v1/kpis`                                                                                                                                                        | Legacy-compatible KPI/operational-measure reference data                                                   | `KpisController` -> `listKpis`                                                                                          | Timeline, Program Gallery/Detail, Library, Search                                                                                                                          |
| `GET /api/v1/dashboard/summary`                                                                                                                                           | Executive Scorecard rollup projection                                                                      | `DashboardController` -> `dashboard`                                                                                    | `/dashboard`, `/dashboard/executive`, `/executive-scorecard`, `/presentation/dashboard`, `/capture/dashboard`, Review Pack                                                 |
| `GET /api/v1/benefits/summary`                                                                                                                                            | Executive Benefit Summary / BenefitStory v2 projection                                                     | `BenefitsController` -> `benefitSummary`                                                                                | `/benefits`, `/presentation/benefits`, `/capture/benefits`                                                                                                                 |
| `GET /api/v1/benefits/trends`                                                                                                                                             | Forecast-vs-actual Benefit Realization Trends projection from value items and evidence                     | `BenefitsController` -> `trends`                                                                                        | `/benefits/trends`, `/presentation/benefits/trends`, `/capture/benefits/trends`                                                                                            |
| `GET /api/v1/outcome-mapping`                                                                                                                                             | Outcome-mapping audit projection used by Briefing Readiness backstage support                              | `OutcomeMappingController` -> `outcomeMapping`                                                                          | `/outcome-mapping`                                                                                                                                                         |
| `POST /api/v1/outcome-mapping/suggest-value-item`                                                                                                                         | Deterministic outcome-mapping suggestion for value-item authoring                                          | `OutcomeMappingController` -> `suggestValueItemOutcomeMapping`                                                          | Timeline value drawer, outcome-assisted authoring                                                                                                                          |
| `GET/POST/PATCH /api/v1/repair-actions`, `POST /api/v1/repair-actions/:id/reviews`                                                                                        | Persisted governance repair records tied to evidence, attribution, forecast validation, and review defects | `RepairActionsController` -> `list`, `create`, `update`, `recordReview`                                                 | `/outcome-mapping` saved-record visibility plus compact review-owner, next-proof-date, review-note, resolve, and reopen controls; `ValueTrakApi` governance repair methods |
| `GET/POST/PATCH/DELETE /api/v1/saved-views`                                                                                                                               | Saved cadence view list/create/update/delete                                                               | `SavedViewsController` -> saved-view service methods                                                                    | Timeline, Review Pack, presentation/capture links                                                                                                                          |
| `GET /api/v1/health`, `GET /api/v1/version`                                                                                                                               | Local health/version and repository-mode diagnostics                                                       | `HealthController`                                                                                                      | Development and smoke checks                                                                                                                                               |

Projection ownership:

- Timeline density is frontend-led over the timeline response.
- Executive Scorecard uses dashboard/timeline/value projections but must not become a score-first KPI dashboard.
- Executive Benefit Summary derives BenefitStory output from roadmap, contribution, and evidence data; forecast financial values remain forecast until finance validation is explicit.
- Briefing Readiness is the executive-facing support screen over the derived outcome-mapping audit projection. It must not imply OutcomeLine owns enterprise KPI baselines.
- Persisted repair actions are governance records for value-story defects, not generic work management. Keep review owner, next proof date, review notes, resolve/reopen, claim-review patches, and evidence edits tied to evidence quality, attribution safety, forecast validation, and briefing readiness.

Contributor write-path behavior:

- `POST/PATCH /api/v1/initiatives` service-validates program and business-area references, date order, same-program parent/child links, hierarchy loops, and moving parent initiatives that still have children before either repository writes.
- `POST/PATCH /api/v1/value-items` service-validates initiative, value category, optional subtype/category alignment, optional source template when supplied, KPI tag IDs, Impact Index range, and timing rules before either repository writes.
- `PATCH /api/v1/value-items/:id` is partial: omitted fields are preserved. Passing `null` for `sourceTemplateId` or `valueSubTypeId` clears those optional links; clearing `sourceTemplateId` also clears stored source-template snapshot metadata so in-memory and PostgreSQL paths stay aligned.
- Refresh after contributor writes should use the existing read APIs: `GET /api/v1/programs/:id` for Program Detail, `GET /api/v1/initiatives` plus `GET /api/v1/value-items` for Initiative Catalog/Timeline/Library, or `GET /api/v1/initiatives/:id/value-items` when an initiative-scoped value list is enough.

Repair-action maturity details:

- `GET /api/v1/repair-actions` accepts `scopeType`, `scopeId`, `status`, and `includeResolved=true`; resolved records are hidden by default.
- `POST /api/v1/repair-actions` creates a saved governance record and sets `status: assigned` when `ownerName` is supplied.
- `PATCH /api/v1/repair-actions/:id` supports narrow updates for `ownerName`, `dueDate`, `status`, priority/context text, and an optional `note`. Owner changes, due-date notes, resolve, and reopen append audit events in both in-memory and PostgreSQL repositories.
- `POST /api/v1/repair-actions/:id/reviews` records a review note and can move the record to `assigned`, `in_review`, or `resolved`.
- `resolvedAt` and `reopenedAt` are persisted fields. Reopening clears `resolvedAt` so the record reappears in unresolved governance lists.

## Future / Reference Endpoint Inventory Boundary

Older endpoint inventory sections below include future/admin-oriented endpoints and examples. Any route not listed in the implemented table above, or not present in `apps/api/src/value-trak.controller.ts`, is future/reference only. Preserve those notes as roadmap context; do not treat them as live API contract without verifying code and frontend consumers.

## Purpose of This Document

This document defines the MVP backend architecture and API contract so the coding team can implement the application end-to-end with:

- clean service boundaries
- predictable REST APIs
- enterprise-friendly extensibility
- support for the roadmap, value tracking, dashboard, and admin workflows

This is a **REST-first design** for MVP. It is intentionally simple, modular, and ready for later enterprise enhancements such as SSO, audit depth, AI-assisted suggestions, and external integrations.

---

# 1. Backend Architecture Goals

The backend must support:

1. secure user authentication and role-based access
2. initiative CRUD
3. incremental value item CRUD
4. value taxonomy and template retrieval
5. suggestion support for business-friendly value wording
6. KPI mapping
7. dashboard aggregation
8. auditability and admin governance

The backend should be designed so it can later support:

- SAML / OIDC / AD integration
- cloud or on-prem deployment
- containerization
- multiple relational databases
- external PPM / ERP / BI integrations
- optional AI/LLM-powered translation services

---

# 2. Recommended MVP Backend Stack

## Recommended Direction

- Node.js
- TypeScript
- REST API
- modular service architecture
- PostgreSQL default database
- ORM or query layer with abstraction for future portability

## Recommended Framework

Preferred:

- NestJS for modularity, DTO validation, guards, and enterprise structure

Acceptable:

- Express + structured modular architecture

## Supporting Components

- validation layer
- role-based authorization guards
- centralized error handler
- structured logging
- environment-based config
- migration tooling
- OpenAPI / Swagger docs

## Current MVP Persistence Model

The implemented vertical slice uses a repository/data-access layer behind the Nest service boundary.

- PostgreSQL is the primary runtime path when `DATABASE_URL` is configured.
- The in-memory repository remains available as a local/demo fallback when no database config is present or Postgres is unavailable.
- Program is a first-class persisted parent entity: Program -> Initiative -> IncrementalValueItem.
- Contribution claims and evidence signals are first-class repository persistence records, but existing value-item responses still embed `contributionClaims[]` with nested `evidenceSignals[]` so the current web app and projections stay backwards-compatible.
- Dashboard and timeline endpoints are query projections over the repository layer, not hardcoded UI fixtures.

---

# 3. API Design Principles

## Principles

- use `/api/v1` versioning from day one
- keep contracts consistent and typed
- return business-friendly payloads for UI use
- support filtering and pagination where needed
- keep create/update APIs explicit and predictable
- avoid exposing raw DB structure directly
- reserve async/event-driven internals for future phases

## Base URL

`/api/v1`

## Common Response Pattern

All responses should use a consistent envelope.

### Success Response Shape

```json
{
  "data": {},
  "meta": {},
  "errors": []
}
Error Response Shape
{
  "data": null,
  "meta": {},
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "message": "Needle Mover Score must be between 0.0 and 10.0",
      "field": "impactScore"
    }
  ]
}
4. Security and Access Model
MVP Access Model
authenticated users only
RBAC with roles:
admin
contributor
viewer
Permissions Overview
Admin
full CRUD across all entities
manage taxonomy, templates, KPIs, users, settings
Contributor
create/edit initiatives
create/edit value items
view dashboards and libraries
add evidence/notes
Viewer
read-only access to roadmap, dashboard, initiative detail, value detail
Future Enterprise Auth Readiness

Design the auth module so it can later support:

local auth for MVP
SAML SSO
OIDC
Entra ID / Okta / AD integration
5. Backend Service Modules
5.1 Auth Service
Responsibilities
login/session handling
current user resolution
role loading
token validation or secure session validation
future SSO integration abstraction
Core Operations
login
logout
get current user
refresh session/token
map external identity to internal user record
5.2 User and Role Service
Responsibilities
retrieve users
retrieve roles
manage role assignments
support admin user management later
Core Operations
list users
get user by id
assign roles
deactivate/reactivate user
5.3 Program Service
Responsibilities
program list/create
program-level rollups
parent grouping for initiatives
timeline swimlane assembly
Core Operations
list programs with value rollups
create program
get program summary
list initiatives by program
5.3 Initiative Service
Responsibilities
initiative CRUD
filtering and search
initiative summaries
initiative detail assembly
initiative-to-value relationships
Core Operations
create initiative
update initiative
archive initiative
get initiative detail
list initiatives with filters
list initiative summary cards

Timeline Edit Mode uses the existing initiative write contracts:

- `POST /api/v1/initiatives` for staged new initiatives
- `PATCH /api/v1/initiatives/:id` for staged date updates

The client submits created initiatives before value item creates so locally drafted initiative IDs can be reconciled to persisted IDs.
5.4 Value Item Service
Responsibilities
create/edit/delete incremental value items
validate scoring and dates
map to categories/templates
link to KPIs
power timeline rendering
support evidence and notes
Core Operations
create value item
update value item
soft delete value item
get value item detail
list value items by initiative
list value items by filter
list timeline-ready value items

Timeline Edit Mode uses the existing value item write contracts:

- `POST /api/v1/value-items` for staged new value moments
- `PATCH /api/v1/value-items/:id` for staged marker date updates

Drag interactions must not call these endpoints continuously. The timeline client batches local edits and writes only after Save changes.

Value realization workflow data is accepted on the same value item contracts as `contributionClaims`. Each claim may include embedded evidence signals and revision history, and value-item responses continue returning that embedded shape for web compatibility. In-memory and PostgreSQL repositories now persist claims and evidence as first-class backing records and assemble the existing DTO shape at the repository boundary; the narrow claim-review/evidence endpoints remain the only public write surface.
5.5 Value Library Service
Responsibilities
serve categories, subtypes, templates
search/filter templates
support admin taxonomy management
supply UI pick-lists and reusable templates
Core Operations
list categories
list subtypes by category
list templates
get template detail
create/update template
create/update category and subtype
5.6 Suggestion Service
Responsibilities
translate technical/project wording into business-friendly phrasing
suggest categories
suggest subtype matches
suggest KPI mappings
MVP Design Direction

This can be implemented initially as:

rules-based suggestion engine
taxonomy keyword mapping
phrase library with ranking

Later it can be enhanced with:

AI/LLM provider
prompt templates
domain tuning by industry
Core Operations
generate business value suggestions from input context
rank suggestions
return draft titles, outcome statements, categories, KPIs
5.7 KPI Service
Responsibilities
KPI CRUD
KPI lookup for mapping
KPI-to-value reporting
KPI contribution summaries
Core Operations
list KPIs
get KPI detail
create/update KPI
attach/detach KPI to value item
get KPI contribution summary
5.8 Dashboard Aggregation Service
Responsibilities
compute roll-up metrics
return dashboard summaries
aggregate trend data
support filtered analytics views
Core Operations
get home dashboard summary
get value trend
get Needle Mover profile
get category distribution
get top initiatives
get KPI alignment summary
5.9 Search Service
Responsibilities
global search across initiatives, value items, templates, KPIs
fast filtered retrieval
support UI quick navigation
Core Operations
perform global search
return typed result groups
support filters and ranking
5.10 Evidence and Notes Service
Responsibilities
add supporting notes/evidence to value items
retrieve evidence history
preserve credibility context for value claims
Core Operations
add evidence note
list evidence notes for value item
delete note if permitted
5.11 Audit Service
Responsibilities
record create/update/archive/delete actions
provide admin or detail-view audit visibility
support future compliance needs
Core Operations
write audit record
list audit history by entity
filter audit events

> **Legacy MVP Framing**
> Admin configuration below is future/reference service planning. Current implementation has basic Settings plus managed-library taxonomy/template workflows; it is not a mature enterprise admin console.

5.12 Admin Configuration Service
Responsibilities
manage system settings
manage business areas
manage taxonomy defaults
manage seed/config data in a governed way
Core Operations
get system settings
update system settings
list business areas
create/update business area
6. Internal Layered Backend Structure

Recommended backend layering:

Controller Layer

Handles:

routes
request/response DTOs
auth guards
validation errors
status codes
Service Layer

Handles:

business rules
orchestration
entity validation
cross-module coordination
Repository / Data Access Layer

Handles:

DB queries
persistence
filtering and pagination implementation
DB portability abstraction
Mapper / DTO Layer

Handles:

domain-to-response mapping
response flattening for UI
internal model isolation
Infrastructure Layer

Handles:

logging
config
auth provider integration
database client
caching later if needed

## Future / Reference Endpoint Inventory

> **Legacy MVP Framing**
> The following endpoint catalog mixes implemented routes with planned enterprise/admin/search/audit/export-style inventory. The implemented endpoint table near the top of this document is authoritative for current code.

7. API Endpoint Inventory
7.1 Auth Endpoints
POST /api/v1/auth/login

Authenticate with local auth for MVP.

Request
{
  "email": "user@company.com",
  "password": "example-password"
}
Response
{
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@company.com",
      "displayName": "Jane Doe",
      "roles": ["contributor"]
    },
    "token": "jwt-or-session-token"
  },
  "meta": {},
  "errors": []
}
POST /api/v1/auth/logout

Ends session or invalidates token.

Response
{
  "data": {
    "success": true
  },
  "meta": {},
  "errors": []
}
GET /api/v1/auth/me

Returns the current authenticated user.

Response
{
  "data": {
    "id": "uuid",
    "email": "user@company.com",
    "displayName": "Jane Doe",
    "roles": ["admin"],
    "isActive": true
  },
  "meta": {},
  "errors": []
}
7.2 User and Role Endpoints
GET /api/v1/users

Admin-only or restricted.

Query Parameters
search
page
pageSize
isActive
GET /api/v1/users/:id
PATCH /api/v1/users/:id/roles

Update user roles.

Request
{
  "roleKeys": ["viewer", "contributor"]
}
PATCH /api/v1/users/:id/status

Activate/deactivate user.

Request
{
  "isActive": false
}
7.3 Business Area Endpoints
GET /api/v1/business-areas
GET /api/v1/business-areas/:id
POST /api/v1/business-areas

Admin-only.

Request
{
  "name": "Manufacturing Operations",
  "code": "MFG",
  "description": "Manufacturing-focused business domain"
}
PATCH /api/v1/business-areas/:id
7.4 Program Endpoints
GET /api/v1/programs

Returns persisted programs with rollups for value item count and average Needle Mover Score.

Response
{
  "data": [
    {
      "id": "uuid",
      "name": "MRO and AOG Service Readiness",
      "description": "Reduce AOG response friction across service engineering, repair readiness, and urgent support queues.",
      "businessAreaId": "uuid",
      "sponsorName": "VP Service Operations",
      "startDate": "2026-01-01",
      "endDate": "2026-12-31",
      "valueItemCount": 5,
      "averageImpactScore": 4
    }
  ],
  "meta": {},
  "errors": []
}

POST /api/v1/programs

Create a top-level persisted program.

Request
{
  "name": "Production Completion Readiness",
  "description": "Make production blockers and completion readiness easier to act on.",
  "businessAreaId": "uuid",
  "sponsorName": "VP Manufacturing",
  "startDate": "2026-01-15",
  "endDate": "2026-12-15"
}

7.5 Initiative Endpoints
GET /api/v1/initiatives

Returns filtered initiative list.

Query Parameters
search
programId
programIds
businessAreaId
ownerUserId
status
initiativeType
startDateFrom
startDateTo
page
pageSize
sortBy
sortOrder
Response
{
  "data": [
    {
      "id": "uuid",
      "title": "Spare Parts Visibility Upgrade",
      "initiativeType": "enhancement",
      "status": "in_progress",
      "businessArea": {
        "id": "uuid",
        "name": "Supply Chain"
      },
      "owner": {
        "id": "uuid",
        "displayName": "Alex Smith"
      },
      "startDate": "2026-04-01",
      "endDate": "2026-08-30",
      "valueItemCount": 4,
      "averageImpactScore": 3.75
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 25,
    "total": 42
  },
  "errors": []
}
POST /api/v1/initiatives

Create initiative.

Request
{
  "programId": "uuid",
  "title": "Spare Parts Visibility Upgrade",
  "shortTitle": "Parts Visibility",
  "description": "Improve tracking and visibility of critical MRO spare parts",
  "initiativeType": "enhancement",
  "status": "planned",
  "businessAreaId": "uuid",
  "ownerUserId": "uuid",
  "sponsorName": "VP Supply Chain",
  "beneficiarySummary": "MRO planners and field support teams",
  "startDate": "2026-05-01",
  "endDate": "2026-10-31",
  "tagIds": ["uuid1", "uuid2"]
}
GET /api/v1/initiatives/:id

Returns detail plus summary info.

Response
{
  "data": {
    "id": "uuid",
    "title": "Spare Parts Visibility Upgrade",
    "description": "Improve tracking and visibility of critical MRO spare parts",
    "initiativeType": "enhancement",
    "status": "planned",
    "businessArea": {
      "id": "uuid",
      "name": "Supply Chain"
    },
    "owner": {
      "id": "uuid",
      "displayName": "Alex Smith"
    },
    "startDate": "2026-05-01",
    "endDate": "2026-10-31",
    "tags": [
      { "id": "uuid", "name": "MRO" }
    ],
    "valueItemsSummary": {
      "count": 3,
      "averageImpactScore": 4
    }
  },
  "meta": {},
  "errors": []
}
PATCH /api/v1/initiatives/:id

Partial update.

Implemented for the live timeline edit popup. Supported MVP fields include `title`, `shortTitle`, `status`, `beneficiarySummary`, `startDate`, and `endDate`; omitted fields are preserved. Updating `startDate` or `endDate` shifts/stretches the initiative duration bar after the roadmap timeline refreshes.

DELETE /api/v1/initiatives/:id

Soft archive/delete behavior.

Request

Optional:

{
  "mode": "archive"
}
GET /api/v1/initiatives/:id/value-items

List value items linked to one initiative.

7.5 Value Item Endpoints
GET /api/v1/value-items

Returns filtered list of value items.

Query Parameters
initiativeId
valueCategoryId
valueSubTypeId
impactScore
beneficiaryType
quantificationType
businessAreaId
programId
programIds
kpiId
startDateFrom
startDateTo
page
pageSize
sortBy
sortOrder
POST /api/v1/value-items

Create incremental value item.

`impactScore` is the current wire-field name for the Needle Mover Score. It accepts decimal values from 0.0 through 10.0 and should be sent/displayed at one decimal place. The UI labels this field as `Needle Mover Score`.

Request
{
  "initiativeId": "uuid",
  "sourceTemplateId": "uuid",
  "valueCategoryId": "uuid",
  "valueSubTypeId": "uuid",
  "title": "Improved spare parts availability visibility",
  "outcomeStatement": "MRO teams can now identify shortages and part delays earlier, reducing reactive coordination and service disruption risk.",
  "technicalInputSummary": "Implemented parts status dashboard and supplier feed integration",
  "impactScore": 7.5,
  "quantificationType": "qualitative",
  "confidenceLevel": "medium",
  "beneficiaryType": "supply_chain",
  "startDate": "2026-06-01",
  "endDate": null,
  "isPointInTime": true,
  "evidenceSummary": "Pilot users reported faster identification of part constraints",
  "notes": "Initial rollout to one service region",
  "kpiIds": ["uuid1", "uuid2"]
}
Response
{
  "data": {
    "id": "uuid",
    "initiativeId": "uuid",
    "title": "Improved spare parts availability visibility",
    "outcomeStatement": "MRO teams can now identify shortages and part delays earlier, reducing reactive coordination and service disruption risk.",
    "impactScore": 7.5,
    "impactLabel": "High impact",
    "startDate": "2026-06-01",
    "endDate": null,
    "isPointInTime": true,
    "linkedKPIs": [
      { "id": "uuid1", "kpiName": "Stockout Rate" }
    ]
  },
  "meta": {},
  "errors": []
}
GET /api/v1/value-items/:id

Get detail.

PATCH /api/v1/value-items/:id

Update incremental value item.

Implemented for the live timeline value milestone edit popup. Supported MVP fields include `title`, `outcomeStatement`, `startDate`, `impactScore`, `valueCategoryId`, and `valueSubTypeId`; omitted fields are preserved. Updating `startDate` moves the milestone marker on the timeline after refresh.

DELETE /api/v1/value-items/:id

Soft delete.

GET /api/v1/value-items/:id/evidence-notes

List notes/evidence.

POST /api/v1/value-items/:id/evidence-notes

Add note.

Request
{
  "noteType": "evidence",
  "noteText": "Regional service planners indicated that shortage identification is happening earlier than before the dashboard rollout.",
  "sourceReference": "pilot-feedback-session-01"
}
PATCH /api/v1/value-items/:id/kpis

Replace KPI mappings.

Request
{
  "kpiIds": ["uuid1", "uuid3"]
}
7.6 Timeline / Roadmap Endpoints
GET /api/v1/roadmap/timeline

Returns roadmap data shaped for timeline rendering.

Query Parameters
view = quarter | half_year | year | two_year
startDate
endDate
businessAreaId
programId
programIds
ownerUserId
valueCategoryId
impactScore
initiativeStatus
preset = full | value_focus | recent_wins | upcoming | presentation
displayMode = full | value_focus | recent_wins | upcoming | presentation
recentWindowDays
upcomingWindowDays

`preset` is the preferred query parameter. `displayMode` remains supported as a backwards-compatible alias.

`programIds` is the preferred multi-program filter shape and should be a stable comma-separated list of program IDs. `programId` remains accepted for backward compatibility, including repeated `programId` query params from older links. When both are present, the API treats them as one selected set.

Default story windows:
- recent value = value item `startDate` in the last 90 days through today
- upcoming value = value item `startDate` in the next 180 days after today

When `startDate` and `endDate` are omitted, the live roadmap timeline uses a rolling default horizon of today minus one year through today plus three years. Saved cadence views should serialize explicit dates so recurring review packs remain stable.

Response
{
  "data": {
    "timeWindow": {
      "startDate": "2026-01-01",
      "endDate": "2026-12-31",
      "view": "quarter"
    },
    "preset": "full",
    "storyWindow": {
      "today": "2026-04-17",
      "recentWindowDays": 90,
      "upcomingWindowDays": 180,
      "recentStartDate": "2026-01-17",
      "recentEndDate": "2026-04-17",
      "upcomingStartDate": "2026-04-18",
      "upcomingEndDate": "2026-10-14"
    },
    "programs": [
      {
        "id": "uuid",
        "name": "MRO and AOG Service Readiness",
        "startDate": "2026-04-01",
        "endDate": "2026-10-31",
        "valueItemCount": 4,
        "averageImpactScore": 3.75,
        "initiatives": [
          {
            "id": "uuid",
            "title": "Spare Parts Visibility Upgrade",
            "status": "in_progress",
            "startDate": "2026-04-01",
            "endDate": "2026-10-31",
            "valueMarkers": [
              {
                "id": "uuid",
                "title": "Improved shortage visibility",
                "startDate": "2026-06-01",
                "endDate": null,
                "impactScore": 7.5,
                "valueCategoryName": "Supply Chain",
                "timing": "upcoming"
              }
            ]
          }
        ]
      }
    ]
  },
  "meta": {},
  "errors": []
}
7.7 Value Library Endpoints
GET /api/v1/value-categories

List categories.

GET /api/v1/value-categories/:id/subtypes

List subtypes for one category.

GET /api/v1/value-templates

List/search templates.

Query Parameters
search
valueCategoryId
valueSubTypeId
industryScope
functionalScope
isActive
page
pageSize
GET /api/v1/value-templates/:id

Template detail.

POST /api/v1/value-templates

Admin create.

Request
{
  "valueCategoryId": "uuid",
  "valueSubTypeId": "uuid",
  "templateName": "Improved supplier delay visibility",
  "shortLabel": "Supplier visibility",
  "defaultTitle": "Improved visibility into supplier delays",
  "defaultOutcomeStatement": "Teams can identify supplier delays earlier and act sooner to reduce planning disruption.",
  "defaultQuantificationType": "qualitative",
  "defaultBeneficiaryType": "supply_chain",
  "suggestedKpiKeywords": ["supplier", "delay", "planning", "on-time delivery"],
  "industryScope": "aerospace",
  "functionalScope": "supply_chain"
}
PATCH /api/v1/value-templates/:id
POST /api/v1/value-categories

Admin create category.

PATCH /api/v1/value-categories/:id
POST /api/v1/value-subtypes

Admin create subtype.

PATCH /api/v1/value-subtypes/:id
7.8 Suggestion Endpoints
POST /api/v1/suggestions/value-items

Generate business-friendly suggestions from technical input.

Request
{
  "initiativeTitle": "Supplier Feed Integration",
  "initiativeDescription": "Integrate supplier shipment and shortage feeds into one dashboard for planners and service teams",
  "businessAreaId": "uuid",
  "targetUsers": ["MRO planners", "field support"],
  "technicalInputSummary": "Built a dashboard and data integration layer for supplier delivery and shortage visibility"
}
Response
{
  "data": {
    "suggestions": [
      {
        "rank": 1,
        "suggestedTitle": "Improved visibility into supplier delays and shortages",
        "suggestedOutcomeStatement": "Planning and service teams can identify supplier issues earlier, reducing reactive coordination and improving response planning.",
        "suggestedValueCategory": {
          "id": "uuid",
          "name": "Supply Chain"
        },
        "suggestedValueSubType": {
          "id": "uuid",
          "name": "Supplier Visibility"
        },
        "suggestedKPIs": [
          {
            "id": "uuid",
            "kpiName": "Supplier On-Time Delivery"
          }
        ],
        "confidence": "medium"
      }
    ]
  },
  "meta": {},
  "errors": []
}
7.9 KPI Endpoints
GET /api/v1/kpis

List/search KPIs.

Query Parameters
search
businessAreaId
isActive
page
pageSize
POST /api/v1/kpis

Admin create.

GET /api/v1/kpis/:id
PATCH /api/v1/kpis/:id
GET /api/v1/kpis/:id/value-items

List linked value items.

GET /api/v1/kpis/:id/summary

Return KPI contribution overview.

Response
{
  "data": {
    "id": "uuid",
    "kpiName": "First-Time Fix Rate",
    "linkedValueItemCount": 8,
    "linkedInitiativeCount": 4,
    "averageImpactScore": 3.6,
    "topInitiatives": [
      {
        "id": "uuid",
        "title": "Field Diagnostic Improvement",
        "valueItemCount": 3
      }
    ]
  },
  "meta": {},
  "errors": []
}
7.10 Dashboard Endpoints
GET /api/v1/dashboard/summary

Home dashboard summary.

Query Parameters
startDate
endDate
businessAreaId
programId
programIds
valueCategoryId
impactScore
ownerUserId
preset
recentWindowDays
upcomingWindowDays

The dashboard summary uses the same recent/upcoming story-window utility as the roadmap timeline.

`programIds` follows the same comma-separated multi-program contract as the timeline endpoint and lets LT cadence views target one or several programs.

Response
{
  "data": {
    "totals": {
      "programCount": 5,
      "initiativeCount": 18,
      "valueItemCount": 63,
      "averageImpactScore": 3.4,
      "highImpactCount": 21
    },
    "storyWindow": {
      "today": "2026-04-17",
      "recentWindowDays": 90,
      "upcomingWindowDays": 180,
      "recentStartDate": "2026-01-17",
      "recentEndDate": "2026-04-17",
      "upcomingStartDate": "2026-04-18",
      "upcomingEndDate": "2026-10-14"
    },
    "recentValueItems": [
      {
        "id": "uuid",
        "title": "Improved case blocker visibility",
        "impactScore": 5,
        "startDate": "2026-06-01"
      }
    ],
    "categoryDistribution": [
      {
        "categoryName": "Supply Chain",
        "count": 14
      }
    ],
    "impactDistribution": [
      {
        "impactScore": 7.5,
        "count": 12
      }
    ],
    "topInitiatives": [
      {
        "id": "uuid",
        "title": "MRO Support Workflow Improvement",
        "valueItemCount": 6,
        "averageImpactScore": 4.1
      }
    ]
  },
  "meta": {},
  "errors": []
}
GET /api/v1/dashboard/trends

Value over time.

Query Parameters
granularity = month | quarter
startDate
endDate
businessAreaId
GET /api/v1/dashboard/kpi-alignment

KPI mapping roll-up.

GET /api/v1/dashboard/category-breakdown

Category distribution.

7.11 Saved Cadence View Endpoints

GET /api/v1/saved-views

Returns saved named storytelling settings for the current demo user.

POST /api/v1/saved-views

Create a saved cadence view.

Request
{
  "name": "Supply Chain LT value review",
  "surfaceType": "presentation-timeline",
  "state": {
    "preset": "presentation",
    "view": "year",
    "programIds": "uuid1,uuid2",
    "startDate": "2026-01-01",
    "endDate": "2026-12-31",
    "impactScore": "5"
  }
}

PATCH /api/v1/saved-views/:id

Overwrite a saved cadence view name, surface type, or state.

DELETE /api/v1/saved-views/:id

Delete a saved cadence view.

7.12 Search Endpoint
GET /api/v1/search

Global search endpoint.

Query Parameters
q
types = initiatives,valueItems,templates,kpis
page
pageSize
Response
{
  "data": {
    "initiatives": [],
    "valueItems": [],
    "templates": [],
    "kpis": []
  },
  "meta": {
    "query": "spare parts",
    "total": 12
  },
  "errors": []
}
7.13 Audit Endpoints
GET /api/v1/audit

Admin-only audit search.

Query Parameters
entityType
entityId
actionType
changedByUserId
dateFrom
dateTo
page
pageSize
GET /api/v1/audit/:entityType/:entityId

Audit history for one entity.

7.14 System Settings Endpoints
GET /api/v1/settings

Admin-only.

PATCH /api/v1/settings

Admin-only.

Request
{
  "defaultTimeGranularity": "quarter",
  "enableSuggestionEngine": true
}
7.15 Health and Readiness Endpoints
GET /api/v1/health

Basic app health.

GET /api/v1/ready

Readiness check for containers/orchestration.

GET /api/v1/version

App version/build info.

8. DTO Breakdown by Module
8.0 Program DTOs
CreateProgramRequest
{
  "name": "string",
  "description": "string",
  "businessAreaId": "uuid",
  "sponsorName": "string",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD"
}
ProgramSummaryResponse
{
  "id": "uuid",
  "name": "string",
  "description": "string",
  "businessAreaId": "uuid",
  "sponsorName": "string",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "valueItemCount": 0,
  "averageImpactScore": 0
}
8.1 Initiative DTOs
CreateInitiativeRequest
{
  "programId": "uuid",
  "parentInitiativeId": "uuid|null",
  "title": "string",
  "shortTitle": "string",
  "description": "string",
  "initiativeType": "project|enhancement|run_business|transformaion|pilot",
  "status": "planned|in_progress|completed|on_hold|cancelled",
  "businessAreaId": "uuid",
  "ownerUserId": "uuid",
  "sponsorName": "string",
  "beneficiarySummary": "string",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "tagIds": ["uuid"]
}
InitiativeSummaryResponse
{
  "id": "uuid",
  "title": "string",
  "initiativeType": "string",
  "status": "string",
  "businessArea": {
    "id": "uuid",
    "name": "string"
  },
  "owner": {
    "id": "uuid",
    "displayName": "string"
  },
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "valueItemCount": 0,
  "averageImpactScore": 0
}
8.2 Value Item DTOs
CreateValueItemRequest
{
  "initiativeId": "uuid",
  "sourceTemplateId": "uuid",
  "valueCategoryId": "uuid",
  "valueSubTypeId": "uuid",
  "title": "string",
  "outcomeStatement": "string",
  "technicalInputSummary": "string",
  "impactScore": 7.5,
  "quantificationType": "qualitative|directional|estimated_numeric|measured_numeric",
  "confidenceLevel": "low|medium|high",
  "beneficiaryType": "internal_operations|manufacturing|supply_chain|field_service|customer_support|customer_operator|enterprise_leadership",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "isPointInTime": true,
  "evidenceSummary": "string",
  "notes": "string",
  "kpiIds": ["uuid"]
}
ValueItemDetailResponse
{
  "id": "uuid",
  "initiative": {
    "id": "uuid",
    "title": "string"
  },
  "title": "string",
  "outcomeStatement": "string",
  "technicalInputSummary": "string",
  "valueCategory": {
    "id": "uuid",
    "name": "string"
  },
  "valueSubType": {
    "id": "uuid",
    "name": "string"
  },
  "sourceTemplate": {
    "id": "uuid",
    "templateName": "string"
  },
  "impactScore": 7.5,
  "impactLabel": "High impact",
  "quantificationType": "qualitative",
  "confidenceLevel": "medium",
  "beneficiaryType": "supply_chain",
  "startDate": "YYYY-MM-DD",
  "endDate": null,
  "isPointInTime": true,
  "linkedKPIs": [],
  "evidenceNotes": [],
  "createdBy": {
    "id": "uuid",
    "displayName": "string"
  },
  "updatedAt": "timestamp"
}
8.3 Value Template DTOs
ValueTemplateSummaryResponse
{
  "id": "uuid",
  "templateName": "string",
  "shortLabel": "string",
  "defaultTitle": "string",
  "defaultOutcomeStatement": "string",
  "valueCategory": {
    "id": "uuid",
    "name": "string"
  },
  "valueSubType": {
    "id": "uuid",
    "name": "string"
  },
  "defaultQuantificationType": "string",
  "defaultBeneficiaryType": "string",
  "industryScope": "string",
  "functionalScope": "string"
}
8.4 Saved Cadence View DTOs
SavedCadenceViewResponse
{
  "id": "uuid",
  "name": "string",
  "surfaceType": "timeline|dashboard|presentation-timeline|presentation-dashboard|capture-timeline|capture-dashboard",
  "state": {
    "preset": "presentation",
    "view": "year",
    "programIds": "uuid1,uuid2",
    "startDate": "YYYY-MM-DD",
    "endDate": "YYYY-MM-DD"
  },
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
8.5 Suggestion DTOs
GenerateValueSuggestionsRequest
{
  "initiativeTitle": "string",
  "initiativeDescription": "string",
  "businessAreaId": "uuid",
  "targetUsers": ["string"],
  "technicalInputSummary": "string"
}
GenerateValueSuggestionsResponse
{
  "suggestions": [
    {
      "rank": 1,
      "suggestedTitle": "string",
      "suggestedOutcomeStatement": "string",
      "suggestedValueCategory": {
        "id": "uuid",
        "name": "string"
      },
      "suggestedValueSubType": {
        "id": "uuid",
        "name": "string"
      },
      "suggestedKPIs": [],
      "confidence": "low|medium|high"
    }
  ]
}
9. Validation Rules by Endpoint Area
9.1 Initiative Validation
programId required
title required
businessAreaId required
initiativeType required
status required
startDate required
endDate must be >= startDate if provided
9.2 Value Item Validation
initiativeId required
valueCategoryId required
title required
outcomeStatement required
impactScore required
impactScore must be 0.0-10.0
quantificationType required
startDate required
endDate must be >= startDate if provided
if isPointInTime = true, endDate should be null or same day
9.3 Template Validation
valueCategoryId required
templateName required
defaultOutcomeStatement required
9.4 Suggestion Request Validation
at least one of:
initiativeTitle
initiativeDescription
technicalInputSummary
must be provided
10. Error Handling Standards
Standard Error Codes
VALIDATION_ERROR
NOT_FOUND
UNAUTHORIZED
FORBIDDEN
CONFLICT
BAD_REQUEST
INTERNAL_ERROR
DEPENDENCY_ERROR
Example Validation Error
{
  "data": null,
  "meta": {},
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "message": "Start date is required",
      "field": "startDate"
    }
  ]
}
Example Not Found Error
{
  "data": null,
  "meta": {},
  "errors": [
    {
      "code": "NOT_FOUND",
      "message": "Initiative not found"
    }
  ]
}
11. Pagination, Sorting, and Filtering Standards
Pagination

Use query parameters:

page
pageSize
Sorting

Use:

sortBy
sortOrder=asc|desc
Filtering

All list endpoints should accept only relevant filters.
Filters should be additive and predictable.

Meta Example
{
  "page": 1,
  "pageSize": 25,
  "total": 100,
  "sortBy": "startDate",
  "sortOrder": "desc"
}
12. Audit and Side Effects

Every create/update/archive/delete action on these entities should write to audit:

initiative
value item
category
subtype
template
KPI
system setting

Recommended audit metadata:

entityType
entityId
actionType
changedByUserId
oldValue
newValue
changedAt
13. Suggested Internal Service Method Inventory
13.1 Initiative Service Methods
createInitiative(input, actor)
updateInitiative(id, input, actor)
archiveInitiative(id, actor)
getInitiativeById(id)
listInitiatives(filters)
getInitiativeDetail(id)
getInitiativeValueSummary(id)
13.2 Value Item Service Methods
createValueItem(input, actor)
updateValueItem(id, input, actor)
deleteValueItem(id, actor)
getValueItemById(id)
listValueItems(filters)
listValueItemsByInitiative(initiativeId, filters)
replaceValueItemKPIs(valueItemId, kpiIds, actor)
getTimelineMarkers(filters)
13.3 Value Library Service Methods
listCategories()
listSubtypesByCategory(categoryId)
listTemplates(filters)
getTemplateById(id)
createTemplate(input, actor)
updateTemplate(id, input, actor)
13.4 Suggestion Service Methods
generateSuggestions(input)
inferCategories(input)
inferSubtypes(input)
inferKPIs(input)
rankSuggestions(suggestions)
13.5 Dashboard Service Methods
getDashboardSummary(filters)
getCategoryDistribution(filters)
getNeedleMoverProfile(filters)
getTrendData(filters)
getTopInitiatives(filters)
getKpiAlignmentSummary(filters)
13.6 KPI Service Methods
listKPIs(filters)
getKpiById(id)
createKpi(input, actor)
updateKpi(id, input, actor)
getKpiValueItems(id, filters)
getKpiSummary(id)
13.7 Auth Service Methods
login(credentials)
logout(sessionOrToken)
getCurrentUser(authContext)
validateAccess(authContext, permission)
14. Recommended Eventual Integration Points

Design interfaces now so the backend can later integrate with:

enterprise identity providers
project/roadmap sources
BI/reporting tools
document/evidence sources
AI suggestion providers

Recommended interface seams:

IdentityProviderAdapter
SuggestionProvider
AuditWriter
DatabaseAdapter
ExternalLinkResolver
15. Suggested MVP Delivery Sequence for the Coding Team
Phase 1
auth
users/roles
business areas
initiative CRUD
Phase 2
value categories/subtypes/templates
value item CRUD
evidence notes
Phase 3
roadmap timeline endpoint
dashboard summary endpoints
KPI CRUD and mapping
Phase 4
suggestion endpoint
admin settings
audit history endpoints

This sequence supports fast vertical slices and early UI integration.

16. OpenAPI / Swagger Requirement

The backend should expose generated API docs for developer productivity.

Recommended minimum:

route summaries
request schema
response schema
auth requirements
example payloads

This will help the Angular front end and any agentic coding workflows stay aligned.

17. Non-Goals for the MVP Backend

Do not overbuild the first version with:

GraphQL
event-driven microservices
workflow engines
advanced financial calculation engines
external PPM sync
real-time collaboration
deep AI infrastructure

The MVP backend should be:

modular
typed
secure
extensible
easy to implement and test
18. Definition of Done for This Step

This step is complete when the coding team has:

a full endpoint inventory
clear service boundaries
request and response contract shapes
validation and error standards
security and RBAC direction
enough detail to start implementing controllers, services, DTOs, and repositories


```

---

# Program Workspace API Addendum

The program API now supports a standalone Program Gallery and Program Detail workspace.

## Program fields

Program create/update requests may include:

- `name`
- `objective`
- `description`
- `businessAreaId`
- `ownerName`
- `sponsorName`
- `status` (`planned`, `active`, `at_risk`, `completed`, `on_hold`)
- `strategicTheme`
- `startDate`
- `endDate`

## Endpoints

`GET /api/v1/programs`

Returns programs with gallery rollups such as value item count and average Needle Mover Score.

`POST /api/v1/programs`

Creates a top-level program. The API accepts the business-facing workspace fields above.

`GET /api/v1/programs/:id`

Returns the focused Program Detail payload:

- `program`
- `rollup`
- `kpiRollups`
- `valueCategoryRollups`
- `recentDeliveredValueItems`
- `upcomingValueItems`

The `program` object includes initiatives and their value markers so the client can render parent/child initiative hierarchy cards and value proof points.

The `:id` segment is the stable `program.id` returned from `GET /api/v1/programs`. The API should return a not-found response only when that stable ID does not exist; a program visible in the list must resolve through this detail endpoint.

`PATCH /api/v1/programs/:id`

Updates core program workspace fields.

# Value Template Catalog API Addendum

The value library API now supports managed taxonomy and template editing in both in-memory and Postgres-backed repositories.

## Endpoints

`GET /api/v1/value-categories`

Returns active value categories including canonical name, compact display name, color token, icon key, seed status, and sort order.

`POST /api/v1/value-categories`

Creates a custom value category.

`PATCH /api/v1/value-categories/:id`

Updates category name, compact name, description, color/icon metadata, sort order, or active state.

`GET /api/v1/value-subtypes`

Returns value subtypes. Clients can filter client-side by category or request the full list for the taxonomy panel.

`POST /api/v1/value-subtypes`

Creates a custom subtype under a category.

`PATCH /api/v1/value-subtypes/:id`

Updates subtype name, compact name, description, sort order, or active state.

`GET /api/v1/value-templates`

Supports filtering by `categoryId`, `subtypeId`, `search`, `kpiTag`, `measureStyle`, `evidenceType`, `source`, `onlyCustom`, `onlySeeded`, and `hasSuggestedKpis`.

`POST /api/v1/value-templates`

Creates a custom template with impact types, evidence type, measure style, KPI tags, suggested KPIs, and default score metadata.

`PATCH /api/v1/value-templates/:id`

Updates a template and increments its version. Existing value items created from earlier versions are not mutated.

`POST /api/v1/value-templates/:id/duplicate`

Creates a custom copy of a seeded or custom template.

`POST /api/v1/value-templates/:id/value-items`

Creates an incremental value item snapshot from the latest template version. The response is a normal value item with copied title, outcome statement, value category/subtype, KPI IDs, default score, and origin metadata (`sourceTemplateId`, `sourceTemplateVersion`, `sourceTemplateTitle`, `createdFromTemplateAt`).

# Executive Benefits API Addendum

`GET /api/v1/benefits/summary`

Returns the executive-facing Benefit Summary projection for `/benefits`.

```json
{
  "data": {
    "headlineImpacts": [],
    "executiveReadyCount": 0,
    "operationallyCredibleCount": 0,
    "forecastCount": 0,
    "needsEvidenceCount": 0,
    "atRiskCount": 0,
    "decisionsNeededCount": 0,
    "financeValidationNeededCount": 0,
    "benefitAreaSummaries": [],
    "topBenefitStories": [],
    "attentionItems": []
  },
  "meta": {},
  "errors": []
}
```

The endpoint derives Benefit Stories from programs, initiatives, value items,
business outcome metrics, leading indicators, contribution claims, and evidence
signals. It does not expose the governance workbench as the executive front
door. Instead it groups current proof into:

Investment -> Operating Context -> Benefit Story -> Evidence Package -> Benefit
Assurance -> Leadership Decision.

Rules:

- Benefit Stories require scoped contribution claims or evidence; static
  outcome catalog records alone must not create executive benefit stories
- headline impacts only appear when backed by a Benefit Story evidence
  highlight
- headline impacts include `linkedBenefitStoryId`, confidence, benefit
  assurance, realization stage, source system, and a forecast marker when
  applicable
- repeated evidence is deduped and carries linked-record reuse wording rather
  than implying independent proof points
- benefit stories include `claimReadinessLane`, `claimReadinessSummary`,
  `operationalChange`, `neededBeforeClaim`, `primaryInvestmentName`,
  `supportingContributorNames`, `affectedOperatingArea`, and
  `decisionPosture`
- stale evidence, validation warnings, forecast-only posture, weak/unclear
  attribution, missing owner, missing review date, manual-estimate headline
  evidence, or evidence reuse risk must downgrade assurance and decision posture
- benefit area summaries include all eight aerospace executive benefit areas
  through the `businessArea` field, including quiet zero-story areas
- operational impacts and financial impacts remain separate
- forecast financial values are labeled Forecast and require Finance
  validation before being treated as realized
- financial impact summaries expose `stage` and `financeValidated`; forecast
  working-capital value returns `stage: Forecast` and `financeValidated: false`
- executive-facing strings avoid raw `ContributionClaim`, `EvidenceSignal`, or
  `AttributionStrength` mechanics
- the payload must not include fake KPI baselines or fake KPI deltas

`GET /api/v1/benefits/trends`

Returns the Benefit Realization Trends projection for `/benefits/trends`,
`/presentation/benefits/trends`, and `/capture/benefits/trends`. The projection
groups trend series by program and metric, separates forecast and actual values,
and only populates actual points from realized or validated contribution claims
with usable evidence.

Rules:

- forecast-only points remain explicitly labeled forecast until measured or
  review-backed actual evidence exists
- actual points require usable measured, observed outcome, realization review,
  or control evidence with source labels and source systems
- each `BenefitTrendSeries` includes an additive trust summary:
  `trustLabel`, `trustReasons`, `evidenceSummary`, `briefableActualPointCount`,
  and `forecastOnlyPointCount`
- each `BenefitTrendSeries` may include an `operatingReview` readout with
  `currentMovement`, `forecastActualPosture`, `varianceReason`,
  `varianceExplanation`, `decisionImplication`, `nextProofStep`, and
  `supportingProofPoints[]` carrying value item, initiative, evidence signal,
  source label, and readiness context for exact drillback where stable IDs exist
- trust labels are business-facing (`Ready to brief`, `Validating`,
  `Evidence needed`, `Forecast only`, or `Behind forecast`) and describe how
  briefable the actual line is without creating a statistical score
- `varianceReason` uses operating-review-safe causes such as
  `validated_improvement`, `operational_blocker`, `late_value_item`,
  `forecast_only_posture`, `finance_validation_pending`, `evidence_gap`, and
  `stale_proof`; these are explanation cues, not task or ROI states
- `evidenceSummary` reports evidence signal count, validated evidence count,
  source systems, optional missing-evidence reason, and the latest source-backed
  evidence date
- series ordering is deterministic for executive reading: program name, metric
  label, then series id
- the payload must not include fake ROI, synthetic KPI deltas, or unsupported
  financial claims

# Outcome Mapping API Addendum

> **Legacy MVP Framing**
> Outcome Mapping remains the API/projection name for the governance workbench. Product copy should call the route Briefing Readiness, and `/benefits` remains the executive benefit front door.

`GET /api/v1/outcome-mapping`

Returns the PASS 1 and PASS 2 Outcome Mapping workbench projection used by the
Briefing Readiness backstage screen:

```json
{
  "data": {
    "summary": {},
    "outcomes": [],
    "gaps": [],
    "templateRules": [],
    "coverageMatrix": {
      "outcomeColumns": [],
      "rows": [],
      "totals": {}
    },
    "evidenceLedger": {
      "entries": [],
      "totals": {},
      "filters": {}
    },
    "filters": {}
  },
  "meta": {},
  "errors": []
}
```

This endpoint is a derived backend view model. It is intentionally grouped so
Angular does not recompute outcome rollups, evidence mixes, attribution mixes,
realization status mixes, stale-evidence flags, template-rule mappings,
coverage-matrix status, or evidence-ledger context.

The endpoint supports the `/outcome-mapping` screen and preserves backward
compatibility with existing KPI/value measure data by reading existing value
item contribution claims and value-library mappings. It must not return fake KPI
deltas, fake baselines, or score-first KPI displays.

The frontend derives Benefit Story Candidate, Evidence Package, Benefit
Assurance, and Leadership Decision display language from this projection. The
API still exposes the underlying outcome, indicator, claim, evidence,
attribution, realization, coverage, rule, and ledger structures for governance
and audit detail.

Generated `gaps[]` may include an optional `sourceContexts[]` array when the
projection can trace the guidance to stable source IDs. These contexts are
additive drillback metadata only; they do not create saved governance records.
Each context includes a `contextType`, display `label`, `sourcePath`, and only
the stable IDs that exist for that source, such as `programId`, `initiativeId`,
`valueItemId`, `contributionClaimId`, `evidenceSignalId`, `outcomeId`, or
`templateRuleId`. Empty or missing `sourceContexts` means the UI should keep the
guidance as a generated section-level recommendation and avoid fabricating a
link.

PASS 2 is currently included in this grouped endpoint through `coverageMatrix`
and `evidenceLedger`. Focused endpoints may still be split later if the payload
grows too large.

PASS 3 extends `POST /api/v1/suggestions/value-items` so each returned value
suggestion may include `outcomeContributionSuggestion`. That nested suggestion
contains likely Business Outcome Metrics, likely Leading Operational
Indicators, default contribution type, default attribution strength, suggested
evidence types, suggested units, review cadence, claim summary, value
hypothesis, and leadership interpretation. The request may include optional
program and parent-outcome context:

- `programName`
- `programObjective`
- `programBusinessAreaName`
- `parentOutcomeNames`

The creation flow remains optional: contributors can apply a suggested mapping
draft or save the value item without an outcome link. Editable template-rule
APIs are deferred.

`POST /api/v1/outcome-mapping/suggest-value-item`

Returns a deterministic rules-first outcome mapping suggestion for the value
item drawer.

Request fields may include:

- `programId`, `initiativeId`, `parentInitiativeId`
- `title`, `description`, `outcomeStatement`, `technicalInputSummary`
- `valueCategoryId`, `valueCategoryName`
- `valueSubTypeId`, `valueSubTypeName`
- `sourceTemplateId`, `templateName`
- `operatingDomain`
- `programName`, `programObjective`, `programBusinessAreaName`
- `initiativeTitle`, `initiativeDescription`
- `parentOutcomeNames`

Response is an `OutcomeContributionSuggestion` with likely outcomes, leading
indicators, contribution defaults, attribution default, evidence types, source
systems, unit options, review cadence, confidence, leadership interpretation,
and `whySuggested` explanations. It must not include fake KPI deltas or imply
that OutcomeLine owns enterprise KPI baselines.
