import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import type {
  BenefitSummary,
  BenefitTrendSummary,
  BusinessArea,
  DashboardSummary,
  IncrementalValueItem,
  Initiative,
  OutcomeMappingOutcomeCard,
  OutcomeMappingResponse,
  Program,
  RepairAction,
  SavedCadenceView,
  TimelineMarker,
  TimelineResponse,
  ValueCategory,
  ValueStoryFilters,
} from '@value-trak/types';
import { formatNeedleMoverScore } from '@value-trak/types';
import {
  capturePathFor,
  copyShareableUrl,
  presentationPathFor,
  reviewPackPathFor,
  surfaceDisplayLabel,
  surfaceKind,
  workingPathFor,
} from '../core/meeting-actions';
import { ValueTrakApi } from '../core/api.service';
import {
  buildScopeChips,
  defaultTimelineWindow,
  presetLabel,
  serializeValueStoryViewState,
} from '../core/value-story-view-state';
import {
  buildLeadershipDecisionLedger,
  incrementalValueItemToDecisionSource,
} from '../core/leadership-decision-ledger';
import {
  buildInitiativeReviewPacket,
  type ReviewPackCatalogContext,
  type ReviewPackCatalogLens,
} from './review-pack-initiative-packet';

type ReviewTone = 'proof' | 'forecast' | 'evidence' | 'risk' | 'decision' | 'ready' | 'neutral';

type ReviewSummaryCard = {
  label: string;
  value: string;
  caption: string;
  tone: ReviewTone;
};

type ReviewLink = {
  label: string;
  path: string;
  queryParams: Record<string, string | undefined>;
  fragment?: string;
  description?: string;
};

type AgendaCard = {
  id: string;
  step: string;
  eyebrow: string;
  title: string;
  body: string;
  path: string;
  actionLabel: string;
  queryParams: Record<string, string | undefined>;
  fragment?: string;
  tone: ReviewTone;
  meta: string[];
  examples: ReviewPackExample[];
  secondary: ReviewLink[];
};

type ReviewPackSectionNav = {
  id: string;
  label: string;
};

type ReviewPackExample = {
  label: string;
  title: string;
  detail: string;
  meta: string;
  tone: ReviewTone;
};

type TimelineMarkerContext = {
  marker: TimelineMarker;
  programName: string;
  initiativeName: string;
};

@Component({
  selector: 'ivt-review-pack',
  imports: [RouterLink],
  templateUrl: './review-pack.component.html',
  styleUrl: './review-pack.component.css',
})
export class ReviewPackComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly savedViewId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly presentationMode = signal(this.route.snapshot.data['presentation'] === true);

  protected readonly loaded = signal(false);
  protected readonly savedViews = signal<SavedCadenceView[]>([]);
  protected readonly dashboard = signal<DashboardSummary | null>(null);
  protected readonly timeline = signal<TimelineResponse | null>(null);
  protected readonly benefitSummary = signal<BenefitSummary | null>(null);
  protected readonly benefitTrends = signal<BenefitTrendSummary | null>(null);
  protected readonly governance = signal<OutcomeMappingResponse | null>(null);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly repairActions = signal<RepairAction[]>([]);
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly programs = signal<Program[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly copyNotice = signal('');
  private readonly queryFilterOverrides = this.valueStoryFilterOverrides(
    this.route.snapshot.queryParamMap,
  );
  private readonly catalogContext = this.catalogContextFromQuery(this.route.snapshot.queryParamMap);
  private readonly syntheticGeneratedAt = new Date().toISOString();

  protected readonly capturePathFor = capturePathFor;
  protected readonly presentationPathFor = presentationPathFor;
  protected readonly surfaceDisplayLabel = surfaceDisplayLabel;
  protected readonly workingPathFor = workingPathFor;
  protected readonly formatNeedleMoverScore = formatNeedleMoverScore;
  protected readonly reviewHierarchyLabel =
    'Portfolio > Program > Initiative > Value Item > KPI / Metric';
  protected readonly sectionNav: ReviewPackSectionNav[] = [
    { id: 'executive-summary', label: 'Portfolio value summary' },
    { id: 'timeline-slide', label: 'Timeline of recent/upcoming value' },
    { id: 'programs-slide', label: 'Program highlights' },
    { id: 'metrics-slide', label: 'KPI / Metric movement' },
    { id: 'readiness-slide', label: 'Briefing readiness / trust check' },
    { id: 'decisions-slide', label: 'Leadership decisions' },
  ];

  protected readonly savedView = computed(() =>
    this.savedViews().find((view) => view.id === this.savedViewId) ??
    this.syntheticCatalogSavedView(),
  );
  protected readonly packSurface = computed(() => surfaceKind(this.savedView()?.surfaceType));
  protected readonly packParams = computed(() =>
    serializeValueStoryViewState({
      ...(this.savedView()?.state ?? {}),
      ...this.queryFilterOverrides,
    }),
  );
  protected readonly briefingReadinessParams = computed<Record<string, string | undefined>>(() => ({
    ...this.packParams(),
    focusSource: 'review-pack',
  }));
  protected readonly scopeChips = computed(() => {
    const view = this.savedView();
    return view
      ? buildScopeChips({
          filters: this.packParams(),
          businessAreas: this.businessAreas(),
          programs: this.programs(),
          categories: this.categories(),
        })
      : [];
  });
  protected readonly readinessLegend = [
    {
      label: 'Delivered',
      detail: 'Recent value items that are safe to brief as landed value',
      tone: 'proof' as const,
    },
    {
      label: 'Upcoming',
      detail: 'Expected roadmap value kept separate from landed value',
      tone: 'forecast' as const,
    },
    {
      label: 'Missing value link',
      detail: 'Business value or KPI / Metric support needed before briefing',
      tone: 'evidence' as const,
    },
    {
      label: 'Needs decision',
      detail: 'A leadership action or timing call would improve the story',
      tone: 'risk' as const,
    },
    {
      label: 'Leadership decision',
      detail: 'Sponsor action that should be handled in the meeting',
      tone: 'decision' as const,
    },
  ];

  protected readonly reviewSummaryCards = computed<ReviewSummaryCard[]>(() => {
    const dashboard = this.dashboard();
    const benefit = this.benefitSummary();
    const trendRollup = this.benefitTrends()?.portfolioRollup;
    const markers = this.timelineMarkers();
    const delivered = dashboard?.recentValueItems?.length ?? this.recentMarkers(markers).length;
    const upcoming = dashboard?.upcomingValueItems?.length ?? this.upcomingMarkers(markers).length;
    const evidenceNeeded = benefit?.needsEvidenceCount ?? this.evidenceNeededMarkers(markers).length;
    const atRisk = benefit?.atRiskCount ?? this.atRiskMarkers(markers).length;
    const decisions = benefit?.decisionsNeededCount ?? benefit?.attentionItems?.length ?? 0;

    return [
      {
        label: 'Value delivered',
        value: this.countLabel(delivered),
        caption: 'Recent incremental value landed in the saved review window.',
        tone: 'proof',
      },
      {
        label: 'Upcoming value moments',
        value: this.countLabel(upcoming),
        caption: 'Forecast or planned value markers leaders should expect next.',
        tone: 'forecast',
      },
      {
        label: 'Missing value link',
        value: this.countLabel(evidenceNeeded),
        caption: 'Value stories needing clearer KPI / Metric or source support.',
        tone: evidenceNeeded ? 'evidence' : 'ready',
      },
      {
        label: 'Needs decision',
        value: this.countLabel(atRisk),
        caption: 'Blocked, stale, at-risk, or review-sensitive value stories.',
        tone: atRisk ? 'risk' : 'ready',
      },
      {
        label: 'Forecast vs actual movement',
        value: trendRollup ? `${trendRollup.behindForecast} behind` : '--',
        caption: trendRollup
          ? `${trendRollup.actualsValidated} source-backed actuals / ${trendRollup.evidenceGaps} missing value links.`
          : 'Metric trend projection is not available yet.',
        tone: trendRollup?.behindForecast ? 'risk' : 'proof',
      },
      {
        label: 'Leadership decisions',
        value: this.countLabel(decisions),
        caption: 'Sponsor or leadership actions needed before the readout.',
        tone: decisions ? 'decision' : 'ready',
      },
    ];
  });

  protected readonly initiativePacket = computed(() =>
    buildInitiativeReviewPacket({
      initiatives: this.initiatives(),
      valueItems: this.valueItems(),
      programs: this.programs(),
      businessAreas: this.businessAreas(),
      categories: this.categories(),
      repairActions: this.repairActions(),
      filters: this.packParams(),
      catalogContext: this.catalogContext,
    }),
  );

  protected readonly agendaCards = computed<AgendaCard[]>(() => {
    const params = this.packParams();
    const readinessParams = this.briefingReadinessParams();
    const viewId = this.savedView()?.id ?? this.savedViewId;
    return [
      {
        id: 'executive-summary',
        step: '01',
        eyebrow: 'Portfolio value summary',
        title: 'Portfolio value summary',
        body:
          'Start the review with the value that landed, the value coming next, and the attention items that matter to the portfolio.',
        path: '/presentation/dashboard',
        actionLabel: 'Portfolio summary artifact',
        queryParams: params,
        tone: 'proof',
        meta: [
          `${this.timeline()?.programs?.length ?? this.dashboard()?.totals?.programCount ?? 0} programs`,
          `${this.dashboard()?.totals?.valueItemCount ?? 0} visible value moments`,
        ],
        examples: this.portfolioValueExamples(),
        secondary: [
          this.link('Working Portfolio', '/dashboard'),
          this.link('Portfolio Summary - Capture', '/capture/dashboard'),
        ],
      },
      {
        id: 'timeline-slide',
        step: '02',
        eyebrow: 'Recent and upcoming value',
        title: 'Timeline of recent/upcoming value',
        body:
          'Walk the saved horizon by Program and Initiative so leaders see where value has already landed and what is expected next.',
        path: '/presentation/timeline',
        actionLabel: 'Timeline artifact',
        queryParams: params,
        tone: 'forecast',
        meta: [
          `${this.recentMarkers(this.timelineMarkers()).length} recent`,
          `${this.upcomingMarkers(this.timelineMarkers()).length} upcoming`,
        ],
        examples: this.timelineValueExamples(),
        secondary: [
          this.link('Working Timeline', '/timeline'),
          this.link('Timeline - Capture', '/capture/timeline'),
        ],
      },
      {
        id: 'programs-slide',
        step: '03',
        eyebrow: 'Program highlights',
        title: 'Program highlights',
        body:
          'Highlight the Programs and active Initiatives producing the most relevant aerospace manufacturing value stories.',
        path: '/programs',
        actionLabel: 'Open Program portfolio',
        queryParams: params,
        tone: 'decision',
        meta: [
          `${this.programHighlightExamples().length} highlighted programs`,
          this.topCategoryLabel(),
        ],
        examples: this.programHighlightExamples(),
        secondary: [
          this.link('Open Initiative Catalog', '/initiatives'),
          this.link('Working Timeline', '/timeline'),
        ],
      },
      {
        id: 'metrics-slide',
        step: '04',
        eyebrow: 'KPI / Metric movement',
        title: 'KPI / Metric movement',
        body:
          'Show source-owned KPI / Metric signals tied to Value Items without inventing deltas or ROI.',
        path: '/presentation/benefits/trends',
        actionLabel: 'Open KPI / Metric trends',
        queryParams: params,
        tone: 'risk',
        meta: [
          `${this.benefitTrends()?.portfolioRollup.actualsValidated ?? 0} validated actuals`,
          `${this.metricMovementExamples().length} metric signals`,
        ],
        examples: this.metricMovementExamples(),
        secondary: [
          this.link('Metric Trends', '/benefits/trends', params),
          this.link('Working Metrics', '/benefits', params),
        ],
      },
      {
        id: 'readiness-slide',
        step: '05',
        eyebrow: 'Briefing readiness / trust check',
        title: 'Briefing readiness / trust check',
        body:
          'Check whether each Program > Initiative > Value Item > KPI / Metric chain is clear enough for executive use.',
        path: '/outcome-mapping',
        actionLabel: 'Open Briefing Readiness',
        queryParams: readinessParams,
        tone: 'evidence',
        meta: [
          `${this.governanceReadyCount()} executive ready`,
          `${this.governanceEvidenceGapCount()} missing value links`,
        ],
        examples: this.trustCheckExamples(),
        secondary: [
          this.link('Value Link Support', '/outcome-mapping', readinessParams, 'benefit-story-audit'),
          this.link('Source Support Records', '/outcome-mapping', readinessParams, 'evidence-register'),
        ],
      },
      {
        id: 'decisions-slide',
        step: '06',
        eyebrow: 'Leadership decisions',
        title: 'Leadership decisions',
        body:
          'Close with the decisions, timing calls, or trust issues leaders should handle before the next operating review.',
        path: `/review-pack/${viewId}`,
        actionLabel: 'Review decisions in pack',
        queryParams: params,
        fragment: 'decisions-slide',
        tone: 'decision',
        meta: [
          `${this.leadershipDecisions().length} decision signals`,
          this.leadershipDecisions().length ? 'Action needed' : 'No blocker leading',
        ],
        examples: this.leadershipDecisionExamples(),
        secondary: [
          this.link('Working Portfolio', '/dashboard', params),
          this.link('Briefing Readiness', '/outcome-mapping', readinessParams),
        ],
      },
    ];
  });

  protected readonly captureLinks = computed<ReviewLink[]>(() => [
    this.link(
      'Timeline - Capture',
      '/capture/timeline',
      this.packParams(),
      undefined,
      'Screenshot-safe value-over-time summary for the saved horizon.',
    ),
    this.link(
      'Portfolio Summary - Capture',
      '/capture/dashboard',
      this.packParams(),
      undefined,
      'Print-safe portfolio value posture and readiness summary.',
    ),
    this.link(
      'KPI / Metric Summary - Capture',
      '/capture/benefits',
      this.packParams(),
      undefined,
      'Screenshot-safe outcome movement and value-link summary.',
    ),
    this.link(
      'Metric Trends - Capture',
      '/capture/benefits/trends',
      this.packParams(),
      undefined,
      'Clean forecast-versus-actual benefit movement summary.',
    ),
  ]);

  protected readonly governanceCards = computed<ReviewSummaryCard[]>(() => {
    const governance = this.governance();
    const summary = governance?.summary;
    const sourceIssueCount = summary?.sourceQualityIssueCount ?? 0;
    return [
      {
        label: 'On track',
        value: governance ? `${this.governanceReadyCount()} on track` : '--',
        caption: 'Value chains with enough source support and context for the review.',
        tone: this.governanceReadyCount() ? 'ready' : 'neutral',
      },
      {
        label: 'Missing value link',
        value: this.countLabel(this.governanceEvidenceGapCount()),
        caption: 'Programs, Initiatives, or Value Items missing clear KPI / Metric support.',
        tone: this.governanceEvidenceGapCount() ? 'evidence' : 'ready',
      },
      {
        label: 'Source quality',
        value: sourceIssueCount ? `${sourceIssueCount} issues` : 'Clean',
        caption: 'Source ownership or story clarity checks that could weaken the briefing.',
        tone: sourceIssueCount ? 'risk' : 'ready',
      },
    ];
  });

  protected readonly presentationSummaryCards = computed<ReviewSummaryCard[]>(() => {
    const markers = this.timelineMarkers();
    const delivered = this.dashboard()?.recentValueItems?.length ?? this.recentMarkers(markers).length;
    const upcoming = this.dashboard()?.upcomingValueItems?.length ?? this.upcomingMarkers(markers).length;
    const programCount = this.timeline()?.programs?.length ?? this.dashboard()?.totals?.programCount ?? 0;
    const trendRollup = this.benefitTrends()?.portfolioRollup;
    const missingValueLinks =
      this.governanceEvidenceGapCount() || this.benefitSummary()?.needsEvidenceCount || 0;
    const decisions = this.leadershipDecisions().length || this.benefitSummary()?.decisionsNeededCount || 0;

    return [
      {
        label: 'Portfolio value summary',
        value: this.countLabel(delivered),
        caption: 'Recent incremental value landed in the saved review window.',
        tone: 'proof',
      },
      {
        label: 'Timeline of recent/upcoming value',
        value: this.countLabel(delivered + upcoming),
        caption: `${this.countLabel(delivered)} delivered / ${this.countLabel(upcoming)} upcoming value moments.`,
        tone: upcoming ? 'forecast' : 'proof',
      },
      {
        label: 'Program highlights',
        value: this.countLabel(programCount),
        caption: 'Programs with curated value stories in this operating-review scope.',
        tone: programCount ? 'decision' : 'neutral',
      },
      {
        label: 'KPI / Metric movement',
        value: trendRollup
          ? `${trendRollup.actualsValidated} actuals`
          : this.countLabel(this.metricMovementExamples().length),
        caption: trendRollup
          ? `${trendRollup.behindForecast} behind forecast / ${trendRollup.evidenceGaps} missing value links.`
          : 'Source-owned metric signals linked to roadmap value.',
        tone: trendRollup?.behindForecast ? 'risk' : 'proof',
      },
      {
        label: 'Briefing readiness / trust check',
        value: this.countLabel(missingValueLinks),
        caption: 'Value chains needing clearer KPI / Metric or source support before briefing.',
        tone: missingValueLinks ? 'evidence' : 'ready',
      },
      {
        label: 'Leadership decisions',
        value: this.countLabel(decisions),
        caption: 'Sponsor or leadership actions needed before the operating review closes.',
        tone: decisions ? 'decision' : 'ready',
      },
    ];
  });

  protected readonly leadershipDecisions = computed(() =>
    buildLeadershipDecisionLedger({
      sources: this.valueItems().map((item) => {
        const programName = this.programs().find(
          (program) => program.id === item.initiative?.programId,
        )?.name;
        return incrementalValueItemToDecisionSource(item, programName);
      }),
      repairActions: this.repairActions(),
      gaps: this.governance()?.gaps ?? [],
      limit: 5,
    }),
  );

  private portfolioValueExamples(): ReviewPackExample[] {
    const recent = this.markerContextsByTiming('recent')
      .slice(0, 2)
      .map((context) => this.exampleFromMarker(context, 'What landed recently'));
    const upcoming = this.markerContextsByTiming('upcoming')
      .slice(0, 2)
      .map((context) => this.exampleFromMarker(context, 'What is coming next'));
    const examples = [...recent, ...upcoming].slice(0, 3);
    if (examples.length) return examples;

    return this.dashboardTopInitiativeExamples();
  }

  private timelineValueExamples(): ReviewPackExample[] {
    const recent = this.markerContextsByTiming('recent')
      .slice(0, 1)
      .map((context) => this.exampleFromMarker(context, 'Recent value'));
    const upcoming = this.markerContextsByTiming('upcoming')
      .slice(0, 2)
      .map((context) => this.exampleFromMarker(context, 'Upcoming value'));
    return [...recent, ...upcoming].slice(0, 3);
  }

  private programHighlightExamples(): ReviewPackExample[] {
    const programs = this.timeline()?.programs ?? [];
    const highlights = programs.slice(0, 3).map((program) => {
      const contexts = program.initiatives.flatMap((initiative) =>
        initiative.valueMarkers.map((marker) => ({
          marker,
          programName: program.name,
          initiativeName: initiative.title,
        })),
      );
      const leadingContext =
        contexts.find((context) => context.marker.timing === 'recent') ??
        contexts.find((context) => context.marker.timing === 'upcoming');
      const kpiCue = leadingContext ? this.markerKpiLabel(leadingContext.marker) : 'KPI / Metric link needed';
      return {
        label: this.businessAreaName(program.businessAreaId),
        title: program.name,
        detail:
          leadingContext?.marker.outcomeStatement ??
          program.objective ??
          program.description ??
          'Program value story needs a clearer current Value Item.',
        meta: `${program.initiatives.length} Initiatives / ${kpiCue}`,
        tone: this.programTone(contexts),
      };
    });
    if (highlights.length) return highlights;

    return this.programs()
      .slice(0, 3)
      .map((program) => ({
        label: this.businessAreaName(program.businessAreaId),
        title: program.name,
        detail: program.objective ?? program.description,
        meta: 'Program scope / KPI / Metric link needed',
        tone: program.status === 'at_risk' ? 'risk' : 'neutral',
      }));
  }

  private metricMovementExamples(): ReviewPackExample[] {
    const alignment = this.dashboard()?.kpiAlignment ?? [];
    const alignedExamples = alignment.slice(0, 3).map((kpi) => ({
      label: 'KPI / Metric signal',
      title: kpi.kpiName,
      detail: `${kpi.linkedValueItemCount} linked Value Items in this review scope. Source systems own measured movement; OutcomeLine shows the roadmap relationship.`,
      meta: kpi.unitOfMeasure ? `Unit: ${kpi.unitOfMeasure}` : 'Source-owned metric',
      tone: kpi.linkedValueItemCount ? ('proof' as const) : ('neutral' as const),
    }));
    if (alignedExamples.length) return alignedExamples;

    const counts = new Map<string, number>();
    for (const context of this.timelineMarkerContexts()) {
      for (const kpi of context.marker.kpis ?? []) {
        counts.set(kpi.kpiName, (counts.get(kpi.kpiName) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .slice(0, 3)
      .map(([name, count]) => ({
        label: 'KPI / Metric signal',
        title: name,
        detail: `${count} Value Items reference this source-owned KPI / Metric in the saved review window.`,
        meta: 'Value-linked signal',
        tone: count ? 'proof' : 'neutral',
      }));
  }

  private trustCheckExamples(): ReviewPackExample[] {
    const sourceIssueCount = this.governance()?.summary.sourceQualityIssueCount ?? 0;
    return [
      {
        label: 'Brief-ready chains',
        title: `${this.governanceReadyCount()} value chains on track`,
        detail: 'Program, Initiative, Value Item, and KPI / Metric context is clear enough for leadership review.',
        meta: this.governance() ? 'Source-supported story' : 'Trust data unavailable',
        tone: this.governanceReadyCount() ? 'ready' : 'neutral',
      },
      {
        label: 'Missing value links',
        title: `${this.governanceEvidenceGapCount()} links need attention`,
        detail: 'Some roadmap work still needs clearer business value, KPI / Metric ownership, or source support before briefing.',
        meta: 'Resolve before executive readout',
        tone: this.governanceEvidenceGapCount() ? 'evidence' : 'ready',
      },
      {
        label: 'Source confidence',
        title: sourceIssueCount ? `${sourceIssueCount} source checks` : 'No source-quality blocker',
        detail: 'Trust checks stay backstage unless they could weaken the meeting narrative.',
        meta: 'Briefing readiness',
        tone: sourceIssueCount ? 'risk' : 'ready',
      },
    ];
  }

  private leadershipDecisionExamples(): ReviewPackExample[] {
    const decisions = this.leadershipDecisions().slice(0, 3).map((decision) => ({
      label: decision.decision,
      title: decision.targetLabel,
      detail: this.executiveDecisionReason(decision.reason),
      meta: `${decision.status} / ${decision.dateLabel}${decision.owner ? ` / ${decision.owner}` : ''}`,
      tone: 'decision' as const,
    }));
    if (decisions.length) return decisions;

    return [
      {
        label: 'Ready',
        title: 'No leadership decision needed for this review',
        detail: 'Current value stories can proceed with their visible status and source-owned metric caveats.',
        meta: 'Review window open',
        tone: 'ready',
      },
    ];
  }

  constructor() {
    forkJoin({
      savedViews: this.api.savedViews(),
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      categories: this.api.categories(),
    }).subscribe({
      next: (result) => {
        this.savedViews.set(result.savedViews);
        this.businessAreas.set(result.businessAreas);
        this.programs.set(result.programs);
        this.categories.set(result.categories);

        const view = this.savedView();
        if (!view) {
          this.loaded.set(true);
          return;
        }

        const filters = this.packParams();
        forkJoin({
          dashboard: this.api.dashboard(filters).pipe(catchError(() => of(null))),
          timeline: this.api.timeline(filters).pipe(catchError(() => of(null))),
          benefitSummary: this.api.benefitSummary().pipe(catchError(() => of(null))),
          benefitTrends: this.api.benefitTrends().pipe(catchError(() => of(null))),
          governance: this.api.outcomeMapping().pipe(catchError(() => of(null))),
          initiatives: this.api.initiatives().pipe(catchError(() => of([] as Initiative[]))),
          valueItems: this.api.valueItems().pipe(catchError(() => of([] as IncrementalValueItem[]))),
          repairActions: this.api
            .repairActions({ includeResolved: 'true' })
            .pipe(catchError(() => of([] as RepairAction[]))),
        }).subscribe((data) => {
          this.dashboard.set(data.dashboard);
          this.timeline.set(data.timeline);
          this.benefitSummary.set(data.benefitSummary);
          this.benefitTrends.set(data.benefitTrends);
          this.governance.set(data.governance);
          this.initiatives.set(data.initiatives);
          this.valueItems.set(data.valueItems);
          this.repairActions.set(data.repairActions);
          this.loaded.set(true);
        });
      },
      error: () => {
        this.loaded.set(true);
      },
    });
  }

  protected dateRangeLabel() {
    const filters = this.packParams();
    const defaults = defaultTimelineWindow();
    return `${filters.startDate ?? defaults.startDate} to ${filters.endDate ?? defaults.endDate}`;
  }

  protected reviewDateLabel() {
    return this.formatDate(this.savedView()?.updatedAt);
  }

  protected generatedLabel() {
    return this.formatDate(this.benefitTrends()?.generatedAt ?? this.savedView()?.updatedAt);
  }

  protected programScopeLabel() {
    const selectedNames = this.scopeChips().filter(
      (chip) => !chip.includes(' to ') && !chip.startsWith('Impact Index') && !chip.includes('Roadmap'),
    );
    const programCount = this.timeline()?.programs?.length ?? 0;
    if (programCount === 1) {
      return this.timeline()?.programs?.[0]?.name ?? selectedNames[0] ?? 'One selected program';
    }
    if (programCount > 1) {
      return `${programCount} programs in scope`;
    }
    return selectedNames[0] ?? 'Saved portfolio scope';
  }

  protected includedSurfaceLabel() {
    return 'Portfolio value summary, Timeline of recent/upcoming value, Program highlights, KPI / Metric movement, Briefing readiness / trust check, Leadership decisions';
  }

  protected freshnessCue() {
    return `Current data opened with saved scope from ${this.reviewDateLabel()}`;
  }

  protected topCategoryLabel() {
    const top = this.dashboard()?.categoryDistribution?.[0];
    return top ? `${top.categoryName} leads category signal` : 'No category signal yet';
  }

  protected packDescription() {
    const filters = this.packParams();
    const preset = filters.preset ? presetLabel(filters.preset) : 'Saved view';
    const source =
      this.catalogContext.source === 'initiative-catalog'
        ? ` with ${this.initiativePacket().lensLabel.toLowerCase()}`
        : '';
    return `${preset} for ${this.dateRangeLabel()}${source}, ready for a manufacturing leadership operating review.`;
  }

  copyPackLink() {
    this.copyCurrentReviewPackUrl()
      .then(() => this.showCopyNotice('Review pack link copied'))
      .catch(() => this.showCopyNotice('Could not copy link'));
  }

  copyPresentationLink() {
    copyShareableUrl(`/presentation/review-pack/${this.savedView()?.id ?? this.savedViewId}`, this.packParams())
      .then(() => this.showCopyNotice('Presentation link copied'))
      .catch(() => this.showCopyNotice('Could not copy link'));
  }

  private link(
    label: string,
    path: string,
    queryParams: Record<string, string | undefined> = this.packParams(),
    fragment?: string,
    description?: string,
  ): ReviewLink {
    return { label, path, queryParams, fragment, description };
  }

  private syntheticCatalogSavedView(): SavedCadenceView | undefined {
    if (
      this.savedViewId !== 'initiative-catalog' &&
      this.catalogContext.source !== 'initiative-catalog'
    ) {
      return undefined;
    }
    const defaults = defaultTimelineWindow();
    return {
      id: this.savedViewId || 'initiative-catalog',
      name: 'Initiative Catalog weekly leadership packet',
      surfaceType: 'presentation-timeline',
      state: {
        preset: 'presentation',
        view: 'year',
        startDate: this.queryFilterOverrides.startDate ?? defaults.startDate,
        endDate: this.queryFilterOverrides.endDate ?? defaults.endDate,
        ...this.queryFilterOverrides,
      },
      createdAt: this.syntheticGeneratedAt,
      updatedAt: this.syntheticGeneratedAt,
    };
  }

  private valueStoryFilterOverrides(params: ParamMap): ValueStoryFilters {
    const programIds = this.delimitedParam(params, 'programIds');
    const initiativeIds = this.delimitedParam(params, 'initiativeIds');
    const valueItemIds = this.delimitedParam(params, 'valueItemIds');
    const evidenceSignalIds = this.delimitedParam(params, 'evidenceSignalIds');
    return this.stripEmptyFilters({
      preset: this.oneOf(params.get('preset') ?? params.get('displayMode'), [
        'full',
        'value_focus',
        'recent_wins',
        'upcoming',
        'presentation',
      ]),
      view: this.oneOf(params.get('view'), ['quarter', 'half_year', 'year', 'two_year']),
      startDate: params.get('startDate') ?? params.get('viewportStart') ?? undefined,
      endDate: params.get('endDate') ?? params.get('viewportEnd') ?? undefined,
      viewportStart: params.get('viewportStart') ?? params.get('startDate') ?? undefined,
      viewportEnd: params.get('viewportEnd') ?? params.get('endDate') ?? undefined,
      timelineHorizonStart: params.get('timelineHorizonStart') ?? undefined,
      timelineHorizonEnd: params.get('timelineHorizonEnd') ?? undefined,
      zoomLevel: this.oneOf(params.get('zoomLevel'), [
        'roadmap',
        'year',
        'half_year',
        'quarter',
        'month',
        'weeks',
      ]),
      businessAreaId:
        params.get('businessAreaId') ??
        this.delimitedParam(params, 'businessAreaIds')[0] ??
        undefined,
      programIds: programIds.join(',') || params.get('programId') || undefined,
      valueCategoryId:
        params.get('valueCategoryId') ??
        this.delimitedParam(params, 'valueTypeIds')[0] ??
        undefined,
      impactScore: params.get('impactScore') ?? undefined,
      confidence: this.oneOf(params.get('confidence'), ['high', 'medium', 'low']),
      recentWindowDays: params.get('recentWindowDays') ?? undefined,
      upcomingWindowDays: params.get('upcomingWindowDays') ?? undefined,
      reviewBaselineDate: params.get('reviewBaselineDate') ?? undefined,
      initiativeIds:
        initiativeIds.join(',') || params.get('initiativeId') || undefined,
      valueItemIds: valueItemIds.join(',') || undefined,
      evidenceSignalIds: evidenceSignalIds.join(',') || undefined,
    } as ValueStoryFilters);
  }

  private catalogContextFromQuery(params: ParamMap): ReviewPackCatalogContext {
    const release = this.flag(params.get('releaseReadiness'));
    const material = this.flag(params.get('materialReadiness'));
    const engineering = this.flag(params.get('engineeringReadiness'));
    return {
      source: params.get('reviewSource') ?? undefined,
      search: params.get('catalogSearch') ?? params.get('search') ?? undefined,
      selectedInitiativeId: params.get('initiativeId') ?? params.get('initiativeIds') ?? undefined,
      readiness: params.get('catalogReadiness') ?? params.get('readiness') ?? undefined,
      lens: this.lensFromQuery(params.get('catalogLens'), release, material, engineering),
      releaseReadinessOnly: release,
      materialReadinessOnly: material,
      engineeringReadinessOnly: engineering,
      evidenceNeededOnly: this.flag(params.get('evidenceNeeded')),
      sponsorAttentionOnly: this.flag(params.get('sponsorAttention')),
      businessAreaIds: this.delimitedParam(params, 'businessAreaIds'),
      valueTypeIds: this.delimitedParam(params, 'valueTypeIds'),
    };
  }

  private lensFromQuery(
    value: string | null,
    release: boolean,
    material: boolean,
    engineering: boolean,
  ): ReviewPackCatalogLens | undefined {
    if (
      value === 'aircraftRelease' ||
      value === 'materialReadiness' ||
      value === 'manufacturingEngineering' ||
      value === 'portfolio'
    ) {
      return value;
    }
    if (release) return 'aircraftRelease';
    if (material) return 'materialReadiness';
    if (engineering) return 'manufacturingEngineering';
    return undefined;
  }

  private delimitedParam(params: ParamMap, name: string) {
    return Array.from(new Set([params.get(name), ...params.getAll(name)]
      .flatMap((value) => (value ?? '').split(','))
      .map((value) => value.trim())
      .filter(Boolean)));
  }

  private oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
    return allowed.includes(value as T) ? (value as T) : undefined;
  }

  private flag(value: string | null) {
    return value === '1' || value === 'true' || value === 'yes';
  }

  private stripEmptyFilters(filters: ValueStoryFilters): ValueStoryFilters {
    return Object.fromEntries(Object.entries(filters).filter(([, value]) => Boolean(value))) as ValueStoryFilters;
  }

  private async copyCurrentReviewPackUrl() {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        return url;
      } catch {
        // Fall through to the textarea copy path when browser permissions block clipboard access.
      }
    }

    const element = document.createElement('textarea');
    try {
      element.value = url;
      element.setAttribute('readonly', '');
      element.style.position = 'fixed';
      element.style.opacity = '0';
      document.body.appendChild(element);
      element.select();
      document.execCommand('copy');
    } finally {
      element.remove();
    }
    return url;
  }

  private countLabel(value: number | null | undefined) {
    return value === null || value === undefined ? '--' : String(value);
  }

  private timelineMarkers() {
    return (
      this.timeline()?.programs.flatMap((program) =>
        program.initiatives.flatMap((initiative) => initiative.valueMarkers),
      ) ?? []
    );
  }

  private timelineMarkerContexts(): TimelineMarkerContext[] {
    return (
      this.timeline()?.programs.flatMap((program) =>
        program.initiatives.flatMap((initiative) =>
          initiative.valueMarkers.map((marker) => ({
            marker,
            programName: program.name,
            initiativeName: initiative.title,
          })),
        ),
      ) ?? []
    );
  }

  private markerContextsByTiming(timing: TimelineMarker['timing']): TimelineMarkerContext[] {
    return this.timelineMarkerContexts().filter((context) => context.marker.timing === timing);
  }

  private exampleFromMarker(context: TimelineMarkerContext, label: string): ReviewPackExample {
    return {
      label,
      title: context.marker.title,
      detail: context.marker.outcomeStatement,
      meta: `${context.programName} / ${context.initiativeName} / ${this.markerKpiLabel(context.marker)} / ${this.formatDate(context.marker.startDate)}`,
      tone: this.markerTone(context.marker),
    };
  }

  private dashboardTopInitiativeExamples(): ReviewPackExample[] {
    return (
      this.dashboard()?.topInitiatives.slice(0, 3).map((initiative) => ({
        label: 'Initiative value thread',
        title: initiative.title,
        detail: `${initiative.businessAreaName} has ${initiative.valueItemCount} Value Items in this saved review scope.`,
        meta: `${formatNeedleMoverScore(initiative.averageImpactScore)} average Impact Index`,
        tone: initiative.valueItemCount ? ('proof' as const) : ('neutral' as const),
      })) ?? []
    );
  }

  private markerKpiLabel(marker: TimelineMarker) {
    const kpis = marker.kpis?.map((kpi) => kpi.kpiName).filter(Boolean) ?? [];
    return kpis[0] ?? 'KPI / Metric link needed';
  }

  private markerTone(marker: TimelineMarker): ReviewTone {
    if (this.atRiskMarkers([marker]).length) return 'risk';
    if (this.evidenceNeededMarkers([marker]).length) return 'evidence';
    if (marker.timing === 'recent') return 'proof';
    if (marker.timing === 'upcoming') return 'forecast';
    return 'neutral';
  }

  private programTone(contexts: TimelineMarkerContext[]): ReviewTone {
    const markers = contexts.map((context) => context.marker);
    if (this.atRiskMarkers(markers).length) return 'risk';
    if (this.evidenceNeededMarkers(markers).length) return 'evidence';
    if (markers.some((marker) => marker.timing === 'recent')) return 'proof';
    if (markers.some((marker) => marker.timing === 'upcoming')) return 'forecast';
    return 'neutral';
  }

  private businessAreaName(businessAreaId?: string) {
    return this.businessAreas().find((area) => area.id === businessAreaId)?.name ?? 'Portfolio area';
  }

  private executiveDecisionReason(value: string) {
    return value
      .replace(/\bclaims?\b/gi, (match) => {
        const phrase = match.toLowerCase() === 'claim' ? 'value story' : 'value stories';
        return match[0] === match[0].toUpperCase()
          ? phrase.charAt(0).toUpperCase() + phrase.slice(1)
          : phrase;
      })
      .replace(/\bevidence\b/gi, (match) => (match[0] === match[0].toUpperCase() ? 'Source support' : 'source support'))
      .replace(/\bproof\b/gi, (match) => (match[0] === match[0].toUpperCase() ? 'Source support' : 'source support'));
  }

  private recentMarkers(markers: TimelineMarker[]) {
    return markers.filter((marker) => marker.timing === 'recent');
  }

  private upcomingMarkers(markers: TimelineMarker[]) {
    return markers.filter((marker) => marker.timing === 'upcoming');
  }

  private evidenceNeededMarkers(markers: TimelineMarker[]) {
    return markers.filter((marker) => {
      const claims = marker.contributionClaims ?? [];
      return (
        !marker.evidenceSummary ||
        !claims.length ||
        claims.some(
          (claim) =>
            !claim.evidenceSignals?.length ||
            claim.confidence === 'low' ||
            claim.evidenceSignals.some((signal) => signal.evidenceStrength === 'weak'),
        )
      );
    });
  }

  private atRiskMarkers(markers: TimelineMarker[]) {
    return markers.filter((marker) =>
      (marker.contributionClaims ?? []).some(
        (claim) =>
          claim.realizationStatus === 'at_risk' ||
          claim.realizationStatus === 'not_realized' ||
          Boolean(claim.additiveWarning),
      ),
    );
  }

  private governanceReadyCount() {
    return this.activeGovernanceOutcomes().filter((outcome) => this.governanceReadiness(outcome) === 'ready').length;
  }

  private governanceEvidenceGapCount() {
    const governance = this.governance();
    if (!governance) return 0;
    const summary = governance.summary;
    return (
      summary.claimsWithoutEvidenceCount +
      summary.valueItemsWithoutMappingCount +
      governance.coverageMatrix.totals.needsEvidenceCellCount
    );
  }

  private activeGovernanceOutcomes() {
    return this.governance()?.outcomes.filter((outcome) => outcome.hasActiveContributors) ?? [];
  }

  private governanceReadiness(outcome: OutcomeMappingOutcomeCard): 'ready' | 'forecast' | 'evidence' | 'risk' | 'review' {
    if (outcome.hasEvidenceNeeded) return 'evidence';
    if (outcome.hasForecastWithoutObservedSignal) return 'forecast';
    if (outcome.hasStaleEvidence || outcome.hasValidationNeeded) return 'review';
    if (outcome.reviewWarnings.length || (outcome.hasActiveContributors && !outcome.isBriefingReady)) {
      return 'risk';
    }
    return 'ready';
  }

  private formatDate(value?: string) {
    if (!value) return 'saved review date';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value.slice(0, 10);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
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
