import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  highlightSearchSegments,
  type HighlightSegment,
} from '../core/search/local-search';

export type ProgramProofPointTiming = 'recent' | 'upcoming' | 'outside' | 'at_risk';

export type ProgramProofPointRow = {
  id: string;
  title: string;
  outcomeStatement: string;
  timing: ProgramProofPointTiming;
  timingLabel: string;
  chips: string[];
  dateLabel: string;
  needsReview: boolean;
};

@Component({
  selector: 'ivt-program-proof-point-row',
  template: `
    <div
      class="value-marker-row"
      [class.needs-review]="row.needsReview"
      [class.trend-focused]="focused"
      [attr.data-timing]="row.timing"
    >
      <span class="value-marker-dot"></span>
      <div class="proof-body">
        <div class="value-marker-title-line">
          <div class="proof-title-copy">
            <strong>
              @for (segment of highlightText(row.title); track $index) {
                @if (segment.match) {
                  <mark>{{ segment.text }}</mark>
                } @else {
                  {{ segment.text }}
                }
              }
            </strong>
            @if (focused) {
              <span class="trend-source-badge">Metric movement proof</span>
            }
          </div>
          <span class="proof-timing-badge">{{ row.timingLabel }}</span>
        </div>
        <p>
          @for (segment of highlightText(row.outcomeStatement); track $index) {
            @if (segment.match) {
              <mark>{{ segment.text }}</mark>
            } @else {
              {{ segment.text }}
            }
          }
        </p>
        <div class="proof-chip-row">
          @for (chip of row.chips; track $index) {
            <span>{{ chip }}</span>
          }
        </div>
      </div>
      <div class="proof-row-actions">
        <time>{{ row.dateLabel }}</time>
        <details class="proof-action-menu">
          <summary>Manage</summary>
          <button type="button" (click)="edit.emit(row.id)">Edit proof point</button>
        </details>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }

      .value-marker-row {
        display: flex;
        align-items: start;
        justify-content: space-between;
        gap: 0.75rem;
        border: 1px solid color-mix(in srgb, var(--line) 82%, transparent);
        border-left: 4px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 70%, var(--surface));
        padding: 0.74rem;
      }

      .value-marker-dot {
        flex: 0 0 auto;
        width: 12px;
        height: 12px;
        margin-top: 0.25rem;
        border-radius: 999px;
        background: var(--muted);
      }

      .value-marker-row[data-timing='recent'] {
        border-left-color: var(--green);
      }

      .value-marker-row[data-timing='recent'] .value-marker-dot {
        background: var(--green);
      }

      .value-marker-row[data-timing='upcoming'] {
        border-left-color: var(--primary);
      }

      .value-marker-row[data-timing='upcoming'] .value-marker-dot {
        background: var(--primary);
      }

      .value-marker-row[data-timing='at_risk'] {
        border-left-color: var(--accent);
        background: color-mix(in srgb, var(--accent) 5%, var(--surface-2));
      }

      .value-marker-row[data-timing='at_risk'] .value-marker-dot {
        background: var(--accent);
      }

      .value-marker-row.needs-review {
        border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
      }

      .value-marker-row.trend-focused {
        border-color: color-mix(in srgb, var(--primary) 54%, var(--line));
        background: color-mix(in srgb, var(--primary) 7%, var(--surface-2));
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 30%, transparent);
      }

      .value-marker-row.trend-focused .value-marker-dot {
        background: var(--primary);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary) 16%, transparent);
      }

      .proof-body {
        flex: 1;
        min-width: 0;
      }

      .value-marker-title-line {
        display: flex;
        align-items: start;
        justify-content: space-between;
        gap: 0.75rem;
      }

      .value-marker-title-line strong {
        overflow-wrap: anywhere;
        color: var(--text);
      }

      mark {
        border-radius: 4px;
        background: color-mix(in srgb, var(--primary) 18%, transparent);
        color: inherit;
        padding: 0 0.08rem;
      }

      .proof-title-copy {
        display: grid;
        gap: 0.34rem;
        min-width: 0;
      }

      .proof-timing-badge,
      .trend-source-badge {
        flex: 0 0 auto;
        color: var(--muted);
        font-size: 0.7rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .trend-source-badge {
        justify-self: start;
        border: 1px solid color-mix(in srgb, var(--primary) 30%, var(--line));
        border-radius: 999px;
        background: color-mix(in srgb, var(--primary) 9%, var(--surface));
        padding: 0.17rem 0.5rem;
        color: color-mix(in srgb, var(--primary) 78%, var(--text));
        letter-spacing: 0;
        text-transform: none;
      }

      p {
        margin: 0;
        color: var(--muted);
        line-height: 1.5;
      }

      time {
        color: var(--muted);
        font-size: 0.74rem;
        font-weight: 850;
        white-space: nowrap;
      }

      .proof-row-actions {
        display: grid;
        justify-items: end;
        gap: 0.45rem;
      }

      .proof-action-menu {
        position: relative;
      }

      .proof-action-menu summary {
        display: inline-flex;
        align-items: center;
        min-height: 30px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        color: var(--text);
        padding: 0.28rem 0.58rem;
        font-size: 0.72rem;
        font-weight: 900;
        cursor: pointer;
        list-style: none;
      }

      .proof-action-menu summary::before {
        content: '...';
        letter-spacing: 1px;
      }

      .proof-action-menu summary {
        color: transparent;
        width: 34px;
        justify-content: center;
        padding: 0;
      }

      .proof-action-menu summary::before {
        color: var(--text);
      }

      .proof-action-menu summary::-webkit-details-marker {
        display: none;
      }

      .proof-action-menu summary:hover {
        border-color: color-mix(in srgb, var(--primary) 36%, var(--line));
        color: var(--primary);
      }

      .proof-action-menu[open] button {
        position: absolute;
        z-index: 4;
        top: calc(100% + 0.3rem);
        right: 0;
        min-width: 132px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        color: var(--text);
        padding: 0.46rem 0.58rem;
        box-shadow: 0 12px 28px rgb(30 35 33 / 12%);
        font-size: 0.72rem;
        font-weight: 900;
        text-align: left;
        cursor: pointer;
      }

      .proof-chip-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        justify-content: flex-start;
        gap: 0.7rem;
        margin-top: 0.45rem;
      }

      .proof-chip-row span {
        display: inline-flex;
        align-items: center;
        min-height: 28px;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 0.22rem 0.56rem;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 850;
      }

      @media (max-width: 720px) {
        .value-marker-row {
          display: grid;
          grid-template-columns: 1fr;
          justify-items: start;
        }

        .proof-row-actions {
          justify-items: start;
        }
      }
    `,
  ],
})
export class ProgramProofPointRowComponent {
  @Input({ required: true }) row!: ProgramProofPointRow;
  @Input() focused = false;
  @Input() searchQuery = '';
  @Output() edit = new EventEmitter<string>();

  protected highlightText(value: string): HighlightSegment[] {
    return highlightSearchSegments(value, this.searchQuery);
  }
}
