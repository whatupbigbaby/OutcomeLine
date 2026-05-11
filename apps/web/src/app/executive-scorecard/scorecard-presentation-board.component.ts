import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type {
  ScorecardAttentionItemVm,
  ScorecardKpiRollupVm,
  ScorecardProgramRollupVm,
  ScorecardUpcomingItemVm,
  ScorecardValueItemVm,
} from './executive-scorecard.component';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';

@Component({
  selector: 'ivt-scorecard-presentation-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="presentation-dashboard-board"
      aria-label="Board-ready executive scorecard artifact"
    >
      <article class="presentation-board-card presentation-board-hero">
        <div class="presentation-board-heading">
          <div class="presentation-board-title-row">
            <p class="eyebrow">Portfolio value headline</p>
            <span>Executive Brief</span>
          </div>
          <h2>Recent and upcoming incremental value across the portfolio</h2>
          @if (headline) {
            <p class="presentation-board-interpretation">{{ headline }}</p>
          }
          @if (supportingText) {
            <p class="presentation-board-support">{{ supportingText }}</p>
          }
          @if (dateRangeLabel) {
            <small>{{ dateRangeLabel }}</small>
          }
        </div>
        <dl class="presentation-board-metrics" aria-label="Scorecard artifact summary">
          <div>
            <dt>Recent value delivered</dt>
            <dd>{{ recentDelivered.length || 'No' }}</dd>
          </div>
          <div>
            <dt>Upcoming value expected</dt>
            <dd>{{ upcomingMoments.length || 'No' }}</dd>
          </div>
          <div>
            <dt>Programs needing attention</dt>
            <dd>{{ leadershipAttention.length || 'No' }}</dd>
          </div>
          <div>
            <dt>KPI / Metric links</dt>
            <dd>{{ kpiRollups.length || 'No' }}</dd>
          </div>
        </dl>
      </article>

      <article class="presentation-board-card presentation-kpi-card">
        <div class="presentation-board-heading">
          <p class="eyebrow">Source-owned signals</p>
          <h3>KPI / Metric movement summary</h3>
        </div>
        <ul class="presentation-board-list kpi-list">
          @for (row of kpiRollups.slice(0, 3); track row.kpiId) {
            <li>
              <div class="presentation-board-topline">
                <span class="board-status" [attr.data-tone]="kpiStatusTone(row)">
                  {{ kpiStatusLabel(row) }}
                </span>
                <em>{{ valueItemLinkLabel(row) }}</em>
              </div>
              <strong>{{ row.kpiName }}</strong>
              <p>{{ row.leadershipInterpretation }}</p>
              <small>{{ row.metricDisplayValue }} / {{ sourceOwnerLabel(row) }}</small>
            </li>
          } @empty {
            <li>
              <strong>{{ briefingEmptyState('kpiMetricNoRoadmapValue').title }}</strong>
              <p>{{ briefingEmptyStateDescription('kpiMetricNoRoadmapValue') }}</p>
            </li>
          }
        </ul>
      </article>

      <article class="presentation-board-card recent-value-card">
        <div class="presentation-board-heading">
          <p class="eyebrow">Value Item proof points</p>
          <h3>Recent value delivered</h3>
        </div>
        <ul class="presentation-board-list value-list">
          @for (item of recentDelivered.slice(0, 3); track item.id) {
            <li>
              <div class="presentation-board-topline">
                <span class="board-status" data-tone="delivered">Delivered</span>
                <em>{{ item.dateLabel }}</em>
              </div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.summary }}</p>
              <small>{{ hierarchyLabel(item) }}</small>
            </li>
          } @empty {
            <li>
              <strong>{{ briefingEmptyState('programNoRecentValue').title }}</strong>
              <p>{{ briefingEmptyStateDescription('programNoRecentValue') }}</p>
            </li>
          }
        </ul>
      </article>

      <article class="presentation-board-card upcoming-value-card">
        <div class="presentation-board-heading">
          <p class="eyebrow">Next value moments</p>
          <h3>Upcoming value expected</h3>
        </div>
        <ul class="presentation-board-list value-list">
          @for (item of upcomingMoments.slice(0, 3); track item.id) {
            <li>
              <div class="presentation-board-topline">
                <span class="board-status" data-tone="upcoming">Upcoming</span>
                <em>{{ item.dateLabel }}</em>
              </div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.summary }}</p>
              <small>{{ hierarchyLabel(item) }}</small>
            </li>
          } @empty {
            <li>
              <strong>{{ briefingEmptyState('programNoUpcomingValue').title }}</strong>
              <p>{{ briefingEmptyStateDescription('programNoUpcomingValue') }}</p>
            </li>
          }
        </ul>
      </article>

      <article class="presentation-board-card attention-value-card">
        <div class="presentation-board-heading">
          <p class="eyebrow">Leadership focus</p>
          <h3>Programs needing attention</h3>
        </div>
        <ul class="presentation-board-list attention-list">
          @for (item of leadershipAttention.slice(0, 3); track item.id) {
            <li [attr.data-severity]="item.severityBand">
              <div class="presentation-board-topline">
                <span class="board-status" data-tone="decision">
                  {{ item.reasonLabel || 'Needs decision' }}
                </span>
                @if (item.dueDateLabel) {
                  <em>{{ item.dueDateLabel }}</em>
                }
              </div>
              <strong>{{ item.programName || item.title }}</strong>
              <p>{{ item.neededAction }}</p>
              <small>{{ item.title }}</small>
            </li>
          } @empty {
            <li>
              <strong>No immediate leadership decision</strong>
              <p>No Program in this view needs board action before the briefing.</p>
            </li>
          }
        </ul>
      </article>

      <div class="presentation-board-legend" aria-label="Scorecard status legend">
        <span><i data-tone="delivered"></i>Delivered</span>
        <span><i data-tone="upcoming"></i>Upcoming</span>
        <span><i data-tone="watch"></i>Watch</span>
        <span><i data-tone="decision"></i>Needs decision</span>
        <span><i data-tone="missing"></i>Missing value link</span>
      </div>
    </section>
  `,
  styles: [
    `
      .presentation-dashboard-board {
        display: grid;
        grid-template-areas:
          'hero hero hero metrics'
          'recent recent upcoming attention'
          'legend legend legend legend';
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
        align-items: stretch;
      }

      .presentation-board-card {
        display: grid;
        align-content: start;
        gap: 11px;
        min-width: 0;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: #fff;
        padding: 14px;
        box-shadow: none;
      }

      .presentation-board-hero {
        grid-area: hero;
        grid-template-columns: minmax(0, 1.28fr) minmax(300px, 0.72fr);
        align-items: stretch;
      }

      .presentation-kpi-card {
        grid-area: metrics;
      }

      .recent-value-card {
        grid-area: recent;
      }

      .upcoming-value-card {
        grid-area: upcoming;
      }

      .attention-value-card {
        grid-area: attention;
      }

      .presentation-board-heading h2,
      .presentation-board-heading h3,
      .presentation-board-heading p,
      .presentation-board-heading small {
        margin: 0;
      }

      .presentation-board-heading h2 {
        max-width: 42rem;
        margin-top: 0.18rem;
        color: var(--text);
        font-size: 1.78rem;
        line-height: 1.05;
      }

      .presentation-board-heading h3 {
        color: var(--text);
        font-size: 0.98rem;
        line-height: 1.18;
      }

      .presentation-board-title-row {
        display: flex;
        gap: 8px;
        align-items: center;
        justify-content: space-between;
      }

      .presentation-board-title-row span {
        display: inline-flex;
        min-height: 22px;
        align-items: center;
        border: 1px solid color-mix(in srgb, var(--primary) 22%, var(--line));
        border-radius: 999px;
        background: color-mix(in srgb, var(--primary) 8%, #fff);
        padding: 0.12rem 0.52rem;
        color: var(--primary-strong);
        font-size: 0.66rem;
        font-weight: 900;
        white-space: nowrap;
      }

      .presentation-board-interpretation {
        display: -webkit-box;
        max-width: 52rem;
        margin-top: 0.48rem !important;
        overflow: hidden;
        color: var(--text);
        font-size: 0.98rem;
        font-weight: 900;
        line-height: 1.28;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
      }

      .presentation-board-support {
        display: -webkit-box;
        max-width: 56rem;
        margin-top: 0.35rem !important;
        overflow: hidden;
        color: var(--muted);
        font-size: 0.82rem;
        font-weight: 760;
        line-height: 1.35;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
      }

      .presentation-board-heading small {
        display: inline-flex;
        margin-top: 0.54rem;
        color: var(--muted);
        font-size: 0.7rem;
        font-weight: 900;
      }

      .presentation-board-metrics {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin: 0;
        padding: 0;
      }

      .presentation-board-metrics div,
      .presentation-board-list li {
        display: grid;
        min-width: 0;
        border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 72%, #fff);
      }

      .presentation-board-metrics div {
        align-content: center;
        gap: 4px;
        min-height: 82px;
        padding: 10px;
      }

      .presentation-board-metrics dt {
        color: var(--muted);
        font-size: 0.62rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .presentation-board-metrics dd {
        margin: 0;
        overflow: hidden;
        color: var(--text);
        font-size: 1.62rem;
        font-weight: 950;
        line-height: 0.98;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .presentation-board-list {
        display: grid;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .recent-value-card .presentation-board-list {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .presentation-board-list li {
        align-content: start;
        gap: 5px;
        min-width: 0;
        min-height: 126px;
        padding: 9px;
      }

      .attention-list li {
        border-left: 4px solid var(--gold);
      }

      .attention-list li[data-severity='high'],
      .attention-list li[data-severity='critical'] {
        border-left-color: var(--accent);
      }

      .presentation-board-topline {
        display: flex;
        gap: 6px;
        align-items: center;
        justify-content: space-between;
        min-width: 0;
      }

      .presentation-board-topline em,
      .presentation-board-list small {
        overflow: hidden;
        color: var(--muted);
        font-size: 0.62rem;
        font-style: normal;
        font-weight: 900;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .board-status {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        min-height: 20px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: #fff;
        padding: 0.08rem 0.44rem;
        color: var(--muted);
        font-size: 0.58rem;
        font-weight: 950;
      }

      .board-status[data-tone='delivered'] {
        border-color: rgb(78 143 63 / 30%);
        background: #f4fbf2;
        color: #3f7835;
      }

      .board-status[data-tone='upcoming'] {
        border-color: rgb(52 112 168 / 30%);
        background: #f3f8fc;
        color: var(--primary-strong);
      }

      .board-status[data-tone='watch'],
      .board-status[data-tone='missing'] {
        border-color: rgb(211 155 42 / 34%);
        background: #fff9eb;
        color: #8a6218;
      }

      .board-status[data-tone='decision'] {
        border-color: rgb(196 81 61 / 30%);
        background: #fff4f1;
        color: var(--accent);
      }

      .presentation-board-list strong {
        display: -webkit-box;
        overflow: hidden;
        color: var(--text);
        font-size: 0.82rem;
        line-height: 1.22;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
      }

      .presentation-board-list p {
        display: -webkit-box;
        margin: 0;
        overflow: hidden;
        color: var(--muted);
        font-size: 0.7rem;
        font-weight: 760;
        line-height: 1.28;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
      }

      .presentation-board-list small {
        color: var(--primary-strong);
      }

      .presentation-board-legend {
        grid-area: legend;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        justify-content: center;
        border: 1px solid color-mix(in srgb, var(--line) 78%, transparent);
        border-radius: 999px;
        background: #fff;
        padding: 7px 10px;
        color: var(--muted);
        font-size: 0.66rem;
        font-weight: 900;
      }

      .presentation-board-legend span {
        display: inline-flex;
        gap: 5px;
        align-items: center;
      }

      .presentation-board-legend i {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: var(--muted);
      }

      .presentation-board-legend i[data-tone='delivered'] {
        background: var(--green);
      }

      .presentation-board-legend i[data-tone='upcoming'] {
        background: var(--primary);
      }

      .presentation-board-legend i[data-tone='watch'],
      .presentation-board-legend i[data-tone='missing'] {
        background: var(--gold);
      }

      .presentation-board-legend i[data-tone='decision'] {
        background: var(--accent);
      }

      @media (max-width: 1180px) {
        .presentation-dashboard-board {
          grid-template-areas:
            'hero'
            'metrics'
            'recent'
            'upcoming'
            'attention'
            'legend';
          grid-template-columns: 1fr;
        }

        .presentation-board-hero,
        .recent-value-card .presentation-board-list {
          grid-template-columns: 1fr;
        }
      }

      @media print {
        .presentation-board-card,
        .presentation-board-list li {
          break-inside: avoid;
          page-break-inside: avoid;
        }
      }
    `,
  ],
})
export class ScorecardPresentationBoardComponent {
  protected readonly briefingEmptyState = briefingEmptyState;
  protected readonly briefingEmptyStateDescription = briefingEmptyStateDescription;

  @Input() headline = '';
  @Input() supportingText = '';
  @Input() dateRangeLabel = '';
  @Input() recentDelivered: ScorecardValueItemVm[] = [];
  @Input() upcomingMoments: ScorecardUpcomingItemVm[] = [];
  @Input() leadershipAttention: ScorecardAttentionItemVm[] = [];
  @Input() programRollups: ScorecardProgramRollupVm[] = [];
  @Input() kpiRollups: ScorecardKpiRollupVm[] = [];

  hierarchyLabel(item: ScorecardValueItemVm | ScorecardUpcomingItemVm): string {
    return [item.programName, item.initiativeName].filter(Boolean).join(' / ');
  }

  valueItemLinkLabel(row: ScorecardKpiRollupVm): string {
    return (row.contributingValueItemsLabel || row.linkedValueItemsLabel)
      .replace(/\bproof points\b/i, 'Value Items')
      .replace(/\blinked outcomes\b/i, 'Value Items');
  }

  sourceOwnerLabel(row: ScorecardKpiRollupVm): string {
    return row.unitLabel || row.deltaLabel || 'External system of record';
  }

  kpiStatusLabel(row: ScorecardKpiRollupVm): 'Delivered' | 'Upcoming' | 'Watch' {
    if (this.hasNonZeroCount(row.atRiskLabel)) {
      return 'Watch';
    }
    if (this.hasNonZeroCount(row.forecastLabel)) {
      return 'Upcoming';
    }
    return 'Delivered';
  }

  kpiStatusTone(row: ScorecardKpiRollupVm): 'delivered' | 'upcoming' | 'watch' {
    const label = this.kpiStatusLabel(row);
    if (label === 'Watch') {
      return 'watch';
    }
    return label === 'Upcoming' ? 'upcoming' : 'delivered';
  }

  private hasNonZeroCount(label?: string): boolean {
    return !!label && !label.trim().startsWith('0 ');
  }
}
