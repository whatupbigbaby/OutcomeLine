import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type {
  ExecutiveKpiMetricSummaryVm,
  ExecutivePortfolioSummaryVm,
  ExecutiveProgramCardVm,
  ExecutiveStatusTone,
  ExecutiveValueItemCardVm,
} from '../core/executive-briefing-view-model';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';

export type PortfolioValueItemVm = ExecutiveValueItemCardVm;
export type PortfolioProgramStatusTone = ExecutiveStatusTone;
export type PortfolioProgramCardVm = ExecutiveProgramCardVm;
export type PortfolioMetricSummaryVm = ExecutiveKpiMetricSummaryVm;
export type PortfolioLandingVm = ExecutivePortfolioSummaryVm;

@Component({
  selector: 'ivt-portfolio-landing',
  imports: [RouterLink],
  template: `
    <section class="portfolio-landing" aria-label="Portfolio value briefing">
      <header class="portfolio-landing-hero">
        <div>
          <p class="eyebrow">Portfolio</p>
          <h2>Recent and upcoming incremental value across the portfolio</h2>
          <p class="portfolio-brief-subtitle">
            What changed, what is next, and where leadership should focus.
          </p>
          <div class="portfolio-hierarchy-hint" aria-label="Executive hierarchy">
            <span>Portfolio</span>
            <i>></i>
            <span>Program</span>
            <i>></i>
            <span>Initiative</span>
            <i>></i>
            <span>Value Item</span>
            <i>></i>
            <span>KPI / Metric</span>
          </div>
          <p class="portfolio-interpretation">
            <strong>Executive interpretation</strong>
            {{ portfolio.summary }}
          </p>
          <small>{{ portfolio.headline }} - {{ portfolio.dateRangeLabel }}</small>
        </div>
        <div class="portfolio-headline-counts" aria-label="Portfolio value counts">
          <span>
            <strong>{{ portfolio.recentCountLabel }}</strong>
            <small>Value landed</small>
          </span>
          <span>
            <strong>{{ portfolio.upcomingCountLabel }}</strong>
            <small>Value coming</small>
          </span>
          <span>
            <strong>{{ portfolio.programCountLabel }}</strong>
            <small>Programs in review</small>
          </span>
        </div>
      </header>

      <div class="portfolio-dashboard-grid">
        <section class="portfolio-panel portfolio-value-panel" aria-label="What landed recently">
          <div class="portfolio-section-heading">
            <p class="eyebrow">What landed recently</p>
            <h3>Top recent Value Items</h3>
          </div>
          <ul class="portfolio-value-list">
            @for (item of portfolio.recentDelivered.slice(0, 3); track item.id) {
              <li>
                <button
                  type="button"
                  class="portfolio-value-card executive-card executive-card--compact executive-card--interactive"
                  [attr.data-status]="item.statusTone"
                  (click)="valueSelected.emit(item)"
                >
                  <div class="executive-card-header">
                    <div class="executive-card-identity">
                      <span class="executive-card-eyebrow">Value Item / {{ item.timingLabel }}</span>
                      <strong class="executive-card-title">{{ item.title }}</strong>
                    </div>
                    <span class="executive-card-status" [attr.data-status]="item.statusTone">
                      {{ item.statusLabel }}
                    </span>
                  </div>
                  <p class="executive-card-business-value">{{ item.businessValueStatement }}</p>
                  <p class="executive-card-consequence">
                    <span>Business consequence</span>
                    {{ item.whyItMatters }}
                  </p>
                  <div class="executive-card-cues">
                    <span class="executive-card-cue">
                      <span>Landed</span>
                      <strong>{{ item.dateLabel }}</strong>
                    </span>
                    <span class="executive-card-cue">
                      <span>Source-owned KPI / Metric</span>
                      <strong>{{ item.kpiMetricLabel }}</strong>
                    </span>
                    <span class="executive-card-cue executive-card-cue--wide">
                      <span>Program / Initiative</span>
                      <strong>{{ item.parentProgramName }} / {{ item.parentInitiativeName }}</strong>
                    </span>
                  </div>
                  @if (item.leadershipAttention) {
                    <small class="portfolio-attention-note executive-card-attention">
                      <span>Leadership attention</span>
                      {{ item.leadershipAttention }}
                    </small>
                  }
                </button>
              </li>
            } @empty {
              <li class="portfolio-empty-copy">
                <strong>{{ briefingEmptyState('programNoRecentValue').title }}</strong>
                <p>{{ briefingEmptyStateDescription('programNoRecentValue') }}</p>
              </li>
            }
          </ul>
        </section>

        <section class="portfolio-panel portfolio-value-panel" aria-label="What is coming next">
          <div class="portfolio-section-heading">
            <p class="eyebrow">What is coming next</p>
            <h3>Top upcoming Value Items</h3>
          </div>
          <ul class="portfolio-value-list">
            @for (item of portfolio.upcomingValue.slice(0, 3); track item.id) {
              <li>
                <button
                  type="button"
                  class="portfolio-value-card executive-card executive-card--compact executive-card--interactive"
                  [attr.data-status]="item.statusTone"
                  (click)="valueSelected.emit(item)"
                >
                  <div class="executive-card-header">
                    <div class="executive-card-identity">
                      <span class="executive-card-eyebrow">Value Item / {{ item.timingLabel }}</span>
                      <strong class="executive-card-title">{{ item.title }}</strong>
                    </div>
                    <span class="executive-card-status" [attr.data-status]="item.statusTone">
                      {{ item.statusLabel }}
                    </span>
                  </div>
                  <p class="executive-card-business-value">{{ item.businessValueStatement }}</p>
                  <p class="executive-card-consequence">
                    <span>Expected business consequence</span>
                    {{ item.whyItMatters }}
                  </p>
                  <div class="executive-card-cues">
                    <span class="executive-card-cue">
                      <span>Expected</span>
                      <strong>{{ item.dateLabel }}</strong>
                    </span>
                    <span class="executive-card-cue">
                      <span>Source-owned KPI / Metric</span>
                      <strong>{{ item.kpiMetricLabel }}</strong>
                    </span>
                    <span class="executive-card-cue executive-card-cue--wide">
                      <span>Program / Initiative</span>
                      <strong>{{ item.parentProgramName }} / {{ item.parentInitiativeName }}</strong>
                    </span>
                  </div>
                  @if (item.leadershipAttention) {
                    <small class="portfolio-attention-note executive-card-attention">
                      <span>Leadership attention</span>
                      {{ item.leadershipAttention }}
                    </small>
                  }
                </button>
              </li>
            } @empty {
              <li class="portfolio-empty-copy">
                <strong>{{ briefingEmptyState('programNoUpcomingValue').title }}</strong>
                <p>{{ briefingEmptyStateDescription('programNoUpcomingValue') }}</p>
              </li>
            }
          </ul>
        </section>
      </div>

      <div class="portfolio-lower-grid">
        <section
          class="portfolio-panel portfolio-attention-panel"
          aria-label="Where leadership should focus"
        >
          <div class="portfolio-section-heading">
            <p class="eyebrow">Where leadership should focus</p>
            <h3>Decision points before the next review</h3>
          </div>

          <ul class="portfolio-program-list">
            @for (program of leadershipFocusPrograms(); track program.programId) {
              <li>
                <article
                  class="portfolio-program-card executive-card"
                  [attr.data-status]="program.statusTone"
                >
                  <a [routerLink]="['/programs', program.programId]">
                    <div class="portfolio-program-card-top executive-card-header">
                      <div class="executive-card-identity">
                        <span class="executive-card-eyebrow">Program / {{ program.businessAreaName }}</span>
                        <h4 class="executive-card-title">{{ program.programName }}</h4>
                      </div>
                      <strong class="executive-card-status" [attr.data-status]="program.statusTone">
                        {{ program.statusLabel }}
                      </strong>
                    </div>
                    <p class="portfolio-program-story executive-card-business-value">
                      {{ program.valueStory }}
                    </p>
                    <dl class="portfolio-program-facts executive-card-cues">
                      <div class="executive-card-cue">
                        <dt>Top Initiative</dt>
                        <dd>{{ program.topActiveInitiativeName }}</dd>
                      </div>
                      <div class="executive-card-cue">
                        <dt>Recent value</dt>
                        <dd>{{ program.recentValueStory }}</dd>
                      </div>
                      <div class="executive-card-cue">
                        <dt>Next value</dt>
                        <dd>{{ program.nextValueStory }}</dd>
                      </div>
                      <div class="wide executive-card-cue executive-card-cue--wide">
                        <dt>Top KPI / Metric</dt>
                        <dd>{{ program.topMetricLabel }}</dd>
                      </div>
                    </dl>
                    <p class="portfolio-program-why executive-card-consequence">
                      <span>Why it matters</span>
                      {{ program.whyItMatters }}
                    </p>
                    <p class="portfolio-program-attention executive-card-attention">
                      <span>Decision read</span>
                      {{ leadershipFocusCopy(program) }}
                    </p>
                  </a>
                </article>
              </li>
            } @empty {
              <li>
                <div class="portfolio-empty-copy">
                  <strong>No immediate leadership decision needed</strong>
                  <p>Current Programs have visible value without a decision point in this view.</p>
                </div>
              </li>
            }
          </ul>
        </section>

        <section
          class="portfolio-panel portfolio-metric-panel"
          aria-label="Source-owned KPI / Metric movement"
        >
          <div class="portfolio-section-heading">
            <p class="eyebrow">Source-owned KPI / Metric movement</p>
            <h3>Metric relationships supported by Value Items</h3>
          </div>

          <ul class="portfolio-metric-list">
            @for (metric of portfolio.metricSummaries.slice(0, 3); track metric.metricLabel) {
              <li>
                <article
                  class="portfolio-metric-card executive-card"
                  [attr.data-status]="metric.statusTone"
                >
                  <div class="portfolio-metric-card-top executive-card-header">
                    <div class="executive-card-identity">
                      <span class="executive-card-eyebrow">KPI / Metric</span>
                      <strong class="executive-card-title">{{ metric.metricLabel }}</strong>
                    </div>
                    <span class="executive-card-status" [attr.data-status]="metric.statusTone">
                      {{ metric.statusLabel }}
                    </span>
                  </div>
                  <p class="executive-card-business-value">{{ metric.interpretation }}</p>
                  <p class="portfolio-metric-interpretation executive-card-consequence">
                    <span>Source-owned read</span>
                    {{ metric.supportText }}
                  </p>
                  <dl class="executive-card-cues">
                    <div class="executive-card-cue">
                      <dt>Linked Value Items</dt>
                      <dd>{{ metric.linkedValueItemCount }}</dd>
                    </div>
                    <div class="executive-card-cue">
                      <dt>Recent value</dt>
                      <dd>{{ metric.recentValueItemCount }}</dd>
                    </div>
                    <div class="executive-card-cue">
                      <dt>Upcoming value</dt>
                      <dd>{{ metric.upcomingValueItemCount }}</dd>
                    </div>
                  </dl>
                  <small>{{ metric.movementLabel }} through {{ metric.primaryProgramName }}</small>
                </article>
              </li>
            } @empty {
              <li>
                <div class="portfolio-empty-copy">
                  <strong>No KPI / Metric link is ready in this view</strong>
                  <p>Keep the value story at Program, Initiative, and Value Item level until a metric link is supported.</p>
                </div>
              </li>
            }
          </ul>
        </section>
      </div>
    </section>
  `,
  styles: [
    `
      .portfolio-landing {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        gap: 16px;
        align-items: stretch;
      }

      .portfolio-landing-hero,
      .portfolio-panel {
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        box-shadow: var(--shadow-sm);
      }

      .portfolio-landing-hero {
        grid-column: 1 / -1;
        display: grid;
        grid-template-columns: minmax(0, 1.48fr) minmax(240px, 0.58fr);
        gap: 22px;
        align-items: center;
        border-color: color-mix(in srgb, var(--primary) 22%, var(--line));
        background:
          linear-gradient(135deg, color-mix(in srgb, var(--primary) 8%, transparent), transparent 58%),
          var(--surface);
        padding: 22px 24px;
      }

      .portfolio-landing-hero h2,
      .portfolio-landing-hero p,
      .portfolio-section-heading h3,
      .portfolio-section-heading p,
      .portfolio-program-card h4,
      .portfolio-program-card p,
      .portfolio-program-card dl,
      .portfolio-metric-card p,
      .portfolio-metric-card dl {
        margin: 0;
      }

      .portfolio-landing-hero h2 {
        max-width: 960px;
        color: var(--text);
        font-size: clamp(2rem, 2.35vw, 2.72rem);
        line-height: 1.02;
      }

      .portfolio-landing-hero p {
        max-width: 920px;
        margin-top: 0.7rem;
        color: var(--muted);
        font-size: 1rem;
        font-weight: 750;
        line-height: 1.45;
      }

      .portfolio-brief-subtitle {
        color: var(--text) !important;
        font-size: 1.04rem !important;
        font-weight: 900 !important;
      }

      .portfolio-hierarchy-hint {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 0.85rem;
      }

      .portfolio-hierarchy-hint span,
      .portfolio-hierarchy-hint i {
        display: inline-flex;
        align-items: center;
        min-height: 26px;
        font-size: 0.72rem;
        font-style: normal;
        font-weight: 950;
      }

      .portfolio-hierarchy-hint span {
        border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
        border-radius: 999px;
        background: color-mix(in srgb, var(--surface) 72%, var(--surface-2));
        padding: 0.22rem 0.55rem;
        color: var(--text);
      }

      .portfolio-hierarchy-hint i {
        color: var(--muted);
      }

      .portfolio-interpretation strong {
        display: block;
        margin-bottom: 0.22rem;
        color: var(--text);
        font-size: 0.72rem;
        font-weight: 950;
        letter-spacing: 0;
        text-transform: uppercase;
      }

      .portfolio-landing-hero small {
        display: inline-flex;
        margin-top: 0.72rem;
        color: var(--muted);
        font-weight: 850;
      }

      .portfolio-headline-counts {
        display: grid;
        gap: 9px;
        align-self: stretch;
      }

      .portfolio-headline-counts span {
        display: grid;
        gap: 2px;
        align-content: center;
        border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 5%, var(--surface-2));
        padding: 0.76rem 0.86rem;
      }

      .portfolio-headline-counts strong {
        color: var(--text);
        font-size: 1.25rem;
        line-height: 1;
      }

      .portfolio-headline-counts small {
        margin: 0;
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 850;
        text-transform: uppercase;
      }

      .portfolio-dashboard-grid,
      .portfolio-lower-grid {
        display: contents;
      }

      .portfolio-value-panel,
      .portfolio-attention-panel {
        grid-column: span 4;
      }

      .portfolio-metric-panel {
        grid-column: 1 / -1;
      }

      .portfolio-panel {
        display: grid;
        align-content: start;
        gap: 13px;
        min-width: 0;
        padding: 15px;
      }

      .portfolio-section-heading {
        display: grid;
        gap: 2px;
      }

      .portfolio-section-heading h3 {
        color: var(--text);
        font-size: 1.08rem;
      }

      .portfolio-value-list,
      .portfolio-program-list,
      .portfolio-metric-list {
        display: grid;
        grid-auto-rows: 1fr;
        gap: 9px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .portfolio-value-list li,
      .portfolio-program-list li,
      .portfolio-metric-list li {
        display: grid;
        min-width: 0;
      }

      .portfolio-value-list button,
      .portfolio-empty-copy {
        display: grid;
        width: 100%;
        height: 100%;
        gap: 6px;
        min-height: 132px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.78rem;
        color: inherit;
        text-align: left;
      }

      .portfolio-value-list button {
        cursor: pointer;
      }

      .portfolio-value-list button:hover,
      .portfolio-value-list button:focus-visible,
      .portfolio-program-card a:hover,
      .portfolio-program-card a:focus-visible {
        border-color: color-mix(in srgb, var(--primary) 36%, var(--line));
        box-shadow: 0 10px 22px rgb(15 23 42 / 0.07);
        outline: none;
      }

      .portfolio-value-list span {
        color: var(--primary);
        font-size: 0.72rem;
        font-weight: 950;
      }

      .portfolio-value-list strong,
      .portfolio-empty-copy strong {
        color: var(--text);
        font-size: 0.95rem;
        line-height: 1.18;
      }

      .portfolio-value-list p,
      .portfolio-value-list em,
      .portfolio-empty-copy p {
        margin: 0;
        color: var(--muted);
        font-size: 0.82rem;
        font-weight: 700;
        line-height: 1.35;
      }

      .portfolio-value-list em {
        color: var(--text-soft);
        font-size: 0.76rem;
        font-style: normal;
        font-weight: 780;
      }

      .portfolio-value-list small {
        color: var(--text);
        font-weight: 850;
      }

      .portfolio-attention-note {
        color: #9a3412;
      }

      .portfolio-program-card,
      .portfolio-metric-card {
        overflow: hidden;
        border: 1px solid var(--line);
        border-top: 4px solid var(--primary);
        border-radius: 8px;
        background: var(--surface-2);
      }

      .portfolio-program-card[data-status='watch'],
      .portfolio-program-card[data-status='upcoming'],
      .portfolio-metric-card[data-status='watch'],
      .portfolio-metric-card[data-status='upcoming'] {
        border-top-color: var(--gold);
      }

      .portfolio-program-card[data-status='decision'],
      .portfolio-program-card[data-status='missing'],
      .portfolio-metric-card[data-status='decision'],
      .portfolio-metric-card[data-status='missing'] {
        border-top-color: var(--accent);
      }

      .portfolio-program-card[data-status='delivered'],
      .portfolio-metric-card[data-status='delivered'] {
        border-top-color: color-mix(in srgb, var(--primary) 75%, #16a34a);
      }

      .portfolio-program-card a {
        display: grid;
        height: 100%;
        gap: 10px;
        min-height: 188px;
        border: 1px solid transparent;
        padding: 0.9rem;
        color: inherit;
        text-decoration: none;
      }

      .portfolio-metric-card {
        display: grid;
        gap: 10px;
        min-height: 184px;
        padding: 0.9rem;
      }

      .portfolio-program-card-top,
      .portfolio-metric-card-top {
        display: flex;
        justify-content: space-between;
        gap: 10px;
      }

      .portfolio-program-card-top span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .portfolio-program-card h4,
      .portfolio-metric-card-top strong {
        margin-top: 0.12rem;
        color: var(--text);
        font-size: 1rem;
        line-height: 1.16;
      }

      .portfolio-program-card-top strong,
      .portfolio-metric-card-top span {
        align-self: flex-start;
        flex: 0 0 auto;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        padding: 0.28rem 0.54rem;
        color: var(--text);
        font-size: 0.7rem;
        font-weight: 950;
      }

      .portfolio-program-story,
      .portfolio-program-why,
      .portfolio-program-attention,
      .portfolio-program-status,
      .portfolio-metric-card p,
      .portfolio-metric-card small {
        color: var(--muted);
        font-size: 0.84rem;
        font-weight: 750;
        line-height: 1.36;
      }

      .portfolio-program-why,
      .portfolio-program-attention,
      .portfolio-metric-interpretation {
        margin: 0;
        border: 1px solid color-mix(in srgb, var(--primary) 14%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 5%, var(--surface));
        color: var(--text);
        padding: 0.5rem 0.58rem;
        font-size: 0.78rem;
        font-weight: 780;
      }

      .portfolio-program-attention {
        border-color: color-mix(in srgb, #b45309 24%, var(--line));
        background: color-mix(in srgb, #f59e0b 8%, var(--surface));
        color: #7c2d12;
      }

      .portfolio-program-facts,
      .portfolio-metric-card dl {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }

      .portfolio-metric-card dl {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .portfolio-program-facts div,
      .portfolio-metric-card dl div {
        display: grid;
        gap: 2px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        padding: 0.54rem;
      }

      .portfolio-program-facts .wide {
        grid-column: 1 / -1;
      }

      .portfolio-program-facts dt,
      .portfolio-metric-card dt {
        color: var(--muted);
        font-size: 0.64rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .portfolio-program-facts dd,
      .portfolio-metric-card dd {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        margin: 0;
        color: var(--text);
        font-size: 0.86rem;
        font-weight: 900;
      }

      .portfolio-program-status,
      .portfolio-metric-card small {
        margin-top: auto;
      }

      .portfolio-value-list .executive-card-eyebrow,
      .portfolio-program-card .executive-card-eyebrow,
      .portfolio-metric-card .executive-card-eyebrow {
        color: var(--primary);
        font-size: 0.66rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .portfolio-metric-card-top .executive-card-eyebrow {
        align-self: auto;
        border: 0;
        border-radius: 0;
        background: transparent;
        padding: 0;
      }

      .portfolio-value-list .executive-card-status,
      .portfolio-program-card .executive-card-status,
      .portfolio-metric-card .executive-card-status {
        color: var(--muted);
        font-size: 0.72rem;
      }

      .portfolio-value-list .executive-card-business-value,
      .portfolio-program-card .executive-card-business-value,
      .portfolio-metric-card .executive-card-business-value {
        color: var(--text);
        font-weight: 850;
      }

      .portfolio-value-list .executive-card-consequence,
      .portfolio-value-list .executive-card-attention,
      .portfolio-program-card .executive-card-consequence,
      .portfolio-program-card .executive-card-attention,
      .portfolio-metric-card .executive-card-consequence {
        color: var(--text);
      }

      .portfolio-value-list .executive-card-cue span,
      .portfolio-program-facts .executive-card-cue dt,
      .portfolio-metric-card .executive-card-cue dt {
        color: var(--muted);
      }

      @media (max-width: 1180px) {
        .portfolio-value-panel {
          grid-column: span 6;
        }

        .portfolio-attention-panel,
        .portfolio-metric-panel {
          grid-column: 1 / -1;
        }

        .portfolio-program-list {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 980px) {
        .portfolio-landing-hero {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 760px) {
        .portfolio-value-panel,
        .portfolio-attention-panel,
        .portfolio-metric-panel {
          grid-column: 1 / -1;
        }

        .portfolio-program-list {
          grid-template-columns: 1fr;
        }

        .portfolio-landing-hero {
          padding: 18px;
        }
      }
    `,
  ],
})
export class PortfolioLandingComponent {
  protected readonly briefingEmptyState = briefingEmptyState;
  protected readonly briefingEmptyStateDescription = briefingEmptyStateDescription;

  @Input({ required: true }) portfolio!: PortfolioLandingVm;
  @Output() valueSelected = new EventEmitter<PortfolioValueItemVm>();

  protected leadershipFocusPrograms(): PortfolioProgramCardVm[] {
    return (this.portfolio.attentionPrograms ?? [])
      .filter((program) => {
        const needsLeadershipRead =
          program.statusTone === 'decision' ||
          program.statusTone === 'missing' ||
          program.statusTone === 'watch';
        return needsLeadershipRead && Boolean(program.leadershipAttention || program.statusReason);
      })
      .slice(0, 3);
  }

  protected leadershipFocusCopy(program: PortfolioProgramCardVm): string {
    if (program.statusTone === 'decision') {
      return 'Decide the next leadership action before this Program is used in the review.';
    }

    if (program.statusTone === 'missing') {
      return 'Assign an owner to close the source-owned KPI / Metric link before briefing.';
    }

    if (program.statusTone === 'watch') {
      return 'Confirm timing and source support so leadership can rely on this read.';
    }

    return program.leadershipAttention || program.statusReason;
  }
}
