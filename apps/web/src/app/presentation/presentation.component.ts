import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';
import { ValueTrakApi } from '../core/api.service';
import {
  type PresentationTimelineMode,
  parsePresentationTimelineMode,
  parseValueStoryViewState,
} from '../core/value-story-view-state';
import {
  PRESENTATION_TIMELINE_DENSITY_OPTIONS,
  PRESENTATION_TIMELINE_HORIZON_OPTIONS,
  PRESENTATION_TIMELINE_PRESET_OPTIONS,
  PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS,
  buildPresentationTimelineViewModel,
  dateLeftWithinWindow,
  isPresentationTimelineValueFocus,
  parsePresentationTimelineDensity,
  isPresentationTimelinePreset,
  parsePresentationTimelinePortfolioPreset,
  parsePresentationTimelinePositiveInteger,
  parsePresentationTimelineValueFocus,
  presentationTimelineDensityDefaults,
  resolvePresentationTimelineFilters,
  resolvePresentationTimelineConfiguration,
  type PresentationTimelineConfiguration,
  type PresentationTimelineDensity,
  type PresentationTimelineValueFocus,
  type PresentationTimelineVisualNode,
} from './presentation-timeline-view-model';
import {
  buildExecutiveTimelineBriefingViewModel,
  type ExecutiveTimelineBriefingViewModel,
} from './executive-timeline-briefing-view-model';
import { exportPresentationTimelineImage } from './presentation-image-export';
import { PresentationValueCardComponent } from './presentation-value-card.component';

@Component({
  selector: 'ivt-presentation',
  imports: [PresentationValueCardComponent],
  template: `
    <main
      class="presentation-page export-page timeline-artifact-page"
      [class.capture-artifact]="captureMode()"
      [class.presentation-configured-route]="showPresentationControls()"
      [attr.data-density]="viewModel()?.filterState?.density ?? draftConfiguration().density"
    >
      @if (showPresentationControls()) {
        <section
          class="presentation-config-panel"
          data-export-hidden="true"
          aria-label="Presentation timeline configuration"
        >
          <header class="presentation-generator-commandbar">
            <div class="presentation-config-heading">
              <span>Timeline slide builder</span>
              <strong>{{
                configurationDirty() ? 'Draft changes pending' : 'Slide is current'
              }}</strong>
              <p class="presentation-preview-guidance">{{ previewGuidance() }}</p>
            </div>

            <label class="presentation-config-control preset-control">
              <span>Portfolio preset</span>
              <select
                [value]="draftConfiguration().selectedPortfolioPreset"
                aria-label="Portfolio preset"
                (change)="setDraftPortfolioPreset($event)"
              >
                @for (option of presetOptions; track option.id) {
                  <option
                    [value]="option.id"
                    [selected]="draftConfiguration().selectedPortfolioPreset === option.id"
                  >
                    {{ option.label }}
                  </option>
                }
              </select>
              <em>{{ selectedPresetDescription() }}</em>
            </label>

            <label class="presentation-config-control horizon-control">
              <span>Horizon</span>
              <select
                [value]="draftConfiguration().selectedDateHorizon"
                aria-label="Horizon"
                (change)="setDraftDateHorizon($event)"
              >
                @for (option of horizonOptions; track option.id) {
                  <option
                    [value]="option.id"
                    [selected]="draftConfiguration().selectedDateHorizon === option.id"
                  >
                    {{ option.label }}
                  </option>
                }
              </select>
              <em>{{ selectedHorizonDescription() }}</em>
            </label>

            <fieldset
              class="presentation-status-selector presentation-timing-selector"
              aria-label="Recent and upcoming value inclusion"
            >
              <legend>Include timing</legend>
              <div>
                @for (option of primaryValueFocusOptions; track option.id) {
                  <label>
                    <input
                      type="checkbox"
                      [checked]="isValueFocusSelected(option.id)"
                      (change)="toggleValueFocus(option.id, $event)"
                    />
                    <span>{{ option.label }}</span>
                  </label>
                }
              </div>
            </fieldset>

            <label class="presentation-config-control density-control">
              <span>Slide density</span>
              <select
                [value]="draftConfiguration().density"
                aria-label="Slide density"
                (change)="setDraftDensity($event)"
              >
                @for (option of densityOptions; track option.id) {
                  <option
                    [value]="option.id"
                    [selected]="draftConfiguration().density === option.id"
                  >
                    {{ option.label }}
                  </option>
                }
              </select>
              <em>{{ selectedDensityDescription() }}</em>
            </label>

            <div class="presentation-config-state">
              <strong>{{ appliedConfigurationLabel() }}</strong>
              <span>{{ draftConfigurationSummary() }}</span>
              @if (exportStatusMessage(); as message) {
                <em data-state="success">{{ message }}</em>
              }
              @if (exportErrorMessage(); as message) {
                <em data-state="error">{{ message }}</em>
              }
            </div>

            <details class="presentation-more-filters advanced-control">
              <summary>More filters</summary>
              <div class="presentation-more-filters-panel">
                <fieldset
                  class="presentation-status-selector"
                  aria-label="Additional value emphasis"
                >
                  <legend>Additional emphasis</legend>
                  <div>
                    @for (option of advancedValueFocusOptions; track option.id) {
                      <label>
                        <input
                          type="checkbox"
                          [checked]="isValueFocusSelected(option.id)"
                          (change)="toggleValueFocus(option.id, $event)"
                        />
                        <span>{{ option.label }}</span>
                      </label>
                    }
                  </div>
                </fieldset>

                <div class="presentation-more-filter-numbers">
                  <label class="presentation-config-control compact-number-control">
                    <span>Max rows</span>
                    <input
                      type="number"
                      min="3"
                      max="8"
                      [value]="draftConfiguration().maxInitiativeRows"
                      aria-label="Max initiatives or program rows"
                      (change)="setDraftMaxInitiativeRows($event)"
                    />
                  </label>

                  <label class="presentation-config-control compact-number-control">
                    <span>Cards per row</span>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      [value]="draftConfiguration().maxValueCardsPerInitiative"
                      aria-label="Max value cards per initiative or program"
                      (change)="setDraftMaxValueCards($event)"
                    />
                  </label>
                </div>
              </div>
            </details>

            <div class="presentation-config-actions">
              <button
                class="presentation-regenerate-button"
                type="button"
                [disabled]="regenerating()"
                (click)="regenerateTimeline()"
              >
                {{ regenerating() ? 'Regenerating...' : 'Regenerate' }}
              </button>
              <button
                class="presentation-export-button"
                type="button"
                [disabled]="loading() || regenerating() || exportingImage() || !viewModel()"
                (click)="exportTimelineImage()"
              >
                {{ exportingImage() ? 'Exporting...' : 'Export image' }}
              </button>
              <button
                class="presentation-capture-button"
                type="button"
                [disabled]="loading() || regenerating()"
                (click)="openCaptureTimeline()"
              >
                Open capture
              </button>
            </div>
          </header>
        </section>
      }

      @if (loading() || regenerating()) {
        <section
          class="presentation-preparing-shell"
          data-export-hidden="true"
          role="status"
          aria-live="polite"
          aria-label="Preparing presentation timeline"
        >
          <div class="presentation-preparing-copy">
            <span>Preparing briefing view</span>
            <strong>{{
              regenerating()
                ? 'Regenerating slide from selected filters'
                : 'Building slide from roadmap value data'
            }}</strong>
            <p>Final slide content appears only after the briefing view is ready.</p>
          </div>

          <div class="presentation-preparing-preview" aria-hidden="true">
            <div class="skeleton-slide-header">
              <span></span>
              <strong></strong>
              <p></p>
            </div>
            <div class="skeleton-callout-grid">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <div class="skeleton-timeline-card">
              @for (row of skeletonRows; track row) {
                <span [style.--skeleton-row]="row"></span>
              }
            </div>
          </div>
        </section>
      } @else if (loadError()) {
        <div class="loading-state presentation-load-error">{{ loadError() }}</div>
      } @else if (viewModel(); as vm) {
        <section
          #timelineSlideCanvas
          class="executive-slide executive-timeline-slide ppt-safe-slide"
          data-export-surface="presentation-timeline-slide"
          [attr.data-mode]="vm.selectedDateHorizon"
          [attr.data-density]="vm.filterState.density"
          [attr.data-portfolio-preset]="vm.portfolioPreset"
          [attr.data-concise-portfolio]="vm.exportMetadata.concisePortfolioView ? 'true' : null"
          aria-label="Roadmap Value Delivery Timeline"
        >
          <header class="timeline-slide-header">
            <div class="timeline-slide-header-main">
              <div class="slide-title-block">
                <p class="slide-kicker">Executive Roadmap Briefing</p>
                <h1>{{ vm.briefingTitle }}</h1>
                <p class="slide-subtitle">{{ vm.storyHeadline }}</p>
                <p class="slide-scope-summary" aria-label="Selected portfolio and program scope">
                  <span>Scope</span>
                  <strong>{{ vm.portfolioPresetLabel }}</strong>
                  <em>{{ vm.exportMetadata.scopeSummary }}</em>
                </p>
              </div>
              <aside class="slide-briefing-meta" aria-label="Briefing context">
                <span>Mode</span>
                <strong>{{ vm.exportMetadata.modeLabel }}</strong>
                <span>Portfolio preset</span>
                <strong>{{ vm.portfolioPresetLabel }}</strong>
                <span>Horizon</span>
                <strong>{{ vm.exportMetadata.dateRangeLabel }}</strong>
                <span>Generated</span>
                <strong>{{ vm.exportMetadata.generatedLabel }}</strong>
              </aside>
            </div>

            <section class="executive-callout-strip" aria-label="Executive value callouts">
              @for (callout of vm.headerMetricCards; track callout.id) {
                <article
                  [attr.data-tone]="callout.tone"
                  [attr.data-state]="callout.state"
                  [attr.aria-label]="
                    callout.label + ': ' + callout.countLabel + '. ' + callout.title
                  "
                >
                  <div class="callout-card-topline">
                    <span>{{ callout.label }}</span>
                    <strong class="callout-count" [attr.aria-label]="callout.countLabel">{{
                      callout.count
                    }}</strong>
                  </div>
                  <strong class="callout-title">{{ callout.title }}</strong>
                </article>
              }
            </section>
          </header>

          <section class="executive-timeline-body" aria-label="Main initiative timeline">
            <header class="timeline-body-context">
              <div>
                <span>Timeline / Gantt</span>
                <strong>{{
                  vm.exportMetadata.concisePortfolioView
                    ? 'Executive program story lanes'
                    : 'Program value groups and initiatives'
                }}</strong>
              </div>
              @if (!vm.exportMetadata.concisePortfolioView) {
                <div class="proof-highlight-row" aria-label="Highest priority value proof">
                  @for (chip of vm.valueFocusChips; track chip.label) {
                    <span [attr.data-state]="chip.tone">{{ chip.label }}</span>
                  } @empty {
                    <span data-state="evidence-needed">No value proof in scope</span>
                  }
                </div>
              }
            </header>

            <div class="presentation-axis">
              <span class="axis-label">{{
                vm.exportMetadata.concisePortfolioView ? 'Program lane' : 'Program / initiative'
              }}</span>
              <div class="axis-ticks">
                @for (tick of vm.exportMetadata.slideTicks; track tick.key) {
                  <span [class.major-tick]="tick.major" [style.left.%]="tick.left">{{
                    tick.label
                  }}</span>
                }
              </div>
            </div>

            <div
              class="presentation-lane-stage"
              [style.--program-group-count]="vm.programStoryGroups.length"
              [style.--initiative-row-count]="vm.visibleInitiativeCount"
            >
              <div class="presentation-grid-lines" aria-hidden="true">
                @for (tick of vm.exportMetadata.slideTicks; track tick.key) {
                  <span [class.major-grid-line]="tick.major" [style.left.%]="tick.left"></span>
                }
              </div>
              @if (vm.exportMetadata.todayInRange) {
                <div class="presentation-today-marker" [style.left]="todayPosition(vm)">
                  <span>Today</span>
                </div>
              }

              @for (group of vm.programStoryGroups; track group.programId) {
                <article
                  class="presentation-program-group"
                  [class.presentation-program-story-group]="vm.exportMetadata.concisePortfolioView"
                >
                  <header
                    class="presentation-program-header"
                    [attr.data-health]="group.summary.healthTone"
                  >
                    <div class="presentation-program-heading">
                      <strong [title]="group.programName">{{ group.programName }}</strong>
                      <span class="presentation-program-theme" [title]="group.businessTheme">{{
                        group.businessTheme
                      }}</span>
                    </div>
                  </header>

                  @for (lane of group.rows; track lane.id) {
                    <div
                      class="presentation-timeline-lane"
                      [class.presentation-timeline-lane--two-callout-lanes]="lane.layout.lanes > 1"
                      [style.--lane-index]="lane.slideRowIndex"
                    >
                      <div
                        class="presentation-lane-label"
                        [attr.aria-label]="
                          lane.programDisplayName +
                          ' program initiative ' +
                          lane.initiativeDisplayName
                        "
                      >
                        <strong
                          class="presentation-initiative-name"
                          [title]="
                            vm.exportMetadata.concisePortfolioView
                              ? group.programName
                              : lane.initiativeName
                          "
                          >{{
                            vm.exportMetadata.concisePortfolioView
                              ? group.programName
                              : lane.initiativeDisplayName
                          }}</strong
                        >
                        <div class="presentation-row-subline">
                          <span
                            class="presentation-initiative-outcome"
                            [title]="
                              vm.exportMetadata.concisePortfolioView
                                ? group.businessTheme
                                : lane.businessOutcome
                            "
                            >{{
                              vm.exportMetadata.concisePortfolioView
                                ? group.businessTheme
                                : lane.businessOutcome
                            }}</span
                          >
                          @if (lane.primaryMetricLabel) {
                            <span
                              class="presentation-row-metric"
                              [title]="'KPI / Metric: ' + lane.primaryMetricLabel"
                              >KPI / Metric: {{ lane.primaryMetricLabel }}</span
                            >
                          }
                        </div>
                      </div>
                      <div class="presentation-lane-track">
                        <div
                          class="presentation-lane-bar"
                          [attr.data-status]="lane.initiativeStatus"
                          [style.left.%]="dateLeft(lane.startDate, vm)"
                          [style.width.%]="dateWidth(lane.startDate, lane.endDate, vm)"
                        ></div>
                        @for (node of lane.layout.nodes; track node.id) {
                          <span
                            class="presentation-card-date-anchor"
                            [attr.data-state]="node.visualState"
                            [style.left.%]="node.anchorLeft"
                            [style.top.px]="node.anchorTop"
                            aria-hidden="true"
                          ></span>
                          @if (node.connectorWidth > 0.15) {
                            <span
                              class="presentation-card-connector"
                              [attr.data-state]="node.visualState"
                              [style.left.%]="node.connectorLeft"
                              [style.width.%]="node.connectorWidth"
                              [style.top.px]="node.connectorTop"
                              aria-hidden="true"
                            ></span>
                          }
                          @if (node.kind === 'cluster') {
                            <ivt-presentation-value-card
                              class="presentation-value-card-anchor presentation-layout-card"
                              [class.card-compact]="node.compact"
                              [class.program-story-card]="vm.exportMetadata.concisePortfolioView"
                              [card]="node.representativeCard"
                              [count]="node.valueCards.length"
                              [visualState]="node.visualState"
                              [style.left.%]="node.left"
                              [style.width.%]="node.cardWidth"
                              [style.top.px]="cardTop(node)"
                              [attr.data-layout-mode]="node.layoutMode"
                              [title]="node.tooltip"
                            ></ivt-presentation-value-card>
                          } @else {
                            <ivt-presentation-value-card
                              class="presentation-value-card-anchor presentation-layout-card"
                              [class.card-compact]="node.compact"
                              [class.program-story-card]="vm.exportMetadata.concisePortfolioView"
                              [card]="node.valueCard"
                              [visualState]="node.visualState"
                              [style.left.%]="node.left"
                              [style.width.%]="node.cardWidth"
                              [style.top.px]="cardTop(node)"
                              [attr.data-layout-mode]="node.layoutMode"
                              [title]="node.tooltip"
                            ></ivt-presentation-value-card>
                          }
                        }
                      </div>
                    </div>
                  }
                </article>
              } @empty {
                <div class="slide-empty-state presentation-empty-state">
                  <h2>{{ vm.emptyState?.title ?? 'No visible roadmap value' }}</h2>
                  <p>
                    {{
                      vm.emptyState?.detail ??
                        'Widen the date range or reduce filters to create a leadership-ready timeline.'
                    }}
                  </p>
                  @if (vm.emptyState?.action) {
                    <p class="presentation-empty-action">{{ vm.emptyState?.action }}</p>
                  }
                </div>
              }
            </div>
          </section>

          <footer class="timeline-slide-footer">
            <div class="presentation-legend" aria-label="Timeline legend">
              @for (item of vm.exportMetadata.legendItems; track item.id) {
                <span>
                  <i
                    [class.legend-duration]="item.icon === 'duration'"
                    [class.legend-cluster]="item.icon === 'cluster'"
                    [class.legend-score]="item.icon === 'score'"
                    [attr.data-state]="item.state ?? null"
                    >{{ item.text ?? '' }}</i
                  >
                  {{ item.label }}
                </span>
              }
            </div>
            <p class="presentation-footer-note">
              <strong>{{ vm.exportMetadata.trustFooter }}</strong>
              <span class="footer-priority-note">{{ vm.omittedSummary.footerAdvisory }}</span>
              @if (vm.exportMetadata.concisePortfolioView) {
                <span class="footer-selection-note">
                  Selected {{ vm.summary.selectedValueCardCount }} from
                  {{ vm.summary.selectedValueCardCount + vm.omittedSummary.hiddenValueItemCount }}
                  value moments.
                </span>
              }
              @if (vm.summary.financeReviewFooterNote) {
                <span class="footer-finance-note">{{ vm.summary.financeReviewFooterNote }}</span>
              }
              @if (vm.summary.sourceProofFooterNote) {
                <span class="footer-source-proof-note">
                  {{ vm.summary.sourceProofFooterNote }}
                </span>
              }
              @if (vm.summary.kpiMetricGapFooterNote) {
                <span class="footer-metric-gap-note">
                  {{ vm.summary.kpiMetricGapFooterNote }}
                </span>
              }
              <span class="footer-generated-note">
                {{ vm.exportMetadata.modeLabel }} | Generated {{ vm.exportMetadata.generatedLabel }}
              </span>
            </p>
          </footer>
        </section>
      } @else {
        <div class="loading-state">Preparing the executive timeline artifact...</div>
      }
    </main>
  `,
})
export class PresentationComponent implements OnDestroy {
  @ViewChild('timelineSlideCanvas') private timelineSlideCanvas?: ElementRef<HTMLElement>;

  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly initialDateHorizon = parsePresentationTimelineMode(
    this.route.snapshot.queryParamMap,
  );
  private readonly baseFilters = parseValueStoryViewState(
    this.route.snapshot.queryParamMap,
    'presentation',
  );
  private readonly initialConfiguration = resolvePresentationTimelineConfiguration({
    selectedPortfolioPreset: parsePresentationTimelinePortfolioPreset(
      this.route.snapshot.queryParamMap,
    ),
    selectedDateHorizon: this.initialDateHorizon,
    selectedValueFocus: parsePresentationTimelineValueFocus(this.route.snapshot.queryParamMap),
    maxInitiativeRows: parsePresentationTimelinePositiveInteger(this.route.snapshot.queryParamMap, [
      'maxRows',
      'maxInitiativeRows',
      'maxProgramRows',
    ]),
    maxValueCardsPerInitiative: parsePresentationTimelinePositiveInteger(
      this.route.snapshot.queryParamMap,
      ['maxCards', 'maxValueCards', 'maxValueCardsPerInitiative'],
    ),
    density: parsePresentationTimelineDensity(this.route.snapshot.queryParamMap),
  });
  private dataSubscription?: Subscription;

  protected readonly presetOptions = PRESENTATION_TIMELINE_PRESET_OPTIONS;
  protected readonly horizonOptions = PRESENTATION_TIMELINE_HORIZON_OPTIONS;
  protected readonly valueFocusOptions = PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS;
  protected readonly primaryValueFocusOptions = PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS.filter(
    (option) => option.id === 'recent-delivered' || option.id === 'near-term-upcoming',
  );
  protected readonly advancedValueFocusOptions = PRESENTATION_TIMELINE_VALUE_FOCUS_OPTIONS.filter(
    (option) => option.id !== 'recent-delivered' && option.id !== 'near-term-upcoming',
  );
  protected readonly densityOptions = PRESENTATION_TIMELINE_DENSITY_OPTIONS;
  protected readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  protected readonly captureMode = signal(this.route.snapshot.data['capture'] === true);
  protected readonly configureMode = signal(
    this.route.snapshot.queryParamMap.get('configure') === 'true',
  );
  protected readonly showPresentationControls = computed(
    () => !this.captureMode() && this.configureMode(),
  );
  protected readonly loading = signal(true);
  protected readonly regenerating = signal(false);
  protected readonly exportingImage = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly exportStatusMessage = signal<string | null>(null);
  protected readonly exportErrorMessage = signal<string | null>(null);
  protected readonly draftConfiguration = signal<PresentationTimelineConfiguration>(
    this.initialConfiguration,
  );
  protected readonly appliedConfiguration = signal<PresentationTimelineConfiguration>(
    this.initialConfiguration,
  );
  protected readonly viewModel = signal<ExecutiveTimelineBriefingViewModel | null>(null);
  protected readonly configurationDirty = computed(
    () => !samePresentationConfiguration(this.draftConfiguration(), this.appliedConfiguration()),
  );
  protected readonly appliedConfigurationLabel = computed(() =>
    this.configurationLabel(this.appliedConfiguration()),
  );
  protected readonly selectedPresetDescription = computed(
    () =>
      this.presetOptions.find(
        (option) => option.id === this.draftConfiguration().selectedPortfolioPreset,
      )?.description ?? 'Concise portfolio view across all programs.',
  );
  protected readonly selectedHorizonDescription = computed(
    () =>
      this.horizonOptions.find(
        (option) => option.id === this.draftConfiguration().selectedDateHorizon,
      )?.description ?? 'Current operating-review year.',
  );
  protected readonly selectedDensityDescription = computed(
    () =>
      this.densityOptions.find((option) => option.id === this.draftConfiguration().density)
        ?.description ?? 'Balanced one-page briefing density.',
  );
  protected readonly draftConfigurationSummary = computed(() => {
    const configuration = this.draftConfiguration();
    return `${configuration.maxInitiativeRows} rows max | ${configuration.maxValueCardsPerInitiative} cards per row | ${this.selectedValueFocusLabel(configuration)}`;
  });
  protected readonly previewGuidance = computed(() => {
    const configuration = this.draftConfiguration();
    const preset =
      this.presetOptions.find((option) => option.id === configuration.selectedPortfolioPreset)
        ?.label ?? 'All Programs concise';
    const horizon =
      this.horizonOptions.find((option) => option.id === configuration.selectedDateHorizon)
        ?.label ?? 'Annual operating review';
    if (this.configurationDirty()) {
      return `${preset} / ${horizon} draft ready. Select Regenerate to rebuild the slide.`;
    }
    const viewModel = this.viewModel();
    if (!viewModel) {
      return `${preset} / ${horizon}. Choose scope, timing, and density before generating.`;
    }
    return `${viewModel.summary.programCount} programs, ${viewModel.summary.selectedValueCardCount} value cards: ${viewModel.summary.deliveredCount} recent and ${viewModel.summary.upcomingCount} upcoming.`;
  });

  constructor() {
    this.loadTimeline(this.initialConfiguration, { initial: true, honorRouteWindow: true });
  }

  ngOnDestroy() {
    this.dataSubscription?.unsubscribe();
  }

  protected setDraftPortfolioPreset(event: Event) {
    const value = (event.target as HTMLSelectElement | null)?.value;
    if (!isPresentationTimelinePreset(value)) {
      return;
    }
    this.updateDraft({ selectedPortfolioPreset: value });
  }

  protected setDraftDateHorizon(event: Event) {
    const value = (event.target as HTMLSelectElement | null)?.value;
    if (!isPresentationTimelineMode(value)) {
      return;
    }
    this.updateDraft({ selectedDateHorizon: value });
  }

  protected setDraftDensity(event: Event) {
    const value = (event.target as HTMLSelectElement | null)?.value;
    if (!isPresentationTimelineDensity(value)) {
      return;
    }
    const current = this.draftConfiguration();
    const defaults = presentationTimelineDensityDefaults(value, current.selectedDateHorizon);
    this.updateDraft({
      density: value,
      maxInitiativeRows: defaults.maxInitiativeRows,
      maxValueCardsPerInitiative: defaults.maxValueCardsPerInitiative,
    });
  }

  protected setDraftMaxInitiativeRows(event: Event) {
    this.updateDraft({
      maxInitiativeRows: (event.target as HTMLInputElement | null)?.value,
    });
  }

  protected setDraftMaxValueCards(event: Event) {
    this.updateDraft({
      maxValueCardsPerInitiative: (event.target as HTMLInputElement | null)?.value,
    });
  }

  protected isValueFocusSelected(value: PresentationTimelineValueFocus) {
    return this.draftConfiguration().selectedValueFocus.includes(value);
  }

  protected toggleValueFocus(value: PresentationTimelineValueFocus, event: Event) {
    if (!isPresentationTimelineValueFocus(value)) {
      return;
    }
    const checked = Boolean((event.target as HTMLInputElement | null)?.checked);
    const current = this.draftConfiguration();
    const selected = checked
      ? [...current.selectedValueFocus, value]
      : current.selectedValueFocus.filter((item) => item !== value);
    if (!selected.length) {
      return;
    }
    this.updateDraft({ selectedValueFocus: selected });
  }

  protected regenerateTimeline() {
    const configuration = this.draftConfiguration();
    this.loadTimeline(configuration, { initial: false, honorRouteWindow: false });
    this.updateConfigurationQuery(configuration);
  }

  protected openCaptureTimeline() {
    void this.router.navigate(['/capture/timeline'], {
      queryParams: this.captureQueryParams(this.draftConfiguration()),
    });
  }

  protected async exportTimelineImage() {
    const slideElement = this.timelineSlideCanvas?.nativeElement;
    const viewModel = this.viewModel();
    if (!slideElement || !viewModel || this.loading() || this.regenerating()) {
      return;
    }

    this.exportingImage.set(true);
    this.exportStatusMessage.set(null);
    this.exportErrorMessage.set(null);
    try {
      const result = await exportPresentationTimelineImage(slideElement, viewModel);
      this.exportStatusMessage.set(`Image download started: ${result.fileName}`);
    } catch {
      this.exportErrorMessage.set('Image export failed. Try again after the slide is ready.');
    } finally {
      this.exportingImage.set(false);
    }
  }

  private loadTimeline(
    configuration: PresentationTimelineConfiguration,
    options: { initial: boolean; honorRouteWindow: boolean },
  ) {
    const filters = resolvePresentationTimelineFilters(
      this.baseFilters,
      configuration.selectedDateHorizon,
      options.honorRouteWindow ? this.route.snapshot.queryParamMap : { get: () => null },
    );
    this.loadError.set(null);
    this.exportStatusMessage.set(null);
    this.exportErrorMessage.set(null);
    if (options.initial) {
      this.loading.set(true);
    } else {
      this.regenerating.set(true);
    }
    this.viewModel.set(null);
    this.dataSubscription?.unsubscribe();

    this.dataSubscription = forkJoin({
      dashboard: this.api.dashboard(filters),
      timeline: this.api.timeline(filters),
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      categories: this.api.categories(),
    }).subscribe({
      next: (result) => {
        const generatedAt = options.initial ? undefined : new Date();
        const presentationViewModel = buildPresentationTimelineViewModel({
          dashboard: result.dashboard,
          timeline: result.timeline,
          filters,
          businessAreas: result.businessAreas,
          programs: result.programs,
          categories: result.categories,
          selectedDateHorizon: configuration.selectedDateHorizon,
          selectedPortfolioPreset: configuration.selectedPortfolioPreset,
          selectedValueFocus: configuration.selectedValueFocus,
          maxInitiativeRows: configuration.maxInitiativeRows,
          maxValueCardsPerInitiative: configuration.maxValueCardsPerInitiative,
          density: configuration.density,
          generatedAt,
        });
        const viewModel = buildExecutiveTimelineBriefingViewModel(presentationViewModel);
        this.appliedConfiguration.set(configuration);
        this.viewModel.set(viewModel);
        this.loading.set(false);
        this.regenerating.set(false);
      },
      error: () => {
        this.viewModel.set(null);
        this.loading.set(false);
        this.regenerating.set(false);
        this.loadError.set(
          'The presentation timeline could not be regenerated. Refresh the data or try a lighter scope.',
        );
      },
    });
  }

  private updateDraft(
    patch: Partial<
      Omit<PresentationTimelineConfiguration, 'maxInitiativeRows' | 'maxValueCardsPerInitiative'>
    > & {
      maxInitiativeRows?: number | string | null;
      maxValueCardsPerInitiative?: number | string | null;
    },
  ) {
    this.draftConfiguration.update((current) =>
      resolvePresentationTimelineConfiguration({
        ...current,
        ...patch,
      }),
    );
  }

  private updateConfigurationQuery(configuration: PresentationTimelineConfiguration) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.configurationQueryParams(configuration),
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private configurationQueryParams(configuration: PresentationTimelineConfiguration) {
    const densityDefaults = presentationTimelineDensityDefaults(
      configuration.density,
      configuration.selectedDateHorizon,
    );
    return {
      portfolioPreset:
        configuration.selectedPortfolioPreset === 'all-programs'
          ? null
          : configuration.selectedPortfolioPreset,
      mode:
        configuration.selectedDateHorizon === 'annual' ? null : configuration.selectedDateHorizon,
      valueFocus: sameValueFocus(configuration.selectedValueFocus, [
        'recent-delivered',
        'near-term-upcoming',
        'sponsor-attention',
      ])
        ? null
        : configuration.selectedValueFocus.join(','),
      density: configuration.density === 'standard' ? null : configuration.density,
      maxRows:
        configuration.maxInitiativeRows === densityDefaults.maxInitiativeRows
          ? null
          : String(configuration.maxInitiativeRows),
      maxCards:
        configuration.maxValueCardsPerInitiative === densityDefaults.maxValueCardsPerInitiative
          ? null
          : String(configuration.maxValueCardsPerInitiative),
    };
  }

  private captureQueryParams(configuration: PresentationTimelineConfiguration) {
    const queryParams = queryParamMapToObject(this.route.snapshot.queryParamMap);
    delete queryParams['configure'];

    for (const [key, value] of Object.entries(this.configurationQueryParams(configuration))) {
      if (value === null) {
        delete queryParams[key];
      } else {
        queryParams[key] = value;
      }
    }

    return queryParams;
  }

  private configurationLabel(configuration: PresentationTimelineConfiguration) {
    const preset =
      this.presetOptions.find((option) => option.id === configuration.selectedPortfolioPreset)
        ?.label ?? 'All Programs';
    const horizon =
      this.horizonOptions.find((option) => option.id === configuration.selectedDateHorizon)
        ?.label ?? 'Annual operating review';
    const density =
      this.densityOptions.find((option) => option.id === configuration.density)?.label ??
      'Standard';
    return `${preset} | ${horizon} | ${density}`;
  }

  private selectedValueFocusLabel(configuration: PresentationTimelineConfiguration) {
    return configuration.selectedValueFocus
      .map((focus) => this.valueFocusOptions.find((option) => option.id === focus)?.label ?? focus)
      .join(', ');
  }

  protected dateLeft(date: string, viewModel: ExecutiveTimelineBriefingViewModel) {
    const window = viewModel.exportMetadata.timeWindow;
    return dateLeftWithinWindow(date, window.startDate, window.endDate);
  }

  protected dateWidth(
    startDate: string,
    endDate: string | null | undefined,
    viewModel: ExecutiveTimelineBriefingViewModel,
  ) {
    return Math.max(
      3.5,
      this.dateLeft(endDate ?? startDate, viewModel) - this.dateLeft(startDate, viewModel),
    );
  }

  protected todayPosition(viewModel: ExecutiveTimelineBriefingViewModel) {
    return `calc(var(--presentation-label-width, 230px) + (100% - var(--presentation-label-width, 230px)) * ${viewModel.exportMetadata.todayLeft} / 100)`;
  }

  protected cardTop(node: PresentationTimelineVisualNode) {
    return node.cardTop;
  }
}

function isPresentationTimelineMode(
  value: string | null | undefined,
): value is PresentationTimelineMode {
  return value === 'near-term' || value === 'annual' || value === 'strategic';
}

function queryParamMapToObject(params: { keys: string[]; get(name: string): string | null }) {
  return params.keys.reduce<Record<string, string>>((queryParams, key) => {
    const value = params.get(key);
    if (value !== null) {
      queryParams[key] = value;
    }
    return queryParams;
  }, {});
}

function isPresentationTimelineDensity(
  value: string | null | undefined,
): value is PresentationTimelineDensity {
  return value === 'executive-concise' || value === 'standard' || value === 'detail';
}

function samePresentationConfiguration(
  left: PresentationTimelineConfiguration,
  right: PresentationTimelineConfiguration,
) {
  return (
    left.selectedPortfolioPreset === right.selectedPortfolioPreset &&
    left.selectedDateHorizon === right.selectedDateHorizon &&
    left.density === right.density &&
    left.maxInitiativeRows === right.maxInitiativeRows &&
    left.maxValueCardsPerInitiative === right.maxValueCardsPerInitiative &&
    sameValueFocus(left.selectedValueFocus, right.selectedValueFocus)
  );
}

function sameValueFocus(
  left: readonly PresentationTimelineValueFocus[],
  right: readonly PresentationTimelineValueFocus[],
) {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((value, index) => value === right[index]);
}
