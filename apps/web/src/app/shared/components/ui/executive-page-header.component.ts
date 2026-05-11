import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MetricStripComponent, type ExecutiveMetric } from './metric-strip.component';

@Component({
  selector: 'ivt-executive-page-header',
  imports: [CommonModule, MetricStripComponent],
  template: `
    <header class="executive-page-header">
      <div class="header-copy">
        <p class="eyebrow" *ngIf="eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p class="takeaway">{{ takeaway }}</p>
        <div class="metadata" *ngIf="metadata.length" aria-label="Page context">
          <span *ngFor="let item of metadata">{{ item }}</span>
        </div>
      </div>
      <div class="header-actions">
        <button
          *ngIf="primaryCtaLabel"
          type="button"
          class="primary-action"
          (click)="primaryCta.emit()"
        >
          {{ primaryCtaLabel }}
        </button>
        <ng-content select="[executive-header-actions]"></ng-content>
      </div>
      <ivt-metric-strip
        *ngIf="metrics.length"
        class="header-metrics"
        [metrics]="metrics"
        [maxVisible]="4"
        ariaLabel="Primary page metrics"
      ></ivt-metric-strip>
    </header>
  `,
  styles: `
    :host {
      display: block;
    }

    .executive-page-header {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.85rem;
      align-items: start;
      border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--line));
      border-radius: 8px;
      background: var(--surface);
      padding: 1rem;
      box-shadow: 0 10px 32px rgb(30 35 33 / 6%);
    }

    .header-copy {
      display: grid;
      gap: 0.48rem;
      min-width: 0;
    }

    .eyebrow,
    h1,
    .takeaway {
      margin: 0;
    }

    h1 {
      max-width: 920px;
      color: var(--text);
      font-size: clamp(1.65rem, 3vw, 2.4rem);
      line-height: 1.04;
    }

    .takeaway {
      max-width: 82ch;
      color: var(--text-soft);
      font-size: 0.98rem;
      font-weight: 760;
      line-height: 1.5;
    }

    .metadata {
      display: flex;
      flex-wrap: wrap;
      gap: 0.42rem;
    }

    .metadata span {
      display: inline-flex;
      align-items: center;
      min-height: 28px;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--muted);
      padding: 0.22rem 0.58rem;
      font-size: 0.72rem;
      font-weight: 850;
    }

    .header-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.5rem;
    }

    .header-actions:empty {
      display: none;
    }

    .header-metrics {
      grid-column: 1 / -1;
    }

    @media (max-width: 860px) {
      .executive-page-header {
        grid-template-columns: 1fr;
      }

      .header-actions {
        justify-content: flex-start;
      }
    }
  `,
})
export class ExecutivePageHeaderComponent {
  @Input() eyebrow = '';
  @Input() title = '';
  @Input() takeaway = '';
  @Input() metadata: string[] = [];
  @Input() metrics: ExecutiveMetric[] = [];
  @Input() primaryCtaLabel?: string;
  @Output() primaryCta = new EventEmitter<void>();
}
