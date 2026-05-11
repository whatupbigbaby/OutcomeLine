export type BusinessCapability =
  | "program_performance"
  | "data_aggregation_visibility"
  | "production"
  | "completion_readiness"
  | "labor_facilities_equipment"
  | "digital_thread"
  | "supplier_performance"
  | "inventory_material_management"
  | "quality"
  | "operations_technology"
  | "connected_customer_product_support"
  | "mro_service_engineering"
  | "finance_working_capital";

export type UnitOfMeasure =
  | "percent"
  | "percentage_point_change"
  | "count"
  | "count_per_day"
  | "count_per_week"
  | "count_per_month"
  | "days"
  | "hours"
  | "minutes"
  | "seconds"
  | "cycle_time_days"
  | "cycle_time_hours"
  | "median_days"
  | "median_hours"
  | "p90_days"
  | "p90_hours"
  | "aircraft_per_month"
  | "shipsets_per_month"
  | "jobs_per_week"
  | "jobs_per_bay"
  | "jobs_per_station"
  | "cycles_per_hour"
  | "labor_hours"
  | "labor_hours_per_unit"
  | "labor_hours_per_week"
  | "output_per_employee"
  | "picks_per_labor_hour"
  | "downtime_minutes"
  | "downtime_hours"
  | "dollars"
  | "dollars_released"
  | "dollars_avoided"
  | "dollars_at_risk"
  | "inventory_turns"
  | "inventory_buffer_days"
  | "inventory_value"
  | "aging_days"
  | "aging_over_90_days"
  | "aging_over_180_days"
  | "transaction_error_rate"
  | "transmission_success_rate"
  | "availability_percent"
  | "performance_percent"
  | "quality_percent"
  | "oee_percent"
  | "mtbf_hours"
  | "mttr_hours"
  | "first_pass_yield_percent"
  | "scrap_dollars"
  | "rework_hours"
  | "rework_dollars"
  | "mrb_value"
  | "bfe_value"
  | "csat"
  | "nps"
  | "qualitative_proof";

export type MeasureDirection =
  | "increase_good"
  | "decrease_good"
  | "target_good";

export type OutcomeMetricSnapshot = {
  id: string;
  metricId: string;
  value: number;
  displayValue: string;
  periodLabel: string;
  snapshotDate: string;
  sourceLabel: string;
  sourceType:
    | "manual"
    | "imported"
    | "estimated"
    | "external_dashboard"
    | "bi_extract"
    | "finance_review"
    | "operations_review";
  confidence: "low" | "medium" | "high";
  scope?: {
    programId?: string;
    site?: string;
    aircraftModel?: string;
    line?: string;
    cell?: string;
    supplier?: string;
    partFamily?: string;
    serviceRegion?: string;
  };
  notes?: string;
};

export type BusinessOutcomeMetric = {
  id: string;
  name: string;
  businessCapability: BusinessCapability;
  description: string;
  unitOfMeasure: UnitOfMeasure;
  metricOwner?: string;
  businessOwner?: string;
  systemOfRecord?: string;
  sourceDashboardUrl?: string;
  updateCadence:
    | "daily"
    | "weekly"
    | "monthly"
    | "quarterly"
    | "program_gate"
    | "ad_hoc"
    | "unknown";
  aggregationLevel:
    | "enterprise"
    | "business_unit"
    | "program"
    | "site"
    | "line"
    | "cell"
    | "station"
    | "supplier"
    | "aircraft_model"
    | "tail_number"
    | "part_family"
    | "customer"
    | "service_region";
  lagType: "leading" | "intermediate" | "lagging";
  baselineSnapshot?: OutcomeMetricSnapshot;
  latestSnapshot?: OutcomeMetricSnapshot;
  targetSnapshot?: OutcomeMetricSnapshot;
  notes?: string;
};

export const EVIDENCE_SOURCE_SYSTEMS = [
  "MES",
  "ERP",
  "PLM",
  "QMS",
  "CMMS",
  "Supplier Portal",
  "MRB System",
  "AOG Support Desk",
  "Machine Telemetry",
  "Quality Inspection",
  "Finance Validation",
  "Inventory/Spares System",
  "Maintenance Work Order System",
  // Compatibility labels that can still arrive from older value-item payloads.
  "MRO",
  "CRM",
  "Finance",
  "BI Dashboard",
  "Manual Review",
  "IoT Platform",
] as const;

export type EvidenceSourceSystem = (typeof EVIDENCE_SOURCE_SYSTEMS)[number];
export type EvidenceFreshness = "current" | "stale" | "unknown";

export type LeadingOperationalIndicator = {
  id: string;
  name: string;
  businessCapability: BusinessCapability;
  relatedOutcomeMetricIds: string[];
  unitOfMeasure: UnitOfMeasure;
  description: string;
  typicalSourceSystem?: EvidenceSourceSystem;
  direction: MeasureDirection;
  notes?: string;
};

export type ContributionType =
  | "direct"
  | "contributing"
  | "enabling"
  | "risk_reduction"
  | "cost_avoidance"
  | "cycle_time_reduction"
  | "throughput_improvement"
  | "quality_improvement"
  | "visibility_improvement"
  | "control_improvement"
  | "working_capital_release"
  | "adoption_enablement";

export type AttributionStrength =
  | "direct"
  | "contributing"
  | "enabling"
  | "risk_reduction"
  | "correlated_signal"
  | "unknown";

export type BenefitRealizationStatus =
  | "hypothesized"
  | "planned"
  | "forecasted"
  | "in_progress"
  | "partially_realized"
  | "realized"
  | "validated"
  | "revised"
  | "not_realized"
  | "at_risk";

export type ReviewCadence =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "program_gate"
  | "ad_hoc";

export type ReviewState =
  | "current"
  | "due_soon"
  | "overdue"
  | "no_review_set";

export type BriefingReadiness =
  | "ready"
  | "needs_evidence"
  | "needs_validation"
  | "needs_revision"
  | "at_risk"
  | "not_ready";

export type ForecastedImpact = {
  value?: number;
  unitOfMeasure?: UnitOfMeasure;
  displayValue?: string;
  timeHorizon?: string;
  estimateType:
    | "rough_order_of_magnitude"
    | "business_case"
    | "finance_reviewed"
    | "owner_estimate"
    | "directional";
  assumption: string;
  confidence: "low" | "medium" | "high";
};

export type EvidenceType =
  | "measured"
  | "estimated"
  | "qualitative_proof"
  | "directional_signal"
  | "observed_outcome_signal"
  | "adoption_signal"
  | "control_signal"
  | "risk_signal"
  | "realization_review";

export type EvidenceSignal = {
  id: string;
  contributionClaimId?: string;
  programId?: string;
  initiativeId?: string;
  valueItemId?: string;
  evidenceType: EvidenceType;
  signalName: string;
  signalSummary: string;
  relatedOutcomeMetricId?: string;
  relatedLeadingIndicatorId?: string;
  unitOfMeasure?: UnitOfMeasure;
  baselineValue?: number;
  currentValue?: number;
  forecastValue?: number;
  targetValue?: number;
  displayValue?: string;
  displayDelta?: string;
  timeWindow?: string;
  sourceLabel?: string;
  sourceSystem?: EvidenceSourceSystem;
  freshness?: EvidenceFreshness;
  operationalUnit?: string;
  site?: string;
  plant?: string;
  productionLine?: string;
  manufacturingCell?: string;
  supplierName?: string;
  productFamily?: string;
  customerSegment?: string;
  reviewOwner?: string;
  nextProofStep?: string;
  confidence: "low" | "medium" | "high";
  evidenceStrength: "weak" | "moderate" | "strong";
  notes?: string;
};

export type ContributionClaim = {
  id: string;
  programId?: string;
  initiativeId?: string;
  valueItemId?: string;
  outcomeMetricId: string;
  leadingIndicatorIds?: string[];
  contributionType: ContributionType;
  attributionStrength: AttributionStrength;
  claimSummary: string;
  valueHypothesis: string;
  leadershipInterpretation: string;
  forecastedImpact?: ForecastedImpact;
  realizationStatus: BenefitRealizationStatus;
  confidence: "low" | "medium" | "high";
  assumptionNotes?: string;
  dependencyNotes?: string;
  reviewCadence?: ReviewCadence;
  nextReviewDate?: string;
  lastReviewedDate?: string;
  reviewOwner?: string;
  reviewNotes?: string;
  additiveSafe: boolean;
  additiveWarning?: string;
  evidenceSignalIds: string[];
};

export type ContributionClaimRevision = {
  id: string;
  revisedAt: string;
  previousRealizationStatus: BenefitRealizationStatus;
  revisedRealizationStatus: BenefitRealizationStatus;
  previousForecastedImpact?: ForecastedImpact;
  revisedForecastedImpact?: ForecastedImpact;
  revisionSummary: string;
  revisedBy?: string;
};

export type ValueItemContributionClaim = ContributionClaim & {
  evidenceSignals?: EvidenceSignal[];
  revisionHistory?: ContributionClaimRevision[];
};

export type ContributionReviewBadge =
  | "evidence_needed"
  | "forecast_needs_review"
  | "attribution_unclear"
  | "stale_evidence"
  | "at_risk"
  | "validation_needed"
  | "additive_warning";

export type OutcomeContributionSuggestion = {
  likelyBusinessOutcomeMetrics: BusinessOutcomeMetric[];
  likelyLeadingIndicators: LeadingOperationalIndicator[];
  likelyLeadingOperationalIndicators: LeadingOperationalIndicator[];
  defaultContributionType: ContributionType;
  defaultAttributionStrength: AttributionStrength;
  suggestedEvidenceTypes: EvidenceType[];
  suggestedSourceSystems: string[];
  suggestedUnits: UnitOfMeasure[];
  suggestedEvidenceExpectation: string;
  suggestedClaimSummary: string;
  suggestedLeadershipInterpretation: string;
  suggestedValueHypothesis: string;
  suggestedReviewCadence: ReviewCadence;
  suggestedConfidence: "High" | "Medium" | "Low";
  whySuggested: string[];
  matchedRuleIds: string[];
  matchedRuleNames: string[];
  isHighConfidence: boolean;
  requiresUserConfirmation: boolean;
  fallbackReason?: string;
};

export type OutcomeContributionSuggestionInput = {
  programId?: string;
  initiativeId?: string;
  parentInitiativeId?: string;
  title?: string;
  description?: string;
  outcomeStatement?: string;
  technicalInputSummary?: string;
  valueCategoryId?: string;
  valueCategoryName?: string;
  valueSubTypeId?: string;
  valueSubTypeName?: string;
  sourceTemplateId?: string;
  templateName?: string;
  kpiNames?: string[];
  operatingDomain?: string;
  existingProgramOutcomeIds?: string[];
  existingInitiativeOutcomeIds?: string[];
  programName?: string;
  programObjective?: string;
  programBusinessAreaName?: string;
  initiativeTitle?: string;
  initiativeDescription?: string;
  parentOutcomeNames?: string[];
};

export type MeasureStatus = "realized" | "forecast" | "at_risk";

export type OperationalMeasureValue = {
  measureName: string;
  unitOfMeasure: UnitOfMeasure;
  baselineValue?: number;
  currentValue?: number;
  forecastValue?: number;
  targetValue?: number;
  displayValue: string;
  displayDelta?: string;
  direction: MeasureDirection;
  timeWindow?: string;
};

/**
 * Compatibility shape for existing value-item and KPI links.
 * New executive surfaces should prefer BusinessOutcomeMetric, ContributionClaim,
 * LeadingOperationalIndicator, and EvidenceSignal.
 */
export type OperationalImpactMeasure = {
  id: string;
  name: string;
  businessCapability: BusinessCapability;
  executiveFamily: string;
  operationalDomain: string;
  measureCategory: string;
  sourceValueLibraryCategory?: string;
  primaryMeasure: OperationalMeasureValue;
  supportingMeasures?: OperationalMeasureValue[];
  evidenceType: EvidenceType;
  timeWindow?: string;
  dataSourceLabel?: string;
  confidence: "low" | "medium" | "high";
  evidenceStrength: "weak" | "moderate" | "strong";
  status: MeasureStatus;
  impactIndex?: number;
  contributingProgramIds: string[];
  contributingInitiativeIds: string[];
  contributingValueItemIds: string[];
};

export type OperationalKpiLookup = {
  id?: string;
  kpiName?: string;
  kpiKey?: string;
  unitOfMeasure?: string;
};

export type OperationalKpiDefinition = Omit<
  OperationalImpactMeasure,
  | "contributingProgramIds"
  | "contributingInitiativeIds"
  | "contributingValueItemIds"
> & {
  aliases?: string[];
  displayUnitLabel: string;
  outcomeMetricId?: string;
  leadingIndicatorIds?: string[];
  defaultAttributionStrength?: AttributionStrength;
  defaultContributionType?: ContributionType;
};

const outcome = (
  id: string,
  name: string,
  businessCapability: BusinessCapability,
  unitOfMeasure: UnitOfMeasure,
  systemOfRecord: string,
  updateCadence: BusinessOutcomeMetric["updateCadence"],
  aggregationLevel: BusinessOutcomeMetric["aggregationLevel"],
  description: string,
  latestSnapshot?: OutcomeMetricSnapshot,
): BusinessOutcomeMetric => ({
  id,
  name,
  businessCapability,
  unitOfMeasure,
  systemOfRecord,
  updateCadence,
  aggregationLevel,
  lagType: "lagging",
  description,
  latestSnapshot,
  notes:
    "OutcomeLine catalogs this outcome and links contribution evidence; the system of record owns live baseline, current, and target values.",
});

export const BUSINESS_OUTCOME_METRICS = [
  outcome(
    "outcome-aircraft-delivery-performance",
    "Aircraft Delivery Performance",
    "program_performance",
    "percent",
    "MES / Operations BI",
    "monthly",
    "program",
    "On-time aircraft or completion delivery performance for an aerospace program, site, line, or model.",
  ),
  outcome(
    "outcome-aircraft-build-rate",
    "Aircraft Build Rate",
    "program_performance",
    "aircraft_per_month",
    "MES / Operations BI",
    "monthly",
    "program",
    "Aircraft or shipset production rate by program configuration.",
  ),
  outcome(
    "outcome-production-stability",
    "Production Stability",
    "production",
    "percent",
    "MES / Operations BI",
    "monthly",
    "line",
    "Stability of takt, schedule execution, and interruption-free production flow.",
  ),
  outcome(
    "outcome-schedule-adherence",
    "Schedule Adherence",
    "production",
    "percent",
    "MES / Operations BI",
    "monthly",
    "program",
    "Percent of tasks, jobs, or milestones completed according to the approved production plan.",
    {
      id: "snapshot-schedule-adherence-latest",
      metricId: "outcome-schedule-adherence",
      value: 87,
      displayValue: "87% on-time task completion",
      periodLabel: "Current monthly operations review",
      snapshotDate: "2026-04-30",
      sourceLabel: "MES / Operations BI monthly snapshot",
      sourceType: "operations_review",
      confidence: "high",
    },
  ),
  outcome(
    "outcome-completion-readiness",
    "Completion Readiness",
    "completion_readiness",
    "percent",
    "MES / QMS / Operations BI",
    "weekly",
    "line",
    "Readiness of late-stage blockers, inspection packages, and closeout records before aircraft release.",
  ),
  outcome(
    "outcome-operations-throughput",
    "Operations Throughput",
    "production",
    "jobs_per_week",
    "MES",
    "weekly",
    "line",
    "Completed jobs, cycles, units, or station throughput over an operating window.",
  ),
  outcome(
    "outcome-working-capital-released",
    "Working Capital Released",
    "finance_working_capital",
    "dollars_released",
    "ERP / Finance",
    "quarterly",
    "business_unit",
    "Finance-reviewed capital released through inventory, buffer, MRB, BFE, or WIP actions.",
  ),
  outcome(
    "outcome-inventory-carrying-cost-reduction",
    "Inventory Carrying Cost Reduction",
    "finance_working_capital",
    "dollars_avoided",
    "ERP / Finance",
    "quarterly",
    "business_unit",
    "Avoided cost from lower inventory holdings, excess buffers, and aged material exposure.",
  ),
  outcome(
    "outcome-labor-efficiency",
    "Labor Efficiency",
    "labor_facilities_equipment",
    "output_per_employee",
    "MES / Labor Reporting",
    "monthly",
    "site",
    "Labor productivity, utilization, variance, or output per employee.",
  ),
  outcome(
    "outcome-rework-scrap-reduction",
    "Rework and Scrap Reduction",
    "quality",
    "rework_hours",
    "QMS / MES / Finance",
    "monthly",
    "program",
    "Reduced rework hours, scrap dollars, and related quality waste.",
  ),
  outcome(
    "outcome-cost-of-poor-quality",
    "Cost of Poor Quality",
    "quality",
    "dollars",
    "QMS / Finance",
    "monthly",
    "business_unit",
    "Scrap, rework, MRB, escapes, and internal failure cost tracked by quality and finance systems.",
  ),
  outcome(
    "outcome-aircraft-availability",
    "Aircraft Availability",
    "connected_customer_product_support",
    "availability_percent",
    "Customer Support / MRO",
    "monthly",
    "customer",
    "Aircraft available time, downtime avoided, or support-driven availability improvement.",
  ),
  outcome(
    "outcome-aog-downtime",
    "AOG Downtime",
    "connected_customer_product_support",
    "median_hours",
    "Customer Support / MRO",
    "weekly",
    "customer",
    "Median or p90 downtime for aircraft-on-ground events and urgent support cases.",
  ),
  outcome(
    "outcome-first-pass-yield",
    "First-Pass Yield",
    "quality",
    "first_pass_yield_percent",
    "Quality / MES",
    "monthly",
    "line",
    "Percent of work accepted without rework, defect, or repeat process intervention.",
  ),
  outcome(
    "outcome-oee",
    "OEE",
    "operations_technology",
    "oee_percent",
    "IoT Platform / Operations BI",
    "weekly",
    "cell",
    "Overall equipment effectiveness for connected machines, cells, or stations.",
  ),
  outcome(
    "outcome-unplanned-downtime-reduction",
    "Unplanned Downtime Reduction",
    "operations_technology",
    "downtime_hours",
    "IoT Platform / CMMS",
    "weekly",
    "cell",
    "Reduction in unplanned downtime duration, frequency, or operational disruption on critical assets.",
  ),
  outcome(
    "outcome-engineering-change-cycle-time",
    "Engineering Change Cycle Time",
    "digital_thread",
    "cycle_time_days",
    "PLM / MES",
    "monthly",
    "program",
    "Elapsed time from engineering release through manufacturing enablement.",
  ),
  outcome(
    "outcome-supplier-commitment-performance",
    "Supplier Commitment Performance",
    "supplier_performance",
    "percent",
    "ERP / Supplier Portal",
    "monthly",
    "supplier",
    "Supplier commitment reliability, past-due exposure, and inbound risk performance.",
  ),
  outcome(
    "outcome-mrb-inventory-reduction",
    "MRB Inventory Reduction",
    "inventory_material_management",
    "mrb_value",
    "ERP / QMS",
    "monthly",
    "site",
    "Reduced MRB value, count, and aged material exposure.",
  ),
  outcome(
    "outcome-bfe-visibility-control",
    "BFE Visibility and Control",
    "inventory_material_management",
    "percent",
    "ERP / Supplier Portal",
    "monthly",
    "program",
    "Current visibility and control over buyer-furnished equipment status, value, and exceptions.",
  ),
  outcome(
    "outcome-case-resolution-time",
    "Case Resolution Time",
    "connected_customer_product_support",
    "median_hours",
    "CRM / Customer Support",
    "weekly",
    "service_region",
    "Median or p90 elapsed time to resolve support or service cases.",
  ),
  outcome(
    "outcome-service-turn-time",
    "Service Turn Time",
    "mro_service_engineering",
    "cycle_time_days",
    "MRO",
    "monthly",
    "service_region",
    "End-to-end service, repair, or MRO turnaround time.",
  ),
  outcome(
    "outcome-first-time-fix-rate",
    "First-Time Fix Rate",
    "connected_customer_product_support",
    "percent",
    "CRM / MRO",
    "monthly",
    "customer",
    "Percent of field or service issues resolved without repeat work.",
  ),
  outcome(
    "outcome-service-parts-fill-rate",
    "Service Parts Fill Rate",
    "connected_customer_product_support",
    "percent",
    "ERP / MRO",
    "monthly",
    "service_region",
    "Percent of service part demand fulfilled from available stock or committed supply.",
  ),
] as const satisfies readonly BusinessOutcomeMetric[];

const indicator = (
  id: string,
  name: string,
  businessCapability: BusinessCapability,
  unitOfMeasure: UnitOfMeasure,
  relatedOutcomeMetricIds: string[],
  direction: MeasureDirection,
  typicalSourceSystem: LeadingOperationalIndicator["typicalSourceSystem"],
  description: string,
): LeadingOperationalIndicator => ({
  id,
  name,
  businessCapability,
  unitOfMeasure,
  relatedOutcomeMetricIds,
  direction,
  typicalSourceSystem,
  description,
});

export const LEADING_OPERATIONAL_INDICATORS = [
  indicator("indicator-material-availability-start", "Material Availability at Start of Work", "production", "percent", ["outcome-schedule-adherence", "outcome-aircraft-delivery-performance", "outcome-production-stability"], "increase_good", "MES", "Percent of jobs starting with required materials staged and ready."),
  indicator("indicator-shortage-warning-days", "Shortage Advance Warning Days", "data_aggregation_visibility", "days", ["outcome-schedule-adherence", "outcome-aircraft-delivery-performance", "outcome-supplier-commitment-performance"], "increase_good", "ERP", "Average advance warning before shortage impact."),
  indicator("indicator-blocked-wip-aging", "Blocked WIP Aging", "completion_readiness", "aging_days", ["outcome-schedule-adherence", "outcome-aircraft-delivery-performance", "outcome-operations-throughput"], "decrease_good", "MES", "Average age of blocked work-in-progress."),
  indicator("indicator-completion-blockers-closed", "Completion Blockers Closed per Week", "completion_readiness", "count_per_week", ["outcome-aircraft-delivery-performance", "outcome-schedule-adherence"], "increase_good", "Manual Review", "Count of completion blockers closed weekly."),
  indicator("indicator-late-stage-high-risk-blockers", "Late-Stage High-Risk Blocker Count", "completion_readiness", "count", ["outcome-aircraft-delivery-performance", "outcome-schedule-adherence"], "decrease_good", "Manual Review", "High-risk blockers near final completion or delivery."),
  indicator("indicator-inspection-package-readiness", "Inspection Package Readiness", "completion_readiness", "percent", ["outcome-aircraft-delivery-performance", "outcome-first-pass-yield"], "increase_good", "Quality Inspection", "Percent of inspection packages ready before gate or milestone need."),
  indicator("indicator-closeout-record-completeness", "Closeout Record Completeness", "completion_readiness", "percent", ["outcome-aircraft-delivery-performance", "outcome-schedule-adherence"], "increase_good", "QMS", "Percent of required closeout records complete at point of need."),
  indicator("indicator-finished-to-released-cycle-time", "Finished-to-Released Cycle Time", "completion_readiness", "cycle_time_days", ["outcome-aircraft-delivery-performance"], "decrease_good", "MES", "Elapsed time from finished work to release or next-step approval."),
  indicator("indicator-engineering-response-cycle-time", "Engineering Response Cycle Time", "digital_thread", "cycle_time_days", ["outcome-schedule-adherence", "outcome-first-pass-yield", "outcome-rework-scrap-reduction"], "decrease_good", "PLM", "Average time for manufacturing engineering or design response."),
  indicator("indicator-shop-floor-engineering-sla", "Shop-Floor Engineering SLA", "digital_thread", "percent", ["outcome-schedule-adherence", "outcome-first-pass-yield"], "increase_good", "PLM", "Percent of shop-floor engineering requests answered within SLA."),
  indicator("indicator-work-instruction-revision-aging", "Work Instruction Revision Aging", "digital_thread", "aging_days", ["outcome-first-pass-yield", "outcome-rework-scrap-reduction"], "decrease_good", "PLM", "Age of unreleased or outdated work instruction revisions."),
  indicator("indicator-routing-clarification-issue-rate", "Routing Clarification Issue Rate", "digital_thread", "percent", ["outcome-first-pass-yield", "outcome-rework-scrap-reduction"], "decrease_good", "MES", "Repeat clarification or ambiguity issue rate in routings."),
  indicator("indicator-plm-to-mes-change-flow-time", "PLM-to-MES Change Flow Time", "digital_thread", "cycle_time_days", ["outcome-engineering-change-cycle-time", "outcome-schedule-adherence"], "decrease_good", "PLM", "Elapsed time for engineering changes to flow from PLM into MES-ready shop-floor execution."),
  indicator("indicator-engineering-change-incorporation-lag", "Engineering Change Incorporation Lag", "digital_thread", "cycle_time_days", ["outcome-engineering-change-cycle-time", "outcome-first-pass-yield"], "decrease_good", "PLM", "Lag from engineering release to incorporated shop-floor instruction, routing, or method."),
  indicator("indicator-repeat-process-error-count", "Repeat Process Error Count", "quality", "count", ["outcome-first-pass-yield", "outcome-rework-scrap-reduction"], "decrease_good", "QMS", "Count of repeat process execution errors."),
  indicator("indicator-mrb-disposition-cycle-time", "MRB Disposition Cycle Time", "inventory_material_management", "cycle_time_days", ["outcome-mrb-inventory-reduction", "outcome-working-capital-released"], "decrease_good", "MRB System", "Days from MRB identification to disposition."),
  indicator("indicator-mrb-inventory-value", "MRB Inventory Value", "inventory_material_management", "mrb_value", ["outcome-mrb-inventory-reduction", "outcome-working-capital-released"], "decrease_good", "MRB System", "Dollar value of material sitting in MRB status."),
  indicator("indicator-aged-mrb-over-90", "Aged MRB Over 90 Days", "inventory_material_management", "aging_over_90_days", ["outcome-mrb-inventory-reduction", "outcome-working-capital-released"], "decrease_good", "MRB System", "Aged MRB exposure beyond 90 days."),
  indicator("indicator-aged-mrb-over-180", "Aged MRB Over 180 Days", "inventory_material_management", "aging_over_180_days", ["outcome-mrb-inventory-reduction", "outcome-working-capital-released"], "decrease_good", "MRB System", "Aged MRB exposure beyond 180 days."),
  indicator("indicator-bfe-status-visibility", "BFE Status Visibility", "inventory_material_management", "percent", ["outcome-bfe-visibility-control", "outcome-working-capital-released"], "increase_good", "Inventory/Spares System", "Percent of BFE with current, trusted status."),
  indicator("indicator-inventory-buffer-days", "Inventory Buffer Days", "inventory_material_management", "inventory_buffer_days", ["outcome-working-capital-released", "outcome-inventory-carrying-cost-reduction"], "decrease_good", "Inventory/Spares System", "Average buffer days carried for constrained or high-value material."),
  indicator("indicator-po-confirmation-cycle-time", "PO Confirmation Cycle Time", "supplier_performance", "cycle_time_hours", ["outcome-supplier-commitment-performance", "outcome-schedule-adherence"], "decrease_good", "ERP", "Elapsed time from PO issue to supplier confirmation."),
  indicator("indicator-past-due-po-lines", "Past-Due PO Lines", "supplier_performance", "count", ["outcome-supplier-commitment-performance", "outcome-schedule-adherence"], "decrease_good", "ERP", "Count of past-due purchase order lines."),
  indicator("indicator-asn-accuracy", "ASN Accuracy", "supplier_performance", "percent", ["outcome-supplier-commitment-performance"], "increase_good", "Supplier Portal", "Accuracy of advance shipping notice data."),
  indicator("indicator-supplier-slip-warning-days", "Supplier Slip Warning Days", "supplier_performance", "days", ["outcome-supplier-commitment-performance", "outcome-schedule-adherence"], "increase_good", "Supplier Portal", "Average warning days before a supplier slip affects committed work."),
  indicator("indicator-edi-transaction-error-rate", "EDI Transaction Error Rate", "supplier_performance", "transaction_error_rate", ["outcome-supplier-commitment-performance"], "decrease_good", "Supplier Portal", "Error rate on supplier EDI transactions."),
  indicator("indicator-inventory-accuracy", "Inventory Accuracy", "inventory_material_management", "percent", ["outcome-working-capital-released", "outcome-service-parts-fill-rate"], "increase_good", "Inventory/Spares System", "Accuracy of inventory records against physical or cycle count truth."),
  indicator("indicator-gigr-discrepancy-rate", "GI/GR Discrepancy Rate", "inventory_material_management", "percent", ["outcome-working-capital-released"], "decrease_good", "ERP", "Goods issue / goods receipt discrepancy rate."),
  indicator("indicator-unplanned-downtime", "Unplanned Downtime", "operations_technology", "downtime_minutes", ["outcome-oee", "outcome-operations-throughput"], "decrease_good", "Machine Telemetry", "Unplanned machine downtime on connected assets."),
  indicator("indicator-mtbf", "MTBF", "operations_technology", "mtbf_hours", ["outcome-oee"], "increase_good", "Machine Telemetry", "Mean time between failures."),
  indicator("indicator-mttr", "MTTR", "operations_technology", "mttr_hours", ["outcome-oee"], "decrease_good", "CMMS", "Mean time to repair."),
  indicator("indicator-predictive-maintenance-alert-effectiveness", "Predictive Maintenance Alert Effectiveness", "operations_technology", "percent", ["outcome-oee", "outcome-operations-throughput"], "increase_good", "Machine Telemetry", "Percent of alerts that prevent failure or reduce downtime."),
  indicator("indicator-critical-machine-connectivity", "Critical Machine Connectivity", "operations_technology", "percent", ["outcome-oee"], "increase_good", "Machine Telemetry", "Percent of critical machines connected to the operations technology layer."),
  indicator("indicator-iot-data-usability", "IoT Data Usability", "operations_technology", "percent", ["outcome-oee"], "increase_good", "Machine Telemetry", "Percent of connected critical assets with complete, usable data."),
  indicator("indicator-aog-engineering-response-time", "AOG Engineering Response Time", "mro_service_engineering", "median_hours", ["outcome-aog-downtime", "outcome-aircraft-availability"], "decrease_good", "AOG Support Desk", "Median engineering response time for AOG events."),
  indicator("indicator-repair-instruction-availability", "Repair Instruction Availability", "mro_service_engineering", "percent", ["outcome-aog-downtime", "outcome-service-turn-time"], "increase_good", "Maintenance Work Order System", "Percent of repair instructions available before the service need."),
  indicator("indicator-technical-disposition-cycle-time", "Technical Disposition Cycle Time", "mro_service_engineering", "cycle_time_hours", ["outcome-aog-downtime", "outcome-case-resolution-time", "outcome-service-turn-time"], "decrease_good", "PLM", "Elapsed time to complete technical disposition."),
  indicator("indicator-aog-sla", "Percent AOG Resolved Within SLA", "connected_customer_product_support", "percent", ["outcome-aog-downtime", "outcome-aircraft-availability"], "increase_good", "AOG Support Desk", "Percent of urgent AOG cases responded to or resolved within SLA."),
  indicator("indicator-repeat-work-rate", "Repeat Work Rate", "connected_customer_product_support", "percent", ["outcome-first-time-fix-rate", "outcome-service-turn-time"], "decrease_good", "Maintenance Work Order System", "Repeat work rate for field, service, or repair actions."),
  indicator("indicator-first-time-fix-readiness", "First-Time Fix Readiness", "connected_customer_product_support", "percent", ["outcome-first-time-fix-rate", "outcome-aircraft-availability"], "increase_good", "Maintenance Work Order System", "Percent of urgent field work with parts, instructions, and disposition ready before need."),
  indicator("indicator-stockout-days", "Stockout Days", "connected_customer_product_support", "days", ["outcome-service-parts-fill-rate", "outcome-service-turn-time"], "decrease_good", "Inventory/Spares System", "Days that service parts are unavailable for committed demand."),
  indicator("indicator-service-parts-stockout-days", "Service Parts Stockout Days", "connected_customer_product_support", "days", ["outcome-service-parts-fill-rate", "outcome-service-turn-time"], "decrease_good", "Inventory/Spares System", "Stockout days for service parts that affect continuity of maintenance, repair, or field support."),
] as const satisfies readonly LeadingOperationalIndicator[];

function sourceMetadataForIndicator(
  indicatorId?: string,
  sourceSystem?: EvidenceSignal["sourceSystem"],
): Partial<EvidenceSignal> {
  const indicatorCapability = LEADING_OPERATIONAL_INDICATORS.find(
    (indicator) => indicator.id === indicatorId,
  )?.businessCapability;
  const base = {
    freshness: "current" as const,
    reviewOwner: reviewOwnerForSource(sourceSystem, indicatorCapability),
    nextProofStep: nextProofStepForSource(sourceSystem, indicatorCapability),
  };
  switch (indicatorCapability) {
    case "completion_readiness":
      return {
        ...base,
        operationalUnit: "Final assembly completion",
        plant: "Everett final assembly",
        productionLine: "Final Assembly Line 2",
        productFamily: "Commercial aircraft final assembly",
      };
    case "digital_thread":
      return {
        ...base,
        operationalUnit: "Manufacturing engineering response",
        plant: "Structures manufacturing",
        manufacturingCell: "Composite assembly cell",
        productFamily: "Composite structures",
      };
    case "inventory_material_management":
      return {
        ...base,
        operationalUnit: "MRB, BFE, and inventory readiness",
        supplierName: sourceSystem === "Supplier Portal" ? "Constrained tier-one supplier set" : undefined,
        productFamily: "High-value constrained material",
      };
    case "supplier_performance":
      return {
        ...base,
        operationalUnit: "Supplier constraint control",
        productionLine: "Wing line constraint cell",
        supplierName: "Constrained tier-one supplier set",
        productFamily: "Wing structures and long-lead material",
      };
    case "operations_technology":
      return {
        ...base,
        operationalUnit: "Critical machine reliability",
        plant: "Machining operations",
        manufacturingCell: "Critical machining cell",
        productFamily: "Machined structures",
      };
    case "mro_service_engineering":
    case "connected_customer_product_support":
      return {
        ...base,
        operationalUnit: "AOG and service engineering response",
        customerSegment: "Operators with urgent service events",
        productFamily: "In-service fleet",
      };
    case "production":
    case "data_aggregation_visibility":
      return {
        ...base,
        operationalUnit: "Material readiness control",
        productionLine: "Final assembly work release",
        supplierName: "Constrained supplier set",
        productFamily: "Commercial aircraft final assembly",
      };
    case "quality":
      return {
        ...base,
        operationalUnit: "Quality inspection and nonconformance",
        plant: "Structures manufacturing",
        manufacturingCell: "Inspection gate cell",
        productFamily: "Composite structures",
      };
    default:
      return {
        ...base,
        operationalUnit: "Value realization review",
      };
  }
}

function reviewOwnerForSource(
  sourceSystem?: EvidenceSignal["sourceSystem"],
  capability?: BusinessCapability,
) {
  if (sourceSystem === "Finance Validation" || sourceSystem === "Finance") return "Finance validation owner";
  if (sourceSystem === "MRB System") return "MRB review owner";
  if (sourceSystem === "AOG Support Desk") return "AOG support desk lead";
  if (sourceSystem === "Machine Telemetry" || sourceSystem === "CMMS") return "Operations technology reliability lead";
  if (sourceSystem === "Inventory/Spares System") return "Inventory readiness owner";
  if (capability === "supplier_performance") return "Supplier readiness lead";
  if (capability === "digital_thread") return "Manufacturing engineering lead";
  if (capability === "completion_readiness") return "Completion readiness lead";
  return "Value realization lead";
}

function nextProofStepForSource(
  sourceSystem?: EvidenceSignal["sourceSystem"],
  capability?: BusinessCapability,
) {
  if (sourceSystem === "Finance Validation" || sourceSystem === "Finance") {
    return "Confirm finance-reviewed actuals before using this as validated financial benefit.";
  }
  if (sourceSystem === "Machine Telemetry" || sourceSystem === "CMMS") {
    return "Refresh machine-health evidence against the next operations reliability review.";
  }
  if (sourceSystem === "AOG Support Desk") {
    return "Review urgent-service response timestamps with support leadership before briefing.";
  }
  if (sourceSystem === "MRB System") {
    return "Reconcile MRB disposition evidence with inventory exposure before briefing.";
  }
  if (capability === "supplier_performance") {
    return "Confirm supplier constraint evidence against the next material readiness review.";
  }
  return "Refresh source evidence before the next executive value review.";
}

const signal = (
  id: string,
  contributionClaimId: string,
  evidenceType: EvidenceType,
  signalName: string,
  signalSummary: string,
  relatedLeadingIndicatorId: string | undefined,
  unitOfMeasure: UnitOfMeasure | undefined,
  displayValue: string | undefined,
  displayDelta: string | undefined,
  confidence: EvidenceSignal["confidence"] = "medium",
  evidenceStrength: EvidenceSignal["evidenceStrength"] = "moderate",
  sourceSystem?: EvidenceSignal["sourceSystem"],
): EvidenceSignal => ({
  id,
  contributionClaimId,
  evidenceType,
  signalName,
  signalSummary,
  relatedLeadingIndicatorId,
  unitOfMeasure,
  displayValue,
  displayDelta,
  timeWindow: "latest review cycle",
  sourceLabel: sourceSystem ? `${sourceSystem} review extract` : "Value realization review",
  sourceSystem,
  ...sourceMetadataForIndicator(relatedLeadingIndicatorId, sourceSystem),
  confidence,
  evidenceStrength,
});

export const EVIDENCE_SIGNALS = [
  signal("evidence-material-availability-start", "claim-material-readiness-schedule", "measured", "Material availability at start", "Material availability at start improved from 79% to 91%.", "indicator-material-availability-start", "percent", "91% ready at start", "+12 percentage points", "medium", "strong", "MES"),
  signal("evidence-shortage-warning-days", "claim-material-readiness-schedule", "measured", "Shortage advance warning", "Average shortage warning improved to 12.4 days.", "indicator-shortage-warning-days", "days", "12.4 warning days", "earlier warning", "medium", "moderate", "ERP"),
  signal("evidence-past-due-po-lines", "claim-supplier-commitment-risk", "measured", "Past-due PO lines", "Past-due PO lines reduced from 138 to 94.", "indicator-past-due-po-lines", "count", "94 past-due PO lines", "-44 lines", "medium", "moderate", "ERP"),
  signal("evidence-asn-accuracy", "claim-supplier-commitment-risk", "measured", "ASN accuracy", "ASN accuracy improved from 82% to 93%.", "indicator-asn-accuracy", "percent", "93% ASN accuracy", "+11 percentage points", "medium", "moderate", "Supplier Portal"),
  signal("evidence-blocked-wip-aging-improved", "claim-completion-blocker-visibility-schedule", "measured", "Blocked WIP aging improved", "Blocked WIP aging down from 14.2 days to 9.6 days.", "indicator-blocked-wip-aging", "aging_days", "9.6 days average blocked WIP age", "-4.6 days from baseline", "medium", "strong", "MES"),
  signal("evidence-completion-blockers-closed", "claim-completion-blocker-visibility-schedule", "measured", "Completion blockers closed per week", "Completion blockers closed per week increased from 19 to 31.", "indicator-completion-blockers-closed", "count_per_week", "31 blockers closed/week", "+12 per week", "medium", "moderate", "Manual Review"),
  signal("evidence-high-risk-blockers-reduced", "claim-completion-blocker-visibility-schedule", "risk_signal", "High-risk blockers reduced", "Late-stage high-risk blockers reduced by 6.", "indicator-late-stage-high-risk-blockers", "count", "6 fewer high-risk blockers", "-6 blockers", "medium", "moderate", "Manual Review"),
  signal("evidence-inspection-package-readiness", "claim-inspection-readiness-delivery", "measured", "Inspection package readiness", "Inspection package readiness improved to 89%.", "indicator-inspection-package-readiness", "percent", "89% inspection package readiness", undefined, "medium", "moderate", "Quality Inspection"),
  signal("evidence-closeout-record-completeness", "claim-closeout-record-control", "measured", "Closeout record completeness", "Closeout record completeness improved to 96%.", "indicator-closeout-record-completeness", "percent", "96% closeout record completeness", undefined, "medium", "strong", "QMS"),
  signal("evidence-finished-to-released-cycle", "claim-closeout-record-control", "measured", "Finished-to-released cycle time", "Finished-to-released cycle time down from 5.8 days to 3.2 days.", "indicator-finished-to-released-cycle-time", "cycle_time_days", "3.2 days finished-to-released", "-2.6 days", "medium", "moderate", "MES"),
  signal("evidence-engineering-response-cycle", "claim-engineering-response-schedule", "measured", "Engineering response cycle time", "Engineering response cycle time down from 4.0 days to 2.4 days.", "indicator-engineering-response-cycle-time", "cycle_time_days", "2.4 days engineering response", "-1.6 days", "medium", "strong", "PLM"),
  signal("evidence-shop-floor-sla", "claim-engineering-response-schedule", "measured", "Shop-floor engineering SLA", "Shop-floor engineering SLA improved to 86%.", "indicator-shop-floor-engineering-sla", "percent", "86% within SLA", undefined, "medium", "moderate", "PLM"),
  signal("evidence-work-instruction-aging", "claim-work-instruction-quality-fpy", "measured", "Work instruction revision aging", "Work instruction revision aging down from 19.2 days to 11.3 days.", "indicator-work-instruction-revision-aging", "aging_days", "11.3 days revision aging", "-7.9 days", "medium", "moderate", "PLM"),
  signal("evidence-routing-clarification-issues", "claim-work-instruction-quality-fpy", "measured", "Routing clarification issues", "Repeat routing clarification issues down 21%.", "indicator-routing-clarification-issue-rate", "percent", "21% fewer repeat clarification issues", "-21%", "medium", "moderate", "MES"),
  signal("evidence-plm-mes-change-flow", "claim-engineering-change-flow", "measured", "PLM-to-MES change flow time", "PLM-to-MES change flow time down from 21 days to 13 days.", "indicator-plm-to-mes-change-flow-time", "cycle_time_days", "13 days PLM-to-MES flow", "-8 days", "medium", "moderate", "PLM"),
  signal("evidence-me-review-proof", "claim-work-instruction-quality-fpy", "qualitative_proof", "Manufacturing engineering review", "Manufacturing engineering review found fewer recurring ambiguity themes in revised instructions.", undefined, "qualitative_proof", "Manufacturing engineering review proof", undefined, "medium", "moderate", "Manual Review"),
  signal("evidence-aog-engineering-response", "claim-aog-engineering-response-downtime", "measured", "AOG engineering response time", "Median AOG engineering response down from 7.8 hours to 4.5 hours.", "indicator-aog-engineering-response-time", "median_hours", "4.5 hrs median response", "-3.3 hrs", "high", "strong", "AOG Support Desk"),
  signal("evidence-aog-sla", "claim-aog-engineering-response-downtime", "measured", "Urgent case SLA performance", "86% of urgent cases responded to within SLA.", "indicator-aog-sla", "percent", "86% within SLA", undefined, "high", "strong", "AOG Support Desk"),
  signal("evidence-repair-instruction-ready", "claim-aog-engineering-response-downtime", "control_signal", "Repair instruction availability", "Repair instruction availability improved to 88% before need.", "indicator-repair-instruction-availability", "percent", "88% available before need", undefined, "high", "moderate", "Maintenance Work Order System"),
  signal("evidence-technical-disposition-cycle", "claim-technical-disposition-service-turn", "measured", "Technical disposition cycle time", "Technical disposition cycle time down from 3.6 days to 2.1 days.", "indicator-technical-disposition-cycle-time", "cycle_time_days", "2.1 days disposition cycle", "-1.5 days", "high", "strong", "PLM"),
  signal("evidence-first-time-fix-readiness", "claim-first-time-fix-readiness", "measured", "First-time fix readiness", "First-time fix readiness improved from 68% to 76%.", "indicator-first-time-fix-readiness", "percent", "76% first-time fix readiness", "+8 percentage points", "medium", "moderate", "Maintenance Work Order System"),
  signal("evidence-mrb-disposition-cycle", "claim-mrb-bfe-capital-release", "measured", "MRB disposition cycle time", "MRB disposition cycle time down from 28 days to 17 days.", "indicator-mrb-disposition-cycle-time", "cycle_time_days", "17 days disposition cycle", "-11 days", "medium", "strong", "MRB System"),
  signal("evidence-aged-mrb-reduced", "claim-mrb-bfe-capital-release", "estimated", "Aged MRB over 90 days", "Aged MRB over 90 days reduced by $380K.", "indicator-aged-mrb-over-90", "dollars_released", "$380K aged MRB reduction", "-$380K", "medium", "moderate", "MRB System"),
  signal("evidence-bfe-visibility", "claim-mrb-bfe-capital-release", "control_signal", "BFE status visibility", "BFE real-time status visibility improved to 82%.", "indicator-bfe-status-visibility", "percent", "82% BFE status visibility", undefined, "medium", "moderate", "Inventory/Spares System"),
  signal("evidence-capital-forecast", "claim-mrb-bfe-capital-release", "estimated", "Working capital release forecast", "Forecasted $1.2M working capital release; finance review pending.", undefined, "dollars_released", "$1.2M forecasted release", undefined, "medium", "moderate", "Finance Validation"),
  signal("evidence-critical-machine-connectivity", "claim-predictive-maintenance-oee", "adoption_signal", "Critical machine connectivity", "Critical machine connectivity improved to 74%.", "indicator-critical-machine-connectivity", "percent", "74% connected", undefined, "medium", "moderate", "Machine Telemetry"),
  signal("evidence-iot-data-usability", "claim-predictive-maintenance-oee", "control_signal", "IoT data usability", "IoT data usability improved to 68%.", "indicator-iot-data-usability", "percent", "68% usable data", undefined, "medium", "moderate", "Machine Telemetry"),
  signal("evidence-downtime-reduced", "claim-predictive-maintenance-oee", "measured", "Unplanned downtime reduction", "Unplanned downtime reduced by 420 minutes/month on connected assets.", "indicator-unplanned-downtime", "downtime_minutes", "420 minutes/month avoided", "-420 minutes/month", "medium", "moderate", "Machine Telemetry"),
  signal("evidence-predictive-alerts", "claim-predictive-maintenance-oee", "risk_signal", "Predictive alert effectiveness", "Predictive alerts prevented or reduced 6 failure events.", "indicator-predictive-maintenance-alert-effectiveness", "count", "6 failure events reduced", undefined, "medium", "moderate", "CMMS"),
] as const satisfies readonly EvidenceSignal[];

const claim = (
  id: string,
  outcomeMetricId: string,
  leadingIndicatorIds: string[],
  contributionType: ContributionType,
  attributionStrength: AttributionStrength,
  claimSummary: string,
  valueHypothesis: string,
  leadershipInterpretation: string,
  realizationStatus: BenefitRealizationStatus,
  confidence: ContributionClaim["confidence"],
  evidenceSignalIds: string[],
  forecastedImpact?: ForecastedImpact,
): ContributionClaim => ({
  id,
  outcomeMetricId,
  leadingIndicatorIds,
  contributionType,
  attributionStrength,
  claimSummary,
  valueHypothesis,
  leadershipInterpretation,
  realizationStatus,
  confidence,
  additiveSafe: false,
  additiveWarning:
    "Forecasted benefits are not additive by default because several initiatives can influence the same enterprise outcome.",
  evidenceSignalIds,
  forecastedImpact,
});

export const CONTRIBUTION_CLAIMS = [
  claim(
    "claim-material-readiness-schedule",
    "outcome-schedule-adherence",
    ["indicator-material-availability-start", "indicator-shortage-warning-days", "indicator-past-due-po-lines"],
    "risk_reduction",
    "contributing",
    "Material readiness visibility contributes to Schedule Adherence by improving start-of-work readiness and shortage warning time.",
    "Earlier shortage and staging signals should reduce production disruption from missing materials.",
    "The evidence supports a contributing risk-reduction relationship to schedule adherence; MES and ERP remain the systems of record for actual schedule and material performance.",
    "partially_realized",
    "medium",
    ["evidence-material-availability-start", "evidence-shortage-warning-days"],
  ),
  claim(
    "claim-supplier-commitment-risk",
    "outcome-supplier-commitment-performance",
    ["indicator-past-due-po-lines", "indicator-asn-accuracy", "indicator-supplier-slip-warning-days", "indicator-shortage-warning-days"],
    "risk_reduction",
    "risk_reduction",
    "Supplier commitment risk monitoring reduces risk around supplier performance by surfacing late PO lines, ASN issues, and slip warning signals earlier.",
    "Better supplier warning and ASN control should lower surprise shortages and protect production stability.",
    "Supplier evidence should be interpreted as risk-reduction and contribution evidence, not proof that OutcomeLine owns supplier performance baselines.",
    "in_progress",
    "medium",
    ["evidence-past-due-po-lines", "evidence-asn-accuracy"],
  ),
  claim(
    "claim-completion-blocker-visibility-schedule",
    "outcome-schedule-adherence",
    ["indicator-blocked-wip-aging", "indicator-completion-blockers-closed", "indicator-late-stage-high-risk-blockers"],
    "risk_reduction",
    "contributing",
    "Completion Blocker Visibility contributes to Schedule Adherence by reducing late-stage blockers and improving readiness before scheduled completion dates.",
    "Improving blocker visibility should reduce avoidable schedule slips before late-stage work reaches final completion.",
    "Current roadmap work is expected to improve schedule adherence by reducing late-stage completion risk. Attribution is contributing, not sole-source.",
    "partially_realized",
    "medium",
    ["evidence-blocked-wip-aging-improved", "evidence-completion-blockers-closed", "evidence-high-risk-blockers-reduced"],
  ),
  claim(
    "claim-inspection-readiness-delivery",
    "outcome-aircraft-delivery-performance",
    ["indicator-inspection-package-readiness", "indicator-late-stage-high-risk-blockers"],
    "control_improvement",
    "contributing",
    "Inspection readiness control contributes to aircraft delivery performance by improving package readiness and reducing late acceptance blockers.",
    "Better inspection package readiness should reduce avoidable delays at final acceptance and delivery gates.",
    "The contribution is operationally plausible and contributing; QMS and operations BI remain the source of record for final delivery performance.",
    "partially_realized",
    "medium",
    ["evidence-inspection-package-readiness"],
  ),
  claim(
    "claim-closeout-record-control",
    "outcome-aircraft-delivery-performance",
    ["indicator-closeout-record-completeness", "indicator-finished-to-released-cycle-time"],
    "control_improvement",
    "contributing",
    "Digital closeout record control contributes to delivery readiness by improving record completeness and reducing finished-to-released cycle time.",
    "More complete closeout records should reduce release delays and improve completion readiness.",
    "Treat this as contribution evidence for aircraft delivery performance; closeout signals are leading evidence, not owned enterprise KPI movement.",
    "partially_realized",
    "medium",
    ["evidence-closeout-record-completeness", "evidence-finished-to-released-cycle"],
  ),
  claim(
    "claim-engineering-response-schedule",
    "outcome-schedule-adherence",
    ["indicator-engineering-response-cycle-time", "indicator-shop-floor-engineering-sla"],
    "cycle_time_reduction",
    "contributing",
    "Manufacturing engineering response contributes to schedule adherence by reducing the time production waits for engineering guidance.",
    "Faster engineering responses and better SLA performance should reduce schedule risk from unresolved production questions.",
    "This is a contributing operational signal; schedule adherence remains owned by MES and operations BI.",
    "partially_realized",
    "medium",
    ["evidence-engineering-response-cycle", "evidence-shop-floor-sla"],
  ),
  claim(
    "claim-work-instruction-quality-fpy",
    "outcome-first-pass-yield",
    ["indicator-work-instruction-revision-aging", "indicator-routing-clarification-issue-rate", "indicator-repeat-process-error-count"],
    "quality_improvement",
    "enabling",
    "Work Instruction Quality enables FPY improvement by reducing execution ambiguity and repeat process errors.",
    "Clearer and more current instructions should reduce repeat process errors and support first-pass execution.",
    "Instruction quality work is an enabling signal for FPY improvement. It should be interpreted with QMS/MES yield movement, not as standalone proof of causation.",
    "in_progress",
    "medium",
    ["evidence-work-instruction-aging", "evidence-routing-clarification-issues", "evidence-me-review-proof"],
  ),
  claim(
    "claim-engineering-change-flow",
    "outcome-engineering-change-cycle-time",
    ["indicator-plm-to-mes-change-flow-time", "indicator-engineering-change-incorporation-lag"],
    "cycle_time_reduction",
    "enabling",
    "Engineering change flow work enables improvement in engineering change cycle time by reducing PLM-to-MES handoff lag.",
    "Faster change flow should reduce lag between engineering release and shop-floor use.",
    "This is enabling evidence for digital thread performance; PLM and MES remain the sources of record for change cycle baselines.",
    "in_progress",
    "medium",
    ["evidence-plm-mes-change-flow"],
  ),
  claim(
    "claim-aog-engineering-response-downtime",
    "outcome-aog-downtime",
    ["indicator-aog-engineering-response-time", "indicator-repair-instruction-availability", "indicator-technical-disposition-cycle-time", "indicator-aog-sla"],
    "cycle_time_reduction",
    "contributing",
    "AOG Engineering Response contributes to AOG downtime reduction by improving engineering response and repair instruction readiness.",
    "Faster engineering response and better repair readiness should reduce urgent support waiting time.",
    "The evidence supports a contributing relationship to AOG downtime reduction; customer support and MRO systems remain the source of record for realized downtime.",
    "partially_realized",
    "high",
    ["evidence-aog-engineering-response", "evidence-aog-sla", "evidence-repair-instruction-ready"],
  ),
  claim(
    "claim-technical-disposition-service-turn",
    "outcome-service-turn-time",
    ["indicator-technical-disposition-cycle-time", "indicator-repair-instruction-availability"],
    "cycle_time_reduction",
    "contributing",
    "Technical disposition speed contributes to service turn time by reducing waiting time for approved engineering guidance.",
    "Faster disposition and repair readiness should shorten service execution delay for urgent maintenance decisions.",
    "The relationship is contributing until MRO validates realized service turn-time movement.",
    "partially_realized",
    "high",
    ["evidence-technical-disposition-cycle", "evidence-repair-instruction-ready"],
  ),
  claim(
    "claim-first-time-fix-readiness",
    "outcome-first-time-fix-rate",
    ["indicator-first-time-fix-readiness", "indicator-repair-instruction-availability", "indicator-service-parts-stockout-days"],
    "quality_improvement",
    "contributing",
    "First-time fix enablement contributes to first-time fix rate by improving readiness of parts, instructions, and technical disposition before field work starts.",
    "Better field readiness should reduce repeat visits and improve first-time resolution.",
    "This is contributing evidence; MRO and customer support systems remain the source of record for first-time fix rate.",
    "partially_realized",
    "medium",
    ["evidence-first-time-fix-readiness", "evidence-repair-instruction-ready"],
  ),
  claim(
    "claim-mrb-bfe-capital-release",
    "outcome-working-capital-released",
    ["indicator-mrb-inventory-value", "indicator-aged-mrb-over-90", "indicator-bfe-status-visibility", "indicator-mrb-disposition-cycle-time"],
    "working_capital_release",
    "contributing",
    "MRB and BFE inventory visibility contributes to working capital release by improving disposition, reducing aged inventory, and exposing excess buffers.",
    "Better visibility and faster disposition should reduce aged inventory exposure and support finance-reviewed capital release.",
    "The capital release is forecasted and finance review is pending; the claim should be treated as contributing evidence until validated.",
    "forecasted",
    "medium",
    ["evidence-mrb-disposition-cycle", "evidence-aged-mrb-reduced", "evidence-bfe-visibility", "evidence-capital-forecast"],
    {
      value: 1200000,
      unitOfMeasure: "dollars_released",
      displayValue: "$1.2M forecasted working capital release",
      timeHorizon: "next two quarters",
      estimateType: "owner_estimate",
      assumption: "MRB and BFE visibility improvements translate into disposition and buffer reduction after finance validation.",
      confidence: "medium",
    },
  ),
  claim(
    "claim-predictive-maintenance-oee",
    "outcome-oee",
    ["indicator-unplanned-downtime", "indicator-mtbf", "indicator-mttr", "indicator-predictive-maintenance-alert-effectiveness", "indicator-iot-data-usability"],
    "control_improvement",
    "contributing",
    "Predictive maintenance and machine visibility contribute to OEE improvement by reducing unplanned downtime and improving detection of equipment degradation.",
    "More connected assets and better data usability should reduce downtime and improve OEE inputs over time.",
    "The work contributes to OEE through downtime and visibility signals; OEE itself remains owned by the IoT platform and operations BI.",
    "in_progress",
    "medium",
    ["evidence-critical-machine-connectivity", "evidence-iot-data-usability", "evidence-downtime-reduced", "evidence-predictive-alerts"],
  ),
] as const satisfies readonly ContributionClaim[];

export type ValueLibraryOperationalMapping = {
  likelyOutcomeMetricIds: string[];
  leadingIndicatorIds: string[];
  contributionTypes: ContributionType[];
  attributionDefault: AttributionStrength;
  defaultEvidenceTypes: EvidenceType[];
  defaultUnitOptions: UnitOfMeasure[];
  leadershipInterpretationTemplate: string;
};

export const VALUE_LIBRARY_OPERATIONAL_MAPPINGS: Record<string, ValueLibraryOperationalMapping> = {
  "Production Flow Improvement": mapping(["outcome-operations-throughput", "outcome-schedule-adherence"], ["indicator-blocked-wip-aging", "indicator-material-availability-start"], ["throughput_improvement", "cycle_time_reduction"], "contributing"),
  "Schedule Adherence": mapping(["outcome-schedule-adherence", "outcome-aircraft-delivery-performance"], ["indicator-material-availability-start", "indicator-blocked-wip-aging", "indicator-engineering-response-cycle-time"], ["risk_reduction", "control_improvement"], "contributing"),
  "Bottleneck Reduction": mapping(["outcome-operations-throughput", "outcome-production-stability", "outcome-schedule-adherence", "outcome-aircraft-delivery-performance"], ["indicator-blocked-wip-aging", "indicator-late-stage-high-risk-blockers", "indicator-completion-blockers-closed", "indicator-unplanned-downtime"], ["cycle_time_reduction", "risk_reduction"], "contributing"),
  "Labor Productivity": mapping(["outcome-labor-efficiency"], ["indicator-material-availability-start"], ["throughput_improvement", "cost_avoidance"], "contributing"),
  "Material Readiness": mapping(["outcome-schedule-adherence", "outcome-aircraft-delivery-performance", "outcome-production-stability"], ["indicator-material-availability-start", "indicator-shortage-warning-days", "indicator-past-due-po-lines", "indicator-asn-accuracy", "indicator-inventory-accuracy"], ["risk_reduction", "visibility_improvement", "control_improvement"], "contributing"),
  "Tooling & Asset Readiness": mapping(["outcome-oee", "outcome-operations-throughput"], ["indicator-unplanned-downtime", "indicator-mtbf", "indicator-mttr"], ["risk_reduction", "control_improvement"], "contributing"),
  "Setup & Changeover Efficiency": mapping(["outcome-operations-throughput", "outcome-oee"], ["indicator-unplanned-downtime"], ["cycle_time_reduction", "throughput_improvement"], "contributing"),
  "Work-in-Progress Control": mapping(["outcome-schedule-adherence", "outcome-operations-throughput"], ["indicator-blocked-wip-aging"], ["control_improvement", "visibility_improvement"], "contributing"),
  "Build Completion Readiness": mapping(["outcome-aircraft-delivery-performance", "outcome-schedule-adherence", "outcome-completion-readiness"], ["indicator-inspection-package-readiness", "indicator-closeout-record-completeness", "indicator-finished-to-released-cycle-time", "indicator-blocked-wip-aging"], ["risk_reduction", "cycle_time_reduction", "control_improvement"], "contributing"),
  "Inspection Readiness": mapping(["outcome-first-pass-yield", "outcome-aircraft-delivery-performance"], ["indicator-inspection-package-readiness"], ["quality_improvement", "risk_reduction"], "contributing"),
  "Record Completion": mapping(["outcome-aircraft-delivery-performance"], ["indicator-closeout-record-completeness", "indicator-finished-to-released-cycle-time"], ["control_improvement", "cycle_time_reduction"], "contributing"),
  "Release Readiness": mapping(["outcome-aircraft-delivery-performance", "outcome-schedule-adherence"], ["indicator-finished-to-released-cycle-time", "indicator-late-stage-high-risk-blockers", "indicator-completion-blockers-closed", "indicator-blocked-wip-aging"], ["risk_reduction", "cycle_time_reduction"], "contributing"),
  "Nonconformance / Rework Closure": mapping(["outcome-rework-scrap-reduction", "outcome-cost-of-poor-quality"], ["indicator-mrb-disposition-cycle-time"], ["quality_improvement", "cycle_time_reduction"], "contributing"),
  "Delivery Commitment Support": mapping(["outcome-aircraft-delivery-performance", "outcome-schedule-adherence"], ["indicator-blocked-wip-aging", "indicator-material-availability-start"], ["risk_reduction", "visibility_improvement"], "contributing"),
  "Engineering Response": mapping(["outcome-schedule-adherence", "outcome-first-pass-yield", "outcome-rework-scrap-reduction", "outcome-engineering-change-cycle-time"], ["indicator-engineering-response-cycle-time", "indicator-shop-floor-engineering-sla", "indicator-work-instruction-revision-aging", "indicator-routing-clarification-issue-rate", "indicator-plm-to-mes-change-flow-time"], ["cycle_time_reduction", "quality_improvement"], "contributing"),
  "Routing Quality": mapping(["outcome-first-pass-yield", "outcome-rework-scrap-reduction"], ["indicator-routing-clarification-issue-rate", "indicator-work-instruction-revision-aging"], ["quality_improvement", "control_improvement"], "enabling"),
  "Work Instruction Quality": mapping(["outcome-first-pass-yield", "outcome-rework-scrap-reduction"], ["indicator-work-instruction-revision-aging", "indicator-routing-clarification-issue-rate", "indicator-repeat-process-error-count"], ["quality_improvement", "control_improvement"], "enabling"),
  "Change Release": mapping(["outcome-engineering-change-cycle-time", "outcome-schedule-adherence"], ["indicator-plm-to-mes-change-flow-time", "indicator-engineering-change-incorporation-lag", "indicator-engineering-response-cycle-time"], ["cycle_time_reduction", "adoption_enablement"], "contributing"),
  "Yield & Rework": mapping(["outcome-first-pass-yield", "outcome-rework-scrap-reduction", "outcome-cost-of-poor-quality"], ["indicator-work-instruction-revision-aging", "indicator-routing-clarification-issue-rate", "indicator-repeat-process-error-count"], ["quality_improvement", "cost_avoidance"], "contributing"),
  "AOG Response / AOG Engineering": mapping(["outcome-aog-downtime", "outcome-aircraft-availability", "outcome-service-turn-time", "outcome-first-time-fix-rate"], ["indicator-aog-engineering-response-time", "indicator-technical-disposition-cycle-time", "indicator-repair-instruction-availability", "indicator-aog-sla", "indicator-service-parts-stockout-days"], ["direct", "risk_reduction", "cycle_time_reduction"], "contributing"),
  "AOG Response": mapping(["outcome-aog-downtime", "outcome-aircraft-availability"], ["indicator-aog-engineering-response-time", "indicator-aog-sla", "indicator-repair-instruction-availability"], ["risk_reduction", "cycle_time_reduction"], "contributing"),
  "AOG Engineering": mapping(["outcome-aog-downtime", "outcome-aircraft-availability"], ["indicator-aog-engineering-response-time", "indicator-technical-disposition-cycle-time", "indicator-repair-instruction-availability"], ["cycle_time_reduction", "risk_reduction"], "contributing"),
  "First-Time Fix Enablement": mapping(["outcome-first-time-fix-rate", "outcome-service-turn-time"], ["indicator-first-time-fix-readiness", "indicator-repair-instruction-availability", "indicator-repeat-work-rate"], ["quality_improvement", "risk_reduction"], "contributing"),
  "Maintenance Turnaround Support": mapping(["outcome-service-turn-time", "outcome-case-resolution-time"], ["indicator-technical-disposition-cycle-time", "indicator-repair-instruction-availability"], ["cycle_time_reduction", "control_improvement"], "contributing"),
  "Repair Instructions": mapping(["outcome-service-turn-time", "outcome-aog-downtime"], ["indicator-repair-instruction-availability", "indicator-technical-disposition-cycle-time"], ["cycle_time_reduction", "control_improvement"], "contributing"),
  "Technical Disposition Speed": mapping(["outcome-case-resolution-time", "outcome-service-turn-time"], ["indicator-technical-disposition-cycle-time"], ["cycle_time_reduction"], "contributing"),
  "Service Continuity": mapping(["outcome-aog-downtime", "outcome-service-turn-time", "outcome-service-parts-fill-rate"], ["indicator-aog-sla", "indicator-service-parts-stockout-days", "indicator-technical-disposition-cycle-time"], ["risk_reduction", "control_improvement"], "contributing"),
  "Supply Risk Reduction": mapping(["outcome-schedule-adherence", "outcome-aircraft-delivery-performance", "outcome-supplier-commitment-performance"], ["indicator-past-due-po-lines", "indicator-po-confirmation-cycle-time", "indicator-asn-accuracy", "indicator-supplier-slip-warning-days", "indicator-shortage-warning-days"], ["risk_reduction", "visibility_improvement", "control_improvement"], "contributing"),
  "Supplier Commitment": mapping(["outcome-supplier-commitment-performance", "outcome-schedule-adherence", "outcome-aircraft-delivery-performance", "outcome-production-stability"], ["indicator-past-due-po-lines", "indicator-po-confirmation-cycle-time", "indicator-asn-accuracy", "indicator-supplier-slip-warning-days", "indicator-shortage-warning-days"], ["risk_reduction", "visibility_improvement", "control_improvement"], "contributing"),
  "Quality Escape / Nonconformance": mapping(["outcome-first-pass-yield", "outcome-rework-scrap-reduction", "outcome-cost-of-poor-quality", "outcome-production-stability"], ["indicator-repeat-process-error-count", "indicator-inspection-package-readiness", "indicator-mrb-disposition-cycle-time", "indicator-routing-clarification-issue-rate", "indicator-work-instruction-revision-aging"], ["quality_improvement", "risk_reduction", "cost_avoidance"], "contributing"),
  "Inventory Cost": mapping(["outcome-working-capital-released", "outcome-inventory-carrying-cost-reduction", "outcome-mrb-inventory-reduction", "outcome-bfe-visibility-control"], ["indicator-mrb-inventory-value", "indicator-aged-mrb-over-90", "indicator-aged-mrb-over-180", "indicator-inventory-buffer-days", "indicator-mrb-disposition-cycle-time", "indicator-bfe-status-visibility"], ["working_capital_release", "cost_avoidance", "control_improvement"], "contributing"),
  "Predictive Maintenance": mapping(["outcome-oee", "outcome-production-stability", "outcome-unplanned-downtime-reduction", "outcome-labor-efficiency"], ["indicator-critical-machine-connectivity", "indicator-iot-data-usability", "indicator-mtbf", "indicator-mttr", "indicator-predictive-maintenance-alert-effectiveness"], ["risk_reduction", "control_improvement"], "enabling"),
  "Asset / Material Traceability": mapping(["outcome-working-capital-released", "outcome-service-parts-fill-rate"], ["indicator-inventory-accuracy", "indicator-gigr-discrepancy-rate"], ["control_improvement", "visibility_improvement"], "contributing"),
  "Parts Substitution": mapping(["outcome-service-parts-fill-rate", "outcome-service-turn-time", "outcome-aircraft-availability", "outcome-aog-downtime"], ["indicator-service-parts-stockout-days", "indicator-repair-instruction-availability", "indicator-technical-disposition-cycle-time"], ["risk_reduction", "control_improvement"], "contributing"),
  "Avoided Operational Waste": mapping(["outcome-labor-efficiency", "outcome-inventory-carrying-cost-reduction"], ["indicator-blocked-wip-aging", "indicator-material-availability-start"], ["cost_avoidance", "cycle_time_reduction"], "contributing"),
};

const RULE_KEYWORD_BOOSTS: Record<string, string[]> = {
  "Material Readiness": [
    "shortage",
    "part shortage",
    "material",
    "supplier",
    "asn",
    "po",
    "past due",
    "inventory accuracy",
    "material availability",
    "constraint visibility",
  ],
  "Bottleneck Reduction": [
    "blocker",
    "blocked wip",
    "bottleneck",
    "queue aging",
    "constraint",
    "line of balance",
    "late stage blocker",
  ],
  "Build Completion Readiness": [
    "closeout",
    "completion",
    "inspection package",
    "release readiness",
    "finished to released",
    "late stage blocker",
  ],
  "Engineering Response": [
    "engineering response",
    "technical disposition",
    "routing clarification",
    "work instruction",
    "plm to mes",
    "shop floor engineering",
    "engineering sla",
    "production support ticket",
  ],
  "AOG Response / AOG Engineering": [
    "aog",
    "aircraft availability",
    "service turn",
    "repair instruction",
    "field support",
    "service part",
    "first time fix",
    "mro",
  ],
  "Inventory Cost": [
    "mrb",
    "bfe",
    "working capital",
    "aged inventory",
    "inventory carrying",
    "buffer stock",
    "disposition aging",
    "trapped inventory",
  ],
  "Predictive Maintenance": [
    "machine",
    "telemetry",
    "mtconnect",
    "iot",
    "downtime",
    "mtbf",
    "mttr",
    "predictive maintenance",
    "machine visibility",
    "equipment readiness",
    "critical asset",
  ],
  "Quality Escape / Nonconformance": [
    "first pass yield",
    "fpy",
    "rework",
    "scrap",
    "defect",
    "nonconformance",
    "ncr",
    "quality escape",
    "repeat process error",
    "inspection backlog",
  ],
  "Production Flow Improvement": [
    "flow",
    "throughput",
    "work movement",
    "production flow",
    "station flow",
  ],
  "Labor Productivity": [
    "labor",
    "crew wait",
    "touch time",
    "wait time",
    "productivity",
  ],
};

const RULE_INTERPRETATIONS: Record<string, string> = {
  "AOG Response / AOG Engineering":
    "Improves aircraft availability by reducing response friction across engineering disposition, repair instructions, service parts readiness, and field support.",
  "AOG Response":
    "Improves aircraft availability by reducing response friction across engineering disposition, repair instructions, service parts readiness, and field support.",
  "AOG Engineering":
    "Improves aircraft availability by reducing response friction across engineering disposition, repair instructions, service parts readiness, and field support.",
  "Avoided Operational Waste":
    "Frames the work as operational efficiency value by showing where labor, material, rework, waiting time, or excess movement is reduced across the production system.",
  "Bottleneck Reduction":
    "Positions the work as schedule-protection value by showing how production constraints are surfaced, owned, and reduced before they threaten aircraft delivery.",
  "Build Completion Readiness":
    "Connects completion readiness work to delivery confidence by showing whether late-stage blockers, inspection packages, and closeout records are ready for release.",
  "Engineering Response":
    "Shows how faster engineering-to-shop-floor response reduces avoidable delay, routing ambiguity, rework risk, and aging production constraints.",
  "Inventory Cost":
    "Frames the work as working-capital control by exposing aged inventory, buffer growth, MRB/BFE blockers, and disposition delays.",
  "Labor Productivity":
    "Connects labor productivity work to throughput by showing whether crews spend less time waiting on material, instructions, tools, approvals, or rework loops.",
  "Material Readiness":
    "Reduces schedule disruption by surfacing part shortages earlier and tying material availability to aircraft-level work execution.",
  "Parts Substitution":
    "Improves service continuity by showing where approved substitutions reduce part-driven delays, stockout impact, or repair turnaround risk.",
  "Production Flow Improvement":
    "Frames the work as throughput value by showing how work moves with fewer blockers, shorter queues, and clearer ownership across production flow.",
  "Repair Instructions":
    "Improves service and production response by making repair guidance easier to find, approve, and execute when aircraft or shop-floor issues arise.",
  "Routing Quality":
    "Reduces rework and ambiguity by improving routing clarity, reducing clarification loops, and helping work instructions match how production is actually executed.",
  "Schedule Adherence":
    "Connects roadmap work to schedule protection by showing how blockers, material constraints, and engineering response risks are reduced before they impact committed milestones.",
  "Service Continuity":
    "Improves customer and fleet support by reducing disruption from unresolved AOG cases, unavailable service parts, and delayed technical dispositions.",
  "Technical Disposition Speed":
    "Reduces service and production delay by shortening the time from issue discovery to approved technical disposition.",
  "Tooling & Asset Readiness":
    "Improves production stability by making critical tooling, equipment, and machine readiness visible before downtime or missing assets disrupt work.",
  "Work Instruction Quality":
    "Improves execution quality by reducing aged instructions, routing ambiguity, repeated process errors, and avoidable shop-floor clarification loops.",
  "Yield & Rework":
    "Improves quality execution by exposing defects, repeat process errors, and rework drivers early enough to reduce recurrence and release delays.",
  "Quality Escape / Nonconformance":
    "Improves quality execution by exposing nonconformance and inspection blockers early enough to reduce rework, recurrence, and release delays.",
  "Predictive Maintenance":
    "Improves production stability by making equipment health visible earlier and reducing the operational impact of unplanned downtime.",
};

const RULE_EXPLANATIONS: Record<string, string> = {
  "Material Readiness":
    "Recommended because material readiness work usually influences schedule adherence through shortage warning days, material availability, past-due POs, and supplier commitment signals.",
  "Bottleneck Reduction":
    "Recommended because bottleneck work usually supports schedule protection through blocked WIP aging, blocker closure, and high-risk constraint signals.",
  "Build Completion Readiness":
    "Recommended because completion readiness work supports delivery confidence through inspection readiness, closeout completeness, blocker aging, and finished-to-released flow.",
  "Engineering Response":
    "Recommended because manufacturing engineering response work usually supports schedule adherence, first-pass yield, and rework reduction through faster disposition and clearer production instructions.",
  "AOG Response / AOG Engineering":
    "Recommended because AOG response work usually contributes to aircraft availability through engineering response time, technical disposition cycle time, repair instruction availability, and service parts readiness.",
  "Inventory Cost":
    "Recommended because inventory visibility work usually supports working capital outcomes through aged MRB, BFE visibility, buffer days, and disposition cycle-time signals.",
  "Predictive Maintenance":
    "Recommended because machine visibility work usually supports OEE and downtime reduction through connectivity, telemetry usability, MTBF, MTTR, and predictive alert signals.",
  "Quality Escape / Nonconformance":
    "Recommended because quality and nonconformance work usually supports first-pass yield and rework reduction through NCR, defect recurrence, inspection, and repeat-error signals.",
};

function mapping(
  likelyOutcomeMetricIds: string[],
  leadingIndicatorIds: string[],
  contributionTypes: ContributionType[],
  attributionDefault: AttributionStrength,
): ValueLibraryOperationalMapping {
  const firstIndicator = LEADING_OPERATIONAL_INDICATORS.find((indicator) =>
    leadingIndicatorIds.includes(indicator.id),
  );
  return {
    likelyOutcomeMetricIds,
    leadingIndicatorIds,
    contributionTypes,
    attributionDefault,
    defaultEvidenceTypes: ["measured", "estimated", "qualitative_proof", "directional_signal"],
    defaultUnitOptions: firstIndicator ? [firstIndicator.unitOfMeasure] : ["qualitative_proof"],
    leadershipInterpretationTemplate:
      "This value item should be interpreted as contribution evidence for the linked business outcome, with attribution strength made explicit.",
  };
}

const KPI_TO_OUTCOME: Record<string, string> = {
  "kpi-schedule-adherence": "outcome-schedule-adherence",
  "kpi-aircraft-delivery-performance": "outcome-aircraft-delivery-performance",
  "kpi-aircraft-build-rate": "outcome-aircraft-build-rate",
  "kpi-production-stability": "outcome-production-stability",
  "kpi-throughput": "outcome-operations-throughput",
  "kpi-operations-throughput": "outcome-operations-throughput",
  "kpi-working-capital-released": "outcome-working-capital-released",
  "kpi-inventory-carrying-cost-reduction": "outcome-inventory-carrying-cost-reduction",
  "kpi-labor-efficiency": "outcome-labor-efficiency",
  "kpi-rework-scrap-reduction": "outcome-rework-scrap-reduction",
  "kpi-cost-of-poor-quality": "outcome-cost-of-poor-quality",
  "kpi-aircraft-availability": "outcome-aircraft-availability",
  "kpi-aog-downtime": "outcome-aog-downtime",
  "kpi-aog-response": "outcome-aog-downtime",
  "kpi-first-pass-yield": "outcome-first-pass-yield",
  "kpi-oee": "outcome-oee",
  "kpi-critical-machine-connectivity": "outcome-oee",
  "kpi-predictive-maintenance-alert-effectiveness": "outcome-oee",
  "kpi-engineering-change-cycle-time": "outcome-engineering-change-cycle-time",
  "kpi-supplier-commitment-performance": "outcome-supplier-commitment-performance",
  "kpi-supplier-otd": "outcome-supplier-commitment-performance",
  "kpi-supplier-lead-time": "outcome-supplier-commitment-performance",
  "kpi-mrb-inventory-reduction": "outcome-mrb-inventory-reduction",
  "kpi-bfe-visibility-control": "outcome-bfe-visibility-control",
  "kpi-disposition-turnaround": "outcome-service-turn-time",
  "kpi-case-resolution-time": "outcome-case-resolution-time",
  "kpi-resolution-time": "outcome-case-resolution-time",
  "kpi-return-to-service-time": "outcome-service-turn-time",
  "kpi-service-turn-time": "outcome-service-turn-time",
  "kpi-first-time-fix-rate": "outcome-first-time-fix-rate",
  "kpi-first-contact-resolution": "outcome-first-time-fix-rate",
  "kpi-service-parts-fill-rate": "outcome-service-parts-fill-rate",
  "kpi-spare-parts-availability": "outcome-service-parts-fill-rate",
  "kpi-delivery-commitment-attainment": "outcome-aircraft-delivery-performance",
  "kpi-engineering-response-time": "outcome-schedule-adherence",
  "kpi-engineering-response-time-to-production-issues": "outcome-schedule-adherence",
  "kpi-inspection-package-readiness": "outcome-aircraft-delivery-performance",
  "kpi-finished-to-released-cycle-time": "outcome-aircraft-delivery-performance",
  "kpi-inventory-accuracy": "outcome-schedule-adherence",
  "kpi-mttr": "outcome-oee",
  "kpi-rework-rate": "outcome-rework-scrap-reduction",
};

const KPI_TO_INDICATOR: Record<string, string> = {
  "kpi-material-readiness-rate": "indicator-material-availability-start",
  "kpi-material-availability-at-start-of-work": "indicator-material-availability-start",
  "kpi-work-in-progress-aging": "indicator-blocked-wip-aging",
  "kpi-blocked-wip-aging": "indicator-blocked-wip-aging",
  "kpi-build-completion": "indicator-completion-blockers-closed",
  "kpi-documentation-closeout": "indicator-closeout-record-completeness",
  "kpi-engineering-response-time-to-production-issues": "indicator-engineering-response-cycle-time",
  "kpi-engineering-response-time": "indicator-engineering-response-cycle-time",
  "kpi-disposition-turnaround": "indicator-technical-disposition-cycle-time",
  "kpi-technical-disposition-cycle-time": "indicator-technical-disposition-cycle-time",
  "kpi-routing-accuracy": "indicator-routing-clarification-issue-rate",
  "kpi-work-instruction-accuracy-usability": "indicator-work-instruction-revision-aging",
  "kpi-stockout-rate": "indicator-stockout-days",
  "kpi-service-parts-stockout-days": "indicator-service-parts-stockout-days",
  "kpi-first-time-fix-readiness": "indicator-first-time-fix-readiness",
  "kpi-plm-to-mes-change-flow-time": "indicator-plm-to-mes-change-flow-time",
  "kpi-engineering-change-incorporation-lag": "indicator-engineering-change-incorporation-lag",
  "kpi-inspection-package-readiness": "indicator-inspection-package-readiness",
  "kpi-finished-to-released-cycle-time": "indicator-finished-to-released-cycle-time",
  "kpi-case-aging": "indicator-technical-disposition-cycle-time",
  "kpi-data-accuracy-rate": "indicator-inventory-accuracy",
  "kpi-decision-cycle-time": "indicator-shortage-warning-days",
  "kpi-support-response": "indicator-aog-engineering-response-time",
  "kpi-delivery-commitment-attainment": "indicator-late-stage-high-risk-blockers",
  "kpi-inventory-accuracy": "indicator-inventory-accuracy",
  "kpi-critical-machine-connectivity": "indicator-critical-machine-connectivity",
  "kpi-mttr": "indicator-mttr",
  "kpi-predictive-maintenance-alert-effectiveness": "indicator-predictive-maintenance-alert-effectiveness",
  "kpi-rework-rate": "indicator-repeat-process-error-count",
};

function definitionFromOutcome(metric: BusinessOutcomeMetric): OperationalKpiDefinition {
  return {
    id: metric.id.replace("outcome-", "kpi-"),
    name: metric.name,
    businessCapability: metric.businessCapability,
    executiveFamily: businessCapabilityLabel(metric.businessCapability),
    operationalDomain: metric.aggregationLevel.replace(/_/g, " "),
    measureCategory: metric.lagType === "lagging" ? "business outcome metric" : "operational indicator",
    displayUnitLabel: unitLabel(metric.unitOfMeasure),
    primaryMeasure: {
      measureName: metric.name,
      unitOfMeasure: metric.unitOfMeasure,
      displayValue:
        metric.latestSnapshot?.displayValue ??
        "External system-of-record snapshot optional",
      displayDelta: metric.latestSnapshot
        ? `Source: ${metric.latestSnapshot.sourceLabel}`
        : "OutcomeLine tracks contribution evidence, not live enterprise KPI ownership",
      direction: "target_good",
      timeWindow: metric.latestSnapshot?.periodLabel,
    },
    supportingMeasures: LEADING_OPERATIONAL_INDICATORS.filter((indicator) =>
      indicator.relatedOutcomeMetricIds.includes(metric.id),
    )
      .slice(0, 4)
      .map((indicator) => ({
        measureName: indicator.name,
        unitOfMeasure: indicator.unitOfMeasure,
        displayValue: "Leading operational indicator",
        direction: indicator.direction,
      })),
    evidenceType: metric.latestSnapshot ? "observed_outcome_signal" : "directional_signal",
    timeWindow: metric.updateCadence,
    dataSourceLabel: metric.systemOfRecord,
    confidence: metric.latestSnapshot?.confidence ?? "medium",
    evidenceStrength: metric.latestSnapshot ? "moderate" : "weak",
    status: "forecast",
    outcomeMetricId: metric.id,
    leadingIndicatorIds: LEADING_OPERATIONAL_INDICATORS.filter((indicator) =>
      indicator.relatedOutcomeMetricIds.includes(metric.id),
    ).map((indicator) => indicator.id),
    defaultAttributionStrength: "contributing",
    defaultContributionType: "contributing",
  };
}

function definitionFromIndicator(indicator: LeadingOperationalIndicator): OperationalKpiDefinition {
  return {
    id: indicator.id.replace("indicator-", "kpi-"),
    name: indicator.name,
    businessCapability: indicator.businessCapability,
    executiveFamily: businessCapabilityLabel(indicator.businessCapability),
    operationalDomain: indicator.typicalSourceSystem ?? "operational review",
    measureCategory: "leading operational indicator",
    displayUnitLabel: unitLabel(indicator.unitOfMeasure),
    primaryMeasure: {
      measureName: indicator.name,
      unitOfMeasure: indicator.unitOfMeasure,
      displayValue: "Evidence signal tracked when available",
      displayDelta: "Indicator evidence supports contribution claims",
      direction: indicator.direction,
    },
    evidenceType: "directional_signal",
    dataSourceLabel: indicator.typicalSourceSystem,
    confidence: "medium",
    evidenceStrength: "moderate",
    status: "forecast",
    outcomeMetricId: indicator.relatedOutcomeMetricIds[0],
    leadingIndicatorIds: [indicator.id],
    defaultAttributionStrength: "contributing",
    defaultContributionType: "contributing",
  };
}

const compatibilityDefinitions: OperationalKpiDefinition[] = [
  ...BUSINESS_OUTCOME_METRICS.map(definitionFromOutcome),
  ...LEADING_OPERATIONAL_INDICATORS.map(definitionFromIndicator),
];

const extraCompatibilityKpis: OperationalKpiDefinition[] = Object.entries({
  "kpi-supplier-otd": "Supplier Commitment Performance",
  "kpi-supplier-lead-time": "PO Confirmation Cycle Time",
  "kpi-stockout-rate": "Stockout Days",
  "kpi-spare-parts-availability": "Service Parts Fill Rate",
  "kpi-material-readiness-rate": "Material Availability at Start of Work",
  "kpi-throughput": "Operations Throughput",
  "kpi-work-in-progress-aging": "Blocked WIP Aging",
  "kpi-build-completion": "Completion Blockers Closed per Week",
  "kpi-documentation-closeout": "Closeout Record Completeness",
  "kpi-delivery-commitment-attainment": "Aircraft Delivery Performance",
  "kpi-routing-accuracy": "Routing Clarification Issue Rate",
  "kpi-work-instruction-accuracy-usability": "Work Instruction Revision Aging",
  "kpi-disposition-turnaround": "Technical Disposition Cycle Time",
  "kpi-engineering-response-time-to-production-issues": "Engineering Response Cycle Time",
  "kpi-decision-cycle-time": "Shortage Advance Warning Days",
  "kpi-data-accuracy-rate": "Inventory Accuracy",
  "kpi-aog-response": "AOG Downtime",
  "kpi-return-to-service-time": "Service Turn Time",
  "kpi-support-response": "AOG Engineering Response Time",
  "kpi-first-contact-resolution": "First-Time Fix Rate",
  "kpi-case-aging": "Case Resolution Time",
}).map(([id, name]) => {
  const outcomeMetric = businessOutcomeMetricForKpi({ id, kpiName: name });
  const indicatorMetric = leadingOperationalIndicatorForKpi({ id, kpiName: name });
  const source = outcomeMetric
    ? definitionFromOutcome(outcomeMetric)
    : indicatorMetric
      ? definitionFromIndicator(indicatorMetric)
      : definitionFromOutcome(BUSINESS_OUTCOME_METRICS[0]);
  return {
    ...source,
    id,
    name,
    aliases: [source.name],
  };
});

export const OPERATIONAL_KPI_DEFINITIONS: readonly OperationalKpiDefinition[] = [
  ...compatibilityDefinitions,
  ...extraCompatibilityKpis.filter(
    (extra) => !compatibilityDefinitions.some((definition) => definition.id === extra.id),
  ),
];

export function businessCapabilityLabel(capability?: BusinessCapability | string) {
  const labels: Record<string, string> = {
    program_performance: "Program Performance",
    data_aggregation_visibility: "Data Aggregation & Visibility",
    production: "Production",
    completion_readiness: "Completion Readiness",
    labor_facilities_equipment: "Labor / Facilities / Equipment",
    digital_thread: "Digital Thread",
    supplier_performance: "Supplier Performance",
    inventory_material_management: "Inventory and Material Management",
    quality: "Quality",
    operations_technology: "Operations Technology",
    connected_customer_product_support: "Connected Customer / Product Support",
    mro_service_engineering: "MRO / Service Engineering",
    finance_working_capital: "Finance / Working Capital",
  };
  return labels[String(capability ?? "")] ?? "Operational Value";
}

export function evidenceTypeLabel(type?: EvidenceType | string) {
  const labels: Record<string, string> = {
    measured: "Measured",
    estimated: "Estimated",
    qualitative_proof: "Qualitative Proof",
    directional_signal: "Directional Signal",
    observed_outcome_signal: "Observed Outcome Signal",
    adoption_signal: "Adoption Signal",
    control_signal: "Control Signal",
    risk_signal: "Risk Signal",
    realization_review: "Realization Review",
  };
  return labels[String(type ?? "")] ?? "Evidence Signal";
}

export function attributionStrengthLabel(strength?: AttributionStrength | string) {
  const labels: Record<string, string> = {
    direct: "Direct",
    contributing: "Contributing",
    enabling: "Enabling",
    risk_reduction: "Contributing",
    correlated_signal: "Influencing",
    unknown: "Unknown",
  };
  return labels[String(strength ?? "")] ?? "Unknown";
}

export function realizationStatusLabel(status?: BenefitRealizationStatus | string) {
  const labels: Record<string, string> = {
    hypothesized: "Hypothesized",
    planned: "Planned",
    forecasted: "Forecasted",
    in_progress: "In Progress",
    partially_realized: "Partially Realized",
    realized: "Realized",
    validated: "Validated",
    revised: "Revised",
    not_realized: "Not Realized",
    at_risk: "At Risk",
  };
  return labels[String(status ?? "")] ?? "Unknown";
}

export function contributionTypeLabel(type?: ContributionType | string) {
  const labels: Record<string, string> = {
    direct: "Direct",
    contributing: "Contributing",
    enabling: "Enabling",
    risk_reduction: "Risk Reduction",
    cost_avoidance: "Cost Avoidance",
    cycle_time_reduction: "Cycle Time Reduction",
    throughput_improvement: "Throughput Improvement",
    quality_improvement: "Quality Improvement",
    visibility_improvement: "Visibility Improvement",
    control_improvement: "Control Improvement",
    working_capital_release: "Working Capital Release",
    adoption_enablement: "Adoption Enablement",
  };
  return labels[String(type ?? "")] ?? "Contribution";
}

export function unitLabel(unit?: UnitOfMeasure | string) {
  const labels: Record<string, string> = {
    percent: "%",
    percentage_point_change: "percentage points",
    count: "count",
    count_per_day: "count/day",
    count_per_week: "count/week",
    count_per_month: "count/month",
    days: "days",
    hours: "hours",
    minutes: "minutes",
    seconds: "seconds",
    cycle_time_days: "cycle time days",
    cycle_time_hours: "cycle time hours",
    median_days: "median days",
    median_hours: "median hours",
    p90_days: "p90 hours",
    p90_hours: "p90 hours",
    aircraft_per_month: "aircraft/month",
    shipsets_per_month: "shipsets/month",
    jobs_per_week: "jobs/week",
    jobs_per_bay: "jobs/bay",
    jobs_per_station: "jobs/station",
    cycles_per_hour: "cycles/hour",
    labor_hours: "labor hours",
    labor_hours_per_unit: "labor hours/unit",
    labor_hours_per_week: "labor hours/week",
    output_per_employee: "output/employee",
    picks_per_labor_hour: "picks/labor hour",
    downtime_minutes: "downtime minutes",
    downtime_hours: "downtime hours",
    dollars: "dollars",
    dollars_released: "dollars released",
    dollars_avoided: "dollars avoided",
    dollars_at_risk: "dollars at risk",
    inventory_turns: "turns/year",
    inventory_buffer_days: "buffer days",
    inventory_value: "inventory value",
    aging_days: "aging days",
    aging_over_90_days: "aging >90 days",
    aging_over_180_days: "aging >180 days",
    transaction_error_rate: "transaction error rate",
    transmission_success_rate: "transmission success rate",
    availability_percent: "availability %",
    performance_percent: "performance %",
    quality_percent: "quality %",
    oee_percent: "OEE %",
    mtbf_hours: "MTBF hours",
    mttr_hours: "MTTR hours",
    first_pass_yield_percent: "FPY %",
    scrap_dollars: "scrap dollars",
    rework_hours: "rework hours",
    rework_dollars: "rework dollars",
    mrb_value: "MRB value",
    bfe_value: "BFE value",
    csat: "CSAT",
    nps: "NPS",
    qualitative_proof: "qualitative proof",
  };
  return labels[String(unit ?? "")] ?? String(unit ?? "measure");
}

export function businessOutcomeMetricForKpi(kpi: OperationalKpiLookup) {
  const normalized = normalizeKpiLookup(kpi.id ?? kpi.kpiKey ?? kpi.kpiName);
  const mappedId = KPI_TO_OUTCOME[normalized];
  return (
    BUSINESS_OUTCOME_METRICS.find((metric) => metric.id === mappedId) ??
    BUSINESS_OUTCOME_METRICS.find(
      (metric) => normalizeKpiLookup(metric.name) === normalized ||
        normalizeKpiLookup(metric.id) === normalized,
    )
  );
}

export function leadingOperationalIndicatorForKpi(kpi: OperationalKpiLookup) {
  const normalized = normalizeKpiLookup(kpi.id ?? kpi.kpiKey ?? kpi.kpiName);
  const mappedId = KPI_TO_INDICATOR[normalized];
  return (
    LEADING_OPERATIONAL_INDICATORS.find((indicator) => indicator.id === mappedId) ??
    LEADING_OPERATIONAL_INDICATORS.find(
      (indicator) => normalizeKpiLookup(indicator.name) === normalized ||
        normalizeKpiLookup(indicator.id) === normalized,
    )
  );
}

export function contributionClaimForKpi(kpi: OperationalKpiLookup) {
  const outcome = businessOutcomeMetricForKpi(kpi);
  const indicator = leadingOperationalIndicatorForKpi(kpi);
  return (
    CONTRIBUTION_CLAIMS.find((claim) =>
      outcome && indicator
        ? claim.outcomeMetricId === outcome.id &&
          claim.leadingIndicatorIds?.includes(indicator.id)
        : false,
    ) ??
    CONTRIBUTION_CLAIMS.find((claim) =>
      indicator ? claim.leadingIndicatorIds?.includes(indicator.id) : false,
    ) ??
    CONTRIBUTION_CLAIMS.find((claim) =>
      outcome ? claim.outcomeMetricId === outcome.id : false,
    )
  );
}

export function evidenceSignalsForClaim(claimId?: string) {
  return EVIDENCE_SIGNALS.filter((signal) => signal.contributionClaimId === claimId);
}

export function outcomeMetricById(metricId?: string) {
  return BUSINESS_OUTCOME_METRICS.find((metric) => metric.id === metricId);
}

export function leadingIndicatorById(indicatorId?: string) {
  return LEADING_OPERATIONAL_INDICATORS.find((indicator) => indicator.id === indicatorId);
}

export function operationalDefinitionForKpi(kpi: OperationalKpiLookup) {
  const normalized = normalizeKpiLookup(kpi.id ?? kpi.kpiKey ?? kpi.kpiName);
  return (
    OPERATIONAL_KPI_DEFINITIONS.find(
      (definition) =>
        normalizeKpiLookup(definition.id) === normalized ||
        normalizeKpiLookup(definition.name) === normalized ||
        definition.aliases?.some((alias) => normalizeKpiLookup(alias) === normalized),
    ) ??
    (businessOutcomeMetricForKpi(kpi)
      ? definitionFromOutcome(businessOutcomeMetricForKpi(kpi)!)
      : leadingOperationalIndicatorForKpi(kpi)
        ? definitionFromIndicator(leadingOperationalIndicatorForKpi(kpi)!)
        : OPERATIONAL_KPI_DEFINITIONS[0])
  );
}

export function operationalMeasureFromKpi(
  kpi: OperationalKpiLookup,
  context: {
    impactIndex?: number;
    programIds?: string[];
    initiativeIds?: string[];
    valueItemIds?: string[];
  } = {},
): OperationalImpactMeasure {
  const definition = operationalDefinitionForKpi(kpi);
  const claim = contributionClaimForKpi(kpi);
  const evidence = evidenceSignalsForClaim(claim?.id)[0];
  return {
    ...definition,
    primaryMeasure: evidence?.displayValue
      ? {
          measureName: evidence.signalName,
          unitOfMeasure: evidence.unitOfMeasure ?? definition.primaryMeasure.unitOfMeasure,
          displayValue: evidence.displayValue,
          displayDelta: evidence.displayDelta,
          direction:
            leadingIndicatorById(evidence.relatedLeadingIndicatorId)?.direction ??
            definition.primaryMeasure.direction,
          timeWindow: evidence.timeWindow,
        }
      : definition.primaryMeasure,
    evidenceType: evidence?.evidenceType ?? definition.evidenceType,
    confidence: evidence?.confidence ?? definition.confidence,
    evidenceStrength: evidence?.evidenceStrength ?? definition.evidenceStrength,
    impactIndex: context.impactIndex,
    contributingProgramIds: context.programIds ?? [],
    contributingInitiativeIds: context.initiativeIds ?? [],
    contributingValueItemIds: context.valueItemIds ?? [],
  };
}

export function suggestOutcomeContributionFromValueItem(
  valueItem: OutcomeContributionSuggestionInput,
  program?: Pick<OutcomeContributionSuggestionInput, "programName" | "programObjective" | "programBusinessAreaName">,
  initiative?: Pick<OutcomeContributionSuggestionInput, "initiativeTitle" | "initiativeDescription" | "parentOutcomeNames">,
  valueLibraryCategory?: string,
): OutcomeContributionSuggestion {
  const mergedInput = {
    ...valueItem,
    programName: valueItem.programName ?? program?.programName,
    programObjective: valueItem.programObjective ?? program?.programObjective,
    programBusinessAreaName: valueItem.programBusinessAreaName ?? program?.programBusinessAreaName,
    initiativeTitle: valueItem.initiativeTitle ?? initiative?.initiativeTitle,
    initiativeDescription: valueItem.initiativeDescription ?? initiative?.initiativeDescription,
    parentOutcomeNames: valueItem.parentOutcomeNames ?? initiative?.parentOutcomeNames,
    valueCategoryName: valueItem.valueCategoryName ?? valueLibraryCategory,
  };
  const match = valueLibraryMappingMatchForValueItem(mergedInput);
  const mapping = match.mapping;
  const kpiOutcomes = (valueItem.kpiNames ?? [])
    .map((kpiName) => businessOutcomeMetricForKpi({ kpiName }))
    .filter((metric): metric is BusinessOutcomeMetric => Boolean(metric));
  const parentOutcomes = (mergedInput.parentOutcomeNames ?? [])
    .map((name) => businessOutcomeMetricForKpi({ kpiName: name }) ?? outcomeMetricByName(name))
    .filter((metric): metric is BusinessOutcomeMetric => Boolean(metric));
  const likelyBusinessOutcomeMetrics = uniqueById([
    ...parentOutcomes,
    ...kpiOutcomes,
    ...mapping.likelyOutcomeMetricIds
      .map((id) => outcomeMetricById(id))
      .filter((metric): metric is BusinessOutcomeMetric => Boolean(metric)),
  ]).slice(0, 5);
  const likelyLeadingIndicators = uniqueById(
    mapping.leadingIndicatorIds
      .map((id) => leadingIndicatorById(id))
      .filter((indicator): indicator is LeadingOperationalIndicator => Boolean(indicator)),
  ).slice(0, 6);
  const programOutcomeAligned =
    likelyBusinessOutcomeMetrics.some((metric) =>
      (mergedInput.parentOutcomeNames ?? []).includes(metric.name),
    ) ||
    likelyBusinessOutcomeMetrics.some((metric) =>
      `${mergedInput.programName ?? ""} ${mergedInput.programObjective ?? ""}`
        .toLowerCase()
        .includes(metric.name.toLowerCase()),
    );
  const suggestedConfidence = confidenceForMapping(match.score, match.isFallback, programOutcomeAligned);
  const defaultContributionType =
    mapping.contributionTypes.find((type) => type !== "direct") ??
    mapping.contributionTypes[0] ??
    "contributing";
  const primaryOutcome = likelyBusinessOutcomeMetrics[0];
  const indicatorNames = likelyLeadingIndicators
    .slice(0, 3)
    .map((indicator) => indicator.name.toLowerCase())
    .join(", ");
  const suggestedClaimSummary = `${mergedInput.title || mergedInput.initiativeTitle || "This value item"} is expected to ${contributionTypeLabel(defaultContributionType).toLowerCase()} ${primaryOutcome?.name ?? "the selected business outcome"} by improving ${indicatorNames || "near-term operational signals"}.`;
  const sourceSystems = sourceSystemsForMapping(match.ruleName, likelyLeadingIndicators);
  const evidenceExpectation = evidenceExpectationForMapping(mapping, sourceSystems);
  const whySuggested = whySuggestedForMapping(match, mergedInput, programOutcomeAligned);
  return {
    likelyBusinessOutcomeMetrics,
    likelyLeadingIndicators,
    likelyLeadingOperationalIndicators: likelyLeadingIndicators,
    defaultContributionType,
    defaultAttributionStrength: mapping.attributionDefault,
    suggestedEvidenceTypes: mapping.defaultEvidenceTypes,
    suggestedSourceSystems: sourceSystems,
    suggestedUnits: mapping.defaultUnitOptions,
    suggestedEvidenceExpectation: evidenceExpectation,
    suggestedClaimSummary,
    suggestedLeadershipInterpretation:
      RULE_INTERPRETATIONS[match.ruleName] ||
      mapping.leadershipInterpretationTemplate ||
      `This value item is expected to influence ${primaryOutcome?.name ?? "the selected business outcome"} through ${indicatorNames || "near-term operational evidence"}. Attribution should be treated as ${attributionStrengthLabel(mapping.attributionDefault).toLowerCase()} unless evidence supports a direct claim.`,
    suggestedValueHypothesis:
      primaryOutcome && indicatorNames
        ? `Improving ${indicatorNames} should support ${primaryOutcome.name} over the review horizon.`
        : "Improving the selected leading indicators should support the linked business outcome over the review horizon.",
    suggestedReviewCadence: defaultReviewCadenceForMapping(mapping),
    suggestedConfidence,
    whySuggested,
    matchedRuleIds: [`rule-${normalizeKpiLookup(match.ruleName)}`],
    matchedRuleNames: [match.ruleName],
    isHighConfidence: suggestedConfidence === "High",
    requiresUserConfirmation:
      suggestedConfidence === "Low" ||
      ["Avoided Operational Waste", "Labor Productivity", "Production Flow Improvement", "Schedule Adherence"].includes(match.ruleName),
    fallbackReason: match.isFallback
      ? "Manual review recommended because the value item does not yet strongly match a domain-specific outcome mapping rule."
      : undefined,
  };
}

export function createContributionClaimDraft(input: {
  valueItemId?: string;
  programId?: string;
  initiativeId?: string;
  outcomeMetricId: string;
  leadingIndicatorIds: string[];
  contributionType: ContributionType;
  attributionStrength: AttributionStrength;
  realizationStatus?: BenefitRealizationStatus;
  claimSummary?: string;
  valueHypothesis?: string;
  leadershipInterpretation?: string;
  confidence?: "low" | "medium" | "high";
  forecastedImpact?: ForecastedImpact;
  reviewCadence?: ReviewCadence;
  nextReviewDate?: string;
  lastReviewedDate?: string;
  reviewOwner?: string;
  reviewNotes?: string;
  evidenceSignalIds?: string[];
}): ValueItemContributionClaim {
  const outcome = outcomeMetricById(input.outcomeMetricId);
  const indicatorNames = input.leadingIndicatorIds
    .map((id) => leadingIndicatorById(id)?.name)
    .filter(Boolean)
    .join(", ");
  const mechanism =
    indicatorNames || "the selected leading operational indicators";
  const attribution = attributionStrengthLabel(input.attributionStrength).toLowerCase();
  return {
    id: `claim-${stableId([input.valueItemId, input.outcomeMetricId, ...input.leadingIndicatorIds])}`,
    valueItemId: input.valueItemId,
    programId: input.programId,
    initiativeId: input.initiativeId,
    outcomeMetricId: input.outcomeMetricId,
    leadingIndicatorIds: input.leadingIndicatorIds,
    contributionType: input.contributionType,
    attributionStrength: input.attributionStrength,
    claimSummary:
      input.claimSummary ??
      `This value item is expected to ${contributionTypeLabel(input.contributionType).toLowerCase()} ${outcome?.name ?? "the selected business outcome"} by improving ${mechanism}.`,
    valueHypothesis:
      input.valueHypothesis ??
      `Improving ${mechanism} should support ${outcome?.name ?? "the linked business outcome"} over the review horizon.`,
    leadershipInterpretation:
      input.leadershipInterpretation ??
      `This should be interpreted as ${attribution} contribution evidence, not sole-source proof of enterprise KPI movement.`,
    forecastedImpact: input.forecastedImpact,
    realizationStatus: input.realizationStatus ?? "hypothesized",
    confidence: input.confidence ?? "medium",
    reviewCadence: input.reviewCadence,
    nextReviewDate: input.nextReviewDate,
    lastReviewedDate: input.lastReviewedDate,
    reviewOwner: input.reviewOwner,
    reviewNotes: input.reviewNotes,
    additiveSafe: false,
    additiveWarning:
      "Do not add this forecast into portfolio totals unless a finance or operations owner confirms it is additive-safe.",
    evidenceSignalIds: input.evidenceSignalIds ?? [],
    evidenceSignals: [],
    revisionHistory: [],
  };
}

export function formatEvidenceSignalDisplay(signal: EvidenceSignal) {
  if (signal.evidenceType === "qualitative_proof") {
    return {
      primary: signal.displayValue ?? signal.signalSummary,
      secondary: evidenceTypeLabel(signal.evidenceType),
      requiresNumericValue: false,
    };
  }
  return {
    primary: signal.displayValue ?? signal.signalSummary,
    secondary: [signal.displayDelta, signal.timeWindow, signal.sourceLabel]
      .filter(Boolean)
      .join(" / "),
    requiresNumericValue: false,
  };
}

export function contributionClaimReviewBadges(
  claim: Pick<
    ValueItemContributionClaim,
    | "realizationStatus"
    | "confidence"
    | "forecastedImpact"
    | "attributionStrength"
    | "additiveSafe"
    | "evidenceSignals"
  >,
  options: { now?: string; reviewCadenceDays?: number; additiveRollupAttempted?: boolean } = {},
): ContributionReviewBadge[] {
  const badges = new Set<ContributionReviewBadge>();
  const evidenceSignals = claim.evidenceSignals ?? [];
  if (
    ["forecasted", "in_progress"].includes(claim.realizationStatus) &&
    evidenceSignals.length === 0
  ) {
    badges.add("evidence_needed");
  }
  if (claim.forecastedImpact && !evidenceSignals.some((signal) => signal.evidenceType === "observed_outcome_signal")) {
    badges.add("forecast_needs_review");
  }
  if (claim.confidence === "low") {
    badges.add("validation_needed");
  }
  if (claim.realizationStatus === "at_risk") {
    badges.add("at_risk");
  }
  if (claim.attributionStrength === "unknown") {
    badges.add("attribution_unclear");
  }
  if (options.additiveRollupAttempted && claim.additiveSafe === false) {
    badges.add("additive_warning");
  }
  const reviewCadenceDays = options.reviewCadenceDays ?? 60;
  const now = Date.parse(options.now ?? new Date().toISOString());
  const hasExplicitStaleEvidence = evidenceSignals.some((signal) => signal.freshness === "stale");
  const hasExplicitCurrentEvidence = evidenceSignals.some((signal) => signal.freshness === "current");
  const latestEvidenceDate = evidenceSignals
    .map((signal) => Date.parse(signal.timeWindow ?? ""))
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => b - a)[0];
  if (
    hasExplicitStaleEvidence ||
    (!hasExplicitCurrentEvidence &&
      latestEvidenceDate &&
      now - latestEvidenceDate > reviewCadenceDays * 24 * 60 * 60 * 1000)
  ) {
    badges.add("stale_evidence");
  }
  return [...badges];
}

export function contributionReviewBadgeLabel(badge: ContributionReviewBadge) {
  const labels: Record<ContributionReviewBadge, string> = {
    evidence_needed: "Evidence Needed",
    forecast_needs_review: "Forecast Needs Review",
    attribution_unclear: "Attribution Unclear",
    stale_evidence: "Stale Evidence",
    at_risk: "At Risk",
    validation_needed: "Validation Needed",
    additive_warning: "Additive Warning",
  };
  return labels[badge];
}

export function reviewCadenceLabel(cadence?: ReviewCadence) {
  const labels: Record<ReviewCadence, string> = {
    weekly: "Weekly",
    monthly: "Monthly",
    quarterly: "Quarterly",
    program_gate: "Program Gate",
    ad_hoc: "Ad Hoc",
  };
  return cadence ? labels[cadence] : "No Review Cadence";
}

export function getReviewState(
  claim: Pick<ValueItemContributionClaim, "reviewCadence" | "nextReviewDate">,
  options: { now?: string; dueSoonDays?: number } = {},
): ReviewState {
  if (!claim.reviewCadence || !claim.nextReviewDate) {
    return "no_review_set";
  }
  const now = dateOnlyFromIso(options.now ?? new Date().toISOString());
  const dueSoonDate = addIsoDays(now, options.dueSoonDays ?? 14);
  if (claim.nextReviewDate < now) {
    return "overdue";
  }
  if (claim.nextReviewDate <= dueSoonDate) {
    return "due_soon";
  }
  return "current";
}

export function reviewStateLabel(state: ReviewState) {
  const labels: Record<ReviewState, string> = {
    current: "Current",
    due_soon: "Review Due",
    overdue: "Overdue Review",
    no_review_set: "No Review Cadence",
  };
  return labels[state];
}

export function getBriefingReadiness(
  claim: Pick<
    ValueItemContributionClaim,
    | "realizationStatus"
    | "confidence"
    | "forecastedImpact"
    | "attributionStrength"
    | "additiveSafe"
    | "leadershipInterpretation"
    | "evidenceSignals"
    | "reviewCadence"
    | "nextReviewDate"
  >,
  options: { now?: string; reviewCadenceDays?: number } = {},
): BriefingReadiness {
  const evidenceSignals = claim.evidenceSignals ?? [];
  const badges = contributionClaimReviewBadges(claim, options);
  const reviewState = getReviewState(claim, { now: options.now });
  const hasObservedSignal = evidenceSignals.some((signal) =>
    ["observed_outcome_signal", "measured", "realization_review"].includes(signal.evidenceType),
  );
  const hasStrongEvidence = evidenceSignals.some((signal) => signal.evidenceStrength === "strong");
  const hasInterpretation = Boolean(claim.leadershipInterpretation?.trim());

  if (claim.realizationStatus === "at_risk" || badges.includes("at_risk")) {
    return "at_risk";
  }
  if (!evidenceSignals.length || badges.includes("evidence_needed")) {
    return "needs_evidence";
  }
  if (
    claim.attributionStrength === "unknown" ||
    !hasInterpretation ||
    reviewState === "no_review_set"
  ) {
    return "not_ready";
  }
  if (
    badges.includes("forecast_needs_review") ||
    badges.includes("stale_evidence") ||
    reviewState === "overdue"
  ) {
    return "needs_revision";
  }
  if (
    claim.confidence === "low" ||
    !hasObservedSignal ||
    (["realized", "partially_realized"].includes(claim.realizationStatus) && !hasStrongEvidence)
  ) {
    return "needs_validation";
  }
  if (["partially_realized", "realized", "validated"].includes(claim.realizationStatus)) {
    return "ready";
  }
  return "needs_validation";
}

export function briefingReadinessLabel(readiness: BriefingReadiness) {
  const labels: Record<BriefingReadiness, string> = {
    ready: "Ready for Briefing",
    needs_evidence: "Evidence Needed",
    needs_validation: "Validation Needed",
    needs_revision: "Forecast Needs Review",
    at_risk: "At Risk",
    not_ready: "Attribution Unclear",
  };
  return labels[readiness];
}

export function orderedEvidenceSignals(signals: EvidenceSignal[] = []) {
  return [...signals].sort((a, b) => evidenceTime(a) - evidenceTime(b));
}

export function latestEvidenceSignal(signals: EvidenceSignal[] = []) {
  const ordered = orderedEvidenceSignals(signals);
  return ordered[ordered.length - 1];
}

export function generateExecutiveTalkingPoint(
  claim: Pick<
    ValueItemContributionClaim,
    "attributionStrength" | "realizationStatus" | "forecastedImpact" | "leadershipInterpretation"
  >,
  evidenceSignals: EvidenceSignal[] = [],
  outcomeMetric?: BusinessOutcomeMetric,
) {
  const outcomeName = outcomeMetric?.name ?? "the linked business outcome";
  const strongest = strongestEvidenceSignal(evidenceSignals);
  const signalDisplay = strongest ? formatEvidenceSignalDisplay(strongest).primary : undefined;
  const evidencePhrase = strongest
    ? strongest.evidenceType === "qualitative_proof"
      ? `qualitative evidence suggests ${strongest.signalSummary}`
      : strongest.evidenceType === "measured"
        ? `measured evidence shows ${signalDisplay}`
        : strongest.evidenceType === "observed_outcome_signal"
          ? `an observed outcome signal shows ${signalDisplay}`
          : `${evidenceTypeLabel(strongest.evidenceType).toLowerCase()} evidence shows ${signalDisplay}`
    : "evidence is still emerging";
  const outcomePhrase =
    claim.attributionStrength === "direct"
      ? `is improving ${outcomeName}`
      : claim.attributionStrength === "enabling"
        ? `is enabling future improvement in ${outcomeName}`
        : claim.attributionStrength === "risk_reduction"
          ? `is reducing risk around ${outcomeName}`
          : claim.attributionStrength === "correlated_signal"
            ? `is a correlated signal for ${outcomeName}`
            : `is contributing to ${outcomeName}`;
  const statusPrefix =
    claim.realizationStatus === "forecasted"
      ? "The forecast remains expected value:"
      : claim.realizationStatus === "validated"
        ? "Validated impact is ready for leadership:"
        : claim.realizationStatus === "at_risk"
          ? "Leadership should review this at-risk claim:"
          : "The roadmap value story is maturing:";
  const forecastNote =
    claim.forecastedImpact?.displayValue && claim.realizationStatus === "forecasted"
      ? ` Forecasted impact is ${claim.forecastedImpact.displayValue}.`
      : "";
  return `${statusPrefix} ${evidencePhrase}, and the work ${outcomePhrase}.${forecastNote}`;
}

export function recommendedNextAction(
  claim: ValueItemContributionClaim,
  options: { now?: string; reviewCadenceDays?: number } = {},
) {
  const readiness = getBriefingReadiness(claim, options);
  const badges = contributionClaimReviewBadges(claim, options);
  if (readiness === "needs_evidence") {
    return claim.evidenceSignals?.some((signal) => signal.evidenceType === "qualitative_proof")
      ? "Add measured evidence"
      : "Add qualitative proof or measured evidence";
  }
  if (badges.includes("forecast_needs_review")) {
    return "Add observed outcome signal or review forecast";
  }
  if (badges.includes("attribution_unclear")) {
    return "Clarify attribution";
  }
  if (badges.includes("stale_evidence")) {
    return "Refresh evidence before the next review";
  }
  if (readiness === "needs_validation") {
    return claim.forecastedImpact?.unitOfMeasure?.startsWith("dollars")
      ? "Validate with finance"
      : "Add realization review";
  }
  if (readiness === "at_risk") {
    return "Review risk and recovery path";
  }
  return "Ready for executive briefing";
}

export function reviseContributionClaim(
  claim: ValueItemContributionClaim,
  revision: {
    realizationStatus: BenefitRealizationStatus;
    revisionSummary: string;
    forecastedImpact?: ForecastedImpact;
    confidence?: "low" | "medium" | "high";
    attributionStrength?: AttributionStrength;
    reviewNotes?: string;
    lastReviewedDate?: string;
    nextReviewDate?: string;
    revisedAt?: string;
    revisedBy?: string;
  },
): ValueItemContributionClaim {
  const revisedAt = revision.revisedAt ?? new Date().toISOString();
  return {
    ...claim,
    realizationStatus: revision.realizationStatus,
    forecastedImpact: revision.forecastedImpact ?? claim.forecastedImpact,
    confidence: revision.confidence ?? claim.confidence,
    attributionStrength: revision.attributionStrength ?? claim.attributionStrength,
    reviewNotes: revision.reviewNotes ?? claim.reviewNotes,
    lastReviewedDate: revision.lastReviewedDate ?? dateOnlyFromIso(revisedAt),
    nextReviewDate: revision.nextReviewDate ?? claim.nextReviewDate,
    revisionHistory: [
      ...(claim.revisionHistory ?? []),
      {
        id: `revision-${stableId([claim.id, revisedAt])}`,
        revisedAt,
        previousRealizationStatus: claim.realizationStatus,
        revisedRealizationStatus: revision.realizationStatus,
        previousForecastedImpact: claim.forecastedImpact,
        revisedForecastedImpact: revision.forecastedImpact ?? claim.forecastedImpact,
        revisionSummary: revision.revisionSummary,
        revisedBy: revision.revisedBy,
      },
    ],
  };
}

function normalizeKpiLookup(value?: string) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function valueLibraryMappingForValueItem(
  valueItem: OutcomeContributionSuggestionInput,
): ValueLibraryOperationalMapping {
  return valueLibraryMappingMatchForValueItem(valueItem).mapping;
}

function valueLibraryMappingMatchForValueItem(
  valueItem: OutcomeContributionSuggestionInput,
): { ruleName: string; mapping: ValueLibraryOperationalMapping; score: number; isFallback: boolean } {
  const text = [
    valueItem.programName,
    valueItem.programObjective,
    valueItem.programBusinessAreaName,
    valueItem.initiativeTitle,
    valueItem.initiativeDescription,
    valueItem.description,
    valueItem.operatingDomain,
    valueItem.valueCategoryName,
    valueItem.valueSubTypeName,
    valueItem.templateName,
    valueItem.title,
    valueItem.outcomeStatement,
    valueItem.technicalInputSummary,
    ...(valueItem.kpiNames ?? []),
  ]
    .join(" ")
    .toLowerCase();
  const ranked = Object.entries(VALUE_LIBRARY_OPERATIONAL_MAPPINGS)
    .map(([key, mapping]) => {
      const normalizedKey = key.toLowerCase();
      const parts = normalizedKey
        .split(/[^a-z0-9]+/)
        .filter((part) => part.length > 5);
      const keywordScore = (RULE_KEYWORD_BOOSTS[key] ?? []).reduce(
        (score, keyword) =>
          score +
          (text.includes(keyword)
            ? key.includes("AOG") && keyword.includes("aog")
              ? 90
              : 14
            : 0),
        0,
      );
      const programScore = mapping.likelyOutcomeMetricIds.some((id) =>
        (valueItem.existingProgramOutcomeIds ?? []).includes(id),
      )
        ? 20
        : 0;
      const initiativeScore = mapping.likelyOutcomeMetricIds.some((id) =>
        (valueItem.existingInitiativeOutcomeIds ?? []).includes(id),
      )
        ? 24
        : 0;
      const score =
        (text.includes(normalizedKey) ? 100 : 0) +
        parts.filter((part) => text.includes(part)).length * 10 +
        (valueItem.valueSubTypeName?.toLowerCase().includes(normalizedKey) ? 60 : 0) +
        (valueItem.valueCategoryName?.toLowerCase().includes(normalizedKey) ? 40 : 0) +
        (valueItem.templateName?.toLowerCase().includes(normalizedKey) ? 90 : 0) +
        keywordScore +
        programScore +
        initiativeScore;
      return { ruleName: key, mapping, score, isFallback: false };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  return (
    ranked[0] ?? {
      ruleName: "Material Readiness",
      mapping: VALUE_LIBRARY_OPERATIONAL_MAPPINGS["Material Readiness"],
      score: 0,
      isFallback: true,
    }
  );
}

function confidenceForMapping(
  score: number,
  isFallback: boolean,
  programOutcomeAligned: boolean,
): "High" | "Medium" | "Low" {
  if (isFallback || score < 22) {
    return "Low";
  }
  if (score >= 90 || (score >= 58 && programOutcomeAligned)) {
    return "High";
  }
  return "Medium";
}

function sourceSystemsForMapping(
  ruleName: string,
  indicators: LeadingOperationalIndicator[],
) {
  const explicit: Record<string, string[]> = {
    "Material Readiness": ["ERP", "Supplier Portal", "MES", "Inventory/Spares System"],
    "Bottleneck Reduction": ["MES", "Machine Telemetry", "QMS"],
    "Build Completion Readiness": ["MES", "Quality Inspection", "QMS"],
    "Engineering Response": ["PLM", "MES", "QMS", "MRB System"],
    "AOG Response / AOG Engineering": ["AOG Support Desk", "PLM", "Maintenance Work Order System", "Inventory/Spares System"],
    "AOG Response": ["AOG Support Desk", "Maintenance Work Order System", "Inventory/Spares System", "PLM"],
    "AOG Engineering": ["AOG Support Desk", "PLM", "Maintenance Work Order System"],
    "Inventory Cost": ["Inventory/Spares System", "MRB System", "Finance Validation", "ERP"],
    "Predictive Maintenance": ["Machine Telemetry", "CMMS", "Maintenance Work Order System", "MES"],
    "Quality Escape / Nonconformance": ["QMS", "Quality Inspection", "MRB System", "MES"],
  };
  return uniqueStrings([
    ...(explicit[ruleName] ?? []),
    ...indicators.flatMap((indicator) => indicator.typicalSourceSystem ? [indicator.typicalSourceSystem] : []),
  ]).slice(0, 5);
}

function evidenceExpectationForMapping(
  mapping: ValueLibraryOperationalMapping,
  sourceSystems: string[],
) {
  const proofTypes = mapping.defaultEvidenceTypes
    .slice(0, 3)
    .map(evidenceTypeLabel)
    .join(" or ")
    .toLowerCase();
  const sources = sourceSystems.length ? ` from ${sourceSystems.join(", ")}` : "";
  return `${capitalizeFirst(proofTypes)} signal${sources}`;
}

function whySuggestedForMapping(
  match: { ruleName: string; score: number; isFallback: boolean },
  input: OutcomeContributionSuggestionInput,
  programOutcomeAligned: boolean,
) {
  const reasons = [
    RULE_EXPLANATIONS[match.ruleName] ??
      `Recommended because the value language matches the ${match.ruleName} outcome mapping rule.`,
  ];
  if (input.templateName || input.valueSubTypeName || input.valueCategoryName) {
    reasons.push(
      `Matched value-library context: ${[
        input.templateName,
        input.valueSubTypeName,
        input.valueCategoryName,
      ]
        .filter(Boolean)
        .join(" / ")}.`,
    );
  }
  if (programOutcomeAligned) {
    reasons.push("The selected program or parent context already points toward this outcome family.");
  }
  if (match.isFallback) {
    reasons.push("Only a conservative fallback matched; review the mapping before using it in an executive briefing.");
  }
  return reasons;
}

function uniqueStrings(values: string[]) {
  return [...new Set(values.filter(Boolean))];
}

function capitalizeFirst(value: string) {
  return value ? `${value[0].toUpperCase()}${value.slice(1)}` : value;
}

function outcomeMetricByName(name?: string) {
  const normalized = normalizeKpiLookup(name);
  return BUSINESS_OUTCOME_METRICS.find(
    (metric) => normalizeKpiLookup(metric.name) === normalized,
  );
}

function defaultReviewCadenceForMapping(mapping: ValueLibraryOperationalMapping): ReviewCadence {
  if (
    mapping.likelyOutcomeMetricIds.some((id) =>
      ["outcome-working-capital-released", "outcome-inventory-carrying-cost-reduction"].includes(id),
    )
  ) {
    return "quarterly";
  }
  if (
    mapping.leadingIndicatorIds.some((id) =>
      ["indicator-aog-engineering-response-time", "indicator-material-availability-start", "indicator-blocked-wip-aging"].includes(id),
    )
  ) {
    return "monthly";
  }
  return "program_gate";
}

function evidenceTime(signal: EvidenceSignal) {
  const parsed = Date.parse(signal.timeWindow ?? "");
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

function strongestEvidenceSignal(signals: EvidenceSignal[]) {
  const rank: Record<EvidenceType, number> = {
    measured: 90,
    observed_outcome_signal: 85,
    realization_review: 80,
    estimated: 65,
    control_signal: 55,
    risk_signal: 50,
    adoption_signal: 45,
    directional_signal: 35,
    qualitative_proof: 30,
  };
  return [...signals].sort(
    (a, b) =>
      (rank[b.evidenceType] ?? 0) - (rank[a.evidenceType] ?? 0) ||
      evidenceTime(b) - evidenceTime(a),
  )[0];
}

function dateOnlyFromIso(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value.slice(0, 10) : parsed.toISOString().slice(0, 10);
}

function addIsoDays(date: string, days: number) {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function uniqueById<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

function stableId(parts: Array<string | undefined>) {
  return parts
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}
