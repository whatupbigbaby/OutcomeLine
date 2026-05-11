import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ExecutiveAttentionQueueItem } from '../../../core/executive-attention-queue';

@Component({
  selector: 'ivt-executive-attention-queue',
  imports: [CommonModule, RouterLink],
  template: `
    <section
      *ngIf="items.length"
      class="executive-attention-queue"
      aria-label="Executive attention queue"
    >
      <header>
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h2>{{ title }}</h2>
          <p>{{ summary }}</p>
        </div>
      </header>

      <div class="attention-list">
        <article *ngFor="let item of items" [attr.data-tone]="item.tone">
          <div class="attention-heading">
            <span>{{ item.nextAction }}</span>
            <small *ngIf="item.dueDateLabel">{{ item.dueDateLabel }}</small>
          </div>
          <strong>{{ item.businessOutcome }}</strong>
          <p>{{ item.reason }}</p>
          <div class="attention-meta">
            <span>{{ item.contextLabel }}</span>
            <a [routerLink]="item.detailHref">Open detail</a>
          </div>
        </article>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .executive-attention-queue {
      display: grid;
      gap: 0.75rem;
      border: 1px solid color-mix(in srgb, var(--warning) 22%, var(--line));
      border-radius: 8px;
      background: color-mix(in srgb, var(--surface) 94%, var(--warning) 4%);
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

    .attention-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 0.6rem;
    }

    article {
      display: grid;
      gap: 0.48rem;
      min-width: 0;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      padding: 0.72rem;
    }

    article[data-tone='risk'] {
      border-color: color-mix(in srgb, var(--danger) 34%, var(--line));
    }

    article[data-tone='forecast'] {
      border-color: color-mix(in srgb, var(--info) 34%, var(--line));
    }

    article[data-tone='evidence'] {
      border-color: color-mix(in srgb, var(--warning) 34%, var(--line));
    }

    .attention-heading,
    .attention-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
    }

    .attention-heading {
      justify-content: space-between;
    }

    .attention-heading span {
      border-radius: 999px;
      background: color-mix(in srgb, var(--warning) 14%, var(--surface));
      color: var(--text);
      padding: 0.18rem 0.45rem;
      font-size: 0.72rem;
      font-weight: 900;
    }

    .attention-heading small,
    .attention-meta span,
    .attention-meta a {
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

    .attention-meta span,
    .attention-meta a {
      border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
      border-radius: 999px;
      padding: 0.15rem 0.38rem;
      text-decoration: none;
    }

    .attention-meta a:hover {
      color: var(--primary);
      border-color: color-mix(in srgb, var(--primary) 35%, var(--line));
    }
  `,
})
export class ExecutiveAttentionQueueComponent {
  @Input() eyebrow = 'Executive attention queue';
  @Input() title = 'Few roadmap value stories needing action';
  @Input() summary =
    'Deterministic leadership cues from due timing, evidence posture, forecast review, blockers, and value-story coverage.';
  @Input() items: ExecutiveAttentionQueueItem[] = [];
}
