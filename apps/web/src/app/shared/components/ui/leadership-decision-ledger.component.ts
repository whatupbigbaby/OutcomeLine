import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { LeadershipDecisionItem } from '../../../core/leadership-decision-ledger';

@Component({
  selector: 'ivt-leadership-decision-ledger',
  imports: [CommonModule],
  template: `
    <section
      *ngIf="decisions.length"
      class="leadership-decision-ledger"
      aria-label="Leadership decision ledger"
    >
      <header>
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h2>{{ title }}</h2>
          <p>{{ summary }}</p>
        </div>
      </header>

      <div class="decision-list">
        <article *ngFor="let decision of decisions" [attr.data-decision]="decision.decision">
          <div class="decision-heading">
            <span>{{ decision.decision }}</span>
            <small>{{ decision.status }}</small>
          </div>
          <strong>{{ decision.targetLabel }}</strong>
          <p>{{ decision.reason }}</p>
          <div class="decision-meta">
            <span>{{ decision.targetType }}</span>
            <span>{{ decision.owner || 'Owner to confirm' }}</span>
            <span>{{ decision.dateLabel }}</span>
          </div>
        </article>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .leadership-decision-ledger {
      display: grid;
      gap: 0.75rem;
      border: 1px solid color-mix(in srgb, var(--primary) 14%, var(--line));
      border-radius: 8px;
      background: color-mix(in srgb, var(--surface) 95%, var(--primary) 3%);
      padding: 0.9rem;
    }

    h2,
    p {
      margin: 0;
    }

    h2 {
      color: var(--text);
      font-size: 1rem;
      line-height: 1.2;
    }

    header p:not(.eyebrow) {
      max-width: 84ch;
      margin-top: 0.25rem;
      color: var(--text-soft);
      font-size: 0.85rem;
      line-height: 1.45;
    }

    .decision-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 0.6rem;
    }

    article {
      display: grid;
      gap: 0.48rem;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      padding: 0.72rem;
      min-width: 0;
    }

    .decision-heading,
    .decision-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
    }

    .decision-heading {
      justify-content: space-between;
    }

    .decision-heading span {
      border-radius: 999px;
      background: color-mix(in srgb, var(--primary) 12%, var(--surface));
      color: var(--primary);
      padding: 0.18rem 0.45rem;
      font-size: 0.72rem;
      font-weight: 900;
    }

    .decision-heading small,
    .decision-meta span {
      color: var(--muted);
      font-size: 0.7rem;
      font-weight: 800;
    }

    strong {
      color: var(--text);
      font-size: 0.92rem;
      line-height: 1.25;
    }

    article p {
      color: var(--text-soft);
      font-size: 0.8rem;
      line-height: 1.4;
    }

    .decision-meta span {
      border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
      border-radius: 999px;
      padding: 0.15rem 0.38rem;
    }
  `,
})
export class LeadershipDecisionLedgerComponent {
  @Input() eyebrow = 'Leadership decision ledger';
  @Input() title = 'What leadership should decide next';
  @Input() summary =
    'Recommended or recorded business actions tied to roadmap value stories, evidence posture, and review windows.';
  @Input() decisions: LeadershipDecisionItem[] = [];
}
