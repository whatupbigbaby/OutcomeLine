import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import type {
  ScorecardTimelineMarkerVm,
  ScorecardTimelineTickVm,
  ScorecardTrendPointVm,
} from './executive-scorecard.component';

@Component({
  selector: 'ivt-scorecard-timeline-support',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <section class="support-grid" aria-label="Timeline-backed value proof">
      <article class="support-card timeline-snapshot-card">
        <div class="section-header narrative-header">
          <div>
            <p class="eyebrow">Roadmap proof path</p>
            <h2>Timeline Snapshot</h2>
            <small>
              Value markers show how delivered proof, upcoming contribution, missing links, and decisions support the executive story.
            </small>
          </div>
          <span>{{ window.startDate }} to {{ window.endDate }}</span>
        </div>

        <div class="snapshot-readout" aria-label="Timeline value movement readout">
          <article data-tone="proof">
            <span>Delivered Value Proof</span>
            <strong>{{ deliveredCount() }}</strong>
            <p>recent markers already grounding the story</p>
          </article>
          <article data-tone="forecast">
            <span>Upcoming</span>
            <strong>{{ forecastCount() }}</strong>
            <p>upcoming markers to watch before review</p>
          </article>
          <article data-tone="ready">
            <span>Delivered</span>
            <strong>{{ readyCount() }}</strong>
            <p>markers with briefing-ready evidence posture</p>
          </article>
          <article data-tone="attention">
            <span>Missing Link / Decision</span>
            <strong>{{ evidenceOrSponsorCount() }}</strong>
            <p>markers that need proof, validation, or sponsor action</p>
          </article>
        </div>

        <div class="mini-timeline" aria-label="Major value moments timeline">
          <div class="mini-timeline-track">
            <div class="mini-timeline-axis" aria-hidden="true">
              @for (tick of ticks; track tick.id) {
                <span class="mini-timeline-tick" [class.major]="tick.emphasis" [style.left.%]="tick.leftPct">
                  <i></i>
                  <b>{{ tick.label }}</b>
                </span>
              }
            </div>
            @if (todayMarker) {
              <i class="today-line" [style.left.%]="todayMarker.leftPct"></i>
            }
            @for (marker of markers; track marker.id) {
              @if (interactive) {
                <button
                  type="button"
                  [class]="marker.markerType"
                  [class.highlighted]="highlightedId() === marker.id"
                  [style.left.%]="marker.leftPct"
                  [style.--marker-color]="marker.color"
                  [style.--impact-color]="marker.impactColor"
                  [style.--marker-offset.px]="marker.lane * 34"
                  (mouseenter)="highlightedId.set(marker.id)"
                  (mouseleave)="highlightedId.set(null)"
                  (focus)="highlightedId.set(marker.id)"
                  (blur)="highlightedId.set(null)"
                  (click)="markerSelected.emit(marker)"
                  title="{{ marker.sequence }}. {{ marker.postureLabel }} - {{ marker.title }} - {{ marker.dateLabel }}"
                >
                  <span>{{ marker.sequence }}</span>
                </button>
              } @else {
                <span
                  class="timeline-marker-static"
                  [class.delivered]="marker.markerType === 'delivered'"
                  [class.upcoming]="marker.markerType === 'upcoming'"
                  [class.ready_to_brief]="marker.markerType === 'ready_to_brief'"
                  [class.needs_evidence]="marker.markerType === 'needs_evidence'"
                  [class.at_risk]="marker.markerType === 'at_risk'"
                  [style.left.%]="marker.leftPct"
                  [style.--marker-color]="marker.color"
                  [style.--impact-color]="marker.impactColor"
                  [style.--marker-offset.px]="marker.lane * 34"
                  title="{{ marker.sequence }}. {{ marker.postureLabel }} - {{ marker.title }} - {{ marker.dateLabel }}"
                >
                  <span>{{ marker.sequence }}</span>
                </span>
              }
            }
          </div>
          <div class="mini-timeline-legend" aria-label="Timeline snapshot color legend">
            <span><i class="legend-axis"></i> {{ scaleLabel }}</span>
            <span><i class="legend-proof"></i> Delivered proof</span>
            <span><i class="legend-forecast"></i> Upcoming</span>
            <span><i class="legend-attention"></i> Missing link or decision</span>
            @if (overflowCount > 0) {
              <strong>+{{ overflowCount }} more value moments not shown</strong>
            }
          </div>
          <ul class="mini-timeline-table">
            @for (marker of markers; track marker.id) {
              <li
                [attr.role]="interactive ? 'button' : null"
                [attr.tabindex]="interactive ? 0 : null"
                [class.highlighted]="highlightedId() === marker.id"
                [style.--marker-color]="marker.color"
                [style.--impact-color]="marker.impactColor"
                (mouseenter)="interactive && highlightedId.set(marker.id)"
                (mouseleave)="interactive && highlightedId.set(null)"
                (focusin)="interactive && highlightedId.set(marker.id)"
                (focusout)="interactive && highlightedId.set(null)"
                (click)="interactive && markerSelected.emit(marker)"
                (keydown.enter)="interactive && markerSelected.emit(marker)"
                (keydown.space)="interactive && $event.preventDefault(); interactive && markerSelected.emit(marker)"
              >
                <em>{{ marker.sequence }}</em>
                <strong>
                  <span>{{ marker.dateLabel }}</span>
                  <small>{{ marker.postureLabel }}</small>
                </strong>
                <div>
                  <span>{{ marker.title }}</span>
                  <small>{{ marker.outcomeSummary }}</small>
                </div>
                <div>
                  <span>{{ marker.initiativeName || marker.programName }}</span>
                  <small>{{ marker.programName }}</small>
                </div>
                <span class="category-chip">{{ marker.readinessLabel }}</span>
                <span class="evidence-chip">{{ marker.evidenceLabel }}</span>
                <i class="impact-chip" title="{{ marker.impactLabel }}">Impact {{ marker.impactScore | number: '1.1-1' }}</i>
              </li>
            } @empty {
              <li class="empty-copy">
                <strong>No timeline events in selected horizon</strong>
                <p>Major value moments will appear as they are captured.</p>
              </li>
            }
          </ul>
        </div>
      </article>

      <article class="support-card trend-card">
        <div class="section-header narrative-header">
          <div>
            <p class="eyebrow">Value movement readout</p>
            <h2>Proof and forecast cadence</h2>
            <small>Delivered and forecast bars count roadmap value markers, not owned performance baselines or financial realization claims.</small>
          </div>
          <span>{{ movementSummary() }}</span>
        </div>

        <div class="proof-flow-list" aria-label="Upcoming proof points that matter">
          @for (marker of proofFlowMarkers(); track marker.id) {
            @if (interactive) {
              <button
                type="button"
                class="proof-flow-item"
                [attr.data-tone]="marker.postureKey"
                (mouseenter)="highlightedId.set(marker.id)"
                (mouseleave)="highlightedId.set(null)"
                (focus)="highlightedId.set(marker.id)"
                (blur)="highlightedId.set(null)"
                (click)="markerSelected.emit(marker)"
              >
                <span>{{ marker.postureLabel }}</span>
                <strong>{{ marker.title }}</strong>
                <p>{{ marker.storyCue }}</p>
                <small>{{ marker.dateLabel }} / {{ marker.evidenceLabel }}</small>
              </button>
            } @else {
              <article class="proof-flow-item" [attr.data-tone]="marker.postureKey">
                <span>{{ marker.postureLabel }}</span>
                <strong>{{ marker.title }}</strong>
                <p>{{ marker.storyCue }}</p>
                <small>{{ marker.dateLabel }} / {{ marker.evidenceLabel }}</small>
              </article>
            }
          } @empty {
            <div class="empty-copy">
              <strong>No proof points in focus</strong>
              <p>Value markers will appear when roadmap proof is in the selected horizon.</p>
            </div>
          }
        </div>

        <div class="trend-chart" aria-label="Delivered and forecast value marker cadence">
          @for (point of trend; track point.periodLabel) {
            <button type="button" (click)="timelineSelected.emit()" title="Open full timeline for {{ point.periodLabel }}">
              <div>
                <i class="realized" [style.height.%]="trendHeight(point.realizedValue)"></i>
                <i class="forecast" [style.height.%]="trendHeight(point.forecastValue)"></i>
              </div>
              <strong>{{ point.periodLabel }}</strong>
              <span>{{ point.deliveredCount }} proof / {{ point.forecastValue ?? 0 }} forecast</span>
            </button>
          } @empty {
            <div class="empty-copy">
              <strong>No cadence data available</strong>
              <p>Cadence appears after value markers exist in the selected window.</p>
            </div>
          }
        </div>
      </article>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .support-grid {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        gap: 12px;
      }

      .support-card {
        min-width: 0;
        min-height: 272px;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: var(--surface);
        padding: 14px;
        box-shadow: var(--shadow-sm);
      }

      .timeline-snapshot-card {
        order: 1;
        grid-column: span 8;
      }

      .trend-card {
        order: 2;
        grid-column: span 4;
        overflow: hidden;
      }

      .section-header {
        display: flex;
        gap: 12px;
        align-items: start;
        justify-content: space-between;
      }

      .section-header h2 {
        margin: 0;
        font-size: 1rem;
      }

      .narrative-header > div {
        min-width: 0;
      }

      .eyebrow {
        margin: 0 0 0.16rem;
        color: var(--primary-strong);
        font-size: 0.62rem;
        font-weight: 950;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .narrative-header small {
        display: block;
        max-width: 50rem;
        margin-top: 0.24rem;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
        line-height: 1.35;
      }

      .section-header span {
        color: var(--muted);
        font-size: 0.74rem;
        font-weight: 850;
      }

      .snapshot-readout {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin-top: 12px;
      }

      .snapshot-readout article {
        min-width: 0;
        border: 1px solid color-mix(in srgb, var(--line) 84%, transparent);
        border-left: 4px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 58%, var(--surface));
        padding: 8px 9px;
      }

      .snapshot-readout article[data-tone='proof'],
      .proof-flow-item[data-tone='delivered_proof'],
      .proof-flow-item[data-tone='ready_to_brief'] {
        border-left-color: var(--green);
      }

      .snapshot-readout article[data-tone='forecast'],
      .proof-flow-item[data-tone='forecast_contribution'] {
        border-left-color: var(--primary);
      }

      .snapshot-readout article[data-tone='attention'],
      .proof-flow-item[data-tone='needs_evidence_validation'] {
        border-left-color: var(--gold);
      }

      .proof-flow-item[data-tone='sponsor_attention'] {
        border-left-color: var(--accent);
        background: color-mix(in srgb, var(--accent) 7%, var(--surface));
      }

      .snapshot-readout span,
      .proof-flow-item span {
        display: block;
        overflow: hidden;
        color: var(--muted);
        font-size: 0.62rem;
        font-weight: 950;
        letter-spacing: 0.02em;
        text-overflow: ellipsis;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .snapshot-readout strong {
        display: block;
        margin-top: 0.18rem;
        color: var(--text);
        font-size: 1.35rem;
        line-height: 1;
      }

      .snapshot-readout p,
      .proof-flow-item p {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        margin: 0.24rem 0 0;
        color: var(--muted);
        font-size: 0.7rem;
        font-weight: 760;
        line-height: 1.28;
      }

      .proof-flow-list {
        display: grid;
        gap: 8px;
        margin-top: 12px;
      }

      .proof-flow-item {
        display: grid;
        gap: 3px;
        width: 100%;
        min-width: 0;
        border: 1px solid color-mix(in srgb, var(--line) 84%, transparent);
        border-left: 4px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 56%, var(--surface));
        color: inherit;
        padding: 8px 9px;
        text-align: left;
      }

      button.proof-flow-item {
        cursor: pointer;
      }

      button.proof-flow-item:hover,
      button.proof-flow-item:focus-visible {
        border-color: color-mix(in srgb, var(--primary) 38%, var(--line));
        outline: none;
        box-shadow: 0 8px 18px rgb(15 23 42 / 9%);
      }

      .proof-flow-item strong {
        overflow: hidden;
        color: var(--text);
        font-size: 0.78rem;
        font-weight: 930;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .proof-flow-item small {
        overflow: hidden;
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 820;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .trend-chart {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        gap: 8px;
        align-items: end;
        width: 100%;
        max-width: 100%;
        min-width: 0;
        min-height: 204px;
        margin-top: 12px;
        overflow-x: auto;
        padding-bottom: 4px;
      }

      .trend-chart button {
        display: grid;
        gap: 6px;
        width: 100%;
        min-width: 0;
        border: 0;
        background: transparent;
        color: inherit;
        padding: 0;
        text-align: center;
      }

      .trend-chart button > div {
        display: flex;
        gap: 3px;
        align-items: end;
        justify-content: center;
        height: 132px;
        border-bottom: 1px solid var(--line);
      }

      .trend-chart i {
        width: 14px;
        min-height: 5px;
        border-radius: 8px 8px 0 0;
      }

      .trend-chart .realized {
        background: var(--green);
      }

      .trend-chart .forecast {
        background: var(--primary);
      }

      .trend-chart strong {
        overflow: hidden;
        color: var(--text);
        font-size: 0.78rem;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .trend-chart span {
        overflow: hidden;
        color: var(--muted);
        font-size: 0.66rem;
        font-weight: 820;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .mini-timeline {
        display: grid;
        gap: 12px;
        margin-top: 14px;
      }

      .mini-timeline-track {
        position: relative;
        min-height: 204px;
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
        border-radius: 10px;
        background:
          linear-gradient(180deg, color-mix(in srgb, var(--surface-2) 52%, transparent), transparent),
          var(--surface);
      }

      .mini-timeline-axis {
        position: absolute;
        inset: 0 18px;
      }

      .mini-timeline-tick {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 1px;
        background: color-mix(in srgb, var(--line) 72%, transparent);
      }

      .mini-timeline-tick.major {
        background: color-mix(in srgb, var(--primary) 32%, var(--line));
      }

      .mini-timeline-tick i {
        position: absolute;
        top: 26px;
        left: -3px;
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: var(--surface);
        box-shadow: 0 0 0 1px var(--line);
      }

      .mini-timeline-tick b {
        position: absolute;
        top: 8px;
        left: 6px;
        color: var(--muted);
        font-size: 0.68rem;
        white-space: nowrap;
      }

      .mini-timeline-track button,
      .mini-timeline-track .timeline-marker-static {
        position: absolute;
        z-index: 3;
        top: calc(64px + var(--marker-offset, 0px));
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin-left: -16px;
        border: 2px solid var(--impact-color);
        border-radius: 999px;
        background: var(--marker-color);
        color: white;
        box-shadow: 0 12px 24px rgb(15 23 42 / 18%);
      }

      .mini-timeline-track button::after,
      .mini-timeline-track .timeline-marker-static::after {
        position: absolute;
        z-index: -1;
        inset: -7px;
        border: 1px solid color-mix(in srgb, var(--impact-color) 52%, transparent);
        border-radius: inherit;
        content: '';
      }

      .mini-timeline-track button.highlighted,
      .mini-timeline-track button:hover,
      .mini-timeline-track button:focus-visible {
        outline: none;
        transform: translateY(-2px);
      }

      .mini-timeline-track button span,
      .mini-timeline-track .timeline-marker-static span {
        font-size: 0.78rem;
        font-weight: 950;
      }

      .mini-timeline-track .delivered,
      .mini-timeline-track .ready_to_brief {
        background: color-mix(in srgb, var(--green) 82%, var(--marker-color));
        box-shadow: 0 12px 24px rgb(16 185 129 / 22%);
      }

      .mini-timeline-track .upcoming {
        background: color-mix(in srgb, var(--primary) 84%, var(--marker-color));
        box-shadow: 0 12px 24px rgb(15 143 132 / 20%);
      }

      .mini-timeline-track .needs_evidence {
        background: color-mix(in srgb, var(--gold) 84%, var(--marker-color));
        box-shadow: 0 12px 24px rgb(217 119 6 / 20%);
      }

      .mini-timeline-track .at_risk {
        background: color-mix(in srgb, var(--accent) 84%, var(--marker-color));
        box-shadow: 0 12px 24px rgb(225 29 72 / 20%);
      }

      .mini-timeline-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }

      .mini-timeline-legend span,
      .mini-timeline-legend strong {
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 850;
      }

      .mini-timeline-legend strong {
        color: var(--primary-strong);
      }

      .mini-timeline-legend i {
        display: inline-block;
        width: 10px;
        height: 10px;
        margin-right: 4px;
        border-radius: 999px;
        vertical-align: -1px;
      }

      .legend-axis {
        background: var(--line);
      }

      .legend-proof {
        background: var(--green);
      }

      .legend-forecast {
        background: var(--primary);
      }

      .legend-attention {
        background: linear-gradient(135deg, var(--gold), var(--accent));
      }

      .mini-timeline-table {
        display: grid;
        gap: 5px;
        max-height: 220px;
        overflow-y: auto;
        padding: 0;
      }

      .mini-timeline-table li {
        display: grid;
        grid-template-columns: 26px minmax(68px, 0.42fr) minmax(0, 1.2fr) minmax(0, 0.75fr) minmax(86px, 0.56fr) minmax(94px, 0.62fr) 72px;
        gap: 8px;
        align-items: center;
        border: 1px solid color-mix(in srgb, var(--line) 82%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 62%, var(--surface));
        padding: 6px 7px;
      }

      .mini-timeline-table li.highlighted {
        border-color: var(--marker-color);
      }

      .mini-timeline-table li em {
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        border-radius: 999px;
        background: var(--marker-color);
        color: white;
        font-style: normal;
        font-weight: 950;
      }

      .mini-timeline-table li > strong,
      .mini-timeline-table li > div {
        display: grid;
        gap: 1px;
        min-width: 0;
      }

      .mini-timeline-table li strong,
      .mini-timeline-table li span,
      .mini-timeline-table li small {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .mini-timeline-table li strong,
      .mini-timeline-table li div > span {
        color: var(--text);
        font-size: 0.75rem;
        font-weight: 900;
      }

      .mini-timeline-table li small {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 760;
      }

      .category-chip,
      .evidence-chip,
      .impact-chip {
        border-radius: 999px;
        background: color-mix(in srgb, var(--surface) 84%, var(--surface-2));
        padding: 0.18rem 0.4rem;
        font-size: 0.68rem;
        font-style: normal;
        font-weight: 900;
      }

      .evidence-chip {
        color: var(--primary-strong);
      }

      .impact-chip {
        display: inline-grid;
        min-width: 62px;
        height: 24px;
        place-content: center;
        border: 2px solid var(--impact-color);
        padding: 0 0.34rem;
        color: var(--impact-color);
      }

      .today-line {
        position: absolute;
        z-index: 2;
        top: 34px;
        bottom: 18px;
        width: 2px;
        background: var(--accent);
      }

      .empty-copy {
        border: 1px dashed var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 62%, var(--surface));
        padding: 12px;
      }

      :host-context(.presentation-scorecard) .support-grid {
        gap: 8px;
      }

      :host-context(.presentation-scorecard) .timeline-snapshot-card {
        grid-column: 1 / -1;
        min-height: 312px;
      }

      :host-context(.presentation-scorecard) .trend-card {
        display: none;
      }

      :host-context(.presentation-scorecard) button,
      :host-context(.presentation-scorecard) [role='button'],
      :host-context(.capture-safe) button,
      :host-context(.capture-safe) [role='button'] {
        cursor: default;
        pointer-events: none;
      }

      :host-context(.presentation-scorecard) .mini-timeline {
        grid-template-columns: minmax(0, 1.2fr) minmax(420px, 0.85fr);
        align-items: start;
      }

      :host-context(.presentation-scorecard) .mini-timeline-track {
        min-height: 236px;
      }

      :host-context(.presentation-scorecard) .snapshot-readout {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .empty-copy strong,
      .empty-copy p {
        margin: 0;
      }

      .empty-copy p {
        color: var(--muted);
        font-size: 0.82rem;
      }

      @media (max-width: 1180px) {
        .support-card {
          grid-column: 1 / -1;
        }

        .snapshot-readout {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 760px) {
        .snapshot-readout {
          grid-template-columns: 1fr;
        }

        .mini-timeline-table li {
          grid-template-columns: 1fr;
        }

        .mini-timeline-track {
          display: none;
        }
      }
    `,
  ],
})
export class ScorecardTimelineSupportComponent {
  @Input({ required: true }) trend: ScorecardTrendPointVm[] = [];
  @Input({ required: true }) markers: ScorecardTimelineMarkerVm[] = [];
  @Input({ required: true }) ticks: ScorecardTimelineTickVm[] = [];
  @Input({ required: true }) window: { startDate: string; endDate: string } = {
    startDate: '',
    endDate: '',
  };
  @Input() overflowCount = 0;
  @Input() scaleLabel = '';
  @Input() interactive = true;
  @Input() todayMarker?: ScorecardTimelineMarkerVm;
  @Output() markerSelected = new EventEmitter<ScorecardTimelineMarkerVm>();
  @Output() timelineSelected = new EventEmitter<void>();

  protected readonly highlightedId = signal<string | null>(null);

  protected trendHeight(value: number | undefined) {
    const max = Math.max(1, ...this.trend.map((point) => Math.max(point.realizedValue ?? 0, point.forecastValue ?? 0)));
    return Math.max(5, ((value ?? 0) / max) * 100);
  }

  protected deliveredCount() {
    return this.markers.filter((marker) => marker.postureKey === 'delivered_proof').length;
  }

  protected forecastCount() {
    return this.markers.filter((marker) => marker.postureKey === 'forecast_contribution').length;
  }

  protected readyCount() {
    return this.markers.filter((marker) => marker.postureKey === 'ready_to_brief').length;
  }

  protected evidenceOrSponsorCount() {
    return this.markers.filter(
      (marker) =>
        marker.postureKey === 'needs_evidence_validation' ||
        marker.postureKey === 'sponsor_attention',
    ).length;
  }

  protected movementSummary() {
    const delivered = this.deliveredCount();
    const forecast = this.forecastCount();
    if (!this.markers.length) {
      return 'No value markers in horizon';
    }
    if (delivered && forecast) {
      return `${delivered} proof / ${forecast} forecast`;
    }
    if (delivered) {
      return `${delivered} proof point${delivered === 1 ? '' : 's'}`;
    }
    return `${forecast} forecast contribution${forecast === 1 ? '' : 's'}`;
  }

  protected proofFlowMarkers() {
    const postureRank: Record<ScorecardTimelineMarkerVm['postureKey'], number> = {
      sponsor_attention: 0,
      needs_evidence_validation: 1,
      ready_to_brief: 2,
      forecast_contribution: 3,
      delivered_proof: 4,
    };
    return [...this.markers]
      .sort(
        (a, b) =>
          postureRank[a.postureKey] - postureRank[b.postureKey] ||
          a.date.localeCompare(b.date) ||
          a.title.localeCompare(b.title),
      )
      .slice(0, 5);
  }
}
