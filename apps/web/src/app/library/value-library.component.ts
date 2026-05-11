import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ValueTrakApi } from '../core/api.service';
import { ValueEntryDrawerComponent } from '../timeline/value-entry-drawer.component';
import type {
  BeneficiaryType,
  IncrementalValueItem,
  Initiative,
  Kpi,
  MeasureStyle,
  OutcomeContributionSuggestionInput,
  Program,
  QuantificationType,
  SuggestedKpi,
  SuggestedKpiDirection,
  ValueCategory,
  ValueEvidenceType,
  ValueImpactType,
  ValueSubType,
  ValueTemplate,
} from '@value-trak/types';
import {
  dateOnly,
  leadingIndicatorById,
  outcomeMetricById,
  suggestOutcomeContributionFromValueItem,
  unitLabel,
  VALUE_LIBRARY_OPERATIONAL_MAPPINGS,
} from '@value-trak/types';
import {
  LOCAL_SEARCH_DEBOUNCE_MS,
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  type HighlightSegment,
  type LocalSearchDocument,
} from '../core/search/local-search';
import { buildExecutiveValueItemRollup } from '../core/executive-value-rollups';
import {
  incrementalValueItemToValueChainLensItem,
  manufacturingValueChainBuckets,
  type ManufacturingValueChainBucketId,
  valueChainBucketForItem,
} from '../core/manufacturing-value-chain-lens';
import { buildValueItemNarrativeBrief } from '../core/roadmap-narrative-brief';
import { copyTextToClipboard } from '../core/meeting-actions';
import {
  buildExecutiveValueItemCard,
  type ExecutiveValueItemCardVm,
} from '../core/executive-briefing-view-model';

type DrawerMode = 'create' | 'edit';
type SourceFilter = 'all' | 'seeded' | 'custom';
type DomainFilter =
  | 'all'
  | 'manufacturing_operations'
  | 'manufacturing_engineering'
  | 'service_mro'
  | 'supply_chain_inventory'
  | 'customer_support';
type CatalogSort = 'relevance' | 'mostUsed' | 'recentlyUpdated' | 'alphabetical' | 'newestCustom';
type StoryReadinessFilter =
  | 'all'
  | 'ready'
  | 'forecast'
  | 'needs_evidence'
  | 'needs_validation'
  | 'at_risk';
type StoryHorizonFilter = 'all' | 'recent' | 'this_quarter' | 'upcoming';
type StoryTimingLabel = 'Recent' | 'Upcoming';
type LibraryRouteMode = 'catalog' | 'stories';

type TemplateCategoryGroup = {
  category: ValueCategory;
  templateCount: number;
  subtypeGroups: TemplateSubtypeGroup[];
};

type TemplateSubtypeGroup = {
  subType: ValueSubType;
  templates: ValueTemplate[];
};

type TemplateCatalogMetadata = {
  explicitDomainText: string;
  normalizedDomainText: string;
  searchDocument: LocalSearchDocument;
};

type ValueStoryCard = {
  item: IncrementalValueItem;
  briefing: ExecutiveValueItemCardVm;
  title: string;
  businessOutcome: string;
  program?: Program;
  initiative?: Initiative;
  programName: string;
  initiativeName: string;
  timingLabel: string;
  dateLabel: string;
  timingGroupLabel: StoryTimingLabel;
  readinessLabel: string;
  readinessKey: StoryReadinessFilter;
  readinessTone: 'good' | 'attention' | 'risk';
  horizon: StoryHorizonFilter;
  valueChainBucketId: ManufacturingValueChainBucketId;
  valueChainBucketName: string;
  kpiMetricLabel: string;
  kpiMetricIds: string[];
  valueScoreLabel: string;
  whyItMatters: string;
  leadershipAttention?: string;
  tags: string[];
  hiddenTagCount: number;
};

type ValueStoryGroup = {
  programName: string;
  program?: Program;
  cards: ValueStoryCard[];
  recentCount: number;
  upcomingCount: number;
};

type ValueStoryDrillbackContext = {
  label: string;
  detail: string;
};

type ValueStorySourceProofHandoff = {
  query: Record<string, string>;
  summary: string;
};

const MISSING_KPI_METRIC_FILTER = '__missing_kpi_metric_link__';

type TemplateDraft = {
  id?: string;
  valueCategoryId: string;
  valueSubTypeId: string;
  defaultTitle: string;
  shortTitle: string;
  defaultOutcomeStatement: string;
  defaultDescription: string;
  defaultQuantificationType: QuantificationType;
  defaultBeneficiaryType: BeneficiaryType;
  impactTypesText: string;
  evidenceType: ValueEvidenceType;
  measureStyle: MeasureStyle;
  kpiTagsText: string;
  suggestedKpisText: string;
  defaultNeedleMoverScore: number;
};

type DomainFilterOption = {
  id: DomainFilter;
  label: string;
  description: string;
  keywords: string[];
};

const DOMAIN_FILTER_OPTIONS: DomainFilterOption[] = [
  {
    id: 'all',
    label: 'All business domains',
    description: 'All reusable value patterns',
    keywords: [],
  },
  {
    id: 'manufacturing_operations',
    label: 'Manufacturing operations',
    description: 'Shop-floor, production flow, completion, WIP, schedule, and readiness patterns',
    keywords: [
      'manufacturing operations',
      'shop floor',
      'production order',
      'traveler',
      'mes status',
      'production flow',
      'completion blocker',
      'late operation',
      'production constraint',
      'production bottleneck',
      'work center',
      'dispatch',
      'schedule recovery',
      'takt',
      'line clearance',
      'wip visibility',
      'throughput confidence',
      'machine capacity',
      'machine telemetry',
      'critical machine',
      'asset health',
      'oee',
      'downtime',
      'cmms',
      'predictive maintenance',
    ],
  },
  {
    id: 'manufacturing_engineering',
    label: 'Manufacturing engineering',
    description:
      'Engineering response, MRB, routing, work instruction, tooling, and producibility patterns',
    keywords: [
      'manufacturing engineering',
      'engineering response',
      'engineering disposition',
      'mrb',
      'nonconformance disposition',
      'drawing clarification',
      'planning issue',
      'work instruction',
      'routing',
      'tooling',
      'fixture',
      'deviation',
      'waiver',
      'build break',
      'producibility',
      'manufacturing plan',
      'design for manufacturing',
      'process change',
      'plm',
      'digital thread',
    ],
  },
  {
    id: 'service_mro',
    label: 'Service / MRO',
    description:
      'AOG, maintenance, field support, repair, spares, depot, and return-to-service patterns',
    keywords: [
      'service mro',
      'mro',
      'aog',
      'aircraft on ground',
      'service bulletin',
      'field issue',
      'maintenance',
      'repair turnaround',
      'service engineering',
      'field support',
      'technical response',
      'troubleshooting',
      'maintenance planning',
      'product support',
      'depot',
      'fleet readiness',
      'return to service',
      'aog support desk',
    ],
  },
  {
    id: 'supply_chain_inventory',
    label: 'Supply chain / inventory',
    description:
      'Supplier, shortage, material readiness, inventory, kitting, warehouse, and spares patterns',
    keywords: [
      'supply chain',
      'supplier',
      'shortage',
      'material',
      'material readiness',
      'late po',
      'purchase order',
      'inventory',
      'spare parts',
      'spares',
      'stockout',
      'safety stock',
      'kitting',
      'warehouse',
      'receiving',
      'dock',
      'expedite',
      'buyer',
      'supplier quality',
      'lead time',
      'demand signal',
      'allocation',
      'part availability',
      'erp',
      'inventory spares system',
    ],
  },
  {
    id: 'customer_support',
    label: 'Customer support',
    description:
      'Customer response, support visibility, escalation, case aging, and confidence patterns',
    keywords: [
      'customer support',
      'customer',
      'support experience',
      'support confidence',
      'case',
      'case aging',
      'escalation',
      'field escalation',
      'response time',
      'average response time',
      'customer issue',
      'customer wait',
      'support resolution',
    ],
  },
];

@Component({
  selector: 'ivt-value-library',
  imports: [FormsModule, RouterLink, ValueEntryDrawerComponent],
  template: `
    <main
      class="page value-library-page"
      [class.value-catalog-page]="catalogPage()"
      [class.value-stories-page]="valueStoriesPage()"
    >
      <section class="page-heading library-heading">
        <div class="library-title-line">
          <span class="eyebrow">{{ pageEyebrow() }}</span>
          <h1>{{ pageTitle() }}</h1>
          <span class="compact-heading-context">{{ pageSummary() }}</span>
        </div>
        @if (catalogPage()) {
          <button
            type="button"
            class="secondary-action compact-action manage-template-action"
            (click)="openTemplateDrawer('create')"
          >
            Create pattern
          </button>
        }
      </section>

      @if (valueStoriesPage()) {
        <section class="value-story-inventory" aria-label="Incremental Value Item inventory">
          <header class="story-inventory-header">
            <div>
              <p class="eyebrow">Incremental value gains</p>
              <h2>Value Items delivered or coming next</h2>
              <p>{{ storyInventorySummary() }}</p>
            </div>
            <span class="count-summary"
              >{{ filteredValueStoryCards().length }} of {{ valueItems().length }} Value Items</span
            >
          </header>

          <form
            class="story-filter-bar"
            aria-label="Value Item filters"
            (ngSubmit)="$event.preventDefault()"
          >
            <input
              class="library-search"
              [class.searching]="searchSettling()"
              type="search"
              [ngModel]="searchInput()"
              (ngModelChange)="setSearch($event)"
              name="storySearch"
              placeholder="Search Value Items, Programs, Initiatives, KPI / Metric, or source proof"
            />
            <select
              class="filter-pill-select"
              name="storyProgramFilter"
              [ngModel]="storyProgramFilter()"
              (ngModelChange)="storyProgramFilter.set($event)"
            >
              <option value="">Portfolio / all Programs</option>
              @for (program of storyProgramOptions(); track program.id) {
                <option [value]="program.id">{{ program.name }}</option>
              }
            </select>
            <select
              class="filter-pill-select"
              name="storyHorizonFilter"
              [ngModel]="storyHorizonFilter()"
              (ngModelChange)="storyHorizonFilter.set($event)"
            >
              <option value="all">Recent and Upcoming</option>
              <option value="recent">Recent</option>
              <option value="upcoming">Upcoming</option>
            </select>
            <select
              class="filter-pill-select"
              name="storyKpiFilter"
              [ngModel]="storyKpiFilter()"
              (ngModelChange)="storyKpiFilter.set($event)"
            >
              <option value="">All KPI / Metrics</option>
              <option [value]="missingKpiMetricFilterValue">
                Missing KPI / Metric link
              </option>
              @for (kpi of storyKpiOptions(); track kpi.id) {
                <option [value]="kpi.id">{{ kpi.name }}</option>
              }
            </select>
            @if (hasActiveStoryFilters()) {
              <button type="button" class="text-button" (click)="clearStoryFilters()">
                Clear filters
              </button>
            }
          </form>

          @if (valueStorySearchContext(); as searchContext) {
            <p class="story-search-context" aria-live="polite">{{ searchContext }}</p>
          }

          @if (missingKpiMetricBriefingReadinessQuery(); as query) {
            <section
              class="value-story-drillback-context"
              aria-label="Briefing Readiness handoff"
            >
              <div>
                <span>Briefing readiness handoff</span>
                <strong>Focus the KPI / Metric cleanup checklist</strong>
                <p>
                  Open Briefing Readiness for the visible Value Items that still need source-owned
                  metric linkage.
                </p>
              </div>
              <a
                class="secondary-action compact-action"
                routerLink="/outcome-mapping"
                [queryParams]="query"
              >
                Review these gaps
              </a>
            </section>
          }

          @if (machineSourceProofBriefingReadinessHandoff(); as handoff) {
            <section
              class="value-story-drillback-context"
              aria-label="Machine source proof handoff"
            >
              <div>
                <span>Machine proof handoff</span>
                <strong>Focus machine source-proof cleanup</strong>
                <p>{{ handoff.summary }}</p>
              </div>
              <a
                class="secondary-action compact-action"
                routerLink="/outcome-mapping"
                [queryParams]="handoff.query"
              >
                Review machine proof
              </a>
            </section>
          }

          @if (valueStoryDrillbackContext(); as context) {
            <section class="value-story-drillback-context" aria-label="Value Item route context">
              <div>
                <span>Current drillback context</span>
                <strong>{{ context.label }}</strong>
                <p>{{ context.detail }}</p>
              </div>
              <button type="button" class="text-button" (click)="clearStoryRouteContext()">
                Show all Value Items
              </button>
            </section>
          }

          <section class="value-story-groups" aria-label="Value Items grouped by Program">
            @for (group of valueStoryGroups(); track group.programName) {
              <section class="value-story-group">
                <header class="value-story-group-header">
                  <div>
                    <span>Program</span>
                    <strong>{{ group.programName }}</strong>
                  </div>
                  <p>
                    {{ group.cards.length }} Value Items / {{ group.recentCount }} recent /
                    {{ group.upcomingCount }} upcoming
                  </p>
                </header>
                <div class="value-story-card-grid">
                  @for (card of group.cards; track card.item.id) {
                    <article
                      class="value-story-card executive-card"
                      [attr.data-readiness]="card.readinessTone"
                    >
                      <header class="executive-card-header">
                        <div class="executive-card-identity">
                          <p class="story-card-context executive-card-eyebrow">
                            Value Item / {{ card.timingGroupLabel }}
                          </p>
                          <h3 class="executive-card-title">{{ card.title }}</h3>
                        </div>
                        <div class="story-card-status-stack">
                          <span
                            class="trust-chip executive-card-status"
                            [attr.data-status]="card.briefing.statusTone"
                          >
                            {{ card.readinessLabel }}
                          </span>
                          <span class="value-score-badge">{{ card.valueScoreLabel }}</span>
                        </div>
                      </header>
                      <p class="story-card-outcome executive-card-business-value">
                        {{ card.businessOutcome }}
                      </p>
                      <p class="story-card-why executive-card-consequence">
                        <strong>Why it matters</strong>
                        {{ card.whyItMatters }}
                      </p>
                      @if (card.leadershipAttention) {
                        <p class="story-card-attention executive-card-attention">
                          <strong>Leadership attention</strong>
                          {{ card.leadershipAttention }}
                        </p>
                      }
                      <div class="story-card-scan executive-card-cues">
                        <span class="executive-card-cue executive-card-cue--wide">
                          <strong>Hierarchy</strong>
                          {{
                            card.briefing.hierarchyLabel ||
                              card.programName + ' / ' + card.initiativeName
                          }}
                        </span>
                        <span class="executive-card-cue">
                          <strong>Timing</strong>
                          {{ card.briefing.timingStatusLabel || card.dateLabel }}
                        </span>
                        <span class="executive-card-cue">
                          <strong>KPI / Metric source signal</strong>
                          {{ card.briefing.kpiMetricCueLabel || card.kpiMetricLabel }}
                        </span>
                      </div>
                      <footer>
                        @if (card.program; as program) {
                          <a
                            class="secondary-action compact-action"
                            [routerLink]="['/programs', program.id]"
                            [queryParams]="valueStoryProgramQuery(card)"
                            fragment="program-value-proof"
                          >
                            Open program
                          </a>
                        }
                        @if (card.initiative; as initiative) {
                          <a
                            class="secondary-action compact-action"
                            routerLink="/initiatives"
                            [queryParams]="valueStoryInitiativeQuery(card)"
                          >
                            Open Initiative
                          </a>
                        }
                        <button
                          type="button"
                          class="text-button"
                          (click)="copyValueStoryBrief(card)"
                        >
                          {{ copiedValueItemId() === card.item.id ? 'Brief copied' : 'Copy brief' }}
                        </button>
                      </footer>
                      <details class="story-card-detail">
                        <summary>Contributor detail</summary>
                        <div class="story-card-tags" aria-label="Additional value context">
                          <span>{{ card.readinessLabel }}</span>
                          <span>{{ card.valueChainBucketName }}</span>
                          @for (tag of card.tags; track tag) {
                            <span>{{ tag }}</span>
                          }
                          @if (card.hiddenTagCount > 0) {
                            <span>+{{ card.hiddenTagCount }} more</span>
                          }
                        </div>
                        <p>
                          {{
                            card.item.evidenceSummary ||
                              'Attach source evidence before treating this as a fully briefable Value Item.'
                          }}
                        </p>
                        <p>
                          {{
                            card.item.technicalInputSummary ||
                              card.item.notes ||
                              'No additional contributor context is attached yet.'
                          }}
                        </p>
                      </details>
                    </article>
                  }
                </div>
              </section>
            } @empty {
              <div class="empty-state library-empty-state">
                <strong>No Value Items match this lens.</strong>
                <p>
                  No Program, Initiative, Value Item, KPI / Metric, source proof, or evidence
                  context in this inventory matches the current filter. Try AOG Support Desk,
                  return-to-service, Supplier Portal, MRB, Machine Telemetry, CMMS, maintenance
                  work orders, or clear filters before adding a Value Item from the relevant
                  Program or Initiative.
                </p>
                @if (hasActiveStoryFilters()) {
                  <button
                    type="button"
                    class="secondary-action compact-action"
                    (click)="clearStoryFilters()"
                  >
                    Clear filters
                  </button>
                }
              </div>
            }
          </section>
        </section>
      }

      @if (catalogPage()) {
        <section
          class="library-template-catalog catalog-page-open"
          aria-label="Reusable pattern catalog"
        >
          <header class="template-catalog-header">
            <span>Reusable pattern catalog</span>
            <strong>{{ totalTemplates() }} templates for new value stories</strong>
          </header>

          <section class="library-layout">
            <aside
              class="category-list taxonomy-panel"
              aria-label="Reusable value pattern taxonomy"
            >
              <button
                type="button"
                class="taxonomy-all"
                [class.active]="selectedCategoryIds().size === 0"
                (click)="clearCategorySelection()"
              >
                <span class="taxonomy-label" title="All reusable value patterns"
                  >All value patterns</span
                >
                <span class="taxonomy-count">{{ totalTemplates() }}</span>
              </button>

              @for (category of categories(); track category.id) {
                <section
                  class="taxonomy-group"
                  [class.active-group]="isCategorySelected(category.id)"
                >
                  <div
                    role="button"
                    tabindex="0"
                    class="taxonomy-category-row"
                    [class.active]="isCategorySelected(category.id) && !selectedSubTypeId()"
                    [style.--category-color]="category.colorToken"
                    (click)="toggleCategory(category.id)"
                    (keydown.enter)="toggleCategory(category.id)"
                    (keydown.space)="toggleCategory(category.id); $event.preventDefault()"
                    [attr.aria-expanded]="!isCategoryCollapsed(category.id)"
                  >
                    <span class="taxonomy-accent"></span>
                    <span
                      class="chevron"
                      [class.collapsed]="isCategoryCollapsed(category.id)"
                      aria-hidden="true"
                    ></span>
                    <span class="taxonomy-label" [title]="category.categoryName">
                      {{ displayCategoryName(category) }}
                    </span>
                    <span class="taxonomy-count">{{ categoryTemplateCount(category.id) }}</span>
                  </div>

                  @if (!isCategoryCollapsed(category.id)) {
                    <div class="taxonomy-subtypes">
                      @for (subType of subTypesForCategory(category.id); track subType.id) {
                        <button
                          type="button"
                          class="taxonomy-subtype-row"
                          [class.active]="selectedSubTypeId() === subType.id"
                          (click)="selectSubType(category.id, subType.id)"
                        >
                          <span class="taxonomy-label" [title]="subType.subtypeName">
                            {{ displaySubTypeName(subType) }}
                          </span>
                          <span class="taxonomy-count">{{ subtypeTemplateCount(subType.id) }}</span>
                        </button>
                      }
                    </div>
                  }
                </section>
              }
            </aside>

            <section class="library-main" aria-label="Reusable value pattern catalog">
              <form
                class="library-filter-bar"
                aria-label="Value pattern filters"
                (ngSubmit)="$event.preventDefault()"
              >
                <input
                  class="library-search"
                  [class.searching]="searchSettling()"
                  type="search"
                  [ngModel]="searchInput()"
                  (ngModelChange)="setSearch($event)"
                  name="search"
                  placeholder="Search value patterns, outcome examples, KPI tags, evidence cues, or domain"
                />
                <div class="filter-pill-row">
                  <select
                    class="filter-pill-select"
                    name="categoryFilter"
                    [ngModel]="singleSelectedCategoryId()"
                    (ngModelChange)="selectCategory($event)"
                  >
                    <option value="">
                      {{
                        selectedCategoryIds().size > 1
                          ? selectedCategoryIds().size + ' domains'
                          : 'All value domains'
                      }}
                    </option>
                    @for (category of categories(); track category.id) {
                      <option [value]="category.id">{{ displayCategoryName(category) }}</option>
                    }
                  </select>
                  <select
                    class="filter-pill-select"
                    name="subtypeFilter"
                    [ngModel]="selectedSubTypeId()"
                    (ngModelChange)="selectSubType(singleSelectedCategoryId(), $event)"
                  >
                    <option value="">All pattern types</option>
                    @for (subType of visibleSubtypeOptions(); track subType.id) {
                      <option [value]="subType.id">{{ displaySubTypeName(subType) }}</option>
                    }
                  </select>
                  <select
                    class="filter-pill-select"
                    name="kpiTagFilter"
                    [ngModel]="kpiTagFilter()"
                    (ngModelChange)="kpiTagFilter.set($event)"
                  >
                    <option value="">Any KPI tag</option>
                    @for (tag of kpiTags(); track tag) {
                      <option [value]="tag">{{ tag }}</option>
                    }
                  </select>
                  <select
                    class="filter-pill-select domain-filter"
                    name="domainFilter"
                    [ngModel]="domainFilter()"
                    (ngModelChange)="domainFilter.set($event)"
                  >
                    @for (domain of domainFilterOptions; track domain.id) {
                      <option [value]="domain.id">{{ domain.label }}</option>
                    }
                  </select>
                  <select
                    class="filter-pill-select source-filter"
                    name="sourceFilter"
                    [ngModel]="sourceFilter()"
                    (ngModelChange)="sourceFilter.set($event)"
                  >
                    <option value="all">All examples</option>
                    <option value="seeded">Seeded examples</option>
                    <option value="custom">Custom patterns</option>
                  </select>
                  <select
                    class="filter-pill-select sort-filter"
                    name="sortBy"
                    [ngModel]="sortBy()"
                    (ngModelChange)="sortBy.set($event)"
                  >
                    <option value="relevance">Most relevant</option>
                    <option value="mostUsed">Most used</option>
                    <option value="recentlyUpdated">Recently updated</option>
                    <option value="alphabetical">Alphabetical</option>
                    <option value="newestCustom">Newest custom</option>
                  </select>
                </div>
                <button type="button" class="text-button" (click)="clearFilters()">Clear</button>
                <span class="count-summary"
                  >{{ filteredTemplates().length }} of {{ totalTemplates() }} patterns</span
                >
              </form>

              <section class="catalog-results-layout">
                <section class="catalog-results" aria-label="Value pattern results">
                  @for (group of groupedTemplates(); track group.category.id) {
                    <section
                      class="result-category-group"
                      [style.--category-color]="categoryColor(group.category.id)"
                    >
                      <header class="result-category-header">
                        <span>{{ displayCategoryName(group.category) }}</span>
                        <strong>{{ group.templateCount }}</strong>
                      </header>
                      @for (subtypeGroup of group.subtypeGroups; track subtypeGroup.subType.id) {
                        <section class="result-subtype-group">
                          <header class="result-subtype-header">
                            <span>{{ displaySubTypeName(subtypeGroup.subType) }}</span>
                            <strong>{{ subtypeGroup.templates.length }}</strong>
                          </header>
                          @for (template of subtypeGroup.templates; track template.id) {
                            <article
                              class="template-result-row"
                              tabindex="0"
                              [class.selected]="previewTemplateId() === template.id"
                              [style.--category-color]="categoryColor(template.valueCategoryId)"
                              (click)="selectPreviewTemplate(template)"
                              (keydown.enter)="selectPreviewTemplate(template)"
                            >
                              <span class="result-accent" aria-hidden="true"></span>
                              <div class="result-main">
                                <div class="result-title-line">
                                  <h3 [title]="template.defaultTitle">
                                    @for (
                                      segment of highlightTemplateText(templateTitle(template));
                                      track $index
                                    ) {
                                      @if (segment.match) {
                                        <mark>{{ segment.text }}</mark>
                                      } @else {
                                        {{ segment.text }}
                                      }
                                    }
                                  </h3>
                                </div>
                                <p class="result-context">
                                  Best fit:
                                  @for (
                                    segment of highlightTemplateText(
                                      templateBestFitDomain(template)
                                    );
                                    track $index
                                  ) {
                                    @if (segment.match) {
                                      <mark>{{ segment.text }}</mark>
                                    } @else {
                                      {{ segment.text }}
                                    }
                                  }
                                </p>
                                <p class="result-outcome">
                                  <span class="outcome-label">Example outcome</span>
                                  @for (
                                    segment of highlightTemplateText(
                                      template.defaultOutcomeStatement
                                    );
                                    track $index
                                  ) {
                                    @if (segment.match) {
                                      <mark>{{ segment.text }}</mark>
                                    } @else {
                                      {{ segment.text }}
                                    }
                                  }
                                </p>
                                <div class="result-pattern-scan" aria-label="Pattern scan details">
                                  <span>
                                    <strong>Domain</strong>
                                    @for (
                                      segment of highlightTemplateText(
                                        templateBestFitDomain(template)
                                      );
                                      track $index
                                    ) {
                                      @if (segment.match) {
                                        <mark>{{ segment.text }}</mark>
                                      } @else {
                                        {{ segment.text }}
                                      }
                                    }
                                  </span>
                                  <span>
                                    <strong>KPI tags</strong>
                                    @for (
                                      segment of highlightTemplateText(
                                        templateKpiTagSummary(template)
                                      );
                                      track $index
                                    ) {
                                      @if (segment.match) {
                                        <mark>{{ segment.text }}</mark>
                                      } @else {
                                        {{ segment.text }}
                                      }
                                    }
                                  </span>
                                  <span>
                                    <strong>Evidence</strong>
                                    @for (
                                      segment of highlightTemplateText(
                                        templateEvidenceCue(template)
                                      );
                                      track $index
                                    ) {
                                      @if (segment.match) {
                                        <mark>{{ segment.text }}</mark>
                                      } @else {
                                        {{ segment.text }}
                                      }
                                    }
                                  </span>
                                </div>
                                <div class="result-meta-line" aria-label="Pattern metadata">
                                  @if (template.isSeeded === false) {
                                    <span>Custom</span>
                                  }
                                  <span>{{ compactOutcomeMapping(template) }}</span>
                                </div>
                              </div>
                              <div class="result-actions" (click)="$event.stopPropagation()">
                                <button
                                  type="button"
                                  class="primary-action quick-use-action"
                                  (click)="openCreateValue(template)"
                                >
                                  Use this pattern
                                </button>
                                <details class="card-admin-menu row-manage-menu">
                                  <summary aria-label="Pattern upkeep actions">...</summary>
                                  <div>
                                    <button
                                      type="button"
                                      (click)="
                                        openTemplateDrawer(
                                          'edit',
                                          template.valueCategoryId,
                                          template
                                        )
                                      "
                                    >
                                      Edit pattern
                                    </button>
                                    <button type="button" (click)="duplicateTemplate(template)">
                                      Duplicate pattern
                                    </button>
                                  </div>
                                </details>
                              </div>
                            </article>
                          }
                        </section>
                      }
                    </section>
                  } @empty {
                    <div class="empty-state library-empty-state">
                      <strong>No reusable value patterns match this lens.</strong>
                      <p>{{ emptyStateGuidance() }}</p>
                      @if (hasActiveFilters()) {
                        <button
                          type="button"
                          class="secondary-action compact-action"
                          (click)="clearFilters()"
                        >
                          Clear filters
                        </button>
                      }
                    </div>
                  }
                </section>

                <aside class="template-preview-panel" aria-label="Selected value pattern details">
                  @if (previewTemplate(); as template) {
                    <div
                      class="preview-panel-inner"
                      [style.--category-color]="categoryColor(template.valueCategoryId)"
                    >
                      <header class="preview-header">
                        <span class="preview-accent" aria-hidden="true"></span>
                        <div>
                          <p class="preview-kicker">
                            {{ templateBestFitDomain(template) }}
                          </p>
                          <h2>{{ templateTitle(template) }}</h2>
                        </div>
                        <span class="source-badge" [class.custom]="template.isSeeded === false">
                          {{ template.isSeeded === false ? 'Custom pattern' : 'Seeded pattern' }}
                        </span>
                      </header>

                      <section class="preview-section">
                        <h3>Example outcome statement</h3>
                        <p>{{ template.defaultOutcomeStatement }}</p>
                      </section>

                      <section class="preview-briefing-strip" aria-label="Briefing fit summary">
                        @for (item of templateBriefingFit(template); track item.label) {
                          <div class="preview-briefing-item">
                            <span>{{ item.label }}</span>
                            <strong>{{ item.value }}</strong>
                          </div>
                        }
                      </section>

                      <section class="preview-section">
                        <h3>Where this pattern fits</h3>
                        <div class="preview-chip-grid">
                          <span class="metadata-chip"
                            >Domain: {{ templateBestFitDomain(template) }}</span
                          >
                          <span class="metadata-chip">{{
                            displayCategoryNameById(template.valueCategoryId)
                          }}</span>
                          <span class="metadata-chip">{{
                            displaySubTypeNameById(template.valueSubTypeId)
                          }}</span>
                        </div>
                      </section>

                      @if (templateDescription(template)) {
                        <section class="preview-section">
                          <h3>Contributor guidance</h3>
                          <p>{{ templateDescription(template) }}</p>
                        </section>
                      }

                      <section class="preview-section">
                        <h3>Readiness and evidence expectations</h3>
                        <p>{{ templateEvidenceDetail(template) }}</p>
                        <div class="preview-chip-grid">
                          <span class="metadata-chip">{{ templateEvidenceCue(template) }}</span>
                          @for (impact of templateImpactTypes(template); track impact) {
                            <span class="metadata-chip">{{ impact }}</span>
                          }
                          <span class="metadata-chip">{{
                            template.measureStyle ?? 'Narrative'
                          }}</span>
                        </div>
                      </section>

                      <section class="preview-section">
                        <h3>KPI tags and supported measures</h3>
                        <p class="mapping-summary">
                          {{ compactOutcomeMapping(template) }}.
                          {{ compactIndicatorMapping(template) }}.
                          {{ compactAttributionMapping(template) }}.
                        </p>
                        <div class="preview-chip-grid">
                          @for (tag of templateKpiTags(template); track tag) {
                            <span class="tag-chip">{{ tag }}</span>
                          }
                        </div>
                        <div class="preview-kpi-list">
                          @for (
                            kpi of templateSuggestedKpis(template);
                            track kpi.key || kpi.label
                          ) {
                            <div class="preview-kpi-item">
                              <strong>{{ kpi.label }}</strong>
                              <span>{{ kpi.unitOfMeasure }} / {{ kpi.direction }}</span>
                            </div>
                          } @empty {
                            @for (tag of templateKpiTags(template); track tag) {
                              <span class="tag-chip">{{ tag }}</span>
                            }
                          }
                        </div>
                      </section>

                      <footer class="preview-actions">
                        <button
                          type="button"
                          class="primary-action"
                          (click)="openCreateValue(template)"
                        >
                          Use this pattern
                        </button>
                        <details class="card-admin-menu preview-manage-menu">
                          <summary aria-label="Pattern upkeep actions">...</summary>
                          <div>
                            <button
                              type="button"
                              (click)="
                                openTemplateDrawer('edit', template.valueCategoryId, template)
                              "
                            >
                              Edit pattern
                            </button>
                            <button type="button" (click)="duplicateTemplate(template)">
                              Duplicate pattern
                            </button>
                          </div>
                        </details>
                      </footer>
                    </div>
                  } @else {
                    <div class="empty-state">
                      Select a reusable value pattern to preview outcome language, measure tags, and
                      evidence expectations.
                    </div>
                  }
                </aside>
              </section>
            </section>
          </section>
        </section>
      }

      @if (templateDrawerOpen()) {
        <div class="modal-backdrop" (click)="closeTemplateDrawer()"></div>
        <aside
          class="library-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Value pattern editor"
        >
          <header>
            <div>
              <p class="eyebrow">
                {{
                  drawerMode() === 'create' ? 'New reusable value pattern' : 'Edit value pattern'
                }}
              </p>
              <h2>{{ templateDraft.defaultTitle || 'Reusable value pattern' }}</h2>
            </div>
            <button type="button" class="icon-button" (click)="closeTemplateDrawer()">Close</button>
          </header>

          <form class="value-create-form template-editor-form" (ngSubmit)="saveTemplate()">
            <div class="form-grid">
              <label>
                Value domain
                <select
                  name="templateCategory"
                  [ngModel]="templateDraft.valueCategoryId"
                  (ngModelChange)="setTemplateCategory($event)"
                >
                  @for (category of categories(); track category.id) {
                    <option [value]="category.id">{{ category.categoryName }}</option>
                  }
                </select>
              </label>
              <label>
                Pattern type
                <select name="templateSubtype" [(ngModel)]="templateDraft.valueSubTypeId">
                  @for (
                    subType of subTypesForCategory(templateDraft.valueCategoryId);
                    track subType.id
                  ) {
                    <option [value]="subType.id">{{ subType.subtypeName }}</option>
                  }
                </select>
              </label>
            </div>

            <details class="inline-create-panel">
              <summary>Add value domain or pattern type</summary>
              <div class="form-grid">
                <label>
                  Value domain name
                  <input name="newCategoryName" [(ngModel)]="newCategoryName" />
                </label>
                <label>
                  Compact name
                  <input name="newCategoryShortName" [(ngModel)]="newCategoryShortName" />
                </label>
                <button type="button" class="secondary-action" (click)="createCategory()">
                  Add domain
                </button>
              </div>
              <div class="form-grid">
                <label>
                  Pattern type name
                  <input name="newSubtypeName" [(ngModel)]="newSubtypeName" />
                </label>
                <label>
                  Compact name
                  <input name="newSubtypeShortName" [(ngModel)]="newSubtypeShortName" />
                </label>
                <button type="button" class="secondary-action" (click)="createSubType()">
                  Add pattern type
                </button>
              </div>
            </details>

            <label>
              Pattern title
              <input name="templateTitle" [(ngModel)]="templateDraft.defaultTitle" />
            </label>
            <label>
              Compact pattern title
              <input name="templateShortTitle" [(ngModel)]="templateDraft.shortTitle" />
            </label>
            <label>
              Example outcome statement
              <textarea
                name="templateOutcome"
                [(ngModel)]="templateDraft.defaultOutcomeStatement"
                rows="3"
              ></textarea>
            </label>
            <label>
              Contributor guidance
              <textarea
                name="templateDescription"
                [(ngModel)]="templateDraft.defaultDescription"
                rows="2"
              ></textarea>
            </label>

            <div class="form-grid">
              <label>
                Suggested evidence type
                <select name="templateEvidence" [(ngModel)]="templateDraft.evidenceType">
                  @for (type of evidenceTypes; track type) {
                    <option [value]="type">{{ type }}</option>
                  }
                </select>
              </label>
              <label>
                Evidence measure style
                <select name="templateMeasure" [(ngModel)]="templateDraft.measureStyle">
                  @for (style of measureStyles; track style) {
                    <option [value]="style">{{ style }}</option>
                  }
                </select>
              </label>
            </div>

            <div class="form-grid">
              <label>
                Business impact tags
                <input name="templateImpactTypes" [(ngModel)]="templateDraft.impactTypesText" />
              </label>
              <label>
                KPI tags / measure families
                <input name="templateKpiTags" [(ngModel)]="templateDraft.kpiTagsText" />
              </label>
            </div>

            <label>
              Suggested KPI examples
              <textarea
                name="templateSuggestedKpis"
                [(ngModel)]="templateDraft.suggestedKpisText"
                rows="4"
                placeholder="Cycle time reduction | days | decrease"
              ></textarea>
            </label>

            @if (templateError()) {
              <p class="edit-error">{{ templateError() }}</p>
            }

            <footer>
              <span class="source-badge" [class.custom]="editingTemplate()?.isSeeded === false">
                {{
                  editingTemplate()?.isSeeded === false
                    ? 'Custom pattern'
                    : 'Seeded pattern version'
                }}
              </span>
              <button type="button" class="secondary-action" (click)="closeTemplateDrawer()">
                Cancel
              </button>
              <button type="submit" class="primary-action" [disabled]="savingTemplate()">
                {{ savingTemplate() ? 'Saving' : 'Save pattern' }}
              </button>
            </footer>
          </form>
        </aside>
      }

      @if (selectedTemplate(); as template) {
        <ivt-value-entry-drawer
          [programs]="valueDrawerPrograms()"
          [initiatives]="valueDrawerInitiatives()"
          [categories]="categories()"
          [subTypes]="subTypes()"
          [templates]="templates()"
          [kpis]="kpis()"
          [selectedInitiativeId]="valueDrawerSelectedInitiativeId()"
          [selectedDate]="valueDrawerDate()"
          [sourceTemplateId]="template.id"
          [requireExplicitInitiativeSelection]="!valueDrawerSelectedInitiativeId()"
          [contextLabel]="valueDrawerContextLabel(template)"
          [contextHelperText]="valueDrawerContextHelperText(template)"
          [outcomeContext]="valueDrawerOutcomeContext(template)"
          (closed)="closeCreateValue()"
          (saved)="handleValueSaved()"
          (savedAndContinue)="handleValueSavedAndContinue()"
        ></ivt-value-entry-drawer>
      }
    </main>
  `,
})
export class ValueLibraryComponent implements OnDestroy {
  private readonly api = inject(ValueTrakApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly evidenceTypes: ValueEvidenceType[] = [
    'Forecast',
    'Realized',
    'Estimated',
    'Qualitative Proof',
  ];
  protected readonly measureStyles: MeasureStyle[] = [
    'Quantified',
    'Partially Quantified',
    'Narrative',
  ];

  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly subTypes = signal<ValueSubType[]>([]);
  protected readonly templates = signal<ValueTemplate[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly programs = signal<
    Array<Program & { valueItemCount: number; averageImpactScore: number }>
  >([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly kpis = signal<Kpi[]>([]);

  protected readonly selectedCategoryIds = signal(new Set<string>());
  protected readonly selectedSubTypeId = signal('');
  protected readonly collapsedCategories = signal(new Set<string>());
  protected readonly selectedPreviewTemplateId = signal('');
  protected readonly selectedTemplate = signal<ValueTemplate | null>(null);
  protected readonly valueDrawerDate = signal(todayDate());
  protected readonly libraryContextProgramId = signal('');
  protected readonly libraryContextInitiativeId = signal('');
  protected readonly libraryContextValueItemIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly libraryContextTiming = signal<StoryHorizonFilter>('all');
  protected readonly selectedValueInitiativeId = signal<string | null>(null);
  protected readonly templateDrawerOpen = signal(false);
  protected readonly drawerMode = signal<DrawerMode>('create');
  protected readonly editingTemplate = signal<ValueTemplate | null>(null);
  protected readonly savingTemplate = signal(false);
  protected readonly templateError = signal('');
  protected readonly searchInput = signal('');
  protected readonly searchQuery = signal('');
  protected readonly searchSettling = signal(false);
  protected readonly kpiTagFilter = signal('');
  protected readonly domainFilter = signal<DomainFilter>('all');
  protected readonly sourceFilter = signal<SourceFilter>('all');
  protected readonly sortBy = signal<CatalogSort>('relevance');
  protected readonly storyProgramFilter = signal('');
  protected readonly storyValueChainFilter = signal<ManufacturingValueChainBucketId | ''>('');
  protected readonly storyReadinessFilter = signal<StoryReadinessFilter>('all');
  protected readonly storyHorizonFilter = signal<StoryHorizonFilter>('all');
  protected readonly storyKpiFilter = signal('');
  protected readonly copiedValueItemId = signal('');
  protected readonly routeMode = signal<LibraryRouteMode>('catalog');
  protected readonly domainFilterOptions = DOMAIN_FILTER_OPTIONS;
  protected readonly valueChainBuckets = manufacturingValueChainBuckets();
  protected readonly missingKpiMetricFilterValue = MISSING_KPI_METRIC_FILTER;

  protected newCategoryName = '';
  protected newCategoryShortName = '';
  protected newSubtypeName = '';
  protected newSubtypeShortName = '';
  protected templateDraft: TemplateDraft = this.emptyTemplateDraft();

  protected readonly totalTemplates = computed(() => this.templates().length);
  protected readonly catalogPage = computed(() => this.routeMode() === 'catalog');
  protected readonly valueStoriesPage = computed(() => this.routeMode() === 'stories');
  protected readonly pageEyebrow = computed(() =>
    this.valueStoriesPage() ? 'Incremental value inventory' : 'Reusable value catalog',
  );
  protected readonly pageTitle = computed(() =>
    this.valueStoriesPage() ? 'Value Items' : 'Value Library',
  );
  protected readonly kpiTags = computed(() =>
    Array.from(new Set(this.templates().flatMap((template) => template.kpiTags ?? []))).sort(),
  );
  protected readonly catalogSummary = computed(() => {
    const categoryCount = this.categories().length;
    return `${this.totalTemplates()} reusable patterns | ${categoryCount} domains`;
  });
  protected readonly pageSummary = computed(() =>
    this.valueStoriesPage() ? this.storyInventorySummary() : this.catalogSummary(),
  );
  protected readonly programsById = computed(
    () => new Map(this.programs().map((program) => [program.id, program])),
  );
  protected readonly initiativesById = computed(
    () => new Map(this.initiatives().map((initiative) => [initiative.id, initiative])),
  );
  protected readonly categoriesById = computed(
    () => new Map(this.categories().map((category) => [category.id, category])),
  );
  protected readonly subTypesById = computed(
    () => new Map(this.subTypes().map((subType) => [subType.id, subType])),
  );
  protected readonly kpisById = computed(() => new Map(this.kpis().map((kpi) => [kpi.id, kpi])));
  protected readonly subTypesByCategoryId = computed(() =>
    groupItemsBy(this.subTypes(), (subType) => subType.valueCategoryId),
  );
  protected readonly templateCountsByCategoryId = computed(() =>
    countItemsBy(this.templates(), (template) => template.valueCategoryId),
  );
  protected readonly templateCountsBySubTypeId = computed(() =>
    countItemsBy(this.templates(), (template) => template.valueSubTypeId),
  );
  private readonly templateCatalogMetadataById = computed(() => {
    const metadataById = new Map<string, TemplateCatalogMetadata>();
    for (const template of this.templates()) {
      const explicitDomainText = this.buildTemplateExplicitDomainText(template);
      const normalizedDomainText = normalizeSearchText(explicitDomainText);
      metadataById.set(template.id, {
        explicitDomainText,
        normalizedDomainText,
        searchDocument: this.buildTemplateSearchDocument(template, normalizedDomainText),
      });
    }
    return metadataById;
  });
  protected readonly storyProgramOptions = computed(() => {
    const programIds = new Set(
      this.valueItems()
        .map((item) => this.initiativeForValueItem(item)?.programId)
        .filter((id): id is string => Boolean(id)),
    );
    return this.programs().filter((program) => programIds.has(program.id));
  });
  protected readonly storyKpiOptions = computed(() => {
    const options = new Map<string, string>();
    for (const card of this.valueStoryCards()) {
      for (const id of card.kpiMetricIds) {
        if (id) {
          options.set(id, this.kpisById().get(id)?.kpiName ?? id);
        }
      }
    }
    return Array.from(options, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  });
  protected readonly valueStoryCards = computed(() =>
    this.valueItems().map((item) => this.valueStoryCard(item)),
  );
  protected readonly filteredValueStoryCards = computed(() => {
    const query = this.searchQuery().trim();
    const contextProgramId = this.libraryContextProgramId();
    const contextInitiativeId = this.libraryContextInitiativeId();
    const contextValueItemIds = this.libraryContextValueItemIds();
    const contextTiming = this.libraryContextTiming();
    const programFilter = this.storyProgramFilter();
    const valueChainFilter = this.storyValueChainFilter();
    const readinessFilter = this.storyReadinessFilter();
    const horizonFilter = this.storyHorizonFilter();
    const kpiFilter = this.storyKpiFilter();
    const matches = this.valueStoryCards().filter(
      (card) =>
        (!contextProgramId || card.program?.id === contextProgramId) &&
        (!contextInitiativeId || card.item.initiativeId === contextInitiativeId) &&
        (!contextValueItemIds.size || contextValueItemIds.has(card.item.id)) &&
        this.valueStoryMatchesHorizon(card, contextTiming) &&
        (!programFilter || card.program?.id === programFilter) &&
        (!valueChainFilter || card.valueChainBucketId === valueChainFilter) &&
        (readinessFilter === 'all' || card.readinessKey === readinessFilter) &&
        this.valueStoryMatchesHorizon(card, horizonFilter) &&
        this.valueStoryMatchesKpiFilter(card, kpiFilter),
    );
    const searched = query
      ? rankSearchDocuments(query, matches, (card) => this.valueStorySearchDocument(card)).map(
          (result) => result.item,
        )
      : matches;
    return searched.sort((a, b) => this.valueStorySortDate(a, b));
  });
  protected readonly missingKpiMetricBriefingReadinessQuery = computed(() => {
    if (this.storyKpiFilter() !== MISSING_KPI_METRIC_FILTER) {
      return null;
    }
    const valueItemIds = this.filteredValueStoryCards().map((card) => card.item.id);
    if (!valueItemIds.length) {
      return null;
    }
    return stripValueStoryQuery({
      focusSource: 'value-stories',
      valueItemIds: valueItemIds.join(','),
    });
  });
  protected readonly machineSourceProofBriefingReadinessHandoff =
    computed<ValueStorySourceProofHandoff | null>(() => {
      if (
        !this.valueStoriesPage() ||
        this.storyKpiFilter() === MISSING_KPI_METRIC_FILTER ||
        !this.isMachineReadinessSourceProofQuery(this.searchQuery())
      ) {
        return null;
      }
      const cards = this.filteredValueStoryCards().filter((card) =>
        this.valueStoryNeedsMachineReadinessProof(card),
      );
      if (!cards.length) {
        return null;
      }
      const programIds = uniqueValueStoryIds(cards.map((card) => card.program?.id));
      const initiativeIds = uniqueValueStoryIds(cards.map((card) => card.item.initiativeId));
      const valueItemIds = uniqueValueStoryIds(cards.map((card) => card.item.id));
      return {
        query: stripValueStoryQuery({
          focusSource: 'value-stories',
          issue: 'machine-source-proof',
          programIds: programIds.join(','),
          initiativeIds: initiativeIds.join(','),
          valueItemIds: valueItemIds.join(','),
        }),
        summary: this.machineSourceProofBriefingReadinessSummary(cards),
      };
    });
  protected readonly valueStoryGroups = computed<ValueStoryGroup[]>(() => {
    const groups = new Map<string, ValueStoryCard[]>();
    for (const card of this.filteredValueStoryCards()) {
      const key = card.program?.id ?? card.programName;
      groups.set(key, [...(groups.get(key) ?? []), card]);
    }
    return Array.from(groups.values()).map((cards) => ({
      programName: cards[0]?.programName ?? 'Unmapped program',
      program: cards[0]?.program,
      cards,
      recentCount: cards.filter((card) => card.timingGroupLabel === 'Recent').length,
      upcomingCount: cards.filter((card) => card.timingGroupLabel === 'Upcoming').length,
    }));
  });
  protected readonly storyInventorySummary = computed(() => {
    const cards = this.filteredValueStoryCards();
    if (this.storyKpiFilter() === MISSING_KPI_METRIC_FILTER) {
      const itemLabel = cards.length === 1 ? 'Value Item needs' : 'Value Items need';
      return `${cards.length} ${itemLabel} a source-owned KPI / Metric link before executive briefing.`;
    }
    const recentCount = cards.filter((card) => card.timingGroupLabel === 'Recent').length;
    const upcomingCount = cards.filter((card) => card.timingGroupLabel === 'Upcoming').length;
    return `${recentCount} recent Value Items and ${upcomingCount} upcoming Value Items are tied back to Programs, Initiatives, and KPI / Metric signals.`;
  });
  protected readonly valueStorySearchContext = computed(() => {
    const query = this.searchInput().trim();
    if (!this.valueStoriesPage() || !query) {
      return '';
    }
    if (this.searchSettling()) {
      return `Searching source proof and hierarchy context for "${query}".`;
    }
    const count = this.filteredValueStoryCards().length;
    const itemLabel = count === 1 ? 'Value Item' : 'Value Items';
    const sourceProofCue = this.valueStorySourceProofQueryContext(query);
    return `${count} matching ${itemLabel} across Value Item, Program, Initiative, KPI / Metric, source proof, and next proof step.${
      sourceProofCue ? ` ${sourceProofCue}` : ''
    }`;
  });
  protected readonly valueStoryDrillbackContext = computed<ValueStoryDrillbackContext | null>(
    () => {
      if (!this.valueStoriesPage()) {
        return null;
      }
      const program = this.libraryContextProgramId()
        ? this.programsById().get(this.libraryContextProgramId())
        : undefined;
      const initiative = this.libraryContextInitiativeId()
        ? this.initiativesById().get(this.libraryContextInitiativeId())
        : undefined;
      const valueItemIds = this.libraryContextValueItemIds();
      const timing = this.libraryContextTiming();
      if (!program && !initiative && !valueItemIds.size && timing === 'all') {
        return null;
      }
      const hierarchy = [program?.name, initiative?.title].filter(Boolean).join(' / ');
      const focus = [
        timing !== 'all' ? (timing === 'recent' ? 'recent delivered value' : 'upcoming value') : '',
        valueItemIds.size
          ? `${valueItemIds.size} selected Value Item${valueItemIds.size === 1 ? '' : 's'}`
          : '',
      ].filter(Boolean);
      return {
        label: hierarchy || focus.join(' / ') || 'Focused Value Items',
        detail: `Showing ${focus.length ? focus.join(' and ') : 'Value Items'} from the selected hierarchy context. Clear the context to review the full inventory.`,
      };
    },
  );
  protected readonly filteredTemplates = computed(() => {
    const query = this.searchQuery().trim();
    const selectedCategoryIds = this.selectedCategoryIds();
    const sourceFilter = this.sourceFilter();
    const kpiTagFilter = this.kpiTagFilter();
    const domainFilter = this.domainFilter();
    const matches = this.templates().filter((template) => {
      const sourceMatches =
        sourceFilter === 'all' ||
        (sourceFilter === 'custom' && template.isSeeded === false) ||
        (sourceFilter === 'seeded' && template.isSeeded !== false);
      return (
        (!selectedCategoryIds.size || selectedCategoryIds.has(template.valueCategoryId)) &&
        (!this.selectedSubTypeId() || template.valueSubTypeId === this.selectedSubTypeId()) &&
        (!kpiTagFilter || (template.kpiTags ?? []).includes(kpiTagFilter)) &&
        this.templateMatchesDomain(template, domainFilter) &&
        sourceMatches
      );
    });
    const searchMatches = query
      ? rankSearchDocuments(query, matches, (template) =>
          this.templateSearchDocument(template),
        ).map((result) => result.item)
      : matches;
    return this.sortTemplates(searchMatches, query);
  });
  protected readonly groupedTemplates = computed<TemplateCategoryGroup[]>(() => {
    const templates = this.filteredTemplates();
    const templatesByCategoryId = groupItemsBy(templates, (template) => template.valueCategoryId);
    const templatesBySubTypeId = groupItemsBy(templates, (template) => template.valueSubTypeId);
    return this.categories()
      .map((category) => {
        const categoryTemplates = templatesByCategoryId.get(category.id) ?? [];
        return {
          category,
          templateCount: categoryTemplates.length,
          subtypeGroups: (this.subTypesByCategoryId().get(category.id) ?? [])
            .map((subType) => ({
              subType,
              templates: templatesBySubTypeId.get(subType.id) ?? [],
            }))
            .filter((group) => group.templates.length > 0),
        };
      })
      .filter((group) => group.templateCount > 0);
  });
  protected readonly previewTemplate = computed(() => {
    const templates = this.filteredTemplates();
    return (
      templates.find((template) => template.id === this.selectedPreviewTemplateId()) ??
      templates[0] ??
      null
    );
  });
  protected readonly previewTemplateId = computed(() => this.previewTemplate()?.id ?? '');
  protected readonly valueDrawerContextInitiative = computed(() => {
    const initiativeId = this.libraryContextInitiativeId();
    return initiativeId ? (this.initiativesById().get(initiativeId) ?? null) : null;
  });
  protected readonly valueDrawerContextProgram = computed(() => {
    const initiative = this.valueDrawerContextInitiative();
    const programId = initiative?.programId ?? this.libraryContextProgramId();
    return programId ? (this.programsById().get(programId) ?? null) : null;
  });
  protected readonly valueDrawerPrograms = computed(() => {
    const program = this.valueDrawerContextProgram();
    return program ? [program] : this.programs();
  });
  protected readonly valueDrawerInitiatives = computed(() => {
    const program = this.valueDrawerContextProgram();
    return program
      ? this.initiatives().filter((initiative) => initiative.programId === program.id)
      : this.initiatives();
  });
  protected readonly valueDrawerSelectedInitiativeId = computed(() => {
    const selected = this.selectedValueInitiativeId();
    return selected &&
      this.valueDrawerInitiatives().some((initiative) => initiative.id === selected)
      ? selected
      : null;
  });
  protected readonly singleSelectedCategoryId = computed(() => {
    const selectedIds = Array.from(this.selectedCategoryIds());
    return selectedIds.length === 1 ? selectedIds[0] : '';
  });
  protected readonly visibleSubtypeOptions = computed(() =>
    this.selectedCategoryIds().size === 0
      ? this.subTypes()
      : this.subTypes().filter((subType) =>
          this.selectedCategoryIds().has(subType.valueCategoryId),
        ),
  );
  protected readonly hasActiveFilters = computed(
    () =>
      Boolean(this.searchQuery().trim()) ||
      this.selectedCategoryIds().size > 0 ||
      Boolean(this.selectedSubTypeId()) ||
      Boolean(this.kpiTagFilter()) ||
      this.domainFilter() !== 'all' ||
      this.sourceFilter() !== 'all',
  );
  protected readonly hasActiveStoryFilters = computed(
    () =>
      Boolean(this.searchQuery().trim()) ||
      Boolean(this.storyProgramFilter()) ||
      Boolean(this.storyValueChainFilter()) ||
      this.storyReadinessFilter() !== 'all' ||
      this.storyHorizonFilter() !== 'all' ||
      Boolean(this.storyKpiFilter()),
  );

  constructor() {
    this.route.data.subscribe((data) => {
      this.routeMode.set(data['mode'] === 'stories' ? 'stories' : 'catalog');
    });

    this.route.queryParamMap.subscribe((params) => {
      if (params.get('focus') === 'settings') {
        void this.router.navigate(['/settings']);
      }
      this.libraryContextProgramId.set(
        firstQueryValue(params.get('programId') ?? params.get('programIds')),
      );
      this.libraryContextInitiativeId.set(
        firstQueryValue(params.get('initiativeId') ?? params.get('initiativeIds')),
      );
      this.libraryContextValueItemIds.set(parseRouteIdSet(params.get('valueItemIds')));
      const timing = routeTimingFilter(params.get('timing') ?? params.get('valueTiming'));
      this.libraryContextTiming.set(timing);
      if (this.valueStoriesPage()) {
        const programId = this.libraryContextProgramId();
        this.storyProgramFilter.set(programId);
        if (timing !== 'all') {
          this.storyHorizonFilter.set(timing);
        }
      }
    });

    forkJoin({
      categories: this.api.categories(),
      subTypes: this.api.subTypes(),
      templates: this.api.templates(),
      valueItems: this.api.valueItems(),
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      kpis: this.api.kpis(),
    }).subscribe((result) => {
      this.categories.set(result.categories);
      this.subTypes.set(result.subTypes);
      this.templates.set(result.templates);
      this.valueItems.set(result.valueItems);
      this.programs.set(result.programs);
      this.initiatives.set(result.initiatives);
      this.kpis.set(result.kpis);
      const initiallyExpanded = new Set(
        result.categories.slice(0, 3).map((category) => category.id),
      );
      this.collapsedCategories.set(
        new Set(
          result.categories
            .filter((category) => !initiallyExpanded.has(category.id))
            .map((category) => category.id),
        ),
      );
      this.selectedPreviewTemplateId.set(result.templates[0]?.id ?? '');
    });
  }

  ngOnDestroy() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
  }

  selectCategory(categoryId: string) {
    if (!categoryId) {
      this.clearCategorySelection();
      return;
    }
    this.selectedCategoryIds.set(new Set([categoryId]));
    this.expandOnlyCategory(categoryId);
    if (
      !this.subTypesForCategory(categoryId).some(
        (subType) => subType.id === this.selectedSubTypeId(),
      )
    ) {
      this.selectedSubTypeId.set('');
    }
  }

  toggleCategory(categoryId: string) {
    const selected = new Set(this.selectedCategoryIds());
    if (selected.has(categoryId)) {
      selected.delete(categoryId);
    } else {
      selected.add(categoryId);
      this.expandCategory(categoryId);
    }
    this.selectedCategoryIds.set(selected);
    if (
      this.selectedSubTypeId() &&
      !this.visibleSubtypeOptions().some((subType) => subType.id === this.selectedSubTypeId())
    ) {
      this.selectedSubTypeId.set('');
    }
  }

  selectSubType(categoryId: string, subTypeId: string) {
    const subTypeCategoryId =
      categoryId || this.subTypesById().get(subTypeId)?.valueCategoryId || '';
    if (subTypeCategoryId) {
      const selected = new Set(this.selectedCategoryIds());
      selected.add(subTypeCategoryId);
      this.selectedCategoryIds.set(selected);
      this.expandCategory(subTypeCategoryId);
    }
    this.selectedSubTypeId.set(subTypeId);
  }

  clearCategorySelection() {
    this.selectedCategoryIds.set(new Set<string>());
    this.selectedSubTypeId.set('');
  }

  clearFilters() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchInput.set('');
    this.searchQuery.set('');
    this.searchSettling.set(false);
    this.kpiTagFilter.set('');
    this.domainFilter.set('all');
    this.sourceFilter.set('all');
    this.sortBy.set('relevance');
    this.selectedCategoryIds.set(new Set<string>());
    this.selectedSubTypeId.set('');
  }

  clearStoryFilters() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchInput.set('');
    this.searchQuery.set('');
    this.searchSettling.set(false);
    this.storyProgramFilter.set('');
    this.storyValueChainFilter.set('');
    this.storyReadinessFilter.set('all');
    this.storyHorizonFilter.set('all');
    this.storyKpiFilter.set('');
  }

  clearStoryRouteContext() {
    this.libraryContextProgramId.set('');
    this.libraryContextInitiativeId.set('');
    this.libraryContextValueItemIds.set(new Set<string>());
    this.libraryContextTiming.set('all');
    this.storyProgramFilter.set('');
    this.storyHorizonFilter.set('all');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        programId: null,
        programIds: null,
        initiativeId: null,
        initiativeIds: null,
        valueItemIds: null,
        timing: null,
        valueTiming: null,
        focusSource: null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  setSearch(value: string) {
    this.searchInput.set(value);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchSettling.set(Boolean(value.trim()));
    this.searchTimer = setTimeout(() => {
      this.searchQuery.set(value);
      this.searchSettling.set(false);
    }, LOCAL_SEARCH_DEBOUNCE_MS);
  }

  protected highlightTemplateText(value: unknown): HighlightSegment[] {
    return highlightSearchSegments(value, this.searchQuery());
  }

  protected emptyStateGuidance() {
    const domain = DOMAIN_FILTER_OPTIONS.find((option) => option.id === this.domainFilter());
    const domainHint =
      domain && domain.id !== 'all' ? `${domain.label} patterns` : 'business domains';
    return `Search covers value pattern title, outcome statement, domain, pattern type, measure tags, business area, and evidence hints. Try MRB, shortage, AOG, FPY, OEE, supplier, evidence, forecast, finance, a source system, or broaden beyond ${domainHint}.`;
  }

  protected async copyValueStoryBrief(card: ValueStoryCard) {
    await copyTextToClipboard(
      buildValueItemNarrativeBrief(card.item, {
        program: card.program,
        initiative: card.initiative,
      }),
    );
    this.copiedValueItemId.set(card.item.id);
    window.setTimeout(() => {
      if (this.copiedValueItemId() === card.item.id) {
        this.copiedValueItemId.set('');
      }
    }, 1800);
  }

  protected valueStoryProgramQuery(card: ValueStoryCard) {
    return stripValueStoryQuery({
      programIds: card.program?.id,
      initiativeIds: card.item.initiativeId,
      valueItemIds: card.item.id,
      focusSource: 'value-stories',
    });
  }

  protected valueStoryInitiativeQuery(card: ValueStoryCard) {
    return stripValueStoryQuery({
      programIds: card.program?.id,
      initiativeId: card.item.initiativeId,
      initiativeIds: card.item.initiativeId,
      valueItemIds: card.item.id,
      focusSource: 'value-stories',
    });
  }

  isCategorySelected(categoryId: string) {
    return this.selectedCategoryIds().has(categoryId);
  }

  selectPreviewTemplate(template: ValueTemplate) {
    this.selectedPreviewTemplateId.set(template.id);
  }

  isCategoryCollapsed(categoryId: string) {
    return this.collapsedCategories().has(categoryId);
  }

  subTypesForCategory(categoryId: string) {
    return this.subTypesByCategoryId().get(categoryId) ?? [];
  }

  categoryTemplateCount(categoryId: string) {
    return this.templateCountsByCategoryId().get(categoryId) ?? 0;
  }

  subtypeTemplateCount(subtypeId: string) {
    return this.templateCountsBySubTypeId().get(subtypeId) ?? 0;
  }

  openTemplateDrawer(mode: DrawerMode, categoryId = '', template?: ValueTemplate) {
    this.drawerMode.set(mode);
    this.editingTemplate.set(template ?? null);
    this.templateError.set('');
    this.templateDraft = template
      ? this.draftFromTemplate(template)
      : {
          ...this.emptyTemplateDraft(),
          valueCategoryId:
            categoryId ||
            this.singleSelectedCategoryId() ||
            Array.from(this.selectedCategoryIds())[0] ||
            this.categories()[0]?.id ||
            '',
        };
    this.setTemplateCategory(this.templateDraft.valueCategoryId);
    this.templateDrawerOpen.set(true);
  }

  closeTemplateDrawer() {
    this.templateDrawerOpen.set(false);
    this.editingTemplate.set(null);
    this.templateError.set('');
  }

  setTemplateCategory(categoryId: string) {
    this.templateDraft.valueCategoryId = categoryId;
    if (
      !this.subTypesForCategory(categoryId).some(
        (subType) => subType.id === this.templateDraft.valueSubTypeId,
      )
    ) {
      this.templateDraft.valueSubTypeId = this.subTypesForCategory(categoryId)[0]?.id ?? '';
    }
  }

  saveTemplate() {
    if (!this.templateDraft.valueCategoryId || !this.templateDraft.valueSubTypeId) {
      this.templateError.set('Choose a value domain and pattern type before saving.');
      return;
    }
    if (
      !this.templateDraft.defaultTitle.trim() ||
      !this.templateDraft.defaultOutcomeStatement.trim()
    ) {
      this.templateError.set('Pattern title and example outcome statement are required.');
      return;
    }
    this.savingTemplate.set(true);
    const payload = this.templatePayload();
    const request =
      this.drawerMode() === 'edit' && this.templateDraft.id
        ? this.api.updateTemplate(this.templateDraft.id, payload)
        : this.api.createTemplate(payload);
    request.subscribe({
      next: (template) => {
        this.savingTemplate.set(false);
        this.upsertTemplate(template);
        this.closeTemplateDrawer();
      },
      error: () => {
        this.savingTemplate.set(false);
        this.templateError.set(
          'The value pattern could not be saved. Check required fields and try again.',
        );
      },
    });
  }

  duplicateTemplate(template: ValueTemplate) {
    this.api.duplicateTemplate(template.id).subscribe((copy) => {
      this.upsertTemplate(copy);
      this.openTemplateDrawer('edit', copy.valueCategoryId, copy);
    });
  }

  createCategory() {
    if (!this.newCategoryName.trim()) {
      return;
    }
    this.api
      .createCategory({
        categoryName: this.newCategoryName.trim(),
        shortName: this.newCategoryShortName.trim() || undefined,
        description: '',
      })
      .subscribe((category) => {
        this.categories.set([...this.categories(), category]);
        this.newCategoryName = '';
        this.newCategoryShortName = '';
        this.setTemplateCategory(category.id);
      });
  }

  createSubType() {
    if (!this.newSubtypeName.trim() || !this.templateDraft.valueCategoryId) {
      return;
    }
    this.api
      .createSubType({
        valueCategoryId: this.templateDraft.valueCategoryId,
        subtypeName: this.newSubtypeName.trim(),
        shortName: this.newSubtypeShortName.trim() || undefined,
      })
      .subscribe((subType) => {
        this.subTypes.set([...this.subTypes(), subType]);
        this.newSubtypeName = '';
        this.newSubtypeShortName = '';
        this.templateDraft.valueSubTypeId = subType.id;
      });
  }

  openCreateValue(template: ValueTemplate) {
    this.selectedTemplate.set(template);
    this.valueDrawerDate.set(todayDate());
    this.selectedValueInitiativeId.set(this.valueDrawerContextInitiative()?.id ?? null);
  }

  closeCreateValue() {
    this.selectedTemplate.set(null);
    this.selectedValueInitiativeId.set(null);
  }

  handleValueSaved() {
    this.closeCreateValue();
  }

  handleValueSavedAndContinue() {
    this.valueDrawerDate.set(todayDate());
  }

  valueDrawerContextLabel(template: ValueTemplate) {
    const program = this.valueDrawerContextProgram();
    const initiative = this.valueDrawerContextInitiative();
    const parts = ['Value Library', 'Reusable pattern'];
    if (program) {
      parts.push(program.name);
    }
    if (initiative) {
      parts.push(initiative.shortTitle || initiative.title);
    }
    if (!program && !initiative) {
      parts.push(this.templateBestFitDomain(template));
    }
    return parts.join(' -> ');
  }

  valueDrawerContextHelperText(template: ValueTemplate) {
    const base = `Using "${this.templateTitle(template)}" as editable starting language. Adjust the headline, outcome, category, measure tags, and evidence before saving.`;
    if (this.valueDrawerSelectedInitiativeId()) {
      return `${base} Program and initiative context came from where you opened the library.`;
    }
    if (this.valueDrawerContextProgram()) {
      return `${base} Choose the initiative in this program where the value showed up before saving.`;
    }
    return `${base} Choose the initiative where this value showed up before saving.`;
  }

  valueDrawerOutcomeContext(template: ValueTemplate): Partial<OutcomeContributionSuggestionInput> {
    const program = this.valueDrawerContextProgram();
    const initiative = this.valueDrawerContextInitiative();
    return {
      programId: program?.id,
      initiativeId: initiative?.id,
      programName: program?.name,
      programObjective: program?.objective ?? program?.description,
      initiativeTitle: initiative?.title,
      initiativeDescription: initiative?.description,
      valueCategoryId: template.valueCategoryId,
      valueCategoryName: this.categoryName(template.valueCategoryId),
      valueSubTypeId: template.valueSubTypeId,
      valueSubTypeName: this.subtypeName(template.valueSubTypeId),
      sourceTemplateId: template.id,
      templateName: template.templateName,
      operatingDomain: this.templateBestFitDomain(template),
      kpiNames: [
        ...(template.kpiTags ?? []),
        ...(template.suggestedKpis ?? []).map((kpi) => kpi.label),
        ...(template.suggestedKpiKeywords ?? []),
      ],
    };
  }

  templateTitle(template: ValueTemplate) {
    return template.displayTitle ?? template.shortTitle ?? template.defaultTitle;
  }

  displayCategoryName(category: ValueCategory) {
    return category.displayName ?? category.shortName ?? category.categoryName;
  }

  displaySubTypeName(subType: ValueSubType) {
    return subType.displayName ?? subType.shortName ?? subType.subtypeName;
  }

  displayCategoryNameById(categoryId: string) {
    const category = this.categoriesById().get(categoryId);
    return category ? this.displayCategoryName(category) : 'Value domain';
  }

  displaySubTypeNameById(subtypeId: string) {
    const subType = this.subTypesById().get(subtypeId);
    return subType ? this.displaySubTypeName(subType) : 'Pattern type';
  }

  categoryName(categoryId: string) {
    return this.categoriesById().get(categoryId)?.categoryName ?? '';
  }

  subtypeName(subtypeId: string) {
    return this.subTypesById().get(subtypeId)?.subtypeName ?? '';
  }

  categoryColor(categoryId: string) {
    return this.categoriesById().get(categoryId)?.colorToken ?? '#0f8f84';
  }

  private valueStoryCard(item: IncrementalValueItem): ValueStoryCard {
    const initiative = this.initiativeForValueItem(item);
    const program = initiative?.programId
      ? this.programsById().get(initiative.programId)
      : undefined;
    const bucketId = valueChainBucketForItem(incrementalValueItemToValueChainLensItem(item));
    const bucketName =
      this.valueChainBuckets.find((bucket) => bucket.id === bucketId)?.name ?? 'Plan';
    const readinessKey = this.valueStoryReadinessKey(item);
    const tags = this.valueStoryTags(item);
    const kpiMetrics = this.valueStoryKpiMetrics(item);
    const horizon = this.valueStoryHorizon(item);
    const briefing = buildExecutiveValueItemCard(item, {
      initiatives: this.initiatives(),
      programs: this.programs(),
      kpis: this.kpis(),
    });
    return {
      item,
      briefing,
      title: briefing.title,
      businessOutcome: briefing.businessValueStatement,
      program,
      initiative,
      programName: briefing.parentProgramName,
      initiativeName: briefing.parentInitiativeName,
      timingLabel: this.valueStoryTimingLabel(item),
      dateLabel: briefing.dateLabel,
      timingGroupLabel: briefing.timing === 'recent' ? 'Recent' : 'Upcoming',
      readinessLabel: briefing.statusLabel,
      readinessKey,
      readinessTone:
        readinessKey === 'ready' ? 'good' : readinessKey === 'at_risk' ? 'risk' : 'attention',
      horizon,
      valueChainBucketId: bucketId,
      valueChainBucketName: bucketName,
      kpiMetricLabel:
        kpiMetrics
          .map((metric) => metric.name)
          .slice(0, 2)
          .join(', ') || briefing.kpiMetricLabel,
      kpiMetricIds: kpiMetrics.map((metric) => metric.id),
      valueScoreLabel: briefing.valueScoreLabel ?? this.valueStoryScoreLabel(item),
      whyItMatters: briefing.whyItMatters,
      leadershipAttention: briefing.leadershipAttention,
      tags: tags.slice(0, 3),
      hiddenTagCount: Math.max(tags.length - 3, 0),
    };
  }

  private initiativeForValueItem(item: IncrementalValueItem) {
    return item.initiative ?? this.initiativesById().get(item.initiativeId);
  }

  private valueStoryReadinessKey(item: IncrementalValueItem): StoryReadinessFilter {
    const rollup = buildExecutiveValueItemRollup([item]);
    if (rollup.atRiskOrAttentionNeeded) {
      return 'at_risk';
    }
    if (rollup.readyToBrief) {
      return 'ready';
    }
    if (rollup.needsEvidence) {
      return 'needs_evidence';
    }
    if (rollup.needsValidation) {
      return 'needs_validation';
    }
    return 'forecast';
  }

  private valueStoryTimingLabel(item: IncrementalValueItem) {
    const start = formatShortDate(item.startDate);
    if (item.endDate && item.endDate !== item.startDate) {
      return `${start} - ${formatShortDate(item.endDate)}`;
    }
    return start;
  }

  private valueStoryDateLabel(item: IncrementalValueItem) {
    const prefix = item.startDate <= dateOnly() ? 'Achieved' : 'Expected';
    return `${prefix} ${this.valueStoryTimingLabel(item)}`;
  }

  private valueStoryMatchesHorizon(card: ValueStoryCard, horizonFilter: StoryHorizonFilter) {
    if (horizonFilter === 'all') {
      return true;
    }
    if (horizonFilter === 'upcoming') {
      return card.horizon === 'upcoming' || card.horizon === 'this_quarter';
    }
    return card.horizon === horizonFilter;
  }

  private valueStoryMatchesKpiFilter(card: ValueStoryCard, kpiFilter: string) {
    if (!kpiFilter) {
      return true;
    }
    if (kpiFilter === MISSING_KPI_METRIC_FILTER) {
      return card.kpiMetricIds.length === 0;
    }
    return card.kpiMetricIds.includes(kpiFilter);
  }

  private valueStoryHorizon(item: IncrementalValueItem): StoryHorizonFilter {
    const today = dateOnly();
    if (item.startDate <= today) {
      return 'recent';
    }
    if (item.startDate <= currentQuarterEnd(today)) {
      return 'this_quarter';
    }
    return 'upcoming';
  }

  private valueStoryKpiMetrics(item: IncrementalValueItem) {
    const linked = item.linkedKPIs ?? [];
    const candidates = [
      ...linked.map((kpi) => ({ id: kpi.id, name: kpi.kpiName })),
      ...item.kpiIds.map((id) => ({ id, name: this.kpisById().get(id)?.kpiName ?? id })),
    ];
    const seen = new Set<string>();
    return candidates.filter((candidate) => {
      const key = candidate.id || candidate.name;
      if (!key || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  private valueStoryScoreLabel(item: IncrementalValueItem) {
    return Number.isFinite(item.impactScore)
      ? `Value score ${Number(item.impactScore).toFixed(1)}`
      : 'Value score pending';
  }

  private valueStoryTags(item: IncrementalValueItem) {
    return Array.from(
      new Set(
        [
          item.valueCategory?.displayName ??
            item.valueCategory?.shortName ??
            item.valueCategory?.categoryName,
          item.valueSubType?.displayName ??
            item.valueSubType?.shortName ??
            item.valueSubType?.subtypeName,
          ...(item.linkedKPIs ?? []).map((kpi) => kpi.kpiName),
          ...item.kpiIds
            .map((id) => this.kpisById().get(id)?.kpiName)
            .filter((name): name is string => Boolean(name)),
        ]
          .map((tag) => tag?.trim())
          .filter((tag): tag is string => Boolean(tag)),
      ),
    );
  }

  private valueStorySearchDocument(card: ValueStoryCard): LocalSearchDocument {
    return {
      title: card.title,
      fields: [
        { role: 'metadata', value: card.programName },
        { role: 'metadata', value: card.initiativeName },
        { role: 'metadata', value: card.readinessLabel },
        { role: 'metadata', value: card.valueChainBucketName },
        { role: 'metadata', value: card.timingLabel },
        { role: 'metadata', value: card.kpiMetricLabel },
        { role: 'metadata', value: card.tags.join(' ') },
        { role: 'metadata', value: card.whyItMatters },
        { role: 'metadata', value: card.leadershipAttention },
        { role: 'metadata', value: card.item.sourceTemplateTitle },
        { role: 'metadata', value: card.item.evidenceSummary },
        { role: 'metadata', value: card.item.technicalInputSummary },
        { role: 'metadata', value: this.valueStorySourceProofSearchText(card) },
        { role: 'body', value: card.businessOutcome },
        { role: 'body', value: card.item.notes },
      ],
    };
  }

  private valueStorySourceProofSearchText(card: ValueStoryCard) {
    const item = card.item;
    const category = item.valueCategory;
    const subType = item.valueSubType;
    const kpiNames = this.valueStoryKpiMetrics(item).map((metric) => metric.name);
    const contributionText =
      item.contributionClaims?.flatMap((claim) => [
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        claim.assumptionNotes,
        claim.dependencyNotes,
        claim.reviewOwner,
        claim.reviewNotes,
        ...(claim.evidenceSignals ?? []).flatMap((signal) => [
          signal.signalName,
          signal.signalSummary,
          signal.sourceSystem,
          signal.sourceLabel,
          signal.operationalUnit,
          signal.site,
          signal.plant,
          signal.productionLine,
          signal.manufacturingCell,
          signal.supplierName,
          signal.productFamily,
          signal.customerSegment,
          signal.reviewOwner,
          signal.nextProofStep,
          signal.notes,
        ]),
      ]) ?? [];
    const sourceProofText = [
      card.briefing.hierarchyLabel,
      card.briefing.kpiMetricCueLabel,
      card.briefing.timingStatusLabel,
      category?.categoryName,
      category?.displayName,
      category?.shortName,
      subType?.subtypeName,
      subType?.displayName,
      subType?.shortName,
      ...kpiNames,
      ...contributionText,
    ];
    return [
      ...sourceProofText,
      this.valueStorySourceProofAliases(sourceProofText.join(' ')),
    ]
      .filter(Boolean)
      .join(' ');
  }

  private valueStorySourceProofQueryContext(query: string) {
    const text = normalizeSearchText(query);
    if (/\b(machine|asset|oee|downtime|maintenance|cmms|telemetry|mtbf|mttr)\b/.test(text)) {
      return 'Machine proof search includes Machine Telemetry, CMMS, and maintenance work orders.';
    }
    return '';
  }

  private valueStorySourceProofAliases(value: string) {
    const text = normalizeSearchText(value);
    const aliases: string[] = [];
    if (/\b(machine|asset|tool|oee|downtime|maintenance|iot|cmms|mtbf|mttr)\b/.test(text)) {
      aliases.push(
        [
          'Machine Telemetry',
          'CMMS',
          'maintenance work order',
          'maintenance work orders',
          'Maintenance Work Order System',
          'OEE',
          'downtime',
          'asset health',
          'critical machine connectivity',
          'MTBF',
          'MTTR',
          'predictive maintenance',
        ].join(' '),
      );
    }
    return aliases.join(' ');
  }

  private valueStoryNeedsMachineReadinessProof(card: ValueStoryCard) {
    if (!this.isMachineReadinessValueStory(card)) {
      return false;
    }
    return (
      !card.kpiMetricIds.length ||
      !(card.item.contributionClaims?.length ?? 0) ||
      !this.valueStoryHasCurrentMachineReadinessSourceProof(card.item)
    );
  }

  private isMachineReadinessValueStory(card: ValueStoryCard) {
    return this.machineReadinessSourceRegex().test(this.machineReadinessValueStoryText(card));
  }

  private valueStoryHasCurrentMachineReadinessSourceProof(item: IncrementalValueItem) {
    return (item.contributionClaims ?? []).some((claim) =>
      (claim.evidenceSignals ?? []).some((signal) => {
        const text = normalizeSearchText(
          [
            signal.signalName,
            signal.signalSummary,
            signal.displayValue,
            signal.sourceLabel,
            signal.sourceSystem,
            signal.nextProofStep,
            signal.operationalUnit,
            signal.plant,
            signal.productionLine,
            signal.manufacturingCell,
          ].join(' '),
        );
        return this.machineReadinessSourceRegex().test(text) && signal.freshness !== 'stale';
      }),
    );
  }

  private machineSourceProofBriefingReadinessSummary(cards: ValueStoryCard[]) {
    const sourceCue = 'Machine Telemetry / CMMS / Maintenance Work Order';
    const sourceGapCount = cards.filter(
      (card) => !this.valueStoryHasCurrentMachineReadinessSourceProof(card.item),
    ).length;
    const metricGapCount = cards.filter((card) => !card.kpiMetricIds.length).length;
    if (sourceGapCount && metricGapCount) {
      return `${sourceGapCount} ${valueItemNeedsLabel(
        sourceGapCount,
      )} ${sourceCue} proof and ${metricGapCount} ${valueItemNeedsLabel(
        metricGapCount,
      )} source-owned KPI / Metric linkage before the machine-capacity story is briefing-safe.`;
    }
    if (sourceGapCount) {
      return `${sourceGapCount} ${valueItemNeedsLabel(
        sourceGapCount,
      )} ${sourceCue} proof before leaders treat the downtime-risk story as briefable.`;
    }
    return `Machine proof is visible; ${metricGapCount || cards.length} ${valueItemNeedsLabel(
      metricGapCount || cards.length,
    )} source-owned KPI / Metric linkage before leaders treat the downtime-risk story as briefable.`;
  }

  private machineReadinessValueStoryText(card: ValueStoryCard) {
    const item = card.item;
    const evidenceText = (item.contributionClaims ?? [])
      .flatMap((claim) => claim.evidenceSignals ?? [])
      .flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.displayValue,
        signal.sourceLabel,
        signal.sourceSystem,
        signal.nextProofStep,
        signal.operationalUnit,
        signal.plant,
        signal.productionLine,
        signal.manufacturingCell,
      ]);
    return normalizeSearchText(
      [
        card.title,
        card.businessOutcome,
        card.programName,
        card.initiativeName,
        card.valueChainBucketName,
        card.kpiMetricLabel,
        card.whyItMatters,
        card.leadershipAttention,
        item.evidenceSummary,
        item.technicalInputSummary,
        item.notes,
        item.sourceTemplateTitle,
        item.valueCategory?.categoryName,
        item.valueCategory?.displayName,
        item.valueSubType?.subtypeName,
        item.valueSubType?.displayName,
        ...(item.linkedKPIs ?? []).map((kpi) => `${kpi.kpiName} ${kpi.description}`),
        ...evidenceText,
      ].join(' '),
    );
  }

  private isMachineReadinessSourceProofQuery(query: string) {
    return /\b(machine|asset|oee|downtime|maintenance|cmms|telemetry|mtbf|mttr)\b/.test(
      normalizeSearchText(query),
    );
  }

  private machineReadinessSourceRegex() {
    return /\b(machine telemetry|cmms|maintenance work order|oee|downtime|asset health|critical machine|predictive maintenance|mtbf|mttr|constrained machine|machine capacity)\b/;
  }

  private valueStorySortDate(a: ValueStoryCard, b: ValueStoryCard) {
    const aPast = a.item.startDate <= dateOnly();
    const bPast = b.item.startDate <= dateOnly();
    if (aPast !== bPast) {
      return aPast ? -1 : 1;
    }
    return aPast
      ? b.item.startDate.localeCompare(a.item.startDate)
      : a.item.startDate.localeCompare(b.item.startDate);
  }

  templateKpiTags(template: ValueTemplate) {
    return template.kpiTags?.length
      ? template.kpiTags
      : (template.suggestedKpiKeywords ?? []).slice(0, 4);
  }

  templateKpiTagSummary(template: ValueTemplate) {
    const tags = this.templateKpiTags(template);
    if (tags.length) {
      return compactList(tags, 3);
    }
    const suggestedMeasures = this.templateSuggestedKpis(template)
      .map((kpi) =>
        kpi.label.replace(/^Supported outcome:\s*/i, '').replace(/^Supporting measure:\s*/i, ''),
      )
      .filter(Boolean);
    return suggestedMeasures.length ? compactList(suggestedMeasures, 2) : 'Tailor during capture';
  }

  templateBestFitDomain(template: ValueTemplate) {
    const scopes = [template.functionalScope, template.industryScope]
      .map((scope) => scope?.trim())
      .filter((scope): scope is string => Boolean(scope && scope.toLowerCase() !== 'custom'));
    if (scopes.length) {
      const visibleScopes = scopes.slice(0, 2);
      const remaining = Math.max(scopes.length - visibleScopes.length, 0);
      return remaining ? `${visibleScopes.join(' / ')} +${remaining}` : visibleScopes.join(' / ');
    }
    return `${this.displayCategoryNameById(template.valueCategoryId)} / ${this.displaySubTypeNameById(template.valueSubTypeId)}`;
  }

  templateImpactTypes(template: ValueTemplate) {
    return template.impactTypes?.length ? template.impactTypes : ['Visibility'];
  }

  templateEvidenceCue(template: ValueTemplate) {
    const evidenceType = template.evidenceType ?? 'Estimated';
    if (evidenceType === 'Realized') {
      return 'Designed for realized evidence';
    }
    if (evidenceType === 'Forecast') {
      return 'Designed for forecast evidence';
    }
    if (evidenceType === 'Qualitative Proof') {
      return 'Designed for qualitative proof';
    }
    if (template.measureStyle === 'Quantified') {
      return 'Quantified support expected';
    }
    if (template.measureStyle === 'Partially Quantified') {
      return 'Partial measure support';
    }
    return 'Evidence basis needed';
  }

  templateEvidenceDetail(template: ValueTemplate) {
    const cue = this.templateEvidenceCue(template);
    const measureStyle = template.measureStyle ?? 'Narrative';
    if (template.evidenceType === 'Realized') {
      return `${cue}. Use source-backed proof, a clear time window, and the operating unit before briefing the claim.`;
    }
    if (template.evidenceType === 'Forecast') {
      return `${cue}. Keep the claim forecasted until source evidence or owner validation supports it.`;
    }
    if (template.evidenceType === 'Qualitative Proof') {
      return `${cue}. Add the source, reviewer, and next proof step so the story remains credible.`;
    }
    return `${cue}. ${measureStyle} support is enough to start, then add source, time window, confidence, and next proof step during capture.`;
  }

  templateBriefingFit(template: ValueTemplate) {
    return [
      {
        label: 'Outcome focus',
        value: this.templateBriefingLabel(this.compactOutcomeMapping(template)),
      },
      {
        label: 'KPI / Metric fit',
        value: this.templatePrimaryMetricFit(template),
      },
      {
        label: 'Proof posture',
        value: this.templateProofPostureLabel(template),
      },
      {
        label: 'Source proof fit',
        value: this.templateSourceProofFit(template),
      },
    ];
  }

  private templateSourceProofFit(template: ValueTemplate) {
    const text = normalizeSearchText(this.templateSourceProofContext(template));
    if (
      /supplier commitment|vendor commitment|past due po|past due purchase order|purchase order|po confirmation|supplier promise|asn|supplier slip/.test(
        text,
      )
    ) {
      return 'Supplier Portal / ERP / ASN Accuracy';
    }
    if (/finance|savings|capital release|working capital|carrying cost|cost avoidance/.test(text)) {
      return 'Finance Validation';
    }
    if (/mrb|bfe|material review board/.test(text)) {
      return 'MRB System / QMS';
    }
    if (/aog|mro|service|field|customer|repair|return to service/.test(text)) {
      return 'AOG Support Desk / Work Orders';
    }
    if (/engineering|plm|routing|work instruction|digital thread|change/.test(text)) {
      return 'PLM / MES';
    }
    if (/machine|asset|tool|oee|downtime|maintenance|iot|cmms|mtbf|mttr/.test(text)) {
      return 'Machine Telemetry / CMMS / Maintenance Work Order';
    }
    if (/quality|inspection|fpy|nonconformance|rework|scrap/.test(text)) {
      return 'QMS / Quality Inspection';
    }
    if (/material|supplier|shortage|inventory|procurement|po|asn|spares/.test(text)) {
      return 'ERP / Supplier Portal';
    }
    if (/production|completion|wip|line|schedule|mes|closeout|release/.test(text)) {
      return 'MES / Quality Inspection';
    }
    const sources = Array.from(
      new Set(
        this.templateContributionSuggestion(template).suggestedSourceSystems
          .map((source) => this.templateSourceProofLabel(source))
          .filter(Boolean),
      ),
    );
    return sources.length ? compactList(sources, 2) : 'Source chosen during capture';
  }

  private templateSourceProofContext(template: ValueTemplate) {
    return [
      template.templateName,
      template.shortLabel,
      template.defaultTitle,
      template.shortTitle,
      template.displayTitle,
      template.defaultOutcomeStatement,
      template.defaultDescription,
      template.functionalScope,
      template.industryScope,
      this.categoryName(template.valueCategoryId),
      this.subtypeName(template.valueSubTypeId),
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
      ...(template.suggestedKpis ?? []).flatMap((kpi) => [kpi.label, kpi.description]),
    ].join(' ');
  }

  private templateSourceProofLabel(source: string) {
    const normalized = normalizeSearchText(source);
    if (normalized === 'mro' || normalized === 'crm') {
      return 'AOG Support Desk';
    }
    if (normalized === 'iot platform') {
      return 'Machine Telemetry';
    }
    if (normalized === 'mrb') {
      return 'MRB System';
    }
    if (normalized === 'finance') {
      return 'Finance Validation';
    }
    if (normalized === 'maintenance work order system') {
      return 'Work Orders';
    }
    return source;
  }

  private templatePrimaryMetricFit(template: ValueTemplate) {
    const suggestedKpis = this.templateSuggestedKpis(template);
    const supportingMeasures = suggestedKpis.filter((kpi) =>
      /^Supporting measure:/i.test(kpi.label),
    );
    const templateText = normalizeSearchText(
      [
        template.templateName,
        template.shortLabel,
        template.defaultTitle,
        template.shortTitle,
        template.defaultOutcomeStatement,
        ...(template.kpiTags ?? []),
        ...(template.suggestedKpiKeywords ?? []),
      ].join(' '),
    );
    const matchedMeasure = supportingMeasures
      .map((kpi) => ({ kpi, score: this.templateMetricMatchScore(kpi, templateText) }))
      .sort((a, b) => b.score - a.score)
      .find((entry) => entry.score > 0)?.kpi;
    const fallbackMeasure = matchedMeasure ?? supportingMeasures[0] ?? suggestedKpis[0];
    if (fallbackMeasure) {
      return this.templateBriefingLabel(fallbackMeasure.label);
    }
    const tags = this.templateKpiTags(template);
    return tags.length ? compactList(tags, 2) : 'Tailor during capture';
  }

  private templateMetricMatchScore(kpi: SuggestedKpi, templateText: string) {
    return normalizeSearchText(this.templateBriefingLabel(kpi.label))
      .split(' ')
      .filter((token) => token.length > 4)
      .filter((token) => templateText.includes(token)).length;
  }

  private templateProofPostureLabel(template: ValueTemplate) {
    return this.templateBriefingLabel(
      this.templateEvidenceCue(template).replace(/^Designed for\s+/i, ''),
    );
  }

  private templateBriefingLabel(value: string) {
    const label = value.replace(/^(Supported outcome|Supporting measure):\s*/i, '').trim();
    return label ? label.charAt(0).toUpperCase() + label.slice(1) : 'Tailor during capture';
  }

  private templateMatchesDomain(template: ValueTemplate, domainFilter: DomainFilter) {
    const text = this.templateNormalizedDomainText(template);
    if (
      domainFilter === 'service_mro' &&
      this.templateLooksLikeFactoryMachineReadiness(text) &&
      !this.templateLooksLikeAogServiceReadiness(text)
    ) {
      return false;
    }
    return this.templateDomainTextMatches(text, domainFilter);
  }

  private templateLooksLikeFactoryMachineReadiness(text: string) {
    return /\b(machine|oee|cmms|mtbf|mttr|downtime|critical machine|asset health|machine telemetry)\b/.test(
      text,
    );
  }

  private templateLooksLikeAogServiceReadiness(text: string) {
    return /\b(aog|mro|aircraft on ground|return to service|field service|service engineering|repair instruction|depot|fleet readiness|customer support)\b/.test(
      text,
    );
  }

  private templateDomainTextMatches(text: string, domainFilter: DomainFilter) {
    if (domainFilter === 'all') {
      return true;
    }
    const option = DOMAIN_FILTER_OPTIONS.find((candidate) => candidate.id === domainFilter);
    if (!option) {
      return true;
    }
    return option.keywords.some((keyword) => {
      const normalized = normalizeSearchText(keyword);
      if (!normalized) {
        return false;
      }
      const tokens = normalized.split(' ').filter((token) => token.length > 2);
      if (text.includes(normalized)) {
        return true;
      }
      return tokens.length === 1 && text.split(' ').some((word) => word.startsWith(tokens[0]));
    });
  }

  private templateDomainFilterLabels(
    template: ValueTemplate,
    normalizedDomainText = this.templateNormalizedDomainText(template),
  ) {
    return DOMAIN_FILTER_OPTIONS.filter(
      (option) =>
        option.id !== 'all' && this.templateDomainTextMatches(normalizedDomainText, option.id),
    ).map((option) => option.label);
  }

  private templateExplicitDomainText(template: ValueTemplate) {
    return (
      this.templateCatalogMetadataById().get(template.id)?.explicitDomainText ??
      this.buildTemplateExplicitDomainText(template)
    );
  }

  private templateNormalizedDomainText(template: ValueTemplate) {
    return (
      this.templateCatalogMetadataById().get(template.id)?.normalizedDomainText ??
      normalizeSearchText(this.buildTemplateExplicitDomainText(template))
    );
  }

  private buildTemplateExplicitDomainText(template: ValueTemplate) {
    return [
      this.templateTitle(template),
      template.templateName,
      template.shortLabel,
      template.defaultTitle,
      template.shortTitle,
      template.displayTitle,
      template.defaultOutcomeStatement,
      template.defaultDescription,
      this.categoryName(template.valueCategoryId),
      this.displayCategoryNameById(template.valueCategoryId),
      this.subtypeName(template.valueSubTypeId),
      this.displaySubTypeNameById(template.valueSubTypeId),
      template.functionalScope,
      template.industryScope,
      template.defaultBeneficiaryType,
      ...(template.impactTypes ?? []),
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
      ...(template.suggestedKpis ?? []).flatMap((kpi) => [
        kpi.label,
        kpi.description,
        kpi.unitOfMeasure,
        kpi.direction,
      ]),
    ]
      .filter(Boolean)
      .join(' ');
  }

  private templateDomainFilterText(template: ValueTemplate) {
    return [
      this.templateExplicitDomainText(template),
      template.defaultBeneficiaryType,
      template.defaultQuantificationType,
      template.evidenceType,
      template.measureStyle,
      this.templateEvidenceCue(template),
      this.templateEvidenceDetail(template),
      this.compactOutcomeMapping(template),
      this.compactIndicatorMapping(template),
      this.compactAttributionMapping(template),
      this.templateSourceSystemSearchText(template),
      this.templateManufacturingDomainText(template),
      this.templateMappingSearchText(template),
    ]
      .filter(Boolean)
      .join(' ');
  }

  templateDescription(template: ValueTemplate) {
    return template.defaultDescription?.trim() ?? '';
  }

  templateSuggestedKpis(template: ValueTemplate): SuggestedKpi[] {
    const mapping = this.operationalTemplateMapping(template);
    if (!mapping) {
      return template.suggestedKpis ?? [];
    }
    const outcomes = mapping.likelyOutcomeMetricIds
      .flatMap((id) => {
        const outcome = outcomeMetricById(id);
        return outcome ? [outcome] : [];
      })
      .slice(0, 3)
      .map(
        (outcome): SuggestedKpi => ({
          key: `outcome-${outcome.id}`,
          label: `Supported outcome: ${outcome.name}`,
          unitOfMeasure: unitLabel(outcome.unitOfMeasure),
          direction: 'maintain' as SuggestedKpiDirection,
        }),
      );
    const indicators = mapping.leadingIndicatorIds
      .flatMap((id) => {
        const indicator = leadingIndicatorById(id);
        return indicator ? [indicator] : [];
      })
      .slice(0, 4)
      .map(
        (indicator): SuggestedKpi => ({
          key: `indicator-${indicator.id}`,
          label: `Supporting measure: ${indicator.name}`,
          unitOfMeasure: unitLabel(indicator.unitOfMeasure),
          direction: (indicator.direction === 'decrease_good'
            ? 'decrease'
            : indicator.direction === 'increase_good'
              ? 'increase'
              : 'maintain') as SuggestedKpiDirection,
        }),
      );
    return [...outcomes, ...indicators];
  }

  compactOutcomeMapping(template: ValueTemplate) {
    const mapping = this.operationalTemplateMapping(template);
    const outcome = mapping?.likelyOutcomeMetricIds
      .map((id) => outcomeMetricById(id))
      .find(Boolean);
    return outcome
      ? `Supported outcome: ${outcome.name}`
      : 'Supported outcome: contribution review';
  }

  compactIndicatorMapping(template: ValueTemplate) {
    const mapping = this.operationalTemplateMapping(template);
    const indicator = mapping?.leadingIndicatorIds
      .map((id) => leadingIndicatorById(id))
      .find(Boolean);
    return indicator ? `Supporting measure: ${indicator.name}` : 'Supporting measure: proof source';
  }

  compactAttributionMapping(template: ValueTemplate) {
    const suggestion = this.templateContributionSuggestion(template);
    return `Evidence basis: ${suggestion.suggestedEvidenceTypes
      .slice(0, 2)
      .map((type) => type.replace(/_/g, ' '))
      .join(
        ' or ',
      )}; attribution caveat: ${suggestion.defaultAttributionStrength.replace(/_/g, ' ')}`;
  }

  private templateContributionSuggestion(template: ValueTemplate) {
    return suggestOutcomeContributionFromValueItem({
      ...this.valueDrawerOutcomeContext(template),
      title: template.defaultTitle,
      description: template.defaultDescription,
      outcomeStatement: template.defaultOutcomeStatement,
      technicalInputSummary: [
        template.defaultDescription,
        template.functionalScope,
        template.industryScope,
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  private operationalTemplateMapping(template: ValueTemplate) {
    const text = [
      template.templateName,
      template.shortLabel,
      template.defaultTitle,
      template.shortTitle,
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
    ]
      .join(' ')
      .toLowerCase();
    return Object.entries(VALUE_LIBRARY_OPERATIONAL_MAPPINGS).find(
      ([key]) =>
        text.includes(key.toLowerCase()) ||
        key
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .some((part) => part.length > 5 && text.includes(part)),
    )?.[1];
  }

  private expandOnlyCategory(categoryId: string) {
    this.collapsedCategories.set(
      new Set(
        this.categories()
          .filter((category) => category.id !== categoryId)
          .map((category) => category.id),
      ),
    );
  }

  private expandCategory(categoryId: string) {
    const next = new Set(this.collapsedCategories());
    next.delete(categoryId);
    this.collapsedCategories.set(next);
  }

  private upsertTemplate(template: ValueTemplate) {
    const existing = this.templates().filter((candidate) => candidate.id !== template.id);
    this.templates.set([...existing, template]);
    this.selectedPreviewTemplateId.set(template.id);
  }

  private templateSearchDocument(template: ValueTemplate): LocalSearchDocument {
    return (
      this.templateCatalogMetadataById().get(template.id)?.searchDocument ??
      this.buildTemplateSearchDocument(template)
    );
  }

  private buildTemplateSearchDocument(
    template: ValueTemplate,
    normalizedDomainText = this.templateNormalizedDomainText(template),
  ): LocalSearchDocument {
    return {
      title: this.templateTitle(template),
      fields: [
        { role: 'metadata', value: template.defaultTitle },
        { role: 'metadata', value: template.shortTitle },
        { role: 'metadata', value: template.displayTitle },
        { role: 'metadata', value: template.templateName },
        { role: 'metadata', value: this.categoryName(template.valueCategoryId) },
        { role: 'metadata', value: this.displayCategoryNameById(template.valueCategoryId) },
        { role: 'metadata', value: this.subtypeName(template.valueSubTypeId) },
        { role: 'metadata', value: this.displaySubTypeNameById(template.valueSubTypeId) },
        { role: 'metadata', value: template.functionalScope },
        { role: 'metadata', value: template.industryScope },
        { role: 'metadata', value: template.measureStyle },
        { role: 'metadata', value: template.evidenceType },
        { role: 'metadata', value: this.templateBestFitDomain(template) },
        { role: 'metadata', value: this.templateKpiTagSummary(template) },
        { role: 'metadata', value: this.templateEvidenceCue(template) },
        { role: 'metadata', value: this.templateEvidenceDetail(template) },
        {
          role: 'metadata',
          value: this.templateDomainFilterLabels(template, normalizedDomainText).join(' '),
        },
        { role: 'metadata', value: this.templateEvidencePostureSearchText(template) },
        { role: 'metadata', value: template.impactTypes?.join(' ') },
        { role: 'metadata', value: template.kpiTags?.join(' ') },
        { role: 'metadata', value: template.suggestedKpiKeywords?.join(' ') },
        {
          role: 'metadata',
          value: template.suggestedKpis
            ?.map((kpi) => `${kpi.label} ${kpi.description ?? ''}`)
            .join(' '),
        },
        { role: 'metadata', value: this.compactOutcomeMapping(template) },
        { role: 'metadata', value: this.templateMappingSearchText(template) },
        { role: 'metadata', value: this.templateSourceSystemSearchText(template) },
        { role: 'metadata', value: this.templateManufacturingDomainText(template) },
        { role: 'body', value: template.defaultOutcomeStatement },
        { role: 'body', value: template.defaultDescription },
      ],
    };
  }

  private templateEvidencePostureSearchText(template: ValueTemplate) {
    return [
      template.evidenceType,
      template.measureStyle,
      template.defaultQuantificationType,
      template.defaultNeedleMoverScore != null
        ? `Impact Index ${template.defaultNeedleMoverScore}`
        : '',
      'evidence posture forecast realized estimated qualitative proof measured observed source-backed readiness',
    ].join(' ');
  }

  private templateSourceSystemSearchText(template: ValueTemplate) {
    const text = normalizeSearchText([
      template.templateName,
      template.shortLabel,
      template.defaultTitle,
      template.defaultOutcomeStatement,
      template.defaultDescription,
      template.functionalScope,
      template.industryScope,
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
      ...(template.suggestedKpis ?? []).flatMap((kpi) => [kpi.label, kpi.description]),
    ]);
    const sources: string[] = [];
    if (/material|supplier|shortage|inventory|po|asn/.test(text)) {
      sources.push(
        'ERP MRP procurement Supplier Portal supplier commitment supplier commitments purchase order PO confirmation Past-Due PO Lines ASN Accuracy supplier slip inventory spares system shortage review material readiness',
      );
    }
    if (/mrb|bfe/.test(text)) {
      sources.push(
        'MRB System MRB BFE material review board buyer furnished equipment quality disposition working capital',
      );
    }
    if (/production|completion|wip|line|schedule|mes|closeout|release/.test(text)) {
      sources.push('MES work release production control completion dashboard quality inspection');
    }
    if (/quality|inspection|fpy|mrb|nonconformance|rework|scrap/.test(text)) {
      sources.push('QMS Quality Inspection MRB System nonconformance review first pass yield FPY');
    }
    if (/aog|mro|service|field|customer|repair/.test(text)) {
      sources.push(
        'AOG Support Desk Maintenance Work Order System MRO CRM field service product support response',
      );
    }
    if (/engineering|plm|routing|work instruction|digital thread|change/.test(text)) {
      sources.push('PLM MES engineering change digital thread routing work instruction');
    }
    if (/machine|asset|tool|oee|downtime|maintenance|iot|cmms|mtbf|mttr/.test(text)) {
      sources.push('Machine Telemetry CMMS maintenance work order system OEE downtime');
    }
    return sources.join(' ');
  }

  private templateManufacturingDomainText(template: ValueTemplate) {
    const baseText = [
      template.industryScope,
      template.functionalScope,
      this.categoryName(template.valueCategoryId),
      this.subtypeName(template.valueSubTypeId),
    ].join(' ');
    return [baseText, this.contextualManufacturingSearchText(baseText)].join(' ');
  }

  private contextualManufacturingSearchText(value: string) {
    const text = normalizeSearchText(value);
    const aliases: string[] = [];
    if (/\b(material|supplier|shortage|inventory|procurement|asn)\b/.test(text)) {
      aliases.push(
        'manufacturing material readiness supply chain ERP MRP procurement Supplier Portal supplier commitment purchase order PO confirmation Past-Due PO Lines ASN Accuracy supplier slip inventory spares system shortage review',
      );
    }
    if (/\b(mrb|bfe)\b/.test(text)) {
      aliases.push(
        'MRB System MRB BFE material review board buyer furnished equipment quality disposition working capital',
      );
    }
    if (/\b(final assembly|assembly|aircraft delivery|delivery)\b/.test(text)) {
      aliases.push('manufacturing final assembly line aircraft delivery release readiness');
    }
    if (/\b(production|completion|wip|line|schedule|closeout|release)\b/.test(text)) {
      aliases.push('MES work release production control completion dashboard quality inspection');
    }
    if (/\b(quality|inspection|fpy|nonconformance|rework|scrap)\b/.test(text)) {
      aliases.push('QMS Quality Inspection MRB System nonconformance first pass yield FPY');
    }
    if (/\b(aog|mro|service|field|customer|repair)\b/.test(text)) {
      aliases.push(
        'AOG Support Desk Maintenance Work Order System MRO CRM field service product support response',
      );
    }
    if (/\b(machine|asset|tool|oee|downtime|maintenance|iot|cmms|mtbf|mttr)\b/.test(text)) {
      aliases.push('Machine Telemetry CMMS maintenance work order system OEE downtime');
    }
    return aliases.join(' ');
  }

  private templateMappingSearchText(template: ValueTemplate) {
    const mapping = this.operationalTemplateMapping(template);
    if (!mapping) {
      return '';
    }
    return [
      ...mapping.likelyOutcomeMetricIds.map((id) => outcomeMetricById(id)?.name),
      ...mapping.leadingIndicatorIds.map((id) => leadingIndicatorById(id)?.name),
      ...mapping.defaultEvidenceTypes,
      ...mapping.defaultUnitOptions,
      ...mapping.contributionTypes,
      mapping.leadershipInterpretationTemplate,
      mapping.attributionDefault,
    ]
      .filter(Boolean)
      .join(' ');
  }

  private sortTemplates(templates: ValueTemplate[], query: string) {
    const scored = [...templates];
    switch (this.sortBy()) {
      case 'alphabetical':
        return scored.sort((a, b) => this.templateTitle(a).localeCompare(this.templateTitle(b)));
      case 'recentlyUpdated':
        return scored.sort(
          (a, b) => this.templateTime(b, 'updatedAt') - this.templateTime(a, 'updatedAt'),
        );
      case 'newestCustom':
        return scored.sort((a, b) => {
          const sourceRank = Number(a.isSeeded !== false) - Number(b.isSeeded !== false);
          return (
            sourceRank || this.templateTime(b, 'createdAt') - this.templateTime(a, 'createdAt')
          );
        });
      case 'mostUsed':
        return scored.sort((a, b) => this.templateSignalCount(b) - this.templateSignalCount(a));
      default:
        return scored;
    }
  }

  private templateTime(template: ValueTemplate, field: 'createdAt' | 'updatedAt') {
    const value =
      field === 'updatedAt' ? (template.updatedAt ?? template.createdAt) : template.createdAt;
    return value ? Date.parse(value) || 0 : 0;
  }

  private templateSignalCount(template: ValueTemplate) {
    return (
      (template.suggestedKpis?.length ?? 0) * 2 +
      (template.kpiTags?.length ?? 0) +
      (template.impactTypes?.length ?? 0)
    );
  }

  private templatePayload() {
    return {
      valueCategoryId: this.templateDraft.valueCategoryId,
      valueSubTypeId: this.templateDraft.valueSubTypeId,
      defaultTitle: this.templateDraft.defaultTitle.trim(),
      shortTitle: this.templateDraft.shortTitle.trim() || this.templateDraft.defaultTitle.trim(),
      defaultOutcomeStatement: this.templateDraft.defaultOutcomeStatement.trim(),
      defaultDescription: this.templateDraft.defaultDescription,
      defaultQuantificationType: this.templateDraft.defaultQuantificationType,
      defaultBeneficiaryType: this.templateDraft.defaultBeneficiaryType,
      impactTypes: splitList(this.templateDraft.impactTypesText) as ValueImpactType[],
      evidenceType: this.templateDraft.evidenceType,
      measureStyle: this.templateDraft.measureStyle,
      kpiTags: splitList(this.templateDraft.kpiTagsText),
      suggestedKpis: parseSuggestedKpis(this.templateDraft.suggestedKpisText),
      defaultNeedleMoverScore: Number(this.templateDraft.defaultNeedleMoverScore) || 6,
      suggestedKpiKeywords: splitList(
        `${this.templateDraft.kpiTagsText}, ${this.templateDraft.defaultTitle}`,
      ),
      industryScope: 'custom',
      functionalScope: 'custom',
    };
  }

  private draftFromTemplate(template: ValueTemplate): TemplateDraft {
    return {
      id: template.id,
      valueCategoryId: template.valueCategoryId,
      valueSubTypeId: template.valueSubTypeId,
      defaultTitle: template.defaultTitle,
      shortTitle: template.shortTitle ?? template.displayTitle ?? template.defaultTitle,
      defaultOutcomeStatement: template.defaultOutcomeStatement,
      defaultDescription: template.defaultDescription ?? '',
      defaultQuantificationType: template.defaultQuantificationType,
      defaultBeneficiaryType: template.defaultBeneficiaryType,
      impactTypesText: (template.impactTypes ?? ['Visibility']).join(', '),
      evidenceType: template.evidenceType ?? 'Qualitative Proof',
      measureStyle: template.measureStyle ?? 'Narrative',
      kpiTagsText: (template.kpiTags ?? []).join(', '),
      suggestedKpisText: (template.suggestedKpis ?? [])
        .map((kpi) => `${kpi.label} | ${kpi.unitOfMeasure} | ${kpi.direction}`)
        .join('\n'),
      defaultNeedleMoverScore: template.defaultNeedleMoverScore ?? 6,
    };
  }

  private emptyTemplateDraft(): TemplateDraft {
    return {
      valueCategoryId: '',
      valueSubTypeId: '',
      defaultTitle: '',
      shortTitle: '',
      defaultOutcomeStatement: '',
      defaultDescription: '',
      defaultQuantificationType: 'qualitative',
      defaultBeneficiaryType: 'internal_operations',
      impactTypesText: 'Visibility',
      evidenceType: 'Estimated',
      measureStyle: 'Partially Quantified',
      kpiTagsText: 'Cycle Time',
      suggestedKpisText: 'Cycle time reduction | days | decrease',
      defaultNeedleMoverScore: 6,
    };
  }
}

function groupItemsBy<T>(items: readonly T[], keyOf: (item: T) => string | null | undefined) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (!key) {
      continue;
    }
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

function countItemsBy<T>(items: readonly T[], keyOf: (item: T) => string | null | undefined) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = keyOf(item);
    if (!key) {
      continue;
    }
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function currentQuarterEnd(today: string) {
  const date = new Date(`${today}T00:00:00Z`);
  const quarterEndMonth = Math.floor(date.getUTCMonth() / 3) * 3 + 2;
  const quarterEnd = new Date(Date.UTC(date.getUTCFullYear(), quarterEndMonth + 1, 0));
  return quarterEnd.toISOString().slice(0, 10);
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}

function firstQueryValue(value: string | null) {
  return (
    value
      ?.split(',')
      .map((part) => part.trim())
      .find(Boolean) ?? ''
  );
}

function parseRouteIdSet(value: string | null) {
  return new Set(
    (value ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean),
  );
}

function routeTimingFilter(value: string | null): StoryHorizonFilter {
  return value === 'recent' || value === 'upcoming' ? value : 'all';
}

function stripValueStoryQuery(query: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => Boolean(value))) as Record<
    string,
    string
  >;
}

function uniqueValueStoryIds(values: Array<string | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))));
}

function valueItemNeedsLabel(count: number) {
  return count === 1 ? 'needs' : 'need';
}

function splitList(value: string) {
  return Array.from(
    new Set(
      value
        .split(/[,;\n]/)
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  );
}

function compactList(values: string[], limit: number) {
  const compact = values
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, limit);
  const remaining = Math.max(values.length - compact.length, 0);
  return remaining ? `${compact.join(', ')} +${remaining}` : compact.join(', ');
}

function parseSuggestedKpis(value: string): SuggestedKpi[] {
  return value
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, unitOfMeasure = 'count', direction = 'decrease'] = line
        .split('|')
        .map((part) => part.trim());
      return {
        key: label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, ''),
        label,
        unitOfMeasure,
        direction: normalizeDirection(direction),
      };
    });
}

function normalizeDirection(value: string): SuggestedKpiDirection {
  return value === 'increase' || value === 'maintain' ? value : 'decrease';
}
