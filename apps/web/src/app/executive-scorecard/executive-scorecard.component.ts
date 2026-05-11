import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { copyShareableUrl, copyTextToClipboard } from '../core/meeting-actions';
import { ValueTrakApi } from '../core/api.service';
import { SkeletonPatternComponent } from '../shared/components/ui/skeleton-pattern.component';
import { EmptyStateComponent } from '../shared/components/ui/empty-state.component';
import { ExecutiveBriefComponent } from '../shared/components/ui/executive-brief.component';
import { ExecutiveReviewPresetSelectorComponent } from '../shared/components/ui/executive-review-preset-selector.component';
import { ExecutiveAttentionQueueComponent } from '../shared/components/ui/executive-attention-queue.component';
import { LeadershipDecisionLedgerComponent } from '../shared/components/ui/leadership-decision-ledger.component';
import { ManufacturingValueChainSummaryComponent } from '../shared/components/ui/manufacturing-value-chain-summary.component';
import { ValueTimingStoryComponent } from '../shared/components/ui/value-timing-story.component';
import { OutcomeInfluenceSummaryComponent } from './outcome-influence-summary.component';
import { ValueRealizationReviewComponent } from './value-realization-review.component';
import { ExecutiveBriefingQueueComponent } from './executive-briefing-queue.component';
import { ScorecardTimelineSupportComponent } from './scorecard-timeline-support.component';
import { ScorecardPresentationBoardComponent } from './scorecard-presentation-board.component';
import { ScorecardReadinessStripComponent } from './scorecard-readiness-strip.component';
import {
  PortfolioLandingComponent,
  type PortfolioLandingVm,
  type PortfolioValueItemVm,
} from './portfolio-landing.component';
import { buildExecutivePortfolioSummary } from '../core/executive-briefing-view-model';
import {
  buildScopeChips,
  parseValueStoryViewState,
  programIdArray,
  serializeValueStoryViewState,
  withProgramIds,
} from '../core/value-story-view-state';
import {
  buildExecutiveValueItemRollup,
  valueItemNeedsExecutiveEvidence,
} from '../core/executive-value-rollups';
import {
  programHealthFromValueItems,
  type ProgramHealth,
  type ProgramHealthTone,
} from '../core/program-health';
import { buildValueTimingStory } from '../core/value-timing-story';
import { buildRoadmapNarrativeBrief } from '../core/roadmap-narrative-brief';
import {
  buildLeadershipDecisionLedger,
  incrementalValueItemToDecisionSource,
} from '../core/leadership-decision-ledger';
import { buildExecutiveAttentionQueue } from '../core/executive-attention-queue';
import type {
  BusinessArea,
  BenefitRealizationStatus,
  BriefingReadiness,
  ConfidenceLevel,
  DashboardSummary,
  EvidenceType,
  IncrementalValueItem,
  Initiative,
  Kpi,
  Program,
  RepairAction,
  TimelineResponse,
  ValueCategory,
  ValueItemContributionClaim,
  ValueStoryFilters,
} from '@value-trak/types';
import {
  addDays,
  attributionStrengthLabel,
  briefingReadinessLabel,
  businessOutcomeMetricForKpi,
  businessCapabilityLabel,
  dateOnly,
  contributionClaimForKpi,
  contributionClaimReviewBadges,
  contributionTypeLabel,
  evidenceSignalsForClaim,
  evidenceTypeLabel,
  formatEvidenceSignalDisplay,
  generateExecutiveTalkingPoint,
  getBriefingReadiness,
  getReviewState,
  interpolateNeedleMoverColor,
  leadingIndicatorById,
  leadingOperationalIndicatorForKpi,
  outcomeMetricById,
  recommendedNextAction,
  realizationStatusLabel,
  reviseContributionClaim,
  reviewCadenceLabel,
  reviewStateLabel,
} from '@value-trak/types';

type ConfidenceBand = 'high' | 'medium' | 'low';
type SeverityBand = 'moderate' | 'high' | 'critical' | 'none';
type AttentionReason =
  | 'slipped_value_date'
  | 'low_confidence'
  | 'blocked_high_severity'
  | 'decision_due_soon'
  | 'value_cutoff';
type AttentionSignal = {
  reason: AttentionReason;
  reasonLabel: string;
  severityBand: 'moderate' | 'high' | 'critical';
  rank: number;
  riskSummary: string;
  neededAction: string;
};
type DetailDrawer =
  | {
      title: string;
      description: string;
      valueItems: ScorecardValueItemVm[];
      attentionItems?: never;
    }
  | {
      title: string;
      description: string;
      attentionItems: ScorecardAttentionItemVm[];
      valueItems?: never;
    };
type LoadResult<T> = { data: T | null; error: boolean };
type ExecutiveQueryParams = ValueStoryFilters & {
  confidence?: ConfidenceLevel;
  presentation?: string;
};
type SourceValueItem = IncrementalValueItem & {
  linkedKPIs?: Kpi[];
  valueCategory?: ValueCategory;
  initiative?: Initiative;
};
type TimelineSnapshotLayout = {
  markers: ScorecardTimelineMarkerVm[];
  overflowCount: number;
  window: { startDate: string; endDate: string };
};
type ScorecardDrawerDraft = {
  id: string;
  title: string;
  outcomeStatement: string;
  startDate: string;
  impactScore: number;
  confidenceLevel: ConfidenceLevel;
  evidenceSummary: string;
  notes: string;
  saving: boolean;
  error?: string;
  saved?: boolean;
};
type RealizationReviewDraft = {
  realizationStatus: BenefitRealizationStatus;
  confidence: ConfidenceLevel;
  reviewNote: string;
  evidenceSignalAdded: boolean;
  forecastChanged: boolean;
  attributionChanged: boolean;
  nextReviewDate: string;
};
const ATTENTION_RULES = {
  slippedBeyondDays: 14,
  lowConfidenceImpact: 4,
  blockerImpact: 3,
  decisionWindowDays: 30,
  valueAtRiskImpactCutoff: 5,
} as const;

export interface ExecutiveScorecardVm {
  header: {
    title: string;
    subtitle: string;
    dateRangeLabel: string;
    presentationMode: boolean;
  };
  summary: {
    realized: {
      displayValue: string;
      supportingText: string;
      deltaLabel?: string;
      metricType: 'currency' | 'count' | 'directional';
    };
    forecast180d: {
      displayValue: string;
      supportingText: string;
      confidenceBand?: ConfidenceBand;
      metricType: 'currency' | 'count' | 'directional';
    };
    atRisk: {
      displayValue: string;
      supportingText: string;
      severityBand?: SeverityBand;
      metricType: 'currency' | 'count' | 'directional';
    };
    programHealth: {
      displayValue: string;
      supportingText: string;
      onTrackCount: number;
      watchCount: number;
      atRiskCount: number;
    };
  };
  executiveBrief: {
    headline: string;
    supportingText: string;
    takeaways: Array<{
      label: string;
      value: string;
      tone?: 'attention' | 'steady' | 'positive' | 'forecast';
    }>;
  };
  portfolio: PortfolioLandingVm;
  benefitReadiness: ScorecardBenefitReadinessVm[];
  timelineSupportLanes: ScorecardTimelineSupportLaneVm[];
  recentDelivered: ScorecardValueItemVm[];
  upcomingMoments: ScorecardUpcomingItemVm[];
  leadershipAttention: ScorecardAttentionItemVm[];
  priorityRollups: ScorecardPriorityRollupVm[];
  kpiRollups: ScorecardKpiRollupVm[];
  realizationReview: ScorecardRealizationReviewVm;
  briefingQueue: ScorecardBriefingQueueItemVm[];
  programRollups: ScorecardProgramRollupVm[];
  trend: ScorecardTrendPointVm[];
  timelineSnapshot: ScorecardTimelineMarkerVm[];
  timelineSnapshotOverflowCount: number;
  timelineSnapshotTicks: ScorecardTimelineTickVm[];
  timelineSnapshotScaleLabel: string;
  timelineSnapshotWindow: { startDate: string; endDate: string };
  states: {
    loading: boolean;
    empty: boolean;
    partialError: boolean;
    errorMessage?: string;
  };
}

export interface ScorecardRealizationReviewVm {
  summaryCards: ScorecardRealizationReviewCardVm[];
  cadenceLabel: string;
}

export interface ScorecardRealizationReviewCardVm {
  key: string;
  title: string;
  count: number;
  outcomesLabel: string;
  programsLabel: string;
  strongestEvidenceLabel: string;
  actionCue: string;
}

export interface ScorecardBriefingQueueItemVm {
  id: string;
  valueItemId: string;
  claimId: string;
  outcomeName: string;
  programName: string;
  initiativeName?: string;
  claimSummary: string;
  strongestEvidenceLabel: string;
  realizationStatusLabel: string;
  attributionLabel: string;
  confidenceLabel: string;
  readiness: BriefingReadiness;
  readinessLabel: string;
  reviewStateLabel: string;
  recommendedTalkingPoint: string;
  nextAction: string;
}

export interface ScorecardBenefitReadinessVm {
  key: 'forecasted_value' | 'ready_to_brief' | 'validation_evidence_needed' | 'attention_needed';
  label: string;
  count: number;
  description: string;
  exampleLabel?: string;
  tone: 'ready' | 'forecast' | 'evidence' | 'risk';
}

export interface ScorecardTimelineSupportLaneVm {
  key: 'recent' | 'upcoming' | 'needs_evidence' | 'at_risk' | 'sponsor_attention';
  title: string;
  description: string;
  tone: 'ready' | 'forecast' | 'evidence' | 'risk' | 'attention';
  emptyTitle: string;
  emptyText: string;
  items: ScorecardTimelineSupportItemVm[];
}

export interface ScorecardTimelineSupportItemVm {
  id: string;
  title: string;
  contextLabel: string;
  timingLabel: string;
  readinessLabel: string;
  evidenceLabel: string;
  nextAction: string;
  tone: 'ready' | 'forecast' | 'evidence' | 'risk' | 'attention';
}

export interface ScorecardValueItemVm {
  id: string;
  title: string;
  programName: string;
  initiativeName?: string;
  dateLabel: string;
  categoryName?: string;
  confidenceBand?: ConfidenceBand;
  impactScore?: number;
  impactColor?: string;
  impactLabel?: string;
  summary: string;
  emphasis?: string;
}

export interface ScorecardUpcomingItemVm {
  id: string;
  title: string;
  programName: string;
  initiativeName?: string;
  dateLabel: string;
  categoryName?: string;
  confidenceBand?: ConfidenceBand;
  impactScore?: number;
  impactColor?: string;
  summary: string;
}

export interface ScorecardAttentionItemVm {
  id: string;
  title: string;
  programName?: string;
  categoryName?: string;
  confidenceBand?: ConfidenceBand;
  impactScore?: number;
  impactColor?: string;
  severityBand: 'moderate' | 'high' | 'critical';
  reasonLabel: string;
  riskSummary: string;
  valueAtRiskLabel?: string;
  neededAction: string;
  ownerLabel?: string;
  dueDateLabel?: string;
}

export interface ScorecardPriorityRollupVm {
  priorityName: string;
  realizedLabel?: string;
  forecastLabel?: string;
  atRiskLabel?: string;
  valueSignalLabel: string;
  exposureLabel: string;
  confidenceLabel: string;
  programScopeLabel: string;
  outcomeScopeLabel: string;
  evidenceLabel: string;
  executiveCue: string;
  realizedValue?: number;
  forecastValue?: number;
  atRiskValue?: number;
  totalValue: number;
}

export interface ScorecardProgramRollupVm {
  programId: string;
  programName: string;
  realizedLabel?: string;
  forecastLabel?: string;
  atRiskLabel?: string;
  valueSignalLabel: string;
  confidenceLabel: string;
  topOutcomeLabel: string;
  executiveCue: string;
  healthBand?: ProgramHealthTone;
  healthLabel?: string;
  healthReason?: string;
  visibleOutcomesLabel?: string;
}

export interface ScorecardKpiRollupVm {
  kpiId: string;
  kpiName: string;
  businessCapabilityLabel: string;
  executiveFamily: string;
  operationalDomain: string;
  measureCategory: string;
  metricDisplayValue: string;
  unitLabel?: string;
  deltaLabel?: string;
  trendDirection: 'up' | 'down' | 'flat';
  evidenceLabel: string;
  evidenceStrengthLabel: string;
  confidenceLabel: string;
  statusMixLabel: string;
  proofTypeMixLabel: string;
  attributionMixLabel: string;
  forecastedImpactLabel?: string;
  realizationStatusLabel: string;
  leadershipInterpretation: string;
  primaryContributionThemes: string[];
  claimsNeedingReviewLabel: string;
  contributingProgramsLabel: string;
  contributingInitiativesLabel: string;
  contributingValueItemsLabel: string;
  supportingKpis: string[];
  impactIndexLabel?: string;
  linkedValueItemsLabel: string;
  impactLabel: string;
  realizedLabel: string;
  forecastLabel: string;
  atRiskLabel: string;
  sortValue: number;
}

export interface ScorecardTrendPointVm {
  periodLabel: string;
  realizedValue?: number;
  forecastValue?: number;
  deliveredCount?: number;
}

export interface ScorecardTimelineMarkerVm {
  id: string;
  sequence: number;
  title: string;
  programName: string;
  date: string;
  dateLabel: string;
  markerType: 'delivered' | 'upcoming' | 'ready_to_brief' | 'needs_evidence' | 'at_risk';
  postureKey:
    | 'delivered_proof'
    | 'forecast_contribution'
    | 'ready_to_brief'
    | 'needs_evidence_validation'
    | 'sponsor_attention';
  postureLabel: string;
  readinessLabel: string;
  evidenceLabel: string;
  storyCue: string;
  confidenceBand?: ConfidenceBand;
  impactScore: number;
  color: string;
  impactColor: string;
  categoryName: string;
  initiativeName?: string;
  outcomeSummary: string;
  impactLabel: string;
  leftPct: number;
  lane: number;
}

export interface ScorecardTimelineTickVm {
  id: string;
  label: string;
  leftPct: number;
  emphasis?: 'month' | 'quarter' | 'year';
}

@Component({
  selector: 'ivt-executive-scorecard',
  imports: [
    DecimalPipe,
    NgTemplateOutlet,
    FormsModule,
    RouterLink,
    SkeletonPatternComponent,
    EmptyStateComponent,
    ExecutiveBriefComponent,
    ExecutiveReviewPresetSelectorComponent,
    ExecutiveAttentionQueueComponent,
    LeadershipDecisionLedgerComponent,
    ManufacturingValueChainSummaryComponent,
    ValueTimingStoryComponent,
    OutcomeInfluenceSummaryComponent,
    ValueRealizationReviewComponent,
    ExecutiveBriefingQueueComponent,
    ScorecardTimelineSupportComponent,
    ScorecardPresentationBoardComponent,
    ScorecardReadinessStripComponent,
    PortfolioLandingComponent,
  ],
  templateUrl: './executive-scorecard.component.html',
  styleUrls: [
    './executive-scorecard.component.css',
    './executive-scorecard-support.component.css',
    './executive-scorecard-drawer.component.css',
  ],
})
export class ExecutiveScorecardComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly dashboard = signal<DashboardSummary | null>(null);
  protected readonly timeline = signal<TimelineResponse | null>(null);
  protected readonly valueItems = signal<SourceValueItem[]>([]);
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly programs = signal<Program[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly repairActions = signal<RepairAction[]>([]);
  protected readonly filters = signal<ExecutiveQueryParams>(this.initialFilters());
  protected readonly captureMode = signal(this.route.snapshot.data['capture'] === true);
  protected readonly presentationRoute = signal(this.route.snapshot.data['presentation'] === true);
  protected readonly generatedAtLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
  protected readonly loading = signal(true);
  protected readonly partialError = signal(false);
  protected readonly fullError = signal(false);
  protected readonly copyNotice = signal('');
  protected readonly drawer = signal<DetailDrawer | null>(null);
  protected readonly drawerDrafts = signal<Record<string, ScorecardDrawerDraft>>({});
  protected readonly realizationReview = signal<{
    item: SourceValueItem;
    claim: ValueItemContributionClaim;
    draft: RealizationReviewDraft;
    saving: boolean;
    error?: string;
  } | null>(null);
  protected readonly highlightedTimelineMarkerId = signal<string | null>(null);

  protected readonly selectedProgramIds = computed(() => programIdArray(this.filters()));
  protected readonly scopeChips = computed(() =>
    buildScopeChips({
      filters: this.filters(),
      businessAreas: this.businessAreas(),
      programs: this.programs(),
      categories: this.categories(),
      includeDate: false,
    }),
  );
  protected readonly vm = computed(() => this.buildVm());
  protected readonly leadershipDecisionLedger = computed(() => {
    const programNameById = new Map(this.programs().map((program) => [program.id, program.name]));
    const sources = this.valueItems().map((item) =>
      incrementalValueItemToDecisionSource(
        item,
        item.initiative?.programId ? programNameById.get(item.initiative.programId) : undefined,
      ),
    );
    const selectedProgramIds = this.selectedProgramIds();
    const scopedRepairActions = this.repairActions().filter(
      (action) => !selectedProgramIds.length || selectedProgramIds.includes(action.programId ?? ''),
    );
    return buildLeadershipDecisionLedger({
      sources,
      repairActions: scopedRepairActions,
      limit: 4,
    });
  });
  protected readonly executiveAttentionQueue = computed(() =>
    buildExecutiveAttentionQueue({
      sources: this.filteredItems().map((item) => ({
        id: item.id,
        title: item.title,
        businessOutcome: item.outcomeStatement,
        programName: this.programNameForItem(item),
        initiativeName: item.initiative?.shortTitle || item.initiative?.title,
        dueDate: item.startDate,
        impactScore: item.impactScore,
        evidenceSummary: item.evidenceSummary,
        valueItemCount: 1,
        contributionClaims: item.contributionClaims ?? [],
        detailHref: item.initiative?.programId
          ? `/programs/${item.initiative.programId}`
          : '/dashboard',
      })),
      today: this.timeline()?.storyWindow?.today ?? this.today(),
      limit: 5,
    }),
  );
  protected readonly valueTimingStory = computed(() =>
    buildValueTimingStory(this.valueItems(), {
      programs: this.programs(),
      today: this.timeline()?.storyWindow?.today,
    }),
  );
  protected readonly outcomeMetricById = outcomeMetricById;
  protected readonly maxTrend = computed(() =>
    Math.max(
      1,
      ...this.vm().trend.map((point) =>
        Math.max(point.realizedValue ?? 0, point.forecastValue ?? 0),
      ),
    ),
  );
  protected scorecardSoWhatBrief(vm: ExecutiveScorecardVm) {
    const countFor = (key: ScorecardBenefitReadinessVm['key']) =>
      vm.benefitReadiness.find((state) => state.key === key)?.count ?? 0;
    const readyCount = countFor('ready_to_brief');
    const forecastCount = countFor('forecasted_value');
    const evidenceGapCount = countFor('validation_evidence_needed');
    const attentionCount = countFor('attention_needed');
    const landingProgram =
      vm.recentDelivered[0]?.programName ??
      vm.upcomingMoments[0]?.programName ??
      'the selected roadmap scope';
    const repairCount = evidenceGapCount + attentionCount;
    if (repairCount > 0) {
      return `Value is landing through ${landingProgram}. ${repairCount} value ${repairCount === 1 ? 'story needs' : 'stories need'} evidence, validation, or sponsor attention before leadership treats them as briefable.`;
    }
    return `Value is landing through ${landingProgram}. ${readyCount} value ${readyCount === 1 ? 'story is' : 'stories are'} ready to brief while ${forecastCount} forecast ${forecastCount === 1 ? 'story remains' : 'stories remain'} clearly labeled Forecast.`;
  }

  constructor() {
    this.loadScorecard();
  }

  protected scorecardParams(): ExecutiveQueryParams {
    const serialized = serializeValueStoryViewState(this.filters());
    return {
      ...serialized,
      confidence: this.filters().confidence,
      presentation: this.filters().presentation,
    };
  }

  protected updateFilter(key: keyof ExecutiveQueryParams, value: string) {
    this.filters.set({
      ...this.filters(),
      [key]: value || undefined,
    });
    this.syncUrlAndReload();
  }

  protected toggleProgram(programId: string, selected: boolean) {
    const current = new Set(this.selectedProgramIds());
    if (selected) {
      current.add(programId);
    } else {
      current.delete(programId);
    }
    this.filters.set({
      ...withProgramIds(this.filters(), Array.from(current)),
      confidence: this.filters().confidence,
      presentation: this.filters().presentation,
    });
    this.syncUrlAndReload();
  }

  protected programPickerLabel() {
    const selected = this.selectedProgramIds();
    if (!selected.length) {
      return 'All programs';
    }
    if (selected.length === 1) {
      return this.programs().find((program) => program.id === selected[0])?.name ?? '1 program';
    }
    return `${selected.length} programs`;
  }

  protected clearPrograms() {
    this.filters.set({
      ...withProgramIds(this.filters(), []),
      confidence: this.filters().confidence,
      presentation: this.filters().presentation,
    });
    this.syncUrlAndReload();
  }

  protected programSelected(programId: string) {
    return this.selectedProgramIds().includes(programId);
  }

  protected togglePresentationMode() {
    this.filters.set({
      ...this.filters(),
      presentation: this.vm().header.presentationMode ? undefined : 'true',
    });
    this.syncUrlAndReload(false);
  }

  protected openRealizedDrawer() {
    const valueItems = this.vm().recentDelivered;
    this.drawer.set({
      title: 'Delivered Value Proof',
      description: 'Recently delivered value proof points in the selected scorecard window.',
      valueItems,
    });
    this.seedDrawerDrafts(valueItems.map((item) => item.id));
  }

  protected openAtRiskDrawer() {
    const attentionItems = this.vm().leadershipAttention;
    this.drawer.set({
      title: 'At-Risk Value',
      description: 'Value moments needing sponsor attention or clearer ownership.',
      attentionItems,
    });
    this.seedDrawerDrafts(attentionItems.map((item) => item.id));
  }

  protected openValueDrawer(
    item: ScorecardValueItemVm | ScorecardUpcomingItemVm | PortfolioValueItemVm,
  ) {
    const programName = 'programName' in item ? item.programName : item.parentProgramName;
    const summary = 'summary' in item ? item.summary : item.businessValueStatement;
    this.drawer.set({
      title: item.title,
      description: 'Business outcome detail',
      valueItems: [
        {
          id: item.id,
          title: item.title,
          programName,
          dateLabel: item.dateLabel,
          summary,
        },
      ],
    });
    this.seedDrawerDrafts([item.id]);
  }

  protected openSnapshotValueDrawer(marker: ScorecardTimelineMarkerVm) {
    const source = this.sourceValueItem(marker.id);
    this.drawer.set({
      title: source?.title ?? marker.title,
      description: 'Full value moment detail and editable underlying record.',
      valueItems: [
        {
          id: marker.id,
          title: source?.title ?? marker.title,
          programName: marker.programName,
          initiativeName: source?.initiative?.title ?? marker.initiativeName,
          dateLabel: this.shortDate(source?.startDate ?? marker.date),
          impactLabel: marker.impactLabel,
          summary: source?.outcomeStatement ?? marker.outcomeSummary,
        },
      ],
    });
    this.seedDrawerDrafts([marker.id]);
  }

  protected openAttentionDrawer(item: ScorecardAttentionItemVm) {
    this.drawer.set({
      title: item.title,
      description: item.riskSummary,
      attentionItems: [item],
    });
    this.seedDrawerDrafts([item.id]);
  }

  protected openTimelineSupportItem(item: ScorecardTimelineSupportItemVm) {
    const source = this.sourceValueItem(item.id);
    if (!source) {
      return;
    }
    const attention = this.attentionCards([source])[0];
    if (attention && (item.tone === 'risk' || item.tone === 'attention')) {
      this.openAttentionDrawer(attention);
      return;
    }
    this.openValueDrawer(this.valueItemCards([source])[0]);
  }

  protected closeDrawer() {
    this.drawer.set(null);
    this.drawerDrafts.set({});
  }

  protected navigateToTimeline(overrides: ExecutiveQueryParams = {}) {
    const queryParams = {
      ...this.scorecardParams(),
      ...overrides,
    };
    void this.router.navigate([this.timelineNavigationPath()], { queryParams });
  }

  protected navigateToUpcomingTimeline() {
    const today = this.today();
    this.navigateToTimeline({
      preset: 'upcoming',
      startDate: addDays(today, 1),
      endDate: addDays(today, 180),
      upcomingWindowDays: '180',
      view: 'year',
    });
  }

  protected filterByPriority(priorityName: string) {
    const category = this.categories().find((item) => item.categoryName === priorityName);
    this.filters.set({
      ...this.filters(),
      valueCategoryId: category?.id,
    });
    this.syncUrlAndReload();
  }

  protected filterByProgram(programId: string) {
    this.filters.set({
      ...withProgramIds(this.filters(), [programId]),
      confidence: this.filters().confidence,
      presentation: this.filters().presentation,
    });
    this.syncUrlAndReload();
  }

  protected printCurrentView() {
    window.print();
  }

  protected copyLink(path: string, message = 'Scorecard link copied') {
    copyShareableUrl(path, this.scorecardParams())
      .then(() => this.showCopyNotice(message))
      .catch(() => this.showCopyNotice('Could not copy link'));
  }

  protected copyExecutiveBrief() {
    const vm = this.vm();
    const readiness = vm.benefitReadiness.map((item) => `${item.label}: ${item.count}`).join(', ');
    const text = buildRoadmapNarrativeBrief({
      name: 'Executive Scorecard',
      businessOutcome: `${vm.executiveBrief.headline} ${vm.executiveBrief.supportingText}`,
      timing: this.valueTimingStory().headline,
      readiness,
      evidenceCaveat:
        vm.benefitReadiness.find((item) => item.key === 'validation_evidence_needed')?.count ||
        vm.benefitReadiness.find((item) => item.key === 'attention_needed')?.count
          ? 'Keep forecast, validation, and missing-value-link posture visible before briefing.'
          : undefined,
    });
    copyTextToClipboard(text)
      .then(() => this.showCopyNotice('Executive brief copied'))
      .catch(() => this.showCopyNotice('Could not copy brief'));
  }

  protected drawerDraft(id: string) {
    return this.drawerDrafts()[id];
  }

  protected sourceValueItem(id: string) {
    return this.valueItems().find((item) => item.id === id);
  }

  protected drawerCategoryLabel(item: SourceValueItem) {
    return item.valueSubType?.subtypeName ?? item.valueCategory?.categoryName ?? 'Unassigned value';
  }

  protected drawerKpiLabel(item: SourceValueItem) {
    const kpis = item.linkedKPIs?.length ? item.linkedKPIs : this.kpisFromDashboardAlignment(item);
    return kpis.length
      ? kpis.map((kpi) => kpi.kpiName).join(', ')
      : 'No operating measure linked yet';
  }

  protected drawerContributionLabel(item: SourceValueItem) {
    const kpis = item.linkedKPIs?.length ? item.linkedKPIs : this.kpisFromDashboardAlignment(item);
    const kpi = kpis[0];
    if (!kpi) {
      return 'No value link support captured yet';
    }
    const claim = contributionClaimForKpi(kpi);
    const outcome =
      (claim ? outcomeMetricById(claim.outcomeMetricId) : undefined) ??
      businessOutcomeMetricForKpi(kpi);
    const indicator =
      claim?.leadingIndicatorIds?.map((id) => leadingIndicatorById(id)).find(Boolean) ??
      leadingOperationalIndicatorForKpi(kpi);
    if (!claim && outcome) {
      return `${outcome.name}; roadmap contribution must be supported with source proof.`;
    }
    return [
      outcome ? `Linked Outcome: ${outcome.name}` : undefined,
      indicator ? `Leading Indicator: ${indicator.name}` : undefined,
      claim ? `Attribution: ${attributionStrengthLabel(claim.attributionStrength)}` : undefined,
      claim ? `Realization: ${realizationStatusLabel(claim.realizationStatus)}` : undefined,
    ]
      .filter(Boolean)
      .join(' / ');
  }

  protected updateDrawerDraft(id: string, patch: Partial<ScorecardDrawerDraft>) {
    const current = this.drawerDrafts()[id];
    if (!current) {
      return;
    }
    this.drawerDrafts.set({
      ...this.drawerDrafts(),
      [id]: {
        ...current,
        ...patch,
        saved: false,
        error: undefined,
      },
    });
  }

  protected saveDrawerDraft(id: string) {
    const draft = this.drawerDrafts()[id];
    if (!draft) {
      return;
    }
    if (!draft.title.trim()) {
      this.updateDrawerDraft(id, { error: 'Title is required.' });
      return;
    }
    if (!draft.outcomeStatement.trim()) {
      this.updateDrawerDraft(id, { error: 'Outcome statement is required.' });
      return;
    }
    if (!draft.startDate || Number.isNaN(Date.parse(`${draft.startDate}T00:00:00Z`))) {
      this.updateDrawerDraft(id, { error: 'Milestone date must be a valid date.' });
      return;
    }

    this.drawerDrafts.set({
      ...this.drawerDrafts(),
      [id]: { ...draft, saving: true, error: undefined, saved: false },
    });

    this.api
      .updateValueItem(id, {
        title: draft.title.trim(),
        outcomeStatement: draft.outcomeStatement.trim(),
        startDate: draft.startDate,
        impactScore: Number(draft.impactScore),
        confidenceLevel: draft.confidenceLevel,
        evidenceSummary: draft.evidenceSummary.trim() || undefined,
        notes: draft.notes.trim() || undefined,
      })
      .subscribe({
        next: (updated) => {
          this.valueItems.update((items) =>
            items.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
          );
          this.reconcileDrawerItem(updated);
          this.loadScorecard();
          this.drawerDrafts.set({
            ...this.drawerDrafts(),
            [id]: {
              ...this.draftFromValueItem(updated as SourceValueItem),
              saved: true,
            },
          });
        },
        error: () => {
          const current = this.drawerDrafts()[id];
          if (!current) {
            return;
          }
          this.drawerDrafts.set({
            ...this.drawerDrafts(),
            [id]: {
              ...current,
              saving: false,
              error: 'Could not save this proof point. Please try again.',
            },
          });
        },
      });
  }

  protected cancelDrawerDraft(id: string) {
    const source = this.sourceValueItem(id);
    if (source) {
      this.drawerDrafts.set({
        ...this.drawerDrafts(),
        [id]: this.draftFromValueItem(source),
      });
    }
    this.closeDrawer();
  }

  protected openRealizationReview(queueItem: ScorecardBriefingQueueItemVm) {
    const item = this.valueItems().find((candidate) => candidate.id === queueItem.valueItemId);
    const claim = item?.contributionClaims?.find((candidate) => candidate.id === queueItem.claimId);
    if (!item || !claim) {
      return;
    }
    this.realizationReview.set({
      item,
      claim,
      saving: false,
      draft: {
        realizationStatus: claim.realizationStatus,
        confidence: claim.confidence,
        reviewNote: claim.reviewNotes ?? '',
        evidenceSignalAdded: false,
        forecastChanged: false,
        attributionChanged: false,
        nextReviewDate: claim.nextReviewDate ?? addDays(this.today(), 30),
      },
    });
  }

  protected updateRealizationReviewDraft(patch: Partial<RealizationReviewDraft>) {
    const current = this.realizationReview();
    if (!current) {
      return;
    }
    this.realizationReview.set({
      ...current,
      draft: { ...current.draft, ...patch },
      error: undefined,
    });
  }

  protected closeRealizationReview() {
    this.realizationReview.set(null);
  }

  protected saveRealizationReview() {
    const current = this.realizationReview();
    if (!current) {
      return;
    }
    if (!current.draft.reviewNote.trim()) {
      this.realizationReview.set({
        ...current,
        error: 'Add a short review note for the briefing trail.',
      });
      return;
    }
    const evidenceSignals = [...(current.claim.evidenceSignals ?? [])];
    if (current.draft.evidenceSignalAdded) {
      evidenceSignals.push({
        id: `evidence-review-${Date.now()}`,
        contributionClaimId: current.claim.id,
        valueItemId: current.item.id,
        initiativeId: current.item.initiativeId,
        programId: current.item.initiative?.programId,
        evidenceType: 'realization_review',
        signalName: 'Realization review finding',
        signalSummary: current.draft.reviewNote.trim(),
        relatedOutcomeMetricId: current.claim.outcomeMetricId,
        relatedLeadingIndicatorId: current.claim.leadingIndicatorIds?.[0],
        unitOfMeasure: 'qualitative_proof',
        displayValue: current.draft.reviewNote.trim(),
        timeWindow: new Date().toISOString(),
        sourceLabel: 'Value realization review',
        sourceSystem: 'Manual Review',
        confidence: current.draft.confidence,
        evidenceStrength: 'moderate',
      });
    }
    const revised = reviseContributionClaim(
      { ...current.claim, evidenceSignals },
      {
        realizationStatus: current.draft.realizationStatus,
        confidence: current.draft.confidence,
        reviewNotes: current.draft.reviewNote.trim(),
        lastReviewedDate: this.today(),
        nextReviewDate: current.draft.nextReviewDate,
        revisionSummary: current.draft.forecastChanged
          ? `Forecast reviewed: ${current.draft.reviewNote.trim()}`
          : `Realization review: ${current.draft.reviewNote.trim()}`,
      },
    );
    const contributionClaims = (current.item.contributionClaims ?? []).map((claim) =>
      claim.id === current.claim.id ? revised : claim,
    );
    this.realizationReview.set({ ...current, saving: true, error: undefined });
    this.api.updateValueItem(current.item.id, { contributionClaims }).subscribe({
      next: (updated) => {
        this.valueItems.update((items) =>
          items.map((item) =>
            item.id === updated.id ? ({ ...item, ...updated } as SourceValueItem) : item,
          ),
        );
        this.realizationReview.set(null);
        this.loadScorecard();
      },
      error: () => {
        this.realizationReview.set({
          ...current,
          saving: false,
          error: 'Could not save the realization review. Please try again.',
        });
      },
    });
  }

  protected timelineNavigationPath() {
    if (this.captureMode()) {
      return '/capture/timeline';
    }
    return this.vm().header.presentationMode ? '/presentation/timeline' : '/timeline';
  }

  private seedDrawerDrafts(ids: string[]) {
    const next = { ...this.drawerDrafts() };
    for (const id of ids) {
      const source = this.valueItems().find((item) => item.id === id);
      if (source) {
        next[id] = this.draftFromValueItem(source);
      }
    }
    this.drawerDrafts.set(next);
  }

  private draftFromValueItem(item: SourceValueItem): ScorecardDrawerDraft {
    return {
      id: item.id,
      title: item.title,
      outcomeStatement: item.outcomeStatement,
      startDate: item.startDate,
      impactScore: item.impactScore,
      confidenceLevel: item.confidenceLevel ?? 'medium',
      evidenceSummary: item.evidenceSummary ?? '',
      notes: item.notes ?? '',
      saving: false,
    };
  }

  private reconcileDrawerItem(updated: IncrementalValueItem) {
    const detail = this.drawer();
    if (!detail) {
      return;
    }
    if (detail.valueItems) {
      this.drawer.set({
        ...detail,
        valueItems: detail.valueItems.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                title: updated.title,
                dateLabel: this.shortDate(updated.startDate),
                summary: updated.outcomeStatement,
              }
            : item,
        ),
      });
      return;
    }
    this.drawer.set({
      ...detail,
      attentionItems: detail.attentionItems.map((item) =>
        item.id === updated.id
          ? {
              ...item,
              title: updated.title,
              dueDateLabel: this.shortDate(updated.startDate),
              riskSummary: updated.outcomeStatement,
            }
          : item,
      ),
    });
  }

  protected priorityWidth(
    row: ScorecardPriorityRollupVm,
    key: 'realizedValue' | 'forecastValue' | 'atRiskValue',
  ) {
    const total = (row.realizedValue ?? 0) + (row.forecastValue ?? 0) + (row.atRiskValue ?? 0);
    return total ? Math.max(7, ((row[key] ?? 0) / total) * 100) : 0;
  }

  protected trendHeight(value: number | undefined) {
    return Math.max(5, ((value ?? 0) / this.maxTrend()) * 100);
  }

  protected timelineLeft(marker: ScorecardTimelineMarkerVm) {
    return marker.leftPct;
  }

  protected timelineStart() {
    return this.filters().startDate ?? this.defaultScorecardRange().startDate;
  }

  protected timelineEnd() {
    return this.filters().endDate ?? this.defaultScorecardRange().endDate;
  }

  protected snapshotStart() {
    return this.vm().timelineSnapshotWindow.startDate;
  }

  protected snapshotEnd() {
    return this.vm().timelineSnapshotWindow.endDate;
  }

  protected todayMarker(): ScorecardTimelineMarkerVm {
    return {
      id: 'today',
      sequence: 0,
      title: 'Today',
      programName: '',
      date: this.today(),
      dateLabel: 'Today',
      markerType: 'upcoming',
      postureKey: 'forecast_contribution',
      postureLabel: 'Timeline reference',
      readinessLabel: 'Current review date',
      evidenceLabel: 'Not a value proof point',
      storyCue: 'Separates delivered proof from upcoming contribution.',
      impactScore: 0,
      color: 'var(--accent)',
      impactColor: 'var(--accent)',
      categoryName: 'Today',
      outcomeSummary: '',
      impactLabel: '',
      leftPct: this.dateLeftPct(this.today(), this.snapshotStart(), this.snapshotEnd()),
      lane: 0,
    };
  }

  protected showTodayMarker() {
    const today = this.today();
    return today >= this.snapshotStart() && today <= this.snapshotEnd();
  }

  private loadScorecard() {
    this.loading.set(true);
    this.fullError.set(false);
    const filters = this.filters();
    const valueItemParams = {
      businessAreaId: filters.businessAreaId,
      programIds: filters.programIds,
      valueCategoryId: filters.valueCategoryId,
      confidence: filters.confidence,
    };

    forkJoin({
      dashboard: this.safeLoad(this.api.dashboard(filters)),
      timeline: this.safeLoad(this.api.timeline(filters)),
      valueItems: this.safeLoad(this.api.valueItems(valueItemParams)),
      businessAreas: this.safeLoad(this.api.businessAreas()),
      programs: this.safeLoad(this.api.programs()),
      categories: this.safeLoad(this.api.categories()),
      repairActions: this.safeLoad(this.api.repairActions()),
    }).subscribe((result) => {
      this.dashboard.set(result.dashboard.data);
      this.timeline.set(result.timeline.data);
      this.valueItems.set((result.valueItems.data ?? []) as SourceValueItem[]);
      this.businessAreas.set(result.businessAreas.data ?? []);
      this.programs.set(result.programs.data ?? []);
      this.categories.set(result.categories.data ?? []);
      this.repairActions.set(result.repairActions.data ?? []);
      this.partialError.set(Object.values(result).some((entry) => entry.error));
      this.fullError.set(
        !result.dashboard.data && !result.timeline.data && !result.valueItems.data,
      );
      this.loading.set(false);
    });
  }

  private safeLoad<T>(request: Observable<T>) {
    return request.pipe(
      map((data: T) => ({ data, error: false })),
      catchError(() => of({ data: null, error: true })),
    ) as Observable<LoadResult<T>>;
  }

  private buildVm(): ExecutiveScorecardVm {
    const items = this.filteredItems();
    const timelineSnapshotLayout = this.timelineSnapshotLayout(items);
    const today = this.today();
    const realized = items.filter((item) => item.startDate <= today);
    const forecast180 = items.filter(
      (item) => item.startDate > today && item.startDate <= addDays(today, 180),
    );
    const atRisk = items.filter((item) => this.attentionSignal(item));
    const programHealth = this.programHealth(items);
    const benefitReadiness = this.benefitReadiness(items);
    const partialError = this.partialError();
    const presentationMode =
      this.filters().presentation === 'true' || this.captureMode() || this.presentationRoute();

    return {
      header: {
        title: presentationMode ? 'Executive Scorecard' : 'Portfolio Value Review',
        subtitle: presentationMode
          ? 'Recent value gains, upcoming value gains, Programs needing attention, and KPI / Metric movement'
          : 'What changed, what is next, and where leadership should focus across Program > Initiative > Value Item > KPI / Metric',
        dateRangeLabel: this.dateRangeLabel(),
        presentationMode,
      },
      summary: {
        realized: {
          displayValue: realized.length ? `${realized.length}` : 'No recent value',
          supportingText: realized.length
            ? `Recent value across ${this.pluralizedCount(this.uniqueProgramCount(realized), 'strategic program')}`
            : 'No recent value items in the current range',
          metricType: realized.length ? 'count' : 'directional',
        },
        forecast180d: {
          displayValue: forecast180.length ? `${forecast180.length}` : 'No forecast',
          supportingText: forecast180.length
            ? `${this.weightedConfidence(forecast180)}% confidence across ${this.pluralizedCount(this.uniqueInitiativeCount(forecast180), 'initiative')}`
            : 'Nothing currently forecasted in the next 180 days',
          confidenceBand: forecast180.length ? this.confidenceBandForItems(forecast180) : undefined,
          metricType: forecast180.length ? 'count' : 'directional',
        },
        atRisk: {
          displayValue: atRisk.length ? `${atRisk.length}` : 'No material value at risk',
          supportingText: atRisk.length
            ? `${atRisk.length === 1 ? '1 item needs' : `${atRisk.length} items need`} sponsor action`
            : 'No sponsor action needed in current view',
          severityBand: atRisk.length ? this.severityForItems(atRisk) : 'none',
          metricType: atRisk.length ? 'count' : 'directional',
        },
        programHealth,
      },
      executiveBrief: this.executiveBrief(
        realized,
        forecast180,
        atRisk,
        programHealth,
        benefitReadiness,
      ),
      portfolio: this.portfolioLanding(realized, forecast180, atRisk, items),
      benefitReadiness,
      timelineSupportLanes: this.timelineSupportLanes(realized, forecast180, atRisk, items),
      recentDelivered: this.valueItemCards(realized)
        .sort(
          (a, b) =>
            this.sourceImpact(b.id) - this.sourceImpact(a.id) ||
            b.dateLabel.localeCompare(a.dateLabel),
        )
        .slice(0, 5),
      upcomingMoments: this.upcomingCards(forecast180).slice(0, 5),
      leadershipAttention: this.attentionCards(atRisk).slice(0, 3),
      priorityRollups: this.priorityRollups(items),
      kpiRollups: this.kpiRollups(items),
      realizationReview: this.realizationReviewSummary(items),
      briefingQueue: this.briefingQueue(items),
      programRollups: this.programRollups(items),
      trend: this.trend(items),
      timelineSnapshot: timelineSnapshotLayout.markers,
      timelineSnapshotOverflowCount: timelineSnapshotLayout.overflowCount,
      timelineSnapshotTicks: this.timelineSnapshotTicksForWindow(timelineSnapshotLayout.window),
      timelineSnapshotScaleLabel: this.timelineSnapshotScaleLabel(timelineSnapshotLayout.window),
      timelineSnapshotWindow: timelineSnapshotLayout.window,
      states: {
        loading: this.loading(),
        empty: !this.loading() && !this.fullError() && items.length === 0,
        partialError,
        errorMessage: this.fullError() ? 'Executive scorecard data could not be loaded' : undefined,
      },
    };
  }

  private filteredItems() {
    const filters = this.filters();
    const startDate = filters.startDate ?? this.defaultScorecardRange().startDate;
    const endDate = filters.endDate ?? this.defaultScorecardRange().endDate;
    const minImpact = Number(filters.impactScore ?? 1);
    return this.valueItems()
      .filter((item) => item.startDate >= startDate && item.startDate <= endDate)
      .filter((item) => item.impactScore >= minImpact)
      .filter((item) => !filters.confidence || item.confidenceLevel === filters.confidence)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  private valueItemCards(items: SourceValueItem[]): ScorecardValueItemVm[] {
    return items.map((item) => ({
      id: item.id,
      title: item.title,
      programName: this.programNameForItem(item),
      initiativeName: item.initiative?.title,
      dateLabel: this.shortDate(item.startDate),
      categoryName: item.valueCategory?.categoryName ?? 'Unassigned value',
      confidenceBand: item.confidenceLevel,
      impactScore: item.impactScore,
      impactColor: this.impactBandColor(item.impactScore),
      impactLabel: this.impactBandLabel(item.impactScore),
      summary: item.outcomeStatement,
      emphasis: item.impactScore >= 4 ? 'High business significance' : undefined,
    }));
  }

  private upcomingCards(items: SourceValueItem[]): ScorecardUpcomingItemVm[] {
    return [...items]
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.impactScore - a.impactScore)
      .map((item) => ({
        id: item.id,
        title: item.title,
        programName: this.programNameForItem(item),
        initiativeName: item.initiative?.title,
        dateLabel: this.shortDate(item.startDate),
        categoryName: item.valueCategory?.categoryName ?? 'Unassigned value',
        confidenceBand: item.confidenceLevel,
        impactScore: item.impactScore,
        impactColor: this.impactBandColor(item.impactScore),
        summary: item.outcomeStatement,
      }));
  }

  private attentionCards(items: SourceValueItem[]): ScorecardAttentionItemVm[] {
    return [...items]
      .map((item) => ({ item, signal: this.attentionSignal(item) }))
      .filter((entry): entry is { item: SourceValueItem; signal: AttentionSignal } =>
        Boolean(entry.signal),
      )
      .sort((a, b) => this.attentionSortValue(b) - this.attentionSortValue(a))
      .map(({ item, signal }) => ({
        id: item.id,
        title: item.initiative?.title ?? item.title,
        programName: this.programNameForItem(item),
        categoryName: item.valueCategory?.categoryName ?? 'Unassigned value',
        confidenceBand: item.confidenceLevel,
        impactScore: item.impactScore,
        impactColor: this.impactBandColor(item.impactScore),
        severityBand: signal.severityBand,
        reasonLabel: signal.reasonLabel,
        riskSummary: signal.riskSummary,
        valueAtRiskLabel: `${item.impactScore >= ATTENTION_RULES.valueAtRiskImpactCutoff ? 'Critical' : item.impactScore >= ATTENTION_RULES.lowConfidenceImpact ? 'High' : 'Moderate'} impact outcome`,
        neededAction: signal.neededAction,
        ownerLabel: item.initiative?.owner?.displayName,
        dueDateLabel: this.shortDate(item.startDate),
      }));
  }

  private portfolioLanding(
    realized: SourceValueItem[],
    forecast180: SourceValueItem[],
    atRisk: SourceValueItem[],
    items: SourceValueItem[],
  ): PortfolioLandingVm {
    const linkedInitiatives = Array.from(
      new Map(
        items
          .map((item) => item.initiative)
          .filter((initiative): initiative is Initiative => Boolean(initiative))
          .map((initiative) => [initiative.id, initiative]),
      ).values(),
    );
    const linkedKpis = Array.from(
      new Map(
        items
          .flatMap((item) => item.linkedKPIs ?? [])
          .map((kpi) => [kpi.id, kpi]),
      ).values(),
    );
    return buildExecutivePortfolioSummary({
      valueItems: items,
      recentValueItems: [...realized].sort(
        (a, b) => b.startDate.localeCompare(a.startDate) || b.impactScore - a.impactScore,
      ),
      upcomingValueItems: [...forecast180].sort(
        (a, b) => a.startDate.localeCompare(b.startDate) || b.impactScore - a.impactScore,
      ),
      attentionValueItems: atRisk,
      programs: this.programs(),
      initiatives: linkedInitiatives,
      businessAreas: this.businessAreas(),
      kpis: linkedKpis,
      dateRangeLabel: this.dateRangeLabel(),
      today: this.today(),
    });
  }

  private executiveBrief(
    realized: SourceValueItem[],
    forecast180: SourceValueItem[],
    atRisk: SourceValueItem[],
    programHealth: ExecutiveScorecardVm['summary']['programHealth'],
    benefitReadiness: ScorecardBenefitReadinessVm[],
  ): ExecutiveScorecardVm['executiveBrief'] {
    const countFor = (key: ScorecardBenefitReadinessVm['key']) =>
      benefitReadiness.find((state) => state.key === key)?.count ?? 0;
    const readyCount = countFor('ready_to_brief');
    const forecastCount = countFor('forecasted_value');
    const evidenceGapCount = countFor('validation_evidence_needed');
    const attentionCount = countFor('attention_needed');
    const strongestRisk = this.attentionCards(atRisk)[0];
    const nextMoment = [...forecast180].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    const deliveredText = realized.length
      ? `${this.pluralizedCount(realized.length, 'recent value item')} across ${this.pluralizedCount(this.uniqueProgramCount(realized), 'program')}`
      : 'No recent value item is visible in this view';
    const nextMomentText = nextMoment
      ? `next value movement is ${this.shortDate(nextMoment.startDate)} for ${nextMoment.title}`
      : 'no near-term value movement is forecast';
    const headline = atRisk.length
      ? `Needs decision on ${this.pluralizedCount(atRisk.length, 'value story', 'value stories')} before this portfolio story is briefed.`
      : readyCount
        ? `${this.pluralizedCount(readyCount, 'value story', 'value stories')} delivered for the brief, with upcoming contribution tracking behind the next review.`
        : `${this.pluralizedCount(forecastCount, 'forecast contribution')} tracking; proof needs determine what can be briefed.`;
    return {
      headline,
      supportingText: strongestRisk
        ? `${strongestRisk.title}: ${strongestRisk.neededAction}. ${deliveredText}; ${nextMomentText}.`
        : `${deliveredText}; ${nextMomentText}. ${programHealth.supportingText}.`,
      takeaways: [
        {
          label: 'Delivered',
          value: readyCount
            ? `${this.pluralizedCount(readyCount, 'supported value story', 'supported value stories')}`
            : 'No story ready yet',
          tone: readyCount ? 'positive' : 'steady',
        },
        {
          label: 'Upcoming',
          value: forecastCount
            ? `${this.pluralizedCount(forecastCount, 'contribution')} in flight`
            : 'No near-term forecast',
          tone: forecastCount ? 'forecast' : 'steady',
        },
        {
          label: 'Missing value link',
          value: evidenceGapCount
            ? `${this.pluralizedCount(evidenceGapCount, 'story')} needs support`
            : 'No priority gap',
          tone: evidenceGapCount ? 'attention' : 'steady',
        },
        {
          label: 'Needs decision',
          value: attentionCount
            ? `${this.pluralizedCount(attentionCount, 'decision')} to resolve`
            : 'No action needed',
          tone: attentionCount ? 'attention' : 'steady',
        },
      ],
    };
  }

  private benefitReadiness(items: SourceValueItem[]): ScorecardBenefitReadinessVm[] {
    const rollup = buildExecutiveValueItemRollup(items, {
      attentionItemIds: new Set(
        items.filter((item) => this.attentionSignal(item)).map((item) => item.id),
      ),
    });
    const forecast = new Set([
      ...items.filter((item) => item.startDate > this.today()).map((item) => item.id),
      ...rollup.itemIds.forecastReviewNeeded,
    ]);
    return [
      {
        key: 'forecasted_value',
        label: 'Upcoming',
        count: forecast.size,
        description:
          'Expected contribution remains Upcoming until proof or review confirms the value story.',
        exampleLabel: this.readinessExampleLabel(
          this.itemsForIds(items, forecast),
          'No upcoming value is in the selected window.',
        ),
        tone: 'forecast',
      },
      {
        key: 'ready_to_brief',
        label: 'Delivered',
        count: rollup.readyToBrief,
        description:
          'Supported value stories with strong evidence, attribution, or validated contribution posture.',
        exampleLabel: this.readinessExampleLabel(
          this.itemsForIds(items, rollup.itemIds.readyToBrief),
          'No delivered story is ready for the brief yet.',
        ),
        tone: 'ready',
      },
      {
        key: 'validation_evidence_needed',
        label: 'Watch',
        count: rollup.validationOrEvidenceNeeded,
        description:
          'Needs clearer value support before briefing.',
        exampleLabel: this.readinessExampleLabel(
          this.itemsForIds(items, rollup.itemIds.validationOrEvidenceNeeded),
          'No watch item is surfaced in this scope.',
        ),
        tone: 'evidence',
      },
      {
        key: 'attention_needed',
        label: 'Needs decision',
        count: rollup.atRiskOrAttentionNeeded,
        description: 'Timing, confidence, or realization status needs a leadership decision.',
        exampleLabel: this.readinessExampleLabel(
          this.itemsForIds(items, rollup.itemIds.atRiskOrAttentionNeeded),
          'No decision item is surfaced in this scope.',
        ),
        tone: 'risk',
      },
    ];
  }

  private itemsForIds(items: SourceValueItem[], ids: Set<string>) {
    return items.filter((item) => ids.has(item.id));
  }

  private readinessExampleLabel(items: SourceValueItem[], fallback: string) {
    const example = [...items].sort(
      (a, b) =>
        b.impactScore - a.impactScore ||
        a.startDate.localeCompare(b.startDate) ||
        a.title.localeCompare(b.title),
    )[0];
    return example ? `Example: ${example.title} - ${this.programNameForItem(example)}` : fallback;
  }

  private timelineSupportLanes(
    realized: SourceValueItem[],
    forecast180: SourceValueItem[],
    atRisk: SourceValueItem[],
    items: SourceValueItem[],
  ): ScorecardTimelineSupportLaneVm[] {
    const recentItems = [...realized]
      .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.impactScore - a.impactScore)
      .slice(0, 3);
    const upcomingItems = [...forecast180]
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.impactScore - a.impactScore)
      .slice(0, 3);
    const evidenceItems = items
      .filter((item) => this.itemNeedsEvidence(item) || !(item.contributionClaims ?? []).length)
      .sort((a, b) => b.impactScore - a.impactScore || a.startDate.localeCompare(b.startDate))
      .slice(0, 3);
    const atRiskItems = [...atRisk]
      .sort((a, b) => this.severityRank(b) - this.severityRank(a) || b.impactScore - a.impactScore)
      .slice(0, 3);
    const sponsorItems = [...atRisk]
      .filter((item) => this.attentionSignal(item))
      .sort(
        (a, b) =>
          this.attentionSortValue({ item: b, signal: this.attentionSignal(b)! }) -
          this.attentionSortValue({ item: a, signal: this.attentionSignal(a)! }),
      )
      .slice(0, 3);
    return [
      {
        key: 'recent',
        title: 'Delivered Value Proof',
        description: 'Recently delivered value markers already supporting the story.',
        tone: 'ready',
        emptyTitle: 'No recent delivered value',
        emptyText: 'Expand the range or clear filters to see delivered proof points.',
        items: recentItems.map((item) => this.timelineSupportItem(item, 'ready')),
      },
      {
        key: 'upcoming',
        title: 'Next Forecast Contribution',
        description: 'Coming next: forecast value moments to watch before review.',
        tone: 'forecast',
        emptyTitle: 'No upcoming value moments',
        emptyText: 'Nothing forecasted in the next 180 days for this view.',
        items: upcomingItems.map((item) => this.timelineSupportItem(item, 'forecast')),
      },
      {
        key: 'needs_evidence',
        title: 'Missing Value Link / Validation',
        description: 'Value stories that should not be claimed until proof is stronger.',
        tone: 'evidence',
        emptyTitle: 'No proof gaps surfaced',
        emptyText: 'Current view has no high-priority proof gaps.',
        items: evidenceItems.map((item) => this.timelineSupportItem(item, 'evidence')),
      },
      {
        key: 'at_risk',
        title: 'Needs Decision',
        description: 'Value timing, confidence, or realization posture that may slip.',
        tone: 'risk',
        emptyTitle: 'No decision item',
        emptyText: 'No material risk surfaced in the current view.',
        items: atRiskItems.map((item) => this.timelineSupportItem(item, 'risk')),
      },
      {
        key: 'sponsor_attention',
        title: 'Needs Decision',
        description: 'Leadership decision required for the clearest owner, timing, or decision path.',
        tone: 'attention',
        emptyTitle: 'No decision needed',
        emptyText: 'No immediate leadership decision is needed for this scope.',
        items: sponsorItems.map((item) => this.timelineSupportItem(item, 'attention')),
      },
    ];
  }

  private timelineSupportItem(
    item: SourceValueItem,
    tone: ScorecardTimelineSupportItemVm['tone'],
  ): ScorecardTimelineSupportItemVm {
    const attention = this.attentionSignal(item);
    return {
      id: item.id,
      title: item.title,
      contextLabel: [this.programNameForItem(item), item.initiative?.title]
        .filter(Boolean)
        .join(' / '),
      timingLabel: this.shortDate(item.startDate),
      readinessLabel: attention?.reasonLabel ?? this.readinessLabelForItem(item),
      evidenceLabel: this.evidenceLabelForItem(item),
      nextAction: attention?.neededAction ?? this.nextActionForItem(item, tone),
      tone,
    };
  }

  private timelineMarkerPosture(
    item: SourceValueItem,
  ): Pick<
    ScorecardTimelineMarkerVm,
    'markerType' | 'postureKey' | 'postureLabel' | 'readinessLabel' | 'evidenceLabel' | 'storyCue'
  > {
    const attention = this.attentionSignal(item);
    const readiness = this.readinessLabelForItem(item);
    const evidence = this.evidenceLabelForItem(item);
    const claim = this.primaryContributionClaim(item);
    const briefingReadiness = claim ? getBriefingReadiness(claim) : undefined;

    if (attention) {
      return {
        markerType: 'at_risk',
        postureKey: 'sponsor_attention',
        postureLabel: 'Needs decision',
        readinessLabel: attention.reasonLabel,
        evidenceLabel: evidence,
        storyCue: attention.neededAction,
      };
    }

    if (this.itemNeedsEvidence(item) || !(item.contributionClaims ?? []).length) {
      return {
        markerType: 'needs_evidence',
        postureKey: 'needs_evidence_validation',
        postureLabel:
          briefingReadiness === 'needs_validation' ? 'Watch' : 'Missing value link',
        readinessLabel: readiness,
        evidenceLabel: evidence,
        storyCue: this.nextActionForItem(item, 'evidence'),
      };
    }

    if (briefingReadiness === 'ready') {
      return {
        markerType: 'ready_to_brief',
        postureKey: 'ready_to_brief',
        postureLabel: 'Delivered',
        readinessLabel: readiness,
        evidenceLabel: evidence,
        storyCue: this.nextActionForItem(
          item,
          item.startDate <= this.today() ? 'ready' : 'forecast',
        ),
      };
    }

    if (item.startDate <= this.today()) {
      return {
        markerType: 'delivered',
        postureKey: 'delivered_proof',
        postureLabel: 'Delivered Value Proof',
        readinessLabel: readiness,
        evidenceLabel: evidence,
        storyCue: this.nextActionForItem(item, 'ready'),
      };
    }

    return {
      markerType: 'upcoming',
      postureKey: 'forecast_contribution',
      postureLabel: 'Upcoming',
      readinessLabel: readiness,
      evidenceLabel: evidence,
      storyCue: this.nextActionForItem(item, 'forecast'),
    };
  }

  private readinessLabelForItem(item: SourceValueItem) {
    const claim = this.primaryContributionClaim(item);
    if (claim) {
      const readiness = getBriefingReadiness(claim);
      if (readiness === 'ready') return 'Delivered';
      if (readiness === 'needs_evidence' || readiness === 'not_ready') return 'Missing value link';
      if (readiness === 'at_risk' || readiness === 'needs_revision') return 'Needs decision';
      return 'Watch';
    }
    if (item.startDate > this.today()) {
      return 'Upcoming';
    }
    if (item.confidenceLevel === 'high' && item.evidenceSummary) {
      return 'Delivered proof point';
    }
    return 'Benefit story not linked';
  }

  private evidenceLabelForItem(item: SourceValueItem) {
    const signals = (item.contributionClaims ?? []).flatMap((claim) => claim.evidenceSignals ?? []);
    const strongest = signals.length ? this.strongestEvidenceLabel(signals) : '';
    if (strongest) {
      return strongest;
    }
    if (item.evidenceSummary) {
      return item.evidenceSummary;
    }
    if (!(item.contributionClaims ?? []).length) {
      return 'No linked benefit story yet';
    }
    return 'Source proof needed before briefing this benefit';
  }

  private nextActionForItem(item: SourceValueItem, tone: ScorecardTimelineSupportItemVm['tone']) {
    if (!(item.contributionClaims ?? []).length) {
      return 'Link the proof point to a business outcome before using it in an executive brief';
    }
    if (tone === 'evidence') {
      return 'Add source proof or validation before briefing';
    }
    if (tone === 'forecast') {
      return item.confidenceLevel === 'high'
        ? 'Confirm review owner for the upcoming value moment'
        : 'Confirm source owner and forecast confidence';
    }
    if (tone === 'ready') {
      return 'Use as supporting proof in the next executive review';
    }
    return 'Confirm sponsor path and readiness owner';
  }

  private itemNeedsEvidence(item: SourceValueItem) {
    return Boolean(item.contributionClaims?.length) && valueItemNeedsExecutiveEvidence(item);
  }

  private primaryContributionClaim(item: SourceValueItem) {
    return [...(item.contributionClaims ?? [])].sort(
      (a, b) =>
        this.briefingReadinessRank(getBriefingReadiness(a)) -
        this.briefingReadinessRank(getBriefingReadiness(b)),
    )[0];
  }

  private priorityRollups(items: SourceValueItem[]): ScorecardPriorityRollupVm[] {
    const rows = this.groupBy(
      items,
      (item) => item.valueCategory?.categoryName ?? 'Unassigned priority',
    );
    return Array.from(rows.entries())
      .map(([priorityName, grouped]) => {
        const realized = grouped.filter((item) => item.startDate <= this.today());
        const forecast = grouped.filter((item) => item.startDate > this.today());
        const risk = grouped.filter((item) => this.attentionSignal(item));
        const totalValue = grouped.reduce((sum, item) => sum + item.impactScore, 0);
        const evidenceLabel = this.proofTypeMixLabel(grouped) || 'Evidence pending';
        const confidenceLabel = `${this.weightedConfidence(grouped)}% confidence`;
        const executiveCue = risk.length
          ? 'Focus sponsor action on exposed value'
          : forecast.length > realized.length
            ? 'Confirm the next value conversion path'
            : 'Use as delivered priority proof point';
        return {
          priorityName,
          realizedLabel: this.countLabel(realized.length, 'delivered'),
          forecastLabel: this.countLabel(forecast.length, 'forecast'),
          atRiskLabel: this.countLabel(risk.length, 'at risk'),
          valueSignalLabel: `${Math.round(totalValue)} value signal`,
          exposureLabel: risk.length
            ? `${Math.round(risk.reduce((sum, item) => sum + item.impactScore, 0))} exposed`
            : 'No exposed value',
          confidenceLabel,
          programScopeLabel: this.countLabel(this.uniqueProgramCount(grouped), 'programs'),
          outcomeScopeLabel: this.countLabel(grouped.length, 'outcomes'),
          evidenceLabel,
          executiveCue,
          realizedValue: realized.length,
          forecastValue: forecast.length,
          atRiskValue: risk.length,
          totalValue,
        };
      })
      .sort((a, b) => b.totalValue - a.totalValue || (b.atRiskValue ?? 0) - (a.atRiskValue ?? 0))
      .slice(0, 6);
  }

  private programRollups(items: SourceValueItem[]): ScorecardProgramRollupVm[] {
    const rows = this.groupBy(items, (item) => item.initiative?.programId ?? 'unassigned');
    return Array.from(rows.entries())
      .map(([programId, grouped]) => {
        const realized = grouped.filter((item) => item.startDate <= this.today());
        const forecast = grouped.filter((item) => item.startDate > this.today());
        const atRisk = grouped.filter((item) => this.attentionSignal(item));
        const health = this.programHealthForItems(grouped);
        const topOutcomeLabel = this.topOutcomeNames(this.contributionEntries(grouped), 1);
        const valueSignal = this.programCompositeValue(programId, items);
        return {
          programId,
          programName:
            this.programs().find((program) => program.id === programId)?.name ??
            'Unassigned program',
          realizedLabel: this.countLabel(realized.length, 'delivered'),
          forecastLabel: this.countLabel(forecast.length, 'forecast'),
          atRiskLabel: this.countLabel(atRisk.length, 'at risk'),
          valueSignalLabel: `${Math.round(valueSignal)} value signal`,
          confidenceLabel: `${this.weightedConfidence(grouped)}% confidence`,
          topOutcomeLabel:
            topOutcomeLabel === 'No outcomes' ? 'No outcome proof linked yet' : topOutcomeLabel,
          executiveCue: atRisk.length
            ? 'Decision or recovery path needed'
            : forecast.length
              ? 'Next conversion path ready to brief'
              : 'Delivered proof point for portfolio story',
          healthBand: health.tone,
          healthLabel: health.label,
          healthReason: health.reason,
          visibleOutcomesLabel: this.countLabel(grouped.length, 'visible outcomes'),
        };
      })
      .sort(
        (a, b) =>
          this.programCompositeValue(b.programId, items) -
          this.programCompositeValue(a.programId, items),
      )
      .slice(0, 5);
  }

  private realizationReviewSummary(items: SourceValueItem[]): ScorecardRealizationReviewVm {
    const entries = this.contributionEntries(items);
    const card = (
      key: string,
      title: string,
      filtered: typeof entries,
      actionCue: string,
    ): ScorecardRealizationReviewCardVm => {
      const strongest = this.strongestEvidenceLabel(
        filtered.flatMap((entry) => entry.claim.evidenceSignals ?? []),
      );
      return {
        key,
        title,
        count: filtered.length,
        outcomesLabel: this.topOutcomeNames(filtered, 3),
        programsLabel: this.topProgramNames(filtered, 3),
        strongestEvidenceLabel: strongest || 'Evidence not yet captured',
        actionCue,
      };
    };
    const forecasts = entries.filter((entry) => entry.claim.realizationStatus === 'forecasted');
    const withObservedSignals = entries.filter((entry) =>
      (entry.claim.evidenceSignals ?? []).some((signal) =>
        ['measured', 'observed_outcome_signal', 'realization_review'].includes(signal.evidenceType),
      ),
    );
    const needsReview = entries.filter(
      (entry) => contributionClaimReviewBadges(entry.claim).length > 0,
    );
    const stale = entries.filter((entry) =>
      contributionClaimReviewBadges(entry.claim).includes('stale_evidence'),
    );
    return {
      cadenceLabel: `${this.countLabel(entries.length, 'value statements')} across ${this.countLabel(new Set(entries.map((entry) => entry.claim.outcomeMetricId)).size, 'outcomes')} / ${this.countLabel(stale.length, 'stale')}`,
      summaryCards: [
        card(
          'forecast-awaiting-evidence',
          'Forecast Evidence Needed',
          forecasts.filter((entry) => !(entry.claim.evidenceSignals ?? []).length),
          'Add measured or qualitative evidence before the next review',
        ),
        card(
          'evidence-emerging',
          'Evidence Emerging',
          withObservedSignals.filter(
            (entry) => !['realized', 'validated'].includes(entry.claim.realizationStatus),
          ),
          'Confirm whether leading evidence changes the realization status',
        ),
        card(
          'partially-realized',
          'Partially Realized',
          entries.filter((entry) => entry.claim.realizationStatus === 'partially_realized'),
          'Prepare leadership interpretation and validation path',
        ),
        card(
          'validated-impact',
          'Validated Contribution',
          entries.filter((entry) => entry.claim.realizationStatus === 'validated'),
          'Include as confirmed value in the executive briefing',
        ),
        card(
          'at-risk',
          'At-Risk Value Statements',
          entries.filter((entry) => entry.claim.realizationStatus === 'at_risk'),
          'Review dependency, attribution, and recovery path',
        ),
        card(
          'needs-review',
          'Review Readiness Gaps',
          needsReview,
          'Resolve evidence, attribution, stale review, or validation gaps',
        ),
      ],
    };
  }

  private briefingQueue(items: SourceValueItem[]): ScorecardBriefingQueueItemVm[] {
    return this.contributionEntries(items)
      .map((entry) => {
        const outcome = outcomeMetricById(entry.claim.outcomeMetricId);
        const evidenceSignals = entry.claim.evidenceSignals ?? [];
        const readiness = getBriefingReadiness(entry.claim);
        return {
          id: `${entry.item.id}-${entry.claim.id}`,
          valueItemId: entry.item.id,
          claimId: entry.claim.id,
          outcomeName: outcome?.name ?? entry.claim.outcomeMetricId,
          programName: this.programNameForItem(entry.item),
          initiativeName: entry.item.initiative?.title,
          claimSummary: entry.claim.claimSummary,
          strongestEvidenceLabel:
            this.strongestEvidenceLabel(evidenceSignals) || 'Source proof pending',
          realizationStatusLabel: realizationStatusLabel(entry.claim.realizationStatus),
          attributionLabel: attributionStrengthLabel(entry.claim.attributionStrength),
          confidenceLabel: `${entry.claim.confidence} confidence`,
          readiness,
          readinessLabel: briefingReadinessLabel(readiness),
          reviewStateLabel: reviewStateLabel(getReviewState(entry.claim)),
          recommendedTalkingPoint: generateExecutiveTalkingPoint(
            entry.claim,
            evidenceSignals,
            outcome,
          ),
          nextAction: recommendedNextAction(entry.claim),
        };
      })
      .sort(
        (a, b) => this.briefingReadinessRank(a.readiness) - this.briefingReadinessRank(b.readiness),
      )
      .slice(0, 8);
  }

  private contributionEntries(items: SourceValueItem[]) {
    return items.flatMap((item) =>
      (item.contributionClaims ?? []).map((claim) => ({
        item,
        claim,
      })),
    );
  }

  private topOutcomeNames(entries: Array<{ claim: ValueItemContributionClaim }>, limit: number) {
    return this.topNames(
      entries.map(
        (entry) =>
          outcomeMetricById(entry.claim.outcomeMetricId)?.name ?? entry.claim.outcomeMetricId,
      ),
      limit,
      'No outcomes',
    );
  }

  private topProgramNames(entries: Array<{ item: SourceValueItem }>, limit: number) {
    return this.topNames(
      entries.map((entry) => this.programNameForItem(entry.item)),
      limit,
      'No programs',
    );
  }

  private topNames(values: string[], limit: number, emptyLabel: string) {
    if (!values.length) {
      return emptyLabel;
    }
    const counts = new Map<string, number>();
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, limit)
      .map(([value]) => value)
      .join(', ');
  }

  private strongestEvidenceLabel(
    signals: NonNullable<ValueItemContributionClaim['evidenceSignals']>,
  ) {
    const ranked = [...signals].sort((a, b) => {
      const strengthRank = { strong: 3, moderate: 2, weak: 1 };
      const typeRank: Record<EvidenceType, number> = {
        measured: 9,
        observed_outcome_signal: 8,
        realization_review: 7,
        estimated: 6,
        control_signal: 5,
        risk_signal: 4,
        adoption_signal: 3,
        directional_signal: 2,
        qualitative_proof: 1,
      };
      return (
        strengthRank[b.evidenceStrength] - strengthRank[a.evidenceStrength] ||
        typeRank[b.evidenceType] - typeRank[a.evidenceType]
      );
    });
    const strongest = ranked[0];
    return strongest ? formatEvidenceSignalDisplay(strongest).primary : '';
  }

  private briefingReadinessRank(readiness: BriefingReadiness) {
    const rank: Record<BriefingReadiness, number> = {
      ready: 0,
      needs_validation: 1,
      needs_revision: 2,
      needs_evidence: 3,
      at_risk: 4,
      not_ready: 5,
    };
    return rank[readiness];
  }

  private kpiRollups(items: SourceValueItem[]): ScorecardKpiRollupVm[] {
    const grouped = new Map<
      string,
      {
        outcome: NonNullable<ReturnType<typeof outcomeMetricById>>;
        items: SourceValueItem[];
        claims: ValueItemContributionClaim[];
        indicatorIds: Set<string>;
      }
    >();
    for (const item of items) {
      for (const claim of item.contributionClaims ?? []) {
        const outcome = outcomeMetricById(claim.outcomeMetricId);
        if (!outcome) {
          continue;
        }
        const existing = grouped.get(outcome.id);
        if (existing) {
          existing.items.push(item);
          if (!existing.claims.some((existingClaim) => existingClaim.id === claim.id)) {
            existing.claims.push(claim);
          }
          for (const indicatorId of claim.leadingIndicatorIds ?? []) {
            existing.indicatorIds.add(indicatorId);
          }
        } else {
          grouped.set(outcome.id, {
            outcome,
            items: [item],
            claims: [claim],
            indicatorIds: new Set(claim.leadingIndicatorIds ?? []),
          });
        }
      }
      const kpis = item.linkedKPIs?.length
        ? item.linkedKPIs
        : this.kpisFromDashboardAlignment(item);
      for (const kpi of kpis) {
        const claim = contributionClaimForKpi(kpi);
        const directOutcome = businessOutcomeMetricForKpi(kpi);
        const indicator = leadingOperationalIndicatorForKpi(kpi);
        const outcome =
          (claim ? outcomeMetricById(claim.outcomeMetricId) : undefined) ??
          directOutcome ??
          outcomeMetricById(indicator?.relatedOutcomeMetricIds[0]);
        if (!outcome) {
          continue;
        }
        const existing = grouped.get(outcome.id);
        if (existing) {
          existing.items.push(item);
          if (claim && !existing.claims.some((existingClaim) => existingClaim.id === claim.id)) {
            existing.claims.push(claim);
          }
          if (indicator) {
            existing.indicatorIds.add(indicator.id);
          }
          for (const indicatorId of claim?.leadingIndicatorIds ?? []) {
            existing.indicatorIds.add(indicatorId);
          }
        } else {
          grouped.set(outcome.id, {
            outcome,
            items: [item],
            claims: claim ? [claim] : [],
            indicatorIds: new Set([
              ...(indicator ? [indicator.id] : []),
              ...(claim?.leadingIndicatorIds ?? []),
            ]),
          });
        }
      }
    }

    return Array.from(grouped.values())
      .map(({ outcome, items: linkedItems, claims, indicatorIds }) => {
        const realized = linkedItems.filter((item) => item.startDate <= this.today());
        const forecast = linkedItems.filter((item) => item.startDate > this.today());
        const atRisk = linkedItems.filter((item) => this.attentionSignal(item));
        const impactTotal = linkedItems.reduce((total, item) => total + item.impactScore, 0);
        const claimEvidence = claims.flatMap((claim) =>
          claim.evidenceSignals?.length ? claim.evidenceSignals : evidenceSignalsForClaim(claim.id),
        );
        const evidence = claimEvidence.length
          ? claimEvidence
          : linkedItems.map((item) => ({
              evidenceType: this.evidenceTypeForValueItem(item),
              confidence: item.confidenceLevel ?? 'medium',
              evidenceStrength:
                item.quantificationType === 'measured_numeric' ? 'moderate' : 'weak',
            }));
        const indicators: NonNullable<ReturnType<typeof leadingIndicatorById>>[] = [
          ...claimEvidence.map((signal) => signal.relatedLeadingIndicatorId).filter(Boolean),
          ...indicatorIds,
        ].flatMap((indicatorId) => {
          const indicator = leadingIndicatorById(indicatorId);
          return indicator ? [indicator] : [];
        });
        const forecastedImpact = claims.find((claim) => claim.forecastedImpact)?.forecastedImpact;
        const strongestSignals = claimEvidence
          .filter((signal) => signal.displayValue)
          .slice(0, 4)
          .map((signal) => {
            const indicatorName =
              leadingIndicatorById(signal.relatedLeadingIndicatorId)?.name ?? signal.signalName;
            return `${indicatorName}: ${signal.displayValue}`;
          });
        const supportingKpis = strongestSignals.length
          ? strongestSignals
          : indicators.slice(0, 4).map((indicator) => `${indicator.name}: leading indicator`);
        const attributionMix = claims.length
          ? this.mixLabel(
              claims.map((claim) => claim.attributionStrength),
              attributionStrengthLabel,
            )
          : 'Contributing attribution';
        const realizationMix = claims.length
          ? this.mixLabel(
              claims.map((claim) => claim.realizationStatus),
              realizationStatusLabel,
            )
          : this.operationalStatusMixLabel(realized.length, forecast.length, atRisk.length);
        const evidenceMix = claimEvidence.length
          ? this.mixLabel(
              claimEvidence.map((signal) => signal.evidenceType),
              evidenceTypeLabel,
            )
          : this.proofTypeMixLabel(linkedItems);
        const strongestEvidence = claimEvidence[0];
        return {
          kpiId: outcome.id,
          kpiName: outcome.name,
          businessCapabilityLabel: businessCapabilityLabel(outcome.businessCapability),
          executiveFamily: businessCapabilityLabel(outcome.businessCapability),
          operationalDomain: `${outcome.aggregationLevel.replace(/_/g, ' ')} outcome`,
          measureCategory: `${outcome.lagType} business outcome metric`,
          metricDisplayValue: outcome.latestSnapshot?.displayValue ?? 'Outcome influence tracked',
          unitLabel: outcome.systemOfRecord
            ? `System of Record: ${outcome.systemOfRecord}`
            : 'External system of record',
          deltaLabel: outcome.latestSnapshot
            ? `Snapshot: ${outcome.latestSnapshot.periodLabel}`
            : 'No OutcomeLine-owned live baseline/current/target',
          trendDirection: this.trendDirectionFromDelta(strongestEvidence?.displayDelta),
          evidenceLabel: evidenceMix || 'Contribution evidence pending',
          evidenceStrengthLabel:
            this.mixLabel(
              evidence.map((signal) => signal.evidenceStrength),
              (value) => `${value} evidence`,
            ) || 'evidence pending',
          confidenceLabel:
            this.mixLabel(
              evidence.map((signal) => signal.confidence),
              (value) => `${value} confidence`,
            ) || 'medium confidence',
          statusMixLabel: realizationMix,
          proofTypeMixLabel: evidenceMix || this.proofTypeMixLabel(linkedItems),
          attributionMixLabel: attributionMix,
          forecastedImpactLabel: forecastedImpact?.displayValue
            ? `Forecasted contribution: ${forecastedImpact.displayValue}`
            : undefined,
          realizationStatusLabel: realizationMix,
          leadershipInterpretation:
            claims[0]?.leadershipInterpretation ??
            'OutcomeLine shows contribution evidence for this business outcome; external outcome movement should be interpreted through the system of record.',
          primaryContributionThemes: claims.length
            ? Array.from(
                new Set(claims.map((claim) => contributionTypeLabel(claim.contributionType))),
              ).slice(0, 4)
            : ['Contribution evidence'],
          claimsNeedingReviewLabel: this.countLabel(
            claims.filter((claim) => contributionClaimReviewBadges(claim).length > 0).length,
            'value stories needing review',
          ),
          contributingProgramsLabel: this.countLabel(
            new Set(linkedItems.map((item) => item.initiative?.programId).filter(Boolean)).size,
            'programs',
          ),
          contributingInitiativesLabel: this.countLabel(
            new Set(linkedItems.map((item) => item.initiativeId)).size,
            'initiatives',
          ),
          contributingValueItemsLabel: this.countLabel(linkedItems.length, 'proof points'),
          supportingKpis,
          impactIndexLabel:
            linkedItems.length > 0
              ? `Impact Index ${Math.round(impactTotal / linkedItems.length)}`
              : undefined,
          linkedValueItemsLabel: this.countLabel(linkedItems.length, 'linked outcomes'),
          impactLabel: `${Math.round(impactTotal)} normalized value signal`,
          realizedLabel: this.countLabel(realized.length, 'delivered'),
          forecastLabel: this.countLabel(forecast.length, 'forecast'),
          atRiskLabel: this.countLabel(atRisk.length, 'at risk'),
          sortValue: impactTotal,
        };
      })
      .sort((a, b) => b.sortValue - a.sortValue)
      .slice(0, 5);
  }

  private trendDirectionFromDelta(delta?: string): 'up' | 'down' | 'flat' {
    delta = delta ?? '';
    if (delta.trim().startsWith('+')) {
      return 'up';
    }
    if (delta.trim().startsWith('-')) {
      return 'down';
    }
    return 'flat';
  }

  private operationalStatusMixLabel(realized: number, forecast: number, atRisk: number) {
    return `${realized} delivered / ${forecast} forecast / ${atRisk} at risk`;
  }

  private proofTypeMixLabel(items: SourceValueItem[]) {
    const counts: Record<EvidenceType, number> = {
      measured: 0,
      estimated: 0,
      qualitative_proof: 0,
      directional_signal: 0,
      observed_outcome_signal: 0,
      adoption_signal: 0,
      control_signal: 0,
      risk_signal: 0,
      realization_review: 0,
    };
    for (const item of items) {
      counts[this.evidenceTypeForValueItem(item)] += 1;
    }
    return (Object.entries(counts) as Array<[EvidenceType, number]>)
      .filter(([, count]) => count > 0)
      .map(([type, count]) => `${count} ${evidenceTypeLabel(type).toLowerCase()}`)
      .join(' / ');
  }

  private evidenceTypeForValueItem(item: SourceValueItem): EvidenceType {
    if (item.quantificationType === 'measured_numeric') {
      return 'measured';
    }
    if (item.quantificationType === 'estimated_numeric') {
      return 'estimated';
    }
    if (item.quantificationType === 'qualitative') {
      return 'qualitative_proof';
    }
    return 'directional_signal';
  }

  private mixLabel<T extends string>(values: Array<T | undefined>, label: (value: T) => string) {
    const counts = new Map<T, number>();
    for (const value of values) {
      if (!value) {
        continue;
      }
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([value, count]) => `${count} ${label(value).toLowerCase()}`)
      .join(' / ');
  }

  private trend(items: SourceValueItem[]): ScorecardTrendPointVm[] {
    const start = this.timelineStart();
    const end = this.timelineEnd();
    const months = this.monthSpan(start, end);
    const useQuarters = months > 9;
    const bucketed = new Map<string, SourceValueItem[]>();
    for (const item of items) {
      const key = useQuarters ? this.quarterLabel(item.startDate) : this.monthLabel(item.startDate);
      bucketed.set(key, [...(bucketed.get(key) ?? []), item]);
    }
    return Array.from(bucketed.entries()).map(([periodLabel, grouped]) => {
      const realized = grouped.filter((item) => item.startDate <= this.today());
      const forecast = grouped.filter((item) => item.startDate > this.today());
      return {
        periodLabel,
        realizedValue: realized.length,
        forecastValue: forecast.length,
        deliveredCount: realized.length,
      };
    });
  }

  protected setHighlightedTimelineMarker(id: string | null) {
    this.highlightedTimelineMarkerId.set(id);
  }

  private timelineSnapshotLayout(items: SourceValueItem[]): TimelineSnapshotLayout {
    const today = this.today();
    const candidates = this.timelineSnapshotCandidates(items);
    const selected = candidates
      .slice(0, this.timelineSnapshotCandidateLimit())
      .sort(
        (a, b) =>
          a.startDate.localeCompare(b.startDate) ||
          b.impactScore - a.impactScore ||
          a.title.localeCompare(b.title),
      );
    const snapshotWindow = this.snapshotWindowForItems(selected);
    const lanes: Array<{ leftPct: number; lane: number }> = [];
    const markers: ScorecardTimelineMarkerVm[] = [];
    let hiddenByCapacity = 0;
    for (const item of selected) {
      if (markers.length >= this.timelineSnapshotCapacity()) {
        hiddenByCapacity += 1;
        continue;
      }
      const leftPct = this.dateLeftPct(
        item.startDate,
        snapshotWindow.startDate,
        snapshotWindow.endDate,
      );
      const lane = this.markerLaneFor(leftPct, lanes);
      if (lane === null) {
        hiddenByCapacity += 1;
        continue;
      }
      const categoryColor = this.categoryColorForItem(item);
      const impactColor = this.impactBandColor(item.impactScore);
      const posture = this.timelineMarkerPosture(item);
      markers.push({
        id: item.id,
        sequence: markers.length + 1,
        title: item.title,
        programName: this.programNameForItem(item),
        date: item.startDate,
        dateLabel: this.shortDate(item.startDate),
        ...posture,
        confidenceBand: item.confidenceLevel,
        impactScore: item.impactScore,
        color: categoryColor,
        impactColor,
        categoryName: item.valueCategory?.categoryName ?? 'Unassigned value',
        initiativeName: item.initiative?.title,
        outcomeSummary: item.outcomeStatement,
        impactLabel: this.impactBandLabel(item.impactScore),
        leftPct,
        lane,
      });
    }
    return {
      markers,
      overflowCount: Math.max(0, candidates.length - selected.length) + hiddenByCapacity,
      window: snapshotWindow,
    };
  }

  private timelineSnapshotCandidates(items: SourceValueItem[]) {
    const today = this.today();
    const wideStart = addDays(today, -90);
    const wideEnd = addDays(today, 180);
    const focusedStart = addDays(today, -30);
    const focusedEnd = addDays(today, 45);
    const meaningful = items
      .filter((item) => item.startDate >= wideStart && item.startDate <= wideEnd)
      .filter((item) => item.impactScore >= 4 || this.attentionSignal(item))
      .sort(
        (a, b) =>
          b.impactScore - a.impactScore ||
          a.startDate.localeCompare(b.startDate) ||
          a.title.localeCompare(b.title),
      );
    const focused = meaningful.filter(
      (item) => item.startDate >= focusedStart && item.startDate <= focusedEnd,
    );
    return focused.length >= 4 ? focused : meaningful;
  }

  private timelineSnapshotCandidateLimit() {
    return 14;
  }

  private timelineSnapshotCapacity() {
    return 9;
  }

  private snapshotWindowForMarkers(markers: ScorecardTimelineMarkerVm[]) {
    return this.snapshotWindowForDates(markers.map((marker) => marker.date));
  }

  private snapshotWindowForItems(items: SourceValueItem[]) {
    return this.snapshotWindowForDates(items.map((item) => item.startDate));
  }

  private snapshotWindowForDates(dates: string[]) {
    if (!dates.length) {
      return {
        startDate: this.timelineStart(),
        endDate: this.timelineEnd(),
      };
    }
    const sorted = [...dates].sort();
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const denseWindow = this.daysBetween(first, last) <= 10;
    const paddedStart = addDays(first, denseWindow ? -14 : -10);
    const paddedEnd = addDays(last, denseWindow ? 28 : 24);
    const minEnd = addDays(paddedStart, denseWindow ? 56 : 45);
    return {
      startDate: paddedStart,
      endDate: paddedEnd > minEnd ? paddedEnd : minEnd,
    };
  }

  private dateLeftPct(date: string, startDate: string, endDate: string) {
    const start = Date.parse(`${startDate}T00:00:00Z`);
    const end = Date.parse(`${endDate}T00:00:00Z`);
    const current = Date.parse(`${date}T00:00:00Z`);
    return Math.max(2, Math.min(98, ((current - start) / Math.max(end - start, 1)) * 100));
  }

  private markerLaneFor(leftPct: number, placed: Array<{ leftPct: number; lane: number }>) {
    const minGapPct = 5.6;
    const maxLanes = 5;
    for (let lane = 0; lane < maxLanes; lane += 1) {
      if (
        placed.every(
          (marker) => marker.lane !== lane || Math.abs(leftPct - marker.leftPct) >= minGapPct,
        )
      ) {
        placed.push({ leftPct, lane });
        return lane;
      }
    }
    return null;
  }

  private timelineSnapshotTicksForWindow(window: {
    startDate: string;
    endDate: string;
  }): ScorecardTimelineTickVm[] {
    const spanDays = this.daysBetween(window.startDate, window.endDate);
    if (spanDays <= 92) {
      return this.dateTicks(window.startDate, window.endDate, 7, (date) => this.shortDate(date));
    }
    if (spanDays <= 210) {
      return this.monthTicks(window.startDate, window.endDate);
    }
    if (spanDays <= 760) {
      return this.quarterTicks(window.startDate, window.endDate);
    }
    return this.yearTicks(window.startDate, window.endDate);
  }

  private timelineSnapshotScaleLabel(window: { startDate: string; endDate: string }) {
    const spanDays = this.daysBetween(window.startDate, window.endDate);
    if (spanDays <= 92) {
      return 'Weekly time scale';
    }
    if (spanDays <= 210) {
      return 'Monthly time scale';
    }
    if (spanDays <= 760) {
      return 'Quarterly time scale';
    }
    return 'Annual time scale';
  }

  private dateTicks(
    startDate: string,
    endDate: string,
    intervalDays: number,
    label: (date: string) => string,
  ) {
    const ticks: ScorecardTimelineTickVm[] = [];
    const start = new Date(`${startDate}T00:00:00Z`);
    const offset = (start.getUTCDay() + 6) % 7;
    let current = addDays(startDate, offset === 0 ? 0 : 7 - offset);
    if (current > endDate) {
      current = startDate;
    }
    while (current <= endDate) {
      ticks.push({
        id: current,
        label: label(current),
        leftPct: this.dateLeftPct(current, startDate, endDate),
      });
      current = addDays(current, intervalDays);
    }
    return ticks.length ? ticks : [{ id: startDate, label: label(startDate), leftPct: 2 }];
  }

  private monthTicks(startDate: string, endDate: string): ScorecardTimelineTickVm[] {
    const ticks: ScorecardTimelineTickVm[] = [];
    const cursor = new Date(`${startDate}T00:00:00Z`);
    cursor.setUTCDate(1);
    if (dateOnly(cursor) < startDate) {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    while (dateOnly(cursor) <= endDate) {
      const date = dateOnly(cursor);
      ticks.push({
        id: date,
        label: cursor.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        leftPct: this.dateLeftPct(date, startDate, endDate),
        emphasis: 'month',
      });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return ticks;
  }

  private quarterTicks(startDate: string, endDate: string): ScorecardTimelineTickVm[] {
    return this.monthTicks(startDate, endDate)
      .filter((tick) => {
        const month = new Date(`${tick.id}T00:00:00Z`).getUTCMonth();
        return month % 3 === 0;
      })
      .map((tick) => {
        const date = new Date(`${tick.id}T00:00:00Z`);
        return {
          ...tick,
          label: `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${String(date.getUTCFullYear()).slice(2)}`,
          emphasis: 'quarter' as const,
        };
      });
  }

  private yearTicks(startDate: string, endDate: string): ScorecardTimelineTickVm[] {
    return this.monthTicks(startDate, endDate)
      .filter((tick) => new Date(`${tick.id}T00:00:00Z`).getUTCMonth() === 0)
      .map((tick) => ({
        ...tick,
        label: new Date(`${tick.id}T00:00:00Z`).getUTCFullYear().toString(),
        emphasis: 'year' as const,
      }));
  }

  private categoryColorForItem(item: SourceValueItem) {
    return item.valueCategory?.colorToken ?? '#14b8a6';
  }

  private impactBandColor(score: number) {
    return interpolateNeedleMoverColor(score);
  }

  private impactBandLabel(score: number) {
    if (score >= 9) {
      return 'Needle mover';
    }
    if (score >= 7) {
      return 'High impact';
    }
    if (score >= 5) {
      return 'Solid impact';
    }
    return 'Emerging impact';
  }

  private programHealth(items: SourceValueItem[]) {
    const programIds = new Set(items.map((item) => item.initiative?.programId).filter(Boolean));
    const scopedPrograms = this.timeline()?.programs.length
      ? this.timeline()!.programs.map((program) => program.id)
      : Array.from(programIds);
    const counts = scopedPrograms.reduce(
      (result, programId) => {
        const grouped = items.filter((item) => item.initiative?.programId === programId);
        const health = this.programHealthForItems(grouped);
        result[health.tone] += 1;
        return result;
      },
      { strong: 0, watch: 0, validation: 0, risk: 0 },
    );
    const total = counts.strong + counts.watch + counts.validation + counts.risk;
    const attentionCount = counts.watch + counts.validation + counts.risk;
    return {
      displayValue: total ? `${counts.strong} of ${total} strong` : 'No program signal',
      supportingText: attentionCount
        ? `${attentionCount} need evidence review or sponsor attention`
        : 'Current view has no major program health gaps',
      onTrackCount: counts.strong,
      watchCount: counts.watch + counts.validation,
      atRiskCount: counts.risk,
    };
  }

  private programHealthForItems(items: SourceValueItem[]): ProgramHealth {
    const attentionItemIds = new Set(
      items
        .filter((item) => {
          const signal = this.attentionSignal(item);
          return signal?.severityBand === 'critical' || signal?.severityBand === 'high';
        })
        .map((item) => item.id),
    );
    return programHealthFromValueItems(items, { attentionItemIds });
  }

  private isAtRiskItem(item: SourceValueItem) {
    return Boolean(this.attentionSignal(item));
  }

  private severityForItems(items: SourceValueItem[]): SeverityBand {
    const signals = items
      .map((item) => this.attentionSignal(item))
      .filter(Boolean) as AttentionSignal[];
    if (signals.some((signal) => signal.severityBand === 'critical')) {
      return 'critical';
    }
    if (signals.some((signal) => signal.severityBand === 'high')) {
      return 'high';
    }
    return signals.length ? 'moderate' : 'none';
  }

  private severityForItem(item: SourceValueItem): 'moderate' | 'high' | 'critical' {
    return this.attentionSignal(item)?.severityBand ?? 'moderate';
  }

  private severityRank(item: SourceValueItem) {
    const ranks = { moderate: 1, high: 2, critical: 3 };
    return ranks[this.severityForItem(item)];
  }

  private attentionSignal(item: SourceValueItem): AttentionSignal | null {
    const candidates: AttentionSignal[] = [];
    const status = item.initiative?.status;
    const impact = item.impactScore;
    const confidence = item.confidenceLevel ?? 'medium';
    const today = this.today();

    if (
      (status === 'on_hold' || status === 'cancelled') &&
      impact >= ATTENTION_RULES.blockerImpact
    ) {
      candidates.push({
        reason: 'blocked_high_severity',
        reasonLabel: status === 'cancelled' ? 'Scope disposition needed' : 'Blocked sponsor path',
        severityBand: status === 'cancelled' || impact >= 5 ? 'critical' : 'high',
        rank: 500,
        riskSummary:
          status === 'cancelled'
            ? 'Expected value is tied to cancelled scope and needs disposition.'
            : 'Delivery is on hold and may delay expected business value.',
        neededAction:
          status === 'cancelled'
            ? 'Decide whether to retire, replace, or re-scope this value statement'
            : 'Confirm sponsor commitment and recovery path',
      });
    }

    if (
      item.initiative?.endDate &&
      item.startDate > addDays(item.initiative.endDate, ATTENTION_RULES.slippedBeyondDays) &&
      impact >= ATTENTION_RULES.blockerImpact
    ) {
      candidates.push({
        reason: 'slipped_value_date',
        reasonLabel: 'Value date slipped',
        severityBand: impact >= 5 ? 'critical' : 'high',
        rank: 450,
        riskSummary: `Expected value is more than ${ATTENTION_RULES.slippedBeyondDays} days beyond the initiative window.`,
        neededAction: 'Confirm the revised value date and recovery owner',
      });
    }

    if (confidence === 'low' && impact >= ATTENTION_RULES.lowConfidenceImpact) {
      candidates.push({
        reason: 'low_confidence',
        reasonLabel: 'Evidence owner needed',
        severityBand: impact >= 5 ? 'critical' : 'high',
        rank: 400,
        riskSummary: 'Confidence is below threshold for a high-value outcome.',
        neededAction: 'Confirm evidence owner and validation path',
      });
    }

    if (
      item.startDate > today &&
      item.startDate <= addDays(today, ATTENTION_RULES.decisionWindowDays) &&
      confidence !== 'high' &&
      impact >= ATTENTION_RULES.lowConfidenceImpact
    ) {
      candidates.push({
        reason: 'decision_due_soon',
        reasonLabel: 'Sponsor decision needed',
        severityBand: impact >= 5 || confidence === 'low' ? 'high' : 'moderate',
        rank: 325,
        riskSummary: `A sponsor decision is needed within ${ATTENTION_RULES.decisionWindowDays} days for a material value moment.`,
        neededAction: 'Resolve ownership, timing, or scope',
      });
    }

    if (
      item.startDate > today &&
      confidence !== 'high' &&
      impact >= ATTENTION_RULES.valueAtRiskImpactCutoff
    ) {
      candidates.push({
        reason: 'value_cutoff',
        reasonLabel: 'Sponsor decision needed',
        severityBand: confidence === 'low' ? 'critical' : 'high',
        rank: 350,
        riskSummary: 'A top-impact value moment is not yet backed by high confidence.',
        neededAction: 'Confirm recovery path and evidence owner',
      });
    }

    return candidates.sort((a, b) => b.rank - a.rank)[0] ?? null;
  }

  private attentionSortValue(entry: { item: SourceValueItem; signal: AttentionSignal }) {
    const dueUrgency = Math.max(
      0,
      180 - Math.abs(this.daysBetween(this.today(), entry.item.startDate)),
    );
    return entry.signal.rank * 1000 + entry.item.impactScore * 20 + dueUrgency;
  }

  private confidenceBandForItems(items: SourceValueItem[]): ConfidenceBand {
    const confidence = this.weightedConfidence(items);
    if (confidence >= 80) {
      return 'high';
    }
    if (confidence >= 55) {
      return 'medium';
    }
    return 'low';
  }

  private weightedConfidence(items: SourceValueItem[]) {
    if (!items.length) {
      return 0;
    }
    const scores = { high: 100, medium: 65, low: 35 };
    return Math.round(
      items.reduce((sum, item) => sum + scores[item.confidenceLevel ?? 'medium'], 0) / items.length,
    );
  }

  private uniqueProgramCount(items: SourceValueItem[]) {
    return new Set(items.map((item) => item.initiative?.programId).filter(Boolean)).size;
  }

  private uniqueInitiativeCount(items: SourceValueItem[]) {
    return new Set(items.map((item) => item.initiativeId)).size;
  }

  private sourceImpact(id: string) {
    return this.valueItems().find((item) => item.id === id)?.impactScore ?? 0;
  }

  private programNameForItem(item: SourceValueItem) {
    return (
      this.programs().find((program) => program.id === item.initiative?.programId)?.name ??
      'Unassigned program'
    );
  }

  private programCompositeValue(programId: string, items: SourceValueItem[]) {
    return items
      .filter((item) => item.initiative?.programId === programId)
      .reduce((total, item) => total + item.impactScore, 0);
  }

  private kpiImpactTotal(kpiId: string, items: SourceValueItem[]) {
    return items
      .filter((item) => item.linkedKPIs?.some((kpi) => kpi.id === kpiId))
      .reduce((total, item) => total + item.impactScore, 0);
  }

  private kpisFromDashboardAlignment(item: SourceValueItem) {
    return (
      this.dashboard()
        ?.kpiAlignment.filter((row) => item.kpiIds.includes(row.kpiId))
        .map(
          (row): Kpi => ({
            id: row.kpiId,
            kpiKey: row.kpiId,
            kpiName: row.kpiName,
            description: '',
            unitOfMeasure: row.unitOfMeasure,
          }),
        ) ?? []
    );
  }

  private countLabel(count: number, label: string) {
    return `${count} ${label}`;
  }

  private pluralizedCount(count: number, singular: string, plural = `${singular}s`) {
    return `${count} ${count === 1 ? singular : plural}`;
  }

  private groupBy<T>(items: T[], keyFn: (item: T) => string) {
    const grouped = new Map<string, T[]>();
    for (const item of items) {
      const key = keyFn(item);
      grouped.set(key, [...(grouped.get(key) ?? []), item]);
    }
    return grouped;
  }

  private dateRangeLabel() {
    const start = this.timelineStart();
    const end = this.timelineEnd();
    if (start === end) {
      return this.mediumDate(start);
    }
    if (this.sameQuarter(start, end)) {
      return `${this.quarterLabel(start)} - ${this.shortDate(start)} to ${this.shortDate(end)}`;
    }
    if (start.slice(0, 4) === end.slice(0, 4)) {
      return `${this.shortDate(start)} to ${this.mediumDate(end)}`;
    }
    return `${this.mediumDate(start)} to ${this.mediumDate(end)}`;
  }

  private shortDate(value: string) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  private mediumDate(value: string) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  private monthLabel(value: string) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  private quarterLabel(value: string) {
    const date = new Date(`${value}T00:00:00Z`);
    return `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${date.getUTCFullYear()}`;
  }

  private sameQuarter(startDate: string, endDate: string) {
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    return (
      start.getUTCFullYear() === end.getUTCFullYear() &&
      Math.floor(start.getUTCMonth() / 3) === Math.floor(end.getUTCMonth() / 3)
    );
  }

  private monthSpan(startDate: string, endDate: string) {
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    return (
      (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      end.getUTCMonth() -
      start.getUTCMonth() +
      1
    );
  }

  private daysBetween(startDate: string, endDate: string) {
    const start = Date.parse(`${startDate}T00:00:00Z`);
    const end = Date.parse(`${endDate}T00:00:00Z`);
    return Math.round((end - start) / (24 * 60 * 60 * 1000));
  }

  private today() {
    return (
      this.dashboard()?.storyWindow?.today ??
      this.timeline()?.storyWindow?.today ??
      dateOnly(new Date())
    );
  }

  private initialFilters(): ExecutiveQueryParams {
    const parsed = parseValueStoryViewState(this.route.snapshot.queryParamMap, 'full');
    const defaultRange = this.defaultScorecardRange();
    return {
      ...parsed,
      startDate: this.route.snapshot.queryParamMap.has('startDate')
        ? parsed.startDate
        : defaultRange.startDate,
      endDate: this.route.snapshot.queryParamMap.has('endDate')
        ? parsed.endDate
        : defaultRange.endDate,
      confidence: this.parseConfidence(this.route.snapshot.queryParamMap.get('confidence')),
      presentation:
        this.route.snapshot.queryParamMap.get('presentation') === 'true' ? 'true' : undefined,
    };
  }

  private defaultScorecardRange() {
    const today = new Date();
    const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
    const start = new Date(Date.UTC(today.getFullYear(), quarterStartMonth, 1));
    const end = new Date(Date.UTC(today.getFullYear(), quarterStartMonth + 3, 0));
    return { startDate: dateOnly(start), endDate: dateOnly(end) };
  }

  private parseConfidence(value: string | null): ConfidenceLevel | undefined {
    return value === 'high' || value === 'medium' || value === 'low' ? value : undefined;
  }

  private syncUrlAndReload(reload = true) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.scorecardParams(),
      replaceUrl: true,
    });
    if (reload) {
      this.loadScorecard();
    }
  }

  private showCopyNotice(message: string) {
    this.copyNotice.set(message);
    window.setTimeout(() => {
      if (this.copyNotice() === message) {
        this.copyNotice.set('');
      }
    }, 2200);
  }
}
