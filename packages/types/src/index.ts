import type {
  AttributionStrength,
  BenefitRealizationStatus,
  BusinessCapability,
  BusinessOutcomeMetric,
  ContributionType,
  EvidenceSignal,
  EvidenceType,
  ReviewCadence,
  ValueItemContributionClaim,
  OperationalImpactMeasure,
  OutcomeContributionSuggestion,
  UnitOfMeasure,
} from "./operational-impact.js";

export type ApiEnvelope<T> = {
  data: T;
  meta: Record<string, unknown>;
  errors: ApiError[];
};

export * from "./timeline-editing.js";
export * from "./operational-impact.js";

export type ApiError = {
  code: string;
  message: string;
  field?: string;
};

export type RoleKey = "admin" | "contributor" | "viewer";

export type UserSummary = {
  id: string;
  email: string;
  displayName: string;
  roles: RoleKey[];
  isActive: boolean;
};

export type BusinessArea = {
  id: string;
  name: string;
  code: string;
  description: string;
};

export type ProgramStatus =
  | "planned"
  | "active"
  | "at_risk"
  | "completed"
  | "on_hold";

export type Program = {
  id: string;
  name: string;
  objective?: string;
  description: string;
  businessAreaId: string;
  ownerName?: string;
  sponsorName: string;
  status?: ProgramStatus;
  strategicTheme?: string;
  startDate: string;
  endDate: string;
};

export type InitiativeStatus =
  | "planned"
  | "in_progress"
  | "completed"
  | "on_hold"
  | "cancelled";
export type InitiativeType =
  | "project"
  | "enhancement"
  | "run_business"
  | "transformation"
  | "pilot";

export type Initiative = {
  id: string;
  programId: string;
  parentInitiativeId?: string | null;
  title: string;
  shortTitle: string;
  description: string;
  initiativeType: InitiativeType;
  status: InitiativeStatus;
  businessAreaId: string;
  owner: UserSummary;
  sponsorName: string;
  beneficiarySummary: string;
  startDate: string;
  endDate: string;
  valueItemCount: number;
  averageImpactScore: number;
};

export type ValueCategory = {
  id: string;
  categoryKey: string;
  categoryName: string;
  shortName?: string;
  displayName?: string;
  description: string;
  colorToken: string;
  iconKey?: string;
  sortOrder?: number;
  isSeeded?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ValueSubType = {
  id: string;
  valueCategoryId: string;
  subtypeKey: string;
  subtypeName: string;
  shortName?: string;
  displayName?: string;
  description: string;
  sortOrder?: number;
  isSeeded?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ValueImpactType =
  | "Time"
  | "Cost"
  | "Quality"
  | "Risk"
  | "Revenue"
  | "Compliance"
  | "Customer"
  | "Visibility"
  | "Throughput"
  | "Inventory";

export type ValueEvidenceType =
  | "Forecast"
  | "Realized"
  | "Estimated"
  | "Qualitative Proof";

export type MeasureStyle =
  | "Quantified"
  | "Partially Quantified"
  | "Narrative";

export type SuggestedKpiDirection = "increase" | "decrease" | "maintain";

export type SuggestedKpi = {
  id?: string;
  key: string;
  label: string;
  unitOfMeasure: string;
  direction: SuggestedKpiDirection;
  description?: string;
  exampleValue?: string;
};

export type ValueTemplate = {
  id: string;
  valueCategoryId: string;
  valueSubTypeId: string;
  templateName: string;
  shortLabel: string;
  defaultTitle: string;
  shortTitle?: string;
  displayTitle?: string;
  defaultOutcomeStatement: string;
  defaultDescription?: string;
  defaultQuantificationType: QuantificationType;
  defaultBeneficiaryType: BeneficiaryType;
  impactTypes?: ValueImpactType[];
  evidenceType?: ValueEvidenceType;
  measureStyle?: MeasureStyle;
  kpiTags?: string[];
  suggestedKpis?: SuggestedKpi[];
  defaultNeedleMoverScore?: number;
  suggestedKpiKeywords: string[];
  industryScope: string;
  functionalScope: string;
  isSeeded?: boolean;
  isActive?: boolean;
  version?: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Kpi = {
  id: string;
  kpiKey: string;
  kpiName: string;
  description: string;
  businessAreaId?: string;
  unitOfMeasure?: UnitOfMeasure | string;
  displayUnitLabel?: string;
  businessCapability?: BusinessCapability;
  executiveFamily?: string;
  operationalDomain?: string;
  measureCategory?: string;
  primaryMeasureName?: string;
  evidenceType?: OperationalImpactMeasure["evidenceType"];
  direction?: OperationalImpactMeasure["primaryMeasure"]["direction"];
  operationalImpactMeasure?: OperationalImpactMeasure;
};

export type ImpactLabel =
  | "Low impact"
  | "Emerging impact"
  | "Solid impact"
  | "High impact"
  | "Needle mover";
export type NeedleMoverBandLabel = ImpactLabel;
export type QuantificationType =
  | "qualitative"
  | "directional"
  | "estimated_numeric"
  | "measured_numeric";
export type ConfidenceLevel = "low" | "medium" | "high";
export type TimelinePreset =
  | "full"
  | "value_focus"
  | "recent_wins"
  | "upcoming"
  | "presentation";
export type TimelineView = "quarter" | "half_year" | "year" | "two_year";
export type TimelineZoomLevel =
  | "roadmap"
  | "year"
  | "half_year"
  | "quarter"
  | "month"
  | "weeks";
export type ValueTiming = "recent" | "upcoming" | "outside";
export type SavedViewSurfaceType =
  | "timeline"
  | "dashboard"
  | "presentation-timeline"
  | "presentation-dashboard"
  | "capture-timeline"
  | "capture-dashboard";
export type BeneficiaryType =
  | "internal_operations"
  | "manufacturing"
  | "supply_chain"
  | "field_service"
  | "customer_support"
  | "customer_operator"
  | "enterprise_leadership";

export type IncrementalValueItem = {
  id: string;
  initiativeId: string;
  sourceTemplateId?: string;
  sourceTemplateVersion?: number;
  sourceTemplateTitle?: string;
  createdFromTemplateAt?: string;
  valueCategoryId: string;
  valueSubTypeId?: string;
  title: string;
  outcomeStatement: string;
  technicalInputSummary?: string;
  impactScore: number;
  impactLabel: ImpactLabel;
  quantificationType: QuantificationType;
  confidenceLevel?: ConfidenceLevel;
  beneficiaryType?: BeneficiaryType;
  startDate: string;
  endDate?: string | null;
  isPointInTime: boolean;
  evidenceSummary?: string;
  notes?: string;
  kpiIds: string[];
  contributionClaims?: ValueItemContributionClaim[];
  linkedKPIs?: Kpi[];
  valueCategory?: ValueCategory;
  valueSubType?: ValueSubType;
  initiative?: Initiative;
  createdBy: UserSummary;
  updatedAt: string;
};

export type TimelineMarker = {
  id: string;
  title: string;
  outcomeStatement: string;
  technicalInputSummary?: string;
  startDate: string;
  endDate?: string | null;
  impactScore: number;
  impactLabel: ImpactLabel;
  valueCategoryId: string;
  valueCategoryName: string;
  quantificationType?: QuantificationType;
  confidenceLevel?: ConfidenceLevel;
  beneficiaryType?: BeneficiaryType;
  evidenceSummary?: string;
  notes?: string;
  updatedAt?: string;
  sourceTemplateTitle?: string;
  kpis: Kpi[];
  contributionClaims?: ValueItemContributionClaim[];
  timing?: ValueTiming;
};

export type TimelineInitiative = Initiative & {
  valueMarkers: TimelineMarker[];
};

export type TimelineProgram = Program & {
  initiatives: TimelineInitiative[];
  valueItemCount: number;
  averageImpactScore: number;
};

export type TimelineResponse = {
  timeWindow: {
    startDate: string;
    endDate: string;
    view: TimelineView;
  };
  preset?: TimelinePreset;
  storyWindow?: StoryWindowDefinition;
  programs: TimelineProgram[];
};

export type ProgramRollupSummary = {
  totalInitiatives: number;
  activeInitiatives: number;
  childInitiatives: number;
  incrementalValueItems: number;
  deliveredValueItems: number;
  upcomingValueItems: number;
  atRiskValueItems: number;
  averageImpactScore: number;
  kpiMeasuresImpacted: number;
  realizedImpactTotal: number;
  forecastImpactTotal: number;
};

export type ProgramKpiRollup = {
  kpiId: string;
  kpiName: string;
  unitOfMeasure?: string;
  relatedValueItemCount: number;
  realizedValueItemCount: number;
  forecastValueItemCount: number;
  impactTotal: number;
  averageImpactScore: number;
  confidenceLevel?: ConfidenceLevel;
  mostRecentDeliveredValueItem?: TimelineMarker;
  nextUpcomingValueItem?: TimelineMarker;
};

export type ProgramValueCategoryRollup = {
  categoryId: string;
  categoryName: string;
  count: number;
  deliveredCount: number;
  upcomingCount: number;
  impactTotal: number;
};

export type ProgramDetailResponse = {
  program: TimelineProgram;
  rollup: ProgramRollupSummary;
  kpiRollups: ProgramKpiRollup[];
  valueCategoryRollups: ProgramValueCategoryRollup[];
  recentDeliveredValueItems: TimelineMarker[];
  upcomingValueItems: TimelineMarker[];
};

export type StoryWindowDefinition = {
  today: string;
  recentWindowDays: number;
  upcomingWindowDays: number;
  recentStartDate: string;
  recentEndDate: string;
  upcomingStartDate: string;
  upcomingEndDate: string;
};

export type ValueStoryFilters = {
  preset?: TimelinePreset;
  displayMode?: TimelinePreset;
  view?: TimelineView;
  startDate?: string;
  endDate?: string;
  viewportStart?: string;
  viewportEnd?: string;
  timelineHorizonStart?: string;
  timelineHorizonEnd?: string;
  zoomLevel?: TimelineZoomLevel;
  businessAreaId?: string;
  programId?: string;
  programIds?: string;
  valueCategoryId?: string;
  impactScore?: string;
  confidence?: ConfidenceLevel;
  recentWindowDays?: string;
  upcomingWindowDays?: string;
  reviewBaselineDate?: string;
  initiativeIds?: string;
  valueItemIds?: string;
  evidenceSignalIds?: string;
};

export type SavedCadenceView = {
  id: string;
  name: string;
  surfaceType: SavedViewSurfaceType;
  state: ValueStoryFilters;
  createdAt: string;
  updatedAt: string;
};

export type CreateSavedViewRequest = {
  name: string;
  surfaceType: SavedViewSurfaceType;
  state: ValueStoryFilters;
};

export type UpdateSavedViewRequest = Partial<CreateSavedViewRequest>;

export type DashboardSummary = {
  totals: {
    programCount: number;
    initiativeCount: number;
    valueItemCount: number;
    averageImpactScore: number;
    highImpactCount: number;
  };
  storyWindow?: StoryWindowDefinition;
  recentValueItems: TimelineMarker[];
  upcomingValueItems: TimelineMarker[];
  categoryDistribution: Array<{
    categoryId: string;
    categoryName: string;
    count: number;
    impactTotal: number;
  }>;
  impactDistribution: Array<{ impactScore: number; count: number }>;
  topInitiatives: Array<{
    id: string;
    title: string;
    valueItemCount: number;
    averageImpactScore: number;
    businessAreaName: string;
  }>;
  kpiAlignment: Array<{
    kpiId: string;
    kpiName: string;
    unitOfMeasure?: string;
    linkedValueItemCount: number;
    impactTotal?: number;
  }>;
};

export type OutcomeMappingSummary = {
  businessOutcomeCount: number;
  activeContributionClaimCount: number;
  leadingIndicatorCount: number;
  evidenceSignalCount: number;
  claimsNeedingReviewCount: number;
  briefingReadyClaimCount: number;
  outcomesWithoutContributorsCount: number;
  staleEvidenceCount: number;
  duplicateProgramNameCount: number;
  valueItemsWithoutMappingCount: number;
  claimsWithoutEvidenceCount: number;
  evidenceSignalsMissingSourceCount: number;
  forecastClaimsAdditiveSafeCount: number;
  sourceQualityIssueCount: number;
  sourceQualityStatus: "clean" | "needs_attention";
};

export type OutcomeMappingMix = {
  label: string;
  count: number;
};

export type OutcomeMappingLinkedRecord = {
  id: string;
  name: string;
  subtitle?: string;
  status?: string;
};

export type OutcomeMappingSourceContext = {
  contextId: string;
  contextType:
    | "program"
    | "initiative"
    | "value_item"
    | "contribution_claim"
    | "evidence_signal"
    | "outcome"
    | "template_rule";
  label: string;
  sourcePath:
    | "program_detail"
    | "initiative_catalog"
    | "timeline"
    | "evidence_register"
    | "benefit_story_audit"
    | "mapping_rules";
  programId?: string;
  programName?: string;
  initiativeId?: string;
  initiativeName?: string;
  valueItemId?: string;
  valueItemTitle?: string;
  contributionClaimId?: string;
  evidenceSignalId?: string;
  outcomeId?: string;
  outcomeName?: string;
  templateRuleId?: string;
};

export type OutcomeMappingEvidenceSignal = {
  id: string;
  signalName: string;
  signalSummary: string;
  evidenceType: EvidenceType;
  evidenceTypeLabel: string;
  displayValue?: string;
  unitOfMeasure?: UnitOfMeasure | string;
  timeWindow?: string;
  sourceLabel?: string;
  sourceSystem?: string;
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
  confidence: ConfidenceLevel;
  evidenceStrength: "weak" | "moderate" | "strong";
  freshness: "current" | "stale" | "unknown";
};

export type OutcomeMappingStrongestEvidenceSignal = OutcomeMappingEvidenceSignal & {
  evidenceId: string;
  label: string;
  evidenceTypeDisplay: string;
  signalRole: string;
  linkedClaimCount: number;
  isStale: boolean;
};

export type OutcomeMappingOutcomeChain = {
  roadmapWorkLabel: string;
  leadingIndicatorLabel: string;
  outcomeLabel: string;
};

export type OutcomeMappingContributionClaim = {
  id: string;
  outcomeMetricId: string;
  outcomeName: string;
  programName?: string;
  initiativeName?: string;
  valueItemTitle?: string;
  linkedLeadingIndicatorNames: string[];
  contributionType: ContributionType;
  contributionTypeLabel: string;
  attributionStrength: AttributionStrength;
  attributionStrengthLabel: string;
  realizationStatus: BenefitRealizationStatus;
  realizationStatusLabel: string;
  confidence: ConfidenceLevel;
  reviewCadence?: ReviewCadence;
  reviewCadenceLabel: string;
  nextReviewDate?: string;
  reviewOwner?: string;
  evidenceCount: number;
  evidenceMix: OutcomeMappingMix[];
  reviewFlags: string[];
  briefingReadiness: string;
  recommendedExecutiveInterpretation: string;
};

export type OutcomeMappingOutcomeCard = {
  outcomeId: string;
  outcomeName: string;
  operatingDomain: string;
  businessCapability: string;
  systemOfRecord?: string;
  unitOfMeasure: UnitOfMeasure | string;
  unitLabel: string;
  lagType: "leading" | "intermediate" | "lagging";
  updateCadence: string;
  owner?: string;
  influencedByProgramCount: number;
  influencedByInitiativeCount: number;
  influencedByValueItemCount: number;
  uniqueProgramCount: number;
  uniqueInitiativeCount: number;
  uniqueValueItemCount: number;
  uniqueContributionClaimCount: number;
  uniqueEvidenceSignalCount: number;
  primaryReviewReadiness: string;
  reviewWarnings: string[];
  isBriefingReady: boolean;
  isMapped: boolean;
  hasActiveContributors: boolean;
  hasStaleEvidence: boolean;
  hasForecastWithoutObservedSignal: boolean;
  hasValidationNeeded: boolean;
  hasEvidenceNeeded: boolean;
  leadingIndicators: Array<{
    id: string;
    name: string;
    unitOfMeasure: UnitOfMeasure | string;
    unitLabel: string;
    sourceSystem?: string;
  }>;
  evidenceMix: OutcomeMappingMix[];
  evidenceTypeMix: OutcomeMappingMix[];
  signalRoleMix: OutcomeMappingMix[];
  attributionMix: OutcomeMappingMix[];
  attributionStrengthMix: OutcomeMappingMix[];
  contributionTypeMix: OutcomeMappingMix[];
  realizationStatusMix: OutcomeMappingMix[];
  reviewFlags: string[];
  topLinkedPrograms: OutcomeMappingLinkedRecord[];
  topLinkedInitiatives: OutcomeMappingLinkedRecord[];
  topLinkedValueItems: OutcomeMappingLinkedRecord[];
  allLinkedPrograms: OutcomeMappingLinkedRecord[];
  allLinkedInitiatives: OutcomeMappingLinkedRecord[];
  allLinkedValueItems: OutcomeMappingLinkedRecord[];
  linkedPrograms: OutcomeMappingLinkedRecord[];
  linkedInitiatives: OutcomeMappingLinkedRecord[];
  linkedValueItems: OutcomeMappingLinkedRecord[];
  contributionClaims: OutcomeMappingContributionClaim[];
  strongestEvidenceSignals: OutcomeMappingStrongestEvidenceSignal[];
  executiveSummary: string;
  primaryOutcomeChain?: OutcomeMappingOutcomeChain;
  executiveInterpretation: string;
};

export type OutcomeMappingGap = {
  gapId: string;
  gapType:
    | "value_items_without_outcome_links"
    | "initiatives_without_contribution_claims"
    | "claims_without_evidence"
    | "claims_with_unknown_attribution"
    | "forecasted_claims_without_observed_signals"
    | "stale_evidence"
    | "at_risk_claims"
    | "outcomes_with_no_active_contributors"
    | "leading_indicators_with_no_evidence"
    | "template_rules_missing_defaults"
    | "weak_cross_level_alignment";
  title: string;
  severity: "high" | "medium" | "low";
  count: number;
  affectedProgramNames: string[];
  affectedOutcomeNames: string[];
  affectedRecordSamples: string[];
  recommendedAction: string;
  actionLabel: string;
  isActionEnabled: boolean;
  sourceContexts?: OutcomeMappingSourceContext[];
};

export type OutcomeMappingTemplateRule = {
  ruleId: string;
  templateName: string;
  valueCategory: string;
  templateFamily: string;
  operatingDomain: string;
  domainDescription: string;
  usedWhen: string;
  likelyOutcomeNames: string[];
  primaryOutcomeName?: string;
  likelyLeadingIndicatorNames: string[];
  primaryLeadingIndicatorNames: string[];
  defaultContributionType: string;
  defaultAttributionStrength: string;
  defaultEvidenceTypes: string[];
  unitOptions: string[];
  suggestedSourceSystems: string[];
  leadershipInterpretationTemplate: string;
  ruleExplanation: string;
  reviewCadence: string;
  confidence: ConfidenceLevel;
  ruleHealth:
    | "strong"
    | "broad"
    | "evidenceSensitive"
    | "needsDefaults"
    | "needsReview";
  proofExamples: string[];
  suggestionPreview: {
    suggestedOutcome?: string;
    suggestedLeadingIndicator?: string;
    suggestedContributionType: string;
    suggestedAttributionStrength: string;
    suggestedEvidenceType?: string;
    suggestedUnit?: string;
    suggestedLeadershipWording: string;
  };
  explanation: string;
};

export type OutcomeMappingFilterOptions = {
  operatingDomains: string[];
  businessCapabilities: string[];
  programs: OutcomeMappingLinkedRecord[];
  outcomes: OutcomeMappingLinkedRecord[];
};

export type OutcomeMappingCoverageCellStatus =
  | "strong"
  | "emerging"
  | "weak"
  | "gap"
  | "atRisk"
  | "needsEvidence";

export type OutcomeMappingCoverageGapReason =
  | "no_contributor"
  | "evidence_needed"
  | "stale_proof"
  | "unknown_attribution"
  | "forecast_without_observed"
  | "review_needed"
  | "at_risk"
  | "misaligned";

export type OutcomeMappingCoverageOutcomeColumn = {
  outcomeId: string;
  outcomeName: string;
  fullName: string;
  shortName: string;
  operatingDomain: string;
  businessCapability: string;
  strategicGroup: string;
  unitOfMeasure: UnitOfMeasure | string;
  lagType: BusinessOutcomeMetric["lagType"];
  claimCount: number;
  evidenceCount: number;
};

export type OutcomeMappingCoverageCell = {
  rowId: string;
  columnOutcomeId: string;
  outcomeId: string;
  outcomeName: string;
  status: OutcomeMappingCoverageCellStatus;
  claimCount: number;
  evidenceSignalCount: number;
  evidenceCount: number;
  measuredEvidenceCount: number;
  observedEvidenceCount: number;
  qualitativeEvidenceCount: number;
  briefingReadyClaimCount: number;
  needsReviewCount: number;
  latestEvidenceLabel?: string;
  latestEvidenceDisplayValue?: string;
  strongestEvidenceLabel?: string;
  strongestEvidence?: OutcomeMappingEvidenceSignal;
  dominantAttribution?: string;
  dominantRealizationStatus?: string;
  hasStaleEvidence: boolean;
  hasUnknownAttribution: boolean;
  hasForecastWithoutObservedSignal: boolean;
  hasReviewWarning: boolean;
  isExecutiveReady: boolean;
  isActionableGap: boolean;
  gapReason?: OutcomeMappingCoverageGapReason;
  gapReasonLabel?: string;
  linkedProgramIds: string[];
  linkedInitiativeIds: string[];
  linkedValueItemIds: string[];
  linkedClaimIds: string[];
  interpretation: string;
};

export type OutcomeMappingCoverageMatrixRow = {
  programId: string;
  programName: string;
  programObjective?: string;
  programThesis?: string;
  operatingDomain: string;
  overallCoverageStatus: OutcomeMappingCoverageCellStatus;
  outcomeCoverage: OutcomeMappingCoverageCell[];
  totalClaimCount: number;
  totalEvidenceSignalCount: number;
  mappedOutcomeCount: number;
  gapOutcomeCount: number;
  strongCount: number;
  emergingCount: number;
  weakCount: number;
  gapCount: number;
  executiveReadyCount: number;
  needsEvidenceCount: number;
  coverageHealth: OutcomeMappingCoverageCellStatus;
};

export type OutcomeMappingCoverageMatrixInsight = {
  strongestDomains: string[];
  largestGapDomains: string[];
  evidenceBackedOutcomeCount: number;
  needsEvidenceCount: number;
  executiveReadyCount: number;
  suggestedBriefingText: string;
};

export type OutcomeMappingCoverageMatrix = {
  outcomeColumns: OutcomeMappingCoverageOutcomeColumn[];
  rows: OutcomeMappingCoverageMatrixRow[];
  insight: OutcomeMappingCoverageMatrixInsight;
  totals: {
    programCount: number;
    outcomeCount: number;
    strongCellCount: number;
    emergingCellCount: number;
    weakCellCount: number;
    gapCellCount: number;
    atRiskCellCount: number;
    needsEvidenceCellCount: number;
    executiveReadyCellCount: number;
    actionableGapCellCount: number;
  };
};

export type OutcomeMappingEvidenceLedgerEntry = {
  evidenceId: string;
  claimId: string;
  outcomeId: string;
  outcomeName: string;
  leadingIndicatorId?: string;
  leadingIndicatorName?: string;
  programId?: string;
  programName?: string;
  initiativeId?: string;
  initiativeName?: string;
  valueItemId?: string;
  valueItemTitle?: string;
  evidenceType: EvidenceType;
  evidenceTypeLabel: string;
  displayValue?: string;
  signalName: string;
  signalSummary: string;
  sourceLabel?: string;
  sourceSystem?: string;
  timeWindow?: string;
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
  freshness: "current" | "stale" | "unknown";
  confidence: ConfidenceLevel;
  evidenceStrength: "weak" | "moderate" | "strong";
  attributionStrengthLabel: string;
  realizationStatusLabel: string;
  briefingReadiness: string;
  executiveUse: string;
};

export type OutcomeMappingEvidenceLedger = {
  entries: OutcomeMappingEvidenceLedgerEntry[];
  totals: {
    entryCount: number;
    measuredCount: number;
    observedCount: number;
    qualitativeCount: number;
    staleCount: number;
    weakEvidenceCount: number;
    strongEvidenceCount: number;
  };
  filters: {
    evidenceTypes: string[];
    sourceSystems: string[];
    freshness: Array<"current" | "stale" | "unknown">;
    outcomes: OutcomeMappingLinkedRecord[];
    programs: OutcomeMappingLinkedRecord[];
  };
};

export type OutcomeMappingResponse = {
  summary: OutcomeMappingSummary;
  outcomes: OutcomeMappingOutcomeCard[];
  gaps: OutcomeMappingGap[];
  templateRules: OutcomeMappingTemplateRule[];
  coverageMatrix: OutcomeMappingCoverageMatrix;
  evidenceLedger: OutcomeMappingEvidenceLedger;
  filters: OutcomeMappingFilterOptions;
};

export type RepairActionScopeType =
  | "value_item"
  | "contribution_claim"
  | "evidence_signal"
  | "initiative"
  | "program";

export type RepairActionIssueType =
  | "missing_evidence"
  | "weak_evidence"
  | "attribution_unclear"
  | "forecast_needs_validation"
  | "stale_review"
  | "value_statement_unclear"
  | "kpi_mapping_gap"
  | "realization_status_unclear";

export type RepairActionStatus =
  | "open"
  | "assigned"
  | "in_review"
  | "resolved"
  | "reopened";

export type RepairActionPriority =
  | "low"
  | "medium"
  | "high"
  | "executive_attention";

export type RepairActionAuditEventType =
  | "created"
  | "assigned"
  | "status_changed"
  | "review_recorded"
  | "evidence_added"
  | "claim_updated"
  | "resolved"
  | "reopened";

export type RepairActionAuditEvent = {
  id: string;
  actionId: string;
  eventType: RepairActionAuditEventType;
  note?: string;
  actorName?: string;
  createdAt: string;
};

export type RepairAction = {
  id: string;
  scopeType: RepairActionScopeType;
  scopeId: string;
  issueType: RepairActionIssueType;
  title: string;
  description: string;
  recommendedNextStep: string;
  status: RepairActionStatus;
  priority: RepairActionPriority;
  ownerName?: string;
  dueDate?: string;
  resolvedAt?: string;
  reopenedAt?: string;
  createdAt: string;
  updatedAt: string;
  auditEvents: RepairActionAuditEvent[];
  programId?: string;
  initiativeId?: string;
  valueItemId?: string;
  contributionClaimId?: string;
  evidenceSignalId?: string;
  outcomeMetricId?: string;
  businessContext?: string;
};

export type RepairActionFilters = {
  scopeType?: RepairActionScopeType;
  scopeId?: string;
  status?: RepairActionStatus;
  includeResolved?: boolean;
};

export type CreateRepairActionRequest = {
  scopeType: RepairActionScopeType;
  scopeId: string;
  issueType: RepairActionIssueType;
  title: string;
  description: string;
  recommendedNextStep: string;
  priority?: RepairActionPriority;
  ownerName?: string;
  dueDate?: string;
  actorName?: string;
  programId?: string;
  initiativeId?: string;
  valueItemId?: string;
  contributionClaimId?: string;
  evidenceSignalId?: string;
  outcomeMetricId?: string;
  businessContext?: string;
};

export type UpdateRepairActionRequest = Partial<
  Pick<
    RepairAction,
    | "title"
    | "description"
    | "recommendedNextStep"
    | "status"
    | "priority"
    | "ownerName"
    | "dueDate"
    | "businessContext"
  >
> & {
  note?: string;
  actorName?: string;
};

export type RecordRepairActionReviewRequest = {
  note: string;
  actorName?: string;
  status?: Extract<RepairActionStatus, "assigned" | "in_review" | "resolved">;
};

export type PatchContributionClaimReviewRequest = {
  status?: BenefitRealizationStatus;
  realizationStatus?: BenefitRealizationStatus;
  attribution?: AttributionStrength;
  attributionStrength?: AttributionStrength;
  confidence?: ConfidenceLevel;
  reviewCadence?: ReviewCadence;
  lastReviewedAt?: string;
  lastReviewedDate?: string;
  nextReviewAt?: string;
  nextReviewDate?: string;
  reviewOwner?: string;
  reviewNotes?: string;
  actorName?: string;
  repairActionId?: string;
  auditNote?: string;
};

export type PatchEvidenceSignalRequest = {
  sourceLabel?: string;
  sourceSystem?: EvidenceSignal["sourceSystem"];
  freshness?: EvidenceSignal["freshness"];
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
  evidenceStrength?: EvidenceSignal["evidenceStrength"];
  confidence?: EvidenceSignal["confidence"];
  notes?: string;
  signalName?: string;
  signalSummary?: string;
  displayValue?: string;
  timeWindow?: string;
  actorName?: string;
  repairActionId?: string;
  auditNote?: string;
};

export type AddEvidenceSignalRequest = {
  evidenceType?: EvidenceType;
  signalName: string;
  signalSummary: string;
  sourceLabel?: string;
  sourceSystem?: EvidenceSignal["sourceSystem"];
  freshness?: EvidenceSignal["freshness"];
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
  evidenceStrength?: EvidenceSignal["evidenceStrength"];
  confidence?: EvidenceSignal["confidence"];
  notes?: string;
  displayValue?: string;
  timeWindow?: string;
  unitOfMeasure?: EvidenceSignal["unitOfMeasure"];
  actorName?: string;
  repairActionId?: string;
  auditNote?: string;
};

export type BenefitInvestmentType =
  | "Technology"
  | "Process Optimization"
  | "Technology + Process"
  | "Data / Visibility"
  | "Automation";

export type BenefitBusinessSegment =
  | "Manufacturing"
  | "Product Support"
  | "Supply Chain"
  | "Engineering"
  | "Quality"
  | "Finance"
  | "Enterprise";

export type ExecutiveBenefitType =
  | "Operational"
  | "Financial"
  | "Risk Reduction"
  | "Customer / Fleet"
  | "Compliance / Quality";

export type ExecutiveBenefitRealizationStage =
  | "Realized"
  | "Strong Directional"
  | "Early Operational Signal"
  | "Forecast"
  | "Needs Evidence"
  | "At Risk";

export type BenefitConfidence =
  | "High"
  | "Medium"
  | "Low"
  | "Needs Validation";

export type BenefitAssurance =
  | "Executive Ready"
  | "Operationally Credible"
  | "Directional Only"
  | "Forecast Only"
  | "Evidence Weak"
  | "Stale / Needs Review";

export type LeadershipDecisionRecommendation =
  | "Scale"
  | "Continue"
  | "Validate"
  | "Watch"
  | "Fix"
  | "Reassess"
  | "Stop";

export type FinanceValidationStatus =
  | "Not Financial"
  | "Forecast"
  | "Finance Reviewed"
  | "Finance Validated"
  | "Rejected / Not Supported";

export type OperationsReviewStatus =
  | "Not Reviewed"
  | "Reviewed"
  | "Ready for Briefing"
  | "Needs Review";

export type BenefitEvidenceRole =
  | "Operational Proof"
  | "Adoption Signal"
  | "Control Signal"
  | "Risk Signal"
  | "Financial Signal";

export type BenefitSourceCredibility =
  | "System of Record"
  | "Operational Review"
  | "Governed Operational Review"
  | "Finance Reviewed"
  | "Manual Estimate"
  | "Manually Maintained Tracker"
  | "Directional Signal"
  | "Qualitative Input";

export type BenefitClaimReadinessLane =
  | "Ready to brief"
  | "Credible, still validating"
  | "Do not claim yet / needs proof";

export type BenefitEvidenceHighlight = {
  id: string;
  label: string;
  displayValue: string;
  evidenceType: "Measured" | "Observed" | "Estimated" | "Qualitative";
  evidenceRole?: BenefitEvidenceRole;
  sourceSystem: string;
  sourceCredibility: BenefitSourceCredibility;
  confidence?: string;
  isStale?: boolean;
  supportsClaimCount?: number;
  evidenceUseLabel?: string;
  concentrationRisk?: boolean;
  comparisonContext?: string;
  timeWindow?: string;
};

export type OperationalImpact = {
  label: string;
  value?: string;
  unit?: string;
  sourceSystem?: string;
  timeWindow?: string;
  displayValue?: string;
  context?: string;
};

export type BenefitOperationalImpact = OperationalImpact;

export type FinancialImpactSummary = {
  displayValue: string;
  stage: "Forecast" | "Directional" | "Finance Reviewed" | "Finance Validated";
  financeValidated: boolean;
  caveat?: string;
  validationStatus?: FinanceValidationStatus;
  isForecast?: boolean;
};

export type BenefitMeasurementSnapshot = {
  label: string;
  value: string;
  unit?: string;
  timeWindow?: string;
  sourceSystem?: string;
  displayValue?: string;
};

export type BenefitStory = {
  id: string;
  title: string;
  executiveSummary: string;
  benefitStatement: string;
  investmentAreaId?: string;
  investmentAreaName: string;
  investmentType: BenefitInvestmentType;
  primaryProgramIds: string[];
  primaryProgramNames: string[];
  linkedInitiativeIds: string[];
  linkedValueItemIds: string[];
  businessSegment: BenefitBusinessSegment;
  businessArea: string;
  benefitCategory: string;
  benefitType: ExecutiveBenefitType;
  impactedSiteOrLine?: string;
  impactedProgramOrAircraftFamily?: string;
  impactedFleetOrCustomerSegment?: string;
  whereItShowedUp: string;
  primaryInvestmentName?: string;
  supportingContributorNames?: string[];
  affectedOperatingArea?: string;
  operationalChange?: string;
  claimReadinessLane?: BenefitClaimReadinessLane;
  claimReadinessSummary?: string;
  neededBeforeClaim?: string;
  realizationStage: ExecutiveBenefitRealizationStage;
  confidence: BenefitConfidence;
  benefitAssurance: BenefitAssurance;
  evidenceHighlights: BenefitEvidenceHighlight[];
  operationalImpacts: OperationalImpact[];
  financialImpact?: FinancialImpactSummary;
  baseline?: BenefitMeasurementSnapshot;
  current?: BenefitMeasurementSnapshot;
  target?: BenefitMeasurementSnapshot;
  timeWindow?: string;
  sourceSystems: string[];
  primarySourceOfTruth?: string;
  accountableOwner?: string;
  decisionOwner?: string;
  decisionRecommendation: LeadershipDecisionRecommendation;
  decisionPosture?: string;
  decisionRationale: string;
  nextAction?: string;
  financeValidationStatus?: FinanceValidationStatus;
  operationsReviewStatus?: OperationsReviewStatus;
  linkedOutcomeIds: string[];
  linkedLeadingIndicatorIds: string[];
  linkedContributionClaimIds: string[];
  lastReviewedAt?: string;
  reviewCadence?: string;
  reviewWarnings: string[];
};

export type BenefitHeadlineImpact = {
  id: string;
  label: string;
  displayValue: string;
  businessArea: string;
  confidence: string;
  benefitAssurance: string;
  realizationStage: string;
  sourceSystem?: string;
  linkedBenefitStoryId: string;
  linkedBenefitStoryTitle?: string;
  supportingStoryId?: string;
  supportingStoryTitle?: string;
  timeWindow?: string;
  isForecast?: boolean;
};

export type BenefitAreaSummary = {
  businessArea: string;
  areaName?: string;
  executiveMeaning: string;
  storyCount: number;
  strongestEvidenceLabel?: string;
  strongestEvidenceValue?: string;
  assuranceSummary: string;
  decisionSummary: string;
  storyIds?: string[];
};

export type BenefitSummary = {
  headlineImpacts: BenefitHeadlineImpact[];
  executiveReadyCount: number;
  operationallyCredibleCount: number;
  forecastCount: number;
  needsEvidenceCount: number;
  atRiskCount: number;
  decisionsNeededCount: number;
  financeValidationNeededCount: number;
  benefitAreaSummaries: BenefitAreaSummary[];
  topBenefitStories: BenefitStory[];
  attentionItems: BenefitStory[];
};

export type BenefitTrendValueDirection = "increase" | "decrease";

export type BenefitTrendReadiness =
  | "ready_to_brief"
  | "validating"
  | "behind_forecast"
  | "forecast_only"
  | "evidence_needed";

export type BenefitTrendEvidencePosture =
  | "validated_actuals"
  | "measured_actuals"
  | "evidence_emerging"
  | "forecast_only"
  | "evidence_gap";

export type BenefitTrendTrustLabel =
  | "Ready to brief"
  | "Validating"
  | "Evidence needed"
  | "Forecast only"
  | "Behind forecast";

export type BenefitTrendVarianceReason =
  | "validated_improvement"
  | "on_track"
  | "evidence_gap"
  | "late_value_item"
  | "forecast_only_posture"
  | "stale_proof"
  | "operational_blocker"
  | "sponsor_attention_needed"
  | "finance_validation_pending";

export type BenefitTrendEvidenceSummary = {
  evidenceSignalCount: number;
  validatedEvidenceCount: number;
  sourceSystems: string[];
  missingEvidenceReason?: string;
  lastEvidenceDate?: string;
};

export type BenefitTrendProofPointSupport = {
  valueItemId: string;
  valueItemTitle: string;
  initiativeId: string;
  initiativeName: string;
  evidenceSignalIds: string[];
  evidenceSourceLabels: string[];
  readiness: BenefitTrendReadiness;
};

export type BenefitTrendOperatingReview = {
  currentMovement: string;
  forecastActualPosture: string;
  varianceExplanation: string;
  varianceReason: BenefitTrendVarianceReason;
  decisionImplication: string;
  nextProofStep: string;
  supportingProofPoints: BenefitTrendProofPointSupport[];
};

export type BenefitTrendPoint = {
  period: string;
  date: string;
  forecastValue: number;
  actualValue?: number;
  valueItemIds: string[];
  valueItemTitles?: string[];
  initiativeIds: string[];
  evidenceSignalIds: string[];
  evidenceSourceLabels?: string[];
  label: string;
  readiness: BenefitTrendReadiness;
  forecastLabel?: string;
  actualLabel?: string;
};

export type BenefitTrendSeries = {
  id: string;
  programId: string;
  programName: string;
  initiativeIds: string[];
  valueItemIds: string[];
  valueCategoryIds?: string[];
  valueCategoryNames?: string[];
  valueSubTypeIds?: string[];
  valueSubTypeNames?: string[];
  kpiId?: string;
  kpiNames?: string[];
  measureId?: string;
  metricLabel: string;
  unitOfMeasure: UnitOfMeasure | string;
  valueDirection: BenefitTrendValueDirection;
  baselineValue: number;
  forecastFinalValue: number;
  actualFinalValue?: number;
  varianceLabel: string;
  readiness: BenefitTrendReadiness;
  evidencePosture: BenefitTrendEvidencePosture;
  trustLabel: BenefitTrendTrustLabel;
  trustReasons: string[];
  evidenceSummary: BenefitTrendEvidenceSummary;
  briefableActualPointCount: number;
  forecastOnlyPointCount: number;
  operatingReview?: BenefitTrendOperatingReview;
  points: BenefitTrendPoint[];
};

export type BenefitTrendRollupBreakdown = {
  id: string;
  label: string;
  totalSeries: number;
  sourceValueItemCount: number;
  actualPointCount: number;
  forecastPointCount: number;
  readyToBriefCount: number;
  behindForecast: number;
  evidenceGaps: number;
  benefitsImproving: number;
};

export type BenefitTrendMeasureRollup = BenefitTrendRollupBreakdown & {
  measureId?: string;
  kpiId?: string;
  unitOfMeasure?: UnitOfMeasure | string;
};

export type BenefitTrendPortfolioRollup = {
  totalSeries: number;
  benefitsImproving: number;
  behindForecast: number;
  actualsValidated: number;
  evidenceGaps: number;
  forecastOnlyCount: number;
  readyToBriefCount: number;
  validatingCount: number;
  strongestImprovingProgram?: {
    programId: string;
    programName: string;
    improvementLabel: string;
  };
  largestVariance?: {
    seriesId: string;
    metricLabel: string;
    programName: string;
    varianceLabel: string;
  };
  programBreakdown?: BenefitTrendRollupBreakdown[];
  categoryBreakdown?: BenefitTrendRollupBreakdown[];
  measureRollups?: BenefitTrendMeasureRollup[];
};

export type BenefitTrendSummary = {
  generatedAt: string;
  portfolioRollup: BenefitTrendPortfolioRollup;
  series: BenefitTrendSeries[];
};

export type CreateProgramRequest = {
  name: string;
  objective?: string;
  description?: string;
  businessAreaId: string;
  ownerName?: string;
  sponsorName?: string;
  status?: ProgramStatus;
  strategicTheme?: string;
  startDate: string;
  endDate: string;
};

export type UpdateProgramRequest = Partial<CreateProgramRequest>;

export type CreateInitiativeRequest = {
  programId: string;
  parentInitiativeId?: string | null;
  title: string;
  shortTitle?: string;
  description?: string;
  initiativeType: InitiativeType;
  status: InitiativeStatus;
  businessAreaId: string;
  sponsorName?: string;
  beneficiarySummary?: string;
  startDate: string;
  endDate: string;
};

export type CreateValueItemRequest = {
  initiativeId: string;
  sourceTemplateId?: string;
  sourceTemplateVersion?: number;
  sourceTemplateTitle?: string;
  createdFromTemplateAt?: string;
  valueCategoryId: string;
  valueSubTypeId?: string;
  title: string;
  outcomeStatement: string;
  technicalInputSummary?: string;
  impactScore: number;
  quantificationType: QuantificationType;
  confidenceLevel?: ConfidenceLevel;
  beneficiaryType?: BeneficiaryType;
  startDate: string;
  endDate?: string | null;
  isPointInTime: boolean;
  evidenceSummary?: string;
  notes?: string;
  kpiIds?: string[];
  contributionClaims?: ValueItemContributionClaim[];
};

export type CreateValueTemplateCategoryRequest = {
  categoryName: string;
  shortName?: string;
  description?: string;
  colorToken?: string;
  iconKey?: string;
};

export type UpdateValueTemplateCategoryRequest =
  Partial<CreateValueTemplateCategoryRequest> & {
    isActive?: boolean;
  };

export type CreateValueTemplateSubtypeRequest = {
  valueCategoryId: string;
  subtypeName: string;
  shortName?: string;
  description?: string;
};

export type UpdateValueTemplateSubtypeRequest =
  Partial<CreateValueTemplateSubtypeRequest> & {
    isActive?: boolean;
  };

export type CreateValueTemplateRequest = {
  valueCategoryId: string;
  valueSubTypeId: string;
  templateName?: string;
  shortLabel?: string;
  defaultTitle: string;
  shortTitle?: string;
  defaultOutcomeStatement: string;
  defaultDescription?: string;
  defaultQuantificationType?: QuantificationType;
  defaultBeneficiaryType?: BeneficiaryType;
  impactTypes?: ValueImpactType[];
  evidenceType?: ValueEvidenceType;
  measureStyle?: MeasureStyle;
  kpiTags?: string[];
  suggestedKpis?: SuggestedKpi[];
  defaultNeedleMoverScore?: number;
  suggestedKpiKeywords?: string[];
  industryScope?: string;
  functionalScope?: string;
};

export type UpdateValueTemplateRequest = Partial<CreateValueTemplateRequest> & {
  isActive?: boolean;
};

export type CreateValueItemFromTemplateRequest = {
  initiativeId: string;
  startDate: string;
  impactScore?: number;
  confidenceLevel?: ConfidenceLevel;
  evidenceSummary?: string;
  notes?: string;
  kpiIds?: string[];
  contributionClaims?: ValueItemContributionClaim[];
  title?: string;
  outcomeStatement?: string;
};

export type UpdateInitiativeRequest = Partial<CreateInitiativeRequest>;

export type UpdateValueItemRequest = Partial<
  Omit<
    CreateValueItemRequest,
    "sourceTemplateId" | "valueSubTypeId" | "endDate"
  >
> & {
  sourceTemplateId?: string | null;
  valueSubTypeId?: string | null;
  endDate?: string | null;
};

export type GenerateValueSuggestionsRequest = {
  initiativeTitle?: string;
  initiativeDescription?: string;
  businessAreaId?: string;
  title?: string;
  description?: string;
  valueItemTitle?: string;
  valueItemDescription?: string;
  valueCategoryName?: string;
  valueSubTypeName?: string;
  templateName?: string;
  operatingDomain?: string;
  programName?: string;
  programObjective?: string;
  programBusinessAreaName?: string;
  parentOutcomeNames?: string[];
  targetUsers?: string[];
  technicalInputSummary: string;
};

export type ValueSuggestion = {
  rank: number;
  suggestedTitle: string;
  suggestedOutcomeStatement: string;
  suggestedValueCategory: Pick<ValueCategory, "id" | "categoryName">;
  suggestedValueSubType?: Pick<ValueSubType, "id" | "subtypeName">;
  suggestedKPIs: Kpi[];
  suggestedQuantificationType: QuantificationType;
  suggestedImpactHint: number;
  confidence: ConfidenceLevel;
  explanation: string;
  outcomeContributionSuggestion?: OutcomeContributionSuggestion;
};

export * from "./value-suggestions.js";

export const DEFAULT_RECENT_WINDOW_DAYS = 90;
export const DEFAULT_UPCOMING_WINDOW_DAYS = 180;
export const NEEDLE_MOVER_MIN = 0;
export const NEEDLE_MOVER_MAX = 10;
export const NEEDLE_MOVER_STEP = 0.1;
export const NEEDLE_MOVER_HIGH_THRESHOLD = 7;
export const NEEDLE_MOVER_PRESENTATION_THRESHOLD = 5;
export const NEEDLE_MOVER_GRADIENT_STOPS = [
  { score: 0, color: "#64748B" },
  { score: 2.5, color: "#3B82F6" },
  { score: 5, color: "#06B6D4" },
  { score: 7.5, color: "#10B981" },
  { score: 10, color: "#F59E0B" },
] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

export function clampNeedleMoverScore(
  value: number | string | null | undefined,
) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return NEEDLE_MOVER_MIN;
  }
  return Math.min(NEEDLE_MOVER_MAX, Math.max(NEEDLE_MOVER_MIN, parsed));
}

export function roundNeedleMoverScore(
  value: number | string | null | undefined,
) {
  return Math.round(clampNeedleMoverScore(value) * 10) / 10;
}

export function formatNeedleMoverScore(
  value: number | string | null | undefined,
) {
  return roundNeedleMoverScore(value).toFixed(1);
}

export function needleMoverBandLabel(
  value: number | string | null | undefined,
): NeedleMoverBandLabel {
  const score = roundNeedleMoverScore(value);
  if (score >= 9) {
    return "Needle mover";
  }
  if (score >= 7) {
    return "High impact";
  }
  if (score >= 5) {
    return "Solid impact";
  }
  if (score >= 2.5) {
    return "Emerging impact";
  }
  return "Low impact";
}

export function needleMoverScoreToAngle(
  value: number | string | null | undefined,
) {
  return -180 + (roundNeedleMoverScore(value) / NEEDLE_MOVER_MAX) * 180;
}

export function needleMoverAngleToScore(angle: number) {
  const clampedAngle = Math.min(0, Math.max(-180, angle));
  return roundNeedleMoverScore(((clampedAngle + 180) / 180) * NEEDLE_MOVER_MAX);
}

export function adjustNeedleMoverScoreFromKey(
  value: number | string | null | undefined,
  key: string,
  shiftKey = false,
) {
  const step = shiftKey ? 0.5 : NEEDLE_MOVER_STEP;
  if (key === "ArrowRight" || key === "ArrowUp") {
    return roundNeedleMoverScore(clampNeedleMoverScore(value) + step);
  }
  if (key === "ArrowLeft" || key === "ArrowDown") {
    return roundNeedleMoverScore(clampNeedleMoverScore(value) - step);
  }
  if (key === "Home") {
    return NEEDLE_MOVER_MIN;
  }
  if (key === "End") {
    return NEEDLE_MOVER_MAX;
  }
  return roundNeedleMoverScore(value);
}

export function interpolateNeedleMoverColor(
  value: number | string | null | undefined,
) {
  const score = roundNeedleMoverScore(value);
  const stops = NEEDLE_MOVER_GRADIENT_STOPS;
  const upperIndex = stops.findIndex((stop) => score <= stop.score);
  if (upperIndex <= 0) {
    return stops[0].color;
  }
  const upper = stops[upperIndex];
  const lower = stops[upperIndex - 1];
  const progress = (score - lower.score) / (upper.score - lower.score);
  return interpolateHexColor(lower.color, upper.color, progress);
}

export function legacyImpactToNeedleMoverScore(
  value: number | string | null | undefined,
) {
  const score = Number(value);
  if (!Number.isFinite(score)) {
    return 5;
  }
  if (score <= 1) {
    return 2;
  }
  if (score === 2) {
    return 4;
  }
  if (score === 3) {
    return 6;
  }
  if (score === 4) {
    return 8;
  }
  if (score === 5) {
    return 9.5;
  }
  return roundNeedleMoverScore(score);
}

function interpolateHexColor(from: string, to: string, progress: number) {
  const start = hexToRgb(from);
  const end = hexToRgb(to);
  const channel = (fromValue: number, toValue: number) =>
    Math.round(fromValue + (toValue - fromValue) * progress)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(start.r, end.r)}${channel(start.g, end.g)}${channel(start.b, end.b)}`.toUpperCase();
}

function hexToRgb(color: string) {
  const normalized = color.replace("#", "");
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

export function dateOnly(value: Date | string = new Date()) {
  const date = value instanceof Date ? value : new Date(`${value}T00:00:00Z`);
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
    .toISOString()
    .slice(0, 10);
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function resolveStoryWindow(
  filters: Pick<
    ValueStoryFilters,
    "recentWindowDays" | "upcomingWindowDays"
  > = {},
  today: Date | string = new Date(),
): StoryWindowDefinition {
  const normalizedToday = dateOnly(today);
  const recentWindowDays = positiveNumber(
    filters.recentWindowDays,
    DEFAULT_RECENT_WINDOW_DAYS,
  );
  const upcomingWindowDays = positiveNumber(
    filters.upcomingWindowDays,
    DEFAULT_UPCOMING_WINDOW_DAYS,
  );
  return {
    today: normalizedToday,
    recentWindowDays,
    upcomingWindowDays,
    recentStartDate: addDays(normalizedToday, -recentWindowDays),
    recentEndDate: normalizedToday,
    upcomingStartDate: addDays(normalizedToday, 1),
    upcomingEndDate: addDays(normalizedToday, upcomingWindowDays),
  };
}

export function classifyValueTiming(
  startDate: string,
  storyWindow: StoryWindowDefinition,
): ValueTiming {
  if (
    startDate >= storyWindow.recentStartDate &&
    startDate <= storyWindow.recentEndDate
  ) {
    return "recent";
  }
  if (
    startDate >= storyWindow.upcomingStartDate &&
    startDate <= storyWindow.upcomingEndDate
  ) {
    return "upcoming";
  }
  return "outside";
}

export function normalizeTimelinePreset(
  filters: Pick<ValueStoryFilters, "preset" | "displayMode"> = {},
): TimelinePreset {
  return filters.preset ?? filters.displayMode ?? "full";
}

function positiveNumber(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
