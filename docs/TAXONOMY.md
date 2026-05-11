# Taxonomy

The source-of-truth taxonomy remains `docs/05_TAXONOMY.md`.

Agent use: treat this as a quick orientation note only. Use `docs/05_TAXONOMY.md`, `apps/api/src/data/taxonomy-pack.ts`, and `packages/types/src/operational-impact.ts` before changing suggestions or value-realization mapping.

The first seed pack in the API focuses on:

- supply chain performance
- inventory and spare parts optimization
- manufacturing operations execution
- production completion and delivery readiness
- manufacturing and service engineering effectiveness
- field service and MRO support
- customer support effectiveness
- visibility and traceability

Current canonical aerospace seed stories:

- Production Completion Readiness
- Material Readiness and Supply Constraints
- MRB, BFE, and Working Capital Readiness
- Manufacturing Engineering Response
- MRO and AOG Service Readiness
- Factory Machine Readiness

The rules-first suggestion flow uses template keywords and delivery-pattern detection to map rough delivery language to business value titles, outcome statements, categories, and KPI compatibility tags. Current value-realization work should also use BusinessOutcomeMetric, LeadingOperationalIndicator, ContributionClaim, and EvidenceSignal semantics from `packages/types/src/operational-impact.ts`.

Do not use taxonomy defaults to imply fake KPI baselines, direct causation, additive financial value, or unsupported ROI.
