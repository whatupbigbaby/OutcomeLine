import { Component, Input } from '@angular/core';
import type { ReadinessExplanation } from '../../../core/readiness-explanation';

@Component({
  selector: 'ivt-readiness-explanation',
  template: `
    <details class="readiness-explanation" [attr.data-tone]="explanation.tone">
      <summary>
        <span>Why this readiness?</span>
        <strong>{{ explanation.label }}</strong>
      </summary>
      @if (explanation; as detail) {
        <div class="readiness-explanation-grid">
          <span>
            <strong>Current state</strong>
            {{ detail.label }}
          </span>
          <span>
            <strong>Why</strong>
            {{ detail.why }}
          </span>
          <span>
            <strong>Moves next by</strong>
            {{ detail.nextStep }}
          </span>
          <span>
            <strong>Evidence status</strong>
            {{ detail.evidenceStatus }}
          </span>
        </div>
      }
    </details>
  `,
  styles: `
    :host {
      display: block;
    }

    .readiness-explanation {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: color-mix(in srgb, var(--surface) 96%, var(--primary) 2%);
      color: var(--text);
      overflow: hidden;
    }

    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      cursor: pointer;
      padding: 0.64rem 0.72rem;
      list-style: none;
    }

    summary::-webkit-details-marker {
      display: none;
    }

    summary span {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 900;
      text-transform: uppercase;
    }

    summary strong {
      border-radius: 999px;
      background: color-mix(in srgb, var(--primary) 10%, var(--surface));
      color: var(--primary);
      padding: 0.18rem 0.45rem;
      font-size: 0.72rem;
      font-weight: 900;
      white-space: nowrap;
    }

    .readiness-explanation[data-tone='good'] summary strong {
      background: color-mix(in srgb, var(--green) 10%, var(--surface));
      color: #047857;
    }

    .readiness-explanation[data-tone='risk'] summary strong {
      background: color-mix(in srgb, var(--danger) 10%, var(--surface));
      color: var(--danger);
    }

    .readiness-explanation[data-tone='attention'] summary strong {
      background: color-mix(in srgb, var(--accent) 10%, var(--surface));
      color: var(--accent);
    }

    .readiness-explanation-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 0.55rem;
      border-top: 1px solid var(--line);
      padding: 0.72rem;
    }

    .readiness-explanation-grid span {
      display: grid;
      gap: 0.2rem;
      color: var(--text-soft);
      font-size: 0.78rem;
      line-height: 1.35;
    }

    .readiness-explanation-grid strong {
      color: var(--text);
      font-size: 0.68rem;
      text-transform: uppercase;
      letter-spacing: 0;
    }
  `,
})
export class ReadinessExplanationComponent {
  @Input({ required: true }) explanation!: ReadinessExplanation;
}
