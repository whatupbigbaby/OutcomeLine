import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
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
import {
  buildScopeChips,
  parseValueStoryViewState,
  serializeValueStoryViewState,
} from '../core/value-story-view-state';
import {
  formatNeedleMoverScore,
  needleMoverBandLabel,
  type BusinessArea,
  type DashboardSummary,
  type Program,
  type SavedCadenceView,
  type SavedViewSurfaceType,
  type ValueCategory,
  type ValueStoryFilters,
} from '@value-trak/types';

@Component({
  selector: 'ivt-dashboard',
  imports: [FormsModule, RouterLink],
  template: `
    @if (captureMode()) {
      <div class="capture-toolbar meeting-action-bar" aria-label="Capture actions">
        <a [routerLink]="['/dashboard']" [queryParams]="dashboardParams()">Working dashboard</a>
        <a [routerLink]="['/presentation/dashboard']" [queryParams]="dashboardParams()"
          >Executive scorecard</a
        >
        <button type="button" (click)="printCurrentView()">Print / Save PDF</button>
        <button
          type="button"
          (click)="copyLink('/capture/dashboard', dashboardParams(), 'Capture link copied')"
        >
          Copy link
        </button>
        @if (copyNotice()) {
          <span>{{ copyNotice() }}</span>
        }
      </div>
    }
    <main class="page dashboard-page" [class.capture-safe]="captureMode()">
      <section class="page-heading">
        <div>
          <p class="eyebrow">Executive summary</p>
          <h1>Incremental value delivered across the roadmap</h1>
          @if (captureMode()) {
            <div class="capture-context" aria-label="Captured dashboard context">
              <span>Capture-ready dashboard</span>
              @for (chip of scopeChips(); track chip) {
                <strong>{{ chip }}</strong>
              }
            </div>
          }
        </div>
        @if (!captureMode()) {
          <div class="heading-actions">
            <a
              [routerLink]="['/presentation/dashboard']"
              [queryParams]="dashboardParams()"
              class="secondary-action"
              >Dashboard slide</a
            >
            <a
              [routerLink]="['/presentation/timeline']"
              [queryParams]="dashboardParams()"
              class="secondary-action"
              >Timeline slide</a
            >
            <button
              type="button"
              class="secondary-action"
              (click)="copyLink('/dashboard', dashboardParams(), 'Dashboard link copied')"
            >
              Copy link
            </button>
          </div>
        }
      </section>

      @if (!captureMode()) {
        <section class="cadence-view-bar" aria-label="Saved dashboard cadence views">
          <div>
            <span class="control-label">Cadence view</span>
            <select
              [ngModel]="selectedSavedViewId()"
              name="selectedDashboardViewId"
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
              name="dashboardSavedViewName"
              (ngModelChange)="savedViewName.set($event)"
              placeholder="Quarterly value scorecard"
            />
          </label>
          <div class="cadence-actions">
            <button type="button" class="secondary-action" (click)="saveCadenceView('dashboard')">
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
              <strong>Current scorecard state</strong>
              <p>Launch the same filtered story into LT-ready presentation or capture surfaces.</p>
            </div>
            <div class="meeting-action-bar" aria-label="Current dashboard meeting actions">
              <a [routerLink]="['/presentation/dashboard']" [queryParams]="dashboardParams()"
                >Open Executive Scorecard</a
              >
              <a [routerLink]="['/presentation/timeline']" [queryParams]="dashboardParams()"
                >Open Timeline Slide</a
              >
              <a [routerLink]="['/capture/dashboard']" [queryParams]="dashboardParams()"
                >Open Clean Capture</a
              >
              <button
                type="button"
                (click)="copyLink('/dashboard', dashboardParams(), 'Current dashboard link copied')"
              >
                Copy Shareable Link
              </button>
            </div>
            @if (activeSavedView(); as view) {
              <div class="saved-launch-card">
                <div>
                  <span class="surface-pill">{{ surfaceDisplayLabel(view.surfaceType) }}</span>
                  <strong>{{ view.name }}</strong>
                  <p>Open this saved cadence view without rebuilding filters.</p>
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
                  <a [routerLink]="['/presentation/timeline']" [queryParams]="savedViewParams(view)"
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
      }

      @if (summary(); as data) {
        <section class="metric-grid">
          <article class="metric-card">
            <span>Programs</span>
            <strong>{{ data.totals.programCount }}</strong>
            <p>Strategic value groups</p>
          </article>
          <article class="metric-card">
            <span>Initiatives</span>
            <strong>{{ data.totals.initiativeCount }}</strong>
            <p>Roadmap anchors</p>
          </article>
          <article class="metric-card">
            <span>Value Items</span>
            <strong>{{ data.totals.valueItemCount }}</strong>
            <p>Delivered or planned outcomes</p>
          </article>
          <article class="metric-card accent">
            <span>Average Impact Index</span>
            <strong>{{ formatNeedleMoverScore(data.totals.averageImpactScore) }}</strong>
            <p>{{ data.totals.highImpactCount }} high-impact outcomes</p>
          </article>
        </section>

        <section class="dashboard-grid">
          <article class="analysis-panel">
            <div class="panel-header">
              <h2>Value By Category</h2>
              <span>Score-weighted</span>
            </div>
            <div class="bar-list">
              @for (category of data.categoryDistribution; track category.categoryId) {
                <div class="bar-row">
                  <span>{{ category.categoryName }}</span>
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      [style.width.%]="categoryWidth(category.impactTotal)"
                    ></div>
                  </div>
                  <strong>{{ category.count }}</strong>
                </div>
              }
            </div>
          </article>

          <article class="analysis-panel">
            <div class="panel-header">
              <h2>Impact Index Profile</h2>
              <span>0.0 to 10.0</span>
            </div>
            <div class="impact-columns">
              @for (impact of data.impactDistribution; track impact.impactScore) {
                <div>
                  <div class="impact-bar" [style.height.%]="impactHeight(impact.count)"></div>
                  <strong>{{ formatNeedleMoverScore(impact.impactScore) }}</strong>
                  <span>{{ impact.count }}</span>
                </div>
              }
            </div>
          </article>
        </section>

        <section class="story-grid">
          <article class="story-panel">
            <div class="panel-header">
              <h2>Recent Business Value Delivered</h2>
              <a routerLink="/timeline">Timeline</a>
            </div>
            @for (item of data.recentValueItems; track item.id) {
              <div class="story-item">
                <span class="impact-pill"
                  >Impact Index {{ formatNeedleMoverScore(item.impactScore) }}</span
                >
                <strong>{{ item.title }}</strong>
                <p>{{ item.outcomeStatement }}</p>
              </div>
            }
          </article>

          <article class="story-panel">
            <div class="panel-header">
              <h2>Upcoming Incremental Value</h2>
              <span>Next planned outcomes</span>
            </div>
            @for (item of data.upcomingValueItems; track item.id) {
              <div class="story-item">
                <span class="date-pill">{{ item.startDate }}</span>
                <strong>{{ item.title }}</strong>
                <p>{{ item.outcomeStatement }}</p>
              </div>
            }
          </article>

          <article class="story-panel">
            <div class="panel-header">
              <h2>Top Initiatives</h2>
              <span>Value contribution</span>
            </div>
            @for (initiative of data.topInitiatives; track initiative.id) {
              <div class="initiative-rank">
                <strong>{{ initiative.title }}</strong>
                <span
                  >{{ initiative.valueItemCount }} outcomes |
                  {{ formatNeedleMoverScore(initiative.averageImpactScore) }} avg index</span
                >
              </div>
            }
          </article>
        </section>
      } @else {
        <div class="loading-state">Loading the value story...</div>
      }
    </main>
  `,
})
export class DashboardComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly captureMode = signal(this.route.snapshot.data['capture'] === true);
  protected readonly filters = signal<ValueStoryFilters>({});
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly programs = signal<Program[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly savedViews = signal<SavedCadenceView[]>([]);
  protected readonly selectedSavedViewId = signal('');
  protected readonly savedViewName = signal('');
  protected readonly copyNotice = signal('');
  protected readonly capturePathFor = capturePathFor;
  protected readonly savedSurfacePath = savedSurfacePath;
  protected readonly reviewPackPathFor = reviewPackPathFor;
  protected readonly surfaceDisplayLabel = surfaceDisplayLabel;
  protected readonly surfaceKind = surfaceKind;
  protected readonly workingPathFor = workingPathFor;
  protected readonly formatNeedleMoverScore = formatNeedleMoverScore;
  protected readonly needleMoverBandLabel = needleMoverBandLabel;
  protected readonly maxImpact = computed(() =>
    Math.max(...(this.summary()?.categoryDistribution.map((row) => row.impactTotal) ?? [1])),
  );
  protected readonly maxCount = computed(() =>
    Math.max(...(this.summary()?.impactDistribution.map((row) => row.count) ?? [1])),
  );
  protected readonly activeSavedView = computed(() =>
    this.savedViews().find((view) => view.id === this.selectedSavedViewId()),
  );
  protected readonly scopeChips = computed(() => {
    return buildScopeChips({
      filters: this.filters(),
      businessAreas: this.businessAreas(),
      programs: this.programs(),
      categories: this.categories(),
    });
  });

  constructor() {
    this.filters.set(this.queryParams());
    forkJoin({
      summary: this.api.dashboard(this.filters()),
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      categories: this.api.categories(),
      savedViews: this.api.savedViews(),
    }).subscribe((result) => {
      this.summary.set(result.summary);
      this.businessAreas.set(result.businessAreas);
      this.programs.set(result.programs);
      this.categories.set(result.categories);
      this.savedViews.set(result.savedViews);
    });
  }

  categoryWidth(value: number) {
    return Math.max(8, Math.round((value / this.maxImpact()) * 100));
  }

  impactHeight(value: number) {
    return Math.max(6, Math.round((value / this.maxCount()) * 100));
  }

  protected dashboardParams(): ValueStoryFilters {
    return serializeValueStoryViewState(this.filters());
  }

  saveCadenceView(surfaceType: SavedViewSurfaceType) {
    const name = this.savedViewName().trim() || 'Executive value scorecard';
    this.api
      .createSavedView({ name, surfaceType, state: this.dashboardParams() })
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
        surfaceType: current?.surfaceType ?? 'dashboard',
        state: this.dashboardParams(),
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
    this.filters.set(serializeValueStoryViewState(view.state));
    this.updateUrl();
    this.api.dashboard(this.filters()).subscribe((summary) => this.summary.set(summary));
  }

  protected savedViewParams(view: SavedCadenceView) {
    return serializeValueStoryViewState(view.state);
  }

  printCurrentView() {
    window.print();
  }

  copyLink(path: string, filters: ValueStoryFilters, message = 'Link copied') {
    copyShareableUrl(path, filters)
      .then(() => this.showCopyNotice(message))
      .catch(() => this.showCopyNotice('Could not copy link'));
  }

  private queryParams(): ValueStoryFilters {
    return parseValueStoryViewState(this.route.snapshot.queryParamMap);
  }

  private updateUrl() {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.dashboardParams(),
      replaceUrl: true,
    });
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
