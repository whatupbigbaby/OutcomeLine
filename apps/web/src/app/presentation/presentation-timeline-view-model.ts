import {
  classifyValueTiming,
  formatNeedleMoverScore,
  NEEDLE_MOVER_HIGH_THRESHOLD,
  resolveStoryWindow,
  type BusinessArea,
  type DashboardSummary,
  type IncrementalValueItem,
  type Initiative,
  type Program,
  type StoryWindowDefinition,
  type TimelineMarker,
  type TimelineResponse,
  type UserSummary,
  type TimelineView,
  type ValueCategory,
  type ValueStoryFilters,
} from '@value-trak/types';
import {
  deriveQualityReworkReadiness,
  type QualityReworkSignal,
} from '../core/quality-rework-readiness';
import {
  buildTimelineDensityLayout,
  type TimelineDensityMode,
  type TimelineDensityNode,
} from '../core/timeline-density';
import {
  buildScopeChips,
  defaultTimelineWindow,
  programIdArray,
  presentationTimelineModeLabel,
  serializeValueStoryViewState,
  type PresentationTimelineMode,
} from '../core/value-story-view-state';
import {
  deriveMarkerDecision,
  type TimelineLeadershipAction,
  type TimelineMarkerDecision,
} from '../timeline/timeline-decision-instrument';
import {
  layoutPresentationCards,
  type PresentationCardLayoutItem,
} from './presentation-card-layout';
import { getPresentationBusinessValue, getPresentationValueTitle } from './presentation-copy';
import {
  resolvePresentationTimelineBudget,
  type PresentationTimelineBudget,
} from './presentation-timeline-budget';
import {
  scorePresentationValueItem,
  selectPresentationValueItems,
  type PresentationValuePriorityOptions,
} from './presentation-value-prioritization';

type QueryReader = {
  get(name: string): string | null;
};

type MarkerState = 'validated' | 'forecast' | 'at-risk' | 'evidence-needed';
type BriefingTone = 'positive' | 'neutral' | 'warning' | 'critical';

type PresentationModeProfile = {
  mode: PresentationTimelineMode;
  label: string;
  narrativeLead: string;
  defaultView: TimelineView;
  tickMonths: number;
  maxMarkersPerLane: number;
  recentWindowDays: number;
  upcomingWindowDays: number;
};

type PresentationTimelineLaneCandidate = PresentationTimelineInitiativeRow & {
  programScore: number;
  initiativeOrder: number;
  selectedMarkers: TimelineMarker[];
  allMarkers: TimelineMarker[];
  allValueCards: PresentationTimelineValueCard[];
};

export type PresentationTimelinePreset =
  | 'manufacturing'
  | 'supply-chain'
  | 'engineering'
  | 'customer-support'
  | 'all-programs';

export type PresentationTimelinePresetOption = {
  id: PresentationTimelinePreset;
  label: string;
  description: string;
};

export type PresentationTimelineControlOption<T extends string> = {
  id: T;
  label: string;
  description: string;
};

export type PresentationTimelinePresetMatch = {
  preset: PresentationTimelinePreset;
  programId: string;
  programName: string;
  score: number;
  included: boolean;
  matchedTerms: string[];
};

export type PresentationTimelinePresetScope = {
  timeline: TimelineResponse;
  matches: PresentationTimelinePresetMatch[];
  fallbackToAllPrograms: boolean;
};

export type PresentationTimelineValueStatus =
  | 'delivered'
  | 'upcoming'
  | 'atRisk'
  | 'needsValidation';

export type PresentationTimelineValueFocus =
  | 'recent-delivered'
  | 'near-term-upcoming'
  | 'sponsor-attention'
  | 'ready-to-brief'
  | 'needs-validation';

export type PresentationTimelineSelectionRole = PresentationTimelineValueFocus;

export type PresentationTimelineDensity = 'executive-concise' | 'standard' | 'detail';

export type PresentationTimelineConfiguration = {
  selectedPortfolioPreset: PresentationTimelinePreset;
  selectedDateHorizon: PresentationTimelineMode;
  selectedValueFocus: PresentationTimelineValueFocus[];
  maxInitiativeRows: number;
  maxValueCardsPerInitiative: number;
  density: PresentationTimelineDensity;
};

export type PresentationTimelineFilterState = {
  selectedPortfolioPreset: PresentationTimelinePreset;
  selectedPortfolioPresetLabel: string;
  presetOptions: readonly PresentationTimelinePresetOption[];
  presetMatches: PresentationTimelinePresetMatch[];
  selectedDateHorizon: PresentationTimelineMode;
  selectedDateHorizonLabel: string;
  selectedValueFocus: PresentationTimelineValueFocus[];
  selectedValueFocusLabels: string[];
  recentLookbackDays: number;
  nearTermLookaheadDays: number;
  selectionWindow: {
    recentStartDate: string;
    recentEndDate: string;
    upcomingStartDate: string;
    upcomingEndDate: string;
  };
  density: PresentationTimelineDensity;
  densityLabel: string;
  maxInitiativeRows: number;
  maxValueCardsPerInitiative: number;
  budget: PresentationTimelineBudget;
  filters: ValueStoryFilters;
  scopeChips: string[];
  regenerateDefaults: ValueStoryFilters;
};

export type PresentationTimelineSlideTick = {
  key: string;
  label: string;
  left: number;
  major: boolean;
};

export type PresentationTimelineCallout = {
  id: string;
  label: string;
  title: string;
  detail: string;
  count: number;
  countLabel: string;
  readinessLabel: string;
  tone: BriefingTone;
  state: MarkerState | 'neutral';
};

export type PresentationTimelineFocusChip = {
  label: string;
  tone: MarkerState | 'positive';
};

export type PresentationTimelineStatusLabel = {
  id: string;
  label: string;
  tone: MarkerState | 'positive' | 'neutral' | 'score';
};

export type PresentationTimelineLegendItem = {
  id: string;
  label: string;
  icon: 'duration' | 'state' | 'cluster' | 'score';
  state?: MarkerState;
  text?: string;
};

export type PresentationTimelineEmptyState = {
  kind:
    | 'no-programs'
    | 'no-program-value-items'
    | 'no-selected-value-items'
    | 'no-visible-value-items';
  title: string;
  detail: string;
  action: string;
};

export type PresentationTimelineValueCard = {
  id: string;
  title: string;
  shortDescription: string;
  businessValue: string;
  valueScore: number;
  valueScoreLabel: string;
  status: PresentationTimelineValueStatus;
  statusLabel: string;
  sourceProofCaveatLabel?: string;
  visualState: MarkerState;
  date: string;
  initiativeId: string;
  initiativeName: string;
  programId: string;
  programName: string;
  categoryTags: string[];
  kpiTags: string[];
  evidenceReadinessLabel: string;
  readinessStatusLabel: string;
  compactDisplayLabel: string;
  selectionRoles: PresentationTimelineSelectionRole[];
  primarySelectionRole: PresentationTimelineSelectionRole | 'none';
  decisionNeeded: string;
  leadershipAction: TimelineLeadershipAction;
  highImpact: boolean;
};

export type PresentationTimelineVisualNode =
  | {
      kind: 'card';
      id: string;
      valueCard: PresentationTimelineValueCard;
      anchorLeft: number;
      left: number;
      lane: number;
      cardTop: number;
      cardWidth: number;
      compact: boolean;
      connectorLeft: number;
      connectorWidth: number;
      connectorTop: number;
      anchorTop: number;
      layoutMode: 'regular' | 'compact';
      priority: number;
      showLabel: boolean;
      visualState: MarkerState;
      highImpact: boolean;
      title: string;
      tooltip: string;
    }
  | {
      kind: 'cluster';
      id: string;
      valueCards: PresentationTimelineValueCard[];
      representativeCard: PresentationTimelineValueCard;
      anchorLeft: number;
      left: number;
      lane: number;
      cardTop: number;
      cardWidth: number;
      compact: boolean;
      connectorLeft: number;
      connectorWidth: number;
      connectorTop: number;
      anchorTop: number;
      layoutMode: 'regular' | 'compact' | 'collapsed';
      priority: number;
      showLabel: boolean;
      visualState: MarkerState;
      title: string;
      tooltip: string;
      highImpactCount: number;
      recentCount: number;
      upcomingCount: number;
    };

export type PresentationTimelineLaneLayout = {
  nodes: PresentationTimelineVisualNode[];
  density: TimelineDensityMode;
  lanes: number;
  hasClusters: boolean;
  hasSuppressedLabels: boolean;
  visibleEventCount: number;
  clusteredEventCount: number;
};

export type PresentationTimelineInitiativeRow = {
  id: string;
  programId: string;
  programName: string;
  programDisplayName: string;
  initiativeId: string;
  initiativeName: string;
  initiativeDisplayName: string;
  businessOutcome: string;
  primaryMetricLabel: string;
  attentionSignal?: {
    label: string;
    tone: MarkerState | 'positive' | 'neutral';
  };
  summary: {
    deliveredCount: number;
    upcomingCount: number;
    attentionNeededCount: number;
  };
  initiativeStatus: TimelineResponse['programs'][number]['initiatives'][number]['status'];
  startDate: string;
  endDate?: string | null;
  valueCards: PresentationTimelineValueCard[];
  visibleValueCards: PresentationTimelineValueCard[];
  totalValueCardCount: number;
  hiddenValueCardCount: number;
  statusLabels: PresentationTimelineStatusLabel[];
  score: number;
  slideRowIndex: number;
  layout: PresentationTimelineLaneLayout;
};

export type PresentationTimelineProgramGroup = {
  programId: string;
  programName: string;
  programDisplayName: string;
  businessTheme: string;
  businessAreaId?: string;
  sponsorName?: string;
  ownerName?: string;
  rows: PresentationTimelineInitiativeRow[];
  valueCards: PresentationTimelineValueCard[];
  summary: {
    initiativeCount: number;
    valueItemCount: number;
    deliveredCount: number;
    upcomingCount: number;
    attentionNeededCount: number;
    averageValueScore: number;
    averageValueScoreLabel: string;
    healthLabel: string;
    healthTone: MarkerState | 'positive' | 'neutral';
  };
};

export type PresentationTimelineSummary = {
  programCount: number;
  initiativeCount: number;
  visibleInitiativeCount: number;
  valueItemCount: number;
  visibleValueItemCount: number;
  deliveredCount: number;
  upcomingCount: number;
  atRiskCount: number;
  needsValidationCount: number;
  evidenceReadyCount: number;
  sponsorAttentionCount: number;
  financeReviewValueCardCount: number;
  financeReviewFooterNote: string;
  sourceProofValueCardCount: number;
  sourceProofFooterNote: string;
  kpiMetricGapValueCardCount: number;
  kpiMetricGapFooterNote: string;
  hiddenInitiativeCount: number;
  hiddenValueItemCount: number;
  recentDeliveredValueSummary: string;
  nearTermUpcomingValueSummary: string;
  sponsorAttentionSummary: string;
  overallValueCounts: Array<{ id: string; label: string; count: number }>;
  readinessStatusLabels: Array<{ label: string; count: number }>;
  callouts: PresentationTimelineCallout[];
  focusChips: PresentationTimelineFocusChip[];
  overflowSummary: string;
  footerAdvisory: string;
  emptyState: PresentationTimelineEmptyState | null;
  overloaded: boolean;
  overloadRecommendation: string;
  hiddenSponsorAttentionCount: number;
  filteredSponsorAttentionCount: number;
};

export type PresentationTimelineExportMetadata = {
  generatedAt: string;
  generatedLabel: string;
  modeLabel: string;
  dateRangeLabel: string;
  slideTitle: string;
  briefingHeadline: string;
  businessNarrative: string;
  scopeSummary: string;
  trustFooter: string;
  slideTicks: PresentationTimelineSlideTick[];
  timeWindow: {
    startDate: string;
    endDate: string;
    view: TimelineView;
  };
  todayIso: string;
  todayLeft: number;
  todayInRange: boolean;
  legendItems: PresentationTimelineLegendItem[];
  concisePortfolioView: boolean;
  exportAspectRatio: '16:9-landscape';
  screenshotSafe: boolean;
};

export type PresentationTimelineViewModel = {
  selectedPortfolioPreset: PresentationTimelinePreset;
  selectedDateHorizon: PresentationTimelineMode;
  generatedAt: string;
  filterState: PresentationTimelineFilterState;
  programGroups: PresentationTimelineProgramGroup[];
  visibleProgramGroups: PresentationTimelineProgramGroup[];
  visibleInitiativeRows: PresentationTimelineInitiativeRow[];
  summary: PresentationTimelineSummary;
  exportMetadata: PresentationTimelineExportMetadata;
};

export type BuildPresentationTimelineViewModelInput = {
  timeline: TimelineResponse;
  dashboard?: DashboardSummary | null;
  filters: ValueStoryFilters;
  businessAreas?: BusinessArea[];
  programs?: Program[];
  categories?: ValueCategory[];
  selectedDateHorizon: PresentationTimelineMode;
  selectedPortfolioPreset?: PresentationTimelinePreset;
  selectedValueFocus?: PresentationTimelineValueFocus[];
  maxInitiativeRows?: number;
  maxValueCardsPerInitiative?: number;
  density?: PresentationTimelineDensity;
  generatedAt?: Date | string;
};

const MAX_PRESENTATION_LANES = 6;
const MIN_PRESENTATION_LANES = 3;
const MAX_CONFIGURABLE_PRESENTATION_LANES = 8;
const MIN_PRESENTATION_MARKERS_PER_LANE = 1;
const MAX_CONFIGURABLE_MARKERS_PER_LANE = 6;
const ALL_PROGRAMS_CONCISE_MAX_LANES = 6;
const ALL_PROGRAMS_CONCISE_MAX_CARDS_PER_LANE = 2;

const PRESENTATION_MODE_PROFILES: Record<PresentationTimelineMode, PresentationModeProfile> = {
  'near-term': {
    mode: 'near-term',
    label: 'Near-term execution',
    narrativeLead:
      'Near-term execution view contrasts delivered proof with the next value moments.',
    defaultView: 'half_year',
    tickMonths: 3,
    maxMarkersPerLane: 4,
    recentWindowDays: 125,
    upcomingWindowDays: 125,
  },
  annual: {
    mode: 'annual',
    label: 'Annual operating review',
    narrativeLead:
      'Annual operating review balances delivered proof, forecast value, and sponsor attention.',
    defaultView: 'year',
    tickMonths: 3,
    maxMarkersPerLane: 4,
    recentWindowDays: 120,
    upcomingWindowDays: 240,
  },
  strategic: {
    mode: 'strategic',
    label: 'Strategic value roadmap',
    narrativeLead:
      'Strategic value roadmap foregrounds multi-year value themes and only the strongest proof or decisions.',
    defaultView: 'two_year',
    tickMonths: 12,
    maxMarkersPerLane: 3,
    recentWindowDays: 180,
    upcomingWindowDays: 540,
  },
};

const PORTFOLIO_PRESET_LABELS: Record<PresentationTimelinePreset, string> = {
  manufacturing: 'Manufacturing',
  'supply-chain': 'Supply Chain',
  engineering: 'Engineering',
  'customer-support': 'Customer Support',
  'all-programs': 'All Programs',
};

export const PRESENTATION_TIMELINE_PRESET_OPTIONS: readonly PresentationTimelinePresetOption[] = [
  {
    id: 'customer-support',
    label: 'Customer Support',
    description:
      'Product support, MRO, AOG, field service, warranty, spares, and return-to-service value.',
  },
  {
    id: 'manufacturing',
    label: 'Manufacturing',
    description: 'Production, shop-floor, quality, and machine-readiness value.',
  },
  {
    id: 'supply-chain',
    label: 'Supply Chain',
    description: 'Material readiness, supplier, inventory, spares, and working capital value.',
  },
  {
    id: 'engineering',
    label: 'Engineering',
    description:
      'Manufacturing/service engineering, digital thread, disposition, MRB/BFE, and response work.',
  },
  {
    id: 'all-programs',
    label: 'All Programs concise',
    description: 'Concise portfolio view across all programs.',
  },
] as const;

export const PRESENTATION_TIMELINE_HORIZON_OPTIONS: readonly PresentationTimelineControlOption<PresentationTimelineMode>[] =
  [
    {
      id: 'near-term',
      label: 'Near-term',
      description: 'Recent proof and the next execution window.',
    },
    {
      id: 'annual',
      label: 'Annual operating review',
      description: 'Current operating-review year.',
    },
    {
      id: 'strategic',
      label: 'Strategic',
      description: 'Long-range roadmap value themes.',
    },
  ] as const;

export const PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS: readonly PresentationTimelineControlOption<PresentationTimelineValueFocus>[] =
  [
    {
      id: 'recent-delivered',
      label: 'Recent delivered',
      description: 'Delivered value proof inside the briefing horizon.',
    },
    {
      id: 'near-term-upcoming',
      label: 'Near-term upcoming',
      description: 'Upcoming or forecast value landing soon.',
    },
    {
      id: 'sponsor-attention',
      label: 'Needs decision',
      description: 'At-risk, validation, or leadership-decision items.',
    },
    {
      id: 'ready-to-brief',
      label: 'Delivered',
      description: 'Evidence-backed value that can be used in the room.',
    },
    {
      id: 'needs-validation',
      label: 'Watch',
      description: 'Value stories requiring proof or review before claiming.',
    },
  ] as const;

export const PRESENTATION_TIMELINE_DENSITY_OPTIONS: readonly PresentationTimelineControlOption<PresentationTimelineDensity>[] =
  [
    {
      id: 'executive-concise',
      label: 'Executive concise',
      description: 'Fewer rows and value cards for the cleanest one-page read.',
    },
    {
      id: 'standard',
      label: 'Standard',
      description: 'Balanced one-page briefing density.',
    },
    {
      id: 'detail',
      label: 'Detail',
      description: 'More rows and cards while staying slide-safe.',
    },
  ] as const;

export const DEFAULT_PRESENTATION_TIMELINE_VALUE_FOCUS: readonly PresentationTimelineValueFocus[] =
  ['recent-delivered', 'near-term-upcoming', 'sponsor-attention'] as const;

type PresetMatchRule = {
  terms: string[];
  weight: number;
};

const PRESENTATION_PRESET_MATCH_RULES: Record<
  Exclude<PresentationTimelinePreset, 'all-programs'>,
  PresetMatchRule[]
> = {
  manufacturing: [
    {
      weight: 10,
      terms: [
        'production completion',
        'completion readiness',
        'delivery readiness',
        'aircraft release',
        'aircraft build',
        'aircraft readiness',
        'build readiness',
        'final assembly',
        'build completion',
        'completion blocker',
        'release readiness',
        'release blocker',
        'finished to released',
        'closeout record',
        'documentation closeout',
      ],
    },
    {
      weight: 9,
      terms: [
        'manufacturing operations',
        'production operations',
        'production control',
        'shop floor',
        'shop-floor',
        'shop floor visibility',
        'production flow',
        'schedule protection',
        'schedule adherence',
        'work center',
        'work release',
        'line leader',
        'line leaders',
        'wip',
        'work in progress',
        'throughput',
      ],
    },
    {
      weight: 8,
      terms: [
        'operations technology',
        'machine connectivity',
        'machine visibility',
        'predictive maintenance',
        'critical machining',
        'critical machine',
        'machine telemetry',
        'mtconnect',
        'oee',
        'mttr',
        'mtbf',
        'downtime',
        'asset readiness',
        'maintenance work order',
        'cmms',
      ],
    },
    {
      weight: 8,
      terms: [
        'manufacturing engineering',
        'manufacturing engineering response',
        'engineering response',
        'shop-floor engineering',
        'production support',
        'routing quality',
        'routing',
        'routings',
        'process definition',
        'work instruction',
        'work instructions',
        'plm to mes',
        'change incorporation',
        'planning clarification',
      ],
    },
    {
      weight: 7,
      terms: [
        'inspection readiness',
        'inspection hold',
        'inspection closure',
        'inspection backlog',
        'inspection package',
        'final inspection',
        'nonconformance',
        'nonconformance disposition',
        'ncr',
        'mrb disposition',
        'rework',
        'rework reduction',
        'first pass',
        'first-pass',
        'first pass yield',
        'fpy',
        'quality gate',
        'quality gate closure',
        'quality escape',
        'quality escape containment',
        'containment',
        'corrective action',
        'escape prevention',
        'repeat defect',
        'scrap',
        'scrap risk',
      ],
    },
  ],
  'supply-chain': [
    {
      weight: 10,
      terms: [
        'material readiness',
        'material readiness rate',
        'supply constraint',
        'supply chain',
        'shortage',
        'shortages',
        'shortage risk',
        'shortage aging',
        'shortage warning',
        'shortage advance warning',
        'material availability',
        'part availability',
        'parts availability',
        'kit readiness',
        'kitting',
        'point of use',
        'point-of-use',
        'parts staged',
        'work release',
      ],
    },
    {
      weight: 9,
      terms: [
        'supplier',
        'supplier control',
        'supplier commitment',
        'supplier constraint',
        'supplier recovery',
        'supplier delay',
        'supplier slip',
        'procurement',
        'buyer',
        'buyers',
        'purchase order',
        'past due po',
        'po confirmation',
        'asn',
        'supplier portal',
        'vendor',
        'expedite',
      ],
    },
    {
      weight: 8,
      terms: [
        'inventory',
        'inventory accuracy',
        'inventory exposure',
        'spare parts',
        'spares',
        'service parts',
        'service-parts',
        'service spares',
        'mro spares',
        'aog spares',
        'stockout',
        'stockout recovery',
        'warehouse',
        'replenishment',
        'inventory spares system',
        'inventory/spares system',
      ],
    },
    {
      weight: 7,
      terms: [
        'working capital',
        'working capital release',
        'mrb',
        'mrb aging',
        'mrb inventory',
        'bfe',
        'bfe status',
        'buffer',
        'buffer inventory',
        'carrying cost',
        'finance validation',
        'finance review',
      ],
    },
  ],
  engineering: [
    {
      weight: 10,
      terms: [
        'manufacturing engineering',
        'manufacturing engineering response',
        'service engineering',
        'service engineering response',
        'engineering response',
        'digital thread',
        'engineering support',
        'engineering response time',
        'shop-floor engineering',
        'shop floor engineering',
        'shop-floor engineering sla',
        'production support response',
        'production issue response',
        'urgent production issue',
        'production blocker response',
        'engineering support queue',
        'response aging',
      ],
    },
    {
      weight: 9,
      terms: [
        'digital thread',
        'plm',
        'plm to mes',
        'plm-to-mes',
        'engineering to shop floor',
        'engineering-to-shop-floor',
        'routing',
        'routing quality',
        'routing clarification',
        'routing ambiguity',
        'work instruction',
        'work instructions',
        'work instruction readiness',
        'digital work instruction',
        'change incorporation',
        'engineering change',
        'engineering change flow',
        'engineering change readiness',
        'engineering release',
        'configuration release',
      ],
    },
    {
      weight: 9,
      terms: [
        'mrb',
        'mrb visibility',
        'bfe',
        'bfe visibility',
        'technical disposition',
        'engineering disposition',
        'disposition',
        'disposition cycle',
        'disposition aging',
        'ncr',
        'nonconformance disposition',
        'deviation',
        'waiver',
        'repair instruction',
        'repair instructions',
        'repair scheme',
        'repair guidance',
        'service documentation',
        'producibility',
      ],
    },
    {
      weight: 6,
      terms: [
        'quality engineering',
        'quality response',
        'quality support',
        'configuration',
        'drawing clarification',
        'planning clarification',
        'process definition',
        'method readiness',
        'tooling issue',
        'fixture',
        'production confidence',
        'blocker aging',
      ],
    },
  ],
  'customer-support': [
    {
      weight: 10,
      terms: [
        'product support',
        'product support response',
        'customer support',
        'customer support confidence',
        'mro',
        'mro support',
        'aog',
        'aog response',
        'aog readiness',
        'aog support desk',
        'aircraft on ground',
        'grounded aircraft',
        'return to service',
        'return-to-service',
        'return to service support',
        'return-to-service support',
        'service continuity',
        'fleet readiness',
      ],
    },
    {
      weight: 9,
      terms: [
        'field service',
        'field response',
        'field issue',
        'field escalation',
        'field escalation aging',
        'customer escalation',
        'customer escalation aging',
        'escalation aging',
        'case visibility',
        'case aging',
        'warranty',
        'warranty support',
        'operator support',
        'support confidence',
      ],
    },
    {
      weight: 8,
      terms: [
        'depot repair',
        'depot',
        'repair turnaround',
        'maintenance turnaround',
        'maintenance delay',
        'service turn time',
        'service readiness',
        'service recovery',
        'first time fix',
        'first-time fix',
        'dispatch readiness',
      ],
    },
    {
      weight: 8,
      terms: [
        'spare recovery',
        'spare parts',
        'spares',
        'service parts',
        'service-parts',
        'service spares',
        'mro spares',
        'aog spares',
        'spares readiness',
        'spare part visibility',
        'service parts fill',
        'stockout recovery',
      ],
    },
    {
      weight: 6,
      terms: [
        'technical support',
        'technical response',
        'troubleshooting',
        'service engineering',
        'service engineering response',
        'field technician',
        'field technicians',
        'sustainment',
        'maintenance planning',
        'repair instruction',
        'repair instructions',
      ],
    },
  ],
};

const PRESET_PROGRAM_FIELD_WEIGHTS = {
  program: 5,
  initiative: 3,
  value: 2,
};

const PRESENTATION_PRESET_MATCH_THRESHOLD = 8;

const MANUFACTURING_PRESENTATION_PRIORITY_TERMS: ReadonlyArray<{
  term: string;
  weight: number;
}> = [
  { term: 'production completion', weight: 38 },
  { term: 'completion blocker', weight: 36 },
  { term: 'build readiness', weight: 34 },
  { term: 'aircraft release', weight: 34 },
  { term: 'release readiness', weight: 32 },
  { term: 'inspection readiness', weight: 30 },
  { term: 'inspection package', weight: 28 },
  { term: 'throughput', weight: 28 },
  { term: 'schedule protection', weight: 28 },
  { term: 'schedule adherence', weight: 26 },
  { term: 'shop floor', weight: 26 },
  { term: 'production control', weight: 26 },
  { term: 'work in progress', weight: 24 },
  { term: 'wip', weight: 24 },
  { term: 'machine connectivity', weight: 26 },
  { term: 'machine visibility', weight: 26 },
  { term: 'predictive maintenance', weight: 26 },
  { term: 'machine telemetry', weight: 24 },
  { term: 'downtime', weight: 22 },
  { term: 'manufacturing engineering response', weight: 32 },
  { term: 'engineering response', weight: 28 },
  { term: 'routing quality', weight: 30 },
  { term: 'routing clarification', weight: 28 },
  { term: 'work instruction', weight: 26 },
  { term: 'work instructions', weight: 26 },
  { term: 'plm to mes', weight: 24 },
  { term: 'change incorporation', weight: 22 },
  { term: 'inspection closure', weight: 30 },
  { term: 'inspection backlog', weight: 28 },
  { term: 'quality gate closure', weight: 30 },
  { term: 'quality gate', weight: 28 },
  { term: 'nonconformance disposition', weight: 28 },
  { term: 'ncr', weight: 24 },
  { term: 'mrb disposition', weight: 26 },
  { term: 'rework reduction', weight: 24 },
  { term: 'quality escape', weight: 24 },
  { term: 'quality escape containment', weight: 26 },
  { term: 'containment', weight: 20 },
  { term: 'corrective action', weight: 20 },
  { term: 'escape prevention', weight: 24 },
  { term: 'rework', weight: 22 },
  { term: 'first pass yield', weight: 22 },
  { term: 'fpy', weight: 20 },
  { term: 'scrap risk', weight: 20 },
  { term: 'scrap', weight: 18 },
];

const MANUFACTURING_QUALITY_REWORK_SIGNAL_WEIGHTS: Record<QualityReworkSignal, number> = {
  inspection_readiness: 34,
  quality_gate_closure: 34,
  nonconformance_disposition: 30,
  escape_risk: 28,
  rework_reduction: 28,
  first_pass_yield_support: 24,
  scrap_risk_visibility: 22,
};

const PRESENTATION_TIMELINE_SYSTEM_USER: UserSummary = {
  id: 'presentation-timeline',
  email: 'presentation-timeline@outcomeline.local',
  displayName: 'Presentation timeline',
  roles: [],
  isActive: true,
};

const SUPPLY_CHAIN_PRESENTATION_PRIORITY_TERMS: ReadonlyArray<{
  term: string;
  weight: number;
}> = [
  { term: 'material readiness', weight: 38 },
  { term: 'material availability', weight: 36 },
  { term: 'part availability', weight: 34 },
  { term: 'parts availability', weight: 34 },
  { term: 'shortage risk', weight: 36 },
  { term: 'shortage warning', weight: 34 },
  { term: 'shortage advance warning', weight: 34 },
  { term: 'shortage aging', weight: 32 },
  { term: 'supplier control', weight: 32 },
  { term: 'supplier commitment', weight: 32 },
  { term: 'supplier recovery', weight: 30 },
  { term: 'supplier delay', weight: 28 },
  { term: 'supplier slip', weight: 28 },
  { term: 'past due po', weight: 28 },
  { term: 'po confirmation', weight: 24 },
  { term: 'asn', weight: 22 },
  { term: 'procurement', weight: 24 },
  { term: 'inventory accuracy', weight: 30 },
  { term: 'inventory exposure', weight: 28 },
  { term: 'spare parts', weight: 28 },
  { term: 'service parts', weight: 28 },
  { term: 'service spares', weight: 28 },
  { term: 'mro spares', weight: 28 },
  { term: 'aog spares', weight: 26 },
  { term: 'stockout', weight: 28 },
  { term: 'stockout recovery', weight: 30 },
  { term: 'replenishment', weight: 24 },
  { term: 'working capital', weight: 26 },
  { term: 'working capital release', weight: 28 },
  { term: 'mrb inventory', weight: 26 },
  { term: 'mrb aging', weight: 26 },
  { term: 'bfe status', weight: 24 },
  { term: 'buffer inventory', weight: 24 },
];

const ENGINEERING_PRESENTATION_PRIORITY_TERMS: ReadonlyArray<{
  term: string;
  weight: number;
}> = [
  { term: 'manufacturing engineering response', weight: 38 },
  { term: 'engineering response', weight: 36 },
  { term: 'engineering response time', weight: 34 },
  { term: 'service engineering', weight: 34 },
  { term: 'service engineering response', weight: 32 },
  { term: 'engineering disposition', weight: 34 },
  { term: 'technical disposition', weight: 32 },
  { term: 'disposition cycle', weight: 32 },
  { term: 'disposition aging', weight: 32 },
  { term: 'mrb', weight: 28 },
  { term: 'mrb visibility', weight: 28 },
  { term: 'bfe', weight: 26 },
  { term: 'bfe visibility', weight: 26 },
  { term: 'digital thread', weight: 34 },
  { term: 'plm-to-mes', weight: 32 },
  { term: 'plm to mes', weight: 32 },
  { term: 'routing quality', weight: 30 },
  { term: 'routing clarification', weight: 28 },
  { term: 'work instruction readiness', weight: 28 },
  { term: 'work instruction', weight: 26 },
  { term: 'engineering change flow', weight: 28 },
  { term: 'engineering change readiness', weight: 28 },
  { term: 'change incorporation', weight: 26 },
  { term: 'engineering release', weight: 26 },
  { term: 'production blocker response', weight: 30 },
  { term: 'urgent production issue', weight: 28 },
  { term: 'production issue response', weight: 28 },
  { term: 'blocker aging', weight: 26 },
  { term: 'quality engineering', weight: 24 },
  { term: 'repair instruction', weight: 26 },
  { term: 'repair scheme', weight: 24 },
  { term: 'service documentation', weight: 22 },
  { term: 'production confidence', weight: 24 },
];

const CUSTOMER_SUPPORT_PRESENTATION_PRIORITY_TERMS: ReadonlyArray<{
  term: string;
  weight: number;
}> = [
  { term: 'aog response', weight: 38 },
  { term: 'aog readiness', weight: 36 },
  { term: 'aircraft on ground', weight: 36 },
  { term: 'grounded aircraft', weight: 34 },
  { term: 'return to service', weight: 36 },
  { term: 'return-to-service', weight: 36 },
  { term: 'return-to-service support', weight: 34 },
  { term: 'product support', weight: 34 },
  { term: 'customer support', weight: 32 },
  { term: 'customer support confidence', weight: 30 },
  { term: 'mro', weight: 32 },
  { term: 'mro support', weight: 32 },
  { term: 'field service', weight: 30 },
  { term: 'field response', weight: 30 },
  { term: 'field escalation', weight: 30 },
  { term: 'field escalation aging', weight: 32 },
  { term: 'customer escalation aging', weight: 32 },
  { term: 'case aging', weight: 28 },
  { term: 'warranty', weight: 26 },
  { term: 'operator support', weight: 26 },
  { term: 'depot repair', weight: 28 },
  { term: 'repair turnaround', weight: 28 },
  { term: 'service recovery', weight: 30 },
  { term: 'service turn time', weight: 26 },
  { term: 'dispatch readiness', weight: 26 },
  { term: 'spare recovery', weight: 30 },
  { term: 'spare parts', weight: 28 },
  { term: 'service parts', weight: 28 },
  { term: 'service spares', weight: 28 },
  { term: 'aog spares', weight: 28 },
  { term: 'spares readiness', weight: 28 },
  { term: 'technical response', weight: 24 },
  { term: 'technical support', weight: 22 },
  { term: 'repair instruction', weight: 24 },
];

const MANUFACTURING_PRESET_CORE_PROGRAM_TERMS = [
  'production completion',
  'completion readiness',
  'delivery readiness',
  'final assembly',
  'manufacturing engineering',
  'machine visibility',
  'predictive maintenance',
  'operations technology',
  'build completion',
  'inspection readiness',
  'inspection closure',
  'quality gate closure',
] as const;

const MANUFACTURING_PRESET_NOISE_TERMS = [
  'material readiness',
  'material availability',
  'supply constraint',
  'supply chain',
  'supplier',
  'shortage',
  'procurement',
  'purchase order',
  'past due po',
  'asn',
  'inventory',
  'spare parts',
  'spares',
  'stockout',
  'working capital',
  'mrb',
  'bfe',
  'product support',
  'customer support',
  'mro',
  'aog',
  'return to service',
  'return-to-service',
  'field service',
  'warranty',
  'depot repair',
] as const;

const SUPPLY_CHAIN_PRESET_CORE_PROGRAM_TERMS = [
  'material readiness',
  'supply constraint',
  'supply chain',
  'supplier',
  'shortage',
  'inventory',
  'spare parts',
  'spares',
  'working capital',
  'mrb',
  'bfe',
  'procurement',
  'part availability',
  'service parts',
] as const;

const SUPPLY_CHAIN_PRESET_NOISE_TERMS = [
  'production completion',
  'completion blocker',
  'inspection readiness',
  'final assembly',
  'manufacturing engineering',
  'routing quality',
  'work instruction',
  'plm to mes',
  'machine visibility',
  'predictive maintenance',
  'machine telemetry',
  'downtime',
  'quality escape',
  'product support',
  'customer support',
  'field service',
  'warranty',
  'depot repair',
  'technical disposition',
] as const;

const ENGINEERING_PRESET_CORE_PROGRAM_TERMS = [
  'manufacturing engineering',
  'manufacturing engineering response',
  'service engineering',
  'engineering response',
  'engineering support',
  'digital thread',
  'plm',
  'plm to mes',
  'plm-to-mes',
  'mrb',
  'bfe',
  'disposition',
  'technical disposition',
  'engineering disposition',
  'engineering change',
  'engineering release',
  'routing quality',
  'routing clarification',
  'work instruction',
  'work instructions',
  'quality engineering',
] as const;

const ENGINEERING_PRESET_NOISE_TERMS = [
  'material readiness',
  'material availability',
  'supply constraint',
  'supply chain',
  'supplier',
  'shortage',
  'procurement',
  'purchase order',
  'past due po',
  'asn',
  'inventory',
  'spare parts',
  'spares',
  'stockout',
  'working capital',
  'production completion',
  'completion readiness',
  'final assembly',
  'inspection readiness',
  'machine visibility',
  'predictive maintenance',
  'machine telemetry',
  'downtime',
  'product support',
  'customer support',
  'mro',
  'aog',
  'aircraft on ground',
  'return to service',
  'return-to-service',
  'field service',
  'warranty',
  'depot repair',
] as const;

const CUSTOMER_SUPPORT_PRESET_CORE_PROGRAM_TERMS = [
  'product support',
  'customer support',
  'mro',
  'mro support',
  'aog',
  'aog response',
  'aircraft on ground',
  'grounded aircraft',
  'return to service',
  'return-to-service',
  'field service',
  'field escalation',
  'customer escalation',
  'warranty',
  'operator support',
  'depot repair',
  'repair turnaround',
  'service recovery',
  'spare recovery',
  'service parts',
  'service spares',
  'aog spares',
  'case aging',
  'support confidence',
] as const;

const CUSTOMER_SUPPORT_PRESET_NOISE_TERMS = [
  'production completion',
  'completion readiness',
  'completion blocker',
  'final assembly',
  'inspection readiness',
  'manufacturing operations',
  'production operations',
  'production control',
  'shop floor',
  'shop-floor',
  'production flow',
  'schedule protection',
  'work in progress',
  'wip',
  'throughput',
  'material readiness',
  'material availability',
  'supply constraint',
  'supply chain',
  'supplier',
  'supplier control',
  'shortage',
  'procurement',
  'purchase order',
  'past due po',
  'asn',
  'inventory exposure',
  'working capital',
  'mrb',
  'bfe',
  'manufacturing engineering',
  'routing quality',
  'work instruction',
  'plm to mes',
  'digital thread',
  'engineering change',
  'machine visibility',
  'predictive maintenance',
  'machine telemetry',
  'downtime',
] as const;

export function buildPresentationTimelineViewModel(
  input: BuildPresentationTimelineViewModelInput,
): PresentationTimelineViewModel {
  return new PresentationTimelineModelBuilder(input).build();
}

export function isPresentationTimelinePreset(
  value: string | null | undefined,
): value is PresentationTimelinePreset {
  return PRESENTATION_TIMELINE_PRESET_OPTIONS.some((option) => option.id === value);
}

export function resolvePresentationTimelineFilters(
  filters: ValueStoryFilters,
  mode: PresentationTimelineMode,
  params: QueryReader,
  reference: Date | string = new Date(),
): ValueStoryFilters {
  const profile = PRESENTATION_MODE_PROFILES[mode];
  const explicitWindow = hasExplicitTimelineWindow(params);
  const modeWindow = presentationModeWindow(mode, reference);
  const selectionDefaults = presentationSelectionWindowDefaults(mode, reference);
  return serializeValueStoryViewState({
    ...filters,
    ...(explicitWindow
      ? {}
      : {
          startDate: modeWindow.startDate,
          endDate: modeWindow.endDate,
          viewportStart: modeWindow.startDate,
          viewportEnd: modeWindow.endDate,
          timelineHorizonStart: modeWindow.startDate,
          timelineHorizonEnd: modeWindow.endDate,
        }),
    view: filters.view ?? profile.defaultView,
    recentWindowDays: filters.recentWindowDays ?? String(selectionDefaults.recentWindowDays),
    upcomingWindowDays: filters.upcomingWindowDays ?? String(selectionDefaults.upcomingWindowDays),
    preset: filters.preset ?? 'presentation',
  });
}

export function parsePresentationTimelinePortfolioPreset(
  params: QueryReader,
  fallback: PresentationTimelinePreset = 'all-programs',
): PresentationTimelinePreset {
  const raw =
    params.get('portfolioPreset') ??
    params.get('portfolio') ??
    params.get('portfolioView') ??
    params.get('programPreset');
  const normalized = (raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-');
  if (normalized === 'manufacturing' || normalized === 'mfg') {
    return 'manufacturing';
  }
  if (normalized === 'supply-chain' || normalized === 'supply' || normalized === 'scm') {
    return 'supply-chain';
  }
  if (normalized === 'engineering' || normalized === 'eng') {
    return 'engineering';
  }
  if (normalized === 'customer-support' || normalized === 'support' || normalized === 'customer') {
    return 'customer-support';
  }
  if (normalized === 'all-programs' || normalized === 'all' || normalized === 'portfolio') {
    return 'all-programs';
  }
  return fallback;
}

export function parsePresentationTimelineDensity(
  params: QueryReader,
  fallback: PresentationTimelineDensity = 'standard',
): PresentationTimelineDensity {
  const raw = params.get('density') ?? params.get('slideDensity');
  const normalized = normalizeSearchText(raw).replace(/\s+/g, '-');
  if (normalized === 'executive-concise' || normalized === 'concise') {
    return 'executive-concise';
  }
  if (normalized === 'detail' || normalized === 'detailed') {
    return 'detail';
  }
  if (normalized === 'standard') {
    return 'standard';
  }
  return fallback;
}

export function parsePresentationTimelineValueFocus(
  params: QueryReader,
  fallback: readonly PresentationTimelineValueFocus[] = DEFAULT_PRESENTATION_TIMELINE_VALUE_FOCUS,
): PresentationTimelineValueFocus[] {
  const raw =
    params.get('valueFocus') ??
    params.get('valueStatus') ??
    params.get('valueStatuses') ??
    params.get('statusFocus');
  const parsed = uniqueValueFocus(
    (raw ?? '')
      .split(',')
      .map((value) => parsePresentationTimelineValueFocusToken(value))
      .filter((value): value is PresentationTimelineValueFocus => Boolean(value)),
  );
  return parsed.length ? parsed : [...fallback];
}

export function parsePresentationTimelinePositiveInteger(
  params: QueryReader,
  names: string[],
): number | undefined {
  for (const name of names) {
    const value = Number.parseInt(params.get(name) ?? '', 10);
    if (Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return undefined;
}

export function resolvePresentationTimelineConfiguration(input: {
  selectedPortfolioPreset?: PresentationTimelinePreset | null;
  selectedDateHorizon?: PresentationTimelineMode | null;
  selectedValueFocus?: readonly PresentationTimelineValueFocus[] | null;
  maxInitiativeRows?: number | string | null;
  maxValueCardsPerInitiative?: number | string | null;
  density?: PresentationTimelineDensity | null;
}): PresentationTimelineConfiguration {
  const selectedDateHorizon = input.selectedDateHorizon ?? 'annual';
  const selectedPortfolioPreset = input.selectedPortfolioPreset ?? 'all-programs';
  const density = input.density ?? 'standard';
  const densityDefaults = presentationTimelineDensityDefaults(density, selectedDateHorizon);
  const selectedValueFocus = uniqueValueFocus(
    input.selectedValueFocus?.filter(isPresentationTimelineValueFocus) ?? [],
  );

  return {
    selectedPortfolioPreset,
    selectedDateHorizon,
    selectedValueFocus: selectedValueFocus.length
      ? selectedValueFocus
      : [...DEFAULT_PRESENTATION_TIMELINE_VALUE_FOCUS],
    maxInitiativeRows: clampInteger(
      input.maxInitiativeRows,
      densityDefaults.maxInitiativeRows,
      MIN_PRESENTATION_LANES,
      MAX_CONFIGURABLE_PRESENTATION_LANES,
    ),
    maxValueCardsPerInitiative: clampInteger(
      input.maxValueCardsPerInitiative,
      densityDefaults.maxValueCardsPerInitiative,
      MIN_PRESENTATION_MARKERS_PER_LANE,
      MAX_CONFIGURABLE_MARKERS_PER_LANE,
    ),
    density,
  };
}

export function presentationTimelineDensityDefaults(
  density: PresentationTimelineDensity,
  mode: PresentationTimelineMode,
) {
  const profile = PRESENTATION_MODE_PROFILES[mode];
  if (density === 'executive-concise') {
    return {
      maxInitiativeRows: 5,
      maxValueCardsPerInitiative: Math.min(3, profile.maxMarkersPerLane),
    };
  }
  if (density === 'detail') {
    return {
      maxInitiativeRows: 8,
      maxValueCardsPerInitiative: Math.max(4, Math.min(5, profile.maxMarkersPerLane + 1)),
    };
  }
  return {
    maxInitiativeRows: MAX_PRESENTATION_LANES,
    maxValueCardsPerInitiative: profile.maxMarkersPerLane,
  };
}

export function presentationTimelineDensityLabel(density: PresentationTimelineDensity) {
  return (
    PRESENTATION_TIMELINE_DENSITY_OPTIONS.find((option) => option.id === density)?.label ??
    'Standard'
  );
}

export function presentationTimelineValueFocusLabels(
  valueFocus: readonly PresentationTimelineValueFocus[],
) {
  return valueFocus.map(
    (focus) =>
      PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS.find((option) => option.id === focus)?.label ??
      focus,
  );
}

export function isPresentationTimelineValueFocus(
  value: string | null | undefined,
): value is PresentationTimelineValueFocus {
  return PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS.some((option) => option.id === value);
}

export function buildPresentationTimelinePresetScope(
  timeline: TimelineResponse,
  preset: PresentationTimelinePreset,
): PresentationTimelinePresetScope {
  const matches = timeline.programs.map((program) =>
    scorePresentationTimelinePresetMatch(program, preset),
  );
  if (preset === 'all-programs') {
    return {
      timeline,
      matches,
      fallbackToAllPrograms: false,
    };
  }

  const includedProgramIds = new Set(
    matches.filter((match) => match.included).map((match) => match.programId),
  );
  if (!includedProgramIds.size) {
    return {
      timeline,
      matches,
      fallbackToAllPrograms: true,
    };
  }

  const scoreByProgramId = new Map(matches.map((match) => [match.programId, match.score]));
  return {
    timeline: {
      ...timeline,
      programs: timeline.programs
        .filter((program) => includedProgramIds.has(program.id))
        .sort(
          (a, b) =>
            (scoreByProgramId.get(b.id) ?? 0) - (scoreByProgramId.get(a.id) ?? 0) ||
            a.name.localeCompare(b.name),
        ),
    },
    matches,
    fallbackToAllPrograms: false,
  };
}

export function scorePresentationTimelinePresetMatch(
  program: TimelineResponse['programs'][number],
  preset: PresentationTimelinePreset,
): PresentationTimelinePresetMatch {
  if (preset === 'all-programs') {
    return {
      preset,
      programId: program.id,
      programName: program.name,
      score: 0,
      included: true,
      matchedTerms: ['all programs'],
    };
  }

  const rules = PRESENTATION_PRESET_MATCH_RULES[preset];
  const fields = [
    {
      text: [program.name, program.objective, program.description, program.strategicTheme].join(
        ' ',
      ),
      weight: PRESET_PROGRAM_FIELD_WEIGHTS.program,
    },
    {
      text: program.initiatives
        .map((initiative) =>
          [
            initiative.title,
            initiative.shortTitle,
            initiative.description,
            initiative.beneficiarySummary,
          ].join(' '),
        )
        .join(' '),
      weight: PRESET_PROGRAM_FIELD_WEIGHTS.initiative,
    },
    {
      text: program.initiatives
        .flatMap((initiative) =>
          initiative.valueMarkers.map((marker) =>
            [
              marker.title,
              marker.outcomeStatement,
              marker.technicalInputSummary,
              marker.valueCategoryName,
              marker.evidenceSummary,
              marker.sourceTemplateTitle,
              ...(marker.kpis ?? []).flatMap((kpi) => [kpi.kpiName, kpi.kpiKey, kpi.description]),
              ...(marker.contributionClaims ?? []).flatMap((claim) => [
                claim.claimSummary,
                claim.valueHypothesis,
                claim.leadershipInterpretation,
                claim.reviewNotes,
                ...(claim.evidenceSignals ?? []).flatMap((signal) => [
                  signal.signalName,
                  signal.signalSummary,
                  signal.sourceLabel,
                  signal.sourceSystem,
                  signal.operationalUnit,
                ]),
              ]),
            ].join(' '),
          ),
        )
        .join(' '),
      weight: PRESET_PROGRAM_FIELD_WEIGHTS.value,
    },
  ];

  let score = 0;
  const matchedTerms = new Set<string>();
  for (const rule of rules) {
    for (const term of rule.terms) {
      const normalizedTerm = normalizeSearchText(term);
      const fieldWeight = fields.reduce(
        (total, field) =>
          textHasTerm(field.text, normalizedTerm) ? Math.max(total, field.weight) : total,
        0,
      );
      if (fieldWeight > 0) {
        matchedTerms.add(term);
        score += rule.weight * fieldWeight;
      }
    }
  }
  const adjustedScore =
    preset === 'manufacturing'
      ? Math.max(0, score - manufacturingPresetNoisePenalty(program))
      : preset === 'supply-chain'
        ? Math.max(0, score - supplyChainPresetNoisePenalty(program))
        : preset === 'engineering'
          ? Math.max(0, score - engineeringPresetNoisePenalty(program))
          : preset === 'customer-support'
            ? Math.max(0, score - customerSupportPresetNoisePenalty(program))
            : score;

  return {
    preset,
    programId: program.id,
    programName: program.name,
    score: adjustedScore,
    included: adjustedScore >= PRESENTATION_PRESET_MATCH_THRESHOLD,
    matchedTerms: Array.from(matchedTerms).sort((a, b) => a.localeCompare(b)),
  };
}

function manufacturingPresetNoisePenalty(program: TimelineResponse['programs'][number]) {
  const programText = [
    program.name,
    program.objective,
    program.description,
    program.strategicTheme,
  ].join(' ');
  const initiativeText = program.initiatives
    .map((initiative) =>
      [
        initiative.title,
        initiative.shortTitle,
        initiative.description,
        initiative.beneficiarySummary,
      ].join(' '),
    )
    .join(' ');
  const valueText = program.initiatives
    .flatMap((initiative) =>
      initiative.valueMarkers.map((marker) =>
        [
          marker.title,
          marker.outcomeStatement,
          marker.technicalInputSummary,
          marker.valueCategoryName,
          marker.evidenceSummary,
          marker.sourceTemplateTitle,
          ...(marker.kpis ?? []).flatMap((kpi) => [kpi.kpiName, kpi.kpiKey, kpi.description]),
        ].join(' '),
      ),
    )
    .join(' ');
  const hasManufacturingProgramAnchor = MANUFACTURING_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(programText, normalizeSearchText(term)),
  );
  const penalty = MANUFACTURING_PRESET_NOISE_TERMS.reduce((total, term) => {
    const normalized = normalizeSearchText(term);
    return (
      total +
      (textHasTerm(programText, normalized) ? 28 : 0) +
      (textHasTerm(initiativeText, normalized) ? 16 : 0) +
      (textHasTerm(valueText, normalized) ? 8 : 0)
    );
  }, 0);
  return hasManufacturingProgramAnchor ? Math.max(0, penalty - 36) : penalty;
}

function supplyChainPresetNoisePenalty(program: TimelineResponse['programs'][number]) {
  const programText = [
    program.name,
    program.objective,
    program.description,
    program.strategicTheme,
  ].join(' ');
  const initiativeText = program.initiatives
    .map((initiative) =>
      [
        initiative.title,
        initiative.shortTitle,
        initiative.description,
        initiative.beneficiarySummary,
      ].join(' '),
    )
    .join(' ');
  const valueText = program.initiatives
    .flatMap((initiative) =>
      initiative.valueMarkers.map((marker) =>
        [
          marker.title,
          marker.outcomeStatement,
          marker.technicalInputSummary,
          marker.valueCategoryName,
          marker.evidenceSummary,
          marker.sourceTemplateTitle,
          ...(marker.kpis ?? []).flatMap((kpi) => [kpi.kpiName, kpi.kpiKey, kpi.description]),
        ].join(' '),
      ),
    )
    .join(' ');
  const hasSupplyChainProgramAnchor = SUPPLY_CHAIN_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(programText, normalizeSearchText(term)),
  );
  const hasSupplyOwnedValueAnchor = SUPPLY_CHAIN_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(valueText, normalizeSearchText(term)),
  );
  const penalty = SUPPLY_CHAIN_PRESET_NOISE_TERMS.reduce((total, term) => {
    const normalized = normalizeSearchText(term);
    return (
      total +
      (textHasTerm(programText, normalized) ? 26 : 0) +
      (textHasTerm(initiativeText, normalized) ? 14 : 0) +
      (textHasTerm(valueText, normalized) ? 6 : 0)
    );
  }, 0);
  if (hasSupplyChainProgramAnchor) {
    return Math.max(0, penalty - 34);
  }
  if (hasSupplyOwnedValueAnchor) {
    return Math.max(0, penalty - 18);
  }
  return penalty;
}

function engineeringPresetNoisePenalty(program: TimelineResponse['programs'][number]) {
  const programText = [
    program.name,
    program.objective,
    program.description,
    program.strategicTheme,
  ].join(' ');
  const initiativeText = program.initiatives
    .map((initiative) =>
      [
        initiative.title,
        initiative.shortTitle,
        initiative.description,
        initiative.beneficiarySummary,
      ].join(' '),
    )
    .join(' ');
  const valueText = program.initiatives
    .flatMap((initiative) =>
      initiative.valueMarkers.map((marker) =>
        [
          marker.title,
          marker.outcomeStatement,
          marker.technicalInputSummary,
          marker.valueCategoryName,
          marker.evidenceSummary,
          marker.sourceTemplateTitle,
          ...(marker.kpis ?? []).flatMap((kpi) => [kpi.kpiName, kpi.kpiKey, kpi.description]),
        ].join(' '),
      ),
    )
    .join(' ');
  const hasEngineeringProgramAnchor = ENGINEERING_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(programText, normalizeSearchText(term)),
  );
  const hasEngineeringValueAnchor = ENGINEERING_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(valueText, normalizeSearchText(term)),
  );
  const penalty = ENGINEERING_PRESET_NOISE_TERMS.reduce((total, term) => {
    const normalized = normalizeSearchText(term);
    return (
      total +
      (textHasTerm(programText, normalized) ? 26 : 0) +
      (textHasTerm(initiativeText, normalized) ? 14 : 0) +
      (textHasTerm(valueText, normalized) ? 6 : 0)
    );
  }, 0);
  if (hasEngineeringProgramAnchor) {
    return Math.max(0, penalty - 36);
  }
  if (hasEngineeringValueAnchor) {
    return Math.max(0, penalty - 20);
  }
  return penalty;
}

function customerSupportPresetNoisePenalty(program: TimelineResponse['programs'][number]) {
  const programText = [
    program.name,
    program.objective,
    program.description,
    program.strategicTheme,
  ].join(' ');
  const initiativeText = program.initiatives
    .map((initiative) =>
      [
        initiative.title,
        initiative.shortTitle,
        initiative.description,
        initiative.beneficiarySummary,
      ].join(' '),
    )
    .join(' ');
  const valueText = program.initiatives
    .flatMap((initiative) =>
      initiative.valueMarkers.map((marker) =>
        [
          marker.title,
          marker.outcomeStatement,
          marker.technicalInputSummary,
          marker.valueCategoryName,
          marker.evidenceSummary,
          marker.sourceTemplateTitle,
          ...(marker.kpis ?? []).flatMap((kpi) => [kpi.kpiName, kpi.kpiKey, kpi.description]),
        ].join(' '),
      ),
    )
    .join(' ');
  const hasCustomerSupportProgramAnchor = CUSTOMER_SUPPORT_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(programText, normalizeSearchText(term)),
  );
  const hasCustomerSupportValueAnchor = CUSTOMER_SUPPORT_PRESET_CORE_PROGRAM_TERMS.some((term) =>
    textHasTerm(valueText, normalizeSearchText(term)),
  );
  const penalty = CUSTOMER_SUPPORT_PRESET_NOISE_TERMS.reduce((total, term) => {
    const normalized = normalizeSearchText(term);
    return (
      total +
      (textHasTerm(programText, normalized) ? 26 : 0) +
      (textHasTerm(initiativeText, normalized) ? 14 : 0) +
      (textHasTerm(valueText, normalized) ? 6 : 0)
    );
  }, 0);
  if (hasCustomerSupportProgramAnchor) {
    return Math.max(0, penalty - 36);
  }
  if (hasCustomerSupportValueAnchor) {
    return Math.max(0, penalty - 20);
  }
  return penalty;
}

export function dateLeftWithinWindow(date: string, startDate: string, endDate: string) {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  const current = Date.parse(`${date}T00:00:00Z`);
  return Math.max(0, Math.min(100, ((current - start) / Math.max(end - start, 1)) * 100));
}

class PresentationTimelineModelBuilder {
  private readonly timeline: TimelineResponse;
  private readonly filters: ValueStoryFilters;
  private readonly configuration: PresentationTimelineConfiguration;
  private readonly mode: PresentationTimelineMode;
  private readonly portfolioPreset: PresentationTimelinePreset;
  private readonly profile: PresentationModeProfile;
  private readonly timeWindow: PresentationTimelineExportMetadata['timeWindow'];
  private readonly selectionWindow: StoryWindowDefinition;
  private readonly todayIso: string;
  private readonly generatedAt: string;
  private readonly presetMatches: PresentationTimelinePresetMatch[];
  private readonly presetScopeFallback: boolean;
  private readonly budget: PresentationTimelineBudget;
  private readonly decisionByMarkerId = new Map<string, TimelineMarkerDecision>();
  private readonly cardByMarkerId = new Map<string, PresentationTimelineValueCard>();

  constructor(private readonly input: BuildPresentationTimelineViewModelInput) {
    this.filters = input.filters;
    this.configuration = resolvePresentationTimelineConfiguration({
      selectedDateHorizon: input.selectedDateHorizon,
      selectedPortfolioPreset: input.selectedPortfolioPreset,
      selectedValueFocus: input.selectedValueFocus,
      maxInitiativeRows: input.maxInitiativeRows,
      maxValueCardsPerInitiative: input.maxValueCardsPerInitiative,
      density: input.density,
    });
    this.mode = this.configuration.selectedDateHorizon;
    this.portfolioPreset = this.configuration.selectedPortfolioPreset;
    const presetScope = buildPresentationTimelinePresetScope(input.timeline, this.portfolioPreset);
    this.timeline = presetScope.timeline;
    this.presetMatches = presetScope.matches;
    this.presetScopeFallback = presetScope.fallbackToAllPrograms;
    this.profile = PRESENTATION_MODE_PROFILES[this.mode];
    this.budget = resolvePresentationTimelineBudget({
      selectedPortfolioPreset: this.portfolioPreset,
      density: this.configuration.density,
      hasExplicitProgramScope: programIdArray(this.filters).length > 0,
      configuredMaxInitiativeRows: this.configuration.maxInitiativeRows,
      configuredMaxValueCardsPerRow: this.configuration.maxValueCardsPerInitiative,
    });
    this.timeWindow = this.resolveTimelineWindow();
    this.todayIso = this.resolveToday();
    this.selectionWindow = this.resolveSelectionWindow();
    this.generatedAt = this.resolveGeneratedAt();
  }

  build(): PresentationTimelineViewModel {
    const candidates = this.buildLaneCandidates();
    const selectableCandidates = candidates.filter((row) => row.valueCards.length > 0);
    const selectedRows = this.buildVisibleRows(selectableCandidates);
    const selectedRowsById = new Map(selectedRows.map((row) => [row.id, row]));
    const programGroups = this.buildProgramGroups(candidates, selectedRowsById);
    const visibleProgramGroups = this.buildVisibleProgramGroups(programGroups, selectedRows);
    const allCards = candidates.flatMap((row) => row.valueCards);
    const allTimelineCards = candidates.flatMap((row) => row.allValueCards);
    const visibleCards = selectedRows.flatMap((row) => row.visibleValueCards);
    const hiddenInitiativeCount = Math.max(0, selectableCandidates.length - selectedRows.length);
    const hiddenValueItemCount = allCards.filter(
      (card) => !visibleCards.some((visibleCard) => visibleCard.id === card.id),
    ).length;
    const callouts = this.buildValueCallouts(visibleCards);
    const briefingHeadline = this.briefingHeadline(callouts);
    const summary = this.buildSummary({
      allCards,
      visibleCards,
      visibleInitiativeCount: selectedRows.length,
      hiddenInitiativeCount,
      hiddenValueItemCount,
      callouts,
      allTimelineCards,
    });
    const scopeChips = buildScopeChips({
      filters: this.filters,
      businessAreas: this.input.businessAreas,
      programs: this.input.programs,
      categories: this.input.categories,
      includeDate: false,
    });

    return {
      selectedPortfolioPreset: this.portfolioPreset,
      selectedDateHorizon: this.mode,
      generatedAt: this.generatedAt,
      filterState: {
        selectedPortfolioPreset: this.portfolioPreset,
        selectedPortfolioPresetLabel: PORTFOLIO_PRESET_LABELS[this.portfolioPreset],
        presetOptions: PRESENTATION_TIMELINE_PRESET_OPTIONS,
        presetMatches: this.presetMatches,
        selectedDateHorizon: this.mode,
        selectedDateHorizonLabel: presentationTimelineModeLabel(this.mode),
        selectedValueFocus: this.configuration.selectedValueFocus,
        selectedValueFocusLabels: presentationTimelineValueFocusLabels(
          this.configuration.selectedValueFocus,
        ),
        recentLookbackDays: this.selectionWindow.recentWindowDays,
        nearTermLookaheadDays: this.selectionWindow.upcomingWindowDays,
        selectionWindow: {
          recentStartDate: this.selectionWindow.recentStartDate,
          recentEndDate: this.selectionWindow.recentEndDate,
          upcomingStartDate: this.selectionWindow.upcomingStartDate,
          upcomingEndDate: this.selectionWindow.upcomingEndDate,
        },
        density: this.configuration.density,
        densityLabel: presentationTimelineDensityLabel(this.configuration.density),
        maxInitiativeRows: this.configuration.maxInitiativeRows,
        maxValueCardsPerInitiative: this.configuration.maxValueCardsPerInitiative,
        budget: this.budget,
        filters: this.filters,
        scopeChips,
        regenerateDefaults: resolvePresentationTimelineFilters(
          { preset: 'presentation' },
          this.mode,
          { get: () => null },
          this.todayIso,
        ),
      },
      programGroups,
      visibleProgramGroups,
      visibleInitiativeRows: selectedRows,
      summary,
      exportMetadata: {
        generatedAt: this.generatedAt,
        generatedLabel: formatDisplayDate(this.generatedAt.slice(0, 10)),
        modeLabel: presentationTimelineModeLabel(this.mode),
        dateRangeLabel: `${formatDisplayDate(this.timeWindow.startDate)} - ${formatDisplayDate(
          this.timeWindow.endDate,
        )}`,
        slideTitle: this.slideTitle(),
        briefingHeadline,
        businessNarrative: briefingHeadline,
        scopeSummary: this.scopeSummary(scopeChips),
        trustFooter: 'Value statements reflect current brief-ready support and forecast posture.',
        slideTicks: this.buildSlideTicks(),
        timeWindow: this.timeWindow,
        todayIso: this.todayIso,
        todayLeft: this.todayLeft(),
        todayInRange: this.todayLeft() >= 0 && this.todayLeft() <= 100,
        legendItems: this.buildLegendItems(selectedRows),
        concisePortfolioView: this.isConciseAllProgramsPortfolio(),
        exportAspectRatio: '16:9-landscape',
        screenshotSafe: true,
      },
    };
  }

  private buildLaneCandidates(): PresentationTimelineLaneCandidate[] {
    const parentIds = new Set(
      this.timeline.programs.flatMap((program) =>
        program.initiatives
          .map((initiative) => initiative.parentInitiativeId)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    return this.timeline.programs.flatMap((program, programIndex) =>
      program.initiatives.map((initiative, initiativeIndex) => {
        const allMarkers = initiative.valueMarkers ?? [];
        const allValueCards = allMarkers.map((marker) =>
          this.valueCardFromMarker(marker, program, initiative),
        );
        const valueCards = allValueCards.filter((card) => this.isCardInSelectedValueFocus(card));
        const focusedMarkerIds = new Set(valueCards.map((card) => card.id));
        const focusedMarkers = allMarkers.filter((marker) => focusedMarkerIds.has(marker.id));
        const selectedMarkers = this.selectLaneMarkers(focusedMarkers);
        const visibleValueCards = selectedMarkers.map((marker) =>
          this.valueCardFromMarker(marker, program, initiative),
        );
        return {
          id: initiative.id,
          programId: program.id,
          programName: program.name,
          programDisplayName: programSlideName(program.name),
          initiativeId: initiative.id,
          initiativeName: initiative.title,
          initiativeDisplayName: initiative.shortTitle || initiative.title,
          businessOutcome: this.initiativeBusinessOutcome(initiative, valueCards),
          primaryMetricLabel: this.rowPrimaryMetricLabel(visibleValueCards, valueCards),
          attentionSignal: this.initiativeAttentionSignal(valueCards),
          summary: this.initiativeRowSummary(valueCards),
          initiativeStatus: initiative.status,
          startDate: initiative.startDate,
          endDate: initiative.endDate,
          valueCards,
          visibleValueCards,
          totalValueCardCount: valueCards.length,
          hiddenValueCardCount: Math.max(0, valueCards.length - visibleValueCards.length),
          statusLabels: [],
          score: this.laneScore(program, initiative, focusedMarkers, parentIds),
          slideRowIndex: -1,
          layout: emptyLaneLayout(),
          programScore: this.programStoryScore(program, programIndex),
          initiativeOrder: initiativeIndex,
          selectedMarkers,
          allMarkers,
          allValueCards,
        };
      }),
    );
  }

  private buildVisibleRows(
    allRows: PresentationTimelineLaneCandidate[],
  ): PresentationTimelineInitiativeRow[] {
    if (this.isConciseAllProgramsPortfolio()) {
      return this.buildVisibleProgramStoryRows(allRows);
    }

    const selected: PresentationTimelineLaneCandidate[] = [];
    const selectedIds = new Set<string>();
    const primaryLaneIds = new Set<string>();
    const selectedCountByProgramId = new Map<string, number>();
    const selectedProgramIds = new Set<string>();
    const maxRowsPerProgram = this.maxVisibleRowsPerProgram();
    const maxProgramGroups = this.budget.maxVisibleProgramGroups;
    const programsByScore = [...this.timeline.programs].sort((a, b) =>
      this.compareProgramsForSlide(a, b),
    );

    for (const program of programsByScore) {
      if (selected.length >= this.effectiveMaxInitiativeRows()) {
        break;
      }
      if (selectedProgramIds.size >= maxProgramGroups) {
        break;
      }
      const bestLane = allRows
        .filter((row) => row.programId === program.id)
        .filter((row) => this.focusedPresetRowAddsClarity(row))
        .sort((a, b) => this.compareLaneCandidates(a, b))[0];
      if (bestLane && !selectedIds.has(bestLane.id)) {
        selected.push(bestLane);
        selectedIds.add(bestLane.id);
        primaryLaneIds.add(bestLane.id);
        selectedCountByProgramId.set(program.id, 1);
        selectedProgramIds.add(program.id);
      }
    }

    for (const row of [...allRows].sort((a, b) => this.compareLaneCandidates(a, b))) {
      if (selected.length >= this.effectiveMaxInitiativeRows()) {
        break;
      }
      if (!selectedIds.has(row.id)) {
        const selectedProgramCount = selectedCountByProgramId.get(row.programId) ?? 0;
        if (!selectedProgramCount && selectedProgramIds.size >= maxProgramGroups) {
          continue;
        }
        if (selectedProgramCount >= maxRowsPerProgram) {
          continue;
        }
        if (!this.focusedPresetRowAddsClarity(row)) {
          continue;
        }
        selected.push(row);
        selectedIds.add(row.id);
        selectedCountByProgramId.set(row.programId, selectedProgramCount + 1);
        selectedProgramIds.add(row.programId);
      }
    }

    const budgetedRows = this.applyValueCardBudgets(selected);

    return budgetedRows
      .filter((row) => row.selectedMarkers.length > 0)
      .sort(
        (a, b) =>
          Number(!primaryLaneIds.has(a.id)) - Number(!primaryLaneIds.has(b.id)) ||
          this.compareLaneCandidates(a, b),
      )
      .map((row) => ({
        ...this.publicRow(row),
        layout: this.buildLaneLayout(row.selectedMarkers),
      }))
      .map((row, index) => ({ ...row, slideRowIndex: index }));
  }

  private buildVisibleProgramStoryRows(
    allRows: PresentationTimelineLaneCandidate[],
  ): PresentationTimelineInitiativeRow[] {
    const rowsByProgramId = new Map<string, PresentationTimelineLaneCandidate[]>();
    for (const row of allRows) {
      const rows = rowsByProgramId.get(row.programId) ?? [];
      rows.push(row);
      rowsByProgramId.set(row.programId, rows);
    }

    const selectedProgramRows: PresentationTimelineLaneCandidate[] = [];
    const programsByScore = [...this.timeline.programs].sort((a, b) =>
      this.compareProgramsForSlide(a, b),
    );

    for (const program of programsByScore) {
      if (selectedProgramRows.length >= this.effectiveMaxInitiativeRows()) {
        break;
      }
      if (selectedProgramRows.length >= this.budget.maxVisibleProgramGroups) {
        break;
      }

      const rows = rowsByProgramId.get(program.id) ?? [];
      if (!rows.some((row) => row.valueCards.length > 0)) {
        continue;
      }

      selectedProgramRows.push(this.programStoryLaneCandidate(program, rows));
    }

    return this.applyValueCardBudgets(selectedProgramRows)
      .sort((a, b) => this.compareLaneCandidates(a, b))
      .map((row) => ({
        ...this.publicRow(row),
        layout: this.buildLaneLayout(row.selectedMarkers),
      }))
      .map((row, index) => ({ ...row, slideRowIndex: index }));
  }

  private programStoryLaneCandidate(
    program: TimelineResponse['programs'][number],
    rows: PresentationTimelineLaneCandidate[],
  ): PresentationTimelineLaneCandidate {
    const valueCards = rows.flatMap((row) => row.valueCards);
    const allValueCards = rows.flatMap((row) => row.allValueCards);
    const allMarkers = rows.flatMap((row) => row.allMarkers);
    const focusedCardIds = new Set(valueCards.map((card) => card.id));
    const focusedMarkers = allMarkers.filter((marker) => focusedCardIds.has(marker.id));
    const selectedMarkers = this.selectLaneMarkers(focusedMarkers);
    const visibleValueCards = selectedMarkers
      .map((marker) => this.cardByMarkerId.get(marker.id))
      .filter((card): card is PresentationTimelineValueCard => Boolean(card));
    const orderedRows = [...rows].sort((a, b) => this.compareLaneCandidates(a, b));
    const businessTheme = this.programBusinessTheme(program);
    const dates = rows.flatMap((row) => [row.startDate, row.endDate].filter(Boolean) as string[]);
    const programScore = this.programStoryScore(program);

    return {
      id: `${program.id}::program-story-lane`,
      programId: program.id,
      programName: program.name,
      programDisplayName: programSlideName(program.name),
      initiativeId: `${program.id}::program-story-lane`,
      initiativeName: program.name,
      initiativeDisplayName: programSlideName(program.name),
      businessOutcome: businessTheme,
      primaryMetricLabel: this.rowPrimaryMetricLabel(visibleValueCards, valueCards),
      attentionSignal: this.initiativeAttentionSignal(valueCards),
      summary: this.initiativeRowSummary(valueCards),
      initiativeStatus: program.status === 'completed' ? 'completed' : 'in_progress',
      startDate: earliestDate(dates) ?? orderedRows[0]?.startDate ?? this.timeWindow.startDate,
      endDate: latestDate(dates) ?? orderedRows[0]?.endDate ?? this.timeWindow.endDate,
      valueCards,
      visibleValueCards,
      totalValueCardCount: valueCards.length,
      hiddenValueCardCount: Math.max(0, valueCards.length - visibleValueCards.length),
      statusLabels: [],
      score:
        programScore +
        orderedRows.reduce(
          (total, row, index) => total + row.score * (index === 0 ? 0.34 : 0.08),
          0,
        ),
      slideRowIndex: -1,
      layout: emptyLaneLayout(),
      programScore,
      initiativeOrder: Math.min(...rows.map((row) => row.initiativeOrder)),
      selectedMarkers,
      allMarkers,
      allValueCards,
    };
  }

  private applyValueCardBudgets(
    rows: PresentationTimelineLaneCandidate[],
  ): PresentationTimelineLaneCandidate[] {
    return this.applyTotalValueCardBudget(this.applySponsorAttentionBudget(rows)).filter(
      (row) => row.selectedMarkers.length > 0,
    );
  }

  private applySponsorAttentionBudget(
    rows: PresentationTimelineLaneCandidate[],
  ): PresentationTimelineLaneCandidate[] {
    const maxAttentionPerProgram = this.budget.maxVisibleSponsorAttentionItemsPerProgram;
    if (maxAttentionPerProgram <= 0) {
      return rows.map((row) =>
        this.withSelectedMarkers(
          row,
          row.selectedMarkers.filter((marker) => !this.isSponsorAttentionBudgetMarker(marker)),
        ),
      );
    }

    const attentionByProgramId = new Map<
      string,
      Array<{ key: string; marker: TimelineMarker; row: PresentationTimelineLaneCandidate }>
    >();
    const requireMaterialAttention = this.isFocusedPortfolioPreset();
    for (const row of rows) {
      for (const marker of row.selectedMarkers) {
        if (!this.isSponsorAttentionBudgetMarker(marker)) {
          continue;
        }
        if (requireMaterialAttention && !this.isMaterialSponsorAttentionMarker(marker)) {
          continue;
        }
        const entries = attentionByProgramId.get(row.programId) ?? [];
        entries.push({ key: this.markerBudgetKey(row, marker), marker, row });
        attentionByProgramId.set(row.programId, entries);
      }
    }

    const allowedAttentionKeys = new Set<string>();
    for (const entries of attentionByProgramId.values()) {
      entries
        .sort((a, b) => this.compareBudgetMarkerEntries(a, b))
        .slice(0, maxAttentionPerProgram)
        .forEach((entry) => allowedAttentionKeys.add(entry.key));
    }

    return rows.map((row) =>
      this.withSelectedMarkers(
        row,
        row.selectedMarkers.filter(
          (marker) =>
            !this.isSponsorAttentionBudgetMarker(marker) ||
            ((!requireMaterialAttention || this.isMaterialSponsorAttentionMarker(marker)) &&
              allowedAttentionKeys.has(this.markerBudgetKey(row, marker))),
        ),
      ),
    );
  }

  private applyTotalValueCardBudget(
    rows: PresentationTimelineLaneCandidate[],
  ): PresentationTimelineLaneCandidate[] {
    const maxVisibleCards = this.budget.maxVisibleValueCards;
    const entries = rows.flatMap((row) =>
      row.selectedMarkers
        .map((marker) => {
          const card = this.cardByMarkerId.get(marker.id);
          return card
            ? {
                key: this.markerBudgetKey(row, marker),
                marker,
                row,
                card,
              }
            : undefined;
        })
        .filter(
          (
            entry,
          ): entry is {
            key: string;
            marker: TimelineMarker;
            row: PresentationTimelineLaneCandidate;
            card: PresentationTimelineValueCard;
          } => Boolean(entry),
        ),
    );
    if (entries.length <= maxVisibleCards) {
      return rows;
    }

    const selectedKeys = new Set(
      selectPresentationValueItems(
        entries.map((entry) => ({
          item: entry.key,
          card: entry.card,
          programId: entry.row.programId,
          rowId: entry.row.id,
        })),
        {
          ...this.valuePriorityOptions(),
          maxItems: maxVisibleCards,
          maxItemsPerRow: this.budget.maxVisibleValueCardsPerRow,
          balanceProgramCoverage: true,
        },
      ).map((entry) => entry.item),
    );

    return rows
      .map((row) =>
        this.withSelectedMarkers(
          row,
          row.selectedMarkers.filter((marker) =>
            selectedKeys.has(this.markerBudgetKey(row, marker)),
          ),
        ),
      )
      .filter((row) => row.selectedMarkers.length > 0);
  }

  private withSelectedMarkers(
    row: PresentationTimelineLaneCandidate,
    selectedMarkers: TimelineMarker[],
  ): PresentationTimelineLaneCandidate {
    const visibleValueCards = selectedMarkers
      .map((marker) => this.cardByMarkerId.get(marker.id))
      .filter((card): card is PresentationTimelineValueCard => Boolean(card));

    return {
      ...row,
      selectedMarkers,
      visibleValueCards,
      hiddenValueCardCount: Math.max(0, row.valueCards.length - visibleValueCards.length),
    };
  }

  private markerBudgetKey(row: PresentationTimelineLaneCandidate, marker: TimelineMarker) {
    return `${row.id}::${marker.id}`;
  }

  private compareBudgetMarkerEntries(
    a: { marker: TimelineMarker; row: PresentationTimelineLaneCandidate },
    b: { marker: TimelineMarker; row: PresentationTimelineLaneCandidate },
  ) {
    return (
      this.budgetMarkerPriority(b.marker) - this.budgetMarkerPriority(a.marker) ||
      this.compareLaneCandidates(a.row, b.row) ||
      this.compareMarkersForSlide(a.marker, b.marker)
    );
  }

  private budgetMarkerPriority(marker: TimelineMarker) {
    const card = this.cardByMarkerId.get(marker.id);
    if (card) {
      return (
        scorePresentationValueItem(card, this.valuePriorityOptions()) +
        this.markerPriority(marker) * 0.12
      );
    }
    const score = clampPresentationValueScore(marker.impactScore);
    return score * 12 + this.markerPriority(marker) * 0.2;
  }

  private isSponsorAttentionBudgetMarker(marker: TimelineMarker) {
    const card = this.cardByMarkerId.get(marker.id);
    return card
      ? this.hasSelectionRole(card, 'sponsor-attention') &&
          !this.hasSelectionRole(card, 'recent-delivered') &&
          !this.hasSelectionRole(card, 'near-term-upcoming')
      : this.markerState(marker) === 'at-risk';
  }

  private isMaterialSponsorAttentionMarker(marker: TimelineMarker) {
    const card = this.cardByMarkerId.get(marker.id);
    return card
      ? this.isHighValueSponsorAttention(card)
      : this.markerState(marker) === 'at-risk' &&
          clampPresentationValueScore(marker.impactScore) >= NEEDLE_MOVER_HIGH_THRESHOLD;
  }

  private maxVisibleRowsPerProgram() {
    const hasExplicitProgramScope = programIdArray(this.filters).length > 0;
    if (this.portfolioPreset === 'all-programs' && !hasExplicitProgramScope) {
      return 1;
    }
    if (this.configuration.density === 'detail') {
      return 3;
    }
    return 2;
  }

  private isConciseAllProgramsPortfolio() {
    return this.portfolioPreset === 'all-programs' && programIdArray(this.filters).length === 0;
  }

  private effectiveMaxInitiativeRows() {
    const conciseCap = this.isConciseAllProgramsPortfolio()
      ? ALL_PROGRAMS_CONCISE_MAX_LANES
      : this.configuration.maxInitiativeRows;
    return Math.min(
      this.configuration.maxInitiativeRows,
      conciseCap,
      this.budget.maxVisibleInitiativeRows,
    );
  }

  private effectiveMaxValueCardsPerInitiative() {
    const conciseCap = this.isConciseAllProgramsPortfolio()
      ? ALL_PROGRAMS_CONCISE_MAX_CARDS_PER_LANE
      : this.configuration.maxValueCardsPerInitiative;
    return Math.min(
      this.configuration.maxValueCardsPerInitiative,
      conciseCap,
      this.budget.maxVisibleValueCardsPerRow,
    );
  }

  private buildProgramGroups(
    candidates: PresentationTimelineLaneCandidate[],
    visibleRowsById: Map<string, PresentationTimelineInitiativeRow>,
  ): PresentationTimelineProgramGroup[] {
    const rowsByProgramId = new Map<string, PresentationTimelineLaneCandidate[]>();
    for (const candidate of candidates) {
      const rows = rowsByProgramId.get(candidate.programId) ?? [];
      rows.push(candidate);
      rowsByProgramId.set(candidate.programId, rows);
    }

    return this.timeline.programs.map((program) => {
      const rows = (rowsByProgramId.get(program.id) ?? []).map(
        (candidate) => visibleRowsById.get(candidate.id) ?? this.publicRow(candidate),
      );
      const valueCards = rows.flatMap((row) => row.valueCards);
      return {
        programId: program.id,
        programName: program.name,
        programDisplayName: programSlideName(program.name),
        businessTheme: this.programBusinessTheme(program),
        businessAreaId: program.businessAreaId,
        sponsorName: program.sponsorName,
        ownerName: program.ownerName,
        rows,
        valueCards,
        summary: this.programSummary(rows, valueCards),
      };
    });
  }

  private buildVisibleProgramGroups(
    programGroups: PresentationTimelineProgramGroup[],
    visibleRows: PresentationTimelineInitiativeRow[],
  ): PresentationTimelineProgramGroup[] {
    const visibleRowOrderById = new Map(visibleRows.map((row, index) => [row.id, index]));
    return programGroups
      .map((group) => {
        const rows = visibleRows.filter((row) => row.programId === group.programId);
        if (!rows.length) {
          return undefined;
        }
        return {
          ...group,
          rows,
          summary: this.programSummary(rows, group.valueCards),
        };
      })
      .filter((group): group is PresentationTimelineProgramGroup => Boolean(group))
      .sort((a, b) => {
        const aOrder = Math.min(...a.rows.map((row) => visibleRowOrderById.get(row.id) ?? 999));
        const bOrder = Math.min(...b.rows.map((row) => visibleRowOrderById.get(row.id) ?? 999));
        return aOrder - bOrder || a.programName.localeCompare(b.programName);
      });
  }

  private publicRow(row: PresentationTimelineLaneCandidate): PresentationTimelineInitiativeRow {
    return {
      id: row.id,
      programId: row.programId,
      programName: row.programName,
      programDisplayName: row.programDisplayName,
      initiativeId: row.initiativeId,
      initiativeName: row.initiativeName,
      initiativeDisplayName: row.initiativeDisplayName,
      businessOutcome: row.businessOutcome,
      primaryMetricLabel: row.primaryMetricLabel,
      attentionSignal: row.attentionSignal,
      summary: row.summary,
      initiativeStatus: row.initiativeStatus,
      startDate: row.startDate,
      endDate: row.endDate,
      valueCards: row.valueCards,
      visibleValueCards: row.visibleValueCards,
      totalValueCardCount: row.totalValueCardCount,
      hiddenValueCardCount: row.hiddenValueCardCount,
      statusLabels: this.rowStatusLabels(row),
      score: row.score,
      slideRowIndex: row.slideRowIndex,
      layout: emptyLaneLayout(),
    };
  }

  private rowStatusLabels(
    row: Pick<
      PresentationTimelineLaneCandidate,
      | 'summary'
      | 'totalValueCardCount'
      | 'hiddenValueCardCount'
      | 'attentionSignal'
      | 'visibleValueCards'
    >,
  ): PresentationTimelineStatusLabel[] {
    if (this.isConciseAllProgramsPortfolio()) {
      return [];
    }

    const labels: PresentationTimelineStatusLabel[] = [];
    if (row.attentionSignal) {
      labels.push({
        id: 'attention',
        label: row.attentionSignal.label,
        tone: row.attentionSignal.tone,
      });
    }
    if (row.hiddenValueCardCount > 0) {
      labels.push({
        id: 'hidden',
        label: `+${row.hiddenValueCardCount} value moments`,
        tone: 'neutral',
      });
    }
    if (row.summary.deliveredCount > 0) {
      labels.push({
        id: 'delivered',
        label: `${row.summary.deliveredCount} delivered`,
        tone: 'validated',
      });
    }
    if (row.summary.upcomingCount > 0) {
      labels.push({
        id: 'upcoming',
        label: `${row.summary.upcomingCount} upcoming`,
        tone: 'forecast',
      });
    }
    labels.push({
      id: 'value-count',
      label: `${row.totalValueCardCount} value item${row.totalValueCardCount === 1 ? '' : 's'}`,
      tone: 'neutral',
    });

    return labels.slice(0, this.budget.maxStatusLabelsPerRow);
  }

  private rowPrimaryMetricLabel(
    visibleValueCards: PresentationTimelineValueCard[],
    fallbackValueCards: PresentationTimelineValueCard[],
  ) {
    const cards = visibleValueCards.length ? visibleValueCards : fallbackValueCards;
    const labels = cards
      .flatMap((card) => card.kpiTags)
      .map((label) => label.trim())
      .filter(Boolean);
    return uniqueLimited(labels, 1)[0] ?? '';
  }

  private programBusinessTheme(program: TimelineResponse['programs'][number]) {
    return truncate(
      program.objective || program.description || program.strategicTheme || 'Program value theme',
      116,
    );
  }

  private initiativeBusinessOutcome(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    valueCards: PresentationTimelineValueCard[],
  ) {
    const topCard = [...valueCards].sort(
      (a, b) =>
        b.valueScore - a.valueScore ||
        dateDistanceFromToday(a.date, this.todayIso) - dateDistanceFromToday(b.date, this.todayIso),
    )[0];
    return truncate(
      topCard?.businessValue ||
        initiative.description ||
        initiative.beneficiarySummary ||
        'Business outcome pending',
      104,
    );
  }

  private initiativeRowSummary(valueCards: PresentationTimelineValueCard[]) {
    const deliveredCount = valueCards.filter((card) =>
      this.hasSelectionRole(card, 'recent-delivered'),
    ).length;
    const upcomingCount = valueCards.filter((card) =>
      this.hasSelectionRole(card, 'near-term-upcoming'),
    ).length;
    const attentionNeededCount = valueCards.filter((card) =>
      this.cardNeedsRowAttention(card),
    ).length;
    return {
      deliveredCount,
      upcomingCount,
      attentionNeededCount,
    };
  }

  private cardNeedsRowAttention(card: PresentationTimelineValueCard) {
    const sponsorActionNeeded = [
      'Escalate',
      'Unblock',
      'Fund',
      'De-scope',
      'Assign owner',
    ].includes(card.leadershipAction);
    const validationActionNeeded =
      card.status !== 'delivered' &&
      ['Validate', 'Refresh evidence'].includes(card.leadershipAction);
    return (
      card.status === 'atRisk' ||
      card.status === 'needsValidation' ||
      card.visualState === 'at-risk' ||
      card.visualState === 'evidence-needed' ||
      sponsorActionNeeded ||
      validationActionNeeded
    );
  }

  private initiativeAttentionSignal(
    valueCards: PresentationTimelineValueCard[],
  ): PresentationTimelineInitiativeRow['attentionSignal'] {
    if (
      valueCards.some(
        (card) =>
          card.status === 'atRisk' ||
          card.visualState === 'at-risk' ||
          card.leadershipAction === 'Escalate' ||
          card.leadershipAction === 'Unblock' ||
          card.leadershipAction === 'Fund' ||
          card.leadershipAction === 'De-scope' ||
          card.leadershipAction === 'Assign owner',
      )
    ) {
      return { label: 'Needs decision', tone: 'at-risk' };
    }
    if (
      valueCards.some(
        (card) =>
          card.status === 'needsValidation' ||
          card.visualState === 'evidence-needed' ||
          card.leadershipAction === 'Validate' ||
          card.leadershipAction === 'Refresh evidence',
      )
    ) {
      return { label: 'Watch', tone: 'evidence-needed' };
    }
    return undefined;
  }

  private valueCardFromMarker(
    marker: TimelineMarker,
    program: TimelineResponse['programs'][number],
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
  ): PresentationTimelineValueCard {
    const existing = this.cardByMarkerId.get(marker.id);
    if (existing) {
      return existing;
    }

    const decision = this.markerDecision(marker);
    const visualState = this.markerState(marker);
    const status = this.valueStatus(marker, visualState);
    const evidenceReadinessLabel = this.markerReadinessCue(marker);
    const readinessStatusLabel = this.executiveReadinessStatusLabel(decision.validationState);
    const valueScore = clampPresentationValueScore(marker.impactScore);
    const highImpact = valueScore >= NEEDLE_MOVER_HIGH_THRESHOLD;
    const selectionRoles = this.selectionRolesForValue({
      date: marker.startDate,
      status,
      visualState,
      leadershipAction: decision.action,
      evidenceReadinessLabel,
      readinessStatusLabel,
      valueScore,
      highImpact,
    });
    // Presentation value score maps the existing Impact Index / Needle Mover score
    // from the timeline marker into the slide-only 1.0-10.0 badge. Missing
    // source scores use a neutral display fallback so export cards remain
    // renderable; the badge is a prioritization cue, not ROI math, KPI movement,
    // or a derived financial value.
    const title = this.presentationCardTitle(marker, decision);
    const businessValue = this.presentationCardBusinessValue(marker, decision);
    const sourceProofCaveatLabel = this.sourceProofCaveatLabel(marker, status);
    const card: PresentationTimelineValueCard = {
      id: marker.id,
      title,
      shortDescription: this.presentationCardShortDescription(title, businessValue),
      businessValue,
      valueScore,
      valueScoreLabel: formatNeedleMoverScore(valueScore),
      status,
      statusLabel: this.presentationValueStatusLabel(marker, status, sourceProofCaveatLabel),
      sourceProofCaveatLabel,
      visualState,
      date: marker.startDate,
      initiativeId: initiative.id,
      initiativeName: initiative.shortTitle || initiative.title,
      programId: program.id,
      programName: program.name,
      categoryTags: [marker.valueCategoryName].filter(Boolean),
      kpiTags: (marker.kpis ?? [])
        .map((kpi) => kpi.kpiName || kpi.kpiKey || kpi.id)
        .filter(Boolean)
        .slice(0, 3),
      evidenceReadinessLabel,
      readinessStatusLabel,
      compactDisplayLabel: this.markerLabel(marker),
      selectionRoles,
      primarySelectionRole: primarySelectionRoleForStatus(selectionRoles, status),
      decisionNeeded: decision.decisionNeeded,
      leadershipAction: decision.action,
      highImpact,
    };
    this.cardByMarkerId.set(marker.id, card);
    return card;
  }

  private presentationCardTitle(marker: TimelineMarker, decision: TimelineMarkerDecision) {
    return getPresentationValueTitle({
      marker,
      decision,
      maxTitleLength: this.budget.maxTitleCharactersPerCard,
      preferBusinessOutcomeTitle: this.usesOutcomeFirstCardCopy(),
    });
  }

  private presentationCardBusinessValue(marker: TimelineMarker, decision: TimelineMarkerDecision) {
    return getPresentationBusinessValue({
      marker,
      decision,
      maxBusinessValueLength: this.budget.maxBusinessValueCharactersPerCard,
    });
  }

  private presentationValueStatusLabel(
    marker: TimelineMarker,
    status: PresentationTimelineValueStatus,
    sourceProofCaveatLabel = '',
  ) {
    if (this.financeReviewStatusApplies(marker, status)) {
      return 'Finance review';
    }
    if (sourceProofCaveatLabel && status !== 'atRisk') {
      return 'Source proof';
    }
    return valueStatusLabel(status);
  }

  private financeReviewStatusApplies(
    marker: TimelineMarker,
    status: PresentationTimelineValueStatus,
  ) {
    if (status === 'delivered' || status === 'atRisk') {
      return false;
    }

    const text = this.financeReviewText(marker);
    const hasFinanceSignal = presentationTextHasAny(text, [
      'finance',
      'financial',
      'working capital',
      'capital release',
      'cash release',
      'cost savings',
      'carrying cost',
      'inventory exposure',
      'forecast savings',
      'forecasted savings',
    ]);
    const hasPendingPosture = presentationTextHasAny(text, [
      'forecast',
      'forecasted',
      'pending',
      'review',
      'validation',
      'validate',
      'validated',
      'not realized',
      'before treating',
    ]);
    const hasMaterialContext = presentationTextHasAny(text, [
      'spare',
      'spares',
      'service parts',
      'inventory',
      'material',
      'supplier',
      'shortage',
      'mrb',
      'bfe',
      'buffer',
      'procurement',
    ]);

    return hasFinanceSignal && hasPendingPosture && hasMaterialContext;
  }

  private sourceProofCaveatLabel(
    marker: TimelineMarker,
    status: PresentationTimelineValueStatus,
  ) {
    if (status === 'delivered' || this.isRealizedMarker(marker)) {
      return '';
    }

    const text = this.financeReviewText(marker);
    const rule = SOURCE_PROOF_RULES.find((candidate) =>
      presentationTextHasAny(text, candidate.contextTerms),
    );

    if (!rule) {
      return '';
    }

    const hasConfirmedSource = presentationTextHasAny(text, rule.sourceSystemTerms);
    const hasPendingProofPosture =
      !this.hasEvidenceSignal(marker) ||
      !hasConfirmedSource ||
      presentationTextHasAny(text, SOURCE_PROOF_PENDING_TERMS);

    return hasPendingProofPosture ? rule.caveatLabel : '';
  }

  private financeReviewText(marker: TimelineMarker) {
    const claimText = (marker.contributionClaims ?? []).flatMap((claim) => [
      claim.claimSummary,
      claim.valueHypothesis,
      claim.leadershipInterpretation,
      claim.realizationStatus,
      claim.confidence,
      claim.assumptionNotes,
      claim.dependencyNotes,
      claim.reviewNotes,
      ...(claim.evidenceSignals ?? []).flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.displayValue,
        signal.displayDelta,
        signal.sourceLabel,
        signal.sourceSystem,
        signal.timeWindow,
        signal.nextProofStep,
        signal.notes,
      ]),
    ]);

    return [
      marker.title,
      marker.outcomeStatement,
      marker.technicalInputSummary,
      marker.valueCategoryName,
      marker.impactLabel,
      marker.confidenceLevel,
      marker.evidenceSummary,
      marker.notes,
      ...(marker.kpis ?? []).flatMap((kpi) => [
        kpi.kpiName,
        kpi.kpiKey,
        kpi.description,
        kpi.unitOfMeasure,
      ]),
      ...claimText,
    ]
      .filter(Boolean)
      .join(' ');
  }

  private presentationCardShortDescription(title: string, businessValue: string) {
    return title || businessValue;
  }

  private usesOutcomeFirstCardCopy() {
    return (
      this.portfolioPreset === 'manufacturing' ||
      this.portfolioPreset === 'supply-chain' ||
      this.portfolioPreset === 'engineering' ||
      this.portfolioPreset === 'customer-support'
    );
  }

  private buildLaneLayout(markers: TimelineMarker[]): PresentationTimelineLaneLayout {
    const cardWidthPercent = this.presentationCardWidthPercent();
    const layout = buildTimelineDensityLayout(markers, {
      startDate: this.timeWindow.startDate,
      endDate: this.timeWindow.endDate,
      view: this.timeWindow.view,
      preset: this.filters.preset ?? 'presentation',
      labelsEnabled: true,
      presentation: true,
      presentationHorizon: this.mode,
      presentationCardWidthPercent: cardWidthPercent,
      markerPriority: (marker) => this.markerPriority(marker),
    });
    const rawNodes = layout.nodes.map((node) => this.presentationNode(node));
    const cardLayout = layoutPresentationCards(
      rawNodes.map((node) => ({
        id: node.id,
        anchorLeft: node.left,
        priority: node.priority,
        itemCount: node.kind === 'cluster' ? node.valueCards.length : 1,
        item: node,
      })),
      {
        regularCardWidthPercent: cardWidthPercent,
        compactCardWidthPercent: this.presentationCompactCardWidthPercent(cardWidthPercent),
        maxRegularLanes: this.presentationCardLaneLimit(),
        maxCompactLanes: this.presentationCardLaneLimit(),
        regularTopPx: 2,
        regularLaneHeightPx: 44,
        regularCardHeightPx: 42,
        compactTopPx: 2,
        compactLaneHeightPx: 38,
        compactCardHeightPx: 38,
      },
    );
    const nodes = cardLayout.items.map((item) => this.presentationNodeFromLayout(item));
    const clusteredEventCount = nodes.reduce(
      (count, node) => count + (node.kind === 'cluster' ? node.valueCards.length : 0),
      0,
    );
    return {
      nodes,
      density: layout.density,
      lanes: cardLayout.laneCount,
      hasClusters: nodes.some((node) => node.kind === 'cluster'),
      hasSuppressedLabels: layout.hasSuppressedLabels || cardLayout.collapsedItemCount > 0,
      visibleEventCount: layout.visibleEventCount,
      clusteredEventCount,
    };
  }

  private presentationCardWidthPercent() {
    if (this.isConciseAllProgramsPortfolio()) {
      return 26;
    }
    if (this.mode === 'near-term') {
      return 24;
    }
    if (this.mode === 'strategic') {
      return 16;
    }
    return 20;
  }

  private presentationCompactCardWidthPercent(cardWidthPercent: number) {
    if (this.isConciseAllProgramsPortfolio()) {
      return cardWidthPercent;
    }
    if (
      this.portfolioPreset === 'all-programs' ||
      this.configuration.density === 'executive-concise'
    ) {
      return Math.max(16, Math.round(cardWidthPercent * 0.8 * 10) / 10);
    }
    return Math.max(16, Math.round(cardWidthPercent * 0.78 * 10) / 10);
  }

  private presentationCardLaneLimit() {
    // All Programs is a concise portfolio story and groups aggressively.
    // Focused presets may use two dedicated callout lanes so two material
    // value cards can remain readable without squeezing into the same row slot.
    return this.isConciseAllProgramsPortfolio() ? 1 : 2;
  }

  private presentationNodeFromLayout(
    item: PresentationCardLayoutItem<PresentationTimelineVisualNode>,
  ): PresentationTimelineVisualNode {
    if (item.kind === 'collapsed') {
      return this.collapsedPresentationNode(item);
    }
    return this.applyPresentationCardPlacement(item.item, item);
  }

  private applyPresentationCardPlacement(
    node: PresentationTimelineVisualNode,
    item: PresentationCardLayoutItem<PresentationTimelineVisualNode>,
  ): PresentationTimelineVisualNode {
    return {
      ...node,
      anchorLeft: item.anchorLeft,
      left: item.left,
      lane: item.lane,
      cardTop: item.top,
      cardWidth: item.width,
      compact: item.compact,
      connectorLeft: item.connectorLeft,
      connectorWidth: item.connectorWidth,
      connectorTop: item.connectorTop,
      anchorTop: item.anchorTop,
      layoutMode: item.compact ? 'compact' : 'regular',
    };
  }

  private collapsedPresentationNode(
    item: Extract<
      PresentationCardLayoutItem<PresentationTimelineVisualNode>,
      { kind: 'collapsed' }
    >,
  ): PresentationTimelineVisualNode {
    const sourceNodes = item.sourceItems;
    const valueCards = sourceNodes.flatMap((node) =>
      node.kind === 'cluster' ? node.valueCards : [node.valueCard],
    );
    const representativeNode = [...sourceNodes].sort(
      (a, b) => b.priority - a.priority || a.left - b.left || a.id.localeCompare(b.id),
    )[0];
    const representativeCard =
      representativeNode?.kind === 'cluster'
        ? representativeNode.representativeCard
        : (representativeNode?.valueCard ?? valueCards[0]);
    const groupedCard = this.groupedValueCard(valueCards, representativeCard);
    return {
      kind: 'cluster',
      id: item.id,
      valueCards,
      representativeCard: groupedCard,
      anchorLeft: item.anchorLeft,
      left: item.left,
      lane: item.lane,
      cardTop: item.top,
      cardWidth: item.width,
      compact: true,
      connectorLeft: item.connectorLeft,
      connectorWidth: item.connectorWidth,
      connectorTop: item.connectorTop,
      anchorTop: item.anchorTop,
      layoutMode: 'collapsed',
      priority: item.priority,
      showLabel: false,
      visualState: groupedCard.visualState,
      title: `+${valueCards.length} value moments near ${formatDisplayDate(representativeCard.date)}`,
      tooltip: this.groupedCardTooltip(valueCards, groupedCard, representativeCard.date),
      highImpactCount: valueCards.filter((card) => card.highImpact).length,
      recentCount: valueCards.filter((card) => card.status === 'delivered').length,
      upcomingCount: valueCards.filter((card) => card.status === 'upcoming').length,
    };
  }

  private presentationNode(node: TimelineDensityNode): PresentationTimelineVisualNode {
    if (node.kind === 'cluster') {
      const valueCards = node.markers.map((marker) => this.cardByMarkerId.get(marker.id)!);
      const representativeCard = this.cardByMarkerId.get(node.representative.id)!;
      const groupedCard = this.groupedValueCard(valueCards, representativeCard);
      return {
        kind: 'cluster',
        id: node.id,
        valueCards,
        representativeCard: groupedCard,
        anchorLeft: node.left,
        left: node.left,
        lane: node.lane,
        cardTop: 2,
        cardWidth: this.presentationCardWidthPercent(),
        compact: false,
        connectorLeft: node.left,
        connectorWidth: 0,
        connectorTop: 31,
        anchorTop: 29,
        layoutMode: 'regular',
        priority: node.priority,
        showLabel: node.showLabel,
        visualState: groupedCard.visualState,
        title: `${node.markers.length} value moments: ${node.summaryLabel}`,
        tooltip: this.groupedCardTooltip(valueCards, groupedCard, node.representative.startDate),
        highImpactCount: node.highImpactCount,
        recentCount: node.recentCount,
        upcomingCount: node.upcomingCount,
      };
    }
    const valueCard = this.cardByMarkerId.get(node.marker.id)!;
    return {
      kind: 'card',
      id: node.id,
      valueCard,
      anchorLeft: node.left,
      left: node.left,
      lane: node.lane,
      cardTop: 2,
      cardWidth: this.presentationCardWidthPercent(),
      compact: false,
      connectorLeft: node.left,
      connectorWidth: 0,
      connectorTop: 31,
      anchorTop: 29,
      layoutMode: 'regular',
      priority: node.priority,
      showLabel: node.showLabel,
      visualState: valueCard.visualState,
      highImpact: valueCard.highImpact,
      title: valueCard.title,
      tooltip: valueCard.decisionNeeded,
    };
  }

  private groupedValueCard(
    valueCards: PresentationTimelineValueCard[],
    fallbackCard: PresentationTimelineValueCard,
  ): PresentationTimelineValueCard {
    const groupedCards = valueCards.length ? valueCards : [fallbackCard];
    const strongestCard = strongestGroupedCard(groupedCards, fallbackCard, this.todayIso);
    // Grouped slide cards follow the same priority convention as the individual
    // card layout: keep the strongest moment visible by showing the highest
    // existing Impact Index score. This avoids invented average precision while
    // still making the grouped card PowerPoint-readable.
    const valueScore = highestGroupedScore(groupedCards);
    const status = groupedCardStatus(groupedCards);
    const visualState = mergedCardState(groupedCards);
    const groupedCopy = presentationGroupedValueMomentCopy(groupedCards, status);
    const readinessLabel = groupedReadinessLabel(groupedCards, visualState);
    const selectionRoles = uniqueSelectionRoles(
      groupedCards.flatMap((card) => card.selectionRoles),
    );

    return {
      ...strongestCard,
      id: `grouped-${strongestCard.id}-${groupedCards.length}`,
      title: groupedCopy.title,
      shortDescription: groupedCopy.theme,
      businessValue: groupedCopy.businessValue,
      valueScore,
      valueScoreLabel: formatNeedleMoverScore(valueScore),
      status,
      statusLabel: valueStatusLabel(status),
      visualState,
      categoryTags: uniqueLimited(
        groupedCards.flatMap((card) => card.categoryTags),
        3,
      ),
      kpiTags: uniqueLimited(
        groupedCards.flatMap((card) => card.kpiTags),
        3,
      ),
      evidenceReadinessLabel: readinessLabel,
      readinessStatusLabel: readinessLabel,
      compactDisplayLabel: `${groupedCopy.title} ${formatNeedleMoverScore(valueScore)}`,
      selectionRoles,
      primarySelectionRole: primarySelectionRoleForStatus(selectionRoles, status),
      decisionNeeded: groupedDecisionNeeded(groupedCards, status),
      leadershipAction: groupedLeadershipAction(groupedCards),
      highImpact: groupedCards.some(
        (card) => card.highImpact || card.valueScore >= NEEDLE_MOVER_HIGH_THRESHOLD,
      ),
    };
  }

  private groupedCardTooltip(
    valueCards: PresentationTimelineValueCard[],
    groupedCard: PresentationTimelineValueCard,
    anchorDate: string,
  ) {
    return `${valueMomentCountLabel(valueCards.length)} grouped near ${formatDisplayDate(
      anchorDate,
    )}: ${groupedCard.businessValue} | top score ${groupedCard.valueScoreLabel}`;
  }

  private buildLegendItems(
    rows: PresentationTimelineInitiativeRow[],
  ): PresentationTimelineLegendItem[] {
    const visibleCards = rows.flatMap((row) => row.visibleValueCards);
    const hasAttention = visibleCards.some((card) => this.isAttentionCard(card));
    const hasValidation = visibleCards.some((card) => card.status === 'needsValidation');
    const hasGrouped =
      rows.some((row) => row.hiddenValueCardCount > 0) ||
      rows.some((row) => row.layout.nodes.some((node) => node.kind === 'cluster'));

    const items: PresentationTimelineLegendItem[] = [
      { id: 'duration', label: 'Initiative duration', icon: 'duration' },
      { id: 'score', label: 'Value score 1.0-10.0', icon: 'score', text: '8.5' },
      {
        id: 'delivered',
        label: 'Recent / delivered value',
        icon: 'state',
        state: 'validated',
      },
      {
        id: 'upcoming',
        label: 'Upcoming / forecast value',
        icon: 'state',
        state: 'forecast',
      },
    ];
    if (hasAttention) {
      items.push({
        id: 'attention',
        label: 'Needs decision',
        icon: 'state',
        state: 'at-risk',
      });
    } else if (hasValidation) {
      items.push({
        id: 'validation',
        label: 'Watch',
        icon: 'state',
        state: 'evidence-needed',
      });
    }
    if (hasGrouped) {
      items.push({ id: 'grouped', label: 'Grouped value moments', icon: 'cluster', text: '+N' });
    }

    return items.slice(0, this.budget.maxLegendItems);
  }

  private buildSummary(input: {
    allCards: PresentationTimelineValueCard[];
    allTimelineCards: PresentationTimelineValueCard[];
    visibleCards: PresentationTimelineValueCard[];
    visibleInitiativeCount: number;
    hiddenInitiativeCount: number;
    hiddenValueItemCount: number;
    callouts: PresentationTimelineCallout[];
  }): PresentationTimelineSummary {
    const summaryCards = input.visibleCards;
    const deliveredCount = summaryCards.filter((card) =>
      this.hasSelectionRole(card, 'recent-delivered'),
    ).length;
    const upcomingCount = summaryCards.filter((card) =>
      this.hasSelectionRole(card, 'near-term-upcoming'),
    ).length;
    const atRiskCount = summaryCards.filter((card) => card.status === 'atRisk').length;
    const needsValidationCount = summaryCards.filter(
      (card) => card.status === 'needsValidation',
    ).length;
    const evidenceReadyCount = summaryCards.filter((card) =>
      /evidence ready|validated|reviewed/i.test(
        `${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
      ),
    ).length;
    const sponsorAttentionCount = summaryCards.filter((card) =>
      this.hasSelectionRole(card, 'sponsor-attention'),
    ).length;
    const financeReviewValueCardCount = summaryCards.filter(isFinanceReviewValueCard).length;
    const sourceProofValueCardCount = summaryCards.filter(isSourceProofValueCard).length;
    const kpiMetricGapValueCardCount = summaryCards.filter(isKpiMetricGapValueCard).length;
    const readinessStatusLabels = countLabels(
      summaryCards.map((card) => card.evidenceReadinessLabel),
    );
    const focusChips = this.buildFocusChips({
      deliveredCount,
      upcomingCount,
      sponsorAttentionCount,
    });
    const hiddenCardIds = new Set(input.visibleCards.map((card) => card.id));
    const selectedFocusCardIds = new Set(input.allCards.map((card) => card.id));
    const highValueAttentionCards = input.allTimelineCards.filter((card) =>
      this.isHighValueSponsorAttentionCard(card),
    );
    const hiddenSponsorAttentionCount = highValueAttentionCards.filter(
      (card) => !hiddenCardIds.has(card.id),
    ).length;
    const filteredSponsorAttentionCount = highValueAttentionCards.filter(
      (card) => !selectedFocusCardIds.has(card.id),
    ).length;
    const hiddenCards = input.allCards.filter((card) => !hiddenCardIds.has(card.id));
    const overloaded = this.isOverloadedSummary({
      hiddenInitiativeCount: input.hiddenInitiativeCount,
      hiddenValueItemCount: input.hiddenValueItemCount,
      visibleValueItemCount: input.visibleCards.length,
    });
    const overloadRecommendation = overloaded
      ? 'Large result compressed for one-page export; use Executive concise density or a narrower portfolio preset for a cleaner briefing.'
      : '';
    const overflowSummary = this.overflowSummary({
      hiddenInitiativeCount: input.hiddenInitiativeCount,
      hiddenValueItemCount: input.hiddenValueItemCount,
      hiddenCards,
    });
    const footerAdvisory = this.footerAdvisory({
      filteredSponsorAttentionCount,
      overloaded,
    });

    return {
      programCount: this.timeline.programs.length,
      initiativeCount: this.timeline.programs.reduce(
        (total, program) => total + program.initiatives.length,
        0,
      ),
      visibleInitiativeCount: input.visibleInitiativeCount,
      valueItemCount: input.allCards.length,
      visibleValueItemCount: input.visibleCards.length,
      deliveredCount,
      upcomingCount,
      atRiskCount,
      needsValidationCount,
      evidenceReadyCount,
      sponsorAttentionCount,
      financeReviewValueCardCount,
      financeReviewFooterNote: financeReviewFooterNote(financeReviewValueCardCount),
      sourceProofValueCardCount,
      sourceProofFooterNote: sourceProofFooterNote(summaryCards.filter(isSourceProofValueCard)),
      kpiMetricGapValueCardCount,
      kpiMetricGapFooterNote: kpiMetricGapFooterNote(kpiMetricGapValueCardCount),
      hiddenInitiativeCount: input.hiddenInitiativeCount,
      hiddenValueItemCount: input.hiddenValueItemCount,
      recentDeliveredValueSummary: this.summaryFromCallout(input.callouts[0]),
      nearTermUpcomingValueSummary: this.summaryFromCallout(input.callouts[1]),
      sponsorAttentionSummary: this.summaryFromCallout(input.callouts[2]),
      overallValueCounts: [
        { id: 'delivered', label: 'Delivered', count: deliveredCount },
        { id: 'upcoming', label: 'Upcoming', count: upcomingCount },
        { id: 'at-risk', label: 'Needs decision', count: atRiskCount },
        { id: 'needs-validation', label: 'Watch', count: needsValidationCount },
      ],
      readinessStatusLabels,
      callouts: input.callouts,
      focusChips,
      overflowSummary,
      footerAdvisory,
      emptyState: this.emptyState({
        allTimelineCards: input.allTimelineCards,
        selectedFocusCards: input.allCards,
        visibleCards: input.visibleCards,
        filteredSponsorAttentionCount,
      }),
      overloaded,
      overloadRecommendation,
      hiddenSponsorAttentionCount,
      filteredSponsorAttentionCount,
    };
  }

  private buildValueCallouts(
    cards: PresentationTimelineValueCard[],
  ): PresentationTimelineCallout[] {
    const delivered = this.topCalloutCard(cards, 'delivered');
    const deliveredIds = new Set([delivered?.id].filter((id): id is string => Boolean(id)));
    const upcoming = this.topCalloutCard(cards, 'upcoming', deliveredIds);
    const attention = this.topCalloutCard(
      cards,
      'attention',
      new Set([delivered?.id, upcoming?.id].filter((id): id is string => Boolean(id))),
    );
    return [
      this.buildValueCallout({
        id: 'recently-delivered',
        label: this.calloutLabel('recently-delivered'),
        card: delivered,
        fallbackTitle: delivered ? delivered.title : this.emptyCalloutTitle('recently-delivered'),
        fallbackDetail: delivered
          ? delivered.evidenceReadinessLabel
          : this.emptyCalloutDetail('recently-delivered'),
        fallbackReadinessLabel: delivered ? delivered.evidenceReadinessLabel : 'Needs value moment',
        count: cards.filter((card) => this.hasSelectionRole(card, 'recent-delivered')).length,
        tone: delivered ? 'positive' : 'neutral',
        state: delivered ? delivered.visualState : 'neutral',
      }),
      this.buildValueCallout({
        id: 'coming-next',
        label: this.calloutLabel('coming-next'),
        card: upcoming,
        fallbackTitle: upcoming ? upcoming.title : this.emptyCalloutTitle('coming-next'),
        fallbackDetail: upcoming
          ? upcoming.evidenceReadinessLabel
          : this.emptyCalloutDetail('coming-next'),
        fallbackReadinessLabel: upcoming ? upcoming.evidenceReadinessLabel : 'Needs value moment',
        count: cards.filter((card) => this.hasSelectionRole(card, 'near-term-upcoming')).length,
        tone: upcoming
          ? upcoming.visualState === 'evidence-needed'
            ? 'warning'
            : 'neutral'
          : 'neutral',
        state: upcoming ? upcoming.visualState : 'neutral',
      }),
      this.buildValueCallout({
        id: 'decision-needed',
        label: this.calloutLabel('decision-needed'),
        card: attention,
        fallbackTitle: attention
          ? attention.title
          : cards.some((card) => this.hasSelectionRole(card, 'sponsor-attention'))
            ? this.valueMomentsNeedAttentionTitle()
            : this.emptyCalloutTitle('decision-needed'),
        fallbackDetail: attention
          ? attention.decisionNeeded
          : cards.some((card) => this.hasSelectionRole(card, 'sponsor-attention'))
            ? this.valueMomentsNeedAttentionDetail()
            : this.emptyCalloutDetail('decision-needed'),
        fallbackReadinessLabel:
          attention || cards.some((card) => card.status === 'atRisk')
            ? 'Needs decision'
            : cards.some((card) => this.hasSelectionRole(card, 'needs-validation'))
              ? 'Watch'
              : 'Delivered',
        count: cards.filter((card) => this.hasSelectionRole(card, 'sponsor-attention')).length,
        tone: attention
          ? attention.visualState === 'at-risk'
            ? 'critical'
            : 'warning'
          : 'positive',
        state: attention ? attention.visualState : 'neutral',
      }),
    ].slice(0, this.budget.maxHeaderMetricCards);
  }

  private buildValueCallout(input: {
    id: string;
    label: string;
    card?: PresentationTimelineValueCard;
    fallbackTitle: string;
    fallbackDetail: string;
    fallbackReadinessLabel: string;
    count: number;
    tone: BriefingTone;
    state: MarkerState | 'neutral';
  }): PresentationTimelineCallout {
    const countLabel = valueMomentCountLabel(input.count);
    if (!input.card) {
      return {
        id: input.id,
        label: input.label,
        title: input.fallbackTitle,
        detail: input.fallbackDetail,
        count: input.count,
        countLabel,
        readinessLabel: input.fallbackReadinessLabel,
        tone: input.tone,
        state: input.state,
      };
    }
    const readinessLabel = this.calloutReadinessLabel(input.card, input.id);
    return {
      id: input.id,
      label: input.label,
      title: input.card.title,
      detail: this.calloutDetail(input.card, input.id, readinessLabel),
      count: input.count,
      countLabel,
      readinessLabel,
      tone: input.tone,
      state: input.state,
    };
  }

  private calloutLabel(id: PresentationTimelineCallout['id']) {
    if (this.portfolioPreset === 'manufacturing') {
      const labels: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'Recent Build Value',
        'coming-next': 'Near-Term Build Value',
        'decision-needed': 'Build / Readiness Attention',
      };
      return labels[id];
    }
    if (this.portfolioPreset === 'supply-chain') {
      const labels: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'Recent Supply Value',
        'coming-next': 'Near-Term Supply Value',
        'decision-needed': 'Supply Attention',
      };
      return labels[id];
    }
    if (this.portfolioPreset === 'engineering') {
      const labels: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'Recent Engineering Value',
        'coming-next': 'Near-Term Engineering Value',
        'decision-needed': 'Engineering Attention',
      };
      return labels[id];
    }
    if (this.portfolioPreset === 'customer-support') {
      const labels: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'Recent Support Value',
        'coming-next': 'Near-Term Service Value',
        'decision-needed': 'Support Attention',
      };
      return labels[id];
    }
    const labels: Record<PresentationTimelineCallout['id'], string> = {
      'recently-delivered': 'Recently Delivered',
      'coming-next': 'Near-Term Value',
      'decision-needed': 'Sponsor Attention',
    };
    return labels[id];
  }

  private emptyCalloutTitle(id: PresentationTimelineCallout['id']) {
    if (this.portfolioPreset === 'manufacturing') {
      const titles: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'No recent manufacturing value in scope',
        'coming-next': 'No near-term build value in scope',
        'decision-needed': 'No build readiness action surfaced',
      };
      return titles[id];
    }
    if (this.portfolioPreset === 'supply-chain') {
      const titles: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'No recent supply-chain value in scope',
        'coming-next': 'No near-term supply value in scope',
        'decision-needed': 'No shortage or supply validation action surfaced',
      };
      return titles[id];
    }
    if (this.portfolioPreset === 'engineering') {
      const titles: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'No recent engineering value in scope',
        'coming-next': 'No near-term engineering value in scope',
        'decision-needed': 'No engineering blocker or validation action surfaced',
      };
      return titles[id];
    }
    if (this.portfolioPreset === 'customer-support') {
      const titles: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered': 'No recent support value in scope',
        'coming-next': 'No near-term service value in scope',
        'decision-needed': 'No AOG or support validation action surfaced',
      };
      return titles[id];
    }
    const titles: Record<PresentationTimelineCallout['id'], string> = {
      'recently-delivered': 'No recent delivered value in scope',
      'coming-next': 'No near-term value in scope',
      'decision-needed': 'No sponsor action surfaced',
    };
    return titles[id];
  }

  private emptyCalloutDetail(id: PresentationTimelineCallout['id']) {
    if (this.portfolioPreset === 'manufacturing') {
      const details: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered':
          'Widen scope to include delivered build, inspection, or shop-floor value moments.',
        'coming-next':
          'Widen scope to include upcoming manufacturing readiness or throughput value.',
        'decision-needed':
          'Current manufacturing value moments show no urgent build or readiness blocker.',
      };
      return details[id];
    }
    if (this.portfolioPreset === 'supply-chain') {
      const details: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered':
          'Widen scope to include delivered material, supplier, inventory, or spares value moments.',
        'coming-next':
          'Widen scope to include upcoming material readiness, part availability, or supply recovery value.',
        'decision-needed':
          'Current supply-chain value moments show no urgent shortage, validation, or working-capital blocker.',
      };
      return details[id];
    }
    if (this.portfolioPreset === 'engineering') {
      const details: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered':
          'Widen scope to include delivered disposition, engineering-response, or digital-thread value moments.',
        'coming-next':
          'Widen scope to include upcoming engineering response, change-flow, or service-engineering value.',
        'decision-needed':
          'Current engineering value moments show no urgent disposition, validation, or production-blocker action.',
      };
      return details[id];
    }
    if (this.portfolioPreset === 'customer-support') {
      const details: Record<PresentationTimelineCallout['id'], string> = {
        'recently-delivered':
          'Widen scope to include delivered AOG, MRO, field-response, or support-confidence value moments.',
        'coming-next':
          'Widen scope to include upcoming return-to-service, service recovery, spares, or escalation value.',
        'decision-needed':
          'Current support value moments show no urgent AOG, validation, escalation, or service blocker.',
      };
      return details[id];
    }
    const details: Record<PresentationTimelineCallout['id'], string> = {
      'recently-delivered': 'Widen scope to include delivered value moments.',
      'coming-next': 'Widen scope to include upcoming value moments.',
      'decision-needed': 'Current value moments are reviewable with no urgent blocker surfaced.',
    };
    return details[id];
  }

  private valueMomentsNeedAttentionTitle() {
    if (this.portfolioPreset === 'supply-chain') {
      return 'Supply-chain value moments need attention';
    }
    if (this.portfolioPreset === 'engineering') {
      return 'Engineering value moments need attention';
    }
    if (this.portfolioPreset === 'customer-support') {
      return 'Support value moments need attention';
    }
    return this.portfolioPreset === 'manufacturing'
      ? 'Manufacturing value moments need attention'
      : 'Value moments need attention';
  }

  private valueMomentsNeedAttentionDetail() {
    if (this.portfolioPreset === 'supply-chain') {
      return 'Shortage, supplier, inventory, spares, or validation attention is needed before the story is board-ready.';
    }
    if (this.portfolioPreset === 'engineering') {
      return 'Disposition, engineering response, production-blocker, or validation attention is needed before the story is board-ready.';
    }
    if (this.portfolioPreset === 'customer-support') {
      return 'AOG, return-to-service, escalation, spares, or validation attention is needed before the story is board-ready.';
    }
    return this.portfolioPreset === 'manufacturing'
      ? 'Build, throughput, readiness, or validation attention is needed before the story is board-ready.'
      : 'Leadership decision is needed before the story is board-ready.';
  }

  private calloutReadinessLabel(card: PresentationTimelineValueCard, calloutId: string) {
    if (calloutId === 'decision-needed') {
      if (
        card.status === 'atRisk' ||
        card.leadershipAction === 'Escalate' ||
        card.leadershipAction === 'Unblock' ||
        card.leadershipAction === 'Fund' ||
        card.leadershipAction === 'De-scope' ||
        card.leadershipAction === 'Assign owner'
      ) {
        return 'Needs decision';
      }
      if (
        card.status === 'needsValidation' ||
        card.leadershipAction === 'Validate' ||
        card.leadershipAction === 'Refresh evidence'
      ) {
        return 'Watch';
      }
      return 'Delivered';
    }
    if (card.status === 'atRisk') {
      return 'Needs decision';
    }
    if (
      card.status === 'needsValidation' ||
      card.visualState === 'evidence-needed' ||
      card.leadershipAction === 'Validate' ||
      card.leadershipAction === 'Refresh evidence'
    ) {
      return 'Watch';
    }
    if (card.evidenceReadinessLabel.includes('evidence ready')) {
      return 'On track';
    }
    if (card.leadershipAction === 'Confirm review' || card.leadershipAction === 'Accelerate') {
      return 'Delivered';
    }
    if (card.visualState === 'forecast') {
      return 'Upcoming';
    }
    return businessReadinessLabel(card.evidenceReadinessLabel);
  }

  private calloutDetail(
    card: PresentationTimelineValueCard,
    calloutId: string,
    readinessLabel: string,
  ) {
    const manufacturing = this.portfolioPreset === 'manufacturing';
    const supplyChain = this.portfolioPreset === 'supply-chain';
    const engineering = this.portfolioPreset === 'engineering';
    const customerSupport = this.portfolioPreset === 'customer-support';
    if (calloutId === 'decision-needed') {
      const actionLabel = briefingActionLabel(card.leadershipAction);
      if (manufacturing) {
        if (readinessLabel === 'Needs decision') {
          return actionLabel === readinessLabel
            ? 'Build/readiness blocker'
            : `Build/readiness blocker | ${actionLabel}`;
        }
        if (readinessLabel === 'Watch') {
          return 'Validate before manufacturing review';
        }
      }
      if (supplyChain) {
        if (readinessLabel === 'Needs decision') {
          return actionLabel === readinessLabel
            ? 'Shortage/supply blocker'
            : `Shortage/supply blocker | ${actionLabel}`;
        }
        if (readinessLabel === 'Watch') {
          return 'Validate before supply review';
        }
      }
      if (engineering) {
        if (readinessLabel === 'Needs decision') {
          return actionLabel === readinessLabel
            ? 'Engineering blocker'
            : `Engineering blocker | ${actionLabel}`;
        }
        if (readinessLabel === 'Watch') {
          return 'Validate before engineering review';
        }
      }
      if (customerSupport) {
        if (readinessLabel === 'Needs decision') {
          return actionLabel === readinessLabel
            ? 'AOG/service blocker'
            : `AOG/service blocker | ${actionLabel}`;
        }
        if (readinessLabel === 'Watch') {
          return 'Validate before service review';
        }
      }
      return actionLabel === readinessLabel ? readinessLabel : `${readinessLabel} | ${actionLabel}`;
    }
    if (readinessLabel === 'On track') {
      if (supplyChain) {
        return 'On track | Supply review ready';
      }
      if (engineering) {
        return 'On track | Engineering review ready';
      }
      if (customerSupport) {
        return 'On track | Service review ready';
      }
      return manufacturing ? 'On track | Manufacturing review ready' : 'On track | Delivered';
    }
    if (readinessLabel === 'Watch') {
      if (supplyChain) {
        return 'Validate before supply review';
      }
      if (engineering) {
        return 'Validate before engineering review';
      }
      if (customerSupport) {
        return 'Validate before service review';
      }
      return manufacturing ? 'Validate before manufacturing review' : 'Watch before briefing';
    }
    if (readinessLabel === 'Needs decision') {
      if (supplyChain) {
        return 'Shortage/supply attention';
      }
      if (engineering) {
        return 'Engineering blocker attention';
      }
      if (customerSupport) {
        return 'AOG/service attention';
      }
      return manufacturing ? 'Build/readiness attention' : 'Needs decision';
    }
    if (readinessLabel === 'Upcoming') {
      if (supplyChain) {
        return 'Upcoming | Validate supply proof';
      }
      if (engineering) {
        return 'Upcoming | Validate engineering proof';
      }
      if (customerSupport) {
        return 'Upcoming | Validate service proof';
      }
      return manufacturing
        ? 'Upcoming | Validate before build review'
        : 'Upcoming | Validate before briefing';
    }
    return readinessLabel;
  }

  private topCalloutCard(
    cards: PresentationTimelineValueCard[],
    kind: 'delivered' | 'upcoming' | 'attention',
    excludedIds = new Set<string>(),
  ) {
    const candidates = cards.filter((card) => {
      if (excludedIds.has(card.id)) {
        return false;
      }
      if (kind === 'delivered') {
        return this.hasSelectionRole(card, 'recent-delivered') && !this.isAttentionCard(card);
      }
      if (kind === 'upcoming') {
        return this.hasSelectionRole(card, 'near-term-upcoming') && !this.isAttentionCard(card);
      }
      return this.isAttentionCard(card);
    });
    const fallbackCandidates =
      candidates.length || kind === 'attention'
        ? candidates
        : cards.filter((card) =>
            kind === 'delivered'
              ? this.hasSelectionRole(card, 'recent-delivered')
              : this.hasSelectionRole(card, 'near-term-upcoming'),
          );
    return [...fallbackCandidates].sort(
      (a, b) =>
        this.calloutCardScore(b, kind) - this.calloutCardScore(a, kind) ||
        dateDistanceFromToday(a.date, this.todayIso) -
          dateDistanceFromToday(b.date, this.todayIso) ||
        a.date.localeCompare(b.date) ||
        b.valueScore - a.valueScore ||
        a.title.localeCompare(b.title) ||
        a.id.localeCompare(b.id),
    )[0];
  }

  private calloutCardScore(
    card: PresentationTimelineValueCard,
    kind: 'delivered' | 'upcoming' | 'attention',
  ) {
    const distance = signedDayDistance(card.date, this.todayIso);
    const recentScore =
      distance <= 0 ? Math.max(0, this.selectionWindow.recentWindowDays + distance) : 0;
    const upcomingScore =
      distance >= 0 ? Math.max(0, this.selectionWindow.upcomingWindowDays - distance) : 0;
    const modeBoost =
      this.mode === 'near-term'
        ? Math.max(recentScore, upcomingScore) * 0.75
        : this.mode === 'strategic'
          ? card.valueScore * 18
          : 0;
    const base = card.valueScore * 18 + (card.highImpact ? 40 : 0);
    if (kind === 'delivered') {
      return (
        base +
        recentScore +
        (card.evidenceReadinessLabel.includes('evidence ready') ? 36 : 0) +
        modeBoost
      );
    }
    if (kind === 'upcoming') {
      return base + upcomingScore + (card.visualState === 'forecast' ? 42 : 0) + modeBoost;
    }
    return (
      base +
      (card.visualState === 'at-risk' ? 150 : 0) +
      (card.visualState === 'evidence-needed' ? 110 : 0) +
      (card.leadershipAction === 'Confirm review' ? 0 : 80) +
      Math.max(recentScore, upcomingScore) * 0.35 +
      modeBoost
    );
  }

  private isAttentionCard(card: PresentationTimelineValueCard) {
    return (
      this.hasSelectionRole(card, 'sponsor-attention') ||
      card.visualState === 'at-risk' ||
      card.visualState === 'evidence-needed' ||
      card.leadershipAction !== 'Confirm review'
    );
  }

  private isCardInSelectedValueFocus(card: PresentationTimelineValueCard) {
    const focus = this.configuration.selectedValueFocus;
    return focus.some((role) => this.hasSelectionRole(card, role));
  }

  private isNearTermValueCard(card: PresentationTimelineValueCard) {
    return this.hasSelectionRole(card, 'near-term-upcoming');
  }

  private isNearTermUpcomingFocusCard(card: PresentationTimelineValueCard) {
    return this.hasSelectionRole(card, 'near-term-upcoming');
  }

  private isReadyToBriefCard(card: PresentationTimelineValueCard) {
    return (
      card.visualState === 'validated' &&
      !this.isAttentionCard(card) &&
      /delivered|evidence ready|validated|reviewed/i.test(
        `${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
      )
    );
  }

  private selectionRolesForValue(card: {
    date: string;
    status: PresentationTimelineValueStatus;
    visualState: MarkerState;
    leadershipAction: TimelineLeadershipAction;
    evidenceReadinessLabel: string;
    readinessStatusLabel: string;
    valueScore: number;
    highImpact: boolean;
  }): PresentationTimelineSelectionRole[] {
    const timing = classifyValueTiming(card.date, this.selectionWindow);
    const roles: PresentationTimelineSelectionRole[] = [];
    const needsValidation =
      card.status === 'needsValidation' ||
      card.visualState === 'evidence-needed' ||
      card.leadershipAction === 'Validate' ||
      card.leadershipAction === 'Refresh evidence';
    const sponsorAttention =
      card.status === 'atRisk' ||
      card.visualState === 'at-risk' ||
      needsValidation ||
      card.leadershipAction !== 'Confirm review' ||
      (card.highImpact && card.visualState !== 'validated' && card.date <= this.todayIso);

    if (timing === 'recent' && card.status === 'delivered') {
      roles.push('recent-delivered');
    }
    if (timing === 'upcoming' && card.status !== 'delivered' && card.status !== 'atRisk') {
      roles.push('near-term-upcoming');
    }
    if (sponsorAttention) {
      roles.push('sponsor-attention');
    }
    if (
      card.visualState === 'validated' &&
      !sponsorAttention &&
      /delivered|evidence ready|validated|reviewed/i.test(
        `${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
      )
    ) {
      roles.push('ready-to-brief');
    }
    if (needsValidation) {
      roles.push('needs-validation');
    }
    return uniqueSelectionRoles(roles);
  }

  private hasSelectionRole(
    card: PresentationTimelineValueCard,
    role: PresentationTimelineSelectionRole,
  ) {
    return card.selectionRoles.includes(role);
  }

  private buildFocusChips(input: {
    deliveredCount: number;
    upcomingCount: number;
    sponsorAttentionCount: number;
  }): PresentationTimelineFocusChip[] {
    const chips: PresentationTimelineFocusChip[] = [];
    if (input.deliveredCount > 0) {
      chips.push({ label: `${input.deliveredCount} delivered`, tone: 'positive' });
    }
    if (input.upcomingCount > 0) {
      chips.push({ label: `${input.upcomingCount} near-term`, tone: 'forecast' });
    }
    if (input.sponsorAttentionCount > 0) {
      chips.push({
        label: `${input.sponsorAttentionCount} need sponsor attention`,
        tone: 'at-risk',
      });
    }
    return chips.slice(0, 3);
  }

  private summaryFromCallout(callout: PresentationTimelineCallout | undefined) {
    if (!callout) {
      return 'No value summary available for this horizon.';
    }
    return `${callout.title} | ${callout.detail}`;
  }

  private emptyState(input: {
    allTimelineCards: PresentationTimelineValueCard[];
    selectedFocusCards: PresentationTimelineValueCard[];
    visibleCards: PresentationTimelineValueCard[];
    filteredSponsorAttentionCount: number;
  }): PresentationTimelineEmptyState | null {
    if (input.visibleCards.length > 0) {
      return null;
    }
    const presetLabel = PORTFOLIO_PRESET_LABELS[this.portfolioPreset];
    const programScope =
      this.portfolioPreset === 'all-programs'
        ? 'programs'
        : `${presetLabel.toLowerCase()} programs`;
    if (this.timeline.programs.length === 0) {
      return {
        kind: 'no-programs',
        title: `No ${programScope} match this briefing scope`,
        detail:
          'The selected preset, program scope, and date horizon leave no program groups for the slide.',
        action: 'Use All Programs, widen the program filter, or regenerate with a broader horizon.',
      };
    }
    if (input.allTimelineCards.length === 0) {
      if (this.portfolioPreset === 'manufacturing') {
        return {
          kind: 'no-program-value-items',
          title: 'No manufacturing-readiness value moments in scope',
          detail:
            'Matching manufacturing programs are available, but this horizon has no production completion, inspection, quality closure, machine-readiness, or release-blocker proof points to brief.',
          action:
            'Widen the horizon or add a Program > Initiative > Value Item with a source-owned KPI / Metric before exporting.',
        };
      }
      if (this.portfolioPreset === 'supply-chain') {
        return {
          kind: 'no-program-value-items',
          title: 'No material-readiness value moments in scope',
          detail:
            'Matching supply-chain programs are available, but this horizon has no supplier-risk, shortage, inventory, or spares proof points to brief.',
          action:
            'Widen the horizon or add a Program > Initiative > Value Item with a source-owned KPI / Metric before exporting.',
        };
      }
      if (this.portfolioPreset === 'engineering') {
        return {
          kind: 'no-program-value-items',
          title: 'No engineering-readiness value moments in scope',
          detail:
            'Matching engineering programs are available, but this horizon has no engineering response, routing, work-instruction, PLM-to-MES, or disposition proof points to brief.',
          action:
            'Widen the horizon or add a Program > Initiative > Value Item with a source-owned KPI / Metric before exporting.',
        };
      }
      if (this.portfolioPreset === 'customer-support') {
        return {
          kind: 'no-program-value-items',
          title: 'No service-readiness value moments in scope',
          detail:
            'Matching customer support programs are available, but this horizon has no AOG, MRO, field-response, spares recovery, or return-to-service proof points to brief.',
          action:
            'Widen the horizon or add a Program > Initiative > Value Item with a source-owned KPI / Metric before exporting.',
        };
      }
      return {
        kind: 'no-program-value-items',
        title: 'Programs match, but no value moments are in scope',
        detail:
          'The slide found matching programs, but no delivered, forecast, or attention value cards in the selected horizon.',
        action: 'Widen the horizon or add business value moments before exporting this briefing.',
      };
    }
    if (input.selectedFocusCards.length === 0) {
      if (this.portfolioPreset === 'all-programs') {
        const selectedFocus = this.selectedValueFocusSummary();
        const valueMomentCount = valueMomentCountLabel(input.allTimelineCards.length);
        const attentionDetail =
          input.filteredSponsorAttentionCount > 0
            ? ` ${this.needsDecisionCountLabel(input.filteredSponsorAttentionCount)} ${
                input.filteredSponsorAttentionCount === 1 ? 'sits' : 'sit'
              } outside that focus.`
            : '';
        return {
          kind: 'no-selected-value-items',
          title: 'All Programs hidden by selected value focus',
          detail: `All Programs has ${valueMomentCount} in this horizon, but the selected focus is ${selectedFocus}.${attentionDetail}`,
          action:
            input.filteredSponsorAttentionCount > 0
              ? 'Include Needs decision or broaden value focus before briefing.'
              : 'Include Recent delivered, Near-term upcoming, or Needs decision before briefing.',
        };
      }
      const attentionDetail =
        input.filteredSponsorAttentionCount > 0
          ? ` ${input.filteredSponsorAttentionCount} high-value sponsor attention item${
              input.filteredSponsorAttentionCount === 1 ? '' : 's'
            } exist outside the current value-status filter.`
          : '';
      return {
        kind: 'no-selected-value-items',
        title: 'No value moments match the selected status filters',
        detail: `Matching programs have value moments, but the selected value-status focus hides them.${attentionDetail}`,
        action:
          'Include Recent delivered, Near-term upcoming, or Needs sponsor attention, then regenerate.',
      };
    }
    return {
      kind: 'no-visible-value-items',
      title: 'Selected value moments were compressed out of the one-page view',
      detail:
        'The current row and card caps leave no readable cards after one-page slide selection.',
      action:
        'Use Executive concise density, increase the card cap, or narrow the portfolio preset.',
    };
  }

  private selectedValueFocusSummary() {
    const labels = presentationTimelineValueFocusLabels(this.configuration.selectedValueFocus);
    if (labels.length === 0) {
      return 'the current value focus';
    }
    return labels.join(' / ');
  }

  private needsDecisionCountLabel(count: number) {
    return `${count} high-value Needs decision item${count === 1 ? '' : 's'}`;
  }

  private isHighValueSponsorAttentionCard(card: PresentationTimelineValueCard) {
    return this.hasSelectionRole(card, 'sponsor-attention') && card.valueScore >= 8;
  }

  private isOverloadedSummary(input: {
    hiddenInitiativeCount: number;
    hiddenValueItemCount: number;
    visibleValueItemCount: number;
  }) {
    if (input.hiddenInitiativeCount > 0) {
      return true;
    }
    return input.hiddenValueItemCount > Math.max(2, input.visibleValueItemCount);
  }

  private footerAdvisory(input: { filteredSponsorAttentionCount: number; overloaded: boolean }) {
    if (input.filteredSponsorAttentionCount > 0) {
      return `${input.filteredSponsorAttentionCount} high-value sponsor attention ${
        input.filteredSponsorAttentionCount === 1 ? 'item is' : 'items are'
      } outside selected status filters; include Needs sponsor attention before briefing.`;
    }
    if (input.overloaded) {
      return 'Large result compressed for one-page export; use Executive concise density or a narrower portfolio preset for a cleaner briefing.';
    }
    return 'Concise views may hide lower-priority work and show highest-priority value moments only.';
  }

  private overflowSummary(input: {
    hiddenInitiativeCount: number;
    hiddenValueItemCount: number;
    hiddenCards: PresentationTimelineValueCard[];
  }) {
    const summarized: string[] = [];
    if (input.hiddenInitiativeCount > 0) {
      summarized.push(
        `+${input.hiddenInitiativeCount} initiative${input.hiddenInitiativeCount === 1 ? '' : 's'}`,
      );
    }
    if (input.hiddenValueItemCount > 0) {
      const counts = input.hiddenCards.reduce(
        (total, card) => {
          total[card.visualState] += 1;
          return total;
        },
        {
          validated: 0,
          forecast: 0,
          'at-risk': 0,
          'evidence-needed': 0,
        } as Record<MarkerState, number>,
      );
      if (counts['at-risk'] > 0) {
        summarized.push(`${counts['at-risk']} decision-needed`);
      }
      if (counts['evidence-needed'] > 0) {
        summarized.push(`${counts['evidence-needed']} validation-needed`);
      }
      if (counts.validated > 0) {
        summarized.push(`${counts.validated} delivered/evidence-ready`);
      }
      if (counts.forecast > 0) {
        summarized.push(`${counts.forecast} upcoming/forecast`);
      }
    }
    if (this.isConciseAllProgramsPortfolio()) {
      const suffix = summarized.length
        ? `${summarized.join(', ')} summarized.`
        : 'showing highest-priority portfolio value moments.';
      return `Concise All Programs view; filters may hide lower-priority work while ${suffix}`;
    }
    if (!summarized.length) {
      return 'Showing highest-priority value milestones for the selected executive scope.';
    }
    return `Showing highest-priority value story lanes; ${summarized.join(', ')} summarized.`;
  }

  private programSummary(
    rows: PresentationTimelineInitiativeRow[],
    valueCards: PresentationTimelineValueCard[],
  ): PresentationTimelineProgramGroup['summary'] {
    const attentionNeededCount = valueCards.filter(
      (card) =>
        card.status === 'atRisk' ||
        card.status === 'needsValidation' ||
        card.leadershipAction !== 'Confirm review',
    ).length;
    const averageValueScore = averageScore(valueCards);
    const health = programHealthLabel(valueCards);
    return {
      initiativeCount: rows.length,
      valueItemCount: valueCards.length,
      deliveredCount: valueCards.filter((card) => this.hasSelectionRole(card, 'recent-delivered'))
        .length,
      upcomingCount: valueCards.filter((card) => this.hasSelectionRole(card, 'near-term-upcoming'))
        .length,
      attentionNeededCount,
      averageValueScore,
      averageValueScoreLabel: averageValueScore
        ? `Avg ${formatNeedleMoverScore(averageValueScore)}`
        : '',
      healthLabel: health.label,
      healthTone: health.tone,
    };
  }

  private slideTitle() {
    const names = this.timeline.programs.map((program) => program.name);
    const selectedProgramIds = programIdArray(this.filters);
    if (names.length === 1) {
      return `${programSlideName(names[0])} Value Timeline`;
    }
    if (selectedProgramIds.length > 0) {
      return 'Selected Program Value Delivery Timeline';
    }
    if (this.portfolioPreset !== 'all-programs') {
      return `${PORTFOLIO_PRESET_LABELS[this.portfolioPreset]} Value Delivery Timeline`;
    }
    return 'Portfolio Value Delivery Timeline';
  }

  private briefingHeadline(callouts: PresentationTimelineCallout[]) {
    const delivered =
      callouts.find((callout) => callout.id === 'recently-delivered')?.title ??
      'No recent delivered value in scope';
    const upcoming =
      callouts.find((callout) => callout.id === 'coming-next')?.title ??
      'No near-term value in scope';
    const attention =
      callouts.find((callout) => callout.id === 'decision-needed')?.title ??
      'No sponsor action surfaced';
    if (this.portfolioPreset === 'manufacturing') {
      return `Recently delivered for manufacturing: ${sentenceFragment(
        delivered,
      )}. Near-term build value: ${sentenceFragment(
        upcoming,
      )}. Build/readiness attention: ${sentenceFragment(attention)}.`;
    }
    if (this.portfolioPreset === 'supply-chain') {
      return `Recently delivered for supply chain: ${sentenceFragment(
        delivered,
      )}. Near-term supply value: ${sentenceFragment(upcoming)}. Supply attention: ${sentenceFragment(
        attention,
      )}.`;
    }
    if (this.portfolioPreset === 'engineering') {
      return `Recently delivered for engineering: ${sentenceFragment(
        delivered,
      )}. Near-term engineering value: ${sentenceFragment(
        upcoming,
      )}. Engineering attention: ${sentenceFragment(attention)}.`;
    }
    if (this.portfolioPreset === 'customer-support') {
      return `Recently delivered for customer support: ${sentenceFragment(
        delivered,
      )}. Near-term service value: ${sentenceFragment(
        upcoming,
      )}. Support attention: ${sentenceFragment(attention)}.`;
    }
    return `Recently delivered: ${sentenceFragment(delivered)}. Near-term value: ${sentenceFragment(
      upcoming,
    )}. Needs decision: ${sentenceFragment(attention)}.`;
  }

  private scopeSummary(scopeChips: string[]) {
    const chips = scopeChips.filter((chip) => chip !== 'Presentation');
    const scope = chips.length ? chips.join(' | ') : 'Portfolio roadmap value briefing';
    const presetLabel = PORTFOLIO_PRESET_LABELS[this.portfolioPreset];
    if (this.portfolioPreset === 'all-programs') {
      return scope;
    }
    if (this.presetScopeFallback) {
      return `${presetLabel} preset found no exact program match; showing ${scope}.`;
    }
    return `${presetLabel} preset | ${scope}`;
  }

  private selectLaneMarkers(markers: TimelineMarker[]) {
    return this.selectPrioritizedMarkers(markers, this.effectiveMaxValueCardsPerInitiative());
  }

  private selectPrioritizedMarkers(markers: TimelineMarker[], maxCards: number) {
    const candidates = markers.reduce<
      Array<{ item: TimelineMarker; card: PresentationTimelineValueCard; programId: string }>
    >((items, marker) => {
      const card = this.cardByMarkerId.get(marker.id);
      if (card && this.shouldConsiderCardForSlideSelection(card)) {
        items.push({
          item: marker,
          card,
          programId: card.programId,
        });
      }
      return items;
    }, []);
    const selected: TimelineMarker[] = [];
    const selectedIds = new Set<string>();
    const pick = (predicate: (card: PresentationTimelineValueCard) => boolean) => {
      if (selected.length >= maxCards) {
        return;
      }
      const candidate = selectPresentationValueItems(
        candidates.filter((item) => !selectedIds.has(item.card.id) && predicate(item.card)),
        {
          ...this.valuePriorityOptions(),
          maxItems: 1,
        },
      )[0];
      if (candidate) {
        selected.push(candidate.item);
        selectedIds.add(candidate.card.id);
      }
    };

    pick((card) => this.isRecentDeliveredProof(card));
    pick((card) => this.isNearTermBriefable(card));
    pick((card) => this.isHighValueSponsorAttention(card));

    const remaining = selectPresentationValueItems(
      candidates.filter((candidate) => !selectedIds.has(candidate.card.id)),
      {
        ...this.valuePriorityOptions(),
        maxItems: Math.max(0, maxCards - selected.length),
      },
    ).map((candidate) => candidate.item);

    return [...selected, ...remaining].sort(
      (a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id),
    );
  }

  private isRecentDeliveredProof(card: PresentationTimelineValueCard) {
    return (
      this.hasSelectionRole(card, 'recent-delivered') &&
      card.status === 'delivered' &&
      /evidence ready|validated|reviewed|delivered/i.test(
        `${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
      )
    );
  }

  private isNearTermBriefable(card: PresentationTimelineValueCard) {
    return (
      this.hasSelectionRole(card, 'near-term-upcoming') &&
      !this.isAttentionCard(card) &&
      (card.leadershipAction === 'Confirm review' ||
        card.leadershipAction === 'Accelerate' ||
        /evidence ready|validated|reviewed/i.test(
          `${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
        ))
    );
  }

  private isHighValueSponsorAttention(card: PresentationTimelineValueCard) {
    return (
      card.valueScore >= 8 &&
      (this.hasSelectionRole(card, 'sponsor-attention') || this.isAttentionCard(card))
    );
  }

  private focusedPresetRowAddsClarity(row: PresentationTimelineLaneCandidate) {
    if (!this.isFocusedPortfolioPreset()) {
      return true;
    }
    const cards = this.cardsForMarkers(row.selectedMarkers);
    if (!cards.length) {
      return false;
    }
    return cards.some(
      (card) =>
        (this.hasSelectionRole(card, 'recent-delivered') && card.valueScore >= 6.5) ||
        (this.hasSelectionRole(card, 'near-term-upcoming') && card.valueScore >= 7) ||
        this.isHighValueSponsorAttention(card) ||
        (card.valueScore >= 8 && !this.isAttentionCard(card)),
    );
  }

  private shouldConsiderCardForSlideSelection(card: PresentationTimelineValueCard) {
    if (!this.isFocusedPortfolioPreset()) {
      return true;
    }
    if (!this.isSponsorOnlyForSelectedFocus(card)) {
      return true;
    }
    return this.isHighValueSponsorAttention(card);
  }

  private isSponsorOnlyForSelectedFocus(card: PresentationTimelineValueCard) {
    if (!this.hasSelectionRole(card, 'sponsor-attention')) {
      return false;
    }
    return !this.configuration.selectedValueFocus.some(
      (role) => role !== 'sponsor-attention' && this.hasSelectionRole(card, role),
    );
  }

  private isFocusedPortfolioPreset() {
    return this.portfolioPreset !== 'all-programs';
  }

  private cardsForMarkers(markers: TimelineMarker[]) {
    return markers
      .map((marker) => this.cardByMarkerId.get(marker.id))
      .filter((card): card is PresentationTimelineValueCard => Boolean(card));
  }

  private valuePriorityOptions(): PresentationValuePriorityOptions {
    return {
      todayIso: this.todayIso,
      portfolioPreset: this.portfolioPreset,
    };
  }

  private laneScore(
    program: TimelineResponse['programs'][number],
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    markers: TimelineMarker[],
    parentIds: Set<string>,
  ) {
    const topMarkers = this.curatedProofPoints(markers).slice(
      0,
      this.effectiveMaxValueCardsPerInitiative(),
    );
    const weightedMarkers = topMarkers.reduce(
      (total, marker, index) => total + this.markerPriority(marker) * (1 - index * 0.12),
      0,
    );
    const attentionCount = markers.filter((marker) =>
      ['at-risk', 'evidence-needed'].includes(this.markerState(marker)),
    ).length;
    const deliveredCount = markers.filter((marker) => this.isRealizedMarker(marker)).length;
    const upcomingCount = markers.filter((marker) => this.isForecastMarker(marker)).length;
    const evidenceReadyCount = markers.filter((marker) => this.hasEvidenceSignal(marker)).length;
    const categoryBreadth = new Set(markers.map((marker) => marker.valueCategoryId)).size;
    const measureBreadth = new Set(
      markers.flatMap((marker) => [
        ...(marker.kpis ?? []).map((kpi) => kpi.id),
        ...(marker.contributionClaims ?? []).map((claim) => claim.outcomeMetricId),
        ...(marker.contributionClaims ?? []).flatMap((claim) => claim.leadingIndicatorIds ?? []),
      ]),
    ).size;
    const parentStoryBoost = !initiative.parentInitiativeId ? 34 : 0;
    const parentWithChildrenBoost = parentIds.has(initiative.id)
      ? this.mode === 'strategic'
        ? 32
        : 18
      : 0;
    const childPenalty = initiative.parentInitiativeId && weightedMarkers < 420 ? -24 : 0;
    const nearTermBoost =
      this.mode === 'near-term'
        ? deliveredCount * 18 + upcomingCount * 22 + attentionCount * 16
        : 0;
    const strategicBoost =
      this.mode === 'strategic'
        ? finiteNumber(initiative.averageImpactScore, 0) * 11 +
          Math.min(measureBreadth, 6) * 8 +
          Math.min(categoryBreadth, 4) * 6
        : 0;
    const typeScore: Record<string, number> = {
      transformation: 28,
      project: 18,
      enhancement: 12,
      run_business: 8,
      pilot: 6,
    };
    const statusScore: Record<string, number> = {
      in_progress: 18,
      planned: 10,
      completed: 16,
      on_hold: 28,
      cancelled: -80,
    };

    return (
      weightedMarkers +
      finiteNumber(program.averageImpactScore, 0) * 13 +
      finiteNumber(initiative.averageImpactScore, 0) * 16 +
      this.programStoryScore(program) +
      attentionCount * 44 +
      deliveredCount * 20 +
      upcomingCount * 18 +
      evidenceReadyCount * 11 +
      nearTermBoost +
      strategicBoost +
      Math.min(categoryBreadth, 4) * 8 +
      Math.min(measureBreadth, 6) * 5 +
      parentStoryBoost +
      parentWithChildrenBoost +
      childPenalty +
      (typeScore[initiative.initiativeType] ?? 0) +
      (statusScore[initiative.status] ?? 0)
    );
  }

  private markerPriority(marker: TimelineMarker) {
    const decision = this.markerDecision(marker);
    const state = this.markerState(marker);
    const card = this.cardByMarkerId.get(marker.id);
    const explicitStoryPriority = card
      ? scorePresentationValueItem(card, this.valuePriorityOptions()) * 0.75
      : 0;
    const timingScore = this.markerTimingPriority(marker);
    const selectionBoost = this.markerSelectionPriority(marker, state, decision);
    const riskScore = state === 'at-risk' ? 86 : 0;
    const sponsorAttentionScore = decision.action === 'Confirm review' ? 0 : 48;
    const evidenceNeededScore = state === 'evidence-needed' ? 46 : 0;
    const validatedScore =
      decision.valuePostures.some((posture) => posture.key === 'validated') ||
      this.isRealizedMarker(marker)
        ? 38
        : 0;
    const forecastScore = this.isForecastMarker(marker) ? 24 : 0;
    const evidenceScore = this.hasEvidenceSignal(marker) ? 26 : 0;
    const readyToBriefScore =
      decision.evidencePosture.tone === 'positive' &&
      (marker.confidenceLevel === 'high' ||
        marker.contributionClaims?.some((claim) => claim.confidence === 'high'))
        ? 28
        : 0;
    const measuredProofScore =
      marker.quantificationType === 'measured_numeric'
        ? 18
        : marker.quantificationType === 'estimated_numeric'
          ? 10
          : 0;
    const kpiScore = Math.min((marker.kpis ?? []).length, 4) * 6;
    const contributionScore = Math.min(marker.contributionClaims?.length ?? 0, 2) * 10;
    const operatingMeasureScore =
      Math.min(
        (marker.contributionClaims ?? []).reduce(
          (count, claim) =>
            count + (claim.outcomeMetricId ? 1 : 0) + (claim.leadingIndicatorIds?.length ?? 0),
          0,
        ),
        5,
      ) * 5;
    const modeBoost =
      this.mode === 'near-term'
        ? (this.isRealizedMarker(marker) ? 34 : 0) +
          (this.isForecastMarker(marker) ? 42 : 0) +
          (state === 'at-risk' ? 20 : 0)
        : this.mode === 'strategic'
          ? clampPresentationValueScore(marker.impactScore) * 10 +
            operatingMeasureScore * 0.7 +
            contributionScore * 0.6 +
            (state === 'forecast' ? 14 : 0)
          : 0;
    return (
      explicitStoryPriority +
      clampPresentationValueScore(marker.impactScore) * 18 +
      timingScore +
      selectionBoost +
      this.presetMarkerPriorityBoost(marker) +
      riskScore +
      sponsorAttentionScore +
      evidenceNeededScore +
      validatedScore +
      forecastScore +
      evidenceScore +
      readyToBriefScore +
      measuredProofScore +
      kpiScore +
      contributionScore +
      operatingMeasureScore +
      modeBoost
    );
  }

  private presetMarkerPriorityBoost(marker: TimelineMarker) {
    const terms =
      this.portfolioPreset === 'manufacturing'
        ? MANUFACTURING_PRESENTATION_PRIORITY_TERMS
        : this.portfolioPreset === 'supply-chain'
          ? SUPPLY_CHAIN_PRESENTATION_PRIORITY_TERMS
          : this.portfolioPreset === 'engineering'
            ? ENGINEERING_PRESENTATION_PRIORITY_TERMS
            : this.portfolioPreset === 'customer-support'
              ? CUSTOMER_SUPPORT_PRESENTATION_PRIORITY_TERMS
              : [];
    if (!terms.length) {
      return 0;
    }
    const text = [
      marker.title,
      marker.outcomeStatement,
      marker.technicalInputSummary,
      marker.valueCategoryName,
      marker.evidenceSummary,
      marker.sourceTemplateTitle,
      ...(marker.kpis ?? []).flatMap((kpi) => [kpi.kpiName, kpi.kpiKey, kpi.description]),
      ...(marker.contributionClaims ?? []).flatMap((claim) => [
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        claim.reviewNotes,
        ...(claim.evidenceSignals ?? []).flatMap((signal) => [
          signal.signalName,
          signal.signalSummary,
          signal.sourceLabel,
          signal.sourceSystem,
          signal.operationalUnit,
          signal.plant,
          signal.productionLine,
        ]),
      ]),
    ].join(' ');
    const matchedTerms = terms.filter((term) => textHasTerm(text, normalizeSearchText(term.term)));
    const qualityReworkBoost =
      this.portfolioPreset === 'manufacturing' ? qualityReworkMarkerPriorityBoost(marker) : 0;
    return Math.min(
      150,
      qualityReworkBoost + matchedTerms.reduce((total, term) => total + term.weight, 0),
    );
  }

  private markerSelectionPriority(
    marker: TimelineMarker,
    state: MarkerState,
    decision: TimelineMarkerDecision,
  ) {
    const timing = classifyValueTiming(marker.startDate, this.selectionWindow);
    const needsValidation =
      state === 'evidence-needed' ||
      decision.action === 'Validate' ||
      decision.action === 'Refresh evidence';
    const sponsorAttention =
      state === 'at-risk' ||
      needsValidation ||
      decision.action !== 'Confirm review' ||
      (clampPresentationValueScore(marker.impactScore) >= NEEDLE_MOVER_HIGH_THRESHOLD &&
        state !== 'validated' &&
        marker.startDate <= this.todayIso);
    return (
      (timing === 'recent' && this.isRealizedMarker(marker) && !sponsorAttention ? 72 : 0) +
      (timing === 'upcoming' && this.isForecastMarker(marker) ? 76 : 0) +
      (sponsorAttention ? 92 : 0) +
      (needsValidation ? 34 : 0)
    );
  }

  private curatedProofPoints(items: TimelineMarker[]) {
    return [...items].sort((a, b) => this.compareMarkersForSlide(a, b));
  }

  private compareLaneCandidates(
    a: PresentationTimelineLaneCandidate,
    b: PresentationTimelineLaneCandidate,
  ) {
    return (
      b.score - a.score ||
      b.programScore - a.programScore ||
      a.startDate.localeCompare(b.startDate) ||
      a.programName.localeCompare(b.programName) ||
      a.initiativeOrder - b.initiativeOrder ||
      a.id.localeCompare(b.id)
    );
  }

  private compareProgramsForSlide(
    a: TimelineResponse['programs'][number],
    b: TimelineResponse['programs'][number],
  ) {
    return (
      this.programStoryScore(b) - this.programStoryScore(a) ||
      finiteNumber(b.valueItemCount, 0) - finiteNumber(a.valueItemCount, 0) ||
      finiteNumber(b.averageImpactScore, 0) - finiteNumber(a.averageImpactScore, 0) ||
      a.startDate.localeCompare(b.startDate) ||
      a.name.localeCompare(b.name)
    );
  }

  private compareMarkersForSlide(
    a: TimelineMarker,
    b: TimelineMarker,
    selected: TimelineMarker[] = [],
  ) {
    const scoreDelta =
      this.adjustedMarkerPriority(b, selected) - this.adjustedMarkerPriority(a, selected);
    return (
      scoreDelta ||
      dateDistanceFromToday(a.startDate, this.todayIso) -
        dateDistanceFromToday(b.startDate, this.todayIso) ||
      a.startDate.localeCompare(b.startDate) ||
      clampPresentationValueScore(b.impactScore) - clampPresentationValueScore(a.impactScore) ||
      readableText(a.title).localeCompare(readableText(b.title)) ||
      a.id.localeCompare(b.id)
    );
  }

  private adjustedMarkerPriority(marker: TimelineMarker, selected: TimelineMarker[]) {
    if (!selected.length) {
      return this.markerPriority(marker);
    }
    const state = this.markerState(marker);
    const sameStatePenalty =
      selected.filter((item) => this.markerState(item) === state).length * 24;
    const sameCategoryPenalty =
      selected.filter((item) => item.valueCategoryId === marker.valueCategoryId).length * 14;
    const sameTimingPenalty = selected.filter((item) => item.timing === marker.timing).length * 9;
    const lowValuePenalty =
      clampPresentationValueScore(marker.impactScore) < NEEDLE_MOVER_HIGH_THRESHOLD &&
      selected.length >= 2
        ? 18
        : 0;
    return (
      this.markerPriority(marker) -
      sameStatePenalty -
      sameCategoryPenalty -
      sameTimingPenalty -
      lowValuePenalty
    );
  }

  private programStoryScore(program: TimelineResponse['programs'][number], order = 0) {
    const statusScore: Record<string, number> = {
      at_risk: 60,
      active: 26,
      completed: 18,
      paused: 14,
      archived: -50,
    };
    const strategicScore = program.strategicTheme || program.objective ? 22 : 0;
    const presetBoost =
      this.portfolioPreset === 'all-programs'
        ? 0
        : (this.presetMatches.find((match) => match.programId === program.id)?.score ?? 0) * 2;
    return (
      finiteNumber(program.averageImpactScore, 0) * 18 +
      Math.min(finiteNumber(program.valueItemCount, 0), 18) * 4 +
      (statusScore[program.status ?? 'active'] ?? 0) +
      strategicScore +
      presetBoost -
      order * 0.01
    );
  }

  private markerTimingPriority(marker: TimelineMarker) {
    const dayDistance = signedDayDistance(marker.startDate, this.todayIso);
    const timing = classifyValueTiming(marker.startDate, this.selectionWindow);
    if (this.mode === 'near-term') {
      if (timing === 'recent') {
        return 74;
      }
      if (timing === 'upcoming') {
        return 78;
      }
      if (dayDistance > 0 && dayDistance <= this.selectionWindow.upcomingWindowDays + 90) {
        return 18;
      }
      return 0;
    }
    if (this.mode === 'strategic') {
      if (dayDistance > 180) {
        return Math.max(14, 42 - Math.min(28, Math.floor(dayDistance / 120)));
      }
      if (dayDistance <= 180 && dayDistance >= -180) {
        return 28;
      }
      return 12;
    }
    if (timing === 'recent') {
      return 48;
    }
    if (timing === 'upcoming') {
      return 44;
    }
    if (dayDistance > this.selectionWindow.upcomingWindowDays && dayDistance <= 240) {
      return 22;
    }
    if (
      marker.startDate >= this.timeWindow.startDate &&
      marker.startDate <= this.timeWindow.endDate
    ) {
      return 12;
    }
    return 0;
  }

  private markerDecision(marker: TimelineMarker) {
    const existing = this.decisionByMarkerId.get(marker.id);
    if (existing) {
      return existing;
    }
    const decision = deriveMarkerDecision(presentationSafeMarker(marker), this.todayIso);
    this.decisionByMarkerId.set(marker.id, decision);
    return decision;
  }

  private markerState(marker: TimelineMarker): MarkerState {
    const decision = this.markerDecision(marker);
    if (decision.evidencePosture.tone === 'critical' || this.isAtRiskMarker(marker)) {
      return 'at-risk';
    }
    if (decision.evidencePosture.tone === 'warning' || this.needsEvidence(marker)) {
      return 'evidence-needed';
    }
    if (
      decision.valuePostures.some((posture) => posture.key === 'validated') ||
      this.isRealizedMarker(marker)
    ) {
      return 'validated';
    }
    if (
      decision.valuePostures.some((posture) => posture.key === 'forecast_only') ||
      this.isForecastMarker(marker)
    ) {
      return 'forecast';
    }
    return 'forecast';
  }

  private clusterState(node: Extract<TimelineDensityNode, { kind: 'cluster' }>): MarkerState {
    if (node.markers.some((marker) => this.isAtRiskMarker(marker))) {
      return 'at-risk';
    }
    if (
      node.markers.some((marker) => this.markerDecision(marker).evidencePosture.tone === 'critical')
    ) {
      return 'at-risk';
    }
    if (
      node.markers.some(
        (marker) => this.markerDecision(marker).evidencePosture.tone === 'warning',
      ) ||
      node.markers.every((marker) => this.needsEvidence(marker))
    ) {
      return 'evidence-needed';
    }
    if (node.clusterTiming === 'recent') {
      return 'validated';
    }
    if (node.clusterTiming === 'upcoming') {
      return 'forecast';
    }
    return this.markerState(node.representative);
  }

  private markerLabel(marker: TimelineMarker) {
    const score = formatNeedleMoverScore(clampPresentationValueScore(marker.impactScore));
    const state = this.markerState(marker);
    if (state === 'at-risk') {
      return `Needs decision ${score}`;
    }
    if (state === 'evidence-needed') {
      return 'Watch';
    }
    if (state === 'forecast') {
      return `Forecast ${score}`;
    }
    if (this.isRealizedMarker(marker)) {
      return `Delivered ${score}`;
    }
    return this.hasEvidenceSignal(marker) ? `On track ${score}` : `Delivered ${score}`;
  }

  private markerReadinessCue(
    marker: TimelineMarker,
    mode: 'default' | 'delivered' | 'upcoming' = 'default',
  ) {
    const state = this.markerState(marker);
    if (mode === 'delivered' && this.isRealizedMarker(marker)) {
      if (state === 'at-risk') {
        return 'delivered, decision needed';
      }
      if (state === 'evidence-needed') {
        return 'delivered, needs validation';
      }
      return this.hasEvidenceSignal(marker) ? 'delivered, evidence ready' : 'delivered';
    }
    if (mode === 'upcoming') {
      if (state === 'at-risk') {
        return 'upcoming, decision needed';
      }
      if (state === 'evidence-needed') {
        return 'upcoming, needs validation';
      }
      return this.hasEvidenceSignal(marker) ? 'upcoming, evidence ready' : 'forecast';
    }
    if (state === 'at-risk') {
      return 'decision needed';
    }
    if (state === 'evidence-needed') {
      return 'needs validation';
    }
    if (this.isRealizedMarker(marker)) {
      return this.hasEvidenceSignal(marker) ? 'delivered, evidence ready' : 'delivered';
    }
    if (this.hasEvidenceSignal(marker)) {
      return 'evidence ready';
    }
    return 'forecast';
  }

  private executiveReadinessStatusLabel(label?: string) {
    if (!label?.trim()) return 'Watch';
    const normalized = normalizeSearchText(label);
    if (normalized.includes('decision') || normalized.includes('at risk')) return 'Needs decision';
    if (normalized.includes('evidence') && !normalized.includes('ready')) {
      return 'Missing value link';
    }
    if (normalized.includes('validation') || normalized.includes('review')) return 'Watch';
    if (normalized.includes('ready') || normalized.includes('delivered')) return 'Delivered';
    if (normalized.includes('forecast') || normalized.includes('upcoming')) return 'Upcoming';
    return businessReadinessLabel(label);
  }

  private valueStatus(
    marker: TimelineMarker,
    visualState: MarkerState,
  ): PresentationTimelineValueStatus {
    if (visualState === 'at-risk') {
      return 'atRisk';
    }
    if (visualState === 'evidence-needed') {
      return 'needsValidation';
    }
    if (visualState === 'validated' || this.isRealizedMarker(marker)) {
      return 'delivered';
    }
    return 'upcoming';
  }

  private isRealizedMarker(marker: TimelineMarker) {
    return (
      marker.timing === 'recent' ||
      marker.contributionClaims?.some((claim) =>
        ['partially_realized', 'realized', 'validated'].includes(claim.realizationStatus),
      ) ||
      false
    );
  }

  private isForecastMarker(marker: TimelineMarker) {
    return (
      marker.timing === 'upcoming' ||
      marker.contributionClaims?.some((claim) =>
        ['hypothesized', 'planned', 'forecasted', 'in_progress'].includes(claim.realizationStatus),
      ) ||
      false
    );
  }

  private isAtRiskMarker(marker: TimelineMarker) {
    return (
      marker.contributionClaims?.some(
        (claim) => claim.realizationStatus === 'at_risk' || claim.confidence === 'low',
      ) || false
    );
  }

  private needsEvidence(marker: TimelineMarker) {
    return !this.hasEvidenceSignal(marker);
  }

  private hasEvidenceSignal(marker: TimelineMarker) {
    return (
      marker.contributionClaims?.some(
        (claim) =>
          (claim.evidenceSignals?.length ?? 0) > 0 || (claim.evidenceSignalIds?.length ?? 0) > 0,
      ) || false
    );
  }

  private buildSlideTicks(): PresentationTimelineSlideTick[] {
    const start = parseDate(this.timeWindow.startDate);
    const end = parseDate(this.timeWindow.endDate);
    if (!start || !end || start > end) {
      return [{ key: 'window', label: 'Window', left: 0, major: true }];
    }

    const durationDays = Math.max(1, (end.getTime() - start.getTime()) / 86_400_000);
    const stepMonths =
      this.profile.tickMonths || (durationDays <= 210 ? 1 : durationDays <= 820 ? 3 : 6);
    const ticks: PresentationTimelineSlideTick[] = [];
    const cursor = alignCursor(start, stepMonths);
    while (cursor <= end && ticks.length < 10) {
      const left = dateLeftWithinWindow(
        dateToString(cursor),
        this.timeWindow.startDate,
        this.timeWindow.endDate,
      );
      if (left >= 0 && left <= 100) {
        ticks.push({
          key: `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`,
          label: tickLabel(cursor, stepMonths),
          left,
          major: isMajorTick(cursor, stepMonths),
        });
      }
      cursor.setUTCMonth(cursor.getUTCMonth() + stepMonths);
    }
    if (!ticks.length) {
      ticks.push({ key: 'start', label: tickLabel(start, stepMonths), left: 0, major: true });
      ticks.push({ key: 'end', label: tickLabel(end, stepMonths), left: 100, major: true });
    }
    return ticks;
  }

  private todayLeft() {
    const start = Date.parse(`${this.timeWindow.startDate}T00:00:00Z`);
    const end = Date.parse(`${this.timeWindow.endDate}T00:00:00Z`);
    const current = Date.parse(`${this.todayIso}T00:00:00Z`);
    return ((current - start) / Math.max(end - start, 1)) * 100;
  }

  private resolveToday() {
    return (
      this.timeline.storyWindow?.today ??
      this.input.dashboard?.storyWindow?.today ??
      new Date().toISOString().slice(0, 10)
    );
  }

  private resolveGeneratedAt() {
    if (!this.input.generatedAt) {
      return this.todayIso;
    }
    if (typeof this.input.generatedAt === 'string') {
      return this.input.generatedAt;
    }
    return dateToString(this.input.generatedAt);
  }

  private resolveSelectionWindow() {
    const defaults = presentationSelectionWindowDefaults(this.mode, this.todayIso);
    return resolveStoryWindow(
      {
        recentWindowDays: this.filters.recentWindowDays ?? String(defaults.recentWindowDays),
        upcomingWindowDays: this.filters.upcomingWindowDays ?? String(defaults.upcomingWindowDays),
      },
      this.todayIso,
    );
  }

  private resolveTimelineWindow() {
    const defaults = defaultTimelineWindow();
    return {
      startDate: this.timeline.timeWindow.startDate ?? this.filters.startDate ?? defaults.startDate,
      endDate: this.timeline.timeWindow.endDate ?? this.filters.endDate ?? defaults.endDate,
      view: this.timeline.timeWindow.view ?? this.filters.view ?? 'year',
    };
  }
}

function emptyLaneLayout(): PresentationTimelineLaneLayout {
  return {
    nodes: [],
    density: 'low',
    lanes: 1,
    hasClusters: false,
    hasSuppressedLabels: false,
    visibleEventCount: 0,
    clusteredEventCount: 0,
  };
}

function programSlideName(name: string) {
  return name
    .split(' - ')[0]
    .replace(' and Predictive Maintenance', ' / Predictive Maintenance')
    .replace(' Command Center', '')
    .replace(' Visibility', '')
    .replace(' Response', '')
    .trim();
}

function presentationSafeMarker(marker: TimelineMarker): TimelineMarker {
  return {
    ...marker,
    title: readableText(marker.title) || 'Roadmap value moment',
    outcomeStatement: readableText(marker.outcomeStatement),
    impactScore: clampPresentationValueScore(marker.impactScore),
    valueCategoryName: readableText(marker.valueCategoryName),
    kpis: marker.kpis ?? [],
    contributionClaims: marker.contributionClaims ?? [],
  };
}

function readableText(value: string | null | undefined) {
  return (value ?? '').trim();
}

function finiteNumber(value: number | null | undefined, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampPresentationValueScore(value: number | null | undefined) {
  const numeric = finiteNumber(value, 5);
  return Math.round(Math.max(1, Math.min(10, numeric)) * 10) / 10;
}

function valueStatusLabel(status: PresentationTimelineValueStatus) {
  const labels: Record<PresentationTimelineValueStatus, string> = {
    delivered: 'Delivered',
    upcoming: 'Upcoming',
    atRisk: 'Needs decision',
    needsValidation: 'Watch',
  };
  return labels[status];
}

const SOURCE_PROOF_SUPPLIER_MATERIAL_TERMS = [
  'supplier',
  'supplier commitment',
  'supplier portal',
  'vendor',
  'shortage',
  'shortage warning',
  'material',
  'material readiness',
  'asn',
  'asn accuracy',
  'purchase order',
  'past due po',
  'past due purchase order',
  'procurement',
  'part availability',
  'parts availability',
  'kit readiness',
  'kitting',
  'inventory',
  'stockout',
  'spare',
  'spares',
  'service parts',
] as const;

const SOURCE_PROOF_SUPPLIER_MATERIAL_SOURCE_SYSTEM_TERMS = [
  'supplier portal',
  'asn',
  'asn accuracy',
  'erp',
  'inventory spares system',
  'inventory proof',
  'purchase order',
  'procurement',
] as const;

const SOURCE_PROOF_MACHINE_READINESS_TERMS = [
  'machine',
  'machine capacity',
  'machine readiness',
  'machine visibility',
  'machine telemetry',
  'critical machine',
  'critical machining',
  'asset readiness',
  'asset health',
  'equipment capacity',
  'constrained equipment',
  'constrained machine',
  'bottleneck machine',
  'predictive maintenance',
  'maintenance alert',
  'maintenance work order',
  'cmms',
  'oee',
  'unplanned downtime',
  'downtime',
  'mtbf',
  'mttr',
] as const;

const SOURCE_PROOF_MACHINE_READINESS_SOURCE_SYSTEM_TERMS = [
  'machine telemetry',
  'cmms',
  'maintenance work order',
  'maintenance work order system',
  'oee',
  'mtbf',
  'mttr',
] as const;

const SOURCE_PROOF_PENDING_TERMS = [
  'pending source proof',
  'source proof pending',
  'source proof',
  'source owned',
  'needs proof',
  'need proof',
  'needs validation',
  'validation pending',
  'pending validation',
  'confirmation needed',
  'needs confirmation',
  'not validated',
  'missing evidence',
  'evidence needed',
] as const;

const SOURCE_PROOF_RULES = [
  {
    contextTerms: SOURCE_PROOF_SUPPLIER_MATERIAL_TERMS,
    sourceSystemTerms: SOURCE_PROOF_SUPPLIER_MATERIAL_SOURCE_SYSTEM_TERMS,
    caveatLabel: 'Supplier Portal / ASN / ERP confirmation needed',
    footerSubjectSingular: 'supplier/material value moment needs',
    footerSubjectPlural: 'supplier/material value moments need',
    footerSystemLabel: 'Supplier Portal / ASN / ERP',
  },
  {
    contextTerms: SOURCE_PROOF_MACHINE_READINESS_TERMS,
    sourceSystemTerms: SOURCE_PROOF_MACHINE_READINESS_SOURCE_SYSTEM_TERMS,
    caveatLabel: 'Machine Telemetry / CMMS / Maintenance Work Order confirmation needed',
    footerSubjectSingular: 'factory-machine value moment needs',
    footerSubjectPlural: 'factory-machine value moments need',
    footerSystemLabel: 'Machine Telemetry / CMMS / Maintenance Work Order',
  },
] as const;

function presentationTextHasAny(value: string, terms: readonly string[]) {
  return terms.some((term) => textHasTerm(value, normalizeSearchText(term)));
}

function isFinanceReviewValueCard(card: PresentationTimelineValueCard) {
  return card.statusLabel === 'Finance review';
}

function financeReviewFooterNote(count: number) {
  return count > 0
    ? 'Finance review: forecast savings or capital release need Finance validation.'
    : '';
}

function isSourceProofValueCard(card: PresentationTimelineValueCard) {
  return Boolean(card.sourceProofCaveatLabel);
}

function sourceProofFooterNote(cards: PresentationTimelineValueCard[]) {
  const count = cards.length;
  if (count <= 0) {
    return '';
  }
  const matchedRules = SOURCE_PROOF_RULES.filter((rule) =>
    cards.some((card) => card.sourceProofCaveatLabel === rule.caveatLabel),
  );
  if (matchedRules.length === 1) {
    const rule = matchedRules[0];
    const valueMomentLabel =
      count === 1 ? rule.footerSubjectSingular : rule.footerSubjectPlural;
    return `Source proof: ${count} visible ${valueMomentLabel} ${rule.footerSystemLabel} confirmation before briefing.`;
  }

  const sourceSystemLabels = matchedRules.map((rule) => rule.footerSystemLabel).join('; ');
  const valueMomentLabel =
    count === 1 ? 'value moment needs' : 'value moments need';
  const suffix = sourceSystemLabels ? ` (${sourceSystemLabels})` : '';
  return `Source proof: ${count} visible ${valueMomentLabel} source-system confirmation before briefing${suffix}.`;
}

function isKpiMetricGapValueCard(card: PresentationTimelineValueCard) {
  return card.kpiTags.every((tag) => !tag.trim());
}

function kpiMetricGapFooterNote(count: number) {
  if (count <= 0) {
    return '';
  }
  const valueMomentLabel = count === 1 ? 'value moment needs' : 'value moments need';
  return `KPI / Metric link needed: ${count} visible ${valueMomentLabel} a source-owned measure before briefing.`;
}

const PRESENTATION_SELECTION_ROLE_ORDER: readonly PresentationTimelineSelectionRole[] = [
  'sponsor-attention',
  'recent-delivered',
  'near-term-upcoming',
  'ready-to-brief',
  'needs-validation',
] as const;

function uniqueSelectionRoles(
  roles: readonly PresentationTimelineSelectionRole[],
): PresentationTimelineSelectionRole[] {
  return PRESENTATION_SELECTION_ROLE_ORDER.filter((role) => roles.includes(role));
}

function primarySelectionRole(
  roles: readonly PresentationTimelineSelectionRole[],
): PresentationTimelineSelectionRole | 'none' {
  return PRESENTATION_SELECTION_ROLE_ORDER.find((role) => roles.includes(role)) ?? 'none';
}

function primarySelectionRoleForStatus(
  roles: readonly PresentationTimelineSelectionRole[],
  status: PresentationTimelineValueStatus,
): PresentationTimelineSelectionRole | 'none' {
  if (status === 'delivered' && roles.includes('recent-delivered')) {
    return 'recent-delivered';
  }
  return primarySelectionRole(roles);
}

function highestGroupedScore(valueCards: PresentationTimelineValueCard[]) {
  return clampPresentationValueScore(
    Math.max(...valueCards.map((card) => card.valueScore).filter(Number.isFinite), 1),
  );
}

function groupedCardStatus(
  valueCards: PresentationTimelineValueCard[],
): PresentationTimelineValueStatus {
  if (valueCards.some((card) => card.status === 'atRisk' || card.visualState === 'at-risk')) {
    return 'atRisk';
  }
  if (
    valueCards.some(
      (card) => card.status === 'needsValidation' || card.visualState === 'evidence-needed',
    )
  ) {
    return 'needsValidation';
  }
  const deliveredCount = valueCards.filter((card) => card.status === 'delivered').length;
  const upcomingCount = valueCards.filter((card) => card.status === 'upcoming').length;
  if (upcomingCount > deliveredCount) {
    return 'upcoming';
  }
  if (deliveredCount > 0) {
    return 'delivered';
  }
  return valueCards[0]?.status ?? 'upcoming';
}

function mergedCardState(valueCards: PresentationTimelineValueCard[]): MarkerState {
  if (valueCards.some((card) => card.status === 'atRisk' || card.visualState === 'at-risk')) {
    return 'at-risk';
  }
  if (
    valueCards.some(
      (card) => card.status === 'needsValidation' || card.visualState === 'evidence-needed',
    )
  ) {
    return 'evidence-needed';
  }
  if (valueCards.some((card) => card.status === 'upcoming' || card.visualState === 'forecast')) {
    return 'forecast';
  }
  return 'validated';
}

function strongestGroupedCard(
  valueCards: PresentationTimelineValueCard[],
  fallbackCard: PresentationTimelineValueCard,
  todayIso: string,
) {
  return (
    [...valueCards].sort(
      (a, b) =>
        b.valueScore - a.valueScore ||
        Number(b.highImpact) - Number(a.highImpact) ||
        groupedStatusPriority(b) - groupedStatusPriority(a) ||
        dateDistanceFromToday(a.date, todayIso) - dateDistanceFromToday(b.date, todayIso) ||
        a.id.localeCompare(b.id),
    )[0] ?? fallbackCard
  );
}

function groupedStatusPriority(card: PresentationTimelineValueCard) {
  if (card.status === 'atRisk' || card.visualState === 'at-risk') {
    return 4;
  }
  if (card.status === 'needsValidation' || card.visualState === 'evidence-needed') {
    return 3;
  }
  if (card.status === 'delivered' || card.visualState === 'validated') {
    return 2;
  }
  return 1;
}

export function presentationGroupedValueMomentCopy(
  valueCards: PresentationTimelineValueCard[],
  status: PresentationTimelineValueStatus = groupedCardStatus(valueCards),
) {
  const count = Math.max(1, valueCards.length);
  const theme = dominantGroupedTheme(valueCards);
  const noun = groupedThemeNoun(status, theme);
  const title = truncate(`+${count} ${theme} ${noun}`, 52);
  return {
    title,
    theme,
    businessValue: groupedThemeBusinessValue(theme, status),
  };
}

function dominantGroupedTheme(valueCards: PresentationTimelineValueCard[]) {
  const aggregateText = normalizeSearchText(
    valueCards
      .flatMap((card) => [
        card.title,
        card.shortDescription,
        card.businessValue,
        card.programName,
        card.initiativeName,
        ...card.categoryTags,
        ...card.kpiTags,
      ])
      .join(' '),
  );
  const matches = GROUPED_VALUE_THEME_RULES.map((rule, index) => ({
    rule,
    index,
    score: rule.terms.reduce(
      (total, term) => total + (textHasTerm(aggregateText, normalizeSearchText(term)) ? 1 : 0),
      0,
    ),
  }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return matches[0]?.rule.label ?? 'roadmap value';
}

function groupedThemeNoun(status: PresentationTimelineValueStatus, theme: string) {
  if (status === 'atRisk' || status === 'needsValidation') {
    return 'risks';
  }
  if (theme.includes('response')) {
    return 'improvements';
  }
  return 'gains';
}

function groupedThemeBusinessValue(theme: string, status: PresentationTimelineValueStatus) {
  if (status === 'atRisk') {
    return truncate(`Needs decision across ${theme}.`, 78);
  }
  if (status === 'needsValidation') {
    return truncate(`Watch across ${theme}.`, 78);
  }
  if (status === 'upcoming') {
    return truncate(`Near-term value grouped around ${theme}.`, 78);
  }
  return truncate(`Delivered value grouped around ${theme}.`, 78);
}

const GROUPED_VALUE_THEME_RULES: ReadonlyArray<{
  label: string;
  terms: readonly string[];
}> = [
  {
    label: 'material readiness',
    terms: [
      'material',
      'material readiness',
      'supplier',
      'shortage',
      'shortages',
      'procurement',
      'purchase order',
      'part availability',
      'spare',
      'spares',
      'inventory',
      'kitting',
      'supplier commitment',
    ],
  },
  {
    label: 'engineering response',
    terms: [
      'engineering',
      'engineering response',
      'technical disposition',
      'disposition',
      'mrb',
      'bfe',
      'digital thread',
      'plm',
      'change flow',
      'manufacturing engineering',
      'service engineering',
    ],
  },
  {
    label: 'support readiness',
    terms: [
      'support',
      'customer support',
      'aog',
      'mro',
      'field service',
      'return to service',
      'return-to-service',
      'depot',
      'warranty',
      'operator support',
      'service recovery',
      'escalation',
    ],
  },
  {
    label: 'production readiness',
    terms: [
      'production',
      'build',
      'build readiness',
      'completion',
      'inspection',
      'shop floor',
      'shop-floor',
      'throughput',
      'wip',
      'factory execution',
      'release readiness',
      'quality',
      'rework',
    ],
  },
  {
    label: 'routing quality',
    terms: ['routing', 'route quality', 'work instruction', 'traveler', 'planning issue'],
  },
  {
    label: 'machine readiness',
    terms: ['machine', 'predictive', 'maintenance', 'downtime', 'oee', 'telemetry'],
  },
];

function groupedReadinessLabel(
  valueCards: PresentationTimelineValueCard[],
  visualState: MarkerState,
) {
  if (visualState === 'at-risk') {
    return 'Needs decision';
  }
  if (visualState === 'evidence-needed') {
    return 'Watch';
  }
  const deliveredCount = valueCards.filter((card) => card.status === 'delivered').length;
  const upcomingCount = valueCards.filter((card) => card.status === 'upcoming').length;
  if (deliveredCount >= upcomingCount && deliveredCount > 0) {
    return deliveredCount === 1 ? '1 delivered' : `${deliveredCount} delivered`;
  }
  return upcomingCount === 1 ? '1 upcoming' : `${upcomingCount} upcoming`;
}

function groupedDecisionNeeded(
  valueCards: PresentationTimelineValueCard[],
  status: PresentationTimelineValueStatus,
) {
  const attentionDecision = valueCards.find((card) =>
    ['atRisk', 'needsValidation'].includes(card.status),
  )?.decisionNeeded;
  if (status === 'atRisk') {
    return attentionDecision || 'Resolve sponsor attention across grouped value moments';
  }
  if (status === 'needsValidation') {
    return attentionDecision || 'Validate grouped value moments';
  }
  if (status === 'upcoming') {
    return 'Review near-term grouped value moments';
  }
  return 'Brief grouped delivered value';
}

function groupedLeadershipAction(
  valueCards: PresentationTimelineValueCard[],
): TimelineLeadershipAction {
  const actionPriority: TimelineLeadershipAction[] = [
    'Escalate',
    'Unblock',
    'Fund',
    'De-scope',
    'Assign owner',
    'Validate',
    'Refresh evidence',
    'Accelerate',
    'Confirm review',
  ];
  return (
    actionPriority.find((action) => valueCards.some((card) => card.leadershipAction === action)) ??
    valueCards[0]?.leadershipAction ??
    'Confirm review'
  );
}

function qualityReworkMarkerPriorityBoost(marker: TimelineMarker) {
  const rollup = deriveQualityReworkReadiness({
    initiative: presentationMarkerInitiative(marker),
    valueItems: [presentationMarkerValueItem(marker)],
  });
  if (!rollup.isRelevant) {
    return 0;
  }
  return Math.min(
    64,
    rollup.signals.reduce(
      (total, signal) => total + MANUFACTURING_QUALITY_REWORK_SIGNAL_WEIGHTS[signal],
      0,
    ),
  );
}

function presentationMarkerInitiative(marker: TimelineMarker): Initiative {
  return {
    id: `presentation-${marker.id}-initiative`,
    programId: 'presentation-timeline',
    parentInitiativeId: null,
    title: marker.title,
    shortTitle: marker.title,
    description: marker.outcomeStatement,
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'presentation-timeline',
    owner: PRESENTATION_TIMELINE_SYSTEM_USER,
    sponsorName: '',
    beneficiarySummary: marker.outcomeStatement,
    startDate: marker.startDate,
    endDate: marker.endDate ?? marker.startDate,
    valueItemCount: 1,
    averageImpactScore: marker.impactScore,
  };
}

function presentationMarkerValueItem(marker: TimelineMarker): IncrementalValueItem {
  return {
    id: marker.id,
    initiativeId: `presentation-${marker.id}-initiative`,
    sourceTemplateTitle: marker.sourceTemplateTitle,
    valueCategoryId: marker.valueCategoryId,
    title: marker.title,
    outcomeStatement: marker.outcomeStatement,
    technicalInputSummary: marker.technicalInputSummary,
    impactScore: marker.impactScore,
    impactLabel: marker.impactLabel,
    quantificationType: marker.quantificationType ?? 'directional',
    confidenceLevel: marker.confidenceLevel,
    beneficiaryType: marker.beneficiaryType,
    startDate: marker.startDate,
    endDate: marker.endDate ?? null,
    isPointInTime: !marker.endDate,
    evidenceSummary: marker.evidenceSummary,
    notes: marker.notes,
    kpiIds: marker.kpis.map((kpi) => kpi.id),
    linkedKPIs: marker.kpis,
    contributionClaims: marker.contributionClaims,
    valueCategory: marker.valueCategoryName
      ? {
          id: marker.valueCategoryId,
          categoryKey: normalizeSearchText(marker.valueCategoryName).replace(/\s+/g, '-'),
          categoryName: marker.valueCategoryName,
          description: marker.valueCategoryName,
          colorToken: 'slate',
        }
      : undefined,
    createdBy: PRESENTATION_TIMELINE_SYSTEM_USER,
    updatedAt: marker.updatedAt ?? `${marker.startDate}T00:00:00.000Z`,
  };
}

function uniqueLimited(values: string[], limit: number) {
  return Array.from(new Set(values.filter(Boolean))).slice(0, limit);
}

function programHealthLabel(valueCards: PresentationTimelineValueCard[]): {
  label: string;
  tone: MarkerState | 'positive' | 'neutral';
} {
  if (
    valueCards.some(
      (card) =>
        card.status === 'atRisk' ||
        card.visualState === 'at-risk' ||
        card.leadershipAction === 'Escalate' ||
        card.leadershipAction === 'Unblock' ||
        card.leadershipAction === 'Fund' ||
        card.leadershipAction === 'De-scope' ||
        card.leadershipAction === 'Assign owner',
    )
  ) {
    return { label: 'Needs decision', tone: 'at-risk' };
  }
  if (
    valueCards.some(
      (card) =>
        card.status === 'needsValidation' ||
        card.visualState === 'evidence-needed' ||
        card.leadershipAction === 'Validate' ||
        card.leadershipAction === 'Refresh evidence',
    )
  ) {
    return { label: 'Watch', tone: 'evidence-needed' };
  }
  if (valueCards.some((card) => card.status === 'delivered')) {
    return { label: 'Delivered', tone: 'positive' };
  }
  if (valueCards.some((card) => card.status === 'upcoming')) {
    return { label: 'Near-term watch', tone: 'forecast' };
  }
  return { label: 'Watch', tone: 'neutral' };
}

function valueMomentCountLabel(count: number) {
  return count === 1 ? '1 value moment' : `${count} value moments`;
}

function businessReadinessLabel(label: string) {
  const normalized = normalizeSearchText(label);
  if (normalized.includes('decision needed') || normalized.includes('at risk')) {
    return 'Needs decision';
  }
  if (normalized.includes('needs validation')) {
    return 'Watch';
  }
  if (normalized.includes('evidence ready')) {
    return 'On track';
  }
  if (normalized.includes('delivered')) {
    return 'Delivered';
  }
  if (normalized.includes('forecast') || normalized.includes('upcoming')) {
    return 'Upcoming';
  }
  return label.trim() || 'On track';
}

function briefingActionLabel(action: TimelineLeadershipAction) {
  const labels: Record<TimelineLeadershipAction, string> = {
    Accelerate: 'Delivered',
    Unblock: 'Resolve blocker',
    Fund: 'Needs decision',
    Validate: 'Watch',
    'De-scope': 'Needs decision',
    Escalate: 'Needs decision',
    'Refresh evidence': 'Refresh proof',
    'Refresh proof': 'Refresh proof',
    'Assign owner': 'Assign owner',
    'Confirm review': 'Delivered',
  };
  return labels[action];
}

function sentenceFragment(value: string) {
  return value.trim().replace(/[.!?]+$/g, '') || 'not available';
}

function averageScore(cards: PresentationTimelineValueCard[]) {
  if (!cards.length) {
    return 0;
  }
  return (
    Math.round((cards.reduce((total, card) => total + card.valueScore, 0) / cards.length) * 10) / 10
  );
}

function countLabels(labels: string[]) {
  const counts = new Map<string, number>();
  for (const label of labels) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function textHasTerm(value: string, normalizedTerm: string) {
  if (!normalizedTerm) {
    return false;
  }
  return ` ${normalizeSearchText(value)} `.includes(` ${normalizedTerm} `);
}

function parsePresentationTimelineValueFocusToken(
  value: string,
): PresentationTimelineValueFocus | null {
  const normalized = normalizeSearchText(value).replace(/\s+/g, '-');
  if (normalized === 'recent-delivered' || normalized === 'recent' || normalized === 'delivered') {
    return 'recent-delivered';
  }
  if (
    normalized === 'near-term-upcoming' ||
    normalized === 'near-term' ||
    normalized === 'upcoming' ||
    normalized === 'forecast'
  ) {
    return 'near-term-upcoming';
  }
  if (
    normalized === 'sponsor-attention' ||
    normalized === 'needs-sponsor-attention' ||
    normalized === 'attention' ||
    normalized === 'at-risk'
  ) {
    return 'sponsor-attention';
  }
  if (normalized === 'ready-to-brief' || normalized === 'briefable' || normalized === 'ready') {
    return 'ready-to-brief';
  }
  if (
    normalized === 'needs-validation' ||
    normalized === 'validation' ||
    normalized === 'needs-evidence'
  ) {
    return 'needs-validation';
  }
  return null;
}

function uniqueValueFocus(
  values: readonly PresentationTimelineValueFocus[],
): PresentationTimelineValueFocus[] {
  return PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS.map((option) => option.id).filter((option) =>
    values.includes(option),
  );
}

function clampInteger(
  value: number | string | null | undefined,
  fallback: number,
  min: number,
  max: number,
) {
  const numeric = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(numeric)));
}

function normalizeSearchText(value: string | null | undefined) {
  return (value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[/_-]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value: string, maxLength: number) {
  const text = value.trim();
  if (text.length <= maxLength) {
    return text;
  }
  if (maxLength <= 3) {
    return text.slice(0, Math.max(0, maxLength));
  }
  return `${text.slice(0, Math.max(0, maxLength - 3)).trimEnd()}...`;
}

function signedDayDistance(date: string, anchorDate: string) {
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${anchorDate}T00:00:00Z`)) / 86_400_000,
  );
}

function dateDistanceFromToday(date: string, today: string) {
  return Math.abs(signedDayDistance(date, today));
}

function earliestDate(dates: string[]) {
  return [...dates].filter(Boolean).sort((a, b) => a.localeCompare(b))[0];
}

function latestDate(dates: string[]) {
  return [...dates].filter(Boolean).sort((a, b) => b.localeCompare(a))[0];
}

function parseDate(date: string) {
  const value = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(value.getTime()) ? null : value;
}

function formatDisplayDate(date: string) {
  const value = parseDate(date.slice(0, 10));
  if (!value) {
    return date;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(value);
}

function hasExplicitTimelineWindow(params: QueryReader) {
  return Boolean(
    params.get('startDate') ||
    params.get('endDate') ||
    params.get('viewportStart') ||
    params.get('viewportEnd') ||
    params.get('timelineHorizonStart') ||
    params.get('timelineHorizonEnd'),
  );
}

function presentationModeWindow(mode: PresentationTimelineMode, reference: Date | string) {
  const anchor =
    parseDate(typeof reference === 'string' ? reference : dateToString(reference)) ?? new Date();
  if (mode === 'near-term') {
    return {
      startDate: dateToString(addUtcMonths(startOfQuarter(anchor), -3)),
      endDate: dateToString(addUtcDays(addUtcMonths(startOfQuarter(anchor), 6), -1)),
    };
  }
  if (mode === 'strategic') {
    const start = new Date(Date.UTC(anchor.getUTCFullYear(), 0, 1));
    const end = new Date(Date.UTC(anchor.getUTCFullYear() + 3, 11, 31));
    return {
      startDate: dateToString(start),
      endDate: dateToString(end),
    };
  }
  const start = new Date(Date.UTC(anchor.getUTCFullYear(), 0, 1));
  const end = new Date(Date.UTC(anchor.getUTCFullYear(), 11, 31));
  return {
    startDate: dateToString(start),
    endDate: dateToString(end),
  };
}

function presentationSelectionWindowDefaults(
  mode: PresentationTimelineMode,
  reference: Date | string,
) {
  const profile = PRESENTATION_MODE_PROFILES[mode];
  const anchor =
    parseDate(typeof reference === 'string' ? reference : dateToString(reference)) ?? new Date();
  if (mode === 'strategic') {
    return {
      recentWindowDays: profile.recentWindowDays,
      upcomingWindowDays: profile.upcomingWindowDays,
    };
  }
  const quarterStart = startOfQuarter(anchor);
  const priorQuarterStart = addUtcMonths(quarterStart, -3);
  const nextQuarterEnd = addUtcDays(addUtcMonths(quarterStart, 6), -1);
  return {
    recentWindowDays: Math.max(90, utcDaySpan(priorQuarterStart, anchor)),
    upcomingWindowDays: Math.max(1, utcDaySpan(anchor, nextQuarterEnd)),
  };
}

function utcDaySpan(start: Date, end: Date) {
  return Math.max(0, Math.ceil((end.getTime() - start.getTime()) / 86_400_000));
}

function startOfQuarter(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), Math.floor(date.getUTCMonth() / 3) * 3, 1));
}

function addUtcMonths(date: Date, months: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
}

function addUtcDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86_400_000);
}

function alignCursor(start: Date, stepMonths: number) {
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  if (stepMonths === 3) {
    cursor.setUTCMonth(Math.floor(cursor.getUTCMonth() / 3) * 3);
  }
  if (stepMonths === 6) {
    cursor.setUTCMonth(cursor.getUTCMonth() < 6 ? 0 : 6);
  }
  if (stepMonths === 12) {
    cursor.setUTCMonth(0);
  }
  while (cursor < start) {
    cursor.setUTCMonth(cursor.getUTCMonth() + stepMonths);
  }
  return cursor;
}

function isMajorTick(date: Date, stepMonths: number) {
  if (stepMonths <= 1) {
    return date.getUTCMonth() % 3 === 0;
  }
  if (stepMonths === 3) {
    return date.getUTCMonth() === 0;
  }
  return true;
}

function tickLabel(date: Date, stepMonths: number) {
  if (stepMonths === 1) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    }).format(date);
  }
  if (stepMonths === 6) {
    return `${date.getUTCMonth() < 6 ? 'H1' : 'H2'} ${String(date.getUTCFullYear()).slice(2)}`;
  }
  if (stepMonths === 12) {
    return String(date.getUTCFullYear());
  }
  return `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${String(date.getUTCFullYear()).slice(2)}`;
}

function dateToString(date: Date) {
  return date.toISOString().slice(0, 10);
}
