import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { ScorecardRealizationReviewVm } from './executive-scorecard.component';

@Component({
  selector: 'ivt-value-realization-review',
  standalone: true,
  template: `
    <article class="review-section">
      <div class="section-header">
        <div>
          <p class="eyebrow">Benefit readiness review</p>
          <h2>Review readiness</h2>
        </div>
        <span>{{ review.cadenceLabel }}</span>
      </div>

      <div class="review-grid">
        @for (card of review.summaryCards; track card.key) {
          <button type="button" class="review-card" [attr.data-kind]="card.key" (click)="reviewSelected.emit(card.key)">
            <div class="review-count">
              <span>{{ card.title }}</span>
              <strong>{{ card.count }}</strong>
            </div>
            <div class="review-detail">
              <p>{{ card.outcomesLabel }}</p>
              <small>{{ card.programsLabel }}</small>
              <i>{{ card.strongestEvidenceLabel }}</i>
            </div>
            <em>{{ card.actionCue }}</em>
          </button>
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

      .review-section {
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
      .review-card span,
      .review-card small,
      .review-card i {
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 850;
      }

      .review-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 9px;
        margin-top: 12px;
      }

      .review-card {
        display: grid;
        grid-template-rows: auto 1fr auto;
        gap: 8px;
        min-height: 142px;
        border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 88%, var(--surface));
        padding: 10px;
        color: inherit;
        text-align: left;
      }

      .review-card[data-kind*='at-risk'],
      .review-card[data-kind='needs-review'] {
        border-color: color-mix(in srgb, var(--accent) 32%, var(--line));
      }

      .review-card[data-kind='validated-impact'] {
        border-color: color-mix(in srgb, var(--primary) 32%, var(--line));
      }

      .review-card strong {
        color: var(--text);
        font-size: 1.9rem;
        line-height: 1;
      }

      .review-card p,
      .review-card em,
      .review-card i {
        margin: 0;
        color: var(--muted);
        font-size: 0.76rem;
        font-style: normal;
        font-weight: 760;
        line-height: 1.35;
      }

      .review-card em {
        margin-top: 2px;
        color: var(--primary-strong);
        font-weight: 900;
      }

      .review-count {
        display: flex;
        gap: 8px;
        align-items: start;
        justify-content: space-between;
      }

      .review-detail {
        display: grid;
        gap: 4px;
        min-width: 0;
      }

      .review-detail p,
      .review-detail small,
      .review-detail i {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
      }

      .review-detail i {
        border-radius: 8px;
        background: var(--surface);
        padding: 0.28rem 0.42rem;
        font-style: normal;
      }

      @media (max-width: 1180px) {
        :host {
          grid-column: 1 / -1;
        }
      }

      @media (max-width: 760px) {
        .review-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ValueRealizationReviewComponent {
  @Input({ required: true }) review!: ScorecardRealizationReviewVm;
  @Output() reviewSelected = new EventEmitter<string>();
}
