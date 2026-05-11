import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  formatNeedleMoverScore,
  getBriefingReadiness,
  interpolateNeedleMoverColor,
  outcomeMetricById,
  suggestOutcomeContributionFromValueItem,
  type BusinessArea,
  type CreateInitiativeRequest,
  type CreateProgramRequest,
  type IncrementalValueItem,
  type Initiative,
  type InitiativeStatus,
  type InitiativeType,
  type Kpi,
  type OutcomeContributionSuggestionInput,
  type Program,
  type ProgramStatus,
  type RepairAction,
  type SavedCadenceView,
  type ValueCategory,
  type ValueSubType,
  type ValueTemplate,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { briefingEmptyState } from '../core/briefing-empty-states';
import { deriveAircraftReleaseReadiness } from '../core/aircraft-release-readiness';
import { copyTextToClipboard } from '../core/meeting-actions';
import { buildRoadmapNarrativeBrief } from '../core/roadmap-narrative-brief';
import {
  buildExecutiveBriefingQueue,
  type ExecutiveBriefingQueueSource,
} from '../core/executive-briefing-queue';
import { buildExecutiveInitiativeRollup } from '../core/executive-value-rollups';
import { buildExecutiveInitiativeCard } from '../core/executive-briefing-view-model';
import { financeConfidenceForInitiative } from '../core/finance-confidence';
import {
  explainContributionClaimReadiness,
  explainReadiness,
  type ReadinessExplanation,
} from '../core/readiness-explanation';
import { deriveManufacturingEngineeringReadiness } from '../core/manufacturing-engineering-readiness';
import { deriveQualityReworkReadiness } from '../core/quality-rework-readiness';
import { deriveSupplyChainMaterialReadiness } from '../core/supply-chain-material-readiness';
import {
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  type HighlightSegment,
} from '../core/search/local-search';
import { ValueEntryDrawerComponent } from '../timeline/value-entry-drawer.component';
import { ExecutiveBriefComponent } from '../shared/components/ui/executive-brief.component';
import { ExecutiveReviewPresetSelectorComponent } from '../shared/components/ui/executive-review-preset-selector.component';
import { ReadinessExplanationComponent } from '../shared/components/ui/readiness-explanation.component';
import {
  MANUFACTURING_DOMAIN_DEFINITIONS,
  type CatalogChip,
  type ImpactBandKey,
  type InitiativeCatalogBaseView,
  type InitiativeCatalogView,
  type InitiativeDetailView,
  type InitiativeFormErrors,
  type InitiativeGroup,
  type InitiativeGroupDraft,
  type InitiativeGroupMode,
  type InitiativeGroupShell,
  type InitiativeWorkbenchTab,
  type InitiativeSort,
  type ManufacturingDomainFilter,
  type PortfolioRollupCard,
  type ProgramFormErrors,
  type ProgramTile,
  type ReadinessFilter,
  type TimingFilter,
  type ValueCountFilter,
  type ViewDensity,
  type ValueItemDisplay,
} from './initiative-catalog.models';
import {
  areaGroupSubline,
  attentionReasonsFor,
  attentionSortScore,
  averageScore,
  buildInitiativeSearchDocument,
  buildValueItemDisplay,
  businessConsequenceFor,
  businessOutcomeSummaryFor,
  businessValueHeadlineFor,
  endDateSortValue,
  executiveOutcomeSentenceFor,
  executiveStatusForInitiative,
  evidenceNeededFor,
  evidenceReadinessSummary,
  hasValueEvidence,
  impactBandFor,
  impactBandLabel,
  impactBandOrder,
  initiativeStatusLabel,
  initiativeTypeLabel,
  isDueThisQuarter,
  kpiChipsForItems,
  leadingIndicatorChipsForItems,
  manufacturingDomainsFor,
  nextBestActionLabelFor,
  nextProofStepFor,
  outcomeChipsForItems,
  primaryMetricLabelFor,
  quarterKeysFor,
  quarterLabelFromKey,
  quarterRange,
  qualityReworkCardBodyFor,
  qualityReworkEvidenceLineFor,
  qualityReworkSignalChipLabelsFor,
  quarterlyReviewCueFor,
  readinessForInitiative,
  readinessOrder,
  recentValueItemsFor,
  relatedInitiativesFor,
  reviewOwnerLabelFor,
  scoreBarFor,
  sourceSystemSummaryFor,
  sponsorAttentionLabelFor,
  sponsorAttentionNeededFor,
  statusOrder,
  supportedOutcomeLabelFor,
  timingForInitiative,
  uniqueChips,
  upcomingValueItemsFor,
  valueItemTimingCountsFor,
  valueCoverageFor,
  valueGapActionLabelFor,
  valueGapCopyFor,
  valueGapHeadlineFor,
  valuePlanSummary,
  valueTypeChipsForItems,
  withGroupMetrics,
} from './initiative-catalog-view-model';
import { governanceContextForInitiative } from './initiative-governance-records';
import {
  parseInitiativeCatalogRouteState,
  routeParamsKey,
  serializeInitiativeCatalogRouteState,
} from './initiative-catalog-route-state';

type ContributorFilterKey =
  | 'noValueItems'
  | 'evidenceGaps'
  | 'actualValue'
  | 'highImpactLowReadiness';

type ContributorFilterSummaryCard = {
  key: ContributorFilterKey;
  label: string;
  value: string;
  help: string;
  active: boolean;
  attention?: boolean;
  positive?: boolean;
};

type CatalogLensProofCheck = {
  total: number;
  missingMetricCount: number;
  validationCount: number;
  leadStatement: string;
  metricGuidance: string;
  proofPosture: string;
  topics: string[];
};

const FORECAST_REALIZATION_STATUSES = new Set([
  'hypothesized',
  'planned',
  'forecasted',
  'in_progress',
]);
const ACTUAL_REALIZATION_STATUSES = new Set(['partially_realized', 'realized', 'validated']);
const QUALITY_SOURCE_CONTEXT_QUERIES = [
  'qms',
  'quality inspection',
  'mrb system',
  'inspection record',
  'nonconformance record',
] as const;
const QUALITY_REWORK_CONTEXT_QUERIES = [
  'quality / rework',
  'quality rework',
  'quality risk',
  'rework',
  'rework risk',
  'inspection closure',
  'inspection readiness',
  'inspection hold',
  'ncr',
  'nonconformance',
  'mrb',
  'mrb disposition',
  'quality disposition',
  'quality gate',
  'first-pass yield',
  'first pass yield',
  'fpy',
  'scrap',
] as const;

function matchingSearchContextQueries(normalizedQuery: string, queries: readonly string[]) {
  return queries
    .map((query) => normalizeSearchText(query))
    .filter(
      (query) =>
        normalizedQuery === query ||
        normalizedQuery.startsWith(`${query} `) ||
        normalizedQuery.endsWith(` ${query}`) ||
        normalizedQuery.includes(` ${query} `),
    );
}

function readinessOrderForClaim(readiness: string) {
  const order: Record<string, number> = {
    at_risk: 0,
    needs_evidence: 1,
    needs_validation: 2,
    needs_revision: 3,
    not_ready: 4,
    ready: 5,
  };
  return order[readiness] ?? 6;
}

@Component({
  selector: 'ivt-initiatives',
  imports: [
    FormsModule,
    RouterLink,
    ValueEntryDrawerComponent,
    ExecutiveBriefComponent,
    ExecutiveReviewPresetSelectorComponent,
    ReadinessExplanationComponent,
  ],
  templateUrl: './initiatives.component.html',
  styleUrls: [
    './initiatives.component.css',
    './initiatives-command-strip.component.css',
    './initiatives-toolbar.component.css',
    './initiatives-briefing-queue.component.css',
    './initiatives-finance-confidence.component.css',
    './initiatives-groups.component.css',
    './initiatives-cards.component.css',
    './initiatives-workbench.component.css',
    './initiatives-brief.component.css',
    './initiatives-drawers.component.css',
    './initiatives-empty-states.component.css',
    './initiatives-responsive.component.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InitiativesComponent {
  private readonly document = inject(DOCUMENT);
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private lastCatalogRouteKey = '';

  protected readonly formatNeedleMoverScore = formatNeedleMoverScore;
  protected readonly statusLabel = initiativeStatusLabel;
  protected readonly typeLabel = initiativeTypeLabel;
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly programs = signal<ProgramTile[]>([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly subTypes = signal<ValueSubType[]>([]);
  protected readonly templates = signal<ValueTemplate[]>([]);
  protected readonly kpis = signal<Kpi[]>([]);
  protected readonly repairActions = signal<RepairAction[]>([]);
  protected readonly savedViews = signal<SavedCadenceView[]>([]);
  protected readonly loading = signal(true);
  protected readonly advancedFiltersOpen = signal(false);
  protected readonly detailInitiativeId = signal<string | null>(null);
  protected readonly initiativeEditorOpen = signal(false);
  protected readonly initiativeEditorMode = signal<'create' | 'edit'>('create');
  protected readonly initiativeBeingEditedId = signal<string | null>(null);
  protected readonly initiativeSaving = signal(false);
  protected readonly initiativeErrors = signal<InitiativeFormErrors>({});
  protected readonly initiativeSaveError = signal('');
  protected readonly createdInitiativePrompt = signal<Initiative | null>(null);
  protected readonly programEditorOpen = signal(false);
  protected readonly programSaving = signal(false);
  protected readonly programErrors = signal<ProgramFormErrors>({});
  protected readonly programSaveError = signal('');
  protected readonly valueDrawerOpen = signal(false);
  protected readonly selectedValueInitiativeId = signal<string | null>(null);
  protected readonly selectedValueDate = signal<string | null>(null);
  protected readonly selectedValueItemId = signal<string | null>(null);
  protected readonly copyNotice = signal<string | null>(null);
  protected readonly selectedValueLaunchSource = signal<'tile' | 'workbench' | 'gap' | 'edit'>(
    'tile',
  );

  protected readonly initiativeStatusOptions: InitiativeStatus[] = [
    'planned',
    'in_progress',
    'completed',
    'on_hold',
    'cancelled',
  ];
  protected readonly initiativeTypeOptions: InitiativeType[] = [
    'project',
    'enhancement',
    'run_business',
    'transformation',
    'pilot',
  ];
  protected readonly programStatusOptions: ProgramStatus[] = [
    'planned',
    'active',
    'at_risk',
    'completed',
    'on_hold',
  ];
  protected readonly timingFilterOptions: Array<{ value: TimingFilter; label: string }> = [
    { value: 'all', label: 'All timing' },
    { value: 'current', label: 'Current' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'endingSoon', label: 'Ending soon' },
    { value: 'past', label: 'Past window' },
    { value: 'noTiming', label: 'No timing' },
  ];
  protected readonly impactBandOptions: Array<{ value: ImpactBandKey; label: string }> = [
    { value: 'all', label: 'All impact bands' },
    { value: 'low', label: 'Low impact' },
    { value: 'emerging', label: 'Emerging impact' },
    { value: 'solid', label: 'Solid impact' },
    { value: 'high', label: 'High impact' },
    { value: 'needle', label: 'Needle mover' },
  ];
  protected readonly readinessFilterOptions: Array<{ value: ReadinessFilter; label: string }> = [
    { value: 'all', label: 'All status signals' },
    { value: 'readyToBrief', label: 'Delivered' },
    { value: 'forecast', label: 'Upcoming' },
    { value: 'needsValidation', label: 'Watch' },
    { value: 'needsEvidence', label: 'Missing value link' },
    { value: 'noValueStory', label: 'Missing value link' },
    { value: 'atRisk', label: 'Needs decision' },
  ];
  protected readonly manufacturingDomainOptions: Array<{
    value: ManufacturingDomainFilter;
    label: string;
  }> = [
    { value: 'all', label: 'All manufacturing domains' },
    ...MANUFACTURING_DOMAIN_DEFINITIONS.map((definition) => ({
      value: definition.id,
      label: definition.label,
    })),
  ];
  protected readonly densityOptions: Array<{ value: ViewDensity; label: string }> = [
    { value: 'comfortable', label: 'Comfortable' },
    { value: 'compact', label: 'Compact' },
  ];

  protected readonly searchText = signal('');
  protected readonly groupBy = signal<InitiativeGroupMode>('program');
  protected readonly sortBy = signal<InitiativeSort>('highestImpact');
  protected readonly collapsedProgramGroupKeys = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly activeWorkbenchTab = signal<InitiativeWorkbenchTab>('overview');
  protected readonly workbenchTabs: Array<{ value: InitiativeWorkbenchTab; label: string }> = [
    { value: 'overview', label: 'Overview' },
    { value: 'valueItems', label: 'Value items' },
    { value: 'evidence', label: 'Briefing support' },
    { value: 'editDetails', label: 'Edit details' },
  ];
  protected readonly programFilter = signal<string[]>([]);
  protected readonly businessAreaFilter = signal<string[]>([]);
  protected readonly kpiFilter = signal<string[]>([]);
  protected readonly valueTypeFilter = signal<string[]>([]);
  protected readonly statusFilter = signal('');
  protected readonly timingFilter = signal<TimingFilter>('all');
  protected readonly quarterFilter = signal('');
  protected readonly valueCountFilter = signal<ValueCountFilter>('all');
  protected readonly impactBandFilter = signal<ImpactBandKey>('all');
  protected readonly readinessFilter = signal<ReadinessFilter>('all');
  protected readonly manufacturingDomainFilter = signal<ManufacturingDomainFilter>('all');
  protected readonly noValueItemsOnly = signal(false);
  protected readonly weakValueStoryOnly = signal(false);
  protected readonly evidenceNeededOnly = signal(false);
  protected readonly forecastOnly = signal(false);
  protected readonly actualValueRecordedOnly = signal(false);
  protected readonly needsAttentionOnly = signal(false);
  protected readonly highImpactLowReadinessOnly = signal(false);
  protected readonly dueThisQuarterOnly = signal(false);
  protected readonly releaseReadinessOnly = signal(false);
  protected readonly materialReadinessOnly = signal(false);
  protected readonly engineeringReadinessOnly = signal(false);
  protected readonly qualityReworkOnly = signal(false);
  protected readonly viewDensity = signal<ViewDensity>('comfortable');
  protected initiativeForm: CreateInitiativeRequest = this.blankInitiativeForm();
  protected programForm: CreateProgramRequest = this.blankProgramForm();

  protected readonly programById = computed(
    () => new Map(this.programs().map((program) => [program.id, program])),
  );
  protected readonly areaById = computed(
    () => new Map(this.businessAreas().map((area) => [area.id, area])),
  );
  protected readonly initiativeById = computed(
    () => new Map(this.initiatives().map((initiative) => [initiative.id, initiative])),
  );
  protected readonly valueItemById = computed(
    () => new Map(this.valueItems().map((item) => [item.id, item])),
  );
  protected readonly categoryById = computed(
    () => new Map(this.categories().map((category) => [category.id, category])),
  );
  protected readonly subTypeById = computed(
    () => new Map(this.subTypes().map((subType) => [subType.id, subType])),
  );
  protected readonly kpiById = computed(() => new Map(this.kpis().map((kpi) => [kpi.id, kpi])));
  protected readonly programOrderById = computed(
    () => new Map(this.programs().map((program, index) => [program.id, index])),
  );
  protected readonly areaOrderById = computed(
    () => new Map(this.businessAreas().map((area, index) => [area.id, index])),
  );
  protected readonly categoryOrderById = computed(
    () =>
      new Map(
        this.categories().map((category) => [
          category.id,
          category.sortOrder ?? Number.MAX_SAFE_INTEGER,
        ]),
      ),
  );
  protected readonly initiativesByProgram = computed(() => {
    const map = new Map<string, Initiative[]>();
    for (const initiative of this.initiatives()) {
      const bucket = map.get(initiative.programId) ?? [];
      bucket.push(initiative);
      map.set(initiative.programId, bucket);
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => a.title.localeCompare(b.title));
    }
    return map;
  });
  protected readonly initiativesByParentId = computed(() => {
    const map = new Map<string, Initiative[]>();
    for (const initiative of this.initiatives()) {
      if (!initiative.parentInitiativeId) {
        continue;
      }
      const bucket = map.get(initiative.parentInitiativeId) ?? [];
      bucket.push(initiative);
      map.set(initiative.parentInitiativeId, bucket);
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => a.startDate.localeCompare(b.startDate));
    }
    return map;
  });
  protected readonly valueItemsByInitiative = computed(() => {
    const map = new Map<string, IncrementalValueItem[]>();
    for (const item of this.valueItems()) {
      const bucket = map.get(item.initiativeId) ?? [];
      bucket.push(item);
      map.set(item.initiativeId, bucket);
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => a.startDate.localeCompare(b.startDate));
    }
    return map;
  });
  protected readonly valueItemsByProgram = computed(() => {
    const initiatives = this.initiativeById();
    const map = new Map<string, IncrementalValueItem[]>();
    for (const item of this.valueItems()) {
      const programId = initiatives.get(item.initiativeId)?.programId;
      if (!programId) {
        continue;
      }
      const bucket = map.get(programId) ?? [];
      bucket.push(item);
      map.set(programId, bucket);
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => a.startDate.localeCompare(b.startDate));
    }
    return map;
  });

  protected readonly catalogRouteParams = computed(() =>
    serializeInitiativeCatalogRouteState({
      initiativeId: this.detailInitiativeId() ?? undefined,
      search: this.searchText().trim() || undefined,
      groupBy: this.groupBy(),
      sortBy: this.sortBy(),
      programIds: this.programFilter(),
      businessAreaIds: this.businessAreaFilter(),
      outcomeIds: this.kpiFilter(),
      valueTypeIds: this.valueTypeFilter(),
      status: this.statusFilter() || undefined,
      timing: this.timingFilter(),
      quarter: this.quarterFilter() || undefined,
      valueCount: this.valueCountFilter(),
      impact: this.impactBandFilter(),
      readiness: this.readinessFilter(),
      domain: this.manufacturingDomainFilter(),
      noValueItemsOnly: this.noValueItemsOnly(),
      weakValueStoryOnly: this.weakValueStoryOnly(),
      evidenceNeededOnly: this.evidenceNeededOnly(),
      forecastOnly: this.forecastOnly(),
      actualValueRecordedOnly: this.actualValueRecordedOnly(),
      needsAttentionOnly: this.needsAttentionOnly(),
      highImpactLowReadinessOnly: this.highImpactLowReadinessOnly(),
      dueThisQuarterOnly: this.dueThisQuarterOnly(),
      releaseReadinessOnly: this.releaseReadinessOnly(),
      materialReadinessOnly: this.materialReadinessOnly(),
      engineeringReadinessOnly: this.engineeringReadinessOnly(),
      qualityReworkOnly: this.qualityReworkOnly(),
      density: this.viewDensity(),
      advanced: this.advancedFiltersOpen(),
    }),
  );
  protected readonly reviewPackTargetId = computed(() => {
    const latest = [...this.savedViews()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    return latest?.id ?? 'initiative-catalog';
  });
  protected readonly reviewPackContextParams = computed(() => {
    const selected = this.selectedInitiativeView();
    const catalogParams = this.catalogRouteParams();
    const programIds =
      catalogParams['programIds'] ||
      (selected?.initiative.programId ? selected.initiative.programId : undefined);
    const businessAreaIds =
      catalogParams['businessAreaIds'] ||
      (selected?.initiative.businessAreaId ? selected.initiative.businessAreaId : undefined);
    const valueTypeIds = catalogParams['valueTypeIds'];
    return {
      ...catalogParams,
      reviewSource: 'initiative-catalog',
      catalogLens: this.activeCatalogLens(),
      catalogSearch: this.searchText().trim() || undefined,
      catalogReadiness: this.readinessFilter() !== 'all' ? this.readinessFilter() : undefined,
      preset: 'presentation',
      view: 'year',
      programIds,
      businessAreaIds,
      businessAreaId:
        businessAreaIds && !businessAreaIds.includes(',') ? businessAreaIds : undefined,
      valueTypeIds,
      valueCategoryId: valueTypeIds && !valueTypeIds.includes(',') ? valueTypeIds : undefined,
      initiativeIds: selected?.initiative.id,
    };
  });

  constructor() {
    this.applyCatalogRouteState();
    this.lastCatalogRouteKey = routeParamsKey(this.catalogRouteParams());
    effect(() => this.syncCatalogRouteState());
    this.reload(this.detailInitiativeId() ?? undefined);
  }

  protected reload(selectInitiativeId?: string) {
    forkJoin({
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      valueItems: this.api.valueItems(),
      categories: this.api.categories(),
      subTypes: this.api.subTypes(),
      templates: this.api.templates(),
      kpis: this.api.kpis(),
      savedViews: this.api.savedViews().pipe(catchError(() => of([] as SavedCadenceView[]))),
      repairActions: this.api
        .repairActions({ includeResolved: 'true' })
        .pipe(catchError(() => of([] as RepairAction[]))),
    }).subscribe((result) => {
      this.businessAreas.set(result.businessAreas);
      this.programs.set(result.programs);
      this.initiatives.set(result.initiatives);
      this.valueItems.set(result.valueItems);
      this.categories.set(result.categories);
      this.subTypes.set(result.subTypes);
      this.templates.set(result.templates);
      this.kpis.set(result.kpis);
      this.savedViews.set(result.savedViews);
      this.repairActions.set(result.repairActions);
      this.loading.set(false);
      const selectedId = selectInitiativeId ?? this.detailInitiativeId();
      if (selectedId) {
        this.detailInitiativeId.set(
          result.initiatives.some((initiative) => initiative.id === selectedId) ? selectedId : null,
        );
      }
    });
  }

  protected timelineContextParams(view: InitiativeCatalogView) {
    const valueItemIds = this.timelineFocusValueItemIds(view);
    return {
      programIds: view.initiative.programId,
      preset: 'value_focus',
      initiativeIds: view.initiative.id,
      ...(valueItemIds.length ? { valueItemIds: valueItemIds.join(',') } : {}),
    };
  }

  protected activeCatalogLens() {
    if (this.releaseReadinessOnly()) return 'aircraftRelease';
    if (this.materialReadinessOnly()) return 'materialReadiness';
    if (this.engineeringReadinessOnly()) return 'manufacturingEngineering';
    if (this.manufacturingDomainFilter() === 'materialReadiness') return 'materialReadiness';
    if (this.manufacturingDomainFilter() === 'engineeringRelease')
      return 'manufacturingEngineering';
    if (
      this.manufacturingDomainFilter() === 'productionCompletion' ||
      this.manufacturingDomainFilter() === 'qualityMrb'
    ) {
      return 'aircraftRelease';
    }
    return 'portfolio';
  }

  protected governanceContextParams(view: InitiativeCatalogView) {
    const valueItemIds = view.valueItems.map((item) => item.id).join(',');
    return {
      governanceSource: 'initiative-catalog',
      initiativeId: view.initiative.id,
      programIds: view.initiative.programId,
      valueItemIds: valueItemIds || undefined,
    };
  }

  private timelineFocusValueItemIds(view: InitiativeCatalogView) {
    return [...view.valueItems]
      .sort(
        (a, b) =>
          b.impactScore - a.impactScore ||
          b.startDate.localeCompare(a.startDate) ||
          a.title.localeCompare(b.title),
      )
      .slice(0, 4)
      .map((item) => item.id);
  }

  private applyCatalogRouteState() {
    const state = parseInitiativeCatalogRouteState(this.route.snapshot.queryParamMap);
    this.detailInitiativeId.set(state.initiativeId ?? null);
    this.searchText.set(state.search ?? '');
    this.groupBy.set(state.groupBy ?? 'program');
    this.sortBy.set(state.sortBy ?? 'highestImpact');
    this.programFilter.set(state.programIds ?? []);
    this.businessAreaFilter.set(state.businessAreaIds ?? []);
    this.kpiFilter.set(state.outcomeIds ?? []);
    this.valueTypeFilter.set(state.valueTypeIds ?? []);
    this.statusFilter.set(state.status ?? '');
    this.timingFilter.set(state.timing ?? 'all');
    this.quarterFilter.set(state.quarter ?? '');
    this.valueCountFilter.set(state.valueCount ?? 'all');
    this.impactBandFilter.set(state.impact ?? 'all');
    this.readinessFilter.set(state.readiness ?? 'all');
    this.manufacturingDomainFilter.set(state.domain ?? 'all');
    this.noValueItemsOnly.set(Boolean(state.noValueItemsOnly));
    this.weakValueStoryOnly.set(Boolean(state.weakValueStoryOnly));
    this.evidenceNeededOnly.set(Boolean(state.evidenceNeededOnly));
    this.forecastOnly.set(Boolean(state.forecastOnly));
    this.actualValueRecordedOnly.set(Boolean(state.actualValueRecordedOnly));
    this.needsAttentionOnly.set(Boolean(state.needsAttentionOnly));
    this.highImpactLowReadinessOnly.set(Boolean(state.highImpactLowReadinessOnly));
    this.dueThisQuarterOnly.set(Boolean(state.dueThisQuarterOnly));
    this.releaseReadinessOnly.set(Boolean(state.releaseReadinessOnly));
    this.materialReadinessOnly.set(Boolean(state.materialReadinessOnly));
    this.engineeringReadinessOnly.set(Boolean(state.engineeringReadinessOnly));
    this.qualityReworkOnly.set(Boolean(state.qualityReworkOnly));
    this.viewDensity.set(state.density ?? 'comfortable');
    this.advancedFiltersOpen.set(Boolean(state.advanced));
  }

  private syncCatalogRouteState() {
    const params = this.catalogRouteParams();
    const key = routeParamsKey(params);
    if (key === this.lastCatalogRouteKey) {
      return;
    }
    this.lastCatalogRouteKey = key;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      replaceUrl: true,
    });
  }

  protected readonly initiativeViews = computed(() => {
    const programById = this.programById();
    const areaById = this.areaById();
    const initiativeById = this.initiativeById();
    const valueItemsByInitiative = this.valueItemsByInitiative();
    const childMap = this.initiativesByParentId();
    const kpiById = this.kpiById();
    const categoryById = this.categoryById();
    const subTypeById = this.subTypeById();
    const repairActions = this.repairActions();
    const today = this.dateOnly(new Date());
    const soon = this.isoDateOffset(90);
    return this.initiatives().map((initiative) => {
      const program = programById.get(initiative.programId);
      const area = areaById.get(initiative.businessAreaId);
      const valueItems = valueItemsByInitiative.get(initiative.id) ?? [];
      const outcomeLinks = outcomeChipsForItems(valueItems);
      const indicatorLinks = leadingIndicatorChipsForItems(valueItems);
      const kpiLinks = kpiChipsForItems(valueItems, kpiById);
      const valueTypes = valueTypeChipsForItems(valueItems, categoryById);
      const manufacturingDomains = manufacturingDomainsFor(
        initiative,
        valueItems,
        program,
        area,
        outcomeLinks,
        indicatorLinks,
        kpiLinks,
        valueTypes,
      );
      const allOutcomeChips = uniqueChips([...outcomeLinks, ...indicatorLinks, ...kpiLinks]);
      const averageImpactScore =
        valueItems.length > 0
          ? averageScore(valueItems.map((item) => item.impactScore))
          : initiative.averageImpactScore;
      const timing = timingForInitiative(initiative, today, soon);
      const impactBand = impactBandFor(averageImpactScore);
      const impactScoreColor = interpolateNeedleMoverColor(averageImpactScore);
      const readiness = readinessForInitiative(
        initiative,
        valueItems,
        outcomeLinks,
        indicatorLinks,
        kpiLinks,
      );
      const dueThisQuarter = isDueThisQuarter(initiative.endDate, today);
      const highImpactLowReadiness =
        averageImpactScore >= 7 && !['readyToBrief', 'forecast'].includes(readiness.state);
      const attentionReasons = attentionReasonsFor(
        initiative,
        valueItems,
        outcomeLinks,
        indicatorLinks,
        kpiLinks,
        valueTypes,
        readiness.state,
        averageImpactScore,
        timing.key,
        highImpactLowReadiness,
      );
      const businessValueHeadline = businessValueHeadlineFor(initiative, valueItems);
      const businessConsequence = businessConsequenceFor(
        initiative,
        valueItems,
        outcomeLinks,
        indicatorLinks,
        valueTypes,
        area?.name ?? 'Unassigned',
      );
      const valuePlanSummaryText = valuePlanSummary(valueItems, today);
      const evidenceSummary = evidenceReadinessSummary(valueItems, readiness);
      const sourceSystemSummary = sourceSystemSummaryFor(valueItems);
      const valueCoverage = valueCoverageFor(valueItems, outcomeLinks, valueTypes);
      const releaseReadiness = deriveAircraftReleaseReadiness({
        initiative,
        valueItems,
        program,
        area,
        categoryById,
        subTypeById,
        kpiById,
      });
      const materialReadiness = deriveSupplyChainMaterialReadiness({
        initiative,
        valueItems,
        program,
        area,
        categoryById,
        subTypeById,
        kpiById,
      });
      const financeConfidence = financeConfidenceForInitiative({
        valueItems,
        contextText: [
          initiative.title,
          initiative.shortTitle,
          initiative.description,
          initiative.beneficiarySummary,
          initiative.sponsorName,
          program?.name,
          program?.objective,
          program?.description,
          area?.name,
          area?.description,
        ].filter((value): value is string => Boolean(value)),
      });
      const engineeringReadiness = deriveManufacturingEngineeringReadiness({
        initiative,
        valueItems,
        program,
        area,
        categoryById,
        subTypeById,
        kpiById,
      });
      const qualityReworkReadiness = deriveQualityReworkReadiness({
        initiative,
        valueItems,
        program,
        area,
        categoryById,
        subTypeById,
        kpiById,
      });
      const evidenceNeeded = evidenceNeededFor(valueItems, readiness);
      const sponsorAttentionNeeded = sponsorAttentionNeededFor(
        readiness.state,
        dueThisQuarter,
        highImpactLowReadiness,
        attentionReasons,
        averageImpactScore,
      );
      const valueItemTimingCounts = valueItemTimingCountsFor(valueItems);
      const executiveStatus = executiveStatusForInitiative(
        initiative,
        readiness,
        sponsorAttentionNeeded,
        highImpactLowReadiness,
        evidenceNeeded,
      );
      const executiveCard = buildExecutiveInitiativeCard({
        initiative,
        valueItems,
        program,
        businessArea: area,
        kpis: this.kpis(),
      });
      const visibleOutcomeChips = allOutcomeChips.slice(0, 2);
      const visibleValueTypes = valueTypes.slice(0, 2);
      const visibleManufacturingDomains = manufacturingDomains.slice(0, 2);
      const visibleAttentionReasons = attentionReasons.slice(0, 3);
      const view = {
        initiative,
        program,
        area,
        parent: initiative.parentInitiativeId
          ? initiativeById.get(initiative.parentInitiativeId)
          : undefined,
        childInitiatives: childMap.get(initiative.id) ?? [],
        valueItems,
        outcomeLinks,
        indicatorLinks,
        kpiLinks,
        valueTypes,
        manufacturingDomains,
        allOutcomeChips,
        visibleOutcomeChips,
        outcomeOverflow: Math.max(0, allOutcomeChips.length - visibleOutcomeChips.length),
        visibleValueTypes,
        valueTypeOverflow: Math.max(0, valueTypes.length - visibleValueTypes.length),
        visibleManufacturingDomains,
        manufacturingDomainOverflow: Math.max(
          0,
          manufacturingDomains.length - visibleManufacturingDomains.length,
        ),
        primaryManufacturingDomain:
          manufacturingDomains[0]?.label ?? area?.name ?? 'Manufacturing domain not classified',
        quarterKeys: quarterKeysFor(initiative),
        quarterRange: quarterRange(initiative),
        timingKey: timing.key,
        timingLabel: timing.label,
        impactBand,
        impactBandLabel: impactBandLabel(impactBand),
        impactScoreColor,
        impactScoreBar: scoreBarFor(averageImpactScore, impactScoreColor),
        averageImpactScore,
        valueItemCount: valueItems.length,
        recentValueItemCount: valueItemTimingCounts.recent,
        upcomingValueItemCount: valueItemTimingCounts.upcoming,
        primaryMetricLabel: primaryMetricLabelFor(allOutcomeChips, kpiLinks),
        executiveCard,
        executiveOutcomeSentence: executiveOutcomeSentenceFor(businessConsequence),
        executiveStatusLabel: executiveStatus.label,
        executiveStatusTone: executiveStatus.tone,
        readiness,
        readinessClass: `readiness-${readiness.state}`,
        businessValueHeadline,
        businessConsequence,
        valuePlanSummary: valuePlanSummaryText,
        evidenceSummary,
        sourceSystemSummary,
        valueCoverageState: valueCoverage.state,
        valueCoverageLabel: valueCoverage.label,
        releaseReadiness,
        materialReadiness,
        engineeringReadiness,
        qualityReworkReadiness,
        financeConfidence,
        dueThisQuarter,
        highImpactLowReadiness,
        evidenceNeeded,
        sponsorAttentionNeeded,
        reviewOwnerLabel: reviewOwnerLabelFor(initiative, program),
        sponsorAttentionLabel: sponsorAttentionLabelFor(
          initiative,
          program,
          sponsorAttentionNeeded,
          attentionReasons,
        ),
        attentionReasons,
        visibleAttentionReasons,
        attentionOverflow: Math.max(0, attentionReasons.length - visibleAttentionReasons.length),
        needsAttention: attentionReasons.length > 0,
      } satisfies InitiativeCatalogBaseView;
      const enrichedView = {
        ...view,
        supportedOutcomeLabel: supportedOutcomeLabelFor(view),
        nextBestActionLabel: nextBestActionLabelFor(view),
        nextProofStep: nextProofStepFor(view),
        valueGapActionLabel: valueGapActionLabelFor(view),
        valueGapHeadline: valueGapHeadlineFor(view),
        valueGapCopy: valueGapCopyFor(view),
        quarterlyReviewCue: quarterlyReviewCueFor(view),
        businessOutcomeSummary: businessOutcomeSummaryFor(view),
      };
      const governanceContext = governanceContextForInitiative(enrichedView, repairActions);
      return {
        ...enrichedView,
        governanceContext,
        governanceRecordCount: governanceContext.persistedRecords.length,
      } satisfies InitiativeCatalogView;
    });
  });

  protected readonly initiativeViewById = computed(
    () => new Map(this.initiativeViews().map((view) => [view.initiative.id, view])),
  );

  private readonly portfolioExecutiveStats = computed(() => {
    const views = this.initiativeViews();
    const executiveRollup = buildExecutiveInitiativeRollup(
      views.map((view) => ({
        readinessState: view.readiness.state,
        valueItemCount: view.valueItemCount,
        evidenceNeeded: view.evidenceNeeded,
        needsAttention: view.needsAttention,
        dueThisQuarter: view.dueThisQuarter,
        averageImpactScore: view.averageImpactScore,
      })),
    );
    let releaseReadinessTotal = 0;
    let materialReadinessTotal = 0;
    let engineeringReadinessTotal = 0;
    const topDomains = this.topPortfolioDomains(views);
    for (const view of views) {
      releaseReadinessTotal += view.releaseReadiness.isRelevant ? 1 : 0;
      materialReadinessTotal += view.materialReadiness.isRelevant ? 1 : 0;
      engineeringReadinessTotal += view.engineeringReadiness.isRelevant ? 1 : 0;
    }
    return {
      views,
      executiveRollup,
      topDomains,
      releaseReadinessTotal,
      materialReadinessTotal,
      engineeringReadinessTotal,
    };
  });

  protected readonly portfolioRollups = computed<PortfolioRollupCard[]>(() => {
    const {
      executiveRollup,
      releaseReadinessTotal,
      materialReadinessTotal,
      engineeringReadinessTotal,
    } = this.portfolioExecutiveStats();
    return [
      {
        label: 'Total initiatives',
        value: executiveRollup.totalInitiatives.toString(),
        help: 'Roadmap value anchors',
      },
      {
        label: 'Delivered',
        value: executiveRollup.readyToBrief.toString(),
        help: 'Evidence-backed stories',
        positive: executiveRollup.readyToBrief > 0,
      },
      {
        label: 'Missing value link',
        value: executiveRollup.needsEvidence.toString(),
        help: 'Proof gaps before briefing',
        attention: executiveRollup.needsEvidence > 0,
      },
      {
        label: 'High-impact due this quarter',
        value: executiveRollup.highImpactDueThisQuarter.toString(),
        help: 'Near-term value needing review',
        score: executiveRollup.highImpactDueThisQuarter > 0,
        attention: executiveRollup.highImpactDueThisQuarter > 0,
      },
      {
        label: 'Watch',
        value: executiveRollup.needsValidationOrEvidence.toString(),
        help: 'Broader not-ready posture',
        attention: executiveRollup.needsValidationOrEvidence > 0,
      },
      {
        label: 'Missing value link',
        value: executiveRollup.unsupportedStories.toString(),
        help: 'No proof points attached',
        attention: executiveRollup.unsupportedStories > 0,
      },
      {
        label: 'High impact',
        value: executiveRollup.highImpact.toString(),
        help: 'Impact Index 7.0+',
        score: executiveRollup.highImpact > 0,
      },
      {
        label: 'Due this quarter',
        value: executiveRollup.dueThisQuarter.toString(),
        help: 'Ending in the current quarter',
      },
      {
        label: 'Attention needed',
        value: executiveRollup.attentionNeeded.toString(),
        help: 'Story, evidence, or timing risk',
        attention: executiveRollup.attentionNeeded > 0,
      },
      {
        label: 'Aircraft release',
        value: releaseReadinessTotal.toString(),
        help: 'Ship-readiness support',
        positive: releaseReadinessTotal > 0,
      },
      {
        label: 'Material readiness',
        value: materialReadinessTotal.toString(),
        help: 'Supplier / inventory risk',
        positive: materialReadinessTotal > 0,
      },
      {
        label: 'Mfg engineering',
        value: engineeringReadinessTotal.toString(),
        help: 'Response / digital thread',
        positive: engineeringReadinessTotal > 0,
      },
      {
        label: 'Average impact',
        value: formatNeedleMoverScore(executiveRollup.averageImpactScore),
        help: 'Portfolio Impact Index',
        score: true,
      },
    ];
  });

  protected readonly primaryPortfolioRollups = computed(() => this.portfolioRollups().slice(0, 4));

  protected readonly secondaryPortfolioRollups = computed(() => this.portfolioRollups().slice(4));

  protected readonly portfolioExecutiveSummary = computed(() => {
    const { views, executiveRollup, topDomains } = this.portfolioExecutiveStats();
    if (!views.length) {
      return 'No initiatives are mapped yet; add roadmap workstreams before reading portfolio value posture.';
    }
    const domainCopy = topDomains.length
      ? topDomains.join(' and ')
      : 'the current roadmap portfolio';
    return `Leadership should look first at ${domainCopy}: ${executiveRollup.highImpactDueThisQuarter} high-impact initiative${executiveRollup.highImpactDueThisQuarter === 1 ? '' : 's'} due this quarter, ${executiveRollup.readyToBrief} ready to brief, and ${executiveRollup.needsEvidence} with missing value links.`;
  });

  protected readonly portfolioSoWhatBrief = computed(() => {
    const { views, executiveRollup, topDomains } = this.portfolioExecutiveStats();
    if (!views.length) {
      return 'No initiatives are mapped yet; add roadmap workstreams before leadership reads portfolio value posture.';
    }
    const domainCopy = topDomains.length
      ? topDomains.join(' and ')
      : 'the current roadmap portfolio';
    const attentionCount =
      executiveRollup.needsEvidence +
      executiveRollup.highImpactDueThisQuarter +
      executiveRollup.attentionNeeded;
    if (attentionCount > 0) {
      return `Value is concentrating in ${domainCopy}. ${attentionCount} initiative${attentionCount === 1 ? '' : 's'} need evidence, timing review, or leadership attention before the portfolio story is safe to brief.`;
    }
    return `Value is concentrating in ${domainCopy}. ${executiveRollup.readyToBrief} initiative${executiveRollup.readyToBrief === 1 ? ' is' : 's are'} ready to brief while forecast and lower-evidence stories stay behind the detail view.`;
  });

  protected readonly filteredViews = computed(() => {
    const searchScoreByInitiativeId = this.searchScoreByInitiativeId();
    return this.initiativeViews()
      .filter((view) => this.matchesFilters(view, searchScoreByInitiativeId))
      .sort((a, b) => this.compareInitiativesWithSearch(a, b, searchScoreByInitiativeId));
  });

  protected readonly materialReadinessProofCheck = computed<CatalogLensProofCheck | null>(
    () => {
      if (this.activeCatalogLens() !== 'materialReadiness') {
        return null;
      }
      const views = this.filteredViews().filter((view) => view.materialReadiness.isRelevant);
      if (!views.length) {
        return null;
      }
      const missingMetricCount = views.filter((view) => this.needsSourceOwnedMetric(view)).length;
      const validationCount = views.filter((view) =>
        ['forecast', 'financeReviewPending', 'needsValidation', 'evidenceNeeded'].includes(
          view.materialReadiness.evidenceState,
        ),
      ).length;
      const topicCounts = new Map<string, number>();
      for (const view of views) {
        for (const topic of view.materialReadiness.topics) {
          topicCounts.set(topic.label, (topicCounts.get(topic.label) ?? 0) + topic.count);
        }
      }
      const topics = Array.from(topicCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 3)
        .map(([topic]) => topic);
      const totalLabel = `${views.length} material-readiness initiative${
        views.length === 1 ? '' : 's'
      }`;
      return {
        total: views.length,
        missingMetricCount,
        validationCount,
        leadStatement: missingMetricCount
          ? `${missingMetricCount} of ${totalLabel} need a source-owned KPI / Metric before briefing.`
          : `All ${totalLabel} carry a source-owned KPI / Metric cue.`,
        metricGuidance: missingMetricCount
          ? 'Use Material Availability at Start of Work, Shortage Advance Warning Days, Supplier Slip Warning Days, or Past-Due PO Lines before leadership review.'
          : 'Keep material-risk stories tied to source-owned operational measures before turning them into executive claims.',
        proofPosture: validationCount
          ? `${validationCount} still need forecast, validation, or evidence review.`
          : 'Material-readiness proof is briefing-ready in this filtered view.',
        topics,
      };
    },
  );

  protected readonly engineeringReadinessProofCheck = computed<CatalogLensProofCheck | null>(
    () => {
      if (this.activeCatalogLens() !== 'manufacturingEngineering') {
        return null;
      }
      const views = this.filteredViews().filter((view) => view.engineeringReadiness.isRelevant);
      if (!views.length) {
        return null;
      }
      const missingMetricCount = views.filter((view) => this.needsSourceOwnedMetric(view)).length;
      const validationCount = views.filter((view) =>
        ['forecast', 'needsValidation', 'evidenceNeeded'].includes(
          view.engineeringReadiness.evidenceState,
        ),
      ).length;
      const topicCounts = new Map<string, number>();
      for (const view of views) {
        for (const topic of view.engineeringReadiness.topics) {
          topicCounts.set(topic.label, (topicCounts.get(topic.label) ?? 0) + topic.count);
        }
      }
      const topics = Array.from(topicCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 3)
        .map(([topic]) => topic);
      const totalLabel = `${views.length} engineering-readiness initiative${
        views.length === 1 ? '' : 's'
      }`;
      return {
        total: views.length,
        missingMetricCount,
        validationCount,
        leadStatement: missingMetricCount
          ? `${missingMetricCount} of ${totalLabel} need a source-owned KPI / Metric before briefing.`
          : `All ${totalLabel} carry a source-owned KPI / Metric cue.`,
        metricGuidance: missingMetricCount
          ? 'Use Engineering Response Cycle Time, Technical Disposition Turnaround Time, Work Instruction Accuracy / Usability, Routing Accuracy, or Manufacturing Change Incorporation Time before leadership review.'
          : 'Keep digital-thread and manufacturing-engineering stories tied to source-owned operational measures before turning them into executive claims.',
        proofPosture: validationCount
          ? `${validationCount} still need forecast, validation, or evidence review.`
          : 'Engineering-readiness proof is briefing-ready in this filtered view.',
        topics,
      };
    },
  );

  protected readonly contributorFilterSummary = computed<ContributorFilterSummaryCard[]>(() => {
    const searchScoreByInitiativeId = this.searchScoreByInitiativeId();
    const views = this.initiativeViews().filter((view) =>
      this.matchesCatalogContextFilters(view, searchScoreByInitiativeId),
    );
    const noValueItemsTotal = views.filter((view) => this.hasNoValueItems(view)).length;
    const evidenceGapTotal = views.filter((view) => view.evidenceNeeded).length;
    const actualValueTotal = views.filter((view) => this.hasActualValueRecorded(view)).length;
    const highImpactLowReadinessTotal = views.filter((view) => view.highImpactLowReadiness).length;
    return [
      {
        key: 'noValueItems',
        label: 'Need proof points',
        value: noValueItemsTotal.toString(),
        help: 'No proof point captured yet',
        active: this.noValueItemsOnly(),
        attention: noValueItemsTotal > 0,
      },
      {
        key: 'evidenceGaps',
        label: 'Missing value link',
        value: evidenceGapTotal.toString(),
        help: 'Needs source-backed proof',
        active: this.evidenceNeededOnly(),
        attention: evidenceGapTotal > 0,
      },
      {
        key: 'actualValue',
        label: 'Actual value recorded',
        value: actualValueTotal.toString(),
        help: 'Realized or validated claims',
        active: this.actualValueRecordedOnly(),
        positive: actualValueTotal > 0,
      },
      {
        key: 'highImpactLowReadiness',
        label: 'High impact needs attention',
        value: highImpactLowReadinessTotal.toString(),
        help: 'Strong value, not brief-ready',
        active: this.highImpactLowReadinessOnly(),
        attention: highImpactLowReadinessTotal > 0,
      },
    ];
  });

  private readonly searchScoreByInitiativeId = computed(() => {
    const query = this.searchText().trim();
    if (!query) {
      return new Map<string, number>();
    }
    const lookup = {
      kpiById: this.kpiById(),
      categoryById: this.categoryById(),
      subTypeById: this.subTypeById(),
    };
    return new Map(
      rankSearchDocuments(query, this.initiativeViews(), (view) =>
        buildInitiativeSearchDocument(view, lookup),
      )
        .filter((result) => this.matchesQualitySourceSearchContext(query, result.item))
        .map((result) => [result.item.initiative.id, result.score]),
    );
  });

  private matchesQualitySourceSearchContext(query: string, view: InitiativeCatalogView) {
    const normalizedQuery = normalizeSearchText(query);
    if (
      matchingSearchContextQueries(normalizedQuery, QUALITY_REWORK_CONTEXT_QUERIES).length &&
      !view.qualityReworkReadiness.isRelevant
    ) {
      return false;
    }
    const matchingSourceQueries = matchingSearchContextQueries(
      normalizedQuery,
      QUALITY_SOURCE_CONTEXT_QUERIES,
    );
    if (!matchingSourceQueries.length) {
      return true;
    }
    const sourceTokens = new Set(
      matchingSourceQueries.flatMap((sourceQuery) => sourceQuery.split(' ')),
    );
    const hasOperationalContext = normalizedQuery
      .split(' ')
      .some((token) => token && !sourceTokens.has(token));
    return hasOperationalContext && view.qualityReworkReadiness.isRelevant;
  }

  protected readonly groupedInitiatives = computed<InitiativeGroup[]>(() => {
    const groups = new Map<string, InitiativeGroupDraft>();
    for (const view of this.filteredViews()) {
      const group = this.groupFor(view);
      const existing = groups.get(group.key);
      if (existing) {
        existing.items.push(view);
      } else {
        groups.set(group.key, { ...group, items: [view] });
      }
    }
    return Array.from(groups.values())
      .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
      .map((group) => withGroupMetrics(group));
  });

  protected canCollapseGroup(group: InitiativeGroup) {
    return this.groupBy() === 'program' && group.items.length > 0;
  }

  protected isProgramGroupCollapsed(groupKey: string) {
    return this.groupBy() === 'program' && this.collapsedProgramGroupKeys().has(groupKey);
  }

  protected toggleProgramGroup(groupKey: string) {
    this.collapsedProgramGroupKeys.update((current) => {
      const next = new Set(current);
      if (next.has(groupKey)) {
        next.delete(groupKey);
      } else {
        next.add(groupKey);
      }
      return next;
    });
  }

  protected readonly briefingQueue = computed(() =>
    buildExecutiveBriefingQueue(this.filteredViews().map((view) => this.briefingQueueSource(view))),
  );

  protected readonly briefingQueueItems = computed(() => this.briefingQueue().items.slice(0, 5));

  private readonly briefingQueueByInitiativeId = computed(
    () =>
      new Map(
        buildExecutiveBriefingQueue(
          this.initiativeViews().map((view) => this.briefingQueueSource(view)),
        ).items.map((item) => [item.initiativeId, item]),
      ),
  );

  protected readonly selectedInitiativeView = computed<InitiativeDetailView | null>(() => {
    const selectedId = this.detailInitiativeId();
    if (!selectedId) {
      return null;
    }
    const views = this.initiativeViews();
    const selected = this.initiativeViewById().get(selectedId);
    return selected
      ? {
          ...selected,
          relatedInitiatives: relatedInitiativesFor(selected, views),
          briefingQueueItem: this.briefingQueueByInitiativeId().get(selected.initiative.id),
        }
      : null;
  });

  protected readonly selectedValueItem = computed(() => {
    const id = this.selectedValueItemId();
    return id ? (this.valueItemById().get(id) ?? null) : null;
  });

  protected readonly selectedValueInitiative = computed(() => {
    const selectedItem = this.selectedValueItem();
    const initiativeId = selectedItem?.initiativeId ?? this.selectedValueInitiativeId();
    return initiativeId ? (this.initiativeById().get(initiativeId) ?? null) : null;
  });

  protected readonly searchSummaryCopy = computed(() => {
    const total = this.initiativeViews().length;
    const query = this.searchText().trim();
    if (query) {
      return `of ${total} initiatives matching "${query}" across initiative, program, proof, KPI, and value-type context`;
    }
    return `of ${total} initiatives in the current catalog view`;
  });

  protected readonly emptyStateTitle = computed(
    () => 'No initiative value stories match this view.',
  );

  protected readonly emptyStateCopy = computed(() =>
    this.searchText().trim()
      ? `${briefingEmptyState('searchNoResults').explanation} ${briefingEmptyState('searchNoResults').whyItMatters} Next: Clear search or filters before adding proof.`
      : 'Clear filters or choose another Program. Search checks Initiative titles, value headlines, Program, business area, owner, proof points, value types, readiness language, and manufacturing context.',
  );

  protected readonly valueItemDisplayById = computed(() => {
    const displayById = new Map<string, ValueItemDisplay>();
    const lookup = {
      kpiById: this.kpiById(),
      categoryById: this.categoryById(),
      subTypeById: this.subTypeById(),
    };
    for (const item of this.valueItems()) {
      displayById.set(item.id, buildValueItemDisplay(item, lookup));
    }
    return displayById;
  });

  protected readonly valueItemKpiTagsById = computed(() => {
    const kpiById = this.kpiById();
    const tagsById = new Map<string, CatalogChip[]>();
    for (const item of this.valueItems()) {
      tagsById.set(item.id, this.kpiTagsForValueItem(item, kpiById));
    }
    return tagsById;
  });

  protected openDetail(initiativeId: string) {
    this.detailInitiativeId.set(initiativeId);
    this.activeWorkbenchTab.set('overview');
  }

  protected copyInitiativeBrief(view: InitiativeDetailView) {
    const topValue = view.valueItems[0];
    const timing = topValue?.startDate
      ? `${view.timingLabel}; next proof point ${topValue.startDate}`
      : view.timingLabel;
    const needsCaveat =
      view.readiness.state !== 'readyToBrief' ||
      Boolean(view.evidenceNeeded) ||
      !view.valueItems.length;
    const text = buildRoadmapNarrativeBrief({
      name: view.initiative.title,
      businessOutcome: topValue?.outcomeStatement || view.businessOutcomeSummary,
      timing,
      readiness: `${view.readiness.label}; ${view.evidenceSummary}`,
      evidenceCaveat: needsCaveat ? view.nextProofStep : undefined,
      programName: view.program?.name,
    });
    copyTextToClipboard(text)
      .then(() => this.showCopyNotice('Initiative brief copied'))
      .catch(() => this.showCopyNotice('Could not copy brief'));
  }

  private showCopyNotice(message: string) {
    this.copyNotice.set(message);
    setTimeout(() => {
      if (this.copyNotice() === message) {
        this.copyNotice.set(null);
      }
    }, 2200);
  }

  protected highlightCatalogText(value: unknown): HighlightSegment[] {
    return highlightSearchSegments(value, this.searchText());
  }

  protected qualityReworkCardBody(view: InitiativeCatalogView) {
    return qualityReworkCardBodyFor(view.qualityReworkReadiness);
  }

  protected qualityReworkEvidenceLine(view: InitiativeCatalogView) {
    return qualityReworkEvidenceLineFor(view.qualityReworkReadiness);
  }

  protected qualityReworkSignalChips(view: InitiativeCatalogView) {
    return qualityReworkSignalChipLabelsFor(view.qualityReworkReadiness);
  }

  protected recentBriefValueItems(view: InitiativeCatalogView) {
    return recentValueItemsFor(view.valueItems).slice(0, 3);
  }

  protected upcomingBriefValueItems(view: InitiativeCatalogView) {
    return upcomingValueItemsFor(view.valueItems).slice(0, 3);
  }

  protected initiativeBriefAttentionNote(view: InitiativeDetailView) {
    if (view.executiveStatusLabel === 'Needs decision') {
      return (
        view.briefingQueueItem?.recommendedExecutiveAction ||
        view.visibleAttentionReasons[0] ||
        'Leadership decision needed before this value story is brief-ready.'
      );
    }
    if (view.executiveStatusLabel === 'Watch') {
      return view.valueGapCopy || view.nextProofStep;
    }
    if (view.executiveStatusLabel === 'Delivered') {
      return 'Delivered. Keep the metric link and Value Items available for review.';
    }
    return 'No leadership decision flagged for the next review.';
  }

  protected initiativeBriefBusinessOutcome(view: InitiativeDetailView) {
    if (this.initiativeBriefNeedsBusinessOutcome(view)) {
      return 'Business value statement needed before briefing.';
    }
    return view.executiveCard.businessOutcomeStatement;
  }

  protected initiativeBriefOutcomeSupport(view: InitiativeDetailView) {
    if (this.initiativeBriefNeedsBusinessOutcome(view)) {
      return 'Add one concise business outcome so executives can understand why this Initiative matters.';
    }
    return view.businessOutcomeSummary;
  }

  protected initiativeBriefNeedsBusinessOutcome(view: InitiativeDetailView) {
    const statement = view.executiveCard.businessOutcomeStatement.trim();
    return (
      !statement ||
      statement === 'Business outcome needs a concise value statement before briefing.' ||
      statement === 'Business value statement needed.'
    );
  }

  protected initiativeBriefKpiMissing(view: InitiativeDetailView) {
    return (
      !view.kpiLinks.length &&
      !view.outcomeLinks.length &&
      view.executiveCard.kpiMetricLabel === 'KPI / Metric link pending'
    );
  }

  protected briefValueItemOutcome(item: IncrementalValueItem) {
    const outcome = item.outcomeStatement?.trim();
    return outcome || 'Business value statement needed before this Value Item is briefed.';
  }

  protected briefValueItemKpiLabel(item: IncrementalValueItem, view: InitiativeDetailView) {
    return (
      this.valueItemKpiTagsById().get(item.id)?.[0]?.label ?? view.executiveCard.kpiMetricLabel
    );
  }

  protected briefValueItemKpiCueLabel(item: IncrementalValueItem, view: InitiativeDetailView) {
    const label = this.briefValueItemKpiLabel(item, view);
    return label === 'KPI / Metric link pending'
      ? briefingEmptyState('valueItemNoKpiMetric').title
      : label;
  }

  protected briefValueItemTimingLabel(item: IncrementalValueItem) {
    if (!item.startDate) {
      return 'Upcoming date unclear';
    }
    return `${item.startDate <= this.dateOnly(new Date()) ? 'Delivered' : 'Upcoming'} ${this.shortDate(
      item.startDate,
    )}`;
  }

  protected briefValueItemScoreLabel(item: IncrementalValueItem) {
    return `Value score ${formatNeedleMoverScore(item.impactScore)}`;
  }

  protected briefValueItemAttention(item: IncrementalValueItem, view: InitiativeDetailView) {
    if (!item.outcomeStatement?.trim()) {
      return 'Add a business value statement before this Value Item is briefed.';
    }
    if (this.briefValueItemKpiLabel(item, view) === 'KPI / Metric link pending') {
      return 'Link a source-owned KPI / Metric before briefing.';
    }
    return undefined;
  }

  protected briefValueItemAriaLabel(
    item: IncrementalValueItem,
    view: InitiativeDetailView,
    lane: 'recent' | 'upcoming',
  ) {
    const action =
      lane === 'recent' ? 'Open delivered Value Item' : 'Open upcoming Value Item';
    return [
      `${action}: ${item.title || 'Value Item title needed'}`,
      this.briefValueItemTimingLabel(item),
      `Program ${view.program?.name ?? 'Program context needed'}`,
      `Initiative ${view.initiative.title}`,
      this.briefValueItemKpiCueLabel(item, view),
      this.briefValueItemOutcome(item),
    ]
      .filter(Boolean)
      .join('. ');
  }

  protected groupKpiMetricCue(group: InitiativeGroup) {
    const counts = new Map<string, number>();
    for (const view of group.items) {
      const label = view.executiveCard.kpiMetricLabel || view.primaryMetricLabel;
      if (!label) {
        continue;
      }
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return (
      Array.from(counts.entries()).sort(
        ([aLabel, aCount], [bLabel, bCount]) => bCount - aCount || aLabel.localeCompare(bLabel),
      )[0]?.[0] ?? 'KPI / Metric link pending'
    );
  }

  protected groupExecutiveStatusLabel(group: InitiativeGroup) {
    if (
      group.items.length &&
      group.items.every((view) => view.executiveStatusLabel === 'Delivered')
    ) {
      return 'Delivered';
    }
    if (group.needsDecisionCount > 0) {
      return 'Needs decision';
    }
    if (group.items.some((view) => view.executiveStatusLabel === 'Watch')) {
      return 'Watch';
    }
    return 'On track';
  }

  protected groupExecutiveStatusTone(group: InitiativeGroup) {
    if (
      group.items.length &&
      group.items.every((view) => view.executiveStatusLabel === 'Delivered')
    ) {
      return 'complete';
    }
    if (group.needsDecisionCount > 0) {
      return 'decision';
    }
    if (group.items.some((view) => view.executiveStatusLabel === 'Watch')) {
      return 'watch';
    }
    return 'onTrack';
  }

  protected closeDetail() {
    this.detailInitiativeId.set(null);
    this.activeWorkbenchTab.set('overview');
  }

  protected handleInitiativeTileKeydown(event: KeyboardEvent, initiativeId: string) {
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    this.openDetail(initiativeId);
  }

  protected setWorkbenchTab(tab: InitiativeWorkbenchTab) {
    this.activeWorkbenchTab.set(tab);
  }

  protected workbenchTabId(tab: InitiativeWorkbenchTab) {
    return `initiative-workbench-tab-${tab}`;
  }

  protected workbenchPanelId(tab: InitiativeWorkbenchTab) {
    const panelIds: Record<InitiativeWorkbenchTab, string> = {
      overview: 'initiative-executive-brief',
      valueItems: 'initiative-value-items',
      evidence: 'initiative-value-gaps',
      editDetails: 'initiative-edit-details',
    };
    return panelIds[tab];
  }

  protected handleWorkbenchTabKeydown(event: KeyboardEvent, tab: InitiativeWorkbenchTab) {
    const currentIndex = this.workbenchTabs.findIndex((item) => item.value === tab);
    if (currentIndex < 0) {
      return;
    }

    const lastIndex = this.workbenchTabs.length - 1;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = currentIndex === lastIndex ? 0 : currentIndex + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = currentIndex === 0 ? lastIndex : currentIndex - 1;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = lastIndex;
    }

    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    const nextTab = this.workbenchTabs[nextIndex]?.value;
    if (!nextTab) {
      return;
    }
    this.setWorkbenchTab(nextTab);
    queueMicrotask(() => this.document.getElementById(this.workbenchTabId(nextTab))?.focus());
  }

  protected toggleAdvancedFilters() {
    this.advancedFiltersOpen.update((open) => !open);
  }

  protected readonly primaryProgramFilterValue = computed(() => {
    const programFilter = this.programFilter();
    if (programFilter.length === 1) {
      return programFilter[0];
    }
    return programFilter.length > 1 ? '__multiple' : '';
  });

  protected setPrimaryProgramFilter(programId: string) {
    if (programId === '__multiple') {
      return;
    }
    this.programFilter.set(programId ? [programId] : []);
  }

  protected readonly primaryBusinessAreaFilterValue = computed(() => {
    const businessAreaFilter = this.businessAreaFilter();
    if (businessAreaFilter.length === 1) {
      return businessAreaFilter[0];
    }
    return businessAreaFilter.length > 1 ? '__multiple' : '';
  });

  protected setPrimaryBusinessAreaFilter(areaId: string) {
    if (areaId === '__multiple') {
      return;
    }
    this.businessAreaFilter.set(areaId ? [areaId] : []);
  }

  protected toggleContributorSummaryFilter(key: ContributorFilterKey) {
    switch (key) {
      case 'noValueItems':
        this.noValueItemsOnly.update((value) => !value);
        return;
      case 'evidenceGaps':
        this.evidenceNeededOnly.update((value) => !value);
        return;
      case 'actualValue':
        this.actualValueRecordedOnly.update((value) => !value);
        return;
      case 'highImpactLowReadiness':
        this.highImpactLowReadinessOnly.update((value) => !value);
        return;
    }
  }

  protected toggleReadinessQuickFilter(state: ReadinessFilter) {
    this.readinessFilter.update((current) => (current === state ? 'all' : state));
  }

  protected readonly activeFilterCount = computed(() => {
    return [
      this.searchText().trim(),
      this.programFilter().length,
      this.businessAreaFilter().length,
      this.kpiFilter().length,
      this.valueTypeFilter().length,
      this.statusFilter(),
      this.timingFilter() !== 'all',
      this.quarterFilter(),
      this.valueCountFilter() !== 'all',
      this.impactBandFilter() !== 'all',
      this.readinessFilter() !== 'all',
      this.manufacturingDomainFilter() !== 'all',
      this.noValueItemsOnly(),
      this.weakValueStoryOnly(),
      this.evidenceNeededOnly(),
      this.forecastOnly(),
      this.actualValueRecordedOnly(),
      this.needsAttentionOnly(),
      this.highImpactLowReadinessOnly(),
      this.dueThisQuarterOnly(),
      this.releaseReadinessOnly(),
      this.materialReadinessOnly(),
      this.engineeringReadinessOnly(),
      this.qualityReworkOnly(),
    ].filter(Boolean).length;
  });

  protected readonly activeFilterSummaries = computed(() => {
    const summaries: string[] = [];
    const search = this.searchText().trim();
    if (search) {
      summaries.push(`Search "${search}"`);
    }
    this.pushIdFilterSummary(
      summaries,
      'Program',
      this.programFilter(),
      this.programById(),
      'name',
    );
    this.pushIdFilterSummary(
      summaries,
      'Business area',
      this.businessAreaFilter(),
      this.areaById(),
      'name',
    );
    this.pushIdFilterSummary(
      summaries,
      'Outcome signal',
      this.kpiFilter(),
      this.kpiById(),
      'kpiName',
    );
    this.pushIdFilterSummary(
      summaries,
      'Value type',
      this.valueTypeFilter(),
      this.categoryById(),
      'categoryName',
    );
    if (this.statusFilter()) {
      summaries.push(`Roadmap state: ${this.statusLabel(this.statusFilter() as InitiativeStatus)}`);
    }
    if (this.timingFilter() !== 'all') {
      summaries.push(
        `Time horizon: ${this.optionLabel(this.timingFilterOptions, this.timingFilter())}`,
      );
    }
    if (this.quarterFilter()) {
      summaries.push(`Quarter: ${this.quarterFilter()}`);
    }
    if (this.valueCountFilter() !== 'all') {
      summaries.push(`Proof points: ${this.valueCountLabel(this.valueCountFilter())}`);
    }
    if (this.impactBandFilter() !== 'all') {
      summaries.push(
        `Impact: ${this.optionLabel(this.impactBandOptions, this.impactBandFilter())}`,
      );
    }
    if (this.readinessFilter() !== 'all') {
      summaries.push(
        `Readiness: ${this.optionLabel(this.readinessFilterOptions, this.readinessFilter())}`,
      );
    }
    if (this.manufacturingDomainFilter() !== 'all') {
      summaries.push(
        `Domain: ${this.optionLabel(this.manufacturingDomainOptions, this.manufacturingDomainFilter())}`,
      );
    }
    const booleanFilters: Array<[boolean, string]> = [
      [this.noValueItemsOnly(), 'No proof points'],
      [this.weakValueStoryOnly(), 'Weak value story'],
      [this.evidenceNeededOnly(), 'Missing value link'],
      [this.forecastOnly(), 'Upcoming'],
      [this.actualValueRecordedOnly(), 'Actual/Observed'],
      [this.needsAttentionOnly(), 'Attention needed'],
      [this.highImpactLowReadinessOnly(), 'High impact / low readiness'],
      [this.dueThisQuarterOnly(), 'Due this quarter'],
      [this.releaseReadinessOnly(), 'Aircraft release'],
      [this.materialReadinessOnly(), 'Material readiness'],
      [this.engineeringReadinessOnly(), 'Manufacturing engineering'],
      [this.qualityReworkOnly(), 'Quality / rework'],
    ];
    for (const [active, label] of booleanFilters) {
      if (active) {
        summaries.push(label);
      }
    }
    return summaries;
  });

  protected clearFilters() {
    this.searchText.set('');
    this.programFilter.set([]);
    this.businessAreaFilter.set([]);
    this.kpiFilter.set([]);
    this.valueTypeFilter.set([]);
    this.statusFilter.set('');
    this.timingFilter.set('all');
    this.quarterFilter.set('');
    this.valueCountFilter.set('all');
    this.impactBandFilter.set('all');
    this.readinessFilter.set('all');
    this.manufacturingDomainFilter.set('all');
    this.noValueItemsOnly.set(false);
    this.weakValueStoryOnly.set(false);
    this.evidenceNeededOnly.set(false);
    this.forecastOnly.set(false);
    this.actualValueRecordedOnly.set(false);
    this.needsAttentionOnly.set(false);
    this.highImpactLowReadinessOnly.set(false);
    this.dueThisQuarterOnly.set(false);
    this.releaseReadinessOnly.set(false);
    this.materialReadinessOnly.set(false);
    this.engineeringReadinessOnly.set(false);
    this.qualityReworkOnly.set(false);
  }

  protected clearSearch() {
    this.searchText.set('');
  }

  protected openProgramDrawer() {
    this.programForm = this.blankProgramForm();
    this.programForm.businessAreaId = this.businessAreas()[0]?.id ?? '';
    this.programErrors.set({});
    this.programSaveError.set('');
    this.programEditorOpen.set(true);
  }

  protected closeProgramDrawer() {
    this.programEditorOpen.set(false);
  }

  protected saveProgram() {
    const errors = this.validateProgram(this.programForm);
    this.programErrors.set(errors);
    this.programSaveError.set('');
    if (Object.keys(errors).length) {
      return;
    }
    this.programSaving.set(true);
    this.api.createProgram(this.programForm).subscribe({
      next: (program) => {
        this.programSaving.set(false);
        this.programEditorOpen.set(false);
        this.reload();
        this.programFilter.set([program.id]);
      },
      error: (error) => {
        this.programSaving.set(false);
        this.programSaveError.set(
          this.errorMessage(error, 'Program could not be saved. Review the required fields.'),
        );
      },
    });
  }

  protected openCreateInitiative(programId?: string | null) {
    const fallbackProgram = programId ? this.programById().get(programId) : this.programs()[0];
    this.initiativeEditorMode.set('create');
    this.initiativeBeingEditedId.set(null);
    this.initiativeForm = this.blankInitiativeForm(fallbackProgram);
    this.initiativeErrors.set({});
    this.initiativeSaveError.set('');
    this.createdInitiativePrompt.set(null);
    this.initiativeEditorOpen.set(true);
  }

  protected openEditInitiative(initiative: Initiative) {
    this.initiativeEditorMode.set('edit');
    this.initiativeBeingEditedId.set(initiative.id);
    this.initiativeForm = {
      programId: initiative.programId,
      parentInitiativeId: initiative.parentInitiativeId ?? null,
      title: initiative.title,
      shortTitle: initiative.shortTitle,
      description: initiative.description,
      initiativeType: initiative.initiativeType,
      status: initiative.status,
      businessAreaId: initiative.businessAreaId,
      sponsorName: initiative.sponsorName,
      beneficiarySummary: initiative.beneficiarySummary,
      startDate: initiative.startDate,
      endDate: initiative.endDate,
    };
    this.initiativeErrors.set({});
    this.initiativeSaveError.set('');
    this.createdInitiativePrompt.set(null);
    this.initiativeEditorOpen.set(true);
  }

  protected closeInitiativeEditor() {
    this.initiativeEditorOpen.set(false);
    this.initiativeBeingEditedId.set(null);
  }

  protected saveInitiative() {
    const errors = this.validateInitiative(this.initiativeForm);
    this.initiativeErrors.set(errors);
    this.initiativeSaveError.set('');
    if (Object.keys(errors).length) {
      return;
    }
    this.initiativeSaving.set(true);
    const payload: CreateInitiativeRequest = {
      ...this.initiativeForm,
      parentInitiativeId: this.initiativeForm.parentInitiativeId || null,
      shortTitle:
        this.initiativeForm.shortTitle?.trim() || this.deriveShortTitle(this.initiativeForm.title),
    };
    const editingId = this.initiativeBeingEditedId();
    const request = editingId
      ? this.api.updateInitiative(editingId, payload)
      : this.api.createInitiative(payload);
    request.subscribe({
      next: (initiative) => {
        this.initiativeSaving.set(false);
        this.initiativeEditorOpen.set(false);
        if (editingId) {
          this.createdInitiativePrompt.set(null);
        } else {
          this.createdInitiativePrompt.set(initiative);
        }
        this.reload(initiative.id);
      },
      error: (error) => {
        this.initiativeSaving.set(false);
        this.initiativeSaveError.set(
          this.errorMessage(error, 'Initiative could not be saved. Review the fields.'),
        );
      },
    });
  }

  protected openValueDrawer(initiativeId: string, valueItemId?: string) {
    const valueItem = valueItemId ? this.valueItemById().get(valueItemId) : undefined;
    const initiative = this.initiativeById().get(valueItem?.initiativeId ?? initiativeId);
    this.selectedValueInitiativeId.set(valueItem?.initiativeId ?? initiativeId);
    this.selectedValueItemId.set(valueItem?.id ?? null);
    this.selectedValueLaunchSource.set(
      valueItem ? 'edit' : this.detailInitiativeId() === initiativeId ? 'workbench' : 'tile',
    );
    this.selectedValueDate.set(
      valueItem?.startDate ?? initiative?.startDate ?? this.isoDateOffset(0),
    );
    this.valueDrawerOpen.set(true);
  }

  protected addFirstValueItemForCreatedInitiative(initiativeId: string) {
    this.createdInitiativePrompt.set(null);
    this.openValueDrawer(initiativeId);
  }

  protected dismissCreatedInitiativePrompt() {
    this.createdInitiativePrompt.set(null);
  }

  protected closeValueDrawer() {
    this.valueDrawerOpen.set(false);
    this.selectedValueInitiativeId.set(null);
    this.selectedValueItemId.set(null);
    this.selectedValueDate.set(null);
    this.selectedValueLaunchSource.set('tile');
  }

  protected handleValueSaved() {
    const selectedInitiativeId = this.selectedValueInitiativeId();
    this.closeValueDrawer();
    this.reload(selectedInitiativeId ?? undefined);
  }

  protected handleValueSavedAndContinue() {
    const selectedInitiativeId = this.selectedValueInitiativeId();
    this.selectedValueItemId.set(null);
    this.reload(selectedInitiativeId ?? undefined);
  }

  protected readonly valueDrawerContextLabel = computed(() => {
    return 'Initiative Catalog';
  });

  protected readonly valueDrawerContextHelperText = computed(() => {
    const selectedItem = this.selectedValueItem();
    const initiative = this.selectedValueInitiative();
    const program = initiative ? this.programById().get(initiative.programId) : undefined;
    const area = initiative ? this.areaById().get(initiative.businessAreaId) : undefined;
    const hint = initiative ? this.valueDrawerCategoryHint(initiative.id) : null;
    if (selectedItem) {
      return `Editing ${selectedItem.title} in ${initiative?.title ?? 'this initiative'}; existing proof fields stay unchanged unless you update them.`;
    }
    if (!initiative) {
      return 'Choose the initiative this proof point supports.';
    }
    const sourceCopy =
      this.selectedValueLaunchSource() === 'workbench'
        ? 'Opened from the initiative workbench.'
        : this.selectedValueLaunchSource() === 'gap'
          ? 'Opened from a value-story gap.'
          : 'Opened from the initiative tile.';
    const contextParts = [area?.name, hint?.valueCategoryName, hint?.valueSubTypeName].filter(
      (value): value is string => Boolean(value),
    );
    return `${sourceCopy} ${initiative.title} is preselected${program ? ` under ${program.name}` : ''}; ${contextParts.length ? `business context: ${contextParts.join(' / ')}.` : 'capture the business value directly from this context.'}`;
  });

  protected valueDrawerPrograms() {
    const initiative = this.selectedValueInitiative();
    const program = initiative ? this.programById().get(initiative.programId) : undefined;
    return program ? [program] : this.programs();
  }

  protected valueDrawerInitiatives() {
    const initiative = this.selectedValueInitiative();
    if (!initiative) {
      return this.initiatives();
    }
    const scoped = this.initiativesByProgram().get(initiative.programId) ?? [];
    if (scoped.some((candidate) => candidate.id === initiative.id)) {
      return scoped;
    }
    return [initiative, ...scoped];
  }

  protected readonly valueDrawerOutcomeContext = computed<
    Partial<OutcomeContributionSuggestionInput>
  >(() => {
    const selectedItem = this.selectedValueItem();
    const initiative = this.selectedValueInitiative();
    const program = initiative ? this.programById().get(initiative.programId) : undefined;
    const area = initiative ? this.areaById().get(initiative.businessAreaId) : undefined;
    const hint = initiative ? this.valueDrawerCategoryHint(initiative.id, selectedItem) : null;
    const currentOutcomeNames = (selectedItem?.contributionClaims ?? [])
      .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
      .filter((name): name is string => Boolean(name));
    const initiativeOutcomeNames = initiative
      ? (this.valueItemsByInitiative().get(initiative.id) ?? [])
          .flatMap((item) => item.contributionClaims ?? [])
          .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
          .filter((name): name is string => Boolean(name))
      : [];
    return {
      programId: program?.id,
      initiativeId: initiative?.id,
      parentInitiativeId: initiative?.parentInitiativeId ?? undefined,
      programName: program?.name,
      programObjective: program?.objective,
      programBusinessAreaName: program ? this.areaName(program.businessAreaId) : area?.name,
      initiativeTitle: initiative?.title,
      initiativeDescription: initiative?.description,
      valueCategoryId: hint?.valueCategoryId,
      valueCategoryName: hint?.valueCategoryName,
      valueSubTypeId: hint?.valueSubTypeId,
      valueSubTypeName: hint?.valueSubTypeName,
      sourceTemplateId: hint?.sourceTemplateId,
      templateName: hint?.templateName,
      operatingDomain: this.valueDrawerOperatingDomain(initiative?.id),
      parentOutcomeNames: currentOutcomeNames.length ? currentOutcomeNames : initiativeOutcomeNames,
    };
  });

  protected initiativeSuggestedOutcomes() {
    return this.initiativeSuggestion().likelyBusinessOutcomeMetrics.slice(0, 2);
  }

  protected initiativeSuggestedIndicators() {
    return this.initiativeSuggestion().likelyLeadingIndicators.slice(0, 3);
  }

  protected initiativeSuggestionReason() {
    const program = this.programById().get(this.initiativeForm.programId);
    if (this.initiativeForm.parentInitiativeId) {
      const parent = this.initiativeById().get(this.initiativeForm.parentInitiativeId);
      return `Recommended from ${parent?.title ?? 'the parent initiative'} and ${program?.name ?? 'the selected program'}; links remain optional.`;
    }
    return program
      ? `Recommended from ${program.name}, selected area, and initiative wording; links remain optional.`
      : 'Recommended from the selected business area and initiative wording; links remain optional.';
  }

  protected parentInitiativeOptions() {
    const editingId = this.initiativeBeingEditedId();
    const programId = this.initiativeForm.programId;
    return (this.initiativesByProgram().get(programId) ?? [])
      .filter((initiative) => initiative.id !== editingId)
      .filter((initiative) => !editingId || !this.isDescendant(editingId, initiative.id));
  }

  protected selectedInitiativeProgram() {
    return this.programById().get(this.initiativeForm.programId);
  }

  protected syncInitiativeProgramDefaults() {
    const program = this.selectedInitiativeProgram();
    if (!program) {
      return;
    }
    this.initiativeForm.businessAreaId = program.businessAreaId;
    if (!this.initiativeForm.sponsorName) {
      this.initiativeForm.sponsorName = program.sponsorName || program.ownerName || '';
    }
    if (!this.initiativeForm.startDate) {
      this.initiativeForm.startDate = program.startDate;
    }
    if (!this.initiativeForm.endDate) {
      this.initiativeForm.endDate = program.endDate;
    }
  }

  protected syncProgramAreaDefaults() {
    this.programForm.businessAreaId ||= this.businessAreas()[0]?.id ?? '';
  }

  protected readonly quarterOptions = computed(() => {
    const options = new Map<string, string>();
    for (const view of this.initiativeViews()) {
      for (const key of view.quarterKeys) {
        if (key) {
          options.set(key, quarterLabelFromKey(key));
        }
      }
    }
    return Array.from(options.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([id, label]) => ({ id, label }));
  });

  protected readonly kpiOptions = computed(() => {
    const options = new Map<string, string>();
    for (const view of this.initiativeViews()) {
      for (const chip of view.allOutcomeChips) {
        options.set(chip.id, chip.label);
      }
    }
    return Array.from(options.entries())
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([id, label]) => ({ id, label }));
  });

  protected readonly valueTypeOptions = computed(() => {
    const used = new Set(
      this.initiativeViews().flatMap((view) => view.valueTypes.map((chip) => chip.id)),
    );
    return this.categories()
      .filter((category) => used.has(category.id))
      .sort(
        (a, b) =>
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.categoryName.localeCompare(b.categoryName),
      )
      .map((category) => ({
        id: category.id,
        label: category.shortName || category.displayName || category.categoryName,
      }));
  });

  protected initiativeDrawerEyebrow() {
    return this.initiativeEditorMode() === 'edit' ? 'Edit initiative' : 'New initiative';
  }

  protected initiativeDrawerTitle() {
    return this.initiativeEditorMode() === 'edit'
      ? 'Update initiative details'
      : 'Create roadmap value anchor';
  }

  protected areaName(areaId?: string) {
    return areaId ? (this.areaById().get(areaId)?.name ?? 'Unassigned') : 'Unassigned';
  }

  protected programName(programId?: string) {
    return programId ? (this.programById().get(programId)?.name ?? 'No program') : 'No program';
  }

  protected shortDate(value?: string | null) {
    if (!value) {
      return 'No date';
    }
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  protected compactDate(value?: string | null) {
    if (!value) {
      return 'No date';
    }
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  protected dateRange(startDate?: string, endDate?: string) {
    return `${this.compactDate(startDate)} to ${this.compactDate(endDate)}`;
  }

  private briefingQueueSource(view: InitiativeCatalogView): ExecutiveBriefingQueueSource {
    return {
      initiative: view.initiative,
      programName: view.program?.name,
      businessAreaName: view.area?.name,
      readinessState: view.readiness.state,
      readinessLabel: view.readiness.label,
      readinessSummary: view.readiness.summary,
      valueItems: view.valueItems,
      valueCoverageState: view.valueCoverageState,
      valueCoverageLabel: view.valueCoverageLabel,
      evidenceNeeded: view.evidenceNeeded,
      sponsorAttentionNeeded: view.sponsorAttentionNeeded,
      sponsorAttentionLabel: view.sponsorAttentionLabel,
      attentionReasons: view.attentionReasons,
      businessConsequence: view.businessConsequence,
      supportedOutcomeLabel: view.supportedOutcomeLabel,
      businessOutcomeSummary: view.businessOutcomeSummary,
      nextProofStep: view.nextProofStep,
      quarterlyReviewCue: view.quarterlyReviewCue,
      reviewOwnerLabel: view.reviewOwnerLabel,
    };
  }

  private needsValueCoverageReview(view: InitiativeCatalogView) {
    return view.valueCoverageState !== 'covered';
  }

  private hasNoValueItems(view: InitiativeCatalogView) {
    return view.valueItemCount === 0;
  }

  private hasWeakValueStory(view: InitiativeCatalogView) {
    return view.valueItemCount > 0 && this.needsValueCoverageReview(view);
  }

  private hasForecastOnlyValue(view: InitiativeCatalogView) {
    const claims = this.contributionClaimsFor(view);
    if (claims.length) {
      return (
        claims.some((claim) => FORECAST_REALIZATION_STATUSES.has(claim.realizationStatus)) &&
        claims.every((claim) => !ACTUAL_REALIZATION_STATUSES.has(claim.realizationStatus))
      );
    }
    return view.valueItemCount > 0 && view.readiness.state === 'forecast';
  }

  private hasActualValueRecorded(view: InitiativeCatalogView) {
    return this.contributionClaimsFor(view).some((claim) =>
      ACTUAL_REALIZATION_STATUSES.has(claim.realizationStatus),
    );
  }

  private contributionClaimsFor(view: InitiativeCatalogView) {
    return view.valueItems.flatMap((item) => item.contributionClaims ?? []);
  }

  protected openValueGapAction(view: InitiativeCatalogView) {
    const target = this.valueGapTargetItem(view);
    this.openValueDrawer(view.initiative.id, target?.id);
    this.selectedValueLaunchSource.set('gap');
  }

  protected openImproveValueStory(view: InitiativeCatalogView) {
    const target = this.valueGapTargetItem(view) ?? view.valueItems[0];
    this.openValueDrawer(view.initiative.id, target?.id);
    this.selectedValueLaunchSource.set('gap');
  }

  protected openEvidenceReadinessAction(view: InitiativeCatalogView) {
    const target = this.valueGapTargetItem(view) ?? view.valueItems[0];
    this.openValueDrawer(view.initiative.id, target?.id);
    this.selectedValueLaunchSource.set('gap');
  }

  protected suggestedContributorAction(view: InitiativeCatalogView) {
    return view.nextBestActionLabel;
  }

  protected valueRealizationLabel(view: InitiativeCatalogView) {
    if (this.hasActualValueRecorded(view)) {
      return 'Delivered';
    }
    if (this.hasForecastOnlyValue(view)) {
      return 'Upcoming';
    }
    if (!view.valueItems.length) {
      return 'Missing value link';
    }
    if (view.readiness.state === 'readyToBrief') {
      return 'Delivered';
    }
    if (view.readiness.state === 'needsEvidence' || view.readiness.state === 'noValueStory') {
      return 'Missing value link';
    }
    if (view.readiness.state === 'atRisk') {
      return 'Needs decision';
    }
    return 'Watch';
  }

  protected initiativeReadinessExplanation(view: InitiativeCatalogView): ReadinessExplanation {
    const claim = this.primaryReadinessClaim(view);
    if (claim) {
      return explainContributionClaimReadiness(claim, {
        evidenceSummary: view.evidenceSummary,
        nextAction: view.nextBestActionLabel,
      });
    }
    return explainReadiness({
      state: this.explanationStateForInitiative(view),
      evidenceStatus: view.evidenceSummary,
      hasEvidence: view.valueItems.some((item) => hasValueEvidence(item)),
      isForecast: view.readiness.state === 'forecast',
      isAtRisk: view.readiness.state === 'atRisk',
      nextAction: view.nextBestActionLabel,
    });
  }

  protected valueItemReadinessExplanation(item: IncrementalValueItem): ReadinessExplanation {
    const claim = [...(item.contributionClaims ?? [])].sort((a, b) => {
      const aReady = getBriefingReadiness(a);
      const bReady = getBriefingReadiness(b);
      return readinessOrderForClaim(aReady) - readinessOrderForClaim(bReady);
    })[0];
    return explainContributionClaimReadiness(claim, {
      evidenceSummary: item.evidenceSummary,
      nextAction: claim ? undefined : 'Attach evidence',
    });
  }

  private primaryReadinessClaim(view: InitiativeCatalogView) {
    return this.contributionClaimsFor(view).sort((a, b) => {
      const aReady = getBriefingReadiness(a);
      const bReady = getBriefingReadiness(b);
      return readinessOrderForClaim(aReady) - readinessOrderForClaim(bReady);
    })[0];
  }

  private explanationStateForInitiative(view: InitiativeCatalogView) {
    if (view.readiness.state === 'readyToBrief') return 'ready';
    if (view.readiness.state === 'forecast') return 'forecast';
    if (view.readiness.state === 'atRisk') return 'at_risk';
    if (view.readiness.state === 'needsEvidence' || view.readiness.state === 'noValueStory') {
      return 'needs_evidence';
    }
    return 'needs_validation';
  }

  private valueDrawerCategoryHint(
    initiativeId: string,
    selectedItem: IncrementalValueItem | null = null,
  ) {
    const initiativeItems = this.valueItemsByInitiative().get(initiativeId) ?? [];
    const sourceItem =
      selectedItem ??
      initiativeItems.find((item) => item.valueCategoryId || item.valueSubTypeId) ??
      null;
    const view = this.initiativeViewById().get(initiativeId);
    const valueTypeChip = view?.valueTypes[0];
    const valueCategoryId = sourceItem?.valueCategoryId ?? valueTypeChip?.id;
    const valueCategory = valueCategoryId ? this.categoryById().get(valueCategoryId) : undefined;
    const valueSubTypeId = sourceItem?.valueSubTypeId ?? undefined;
    const valueSubType = valueSubTypeId ? this.subTypeById().get(valueSubTypeId) : undefined;
    const sourceTemplate = sourceItem?.sourceTemplateId
      ? this.templates().find((template) => template.id === sourceItem.sourceTemplateId)
      : undefined;
    if (!valueCategoryId && !valueTypeChip && !valueSubTypeId && !sourceTemplate) {
      return null;
    }
    return {
      valueCategoryId,
      valueCategoryName: valueCategory?.categoryName ?? valueTypeChip?.label,
      valueSubTypeId,
      valueSubTypeName: valueSubType?.subtypeName,
      sourceTemplateId: sourceTemplate?.id ?? sourceItem?.sourceTemplateId,
      templateName: sourceTemplate?.templateName ?? sourceItem?.sourceTemplateTitle,
    };
  }

  private kpiTagsForValueItem(
    item: IncrementalValueItem,
    kpiById: Map<string, Kpi>,
  ): CatalogChip[] {
    const linkedById = new Map((item.linkedKPIs ?? []).map((kpi) => [kpi.id, kpi]));
    return Array.from(
      new Set([...(item.kpiIds ?? []), ...(item.linkedKPIs ?? []).map((kpi) => kpi.id)]),
    )
      .map((id) => {
        const kpi = linkedById.get(id) ?? kpiById.get(id);
        return {
          id,
          label: kpi?.kpiName ?? id,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  private valueDrawerOperatingDomain(initiativeId?: string) {
    if (!initiativeId) {
      return undefined;
    }
    const view = this.initiativeViewById().get(initiativeId);
    return view?.primaryManufacturingDomain;
  }

  private matchesFilters(
    view: InitiativeCatalogView,
    searchScoreByInitiativeId: Map<string, number>,
  ) {
    return (
      this.matchesCatalogContextFilters(view, searchScoreByInitiativeId) &&
      this.matchesContributorActionFilters(view)
    );
  }

  private matchesCatalogContextFilters(
    view: InitiativeCatalogView,
    searchScoreByInitiativeId: Map<string, number>,
  ) {
    const query = this.searchText().trim();
    const outcomeIds = view.allOutcomeChips.map((chip) => chip.id);
    const valueTypeIds = view.valueTypes.map((chip) => chip.id);
    const programFilter = this.programFilter();
    const businessAreaFilter = this.businessAreaFilter();
    const kpiFilter = this.kpiFilter();
    const valueTypeFilter = this.valueTypeFilter();
    const statusFilter = this.statusFilter();
    const timingFilter = this.timingFilter();
    const quarterFilter = this.quarterFilter();
    const impactBandFilter = this.impactBandFilter();
    const readinessFilter = this.readinessFilter();
    const manufacturingDomainFilter = this.manufacturingDomainFilter();
    return (
      (!query || searchScoreByInitiativeId.has(view.initiative.id)) &&
      (!programFilter.length || programFilter.includes(view.initiative.programId)) &&
      (!businessAreaFilter.length || businessAreaFilter.includes(view.initiative.businessAreaId)) &&
      (!kpiFilter.length || kpiFilter.some((id) => outcomeIds.includes(id))) &&
      (!valueTypeFilter.length || valueTypeFilter.some((id) => valueTypeIds.includes(id))) &&
      (!statusFilter || view.initiative.status === statusFilter) &&
      (timingFilter === 'all' || view.timingKey === timingFilter) &&
      (!quarterFilter || view.quarterKeys.includes(quarterFilter)) &&
      this.matchesValueCount(view) &&
      (impactBandFilter === 'all' || view.impactBand === impactBandFilter) &&
      (readinessFilter === 'all' || view.readiness.state === readinessFilter) &&
      (manufacturingDomainFilter === 'all' ||
        view.manufacturingDomains.some((domain) => domain.id === manufacturingDomainFilter))
    );
  }

  private matchesContributorActionFilters(view: InitiativeCatalogView) {
    return (
      (!this.noValueItemsOnly() || this.hasNoValueItems(view)) &&
      (!this.weakValueStoryOnly() || this.hasWeakValueStory(view)) &&
      (!this.evidenceNeededOnly() || view.evidenceNeeded) &&
      (!this.forecastOnly() || this.hasForecastOnlyValue(view)) &&
      (!this.actualValueRecordedOnly() || this.hasActualValueRecorded(view)) &&
      (!this.needsAttentionOnly() || view.sponsorAttentionNeeded) &&
      (!this.highImpactLowReadinessOnly() || view.highImpactLowReadiness) &&
      (!this.dueThisQuarterOnly() || view.dueThisQuarter) &&
      (!this.releaseReadinessOnly() || view.releaseReadiness.isRelevant) &&
      (!this.materialReadinessOnly() || view.materialReadiness.isRelevant) &&
      (!this.engineeringReadinessOnly() || view.engineeringReadiness.isRelevant) &&
      (!this.qualityReworkOnly() || view.qualityReworkReadiness.isRelevant)
    );
  }

  private needsSourceOwnedMetric(view: InitiativeCatalogView) {
    return (
      view.primaryMetricLabel === 'KPI / Metric link pending' ||
      view.executiveCard.kpiMetricLabel === 'KPI / Metric link pending'
    );
  }

  private compareInitiativesWithSearch(
    a: InitiativeCatalogView,
    b: InitiativeCatalogView,
    searchScoreByInitiativeId: Map<string, number>,
  ) {
    if (this.searchText().trim()) {
      const searchScoreDelta =
        (searchScoreByInitiativeId.get(b.initiative.id) ?? 0) -
        (searchScoreByInitiativeId.get(a.initiative.id) ?? 0);
      if (searchScoreDelta !== 0) {
        return searchScoreDelta;
      }
    }
    return this.compareInitiatives(a, b);
  }

  private topPortfolioDomains(views: InitiativeCatalogView[]) {
    const counts = new Map<string, number>();
    for (const view of views) {
      const label =
        view.primaryManufacturingDomain && view.primaryManufacturingDomain !== 'Mixed value context'
          ? view.primaryManufacturingDomain
          : (view.area?.name ?? '');
      if (!label.trim()) {
        continue;
      }
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 2)
      .map(([label]) => label);
  }

  private pushIdFilterSummary<T extends object>(
    summaries: string[],
    label: string,
    ids: string[],
    lookup: Map<string, T>,
    nameKey: keyof T,
  ) {
    if (!ids.length) {
      return;
    }
    if (ids.length === 1) {
      const value = lookup.get(ids[0])?.[nameKey];
      summaries.push(`${label}: ${typeof value === 'string' ? value : ids[0]}`);
      return;
    }
    summaries.push(`${label}: ${ids.length} selected`);
  }

  private optionLabel<T extends string>(options: Array<{ value: T; label: string }>, value: T) {
    return options.find((option) => option.value === value)?.label ?? value;
  }

  private valueCountLabel(value: ValueCountFilter) {
    switch (value) {
      case 'none':
        return 'No proof points';
      case 'has':
        return 'Has proof points';
      case 'oneTwo':
        return '1 to 2 proof points';
      case 'threePlus':
        return '3 or more proof points';
      case 'all':
      default:
        return 'Any count';
    }
  }

  private valueGapTargetItem(view: InitiativeCatalogView) {
    return (
      view.valueItems.find(
        (item) =>
          !hasValueEvidence(item) ||
          (item.contributionClaims ?? []).some(
            (claim) => getBriefingReadiness(claim) === 'needs_evidence',
          ),
      ) ?? view.valueItems[0]
    );
  }

  private matchesValueCount(view: InitiativeCatalogView) {
    switch (this.valueCountFilter()) {
      case 'none':
        return view.valueItemCount === 0;
      case 'has':
        return view.valueItemCount > 0;
      case 'oneTwo':
        return view.valueItemCount >= 1 && view.valueItemCount <= 2;
      case 'threePlus':
        return view.valueItemCount >= 3;
      case 'all':
      default:
        return true;
    }
  }

  private groupFor(view: InitiativeCatalogView): InitiativeGroupShell {
    switch (this.groupBy()) {
      case 'businessArea': {
        return {
          key: view.initiative.businessAreaId || 'unassigned-area',
          label: view.area?.name ?? 'Unassigned business area',
          subline: areaGroupSubline(view.area?.name),
          order: this.businessAreaOrder(view.initiative.businessAreaId),
        };
      }
      case 'kpi': {
        const primary = view.allOutcomeChips[0];
        return {
          key: primary?.id ?? 'no-kpi',
          label: primary?.label ?? 'No outcome or operating signal',
          subline: primary
            ? 'Primary business outcome coverage'
            : 'Needs value-story linkage before briefing',
          order: primary ? 10 : 999,
        };
      }
      case 'valueType': {
        const primary = view.valueTypes[0];
        return {
          key: primary?.id ?? 'no-value-type',
          label: primary?.label ?? 'No value type yet',
          subline: primary
            ? 'Primary value-type coverage'
            : 'Attach proof points to establish the story',
          order: primary ? this.categoryOrder(primary.id) : 999,
        };
      }
      case 'status': {
        return {
          key: view.initiative.status,
          label: this.statusLabel(view.initiative.status),
          subline: 'Execution posture for roadmap value work',
          order: statusOrder(view.initiative.status),
        };
      }
      case 'quarter': {
        const key = view.quarterKeys[0] ?? 'no-quarter';
        return {
          key,
          label: view.quarterRange,
          subline: 'Timing window for upcoming or closing value stories',
          order: key === 'no-quarter' ? 99999 : Number(key.replace('Q', '')),
        };
      }
      case 'impact': {
        return {
          key: view.impactBand,
          label: view.impactBandLabel,
          subline: 'Impact Index bands for executive prioritization',
          order: impactBandOrder(view.impactBand),
        };
      }
      case 'readiness': {
        return {
          key: view.readiness.state,
          label: view.readiness.label,
          subline: view.readiness.summary,
          order: readinessOrder(view.readiness.state),
        };
      }
      case 'program':
      default: {
        return {
          key: view.initiative.programId || 'no-program',
          label: view.program?.name ?? 'No program',
          subline: view.program?.objective || view.program?.description || 'Program value story',
          order: this.programOrder(view.initiative.programId),
        };
      }
    }
  }

  private compareInitiatives(a: InitiativeCatalogView, b: InitiativeCatalogView) {
    switch (this.sortBy()) {
      case 'lowestImpact':
        return (
          a.averageImpactScore - b.averageImpactScore ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
      case 'mostValueItems':
        return b.valueItemCount - a.valueItemCount || b.averageImpactScore - a.averageImpactScore;
      case 'fewestValueItems':
        return a.valueItemCount - b.valueItemCount || b.averageImpactScore - a.averageImpactScore;
      case 'earliestStart':
        return a.initiative.startDate.localeCompare(b.initiative.startDate);
      case 'latestStart':
        return b.initiative.startDate.localeCompare(a.initiative.startDate);
      case 'endingSoon':
        return endDateSortValue(a.initiative.endDate) - endDateSortValue(b.initiative.endDate);
      case 'readinessPriority':
        return (
          readinessOrder(a.readiness.state) - readinessOrder(b.readiness.state) ||
          b.averageImpactScore - a.averageImpactScore ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
      case 'attentionPriority':
        return (
          attentionSortScore(b) - attentionSortScore(a) ||
          b.averageImpactScore - a.averageImpactScore ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
      case 'programOrder':
        return (
          this.programOrder(a.initiative.programId) - this.programOrder(b.initiative.programId) ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
      case 'businessAreaOrder':
        return (
          this.businessAreaOrder(a.initiative.businessAreaId) -
            this.businessAreaOrder(b.initiative.businessAreaId) ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
      case 'statusOrder':
        return (
          statusOrder(a.initiative.status) - statusOrder(b.initiative.status) ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
      case 'highestImpact':
      default:
        return (
          b.averageImpactScore - a.averageImpactScore ||
          b.valueItemCount - a.valueItemCount ||
          a.initiative.title.localeCompare(b.initiative.title)
        );
    }
  }

  private programOrder(programId: string) {
    return this.programOrderById().get(programId) ?? 999;
  }

  private businessAreaOrder(areaId: string) {
    return this.areaOrderById().get(areaId) ?? 999;
  }

  private categoryOrder(categoryId: string) {
    return this.categoryOrderById().get(categoryId) ?? 999;
  }

  private blankProgramForm(): CreateProgramRequest {
    return {
      name: '',
      objective: '',
      description: '',
      businessAreaId: '',
      ownerName: '',
      sponsorName: '',
      status: 'planned',
      strategicTheme: '',
      startDate: this.isoDateOffset(0),
      endDate: this.isoDateOffset(180),
    };
  }

  private blankInitiativeForm(program?: Program): CreateInitiativeRequest {
    return {
      programId: program?.id ?? '',
      parentInitiativeId: null,
      title: '',
      shortTitle: '',
      description: '',
      initiativeType: 'enhancement',
      status: 'planned',
      businessAreaId: program?.businessAreaId ?? this.businessAreas()[0]?.id ?? '',
      sponsorName: program?.sponsorName || program?.ownerName || '',
      beneficiarySummary: '',
      startDate: program?.startDate ?? this.isoDateOffset(0),
      endDate: program?.endDate ?? this.isoDateOffset(180),
    };
  }

  private validateProgram(form: CreateProgramRequest) {
    const errors: ProgramFormErrors = {};
    if (!form.name.trim()) {
      errors.name = 'Program name is required.';
    }
    if (!form.businessAreaId) {
      errors.businessAreaId = 'Choose a business area.';
    }
    if (!form.objective?.trim()) {
      errors.objective = 'Add the business outcome or operating objective.';
    }
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      errors.dateRange = 'Start date cannot be after target end date.';
    }
    return errors;
  }

  private validateInitiative(form: CreateInitiativeRequest) {
    const errors: InitiativeFormErrors = {};
    if (!form.title.trim()) {
      errors.title = 'Initiative title is required.';
    }
    if (!form.programId) {
      errors.programId = 'Choose a program.';
    }
    if (!form.businessAreaId) {
      errors.businessAreaId = 'Choose a business area.';
    }
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      errors.dateRange = 'Start date cannot be after end date.';
    }
    return errors;
  }

  private initiativeSuggestion() {
    const program = this.programById().get(this.initiativeForm.programId);
    const parent = this.initiativeForm.parentInitiativeId
      ? this.initiativeById().get(this.initiativeForm.parentInitiativeId)
      : undefined;
    const parentOutcomeNames = parent
      ? (this.valueItemsByInitiative().get(parent.id) ?? [])
          .flatMap((item) => item.contributionClaims ?? [])
          .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
          .filter((name): name is string => Boolean(name))
      : [];
    return suggestOutcomeContributionFromValueItem(
      {
        title: this.initiativeForm.title,
        outcomeStatement: this.initiativeForm.description,
        valueCategoryName: this.areaName(this.initiativeForm.businessAreaId),
        parentOutcomeNames,
      },
      {
        programName: program?.name,
        programObjective: program?.objective,
        programBusinessAreaName: program ? this.areaName(program.businessAreaId) : undefined,
      },
      {
        initiativeTitle: this.initiativeForm.title,
        initiativeDescription: this.initiativeForm.description,
      },
    );
  }

  private isDescendant(rootId: string, candidateId: string) {
    const children = this.initiativesByParentId().get(rootId) ?? [];
    for (const child of children) {
      if (child.id === candidateId || this.isDescendant(child.id, candidateId)) {
        return true;
      }
    }
    return false;
  }

  private deriveShortTitle(title: string) {
    return title.trim().split(/\s+/).slice(0, 4).join(' ') || 'Initiative';
  }

  private dateOnly(date: Date) {
    return date.toISOString().slice(0, 10);
  }

  private isoDateOffset(days: number) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return this.dateOnly(date);
  }

  private errorMessage(error: unknown, fallback: string) {
    const payload = (
      error as { error?: { message?: string | string[]; errors?: Array<{ message?: string }> } }
    )?.error;
    if (Array.isArray(payload?.message) && payload.message.length) {
      return payload.message.join(' ');
    }
    if (typeof payload?.message === 'string' && payload.message.trim()) {
      return payload.message;
    }
    if (Array.isArray(payload?.errors) && payload.errors.length) {
      const message = payload.errors
        .map((item) => item.message)
        .filter((value): value is string => Boolean(value))
        .join(' ');
      if (message) {
        return message;
      }
    }
    const directMessage = (error as { message?: string })?.message;
    return typeof directMessage === 'string' && directMessage.trim() ? directMessage : fallback;
  }
}
