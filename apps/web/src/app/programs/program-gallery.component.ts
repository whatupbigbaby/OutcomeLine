import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  businessOutcomeMetricForKpi,
  classifyValueTiming,
  formatNeedleMoverScore,
  getBriefingReadiness,
  leadingIndicatorById,
  leadingOperationalIndicatorForKpi,
  outcomeMetricById,
  resolveStoryWindow,
  type BriefingReadiness,
  type BusinessArea,
  type CreateProgramRequest,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type Program,
  type ProgramStatus,
  type ValueItemContributionClaim,
  type ValueCategory,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import {
  LOCAL_SEARCH_DEBOUNCE_MS,
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  tokenizeSearchQuery,
  type HighlightSegment,
  type LocalSearchField,
  type LocalSearchDocument,
} from '../core/search/local-search';
import {
  buildProgramComparisonRows,
  sortProgramComparisonRows,
  type ProgramComparisonRow,
  type ProgramComparisonSort,
} from './program-comparison';
import {
  buildExecutiveProgramCard,
  type ExecutiveProgramCardVm,
} from '../core/executive-briefing-view-model';
import {
  ProgramValueCardComponent,
  type ProgramSourceProofCue,
} from './program-value-card.component';

type ProgramTile = Program & {
  valueItemCount: number;
  averageImpactScore: number;
};
type ProgramSort = 'readiness' | 'attention' | 'upcomingValue' | 'deliveredProof' | 'programName';
type ProgramReadinessTone = 'ready' | 'forecast' | 'evidence' | 'attention' | 'neutral';
type ProgramReadinessSummary = {
  label: string;
  detail: string;
  tone: ProgramReadinessTone;
};
type ProgramReadinessCounts = {
  ready: number;
  forecast: number;
  evidenceNeeded: number;
  validationNeeded: number;
  atRisk: number;
  claims: number;
  evidenceSignals: number;
  unsupportedProof: number;
};
type ProgramBusinessAreaGroup = {
  areaId: string;
  areaName: string;
  programs: ProgramTile[];
  programCount: number;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  attentionCount: number;
  dominantMetricLabel: string;
  summary: string;
};
type ProgramForm = CreateProgramRequest;
type ProgramFormErrors = {
  name?: string;
  objective?: string;
  dateRange?: string;
  status?: string;
};

@Component({
  selector: 'ivt-program-gallery',
  imports: [FormsModule, RouterLink, ProgramValueCardComponent],
  template: `
    <main class="program-workspace">
      <section class="program-command-header">
        <div class="program-command-title">
          <div>
            <p class="eyebrow">Program portfolio</p>
            <h1>Programs</h1>
            <p>
              Pick the Program that explains recent value, upcoming value, the Initiative base,
              and the KPI / Metric signal leaders should understand next.
            </p>
          </div>
          <button type="button" class="secondary-action contributor-action" (click)="openCreatePanel()">
            Add Program
          </button>
        </div>
        <div class="portfolio-rollup-grid" aria-label="Portfolio program rollups">
          @for (card of portfolioRollups(); track card.label) {
            <article class="portfolio-rollup-card">
              <span>{{ card.label }}</span>
              <strong>{{ card.value }}</strong>
              <small>{{ card.help }}</small>
            </article>
          }
        </div>
      </section>

      <section class="program-filter-toolbar" aria-label="Program filters">
        <label class="program-search-filter" [class.searching]="searchSettling()">
          Search
          <input
            name="programSearch"
            type="search"
            placeholder="Search Programs, value stories, or KPI / Metric"
            [ngModel]="searchTextInput"
            (ngModelChange)="setSearchText($event)"
          />
        </label>
        <details class="program-filter-detail">
          <summary>Refine view</summary>
          <div class="program-filter-menu">
            <label>
              Business area
              <select name="businessAreaFilter" [(ngModel)]="businessAreaFilter">
                <option value="">All business areas</option>
                @for (area of businessAreas(); track area.id) {
                  <option [value]="area.id">{{ area.name }}</option>
                }
              </select>
            </label>
            <label>
              Status
              <select name="programStatusFilter" [(ngModel)]="statusFilter">
                <option value="">All statuses</option>
                @for (status of statusOptions; track status) {
                  <option [value]="status">{{ statusLabel(status) }}</option>
                }
              </select>
            </label>
            <label>
              Sort
              <select name="programSort" [(ngModel)]="sortBy">
                <option value="readiness">Executive status</option>
                <option value="attention">Needs attention</option>
                <option value="upcomingValue">Upcoming value</option>
                <option value="deliveredProof">Recent value delivered</option>
                <option value="programName">Program name</option>
              </select>
            </label>
          </div>
        </details>
      </section>

      @if (!loading()) {
        <div class="program-result-summary" aria-live="polite">
          <strong>{{ filteredPrograms().length }}</strong>
          <span>
            of {{ programs().length }} program value stories
            @if (searchText.trim()) {
              filtered by search "{{ searchText.trim() }}"
            } @else {
              in the current portfolio view
            }
          </span>
          @if (searchText.trim()) {
            <button type="button" class="link-action result-clear" (click)="clearSearch()">
              Clear search
            </button>
          }
        </div>
      }

      @if (!loading() && programs().length === 0) {
        <section class="program-empty-state">
          <div class="program-icon-mark">PV</div>
          <h2>Create your first program to start tracking business value over time.</h2>
          <p>
            Programs connect objectives, initiatives, incremental value, impacted operating signals,
            and leadership-ready proof points in one workspace.
          </p>
          <button type="button" class="primary-action" (click)="openCreatePanel()">
            New Program
          </button>
        </section>
      } @else if (!loading() && filteredPrograms().length === 0) {
        <section class="program-empty-state compact">
          <div class="program-icon-mark">0</div>
          <h2>No program value stories match this lens.</h2>
          <p>
            Search checks Program names, business areas, Initiative names, Value Item headlines,
            business value, and KPI / Metric labels.
          </p>
          <button type="button" class="secondary-action" (click)="clearFilters()">
            Clear filters
          </button>
        </section>
      } @else {
        <section class="program-area-groups" aria-label="Programs grouped by business area">
          @for (group of programGroups(); track group.areaId) {
            <article class="program-area-group">
              <header class="program-area-heading">
                <div>
                  <p class="eyebrow">Business area</p>
                  <h2>{{ group.areaName }}</h2>
                  <p>{{ group.summary }}</p>
                </div>
                <dl class="program-area-summary" aria-label="Business area program summary">
                  <div>
                    <dt>Programs</dt>
                    <dd>{{ group.programCount }}</dd>
                  </div>
                  <div>
                    <dt>Recent Value Items</dt>
                    <dd>{{ group.recentValueItemCount }}</dd>
                  </div>
                  <div>
                    <dt>Upcoming Value Items</dt>
                    <dd>{{ group.upcomingValueItemCount }}</dd>
                  </div>
                  <div>
                    <dt>Dominant KPI / Metric theme</dt>
                    <dd>{{ group.dominantMetricLabel }}</dd>
                  </div>
                  <div>
                    <dt>Leadership attention</dt>
                    <dd>{{ group.attentionCount }}</dd>
                  </div>
                </dl>
              </header>

              <section class="program-tile-grid" [attr.aria-label]="group.areaName + ' Programs'">
                @for (program of group.programs; track program.id) {
                  @if (programBriefing(program); as briefing) {
                    <ivt-program-value-card
                      [program]="program"
                      [briefing]="briefing"
                      [readinessTone]="programReadiness(program).tone"
                      [accentColor]="businessAreaAccent(program.businessAreaId)"
                      [highlightedProgramName]="highlightProgramText(program.name)"
                      [highlightedValueStory]="highlightProgramText(briefing.valueStory)"
                      [sourceProofCue]="programSourceProofCue(program)"
                    />
                  }
                }
              </section>
            </article>
          }
        </section>

        <details class="program-support-panel">
          <summary>
            <span>Program comparison detail</span>
            <strong>Readiness, attention, and near-term value sorting</strong>
          </summary>
          <section class="program-comparison-panel" aria-label="Program value comparison">
            <div class="program-comparison-heading">
              <div>
                <p class="eyebrow">Program comparison</p>
                <h2>Where should leadership focus?</h2>
                <p>
                  Supporting comparison detail remains available for contributors and review prep
                  without competing with the Program portfolio card scan.
                </p>
              </div>
              <div class="comparison-sort-controls" aria-label="Sort program comparison">
                <button
                  type="button"
                  [class.active]="comparisonSort === 'attention'"
                  (click)="setComparisonSort('attention')"
                >
                  Attention
                </button>
                <button
                  type="button"
                  [class.active]="comparisonSort === 'readiness'"
                  (click)="setComparisonSort('readiness')"
                >
                  Readiness
                </button>
                <button
                  type="button"
                  [class.active]="comparisonSort === 'nearTerm'"
                  (click)="setComparisonSort('nearTerm')"
                >
                  Near-term value
                </button>
              </div>
            </div>

            <div class="program-comparison-grid">
              @for (row of programComparisonRows(); track row.program.id) {
                <article class="program-comparison-card">
                  <div class="comparison-card-top">
                    <div>
                      <h3>{{ row.program.name }}</h3>
                      <p>{{ areaName(row.program.businessAreaId) }}</p>
                    </div>
                    <div class="comparison-card-actions">
                      <span class="program-health-badge" [attr.data-health]="row.health.tone">
                        {{ row.health.label }}
                      </span>
                      <a [routerLink]="['/programs', row.program.id]">Open Program Detail</a>
                    </div>
                  </div>
                  <div class="comparison-focus-cue">
                    <span>{{ row.focusLabel }}</span>
                    <strong>{{ row.focusDetail }}</strong>
                    <small>{{ row.health.reason }}</small>
                    @if (row.missingMetricLinkValueItemIds.length) {
                      <a
                        class="comparison-focus-action"
                        routerLink="/outcome-mapping"
                        [queryParams]="programComparisonReadinessQuery(row)"
                      >
                        Review in Briefing Readiness
                      </a>
                    }
                  </div>
                  <div class="comparison-metrics" aria-label="Program comparison metrics">
                    <span>
                      <strong>{{ row.initiativeCount }}</strong>
                      <small>Initiatives</small>
                    </span>
                    <span>
                      <strong>{{ row.valueItemCount }}</strong>
                      <small>Value items</small>
                    </span>
                    <span>
                      <strong>{{ row.readyToBrief }}</strong>
                      <small>Delivered</small>
                    </span>
                    <span>
                      <strong>{{ row.missingMetricLinks }}</strong>
                      <small>KPI / Metric links</small>
                    </span>
                    <span>
                      <strong>{{ row.attentionNeeded }}</strong>
                      <small>Attention</small>
                    </span>
                    <span>
                      <strong>{{ row.nearTermValueItems }}</strong>
                      <small>Near-term</small>
                    </span>
                  </div>
                </article>
              }
            </div>
          </section>
        </details>
      }
    </main>

    @if (editorOpen()) {
      <div class="program-modal-backdrop" (click)="closeCreatePanel()"></div>
      <aside class="program-editor-panel" aria-label="Create program">
        <form (ngSubmit)="saveProgram()" novalidate>
          <header>
            <div>
              <p class="eyebrow">New Program</p>
              <h2>Program value workspace</h2>
            </div>
            <button
              type="button"
              class="icon-button"
              (click)="closeCreatePanel()"
              aria-label="Close"
            >
              x
            </button>
          </header>

          <label>
            Program name
            <input name="name" [(ngModel)]="programForm.name" />
            @if (formErrors().name) {
              <small>{{ formErrors().name }}</small>
            }
          </label>
          <label>
            Business area
            <select name="businessAreaId" [(ngModel)]="programForm.businessAreaId">
              @for (area of businessAreas(); track area.id) {
                <option [value]="area.id">{{ area.name }}</option>
              }
            </select>
          </label>
          <label>
            Objective / business outcome
            <textarea name="objective" [(ngModel)]="programForm.objective" rows="3"></textarea>
            @if (formErrors().objective) {
              <small>{{ formErrors().objective }}</small>
            }
          </label>
          <label>
            Description
            <textarea name="description" [(ngModel)]="programForm.description" rows="3"></textarea>
          </label>
          <div class="program-editor-grid">
            <label>
              Owner
              <input name="ownerName" [(ngModel)]="programForm.ownerName" />
            </label>
            <label>
              Sponsor
              <input name="sponsorName" [(ngModel)]="programForm.sponsorName" />
            </label>
          </div>
          <div class="program-editor-grid">
            <label>
              Start date
              <input type="date" name="startDate" [(ngModel)]="programForm.startDate" />
            </label>
            <label>
              Target end date
              <input type="date" name="endDate" [(ngModel)]="programForm.endDate" />
            </label>
          </div>
          @if (formErrors().dateRange) {
            <p class="program-form-error">{{ formErrors().dateRange }}</p>
          }
          <div class="program-editor-grid">
            <label>
              Roadmap state
              <select name="status" [(ngModel)]="programForm.status">
                @for (status of statusOptions; track status) {
                  <option [value]="status">{{ statusLabel(status) }}</option>
                }
              </select>
              @if (formErrors().status) {
                <small>{{ formErrors().status }}</small>
              }
            </label>
            <label>
              Strategic theme
              <input name="strategicTheme" [(ngModel)]="programForm.strategicTheme" />
            </label>
          </div>
          @if (saveError()) {
            <p class="program-form-error">{{ saveError() }}</p>
          }
          <footer>
            <button type="button" class="secondary-action" (click)="closeCreatePanel()">
              Cancel
            </button>
            <button type="submit" class="primary-action" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save and open' }}
            </button>
          </footer>
        </form>
      </aside>
    }
  `,
  styles: [
    `
      .program-workspace {
        display: grid;
        gap: 1rem;
        padding: 1.25rem;
      }

      .program-command-header,
      .program-comparison-panel,
      .program-filter-toolbar,
      .program-area-group,
      .program-support-panel,
      .program-empty-state,
      .program-editor-panel {
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        box-shadow: 0 10px 32px rgb(30 35 33 / 6%);
      }

      .program-command-header {
        display: grid;
        gap: 0.9rem;
        padding: 1rem;
      }

      .program-command-title,
      .program-comparison-heading,
      .comparison-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.8rem;
      }

      .program-command-title {
        align-items: start;
      }

      .program-command-title .contributor-action {
        align-self: flex-start;
        white-space: nowrap;
      }

      .program-command-title h1,
      .program-command-title p,
      .program-comparison-heading h2,
      .program-comparison-heading p,
      .comparison-card-top h3,
      .comparison-card-top p,
      .program-empty-state h2,
      .program-empty-state p,
      .program-editor-panel h2 {
        margin: 0;
      }

      .program-command-title h1 {
        font-size: clamp(1.8rem, 3vw, 2.45rem);
        line-height: 1.02;
      }

      .program-command-title p,
      .program-comparison-heading p,
      .comparison-card-top p,
      .program-empty-state p {
        max-width: 760px;
        color: var(--muted);
        line-height: 1.45;
      }

      .portfolio-rollup-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));
        gap: 0.65rem;
      }

      .portfolio-rollup-card {
        display: grid;
        gap: 0.14rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.68rem 0.74rem;
      }

      .portfolio-rollup-card span,
      .portfolio-rollup-card small {
        color: var(--muted);
        font-size: 0.7rem;
        font-weight: 840;
      }

      .portfolio-rollup-card strong {
        color: var(--text);
        font-size: 1.35rem;
        line-height: 1;
      }

      .portfolio-rollup-card.score {
        border-color: color-mix(in srgb, var(--primary) 28%, var(--line));
        background: linear-gradient(
          180deg,
          color-mix(in srgb, var(--primary) 9%, var(--surface)) 0%,
          var(--surface-2) 100%
        );
      }

      .program-filter-toolbar {
        display: grid;
        grid-template-columns: minmax(260px, 1fr) auto;
        gap: 0.7rem;
        padding: 0.75rem;
        align-items: end;
      }

      .program-filter-detail {
        position: relative;
      }

      .program-filter-detail > summary {
        min-height: 40px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.55rem 0.72rem;
        color: var(--text);
        cursor: pointer;
        font-size: 0.78rem;
        font-weight: 900;
        list-style: none;
      }

      .program-filter-detail > summary::-webkit-details-marker {
        display: none;
      }

      .program-filter-menu {
        position: absolute;
        z-index: 6;
        right: 0;
        display: grid;
        width: min(560px, calc(100vw - 2rem));
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.65rem;
        margin-top: 0.5rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        box-shadow: 0 18px 42px rgb(30 35 33 / 14%);
        padding: 0.75rem;
      }

      .program-comparison-panel {
        display: grid;
        gap: 0.95rem;
        padding: 0.95rem;
      }

      .program-area-groups {
        display: grid;
        gap: 1rem;
      }

      .program-area-group {
        display: grid;
        gap: 1rem;
        padding: 0.95rem;
      }

      .program-area-heading {
        display: grid;
        grid-template-columns: minmax(0, 0.9fr) minmax(520px, 1.1fr);
        gap: 1rem;
        align-items: center;
      }

      .program-area-heading h2,
      .program-area-heading p,
      .program-area-summary {
        margin: 0;
      }

      .program-area-heading h2 {
        color: var(--text);
        font-size: clamp(1.22rem, 1.7vw, 1.58rem);
        line-height: 1.08;
      }

      .program-area-heading p:not(.eyebrow) {
        max-width: 720px;
        margin-top: 0.28rem;
        color: var(--muted);
        font-size: 0.9rem;
        font-weight: 760;
        line-height: 1.42;
      }

      .program-area-summary {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 0.5rem;
      }

      .program-area-summary div {
        display: grid;
        gap: 0.16rem;
        min-width: 0;
        min-height: 72px;
        align-content: center;
        border: 1px solid color-mix(in srgb, var(--line) 84%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 78%, var(--surface));
        padding: 0.52rem 0.58rem;
      }

      .program-area-summary dt {
        overflow: hidden;
        color: var(--muted);
        font-size: 0.62rem;
        font-weight: 940;
        text-overflow: ellipsis;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .program-area-summary dd {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        margin: 0;
        color: var(--text);
        font-size: 0.95rem;
        font-weight: 920;
        line-height: 1.18;
      }

      .program-support-panel {
        display: grid;
        gap: 0;
      }

      .program-support-panel > summary {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1rem;
        color: var(--text);
        cursor: pointer;
        font-weight: 900;
        list-style: none;
      }

      .program-support-panel > summary::-webkit-details-marker {
        display: none;
      }

      .program-support-panel > summary span {
        color: var(--primary);
      }

      .program-support-panel > summary strong {
        color: var(--muted);
        font-size: 0.78rem;
      }

      .program-support-panel .program-comparison-panel {
        border: 0;
        border-top: 1px solid var(--line);
        border-radius: 0;
        background: transparent;
        box-shadow: none;
      }

      .program-comparison-heading {
        align-items: flex-start;
        gap: 1rem;
      }

      .program-comparison-heading h2 {
        color: var(--text);
        font-size: 1.25rem;
        line-height: 1.15;
      }

      .comparison-sort-controls {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        justify-content: flex-end;
      }

      .comparison-sort-controls button {
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        color: var(--muted);
        cursor: pointer;
        font-size: 0.74rem;
        font-weight: 900;
        padding: 0.45rem 0.68rem;
      }

      .comparison-sort-controls button.active {
        border-color: var(--primary);
        background: var(--primary);
        color: white;
      }

      .program-comparison-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
        gap: 0.75rem;
      }

      .program-comparison-card {
        display: grid;
        gap: 0.75rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.85rem;
      }

      .comparison-card-top {
        align-items: flex-start;
      }

      .comparison-card-top h3 {
        color: var(--text);
        font-size: 0.95rem;
        line-height: 1.25;
      }

      .comparison-card-top a {
        flex: 0 0 auto;
        color: var(--primary);
        font-size: 0.74rem;
        font-weight: 900;
        text-decoration: none;
      }

      .comparison-card-actions,
      .program-status-stack {
        display: flex;
        flex: 0 0 auto;
        align-items: flex-end;
        flex-direction: column;
        gap: 0.35rem;
      }

      .program-health-badge {
        display: inline-flex;
        align-items: center;
        width: max-content;
        min-height: 26px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        padding: 0.2rem 0.55rem;
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 900;
        letter-spacing: 0.03em;
        text-transform: uppercase;
      }

      .program-health-badge[data-health='strong'] {
        border-color: color-mix(in srgb, var(--green) 34%, var(--line));
        background: color-mix(in srgb, var(--green) 10%, var(--surface));
        color: #047857;
      }

      .program-health-badge[data-health='watch'] {
        border-color: color-mix(in srgb, var(--gold) 42%, var(--line));
        background: color-mix(in srgb, var(--gold) 12%, var(--surface));
        color: #8a6218;
      }

      .program-health-badge[data-health='validation'] {
        border-color: color-mix(in srgb, #d97706 36%, var(--line));
        background: color-mix(in srgb, #d97706 10%, var(--surface));
        color: #9a3412;
      }

      .program-health-badge[data-health='risk'] {
        border-color: color-mix(in srgb, var(--accent) 34%, var(--line));
        background: color-mix(in srgb, var(--accent) 10%, var(--surface));
        color: #be123c;
      }

      .comparison-focus-cue {
        display: grid;
        gap: 0.18rem;
        border-left: 3px solid var(--primary);
        border-radius: 8px;
        background: var(--surface);
        padding: 0.65rem 0.72rem;
      }

      .comparison-focus-cue span,
      .comparison-metrics small {
        color: var(--muted);
        font-size: 0.66rem;
        font-weight: 900;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .comparison-focus-cue strong {
        color: var(--text);
        font-size: 0.82rem;
        line-height: 1.35;
      }

      .comparison-focus-cue small {
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 760;
        line-height: 1.3;
      }

      .comparison-focus-action {
        justify-self: start;
        margin-top: 0.18rem;
        border: 1px solid color-mix(in srgb, var(--primary) 32%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 8%, var(--surface));
        color: var(--primary-strong);
        padding: 0.42rem 0.58rem;
        font-size: 0.74rem;
        font-weight: 850;
        text-decoration: none;
      }

      .comparison-focus-action:hover {
        background: color-mix(in srgb, var(--primary) 13%, var(--surface));
      }

      .comparison-metrics {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.45rem;
      }

      .comparison-metrics span {
        display: grid;
        gap: 0.06rem;
        min-width: 0;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        padding: 0.58rem;
      }

      .comparison-metrics strong {
        color: var(--text);
        font-size: 1.05rem;
        line-height: 1;
      }

      .program-result-summary {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        color: var(--muted);
        font-size: 0.82rem;
        font-weight: 820;
      }

      .program-result-summary strong {
        color: var(--text);
      }

      .program-result-summary .link-action {
        margin-left: 0.35rem;
        border: 0;
        padding: 0;
        color: var(--primary);
        background: transparent;
        font: inherit;
        font-weight: 900;
        cursor: pointer;
      }

      .program-search-filter {
        position: relative;
      }

      .program-search-filter.searching::after {
        content: '';
        position: absolute;
        right: 0.7rem;
        bottom: 0.52rem;
        width: 0.45rem;
        height: 0.45rem;
        border-radius: 999px;
        background: var(--primary);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary) 13%, transparent);
      }

      .program-tile-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
        gap: 1rem;
      }

      .program-icon-mark {
        display: inline-grid;
        place-items: center;
        width: 42px;
        height: 42px;
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 14%, var(--surface));
        color: var(--primary-strong);
        font-weight: 950;
      }

      .program-empty-state {
        display: grid;
        justify-items: center;
        gap: 0.75rem;
        padding: 3rem 1rem;
        text-align: center;
      }

      .program-empty-state.compact {
        padding-block: 2.2rem;
      }

      .program-modal-backdrop {
        position: fixed;
        z-index: 80;
        inset: 0;
        background: rgb(20 23 22 / 48%);
        backdrop-filter: blur(4px);
      }

      .program-editor-panel {
        position: fixed;
        z-index: 90;
        top: 0;
        right: 0;
        width: min(560px, 100vw);
        height: 100vh;
        overflow: auto;
        border-radius: 0;
        padding: 1rem;
      }

      .program-editor-panel form {
        display: grid;
        gap: 0.9rem;
      }

      .program-editor-panel header,
      .program-editor-panel footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }

      .program-editor-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.75rem;
      }

      .program-editor-panel small,
      .program-form-error {
        margin: 0;
        color: var(--accent);
        font-weight: 800;
      }

      @media (min-width: 1440px) {
        .program-tile-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
      }

      @media (min-width: 1720px) {
        .program-tile-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
      }

      @media (max-width: 900px) {
        .program-area-heading,
        .program-command-title,
        .program-comparison-heading,
        .program-filter-toolbar,
        .program-filter-menu,
        .program-editor-grid {
          grid-template-columns: 1fr;
        }

        .program-command-title,
        .program-comparison-heading,
        .program-filter-toolbar {
          display: grid;
        }

        .comparison-sort-controls {
          justify-content: flex-start;
        }

        .program-area-summary {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 640px) {
        .program-workspace {
          padding: 0.8rem;
        }

        .program-area-summary {
          grid-template-columns: 1fr;
        }

        .comparison-metrics {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProgramGalleryComponent implements OnDestroy {
  private readonly api = inject(ValueTrakApi);
  private readonly router = inject(Router);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly statusOptions: ProgramStatus[] = [
    'planned',
    'active',
    'at_risk',
    'completed',
    'on_hold',
  ];
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly programs = signal<ProgramTile[]>([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly kpis = signal<Kpi[]>([]);
  protected readonly programBriefingById = computed(
    () =>
      new Map(
        this.programs().map((program) => [
          program.id,
          buildExecutiveProgramCard({
            program,
            initiatives: this.initiatives().filter((initiative) => initiative.programId === program.id),
            valueItems: this.valueItems(),
            businessArea: this.businessAreas().find((area) => area.id === program.businessAreaId),
            kpis: this.kpis(),
          }),
        ]),
      ),
  );
  protected readonly loading = signal(true);
  protected readonly editorOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formErrors = signal<ProgramFormErrors>({});
  protected readonly saveError = signal('');
  protected readonly searchSettling = signal(false);
  protected searchTextInput = '';
  protected searchText = '';
  protected businessAreaFilter = '';
  protected statusFilter = '';
  protected sortBy: ProgramSort = 'readiness';
  protected comparisonSort: ProgramComparisonSort = 'attention';
  protected programForm: ProgramForm = this.blankProgramForm();

  protected filteredPrograms() {
    const query = this.searchText.trim();
    const filtered = this.programs()
      .filter(
        (program) =>
          (!this.businessAreaFilter || program.businessAreaId === this.businessAreaFilter) &&
          (!this.statusFilter || (program.status ?? 'planned') === this.statusFilter),
      )
      .sort((a, b) => this.comparePrograms(a, b));

    if (!query) {
      return filtered;
    }

    const tokens = tokenizeSearchQuery(query);
    return rankSearchDocuments(query, filtered, (program) => this.programSearchDocument(program))
      .filter(
        (result) => tokens.length < 2 || this.programSearchIncludesAllTokens(result.item, tokens),
      )
      .map((result) => result.item);
  }

  protected programGroups(): ProgramBusinessAreaGroup[] {
    const groups = new Map<string, ProgramTile[]>();
    for (const program of this.filteredPrograms()) {
      const areaId = program.businessAreaId || 'unassigned';
      groups.set(areaId, [...(groups.get(areaId) ?? []), program]);
    }

    return [...groups.entries()]
      .map(([areaId, programs]) => {
        const recentValueItemCount = programs.reduce(
          (total, program) => total + this.deliveredCount(program.id),
          0,
        );
        const upcomingValueItemCount = programs.reduce(
          (total, program) => total + this.upcomingCount(program.id),
          0,
        );
        const attentionCount = programs.filter((program) =>
          ['attention', 'evidence'].includes(this.programReadiness(program).tone),
        ).length;
        const dominantMetricLabel = this.dominantMetricLabel(programs);
        return {
          areaId,
          areaName: this.areaName(areaId),
          programs,
          programCount: programs.length,
          recentValueItemCount,
          upcomingValueItemCount,
          attentionCount,
          dominantMetricLabel,
          summary: `${programs.length} ${this.plural(programs.length, 'Program')} with ${recentValueItemCount} recent and ${upcomingValueItemCount} upcoming Value Items tied to ${dominantMetricLabel}.`,
        };
      })
      .sort((a, b) => this.businessAreaSortIndex(a.areaId) - this.businessAreaSortIndex(b.areaId));
  }

  protected programComparisonRows() {
    return sortProgramComparisonRows(
      buildProgramComparisonRows(this.filteredPrograms(), this.initiatives(), this.valueItems()),
      this.comparisonSort,
    );
  }

  constructor() {
    this.reload();
  }

  ngOnDestroy() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
  }

  protected reload() {
    forkJoin({
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      valueItems: this.api.valueItems(),
      categories: this.api.categories(),
      kpis: this.api.kpis(),
    }).subscribe((result) => {
      this.businessAreas.set(result.businessAreas);
      this.programs.set(result.programs);
      this.initiatives.set(result.initiatives);
      this.valueItems.set(result.valueItems);
      this.categories.set(result.categories);
      this.kpis.set(result.kpis);
      this.programForm.businessAreaId ||= result.businessAreas[0]?.id ?? '';
      this.loading.set(false);
    });
  }

  protected openCreatePanel() {
    this.programForm = this.blankProgramForm();
    this.programForm.businessAreaId = this.businessAreas()[0]?.id ?? '';
    this.formErrors.set({});
    this.saveError.set('');
    this.editorOpen.set(true);
  }

  protected closeCreatePanel() {
    this.editorOpen.set(false);
  }

  protected portfolioRollups() {
    const programs = this.programs();
    return [
      {
        label: 'Programs',
        value: programs.length.toString(),
        help: 'Portfolio containers',
      },
      {
        label: 'Recent value',
        value: this.valueItemsByTiming('recent').toString(),
        help: 'Delivered Value Items',
      },
      {
        label: 'Upcoming value',
        value: this.valueItemsByTiming('upcoming').toString(),
        help: 'Expected Value Items',
      },
      {
        label: 'Needs attention',
        value: this.programsNeedingAttentionCount().toString(),
        help: 'Program decisions',
      },
    ];
  }

  protected programsNeedingAttentionCount() {
    return this.programs().filter((program) =>
      ['attention', 'evidence'].includes(this.programReadiness(program).tone),
    ).length;
  }

  protected clearFilters() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTextInput = '';
    this.searchText = '';
    this.searchSettling.set(false);
    this.businessAreaFilter = '';
    this.statusFilter = '';
    this.sortBy = 'readiness';
  }

  protected clearSearch() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTextInput = '';
    this.searchText = '';
    this.searchSettling.set(false);
  }

  protected setSearchText(value: string) {
    this.searchTextInput = value;
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchSettling.set(Boolean(value.trim()));
    this.searchTimer = setTimeout(() => {
      this.searchText = value;
      this.searchSettling.set(false);
    }, LOCAL_SEARCH_DEBOUNCE_MS);
  }

  protected setComparisonSort(sort: ProgramComparisonSort) {
    this.comparisonSort = sort;
  }

  protected programComparisonReadinessQuery(row: ProgramComparisonRow) {
    return {
      programIds: row.program.id,
      initiativeIds: row.missingMetricLinkInitiativeIds.join(',') || undefined,
      valueItemIds: row.missingMetricLinkValueItemIds.join(',') || undefined,
      focusSource: 'program-gallery',
    };
  }

  protected highlightProgramText(value: unknown): HighlightSegment[] {
    return highlightSearchSegments(value, this.searchText);
  }

  protected saveProgram() {
    const errors = this.validateProgram(this.programForm);
    this.formErrors.set(errors);
    if (Object.keys(errors).length) {
      return;
    }
    this.saving.set(true);
    this.saveError.set('');
    this.api.createProgram(this.programForm).subscribe({
      next: (program) => {
        this.programs.update((items) => [program, ...items]);
        this.saving.set(false);
        this.editorOpen.set(false);
        this.router.navigate(['/programs', program.id]);
      },
      error: () => {
        this.saving.set(false);
        this.saveError.set(
          'The program could not be saved. Please review the fields and try again.',
        );
      },
    });
  }

  protected areaName(areaId: string) {
    return this.businessAreas().find((area) => area.id === areaId)?.name ?? 'Unassigned';
  }

  protected programBriefing(program: ProgramTile): ExecutiveProgramCardVm {
    return (
      this.programBriefingById().get(program.id) ??
      buildExecutiveProgramCard({
        program,
        initiatives: this.initiatives().filter((initiative) => initiative.programId === program.id),
        valueItems: this.valueItems(),
        businessArea: this.businessAreas().find((area) => area.id === program.businessAreaId),
        kpis: this.kpis(),
      })
    );
  }

  protected initiativeCount(programId: string) {
    return this.initiatives().filter((initiative) => initiative.programId === programId).length;
  }

  protected childInitiativeCount(programId: string) {
    return this.initiatives().filter(
      (initiative) => initiative.programId === programId && Boolean(initiative.parentInitiativeId),
    ).length;
  }

  protected valueItemCount(programId: string) {
    return this.valueItemsForProgram(programId).length;
  }

  protected deliveredCount(programId: string) {
    const storyWindow = resolveStoryWindow();
    return this.valueItemsForProgram(programId).filter(
      (item) => classifyValueTiming(item.startDate, storyWindow) === 'recent',
    ).length;
  }

  protected upcomingCount(programId: string) {
    const storyWindow = resolveStoryWindow();
    return this.valueItemsForProgram(programId).filter(
      (item) => classifyValueTiming(item.startDate, storyWindow) === 'upcoming',
    ).length;
  }

  protected atRiskCount(programId: string) {
    const initiatives = new Map(
      this.initiatives()
        .filter((initiative) => initiative.programId === programId)
        .map((initiative) => [initiative.id, initiative.status]),
    );
    return this.valueItemsForProgram(programId).filter((item) => {
      const status = initiatives.get(item.initiativeId);
      return item.confidenceLevel === 'low' || status === 'on_hold' || status === 'cancelled';
    }).length;
  }

  protected programReadiness(program: ProgramTile): ProgramReadinessSummary {
    const counts = this.programReadinessCounts(program.id);
    const blockedProgram = ['at_risk', 'on_hold'].includes(program.status ?? 'planned');
    if (blockedProgram || counts.atRisk > 0) {
      const total = counts.atRisk + (blockedProgram ? 1 : 0);
      return {
        label: 'Needs decision',
        detail: `${total} ${this.plural(total, 'attention cue')} should be reviewed before this story is briefed.`,
        tone: 'attention',
      };
    }
    if (counts.ready > 0) {
      const gap = counts.evidenceNeeded + counts.unsupportedProof;
      return {
        label: 'On track',
        detail: gap
          ? `${counts.ready} supported ${this.plural(counts.ready, 'story')} ready; ${gap} ${this.plural(gap, 'proof point')} still need evidence or outcome links.`
          : `${counts.ready} supported ${this.plural(counts.ready, 'story')} have evidence posture strong enough for review.`,
        tone: 'ready',
      };
    }
    if (counts.forecast > 0 || this.upcomingCount(program.id) > 0) {
      return {
        label: 'Upcoming',
        detail: `${Math.max(counts.forecast, this.upcomingCount(program.id))} ${this.plural(Math.max(counts.forecast, this.upcomingCount(program.id)), 'value story')} tracking as forecast or upcoming proof.`,
        tone: 'forecast',
      };
    }
    const evidenceGaps = counts.evidenceNeeded + counts.unsupportedProof;
    if (evidenceGaps > 0 || !counts.claims) {
      const gapCount = Math.max(evidenceGaps, this.valueItemsForProgram(program.id).length || 1);
      return {
        label: 'Missing value link',
        detail: `${gapCount} ${this.plural(gapCount, 'proof point')} need evidence or supported outcome context before executive use.`,
        tone: 'evidence',
      };
    }
    return {
      label: 'Missing value link',
      detail: 'Evidence and supported outcome context should be strengthened before briefing.',
      tone: 'evidence',
    };
  }

  protected businessAreaAccent(areaId: string) {
    const palette = ['#0f8f84', '#6366f1', '#d97706', '#e11d48', '#2563eb', '#16a34a'];
    const index = Math.max(
      0,
      this.businessAreas().findIndex((area) => area.id === areaId),
    );
    return palette[index % palette.length];
  }

  protected statusLabel(status?: ProgramStatus | string) {
    const labels: Record<string, string> = {
      planned: 'Planned',
      active: 'Active',
      at_risk: 'Needs decision',
      completed: 'Delivered',
      on_hold: 'Needs decision',
    };
    return labels[status ?? 'planned'] ?? 'Planned';
  }

  protected programSourceProofCue(program: ProgramTile): ProgramSourceProofCue | null {
    const needingSourceProof = this.valueItemsForProgram(program.id).filter((item) =>
      this.needsSupplierMaterialSourceProof(item),
    );
    if (needingSourceProof.length) {
      return {
        label: 'Source proof check',
        detail: `${needingSourceProof.length} supplier/material ${this.plural(
          needingSourceProof.length,
          'Value Item',
        )} needs Supplier Portal, ASN, or ERP proof before briefing.`,
        tone: 'evidence',
      };
    }

    const needingMachineProof = this.valueItemsForProgram(program.id).filter((item) =>
      this.needsMachineReadinessSourceProof(item),
    );
    if (needingMachineProof.length) {
      return {
        label: 'Machine proof check',
        detail: `${needingMachineProof.length} machine-readiness ${this.plural(
          needingMachineProof.length,
          'Value Item',
        )} needs Machine Telemetry, CMMS, or Maintenance Work Order proof before briefing.`,
        tone: 'evidence',
      };
    }

    return null;
  }

  private valueItemsForProgram(programId: string) {
    const initiativeIds = new Set(
      this.initiatives()
        .filter((initiative) => initiative.programId === programId)
        .map((initiative) => initiative.id),
    );
    return this.valueItems().filter((item) => initiativeIds.has(item.initiativeId));
  }

  private programClaims(programId: string): ValueItemContributionClaim[] {
    return this.valueItemsForProgram(programId).flatMap((item) => item.contributionClaims ?? []);
  }

  private needsSupplierMaterialSourceProof(item: IncrementalValueItem) {
    if (!this.isSupplierMaterialValueItem(item)) {
      return false;
    }
    const hasKpiMetricLink = Boolean(item.kpiIds?.length || item.linkedKPIs?.length);
    const hasSupportedClaim = Boolean(item.contributionClaims?.length);
    return !hasKpiMetricLink || !hasSupportedClaim || !this.hasSupplierMaterialSourceProof(item);
  }

  private isSupplierMaterialValueItem(item: IncrementalValueItem) {
    const text = normalizeSearchText(
      [
        item.title,
        item.outcomeStatement,
        item.technicalInputSummary,
        item.evidenceSummary,
        item.notes,
        item.sourceTemplateTitle,
        item.valueCategory?.categoryName,
        item.valueSubType?.subtypeName,
        ...(item.linkedKPIs ?? []).map((kpi) => `${kpi.kpiName} ${kpi.description}`),
      ].join(' '),
    );
    return /\b(supplier|material|shortage|inventory|procurement|asn|purchase order|po|kitting|kit|mrp|erp)\b/.test(
      text,
    );
  }

  private hasSupplierMaterialSourceProof(item: IncrementalValueItem) {
    const text = normalizeSearchText(
      [
        item.evidenceSummary,
        item.sourceTemplateTitle,
        ...(item.contributionClaims ?? []).flatMap((claim) =>
          (claim.evidenceSignals ?? []).flatMap((signal) => [
            signal.signalName,
            signal.signalSummary,
            signal.sourceLabel,
            signal.sourceSystem,
            signal.displayValue,
          ]),
        ),
      ].join(' '),
    );
    return /(supplier portal|advance ship notice|asn|erp|mrp|inventory system|procurement system|shortage review|purchase order|\bpo\b)/.test(
      text,
    );
  }

  private needsMachineReadinessSourceProof(item: IncrementalValueItem) {
    if (!this.isMachineReadinessValueItem(item)) {
      return false;
    }
    const hasKpiMetricLink = Boolean(item.kpiIds?.length || item.linkedKPIs?.length);
    const hasSupportedClaim = Boolean(item.contributionClaims?.length);
    return (
      !hasKpiMetricLink || !hasSupportedClaim || !this.hasCurrentMachineReadinessSourceProof(item)
    );
  }

  private isMachineReadinessValueItem(item: IncrementalValueItem) {
    return /\b(machine|machining|oee|downtime|cmms|machine telemetry|asset health|critical machine|constrained equipment|constrained machine|predictive maintenance|maintenance work order|mtbf|mttr|equipment capacity|equipment readiness)\b/.test(
      this.machineReadinessProofText(item),
    );
  }

  private hasCurrentMachineReadinessSourceProof(item: IncrementalValueItem) {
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
          ].join(' '),
        );
        return this.machineReadinessSourceRegex().test(text) && signal.freshness !== 'stale';
      }),
    );
  }

  private machineReadinessSourceRegex() {
    return /\b(machine telemetry|cmms|maintenance work order|oee|downtime|asset health|critical machine|predictive maintenance|mtbf|mttr)\b/;
  }

  private machineReadinessProofText(item: IncrementalValueItem) {
    const evidenceText = (item.contributionClaims ?? [])
      .flatMap((claim) => claim.evidenceSignals ?? [])
      .flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.displayValue,
        signal.sourceLabel,
        signal.sourceSystem,
        signal.nextProofStep,
      ]);
    return normalizeSearchText(
      [
        item.title,
        item.outcomeStatement,
        item.technicalInputSummary,
        item.evidenceSummary,
        item.notes,
        item.sourceTemplateTitle,
        item.valueCategory?.categoryName,
        item.valueSubType?.subtypeName,
        ...(item.linkedKPIs ?? []).map((kpi) => `${kpi.kpiName} ${kpi.description}`),
        ...evidenceText,
      ].join(' '),
    );
  }

  private programReadinessCounts(programId: string): ProgramReadinessCounts {
    const claims = this.programClaims(programId);
    const readiness = claims.map((claim) => getBriefingReadiness(claim));
    const unsupportedProof = this.valueItemsForProgram(programId).filter(
      (item) => !(item.contributionClaims?.length ?? 0),
    ).length;
    const atRiskInitiatives = this.initiatives().filter(
      (initiative) =>
        initiative.programId === programId &&
        (initiative.status === 'on_hold' || initiative.status === 'cancelled'),
    ).length;
    return {
      ready: this.countReadiness(readiness, ['ready']),
      forecast: claims.filter((claim) =>
        ['forecasted', 'in_progress', 'hypothesized'].includes(claim.realizationStatus),
      ).length,
      evidenceNeeded: this.countReadiness(readiness, ['needs_evidence', 'not_ready']),
      validationNeeded: this.countReadiness(readiness, ['needs_validation', 'needs_revision']),
      atRisk: this.countReadiness(readiness, ['at_risk']) + atRiskInitiatives,
      claims: claims.length,
      evidenceSignals: claims.reduce(
        (total, claim) => total + (claim.evidenceSignals?.length ?? 0),
        0,
      ),
      unsupportedProof,
    };
  }

  private programSearchDocument(program: ProgramTile): LocalSearchDocument {
    const initiatives = this.initiatives().filter(
      (initiative) => initiative.programId === program.id,
    );
    const valueItems = this.valueItemsForProgram(program.id);
    return {
      title: program.name,
      fields: [
        { role: 'metadata', value: program.name },
        { role: 'metadata', value: program.ownerName },
        { role: 'metadata', value: program.sponsorName },
        { role: 'metadata', value: this.areaName(program.businessAreaId) },
        { role: 'metadata', value: this.statusLabel(program.status) },
        { role: 'metadata', value: program.strategicTheme },
        { role: 'metadata', value: this.programValueSummary(program, valueItems) },
        { role: 'metadata', value: this.programReadinessSearchText(program.id) },
        {
          role: 'metadata',
          value: this.programManufacturingSearchText(program, initiatives, valueItems),
        },
        {
          role: 'metadata',
          value: initiatives
            .map((initiative) =>
              [
                initiative.title,
                initiative.shortTitle,
                initiative.owner?.displayName,
                initiative.sponsorName,
                initiative.status,
                initiative.initiativeType,
                initiative.beneficiarySummary,
                this.areaName(initiative.businessAreaId),
              ].join(' '),
            )
            .join(' '),
        },
        {
          role: 'metadata',
          value: valueItems
            .flatMap((item) => [
              item.valueCategory?.categoryName ?? this.categoryName(item.valueCategoryId),
              item.valueSubType?.subtypeName,
              item.impactLabel,
              item.confidenceLevel,
              item.quantificationType,
              item.sourceTemplateTitle,
              this.valueItemContributionSearchText(item),
              ...(item.linkedKPIs ?? []).map((kpi) => this.kpiSearchText(kpi)),
            ])
            .filter(Boolean)
            .join(' '),
        },
        { role: 'body', value: program.objective },
        { role: 'body', value: program.description },
        {
          role: 'body',
          value: valueItems
            .map((item) =>
              [
                item.title,
                item.outcomeStatement,
                item.technicalInputSummary,
                item.evidenceSummary,
                item.notes,
                item.sourceTemplateTitle,
              ].join(' '),
            )
            .join(' '),
        },
      ],
    };
  }

  private programValueSummary(program: ProgramTile, valueItems: IncrementalValueItem[]) {
    return [
      `${this.initiativeCount(program.id)} initiatives`,
      `${this.childInitiativeCount(program.id)} child initiatives`,
      `${valueItems.length} proof points`,
      `${this.deliveredCount(program.id)} delivered value proof`,
      `${this.upcomingCount(program.id)} upcoming value proof`,
      `${this.atRiskCount(program.id)} needs review`,
      `Impact Index ${formatNeedleMoverScore(program.averageImpactScore)}`,
      'value summary proof package business value',
    ].join(' ');
  }

  private programReadinessSearchText(programId: string) {
    const delivered = this.deliveredCount(programId);
    const upcoming = this.upcomingCount(programId);
    const atRisk = this.atRiskCount(programId);
    return [
      delivered ? 'delivered proof ready to brief evidence-backed story' : '',
      upcoming ? 'forecast tracking upcoming proof next value moment' : '',
      atRisk ? 'needs evidence needs validation sponsor attention at risk readiness gap' : '',
      'proof package readiness benefit assurance review posture',
    ].join(' ');
  }

  private programManufacturingSearchText(
    program: ProgramTile,
    initiatives: Initiative[],
    valueItems: IncrementalValueItem[],
  ) {
    const baseText = [
      program.name,
      program.objective,
      program.description,
      program.strategicTheme,
      this.areaName(program.businessAreaId),
      ...initiatives.flatMap((initiative) => [
        initiative.title,
        initiative.description,
        initiative.beneficiarySummary,
        this.areaName(initiative.businessAreaId),
      ]),
      ...valueItems.flatMap((item) => [
        item.title,
        item.outcomeStatement,
        item.technicalInputSummary,
        item.evidenceSummary,
        item.valueCategory?.categoryName,
        item.valueSubType?.subtypeName,
      ]),
    ].join(' ');
    return [baseText, this.contextualManufacturingSearchText(baseText)].join(' ');
  }

  private contextualManufacturingSearchText(value: string) {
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

  private valueItemContributionSearchText(item: IncrementalValueItem) {
    return (item.contributionClaims ?? [])
      .map((claim) =>
        [
          claim.claimSummary,
          claim.valueHypothesis,
          claim.leadershipInterpretation,
          claim.contributionType,
          claim.attributionStrength,
          claim.realizationStatus,
          claim.confidence,
          claim.reviewCadence,
          claim.reviewOwner,
          claim.reviewNotes,
          outcomeMetricById(claim.outcomeMetricId)?.name,
          ...(claim.leadingIndicatorIds ?? []).map((id) => leadingIndicatorById(id)?.name),
          ...(claim.evidenceSignals ?? []).map((signal) =>
            [
              signal.evidenceType,
              signal.signalName,
              signal.signalSummary,
              signal.sourceLabel,
              signal.sourceSystem,
              signal.displayValue,
            ].join(' '),
          ),
        ].join(' '),
      )
      .join(' ');
  }

  private kpiSearchText(kpi: Kpi) {
    const outcome = businessOutcomeMetricForKpi(kpi);
    const indicator = leadingOperationalIndicatorForKpi(kpi);
    return [
      kpi.kpiName,
      kpi.description,
      kpi.unitOfMeasure,
      kpi.executiveFamily,
      kpi.operationalDomain,
      kpi.primaryMeasureName,
      outcome?.name,
      indicator?.name,
      indicator?.description,
    ].join(' ');
  }

  private programSearchIncludesAllTokens(program: ProgramTile, tokens: string[]) {
    const document = this.programSearchDocument(program);
    const fieldValues = (document.fields ?? []).map((field) => this.searchFieldValue(field));
    const haystack = normalizeSearchText([document.title, ...fieldValues].join(' '));
    return tokens.every((token) => haystack.includes(token));
  }

  private searchFieldValue(field: unknown) {
    if (field && typeof field === 'object' && 'value' in field) {
      return (field as LocalSearchField).value;
    }
    return field;
  }

  private categoryName(categoryId: string) {
    return (
      this.categories().find((category) => category.id === categoryId)?.categoryName ??
      'Value measure'
    );
  }

  private countReadiness(readiness: BriefingReadiness[], states: BriefingReadiness[]) {
    return readiness.filter((value) => states.includes(value)).length;
  }

  private plural(count: number, singular: string) {
    if (count === 1) {
      return singular;
    }
    if (singular.endsWith('y')) {
      return `${singular.slice(0, -1)}ies`;
    }
    return `${singular}s`;
  }

  private comparePrograms(a: ProgramTile, b: ProgramTile) {
    switch (this.sortBy) {
      case 'attention':
        return (
          this.attentionSortScore(b) - this.attentionSortScore(a) || a.name.localeCompare(b.name)
        );
      case 'upcomingValue':
        return this.upcomingCount(b.id) - this.upcomingCount(a.id) || a.name.localeCompare(b.name);
      case 'deliveredProof':
        return this.deliveredCount(b.id) - this.deliveredCount(a.id);
      case 'programName':
        return a.name.localeCompare(b.name);
      case 'readiness':
      default:
        return (
          this.readinessSortScore(b) - this.readinessSortScore(a) ||
          b.averageImpactScore - a.averageImpactScore
        );
    }
  }

  private readinessSortScore(program: ProgramTile) {
    const readiness = this.programReadiness(program);
    const scores: Record<ProgramReadinessTone, number> = {
      ready: 5,
      forecast: 4,
      evidence: 2,
      attention: 1,
      neutral: 0,
    };
    return scores[readiness.tone] ?? 0;
  }

  private attentionSortScore(program: ProgramTile) {
    const counts = this.programReadinessCounts(program.id);
    const statusAttention = ['at_risk', 'on_hold'].includes(program.status ?? 'planned') ? 3 : 0;
    return statusAttention + counts.atRisk * 2 + counts.evidenceNeeded + counts.unsupportedProof;
  }

  private businessAreaSortIndex(areaId: string) {
    const index = this.businessAreas().findIndex((area) => area.id === areaId);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  }

  private dominantMetricLabel(programs: ProgramTile[]) {
    const metricCounts = new Map<string, number>();
    for (const program of programs) {
      const label = this.programBriefing(program).topMetricLabel || 'KPI / Metric link pending';
      metricCounts.set(label, (metricCounts.get(label) ?? 0) + 1);
    }
    return (
      [...metricCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ??
      'KPI / Metric link pending'
    );
  }

  private valueItemsByTiming(timing: 'recent' | 'upcoming') {
    const storyWindow = resolveStoryWindow();
    return this.valueItems().filter(
      (item) => classifyValueTiming(item.startDate, storyWindow) === timing,
    ).length;
  }

  private blankProgramForm(): ProgramForm {
    return {
      name: '',
      objective: '',
      description: '',
      businessAreaId: '',
      ownerName: '',
      sponsorName: '',
      status: 'planned',
      strategicTheme: '',
      startDate: '2026-05-01',
      endDate: '2026-12-31',
    };
  }

  private validateProgram(form: ProgramForm) {
    const errors: ProgramFormErrors = {};
    if (!form.name.trim()) {
      errors['name'] = 'Program name is required.';
    }
    if (!form.objective?.trim()) {
      errors['objective'] = 'Objective is required.';
    }
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      errors['dateRange'] = 'Start date cannot be after target end date.';
    }
    if (form.status && !this.statusOptions.includes(form.status)) {
      errors['status'] = 'Choose a valid program state.';
    }
    return errors;
  }
}
