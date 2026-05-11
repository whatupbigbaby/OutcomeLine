import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { ScorecardKpiRollupVm } from './executive-scorecard.component';

@Component({
  selector: 'ivt-outcome-influence-summary',
  standalone: true,
  template: `
    <article class="scorecard-section">
      <div class="section-header">
        <div>
          <p class="eyebrow">Outcome Influence</p>
          <h2>Outcome Proof Summary</h2>
        </div>
        <span>Top outcome signals</span>
      </div>

      <div class="outcome-list">
        <div class="outcome-table-head" aria-hidden="true">
          <span>Outcome</span>
          <span>Signal</span>
          <span>Confidence</span>
          <span>Evidence</span>
          <span>Status</span>
        </div>
        @for (row of rows.slice(0, 4); track row.kpiId) {
          <button type="button" class="outcome-card" (click)="rowSelected.emit(row)">
            <div class="outcome-name">
              <span class="capability">{{ row.businessCapabilityLabel }}</span>
              <strong>{{ row.kpiName }}</strong>
            </div>
            <span class="signal-value">{{ row.impactLabel }}</span>
            <span>{{ row.confidenceLabel }}</span>
            <span>{{ row.evidenceStrengthLabel }}</span>
            <em>{{ row.realizationStatusLabel }}</em>
          </button>
        } @empty {
          <div class="empty-copy">
            <strong>No outcome contributions available</strong>
            <p>Add KPI / Metric links to value statements so source proof rolls up for leadership.</p>
          </div>
        }
      </div>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
        grid-column: span 5;
        min-width: 0;
      }

      .scorecard-section {
        height: 100%;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: var(--surface);
        padding: 16px;
        box-shadow: var(--shadow-sm);
      }

      .section-header {
        display: flex;
        gap: 12px;
        align-items: start;
        justify-content: space-between;
      }

      .section-header h2,
      .section-header p {
        margin: 0;
      }

      .section-header h2 {
        font-size: 1rem;
      }

      .section-header > span,
      .capability,
      .outcome-table-head,
      .outcome-card small {
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 850;
      }

      .outcome-list {
        display: grid;
        gap: 6px;
        margin-top: 12px;
      }

      .outcome-table-head,
      .outcome-card {
        display: grid;
        grid-template-columns: minmax(150px, 1.45fr) repeat(4, minmax(0, 1fr));
        gap: 10px;
        align-items: center;
        min-width: 0;
      }

      .outcome-table-head {
        padding: 0 8px;
        font-weight: 950;
        text-transform: uppercase;
      }

      .outcome-card {
        width: 100%;
        border: 1px solid transparent;
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 88%, var(--surface));
        padding: 10px;
        color: inherit;
        text-align: left;
      }

      .outcome-card:hover,
      .outcome-card:focus-visible {
        border-color: color-mix(in srgb, var(--primary) 30%, var(--line));
        outline: none;
      }

      .outcome-card strong {
        color: var(--text);
        font-size: 0.9rem;
        line-height: 1.22;
      }

      .outcome-name {
        display: grid;
        min-width: 0;
        gap: 2px;
      }

      .outcome-card span,
      .outcome-card em,
      .outcome-card strong {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .signal-value {
        color: var(--primary-strong);
        font-weight: 950;
      }

      .outcome-card em {
        width: 100%;
        max-width: 100%;
        border-radius: 999px;
        background: var(--surface);
        padding: 0.18rem 0.45rem;
        color: var(--primary-strong);
        font-size: 0.72rem;
        font-style: normal;
        font-weight: 850;
      }

      .empty-copy {
        display: grid;
        gap: 6px;
        border: 1px dashed var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 88%, var(--surface));
        padding: 12px;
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
        :host {
          grid-column: 1 / -1;
        }
      }

      @media (max-width: 760px) {
        .outcome-table-head {
          display: none;
        }

        .outcome-card {
          grid-template-columns: 1fr;
          gap: 5px;
        }
      }
    `,
  ],
})
export class OutcomeInfluenceSummaryComponent {
  @Input({ required: true }) rows: ScorecardKpiRollupVm[] = [];
  @Output() rowSelected = new EventEmitter<ScorecardKpiRollupVm>();
}
