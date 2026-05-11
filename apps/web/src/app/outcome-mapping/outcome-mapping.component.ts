import { NgClass } from '@angular/common';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, type ParamMap } from '@angular/router';
import type {
  IncrementalValueItem,
  Initiative,
  OutcomeMappingCoverageCell,
  OutcomeMappingGap,
  OutcomeMappingLinkedRecord,
  OutcomeMappingOutcomeCard,
  OutcomeMappingResponse,
  OutcomeMappingSourceContext,
  OutcomeMappingTemplateRule,
  Program,
  RepairAction,
  UpdateRepairActionRequest,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { buildLeadershipDecisionLedger } from '../core/leadership-decision-ledger';
import { buildExecutiveAttentionQueue } from '../core/executive-attention-queue';
import { explainReadiness } from '../core/readiness-explanation';
import { ExecutiveBriefComponent } from '../shared/components/ui/executive-brief.component';
import { ExecutiveAttentionQueueComponent } from '../shared/components/ui/executive-attention-queue.component';
import { LeadershipDecisionLedgerComponent } from '../shared/components/ui/leadership-decision-ledger.component';
import { ReadinessExplanationComponent } from '../shared/components/ui/readiness-explanation.component';
import {
  LOCAL_SEARCH_DEBOUNCE_MS,
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  scoreSearchDocument,
  type HighlightSegment,
  type LocalSearchDocument,
} from '../core/search/local-search';
import {
  deriveHeroStrip,
  deriveStoryCards,
  groupCardsIntoLanes,
  type StoryReadinessLane,
  type ValueStoryCard,
} from './outcome-mapping-readiness';

type OutcomeMappingTab = 'map' | 'actions' | 'gaps' | 'evidence' | 'coverage' | 'rules';
type OutcomeFocusMode =
  | 'executiveReady'
  | 'operationallyCredible'
  | 'directionalOnly'
  | 'forecastOnly'
  | 'evidenceWeak'
  | 'staleNeedsReview'
  | 'unmapped';
type CoverageFocusMode = 'all' | 'strongEmerging' | 'gaps' | 'needsEvidence' | 'executiveReady';

type GovernanceRepairAction = {
  id: string;
  typeLabel: string;
  severity: OutcomeMappingGap['severity'];
  benefitStory: string;
  outcomeLabel: string;
  programName?: string;
  valueItemTitle?: string;
  issue: string;
  targetTab: OutcomeMappingTab;
  targetId: string;
  sourceContexts: OutcomeMappingSourceContext[];
};

type GovernanceSourceTarget = {
  label: string;
  contextLabel: string;
  route?: string[];
  queryParams?: Record<string, string | undefined>;
  fragment?: string;
  targetTab?: OutcomeMappingTab;
  targetId?: string;
};

type TemplateRuleFilterOptions = {
  domains: string[];
  outcomes: string[];
  evidence: string[];
};

type RepairReviewDraft = {
  ownerName: string;
  dueDate: string;
  reviewNote: string;
};

type RepairReviewDraftField = keyof RepairReviewDraft;

type ValueLineageProgramOption = {
  id: string;
  name: string;
  businessArea?: string;
  valueChainCount: number;
};

type ValueLineageSummaryCard = {
  label: string;
  value: number;
  caption: string;
};

type ValueLineageStatusTone = 'ready' | 'watch' | 'decision' | 'missing';

type ValueLineageRow = {
  id: string;
  programId: string;
  programName: string;
  businessArea: string;
  outcomeId: string;
  valueStory: string;
  initiatives: OutcomeMappingLinkedRecord[];
  deliveredValueItems: OutcomeMappingLinkedRecord[];
  upcomingValueItems: OutcomeMappingLinkedRecord[];
  metrics: string[];
  statusLabel: string;
  statusTone: ValueLineageStatusTone;
  missingLinks: string[];
};

type ValueLineageMissingLink = {
  id: string;
  title: string;
  message: string;
  context: string;
  severity: OutcomeMappingGap['severity'];
  sourceContexts: OutcomeMappingSourceContext[];
};

type BriefingReadinessIssueType =
  | 'program_story'
  | 'initiative_value_items'
  | 'value_item_metric'
  | 'upcoming_date'
  | 'recent_business_value'
  | 'executive_decision';

type BriefingReadinessIssue = {
  id: string;
  type: BriefingReadinessIssueType;
  title: string;
  message: string;
  context: string;
  hierarchy: string;
  briefingBlocker: string;
  recommendedAction: string;
  actionLabel: string;
  severity: OutcomeMappingGap['severity'];
  programId?: string;
  programName?: string;
  initiativeId?: string;
  valueItemId?: string;
  sourceContexts?: OutcomeMappingSourceContext[];
};

type BriefingReadinessSection = {
  id: BriefingReadinessIssueType;
  title: string;
  summary: string;
  count: number;
  issues: BriefingReadinessIssue[];
  emptyMessage: string;
};

type ProgramWithRollup = Program & { valueItemCount?: number; averageImpactScore?: number };

type BriefingReadinessRouteContext = {
  source?: string;
  issue?: string;
  kpiId?: string;
  programIds: string[];
  initiativeIds: string[];
  valueItemIds: string[];
};

@Component({
  selector: 'ivt-outcome-mapping',
  imports: [
    NgClass,
    RouterLink,
    ExecutiveBriefComponent,
    ExecutiveAttentionQueueComponent,
    LeadershipDecisionLedgerComponent,
    ReadinessExplanationComponent,
  ],
  templateUrl: './outcome-mapping.component.html',
  styleUrl: './outcome-mapping.component.css',
})
export class OutcomeMappingComponent implements OnDestroy {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private templateRuleSearchTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly viewModel = signal<OutcomeMappingResponse | null>(null);
  protected readonly programs = signal<ProgramWithRollup[]>([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly activeTab = signal<OutcomeMappingTab>('map');
  protected readonly expandedOutcomeIds = signal(new Set<string>());
  protected readonly focus = signal<OutcomeFocusMode>('executiveReady');
  protected readonly showAvailable = signal(false);
  protected readonly showBackstageSupport = signal(false);
  protected readonly coverageFocusMode = signal<CoverageFocusMode>('all');
  protected readonly persistedRepairActions = signal<RepairAction[]>([]);
  protected readonly repairReviewDrafts = signal<Record<string, RepairReviewDraft>>({});
  protected readonly repairActionSavingIds = signal(new Set<string>());
  protected readonly repairActionErrors = signal<Record<string, string>>({});
  protected readonly templateRuleSearchInput = signal('');
  protected readonly templateRuleSearch = signal('');
  protected readonly templateRuleDomainFilter = signal('');
  protected readonly templateRuleOutcomeFilter = signal('');
  protected readonly templateRuleEvidenceFilter = signal('');
  protected readonly selectedStoryId = signal<string | null>(null);
  protected readonly selectedLineageProgramId = signal('all');
  protected readonly routeContext = signal<BriefingReadinessRouteContext>({
    programIds: [],
    initiativeIds: [],
    valueItemIds: [],
  });
  private readonly allStoryCards = computed(() => {
    const model = this.viewModel();
    return model ? deriveStoryCards(model, this.persistedRepairActions()) : [];
  });
  private readonly filteredStoryCards = computed(() =>
    this.allStoryCards().filter((card) =>
      this.matchesGovernanceSearch(this.valueStoryCardDocument(card)),
    ),
  );
  protected readonly readinessLanes = computed(() =>
    groupCardsIntoLanes(this.filteredStoryCards()),
  );
  protected readonly heroStrip = computed(() => {
    const model = this.viewModel();
    return model
      ? deriveHeroStrip(this.allStoryCards(), model, this.persistedRepairActions())
      : null;
  });
  protected readonly selectedStoryDetail = computed(() => {
    const selectedId = this.selectedStoryId();
    return selectedId
      ? (this.allStoryCards().find((card) => card.outcomeId === selectedId) ?? null)
      : null;
  });
  protected readonly lineageProgramOptions = computed(() => {
    const model = this.viewModel();
    return this.buildLineageProgramOptions(model, this.programs());
  });
  protected readonly valueLineageRows = computed(() => {
    const model = this.viewModel();
    if (!model) return [];
    const rows = this.buildValueLineageRows(model);
    const selectedProgramId = this.selectedLineageProgramId();
    return selectedProgramId === 'all'
      ? rows
      : rows.filter((row) => row.programId === selectedProgramId);
  });
  protected readonly lineageSummaryCards = computed(() => {
    const model = this.viewModel();
    return model ? this.buildLineageSummaryCards(model, this.valueLineageRows()) : [];
  });
  protected readonly lineageMissingLinks = computed(() => {
    const model = this.viewModel();
    return model ? this.buildLineageMissingLinks(model, this.valueLineageRows()) : [];
  });
  protected readonly briefingReadinessIssues = computed(() => {
    const model = this.viewModel();
    return this.buildBriefingReadinessIssues(
      model,
      this.programs(),
      this.initiatives(),
      this.valueItems(),
      this.persistedRepairActions(),
    );
  });
  protected readonly briefingReadinessSections = computed(() =>
    this.buildBriefingReadinessSections(this.briefingReadinessIssues()),
  );
  protected readonly briefingReadinessSummaryCards = computed(() =>
    this.buildBriefingReadinessSummaryCards(this.briefingReadinessSections()),
  );
  protected readonly routeContextNote = computed(() => {
    const context = this.routeContext();
    if (
      !context.source &&
      !context.programIds.length &&
      !context.initiativeIds.length &&
      !context.valueItemIds.length
    ) {
      return null;
    }
    const source = this.routeContextSourceLabel(context.source);
    const focus = [
      context.programIds.length
        ? `${context.programIds.length} Program${context.programIds.length === 1 ? '' : 's'}`
        : '',
      context.initiativeIds.length
        ? `${context.initiativeIds.length} Initiative${context.initiativeIds.length === 1 ? '' : 's'}`
        : '',
      context.valueItemIds.length
        ? `${context.valueItemIds.length} Value Item${context.valueItemIds.length === 1 ? '' : 's'}`
        : '',
      context.kpiId ? '1 KPI / Metric' : '',
    ].filter(Boolean);
    return {
      label: `Context from ${source}`,
      hierarchy: 'Portfolio > Program > Initiative > Value Item > KPI / Metric',
      scopeLabel: focus.length ? focus.join(' / ') : 'All briefing blockers',
      purposeLabel: this.routeContextPurpose(context),
      detail: this.routeContextDetail(context, focus),
    };
  });

  protected readonly tabs: Array<{ id: OutcomeMappingTab; label: string }> = [
    { id: 'map', label: 'Value stories' },
    { id: 'actions', label: 'Attention support' },
    { id: 'gaps', label: 'Missing links' },
    { id: 'evidence', label: 'Support records' },
    { id: 'coverage', label: 'Coverage detail' },
    { id: 'rules', label: 'Value-language rules' },
  ];

  protected readonly focusModes: Array<{ id: OutcomeFocusMode; label: string }> = [
    { id: 'executiveReady', label: 'Delivered' },
    { id: 'operationallyCredible', label: 'On track' },
    { id: 'directionalOnly', label: 'Watch' },
    { id: 'forecastOnly', label: 'Upcoming' },
    { id: 'evidenceWeak', label: 'Missing value link' },
    { id: 'staleNeedsReview', label: 'Needs decision' },
    { id: 'unmapped', label: 'Missing value link' },
  ];

  protected readonly coverageFocusModes: Array<{ id: CoverageFocusMode; label: string }> = [
    { id: 'all', label: 'All coverage' },
    { id: 'strongEmerging', label: 'On track + upcoming' },
    { id: 'gaps', label: 'Missing links' },
    { id: 'needsEvidence', label: 'Missing value link' },
    { id: 'executiveReady', label: 'Delivered' },
  ];

  constructor() {
    this.route.queryParamMap.subscribe((params) => this.applyRouteContext(params));
    this.load();
    this.loadRepairActions();
  }

  ngOnDestroy() {
    if (this.templateRuleSearchTimer) {
      clearTimeout(this.templateRuleSearchTimer);
    }
  }

  protected load() {
    this.loading.set(true);
    this.error.set(null);
    this.loadBriefingReadinessInputs();

    this.api.outcomeMapping().subscribe({
      next: (response) => {
        this.viewModel.set(response);
        this.expandedOutcomeIds.set(
          new Set(
            response.outcomes
              .filter((outcome) => outcome.hasActiveContributors)
              .slice(0, 1)
              .map((outcome) => outcome.outcomeId),
          ),
        );
        this.loading.set(false);
      },
      error: () => {
        this.error.set('The roadmap value readiness projection is unavailable.');
        this.loading.set(false);
      },
    });
  }

  private loadBriefingReadinessInputs() {
    this.api.programs().subscribe({
      next: (programs) => this.programs.set(programs),
      error: () => this.programs.set([]),
    });
    this.api.initiatives().subscribe({
      next: (initiatives) => this.initiatives.set(initiatives),
      error: () => this.initiatives.set([]),
    });
    this.api.valueItems().subscribe({
      next: (valueItems) => this.valueItems.set(valueItems),
      error: () => this.valueItems.set([]),
    });
  }

  protected governanceMetricCards(model: OutcomeMappingResponse) {
    const strip = this.heroStrip();
    const activeOutcomes = this.activeOutcomeStories(model);
    return [
      {
        label: 'On track',
        value: activeOutcomes.length,
        caption: 'Active roadmap value stories under validation support review.',
      },
      {
        label: 'Missing value link',
        value: strip?.needsEvidence ?? 0,
        caption: 'Stories that need stronger proof before leadership use.',
      },
      {
        label: 'Watch',
        value: strip?.needsValidation ?? 0,
        caption: 'Forecast or directional stories needing observed validation.',
      },
      {
        label: 'Delivered',
        value: strip?.readyToBrief ?? 0,
        caption: 'Source-proof-backed stories safe for the stated briefing scope.',
      },
    ];
  }

  protected governanceAttentionSummary(model: OutcomeMappingResponse) {
    const actions = this.repairActions(model);
    const strip = this.heroStrip();
    if (!actions.length && !strip?.needsEvidence && !strip?.needsValidation) {
      return 'No evidence or forecast readiness issue is leading the current governance readout.';
    }
    const evidenceText = strip?.needsEvidence
      ? `${strip.needsEvidence} ${strip.needsEvidence === 1 ? 'story has' : 'stories have'} a missing value link`
      : '';
    const forecastText = strip?.needsValidation
      ? `${strip.needsValidation} ${strip.needsValidation === 1 ? 'story is' : 'stories are'} on Watch for forecast or source validation`
      : '';
    const attentionText = strip?.sponsorAttention
      ? `${strip.sponsorAttention} ${strip.sponsorAttention === 1 ? 'story needs' : 'stories need'} a leadership decision`
      : '';
    const parts = [evidenceText, forecastText, attentionText].filter(Boolean);
    return `${this.joinReadable(parts)} before leadership should use those value stories as briefable proof.`;
  }

  protected governanceSoWhatBrief(model: OutcomeMappingResponse) {
    const strip = this.heroStrip();
    const activeCount = this.activeOutcomeStories(model).length;
    if (!activeCount) {
      return 'No active roadmap value stories are connected yet. Link roadmap work to outcomes and evidence before leadership briefing.';
    }
    const readyCount = strip?.readyToBrief ?? 0;
    const attentionCount =
      (strip?.needsEvidence ?? 0) +
      (strip?.needsValidation ?? 0) +
      (strip?.sponsorAttention ?? 0);
    if (attentionCount > 0) {
      return `${readyCount} value ${readyCount === 1 ? 'story is' : 'stories are'} ready to brief across ${activeCount} active roadmap ${activeCount === 1 ? 'story' : 'stories'}. ${attentionCount} ${attentionCount === 1 ? 'story needs' : 'stories need'} evidence, forecast validation, or sponsor attention before leadership uses them as proof.`;
    }
    return `${readyCount} value ${readyCount === 1 ? 'story is' : 'stories are'} ready to brief across ${activeCount} active roadmap ${activeCount === 1 ? 'story' : 'stories'}. Governance mechanics are available below while the first read stays focused on briefable value.`;
  }

  protected topGovernanceAttention(model: OutcomeMappingResponse) {
    return this.topRepairActions(this.repairActions(model));
  }

  protected governanceLeadershipDecisionLedger(model: OutcomeMappingResponse) {
    return buildLeadershipDecisionLedger({
      repairActions: this.persistedRepairActions(),
      gaps: model.gaps,
      limit: 4,
    });
  }

  protected governanceExecutiveAttentionQueue(model: OutcomeMappingResponse) {
    return buildExecutiveAttentionQueue({
      gaps: model.gaps,
      limit: 5,
    });
  }

  protected selectedLineageProgramLabel() {
    const selectedProgramId = this.selectedLineageProgramId();
    if (selectedProgramId === 'all') return 'All Programs';
    return (
      this.lineageProgramOptions().find((program) => program.id === selectedProgramId)?.name ||
      'Selected Program'
    );
  }

  protected setLineageProgram(value: string) {
    this.selectedLineageProgramId.set(value || 'all');
  }

  private applyRouteContext(params: ParamMap) {
    const programIds = queryIdList(params.get('programIds') ?? params.get('programId'));
    const initiativeIds = queryIdList(params.get('initiativeIds') ?? params.get('initiativeId'));
    const valueItemIds = queryIdList(params.get('valueItemIds') ?? params.get('valueItemId'));
    this.routeContext.set({
      source: params.get('governanceSource') ?? params.get('focusSource') ?? undefined,
      issue: params.get('issue') ?? undefined,
      kpiId: params.get('kpiId') ?? undefined,
      programIds,
      initiativeIds,
      valueItemIds,
    });
    if (programIds.length === 1) {
      this.selectedLineageProgramId.set(programIds[0]);
    }
    if (valueItemIds.length || initiativeIds.length) {
      this.focus.set('unmapped');
    }
  }

  protected clearRouteContext() {
    this.routeContext.set({ programIds: [], initiativeIds: [], valueItemIds: [] });
    this.selectedLineageProgramId.set('all');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        governanceSource: null,
        focusSource: null,
        issue: null,
        kpiId: null,
        programId: null,
        programIds: null,
        initiativeId: null,
        initiativeIds: null,
        valueItemId: null,
        valueItemIds: null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private routeContextSourceLabel(source?: string) {
    if (source === 'kpi-mapping') return 'Metric Links';
    if (source === 'program-gallery') return 'Program Gallery comparison';
    if (source === 'program-detail') return 'Program Detail leadership focus';
    if (source === 'review-pack') return 'Review Pack readiness check';
    if (source === 'timeline') return 'Timeline briefing support';
    if (source === 'value-stories') return 'Value Items';
    if (source === 'metric-trends') return 'Metric Trends';
    return 'the previous screen';
  }

  private routeContextPurpose(context: BriefingReadinessRouteContext) {
    const source = context.source;
    if (source === 'timeline') return 'Visible timeline blockers';
    if (source === 'program-gallery') return 'Portfolio comparison cleanup';
    if (source === 'program-detail') return 'Leadership-focus cleanup';
    if (source === 'review-pack') return 'Operating-review cleanup';
    if (source === 'kpi-mapping') return 'KPI / Metric contribution path';
    if (source === 'metric-trends') return 'Metric movement proof check';
    if (source === 'value-stories' && context.issue === 'machine-source-proof') {
      return 'Machine source proof cleanup';
    }
    if (source === 'value-stories') return 'Value Item metric cleanup';
    return 'Scoped briefing blockers';
  }

  private routeContextDetail(context: BriefingReadinessRouteContext, focus: string[]) {
    const source = context.source;
    if (source === 'timeline') {
      return focus.length
        ? `Timeline briefing support found visible value moments missing KPI / Metric links across ${focus.join(' / ')}. Review only those blockers and attach source-owned measures before the executive brief.`
        : 'Timeline briefing support opened Briefing Readiness for visible value moments missing KPI / Metric links; review source-owned measures before the executive brief.';
    }
    if (source === 'program-gallery') {
      return focus.length
        ? `Program comparison identified missing KPI / Metric links across ${focus.join(' / ')}. Review only those blockers and attach source-owned measures before the executive brief.`
        : 'Program comparison opened Briefing Readiness for missing KPI / Metric links; review source-owned measures before the executive brief.';
    }
    if (source === 'program-detail') {
      return focus.length
        ? `Program Detail leadership focus found missing KPI / Metric links across ${focus.join(' / ')}. Review only those blockers and attach source-owned measures before the executive brief.`
        : 'Program Detail leadership focus opened Briefing Readiness for missing KPI / Metric links; review source-owned measures before the executive brief.';
    }
    if (source === 'review-pack') {
      return focus.length
        ? `Review Pack readiness check carried saved cadence blockers across ${focus.join(' / ')}. Review only those recurring meeting blockers and attach source-owned measures before the operating review.`
        : 'Review Pack readiness check opened Briefing Readiness for the saved operating-review cadence; review source-owned measures before the meeting.';
    }
    if (source === 'kpi-mapping') {
      return focus.length
        ? `Metric Links found KPI / Metric contribution path support gaps across ${focus.join(' / ')}. Review only those blockers and confirm source-owned measures before the executive brief.`
        : 'Metric Links opened Briefing Readiness for KPI / Metric contribution path support; confirm source-owned measures before the executive brief.';
    }
    if (source === 'value-stories') {
      if (context.issue === 'machine-source-proof') {
        return focus.length
          ? `Value Items carried machine source-proof cleanup across ${focus.join(' / ')}. Review only those machine-readiness blockers and confirm Machine Telemetry / CMMS / Maintenance Work Order proof plus source-owned KPI / Metric links before executive review.`
          : 'Value Items opened Briefing Readiness for machine-readiness proof cleanup; confirm Machine Telemetry / CMMS / Maintenance Work Order proof plus source-owned KPI / Metric links before executive review.';
      }
      return focus.length
        ? `Value Items carried missing KPI / Metric cleanup across ${focus.join(' / ')}. Review only those proof-point blockers and attach a source-owned KPI / Metric before executive review.`
        : 'Value Items opened Briefing Readiness for proof points missing KPI / Metric links; attach source-owned measures before executive review.';
    }
    if (source === 'metric-trends') {
      return focus.length
        ? `Metric Trends carried source-proof and validation support across ${focus.join(' / ')}. Review only those blockers before leadership uses the metric movement story.`
        : 'Metric Trends opened Briefing Readiness for source-proof and validation support before leadership uses the metric movement story.';
    }
    return focus.length
      ? `Briefing blockers are narrowed around ${focus.join(' / ')}.`
      : 'Briefing blockers are shown with the source route preserved.';
  }

  protected focusMissingLinks() {
    this.scrollToSection('briefing-readiness-issues');
  }

  protected briefingIssueClass(issue: BriefingReadinessIssue) {
    return {
      'briefing-issue-card': true,
      high: issue.severity === 'high',
      medium: issue.severity === 'medium',
      low: issue.severity === 'low',
    };
  }

  protected issueSourceTargets(issue: BriefingReadinessIssue) {
    return this.sourceTargets(issue.sourceContexts ?? []).slice(0, 2);
  }

  protected openBriefingIssue(issue: BriefingReadinessIssue) {
    if (issue.sourceContexts?.length) {
      const target = this.sourceTargets(issue.sourceContexts)[0];
      if (target) {
        this.openSourceTarget(target);
        return;
      }
    }
    if (issue.valueItemId) {
      this.router.navigate(['/timeline'], {
        queryParams: {
          preset: 'value_focus',
          programIds: issue.programId,
          initiativeIds: issue.initiativeId,
          valueItemIds: issue.valueItemId,
        },
      });
      return;
    }
    if (issue.initiativeId) {
      this.router.navigate(['/initiatives'], {
        queryParams: {
          initiativeId: issue.initiativeId,
          programIds: issue.programId,
        },
      });
      return;
    }
    if (issue.programId) {
      this.router.navigate(['/programs', issue.programId]);
      return;
    }
    this.showBackstageSupport.set(true);
    this.scrollToSection('backstage-support-detail');
  }

  protected lineageStatusClass(row: ValueLineageRow) {
    return {
      'state-badge': true,
      ready: row.statusTone === 'ready',
      validation: row.statusTone === 'decision',
      evidence: row.statusTone === 'watch',
      gap: row.statusTone === 'missing',
    };
  }

  protected lineageMissingSourceTargets(link: ValueLineageMissingLink) {
    return this.sourceTargets(link.sourceContexts).slice(0, 2);
  }

  protected allLineageValueItems(row: ValueLineageRow) {
    return [...row.deliveredValueItems, ...row.upcomingValueItems];
  }

  protected filteredActiveOutcomeStories(model: OutcomeMappingResponse) {
    const mode = this.focus();
    return this.activeOutcomeStories(model)
      .filter((outcome) => {
        if (mode === 'unmapped') return false;
        const assurance = this.benefitAssurance(outcome);
        if (mode === 'executiveReady') return assurance === 'Executive Ready';
        if (mode === 'operationallyCredible') return assurance === 'Operationally Credible';
        if (mode === 'directionalOnly') return assurance === 'Directional Only';
        if (mode === 'forecastOnly') return assurance === 'Forecast Only';
        if (mode === 'evidenceWeak') return assurance === 'Evidence Weak';
        return assurance === 'Stale / Needs Review';
      })
      .filter((outcome) => this.matchesGovernanceSearch(this.outcomeStoryDocument(outcome)))
      .sort(
        (a, b) =>
          this.assuranceRank(a) - this.assuranceRank(b) ||
          a.outcomeName.localeCompare(b.outcomeName),
      );
  }

  protected availableOutcomes(model: OutcomeMappingResponse) {
    return model.outcomes
      .filter((outcome) => !outcome.hasActiveContributors)
      .filter((outcome) => this.matchesGovernanceSearch(this.outcomeStoryDocument(outcome)))
      .sort((a, b) => a.outcomeName.localeCompare(b.outcomeName));
  }

  protected focusEmptyCopy() {
    if (this.focus() === 'unmapped') {
      return 'All configured outcome areas currently have active roadmap contribution or evidence context.';
    }
    return 'No benefit value stories match this review focus yet.';
  }

  protected names(records: OutcomeMappingLinkedRecord[]) {
    return records.map((record) => record.name).join(', ') || 'None mapped';
  }

  protected toggleOutcome(outcomeId: string) {
    const next = new Set(this.expandedOutcomeIds());
    if (next.has(outcomeId)) {
      next.delete(outcomeId);
    } else {
      next.add(outcomeId);
    }
    this.expandedOutcomeIds.set(next);
  }

  protected benefitStoryTitle(outcome: OutcomeMappingOutcomeCard) {
    const titles: Record<string, string> = {
      'Schedule Adherence': 'Schedule Protection Improved',
      OEE: 'Downtime Avoided Through Machine Readiness',
      'First-Pass Yield': 'Quality Execution Improved',
      'Supplier Commitment Performance': 'Supplier Commitment Visibility Improved',
      'Aircraft Delivery Performance': 'Aircraft Release Confidence Improved',
      'Engineering Change Cycle Time': 'Released Change Readiness Improved',
      'Working Capital Released': 'Working Capital Control Improved',
      'AOG Downtime': 'AOG Response Improved',
      'First-Time Fix Rate': 'First-Time Fix Readiness Improved',
      'Service Turn Time': 'Service Disposition Cycle Reduced',
    };
    if (titles[outcome.outcomeName]) return titles[outcome.outcomeName];
    if (/schedule|delivery/i.test(outcome.outcomeName)) {
      return `${outcome.outcomeName} Protection`;
    }
    if (/downtime|aog|machine/i.test(outcome.outcomeName)) {
      return `${outcome.outcomeName} Avoidance`;
    }
    return `${outcome.outcomeName} Story`;
  }

  protected operatingContext(outcome: OutcomeMappingOutcomeCard) {
    return [
      outcome.operatingDomain,
      outcome.businessCapability,
      outcome.systemOfRecord,
      outcome.unitLabel,
    ]
      .filter(Boolean)
      .join(' / ');
  }

  protected readinessStateLabel(outcome: OutcomeMappingOutcomeCard) {
    const assurance = this.benefitAssurance(outcome);
    if (assurance === 'Executive Ready') return 'Delivered';
    if (assurance === 'Forecast Only') return 'Upcoming';
    if (assurance === 'Evidence Weak') return 'Missing value link';
    if (assurance === 'Stale / Needs Review') return 'Watch';
    if (assurance === 'Directional Only') return 'Watch';
    return 'On track';
  }

  protected readinessBadgeClass(outcome: OutcomeMappingOutcomeCard) {
    const assurance = this.benefitAssurance(outcome);
    return {
      'state-badge': true,
      ready: assurance === 'Executive Ready',
      validation: assurance === 'Forecast Only' || assurance === 'Directional Only',
      evidence: assurance === 'Evidence Weak',
      review: assurance === 'Stale / Needs Review',
      credible: assurance === 'Operationally Credible',
    };
  }

  protected auditInvestment(outcome: OutcomeMappingOutcomeCard) {
    const roadmapWork = this.names(outcome.topLinkedValueItems);
    if (roadmapWork !== 'None mapped') return roadmapWork;
    return this.names(outcome.topLinkedPrograms);
  }

  protected auditExpectedBenefit(outcome: OutcomeMappingOutcomeCard) {
    return outcome.primaryOutcomeChain?.outcomeLabel || outcome.outcomeName;
  }

  protected auditEvidenceBasis(outcome: OutcomeMappingOutcomeCard) {
    const strongest = outcome.strongestEvidenceSignals[0];
    if (strongest) {
      return `${strongest.evidenceTypeDisplay || strongest.evidenceTypeLabel} support: ${
        strongest.label || strongest.signalName
      }.`;
    }
    if (outcome.uniqueEvidenceSignalCount) {
      return `${outcome.uniqueEvidenceSignalCount} proof record${
        outcome.uniqueEvidenceSignalCount === 1 ? '' : 's'
      } linked; confirm strength before briefing.`;
    }
    return 'Proof basis needed before executive brief.';
  }

  protected auditAttributionCaveat(outcome: OutcomeMappingOutcomeCard) {
    const attribution = this.topMixLabel(outcome.attributionStrengthMix);
    if (!attribution) {
      return 'Use contribution language; do not imply direct enterprise measure ownership.';
    }
    if (/unknown|unclear/i.test(attribution)) {
      return 'Clarify attribution before leadership use.';
    }
    return `Frame as ${attribution.toLowerCase()} support; avoid direct enterprise measure ownership.`;
  }

  protected auditNextReadinessStep(outcome: OutcomeMappingOutcomeCard) {
    if (outcome.hasEvidenceNeeded) {
      return 'Add measured, observed, estimated, or qualitative source proof.';
    }
    if (outcome.hasForecastWithoutObservedSignal) {
      return 'Validate forecast language with observed or finance-reviewed source proof.';
    }
    if (outcome.hasStaleEvidence) {
      return 'Refresh stale source proof before the next leadership readout.';
    }
    const reviewFlags = outcome.reviewFlags ?? [];
    if (reviewFlags.length) {
      return reviewFlags[0];
    }
    if (outcome.hasValidationNeeded) {
      return 'Confirm the operating signal before promoting the story.';
    }
    if (outcome.isBriefingReady) {
      return 'Keep proof current for the next executive brief.';
    }
    return 'Confirm source proof strength and attribution posture.';
  }

  protected governanceReadinessExplanation(outcome: OutcomeMappingOutcomeCard) {
    const assurance = this.benefitAssurance(outcome);
    return explainReadiness({
      state: this.readinessStateLabel(outcome),
      evidenceStatus: this.auditEvidenceBasis(outcome),
      hasEvidence: outcome.uniqueEvidenceSignalCount > 0,
      hasStaleEvidence: outcome.hasStaleEvidence,
      hasWeakEvidence: outcome.hasEvidenceNeeded || assurance === 'Evidence Weak',
      isForecast: outcome.hasForecastWithoutObservedSignal || assurance === 'Forecast Only',
      nextAction: this.auditNextReadinessStep(outcome),
    });
  }

  protected benefitAssurance(outcome: OutcomeMappingOutcomeCard) {
    if (outcome.hasEvidenceNeeded) {
      return 'Evidence Weak';
    }
    if (outcome.hasForecastWithoutObservedSignal) {
      return 'Forecast Only';
    }
    if (outcome.hasStaleEvidence || (outcome.reviewFlags ?? []).length) {
      return 'Stale / Needs Review';
    }
    if (outcome.hasValidationNeeded) {
      return 'Directional Only';
    }
    if (outcome.isBriefingReady || /ready/i.test(outcome.primaryReviewReadiness)) {
      return 'Executive Ready';
    }
    return 'Operationally Credible';
  }

  protected reviewFlagCount(outcome: OutcomeMappingOutcomeCard) {
    return (outcome.reviewFlags ?? []).length;
  }

  protected repairActions(model: OutcomeMappingResponse): GovernanceRepairAction[] {
    return model.gaps
      .filter((gap) => gap.count > 0)
      .map((gap) => ({
        id: gap.gapId,
        typeLabel: gap.actionLabel || this.actionTypeForGap(gap.gapType),
        severity: gap.severity,
        benefitStory: `${gap.affectedOutcomeNames[0] || 'Portfolio'} benefit story`,
        outcomeLabel: gap.affectedOutcomeNames[0] || 'Outcome linkage pending',
        programName: gap.affectedProgramNames[0],
        valueItemTitle: gap.affectedRecordSamples[0],
        issue: this.gapCopy(gap),
        targetTab: 'gaps' as const,
        targetId: 'benefit-gaps',
        sourceContexts: gap.sourceContexts ?? [],
      }))
      .filter((action) => this.matchesGovernanceSearch(this.repairActionDocument(action)))
      .sort((a, b) => this.severityRank(a.severity) - this.severityRank(b.severity));
  }

  protected topRepairActions(actions: GovernanceRepairAction[]) {
    return actions.slice(0, 3);
  }

  protected scrollToLane(lane: StoryReadinessLane) {
    this.scrollToSection(`lane-${lane}`);
  }

  protected selectStory(card: ValueStoryCard) {
    this.selectedStoryId.set(card.outcomeId);
    this.scrollToSection(`workbench-${card.outcomeId}`);
  }

  protected clearSelection() {
    this.selectedStoryId.set(null);
  }

  protected storyRelevantCells(
    row: { outcomeCoverage: OutcomeMappingCoverageCell[] },
    outcomeId: string,
  ) {
    return row.outcomeCoverage.filter((cell) => cell.outcomeId === outcomeId);
  }

  protected repairActionGroups(model: OutcomeMappingResponse) {
    const actions = this.repairActions(model);
    return [
      {
        severity: 'high' as const,
        label: 'Missing value link',
        caption:
          'Proof, attribution, or at-risk issues that could weaken an executive benefit story.',
        actions: actions.filter((action) => action.severity === 'high'),
      },
      {
        severity: 'medium' as const,
        label: 'Watch',
        caption:
          'Forecast, stale, or review-readiness issues needing operations or finance confirmation.',
        actions: actions.filter((action) => action.severity === 'medium'),
      },
      {
        severity: 'low' as const,
        label: 'Strengthen value-story confidence',
        caption:
          'Lower-urgency value-link and rule checks that improve future value-story confidence.',
        actions: actions.filter((action) => action.severity === 'low'),
      },
    ].filter((group) => group.actions.length);
  }

  protected openRepairAction(action: GovernanceRepairAction) {
    this.showBackstageSupport.set(true);
    this.activeTab.set(action.targetTab);
    setTimeout(() => document.getElementById(action.targetId)?.scrollIntoView({ block: 'start' }));
  }

  protected generatedSourceTargets(action: GovernanceRepairAction) {
    return this.sourceTargets(action.sourceContexts).slice(0, 2);
  }

  protected gapSourceTargets(gap: OutcomeMappingGap) {
    return this.sourceTargets(gap.sourceContexts ?? []).slice(0, 2);
  }

  protected evidenceSourceTargets(
    entry: OutcomeMappingResponse['evidenceLedger']['entries'][number],
  ) {
    return this.sourceTargets([
      {
        contextId: `evidence-${entry.evidenceId}`,
        contextType: 'evidence_signal',
        label: entry.signalName,
        sourcePath: 'program_detail',
        programId: entry.programId,
        programName: entry.programName,
        initiativeId: entry.initiativeId,
        initiativeName: entry.initiativeName,
        valueItemId: entry.valueItemId,
        valueItemTitle: entry.valueItemTitle,
        contributionClaimId: entry.claimId,
        evidenceSignalId: entry.evidenceId,
        outcomeId: entry.outcomeId,
        outcomeName: entry.outcomeName,
      },
    ]).filter((target) => target.route);
  }

  protected openSourceTarget(target: GovernanceSourceTarget) {
    if (target.route) {
      void this.router.navigate(target.route, {
        queryParams: target.queryParams,
        fragment: target.fragment,
      });
      return;
    }
    this.showBackstageSupport.set(true);
    if (target.targetTab) {
      this.activeTab.set(target.targetTab);
    }
    if (target.targetId) {
      this.scrollToSection(target.targetId);
    }
  }

  protected sourcePathLabel(action: GovernanceRepairAction) {
    return this.tabLabel(action.targetTab);
  }

  protected openPersistedActionSource(action: RepairAction) {
    if (action.evidenceSignalId) {
      this.showBackstageSupport.set(true);
      this.activeTab.set('evidence');
      this.scrollToSection('evidence-register');
      return;
    }
    if (action.programId) {
      void this.router.navigate(['/programs', action.programId], {
        queryParams: this.persistedActionSourceQuery(action),
      });
      return;
    }
    if (action.initiativeId) {
      void this.router.navigate(['/initiatives'], {
        queryParams: this.persistedActionSourceQuery(action),
      });
      return;
    }
    if (action.valueItemId) {
      void this.router.navigate(['/timeline'], {
        queryParams: this.persistedActionSourceQuery(action),
      });
      return;
    }
    this.showBackstageSupport.set(true);
    this.activeTab.set('gaps');
    this.scrollToSection('benefit-gaps');
  }

  protected persistedActionSourceLabel(action: RepairAction) {
    if (action.evidenceSignalId) return 'Open related evidence';
    if (action.programId) return 'Open Program Detail';
    if (action.initiativeId) return 'Open Initiative';
    if (action.valueItemId) return 'Open Value Story Timeline';
    return 'Open proof gaps';
  }

  protected repairRoadmapContext(action: GovernanceRepairAction) {
    return (
      [
        action.programName && `Program: ${action.programName}`,
        action.valueItemTitle && `Proof point: ${action.valueItemTitle}`,
      ]
        .filter(Boolean)
        .join(' / ') || action.outcomeLabel
    );
  }

  protected repairPriorityLabel(action: RepairAction) {
    if (action.status === 'resolved') {
      return 'Ready for executive story';
    }
    if (action.status === 'reopened') {
      return 'Reopened for source proof review';
    }
    if (action.issueType === 'missing_evidence' || action.issueType === 'weak_evidence') {
      return 'Missing value link';
    }
    if (action.issueType === 'attribution_unclear') {
      return 'Attribution needs clarification';
    }
    if (action.issueType === 'forecast_needs_validation') {
      return 'Forecast needs validation';
    }
    if (action.priority === 'executive_attention') return 'Executive attention';
    return 'Value story readiness';
  }

  protected repairStatusLabel(action: RepairAction) {
    if (action.status === 'assigned') return 'Review owner recorded';
    if (action.status === 'in_review') return 'Review note recorded';
    if (action.status === 'resolved') return 'Resolved with source proof';
    if (action.status === 'reopened') return 'Reopened for follow-up';
    return 'Saved support state';
  }

  protected persistedActionScope(action: RepairAction) {
    return action.businessContext || this.label(action.scopeType);
  }

  protected persistedActionTitle(action: RepairAction) {
    return this.businessReadableIssueCopy(action.title);
  }

  protected persistedActionDescription(action: RepairAction) {
    return this.businessReadableIssueCopy(action.description);
  }

  protected persistedActionNextStep(action: RepairAction) {
    return this.businessReadableIssueCopy(action.recommendedNextStep);
  }

  protected persistedActionDue(action: RepairAction) {
    return action.dueDate ? `Review by ${this.shortDate(action.dueDate)}` : 'Review date not set';
  }

  protected persistedActionOwner(action: RepairAction) {
    return action.ownerName ? `Review owner: ${action.ownerName}` : 'Review owner needed';
  }

  protected persistedActionAuditLabel(action: RepairAction) {
    const event = action.auditEvents.at(-1);
    if (!event) {
      return 'Saved support record created.';
    }
    return [this.label(event.eventType), this.governanceEventNote(event.note)]
      .filter(Boolean)
      .join(': ');
  }

  protected latestRepairReviewNote(action: RepairAction) {
    const event = [...action.auditEvents]
      .reverse()
      .find(
        (candidate) =>
          Boolean(candidate.note) &&
          ['review_recorded', 'resolved', 'reopened', 'status_changed', 'assigned'].includes(
            candidate.eventType,
          ),
      );
    return this.governanceEventNote(event?.note);
  }

  protected repairReviewDraft(action: RepairAction): RepairReviewDraft {
    return this.repairReviewDrafts()[action.id] ?? this.defaultRepairReviewDraft(action);
  }

  protected updateRepairReviewDraft(
    action: RepairAction,
    field: RepairReviewDraftField,
    value: string,
  ) {
    this.repairReviewDrafts.update((drafts) => ({
      ...drafts,
      [action.id]: {
        ...this.repairReviewDraft(action),
        [field]: value,
      },
    }));
    this.clearRepairActionError(action.id);
  }

  protected isRepairActionSaving(action: RepairAction) {
    return this.repairActionSavingIds().has(action.id);
  }

  protected repairActionError(action: RepairAction) {
    return this.repairActionErrors()[action.id];
  }

  protected canSaveReviewOwner(action: RepairAction) {
    const ownerName = this.repairReviewDraft(action).ownerName.trim();
    return (
      Boolean(ownerName) &&
      ownerName !== (action.ownerName ?? '') &&
      !this.isRepairActionSaving(action)
    );
  }

  protected canSaveNextProofDate(action: RepairAction) {
    const dueDate = this.repairReviewDraft(action).dueDate.trim();
    return (
      Boolean(dueDate) && dueDate !== (action.dueDate ?? '') && !this.isRepairActionSaving(action)
    );
  }

  protected canRecordRepairReview(action: RepairAction) {
    return (
      Boolean(this.repairReviewDraft(action).reviewNote.trim()) &&
      !this.isRepairActionSaving(action)
    );
  }

  protected saveReviewOwner(action: RepairAction) {
    const ownerName = this.repairReviewDraft(action).ownerName.trim();
    if (!ownerName) {
      return;
    }
    this.persistRepairActionUpdate(action, {
      ownerName,
      note: `Review owner recorded: ${ownerName}.`,
    });
  }

  protected saveNextProofDate(action: RepairAction) {
    const dueDate = this.repairReviewDraft(action).dueDate.trim();
    if (!dueDate) {
      return;
    }
    this.persistRepairActionUpdate(action, {
      dueDate,
      note: `Next proof review date set for ${dueDate}.`,
    });
  }

  protected recordRepairReview(action: RepairAction) {
    const note = this.repairReviewDraft(action).reviewNote.trim();
    if (!note) {
      return;
    }
    this.setRepairActionSaving(action.id, true);
    this.api
      .recordRepairActionReview(action.id, {
        note,
        status: action.status === 'resolved' ? 'resolved' : 'in_review',
      })
      .subscribe({
        next: (updated) => this.mergePersistedRepairAction(updated, { clearReviewNote: true }),
        error: () => this.handleRepairActionError(action.id),
      });
  }

  protected resolveRepairAction(action: RepairAction) {
    this.persistRepairActionUpdate(action, {
      status: 'resolved',
      note: 'Resolved after support review.',
    });
  }

  protected reopenRepairAction(action: RepairAction) {
    this.persistRepairActionUpdate(action, {
      status: 'reopened',
      note: 'Reopened because evidence or validation needs another review.',
    });
  }

  protected visibleCoverageCells(row: { outcomeCoverage: OutcomeMappingCoverageCell[] }) {
    const mode = this.coverageFocusMode();
    const cells =
      mode === 'all'
        ? row.outcomeCoverage
        : row.outcomeCoverage.filter((cell) => {
            if (mode === 'strongEmerging')
              return cell.status === 'strong' || cell.status === 'emerging';
            if (mode === 'needsEvidence') {
              return (
                cell.status === 'needsEvidence' ||
                cell.gapReason === 'evidence_needed' ||
                cell.hasForecastWithoutObservedSignal ||
                cell.hasReviewWarning
              );
            }
            if (mode === 'executiveReady') return cell.isExecutiveReady || cell.status === 'strong';
            return (
              cell.status === 'gap' ||
              cell.status === 'weak' ||
              cell.status === 'atRisk' ||
              cell.status === 'needsEvidence' ||
              cell.isActionableGap
            );
          });
    return cells.filter((cell) => this.matchesGovernanceSearch(this.coverageCellDocument(cell)));
  }

  protected filteredGaps(model: OutcomeMappingResponse) {
    return model.gaps.filter((gap) => this.matchesGovernanceSearch(this.gapDocument(gap)));
  }

  protected filteredEvidenceEntries(model: OutcomeMappingResponse) {
    return model.evidenceLedger.entries.filter((entry) =>
      this.matchesGovernanceSearch(this.evidenceEntryDocument(entry)),
    );
  }

  protected filteredCoverageRows(model: OutcomeMappingResponse) {
    return model.coverageMatrix.rows.filter(
      (row) =>
        this.matchesGovernanceSearch(this.coverageRowDocument(row)) ||
        this.visibleCoverageCells(row).length > 0,
    );
  }

  protected filteredPersistedRepairActions() {
    return this.persistedRepairActions().filter((action) =>
      this.matchesGovernanceSearch(this.persistedRepairActionDocument(action)),
    );
  }

  protected gapCopy(gap: OutcomeMappingGap) {
    if (gap.gapType === 'claims_without_evidence') {
      return `${gap.count} value ${gap.count === 1 ? 'story needs' : 'stories need'} measured, observed, estimated, or qualitative proof before briefing.`;
    }
    if (gap.gapType === 'claims_with_unknown_attribution') {
      return `${gap.count} value ${gap.count === 1 ? 'story needs' : 'stories need'} attribution language clarified before leadership use.`;
    }
    if (gap.gapType === 'forecasted_claims_without_observed_signals') {
      return `${gap.count} forecast ${gap.count === 1 ? 'story needs' : 'stories need'} observed operational signals or finance validation before language hardens.`;
    }
    if (gap.gapType === 'stale_evidence') {
      return `${gap.count} evidence ${gap.count === 1 ? 'record is' : 'records are'} stale against the review cadence and should be refreshed.`;
    }
    if (gap.gapType === 'outcomes_with_no_active_contributors') {
      return `${gap.count} configured outcome areas have no active roadmap contribution yet.`;
    }
    if (gap.gapType === 'initiatives_without_contribution_claims') {
      return `${gap.count} ${gap.count === 1 ? 'initiative needs' : 'initiatives need'} value-story support before roadmap value can be audited.`;
    }
    if (gap.gapType === 'value_items_without_outcome_links') {
      return `${gap.count} proof points need outcome links before they can support benefit stories.`;
    }
    if (gap.gapType === 'leading_indicators_with_no_evidence') {
      return `${gap.count} operating ${gap.count === 1 ? 'signal needs' : 'signals need'} evidence before supporting roadmap influence.`;
    }
    if (gap.gapType === 'template_rules_missing_defaults') {
      return `${gap.count} reusable value-language rules need default outcome, indicator, or evidence guidance.`;
    }
    if (gap.gapType === 'weak_cross_level_alignment') {
      return `${gap.count} records need stronger program, initiative, proof-point, and outcome alignment.`;
    }
    return `${gap.count} records need value-story governance attention.`;
  }

  protected gapTitle(gap: OutcomeMappingGap) {
    if (gap.gapType === 'claims_without_evidence') return 'Missing value link';
    if (gap.gapType === 'claims_with_unknown_attribution') return 'Attribution needs clarification';
    if (gap.gapType === 'forecasted_claims_without_observed_signals')
      return 'Watch';
    if (gap.gapType === 'stale_evidence') return 'Watch';
    if (gap.gapType === 'outcomes_with_no_active_contributors')
      return 'Outcome area not yet connected';
    if (gap.gapType === 'initiatives_without_contribution_claims')
      return 'Roadmap work needs value-story support';
    if (gap.gapType === 'value_items_without_outcome_links')
      return 'Proof points need outcome links';
    if (gap.gapType === 'leading_indicators_with_no_evidence')
      return 'Operating signals need evidence';
    if (gap.gapType === 'template_rules_missing_defaults') return 'Value-story rules need defaults';
    if (gap.gapType === 'weak_cross_level_alignment') return 'Program story alignment needs review';
    return gap.title;
  }

  protected sourceText(entry: OutcomeMappingResponse['evidenceLedger']['entries'][number]) {
    const context = [
      entry.operationalUnit,
      entry.plant,
      entry.productionLine,
      entry.manufacturingCell,
      entry.supplierName,
      entry.productFamily,
      entry.customerSegment,
    ]
      .filter(Boolean)
      .slice(0, 2)
      .join(' / ');
    return (
      [entry.sourceLabel, entry.sourceSystem, context, entry.timeWindow]
        .filter(Boolean)
        .join(' / ') || 'Source pending'
    );
  }

  protected coverageCellClasses(cell: OutcomeMappingCoverageCell) {
    return {
      'coverage-cell': true,
      [cell.status]: true,
      'actionable-gap': cell.isActionableGap,
      'review-warning': cell.hasReviewWarning,
    };
  }

  protected coverageStatusLabel(cell: OutcomeMappingCoverageCell) {
    if (cell.status === 'gap') {
      return cell.gapReasonLabel || 'No active contributor';
    }
    if (cell.status === 'atRisk') {
      return 'At-risk contribution';
    }
    if (cell.status === 'needsEvidence') {
      return 'Missing value link';
    }
    if (cell.status === 'weak') {
      return 'Weak proof';
    }
    if (cell.status === 'emerging') {
      return 'Emerging proof';
    }
    return 'Briefing-ready support';
  }

  protected setTemplateRuleSearch(value: string) {
    this.templateRuleSearchInput.set(value);
    if (this.templateRuleSearchTimer) {
      clearTimeout(this.templateRuleSearchTimer);
    }
    if (!value.trim()) {
      this.templateRuleSearch.set('');
      return;
    }
    this.templateRuleSearchTimer = setTimeout(
      () => this.templateRuleSearch.set(value),
      LOCAL_SEARCH_DEBOUNCE_MS,
    );
  }

  protected templateRuleFilterOptions(model: OutcomeMappingResponse): TemplateRuleFilterOptions {
    const rules = model.templateRules;
    return {
      domains: this.uniqueSorted(rules.map((rule) => rule.operatingDomain)),
      outcomes: this.uniqueSorted(
        rules.flatMap((rule) => [rule.primaryOutcomeName, ...rule.likelyOutcomeNames]),
      ),
      evidence: this.uniqueSorted(rules.flatMap((rule) => rule.defaultEvidenceTypes)),
    };
  }

  protected filteredTemplateRuleCount(model: OutcomeMappingResponse) {
    return this.filteredTemplateRules(model).length;
  }

  protected groupedTemplateRules(model: OutcomeMappingResponse) {
    const groups = new Map<string, OutcomeMappingTemplateRule[]>();
    for (const rule of this.filteredTemplateRules(model)) {
      const domain = rule.operatingDomain || 'Unscoped domain';
      groups.set(domain, [...(groups.get(domain) ?? []), rule]);
    }

    return [...groups.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([domain, rules]) => ({
        domain,
        rules: rules.sort((a, b) => a.templateName.localeCompare(b.templateName)),
      }));
  }

  protected highlightRuleText(value: unknown): HighlightSegment[] {
    return highlightSearchSegments(value, this.templateRuleSearch());
  }

  private buildBriefingReadinessIssues(
    model: OutcomeMappingResponse | null,
    programs: ProgramWithRollup[],
    initiatives: Initiative[],
    valueItems: IncrementalValueItem[],
    repairActions: RepairAction[],
  ): BriefingReadinessIssue[] {
    const issues: BriefingReadinessIssue[] = [];
    const initiativeById = new Map(initiatives.map((initiative) => [initiative.id, initiative]));
    const programById = new Map(programs.map((program) => [program.id, program]));
    const valueItemsByInitiative = new Map<string, IncrementalValueItem[]>();

    for (const item of valueItems) {
      valueItemsByInitiative.set(item.initiativeId, [
        ...(valueItemsByInitiative.get(item.initiativeId) ?? []),
        item,
      ]);
    }

    for (const program of programs) {
      const programInitiatives = initiatives.filter((initiative) => initiative.programId === program.id);
      const valueItemCount =
        program.valueItemCount ??
        programInitiatives.reduce(
          (count, initiative) => count + (valueItemsByInitiative.get(initiative.id)?.length ?? 0),
          0,
        );
      if (valueItemCount <= 0 || !this.hasClearBusinessText(program.objective || program.description)) {
        const issue: BriefingReadinessIssue = {
          id: `program-${program.id}`,
          type: 'program_story',
          title: `${program.name} needs a clearer value story`,
          message:
            valueItemCount <= 0
              ? 'This Program has no linked Value Items, so the executive review cannot show what business value is landing.'
              : 'This Program needs a sharper business-value statement before it is used in a leadership readout.',
          context: program.strategicTheme || program.description || 'Program value story',
          hierarchy: `Portfolio > Program: ${program.name}`,
          briefingBlocker:
            'The review cannot quickly answer what business value this Program is delivering or why it matters to the portfolio.',
          recommendedAction:
            valueItemCount <= 0
              ? 'Add or link the first Value Item, then summarize the Program value mission in one sentence.'
              : 'Rewrite the Program objective as a specific aerospace manufacturing or service business consequence.',
          actionLabel: 'Open Program',
          severity: valueItemCount <= 0 ? 'high' : 'medium',
          programId: program.id,
          programName: program.name,
        };
        if (this.issueMatchesRouteContext(issue)) issues.push(issue);
      }
    }

    for (const initiative of initiatives) {
      const linkedValueItems = valueItemsByInitiative.get(initiative.id) ?? [];
      const count = initiative.valueItemCount ?? linkedValueItems.length;
      if (count <= 0) {
        const program = programById.get(initiative.programId);
        const issue: BriefingReadinessIssue = {
          id: `initiative-${initiative.id}`,
          type: 'initiative_value_items',
          title: `${initiative.title} has no Value Items`,
          message:
            'Add at least one Value Item so the Initiative explains what incremental business value was or will be delivered.',
          context: this.joinReadable([program?.name, initiative.title].filter(Boolean) as string[]),
          hierarchy: this.issueHierarchy([program?.name, initiative.title], 'Program > Initiative'),
          briefingBlocker:
            'Leadership can see the Initiative, but not the recent or upcoming value moment it is expected to produce.',
          recommendedAction:
            'Add a recent or upcoming Value Item with a business consequence and the KPI / Metric it is expected to influence.',
          actionLabel: 'Open Initiative',
          severity: 'high',
          programId: initiative.programId,
          programName: program?.name,
          initiativeId: initiative.id,
        };
        if (this.issueMatchesRouteContext(issue)) issues.push(issue);
      }
    }

    for (const item of valueItems) {
      const initiative = initiativeById.get(item.initiativeId);
      const program = initiative ? programById.get(initiative.programId) : undefined;
      const context = this.valueItemContext(item, initiative, program);
      if (!this.valueItemHasMetric(item)) {
        const issue: BriefingReadinessIssue = {
          id: `value-metric-${item.id}`,
          type: 'value_item_metric',
          title: `${item.title} has no KPI / Metric`,
          message:
            'Link a KPI / Metric so leadership can see which business outcome this Value Item influences.',
          context,
          hierarchy: this.issueHierarchy(
            [program?.name, initiative?.title, item.title],
            'Program > Initiative > Value Item',
          ),
          briefingBlocker:
            'The Value Item may describe useful work, but the brief cannot connect it to a source-owned business outcome.',
          recommendedAction:
            'Link the best KPI / Metric, or mark the Value Item as not brief-ready until the metric owner is confirmed.',
          actionLabel: 'Link KPI / Metric',
          severity: 'high',
          programId: initiative?.programId,
          programName: program?.name,
          initiativeId: initiative?.id,
          valueItemId: item.id,
        };
        if (this.issueMatchesRouteContext(issue)) issues.push(issue);
      }
      if (!this.hasUsableDate(item.startDate)) {
        const issue: BriefingReadinessIssue = {
          id: `value-date-${item.id}`,
          type: 'upcoming_date',
          title: `${item.title} needs an expected date`,
          message:
            'Set the achieved or expected date so the briefing can place this Value Item in recent or upcoming value.',
          context,
          hierarchy: this.issueHierarchy(
            [program?.name, initiative?.title, item.title],
            'Program > Initiative > Value Item',
          ),
          briefingBlocker:
            'The review cannot place this value moment in recent delivered value or upcoming expected value.',
          recommendedAction:
            'Confirm the achieved or expected date with the Initiative owner before the executive review.',
          actionLabel: 'Add date clarity',
          severity: 'medium',
          programId: initiative?.programId,
          programName: program?.name,
          initiativeId: initiative?.id,
          valueItemId: item.id,
        };
        if (this.issueMatchesRouteContext(issue)) issues.push(issue);
      }
      if (this.isRecentValueItem(item) && !this.hasClearBusinessText(item.outcomeStatement)) {
        const issue: BriefingReadinessIssue = {
          id: `value-statement-${item.id}`,
          type: 'recent_business_value',
          title: `${item.title} needs a business value statement`,
          message:
            'Add the plain-English business value delivered so this recent Value Item can be briefed without decoding implementation detail.',
          context,
          hierarchy: this.issueHierarchy(
            [program?.name, initiative?.title, item.title],
            'Program > Initiative > Value Item',
          ),
          briefingBlocker:
            'The item is recent, but the brief still reads like a delivery event instead of an incremental value gain.',
          recommendedAction:
            'Rewrite the statement as business consequence, then keep implementation notes in the contributor detail.',
          actionLabel: 'Add business value',
          severity: 'medium',
          programId: initiative?.programId,
          programName: program?.name,
          initiativeId: initiative?.id,
          valueItemId: item.id,
        };
        if (this.issueMatchesRouteContext(issue)) issues.push(issue);
      }
    }

    for (const issue of this.executiveDecisionIssues(model, repairActions, initiativeById, programById)) {
      if (this.issueMatchesRouteContext(issue)) issues.push(issue);
    }

    return issues.sort(
      (left, right) =>
        this.severityRank(left.severity) - this.severityRank(right.severity) ||
        left.type.localeCompare(right.type) ||
        left.title.localeCompare(right.title),
    );
  }

  private buildBriefingReadinessSections(
    issues: BriefingReadinessIssue[],
  ): BriefingReadinessSection[] {
    const definitions: Array<Omit<BriefingReadinessSection, 'count' | 'issues'>> = [
      {
        id: 'program_story',
        title: 'Programs without clear value story',
        summary: 'Programs that would be hard to explain as business value in the review.',
        emptyMessage:
          'No Program value-story blockers in this scope. Leaders can read each Program as a business-value container. Next: keep this check in review prep.',
      },
      {
        id: 'initiative_value_items',
        title: 'Initiatives without Value Items',
        summary: 'Initiatives that do not yet show what incremental value will land.',
        emptyMessage:
          'No Initiative value gaps in this scope. Each visible Initiative has at least one Value Item, so the review can show what work is landing. Next: keep Value Items current.',
      },
      {
        id: 'value_item_metric',
        title: 'Value Items without KPI / Metric',
        summary: 'Value Items missing the measurable business outcome they influence.',
        emptyMessage:
          'No KPI / Metric link gaps in this scope. Visible Value Items have source-owned metric context, so the story is more than a delivery note. Next: keep new Value Items linked.',
      },
      {
        id: 'upcoming_date',
        title: 'Upcoming Value Items missing date clarity',
        summary: 'Value Items that cannot be placed in recent or upcoming briefing timing.',
        emptyMessage:
          'No upcoming date gaps in this scope. Expected Value Items can be placed on the briefing timeline. Next: confirm dates before the review.',
      },
      {
        id: 'recent_business_value',
        title: 'Recent Value Items missing business value statement',
        summary: 'Recent items that need a plain-language business value statement.',
        emptyMessage:
          'No recent business-value gaps in this scope. Delivered Value Items have enough consequence language for the first read. Next: keep new delivered items business-facing.',
      },
      {
        id: 'executive_decision',
        title: 'Items needing executive decision',
        summary: 'Only decision blockers, validation calls, or at-risk value stories.',
        emptyMessage:
          'No leadership decision blockers in this scope. The review can focus on value delivered and value coming next. Next: reopen this check when timing, ownership, or source support changes.',
      },
    ];

    return definitions.map((definition) => {
      const matchingIssues = issues.filter((issue) => issue.type === definition.id);
      return {
        ...definition,
        count: matchingIssues.length,
        issues: matchingIssues.slice(0, 4),
      };
    });
  }

  private buildBriefingReadinessSummaryCards(sections: BriefingReadinessSection[]) {
    const count = (ids: BriefingReadinessIssueType[]) =>
      sections
        .filter((section) => ids.includes(section.id))
        .reduce((sum, section) => sum + section.count, 0);
    const total = sections.reduce((sum, section) => sum + section.count, 0);
    return [
      {
        label: 'Briefing blockers',
        value: total,
        caption: 'Issues blocking a clean executive review in this scope.',
      },
      {
        label: 'Missing value links',
        value: count(['program_story', 'initiative_value_items', 'value_item_metric']),
        caption: 'Program, Initiative, Value Item, or KPI / Metric links to fix.',
      },
      {
        label: 'Timing or story gaps',
        value: count(['upcoming_date', 'recent_business_value']),
        caption: 'Date or business-value language needed before briefing.',
      },
      {
        label: 'Needs decision',
        value: count(['executive_decision']),
        caption: 'Items needing leadership attention before use.',
      },
    ];
  }

  private executiveDecisionIssues(
    model: OutcomeMappingResponse | null,
    repairActions: RepairAction[],
    initiativeById: Map<string, Initiative>,
    programById: Map<string, ProgramWithRollup>,
  ): BriefingReadinessIssue[] {
    const issues: BriefingReadinessIssue[] = [];
    const decisionGapTypes = new Set<OutcomeMappingGap['gapType']>([
      'at_risk_claims',
      'forecasted_claims_without_observed_signals',
      'weak_cross_level_alignment',
    ]);

    for (const gap of model?.gaps ?? []) {
      if (gap.count <= 0 || !decisionGapTypes.has(gap.gapType)) continue;
      issues.push({
        id: `decision-gap-${gap.gapId}`,
        type: 'executive_decision',
        title: this.lineageGapTitle(gap),
        message: this.lineageGapMessage(gap),
        context: this.lineageGapContext(gap),
        hierarchy: this.issueHierarchy(
          [
            gap.affectedProgramNames[0],
            (gap.sourceContexts ?? [])[0]?.initiativeName,
            (gap.sourceContexts ?? [])[0]?.valueItemTitle || gap.affectedRecordSamples[0],
            gap.affectedOutcomeNames[0],
          ],
          'Program > Initiative > Value Item > KPI / Metric',
        ),
        briefingBlocker:
          'The value chain needs a leadership call before it is safe to use as executive briefing proof.',
        recommendedAction: this.businessReadableIssueCopy(gap.recommendedAction),
        actionLabel: 'Review context',
        severity: gap.severity,
        sourceContexts: gap.sourceContexts ?? [],
        programName: gap.affectedProgramNames[0],
      });
    }

    for (const action of repairActions) {
      if (action.status === 'resolved') continue;
      if (action.priority !== 'executive_attention' && action.priority !== 'high') continue;
      const initiative = action.initiativeId ? initiativeById.get(action.initiativeId) : undefined;
      const program =
        (action.programId ? programById.get(action.programId) : undefined) ??
        (initiative ? programById.get(initiative.programId) : undefined);
      issues.push({
        id: `decision-action-${action.id}`,
        type: 'executive_decision',
        title: this.businessReadableIssueCopy(action.title),
        message: this.businessReadableIssueCopy(action.recommendedNextStep || action.description),
        context: this.businessReadableIssueCopy(
          action.businessContext ||
            this.joinReadable([program?.name, initiative?.title].filter(Boolean) as string[]),
        ),
        hierarchy: this.issueHierarchy(
          [program?.name, initiative?.title, action.valueItemId ? 'Value Item needing decision' : undefined],
          action.valueItemId
            ? 'Program > Initiative > Value Item'
            : 'Program > Initiative',
        ),
        briefingBlocker:
          'A product owner needs a leadership or source-owner decision before this story belongs in the operating review.',
        recommendedAction: this.businessReadableIssueCopy(
          action.recommendedNextStep || 'Confirm the owner, decision, and next review timing.',
        ),
        actionLabel: 'Review decision context',
        severity: action.priority === 'executive_attention' ? 'high' : 'medium',
        programId: program?.id ?? action.programId ?? initiative?.programId,
        programName: program?.name,
        initiativeId: action.initiativeId,
        valueItemId: action.valueItemId,
        sourceContexts: this.repairActionSourceContexts(action, program, initiative),
      });
    }

    return issues;
  }

  private buildLineageProgramOptions(
    model: OutcomeMappingResponse | null,
    sourcePrograms: ProgramWithRollup[],
  ): ValueLineageProgramOption[] {
    const programs = new Map<string, ValueLineageProgramOption>();
    const countedChains = new Set<string>();

    for (const program of sourcePrograms) {
      programs.set(program.id, {
        id: program.id,
        name: program.name,
        businessArea: program.strategicTheme || program.description,
        valueChainCount: 0,
      });
    }

    if (!model) {
      return [...programs.values()].sort((left, right) => left.name.localeCompare(right.name));
    }

    for (const outcome of model.outcomes) {
      for (const program of this.programRecords(outcome)) {
        const id = this.recordId('program', program);
        const existing = programs.get(id) ?? {
          id,
          name: program.name,
          businessArea: program.subtitle || outcome.operatingDomain || outcome.businessCapability,
          valueChainCount: 0,
        };
        if (!existing.businessArea) {
          existing.businessArea = program.subtitle || outcome.operatingDomain || outcome.businessCapability;
        }
        const chainKey = `${id}|${outcome.outcomeId}`;
        if (!countedChains.has(chainKey)) {
          existing.valueChainCount += 1;
          countedChains.add(chainKey);
        }
        programs.set(id, existing);
      }
    }

    return [...programs.values()].sort((left, right) => left.name.localeCompare(right.name));
  }

  private buildValueLineageRows(model: OutcomeMappingResponse): ValueLineageRow[] {
    return model.outcomes
      .filter(
        (outcome) =>
          outcome.hasActiveContributors ||
          this.programRecords(outcome).length ||
          this.initiativeRecords(outcome).length ||
          this.valueItemRecords(outcome).length,
      )
      .flatMap((outcome) => {
        const programs = this.programRecords(outcome);
        const rowPrograms = programs.length
          ? programs
          : [
              {
                id: `unlinked-${outcome.outcomeId}`,
                name: 'Program not linked',
              },
            ];
        return rowPrograms.map((program) => this.buildValueLineageRow(outcome, program));
      })
      .sort(
        (left, right) =>
          left.programName.localeCompare(right.programName) ||
          left.businessArea.localeCompare(right.businessArea) ||
          left.metrics.join(', ').localeCompare(right.metrics.join(', ')),
      );
  }

  private buildValueLineageRow(
    outcome: OutcomeMappingOutcomeCard,
    program: OutcomeMappingLinkedRecord,
  ): ValueLineageRow {
    const initiatives = this.initiativeRecords(outcome);
    const valueItems = this.valueItemRecords(outcome);
    const deliveredValueItems = this.deliveredLineageValueItems(outcome, valueItems);
    const upcomingValueItems = this.upcomingLineageValueItems(outcome, valueItems);
    const metrics = this.metricNames(outcome);
    const status = this.lineageStatus(outcome, program, initiatives, valueItems, metrics);
    const row = {
      id: `${this.recordId('program', program)}-${outcome.outcomeId}`,
      programId: this.recordId('program', program),
      programName: program.name,
      businessArea:
        program.subtitle ||
        outcome.operatingDomain ||
        outcome.businessCapability ||
        'Business area not set',
      outcomeId: outcome.outcomeId,
      valueStory:
        outcome.executiveSummary ||
        outcome.executiveInterpretation ||
        `Roadmap work is linked to ${metrics[0] ?? outcome.outcomeName}.`,
      initiatives,
      deliveredValueItems,
      upcomingValueItems,
      metrics,
      statusLabel: status.label,
      statusTone: status.tone,
      missingLinks: [] as string[],
    };
    row.missingLinks = this.rowMissingLinks(row);
    return row;
  }

  private buildLineageSummaryCards(
    _model: OutcomeMappingResponse,
    rows: ValueLineageRow[],
  ): ValueLineageSummaryCard[] {
    const programIds = new Set(
      rows
        .map((row) => row.programId)
        .filter((id) => id && !id.startsWith('unlinked-')),
    );
    const initiativeIds = new Set(
      rows.flatMap((row) => row.initiatives.map((record) => this.recordId('initiative', record))),
    );
    const valueItemIds = new Set(
      rows.flatMap((row) =>
        [...row.deliveredValueItems, ...row.upcomingValueItems].map((record) =>
          this.recordId('value-item', record),
        ),
      ),
    );
    const metricNames = new Set(rows.flatMap((row) => row.metrics));

    return [
      {
        label: 'Programs',
        value: programIds.size,
        caption: 'Business containers in the selected value chain.',
      },
      {
        label: 'Initiatives',
        value: initiativeIds.size,
        caption: 'Roadmap workstreams tied to business value.',
      },
      {
        label: 'Value Items',
        value: valueItemIds.size,
        caption: 'Delivered or upcoming increments linked to the chain.',
      },
      {
        label: 'KPI / Metrics',
        value: metricNames.size,
        caption: 'Business outcomes or operating measures influenced.',
      },
    ];
  }

  private buildLineageMissingLinks(
    model: OutcomeMappingResponse,
    rows: ValueLineageRow[],
  ): ValueLineageMissingLink[] {
    const rowLinks = rows.flatMap((row) =>
      row.missingLinks.map((message, index) => ({
        id: `row-${row.id}-${index}`,
        title: 'Value chain link missing',
        message,
        context: row.programName,
        severity: 'medium' as const,
        sourceContexts: [],
      })),
    );
    const gapLinks = model.gaps
      .filter((gap) => gap.count > 0)
      .filter((gap) => this.shouldShowLineageGap(gap))
      .filter((gap) => this.lineageGapMatchesSelection(gap))
      .map((gap) => ({
        id: `gap-${gap.gapId}`,
        title: this.lineageGapTitle(gap),
        message: this.lineageGapMessage(gap),
        context: this.lineageGapContext(gap),
        severity: gap.severity,
        sourceContexts: gap.sourceContexts ?? [],
      }));

    return [...rowLinks, ...gapLinks].sort(
      (left, right) =>
        this.severityRank(left.severity) - this.severityRank(right.severity) ||
        left.title.localeCompare(right.title),
    );
  }

  private programRecords(outcome: OutcomeMappingOutcomeCard) {
    return this.uniqueLinkedRecords([
      ...(outcome.allLinkedPrograms ?? []),
      ...(outcome.linkedPrograms ?? []),
      ...(outcome.topLinkedPrograms ?? []),
    ]);
  }

  private initiativeRecords(outcome: OutcomeMappingOutcomeCard) {
    return this.uniqueLinkedRecords([
      ...(outcome.allLinkedInitiatives ?? []),
      ...(outcome.linkedInitiatives ?? []),
      ...(outcome.topLinkedInitiatives ?? []),
    ]);
  }

  private valueItemRecords(outcome: OutcomeMappingOutcomeCard) {
    return this.uniqueLinkedRecords([
      ...(outcome.allLinkedValueItems ?? []),
      ...(outcome.linkedValueItems ?? []),
      ...(outcome.topLinkedValueItems ?? []),
    ]);
  }

  private deliveredLineageValueItems(
    outcome: OutcomeMappingOutcomeCard,
    valueItems: OutcomeMappingLinkedRecord[],
  ) {
    if (!valueItems.length || this.isForecastLineage(outcome)) return [];
    return valueItems;
  }

  private upcomingLineageValueItems(
    outcome: OutcomeMappingOutcomeCard,
    valueItems: OutcomeMappingLinkedRecord[],
  ) {
    if (!valueItems.length) return [];
    return this.isForecastLineage(outcome) ? valueItems : [];
  }

  private isForecastLineage(outcome: OutcomeMappingOutcomeCard) {
    const realization = this.topMixLabel(outcome.realizationStatusMix) ?? '';
    return (
      outcome.hasForecastWithoutObservedSignal ||
      outcome.hasValidationNeeded ||
      /forecast/i.test(realization)
    );
  }

  private metricNames(outcome: OutcomeMappingOutcomeCard) {
    return this.uniqueSorted([
      outcome.outcomeName,
      ...(outcome.leadingIndicators ?? []).map((indicator) => indicator.name),
    ]);
  }

  private lineageStatus(
    outcome: OutcomeMappingOutcomeCard,
    program: OutcomeMappingLinkedRecord,
    initiatives: OutcomeMappingLinkedRecord[],
    valueItems: OutcomeMappingLinkedRecord[],
    metrics: string[],
  ): { label: string; tone: ValueLineageStatusTone } {
    if (
      !outcome.hasActiveContributors ||
      /^Program not linked$/i.test(program.name) ||
      !initiatives.length ||
      !valueItems.length ||
      !metrics.length
    ) {
      return { label: 'Missing value link', tone: 'missing' };
    }
    if (outcome.hasForecastWithoutObservedSignal || outcome.hasValidationNeeded) {
      return { label: 'Needs decision', tone: 'decision' };
    }
    if (outcome.hasEvidenceNeeded || outcome.hasStaleEvidence || this.reviewFlagCount(outcome)) {
      return { label: 'Watch', tone: 'watch' };
    }
    return { label: 'On track', tone: 'ready' };
  }

  private rowMissingLinks(row: ValueLineageRow) {
    const missing: string[] = [];
    if (/^Program not linked$/i.test(row.programName)) {
      missing.push('This value chain has no Program.');
    }
    if (!row.initiatives.length) {
      missing.push('This Program has no Initiative.');
    }
    if (!row.deliveredValueItems.length && !row.upcomingValueItems.length) {
      missing.push('This Initiative has no Value Item.');
    }
    if (!row.metrics.length) {
      missing.push('This Initiative has no KPI / Metric.');
    }
    return missing;
  }

  private shouldShowLineageGap(gap: OutcomeMappingGap) {
    return gap.gapType !== 'template_rules_missing_defaults';
  }

  private lineageGapMatchesSelection(gap: OutcomeMappingGap) {
    const selectedProgramId = this.selectedLineageProgramId();
    if (selectedProgramId === 'all') return true;
    const selectedProgram = this.lineageProgramOptions().find(
      (program) => program.id === selectedProgramId,
    );
    return (
      (gap.sourceContexts ?? []).some(
        (context) =>
          context.programId === selectedProgramId ||
          (selectedProgram?.name && context.programName === selectedProgram.name),
      ) ||
      Boolean(
        selectedProgram?.name && gap.affectedProgramNames?.includes(selectedProgram.name),
      )
    );
  }

  private lineageGapTitle(gap: OutcomeMappingGap) {
    if (gap.gapType === 'claims_without_evidence') return 'Value Item support needed';
    if (gap.gapType === 'claims_with_unknown_attribution') return 'Value story ownership unclear';
    if (gap.gapType === 'forecasted_claims_without_observed_signals')
      return 'KPI / Metric is forecast only';
    if (gap.gapType === 'stale_evidence') return 'Value link needs current review';
    if (gap.gapType === 'outcomes_with_no_active_contributors')
      return 'KPI / Metric has no roadmap link';
    if (gap.gapType === 'initiatives_without_contribution_claims')
      return 'Initiative value link missing';
    if (gap.gapType === 'value_items_without_outcome_links')
      return 'Value Item has no KPI / Metric';
    if (gap.gapType === 'leading_indicators_with_no_evidence')
      return 'KPI / Metric support not brief-ready';
    if (gap.gapType === 'at_risk_claims') return 'Value chain needs leadership attention';
    if (gap.gapType === 'weak_cross_level_alignment')
      return 'Value chain alignment needs review';
    return 'Value chain link missing';
  }

  private lineageGapMessage(gap: OutcomeMappingGap) {
    const context = (gap.sourceContexts ?? [])[0];
    const valueItem = context?.valueItemTitle || gap.affectedRecordSamples?.[0] || 'This Value Item';
    const initiative = context?.initiativeName || gap.affectedRecordSamples?.[0] || 'This Initiative';
    const metric = context?.outcomeName || gap.affectedOutcomeNames?.[0] || 'This KPI / Metric';

    if (gap.gapType === 'claims_without_evidence') {
      return `${valueItem} needs stronger support before leadership uses it.`;
    }
    if (gap.gapType === 'claims_with_unknown_attribution') {
      return `${valueItem} needs clearer value ownership before briefing.`;
    }
    if (gap.gapType === 'forecasted_claims_without_observed_signals') {
      return `${metric} is still forecast only.`;
    }
    if (gap.gapType === 'stale_evidence') {
      return `${valueItem} needs a current review before briefing.`;
    }
    if (gap.gapType === 'outcomes_with_no_active_contributors') {
      return `${metric} has no linked Program, Initiative, or Value Item.`;
    }
    if (gap.gapType === 'initiatives_without_contribution_claims') {
      return `${initiative} has no clear Value Item > KPI / Metric line.`;
    }
    if (gap.gapType === 'value_items_without_outcome_links') {
      return `${valueItem} has no KPI / Metric.`;
    }
    if (gap.gapType === 'leading_indicators_with_no_evidence') {
      return `${metric} needs support before it can be used in a briefing.`;
    }
    if (gap.gapType === 'at_risk_claims') {
      return `${valueItem} needs attention before leadership uses it.`;
    }
    if (gap.gapType === 'weak_cross_level_alignment') {
      return 'This Program > Initiative > Value Item chain needs clearer alignment.';
    }
    return 'This value chain is missing a required link.';
  }

  private lineageGapContext(gap: OutcomeMappingGap) {
    const context = (gap.sourceContexts ?? [])[0];
    const parts = [
      context?.programName || gap.affectedProgramNames?.[0],
      context?.initiativeName,
      context?.valueItemTitle || gap.affectedRecordSamples?.[0],
      context?.outcomeName || gap.affectedOutcomeNames?.[0],
    ].filter(Boolean) as string[];
    return parts.length ? this.joinReadable(parts.slice(0, 3)) : 'Portfolio value chain';
  }

  private uniqueLinkedRecords(records: Array<OutcomeMappingLinkedRecord | undefined>) {
    const map = new Map<string, OutcomeMappingLinkedRecord>();
    for (const record of records) {
      if (!record?.name) continue;
      const id = this.recordId('record', record);
      if (!map.has(id)) {
        map.set(id, record);
      }
    }
    return [...map.values()];
  }

  private recordId(prefix: string, record: OutcomeMappingLinkedRecord) {
    return record.id || `${prefix}-${this.slug(record.name)}`;
  }

  private slug(value: string) {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  protected label(value?: string) {
    return String(value ?? '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(/[_\s-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private loadRepairActions() {
    this.api.repairActions({ includeResolved: 'true' }).subscribe({
      next: (actions) => {
        this.persistedRepairActions.set(this.sortPersistedRepairActions(actions));
        this.repairReviewDrafts.set(this.repairDraftsForActions(actions));
      },
      error: () => this.persistedRepairActions.set([]),
    });
  }

  private persistRepairActionUpdate(action: RepairAction, input: UpdateRepairActionRequest) {
    this.setRepairActionSaving(action.id, true);
    this.api.updateRepairAction(action.id, input).subscribe({
      next: (updated) => this.mergePersistedRepairAction(updated),
      error: () => this.handleRepairActionError(action.id),
    });
  }

  private mergePersistedRepairAction(
    updated: RepairAction,
    options: { clearReviewNote?: boolean } = {},
  ) {
    this.persistedRepairActions.update((actions) => {
      const hasAction = actions.some((action) => action.id === updated.id);
      const nextActions = hasAction
        ? actions.map((action) => (action.id === updated.id ? updated : action))
        : [updated, ...actions];
      return this.sortPersistedRepairActions(nextActions);
    });
    this.repairReviewDrafts.update((drafts) => ({
      ...drafts,
      [updated.id]: {
        ...this.defaultRepairReviewDraft(updated),
        reviewNote: options.clearReviewNote ? '' : (drafts[updated.id]?.reviewNote ?? ''),
      },
    }));
    this.setRepairActionSaving(updated.id, false);
    this.clearRepairActionError(updated.id);
  }

  private handleRepairActionError(actionId: string) {
    this.setRepairActionSaving(actionId, false);
    this.repairActionErrors.update((errors) => ({
      ...errors,
      [actionId]: 'The governance record could not be updated. Please try again.',
    }));
  }

  private clearRepairActionError(actionId: string) {
    this.repairActionErrors.update((errors) => {
      const { [actionId]: _removed, ...nextErrors } = errors;
      return nextErrors;
    });
  }

  private setRepairActionSaving(actionId: string, saving: boolean) {
    this.repairActionSavingIds.update((ids) => {
      const next = new Set(ids);
      if (saving) {
        next.add(actionId);
      } else {
        next.delete(actionId);
      }
      return next;
    });
  }

  private repairDraftsForActions(actions: RepairAction[]) {
    return Object.fromEntries(
      actions.map((action) => [action.id, this.defaultRepairReviewDraft(action)]),
    );
  }

  private defaultRepairReviewDraft(action: RepairAction): RepairReviewDraft {
    return {
      ownerName: action.ownerName ?? '',
      dueDate: action.dueDate ?? '',
      reviewNote: '',
    };
  }

  private joinReadable(values: string[]) {
    if (values.length <= 1) return values[0] ?? 'No immediate readiness issue';
    if (values.length === 2) return `${values[0]} and ${values[1]}`;
    return `${values.slice(0, -1).join(', ')}, and ${values[values.length - 1]}`;
  }

  private issueMatchesSelectedProgram(issue: BriefingReadinessIssue) {
    const selectedProgramId = this.selectedLineageProgramId();
    if (selectedProgramId === 'all') return true;
    const selectedProgram = this.lineageProgramOptions().find(
      (program) => program.id === selectedProgramId,
    );
    return (
      issue.programId === selectedProgramId ||
      Boolean(issue.programName && issue.programName === selectedProgram?.name) ||
      Boolean(
        selectedProgram?.name &&
          issue.sourceContexts?.some(
            (context) =>
              context.programId === selectedProgramId ||
              context.programName === selectedProgram.name,
          ),
      )
    );
  }

  private issueMatchesRouteContext(issue: BriefingReadinessIssue) {
    if (!this.issueMatchesSelectedProgram(issue)) return false;
    const context = this.routeContext();
    const programIds = new Set(context.programIds);
    const initiativeIds = new Set(context.initiativeIds);
    const valueItemIds = new Set(context.valueItemIds);
    if (programIds.size && !this.issueMatchesProgramIds(issue, programIds)) return false;
    if (initiativeIds.size && !this.issueMatchesInitiativeIds(issue, initiativeIds)) {
      return false;
    }
    if (valueItemIds.size && !this.issueMatchesValueItemIds(issue, valueItemIds)) return false;
    return true;
  }

  private issueMatchesProgramIds(issue: BriefingReadinessIssue, programIds: Set<string>) {
    return Boolean(
      (issue.programId && programIds.has(issue.programId)) ||
        issue.sourceContexts?.some(
          (context) => context.programId && programIds.has(context.programId),
        ),
    );
  }

  private issueMatchesInitiativeIds(issue: BriefingReadinessIssue, initiativeIds: Set<string>) {
    return Boolean(
      (issue.initiativeId && initiativeIds.has(issue.initiativeId)) ||
        issue.sourceContexts?.some(
          (context) => context.initiativeId && initiativeIds.has(context.initiativeId),
        ),
    );
  }

  private issueMatchesValueItemIds(issue: BriefingReadinessIssue, valueItemIds: Set<string>) {
    return Boolean(
      (issue.valueItemId && valueItemIds.has(issue.valueItemId)) ||
        issue.sourceContexts?.some(
          (context) => context.valueItemId && valueItemIds.has(context.valueItemId),
        ),
    );
  }

  private valueItemHasMetric(item: IncrementalValueItem) {
    return Boolean(
      item.kpiIds?.length ||
        item.linkedKPIs?.length ||
        item.contributionClaims?.some((claim) => claim.outcomeMetricId),
    );
  }

  private valueItemContext(
    item: IncrementalValueItem,
    initiative?: Initiative,
    program?: ProgramWithRollup,
  ) {
    return this.joinReadable([program?.name, initiative?.title, item.title].filter(Boolean) as string[]);
  }

  private issueHierarchy(
    values: Array<string | undefined | null>,
    fallback: string,
  ) {
    const parts = values.filter(Boolean) as string[];
    return parts.length ? `${fallback}: ${parts.join(' > ')}` : fallback;
  }

  private repairActionSourceContexts(
    action: RepairAction,
    program?: ProgramWithRollup,
    initiative?: Initiative,
  ): OutcomeMappingSourceContext[] {
    if (!action.programId && !action.initiativeId && !action.valueItemId) return [];
    const contextType: OutcomeMappingSourceContext['contextType'] = action.valueItemId
      ? 'value_item'
      : action.initiativeId
        ? 'initiative'
        : 'program';
    return [
      {
        contextId: action.valueItemId || action.initiativeId || action.programId || action.id,
        contextType,
        label: this.businessReadableIssueCopy(action.title),
        sourcePath: action.programId ? 'program_detail' : action.initiativeId ? 'initiative_catalog' : 'timeline',
        programId: action.programId ?? program?.id ?? initiative?.programId,
        programName: program?.name,
        initiativeId: action.initiativeId,
        initiativeName: initiative?.title,
        valueItemId: action.valueItemId,
        valueItemTitle: action.valueItemId ? action.title : undefined,
        contributionClaimId: action.contributionClaimId,
        evidenceSignalId: action.evidenceSignalId,
      },
    ];
  }

  private businessReadableIssueCopy(value?: string | null) {
    return (value || 'Confirm the next action before the executive review.')
      .replace(/\bsource evidence\b/gi, 'source support')
      .replace(/\bcontribution claim(s)?\b/gi, 'value link$1')
      .replace(/\bclaim(s)?\b/gi, 'value link$1')
      .replace(/\bevidence signal(s)?\b/gi, 'source support$1')
      .replace(/\bevidence\b/gi, 'source support')
      .replace(/\brepair action(s)?\b/gi, 'support record$1')
      .replace(/\brepair queue(s)?\b/gi, 'support list$1')
      .replace(/\bmapping rule(s)?\b/gi, 'value-language rule$1')
      .replace(/\bcoverage matrix\b/gi, 'coverage detail')
      .replace(/\bunsupported story\b/gi, 'missing value link')
      .replace(/\bforecast needs review\b/gi, 'forecast needs confirmation')
      .replace(/\bgovernance\b/gi, 'briefing readiness');
  }

  private hasClearBusinessText(value?: string | null) {
    return Boolean(value && normalizeSearchText(value).length >= 8);
  }

  private hasUsableDate(value?: string | null) {
    if (!value) return false;
    return !Number.isNaN(new Date(value).getTime());
  }

  private isRecentValueItem(item: IncrementalValueItem) {
    if (!this.hasUsableDate(item.startDate)) return false;
    const valueDate = new Date(item.startDate);
    const now = new Date();
    const lookbackMs = 180 * 24 * 60 * 60 * 1000;
    return valueDate.getTime() <= now.getTime() && now.getTime() - valueDate.getTime() <= lookbackMs;
  }

  private activeOutcomeStories(model: OutcomeMappingResponse) {
    return model.outcomes.filter((outcome) => outcome.hasActiveContributors);
  }

  private matchesGovernanceSearch(document: LocalSearchDocument) {
    const query = this.templateRuleSearch().trim();
    return !query || scoreSearchDocument(query, document) > 0;
  }

  private outcomeStoryDocument(outcome: OutcomeMappingOutcomeCard): LocalSearchDocument {
    return {
      title: this.benefitStoryTitle(outcome),
      fields: [
        { role: 'metadata', value: outcome.outcomeName },
        { role: 'metadata', value: outcome.operatingDomain },
        { role: 'metadata', value: outcome.businessCapability },
        { role: 'metadata', value: outcome.systemOfRecord },
        { role: 'metadata', value: outcome.owner },
        { role: 'metadata', value: outcome.primaryReviewReadiness },
        { role: 'metadata', value: this.readinessStateLabel(outcome) },
        { role: 'metadata', value: this.benefitAssurance(outcome) },
        { role: 'metadata', value: outcome.reviewWarnings },
        { role: 'metadata', value: outcome.leadingIndicators },
        { role: 'metadata', value: outcome.evidenceMix },
        { role: 'metadata', value: outcome.attributionStrengthMix },
        { role: 'metadata', value: outcome.realizationStatusMix },
        { role: 'metadata', value: outcome.allLinkedPrograms },
        { role: 'metadata', value: outcome.allLinkedInitiatives },
        { role: 'metadata', value: outcome.allLinkedValueItems },
        { role: 'metadata', value: outcome.contributionClaims },
        { role: 'metadata', value: outcome.strongestEvidenceSignals },
        { role: 'body', value: this.auditInvestment(outcome) },
        { role: 'body', value: this.auditExpectedBenefit(outcome) },
        { role: 'body', value: this.auditEvidenceBasis(outcome) },
        { role: 'body', value: this.auditAttributionCaveat(outcome) },
        { role: 'body', value: this.auditNextReadinessStep(outcome) },
        { role: 'body', value: outcome.executiveSummary },
        { role: 'body', value: outcome.executiveInterpretation },
        { role: 'body', value: this.governanceManufacturingText(outcome) },
      ],
    };
  }

  private gapDocument(gap: OutcomeMappingGap): LocalSearchDocument {
    return {
      title: gap.title,
      fields: [
        { role: 'metadata', value: gap.gapType },
        { role: 'metadata', value: gap.severity },
        { role: 'metadata', value: gap.affectedProgramNames },
        { role: 'metadata', value: gap.affectedOutcomeNames },
        { role: 'metadata', value: gap.affectedRecordSamples },
        { role: 'metadata', value: gap.sourceContexts },
        { role: 'metadata', value: gap.actionLabel },
        { role: 'body', value: this.gapCopy(gap) },
        { role: 'body', value: gap.recommendedAction },
        {
          role: 'body',
          value: 'evidence gap readiness gap governance audit benefit story source quality',
        },
      ],
    };
  }

  private repairActionDocument(action: GovernanceRepairAction): LocalSearchDocument {
    return {
      title: action.benefitStory,
      fields: [
        { role: 'metadata', value: action.typeLabel },
        { role: 'metadata', value: action.severity },
        { role: 'metadata', value: action.outcomeLabel },
        { role: 'metadata', value: action.programName },
        { role: 'metadata', value: action.valueItemTitle },
        { role: 'metadata', value: action.sourceContexts },
        { role: 'body', value: action.issue },
        { role: 'body', value: 'generated guidance unresolved readiness gap evidence governance' },
      ],
    };
  }

  private valueStoryCardDocument(card: ValueStoryCard): LocalSearchDocument {
    return {
      title: card.storyTitle,
      fields: [
        { role: 'metadata', value: card.readinessLabel },
        { role: 'metadata', value: card.lane },
        { role: 'metadata', value: card.operatingContext },
        { role: 'metadata', value: card.confidencePosture },
        { role: 'metadata', value: card.programNames },
        { role: 'metadata', value: card.assurance },
        { role: 'body', value: card.executiveStory },
        { role: 'body', value: card.topBlocker },
        { role: 'body', value: card.nextBestAction },
        { role: 'body', value: card.attributionCaveat },
        { role: 'body', value: card.outcome },
        { role: 'body', value: card.linkedEvidence },
        { role: 'body', value: card.linkedGaps },
        { role: 'body', value: card.linkedRepairActions },
        { role: 'body', value: this.governanceManufacturingText(card) },
      ],
    };
  }

  private persistedRepairActionDocument(action: RepairAction): LocalSearchDocument {
    return {
      title: action.title,
      fields: [
        { role: 'metadata', value: action.scopeType },
        { role: 'metadata', value: action.issueType },
        { role: 'metadata', value: action.status },
        { role: 'metadata', value: action.priority },
        { role: 'metadata', value: action.ownerName },
        { role: 'metadata', value: action.dueDate },
        { role: 'metadata', value: action.businessContext },
        { role: 'metadata', value: action.auditEvents },
        {
          role: 'metadata',
          value: [
            action.programId,
            action.initiativeId,
            action.valueItemId,
            action.evidenceSignalId,
          ],
        },
        { role: 'body', value: action.description },
        { role: 'body', value: action.recommendedNextStep },
        {
          role: 'body',
          value:
            'saved governance record readiness owner reviewer evidence gap mapping rule source system',
        },
      ],
    };
  }

  private evidenceEntryDocument(
    entry: OutcomeMappingResponse['evidenceLedger']['entries'][number],
  ): LocalSearchDocument {
    return {
      title: entry.signalName,
      fields: [
        { role: 'metadata', value: entry.outcomeName },
        { role: 'metadata', value: entry.leadingIndicatorName },
        { role: 'metadata', value: entry.programName },
        { role: 'metadata', value: entry.initiativeName },
        { role: 'metadata', value: entry.valueItemTitle },
        { role: 'metadata', value: entry.evidenceTypeLabel },
        { role: 'metadata', value: entry.displayValue },
        { role: 'metadata', value: entry.sourceLabel },
        { role: 'metadata', value: entry.sourceSystem },
        { role: 'metadata', value: entry.freshness },
        { role: 'metadata', value: entry.operationalUnit },
        { role: 'metadata', value: entry.plant },
        { role: 'metadata', value: entry.productionLine },
        { role: 'metadata', value: entry.manufacturingCell },
        { role: 'metadata', value: entry.supplierName },
        { role: 'metadata', value: entry.productFamily },
        { role: 'metadata', value: entry.customerSegment },
        { role: 'metadata', value: entry.reviewOwner },
        { role: 'body', value: entry.nextProofStep },
        { role: 'metadata', value: entry.confidence },
        { role: 'metadata', value: entry.evidenceStrength },
        { role: 'metadata', value: entry.attributionStrengthLabel },
        { role: 'metadata', value: entry.realizationStatusLabel },
        { role: 'metadata', value: entry.briefingReadiness },
        { role: 'body', value: entry.signalSummary },
        { role: 'body', value: entry.executiveUse },
      ],
    };
  }

  private coverageRowDocument(
    row: OutcomeMappingResponse['coverageMatrix']['rows'][number],
  ): LocalSearchDocument {
    return {
      title: row.programName,
      fields: [
        { role: 'metadata', value: row.programObjective },
        { role: 'metadata', value: row.programThesis },
        { role: 'metadata', value: row.operatingDomain },
        { role: 'metadata', value: row.coverageHealth },
        {
          role: 'metadata',
          value: row.outcomeCoverage.map((cell) => this.coverageStatusLabel(cell)),
        },
        { role: 'body', value: row.outcomeCoverage },
        { role: 'body', value: this.governanceManufacturingText(row) },
      ],
    };
  }

  private coverageCellDocument(cell: OutcomeMappingCoverageCell): LocalSearchDocument {
    return {
      title: cell.outcomeName,
      fields: [
        { role: 'metadata', value: cell.status },
        { role: 'metadata', value: cell.gapReason },
        { role: 'metadata', value: cell.gapReasonLabel },
        { role: 'metadata', value: this.coverageStatusLabel(cell) },
        { role: 'metadata', value: cell.latestEvidenceLabel },
        { role: 'metadata', value: cell.latestEvidenceDisplayValue },
        { role: 'metadata', value: cell.strongestEvidenceLabel },
        { role: 'metadata', value: cell.strongestEvidence },
        { role: 'metadata', value: cell.dominantAttribution },
        { role: 'metadata', value: cell.dominantRealizationStatus },
        { role: 'metadata', value: cell.linkedProgramIds },
        { role: 'metadata', value: cell.linkedInitiativeIds },
        { role: 'metadata', value: cell.linkedValueItemIds },
        { role: 'body', value: cell.interpretation },
      ],
    };
  }

  private governanceManufacturingText(value: unknown) {
    const text = normalizeSearchText(value);
    const aliases: string[] = [];
    if (/\b(material|supplier|shortage|inventory|procurement|asn)\b/.test(text)) {
      aliases.push(
        'manufacturing material readiness supply chain ERP MRP procurement supplier portal shortage review',
      );
    }
    if (/\b(mrb|bfe)\b/.test(text)) {
      aliases.push(
        'MRB BFE material review board buyer furnished equipment quality disposition working capital',
      );
    }
    if (/\b(final assembly|assembly|aircraft delivery|delivery)\b/.test(text)) {
      aliases.push('manufacturing final assembly line aircraft delivery release readiness');
    }
    if (/\b(production|completion|wip|line|schedule|closeout|release)\b/.test(text)) {
      aliases.push('MES operations BI work release production control completion dashboard');
    }
    if (/\b(quality|inspection|fpy|nonconformance|rework|scrap)\b/.test(text)) {
      aliases.push('QMS MRB quality inspection nonconformance first pass yield FPY');
    }
    if (/\b(aog|mro|service|field|customer|repair)\b/.test(text)) {
      aliases.push('MRO CRM field service product support AOG response');
    }
    if (/\b(machine|asset|tool|oee|downtime|maintenance|iot)\b/.test(text)) {
      aliases.push('IoT platform maintenance CMMS machine telemetry OEE downtime');
    }
    return aliases.join(' ');
  }

  private filteredTemplateRules(model: OutcomeMappingResponse) {
    const domain = this.templateRuleDomainFilter();
    const outcome = this.templateRuleOutcomeFilter();
    const evidence = this.templateRuleEvidenceFilter();
    const rules = model.templateRules.filter(
      (rule) =>
        (!domain || rule.operatingDomain === domain) &&
        (!outcome ||
          rule.primaryOutcomeName === outcome ||
          rule.likelyOutcomeNames.includes(outcome)) &&
        (!evidence || rule.defaultEvidenceTypes.includes(evidence)),
    );
    const query = this.templateRuleSearch().trim();
    if (!query) {
      return rules;
    }
    return rankSearchDocuments(query, rules, (rule) => this.templateRuleDocument(rule)).map(
      (result) => result.item,
    );
  }

  private templateRuleDocument(rule: OutcomeMappingTemplateRule): LocalSearchDocument {
    return {
      title: rule.templateName,
      fields: [
        { value: rule.valueCategory, role: 'metadata' },
        { value: rule.templateFamily, role: 'metadata' },
        { value: rule.operatingDomain, role: 'metadata' },
        { value: rule.primaryOutcomeName, role: 'metadata' },
        { value: rule.likelyOutcomeNames, role: 'metadata' },
        { value: rule.primaryLeadingIndicatorNames, role: 'metadata' },
        { value: rule.likelyLeadingIndicatorNames, role: 'metadata' },
        { value: rule.defaultEvidenceTypes, role: 'metadata' },
        { value: rule.suggestedSourceSystems, role: 'metadata' },
        { value: rule.confidence, role: 'metadata' },
        { value: rule.ruleHealth, role: 'metadata' },
        { value: rule.reviewCadence, role: 'metadata' },
        { value: rule.defaultContributionType, role: 'metadata' },
        { value: rule.defaultAttributionStrength, role: 'metadata' },
        { value: rule.unitOptions, role: 'metadata' },
        { value: this.governanceManufacturingText(rule), role: 'metadata' },
        { value: rule.usedWhen, role: 'body' },
        { value: rule.domainDescription, role: 'body' },
        { value: rule.ruleExplanation, role: 'body' },
        { value: rule.proofExamples, role: 'body' },
        { value: rule.explanation, role: 'body' },
        { value: rule.suggestionPreview, role: 'body' },
        { value: rule.suggestionPreview.suggestedLeadershipWording, role: 'body' },
        { value: rule.leadershipInterpretationTemplate, role: 'body' },
      ],
    };
  }

  private tabLabel(tab: OutcomeMappingTab) {
    return this.tabs.find((candidate) => candidate.id === tab)?.label ?? 'Briefing Readiness';
  }

  private scrollToSection(sectionId: string) {
    setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ block: 'start' }));
  }

  private persistedActionSourceQuery(action: RepairAction) {
    return {
      preset: action.valueItemId || action.programId ? 'value_focus' : undefined,
      programIds: action.programId,
      initiativeId: action.initiativeId,
      valueItemId: action.valueItemId,
      evidenceSignalId: action.evidenceSignalId,
    };
  }

  private sourceTargets(
    contexts: readonly OutcomeMappingSourceContext[],
  ): GovernanceSourceTarget[] {
    const targets = contexts
      .map((context) => this.sourceTarget(context))
      .filter(Boolean) as GovernanceSourceTarget[];
    return [...new Map(targets.map((target) => [this.sourceTargetKey(target), target])).values()];
  }

  private sourceTarget(context: OutcomeMappingSourceContext): GovernanceSourceTarget | undefined {
    if (context.sourcePath === 'evidence_register' && context.evidenceSignalId) {
      return {
        label: 'Review evidence',
        contextLabel: context.label,
        targetTab: 'evidence',
        targetId: `evidence-${context.evidenceSignalId}`,
      };
    }
    if (context.sourcePath === 'mapping_rules' && context.templateRuleId) {
      return {
        label: 'Review value-story rule',
        contextLabel: context.label,
        targetTab: 'rules',
        targetId: `rule-${context.templateRuleId}`,
      };
    }
    if (context.sourcePath === 'benefit_story_audit' && context.outcomeId) {
      return {
        label: 'View benefit story',
        contextLabel: context.label,
        targetTab: 'map',
        targetId: `outcome-${context.outcomeId}`,
      };
    }
    if (context.programId) {
      return {
        label: context.valueItemId ? 'Open proof point' : 'View source context',
        contextLabel: context.label,
        route: ['/programs', context.programId],
        queryParams: this.sourceContextQuery(context),
        fragment: 'program-value-proof',
      };
    }
    if (context.initiativeId) {
      return {
        label: 'Open initiative context',
        contextLabel: context.label,
        route: ['/initiatives'],
        queryParams: this.sourceContextQuery(context),
      };
    }
    if (context.valueItemId) {
      return {
        label: 'Open proof point',
        contextLabel: context.label,
        route: ['/timeline'],
        queryParams: this.sourceContextQuery(context),
      };
    }
    return undefined;
  }

  private sourceContextQuery(context: OutcomeMappingSourceContext) {
    return {
      preset: context.valueItemId || context.programId ? 'value_focus' : undefined,
      programIds: context.programId,
      initiativeIds: context.initiativeId,
      valueItemIds: context.valueItemId,
      contributionClaimId: context.contributionClaimId,
      evidenceSignalIds: context.evidenceSignalId,
      outcomeId: context.outcomeId,
      governanceSource: 'outcome-mapping',
    };
  }

  private sourceTargetKey(target: GovernanceSourceTarget) {
    return [
      target.label,
      target.route?.join('/'),
      JSON.stringify(target.queryParams ?? {}),
      target.fragment,
      target.targetTab,
      target.targetId,
    ].join('|');
  }

  private governanceEventNote(note?: string) {
    return note
      ?.replace(/assigned owner/gi, 'readiness owner')
      ?.replace(/governance repair action/gi, 'saved support record')
      .replace(/governance repair record/gi, 'saved support record')
      .replace(/repair action/gi, 'support record')
      .replace(/governance record/gi, 'support record');
  }

  private topMixLabel(mix: Array<{ label: string; count: number }>) {
    return [...mix].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))[0]?.label;
  }

  private actionTypeForGap(type: OutcomeMappingGap['gapType']) {
    if (type === 'claims_without_evidence') return 'Add source proof to support this value story';
    if (type === 'claims_with_unknown_attribution') return 'Clarify attribution';
    if (type === 'forecasted_claims_without_observed_signals') return 'Validate forecast';
    if (type === 'stale_evidence') return 'Refresh evidence';
    if (type === 'outcomes_with_no_active_contributors') return 'Connect roadmap contribution';
    if (type === 'initiatives_without_contribution_claims') return 'Connect value story support';
    if (type === 'value_items_without_outcome_links') return 'Link proof point to outcome';
    if (type === 'leading_indicators_with_no_evidence') return 'Add indicator evidence';
    if (type === 'template_rules_missing_defaults') return 'Complete value-story rule defaults';
    if (type === 'weak_cross_level_alignment') return 'Strengthen alignment';
    return 'Review value linkage';
  }

  private assuranceRank(outcome: OutcomeMappingOutcomeCard) {
    const assurance = this.benefitAssurance(outcome);
    if (assurance === 'Executive Ready') return 0;
    if (assurance === 'Operationally Credible') return 1;
    if (assurance === 'Stale / Needs Review') return 2;
    if (assurance === 'Forecast Only') return 3;
    return 4;
  }

  private severityRank(severity: OutcomeMappingGap['severity']) {
    if (severity === 'high') return 0;
    if (severity === 'medium') return 1;
    return 2;
  }

  private sortPersistedRepairActions(actions: RepairAction[]) {
    return [...actions].sort(
      (a, b) =>
        this.persistedPriorityRank(a.priority) - this.persistedPriorityRank(b.priority) ||
        this.persistedStatusRank(a.status) - this.persistedStatusRank(b.status) ||
        a.title.localeCompare(b.title),
    );
  }

  private persistedPriorityRank(priority: RepairAction['priority']) {
    if (priority === 'executive_attention' || priority === 'high') return 0;
    if (priority === 'medium') return 1;
    return 2;
  }

  private persistedStatusRank(status: RepairAction['status']) {
    if (status === 'reopened') return 0;
    if (status === 'assigned' || status === 'in_review') return 1;
    if (status === 'open') return 2;
    return 3;
  }

  private shortDate(value: string) {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const date = dateOnly
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      : new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  private uniqueSorted(values: Array<string | undefined>) {
    return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
      a.localeCompare(b),
    );
  }
}

function queryIdList(value: string | null) {
  return Array.from(
    new Set(
      (value ?? '')
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  );
}
