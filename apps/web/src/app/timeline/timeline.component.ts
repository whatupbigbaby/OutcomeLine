import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import {
  capturePathFor,
  copyShareableUrl,
  reviewPackPathFor,
  savedSurfacePath,
  surfaceDisplayLabel,
  surfaceKind,
  workingPathFor,
} from '../core/meeting-actions';
import { ValueTrakApi } from '../core/api.service';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';
import { ViewportService } from '../core/viewport.service';
import { SkeletonPatternComponent } from '../shared/components/ui/skeleton-pattern.component';
import { EmptyStateComponent } from '../shared/components/ui/empty-state.component';
import { ExecutiveBriefComponent } from '../shared/components/ui/executive-brief.component';
import { ExecutiveReviewPresetSelectorComponent } from '../shared/components/ui/executive-review-preset-selector.component';
import { ValueTimingStoryComponent } from '../shared/components/ui/value-timing-story.component';
import {
  timelineNodeMarkers,
  timelineNodeTiming,
  timelineNodeTitle,
  type TimelineDensityClusterNode,
  type TimelineDensityLayout,
  type TimelineDensityNode,
} from '../core/timeline-density';
import {
  buildScopeChips,
  defaultTimelineWindow,
  parseValueStoryViewState,
  programIdArray,
  serializeValueStoryViewState,
} from '../core/value-story-view-state';
import { ValueEntryDrawerComponent } from './value-entry-drawer.component';
import { NeedleMoverGaugeComponent } from '../shared/components/needle-mover-gauge/needle-mover-gauge.component';
import {
  dateOnly,
  formatNeedleMoverScore,
  NEEDLE_MOVER_HIGH_THRESHOLD,
  needleMoverBandLabel,
  outcomeMetricById,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type OutcomeContributionSuggestionInput,
  type Program,
  type SavedCadenceView,
  type SavedViewSurfaceType,
  type TimelineMarker,
  type TimelinePreset,
  type TimelineResponse,
  type TimelineView,
  type ValueCategory,
  type ValueSubType,
  type ValueStoryFilters,
  type ValueTemplate,
} from '@value-trak/types';
import {
  dateFromTimelineX,
  snapDateToTimelineGranularity,
  validateTimelineEditDraft,
} from './timeline-editing';
import {
  DAY_MS,
  MAX_VIEWPORT_DAYS,
  MIN_VIEWPORT_DAYS,
  addTimelineDays,
  addTimelineYears,
  buildTimelineTicks,
  clampTimelineDate,
  dateLeftPercent,
  dateToUtcMs,
  dateWidthPercent,
  isTimelineDateInRange,
  msToTimelineDate,
  resolveSemanticZoomLevel,
  type SemanticZoomLevel,
  type TimelineRangePreset,
} from './timeline-axis';
import {
  deriveMarkerDecision,
  type TimelineMarkerDecision,
  type TimelineMarkerDecisionContext,
  type TimelinePostureTone,
} from './timeline-decision-instrument';
import type { TimelineRenderRow } from './timeline-render-model';
import {
  buildTimelineLookupModel,
  buildTimelineRenderModel,
  timelineMarkerHierarchyPath,
  timelineMarkerKpiPathLabel,
  timelineMarkerSummaryCue,
} from './timeline-render-model';
import { buildValueTimingStory } from '../core/value-timing-story';
import {
  emptyTimelineEditSession,
  mergeTimelineWithEditSession,
  toCreateInitiativeRequest,
  toCreateValueItemRequest,
  type DraftInitiative,
  type DraftValueItem,
  type TimelineEditSession,
} from './timeline-edit-session';

type ProgramRollup = Program & { valueItemCount: number; averageImpactScore: number };
const VIEWPORT_URL_DEBOUNCE_MS = 150;
type TimelinePanState = {
  pointerId: number;
  startX: number;
  startY: number;
  scrollTop: number;
  viewport: HTMLElement;
  hasMoved: boolean;
  lastScrollTop: number;
  viewportStartMs: number;
  viewportEndMs: number;
};
type DraftDragMode = 'move' | 'resize-start' | 'resize-end';
type DraftDragState = {
  pointerId: number;
  mode: DraftDragMode;
  startX: number;
  originalStartDate: string;
  originalEndDate: string;
  track: HTMLElement;
};
type PersistedDragState =
  | {
      kind: 'initiative';
      pointerId: number;
      track: HTMLElement;
      startX: number;
      hasMoved: boolean;
      initiativeId: string;
      originalStartDate: string;
      originalEndDate: string;
      mode: DraftDragMode;
    }
  | {
      kind: 'marker';
      pointerId: number;
      track: HTMLElement;
      startX: number;
      hasMoved: boolean;
      markerId: string;
      initiativeId: string;
      originalStartDate: string;
    };
type TimelinePinchState = {
  distance: number;
  centerX: number;
};
type InitiativeEditForm = {
  title: string;
  shortTitle: string;
  status: Initiative['status'];
  startDate: string;
  endDate: string;
  beneficiarySummary: string;
};
type MarkerEditForm = {
  title: string;
  outcomeStatement: string;
  technicalInputSummary: string;
  evidenceSummary: string;
  startDate: string;
  impactScore: number;
  valueCategoryId: string;
  valueSubTypeId: string;
};
type TimelineEditTarget =
  | ({
      type: 'initiative';
      initiative: TimelineResponse['programs'][number]['initiatives'][number];
      program: TimelineResponse['programs'][number];
      form: InitiativeEditForm;
    } & {
      anchorMode?: boolean;
      anchorTop?: number;
      anchorLeft?: number;
    })
  | {
      type: 'marker';
      marker: TimelineMarker;
      initiative: TimelineResponse['programs'][number]['initiatives'][number];
      program: TimelineResponse['programs'][number];
      form: MarkerEditForm;
    };
type TimelineCreateTarget =
  | {
      type: 'initiative';
      program: TimelineResponse['programs'][number] | ProgramRollup;
      parentInitiative?: TimelineResponse['programs'][number]['initiatives'][number];
      form: DraftInitiative;
      anchorTop: number;
      anchorLeft: number;
      anchorPlacement: string;
    }
  | {
      type: 'marker';
      initiative?: TimelineResponse['programs'][number]['initiatives'][number];
      program: TimelineResponse['programs'][number];
      form: DraftValueItem;
      anchorTop: number;
      anchorLeft: number;
      anchorPlacement: string;
    };
type TimelineDragFeedback = {
  kind: 'initiative' | 'marker';
  x: number;
  y: number;
  label: string;
};
type TimelineDrilldown =
  | {
      type: 'initiative';
      pinned: boolean;
      initiative: TimelineResponse['programs'][number]['initiatives'][number];
      program: TimelineResponse['programs'][number];
    }
  | {
      type: 'marker';
      pinned: boolean;
      marker: TimelineMarker;
      initiative: TimelineResponse['programs'][number]['initiatives'][number];
      program: TimelineResponse['programs'][number];
    }
  | {
      type: 'cluster';
      pinned: boolean;
      cluster: TimelineDensityClusterNode;
      initiative: TimelineResponse['programs'][number]['initiatives'][number];
      program: TimelineResponse['programs'][number];
    };
type MobileChronologyStageKey = 'recent' | 'current' | 'next' | 'later';
type MobileChronologyStage = {
  key: MobileChronologyStageKey;
  label: string;
  count: number;
  summary: string;
  cue: string;
  dateLabel: string;
  tone: TimelinePostureTone;
  marker?: TimelineMarker;
};
type MobileChronologySignal = {
  key: string;
  label: string;
  detail: string;
  tone: TimelinePostureTone;
};

@Component({
  selector: 'ivt-timeline',
  imports: [
    FormsModule,
    RouterLink,
    ValueEntryDrawerComponent,
    NeedleMoverGaugeComponent,
    SkeletonPatternComponent,
    EmptyStateComponent,
    ExecutiveBriefComponent,
    ExecutiveReviewPresetSelectorComponent,
    ValueTimingStoryComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (captureMode()) {
      <div class="capture-toolbar meeting-action-bar" aria-label="Capture actions">
        <a [routerLink]="['/timeline']" [queryParams]="timelineParams()">Working timeline</a>
        <a [routerLink]="['/presentation/timeline']" [queryParams]="timelineParams()"
          >Timeline slide</a
        >
        <button type="button" (click)="printCurrentView()">Print / Save PDF</button>
        <button
          type="button"
          (click)="copyLink('/capture/timeline', timelineParams(), 'Capture link copied')"
        >
          Copy link
        </button>
        @if (copyNotice()) {
          <span>{{ copyNotice() }}</span>
        }
      </div>
    }
    <main
      class="page timeline-page"
      [class.capture-safe]="captureMode()"
      [class.presentation-active]="isPresentation()"
      [class.value-focus-active]="preset() === 'value_focus'"
      [class.recent-active]="preset() === 'recent_wins'"
      [class.upcoming-active]="preset() === 'upcoming'"
      [class.timeline-header-collapsed]="headerCollapsed()"
      [class.summary-collapsed]="summaryCollapsed()"
    >
      <section class="page-heading timeline-heading">
        <div class="timeline-heading-context">
          <h1 class="sr-only">{{ presetTitle() }}</h1>
          <span class="timeline-context-kicker">Timeline workspace</span>
          <strong>{{ compactHeadingContext() }}</strong>
          @if (!headerCollapsed()) {
            <p>{{ presetDescription() }}</p>
          }
          @if (captureMode()) {
            <div class="capture-context" aria-label="Captured timeline context">
              <span>Capture-ready view</span>
              @for (chip of scopeChips(); track chip) {
                <strong>{{ chip }}</strong>
              }
            </div>
          }
        </div>
        @if (!captureMode()) {
          <div class="heading-actions">
            <div class="toolbar-group mode-actions" aria-label="Contributor timeline actions">
              @if (canEditTimeline()) {
                <button
                  class="secondary-action compact-action edit-timeline-entry"
                  type="button"
                  (click)="toggleEditMode()"
                >
                  {{ editMode() ? 'Exit edit mode' : 'Edit Timeline' }}
                </button>
              }
              <button class="primary-action compact-action" type="button" (click)="openDrawer()">
                Record Value
              </button>
            </div>
          </div>
        }
      </section>

      @if (!captureMode() && !isPresentation() && timeline() && visibleValueCount()) {
        <details class="timeline-briefing-support" aria-label="Timeline briefing support">
          <summary>
            <span>Briefing support</span>
            <strong>{{ timelineSupportHeadline() }}</strong>
            <em>{{ visibleValueCount() }} value items</em>
          </summary>
          <div class="timeline-support-panel">
            @if (kpiMetricGapSummary().count) {
              <article class="timeline-support-gap-card">
                <div>
                  <span>Briefing readiness</span>
                  <strong>{{ kpiMetricGapSummary().label }}</strong>
                  <p>{{ kpiMetricGapSummary().detail }}</p>
                </div>
                <div class="timeline-support-gap-examples" aria-label="Value moments missing KPI / Metric links">
                  @for (example of kpiMetricGapSummary().examples; track example) {
                    <em>{{ example }}</em>
                  }
                </div>
                <a
                  class="text-button"
                  routerLink="/outcome-mapping"
                  [queryParams]="kpiMetricGapSummary().briefingReadinessQueryParams"
                  >Open Briefing Readiness</a
                >
              </article>
            }
            <ivt-executive-brief [brief]="timelineSoWhatBrief()"></ivt-executive-brief>
            <ivt-value-timing-story
              [story]="valueTimingStory()"
              title="Recent value delivered vs coming next"
              eyebrow="Timeline value path"
            ></ivt-value-timing-story>
          </div>
        </details>
      }

      @if (!captureMode() && !viewport.isMobile()) {
        <section class="timeline-controls" aria-label="Timeline briefing controls">
          <div class="executive-control-strip">
            <label class="program-filter-label executive-scope-control">
              Program
              <details class="program-multi-select">
                <summary>{{ programScopeLabel() }}</summary>
                <div class="program-picker-menu">
                  @for (program of filteredProgramOptions(); track program.id) {
                    <label>
                      <input
                        type="checkbox"
                        [checked]="selectedProgramIds().includes(program.id)"
                        (change)="toggleProgramFilter(program.id, $any($event.target).checked)"
                      />
                      <span>{{ program.name }}</span>
                    </label>
                  }
                  @if (selectedProgramIds().length) {
                    <button type="button" class="text-button" (click)="clearProgramFilter()">
                      Clear programs
                    </button>
                  }
                </div>
              </details>
            </label>

            <label class="horizon-control">
              Time horizon
              <select
                [ngModel]="rangePreset()"
                name="rangePreset"
                (ngModelChange)="setRangePreset($event)"
              >
                @for (range of rangePresets; track range.value) {
                  <option [value]="range.value">{{ range.label }}</option>
                }
              </select>
            </label>

            <div class="timing-control">
              <span class="control-label">Value timing</span>
              <div class="segmented-control compact-segmented-control" aria-label="Value timing">
                <button
                  type="button"
                  [class.active]="preset() === 'full' || preset() === 'value_focus'"
                  (click)="setPreset('full')"
                >
                  All
                </button>
                <button
                  type="button"
                  [class.active]="preset() === 'recent_wins'"
                  (click)="setPreset('recent_wins')"
                >
                  Recent
                </button>
                <button
                  type="button"
                  [class.active]="preset() === 'upcoming'"
                  (click)="setPreset('upcoming')"
                >
                  Upcoming
                </button>
              </div>
            </div>

            <a
              class="secondary-action compact-action presentation-control"
              [routerLink]="['/presentation/timeline']"
              [queryParams]="timelineParams()"
            >
              Presentation
            </a>

            <details class="timeline-advanced-menu">
              <summary class="secondary-action compact-action">
                More options
                @if (activeFiltersCount() > 0) {
                  <span class="filter-badge">{{ activeFiltersCount() }}</span>
                }
              </summary>
              <div class="timeline-control-panel">
                <div class="preset-rail">
                  <span class="control-label">Advanced focus</span>
                  <div class="segmented-control" aria-label="Advanced timeline focus">
                    @for (mode of presets; track mode.value) {
                      <button
                        type="button"
                        [class.active]="preset() === mode.value"
                        (click)="setPreset(mode.value)"
                      >
                        {{ mode.label }}
                      </button>
                    }
                  </div>
                </div>

                <div class="filter-rail advanced-filter-grid" aria-label="Advanced filters">
                  <label>
                    Business Area
                    <select
                      [ngModel]="businessAreaId()"
                      name="businessAreaId"
                      (ngModelChange)="setBusinessArea($event)"
                    >
                      <option value="">All areas</option>
                      @for (area of businessAreas(); track area.id) {
                        <option [value]="area.id">{{ area.name }}</option>
                      }
                    </select>
                  </label>

                  <label>
                    Value Category
                    <select
                      [ngModel]="valueCategoryId()"
                      name="valueCategoryId"
                      (ngModelChange)="setValueCategory($event)"
                    >
                      <option value="">All value</option>
                      @for (category of categories(); track category.id) {
                        <option [value]="category.id">{{ category.categoryName }}</option>
                      }
                    </select>
                  </label>

                  <label>
                    Impact Index
                    <select
                      [ngModel]="impactScore()"
                      name="impactScore"
                      (ngModelChange)="setImpactScore($event)"
                    >
                      <option value="">All scores</option>
                      <option value="5">5.0+ solid impact</option>
                      <option value="7">7.0+ high impact</option>
                      <option value="9">9.0+ strongest index</option>
                    </select>
                  </label>

                  <label>
                    Time Scale
                    <select [ngModel]="view()" name="view" (ngModelChange)="setView($event)">
                      <option value="quarter">Quarter</option>
                      <option value="half_year">Half year</option>
                      <option value="year">Year</option>
                      <option value="two_year">Two year</option>
                    </select>
                  </label>

                  <div class="date-range-fields">
                    <label>
                      Start
                      <input
                        type="date"
                        [ngModel]="startDate()"
                        name="startDate"
                        (ngModelChange)="setDateRange($event, endDate())"
                      />
                    </label>
                    <label>
                      End
                      <input
                        type="date"
                        [ngModel]="endDate()"
                        name="endDate"
                        (ngModelChange)="setDateRange(startDate(), $event)"
                      />
                    </label>
                  </div>
                </div>

                <div class="timeline-workspace-options">
                  <span class="control-label">Workspace options</span>
                  <ivt-executive-review-preset-selector />
                  <div class="timeline-workspace-actions">
                    <button
                      class="display-toggle"
                      type="button"
                      [class.active]="!headerCollapsed()"
                      (click)="toggleHeader()"
                      [attr.aria-label]="headerCollapsed() ? 'Expand header' : 'Collapse header'"
                    >
                      <span>{{ headerCollapsed() ? '>' : 'v' }}</span>
                      {{ headerCollapsed() ? 'Header' : 'Hide header' }}
                    </button>
                    <button
                      class="display-toggle"
                      type="button"
                      [class.active]="!summaryCollapsed()"
                      (click)="toggleSummary()"
                      [attr.aria-label]="summaryCollapsed() ? 'Show summary' : 'Hide summary'"
                    >
                      <span>{{ summaryCollapsed() ? '>' : 'v' }}</span>
                      {{ summaryCollapsed() ? 'Summary' : 'Hide summary' }}
                    </button>
                    <button
                      class="secondary-action compact-action"
                      type="button"
                      (click)="resetView()"
                    >
                      Reset view
                    </button>
                    <button
                      class="secondary-action compact-action"
                      type="button"
                      (click)="copyLink('/timeline', timelineParams(), 'Timeline link copied')"
                    >
                      Copy link
                    </button>
                  </div>
                </div>
              </div>
            </details>
          </div>
        </section>

        <details class="timeline-secondary-actions">
          <summary>
            <span>Cadence views and meeting actions</span>
            <strong>{{
              selectedSavedViewId() ? activeSavedView()?.name : 'Current timeline state'
            }}</strong>
          </summary>
          <section class="cadence-view-bar" aria-label="Saved cadence views">
            <div>
              <span class="control-label">Cadence view</span>
              <select
                [ngModel]="selectedSavedViewId()"
                name="selectedSavedViewId"
                (ngModelChange)="applySavedView($event)"
              >
                <option value="">Select saved view</option>
                @for (view of savedViews(); track view.id) {
                  <option [value]="view.id">{{ view.name }}</option>
                }
              </select>
            </div>
            <label>
              Name
              <input
                type="text"
                [ngModel]="savedViewName()"
                name="savedViewName"
                (ngModelChange)="savedViewName.set($event)"
                placeholder="Monthly LT value review"
              />
            </label>
            <div class="cadence-actions">
              <button type="button" class="secondary-action" (click)="saveCadenceView('timeline')">
                Save
              </button>
              <button
                type="button"
                class="secondary-action"
                [disabled]="!selectedSavedViewId()"
                (click)="updateCadenceView()"
              >
                Overwrite
              </button>
              <button
                type="button"
                class="secondary-action danger-lite"
                [disabled]="!selectedSavedViewId()"
                (click)="deleteCadenceView()"
              >
                Delete
              </button>
            </div>
            <div class="cadence-meeting-actions">
              <div>
                <span class="control-label">Meeting actions</span>
                <strong>Current timeline state</strong>
                <p>Use the active filters, date window, and selected program scope.</p>
              </div>
              <div class="meeting-action-bar" aria-label="Current timeline meeting actions">
                <a [routerLink]="['/presentation/timeline']" [queryParams]="timelineParams()"
                  >Open Timeline Slide</a
                >
                <a [routerLink]="['/presentation/dashboard']" [queryParams]="timelineParams()"
                  >Open Executive Scorecard</a
                >
                <a [routerLink]="['/capture/timeline']" [queryParams]="timelineParams()"
                  >Open Clean Capture</a
                >
                <button
                  type="button"
                  (click)="copyLink('/timeline', timelineParams(), 'Current timeline link copied')"
                >
                  Copy Shareable Link
                </button>
              </div>
              @if (activeSavedView(); as view) {
                <div class="saved-launch-card">
                  <div>
                    <span class="surface-pill">{{ surfaceDisplayLabel(view.surfaceType) }}</span>
                    <strong>{{ view.name }}</strong>
                    <p>Launch this cadence view directly for recurring LT review.</p>
                  </div>
                  <div
                    class="meeting-action-bar compact"
                    aria-label="Saved cadence view launch actions"
                  >
                    <a
                      [routerLink]="[workingPathFor(surfaceKind(view.surfaceType))]"
                      [queryParams]="savedViewParams(view)"
                      >Working view</a
                    >
                    <a [routerLink]="[reviewPackPathFor(view.id)]">Open Review Pack</a>
                    <a
                      [routerLink]="['/presentation/timeline']"
                      [queryParams]="savedViewParams(view)"
                      >Timeline slide</a
                    >
                    <a
                      [routerLink]="['/presentation/dashboard']"
                      [queryParams]="savedViewParams(view)"
                      >Scorecard</a
                    >
                    <a
                      [routerLink]="[capturePathFor(surfaceKind(view.surfaceType))]"
                      [queryParams]="savedViewParams(view)"
                      >Clean capture</a
                    >
                    <button
                      type="button"
                      (click)="
                        copyLink(
                          savedSurfacePath(view.surfaceType),
                          savedViewParams(view),
                          'Saved view link copied'
                        )
                      "
                    >
                      Copy link
                    </button>
                  </div>
                </div>
              }
              @if (copyNotice()) {
                <p class="copy-feedback">{{ copyNotice() }}</p>
              }
            </div>
          </section>
        </details>
      }

      @if (renderedTimeline()) {
        <section class="timeline-executive-frame" aria-label="Timeline hierarchy and legend">
          <div>
            <span>Timeline in one sentence</span>
            <strong>
              Programs group the roadmap, Initiative bars show the workstreams, and dated Value Item
              cards show recent or upcoming business value tied to KPI / Metric signals.
            </strong>
          </div>
          <div class="timeline-value-legend" aria-label="Recent and upcoming value legend">
            <span data-timing="recent">Recent delivered</span>
            <span data-timing="upcoming">Upcoming expected</span>
            <span data-timing="score">KPI / Metric or value score</span>
          </div>
        </section>
        <details class="timeline-decision-support" aria-label="Leadership attention support">
          <summary>
            <span>Leadership attention</span>
            <strong>{{ executiveDecisionStrip().headline }}</strong>
            <em>Open for decisions, pressure, and review changes</em>
          </summary>
          <section class="executive-decision-strip" aria-label="Executive decision strip">
            <div class="decision-strip-heading">
              <span>Executive decision strip</span>
              <strong>{{ executiveDecisionStrip().headline }}</strong>
              <p>{{ executiveDecisionStrip().changedSinceReview.summary }}</p>
            </div>
            <div class="decision-strip-items">
              @for (item of executiveDecisionStrip().items; track item.id) {
                <article [attr.data-tone]="item.tone">
                  <span>{{ item.action }}</span>
                  <strong>{{ item.value }}</strong>
                  <p>{{ item.label }}</p>
                  <em>{{ item.detail }}</em>
                </article>
              }
            </div>
            <div class="operations-pressure-band" aria-label="Operations pressure">
              <div>
                <span>Operations pressure</span>
                <strong>What constraint is being relieved</strong>
              </div>
              @for (pressure of operationsPressureSummary(); track pressure.constraint) {
                <article [attr.data-tone]="pressure.tone">
                  <strong>{{ pressure.constraint }}</strong>
                  <span>{{ pressure.valueRelief }}</span>
                  <em>{{ pressure.reliefExpected }} | {{ pressure.confidence }}</em>
                </article>
              } @empty {
                <article data-tone="neutral">
                  <strong>No operations pressure surfaced</strong>
                  <span>Adjust filters to review value relief by operating constraint.</span>
                  <em>Confidence depends on evidence and review state.</em>
                </article>
              }
            </div>
            <div class="changed-since-review-strip" aria-label="Changed since last review">
              <strong>{{ executiveDecisionStrip().changedSinceReview.label }}</strong>
              <span>{{ executiveDecisionStrip().changedSinceReview.baselineLabel }}</span>
              @for (item of executiveDecisionStrip().changedSinceReview.items; track item) {
                <em>{{ item }}</em>
              }
            </div>
          </section>
        </details>
      }

      @if (editMode() && canEditTimeline()) {
        <section class="timeline-edit-session-bar" aria-label="Timeline edit session controls">
          <div>
            <span class="edit-mode-pill">Edit mode</span>
            <strong
              >{{ pendingEditCount() }} pending change{{
                pendingEditCount() === 1 ? '' : 's'
              }}</strong
            >
            @if (editValidationSummary()) {
              <p class="edit-validation-summary">{{ editValidationSummary() }}</p>
            } @else {
              <p>Stage timeline edits visually, then save the batch when the story is ready.</p>
            }
          </div>
          <div class="edit-session-actions">
            <button type="button" class="secondary-action" (click)="cancelTimelineEditSession()">
              Cancel
            </button>
            <button
              type="button"
              class="primary-action"
              [disabled]="isSaving() || !hasPendingEdits()"
              (click)="saveTimelineEditSession()"
            >
              {{ isSaving() ? 'Saving...' : 'Save changes' }}
            </button>
          </div>
        </section>
      }

      @if (renderedTimeline(); as roadmap) {
        @if (viewport.isSmallScreen()) {
          <section class="mobile-chronology-panel" aria-label="Timeline chronology context">
            <header class="mobile-chronology-heading">
              <div>
                <span class="mobile-chronology-kicker">Value over time</span>
                <h2>{{ mobileChronologyScope().scopeLabel }}</h2>
              </div>
              <p>{{ mobileChronologyScope().supportingLabel }}</p>
            </header>

            <div
              class="mobile-chronology-band"
              role="list"
              aria-label="Value cadence by time segment"
            >
              @for (stage of mobileChronologyStages(); track stage.key) {
                <article
                  class="mobile-chronology-stage"
                  [attr.data-tone]="stage.tone"
                  role="listitem"
                >
                  <span class="stage-label">{{ stage.label }}</span>
                  <strong>{{ stage.count }}</strong>
                  <p>{{ stage.summary }}</p>
                  <small>{{ stage.dateLabel }}</small>
                  @if (stage.marker) {
                    <button
                      type="button"
                      class="stage-focus-button"
                      (click)="selectedMarker.set(stage.marker)"
                    >
                      {{ stage.cue }}
                    </button>
                  } @else {
                    <span class="stage-empty-cue">{{ stage.cue }}</span>
                  }
                </article>
              }
            </div>

            @if (mobileChronologySignals().length) {
              <div class="mobile-chronology-signals" aria-label="Chronology proof and risk cues">
                @for (signal of mobileChronologySignals(); track signal.key) {
                  <span class="mobile-chronology-signal" [attr.data-tone]="signal.tone">
                    <strong>{{ signal.label }}</strong>
                    {{ signal.detail }}
                  </span>
                }
              </div>
            }
          </section>
        }

        @if (viewport.isMobile()) {
          <section class="mobile-companion-view" aria-label="Upcoming value storytelling">
            <header class="mobile-view-header">
              <h2>Upcoming Value Moments</h2>
              <p>Deliberate executive storytelling companion</p>
            </header>

            @for (group of mobileUpcomingGroups(); track group.label) {
              <section class="mobile-story-group">
                <h3>{{ group.label }}</h3>
                <div class="mobile-card-stack">
                  @for (marker of group.markers; track marker.id) {
                    <article class="mobile-value-card" (click)="selectedMarker.set(marker)">
                      <div class="card-header">
                        <span class="impact-shield">
                          {{ formatNeedleMoverScore(marker.impactScore) }}
                        </span>
                        <div class="title-block">
                          <strong>{{ marker.title }}</strong>
                          <span>{{ marker.startDate }}</span>
                        </div>
                      </div>
                      <p class="outcome-story">{{ marker.outcomeStatement }}</p>
                      @if (markerDecision(marker); as decision) {
                        <p class="mobile-decision-needed">
                          {{ decision.decisionNeeded }}
                        </p>
                      }
                      <div class="card-footer">
                        <span class="context-tag">{{ programNameForMarker(marker) }}</span>
                        <em
                          class="status-pill {{
                            marker.impactLabel.toLowerCase().replace(' ', '-')
                          }}"
                        >
                          {{ marker.impactLabel }}
                        </em>
                      </div>
                    </article>
                  }
                </div>
              </section>
            } @empty {
              <ivt-empty-state
                title="No upcoming value moments in this story window"
                description="Adjust program scope or filters to see forecasted roadmap value."
                icon="event_busy"
                ctaLabel="Clear all filters"
                (ctaClicked)="resetView()"
              />
            }
          </section>
        } @else {
          <section class="timeline-story-layout">
            <section class="timeline-viewport-wrapper">
              @if (!captureMode()) {
                <div class="zoom-control-bar" aria-label="Timeline zoom controls">
                  <button
                    type="button"
                    class="zoom-btn"
                    title="Fit full roadmap"
                    (click)="fitRoadmap()"
                  >
                    Fit roadmap
                  </button>
                  <button
                    type="button"
                    class="zoom-btn"
                    title="Zoom to quarter view"
                    (click)="zoomToQuarter()"
                  >
                    Quarter
                  </button>
                  <button
                    type="button"
                    class="zoom-btn"
                    title="Zoom to month view"
                    (click)="zoomToMonth()"
                  >
                    Month
                  </button>
                  <span class="zoom-level-label">{{ zoomLevelLabel() }}</span>
                </div>
              }
              <section
                #timelineViewport
                class="timeline-shell"
                role="region"
                tabindex="0"
                aria-label="Roadmap timeline. Drag to pan vertically and horizontally."
                [class.is-dragging]="isTimelineDragging()"
                [style.--time-grid-columns]="timeGridColumns()"
                (pointerdown)="onTimelinePointerDown($event, timelineViewport)"
                (pointermove)="onTimelinePointerMove($event)"
                (pointerup)="onTimelinePointerEnd($event)"
                (pointercancel)="onTimelinePointerEnd($event)"
                (lostpointercapture)="onTimelinePointerEnd($event)"
                (mousedown)="onTimelineMouseDown($event, timelineViewport)"
                (wheel)="onTimelineWheel($event, timelineViewport)"
                (touchstart)="onTimelineTouchStart($event)"
                (touchmove)="onTimelineTouchMove($event, timelineViewport)"
                (touchend)="onTimelineTouchEnd()"
                (touchcancel)="onTimelineTouchEnd()"
                (keydown)="onTimelineKeydown($event, timelineViewport)"
              >
                <div class="timeline-axis">
                  <div class="axis-label">
                    <span>Program / Initiative</span>
                    <em>{{ zoomLevelLabel() }} | scroll to zoom</em>
                  </div>
                  @for (tick of timeTicks(); track tick.key) {
                    <div>{{ tick.label }}</div>
                  }
                </div>

                @if (roadmap.programs.length) {
                  <div class="timeline-body">
                    @for (program of roadmap.programs; track program.id) {
                      <section class="program-band">
                        @if (captureMode()) {
                          <div
                            class="program-row capture-program-row"
                            [attr.data-program-id]="program.id"
                          >
                            <div class="program-row-main">
                              <strong>{{ program.name }}</strong>
                            </div>
                            <em class="program-row-rollup">{{
                              programLaneSummaryLabel(program.id)
                            }}</em>
                          </div>
                        } @else {
                          <button
                            type="button"
                            class="program-row"
                            [attr.data-program-id]="program.id"
                            (click)="toggleProgram(program.id)"
                          >
                            <div class="program-row-main">
                              <span>{{ collapsedPrograms().has(program.id) ? '+' : '-' }}</span>
                              <strong>{{ program.name }}</strong>
                            </div>
                            <em class="program-row-rollup">{{
                              programLaneSummaryLabel(program.id)
                            }}</em>
                          </button>
                          @if (editMode()) {
                            <div class="program-edit-actions">
                              <button
                                type="button"
                                class="program-add-action primary-program-action"
                                (click)="openCreateValueItemForProgram(program, $event)"
                              >
                                + Proof Point
                              </button>
                              <button
                                type="button"
                                class="program-add-action"
                                (click)="openCreateInitiative(program, $event)"
                              >
                                + Initiative
                              </button>
                            </div>
                          }
                        }

                        @if (!collapsedPrograms().has(program.id)) {
                          @if (editMode()) {
                            <div
                              class="timeline-row program-create-lane"
                              [style.--row-height.px]="44"
                            >
                              <div class="row-label program-create-label">
                                <span></span>
                                <div>
                                  <strong>Add proof point</strong>
                                  <p>Click a date, then choose the target initiative.</p>
                                </div>
                              </div>
                              <div
                                class="timeline-track program-create-track"
                                (click)="
                                  openCreateValueItemForProgram(
                                    program,
                                    $event,
                                    dateFromTrackClick($event)
                                  )
                                "
                              >
                                <div class="month-grid">
                                  @for (tick of timeTicks(); track tick.key) {
                                    <span></span>
                                  }
                                </div>
                                <span class="program-create-hint primary-create-hint"
                                  >+ Proof Point</span
                                >
                                <button
                                  type="button"
                                  class="program-create-hint initiative-create-hint"
                                  (click)="
                                    $event.stopPropagation();
                                    openCreateInitiative(
                                      program,
                                      $event,
                                      dateFromTrackClick($event)
                                    )
                                  "
                                >
                                  + Initiative
                                </button>
                              </div>
                            </div>
                          }
                          @if (draftForProgram(program.id); as draft) {
                            <div
                              class="timeline-row draft-initiative-row"
                              [class.nested-draft]="draft.parentInitiativeId"
                              [style.--row-height.px]="126"
                            >
                              <div class="row-label draft-row-label">
                                <span class="status-dot" data-status="planned"></span>
                                <div class="draft-fields">
                                  <label>
                                    Draft initiative
                                    <input
                                      type="text"
                                      [ngModel]="draft.title"
                                      name="draftTitle"
                                      (ngModelChange)="updateDraft({ title: $event })"
                                    />
                                  </label>
                                  <div class="draft-select-grid">
                                    <label>
                                      Program
                                      <select
                                        [ngModel]="draft.programId"
                                        name="draftProgram"
                                        (ngModelChange)="updateDraftProgram($event)"
                                      >
                                        @for (option of filteredProgramOptions(); track option.id) {
                                          <option [value]="option.id">{{ option.name }}</option>
                                        }
                                      </select>
                                    </label>
                                    <label>
                                      Place
                                      <select
                                        [ngModel]="draft.parentInitiativeId"
                                        name="draftParent"
                                        (ngModelChange)="
                                          updateDraft({ parentInitiativeId: $event })
                                        "
                                      >
                                        <option value="">Own initiative</option>
                                        @for (
                                          option of initiativesForProgram(draft.programId);
                                          track option.id
                                        ) {
                                          <option [value]="option.id">
                                            Nest under {{ option.shortTitle || option.title }}
                                          </option>
                                        }
                                      </select>
                                    </label>
                                  </div>
                                  <p>{{ draft.startDate }} to {{ draft.endDate }}</p>
                                </div>
                                <div class="row-actions">
                                  <button
                                    type="button"
                                    class="mini-action"
                                    (click)="saveDraftInitiative()"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    class="mini-action"
                                    (click)="cancelDraftInitiative()"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                              <div class="timeline-track draft-track">
                                <div class="month-grid">
                                  @for (tick of timeTicks(); track tick.key) {
                                    <span></span>
                                  }
                                </div>
                                <button
                                  #draftTrack
                                  type="button"
                                  class="draft-initiative-bar"
                                  [class.is-dragging]="isDraftDragging()"
                                  [style.left.%]="dateLeft(draft.startDate)"
                                  [style.width.%]="dateWidth(draft.startDate, draft.endDate)"
                                  (pointerdown)="startDraftDrag($event, 'move', draftTrack)"
                                >
                                  <span
                                    class="draft-resize-handle start"
                                    (pointerdown)="
                                      startDraftDrag($event, 'resize-start', draftTrack)
                                    "
                                  ></span>
                                  <strong>{{ draft.title || 'Draft initiative' }}</strong>
                                  <em>Drag to move | stretch edges</em>
                                  <span
                                    class="draft-resize-handle end"
                                    (pointerdown)="startDraftDrag($event, 'resize-end', draftTrack)"
                                  ></span>
                                </button>
                              </div>
                            </div>
                          }
                          @for (row of initiativeRows(program.id); track row.initiative.id) {
                            @if (row.initiative; as initiative) {
                              @if (densityLayout(initiative); as layout) {
                                <div
                                  class="timeline-row"
                                  [class.value-bearing-row]="row.visibleMarkers.length > 0"
                                  [class.quiet-planning-row]="row.visibleMarkers.length === 0"
                                  [class.dense-row]="layout.density !== 'low'"
                                  [class.expanded-row]="isExpanded(initiative.id)"
                                  [class.child-initiative-row]="row.depth > 0"
                                  [class.parent-initiative-row]="row.childCount > 0"
                                  [class.editable-row]="editMode()"
                                  [class.unsaved-new-row]="isUnsavedInitiative(initiative.id)"
                                  [class.pending-update-row]="
                                    hasInitiativeDateUpdate(initiative.id)
                                  "
                                  [class.validation-error-row]="
                                    hasValidationErrorFor(initiative.id)
                                  "
                                  [attr.data-initiative-id]="initiative.id"
                                  [attr.data-program-id]="program.id"
                                  [style.--row-height.px]="rowHeight(row)"
                                  [style.--initiative-depth]="row.depth"
                                  (mouseenter)="showInitiativeDrilldown(initiative, program)"
                                  (mouseleave)="clearDrilldown()"
                                >
                                  <div
                                    class="row-label"
                                    (click)="pinInitiativeDrilldown(initiative, program)"
                                    (dblclick)="openInitiativeEdit(initiative, program, $event)"
                                  >
                                    <span
                                      class="status-dot"
                                      [attr.data-status]="initiative.status"
                                    ></span>
                                    <div>
                                      <strong>{{ row.briefing.initiative.name }}</strong>
                                      <p>{{ row.briefing.businessValueStatement }}</p>
                                      @if (row.depth > 0 || row.childCount > 0) {
                                        <span class="hierarchy-cue">
                                          @if (row.depth > 0) {
                                            Phase {{ row.depth + 1 }}
                                          } @else {
                                            Parent workstream
                                          }
                                          @if (row.childCount > 0) {
                                            | {{ row.childCount }} child phase{{
                                              row.childCount === 1 ? '' : 's'
                                            }}
                                          }
                                        </span>
                                      }
                                      @if (layout.density !== 'low') {
                                        <span class="density-cue">
                                          {{ densityCue(layout) }}
                                        </span>
                                      }
                                    </div>
                                    <div class="row-actions">
                                      @if (isExpandable(initiative, layout) && !captureMode()) {
                                        <button
                                          type="button"
                                          class="mini-action density-action"
                                          (click)="
                                            $event.stopPropagation();
                                            toggleInitiativeExpansion(initiative.id)
                                          "
                                        >
                                          {{ isExpanded(initiative.id) ? 'Compact' : 'Show more' }}
                                        </button>
                                      }
                                      @if (editMode()) {
                                        <button
                                          type="button"
                                          class="mini-action"
                                          (click)="
                                            $event.stopPropagation();
                                            openCreateValueItem(initiative, program, $event)
                                          "
                                        >
                                          + Proof Point
                                        </button>
                                      } @else if (!isPresentation() && !captureMode()) {
                                        <button
                                          type="button"
                                          class="mini-action"
                                          (click)="
                                            $event.stopPropagation(); openDrawer(initiative.id)
                                          "
                                        >
                                          Add
                                        </button>
                                      }
                                    </div>
                                  </div>

                                  <div
                                    class="timeline-track"
                                    [class.density-medium]="layout.density === 'medium'"
                                    [class.density-high]="layout.density === 'high'"
                                    (click)="onTimelineTrackClick(initiative, program, $event)"
                                    (dblclick)="openDrawerFromTrack(initiative.id, $event)"
                                  >
                                    <div class="month-grid">
                                      @for (tick of timeTicks(); track tick.key) {
                                        <span></span>
                                      }
                                    </div>
                                    <div
                                      class="initiative-bar"
                                      [class.value-bearing-bar]="row.visibleMarkers.length > 0"
                                      [class.quiet-planning-bar]="row.visibleMarkers.length === 0"
                                      [class.edit-enabled]="editMode()"
                                      [class.is-dragging]="isInitiativeDragging(initiative.id)"
                                      [class.pending-update]="
                                        hasInitiativeDateUpdate(initiative.id)
                                      "
                                      [class.unsaved-new]="isUnsavedInitiative(initiative.id)"
                                      [class.validation-error]="
                                        hasValidationErrorFor(initiative.id)
                                      "
                                      [style.left.%]="initiativeLeft(initiative)"
                                      [style.width.%]="initiativeWidth(initiative)"
                                      [title]="initiativeBarTitle(row)"
                                      [attr.aria-label]="initiativeBarTitle(row)"
                                      (pointerdown)="
                                        startPersistedInitiativeDrag($event, initiative, 'move')
                                      "
                                      (dblclick)="openInitiativeEdit(initiative, program, $event)"
                                    >
                                      <span class="initiative-bar-label">{{
                                        initiative.shortTitle || initiative.title
                                      }}</span>
                                      @if (editMode()) {
                                        <span
                                          class="initiative-resize-handle start"
                                          (pointerdown)="
                                            startPersistedInitiativeDrag(
                                              $event,
                                              initiative,
                                              'resize-start'
                                            )
                                          "
                                        ></span>
                                        <span
                                          class="initiative-resize-handle end"
                                          (pointerdown)="
                                            startPersistedInitiativeDrag(
                                              $event,
                                              initiative,
                                              'resize-end'
                                            )
                                          "
                                        ></span>
                                      }
                                    </div>
                                    @for (node of layout.nodes; track node.id) {
                                      @if (node.kind === 'cluster') {
                                        @if (clusterSummary(node); as summary) {
                                          <button
                                            type="button"
                                            class="value-cluster"
                                            [class.recent-cluster]="node.clusterTiming === 'recent'"
                                            [class.upcoming-cluster]="
                                              node.clusterTiming === 'upcoming'
                                            "
                                            [class.mixed-cluster]="node.clusterTiming === 'mixed'"
                                            [class.high-impact-cluster]="node.highImpactCount > 0"
                                            [class.risk-cluster]="summary.hasRisk"
                                            [style.left.%]="node.left"
                                            [style.top.px]="nodeTop(node)"
                                            (mouseenter)="
                                              showClusterDrilldown(node, initiative, program)
                                            "
                                            (focus)="
                                              showClusterDrilldown(node, initiative, program)
                                            "
                                            (blur)="clearDrilldown()"
                                            (click)="
                                              $event.stopPropagation();
                                              pinClusterDrilldown(node, initiative, program)
                                            "
                                            [title]="timelineClusterAriaLabel(node, summary.text)"
                                            [attr.aria-label]="
                                              timelineClusterAriaLabel(node, summary.text)
                                            "
                                          >
                                            <strong>+{{ node.markers.length }}</strong>
                                            <span>{{ timelineClusterTimingLabel(node) }}</span>
                                            <em>{{ timelineClusterValueLabel(node) }}</em>
                                          </button>
                                        }
                                      } @else {
                                        @if (
                                          markerDecision(node.marker, initiative, program);
                                          as decision
                                        ) {
                                          <button
                                            type="button"
                                            class="value-marker"
                                            [class.high-impact]="
                                              isHighNeedleMover(node.marker.impactScore)
                                            "
                                            [class.recent-marker]="node.marker.timing === 'recent'"
                                            [class.upcoming-marker]="
                                              node.marker.timing === 'upcoming'
                                            "
                                            [class.label-suppressed]="!node.showLabel"
                                            [class.drag-enabled]="editMode()"
                                            [class.is-dragging]="isMarkerDragging(node.marker.id)"
                                            [class.pending-update]="
                                              hasValueItemDateUpdate(node.marker.id)
                                            "
                                            [class.unsaved-new]="isUnsavedValueItem(node.marker.id)"
                                            [class.validation-error]="
                                              hasValidationErrorFor(node.marker.id)
                                            "
                                            [class.quality-marker]="!!decision.qualityGravity"
                                            [attr.data-evidence-posture]="
                                              decision.evidencePosture.key
                                            "
                                            [attr.data-finance-posture]="
                                              decision.financePosture.key
                                            "
                                            [style.left.%]="markerLeft(node.marker, node.left)"
                                            [style.top.px]="nodeTop(node)"
                                            (pointerdown)="
                                              startPersistedMarkerDrag(
                                                $event,
                                                node.marker,
                                                initiative
                                              )
                                            "
                                            (mouseenter)="
                                              showMarkerDrilldown(node.marker, initiative, program)
                                            "
                                            (focus)="
                                              showMarkerDrilldown(node.marker, initiative, program)
                                            "
                                            (blur)="clearDrilldown()"
                                            (click)="
                                              $event.stopPropagation();
                                              pinMarkerDrilldown(node.marker, initiative, program)
                                            "
                                            (dblclick)="
                                              openMarkerEdit(
                                                node.marker,
                                                initiative,
                                                program,
                                                $event
                                              )
                                            "
                                            [title]="decision.decisionNeeded"
                                            [attr.aria-label]="
                                              timelineMarkerAriaLabel(
                                                node.marker,
                                                initiative,
                                                program,
                                                decision
                                              )
                                            "
                                          >
                                            <span class="value-marker-score">{{
                                              formatNeedleMoverScore(node.marker.impactScore)
                                            }}</span>
                                            <span class="value-marker-copy">
                                              <strong>{{
                                                row.markerBriefingById.get(node.marker.id)?.title ||
                                                  node.marker.title
                                              }}</strong>
                                              @if (node.showLabel) {
                                                <em>{{
                                                  timelineMarkerBusinessValue(row, node.marker)
                                                }}</em>
                                                <small>{{
                                                  row.markerBriefingById.get(node.marker.id)
                                                    ?.kpiMetricCueLabel ||
                                                    markerMetricLabel(node.marker)
                                                }}</small>
                                              } @else {
                                                <small class="compact-marker-cue">{{
                                                  row.markerBriefingById.get(node.marker.id)
                                                    ?.kpiMetricCueLabel ||
                                                    markerMetricLabel(node.marker)
                                                }}</small>
                                              }
                                            </span>
                                            <span class="value-marker-timing">{{
                                              row.markerBriefingById.get(node.marker.id)
                                                ?.timingStatusLabel ||
                                                markerTimingBadge(node.marker)
                                            }}</span>
                                          </button>
                                        }
                                      }
                                    }
                                  </div>
                                </div>
                              }
                            }
                          }
                        }
                      </section>
                    }
                  </div>
                } @else {
                  <ivt-empty-state
                    eyebrow="No visible value"
                    [title]="briefingEmptyState('timelineRowNoValueMoments').title"
                    [description]="briefingEmptyStateDescription('timelineRowNoValueMoments')"
                    ctaLabel="Clear all filters"
                    (ctaClicked)="resetView()"
                  />
                }
              </section>
            </section>

            @if (!summaryCollapsed()) {
              <aside class="timeline-summary-panel">
                <p class="eyebrow">Story summary</p>
                <div class="summary-metrics">
                  <article>
                    <span>Visible value</span>
                    <strong>{{ visibleValueCount() }}</strong>
                  </article>
                  <article>
                    <span>High-Impact Items</span>
                    <strong>{{ highImpactVisibleCount() }}</strong>
                  </article>
                </div>

                @if (roadmap.storyWindow; as window) {
                  <p class="story-window">
                    Recent: {{ window.recentStartDate }} to {{ window.recentEndDate }}<br />
                    Upcoming: {{ window.upcomingStartDate }} to {{ window.upcomingEndDate }}
                  </p>
                }

                @if (selectedMarker(); as marker) {
                  <section class="selected-story">
                    <span class="impact-pill"
                      >Impact Index {{ formatNeedleMoverScore(marker.impactScore) }} |
                      {{ marker.impactLabel }}</span
                    >
                    <h2>{{ marker.title }}</h2>
                    @if (markerDecision(marker); as decision) {
                      <p>{{ decision.decisionNeeded }}</p>
                      <div class="posture-chip-row compact">
                        @for (posture of decision.valuePostures; track posture.key) {
                          <span [attr.data-tone]="posture.tone">{{ posture.label }}</span>
                        }
                      </div>
                      <div class="detail-grid">
                        <span>Portfolio path</span
                        ><strong>{{ markerHierarchyPath(marker) }}</strong>
                        <span>Date</span><strong>{{ marker.startDate }}</strong>
                        <span>KPI / Metric</span><strong>{{ markerKpiPathLabel(marker) }}</strong>
                        <span>Category</span><strong>{{ marker.valueCategoryName }}</strong>
                        <span>Pressure</span
                        ><strong>{{ decision.operationsPressure.constraint }}</strong>
                      </div>
                      <div class="chip-row">
                        @for (label of decision.consequenceLabels; track label) {
                          <span class="tag-chip">{{ label }}</span>
                        }
                      </div>
                    }
                  </section>
                }

                @if (preset() !== 'upcoming') {
                  <section class="story-list">
                    <div class="panel-header">
                      <h2>Recent wins</h2>
                      <span>{{ recentMarkers().length }}</span>
                    </div>
                    @for (item of recentMarkers().slice(0, 5); track item.id) {
                      <button type="button" class="story-link" (click)="selectedMarker.set(item)">
                        <span class="impact-pill"
                          >Impact Index {{ formatNeedleMoverScore(item.impactScore) }}</span
                        >
                        <strong>{{ item.title }}</strong>
                        <p>{{ markerTimingSummary(item) }}</p>
                        <p>{{ markerSummaryCue(item) }}</p>
                      </button>
                    } @empty {
                      <p class="muted-copy">
                        {{ briefingEmptyStateDescription('programNoRecentValue') }}
                      </p>
                    }
                  </section>
                }

                @if (preset() !== 'recent_wins') {
                  <section class="story-list">
                    <div class="panel-header">
                      <h2>Upcoming value</h2>
                      <span>{{ upcomingMarkers().length }}</span>
                    </div>
                    @for (item of upcomingMarkers().slice(0, 5); track item.id) {
                      <button type="button" class="story-link" (click)="selectedMarker.set(item)">
                        <span class="date-pill">{{ item.startDate }}</span>
                        <strong>{{ item.title }}</strong>
                        <p>{{ markerSummaryCue(item) }}</p>
                      </button>
                    } @empty {
                      <p class="muted-copy">
                        {{ briefingEmptyStateDescription('programNoUpcomingValue') }}
                      </p>
                    }
                  </section>
                }
              </aside>
            }
          </section>
        }
      } @else {
        <div class="timeline-loading-container">
          <div class="skeleton-header">
            <ivt-skeleton-pattern variant="heading" width="300px"></ivt-skeleton-pattern>
            <ivt-skeleton-pattern variant="text" width="600px"></ivt-skeleton-pattern>
          </div>
          <div class="skeleton-timeline-rows">
            @for (i of [1, 2, 3, 4, 5]; track i) {
              <ivt-skeleton-pattern variant="timeline-row"></ivt-skeleton-pattern>
            }
          </div>
        </div>
      }

      @if (drilldown(); as detail) {
        <aside
          class="timeline-drilldown-popover"
          [class.pinned]="detail.pinned"
          (mouseenter)="keepDrilldown()"
          (mouseleave)="clearDrilldown()"
          aria-label="Timeline drilldown"
        >
          <button type="button" class="popover-close" (click)="drilldown.set(null)">Close</button>
          @if (detail.type === 'initiative') {
            <p class="eyebrow">Initiative</p>
            <h2>{{ detail.initiative.title }}</h2>
            <p>{{ detail.initiative.beneficiarySummary || detail.program.name }}</p>
            <div class="decision-needed-banner" data-tone="warning">
              <strong>{{ initiativeDecisionCue(detail.initiative, detail.program).action }}</strong>
              <span>{{
                initiativeDecisionCue(detail.initiative, detail.program).decisionNeeded
              }}</span>
            </div>
            <div class="popover-grid">
              <span>Program</span><strong>{{ detail.program.name }}</strong> <span>Dates</span
              ><strong>{{ detail.initiative.startDate }} to {{ detail.initiative.endDate }}</strong>
              <span>Status</span><strong>{{ statusLabel(detail.initiative.status) }}</strong>
              <span>Visible value</span><strong>{{ detail.initiative.valueMarkers.length }}</strong>
              <span>High-Impact Items</span
              ><strong>{{ highImpactForInitiative(detail.initiative) }}</strong>
            </div>
            <div class="popover-chip-row">
              @for (category of topCategoriesForInitiative(detail.initiative); track category) {
                <span>{{ category }}</span>
              }
            </div>
          } @else if (detail.type === 'cluster') {
            @if (clusterSummary(detail.cluster); as summary) {
              <p class="eyebrow">
                {{
                  detail.cluster.clusterTiming === 'upcoming'
                    ? 'Upcoming-heavy cluster'
                    : detail.cluster.clusterTiming === 'recent'
                      ? 'Recent-heavy cluster'
                      : 'Value cluster'
                }}
              </p>
              <h2>
                {{ detail.cluster.markers.length }} business value events near
                {{ detail.cluster.representative.startDate }}
              </h2>
              <p>
                {{ summary.text }} in {{ detail.initiative.shortTitle || detail.initiative.title }}.
              </p>
              @if (summary.caution) {
                <div class="decision-needed-banner" data-tone="critical">
                  <strong>Validate</strong>
                  <span>{{ summary.caution }}</span>
                </div>
              }
              <div class="cluster-proof-list">
                @for (item of clusterProofPoints(detail.cluster); track item.id) {
                  @if (markerDecision(item, detail.initiative, detail.program); as decision) {
                    <button type="button" (click)="selectedMarker.set(item)">
                      <span
                        >{{ item.startDate }} | {{ decision.evidencePosture.label }} |
                        {{ decision.financePosture.label }}</span
                      >
                      <strong>{{ item.title }}</strong>
                      <em>{{ decision.decisionNeeded }}</em>
                    </button>
                  }
                }
              </div>
            }
          } @else {
            @if (markerDecision(detail.marker, detail.initiative, detail.program); as decision) {
              <p class="eyebrow">
                {{
                  detail.marker.timing === 'upcoming'
                    ? 'Upcoming value'
                    : detail.marker.timing === 'recent'
                      ? 'Recent value'
                      : 'Value milestone'
                }}
              </p>
              <h2>{{ detail.marker.title }}</h2>
              <p class="marker-detail-outcome">
                {{
                  detail.marker.outcomeStatement ||
                    decision.whyOutcomeChanges ||
                    'Business outcome needs a clearer value story before briefing.'
                }}
              </p>
              <div class="marker-detail-context">
                <span>Portfolio path</span>
                <strong>{{
                  markerHierarchyPath(detail.marker, detail.initiative, detail.program)
                }}</strong>
              </div>
              <div class="decision-needed-banner" [attr.data-tone]="decision.evidencePosture.tone">
                <strong>{{ decision.action }}</strong>
                <span>{{ decision.decisionNeeded }}</span>
              </div>
              <div class="marker-detail-grid">
                <span>Timing</span><strong>{{ markerTimingSummary(detail.marker) }}</strong>
                <span>KPI / Metric</span
                ><strong>{{ markerKpiPathLabel(detail.marker) }}</strong>
                <span>Trust state</span
                ><strong
                  >{{ decision.evidencePosture.label }} / {{ decision.validationState }}</strong
                >
                <span>Value lens</span><strong>{{ detail.marker.valueCategoryName }}</strong>
                <span>Confidence</span><strong>{{ decision.confidence }}</strong>
              </div>
              @if (decision.staleEvidenceWarning) {
                <div class="stale-evidence-warning">
                  {{ decision.staleEvidenceWarning }}
                </div>
              }
              <div class="marker-detail-actions">
                <a
                  class="primary-action compact-action"
                  [routerLink]="['/programs', detail.program.id]"
                  [queryParams]="markerDetailParams(detail.marker, detail.initiative, detail.program)"
                  >Open proof in program</a
                >
              </div>
              <details class="marker-detail-more" aria-label="More value marker readiness context">
                <summary>More readiness context</summary>
                <section class="why-outcome-card">
                  <span>Why this work changes the outcome</span>
                  <p>{{ decision.whyOutcomeChanges }}</p>
                </section>
                <div class="posture-chip-row">
                  @for (posture of decision.valuePostures; track posture.key) {
                    <span [attr.data-tone]="posture.tone">{{ posture.label }}</span>
                  }
                  @if (decision.qualityGravity) {
                    <span data-tone="critical">{{ decision.qualityGravity.label }}</span>
                  }
                </div>
                <div class="popover-grid">
                  <span>Evidence source</span
                  ><strong
                    >{{ decision.evidenceSourceType }} | {{ decision.evidenceSource }}</strong
                  >
                  <span>Source detail</span><strong>{{ decision.evidenceSourceDetail }}</strong>
                  <span>Last updated</span><strong>{{ decision.lastUpdatedLabel }}</strong>
                  <span>Owner</span><strong>{{ decision.owner }}</strong>
                  <span>Finance posture</span><strong>{{ decision.financePosture.label }}</strong>
                  <span>Next review</span><strong>{{ decision.nextReviewCue }}</strong>
                </div>
                <section
                  class="operations-pressure-card"
                  [attr.data-tone]="decision.operationsPressure.tone"
                >
                  <span>Operations pressure</span>
                  <strong>{{ decision.operationsPressure.constraint }}</strong>
                  <p>{{ decision.operationsPressure.valueRelief }}</p>
                  <em
                    >{{ decision.operationsPressure.reliefExpected }} |
                    {{ decision.operationsPressure.confidence }}</em
                  >
                </section>
                <p class="customer-program-consequence">
                  {{ decision.customerProgramConsequence }}
                </p>
              </details>
            }
          }
        </aside>
      }

      @if (editTarget(); as edit) {
        <aside class="timeline-edit-popover" aria-label="Timeline edit mode">
          <button type="button" class="popover-close" (click)="closeEditMode()">Close</button>
          @if (edit.type === 'initiative') {
            <p class="eyebrow">Edit initiative</p>
            <h2>{{ edit.program.name }}</h2>
            <label>
              Title
              <input
                type="text"
                [ngModel]="edit.form.title"
                name="editInitiativeTitle"
                (ngModelChange)="updateInitiativeEdit({ title: $event })"
              />
            </label>
            <div class="edit-grid">
              <label>
                Short label
                <input
                  type="text"
                  [ngModel]="edit.form.shortTitle"
                  name="editInitiativeShortTitle"
                  (ngModelChange)="updateInitiativeEdit({ shortTitle: $event })"
                />
              </label>
              <label>
                Status
                <select
                  [ngModel]="edit.form.status"
                  name="editInitiativeStatus"
                  (ngModelChange)="updateInitiativeEdit({ status: $event })"
                >
                  <option value="planned">Planned</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                  <option value="on_hold">On hold</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
              <label>
                Start
                <input
                  type="date"
                  [ngModel]="edit.form.startDate"
                  name="editInitiativeStart"
                  (ngModelChange)="updateInitiativeEdit({ startDate: $event })"
                />
              </label>
              <label>
                End
                <input
                  type="date"
                  [ngModel]="edit.form.endDate"
                  name="editInitiativeEnd"
                  (ngModelChange)="updateInitiativeEdit({ endDate: $event })"
                />
              </label>
            </div>
            <label>
              Business context
              <textarea
                rows="3"
                [ngModel]="edit.form.beneficiarySummary"
                name="editInitiativeBeneficiary"
                (ngModelChange)="updateInitiativeEdit({ beneficiarySummary: $event })"
              ></textarea>
            </label>
            @if (saveError()) {
              <div class="edit-error">{{ saveError() }}</div>
            }
            <div class="edit-actions">
              <button type="button" class="secondary-action" (click)="closeEditMode()">
                Cancel
              </button>
              <button
                type="button"
                class="primary-action"
                [disabled]="isSaving()"
                (click)="saveTimelineEdit()"
              >
                {{ isSaving() ? 'Saving...' : 'Save changes' }}
              </button>
            </div>
          } @else {
            <p class="eyebrow">Edit value milestone</p>
            <h2>{{ edit.initiative.shortTitle || edit.initiative.title }}</h2>
            <div class="edit-split">
              <div class="edit-split-left">
                <label>
                  Outcome title
                  <input
                    type="text"
                    [ngModel]="edit.form.title"
                    name="editMarkerTitle"
                    (ngModelChange)="updateMarkerEdit({ title: $event })"
                  />
                </label>
                <label>
                  Technical translation source
                  <textarea
                    rows="2"
                    [ngModel]="edit.form.technicalInputSummary"
                    name="editMarkerTechnical"
                    (ngModelChange)="updateMarkerEdit({ technicalInputSummary: $event })"
                  ></textarea>
                </label>
                <label>
                  Outcome statement
                  <textarea
                    rows="3"
                    [ngModel]="edit.form.outcomeStatement"
                    name="editMarkerOutcome"
                    (ngModelChange)="updateMarkerEdit({ outcomeStatement: $event })"
                  ></textarea>
                </label>
                <label>
                  Notes or Evidence
                  <textarea
                    rows="2"
                    [ngModel]="edit.form.evidenceSummary"
                    name="editMarkerEvidence"
                    (ngModelChange)="updateMarkerEdit({ evidenceSummary: $event })"
                  ></textarea>
                </label>
              </div>
              <div class="edit-split-right">
                <div class="needle-score-section timeline-edit-score">
                  <span class="field-label">Impact Score</span>
                  <ivt-needle-mover-gauge
                    [value]="edit.form.impactScore"
                    (valueChange)="updateMarkerEdit({ impactScore: $event })"
                    [interactive]="true"
                    [showTicks]="true"
                    [showLabels]="true"
                    size="compact"
                  ></ivt-needle-mover-gauge>
                </div>
                <div class="edit-grid" style="margin-top: 0.25rem;">
                  <label style="grid-column: span 2;">
                    Date
                    <input
                      type="date"
                      [ngModel]="edit.form.startDate"
                      name="editMarkerStart"
                      (ngModelChange)="updateMarkerEdit({ startDate: $event })"
                    />
                  </label>
                  <label>
                    Category
                    <select
                      [ngModel]="edit.form.valueCategoryId"
                      name="editMarkerCategory"
                      (ngModelChange)="updateMarkerCategory($event)"
                    >
                      @for (category of categories(); track category.id) {
                        <option [value]="category.id">{{ category.categoryName }}</option>
                      }
                    </select>
                  </label>
                  <label>
                    Subtype
                    <select
                      [ngModel]="edit.form.valueSubTypeId"
                      name="editMarkerSubtype"
                      (ngModelChange)="updateMarkerEdit({ valueSubTypeId: $event })"
                    >
                      <option value="">None</option>
                      @for (
                        subtype of subTypesForCategory(edit.form.valueCategoryId);
                        track subtype.id
                      ) {
                        <option [value]="subtype.id">{{ subtype.subtypeName }}</option>
                      }
                    </select>
                  </label>
                </div>
              </div>
            </div>
            @if (saveError()) {
              <div class="edit-error">{{ saveError() }}</div>
            }
            <div class="edit-actions">
              <button type="button" class="secondary-action" (click)="closeEditMode()">
                Cancel
              </button>
              <button
                type="button"
                class="primary-action"
                [disabled]="isSaving()"
                (click)="saveTimelineEdit()"
              >
                {{ isSaving() ? 'Saving...' : 'Save changes' }}
              </button>
            </div>
          }
        </aside>
      }

      @if (createTarget(); as create) {
        <aside
          class="timeline-edit-popover creation-popover"
          [attr.data-placement]="create.anchorPlacement"
          [style.top.px]="create.anchorTop"
          [style.left.px]="create.anchorLeft"
          aria-label="Create timeline item"
        >
          <button type="button" class="popover-close" (click)="createTarget.set(null)">
            Close
          </button>
          @if (create.type === 'initiative') {
            <p class="eyebrow">New initiative</p>
            <h2>{{ create.program.name }}</h2>
            <label>
              Title
              <input
                type="text"
                [ngModel]="create.form.title"
                name="createInitiativeTitle"
                (ngModelChange)="updateCreateInitiative({ title: $event })"
              />
            </label>
            <div class="edit-grid">
              <label>
                Start
                <input
                  type="date"
                  [ngModel]="create.form.startDate"
                  name="createInitiativeStart"
                  (ngModelChange)="updateCreateInitiative({ startDate: $event })"
                />
              </label>
              <label>
                End
                <input
                  type="date"
                  [ngModel]="create.form.endDate"
                  name="createInitiativeEnd"
                  (ngModelChange)="updateCreateInitiative({ endDate: $event })"
                />
              </label>
            </div>
            <label>
              Business context
              <textarea
                rows="3"
                [ngModel]="create.form.beneficiarySummary"
                name="createInitiativeContext"
                (ngModelChange)="updateCreateInitiative({ beneficiarySummary: $event })"
              ></textarea>
            </label>
            <div class="edit-actions">
              <button type="button" class="secondary-action" (click)="createTarget.set(null)">
                Cancel
              </button>
              <button type="button" class="primary-action" (click)="stageCreatedInitiative()">
                Add to timeline
              </button>
            </div>
          } @else {
            <p class="eyebrow">New proof point</p>
            <h2>
              {{
                create.initiative
                  ? create.initiative.shortTitle || create.initiative.title
                  : create.program.name
              }}
            </h2>
            @if (!create.program.initiatives.length) {
              <div class="inline-empty-state">
                <strong>No initiative is mapped to this program yet</strong>
                <p>Create an initiative first, then add the proof point where value lands.</p>
                <button
                  type="button"
                  class="secondary-action"
                  (click)="openCreateInitiative(create.program, $event, create.form.startDate)"
                >
                  Create initiative
                </button>
              </div>
            } @else {
              <label>
                Target initiative
                <select
                  [ngModel]="create.form.initiativeId"
                  name="createValueInitiative"
                  (ngModelChange)="updateCreateValueInitiative($event)"
                >
                  @for (initiative of create.program.initiatives; track initiative.id) {
                    <option [value]="initiative.id">
                      {{ initiative.shortTitle || initiative.title }}
                    </option>
                  }
                </select>
              </label>
            }
            <label>
              Outcome title
              <input
                type="text"
                [ngModel]="create.form.title"
                name="createValueTitle"
                (ngModelChange)="updateCreateValueItem({ title: $event })"
              />
            </label>
            <label>
              Outcome statement
              <textarea
                rows="3"
                [ngModel]="create.form.outcomeStatement"
                name="createValueOutcome"
                (ngModelChange)="updateCreateValueItem({ outcomeStatement: $event })"
              ></textarea>
            </label>
            <div class="edit-grid">
              <label>
                Date
                <input
                  type="date"
                  [ngModel]="create.form.startDate"
                  name="createValueDate"
                  (ngModelChange)="updateCreateValueItem({ startDate: $event })"
                />
              </label>
              <label>
                Category
                <select
                  [ngModel]="create.form.valueCategoryId"
                  name="createValueCategory"
                  (ngModelChange)="updateCreateValueCategory($event)"
                >
                  @for (category of categories(); track category.id) {
                    <option [value]="category.id">{{ category.categoryName }}</option>
                  }
                </select>
              </label>
              <label>
                Impact
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  [ngModel]="create.form.impactScore"
                  name="createValueImpact"
                  (ngModelChange)="updateCreateValueItem({ impactScore: +$event })"
                />
              </label>
              <label>
                Subtype
                <select
                  [ngModel]="create.form.valueSubTypeId"
                  name="createValueSubtype"
                  (ngModelChange)="updateCreateValueItem({ valueSubTypeId: $event })"
                >
                  <option value="">None</option>
                  @for (
                    subtype of subTypesForCategory(create.form.valueCategoryId);
                    track subtype.id
                  ) {
                    <option [value]="subtype.id">{{ subtype.subtypeName }}</option>
                  }
                </select>
              </label>
            </div>
            <div class="edit-actions">
              <button type="button" class="secondary-action" (click)="createTarget.set(null)">
                Cancel
              </button>
              <button
                type="button"
                class="primary-action"
                [disabled]="!create.form.initiativeId"
                (click)="stageCreatedValueItem()"
              >
                Add to timeline
              </button>
            </div>
          }
        </aside>
      }

      @if (dragFeedback(); as feedback) {
        <div
          class="timeline-drag-feedback"
          [style.left.px]="feedback.x"
          [style.top.px]="feedback.y"
          aria-live="polite"
        >
          {{ feedback.label }}
        </div>
      }

      @if (drawerOpen() && !captureMode()) {
        <ivt-value-entry-drawer
          [programs]="programs()"
          [initiatives]="initiatives()"
          [categories]="categories()"
          [subTypes]="subTypes()"
          [templates]="templates()"
          [kpis]="kpis()"
          [selectedInitiativeId]="drawerInitiativeId()"
          [selectedDate]="drawerDate()"
          [valueItem]="drawerValueItem()"
          [outcomeContext]="drawerOutcomeContext()"
          [contextLabel]="drawerContextLabel()"
          [contextHelperText]="drawerContextHelperText()"
          (closed)="drawerOpen.set(false)"
          (saved)="handleValueSaved()"
          (savedAndContinue)="handleValueSavedAndContinue()"
        />
      }
    </main>
  `,
})
export class TimelineComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly viewport = inject(ViewportService);
  protected readonly briefingEmptyState = briefingEmptyState;
  protected readonly briefingEmptyStateDescription = briefingEmptyStateDescription;
  private readonly defaultWindow = defaultTimelineWindow();
  protected readonly formatNeedleMoverScore = formatNeedleMoverScore;
  protected readonly needleMoverBandLabel = needleMoverBandLabel;
  private timelinePanState: TimelinePanState | null = null;
  private draftDragState: DraftDragState | null = null;
  private persistedDragState: PersistedDragState | null = null;
  private timelinePinchState: TimelinePinchState | null = null;
  private viewportUrlTimer: ReturnType<typeof window.setTimeout> | null = null;
  private wheelAccumulator = 0;
  private wheelAccumulatorTimer: ReturnType<typeof window.setTimeout> | null = null;
  private timelineFocusApplied = false;
  private readonly handleTimelineMouseMove = (event: MouseEvent) => {
    const state = this.timelinePanState;
    if (!state || state.pointerId !== -1) {
      return;
    }
    this.updateTimelinePan(event.clientX, event.clientY, event);
  };
  private readonly handleTimelineMouseUp = () => {
    const state = this.timelinePanState;
    if (state?.pointerId === -1) {
      this.finishTimelinePan();
    }
  };
  private readonly handleDraftPointerMove = (event: PointerEvent) => {
    this.updateDraftDrag(event.clientX, event.clientY, event);
  };
  private readonly handleDraftPointerUp = () => this.finishDraftDrag();
  private readonly handlePersistedPointerMove = (event: PointerEvent) => {
    this.updatePersistedDrag(event.clientX, event.clientY, event);
  };
  private readonly handlePersistedPointerUp = () => this.finishPersistedDrag();

  protected readonly timeline = signal<TimelineResponse | null>(null);
  protected readonly programs = signal<ProgramRollup[]>([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly subTypes = signal<ValueSubType[]>([]);
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly templates = signal<ValueTemplate[]>([]);
  protected readonly kpis = signal<Kpi[]>([]);
  protected readonly selectedMarker = signal<TimelineMarker | null>(null);
  protected readonly drilldown = signal<TimelineDrilldown | null>(null);
  protected readonly editTarget = signal<TimelineEditTarget | null>(null);
  protected readonly createTarget = signal<TimelineCreateTarget | null>(null);
  protected readonly editMode = signal(false);
  protected readonly editSession = signal<TimelineEditSession>(emptyTimelineEditSession());
  protected readonly editNotice = signal('');
  protected readonly editValidationSummary = signal<string | null>(null);
  protected readonly dragFeedback = signal<TimelineDragFeedback | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly drawerInitiativeId = signal<string | null>(null);
  protected readonly drawerDate = signal<string | null>(null);
  protected readonly drawerValueItem = signal<IncrementalValueItem | null>(null);
  protected readonly collapsedPrograms = signal(new Set<string>());
  protected readonly expandedInitiatives = signal(new Set<string>());
  protected readonly captureMode = signal(this.route.snapshot.data['capture'] === true);
  protected readonly timelineNodeTitle = timelineNodeTitle;

  protected readonly preset = signal<TimelinePreset>('full');
  protected readonly view = signal<TimelineView>('year');
  protected readonly rangePreset = signal<TimelineRangePreset>('rolling');
  protected readonly startDate = signal(this.defaultWindow.startDate);
  protected readonly endDate = signal(this.defaultWindow.endDate);
  protected readonly horizonStart = signal(this.defaultWindow.startDate);
  protected readonly horizonEnd = signal(this.defaultWindow.endDate);
  protected readonly viewportStart = this.startDate;
  protected readonly viewportEnd = this.endDate;
  protected readonly timelineHorizonStart = this.horizonStart;
  protected readonly timelineHorizonEnd = this.horizonEnd;
  protected readonly loadedHorizonStart = signal(this.defaultWindow.startDate);
  protected readonly loadedHorizonEnd = signal(this.defaultWindow.endDate);
  protected readonly semanticZoom = signal<SemanticZoomLevel>('roadmap');
  protected readonly businessAreaId = signal('');
  protected readonly selectedProgramIds = signal<string[]>([]);
  protected readonly focusInitiativeIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly focusValueItemIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly focusEvidenceSignalIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly valueCategoryId = signal('');
  protected readonly impactScore = signal('');
  protected readonly confidence = signal('');
  protected readonly reviewBaselineDate = signal('');
  protected readonly savedViews = signal<SavedCadenceView[]>([]);
  protected readonly selectedSavedViewId = signal('');
  protected readonly savedViewName = signal('');
  protected readonly copyNotice = signal('');
  protected readonly headerCollapsed = signal(true);
  protected readonly summaryCollapsed = signal(true);
  protected readonly isTimelineDragging = signal(false);
  protected readonly draftInitiative = signal<DraftInitiative | null>(null);
  protected readonly isDraftDragging = signal(false);
  protected readonly isPersistedDragging = signal(false);
  protected readonly initiativeDragPreview = signal(
    new Map<string, { startDate: string; endDate: string }>(),
  );
  protected readonly markerDragPreview = signal(new Map<string, string>());
  protected readonly isSaving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly capturePathFor = capturePathFor;
  protected readonly savedSurfacePath = savedSurfacePath;
  protected readonly reviewPackPathFor = reviewPackPathFor;
  protected readonly surfaceDisplayLabel = surfaceDisplayLabel;
  protected readonly surfaceKind = surfaceKind;
  protected readonly workingPathFor = workingPathFor;

  protected readonly presets: Array<{ value: TimelinePreset; label: string }> = [
    { value: 'full', label: 'Full Roadmap' },
    { value: 'value_focus', label: 'Value Focus' },
    { value: 'recent_wins', label: 'Recent Wins' },
    { value: 'upcoming', label: 'Upcoming Value' },
  ];
  protected readonly rangePresets: Array<{ value: TimelineRangePreset; label: string }> = [
    { value: 'rolling', label: 'Today -1y / +3y' },
    { value: 'next_12', label: 'Next 12 months' },
    { value: 'next_24', label: 'Next 24 months' },
    { value: 'calendar_year', label: 'Calendar year' },
    { value: 'custom', label: 'Custom' },
  ];

  protected readonly timelineLookups = computed(() =>
    buildTimelineLookupModel({
      programs: this.programs(),
      initiatives: this.initiatives(),
      valueItems: this.valueItems(),
      businessAreas: this.businessAreas(),
      categories: this.categories(),
      subTypes: this.subTypes(),
    }),
  );

  protected readonly filteredProgramOptions = computed(() => {
    const businessAreaId = this.businessAreaId();
    const initiativesByProgram = this.timelineLookups().initiativesByProgram;
    return this.programs().filter(
      (program) =>
        !businessAreaId ||
        program.businessAreaId === businessAreaId ||
        (initiativesByProgram.get(program.id) ?? []).some(
          (initiative) => initiative.businessAreaId === businessAreaId,
        ),
    );
  });
  protected readonly programScopeLabel = computed(() => {
    const selectedIds = new Set(this.selectedProgramIds());
    const selected = this.programs().filter((program) => selectedIds.has(program.id));
    if (!selected.length) {
      return 'All programs';
    }
    if (selected.length === 1) {
      return selected[0].name;
    }
    return `${selected.length} programs selected`;
  });
  protected readonly activeSavedView = computed(() =>
    this.savedViews().find((view) => view.id === this.selectedSavedViewId()),
  );
  protected readonly scopeChips = computed(() => {
    return buildScopeChips({
      filters: this.timelineParams(),
      businessAreas: this.businessAreas(),
      programs: this.programs(),
      categories: this.categories(),
    });
  });

  protected readonly isPresentation = computed(() => this.preset() === 'presentation');
  protected readonly canEditTimeline = computed(
    () => !this.captureMode() && !this.isPresentation(),
  );
  protected readonly pendingEditCount = computed(() => {
    const session = this.editSession();
    return (
      session.createdInitiatives.length +
      session.createdValueItems.length +
      Object.keys(session.updatedInitiativeDates).length +
      Object.keys(session.updatedValueItemDates).length
    );
  });
  protected readonly hasPendingEdits = computed(() => this.pendingEditCount() > 0);
  protected readonly timelineParams = computed(() => {
    const viewportStart = this.viewportStart();
    const viewportEnd = this.viewportEnd();
    return serializeValueStoryViewState({
      preset: this.preset(),
      view: this.view(),
      startDate: viewportStart,
      endDate: viewportEnd,
      viewportStart,
      viewportEnd,
      timelineHorizonStart: this.timelineHorizonStart(),
      timelineHorizonEnd: this.timelineHorizonEnd(),
      zoomLevel: this.semanticZoom(),
      businessAreaId: this.businessAreaId() || undefined,
      programIds: this.selectedProgramIds().join(',') || undefined,
      valueCategoryId: this.valueCategoryId() || undefined,
      impactScore: this.impactScore() || undefined,
      confidence: this.confidenceFilter(),
      reviewBaselineDate:
        this.activeSavedView()?.updatedAt?.slice(0, 10) || this.reviewBaselineDate() || undefined,
      initiativeIds: this.focusIdParam(this.focusInitiativeIds()),
      valueItemIds: this.focusIdParam(this.focusValueItemIds()),
      evidenceSignalIds: this.focusIdParam(this.focusEvidenceSignalIds()),
    });
  });

  protected readonly renderedTimeline = computed(() => {
    const timeline = this.timeline();
    return timeline
      ? mergeTimelineWithEditSession(timeline, this.editSession(), {
          initiatives: this.initiatives(),
          valueItems: this.valueItems(),
          categories: this.categories(),
        })
      : null;
  });
  protected readonly showMarkerLabels = computed(
    () =>
      !this.captureMode() ||
      this.isPresentation() ||
      this.preset() === 'value_focus' ||
      this.preset() === 'recent_wins' ||
      this.preset() === 'upcoming',
  );
  // Render pipeline cache:
  // API timeline + local edit session -> rendered timeline -> row/marker/decision model.
  // The template should read this model or O(1) wrappers around it rather than
  // rebuilding density layouts and marker decisions during every change detection pass.
  protected readonly timelineRenderModel = computed(() =>
    buildTimelineRenderModel(this.renderedTimeline(), {
      startDate: this.startDate(),
      endDate: this.endDate(),
      view: this.view(),
      preset: this.preset(),
      labelsEnabled: this.showMarkerLabels(),
      expandedInitiativeIds: this.expandedInitiatives(),
      presentation: this.isPresentation() || this.captureMode(),
      today: this.timelineToday(),
      activeSavedView: this.activeSavedView(),
      reviewBaselineDate: this.reviewBaselineDate() || undefined,
    }),
  );
  protected readonly visibleMarkers = computed(() => this.timelineRenderModel().visibleMarkers);
  protected readonly executiveDecisionStrip = computed(
    () => this.timelineRenderModel().executiveDecisionStrip,
  );
  protected readonly operationsPressureSummary = computed(
    () => this.timelineRenderModel().operationsPressureSummary,
  );
  protected readonly visibleValueCount = computed(() => this.visibleMarkers().length);
  protected readonly kpiMetricGapSummary = computed(
    () => this.timelineRenderModel().kpiMetricGapSummary,
  );
  protected readonly timelineSupportHeadline = computed(() =>
    this.kpiMetricGapSummary().count
      ? 'Recent/upcoming value plus KPI / Metric gaps'
      : 'Recent and upcoming value summary',
  );
  protected readonly highImpactVisibleCount = computed(
    () =>
      this.visibleMarkers().filter((marker) => this.isHighNeedleMover(marker.impactScore)).length,
  );
  protected readonly recentMarkers = computed(() =>
    this.visibleMarkers()
      .filter((marker) => marker.timing === 'recent')
      .sort((a, b) => b.startDate.localeCompare(a.startDate)),
  );
  protected readonly upcomingMarkers = computed(() =>
    this.visibleMarkers()
      .filter((marker) => marker.timing === 'upcoming')
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
  );
  protected readonly timelineSoWhatBrief = computed(() => {
    const recent = this.recentMarkers();
    const upcoming = this.upcomingMarkers();
    const strip = this.executiveDecisionStrip();
    const countFor = (id: string) => Number(strip.items.find((item) => item.id === id)?.value ?? 0);
    const riskCount = countFor('risks-requiring-action');
    const evidenceCount = countFor('weak-proof-links');
    const forecastCount = countFor('forecast-only-value');
    const leadMarker = recent[0] ?? upcoming[0];
    const landing = leadMarker
      ? `${leadMarker.title} in ${this.programNameForMarker(leadMarker)}`
      : 'the selected roadmap window';
    const attentionCount = riskCount + evidenceCount;
    if (attentionCount > 0) {
      return `Value is landing through ${landing}. ${attentionCount} value ${attentionCount === 1 ? 'moment needs' : 'moments need'} proof, validation, or leadership action before the timeline is brief-ready.`;
    }
    return `Value is landing through ${landing}. ${forecastCount} forecast ${forecastCount === 1 ? 'moment remains' : 'moments remain'} forecast-labeled while ready proof stays visible on the roadmap.`;
  });
  protected readonly valueTimingStory = computed(() =>
    buildValueTimingStory(this.valueItems(), {
      programs: this.programs(),
      initiatives: this.initiatives(),
      today: this.timeline()?.storyWindow?.today,
    }),
  );
  protected readonly currentReviewMarkers = computed(() => {
    const todayMs = dateToUtcMs(this.timelineToday());
    return this.visibleMarkers()
      .filter((marker) => Math.abs(dateToUtcMs(marker.startDate) - todayMs) <= 30 * DAY_MS)
      .sort(
        (a, b) =>
          Math.abs(dateToUtcMs(a.startDate) - todayMs) -
            Math.abs(dateToUtcMs(b.startDate) - todayMs) || b.impactScore - a.impactScore,
      );
  });
  protected readonly laterMarkers = computed(() =>
    this.visibleMarkers()
      .filter((marker) => marker.timing === 'outside' && marker.startDate > this.timelineToday())
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
  );
  protected readonly mobileChronologyScope = computed(() => ({
    scopeLabel: `${this.formatMonthYear(this.startDate())} - ${this.formatMonthYear(this.endDate())}`,
    supportingLabel: `${this.zoomLevelLabel()} scope | ${this.visibleValueCount()} visible value moments`,
  }));
  protected readonly mobileChronologyStages = computed<MobileChronologyStage[]>(() => [
    this.toMobileChronologyStage('recent', 'Recent delivered', this.recentMarkers(), {
      emptySummary: 'No delivered proof in the recent window',
      emptyCue: 'Recent proof will appear here when the scope includes it',
      fallbackTone: 'positive',
    }),
    this.toMobileChronologyStage('current', 'Current review', this.currentReviewMarkers(), {
      emptySummary: 'No value moment sits near today',
      emptyCue: 'Use the card stack below for the next forecasted contribution',
      fallbackTone: 'neutral',
    }),
    this.toMobileChronologyStage('next', 'Next forecast', this.upcomingMarkers(), {
      emptySummary: 'No forecast contribution in the next value window',
      emptyCue: 'Widen the date scope to see the next forecast',
      fallbackTone: 'warning',
    }),
    this.toMobileChronologyStage('later', 'Later cadence', this.laterMarkers(), {
      emptySummary: 'No later value moments in this visible scope',
      emptyCue: 'Later roadmap value will appear as the scope expands',
      fallbackTone: 'neutral',
    }),
  ]);
  protected readonly mobileChronologySignals = computed<MobileChronologySignal[]>(() => {
    const decisionContexts = this.timelineRenderModel().visibleMarkerDecisionContexts;
    const risk = decisionContexts.filter(({ decision }) => this.isRiskChronologyDecision(decision));
    const evidenceNeeded = decisionContexts.filter(({ decision }) =>
      ['evidence_weak', 'evidence_stale', 'needs_validation', 'evidence_missing'].includes(
        decision.evidencePosture.key,
      ),
    );
    const forecastOnly = decisionContexts.filter(
      ({ decision }) =>
        decision.financePosture.key === 'forecast_only' ||
        decision.valuePostures.some((posture) => posture.key === 'forecast_only'),
    );
    const signals: MobileChronologySignal[] = [];
    if (risk.length) {
      signals.push(this.toMobileChronologySignal('risk', 'Needs decision', risk));
    }
    if (evidenceNeeded.length) {
      signals.push(this.toMobileChronologySignal('evidence', 'Missing value link', evidenceNeeded));
    }
    if (forecastOnly.length) {
      signals.push(this.toMobileChronologySignal('forecast', 'Upcoming', forecastOnly));
    }
    return signals.slice(0, 3);
  });
  protected readonly timeTicks = computed(() =>
    buildTimelineTicks(this.startDate(), this.endDate(), this.semanticZoom()),
  );
  protected readonly timeGridColumns = computed(() => {
    const zoom = this.semanticZoom();
    let columnWidth: number;
    if (this.captureMode()) {
      columnWidth = zoom === 'roadmap' ? 86 : 72;
    } else if (zoom === 'weeks' || zoom === 'month') {
      columnWidth = 68;
    } else if (zoom === 'roadmap') {
      columnWidth = 112;
    } else if (zoom === 'year') {
      columnWidth = 72;
    } else {
      columnWidth = 96;
    }
    return `repeat(${Math.max(this.timeTicks().length, 1)}, minmax(${columnWidth}px, 1fr))`;
  });
  protected readonly zoomLevelLabel = computed(() => {
    const labels: Record<SemanticZoomLevel, string> = {
      roadmap: 'Full roadmap',
      year: 'Annual',
      half_year: 'Half year',
      quarter: 'Quarter',
      month: 'Month',
      weeks: 'Weeks',
    };
    return labels[this.semanticZoom()];
  });
  protected readonly presetTitle = computed(() => {
    const titles: Record<TimelinePreset, string> = {
      full: 'Roadmap value delivered over time',
      value_focus: 'Business outcomes are the center of gravity',
      recent_wins: 'Recent wins ready for leadership review',
      upcoming: 'Upcoming value expected next',
      presentation: 'Presentation-ready roadmap value story',
    };
    return titles[this.preset()];
  });
  protected readonly presetDescription = computed(() => {
    const descriptions: Record<TimelinePreset, string> = {
      full: 'Programs, initiatives, and value markers across the selected planning window.',
      value_focus:
        'Initiative bars step back so value outcomes, labels, and Impact Index markers support the conversation.',
      recent_wins:
        'Delivered value in the last 90 days, filtered server-side from the same roadmap hierarchy.',
      upcoming:
        'Expected value in the next 180 days, focused for forward-looking business reviews.',
      presentation:
        'Reduced chrome, stronger spacing, and larger value labels for live executive discussion.',
    };
    return descriptions[this.preset()];
  });
  protected readonly compactHeadingContext = computed(
    () =>
      `${this.programScopeLabel()} | ${this.startDate()} to ${this.endDate()} | ${this.visibleValueCount()} visible value`,
  );

  protected readonly activeFiltersCount = computed(() => {
    let count = 0;
    if (this.valueCategoryId()) count++;
    if (this.impactScore()) count++;
    if (this.rangePreset() !== 'rolling') count++;
    if (this.view() !== 'year') count++;
    if (this.startDate() !== this.defaultWindow.startDate) count++;
    if (this.endDate() !== this.defaultWindow.endDate) count++;
    return count;
  });

  protected readonly mobileUpcomingGroups = computed(() => {
    const markers = this.upcomingMarkers();
    const groups: Array<{ label: string; markers: TimelineMarker[] }> = [];

    // Simple logic for grouping: Board Attention (high risk/low confidence), Next Up (next 30d), Forecasted
    const attention = markers.filter((m) => m.impactScore >= 8); // Example threshold for board attention
    const nextUp = markers.filter((m) => !attention.includes(m));

    if (attention.length) groups.push({ label: 'Board Attention Required', markers: attention });
    if (nextUp.length) groups.push({ label: 'Upcoming Forecast', markers: nextUp });

    return groups;
  });

  constructor() {
    this.applyQueryParams();
    this.deriveSemanticZoom();
    this.loadTimeline();
    forkJoin({
      programs: this.api.programs().pipe(catchError(() => of([] as ProgramRollup[]))),
      initiatives: this.api.initiatives().pipe(catchError(() => of([] as Initiative[]))),
      valueItems: this.api.valueItems().pipe(catchError(() => of([] as IncrementalValueItem[]))),
      businessAreas: this.api.businessAreas().pipe(catchError(() => of([] as BusinessArea[]))),
      categories: this.api.categories().pipe(catchError(() => of([] as ValueCategory[]))),
      subTypes: this.api.subTypes().pipe(catchError(() => of([] as ValueSubType[]))),
      templates: this.api.templates().pipe(catchError(() => of([] as ValueTemplate[]))),
      kpis: this.api.kpis().pipe(catchError(() => of([] as Kpi[]))),
      savedViews: this.api.savedViews().pipe(catchError(() => of([] as SavedCadenceView[]))),
    }).subscribe((result) => {
      this.programs.set(result.programs);
      this.initiatives.set(result.initiatives);
      this.valueItems.set(result.valueItems);
      this.businessAreas.set(result.businessAreas);
      this.categories.set(result.categories);
      this.subTypes.set(result.subTypes);
      this.templates.set(result.templates);
      this.kpis.set(result.kpis);
      this.savedViews.set(result.savedViews);
      this.consumeQuickCreateParam();
    });
  }

  @HostListener('window:beforeunload', ['$event'])
  warnBeforeLeavingWithDrafts(event: BeforeUnloadEvent) {
    if (!this.hasPendingEdits()) {
      return;
    }
    event.preventDefault();
    event.returnValue = '';
  }

  @HostListener('window:ivt.timelineCreate', ['$event'])
  onShellCreateRequest(event: Event) {
    const createType = (event as CustomEvent<'value' | 'initiative'>).detail;
    if (createType === 'initiative') {
      this.startDraftInitiative();
      return;
    }
    this.openDrawer();
  }

  setPreset(preset: TimelinePreset) {
    if (preset === 'presentation' && this.editMode()) {
      if (
        this.hasPendingEdits() &&
        !window.confirm('Discard pending timeline edits and switch to presentation view?')
      ) {
        return;
      }
      this.cancelTimelineEditSession();
    }
    this.preset.set(preset);
    this.refreshTimelineState();
  }

  setBusinessArea(value: string) {
    this.businessAreaId.set(value);
    const available = new Set(this.filteredProgramOptions().map((program) => program.id));
    this.selectedProgramIds.set(this.selectedProgramIds().filter((id) => available.has(id)));
    this.refreshTimelineState();
  }

  toggleProgramFilter(programId: string, checked: boolean) {
    const current = new Set(this.selectedProgramIds());
    if (checked) {
      current.add(programId);
    } else {
      current.delete(programId);
    }
    this.selectedProgramIds.set(Array.from(current));
    this.refreshTimelineState();
  }

  clearProgramFilter() {
    this.selectedProgramIds.set([]);
    this.refreshTimelineState();
  }

  setValueCategory(value: string) {
    this.valueCategoryId.set(value);
    this.refreshTimelineState();
  }

  setImpactScore(value: string) {
    this.impactScore.set(value);
    this.refreshTimelineState();
  }

  setView(value: TimelineView) {
    this.view.set(value);
    this.updateUrl();
  }

  setRangePreset(value: TimelineRangePreset) {
    this.rangePreset.set(value);
    if (value === 'custom') {
      return;
    }
    const next = this.rangeWindow(value);
    this.startDate.set(next.startDate);
    this.endDate.set(next.endDate);
    this.deriveSemanticZoom();
    this.syncHorizonForViewport();
    this.updateUrl();
  }

  setDateRange(startDate: string, endDate: string) {
    this.rangePreset.set('custom');
    if (startDate && endDate && startDate > endDate) {
      this.startDate.set(endDate);
      this.endDate.set(startDate);
    } else {
      this.startDate.set(startDate);
      this.endDate.set(endDate);
    }
    this.deriveSemanticZoom();
    const horizonChanged = this.syncHorizonForViewport();
    this.updateUrl();
    if (horizonChanged) {
      this.loadTimeline();
    }
  }

  resetView() {
    const defaults = defaultTimelineWindow();
    this.preset.set('full');
    this.view.set('year');
    this.rangePreset.set('rolling');
    this.startDate.set(defaults.startDate);
    this.endDate.set(defaults.endDate);
    this.horizonStart.set(defaults.startDate);
    this.horizonEnd.set(defaults.endDate);
    this.loadedHorizonStart.set(defaults.startDate);
    this.loadedHorizonEnd.set(defaults.endDate);
    this.semanticZoom.set('roadmap');
    this.businessAreaId.set('');
    this.selectedProgramIds.set([]);
    this.focusInitiativeIds.set(new Set<string>());
    this.focusValueItemIds.set(new Set<string>());
    this.focusEvidenceSignalIds.set(new Set<string>());
    this.timelineFocusApplied = false;
    this.valueCategoryId.set('');
    this.impactScore.set('');
    this.confidence.set('');
    this.reviewBaselineDate.set('');
    this.selectedMarker.set(null);
    this.selectedSavedViewId.set('');
    this.savedViewName.set('');
    this.cancelDraftInitiative();
    this.refreshTimelineState();
  }

  fitRoadmap() {
    this.viewportStart.set(this.timelineHorizonStart());
    this.viewportEnd.set(this.timelineHorizonEnd());
    this.rangePreset.set('rolling');
    this.semanticZoom.set('roadmap');
    this.updateUrl();
  }

  zoomToQuarter() {
    const today = this.timeline()?.storyWindow?.today ?? dateOnly();
    const center = dateToUtcMs(today);
    const quarterMs = 91 * 24 * 60 * 60 * 1000;
    this.applyViewportFromCenter(center, quarterMs);
    this.semanticZoom.set('quarter');
    this.rangePreset.set('custom');
    this.updateUrl();
  }

  zoomToMonth() {
    const today = this.timeline()?.storyWindow?.today ?? dateOnly();
    const center = dateToUtcMs(today);
    const monthMs = 30 * 24 * 60 * 60 * 1000;
    this.applyViewportFromCenter(center, monthMs);
    this.semanticZoom.set('month');
    this.rangePreset.set('custom');
    this.updateUrl();
  }

  toggleHeader() {
    this.headerCollapsed.set(!this.headerCollapsed());
  }

  toggleSummary() {
    this.summaryCollapsed.set(!this.summaryCollapsed());
  }

  toggleEditMode() {
    if (!this.canEditTimeline()) {
      return;
    }
    if (this.editMode() && this.hasPendingEdits()) {
      if (!window.confirm('Discard pending timeline edits and exit edit mode?')) {
        return;
      }
      this.cancelTimelineEditSession();
      return;
    }
    this.editMode.set(!this.editMode());
    this.editValidationSummary.set(null);
    this.editNotice.set('');
  }

  cancelTimelineEditSession() {
    this.editSession.set(emptyTimelineEditSession());
    this.draftInitiative.set(null);
    this.createTarget.set(null);
    this.editTarget.set(null);
    this.initiativeDragPreview.set(new Map());
    this.markerDragPreview.set(new Map());
    this.dragFeedback.set(null);
    this.editValidationSummary.set(null);
    this.editMode.set(false);
  }

  saveTimelineEditSession() {
    const session = this.editSession();
    const issues = validateTimelineEditDraft(session);
    const errors = issues.filter((issue) => issue.severity === 'error');
    if (errors.length) {
      this.editValidationSummary.set(
        errors
          .slice(0, 3)
          .map((issue) => issue.message)
          .join(' '),
      );
      return;
    }
    if (!this.hasPendingEdits()) {
      return;
    }
    this.isSaving.set(true);
    this.editValidationSummary.set(null);

    const initiativeUpdates = Object.entries(session.updatedInitiativeDates).map(([id, dates]) =>
      this.api.updateInitiative(id, dates),
    );
    const valueUpdates = Object.entries(session.updatedValueItemDates).map(([id, startDate]) =>
      this.api.updateValueItem(id, { startDate }),
    );
    const initiativeCreates = session.createdInitiatives.map((draft) =>
      this.api.createInitiative(
        toCreateInitiativeRequest(draft, {
          programs: this.programs(),
          initiatives: this.initiatives(),
          businessAreas: this.businessAreas(),
        }),
      ),
    );
    const createInitiatives$ = initiativeCreates.length ? forkJoin(initiativeCreates) : of([]);

    createInitiatives$
      .pipe(
        switchMap((createdInitiatives) => {
          const idMap = new Map(
            createdInitiatives.map((initiative, index) => [
              session.createdInitiatives[index]?.id,
              initiative.id,
            ]),
          );
          const valueCreates = session.createdValueItems.map((draft) =>
            this.api.createValueItem(
              toCreateValueItemRequest({
                ...draft,
                initiativeId: idMap.get(draft.initiativeId) ?? draft.initiativeId,
              }),
            ),
          );
          const operations = [...valueCreates, ...initiativeUpdates, ...valueUpdates];
          return operations.length ? forkJoin(operations) : of([]);
        }),
      )
      .subscribe({
        next: () => {
          this.editSession.set(emptyTimelineEditSession());
          this.createTarget.set(null);
          this.editMode.set(false);
          this.isSaving.set(false);
          this.showCopyNotice('Timeline changes saved');
          this.refreshRoadmapDataAfterEdit();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.editValidationSummary.set(err.message || 'Timeline changes could not be saved.');
        },
      });
  }

  loadTimeline() {
    const requestParams = this.timelineQueryParamsForLoad();
    this.loadedHorizonStart.set(requestParams.startDate ?? this.timelineHorizonStart());
    this.loadedHorizonEnd.set(requestParams.endDate ?? this.timelineHorizonEnd());
    this.api.timeline(requestParams).subscribe((timeline) => {
      this.timeline.set(timeline);
      if (this.applyTimelineFocus(timeline)) {
        return;
      }
      const selected = this.selectedMarker();
      if (selected && !this.visibleMarkers().some((marker) => marker.id === selected.id)) {
        this.selectedMarker.set(null);
      }
    });
  }

  toggleProgram(programId: string) {
    const next = new Set(this.collapsedPrograms());
    if (next.has(programId)) {
      next.delete(programId);
    } else {
      next.add(programId);
    }
    this.collapsedPrograms.set(next);
  }

  onTimelinePointerDown(event: PointerEvent, viewport: HTMLElement) {
    if (event.button !== 0 || this.shouldIgnoreTimelinePan(event.target)) {
      return;
    }

    if (!this.startTimelinePan(viewport, event.pointerId, event.clientX, event.clientY)) {
      return;
    }

    event.preventDefault();
    this.clearDrilldown();
    try {
      viewport.setPointerCapture?.(event.pointerId);
    } catch {
      // Synthetic pointer events used by regression tests may not create a capturable pointer.
    }
  }

  onTimelinePointerMove(event: PointerEvent) {
    const state = this.timelinePanState;
    if (!state || event.pointerId !== state.pointerId) {
      return;
    }

    this.updateTimelinePan(event.clientX, event.clientY, event);
  }

  onTimelinePointerEnd(event: PointerEvent) {
    const state = this.timelinePanState;
    if (!state || event.pointerId !== state.pointerId) {
      return;
    }

    try {
      if (state.viewport.hasPointerCapture?.(event.pointerId)) {
        state.viewport.releasePointerCapture(event.pointerId);
      }
    } catch {
      // The pointer may already be released by the browser.
    }
    this.finishTimelinePan();
  }

  onTimelineMouseDown(event: MouseEvent, viewport: HTMLElement) {
    if (this.timelinePanState && !this.timelinePanState.hasMoved) {
      this.timelinePanState.pointerId = -1;
      event.preventDefault();
      this.attachTimelineMousePanListeners();
      return;
    }

    if (
      this.timelinePanState ||
      event.button !== 0 ||
      this.shouldIgnoreTimelinePan(event.target) ||
      !this.startTimelinePan(viewport, -1, event.clientX, event.clientY)
    ) {
      return;
    }

    event.preventDefault();
    this.clearDrilldown();
    this.attachTimelineMousePanListeners();
  }

  onTimelineKeydown(event: KeyboardEvent, viewport: HTMLElement) {
    const verticalAmount = event.shiftKey ? 220 : 96;
    const duration = this.viewportDurationMs();
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.shiftViewportByMs(-duration * 0.12);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.shiftViewportByMs(duration * 0.12);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      viewport.scrollBy({ top: -verticalAmount, behavior: 'smooth' });
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      viewport.scrollBy({ top: verticalAmount, behavior: 'smooth' });
      return;
    }
    if (event.key === 'PageUp') {
      event.preventDefault();
      viewport.scrollBy({ top: -viewport.clientHeight * 0.82, behavior: 'smooth' });
      return;
    }
    if (event.key === 'PageDown') {
      event.preventDefault();
      viewport.scrollBy({ top: viewport.clientHeight * 0.82, behavior: 'smooth' });
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      if (event.ctrlKey) {
        viewport.scrollTop = 0;
      } else {
        this.alignViewportToHorizonEdge('start');
      }
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      if (event.ctrlKey) {
        viewport.scrollTop = viewport.scrollHeight;
      } else {
        this.alignViewportToHorizonEdge('end');
      }
    }
  }

  onTimelineWheel(event: WheelEvent, viewport: HTMLElement) {
    if (this.captureMode() || this.shouldIgnoreTimelinePan(event.target)) {
      return;
    }
    event.preventDefault();

    // Accumulate wheel delta then process in a single tick to prevent
    // rapid small events from creating visible intermediate states.
    this.wheelAccumulator += event.deltaY;
    if (this.wheelAccumulatorTimer) {
      return;
    }
    this.wheelAccumulatorTimer = window.setTimeout(() => {
      const delta = this.wheelAccumulator;
      this.wheelAccumulator = 0;
      this.wheelAccumulatorTimer = null;
      // Dampened factor: each 100px of delta maps to ~8% range change.
      // This prevents the jumpy feel of the old 16% per tick.
      const normalizedDelta = Math.max(-300, Math.min(300, delta));
      const factor = Math.pow(1.0008, normalizedDelta);
      this.zoomTimeline(viewport, event.clientX, factor);
    }, 16);
  }

  onTimelineTouchStart(event: TouchEvent) {
    if (event.touches.length !== 2) {
      this.timelinePinchState = null;
      return;
    }
    this.timelinePinchState = {
      distance: this.touchDistance(event),
      centerX: this.touchCenterX(event),
    };
  }

  onTimelineTouchMove(event: TouchEvent, viewport: HTMLElement) {
    const state = this.timelinePinchState;
    if (!state || event.touches.length !== 2) {
      return;
    }
    event.preventDefault();
    const nextDistance = this.touchDistance(event);
    if (nextDistance < 12) {
      return;
    }
    const factor = Math.max(0.75, Math.min(1.28, state.distance / nextDistance));
    const centerX = this.touchCenterX(event);
    this.zoomTimeline(viewport, centerX, factor);
    this.timelinePinchState = { distance: nextDistance, centerX };
  }

  onTimelineTouchEnd() {
    this.timelinePinchState = null;
  }

  toggleInitiativeExpansion(initiativeId: string) {
    const next = new Set(this.expandedInitiatives());
    if (next.has(initiativeId)) {
      next.delete(initiativeId);
    } else {
      next.add(initiativeId);
    }
    this.expandedInitiatives.set(next);
  }

  isExpanded(initiativeId: string) {
    return this.expandedInitiatives().has(initiativeId);
  }

  initiativeRows(programId: string): TimelineRenderRow[] {
    return this.timelineRenderModel().rowsByProgramId.get(programId) ?? [];
  }

  startDraftInitiative(programId?: string) {
    if (!this.canEditTimeline()) {
      return;
    }
    this.editMode.set(true);
    const visiblePrograms = this.timeline()?.programs ?? [];
    const selectedIds = new Set(this.selectedProgramIds());
    const programById = this.timelineLookups().programById;
    const program =
      visiblePrograms.find((candidate) => candidate.id === programId) ??
      (programId ? programById.get(programId) : undefined) ??
      visiblePrograms.find((candidate) => selectedIds.has(candidate.id)) ??
      this.programs().find((candidate) => selectedIds.has(candidate.id)) ??
      visiblePrograms[0] ??
      this.filteredProgramOptions()[0] ??
      this.programs()[0];
    if (!program) {
      return;
    }
    const today = this.timeline()?.storyWindow?.today ?? dateOnly();
    const startDate = this.clampDate(today);
    const endDate = this.clampDate(addTimelineDays(startDate, 90));
    this.draftInitiative.set({
      id: this.nextDraftId('initiative'),
      title: 'New roadmap initiative',
      programId: program.id,
      parentInitiativeId: '',
      businessAreaId: program.businessAreaId,
      beneficiarySummary: program.name,
      startDate: startDate <= endDate ? startDate : this.startDate(),
      endDate: endDate >= startDate ? endDate : this.endDate(),
    });
    const next = new Set(this.collapsedPrograms());
    next.delete(program.id);
    this.collapsedPrograms.set(next);
    this.drilldown.set(null);
  }

  openCreateInitiative(
    program: TimelineResponse['programs'][number] | ProgramRollup,
    event: MouseEvent,
    clickedDate?: string,
    parentInitiative?: TimelineResponse['programs'][number]['initiatives'][number],
  ) {
    if (!this.editMode()) {
      this.editMode.set(true);
    }
    const startDate = this.clampDate(
      snapDateToTimelineGranularity(
        clickedDate ?? this.timeline()?.storyWindow?.today ?? dateOnly(),
        this.editSnapGranularity(),
      ),
    );
    const endDate = this.clampDate(addTimelineDays(startDate, 30));
    const anchor = this.popoverAnchor(event);
    this.createTarget.set({
      type: 'initiative',
      program,
      parentInitiative,
      anchorTop: anchor.top,
      anchorLeft: anchor.left,
      anchorPlacement: anchor.placement,
      form: {
        id: this.nextDraftId('initiative'),
        title: 'New roadmap initiative',
        programId: program.id,
        parentInitiativeId: parentInitiative?.id ?? '',
        businessAreaId: program.businessAreaId,
        beneficiarySummary: parentInitiative?.beneficiarySummary || program.name,
        startDate,
        endDate: endDate >= startDate ? endDate : startDate,
      },
    });
  }

  openCreateValueItem(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
    event: MouseEvent,
    clickedDate?: string,
  ) {
    if (!this.editMode()) {
      this.editMode.set(true);
    }
    const category = this.categories()[0];
    const date = snapDateToTimelineGranularity(
      clickedDate ?? this.timeline()?.storyWindow?.today ?? dateOnly(),
      this.editSnapGranularity(),
    );
    const anchor = this.popoverAnchor(event);
    this.createTarget.set({
      type: 'marker',
      initiative,
      program,
      anchorTop: anchor.top,
      anchorLeft: anchor.left,
      anchorPlacement: anchor.placement,
      form: {
        id: this.nextDraftId('value'),
        initiativeId: initiative.id,
        title: 'New value moment',
        outcomeStatement: initiative.beneficiarySummary || 'Business value outcome to be captured.',
        valueCategoryId: category?.id ?? '',
        valueSubTypeId: '',
        impactScore: 6,
        startDate: this.clampDate(date),
      },
    });
  }

  openCreateValueItemForProgram(
    program: TimelineResponse['programs'][number],
    event: MouseEvent,
    clickedDate?: string,
  ) {
    if (!this.editMode()) {
      this.editMode.set(true);
    }
    const firstInitiative = program.initiatives[0];
    const category = this.categories()[0];
    const date = snapDateToTimelineGranularity(
      clickedDate ?? this.timeline()?.storyWindow?.today ?? dateOnly(),
      this.editSnapGranularity(),
    );
    const anchor = this.popoverAnchor(event);
    this.createTarget.set({
      type: 'marker',
      initiative: firstInitiative,
      program,
      anchorTop: anchor.top,
      anchorLeft: anchor.left,
      anchorPlacement: anchor.placement,
      form: {
        id: this.nextDraftId('value'),
        initiativeId: firstInitiative?.id ?? '',
        title: 'New value moment',
        outcomeStatement:
          firstInitiative?.beneficiarySummary || 'Business value outcome to be captured.',
        valueCategoryId: category?.id ?? '',
        valueSubTypeId: '',
        impactScore: 6,
        startDate: this.clampDate(date),
      },
    });
  }

  onTimelineTrackClick(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
    event: MouseEvent,
  ) {
    if (
      !this.editMode() ||
      event.detail > 1 ||
      (event.target as HTMLElement).closest('.value-marker, .initiative-bar')
    ) {
      return;
    }
    const date = this.dateFromTrackEvent(event);
    this.openCreateValueItem(initiative, program, event, date);
  }

  dateFromTrackClick(event: MouseEvent) {
    return this.dateFromTrackEvent(event);
  }

  cancelDraftInitiative() {
    this.draftInitiative.set(null);
    this.finishDraftDrag();
  }

  updateDraft(patch: Partial<DraftInitiative>) {
    const current = this.draftInitiative();
    if (!current) {
      return;
    }
    this.draftInitiative.set({ ...current, ...patch });
  }

  updateDraftProgram(programId: string) {
    const program = this.timelineLookups().programById.get(programId);
    if (!program) {
      return;
    }
    this.updateDraft({
      programId,
      parentInitiativeId: '',
      businessAreaId: program.businessAreaId,
      beneficiarySummary: program.name,
    });
    const next = new Set(this.collapsedPrograms());
    next.delete(program.id);
    this.collapsedPrograms.set(next);
  }

  draftForProgram(programId: string) {
    const draft = this.draftInitiative();
    return draft?.programId === programId ? draft : null;
  }

  initiativesForProgram(programId: string) {
    return this.timelineLookups().initiativesByProgram.get(programId) ?? [];
  }

  saveDraftInitiative() {
    const draft = this.draftInitiative();
    if (!draft) {
      return;
    }
    this.stageInitiativeDraft(draft);
    this.draftInitiative.set(null);
  }

  startDraftDrag(event: PointerEvent, mode: DraftDragMode, element: HTMLElement) {
    const draft = this.draftInitiative();
    const track = element.closest('.timeline-track') as HTMLElement | null;
    if (!draft || !track) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.finishTimelinePan();
    this.applyDragSelectionGuard();
    this.draftDragState = {
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      originalStartDate: draft.startDate,
      originalEndDate: draft.endDate,
      track,
    };
    this.isDraftDragging.set(true);
    window.addEventListener('pointermove', this.handleDraftPointerMove, { passive: false });
    window.addEventListener('pointerup', this.handleDraftPointerUp, { once: true });
    window.addEventListener('pointercancel', this.handleDraftPointerUp, { once: true });
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // Browser-generated pointer events are capturable, test-dispatched events may not be.
    }
  }

  startPersistedInitiativeDrag(
    event: PointerEvent,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    mode: DraftDragMode = 'move',
  ) {
    if (!this.editMode()) {
      return;
    }
    const track = (event.currentTarget as HTMLElement | null)?.closest(
      '.timeline-track',
    ) as HTMLElement | null;
    if (!track) {
      return;
    }
    event.stopPropagation();
    this.finishTimelinePan();
    this.applyDragSelectionGuard();
    this.persistedDragState = {
      kind: 'initiative',
      pointerId: event.pointerId,
      track,
      startX: event.clientX,
      hasMoved: false,
      initiativeId: initiative.id,
      originalStartDate: this.initiativeStartDate(initiative),
      originalEndDate: this.initiativeEndDate(initiative),
      mode,
    };
    window.addEventListener('pointermove', this.handlePersistedPointerMove, { passive: false });
    window.addEventListener('pointerup', this.handlePersistedPointerUp, { once: true });
    window.addEventListener('pointercancel', this.handlePersistedPointerUp, { once: true });
    try {
      (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    } catch {
      // Test-dispatched events may not be capturable.
    }
  }

  startPersistedMarkerDrag(
    event: PointerEvent,
    marker: TimelineMarker,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
  ) {
    if (!this.editMode()) {
      return;
    }
    const track = (event.currentTarget as HTMLElement | null)?.closest(
      '.timeline-track',
    ) as HTMLElement | null;
    if (!track) {
      return;
    }
    event.stopPropagation();
    this.finishTimelinePan();
    this.applyDragSelectionGuard();
    this.persistedDragState = {
      kind: 'marker',
      pointerId: event.pointerId,
      track,
      startX: event.clientX,
      hasMoved: false,
      markerId: marker.id,
      initiativeId: initiative.id,
      originalStartDate: this.markerStartDate(marker),
    };
    window.addEventListener('pointermove', this.handlePersistedPointerMove, { passive: false });
    window.addEventListener('pointerup', this.handlePersistedPointerUp, { once: true });
    window.addEventListener('pointercancel', this.handlePersistedPointerUp, { once: true });
    try {
      (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    } catch {
      // Test-dispatched events may not be capturable.
    }
  }

  openDrawer(initiativeId?: string) {
    if (this.captureMode()) {
      return;
    }
    this.drawerValueItem.set(null);
    this.drawerInitiativeId.set(initiativeId ?? this.initiatives()[0]?.id ?? null);
    this.drawerDate.set(this.timeline()?.storyWindow?.today ?? dateOnly());
    this.drawerOpen.set(true);
  }

  openDrawerFromTrack(initiativeId: string, event: MouseEvent) {
    if (this.editMode() || this.isPresentation() || this.captureMode()) {
      return;
    }
    const element = event.currentTarget as HTMLElement;
    const rect = element.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const start = Date.parse(`${this.startDate()}T00:00:00Z`);
    const end = Date.parse(`${this.endDate()}T00:00:00Z`);
    const date = new Date(start + percent * (end - start));
    this.drawerValueItem.set(null);
    this.drawerInitiativeId.set(initiativeId);
    this.drawerDate.set(dateOnly(date));
    this.drawerOpen.set(true);
  }

  openInitiativeEdit(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
    event?: Event,
  ) {
    if (this.captureMode() || this.isPresentation()) {
      return;
    }
    event?.preventDefault();
    event?.stopPropagation();
    this.drilldown.set(null);
    this.editTarget.set({
      type: 'initiative',
      initiative,
      program,
      form: {
        title: initiative.title,
        shortTitle: initiative.shortTitle,
        status: initiative.status,
        startDate: initiative.startDate,
        endDate: initiative.endDate,
        beneficiarySummary: initiative.beneficiarySummary,
      },
    });
  }

  openMarkerEdit(
    marker: TimelineMarker,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
    event?: Event,
  ) {
    if (this.captureMode() || this.isPresentation()) {
      return;
    }
    event?.preventDefault();
    event?.stopPropagation();
    this.selectedMarker.set(marker);
    this.drilldown.set(null);

    const existing = this.valueItemByMarkerId(marker.id);
    if (!this.editMode()) {
      this.drawerValueItem.set(existing ?? null);
      this.drawerInitiativeId.set(existing?.initiativeId ?? initiative.id);
      this.drawerDate.set(existing?.startDate ?? marker.startDate);
      this.drawerOpen.set(true);
      return;
    }
    this.editTarget.set({
      type: 'marker',
      marker,
      initiative,
      program,
      form: {
        title: marker.title,
        outcomeStatement: marker.outcomeStatement,
        technicalInputSummary: existing?.technicalInputSummary ?? '',
        evidenceSummary: existing?.evidenceSummary ?? '',
        startDate: marker.startDate,
        impactScore: marker.impactScore,
        valueCategoryId: marker.valueCategoryId,
        valueSubTypeId: existing?.valueSubTypeId ?? '',
      },
    });
  }

  closeEditMode() {
    this.editTarget.set(null);
    this.isSaving.set(false);
    this.saveError.set(null);
  }

  updateInitiativeEdit(patch: Partial<InitiativeEditForm>) {
    const target = this.editTarget();
    if (!target || target.type !== 'initiative') {
      return;
    }
    this.editTarget.set({ ...target, form: { ...target.form, ...patch } });
  }

  updateMarkerEdit(patch: Partial<MarkerEditForm>) {
    const target = this.editTarget();
    if (!target || target.type !== 'marker') {
      return;
    }
    this.editTarget.set({ ...target, form: { ...target.form, ...patch } });
  }

  updateMarkerCategory(valueCategoryId: string) {
    this.updateMarkerEdit({ valueCategoryId, valueSubTypeId: '' });
  }

  updateCreateInitiative(patch: Partial<DraftInitiative>) {
    const target = this.createTarget();
    if (!target || target.type !== 'initiative') {
      return;
    }
    this.createTarget.set({ ...target, form: { ...target.form, ...patch } });
  }

  updateCreateValueItem(patch: Partial<DraftValueItem>) {
    const target = this.createTarget();
    if (!target || target.type !== 'marker') {
      return;
    }
    this.createTarget.set({ ...target, form: { ...target.form, ...patch } });
  }

  updateCreateValueCategory(valueCategoryId: string) {
    this.updateCreateValueItem({ valueCategoryId, valueSubTypeId: '' });
  }

  updateCreateValueInitiative(initiativeId: string) {
    const target = this.createTarget();
    if (!target || target.type !== 'marker') {
      return;
    }
    const initiative = target.program.initiatives.find(
      (candidate) => candidate.id === initiativeId,
    );
    this.createTarget.set({
      ...target,
      initiative,
      form: {
        ...target.form,
        initiativeId,
        outcomeStatement:
          target.form.outcomeStatement.trim() ||
          initiative?.beneficiarySummary ||
          'Business value outcome to be captured.',
      },
    });
  }

  stageCreatedInitiative() {
    const target = this.createTarget();
    if (!target || target.type !== 'initiative') {
      return;
    }
    this.stageInitiativeDraft(target.form);
    this.createTarget.set(null);
  }

  stageCreatedValueItem() {
    const target = this.createTarget();
    if (!target || target.type !== 'marker') {
      return;
    }
    if (!target.form.initiativeId) {
      this.editValidationSummary.set('Choose an initiative before adding the proof point.');
      return;
    }
    const session = this.editSession();
    this.editSession.set({
      ...session,
      createdValueItems: [...session.createdValueItems, target.form],
    });
    this.createTarget.set(null);
    this.editValidationSummary.set(null);
  }

  saveTimelineEdit() {
    const target = this.editTarget();
    if (!target) {
      return;
    }

    this.isSaving.set(true);
    this.saveError.set(null);

    if (target.type === 'initiative') {
      const startDate =
        target.form.startDate && target.form.endDate && target.form.startDate > target.form.endDate
          ? target.form.endDate
          : target.form.startDate;
      const endDate =
        target.form.startDate && target.form.endDate && target.form.startDate > target.form.endDate
          ? target.form.startDate
          : target.form.endDate;
      if (this.editMode()) {
        const session = this.editSession();
        this.editSession.set({
          ...session,
          updatedInitiativeDates: {
            ...session.updatedInitiativeDates,
            [target.initiative.id]: { startDate, endDate },
          },
        });
        this.isSaving.set(false);
        this.closeEditMode();
        return;
      }
      this.api
        .updateInitiative(target.initiative.id, {
          title: target.form.title.trim() || target.initiative.title,
          shortTitle:
            target.form.shortTitle.trim() ||
            target.form.title.trim() ||
            target.initiative.shortTitle,
          status: target.form.status,
          startDate,
          endDate,
          beneficiarySummary: target.form.beneficiarySummary,
        })
        .subscribe({
          next: () => this.refreshRoadmapDataAfterEdit(),
          error: (err) => {
            this.isSaving.set(false);
            this.saveError.set(err.message || 'Failed to update initiative.');
          },
        });
      return;
    }

    const existing = this.valueItemByMarkerId(target.marker.id);
    if (this.editMode()) {
      const session = this.editSession();
      this.editSession.set({
        ...session,
        updatedValueItemDates: {
          ...session.updatedValueItemDates,
          [target.marker.id]: target.form.startDate,
        },
      });
      this.isSaving.set(false);
      this.closeEditMode();
      return;
    }
    this.api
      .updateValueItem(target.marker.id, {
        title: target.form.title.trim() || target.marker.title,
        outcomeStatement: target.form.outcomeStatement.trim() || target.marker.outcomeStatement,
        technicalInputSummary: target.form.technicalInputSummary?.trim() || undefined,
        evidenceSummary: target.form.evidenceSummary?.trim() || undefined,
        startDate: target.form.startDate,
        impactScore: target.form.impactScore,
        valueCategoryId: target.form.valueCategoryId,
        valueSubTypeId: target.form.valueSubTypeId || null,
        quantificationType: existing?.quantificationType ?? 'qualitative',
        isPointInTime: true,
      })
      .subscribe({
        next: () => this.refreshRoadmapDataAfterEdit(),
        error: (err) => {
          this.isSaving.set(false);
          this.saveError.set(err.message || 'Failed to save proof point changes.');
        },
      });
  }

  handleValueSaved() {
    this.drawerOpen.set(false);
    this.drawerValueItem.set(null);
    this.refreshValueDrawerData();
  }

  handleValueSavedAndContinue() {
    this.drawerValueItem.set(null);
    this.refreshValueDrawerData();
  }

  private refreshValueDrawerData() {
    forkJoin({
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      valueItems: this.api.valueItems(),
      timeline: this.api.timeline(this.timelineParams()),
    }).subscribe((result) => {
      this.programs.set(result.programs);
      this.initiatives.set(result.initiatives);
      this.valueItems.set(result.valueItems);
      this.timeline.set(result.timeline);
    });
  }

  drawerOutcomeContext(): Partial<OutcomeContributionSuggestionInput> {
    const valueItem = this.drawerValueItem();
    const initiativeId = valueItem?.initiativeId ?? this.drawerInitiativeId();
    const lookups = this.timelineLookups();
    const initiative = initiativeId ? lookups.initiativeById.get(initiativeId) : undefined;
    const program = initiative ? lookups.programById.get(initiative.programId) : undefined;
    const businessArea = program ? lookups.areaById.get(program.businessAreaId) : undefined;
    const parentOutcomeNames = (valueItem?.contributionClaims ?? [])
      .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
      .filter((name): name is string => Boolean(name));
    return {
      programName: program?.name,
      programObjective: program?.objective ?? program?.description,
      programBusinessAreaName: businessArea?.name,
      initiativeTitle: initiative?.title,
      initiativeDescription: initiative?.description,
      parentOutcomeNames,
    };
  }

  drawerContextLabel() {
    return this.drawerValueItem() ? 'Timeline proof point edit' : 'Timeline capture';
  }

  drawerContextHelperText() {
    const valueItem = this.drawerValueItem();
    const initiativeId = valueItem?.initiativeId ?? this.drawerInitiativeId();
    const initiative = initiativeId
      ? this.timelineLookups().initiativeById.get(initiativeId)
      : undefined;
    const date = valueItem?.startDate ?? this.drawerDate();
    const scope = initiative?.shortTitle || initiative?.title || 'the selected initiative';
    return `Opened from Timeline. Initiative and ${date ? 'value date' : 'timing'} are prefilled for ${scope}.`;
  }

  private refreshRoadmapDataAfterEdit() {
    forkJoin({
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      valueItems: this.api.valueItems(),
      timeline: this.api.timeline(this.timelineParams()),
    }).subscribe({
      next: (result) => {
        this.programs.set(result.programs);
        this.initiatives.set(result.initiatives);
        this.valueItems.set(result.valueItems);
        this.timeline.set(result.timeline);
        const active = this.editTarget();
        this.editTarget.set(null);
        this.isSaving.set(false);
        this.saveError.set(null);
        if (active?.type === 'marker') {
          let updatedMarker: TimelineMarker | undefined;
          for (const program of result.timeline.programs) {
            for (const initiative of program.initiatives) {
              updatedMarker = initiative.valueMarkers.find(
                (marker) => marker.id === active.marker.id,
              );
              if (updatedMarker) {
                break;
              }
            }
            if (updatedMarker) {
              break;
            }
          }
          this.selectedMarker.set(updatedMarker ?? null);
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(err.message || 'Roadmap value refresh failed');
      },
    });
  }

  subTypesForCategory(valueCategoryId: string) {
    return this.subTypes().filter((subType) => subType.valueCategoryId === valueCategoryId);
  }

  saveCadenceView(surfaceType: SavedViewSurfaceType) {
    const name = this.savedViewName().trim() || `${this.programScopeLabel()} value review`;
    this.api
      .createSavedView({ name, surfaceType, state: this.timelineParams() })
      .subscribe((view) => {
        this.savedViews.set([view, ...this.savedViews()]);
        this.selectedSavedViewId.set(view.id);
        this.savedViewName.set(view.name);
      });
  }

  updateCadenceView() {
    const id = this.selectedSavedViewId();
    if (!id) {
      return;
    }
    const current = this.activeSavedView();
    this.api
      .updateSavedView(id, {
        name: this.savedViewName().trim() || current?.name,
        surfaceType: current?.surfaceType ?? 'timeline',
        state: this.timelineParams(),
      })
      .subscribe((view) => {
        this.savedViews.set(
          this.savedViews().map((candidate) => (candidate.id === view.id ? view : candidate)),
        );
        this.savedViewName.set(view.name);
      });
  }

  deleteCadenceView() {
    const id = this.selectedSavedViewId();
    if (!id) {
      return;
    }
    this.api.deleteSavedView(id).subscribe(() => {
      this.savedViews.set(this.savedViews().filter((view) => view.id !== id));
      this.selectedSavedViewId.set('');
      this.savedViewName.set('');
    });
  }

  applySavedView(id: string) {
    this.selectedSavedViewId.set(id);
    const view = this.savedViews().find((candidate) => candidate.id === id);
    if (!view) {
      return;
    }
    this.savedViewName.set(view.name);
    this.applyFilters(view.state);
    this.refreshTimelineState();
  }

  protected savedViewParams(view: SavedCadenceView) {
    return serializeValueStoryViewState({
      ...view.state,
      reviewBaselineDate: view.updatedAt?.slice(0, 10),
    });
  }

  printCurrentView() {
    window.print();
  }

  copyLink(path: string, filters: ValueStoryFilters, message = 'Link copied') {
    copyShareableUrl(path, filters)
      .then(() => this.showCopyNotice(message))
      .catch(() => this.showCopyNotice('Could not copy link'));
  }

  showInitiativeDrilldown(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    if (!this.drilldown()?.pinned) {
      this.drilldown.set({ type: 'initiative', pinned: false, initiative, program });
    }
  }

  pinInitiativeDrilldown(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    this.drilldown.set({ type: 'initiative', pinned: true, initiative, program });
  }

  showMarkerDrilldown(
    marker: TimelineMarker,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    if (!this.drilldown()?.pinned) {
      this.selectedMarker.set(marker);
      this.drilldown.set({ type: 'marker', pinned: false, marker, initiative, program });
    }
  }

  pinMarkerDrilldown(
    marker: TimelineMarker,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    this.selectedMarker.set(marker);
    this.drilldown.set({ type: 'marker', pinned: true, marker, initiative, program });
  }

  showClusterDrilldown(
    cluster: TimelineDensityClusterNode,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    if (!this.drilldown()?.pinned) {
      this.selectedMarker.set(cluster.representative);
      this.drilldown.set({ type: 'cluster', pinned: false, cluster, initiative, program });
    }
  }

  pinClusterDrilldown(
    cluster: TimelineDensityClusterNode,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    this.selectedMarker.set(cluster.representative);
    this.drilldown.set({ type: 'cluster', pinned: true, cluster, initiative, program });
  }

  keepDrilldown() {
    const detail = this.drilldown();
    if (detail) {
      this.drilldown.set({ ...detail, pinned: true });
    }
  }

  clearDrilldown() {
    if (!this.drilldown()?.pinned) {
      this.drilldown.set(null);
    }
  }

  highImpactForInitiative(initiative: TimelineResponse['programs'][number]['initiatives'][number]) {
    return this.timelineRenderModel().rowById.get(initiative.id)?.highImpactCount ?? 0;
  }

  protected toMobileChronologyStage(
    key: MobileChronologyStageKey,
    label: string,
    markers: TimelineMarker[],
    options: { emptySummary: string; emptyCue: string; fallbackTone: TimelinePostureTone },
  ): MobileChronologyStage {
    const marker = this.prioritizedChronologyMarker(markers);
    const decision = marker
      ? this.timelineRenderModel().markerDecisionById.get(marker.id)
      : undefined;
    return {
      key,
      label,
      count: markers.length,
      summary: marker?.title ?? options.emptySummary,
      cue: decision ? `${decision.action}: ${decision.evidencePosture.label}` : options.emptyCue,
      dateLabel: marker
        ? this.formatShortDate(marker.startDate)
        : this.mobileStageDateFallback(key),
      tone: this.mobileStageTone(markers, decision, options.fallbackTone),
      marker,
    };
  }

  private prioritizedChronologyMarker(markers: TimelineMarker[]) {
    const decisionById = this.timelineRenderModel().markerDecisionById;
    return [...markers].sort((a, b) => {
      const aDecision = decisionById.get(a.id);
      const bDecision = decisionById.get(b.id);
      return (
        this.mobileDecisionPriority(bDecision) - this.mobileDecisionPriority(aDecision) ||
        b.impactScore - a.impactScore ||
        a.startDate.localeCompare(b.startDate)
      );
    })[0];
  }

  private mobileStageTone(
    markers: TimelineMarker[],
    decision: TimelineMarkerDecision | undefined,
    fallbackTone: TimelinePostureTone,
  ): TimelinePostureTone {
    if (!markers.length) {
      return 'neutral';
    }
    if (
      decision?.evidencePosture.tone === 'critical' ||
      decision?.financePosture.tone === 'critical'
    ) {
      return 'critical';
    }
    if (
      decision?.evidencePosture.tone === 'warning' ||
      decision?.financePosture.tone === 'warning'
    ) {
      return 'warning';
    }
    return fallbackTone;
  }

  private mobileStageDateFallback(key: MobileChronologyStageKey) {
    const range = this.timeline()?.storyWindow;
    if (key === 'recent' && range) {
      return `${this.formatShortDate(range.recentStartDate)} - ${this.formatShortDate(range.recentEndDate)}`;
    }
    if (key === 'next' && range) {
      return `${this.formatShortDate(range.upcomingStartDate)} - ${this.formatShortDate(range.upcomingEndDate)}`;
    }
    if (key === 'current') {
      return `Around ${this.formatShortDate(this.timelineToday())}`;
    }
    return 'Beyond next forecast';
  }

  protected isRiskChronologyDecision(decision: TimelineMarkerDecision) {
    return (
      decision.evidencePosture.tone === 'critical' ||
      decision.evidencePosture.tone === 'warning' ||
      decision.financePosture.tone === 'critical' ||
      decision.financePosture.tone === 'warning' ||
      ['Escalate', 'Unblock', 'De-scope', 'Refresh evidence', 'Validate'].includes(decision.action)
    );
  }

  private mobileDecisionPriority(decision?: TimelineMarkerDecision) {
    if (!decision) {
      return 0;
    }
    const tonePriority: Record<TimelinePostureTone, number> = {
      critical: 5,
      warning: 4,
      positive: 2,
      neutral: 1,
    };
    const actionBoost = this.isRiskChronologyDecision(decision) ? 2 : 0;
    return (
      Math.max(
        tonePriority[decision.evidencePosture.tone],
        tonePriority[decision.financePosture.tone],
      ) + actionBoost
    );
  }

  protected toMobileChronologySignal(
    key: string,
    label: string,
    contexts: TimelineMarkerDecisionContext[],
  ): MobileChronologySignal {
    const top = [...contexts].sort(
      (a, b) =>
        this.mobileDecisionPriority(b.decision) - this.mobileDecisionPriority(a.decision) ||
        b.context.marker.impactScore - a.context.marker.impactScore ||
        a.context.marker.startDate.localeCompare(b.context.marker.startDate),
    )[0];
    const tone = top?.decision.evidencePosture.tone === 'critical' ? 'critical' : 'warning';
    const count = contexts.length;
    return {
      key,
      label: `${count} ${label}`,
      detail: top
        ? `${top.context.marker.title} | ${this.formatShortDate(top.context.marker.startDate)}`
        : 'No chronology signal',
      tone,
    };
  }

  private formatShortDate(value: string) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  protected formatMonthYear(value: string) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  markerDecision(
    marker: TimelineMarker,
    initiative?: TimelineResponse['programs'][number]['initiatives'][number],
    program?: TimelineResponse['programs'][number],
  ) {
    const cached = this.timelineRenderModel().markerDecisionById.get(marker.id);
    if (cached) {
      return cached;
    }
    return deriveMarkerDecision({ marker, initiative, program }, this.timelineToday());
  }

  clusterSummary(cluster: TimelineDensityClusterNode) {
    return (
      this.timelineRenderModel().clusterSummaryById.get(cluster.id) ?? {
        text: `${cluster.markers.length} value moments: ${cluster.summaryLabel}`,
        caution: '',
        hasRisk: false,
      }
    );
  }

  protected timelineClusterTimingLabel(cluster: TimelineDensityClusterNode) {
    if (cluster.recentCount && cluster.upcomingCount) {
      return 'recent + upcoming';
    }
    if (cluster.recentCount) {
      return 'recent value';
    }
    if (cluster.upcomingCount) {
      return 'upcoming value';
    }
    return 'value group';
  }

  protected timelineClusterValueLabel(cluster: TimelineDensityClusterNode) {
    return this.compactText(
      cluster.metricLabel || cluster.businessThemeLabel || cluster.summaryLabel,
      48,
    );
  }

  protected timelineClusterAriaLabel(cluster: TimelineDensityClusterNode, summaryText: string) {
    return [
      `${cluster.markers.length} grouped value moments`,
      this.timelineClusterTimingLabel(cluster),
      this.timelineClusterValueLabel(cluster),
      cluster.summaryLabel,
      cluster.dateRangeLabel ? `Dates ${cluster.dateRangeLabel}` : '',
      summaryText,
    ]
      .filter(Boolean)
      .join('. ');
  }

  initiativeDecisionCue(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    _program: TimelineResponse['programs'][number],
  ) {
    return (
      this.timelineRenderModel().rowById.get(initiative.id)?.decisionCue ?? {
        action: 'Confirm review',
        decisionNeeded: 'Decision needed: confirm review cadence before leadership readout.',
      }
    );
  }

  isHighNeedleMover(score: number) {
    return score >= NEEDLE_MOVER_HIGH_THRESHOLD;
  }

  topCategoriesForInitiative(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
  ) {
    return this.timelineRenderModel().rowById.get(initiative.id)?.topCategories ?? [];
  }

  statusLabel(value: string) {
    return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  densityLayout(initiative: TimelineResponse['programs'][number]['initiatives'][number]) {
    return this.timelineRenderModel().rowById.get(initiative.id)?.layout;
  }

  densityCue(layout: TimelineDensityLayout) {
    if (layout.hasClusters) {
      return `${layout.visibleEventCount} values grouped into ${layout.nodes.length} timeline marks`;
    }
    if (layout.hasSuppressedLabels) {
      return `${layout.visibleEventCount} values, strongest labels shown`;
    }
    return `${layout.visibleEventCount} values arranged across ${layout.lanes} lanes`;
  }

  isExpandable(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    layout: TimelineDensityLayout,
  ) {
    // Keep the expansion affordance stable while panning so the action does not
    // disappear when markers cross the viewport edge.
    if (this.isExpanded(initiative.id)) {
      return true;
    }
    return (
      initiative.valueMarkers.length > 5 ||
      layout.visibleEventCount > 5 ||
      layout.hasClusters ||
      layout.density !== 'low'
    );
  }

  rowHeight(row: TimelineRenderRow) {
    if (!row.visibleMarkers.length) {
      return row.childCount > 0 ? 92 : 78;
    }
    return Math.max(132, 132 + (row.layout.lanes - 1) * 94);
  }

  nodeTop(node: TimelineDensityNode) {
    return 46 + node.lane * 94;
  }

  private timelineToday() {
    return this.timeline()?.storyWindow?.today ?? dateOnly();
  }

  initiativeStartDate(initiative: TimelineResponse['programs'][number]['initiatives'][number]) {
    return (
      this.initiativeDragPreview().get(initiative.id)?.startDate ??
      this.editSession().updatedInitiativeDates[initiative.id]?.startDate ??
      initiative.startDate
    );
  }

  initiativeEndDate(initiative: TimelineResponse['programs'][number]['initiatives'][number]) {
    return (
      this.initiativeDragPreview().get(initiative.id)?.endDate ??
      this.editSession().updatedInitiativeDates[initiative.id]?.endDate ??
      initiative.endDate
    );
  }

  initiativeLeft(initiative: TimelineResponse['programs'][number]['initiatives'][number]) {
    const preview = this.initiativeDragPreview().get(initiative.id);
    if (preview) {
      return this.dateLeft(preview.startDate);
    }
    return (
      this.timelineRenderModel().rowById.get(initiative.id)?.initiativeLeft ??
      this.dateLeft(this.initiativeStartDate(initiative))
    );
  }

  initiativeWidth(initiative: TimelineResponse['programs'][number]['initiatives'][number]) {
    const preview = this.initiativeDragPreview().get(initiative.id);
    if (preview) {
      return this.dateWidth(preview.startDate, preview.endDate);
    }
    return (
      this.timelineRenderModel().rowById.get(initiative.id)?.initiativeWidth ??
      this.dateWidth(this.initiativeStartDate(initiative), this.initiativeEndDate(initiative))
    );
  }

  markerStartDate(marker: TimelineMarker) {
    return (
      this.markerDragPreview().get(marker.id) ??
      this.editSession().updatedValueItemDates[marker.id] ??
      marker.startDate
    );
  }

  markerLeft(marker: TimelineMarker, fallbackLeft: number) {
    const previewDate =
      this.markerDragPreview().get(marker.id) ??
      this.editSession().updatedValueItemDates[marker.id];
    const left = previewDate ? this.dateLeft(previewDate) : fallbackLeft;
    return Math.min(86, Math.max(14, left));
  }

  isInitiativeDragging(initiativeId: string) {
    return (
      this.persistedDragState?.kind === 'initiative' &&
      this.persistedDragState.initiativeId === initiativeId
    );
  }

  isMarkerDragging(markerId: string) {
    return (
      this.persistedDragState?.kind === 'marker' && this.persistedDragState.markerId === markerId
    );
  }

  hasInitiativeDateUpdate(initiativeId: string) {
    return Boolean(this.editSession().updatedInitiativeDates[initiativeId]);
  }

  hasValueItemDateUpdate(markerId: string) {
    return Boolean(this.editSession().updatedValueItemDates[markerId]);
  }

  isUnsavedInitiative(initiativeId: string) {
    return this.editSession().createdInitiatives.some((draft) => draft.id === initiativeId);
  }

  isUnsavedValueItem(markerId: string) {
    return this.editSession().createdValueItems.some((draft) => draft.id === markerId);
  }

  hasValidationErrorFor(entityId: string) {
    return validateTimelineEditDraft(this.editSession()).some(
      (issue) => issue.severity === 'error' && issue.entityId === entityId,
    );
  }

  clusterProofPoints(cluster: TimelineDensityClusterNode) {
    return (
      this.timelineRenderModel().clusterProofPointsById.get(cluster.id) ??
      timelineNodeMarkers(cluster)
    );
  }

  dateLeft(date: string) {
    return dateLeftPercent(date, this.startDate(), this.endDate());
  }

  dateWidth(startDate: string, endDate: string) {
    return dateWidthPercent(startDate, endDate, this.startDate(), this.endDate());
  }

  markerTop(index: number) {
    return this.isPresentation() ? 12 + (index % 3) * 28 : 18 + (index % 3) * 24;
  }

  protected programNameForMarker(marker: TimelineMarker) {
    return (
      this.timelineRenderModel().markerContextById.get(marker.id)?.program?.name ?? 'Roadmap value'
    );
  }

  protected markerHierarchyPath(
    marker: TimelineMarker,
    initiative?: TimelineResponse['programs'][number]['initiatives'][number],
    program?: TimelineResponse['programs'][number],
  ) {
    const context = this.timelineRenderModel().markerContextById.get(marker.id);
    return timelineMarkerHierarchyPath(marker, {
      initiative: initiative ?? context?.initiative,
      program: program ?? context?.program,
    });
  }

  protected markerKpiPathLabel(marker: TimelineMarker) {
    return timelineMarkerKpiPathLabel(marker);
  }

  protected markerSummaryCue(marker: TimelineMarker) {
    const context = this.timelineRenderModel().markerContextById.get(marker.id);
    return timelineMarkerSummaryCue(marker, {
      initiative: context?.initiative,
      program: context?.program,
    });
  }

  protected programLaneSummaryLabel(programId: string) {
    const summary = this.timelineRenderModel().programs.find(
      (item) => item.program.id === programId,
    )?.summary;
    if (!summary) {
      return briefingEmptyState('timelineRowNoValueMoments').title;
    }
    const nextValue = summary.nextValueDate
      ? `Next value ${this.formatShortDate(summary.nextValueDate)}`
      : briefingEmptyState('programNoUpcomingValue').title;
    return `${summary.initiativeCount} initiatives | ${summary.valueItemCount} value items | ${summary.readyToBrief} brief-ready / ${summary.needsEvidence} need attention | ${nextValue}`;
  }

  protected initiativeBarTitle(row: TimelineRenderRow) {
    const valueCopy = row.visibleMarkers.length
      ? `${row.visibleMarkers.length} Value Item${row.visibleMarkers.length === 1 ? '' : 's'} in view`
      : briefingEmptyStateDescription('timelineRowNoValueMoments');
    return `${row.briefing.initiative.name}: ${row.briefing.dateLabel}. ${valueCopy}. ${row.briefing.kpiMetricLabel}.`;
  }

  protected markerTimingSummary(marker: TimelineMarker) {
    const shownDate = this.formatShortDate(this.markerStartDate(marker));
    if (marker.timing === 'recent') {
      return `Actual / observed around ${shownDate}`;
    }
    if (marker.timing === 'upcoming') {
      return `Target ${shownDate}`;
    }
    return `Target / actual window ${shownDate}`;
  }

  protected markerTimingBadge(marker: TimelineMarker) {
    if (marker.timing === 'recent') {
      return 'Recent';
    }
    if (marker.timing === 'upcoming') {
      return 'Upcoming';
    }
    return this.formatShortDate(this.markerStartDate(marker));
  }

  protected markerMetricLabel(marker: TimelineMarker) {
    const kpi = marker.kpis[0];
    return kpi?.kpiName
      ? `KPI / Metric: ${kpi.kpiName}`
      : `Value score ${this.formatNeedleMoverScore(marker.impactScore)}`;
  }

  protected markerValueSummary(marker: TimelineMarker) {
    return this.compactText(marker.outcomeStatement || marker.valueCategoryName, 92);
  }

  protected timelineMarkerBusinessValue(row: TimelineRenderRow, marker: TimelineMarker) {
    const valueCopy =
      row.markerBriefingById.get(marker.id)?.businessValueStatement ||
      marker.outcomeStatement ||
      marker.valueCategoryName;
    return this.compactText(valueCopy, row.layout.density === 'low' ? 82 : 68);
  }

  protected timelineMarkerAriaLabel(
    marker: TimelineMarker,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
    decision: TimelineMarkerDecision,
  ) {
    return [
      marker.title,
      marker.outcomeStatement,
      `${initiative.title} in ${program.name}`,
      this.markerTimingSummary(marker),
      decision.evidencePosture.label,
      decision.decisionNeeded,
    ]
      .filter(Boolean)
      .join('. ');
  }

  private compactText(value: string, maxLength: number) {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) {
      return normalized;
    }
    return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}...`;
  }

  protected markerDetailParams(
    marker: TimelineMarker,
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    return {
      programIds: program.id,
      valueItemIds: marker.id,
      initiativeIds: initiative.id,
      focusSource: 'timeline',
    };
  }

  private refreshTimelineState() {
    this.updateUrl();
    this.loadTimeline();
  }

  private refreshTimelineStateDebounced() {
    if (this.viewportUrlTimer) {
      window.clearTimeout(this.viewportUrlTimer);
    }
    this.viewportUrlTimer = window.setTimeout(() => {
      this.viewportUrlTimer = null;
      this.updateUrl();
    }, VIEWPORT_URL_DEBOUNCE_MS);
  }

  private timelineQueryParamsForLoad(): ValueStoryFilters {
    const apiFilters = { ...this.timelineParams() };
    delete apiFilters.viewportStart;
    delete apiFilters.viewportEnd;
    delete apiFilters.timelineHorizonStart;
    delete apiFilters.timelineHorizonEnd;
    delete apiFilters.zoomLevel;
    delete apiFilters.initiativeIds;
    delete apiFilters.valueItemIds;
    delete apiFilters.evidenceSignalIds;
    return {
      ...apiFilters,
      startDate: this.timelineHorizonStart(),
      endDate: this.timelineHorizonEnd(),
    };
  }

  private applyTimelineFocus(timeline: TimelineResponse) {
    if (this.timelineFocusApplied || !this.timelineFocusActive()) {
      return false;
    }
    this.timelineFocusApplied = true;
    const focus = {
      initiativeIds: this.focusInitiativeIds(),
      valueItemIds: this.focusValueItemIds(),
      evidenceSignalIds: this.focusEvidenceSignalIds(),
    };
    const focusedMarker = this.findFocusedMarker(timeline, focus);
    if (focusedMarker) {
      this.revealFocusedInitiative(focusedMarker.initiative, focusedMarker.program);
      this.selectedMarker.set(focusedMarker.marker);
      this.drilldown.set({
        type: 'marker',
        pinned: true,
        marker: focusedMarker.marker,
        initiative: focusedMarker.initiative,
        program: focusedMarker.program,
      });
      this.summaryCollapsed.set(false);
      return true;
    }
    const focusedInitiative = this.findFocusedInitiative(timeline, focus.initiativeIds);
    if (focusedInitiative) {
      this.revealFocusedInitiative(focusedInitiative.initiative, focusedInitiative.program);
      this.drilldown.set({
        type: 'initiative',
        pinned: true,
        initiative: focusedInitiative.initiative,
        program: focusedInitiative.program,
      });
      return true;
    }
    return false;
  }

  private timelineFocusActive() {
    return (
      this.focusInitiativeIds().size > 0 ||
      this.focusValueItemIds().size > 0 ||
      this.focusEvidenceSignalIds().size > 0
    );
  }

  private findFocusedMarker(
    timeline: TimelineResponse,
    focus: {
      initiativeIds: ReadonlySet<string>;
      valueItemIds: ReadonlySet<string>;
      evidenceSignalIds: ReadonlySet<string>;
    },
  ) {
    let evidenceMatch:
      | {
          program: TimelineResponse['programs'][number];
          initiative: TimelineResponse['programs'][number]['initiatives'][number];
          marker: TimelineMarker;
        }
      | undefined;
    let initiativeMatch:
      | {
          program: TimelineResponse['programs'][number];
          initiative: TimelineResponse['programs'][number]['initiatives'][number];
          marker: TimelineMarker;
        }
      | undefined;
    for (const program of timeline.programs) {
      for (const initiative of program.initiatives) {
        for (const marker of initiative.valueMarkers) {
          const candidate = { program, initiative, marker };
          if (focus.valueItemIds.has(marker.id)) {
            return candidate;
          }
          evidenceMatch ??= (marker.contributionClaims ?? []).some((claim) =>
            [
              ...(claim.evidenceSignalIds ?? []),
              ...(claim.evidenceSignals ?? []).map((signal) => signal.id),
            ].some((id) => focus.evidenceSignalIds.has(id)),
          )
            ? candidate
            : undefined;
          initiativeMatch ??= focus.initiativeIds.has(initiative.id) ? candidate : undefined;
        }
      }
    }
    return evidenceMatch ?? initiativeMatch;
  }

  private findFocusedInitiative(timeline: TimelineResponse, initiativeIds: ReadonlySet<string>) {
    if (!initiativeIds.size) {
      return undefined;
    }
    for (const program of timeline.programs) {
      const initiative = program.initiatives.find((candidate) => initiativeIds.has(candidate.id));
      if (initiative) {
        return { program, initiative };
      }
    }
    return undefined;
  }

  private revealFocusedInitiative(
    initiative: TimelineResponse['programs'][number]['initiatives'][number],
    program: TimelineResponse['programs'][number],
  ) {
    const collapsed = new Set(this.collapsedPrograms());
    collapsed.delete(program.id);
    this.collapsedPrograms.set(collapsed);
    const expanded = new Set(this.expandedInitiatives());
    const byId = new Map(program.initiatives.map((candidate) => [candidate.id, candidate]));
    let parentId = initiative.parentInitiativeId ?? undefined;
    while (parentId) {
      expanded.add(parentId);
      parentId = byId.get(parentId)?.parentInitiativeId ?? undefined;
    }
    this.expandedInitiatives.set(expanded);
  }

  private focusIdParam(ids: ReadonlySet<string>) {
    return ids.size ? [...ids].join(',') : undefined;
  }

  private updateUrl() {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.timelineParams(),
      replaceUrl: true,
    });
  }

  private zoomTimeline(viewport: HTMLElement, clientX: number, factor: number) {
    const start = dateToUtcMs(this.viewportStart());
    const end = dateToUtcMs(this.viewportEnd());
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
      return;
    }
    const percent = this.timelineAnchorPercent(viewport, clientX);
    const currentDuration = end - start;
    const hStart = dateToUtcMs(this.timelineHorizonStart());
    const hEnd = dateToUtcMs(this.timelineHorizonEnd());
    const minDuration = MIN_VIEWPORT_DAYS * DAY_MS;
    const maxDuration = Math.min(MAX_VIEWPORT_DAYS * DAY_MS, Math.max(minDuration, hEnd - hStart));
    const nextDuration = Math.max(minDuration, Math.min(maxDuration, currentDuration * factor));
    if (nextDuration === currentDuration) {
      return; // Already at bounds; avoid redundant refreshes
    }
    const anchor = start + currentDuration * percent;
    let nextStart = anchor - nextDuration * percent;
    let nextEnd = nextStart + nextDuration;
    // Clamp viewport within the horizon
    if (nextStart < hStart) {
      nextStart = hStart;
      nextEnd = hStart + nextDuration;
    }
    if (nextEnd > hEnd) {
      nextEnd = hEnd;
      nextStart = Math.max(hStart, hEnd - nextDuration);
    }
    this.rangePreset.set('custom');
    this.viewportStart.set(msToTimelineDate(nextStart));
    this.viewportEnd.set(msToTimelineDate(nextEnd));
    this.deriveSemanticZoom();
    this.refreshTimelineStateDebounced();
  }

  private deriveSemanticZoom() {
    this.semanticZoom.set(resolveSemanticZoomLevel(this.viewportStart(), this.viewportEnd()));
  }

  private applyViewportFromCenter(center: number, duration: number) {
    const hStart = dateToUtcMs(this.timelineHorizonStart());
    const hEnd = dateToUtcMs(this.timelineHorizonEnd());
    let nextStart = center - duration / 2;
    let nextEnd = center + duration / 2;
    if (nextStart < hStart) {
      nextStart = hStart;
      nextEnd = hStart + duration;
    }
    if (nextEnd > hEnd) {
      nextEnd = hEnd;
      nextStart = Math.max(hStart, hEnd - duration);
    }
    this.viewportStart.set(msToTimelineDate(nextStart));
    this.viewportEnd.set(msToTimelineDate(nextEnd));
  }

  private timelineAnchorPercent(viewport: HTMLElement, clientX: number) {
    const rect = viewport.getBoundingClientRect();
    const labelWidth = this.timelineLabelWidth(viewport);
    const trackWidth = Math.max(1, rect.width - labelWidth);
    const x = clientX - rect.left - labelWidth;
    return Math.max(0, Math.min(1, x / trackWidth));
  }

  private timelineLabelWidth(viewport: HTMLElement) {
    const value = getComputedStyle(viewport).getPropertyValue('--timeline-label-width').trim();
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 310;
  }

  private applyQueryParams() {
    const filters = parseValueStoryViewState(this.route.snapshot.queryParamMap, 'full');
    this.applyFilters(filters);
  }

  private consumeQuickCreateParam() {
    const quickCreate = this.route.snapshot.queryParamMap.get('quickCreate');
    if (quickCreate !== 'value' && quickCreate !== 'initiative') {
      return;
    }

    if (quickCreate === 'initiative') {
      this.startDraftInitiative();
    } else {
      this.openDrawer();
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { quickCreate: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private applyFilters(filters: ValueStoryFilters) {
    this.preset.set(filters.preset ?? 'full');
    this.view.set(filters.view ?? 'year');
    const defaults = defaultTimelineWindow();
    const viewportStart = filters.viewportStart ?? filters.startDate ?? defaults.startDate;
    const viewportEnd = filters.viewportEnd ?? filters.endDate ?? defaults.endDate;
    this.viewportStart.set(viewportStart);
    this.viewportEnd.set(viewportEnd);
    this.rangePreset.set(
      this.viewportStart() === defaults.startDate && this.viewportEnd() === defaults.endDate
        ? 'rolling'
        : 'custom',
    );
    this.timelineHorizonStart.set(filters.timelineHorizonStart ?? defaults.startDate);
    this.timelineHorizonEnd.set(filters.timelineHorizonEnd ?? defaults.endDate);
    this.businessAreaId.set(filters.businessAreaId ?? '');
    this.selectedProgramIds.set(programIdArray(filters));
    this.valueCategoryId.set(filters.valueCategoryId ?? '');
    this.impactScore.set(filters.impactScore ?? '');
    this.confidence.set(filters.confidence ?? '');
    this.reviewBaselineDate.set(filters.reviewBaselineDate ?? '');
    this.focusInitiativeIds.set(idSetFromParam(filters.initiativeIds));
    this.focusValueItemIds.set(idSetFromParam(filters.valueItemIds));
    this.focusEvidenceSignalIds.set(idSetFromParam(filters.evidenceSignalIds));
    this.timelineFocusApplied = false;
    this.syncHorizonForViewport();
    this.deriveSemanticZoom();
  }

  private confidenceFilter() {
    const value = this.confidence();
    return value === 'high' || value === 'medium' || value === 'low' ? value : undefined;
  }

  private showCopyNotice(message: string) {
    this.copyNotice.set(message);
    window.setTimeout(() => {
      if (this.copyNotice() === message) {
        this.copyNotice.set('');
      }
    }, 2200);
  }

  private startTimelinePan(
    viewport: HTMLElement,
    pointerId: number,
    clientX: number,
    clientY: number,
  ) {
    if (viewport.scrollHeight <= viewport.clientHeight && !this.canPanHorizontally()) {
      return false;
    }

    this.timelinePanState = {
      pointerId,
      startX: clientX,
      startY: clientY,
      scrollTop: viewport.scrollTop,
      viewport,
      hasMoved: false,
      lastScrollTop: viewport.scrollTop,
      viewportStartMs: dateToUtcMs(this.viewportStart()),
      viewportEndMs: dateToUtcMs(this.viewportEnd()),
    };
    return true;
  }

  private updateTimelinePan(clientX: number, clientY: number, event: { preventDefault(): void }) {
    const state = this.timelinePanState;
    if (!state) {
      return;
    }

    const deltaX = clientX - state.startX;
    const deltaY = clientY - state.startY;
    if (!state.hasMoved && Math.hypot(deltaX, deltaY) < 5) {
      return;
    }

    state.hasMoved = true;
    this.isTimelineDragging.set(true);
    event.preventDefault();
    const nextScrollTop = state.scrollTop - deltaY;
    state.lastScrollTop = nextScrollTop;
    state.viewport.scrollTop = nextScrollTop;
    const trackWidth = Math.max(
      140,
      state.viewport.clientWidth - this.timelineLabelWidth(state.viewport),
    );
    const duration = state.viewportEndMs - state.viewportStartMs;
    const shiftMs = (-deltaX / trackWidth) * duration;
    this.applyViewportWindow(state.viewportStartMs + shiftMs, state.viewportEndMs + shiftMs);
    state.viewport.scrollTop = nextScrollTop;
    this.refreshTimelineStateDebounced();
  }

  private finishTimelinePan() {
    const state = this.timelinePanState;
    window.removeEventListener('mousemove', this.handleTimelineMouseMove);
    window.removeEventListener('mouseup', this.handleTimelineMouseUp);
    if (state?.hasMoved) {
      state.viewport.scrollTop = state.lastScrollTop;
    }
    this.timelinePanState = null;
    this.isTimelineDragging.set(false);
  }

  private updateDraftDrag(clientX: number, clientY: number, event: { preventDefault(): void }) {
    const state = this.draftDragState;
    const draft = this.draftInitiative();
    if (!state || !draft) {
      return;
    }

    event.preventDefault();
    if (state.mode === 'move') {
      this.updateDraftPlacementFromPointer(clientY);
    }
    if (this.autoPanViewportForEdgeDrag(state.track, clientX)) {
      // Keep drag interaction continuous while viewport shifts near edges.
      const refreshedDraft = this.draftInitiative() ?? draft;
      state.startX = clientX;
      state.originalStartDate = refreshedDraft.startDate;
      state.originalEndDate = refreshedDraft.endDate;
    }
    const latestDraft = this.draftInitiative() ?? draft;
    const rect = state.track.getBoundingClientRect();
    const deltaPercent = rect.width ? ((clientX - state.startX) / rect.width) * 100 : 0;
    const startMs = dateToUtcMs(this.startDate());
    const endMs = dateToUtcMs(this.endDate());
    const rangeMs = Math.max(24 * 60 * 60 * 1000, endMs - startMs);
    const deltaMs = (deltaPercent / 100) * rangeMs;
    const originalStart = dateToUtcMs(state.originalStartDate);
    const originalEnd = dateToUtcMs(state.originalEndDate);
    const minDurationMs = 7 * 24 * 60 * 60 * 1000;
    let nextStart = originalStart;
    let nextEnd = originalEnd;

    if (state.mode === 'move') {
      const duration = originalEnd - originalStart;
      nextStart = originalStart + deltaMs;
      nextEnd = nextStart + duration;
      if (nextStart < startMs) {
        nextStart = startMs;
        nextEnd = startMs + duration;
      }
      if (nextEnd > endMs) {
        nextEnd = endMs;
        nextStart = endMs - duration;
      }
    } else if (state.mode === 'resize-start') {
      nextStart = Math.min(originalStart + deltaMs, originalEnd - minDurationMs);
      nextStart = Math.max(startMs, nextStart);
    } else {
      nextEnd = Math.max(originalEnd + deltaMs, originalStart + minDurationMs);
      nextEnd = Math.min(endMs, nextEnd);
    }

    this.draftInitiative.set({
      ...latestDraft,
      startDate: msToTimelineDate(nextStart),
      endDate: msToTimelineDate(Math.max(nextEnd, nextStart + minDurationMs)),
    });
  }

  private updatePersistedDrag(
    clientX: number,
    _clientY: number,
    event: { preventDefault(): void },
  ) {
    const state = this.persistedDragState;
    if (!state) {
      return;
    }
    const delta = clientX - state.startX;
    if (!state.hasMoved && Math.abs(delta) < 4) {
      return;
    }
    state.hasMoved = true;
    this.isPersistedDragging.set(true);
    event.preventDefault();

    if (this.autoPanViewportForEdgeDrag(state.track, clientX)) {
      if (state.kind === 'initiative') {
        const preview = this.initiativeDragPreview().get(state.initiativeId);
        if (preview) {
          state.startX = clientX;
          state.originalStartDate = preview.startDate;
          state.originalEndDate = preview.endDate;
        }
      } else {
        const preview = this.markerDragPreview().get(state.markerId);
        if (preview) {
          state.startX = clientX;
          state.originalStartDate = preview;
        }
      }
    }

    const rect = state.track.getBoundingClientRect();
    const deltaPercent = rect.width ? ((clientX - state.startX) / rect.width) * 100 : 0;
    const startMs = dateToUtcMs(this.startDate());
    const endMs = dateToUtcMs(this.endDate());
    const rangeMs = Math.max(24 * 60 * 60 * 1000, endMs - startMs);
    const deltaMs = (deltaPercent / 100) * rangeMs;

    if (state.kind === 'initiative') {
      const originalStart = dateToUtcMs(state.originalStartDate);
      const originalEnd = dateToUtcMs(state.originalEndDate);
      const minDuration = DAY_MS;
      let nextStart = originalStart;
      let nextEnd = originalEnd;
      if (state.mode === 'resize-start') {
        nextStart = Math.max(startMs, Math.min(originalStart + deltaMs, originalEnd));
      } else if (state.mode === 'resize-end') {
        nextEnd = Math.min(endMs, Math.max(originalEnd + deltaMs, originalStart));
      } else {
        const duration = Math.max(minDuration, originalEnd - originalStart);
        nextStart = originalStart + deltaMs;
        nextEnd = nextStart + duration;
        if (nextStart < startMs) {
          nextStart = startMs;
          nextEnd = startMs + duration;
        }
        if (nextEnd > endMs) {
          nextEnd = endMs;
          nextStart = endMs - duration;
        }
      }
      let snappedStart = snapDateToTimelineGranularity(
        msToTimelineDate(nextStart),
        this.editSnapGranularity(),
      );
      let snappedEnd = snapDateToTimelineGranularity(
        msToTimelineDate(Math.max(nextEnd, nextStart)),
        this.editSnapGranularity(),
      );
      if (state.mode === 'resize-start' && snappedStart > state.originalEndDate) {
        snappedStart = state.originalEndDate;
      }
      if (state.mode === 'resize-end' && snappedEnd < state.originalStartDate) {
        snappedEnd = state.originalStartDate;
      }
      if (snappedEnd < snappedStart) {
        if (state.mode === 'resize-start') {
          snappedStart = snappedEnd;
        } else {
          snappedEnd = snappedStart;
        }
      }
      const next = new Map(this.initiativeDragPreview());
      next.set(state.initiativeId, {
        startDate: snappedStart,
        endDate: snappedEnd,
      });
      this.initiativeDragPreview.set(next);
      this.dragFeedback.set({
        kind: 'initiative',
        x: clientX + 12,
        y: _clientY - 34,
        label:
          state.mode === 'resize-start'
            ? `${state.originalStartDate} -> ${snappedStart}`
            : state.mode === 'resize-end'
              ? `${state.originalEndDate} -> ${snappedEnd}`
              : `${state.originalStartDate} -> ${snappedStart} | ${state.originalEndDate} -> ${snappedEnd}`,
      });
      return;
    }

    const originalStart = dateToUtcMs(state.originalStartDate);
    const nextStart = Math.max(startMs, Math.min(endMs, originalStart + deltaMs));
    const next = new Map(this.markerDragPreview());
    const snappedDate = snapDateToTimelineGranularity(
      msToTimelineDate(nextStart),
      this.editSnapGranularity(),
    );
    next.set(state.markerId, snappedDate);
    this.markerDragPreview.set(next);
    this.dragFeedback.set({
      kind: 'marker',
      x: clientX + 12,
      y: _clientY - 34,
      label: `${state.originalStartDate} -> ${snappedDate}`,
    });
  }

  private finishPersistedDrag() {
    const state = this.persistedDragState;
    this.persistedDragState = null;
    this.isPersistedDragging.set(false);
    window.removeEventListener('pointermove', this.handlePersistedPointerMove);
    window.removeEventListener('pointerup', this.handlePersistedPointerUp);
    window.removeEventListener('pointercancel', this.handlePersistedPointerUp);
    this.clearDragSelectionGuard();
    this.dragFeedback.set(null);
    if (!state?.hasMoved) {
      return;
    }

    if (state.kind === 'initiative') {
      const preview = this.initiativeDragPreview().get(state.initiativeId);
      if (
        !preview ||
        (preview.startDate === state.originalStartDate && preview.endDate === state.originalEndDate)
      ) {
        this.initiativeDragPreview.set(new Map());
        return;
      }
      this.commitInitiativeDatePreview(state.initiativeId, preview);
      this.initiativeDragPreview.set(new Map());
      return;
    }

    const previewDate = this.markerDragPreview().get(state.markerId);
    if (!previewDate || previewDate === state.originalStartDate) {
      this.markerDragPreview.set(new Map());
      return;
    }
    this.commitValueItemDatePreview(state.markerId, previewDate);
    this.markerDragPreview.set(new Map());
  }

  private autoPanViewportForEdgeDrag(track: HTMLElement, clientX: number) {
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) {
      return false;
    }
    const edgeThreshold = Math.max(44, Math.min(96, rect.width * 0.12));
    const leftEdge = rect.left + edgeThreshold;
    const rightEdge = rect.right - edgeThreshold;
    const viewportMs = this.viewportDurationMs();
    const minStep = 24 * 60 * 60 * 1000;
    const maxStep = viewportMs * 0.09;
    const baseStep = Math.max(minStep, Math.min(maxStep, viewportMs * 0.032));
    let shift = 0;

    if (clientX < leftEdge) {
      const intensity = Math.min(1, (leftEdge - clientX) / edgeThreshold);
      shift = -baseStep * (0.45 + intensity * 1.05);
    } else if (clientX > rightEdge) {
      const intensity = Math.min(1, (clientX - rightEdge) / edgeThreshold);
      shift = baseStep * (0.45 + intensity * 1.05);
    }

    if (Math.abs(shift) < 0.5) {
      return false;
    }

    const beforeStart = this.startDate();
    const beforeEnd = this.endDate();
    const nextStart = dateToUtcMs(beforeStart) + shift;
    const nextEnd = dateToUtcMs(beforeEnd) + shift;
    this.applyViewportWindow(nextStart, nextEnd);
    const changed = beforeStart !== this.startDate() || beforeEnd !== this.endDate();
    if (changed) {
      this.refreshTimelineStateDebounced();
    }
    return changed;
  }

  private commitInitiativeDatePreview(
    initiativeId: string,
    preview: { startDate: string; endDate: string },
  ) {
    const session = this.editSession();
    const created = session.createdInitiatives.map((draft) =>
      draft.id === initiativeId ? { ...draft, ...preview } : draft,
    );
    const isCreated = created.some((draft) => draft.id === initiativeId);
    this.editSession.set({
      ...session,
      createdInitiatives: created,
      updatedInitiativeDates: isCreated
        ? session.updatedInitiativeDates
        : { ...session.updatedInitiativeDates, [initiativeId]: preview },
    });
    this.editValidationSummary.set(null);
  }

  private commitValueItemDatePreview(markerId: string, startDate: string) {
    const session = this.editSession();
    const created = session.createdValueItems.map((draft) =>
      draft.id === markerId ? { ...draft, startDate } : draft,
    );
    const isCreated = created.some((draft) => draft.id === markerId);
    this.editSession.set({
      ...session,
      createdValueItems: created,
      updatedValueItemDates: isCreated
        ? session.updatedValueItemDates
        : { ...session.updatedValueItemDates, [markerId]: startDate },
    });
    this.editValidationSummary.set(null);
  }

  private stageInitiativeDraft(draft: DraftInitiative) {
    const session = this.editSession();
    this.editSession.set({
      ...session,
      createdInitiatives: [...session.createdInitiatives, draft],
    });
    this.editValidationSummary.set(null);
  }

  private nextDraftId(prefix: 'initiative' | 'value') {
    return `draft-${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  private popoverAnchor(event: MouseEvent) {
    const margin = 16;
    const topChrome = 76;
    const width = Math.min(430, Math.max(320, window.innerWidth - margin * 2));
    const estimatedHeight = Math.min(560, Math.max(360, window.innerHeight - topChrome - margin));
    const openLeft = event.clientX + 14;
    const openRight = event.clientX - width - 14;
    const openDown = event.clientY + 14;
    const openUp = event.clientY - estimatedHeight - 14;
    const placeLeft = openLeft + width > window.innerWidth - margin;
    const placeUp = openDown + estimatedHeight > window.innerHeight - margin;
    return {
      top: Math.round(
        Math.max(
          topChrome,
          Math.min(window.innerHeight - margin - 180, placeUp ? openUp : openDown),
        ),
      ),
      left: Math.round(
        Math.max(
          margin,
          Math.min(window.innerWidth - width - margin, placeLeft ? openRight : openLeft),
        ),
      ),
      placement: `${placeUp ? 'above' : 'below'}-${placeLeft ? 'left' : 'right'}`,
    };
  }

  private dateFromTrackEvent(event: MouseEvent) {
    const track = (event.currentTarget as HTMLElement | null)?.closest(
      '.timeline-track',
    ) as HTMLElement | null;
    const rect = track?.getBoundingClientRect();
    if (!rect) {
      return this.timeline()?.storyWindow?.today ?? dateOnly();
    }
    return dateFromTimelineX(
      event.clientX,
      { startDate: this.startDate(), endDate: this.endDate() },
      rect,
    );
  }

  private editSnapGranularity(): 'day' | 'week' | 'month' {
    const zoom = this.semanticZoom();
    if (zoom === 'roadmap') {
      return 'month';
    }
    if (zoom === 'year') {
      return 'week';
    }
    return 'day';
  }

  private applyDragSelectionGuard() {
    document.body.classList.add('timeline-edit-drag-active');
  }

  private clearDragSelectionGuard() {
    document.body.classList.remove('timeline-edit-drag-active');
  }

  private updateDraftPlacementFromPointer(clientY: number) {
    const draft = this.draftInitiative();
    if (!draft) {
      return;
    }

    const targetInitiativeRow = Array.from(
      document.querySelectorAll<HTMLElement>('.timeline-row[data-initiative-id]'),
    ).find((row) => {
      const rect = row.getBoundingClientRect();
      return clientY >= rect.top && clientY <= rect.bottom;
    });
    if (targetInitiativeRow?.dataset['initiativeId'] && targetInitiativeRow.dataset['programId']) {
      const program = this.timelineLookups().programById.get(
        targetInitiativeRow.dataset['programId'],
      );
      if (!program) {
        return;
      }
      this.draftInitiative.set({
        ...draft,
        programId: program.id,
        parentInitiativeId: targetInitiativeRow.dataset['initiativeId'],
        businessAreaId: program.businessAreaId,
        beneficiarySummary: program.name,
      });
      return;
    }

    const targetProgramRow = Array.from(
      document.querySelectorAll<HTMLElement>('.program-row[data-program-id]'),
    ).find((row) => {
      const rect = row.getBoundingClientRect();
      return clientY >= rect.top && clientY <= rect.bottom;
    });
    const programId = targetProgramRow?.dataset['programId'];
    const program = programId ? this.timelineLookups().programById.get(programId) : null;
    if (program) {
      this.draftInitiative.set({
        ...draft,
        programId: program.id,
        parentInitiativeId: '',
        businessAreaId: program.businessAreaId,
        beneficiarySummary: program.name,
      });
    }
  }

  private finishDraftDrag() {
    window.removeEventListener('pointermove', this.handleDraftPointerMove);
    window.removeEventListener('pointerup', this.handleDraftPointerUp);
    window.removeEventListener('pointercancel', this.handleDraftPointerUp);
    this.draftDragState = null;
    this.isDraftDragging.set(false);
    this.clearDragSelectionGuard();
  }

  private attachTimelineMousePanListeners() {
    window.addEventListener('mousemove', this.handleTimelineMouseMove, { passive: false });
    window.addEventListener('mouseup', this.handleTimelineMouseUp, { once: true });
  }

  private shouldIgnoreTimelinePan(target: EventTarget | null) {
    const element =
      target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
    if (!element) {
      return true;
    }
    if (this.editMode() && element.closest('.timeline-track')) {
      return true;
    }

    return Boolean(
      element.closest(
        'button, a, input, select, textarea, label, summary, [contenteditable="true"], .row-label, .timeline-drilldown-popover, .timeline-edit-popover, .value-drawer',
      ),
    );
  }

  private valueItemByMarkerId(markerId: string) {
    return this.timelineLookups().valueItemById.get(markerId);
  }

  private touchDistance(event: TouchEvent) {
    const [first, second] = [event.touches.item(0), event.touches.item(1)];
    if (!first || !second) {
      return 0;
    }
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
  }

  private touchCenterX(event: TouchEvent) {
    const [first, second] = [event.touches.item(0), event.touches.item(1)];
    if (!first || !second) {
      return 0;
    }
    return (first.clientX + second.clientX) / 2;
  }

  private rangeWindow(value: TimelineRangePreset) {
    const today = this.timeline()?.storyWindow?.today ?? dateOnly();
    if (value === 'rolling') {
      return defaultTimelineWindow(today);
    }
    if (value === 'next_12') {
      return { startDate: today, endDate: addTimelineYears(today, 1) };
    }
    if (value === 'next_24') {
      return { startDate: today, endDate: addTimelineYears(today, 2) };
    }
    if (value === 'calendar_year') {
      return { startDate: `${today.slice(0, 4)}-01-01`, endDate: `${today.slice(0, 4)}-12-31` };
    }
    return { startDate: this.startDate(), endDate: this.endDate() };
  }

  private syncHorizonForViewport() {
    const today = this.timeline()?.storyWindow?.today ?? dateOnly();
    const defaults = defaultTimelineWindow(today);
    const viewportStart = this.viewportStart();
    const viewportEnd = this.viewportEnd();
    const currentHorizonStart = this.timelineHorizonStart();
    const currentHorizonEnd = this.timelineHorizonEnd();
    const horizonStarts = [currentHorizonStart, viewportStart, defaults.startDate].sort();
    const horizonEnds = [currentHorizonEnd, viewportEnd, defaults.endDate].sort();
    const nextStart = horizonStarts[0];
    const nextEnd = horizonEnds[horizonEnds.length - 1];
    const changed =
      nextStart !== this.timelineHorizonStart() || nextEnd !== this.timelineHorizonEnd();
    if (changed) {
      this.timelineHorizonStart.set(nextStart);
      this.timelineHorizonEnd.set(nextEnd);
    }
    return changed;
  }

  private canPanHorizontally() {
    return this.viewportDurationMs() < this.horizonDurationMs() - 24 * 60 * 60 * 1000;
  }

  private viewportDurationMs() {
    return Math.max(1, dateToUtcMs(this.viewportEnd()) - dateToUtcMs(this.viewportStart()));
  }

  private horizonDurationMs() {
    return Math.max(
      1,
      dateToUtcMs(this.timelineHorizonEnd()) - dateToUtcMs(this.timelineHorizonStart()),
    );
  }

  private shiftViewportByMs(offsetMs: number) {
    const start = dateToUtcMs(this.viewportStart());
    const end = dateToUtcMs(this.viewportEnd());
    this.applyViewportWindow(start + offsetMs, end + offsetMs);
    this.refreshTimelineStateDebounced();
  }

  private alignViewportToHorizonEdge(edge: 'start' | 'end') {
    const duration = this.viewportDurationMs();
    const horizonStart = dateToUtcMs(this.timelineHorizonStart());
    const horizonEnd = dateToUtcMs(this.timelineHorizonEnd());
    if (edge === 'start') {
      this.applyViewportWindow(horizonStart, horizonStart + duration);
    } else {
      this.applyViewportWindow(horizonEnd - duration, horizonEnd);
    }
    this.refreshTimelineStateDebounced();
  }

  private applyViewportWindow(startMs: number, endMs: number) {
    const duration = Math.max(DAY_MS, endMs - startMs);
    const horizonStart = dateToUtcMs(this.timelineHorizonStart());
    const horizonEnd = dateToUtcMs(this.timelineHorizonEnd());
    let nextStart = startMs;
    let nextEnd = endMs;
    if (duration >= horizonEnd - horizonStart) {
      nextStart = horizonStart;
      nextEnd = horizonEnd;
    } else {
      if (nextStart < horizonStart) {
        nextStart = horizonStart;
        nextEnd = horizonStart + duration;
      }
      if (nextEnd > horizonEnd) {
        nextEnd = horizonEnd;
        nextStart = horizonEnd - duration;
      }
    }
    this.viewportStart.set(msToTimelineDate(nextStart));
    this.viewportEnd.set(msToTimelineDate(nextEnd));
    this.rangePreset.set('custom');
    this.deriveSemanticZoom();
  }

  private isDateWithinViewport(date: string, start = this.startDate(), end = this.endDate()) {
    return isTimelineDateInRange(date, start, end);
  }

  private clampDate(value: string) {
    return clampTimelineDate(value, this.startDate(), this.endDate());
  }
}

function idSetFromParam(value?: string) {
  return new Set(
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );
}
