import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { ScorecardBenefitReadinessVm } from './executive-scorecard.component';

@Component({
  selector: 'ivt-scorecard-readiness-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="readiness-scan-panel" aria-label="Benefit readiness and evidence posture">
      <div class="readiness-scan-header">
        <div>
          <p class="eyebrow">Leadership review states</p>
          <h2>Upcoming, delivered, watch, or decide</h2>
        </div>
        <span>
          Posture signals: Upcoming / Delivered / Watch / Missing value link / Needs decision
        </span>
      </div>
      <div class="benefit-readiness-strip">
        @for (state of states; track state.key) {
          <article [attr.data-tone]="state.tone">
            <span>{{ state.label }}</span>
            <strong>{{ state.count }}</strong>
            <p>{{ state.description }}</p>
            @if (state.exampleLabel) {
              <small>{{ state.exampleLabel }}</small>
            }
          </article>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .readiness-scan-panel {
        display: grid;
        gap: 10px;
        border: 1px solid color-mix(in srgb, var(--primary) 24%, var(--line));
        border-radius: 12px;
        background:
          linear-gradient(
            135deg,
            color-mix(in srgb, var(--primary) 6%, transparent),
            transparent 66%
          ),
          var(--surface);
        padding: 14px;
        box-shadow: var(--shadow-sm);
      }

      .readiness-scan-header {
        display: flex;
        gap: 12px;
        align-items: start;
        justify-content: space-between;
      }

      .readiness-scan-header h2,
      .readiness-scan-header p {
        margin: 0;
      }

      .readiness-scan-header h2 {
        font-size: 1rem;
        line-height: 1.2;
      }

      .readiness-scan-header > span {
        max-width: 20rem;
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 850;
        line-height: 1.3;
        text-align: right;
      }

      .benefit-readiness-strip {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }

      .benefit-readiness-strip article {
        display: grid;
        align-content: start;
        gap: 5px;
        min-width: 0;
        border: 1px solid var(--line);
        border-left: 4px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        padding: 10px;
        box-shadow: var(--shadow-sm);
      }

      .benefit-readiness-strip article[data-tone='ready'] {
        border-left-color: var(--green);
        background: color-mix(in srgb, var(--green) 5%, var(--surface));
      }

      .benefit-readiness-strip article[data-tone='forecast'] {
        border-left-color: var(--primary);
        background: color-mix(in srgb, var(--primary) 5%, var(--surface));
      }

      .benefit-readiness-strip article[data-tone='validation'] {
        border-left-color: var(--gold);
        background: color-mix(in srgb, var(--gold) 6%, var(--surface));
      }

      .benefit-readiness-strip article[data-tone='evidence'],
      .benefit-readiness-strip article[data-tone='risk'] {
        border-left-color: var(--accent);
        background: color-mix(in srgb, var(--accent) 5%, var(--surface));
      }

      .benefit-readiness-strip span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .benefit-readiness-strip strong {
        display: block;
        font-size: 1.58rem;
        line-height: 1;
      }

      .benefit-readiness-strip p {
        margin: 0;
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 760;
        line-height: 1.32;
      }

      .benefit-readiness-strip small {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 72%, var(--surface));
        padding: 0.34rem 0.44rem;
        color: var(--text);
        font-size: 0.7rem;
        font-weight: 850;
        line-height: 1.25;
      }

      :host-context(.presentation-scorecard) .readiness-scan-panel {
        gap: 8px;
        padding: 12px;
        box-shadow: none;
      }

      :host-context(.presentation-scorecard) .readiness-scan-header h2 {
        font-size: 0.95rem;
      }

      :host-context(.presentation-scorecard) .readiness-scan-header > span {
        max-width: 30rem;
        font-size: 0.68rem;
      }

      :host-context(.presentation-scorecard) .benefit-readiness-strip article {
        min-height: 100px;
        padding: 9px;
        box-shadow: none;
      }

      :host-context(.presentation-scorecard) .benefit-readiness-strip strong {
        font-size: 1.42rem;
      }

      :host-context(.presentation-scorecard) .benefit-readiness-strip p {
        font-size: 0.68rem;
        line-height: 1.25;
      }

      :host-context(.presentation-scorecard) .benefit-readiness-strip small {
        padding: 0.26rem 0.38rem;
        font-size: 0.64rem;
        -webkit-line-clamp: 1;
        line-clamp: 1;
      }

      @media (max-width: 1180px) {
        .benefit-readiness-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 760px) {
        .benefit-readiness-strip {
          grid-template-columns: 1fr;
        }

        .readiness-scan-header {
          display: grid;
        }

        .readiness-scan-header > span {
          max-width: none;
          text-align: left;
        }
      }

      @media print {
        .readiness-scan-panel {
          break-inside: avoid;
          page-break-inside: avoid;
        }
      }
    `,
  ],
})
export class ScorecardReadinessStripComponent {
  @Input() states: ScorecardBenefitReadinessVm[] = [];
}
