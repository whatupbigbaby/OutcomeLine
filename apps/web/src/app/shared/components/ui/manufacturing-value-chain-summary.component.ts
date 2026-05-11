import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { IncrementalValueItem, TimelineMarker } from '@value-trak/types';
import {
  buildManufacturingValueChainSummary,
  incrementalValueItemToValueChainLensItem,
  timelineMarkerToValueChainLensItem,
  type ManufacturingValueChainBucketSummary,
  type ManufacturingValueChainLensItem,
} from '../../../core/manufacturing-value-chain-lens';

@Component({
  selector: 'ivt-manufacturing-value-chain-summary',
  imports: [CommonModule],
  template: `
    <section
      *ngIf="bucketSummaries().length"
      class="value-chain-lens"
      aria-label="Manufacturing value chain lens"
    >
      <header>
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h2>{{ title }}</h2>
          <p>{{ summary }}</p>
        </div>
      </header>

      <div class="value-chain-grid">
        <article *ngFor="let bucket of bucketSummaries()" class="value-chain-card">
          <div class="bucket-heading">
            <span>{{ bucket.name }}</span>
            <strong>{{ bucket.count }}</strong>
          </div>
          <div class="bucket-mix" aria-label="Readiness mix">
            <span><b>{{ bucket.ready }}</b> Ready</span>
            <span><b>{{ bucket.needsEvidence }}</b> Missing value link</span>
            <span><b>{{ bucket.forecast }}</b> Forecast</span>
          </div>
          <p>{{ bucket.topOutcomeExample }}</p>
        </article>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .value-chain-lens {
      display: grid;
      gap: 0.7rem;
      border: 1px solid color-mix(in srgb, var(--primary) 14%, var(--line));
      border-radius: 8px;
      background: color-mix(in srgb, var(--surface) 94%, var(--primary) 4%);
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

    .value-chain-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
      gap: 0.6rem;
    }

    .value-chain-card {
      display: grid;
      gap: 0.5rem;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      padding: 0.72rem;
    }

    .bucket-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .bucket-heading span {
      color: var(--text);
      font-size: 0.86rem;
      font-weight: 900;
    }

    .bucket-heading strong {
      color: var(--primary);
      font-size: 1.25rem;
      line-height: 1;
    }

    .bucket-mix {
      display: flex;
      flex-wrap: wrap;
      gap: 0.32rem;
    }

    .bucket-mix span {
      border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
      border-radius: 999px;
      color: var(--muted);
      padding: 0.16rem 0.38rem;
      font-size: 0.68rem;
      font-weight: 800;
    }

    .bucket-mix b {
      color: var(--text);
    }

    .value-chain-card p {
      color: var(--text-soft);
      font-size: 0.78rem;
      line-height: 1.38;
    }
  `,
})
export class ManufacturingValueChainSummaryComponent {
  @Input() eyebrow = 'Manufacturing value chain lens';
  @Input() title = 'Where value is landing across operations';
  @Input() summary =
    'A deterministic lens over existing value items, grouped by operating area without replacing the Program to Initiative to Incremental Value Item hierarchy.';
  @Input() items: ManufacturingValueChainLensItem[] = [];
  @Input() valueItems: IncrementalValueItem[] = [];
  @Input() markers: TimelineMarker[] = [];
  @Input() buckets: ManufacturingValueChainBucketSummary[] = [];

  protected bucketSummaries() {
    if (this.buckets.length) {
      return this.buckets;
    }
    return buildManufacturingValueChainSummary([
      ...this.items,
      ...this.valueItems.map(incrementalValueItemToValueChainLensItem),
      ...this.markers.map(timelineMarkerToValueChainLensItem),
    ]);
  }
}
