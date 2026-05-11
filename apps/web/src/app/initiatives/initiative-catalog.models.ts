import type {
  BusinessArea,
  CreateInitiativeRequest,
  CreateProgramRequest,
  IncrementalValueItem,
  Initiative,
  Program,
} from '@value-trak/types';
import type { AircraftReleaseReadinessRollup } from '../core/aircraft-release-readiness';
import type { ExecutiveBriefingQueueItem } from '../core/executive-briefing-queue';
import type { FinanceConfidenceSummary } from '../core/finance-confidence';
import type { ManufacturingEngineeringReadinessRollup } from '../core/manufacturing-engineering-readiness';
import type { ProgramHealth } from '../core/program-health';
import type { QualityReworkReadinessRollup } from '../core/quality-rework-readiness';
import type { SupplyChainMaterialReadinessRollup } from '../core/supply-chain-material-readiness';
import type { InitiativeGovernanceContext } from './initiative-governance-records';
import type { ExecutiveInitiativeCardVm } from '../core/executive-briefing-view-model';

export type ProgramTile = Program & {
  valueItemCount: number;
  averageImpactScore: number;
};

export type InitiativeGroupMode =
  | 'program'
  | 'businessArea'
  | 'kpi'
  | 'valueType'
  | 'status'
  | 'quarter'
  | 'impact'
  | 'readiness';

export type InitiativeWorkbenchTab = 'overview' | 'valueItems' | 'evidence' | 'editDetails';

export type InitiativeSort =
  | 'highestImpact'
  | 'lowestImpact'
  | 'mostValueItems'
  | 'fewestValueItems'
  | 'earliestStart'
  | 'latestStart'
  | 'endingSoon'
  | 'readinessPriority'
  | 'attentionPriority'
  | 'programOrder'
  | 'businessAreaOrder'
  | 'statusOrder';

export type ValueCountFilter = 'all' | 'none' | 'has' | 'oneTwo' | 'threePlus';
export type TimingFilter = 'all' | 'current' | 'upcoming' | 'endingSoon' | 'past' | 'noTiming';
export type ImpactBandKey = 'all' | 'low' | 'emerging' | 'solid' | 'high' | 'needle';
export type ManufacturingDomainKey =
  | 'materialReadiness'
  | 'productionCompletion'
  | 'qualityMrb'
  | 'engineeringRelease'
  | 'serviceReadiness'
  | 'machineReliability'
  | 'financeInventory';
export type ManufacturingDomainFilter = 'all' | ManufacturingDomainKey;
export type InitiativeReadinessState =
  | 'readyToBrief'
  | 'forecast'
  | 'needsValidation'
  | 'needsEvidence'
  | 'noValueStory'
  | 'atRisk';
export type ReadinessFilter = 'all' | InitiativeReadinessState;
export type ViewDensity = 'comfortable' | 'compact';
export type ValueCoverageState = 'none' | 'low' | 'covered';
export type ExecutiveInitiativeStatusLabel =
  | 'On track'
  | 'Watch'
  | 'Needs decision'
  | 'Delivered';
export type ExecutiveInitiativeStatusTone = 'onTrack' | 'watch' | 'decision' | 'complete';

export type CatalogChip = {
  id: string;
  label: string;
  count?: number;
};

export const MANUFACTURING_DOMAIN_DEFINITIONS: Array<{
  id: ManufacturingDomainKey;
  label: string;
  terms: string[];
}> = [
  {
    id: 'materialReadiness',
    label: 'Material readiness',
    terms: [
      'material',
      'shortage',
      'supplier',
      'supply',
      'inventory',
      'parts',
      'kit',
      'erp',
      'mrp',
      'supplier portal',
    ],
  },
  {
    id: 'productionCompletion',
    label: 'Production completion',
    terms: [
      'production',
      'completion',
      'final assembly',
      'assembly',
      'work release',
      'release',
      'mes',
      'wip',
      'line',
      'station',
      'schedule adherence',
    ],
  },
  {
    id: 'qualityMrb',
    label: 'Quality / MRB',
    terms: [
      'quality',
      'inspection',
      'mrb',
      'nonconformance',
      'ncr',
      'disposition',
      'fpy',
      'first pass yield',
      'qms',
      'rework',
    ],
  },
  {
    id: 'engineeringRelease',
    label: 'Engineering release',
    terms: [
      'engineering',
      'plm',
      'configuration',
      'bfe',
      'routing',
      'instruction',
      'digital thread',
      'release gate',
    ],
  },
  {
    id: 'serviceReadiness',
    label: 'Service / AOG',
    terms: ['aog', 'service', 'mro', 'field', 'repair', 'customer support', 'support desk'],
  },
  {
    id: 'machineReliability',
    label: 'Machine reliability',
    terms: ['machine', 'oee', 'downtime', 'telemetry', 'cmms', 'maintenance', 'asset', 'tool'],
  },
  {
    id: 'financeInventory',
    label: 'Finance / inventory',
    terms: [
      'finance',
      'working capital',
      'capital release',
      'inventory exposure',
      'spares',
      'carrying cost',
      'forecast',
    ],
  },
];

export type PortfolioRollupCard = {
  label: string;
  value: string;
  help: string;
  positive?: boolean;
  attention?: boolean;
  score?: boolean;
};

export type InitiativeReadiness = {
  state: InitiativeReadinessState;
  label: string;
  summary: string;
};

export type InitiativeCatalogView = {
  initiative: Initiative;
  program?: ProgramTile;
  area?: BusinessArea;
  parent?: Initiative;
  childInitiatives: Initiative[];
  valueItems: IncrementalValueItem[];
  outcomeLinks: CatalogChip[];
  indicatorLinks: CatalogChip[];
  kpiLinks: CatalogChip[];
  valueTypes: CatalogChip[];
  manufacturingDomains: CatalogChip[];
  allOutcomeChips: CatalogChip[];
  visibleOutcomeChips: CatalogChip[];
  outcomeOverflow: number;
  visibleValueTypes: CatalogChip[];
  valueTypeOverflow: number;
  visibleManufacturingDomains: CatalogChip[];
  manufacturingDomainOverflow: number;
  primaryManufacturingDomain: string;
  quarterKeys: string[];
  quarterRange: string;
  timingKey: TimingFilter;
  timingLabel: string;
  impactBand: Exclude<ImpactBandKey, 'all'>;
  impactBandLabel: string;
  impactScoreColor: string;
  impactScoreBar: string;
  averageImpactScore: number;
  valueItemCount: number;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  primaryMetricLabel: string;
  executiveCard: ExecutiveInitiativeCardVm;
  executiveOutcomeSentence: string;
  executiveStatusLabel: ExecutiveInitiativeStatusLabel;
  executiveStatusTone: ExecutiveInitiativeStatusTone;
  readiness: InitiativeReadiness;
  readinessClass: string;
  businessValueHeadline: string;
  businessConsequence: string;
  valuePlanSummary: string;
  evidenceSummary: string;
  sourceSystemSummary: string;
  valueCoverageState: ValueCoverageState;
  valueCoverageLabel: string;
  releaseReadiness: AircraftReleaseReadinessRollup;
  materialReadiness: SupplyChainMaterialReadinessRollup;
  engineeringReadiness: ManufacturingEngineeringReadinessRollup;
  qualityReworkReadiness: QualityReworkReadinessRollup;
  financeConfidence: FinanceConfidenceSummary;
  governanceContext: InitiativeGovernanceContext;
  governanceRecordCount: number;
  dueThisQuarter: boolean;
  highImpactLowReadiness: boolean;
  evidenceNeeded: boolean;
  sponsorAttentionNeeded: boolean;
  reviewOwnerLabel: string;
  sponsorAttentionLabel: string;
  attentionReasons: string[];
  visibleAttentionReasons: string[];
  attentionOverflow: number;
  needsAttention: boolean;
  supportedOutcomeLabel: string;
  nextBestActionLabel: string;
  nextProofStep: string;
  valueGapActionLabel: string;
  valueGapHeadline: string;
  valueGapCopy: string;
  quarterlyReviewCue: string;
  businessOutcomeSummary: string;
};

export type InitiativeCatalogEnrichmentKey =
  | 'supportedOutcomeLabel'
  | 'nextBestActionLabel'
  | 'nextProofStep'
  | 'valueGapActionLabel'
  | 'valueGapHeadline'
  | 'valueGapCopy'
  | 'quarterlyReviewCue'
  | 'businessOutcomeSummary'
  | 'governanceContext'
  | 'governanceRecordCount';

export type InitiativeCatalogBaseView = Omit<InitiativeCatalogView, InitiativeCatalogEnrichmentKey>;

export type InitiativeRelationship = {
  initiative: Initiative;
  program?: ProgramTile;
  reason: string;
};

export type InitiativeDetailView = InitiativeCatalogView & {
  relatedInitiatives: InitiativeRelationship[];
  briefingQueueItem?: ExecutiveBriefingQueueItem;
};

export type InitiativeGroup = {
  key: string;
  label: string;
  subline: string;
  order: number;
  items: InitiativeCatalogView[];
  valueItemCount: number;
  averageImpactScore: number;
  readyCount: number;
  needsProofCount: number;
  needsEvidenceOrAttentionCount: number;
  dueThisQuarterCount: number;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  needsDecisionCount: number;
  attentionCount: number;
  executiveStory: string;
  health: ProgramHealth;
};

export type InitiativeGroupShell = Omit<
  InitiativeGroup,
  | 'items'
  | 'valueItemCount'
  | 'averageImpactScore'
  | 'readyCount'
  | 'needsProofCount'
  | 'needsEvidenceOrAttentionCount'
  | 'dueThisQuarterCount'
  | 'recentValueItemCount'
  | 'upcomingValueItemCount'
  | 'needsDecisionCount'
  | 'attentionCount'
  | 'executiveStory'
  | 'health'
>;

export type InitiativeGroupDraft = InitiativeGroupShell & {
  items: InitiativeCatalogView[];
};

export type ValueItemDisplay = {
  timing: string;
  status: string;
  typeLabel: string;
  evidenceCue: string;
  outcomeCue: string;
  readinessCue: string;
  nextAction: string;
  claimCues: string[];
  reviewCues: string[];
  financeConfidence: FinanceConfidenceSummary;
  scoreColor: string;
};

export type InitiativeFormErrors = Partial<
  Record<keyof CreateInitiativeRequest | 'dateRange', string>
>;

export type ProgramFormErrors = Partial<Record<keyof CreateProgramRequest | 'dateRange', string>>;
