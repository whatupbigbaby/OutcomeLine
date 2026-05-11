import { Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { ValueTimingStory } from '../../../core/value-timing-story';

@Component({
  selector: 'ivt-value-timing-story',
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <section class="value-timing-story" aria-label="Recent and upcoming value story">
      <div class="value-timing-heading">
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h2>{{ title }}</h2>
          <p>{{ story.headline }}</p>
        </div>
      </div>

      <div class="value-timing-grid">
        @for (bucket of story.buckets; track bucket.key) {
          <article class="value-timing-card" [attr.data-bucket]="bucket.key">
            <header>
              <span>{{ bucket.label }}</span>
              <strong>{{ bucket.count }}</strong>
            </header>
            <p>{{ bucket.summary }}</p>
            @if (bucket.items.length) {
              <div class="value-timing-items">
                @for (item of bucket.items; track item.id) {
                  @if (item.routerLink) {
                    <a [routerLink]="item.routerLink">
                      <ng-container
                        [ngTemplateOutlet]="itemTemplate"
                        [ngTemplateOutletContext]="{ item: item }"
                      />
                    </a>
                  } @else {
                    <div class="value-timing-item">
                      <ng-container
                        [ngTemplateOutlet]="itemTemplate"
                        [ngTemplateOutletContext]="{ item: item }"
                      />
                    </div>
                  }
                }
              </div>
            }
          </article>
        }
      </div>
    </section>

    <ng-template #itemTemplate let-item="item">
      <span>{{ item.dateLabel }} / {{ item.readinessLabel }}</span>
      <strong>{{ item.title }}</strong>
      <small>
        @if (item.programName) {
          {{ item.programName }}
        }
        @if (item.programName && item.initiativeName) {
          /
        }
        @if (item.initiativeName) {
          {{ item.initiativeName }}
        }
      </small>
    </ng-template>
  `,
  styles: [
    `
      .value-timing-story {
        display: grid;
        gap: 0.8rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        box-shadow: 0 10px 32px rgb(30 35 33 / 6%);
        padding: 0.95rem;
      }

      .value-timing-heading h2,
      .value-timing-heading p {
        margin: 0;
      }

      .value-timing-heading h2 {
        color: var(--text);
        font-size: 1.15rem;
      }

      .value-timing-heading p {
        color: var(--muted);
        line-height: 1.45;
      }

      .value-timing-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 0.65rem;
      }

      .value-timing-card {
        display: grid;
        align-content: start;
        gap: 0.55rem;
        min-width: 0;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.72rem;
      }

      .value-timing-card header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 0.5rem;
      }

      .value-timing-card header span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 900;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .value-timing-card header strong {
        color: var(--text);
        font-size: 1.35rem;
        line-height: 1;
      }

      .value-timing-card > p {
        margin: 0;
        color: var(--muted);
        font-size: 0.78rem;
        line-height: 1.35;
      }

      .value-timing-items {
        display: grid;
        gap: 0.42rem;
      }

      .value-timing-item,
      .value-timing-items a {
        display: grid;
        gap: 0.12rem;
        border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
        border-radius: 8px;
        background: var(--surface);
        color: inherit;
        min-width: 0;
        padding: 0.5rem;
        text-decoration: none;
      }

      .value-timing-item span,
      .value-timing-items a span,
      .value-timing-item small,
      .value-timing-items a small {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 800;
      }

      .value-timing-item strong,
      .value-timing-items a strong {
        color: var(--text);
        font-size: 0.8rem;
        line-height: 1.3;
      }

      .value-timing-card[data-bucket='recentlyDelivered'] {
        border-color: color-mix(in srgb, var(--green) 34%, var(--line));
      }

      .value-timing-card[data-bucket='landingThisQuarter'] {
        border-color: color-mix(in srgb, var(--primary) 34%, var(--line));
      }

      .value-timing-card[data-bucket='needsValidation'] {
        border-color: color-mix(in srgb, var(--gold) 45%, var(--line));
      }

      @media (max-width: 1100px) {
        .value-timing-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 640px) {
        .value-timing-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ValueTimingStoryComponent {
  @Input({ required: true }) story!: ValueTimingStory;
  @Input() eyebrow = 'Value delivery path';
  @Input() title = 'Recently delivered vs coming next';
}
