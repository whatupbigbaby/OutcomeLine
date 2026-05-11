import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { BriefingReadiness } from '@value-trak/types';
import type { ScorecardBriefingQueueItemVm } from './executive-scorecard.component';

type BriefingGroup = {
  key: BriefingReadiness;
  label: string;
  items: ScorecardBriefingQueueItemVm[];
};

@Component({
  selector: 'ivt-executive-briefing-queue',
  standalone: true,
  template: `
    <article class="queue-section">
      <div class="section-header">
        <div>
          <p class="eyebrow">Benefit review</p>
          <h2>Review readiness</h2>
        </div>
        <span>{{ readyCount() }} ready / {{ actionCount() }} need action</span>
      </div>

      <div class="queue-groups">
        @if (items.length) {
          @for (group of groups(); track group.key) {
            @if (group.items.length) {
              <section class="queue-group" [attr.data-readiness]="group.key">
                <div class="queue-group-heading">
                  <h3>{{ group.label }}</h3>
                  <span>{{ group.items.length }} value stories</span>
                </div>
                @for (item of group.items; track item.id) {
                  <article class="queue-card">
                    <div class="queue-card-main">
                      <div class="queue-card-topline">
                        <span>{{ item.outcomeName }}</span>
                        <em>{{ item.readinessLabel }}</em>
                      </div>
                      <strong>{{ item.claimSummary }}</strong>
                      <p>{{ item.recommendedTalkingPoint }}</p>
                    </div>
                    <div class="queue-chip-row">
                      <em>{{ item.programName }}</em>
                      <em>{{ item.realizationStatusLabel }}</em>
                      <em>{{ item.attributionLabel }}</em>
                      <em>{{ item.confidenceLabel }}</em>
                      <em>{{ item.reviewStateLabel }}</em>
                    </div>
                    <small>{{ item.strongestEvidenceLabel }}</small>
                    <strong class="next-action">{{ item.nextAction }}</strong>
                    <button type="button" (click)="recordReview.emit(item)">Record Realization Review</button>
                  </article>
                }
              </section>
            }
          }
        } @else {
          <div class="empty-copy">
            <strong>No briefing value links available</strong>
            <p>Link proof points to business outcomes and add source proof to prepare executive briefing stories.</p>
          </div>
        }
      </div>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
        grid-column: span 6;
        min-width: 0;
      }

      .queue-section {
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
      .section-header p,
      .queue-card p {
        margin: 0;
      }

      .section-header h2 {
        font-size: 1rem;
      }

      .section-header > span,
      .queue-card-main span,
      .queue-card small,
      .queue-card-topline em,
      .queue-group-heading span {
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 850;
      }

      .queue-groups {
        display: grid;
        gap: 10px;
        margin-top: 12px;
      }

      .queue-group {
        display: grid;
        gap: 8px;
      }

      .queue-group-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .queue-group h3 {
        margin: 0;
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .queue-card {
        display: grid;
        gap: 8px;
        border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 88%, var(--surface));
        padding: 10px;
      }

      .queue-group[data-readiness='ready'] .queue-card {
        border-color: color-mix(in srgb, var(--primary) 32%, var(--line));
      }

      .queue-group[data-readiness='at_risk'] .queue-card,
      .queue-group[data-readiness='needs_evidence'] .queue-card {
        border-color: color-mix(in srgb, var(--accent) 28%, var(--line));
      }

      .queue-card-main {
        display: grid;
        gap: 5px;
      }

      .queue-card-topline {
        display: flex;
        gap: 8px;
        align-items: start;
        justify-content: space-between;
      }

      .queue-card-topline em {
        width: max-content;
        max-width: 46%;
        overflow: hidden;
        border-radius: 999px;
        background: var(--surface);
        padding: 0.18rem 0.45rem;
        font-style: normal;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .queue-card strong {
        color: var(--text);
        font-size: 0.92rem;
        line-height: 1.25;
      }

      .queue-card p,
      .queue-card small {
        color: var(--muted);
        font-size: 0.76rem;
        line-height: 1.35;
      }

      .next-action {
        border-left: 3px solid var(--primary);
        padding-left: 8px;
        color: var(--primary-strong) !important;
        font-size: 0.78rem !important;
      }

      .queue-chip-row {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }

      .queue-chip-row em {
        border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
        border-radius: 999px;
        background: var(--surface);
        padding: 0.2rem 0.42rem;
        color: var(--muted);
        font-size: 0.7rem;
        font-style: normal;
        font-weight: 850;
      }

      .queue-card button {
        justify-self: start;
        min-height: 30px;
        border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
        border-radius: 8px;
        background: var(--surface);
        padding: 0.35rem 0.55rem;
        color: var(--primary-strong);
        font-size: 0.72rem;
        font-weight: 900;
      }

      .empty-copy {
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
        margin-top: 0.25rem;
        color: var(--muted);
        font-size: 0.82rem;
      }

      @media (max-width: 1180px) {
        :host {
          grid-column: 1 / -1;
        }
      }
    `,
  ],
})
export class ExecutiveBriefingQueueComponent {
  @Input({ required: true }) items: ScorecardBriefingQueueItemVm[] = [];
  @Output() recordReview = new EventEmitter<ScorecardBriefingQueueItemVm>();

  protected readyCount() {
    return this.items.filter((item) => item.readiness === 'ready').length;
  }

  protected actionCount() {
    return this.items.filter((item) => item.readiness !== 'ready').length;
  }

  protected groups(): BriefingGroup[] {
    return [
      { key: 'ready', label: 'Ready to brief', items: this.itemsFor('ready') },
      { key: 'needs_evidence', label: 'Source proof needed', items: this.itemsFor('needs_evidence') },
      {
        key: 'needs_validation',
        label: 'Validation support needed',
        items: this.itemsFor('needs_validation'),
      },
      {
        key: 'needs_revision',
        label: 'Forecast needs confirmation',
        items: this.itemsFor('needs_revision'),
      },
      { key: 'at_risk', label: 'Watch', items: this.itemsFor('at_risk') },
      { key: 'not_ready', label: 'Value link unclear', items: this.itemsFor('not_ready') },
    ];
  }

  private itemsFor(readiness: BriefingReadiness) {
    return this.items.filter((item) => item.readiness === readiness).slice(0, 3);
  }
}
