import {
  createContributionClaimDraft,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type Program,
  type ProgramDetailResponse,
  type TimelineInitiative,
  type TimelineMarker,
  type UserSummary,
  type ValueCategory,
  type ValueItemContributionClaim,
  type ValueSubType,
  type ValueSuggestion,
  type ValueTemplate,
} from '@value-trak/types';

export const user: UserSummary = {
  id: 'user-1',
  email: 'sponsor@example.com',
  displayName: 'Ops Sponsor',
  roles: ['contributor'],
  isActive: true,
};

export const businessArea: BusinessArea = {
  id: 'area-supply',
  name: 'Supply Chain',
  code: 'SUP',
  description: 'Supply chain and material readiness operations.',
};

export const program: Program = {
  id: 'program-1',
  name: 'Material Readiness and Supply Constraints',
  objective: 'Expose supplier constraints before they block final assembly starts.',
  description: 'Improve shortage warning and material availability before production starts.',
  businessAreaId: businessArea.id,
  ownerName: 'Program Owner',
  sponsorName: 'Supply Chain Sponsor',
  status: 'active',
  strategicTheme: 'Material readiness',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
};

export const valueCategory: ValueCategory = {
  id: 'category-material-readiness',
  categoryKey: 'material-readiness',
  categoryName: 'Material Readiness',
  description: 'Material constraint visibility and shortage mitigation.',
  colorToken: 'teal',
};

export const valueSubType: ValueSubType = {
  id: 'subtype-shortage-warning',
  valueCategoryId: valueCategory.id,
  subtypeKey: 'shortage-warning',
  subtypeName: 'Shortage Warning',
  description: 'Advance warning for supplier and part shortages.',
};

export const valueTemplate: ValueTemplate = {
  id: 'template-shortage-warning',
  valueCategoryId: valueCategory.id,
  valueSubTypeId: valueSubType.id,
  templateName: 'Material Readiness Shortage Warning',
  shortLabel: 'Shortage warning',
  defaultTitle: 'Improved shortage warning',
  defaultOutcomeStatement: 'Supply teams see high-risk shortages earlier.',
  defaultQuantificationType: 'directional',
  defaultBeneficiaryType: 'supply_chain',
  suggestedKpiKeywords: ['shortage warning', 'material readiness'],
  industryScope: 'Aerospace',
  functionalScope: 'Supply Chain',
};

export const shortageWarningKpi: Kpi = {
  id: 'kpi-shortage-warning-days',
  kpiKey: 'shortage-warning-days',
  kpiName: 'Shortage Advance Warning Days',
  description: 'Days of warning before material shortages block planned work.',
  businessAreaId: businessArea.id,
  unitOfMeasure: 'days',
};

export const parentInitiativeBase: Initiative = {
  id: 'initiative-1',
  programId: program.id,
  parentInitiativeId: null,
  title: 'Supplier constraint visibility',
  shortTitle: 'Supplier visibility',
  description: 'Improve shortage warning and material availability before start of work.',
  initiativeType: 'project',
  status: 'in_progress',
  businessAreaId: businessArea.id,
  owner: user,
  sponsorName: 'Supply Chain Sponsor',
  beneficiarySummary: 'Supply chain and final assembly teams',
  startDate: '2026-02-01',
  endDate: '2026-10-31',
  valueItemCount: 1,
  averageImpactScore: 8.2,
};

export const childInitiative: TimelineInitiative = {
  id: 'initiative-child-1',
  programId: program.id,
  parentInitiativeId: parentInitiativeBase.id,
  title: 'Wing line shortage triage',
  shortTitle: 'Wing shortages',
  description: 'Child workflow for wing-line material shortage triage.',
  initiativeType: 'enhancement',
  status: 'planned',
  businessAreaId: businessArea.id,
  owner: user,
  sponsorName: 'Supply Chain Sponsor',
  beneficiarySummary: 'Wing line operations',
  startDate: '2026-03-01',
  endDate: '2026-09-30',
  valueItemCount: 0,
  averageImpactScore: 0,
  valueMarkers: [],
};

export const evidenceSignal = {
  id: 'evidence-shortage-warning',
  evidenceType: 'measured',
  signalName: 'Shortage warning window',
  signalSummary: 'Material planners see shortage risk earlier.',
  relatedOutcomeMetricId: 'outcome-schedule-adherence',
  relatedLeadingIndicatorId: 'indicator-shortage-warning-days',
  unitOfMeasure: 'days',
  displayValue: '11 days warning',
  sourceLabel: 'ERP shortage review',
  confidence: 'high',
  evidenceStrength: 'strong',
  timeWindow: '2026-05-15T00:00:00.000Z',
} as const;

export const scheduleContributionClaim: ValueItemContributionClaim = {
  ...createContributionClaimDraft({
    initiativeId: parentInitiativeBase.id,
    outcomeMetricId: 'outcome-schedule-adherence',
    leadingIndicatorIds: ['indicator-shortage-warning-days'],
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    realizationStatus: 'forecasted',
    confidence: 'medium',
    reviewCadence: 'monthly',
    nextReviewDate: '2026-06-30',
    evidenceSignalIds: [evidenceSignal.id],
  }),
  evidenceSignals: [evidenceSignal],
};

export const parentValueMarker: TimelineMarker = {
  id: 'value-marker-1',
  title: 'Earlier supplier shortage warning',
  outcomeStatement: 'Supply teams see high-risk shortages earlier before final assembly start.',
  startDate: '2026-05-15',
  endDate: null,
  impactScore: 8.2,
  impactLabel: 'High impact',
  valueCategoryId: valueCategory.id,
  valueCategoryName: valueCategory.categoryName,
  beneficiaryType: 'supply_chain',
  kpis: [shortageWarningKpi],
  contributionClaims: [scheduleContributionClaim],
  timing: 'upcoming',
};

export const parentInitiative: TimelineInitiative = {
  ...parentInitiativeBase,
  valueMarkers: [parentValueMarker],
};

export const programDetail: ProgramDetailResponse = {
  program: {
    ...program,
    initiatives: [parentInitiative, childInitiative],
    valueItemCount: 1,
    averageImpactScore: 8.2,
  },
  rollup: {
    totalInitiatives: 2,
    activeInitiatives: 1,
    childInitiatives: 1,
    incrementalValueItems: 1,
    deliveredValueItems: 0,
    upcomingValueItems: 1,
    atRiskValueItems: 0,
    averageImpactScore: 8.2,
    kpiMeasuresImpacted: 1,
    realizedImpactTotal: 0,
    forecastImpactTotal: 8.2,
  },
  kpiRollups: [
    {
      kpiId: shortageWarningKpi.id,
      kpiName: shortageWarningKpi.kpiName,
      unitOfMeasure: shortageWarningKpi.unitOfMeasure,
      relatedValueItemCount: 1,
      realizedValueItemCount: 0,
      forecastValueItemCount: 1,
      impactTotal: 8.2,
      averageImpactScore: 8.2,
      confidenceLevel: 'medium',
      nextUpcomingValueItem: parentValueMarker,
    },
  ],
  valueCategoryRollups: [
    {
      categoryId: valueCategory.id,
      categoryName: valueCategory.categoryName,
      count: 1,
      deliveredCount: 0,
      upcomingCount: 1,
      impactTotal: 8.2,
    },
  ],
  recentDeliveredValueItems: [],
  upcomingValueItems: [parentValueMarker],
};

export const existingValueItem: IncrementalValueItem = {
  id: parentValueMarker.id,
  initiativeId: parentInitiative.id,
  sourceTemplateId: valueTemplate.id,
  sourceTemplateVersion: 1,
  sourceTemplateTitle: valueTemplate.templateName,
  valueCategoryId: valueCategory.id,
  valueSubTypeId: valueSubType.id,
  title: parentValueMarker.title,
  outcomeStatement: parentValueMarker.outcomeStatement,
  technicalInputSummary: 'Delivered shortage warning triage for supplier constraints.',
  impactScore: parentValueMarker.impactScore,
  impactLabel: parentValueMarker.impactLabel,
  quantificationType: 'directional',
  confidenceLevel: 'medium',
  beneficiaryType: 'supply_chain',
  startDate: parentValueMarker.startDate,
  endDate: null,
  isPointInTime: true,
  evidenceSummary: 'ERP shortage review shows earlier warning.',
  notes: 'Review monthly with supply operations.',
  kpiIds: [shortageWarningKpi.id],
  contributionClaims: [scheduleContributionClaim],
  linkedKPIs: [shortageWarningKpi],
  valueCategory,
  valueSubType,
  initiative: parentInitiativeBase,
  createdBy: user,
  updatedAt: '2026-05-15T00:00:00.000Z',
};

export const valueSuggestion: ValueSuggestion = {
  rank: 1,
  suggestedTitle: parentValueMarker.title,
  suggestedOutcomeStatement: parentValueMarker.outcomeStatement,
  suggestedValueCategory: {
    id: valueCategory.id,
    categoryName: valueCategory.categoryName,
  },
  suggestedValueSubType: {
    id: valueSubType.id,
    subtypeName: valueSubType.subtypeName,
  },
  suggestedKPIs: [shortageWarningKpi],
  suggestedQuantificationType: 'directional',
  suggestedImpactHint: 8.2,
  confidence: 'high',
  explanation: 'Material readiness language matched shortage warning and schedule adherence patterns.',
};
