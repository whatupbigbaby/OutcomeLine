import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type CreateInitiativeRequest,
  type CreateValueItemRequest,
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type OutcomeContributionSuggestionInput,
  type RepairAction,
} from '@value-trak/types';
import {
  businessArea,
  existingValueItem,
  parentInitiativeBase,
  program,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
  valueTemplate,
} from '../testing/value-trak-test-fixtures';
import { ValueTrakApi } from '../core/api.service';
import { ValueEntryDrawerComponent } from '../timeline/value-entry-drawer.component';
import { InitiativesComponent } from './initiatives.component';
import {
  parseInitiativeCatalogRouteState,
  serializeInitiativeCatalogRouteState,
} from './initiative-catalog-route-state';

type InitiativeCatalogState = {
  searchText: { set(value: string): void };
  groupBy: { set(value: string): void };
  activeWorkbenchTab: () => string;
  setWorkbenchTab(value: 'overview' | 'valueItems' | 'evidence' | 'editDetails'): void;
  openCreateInitiative(programId?: string | null): void;
  saveInitiative(): void;
  addFirstValueItemForCreatedInitiative(initiativeId: string): void;
  dismissCreatedInitiativePrompt(): void;
  initiativeForm: CreateInitiativeRequest;
  initiativeEditorOpen: () => boolean;
  createdInitiativePrompt: () => Initiative | null;
  noValueItemsOnly: { set(value: boolean): void };
  weakValueStoryOnly: { set(value: boolean): void };
  evidenceNeededOnly: { set(value: boolean): void };
  forecastOnly: { set(value: boolean): void };
  actualValueRecordedOnly: { set(value: boolean): void };
  needsAttentionOnly: { set(value: boolean): void };
  highImpactLowReadinessOnly: { set(value: boolean): void };
  dueThisQuarterOnly: { set(value: boolean): void };
  releaseReadinessOnly: { set(value: boolean): void };
  materialReadinessOnly: { set(value: boolean): void };
  engineeringReadinessOnly: { set(value: boolean): void };
  qualityReworkOnly: { set(value: boolean): void };
  manufacturingDomainFilter: { set(value: string): void };
  openDetail(initiativeId: string): void;
  openValueDrawer(initiativeId: string, valueItemId?: string): void;
  closeValueDrawer(): void;
  handleValueSaved(): void;
  valueDrawerOpen: () => boolean;
  selectedValueInitiativeId: () => string | null;
  valueDrawerPrograms: () => Array<{ id: string }>;
  valueDrawerInitiatives: () => Initiative[];
  valueDrawerContextLabel: () => string;
  valueDrawerContextHelperText: () => string;
  valueDrawerOutcomeContext: () => Partial<OutcomeContributionSuggestionInput>;
  timelineContextParams(view: { initiative: Initiative; valueItems: IncrementalValueItem[] }): {
    programIds: string;
    preset: string;
    initiativeIds: string;
    valueItemIds?: string;
  };
  filteredViews: () => Array<{
    initiative: Initiative;
    evidenceNeeded: boolean;
    primaryManufacturingDomain: string;
    valueCoverageState: string;
    releaseReadiness: {
      isRelevant: boolean;
      primaryLabel: string;
      evidenceLabel: string;
      relatedValueItems: Array<{ id: string; reason: string; evidenceLabel: string }>;
    };
    materialReadiness: {
      isRelevant: boolean;
      primaryLabel: string;
      evidenceLabel: string;
      relatedValueItems: Array<{ id: string; reason: string; evidenceLabel: string }>;
    };
    engineeringReadiness: {
      isRelevant: boolean;
      primaryLabel: string;
      evidenceLabel: string;
      dependencyRiskCue: string;
      relatedValueItems: Array<{ id: string; reason: string; evidenceLabel: string }>;
    };
    qualityReworkReadiness: {
      isRelevant: boolean;
      signals: string[];
      label: string;
      summary: string;
      evidenceNeed: string;
      readinessLabel: string;
      matchedReasons: string[];
      relatedValueItemIds: string[];
    };
    financeConfidence: {
      isFinanciallyRelevant: boolean;
      showOnInitiativeCard: boolean;
      label: string;
      summary: string;
      claimLanguage: string;
      nextProofStep: string;
    };
    governanceContext: {
      persistedRecords: Array<{
        id: string;
        sourceLabel: string;
        title: string;
        issueLabel: string;
        reviewOwnerLabel: string;
        nextReviewLabel: string;
        resolutionPosture: string;
        reviewNote?: string;
      }>;
      generatedGuidance?: {
        sourceLabel: string;
        title: string;
        issueLabel: string;
        nextEvidenceStep: string;
      };
      hasContext: boolean;
    };
    sponsorAttentionLabel: string;
    nextBestActionLabel: string;
    quarterlyReviewCue: string;
  }>;
  briefingQueue: () => {
    items: Array<{
      initiativeId: string;
      primaryState: string;
      stateLabel: string;
      states: string[];
      operationalConsequence: string;
      proofCue: string;
      claimLanguage: string;
      nextProofStep: string;
      recommendedExecutiveAction: string;
    }>;
    stateCards: Array<{ state: string; label: string; count: number }>;
  };
  briefingQueueItems: () => Array<{
    initiativeId: string;
    primaryState: string;
    stateLabel: string;
  }>;
  groupedInitiatives: () => Array<{
    key: string;
    label: string;
    items: Array<{ initiative: Initiative }>;
    readyCount: number;
    needsEvidenceOrAttentionCount: number;
    dueThisQuarterCount: number;
    recentValueItemCount: number;
    upcomingValueItemCount: number;
    needsDecisionCount: number;
  }>;
  isProgramGroupCollapsed(groupKey: string): boolean;
  toggleProgramGroup(groupKey: string): void;
  selectedInitiativeView: () => {
    initiative: Initiative;
    evidenceNeeded: boolean;
    primaryManufacturingDomain: string;
    valueCoverageLabel: string;
    releaseReadiness: {
      isRelevant: boolean;
      primaryLabel: string;
      evidenceLabel: string;
      nextProofStep: string;
      relatedValueItems: Array<{ id: string; reason: string; evidenceLabel: string }>;
    };
    materialReadiness: {
      isRelevant: boolean;
      primaryLabel: string;
      evidenceLabel: string;
      nextProofStep: string;
      relatedValueItems: Array<{ id: string; reason: string; evidenceLabel: string }>;
    };
    engineeringReadiness: {
      isRelevant: boolean;
      primaryLabel: string;
      evidenceLabel: string;
      nextProofStep: string;
      dependencyRiskCue: string;
      relatedValueItems: Array<{ id: string; reason: string; evidenceLabel: string }>;
    };
    qualityReworkReadiness: {
      isRelevant: boolean;
      signals: string[];
      label: string;
      summary: string;
      evidenceNeed: string;
      readinessLabel: string;
      matchedReasons: string[];
      relatedValueItemIds: string[];
    };
    financeConfidence: {
      isFinanciallyRelevant: boolean;
      showOnInitiativeCard: boolean;
      label: string;
      summary: string;
      claimLanguage: string;
      proofNeeded: string;
      nextProofStep: string;
    };
    governanceContext: {
      persistedRecords: Array<{
        id: string;
        sourceLabel: string;
        title: string;
        issueLabel: string;
        reviewOwnerLabel: string;
        nextReviewLabel: string;
        resolutionPosture: string;
        reviewNote?: string;
      }>;
      generatedGuidance?: {
        sourceLabel: string;
        title: string;
        issueLabel: string;
        nextEvidenceStep: string;
      };
      hasContext: boolean;
    };
    governanceRecordCount: number;
    sponsorAttentionLabel: string;
    nextBestActionLabel: string;
    nextProofStep: string;
    quarterlyReviewCue: string;
    valueItems: IncrementalValueItem[];
    briefingQueueItem?: {
      primaryState: string;
      stateLabel: string;
      claimLanguage: string;
      recommendedExecutiveAction: string;
      reasons: string[];
    };
  } | null;
  valueItemDisplayById: () => Map<
    string,
    {
      financeConfidence: {
        isFinanciallyRelevant: boolean;
        label: string;
        summary: string;
        nextProofStep: string;
      };
    }
  >;
  contributorFilterSummary: () => Array<{
    key: string;
    label: string;
    value: string;
    active: boolean;
  }>;
  materialReadinessProofCheck: () => {
    total: number;
    missingMetricCount: number;
    validationCount: number;
    leadStatement: string;
    metricGuidance: string;
    proofPosture: string;
    topics: string[];
  } | null;
  engineeringReadinessProofCheck: () => {
    total: number;
    missingMetricCount: number;
    validationCount: number;
    leadStatement: string;
    metricGuidance: string;
    proofPosture: string;
    topics: string[];
  } | null;
};

const unrelatedInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-cabin-refresh',
  programId: 'program-cabin',
  title: 'Cabin configuration refresh',
  shortTitle: 'Cabin refresh',
  description: 'Refresh cabin configuration handoff.',
  businessAreaId: 'area-cabin',
  sponsorName: 'Cabin Sponsor',
  beneficiarySummary: 'Cabin configuration teams',
  valueItemCount: 0,
  averageImpactScore: 1,
};

const qualityCategory = {
  ...valueCategory,
  id: 'category-quality-readiness',
  categoryKey: 'quality-readiness',
  categoryName: 'Quality Readiness',
  description: 'Quality disposition and MRB evidence readiness.',
};

const mrbSubType = {
  ...valueSubType,
  id: 'subtype-mrb-aging',
  valueCategoryId: qualityCategory.id,
  subtypeKey: 'mrb-aging',
  subtypeName: 'MRB Aging',
  description: 'MRB aging and disposition proof.',
};

const evidenceGapInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-mrb-proof-gap',
  programId: 'program-cabin',
  title: 'MRB aging proof review',
  shortTitle: 'MRB proof',
  description: 'Confirm quality disposition evidence before quarterly sponsor review.',
  businessAreaId: 'area-cabin',
  owner: {
    id: 'quality-owner',
    email: 'quality.owner@example.com',
    displayName: 'Quality Owner',
    roles: ['contributor'],
    isActive: true,
  },
  sponsorName: 'Quality Leader',
  beneficiarySummary: 'Quality and completion teams',
  valueItemCount: 1,
  averageImpactScore: 8.8,
};

const evidenceGapValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-mrb-proof-gap',
  initiativeId: evidenceGapInitiative.id,
  title: 'MRB aging evidence gap',
  outcomeStatement: 'Quality teams need MRB aging proof before briefing completion readiness.',
  technicalInputSummary: 'Rough MRB aging signal without source-system evidence yet.',
  evidenceSummary: '',
  notes: 'Next proof step is to attach the MRB System aging ledger.',
  sourceTemplateId: 'template-mrb-proof',
  sourceTemplateTitle: 'MRB Aging Proof Review',
  valueCategoryId: qualityCategory.id,
  valueSubTypeId: mrbSubType.id,
  valueCategory: qualityCategory,
  valueSubType: mrbSubType,
  kpiIds: [],
  linkedKPIs: [],
  contributionClaims: [],
  beneficiaryType: 'manufacturing',
  impactScore: 8.8,
  impactLabel: 'High impact',
  initiative: evidenceGapInitiative,
};

const inspectionClosureInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-inspection-closure-readiness',
  programId: 'program-cabin',
  title: 'Final inspection closure readiness',
  shortTitle: 'Inspection closure',
  description:
    'Quality and production teams need inspection hold visibility and inspection closure proof before aircraft release review.',
  businessAreaId: 'area-cabin',
  sponsorName: 'Quality Leader',
  beneficiarySummary: 'Final assembly and inspection teams',
  valueItemCount: 1,
  averageImpactScore: 7.5,
};

const inspectionClosureSignal: EvidenceSignal = {
  id: 'evidence-inspection-closure-record',
  evidenceType: 'observed_outcome_signal',
  signalName: 'Inspection closure record freshness',
  signalSummary:
    'Quality Inspection records show inspection hold aging and inspection closure status for final assembly.',
  relatedOutcomeMetricId: 'outcome-completion-readiness',
  relatedLeadingIndicatorId: 'indicator-inspection-package-readiness',
  sourceLabel: 'Quality Inspection record',
  sourceSystem: 'QMS',
  freshness: 'current',
  confidence: 'high',
  evidenceStrength: 'strong',
};

const inspectionClosureValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-inspection-closure-readiness',
  initiativeId: inspectionClosureInitiative.id,
  title: 'Inspection closure evidence visible before release',
  outcomeStatement:
    'Final assembly leaders can see inspection hold aging and inspection closure readiness before aircraft release review.',
  technicalInputSummary:
    'Inspection record freshness and quality gate closure context are visible for operating review.',
  evidenceSummary: 'QMS inspection record available; review freshness before briefing.',
  notes:
    'Supports inspection closure visibility without claiming actual first-pass-yield movement.',
  sourceTemplateId: 'template-inspection-closure',
  sourceTemplateTitle: 'Inspection Closure Readiness Review',
  valueCategoryId: qualityCategory.id,
  valueSubTypeId: mrbSubType.id,
  valueCategory: qualityCategory,
  valueSubType: mrbSubType,
  kpiIds: [],
  linkedKPIs: [],
  contributionClaims: [
    {
      ...createContributionClaimDraft({
        initiativeId: inspectionClosureInitiative.id,
        valueItemId: 'value-inspection-closure-readiness',
        outcomeMetricId: 'outcome-completion-readiness',
        leadingIndicatorIds: ['indicator-inspection-package-readiness'],
        contributionType: 'risk_reduction',
        attributionStrength: 'contributing',
        realizationStatus: 'forecasted',
        confidence: 'medium',
        reviewCadence: 'monthly',
        nextReviewDate: '2026-08-31',
        evidenceSignalIds: [inspectionClosureSignal.id],
      }),
      evidenceSignals: [inspectionClosureSignal],
    },
  ],
  beneficiaryType: 'manufacturing',
  impactScore: 7.5,
  impactLabel: 'High impact',
  initiative: inspectionClosureInitiative,
};

const persistedGovernanceRecord: RepairAction = {
  id: 'repair-action-mrb-evidence-gap',
  scopeType: 'value_item',
  scopeId: evidenceGapValueItem.id,
  issueType: 'missing_evidence',
  title: 'Review MRB aging evidence before sponsor use',
  description:
    'The MRB aging story needs source-backed proof before it should be used in a quarterly leadership readout.',
  recommendedNextStep: 'Attach the MRB System aging ledger and record the review outcome.',
  status: 'assigned',
  priority: 'high',
  ownerName: 'Quality evidence owner',
  dueDate: '2026-06-12',
  createdAt: '2026-05-03T12:00:00.000Z',
  updatedAt: '2026-05-03T12:00:00.000Z',
  programId: evidenceGapInitiative.programId,
  initiativeId: evidenceGapInitiative.id,
  valueItemId: evidenceGapValueItem.id,
  businessContext: 'MRB aging evidence readiness',
  auditEvents: [
    {
      id: 'repair-audit-mrb-created',
      actionId: 'repair-action-mrb-evidence-gap',
      eventType: 'created',
      note: 'Seeded governance record for MRB evidence review.',
      actorName: 'OutcomeLine test',
      createdAt: '2026-05-03T12:00:00.000Z',
    },
    {
      id: 'repair-audit-mrb-assigned',
      actionId: 'repair-action-mrb-evidence-gap',
      eventType: 'assigned',
      note: 'Assigned owner: Quality evidence owner.',
      actorName: 'OutcomeLine test',
      createdAt: '2026-05-03T12:00:00.000Z',
    },
  ],
};

const engineeringArea = {
  id: 'area-engineering',
  name: 'Manufacturing Engineering',
  code: 'ENG',
  description: 'Engineering response, routing readiness, and digital thread readiness.',
};

const engineeringProgram = {
  id: 'program-engineering',
  name: 'Manufacturing Engineering Response',
  objective: 'Improve engineering response, routing readiness, and PLM-to-MES readiness.',
  description: 'Manufacturing engineering workbench for instruction and routing readiness.',
  businessAreaId: engineeringArea.id,
  ownerName: 'Engineering Owner',
  sponsorName: 'Director Manufacturing Engineering',
  status: 'active',
  strategicTheme: 'Digital thread execution',
  startDate: '2026-01-01',
  endDate: '2026-11-30',
  valueItemCount: 1,
  averageImpactScore: 6.9,
};

const engineeringCategory = {
  ...valueCategory,
  id: 'category-engineering-effectiveness',
  categoryKey: 'engineering-effectiveness',
  categoryName: 'Manufacturing Engineering Effectiveness',
  description: 'Routing readiness, work instruction readiness, and engineering response.',
};

const engineeringSubType = {
  ...valueSubType,
  id: 'subtype-engineering-response',
  valueCategoryId: engineeringCategory.id,
  subtypeKey: 'engineering-response',
  subtypeName: 'Engineering Response',
  description: 'Shop-floor engineering response and PLM-to-MES readiness.',
};

const engineeringResponseKpi: Kpi = {
  id: 'kpi-engineering-response-time',
  kpiKey: 'engineering-response-time',
  kpiName: 'Engineering Response Cycle Time',
  description: 'Elapsed time for manufacturing engineering to respond to production blockers.',
  businessAreaId: engineeringArea.id,
  unitOfMeasure: 'days',
};

const engineeringInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-engineering-response',
  programId: engineeringProgram.id,
  title: 'Shop-floor engineering response readiness',
  shortTitle: 'Engineering response',
  description:
    'Make manufacturing engineering response aging visible by production area and blocker owner.',
  businessAreaId: engineeringArea.id,
  sponsorName: 'Director Manufacturing Engineering',
  beneficiarySummary: 'Production supervisors and manufacturing engineering owners',
  valueItemCount: 1,
  averageImpactScore: 6.9,
};

const engineeringSignal = {
  id: 'evidence-engineering-response',
  evidenceType: 'measured',
  signalName: 'Engineering response cycle time',
  signalSummary: 'PLM engineering issue queue shows response aging by production area.',
  relatedOutcomeMetricId: 'outcome-schedule-adherence',
  relatedLeadingIndicatorId: 'indicator-engineering-response-cycle-time',
  sourceLabel: 'PLM engineering issue queue',
  sourceSystem: 'PLM',
  confidence: 'high',
  evidenceStrength: 'strong',
} as const;

const engineeringValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-engineering-response',
  initiativeId: engineeringInitiative.id,
  title: 'Engineering response SLA visible by production area',
  outcomeStatement:
    'Production supervisors can see aged engineering constraints by aircraft impact, reducing avoidable delay while blockers are still recoverable.',
  technicalInputSummary:
    'Added manufacturing engineering SLA aging by queue, area, and blocker owner.',
  evidenceSummary: 'PLM engineering response queue shows aging by production area.',
  notes: 'Review production support response with manufacturing engineering owners.',
  sourceTemplateId: 'template-engineering-response',
  sourceTemplateTitle: 'Manufacturing Engineering Response',
  valueCategoryId: engineeringCategory.id,
  valueSubTypeId: engineeringSubType.id,
  valueCategory: engineeringCategory,
  valueSubType: engineeringSubType,
  kpiIds: [engineeringResponseKpi.id],
  linkedKPIs: [engineeringResponseKpi],
  contributionClaims: [
    {
      ...createContributionClaimDraft({
        initiativeId: engineeringInitiative.id,
        outcomeMetricId: 'outcome-engineering-change-cycle-time',
        leadingIndicatorIds: [
          'indicator-engineering-response-cycle-time',
          'indicator-shop-floor-engineering-sla',
        ],
        contributionType: 'cycle_time_reduction',
        attributionStrength: 'contributing',
        realizationStatus: 'forecasted',
        confidence: 'medium',
        reviewCadence: 'monthly',
        nextReviewDate: '2026-08-31',
        evidenceSignalIds: [engineeringSignal.id],
      }),
      evidenceSignals: [engineeringSignal],
    },
  ],
  beneficiaryType: 'manufacturing',
  impactScore: 6.9,
  impactLabel: 'High impact',
  initiative: engineeringInitiative,
};

const engineeringGapInitiative: Initiative = {
  ...engineeringInitiative,
  id: 'initiative-work-instruction-gap',
  title: 'Work instruction readiness review',
  shortTitle: 'Instruction readiness',
  description:
    'Make outdated work instruction and routing clarification blockers visible before build execution.',
  valueItemCount: 1,
  averageImpactScore: 7.1,
};

const engineeringGapValueItem: IncrementalValueItem = {
  ...engineeringValueItem,
  id: 'value-work-instruction-gap',
  initiativeId: engineeringGapInitiative.id,
  title: 'Instruction revision aging visible before build',
  outcomeStatement:
    'Production teams can see aging work-instruction and routing blockers before they delay build execution.',
  technicalInputSummary:
    'PLM-to-MES routing and operator instruction revision aging surfaced for production review.',
  evidenceSummary: '',
  notes: 'Link this proof point to a source-owned work-instruction or routing metric before briefing.',
  sourceTemplateId: 'template-work-instruction-gap',
  sourceTemplateTitle: 'Work Instruction Readiness Review',
  kpiIds: [],
  linkedKPIs: [],
  contributionClaims: [],
  impactScore: 7.1,
  initiative: engineeringGapInitiative,
};

const financeInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-working-capital-forecast',
  title: 'Working capital exposure validation',
  shortTitle: 'Capital exposure',
  description:
    'Keep inventory exposure and working capital release language forecast-labeled until Finance validates actual release.',
  sponsorName: 'Finance Sponsor',
  beneficiarySummary: 'Finance and material planning teams',
  valueItemCount: 1,
  averageImpactScore: 8.6,
};

const financeSignal: EvidenceSignal = {
  id: 'evidence-finance-reviewed-forecast',
  evidenceType: 'estimated',
  signalName: 'Finance-reviewed working capital forecast',
  signalSummary: 'Finance reviewed the forecast basis; actual release validation is still pending.',
  relatedOutcomeMetricId: 'outcome-working-capital-released',
  relatedLeadingIndicatorId: 'indicator-inventory-buffer-days',
  unitOfMeasure: 'dollars_released',
  displayValue: '$420K finance-reviewed forecast',
  sourceLabel: 'Finance validation forecast review',
  sourceSystem: 'Finance Validation',
  freshness: 'current',
  confidence: 'high',
  evidenceStrength: 'moderate',
};

const financeValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-working-capital-forecast',
  initiativeId: financeInitiative.id,
  title: 'Working capital release forecast reviewed',
  outcomeStatement:
    'Inventory exposure visibility supports a finance-reviewed working capital release forecast, not realized savings.',
  technicalInputSummary: 'MRB and BFE inventory exposure forecast with Finance review pending.',
  evidenceSummary: 'Finance reviewed forecast basis; actual release validation is pending.',
  notes:
    'Do not claim savings or validated financial benefit until Finance validates actual release.',
  kpiIds: [],
  linkedKPIs: [],
  contributionClaims: [
    {
      ...createContributionClaimDraft({
        initiativeId: financeInitiative.id,
        valueItemId: 'value-working-capital-forecast',
        outcomeMetricId: 'outcome-working-capital-released',
        leadingIndicatorIds: ['indicator-inventory-buffer-days'],
        contributionType: 'working_capital_release',
        attributionStrength: 'contributing',
        realizationStatus: 'forecasted',
        confidence: 'medium',
        reviewCadence: 'monthly',
        nextReviewDate: '2026-09-30',
        evidenceSignalIds: [financeSignal.id],
        forecastedImpact: {
          value: 420000,
          unitOfMeasure: 'dollars_released',
          displayValue: '$420K finance-reviewed working capital forecast',
          timeHorizon: 'FY26',
          estimateType: 'finance_reviewed',
          assumption: 'Release timing depends on Finance validation of actual exposure reduction.',
          confidence: 'high',
        },
      }),
      evidenceSignals: [financeSignal],
    },
  ],
  beneficiaryType: 'supply_chain',
  impactScore: 8.6,
  impactLabel: 'High impact',
  initiative: financeInitiative,
};

const actualValueInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-aog-response-actual',
  title: 'AOG support response proof',
  shortTitle: 'AOG response',
  description: 'Capture realized service recovery proof for faster technical response.',
  sponsorName: 'Service Sponsor',
  beneficiarySummary: 'Field support and customer operators',
  endDate: '2026-06-18',
  valueItemCount: 1,
  averageImpactScore: 7.4,
};

const actualValueSignal: EvidenceSignal = {
  id: 'evidence-aog-response-actual',
  evidenceType: 'measured',
  signalName: 'Validated AOG response cycle time',
  signalSummary: 'Support desk review validated faster return-to-service response.',
  relatedOutcomeMetricId: 'outcome-fleet-readiness',
  relatedLeadingIndicatorId: 'indicator-aog-response-cycle-time',
  unitOfMeasure: 'hours',
  displayValue: '8 hours faster response',
  sourceLabel: 'AOG Support Desk review',
  sourceSystem: 'AOG Support Desk',
  freshness: 'current',
  confidence: 'high',
  evidenceStrength: 'strong',
};

const actualValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-aog-response-actual',
  initiativeId: actualValueInitiative.id,
  title: 'Faster AOG technical response recorded',
  outcomeStatement:
    'Field support teams recorded faster technical response that improved return-to-service confidence.',
  technicalInputSummary: 'AOG support desk response review with validated service recovery timing.',
  evidenceSummary: 'AOG Support Desk review validated response-cycle improvement.',
  notes: 'Use as actual service recovery proof in the quarterly readout.',
  contributionClaims: [
    {
      ...createContributionClaimDraft({
        initiativeId: actualValueInitiative.id,
        valueItemId: 'value-aog-response-actual',
        outcomeMetricId: 'outcome-fleet-readiness',
        leadingIndicatorIds: ['indicator-aog-response-cycle-time'],
        contributionType: 'cycle_time_reduction',
        attributionStrength: 'contributing',
        realizationStatus: 'validated',
        confidence: 'high',
        reviewCadence: 'monthly',
        nextReviewDate: '2026-06-30',
        evidenceSignalIds: [actualValueSignal.id],
      }),
      evidenceSignals: [actualValueSignal],
    },
  ],
  beneficiaryType: 'field_service',
  impactScore: 7.4,
  impactLabel: 'High impact',
  initiative: actualValueInitiative,
  updatedAt: '2026-06-18T00:00:00.000Z',
};

const qmsSourceOnlyInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-source-dashboard-migration',
  programId: 'program-cabin',
  title: 'Source dashboard migration',
  shortTitle: 'Dashboard migration',
  description: 'Complete internal dashboard migration for record availability.',
  businessAreaId: 'area-cabin',
  sponsorName: 'Operations Sponsor',
  beneficiarySummary: 'Operations review team',
  valueItemCount: 1,
  averageImpactScore: 2.1,
};

const qmsSourceOnlySignal: EvidenceSignal = {
  id: 'evidence-qms-source-only',
  evidenceType: 'estimated',
  signalName: 'Migration completion telemetry',
  signalSummary: 'Dashboard migration status is visible for internal records.',
  relatedOutcomeMetricId: 'outcome-schedule-adherence',
  sourceLabel: 'Migration telemetry',
  sourceSystem: 'QMS',
  freshness: 'current',
  confidence: 'medium',
  evidenceStrength: 'weak',
};

const qmsSourceOnlyValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-qms-source-only',
  initiativeId: qmsSourceOnlyInitiative.id,
  title: 'Migration status record available',
  outcomeStatement: 'Operations can see migration status for internal record availability.',
  technicalInputSummary: 'Dashboard implementation telemetry is available.',
  evidenceSummary: 'Migration telemetry is current.',
  notes: 'Source-system label alone should not change operating story relevance.',
  sourceTemplateId: 'template-source-migration',
  sourceTemplateTitle: 'Record migration proof',
  valueCategoryId: valueCategory.id,
  valueSubTypeId: valueSubType.id,
  valueCategory,
  valueSubType,
  kpiIds: [],
  linkedKPIs: [],
  contributionClaims: [
    {
      ...createContributionClaimDraft({
        initiativeId: qmsSourceOnlyInitiative.id,
        valueItemId: 'value-qms-source-only',
        outcomeMetricId: 'outcome-schedule-adherence',
        leadingIndicatorIds: [],
        contributionType: 'cycle_time_reduction',
        attributionStrength: 'contributing',
        realizationStatus: 'forecasted',
        confidence: 'medium',
        reviewCadence: 'monthly',
        nextReviewDate: '2026-09-30',
        evidenceSignalIds: [qmsSourceOnlySignal.id],
      }),
      evidenceSignals: [qmsSourceOnlySignal],
    },
  ],
  beneficiaryType: 'manufacturing',
  impactScore: 2.1,
  impactLabel: 'Low impact',
  initiative: qmsSourceOnlyInitiative,
};

function createApiMock() {
  return {
    businessAreas: vi.fn(() =>
      of([
        businessArea,
        { id: 'area-cabin', name: 'Cabin', code: 'CAB', description: 'Cabin operations.' },
        engineeringArea,
      ]),
    ),
    programs: vi.fn(() =>
      of([
        { ...program, valueItemCount: 1, averageImpactScore: 8.2 },
        engineeringProgram,
        {
          id: 'program-cabin',
          name: 'Cabin Experience Refresh',
          objective: 'Improve cabin configuration readiness.',
          description: 'Passenger experience improvements.',
          businessAreaId: 'area-cabin',
          ownerName: 'Cabin Owner',
          sponsorName: 'Cabin Sponsor',
          status: 'planned',
          startDate: '2026-01-01',
          endDate: '2026-09-30',
          valueItemCount: 0,
          averageImpactScore: 1,
        },
      ]),
    ),
    initiatives: vi.fn(() =>
      of([unrelatedInitiative, evidenceGapInitiative, engineeringInitiative, parentInitiativeBase]),
    ),
    valueItems: vi.fn(() => of([existingValueItem, evidenceGapValueItem, engineeringValueItem])),
    categories: vi.fn(() => of([valueCategory, qualityCategory, engineeringCategory])),
    subTypes: vi.fn(() => of([valueSubType, mrbSubType, engineeringSubType])),
    templates: vi.fn(() => of([valueTemplate])),
    kpis: vi.fn(() => of([shortageWarningKpi, engineeringResponseKpi])),
    repairActions: vi.fn(() => of([persistedGovernanceRecord])),
    createValueItem: vi.fn((_payload: CreateValueItemRequest) => of({} as IncrementalValueItem)),
    savedViews: vi.fn(() =>
      of([
        {
          id: 'saved-view-dense-lt-portfolio',
          name: 'Dense LT portfolio review',
          surfaceType: 'presentation-timeline',
          state: {
            preset: 'presentation',
            view: 'year',
            startDate: '2026-01-01',
            endDate: '2026-12-31',
            programIds: program.id,
          },
          createdAt: '2026-04-17T12:00:00.000Z',
          updatedAt: '2026-04-17T12:00:00.000Z',
        },
      ]),
    ),
    createProgram: vi.fn(),
    createInitiative: vi.fn((_payload: CreateInitiativeRequest) => of(parentInitiativeBase)),
    updateInitiative: vi.fn(),
  };
}

describe('InitiativesComponent search', () => {
  let api: ReturnType<typeof createApiMock>;

  beforeEach(async () => {
    api = createApiMock();
    await TestBed.configureTestingModule({
      imports: [InitiativesComponent],
      providers: [provideRouter([]), { provide: ValueTrakApi, useValue: api }],
    }).compileComponents();
  });

  function createCatalog() {
    const fixture = createCatalogFixture();
    return fixture.componentInstance as unknown as InitiativeCatalogState;
  }

  function createCatalogFixture() {
    const fixture = TestBed.createComponent(InitiativesComponent);
    fixture.detectChanges();
    return fixture;
  }

  function search(state: InitiativeCatalogState, query: string) {
    state.searchText.set(query);
    return state.filteredViews().map((view) => view.initiative.id);
  }

  function useQualityRegressionCatalog() {
    api.initiatives.mockReturnValue(
      of([
        qmsSourceOnlyInitiative,
        unrelatedInitiative,
        evidenceGapInitiative,
        inspectionClosureInitiative,
        parentInitiativeBase,
      ]),
    );
    api.valueItems.mockReturnValue(
      of([
        qmsSourceOnlyValueItem,
        existingValueItem,
        evidenceGapValueItem,
        inspectionClosureValueItem,
      ]),
    );
  }

  it('matches value headline, program, owner/sponsor, evidence, outcome, and manufacturing domain text', () => {
    const state = createCatalog();

    expect(search(state, 'Supplier constraint visibility')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Supply Chain Sponsor material availability')).toEqual([
      parentInitiativeBase.id,
    ]);
    expect(search(state, 'Supply Constraints')).toContain(parentInitiativeBase.id);
    expect(search(state, 'Supply Chain')).toContain(parentInitiativeBase.id);
    expect(search(state, 'Ops Sponsor')).toContain(parentInitiativeBase.id);
    expect(search(state, 'Quality Owner MRB')[0]).toBe(evidenceGapInitiative.id);
    expect(search(state, 'Earlier supplier shortage warning')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Supply teams see high-risk shortages earlier')).toEqual([
      parentInitiativeBase.id,
    ]);
    expect(search(state, 'ERP shortage 11 days warning')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Schedule Adherence')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Shortage Advance Warning Days')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Material Readiness Shortage Warning')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Shortage Warning')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'final assembly shortage')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Quality Leader MRB aging')).toEqual([evidenceGapInitiative.id]);
    expect(search(state, 'MRB System aging ledger')).toEqual([evidenceGapInitiative.id]);
    expect(search(state, 'Review MRB aging evidence before sponsor use')).toEqual([
      evidenceGapInitiative.id,
    ]);
    expect(search(state, 'Manufacturing Engineering Effectiveness')).toEqual([
      engineeringInitiative.id,
    ]);
    expect(search(state, 'Engineering Response Cycle Time')).toEqual([engineeringInitiative.id]);
    expect(search(state, 'production supervisors aged engineering constraints')).toEqual([
      engineeringInitiative.id,
    ]);
  });

  it('matches quality and rework lens terms without letting QMS-only source text dominate', () => {
    useQualityRegressionCatalog();
    const state = createCatalog();
    const sourceOnlyView = state
      .filteredViews()
      .find((view) => view.initiative.id === qmsSourceOnlyInitiative.id);

    expect(sourceOnlyView?.qualityReworkReadiness.isRelevant).toBe(false);
    expect(search(state, 'quality / rework')).toContain(evidenceGapInitiative.id);
    expect(search(state, 'quality / rework')).not.toContain(qmsSourceOnlyInitiative.id);
    expect(search(state, 'rework')).toContain(evidenceGapInitiative.id);
    expect(search(state, 'rework')).not.toContain(qmsSourceOnlyInitiative.id);
    expect(search(state, 'NCR')).toContain(evidenceGapInitiative.id);
    expect(search(state, 'NCR')).not.toContain(qmsSourceOnlyInitiative.id);
    expect(search(state, 'inspection closure')).toContain(inspectionClosureInitiative.id);
    expect(search(state, 'QMS')).not.toContain(qmsSourceOnlyInitiative.id);
  });

  it('filters the quality and rework lens and clears its active filter chip', () => {
    useQualityRegressionCatalog();
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;

    state.qualityReworkOnly.set(true);
    fixture.detectChanges();

    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
      inspectionClosureInitiative.id,
    ]);
    expect(root.querySelector('.active-filter-summary')?.textContent).toContain('Quality / rework');

    root.querySelector<HTMLButtonElement>('.active-filter-summary .toolbar-clear')?.click();
    fixture.detectChanges();

    expect(root.querySelector('.active-filter-summary')).toBeFalsy();
    expect(state.filteredViews().map((view) => view.initiative.id)).toContain(
      qmsSourceOnlyInitiative.id,
    );
  });

  it('shows compact quality and rework card context only for relevant initiatives', () => {
    useQualityRegressionCatalog();
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;

    const relevantTile = root.querySelector(
      `[data-initiative-id="${inspectionClosureInitiative.id}"]`,
    ) as HTMLElement | null;
    const sourceOnlyTile = root.querySelector(
      `[data-initiative-id="${qmsSourceOnlyInitiative.id}"]`,
    ) as HTMLElement | null;

    expect(relevantTile?.querySelector('.quality-rework-signal-strip')?.textContent).toContain(
      'Quality / rework signal',
    );
    expect(relevantTile?.querySelector('.quality-rework-signal-strip')?.textContent).toContain(
      'Evidence:',
    );
    expect(relevantTile?.querySelector('.tile-overflow-detail')?.textContent).toContain(
      'Quality / rework evidence',
    );
    expect(sourceOnlyTile?.querySelector('.quality-rework-signal-strip')).toBeFalsy();
    expect(sourceOnlyTile?.querySelector('.tile-overflow-detail')?.textContent).not.toContain(
      'Quality / rework evidence',
    );

    state.openDetail(inspectionClosureInitiative.id);
    fixture.detectChanges();

    const overviewCard = root.querySelector('.quality-rework-overview-card') as HTMLElement | null;
    expect(overviewCard?.textContent).toContain('Quality / rework signal');
    expect(overviewCard?.textContent).toMatch(/inspection closure/i);
    expect(overviewCard?.textContent).toContain('Related proof points');
    expect(overviewCard?.textContent).not.toMatch(
      /ROI|saved \$|increased FPY|directly improved KPI/i,
    );

    state.openDetail(qmsSourceOnlyInitiative.id);
    fixture.detectChanges();

    expect(root.querySelector('.quality-rework-overview-card')).toBeFalsy();
  });

  it('shows contributor-context empty guidance and clears search from the result count', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.searchText.set('__no_matching_contributor_context__');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('0');
    expect(text).toContain('No initiative value stories match this view.');
    expect(text).toContain(
      'No Program, Initiative, Value Item, KPI / Metric, or backstage support item matches this search.',
    );
    expect(text).toContain('shortage, AOG, completion, MRB, or downtime');
    expect(text).toContain('Clear search');

    const clearSearchButton = fixture.nativeElement.querySelector(
      '.catalog-result-summary .result-clear',
    ) as HTMLButtonElement | null;
    expect(clearSearchButton).toBeTruthy();
    clearSearchButton?.click();
    fixture.detectChanges();

    expect(state.filteredViews().length).toBe(4);
    expect(fixture.nativeElement.textContent).not.toContain(
      'No initiative value stories match this view.',
    );
  });

  it('keeps filtered initiatives inside their existing catalog groups', () => {
    const state = createCatalog();

    state.searchText.set('ERP shortage 11 days warning');

    const groups = state.groupedInitiatives();
    expect(groups).toHaveLength(1);
    expect(groups[0].items.map((view) => view.initiative.id)).toEqual([parentInitiativeBase.id]);
  });

  it('uses program-first groups with executive summary counts and collapsible sections', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    const groups = state.groupedInitiatives();
    expect(groups.map((group) => group.label)).toEqual([
      'Material Readiness and Supply Constraints',
      'Manufacturing Engineering Response',
      'Cabin Experience Refresh',
    ]);

    const firstGroup = groups[0];
    expect(firstGroup.items.map((view) => view.initiative.id)).toEqual([parentInitiativeBase.id]);
    expect(firstGroup.recentValueItemCount).toBeGreaterThanOrEqual(0);
    expect(firstGroup.upcomingValueItemCount).toBeGreaterThanOrEqual(0);
    expect(firstGroup.needsDecisionCount).toBeGreaterThanOrEqual(0);

    const groupElements = fixture.nativeElement.querySelectorAll('.initiative-group');
    const firstGroupElement = groupElements[0] as HTMLElement;
    expect(firstGroupElement.textContent).toContain(firstGroup.label);
    expect(firstGroupElement.textContent).toContain('recent Value Items');
    expect(firstGroupElement.textContent).toContain('upcoming Value Items');
    expect(firstGroupElement.textContent).toContain('need a decision');
    const firstTile = firstGroupElement.querySelector(
      '[data-testid="initiative-tile"]',
    ) as HTMLElement;
    expect(firstTile.classList.contains('executive-card')).toBe(true);
    expect(firstTile.querySelector('.executive-card-eyebrow')?.textContent).toContain(
      'Portfolio > Program > Initiative',
    );
    expect(firstTile.querySelector('.tile-hierarchy-row')?.textContent).toContain('Parent Program');
    expect(firstTile.querySelector('.tile-hierarchy-row')?.textContent).toContain(
      'Material Readiness and Supply Constraints',
    );
    expect(firstGroupElement.querySelector('.group-story-card')?.textContent).toContain(
      'Value thread',
    );
    expect(firstGroupElement.querySelector('.group-focus-line')?.textContent).toContain(
      'KPI / Metric focus',
    );
    expect(
      (firstTile.querySelector('.executive-card-business-value')?.textContent ?? '').trim().length,
    ).toBeGreaterThan(20);
    expect(firstTile.querySelector('.executive-card-consequence')?.textContent).toContain(
      'Why it matters',
    );
    expect(firstTile.querySelector('.executive-card-status')?.textContent).toMatch(
      /On track|Watch|Needs decision|Delivered/,
    );
    expect(firstTile.querySelector('.initiative-status-summary')?.textContent).toContain(
      'Executive status',
    );

    const collapseButton = firstGroupElement.querySelector(
      '.group-collapse-action',
    ) as HTMLButtonElement;
    collapseButton.click();
    fixture.detectChanges();

    const collapsedGroupElement = fixture.nativeElement.querySelectorAll('.initiative-group')[0];
    expect(state.isProgramGroupCollapsed(firstGroup.key)).toBe(true);
    expect(collapsedGroupElement.textContent).toContain('1 initiative hidden under this program');
    expect(collapsedGroupElement.querySelectorAll('[data-testid="initiative-tile"]').length).toBe(
      0,
    );
  });

  it('finds initiatives by attached proof-point title and outcome text', () => {
    const state = createCatalog();

    expect(search(state, 'Earlier supplier shortage warning')).toEqual([parentInitiativeBase.id]);
    expect(search(state, 'Supply teams see high-risk shortages earlier')).toEqual([
      parentInitiativeBase.id,
    ]);
    expect(search(state, 'MRB aging evidence before sponsor use')).toEqual([
      evidenceGapInitiative.id,
    ]);
  });

  it('filters evidence-needed initiatives without flattening catalog groups', () => {
    const state = createCatalog();

    state.evidenceNeededOnly.set(true);

    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
    ]);
    const groups = state.groupedInitiatives();
    expect(groups).toHaveLength(1);
    expect(groups[0].items.map((view) => view.initiative.id)).toEqual([evidenceGapInitiative.id]);
  });

  it('filters exact no-proof initiatives separately from weak value stories and sponsor attention', () => {
    const state = createCatalog();

    state.noValueItemsOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      unrelatedInitiative.id,
    ]);

    state.noValueItemsOnly.set(false);
    state.weakValueStoryOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
    ]);

    state.weakValueStoryOnly.set(false);
    state.needsAttentionOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
    ]);
  });

  it('combines contributor action filters with search and business scope', () => {
    const state = createCatalog();

    state.searchText.set('MRB aging');
    state.evidenceNeededOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
    ]);

    state.evidenceNeededOnly.set(false);
    state.noValueItemsOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([]);
  });

  it('filters forecast-only, actual-recorded, and due-this-quarter value stories', () => {
    api.initiatives.mockReturnValue(
      of([actualValueInitiative, engineeringInitiative, parentInitiativeBase]),
    );
    api.valueItems.mockReturnValue(of([actualValueItem, engineeringValueItem, existingValueItem]));
    const state = createCatalog();

    state.forecastOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      parentInitiativeBase.id,
      engineeringInitiative.id,
    ]);

    state.forecastOnly.set(false);
    state.actualValueRecordedOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      actualValueInitiative.id,
    ]);

    state.actualValueRecordedOnly.set(false);
    state.dueThisQuarterOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      actualValueInitiative.id,
    ]);
  });

  it('shows contributor summary counts and lets the strip apply fast filters', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    const summary = state.contributorFilterSummary();
    expect(summary).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'noValueItems', label: 'Need proof points', value: '1' }),
        expect.objectContaining({ key: 'evidenceGaps', label: 'Missing value link', value: '1' }),
        expect.objectContaining({
          key: 'highImpactLowReadiness',
          label: 'High impact needs attention',
          value: '1',
        }),
      ]),
    );
    expect(fixture.nativeElement.textContent).toContain('Need proof points');
    expect(fixture.nativeElement.textContent).toContain('Actual value recorded');

    const summaryButton = fixture.nativeElement.querySelector(
      '.contributor-filter-card',
    ) as HTMLButtonElement | null;
    expect(summaryButton).toBeTruthy();
    summaryButton?.click();
    fixture.detectChanges();

    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      unrelatedInitiative.id,
    ]);
    expect(
      state.contributorFilterSummary().find((card) => card.key === 'noValueItems')?.active,
    ).toBe(true);
  });

  it('keeps the default executive portfolio read light with detailed rollups collapsed', () => {
    const fixture = createCatalogFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.catalog-title-block h1')?.textContent).toContain(
      'Initiatives by Program',
    );
    expect(root.querySelector('.catalog-header > .catalog-rollup-grid')).toBeFalsy();

    expect(root.querySelector('.catalog-executive-summary')?.textContent).toContain(
      'Leadership should look first',
    );
    const portfolioDetail = root.querySelector('.portfolio-detail-panel') as HTMLDetailsElement;
    expect(portfolioDetail.open).toBe(false);
    const primaryMetricText = Array.from(
      portfolioDetail.querySelectorAll('.catalog-rollup-grid .catalog-rollup-card'),
    ).map((card) => card.textContent ?? '');
    expect(primaryMetricText).toHaveLength(4);
    expect(primaryMetricText.join(' ')).toContain('Total initiatives');
    expect(primaryMetricText.join(' ')).toContain('Delivered');
    expect(primaryMetricText.join(' ')).toContain('Missing value link');
    expect(primaryMetricText.join(' ')).toContain('High-impact due this quarter');
    expect(portfolioDetail.textContent).toContain('Average impact');
    expect(portfolioDetail.textContent).toContain('Need proof points');
  });

  it('keeps default catalog filters compact and moves analyst controls behind advanced filters', () => {
    const fixture = createCatalogFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('input[name="initiativeSearch"]')).toBeTruthy();
    expect(root.querySelector('select[name="primaryProgramFilter"]')).toBeTruthy();
    expect(root.querySelector('select[name="leadershipStateFilter"]')).toBeFalsy();
    expect(root.querySelector('select[name="primaryTimingFilter"]')).toBeFalsy();
    expect(root.querySelector('select[name="initiativeStatusFilter"]')).toBeFalsy();
    expect(root.querySelector('select[name="businessAreaFilter"]')).toBeFalsy();
    expect(root.querySelector('.active-filter-summary')).toBeFalsy();

    expect(root.querySelector('.executive-quick-filters')).toBeFalsy();
    expect(root.querySelector('.catalog-toolbar')?.textContent).not.toContain('Forecast only');

    const advancedButton = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('More filters'),
    ) as HTMLButtonElement | undefined;
    advancedButton?.click();
    fixture.detectChanges();

    expect(root.querySelector('select[name="initiativeStatusFilter"]')).toBeTruthy();
    expect(root.querySelector('select[name="businessAreaFilter"]')).toBeTruthy();
    expect(root.querySelector('input[name="forecastOnly"]')).toBeTruthy();
    expect(root.querySelector('input[name="releaseReadinessOnly"]')).toBeTruthy();
    expect(root.querySelector('input[name="qualityReworkOnly"]')).toBeTruthy();
  });

  it('guides initiative creation around business context before advanced roadmap fields', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openCreateInitiative(program.id);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const drawerText = root.querySelector('.catalog-editor-panel')?.textContent ?? '';
    const advanced = root.querySelector('.initiative-advanced-fields') as HTMLDetailsElement;

    expect(drawerText).toContain('Business problem / opportunity');
    expect(drawerText).toContain('Expected outcome');
    expect(drawerText).toContain('Suggested value category / KPI tags');
    expect(advanced.open).toBe(false);
    expect(state.initiativeForm.programId).toBe(program.id);

    state.initiativeForm.title = 'Supplier constraint recovery';
    state.initiativeForm.description = 'Recover shortage visibility for constrained build parts.';
    state.initiativeForm.beneficiarySummary =
      'Production control sees material risk early enough to act.';
    state.saveInitiative();
    fixture.detectChanges();

    expect(api.createInitiative).toHaveBeenCalledWith(
      expect.objectContaining({
        programId: program.id,
        title: 'Supplier constraint recovery',
        description: 'Recover shortage visibility for constrained build parts.',
        beneficiarySummary: 'Production control sees material risk early enough to act.',
      }),
    );
    expect(state.createdInitiativePrompt()?.id).toBe(parentInitiativeBase.id);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Add first proof point');
  });

  it('renders initiative cards as concise business value stories with overflow metadata collapsed', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;
    const firstTile = root.querySelector('.initiative-tile') as HTMLElement;

    expect(firstTile.querySelector('h3')?.textContent?.trim()).toBeTruthy();
    expect(firstTile.getAttribute('role')).toBe('button');
    expect(firstTile.getAttribute('aria-label')).toContain('Open Initiative value details for');
    expect(firstTile.querySelector('.tile-hierarchy-row')?.textContent).toContain('Parent Program');
    expect(firstTile.querySelector('.tile-hierarchy-row')?.textContent).toContain('Business area');
    expect(firstTile.querySelector('.tile-outcome-line')?.textContent?.trim()).toBeTruthy();
    const executiveMetrics = Array.from(firstTile.querySelectorAll('.tile-executive-grid > span'));
    expect(executiveMetrics).toHaveLength(3);
    expect(executiveMetrics.map((item) => item.textContent ?? '').join(' ')).toContain(
      'Recent Value Items',
    );
    expect(executiveMetrics.map((item) => item.textContent ?? '').join(' ')).toContain(
      'Upcoming Value Items',
    );
    expect(executiveMetrics.map((item) => item.textContent ?? '').join(' ')).toContain(
      'Primary KPI / Metric',
    );
    expect(firstTile.querySelector('.executive-card-status')?.textContent).toMatch(
      /On track|Watch|Needs decision|Delivered/,
    );
    expect(firstTile.querySelector('.initiative-status-summary')?.textContent).toContain(
      'Executive status',
    );
    expect(firstTile.querySelector('.tile-story-chip-row')).toBeFalsy();
    expect(firstTile.querySelector('.tile-next-action')).toBeFalsy();
    expect(firstTile.querySelector('.quarterly-review-row')).toBeFalsy();

    const overflow = firstTile.querySelector('.tile-overflow-detail') as HTMLDetailsElement;
    expect(overflow.open).toBe(false);
    expect(overflow.textContent).toContain('Briefing readiness');
    expect(overflow.textContent).toContain('Roadmap state');
    expect(overflow.textContent).toContain('Value coverage');

    firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    fixture.detectChanges();

    expect(state.selectedInitiativeView()?.initiative.id).toBe(
      firstTile.getAttribute('data-initiative-id'),
    );
  });

  it('shows quality and rework context on relevant cards while keeping detail in overflow', () => {
    const fixture = createCatalogFixture();
    const root = fixture.nativeElement as HTMLElement;

    const qualityTile = root.querySelector(
      `[data-initiative-id="${evidenceGapInitiative.id}"]`,
    ) as HTMLElement | null;
    const unrelatedTile = root.querySelector(
      `[data-initiative-id="${unrelatedInitiative.id}"]`,
    ) as HTMLElement | null;
    const overflow = qualityTile?.querySelector('.tile-overflow-detail') as HTMLElement | null;
    const overflowText = overflow?.textContent ?? '';

    const strip = qualityTile?.querySelector('.quality-rework-signal-strip') as HTMLElement | null;
    expect(strip?.textContent).toContain('Quality / rework signal');
    expect(strip?.textContent).toContain('Evidence: QMS inspection record');
    expect(strip?.querySelectorAll('.quality-rework-strip-chip').length ?? 0).toBeLessThanOrEqual(
      3,
    );
    expect(overflowText).toContain('Quality / rework evidence');
    expect(overflowText).toContain('Evidence: QMS inspection record');
    expect(overflowText).not.toMatch(
      /increased FPY|improved FPY|reduced scrap|saved \$|directly improved KPI|ROI/i,
    );
    expect(unrelatedTile?.querySelector('.quality-rework-signal-strip')).toBeFalsy();
    expect(unrelatedTile?.querySelector('.tile-overflow-detail')?.textContent).not.toContain(
      'Quality / rework evidence',
    );
  });

  it('surfaces deterministic next-best-action labels on cards and the Initiative Brief', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const labelsByInitiativeId = new Map(
      state.filteredViews().map((view) => [view.initiative.id, view.nextBestActionLabel]),
    );

    expect(labelsByInitiativeId.get(unrelatedInitiative.id)).toBe('Add value item');
    expect(labelsByInitiativeId.get(evidenceGapInitiative.id)).toBe('Attach evidence');
    expect(labelsByInitiativeId.get(engineeringInitiative.id)).toBe('Review forecast');

    const root = fixture.nativeElement as HTMLElement;
    const emptyValueTile = root.querySelector(
      `[data-initiative-id="${unrelatedInitiative.id}"]`,
    ) as HTMLElement | null;
    expect(emptyValueTile?.querySelector('.tile-overflow-detail')?.textContent).toContain(
      'Add value item',
    );
    expect(emptyValueTile?.querySelector('.tile-overflow-detail')?.textContent).toContain(
      'Add the first value item to show what business value lands over time.',
    );
    expect(emptyValueTile?.querySelector('.tile-action-row')?.textContent).toContain(
      'Add Value Item',
    );
    emptyValueTile?.querySelector<HTMLButtonElement>('.tile-action-row .link-action')?.click();
    fixture.detectChanges();

    expect(state.valueDrawerOpen()).toBe(true);
    expect(state.selectedValueInitiativeId()).toBe(unrelatedInitiative.id);
    state.closeValueDrawer();

    state.openDetail(evidenceGapInitiative.id);
    fixture.detectChanges();

    expect(state.selectedInitiativeView()?.nextBestActionLabel).toBe('Attach evidence');
    const evidenceWorkbench = root.querySelector('[data-testid="initiative-workbench"]') as HTMLElement;
    const evidenceBrief = root.querySelector('.initiative-brief-panel') as HTMLElement;
    expect(evidenceWorkbench.textContent).toContain('Leadership attention');
    expect(evidenceWorkbench.textContent).toContain(
      'Ask for the next evidence step before briefing.',
    );

    state.setWorkbenchTab('evidence');
    fixture.detectChanges();
    expect(root.querySelector('.next-action-panel strong')?.textContent).toContain(
      'Attach evidence',
    );

    state.openDetail(unrelatedInitiative.id);
    fixture.detectChanges();

    const emptyBrief = root.querySelector('.initiative-brief-panel') as HTMLElement;
    expect(emptyBrief.textContent).toContain(
      'Add the first Value Item so this Initiative has a dated business outcome to brief.',
    );
    expect(emptyBrief.textContent).toContain('No recent Value Items yet');
    expect(emptyBrief.textContent).toContain('Leaders can see the workstream');
    expect(emptyBrief.textContent).toContain('No upcoming Value Items yet');
    expect(emptyBrief.textContent).toContain('what value is coming next');
    expect(emptyBrief.textContent).toContain('KPI / Metric link pending');
    expect(emptyBrief.textContent).toContain('Link one source-owned KPI / Metric');
    expect(root.querySelector('.detail-action-strip')?.textContent).toContain('Add Value Item');
  });

  it('shows active filter summary only when filters are applied and clears them in one action', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;

    state.searchText.set('MRB');
    state.dueThisQuarterOnly.set(true);
    state.qualityReworkOnly.set(true);
    fixture.detectChanges();

    expect(root.querySelector('.active-filter-summary')?.textContent).toContain('Search "MRB"');
    expect(root.querySelector('.active-filter-summary')?.textContent).toContain('Due this quarter');
    expect(root.querySelector('.active-filter-summary')?.textContent).toContain('Quality / rework');

    const clearButton = root.querySelector(
      '.active-filter-summary .toolbar-clear',
    ) as HTMLButtonElement | null;
    clearButton?.click();
    fixture.detectChanges();

    expect(root.querySelector('.active-filter-summary')).toBeFalsy();
    expect(root.querySelector<HTMLInputElement>('input[name="initiativeSearch"]')?.value).toBe('');
  });

  it('supports quarterly review lenses for high-impact readiness and manufacturing domain', () => {
    const state = createCatalog();

    state.highImpactLowReadinessOnly.set(true);
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
    ]);

    state.highImpactLowReadinessOnly.set(false);
    state.manufacturingDomainFilter.set('qualityMrb');
    expect(state.filteredViews().map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
    ]);
    expect(state.filteredViews()[0].primaryManufacturingDomain).toBe('Quality / MRB');
  });

  it('filters and explains aircraft release readiness contributions', () => {
    const state = createCatalog();

    state.releaseReadinessOnly.set(true);

    const filtered = state.filteredViews();
    expect(filtered.map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
      parentInitiativeBase.id,
      engineeringInitiative.id,
    ]);
    expect(filtered.find((view) => view.initiative.id === unrelatedInitiative.id)).toBeUndefined();
    expect(filtered[0].releaseReadiness).toMatchObject({
      isRelevant: true,
      primaryLabel: 'Accelerates MRB disposition',
      evidenceLabel: 'Evidence needed before release claim',
    });

    state.openDetail(evidenceGapInitiative.id);
    const selected = state.selectedInitiativeView();
    expect(selected?.releaseReadiness.primaryLabel).toBe('Accelerates MRB disposition');
    expect(selected?.releaseReadiness.nextProofStep).toContain('Attach source evidence');
    expect(selected?.releaseReadiness.relatedValueItems[0]).toMatchObject({
      id: evidenceGapValueItem.id,
      reason: 'Accelerates MRB disposition',
    });
  });

  it('filters and explains supply and material readiness contributions', () => {
    const state = createCatalog();

    state.materialReadinessOnly.set(true);

    const filtered = state.filteredViews();
    const proofCheck = state.materialReadinessProofCheck();
    expect(filtered.map((view) => view.initiative.id)).toEqual([
      evidenceGapInitiative.id,
      parentInitiativeBase.id,
    ]);
    expect(filtered.find((view) => view.initiative.id === unrelatedInitiative.id)).toBeUndefined();
    expect(filtered[0].materialReadiness).toMatchObject({
      isRelevant: true,
      primaryLabel: 'Improves MRB aging visibility',
      evidenceLabel: 'Needs evidence: MRB aging visibility',
    });
    expect(filtered[1].materialReadiness).toMatchObject({
      isRelevant: true,
      primaryLabel: 'Improves shortage advance warning',
      evidenceLabel: 'Forecast: shortage warning improvement',
    });
    expect(proofCheck).toMatchObject({
      total: 2,
      missingMetricCount: 1,
      validationCount: 2,
    });
    expect(proofCheck?.leadStatement).toContain(
      '1 of 2 material-readiness initiatives need a source-owned KPI / Metric before briefing.',
    );
    expect(proofCheck?.metricGuidance).toContain('Shortage Advance Warning Days');
    expect(proofCheck?.topics).toContain('Shortage advance warning');

    state.openDetail(parentInitiativeBase.id);
    const selected = state.selectedInitiativeView();
    expect(selected?.materialReadiness.primaryLabel).toBe('Improves shortage advance warning');
    expect(selected?.materialReadiness.nextProofStep).toContain('Confirm forecast assumptions');
    expect(selected?.materialReadiness.relatedValueItems[0]).toMatchObject({
      id: existingValueItem.id,
      reason: 'Improves shortage advance warning',
    });
  });

  it('renders a material-readiness proof check when the lens is active', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('[data-testid="material-readiness-proof-check"]')).toBeFalsy();

    state.materialReadinessOnly.set(true);
    fixture.detectChanges();

    const proofCheck = root.querySelector(
      '[data-testid="material-readiness-proof-check"]',
    ) as HTMLElement;
    expect(proofCheck).toBeTruthy();
    expect(proofCheck.textContent).toContain('Material readiness proof check');
    expect(proofCheck.textContent).toContain(
      '1 of 2 material-readiness initiatives need a source-owned KPI / Metric before briefing.',
    );
    expect(proofCheck.textContent).toContain('Material Availability at Start of Work');
    expect(proofCheck.textContent).toContain('2 proof checks');
    expect(proofCheck.textContent).toContain('MRB aging');
  });

  it('renders a manufacturing engineering proof check when the engineering lens is active', () => {
    api.initiatives.mockReturnValue(of([engineeringInitiative, engineeringGapInitiative]));
    api.valueItems.mockReturnValue(of([engineeringValueItem, engineeringGapValueItem]));
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('[data-testid="engineering-readiness-proof-check"]')).toBeFalsy();

    state.engineeringReadinessOnly.set(true);
    fixture.detectChanges();

    const proofCheck = root.querySelector(
      '[data-testid="engineering-readiness-proof-check"]',
    ) as HTMLElement;
    expect(proofCheck).toBeTruthy();
    expect(proofCheck.textContent).toContain('Manufacturing engineering proof check');
    expect(proofCheck.textContent).toContain(
      '1 of 2 engineering-readiness initiatives need a source-owned KPI / Metric before briefing.',
    );
    expect(proofCheck.textContent).toContain('Engineering Response Cycle Time');
    expect(proofCheck.textContent).toContain('2 proof checks');
    expect(proofCheck.textContent).toContain('Instruction readiness');
  });

  it('filters and explains manufacturing engineering readiness contributions', () => {
    const state = createCatalog();

    state.engineeringReadinessOnly.set(true);

    const filtered = state.filteredViews();
    expect(filtered.map((view) => view.initiative.id)).toEqual([engineeringInitiative.id]);
    expect(filtered[0].engineeringReadiness).toMatchObject({
      isRelevant: true,
      primaryLabel: 'Improves engineering response',
      evidenceLabel: 'Forecast: engineering response',
    });

    state.openDetail(engineeringInitiative.id);
    const selected = state.selectedInitiativeView();
    expect(selected?.engineeringReadiness.primaryLabel).toBe('Improves engineering response');
    expect(selected?.engineeringReadiness.nextProofStep).toContain('Confirm forecast assumptions');
    expect(selected?.engineeringReadiness.dependencyRiskCue).toContain(
      'engineering dependency risk is visible',
    );
    expect(selected?.engineeringReadiness.relatedValueItems[0]).toMatchObject({
      id: engineeringValueItem.id,
      reason: 'Improves engineering response',
    });
  });

  it('filters and explains quality and rework readiness contributions', () => {
    const state = createCatalog();

    state.qualityReworkOnly.set(true);

    const filtered = state.filteredViews();
    expect(filtered.map((view) => view.initiative.id)).toEqual([evidenceGapInitiative.id]);
    const qualityView = filtered[0];

    expect(qualityView?.qualityReworkReadiness).toMatchObject({
      isRelevant: true,
      readinessLabel: 'Needs evidence',
      relatedValueItemIds: [evidenceGapValueItem.id],
    });
    expect(qualityView?.qualityReworkReadiness.signals).toContain('nonconformance_disposition');
    expect(qualityView?.qualityReworkReadiness.label).toMatch(
      /supports|improves visibility|helps reduce risk/i,
    );

    state.openDetail(evidenceGapInitiative.id);
    expect(state.selectedInitiativeView()?.qualityReworkReadiness.summary).toContain(
      'quality/rework risk review',
    );
  });

  it('surfaces finance confidence without presenting forecasts as validated benefit', () => {
    api.initiatives.mockReturnValue(
      of([financeInitiative, unrelatedInitiative, evidenceGapInitiative, parentInitiativeBase]),
    );
    api.valueItems.mockReturnValue(of([financeValueItem, existingValueItem, evidenceGapValueItem]));
    const state = createCatalog();

    state.openDetail(financeInitiative.id);
    const selected = state.selectedInitiativeView();

    expect(selected?.financeConfidence).toMatchObject({
      isFinanciallyRelevant: true,
      showOnInitiativeCard: true,
      label: 'Finance-reviewed forecast',
    });
    expect(selected?.financeConfidence.label).not.toBe('Financially validated');
    expect(selected?.financeConfidence.claimLanguage).toContain(
      'not realized or validated benefit',
    );
    expect(state.valueItemDisplayById().get(financeValueItem.id)?.financeConfidence).toMatchObject({
      label: 'Finance-reviewed forecast',
    });
    expect(search(state, 'Finance-reviewed forecast')).toEqual([financeInitiative.id]);
  });

  it('keeps operational-only initiative cards free of finance confidence clutter', () => {
    const state = createCatalog();

    const supplyView = state
      .filteredViews()
      .find((view) => view.initiative.id === parentInitiativeBase.id);

    expect(supplyView?.financeConfidence).toMatchObject({
      isFinanciallyRelevant: false,
      showOnInitiativeCard: false,
      label: 'Not financial / operational value only',
    });
  });

  it('builds an executive briefing queue from existing readiness and proof signals', () => {
    const state = createCatalog();

    const queue = state.briefingQueue();
    const stateCount = (stateName: string) =>
      queue.stateCards.find((card) => card.state === stateName)?.count ?? 0;

    expect(stateCount('forecastOnly')).toBeGreaterThan(0);
    expect(stateCount('needsEvidence')).toBeGreaterThan(0);
    expect(stateCount('sponsorAttention')).toBeGreaterThan(0);
    expect(stateCount('doNotClaimYet')).toBeGreaterThan(0);

    const evidenceGap = queue.items.find((item) => item.initiativeId === evidenceGapInitiative.id);
    expect(evidenceGap).toMatchObject({
      primaryState: 'needsEvidence',
      stateLabel: 'Missing value link',
      operationalConsequence: 'Reduces working capital or inventory exposure',
      recommendedExecutiveAction: 'Ask for the next evidence step before briefing.',
    });
    expect(evidenceGap?.claimLanguage).toContain('no operating outcome link');

    const firstBriefingStory = state.briefingQueueItems()[0];
    state.openDetail(firstBriefingStory.initiativeId);
    expect(state.selectedInitiativeView()?.initiative.id).toBe(firstBriefingStory.initiativeId);
    expect(state.selectedInitiativeView()?.briefingQueueItem?.stateLabel).toBe(
      firstBriefingStory.stateLabel,
    );
  });

  it('keeps the executive briefing queue collapsed behind a board-prep summary by default', () => {
    const fixture = createCatalogFixture();
    const root = fixture.nativeElement as HTMLElement;
    const disclosure = root.querySelector(
      '.briefing-queue-disclosure',
    ) as HTMLDetailsElement | null;

    expect(disclosure).toBeTruthy();
    expect(disclosure?.open).toBe(false);
    expect(disclosure?.querySelector('summary')?.textContent).toContain('briefing stories');
    expect(disclosure?.textContent).toContain('Executive briefing queue');
  });

  it('opens the source workbench when a briefing queue story is selected', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const firstQueueButton = fixture.nativeElement.querySelector(
      '.briefing-story-card',
    ) as HTMLButtonElement | null;

    expect(firstQueueButton).toBeTruthy();
    firstQueueButton?.click();
    fixture.detectChanges();

    expect(state.selectedInitiativeView()?.initiative.id).toBe(
      state.briefingQueueItems()[0].initiativeId,
    );
    expect(fixture.nativeElement.textContent).toContain('Briefing posture');
  });

  it('surfaces selected initiative review cues for the workbench detail', () => {
    const state = createCatalog();

    state.openDetail(evidenceGapInitiative.id);
    const selected = state.selectedInitiativeView();

    expect(selected?.initiative.id).toBe(evidenceGapInitiative.id);
    expect(selected?.evidenceNeeded).toBe(true);
    expect(selected?.valueCoverageLabel).toContain('need');
    expect(selected?.sponsorAttentionLabel).toContain('Quality Leader');
    expect(selected?.nextProofStep).toContain('Attach evidence');
    expect(selected?.quarterlyReviewCue).toContain('Missing value link');
    expect(selected?.briefingQueueItem).toMatchObject({
      primaryState: 'needsEvidence',
      stateLabel: 'Missing value link',
    });
    expect(selected?.briefingQueueItem?.reasons).toContain('Missing value link');
  });

  it('presents the selected initiative as an executive brief before contributor detail tabs', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openDetail(engineeringInitiative.id);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const brief = root.querySelector('.initiative-brief-panel') as HTMLElement;
    const actionStrip = root.querySelector('.detail-action-strip') as HTMLElement;
    const workbench = root.querySelector('[data-testid="initiative-workbench"]') as HTMLElement;
    const valueItemButton = root.querySelector('.brief-value-item') as HTMLElement;

    expect(root.textContent).toContain('Initiative Brief');
    expect(workbench.getAttribute('role')).toBe('dialog');
    expect(workbench.getAttribute('aria-modal')).toBe('true');
    expect(workbench.getAttribute('aria-labelledby')).toBe('initiative-workbench-title');
    expect(workbench.getAttribute('aria-describedby')).toBe('initiative-workbench-summary');
    expect(valueItemButton.getAttribute('aria-label')).toMatch(/Open (delivered|upcoming) Value Item/);
    expect(valueItemButton.getAttribute('aria-label')).toContain(engineeringInitiative.title);
    expect(valueItemButton.getAttribute('aria-label')).toContain('Engineering Response Cycle Time');
    expect(brief.textContent).toContain('Business outcome');
    expect(brief.textContent).toContain('Why it matters');
    expect(brief.textContent).toContain('Timeline dates');
    expect(brief.textContent).toContain('Recent Value Items');
    expect(brief.textContent).toContain('Upcoming Value Items');
    expect(brief.textContent).toContain('KPI / Metric influenced');
    expect(root.textContent).toContain('Leadership attention');
    expect(brief.textContent).toContain(
      'Production supervisors and manufacturing engineering owners',
    );
    expect(brief.textContent).toContain(engineeringValueItem.title);
    expect(brief.textContent).toContain(engineeringValueItem.outcomeStatement);
    expect(brief.textContent).toContain('Engineering Response Cycle Time');
    expect(brief.textContent).not.toContain('Evidence/readiness status');
    expect(actionStrip.textContent).toContain('Edit Initiative');
    expect(actionStrip.textContent).toContain('Add Value Item');
    expect(actionStrip.textContent).toContain('Link KPI / Metric');
    expect(actionStrip.textContent).toContain('Close');

    state.setWorkbenchTab('valueItems');
    fixture.detectChanges();
    expect(root.querySelector('#initiative-value-items')?.textContent).toContain(
      'Attached Incremental Value Items',
    );
    expect(root.querySelector('#initiative-value-items')?.textContent).toContain('Upcoming');

    state.setWorkbenchTab('evidence');
    fixture.detectChanges();
    expect(root.querySelector('#initiative-value-gaps')?.textContent).toContain(
      'Value coverage gaps',
    );
    expect(root.querySelector('#initiative-evidence-readiness')?.textContent).toContain(
      'Briefing support status',
    );
    expect(root.querySelector('#initiative-next-action')?.textContent).toContain(
      'Suggested next contributor action',
    );
    expect(root.querySelector('#initiative-evidence-readiness')?.textContent).toContain(
      'Add briefing support note',
    );
  });

  it('lets keyboard users close the Initiative Brief drawer with Escape', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openDetail(engineeringInitiative.id);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const workbench = root.querySelector('[data-testid="initiative-workbench"]') as HTMLElement;

    workbench.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(state.selectedInitiativeView()).toBeNull();
    expect(root.querySelector('[data-testid="initiative-workbench"]')).toBeFalsy();
  });

  it('makes Initiative Brief empty states actionable without exposing admin mechanics', () => {
    const missingBriefInitiative: Initiative = {
      ...unrelatedInitiative,
      id: 'initiative-missing-brief-story',
      title: 'Cabin brief story needs value language',
      description: '',
      beneficiarySummary: '',
      valueItemCount: 0,
    };
    api.initiatives.mockReturnValue(of([missingBriefInitiative]));
    api.valueItems.mockReturnValue(of([]));

    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    state.openDetail(missingBriefInitiative.id);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const brief = root.querySelector('.initiative-brief-panel') as HTMLElement;
    const briefText = brief.textContent ?? '';

    expect(briefText).toContain('Business value statement needed before briefing.');
    expect(briefText).toContain('Add one concise business outcome');
    expect(briefText).toContain('Add business value statement');
    expect(briefText).toContain('KPI / Metric link pending');
    expect(briefText).toContain('Link one source-owned KPI / Metric');
    expect(briefText).toContain('No recent Value Items yet');
    expect(briefText).toContain('Leaders can see the workstream');
    expect(briefText).toContain('No upcoming Value Items yet');
    expect(briefText).toContain('what value is coming next');
    expect(brief.querySelectorAll('.brief-empty-state')).toHaveLength(2);
    expect(briefText).not.toMatch(/repair queue|contribution claim|evidence signal/i);
  });

  it('defaults the initiative workbench to an executive overview before dense tabs', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openDetail(engineeringInitiative.id);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const tabList = root.querySelector('.tab-nav') as HTMLElement;
    const overviewButton = Array.from(root.querySelectorAll('.tab-nav button')).find(
      (button) => button.textContent?.trim() === 'Overview',
    ) as HTMLButtonElement | undefined;
    const valueItemsButton = Array.from(root.querySelectorAll('.tab-nav button')).find(
      (button) => button.textContent?.trim() === 'Value items',
    ) as HTMLButtonElement | undefined;
    const tabText = tabList.textContent ?? '';
    const valueItemsSection = root.querySelector('#initiative-value-items') as HTMLElement;
    const evidenceSection = root.querySelector('#initiative-evidence-readiness') as HTMLElement;
    const editSection = root.querySelector('#initiative-edit-details') as HTMLElement;

    expect(state.activeWorkbenchTab()).toBe('overview');
    expect(tabList.getAttribute('role')).toBe('tablist');
    expect(tabList.getAttribute('aria-label')).toBe('Initiative advanced detail tabs');
    expect(tabText).toContain('Value items');
    expect(tabText).toContain('Briefing support');
    expect(tabText).toContain('Edit details');
    expect(tabText).not.toContain('Source proof & validation');
    expect(tabText).not.toContain('Contributor detail');
    expect(overviewButton?.getAttribute('role')).toBe('tab');
    expect(overviewButton?.getAttribute('aria-selected')).toBe('true');
    expect(overviewButton?.getAttribute('aria-controls')).toBe('initiative-executive-brief');
    expect(valueItemsButton?.getAttribute('tabindex')).toBe('-1');
    expect(root.querySelector('#initiative-executive-brief')?.getAttribute('role')).toBe(
      'tabpanel',
    );
    expect(overviewButton?.classList.contains('active')).toBe(true);
    const brief = root.querySelector('.initiative-brief-panel') as HTMLElement;
    expect(brief.textContent).toContain('Business outcome');
    expect(brief.textContent).toContain('Why it matters');
    expect(brief.textContent).toContain('Timeline dates');
    expect(brief.textContent).toContain('Recent Value Items');
    expect(brief.textContent).toContain('Upcoming Value Items');
    expect(brief.textContent).toContain('KPI / Metric influenced');
    expect(root.textContent).toContain('Leadership attention');
    expect(brief.textContent).toContain(engineeringValueItem.title);
    expect((root.querySelector('.workbench-value-scan') as HTMLElement).hidden).toBe(true);
    expect((root.querySelector('.workbench-layout') as HTMLElement).hidden).toBe(true);
    expect(valueItemsSection.hidden).toBe(true);
    expect(evidenceSection.hidden).toBe(true);
    expect(editSection.hidden).toBe(true);

    state.setWorkbenchTab('valueItems');
    fixture.detectChanges();
    expect((root.querySelector('.workbench-layout') as HTMLElement).hidden).toBe(false);
    expect(valueItemsSection.hidden).toBe(false);
    expect(valueItemsButton?.getAttribute('aria-selected')).toBe('true');

    state.setWorkbenchTab('editDetails');
    fixture.detectChanges();
    expect(editSection.hidden).toBe(false);
    expect(valueItemsSection.hidden).toBe(true);
  });

  it('keeps compact quality and rework context behind the evidence detail tab', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;
    const root = fixture.nativeElement as HTMLElement;

    state.openDetail(evidenceGapInitiative.id);
    fixture.detectChanges();

    expect(root.querySelector('.initiative-brief-panel')?.textContent).not.toContain(
      'Quality / rework signal',
    );
    expect((root.querySelector('.quality-rework-overview-section') as HTMLElement).hidden).toBe(
      true,
    );

    state.setWorkbenchTab('evidence');
    fixture.detectChanges();

    const card = root.querySelector('.quality-rework-overview-card') as HTMLElement | null;
    const cardText = card?.textContent ?? '';
    const chips = card?.querySelectorAll('.quality-rework-chip') ?? [];

    expect(card).toBeTruthy();
    expect((root.querySelector('.quality-rework-overview-section') as HTMLElement).hidden).toBe(
      false,
    );
    expect(cardText).toContain('Quality / rework signal');
    expect(cardText).toContain('Supports');
    expect(cardText).toContain('Proof support');
    expect(cardText).toContain('Next proof step');
    expect(cardText).toContain('1 proof point');
    expect(chips.length).toBeGreaterThan(0);
    expect(chips.length).toBeLessThanOrEqual(3);
    expect(cardText).not.toMatch(
      /increased FPY|improved FPY|reduced scrap|saved \$|directly improved KPI|ROI/i,
    );
    state.openDetail(unrelatedInitiative.id);
    fixture.detectChanges();
    expect(root.querySelector('.quality-rework-overview-card')).toBeFalsy();
  });

  it('moves initiative workbench tabs with keyboard navigation', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openDetail(engineeringInitiative.id);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const overviewButton = root.querySelector('#initiative-workbench-tab-overview') as HTMLElement;
    overviewButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();

    expect(state.activeWorkbenchTab()).toBe('valueItems');
    expect(
      root.querySelector('#initiative-workbench-tab-valueItems')?.getAttribute('aria-selected'),
    ).toBe('true');

    root
      .querySelector('#initiative-workbench-tab-valueItems')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    fixture.detectChanges();

    expect(state.activeWorkbenchTab()).toBe('editDetails');
    expect(
      root.querySelector('#initiative-workbench-tab-editDetails')?.getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('separates persisted governance records from generated readiness guidance', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openDetail(evidenceGapInitiative.id);
    fixture.detectChanges();
    const selected = state.selectedInitiativeView();

    expect(api.repairActions).toHaveBeenCalledWith({ includeResolved: 'true' });
    expect(selected?.governanceRecordCount).toBe(1);
    expect(selected?.governanceContext.persistedRecords[0]).toMatchObject({
      id: persistedGovernanceRecord.id,
      sourceLabel: 'Saved support record',
      title: persistedGovernanceRecord.title,
      issueLabel: 'Source proof gap',
      reviewOwnerLabel: 'Review owner: Quality evidence owner',
      resolutionPosture: 'Review owner recorded',
    });
    expect(selected?.governanceContext.generatedGuidance).toMatchObject({
      sourceLabel: 'Generated readiness guidance',
      title: 'Source proof needs review',
      issueLabel: 'Source proof gap',
    });

    const root = fixture.nativeElement as HTMLElement;
    const briefText = root.querySelector('.initiative-brief-panel')?.textContent ?? '';
    const hiddenGovernancePanel = root.querySelector('.governance-context-panel') as HTMLElement;

    expect(briefText).toContain('Business outcome');
    expect(briefText).not.toContain('Proof follow-up');
    expect(hiddenGovernancePanel.hidden).toBe(true);

    state.setWorkbenchTab('evidence');
    fixture.detectChanges();

    const governancePanel = root.querySelector('.governance-context-panel') as HTMLElement;
    const text = governancePanel.textContent ?? '';
    expect(governancePanel.hidden).toBe(false);
    expect(text).toContain('Proof follow-up');
    expect(text).toContain('Saved proof follow-up');
    expect(text).toContain('Suggested proof follow-up');
    expect(text).toContain('Review before briefing');
    expect(text).toContain('Open proof guidance');
    expect(text).not.toMatch(/\btask\b|\bticket\b|\bworkflow lane\b/i);
    expect(text).not.toMatch(
      /\bKPI\s*\/\s*outcome\b|\bproject status\b|\bOpen details\b|Persisted governance record|No saved record created/i,
    );
  });

  it('opens Review Pack with current catalog lens and selected initiative context', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.materialReadinessOnly.set(true);
    state.openDetail(parentInitiativeBase.id);
    fixture.detectChanges();

    const links = linkMap(fixture.nativeElement as HTMLElement);
    const href = links.get('Open Review Pack') ?? '';

    expect(api.savedViews).toHaveBeenCalledTimes(1);
    expect(href).toContain('/review-pack/saved-view-dense-lt-portfolio?');
    expect(href).toContain('reviewSource=initiative-catalog');
    expect(href).toContain('catalogLens=materialReadiness');
    expect(href).toContain('materialReadiness=1');
    expect(href).toContain(`programIds=${program.id}`);
    expect(href).toContain(`initiativeIds=${parentInitiativeBase.id}`);
  });

  it('opens Add Proof Point with the selected initiative context and restores detail after save', () => {
    const state = createCatalog();

    state.openDetail(evidenceGapInitiative.id);
    state.openValueDrawer(evidenceGapInitiative.id);

    expect(state.valueDrawerOpen()).toBe(true);
    expect(state.selectedValueInitiativeId()).toBe(evidenceGapInitiative.id);
    expect(state.valueDrawerPrograms().map((candidate) => candidate.id)).toEqual(['program-cabin']);
    expect(state.valueDrawerInitiatives().map((candidate) => candidate.id)).toEqual([
      unrelatedInitiative.id,
      evidenceGapInitiative.id,
    ]);
    expect(state.valueDrawerContextLabel()).toBe('Initiative Catalog');
    expect(state.valueDrawerContextHelperText()).toContain(evidenceGapInitiative.title);
    expect(state.valueDrawerContextHelperText()).toContain('Cabin Experience Refresh');
    expect(state.valueDrawerOutcomeContext()).toMatchObject({
      programId: 'program-cabin',
      initiativeId: evidenceGapInitiative.id,
      programName: 'Cabin Experience Refresh',
      programBusinessAreaName: 'Cabin',
      initiativeTitle: evidenceGapInitiative.title,
      initiativeDescription: evidenceGapInitiative.description,
      valueCategoryId: qualityCategory.id,
      valueCategoryName: qualityCategory.categoryName,
      valueSubTypeId: mrbSubType.id,
      valueSubTypeName: mrbSubType.subtypeName,
      operatingDomain: 'Quality / MRB',
    });

    state.handleValueSaved();

    expect(api.valueItems).toHaveBeenCalledTimes(2);
    expect(state.valueDrawerOpen()).toBe(false);
    expect(state.selectedInitiativeView()?.initiative.id).toBe(evidenceGapInitiative.id);
  });

  it('passes scoped catalog context into the shared value drawer from the tile action', () => {
    const fixture = createCatalogFixture();
    const state = fixture.componentInstance as unknown as InitiativeCatalogState;

    state.openValueDrawer(evidenceGapInitiative.id);
    fixture.detectChanges();

    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent;
    const drawerText = fixture.debugElement.query(By.css('ivt-value-entry-drawer')).nativeElement
      .textContent as string;

    expect(drawer.programs.map((candidate) => candidate.id)).toEqual(['program-cabin']);
    expect(drawer.initiatives.map((candidate) => candidate.id)).toEqual([
      unrelatedInitiative.id,
      evidenceGapInitiative.id,
    ]);
    expect(drawer.contextLabel).toBe('Initiative Catalog');
    expect(drawer.contextHelperText).toContain('Opened from the initiative tile');
    expect(drawerText).toContain('Opened from Initiative Catalog');
    expect(drawerText).toContain(
      'Save keeps this Program > Initiative > Value Item path intact; add the source-owned KPI / Metric now or resolve it in Briefing Readiness.',
    );
    expect(drawerText).toContain('Cabin Experience Refresh');
    expect(drawerText).toContain(evidenceGapInitiative.title);
  });

  it('covers Initiative Catalog workbench add proof point prefill, save, and refresh', async () => {
    vi.useFakeTimers();
    try {
      const createdValueItem: IncrementalValueItem = {
        ...existingValueItem,
        id: 'value-mrb-disposition-wait-reduced',
        initiativeId: evidenceGapInitiative.id,
        title: 'Reduced wait for MRB disposition decisions',
        outcomeStatement:
          'Quality and production teams resolve MRB aging decisions sooner before build recovery windows close.',
        technicalInputSummary: 'Added MRB disposition owner follow-up and aging visibility.',
        valueCategoryId: qualityCategory.id,
        valueSubTypeId: mrbSubType.id,
        valueCategory: qualityCategory,
        valueSubType: mrbSubType,
        kpiIds: [shortageWarningKpi.id],
        linkedKPIs: [shortageWarningKpi],
        initiative: evidenceGapInitiative,
        startDate: '2026-07-20',
      };
      const initialValueItems = [existingValueItem, evidenceGapValueItem, engineeringValueItem];
      let created = false;
      api.valueItems.mockImplementation(() =>
        of(created ? [...initialValueItems, createdValueItem] : initialValueItems),
      );
      api.createValueItem.mockImplementation((payload: CreateValueItemRequest) => {
        created = true;
        return of({ ...createdValueItem, ...payload } as IncrementalValueItem);
      });

      const fixture = createCatalogFixture();
      const state = fixture.componentInstance as unknown as InitiativeCatalogState;
      state.openDetail(evidenceGapInitiative.id);
      fixture.detectChanges();

      state.openValueDrawer(evidenceGapInitiative.id);
      fixture.detectChanges();

      const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
        .componentInstance as ValueEntryDrawerComponent & {
        model: {
          initiativeId: string;
          title: string;
          outcomeStatement: string;
          valueCategoryId: string;
          valueSubTypeId: string;
          kpiIds: string[];
          startDate: string;
        };
        save(): void;
      };

      expect(drawer.contextLabel).toBe('Initiative Catalog');
      expect(drawer.model.initiativeId).toBe(evidenceGapInitiative.id);
      expect(drawer.programs.map((candidate) => candidate.id)).toEqual(['program-cabin']);
      expect(drawer.initiatives.map((candidate) => candidate.id)).toEqual([
        unrelatedInitiative.id,
        evidenceGapInitiative.id,
      ]);

      drawer.model.title = createdValueItem.title;
      drawer.model.outcomeStatement = createdValueItem.outcomeStatement;
      drawer.model.valueCategoryId = qualityCategory.id;
      drawer.model.valueSubTypeId = mrbSubType.id;
      drawer.model.kpiIds = [shortageWarningKpi.id];
      drawer.model.startDate = createdValueItem.startDate;
      drawer.save();

      expect(api.createValueItem).toHaveBeenCalledWith(
        expect.objectContaining({
          initiativeId: evidenceGapInitiative.id,
          title: createdValueItem.title,
          outcomeStatement: createdValueItem.outcomeStatement,
          valueCategoryId: qualityCategory.id,
          valueSubTypeId: mrbSubType.id,
          kpiIds: [shortageWarningKpi.id],
        }),
      );

      vi.advanceTimersByTime(1200);
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.valueItems).toHaveBeenCalledTimes(2);
      expect(state.selectedInitiativeView()?.initiative.id).toBe(evidenceGapInitiative.id);
      expect(state.selectedInitiativeView()?.valueItems.map((item) => item.id)).toContain(
        createdValueItem.id,
      );
      expect(String(fixture.nativeElement.textContent)).toContain(createdValueItem.title);
    } finally {
      vi.useRealTimers();
    }
  });

  it('builds Timeline context with current program, initiative, and strongest proof points', () => {
    const state = createCatalog();

    state.openDetail(evidenceGapInitiative.id);
    const selected = state.selectedInitiativeView();

    expect(selected).toBeTruthy();
    expect(state.timelineContextParams(selected!)).toEqual({
      programIds: evidenceGapInitiative.programId,
      preset: 'value_focus',
      initiativeIds: evidenceGapInitiative.id,
      valueItemIds: evidenceGapValueItem.id,
    });
  });

  it('round-trips catalog URL state for selected detail and review filters', () => {
    const state = parseInitiativeCatalogRouteState(
      convertToParamMap({
        initiativeId: evidenceGapInitiative.id,
        search: 'MRB evidence',
        group: 'readiness',
        sort: 'attentionPriority',
        programIds: 'program-cabin',
        readiness: 'needsEvidence',
        noValueItems: '1',
        weakValueStory: '1',
        evidenceNeeded: '1',
        forecastOnly: '1',
        actualValueRecorded: '1',
        releaseReadiness: 'yes',
        materialReadiness: 'yes',
        engineeringReadiness: 'yes',
        qualityRework: 'yes',
        sponsorAttention: 'true',
        highImpactLowReadiness: 'yes',
        dueThisQuarter: 'true',
        advanced: 'yes',
      }),
    );

    expect(state).toMatchObject({
      initiativeId: evidenceGapInitiative.id,
      search: 'MRB evidence',
      groupBy: 'readiness',
      sortBy: 'attentionPriority',
      programIds: ['program-cabin'],
      readiness: 'needsEvidence',
      noValueItemsOnly: true,
      weakValueStoryOnly: true,
      evidenceNeededOnly: true,
      forecastOnly: true,
      actualValueRecordedOnly: true,
      releaseReadinessOnly: true,
      materialReadinessOnly: true,
      engineeringReadinessOnly: true,
      qualityReworkOnly: true,
      needsAttentionOnly: true,
      highImpactLowReadinessOnly: true,
      dueThisQuarterOnly: true,
      advanced: true,
    });
    expect(serializeInitiativeCatalogRouteState(state)).toMatchObject({
      initiativeId: evidenceGapInitiative.id,
      search: 'MRB evidence',
      group: 'readiness',
      sort: 'attentionPriority',
      programIds: 'program-cabin',
      readiness: 'needsEvidence',
      noValueItems: '1',
      weakValueStory: '1',
      evidenceNeeded: '1',
      forecastOnly: '1',
      actualValueRecorded: '1',
      releaseReadiness: '1',
      materialReadiness: '1',
      engineeringReadiness: '1',
      qualityRework: '1',
      sponsorAttention: '1',
      highImpactLowReadiness: '1',
      dueThisQuarter: '1',
      advanced: '1',
    });
  });
});

function linkMap(host: HTMLElement) {
  return new Map(
    Array.from(host.querySelectorAll<HTMLAnchorElement>('a')).map((link) => [
      (link.textContent ?? '').trim(),
      link.getAttribute('href') ?? '',
    ]),
  );
}
