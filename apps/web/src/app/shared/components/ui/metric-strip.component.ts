import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type MetricTone = 'neutral' | 'good' | 'upcoming' | 'attention';

export type ExecutiveMetric = {
  label: string;
  value: string | number;
  detail?: string;
  tone?: MetricTone;
};

@Component({
  selector: 'ivt-metric-strip',
  imports: [CommonModule],
  template: `
    <div class="metric-strip" role="list" [attr.aria-label]="ariaLabel">
      <article
        *ngFor="let metric of visibleMetrics"
        role="listitem"
        [attr.aria-label]="metricAriaLabel(metric)"
        [attr.data-tone]="metric.tone ?? 'neutral'"
      >
        <span>{{ metric.label }}</span>
        <strong>{{ metric.value }}</strong>
        <p *ngIf="metric.detail">{{ metric.detail }}</p>
      </article>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .metric-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 0.65rem;
    }

    article {
      display: grid;
      gap: 0.25rem;
      min-width: 0;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      padding: 0.72rem;
      box-shadow: 0 8px 24px rgb(30 35 33 / 5%);
    }

    article[data-tone='good'] {
      border-color: color-mix(in srgb, var(--green) 30%, var(--line));
    }

    article[data-tone='upcoming'] {
      border-color: color-mix(in srgb, var(--primary) 28%, var(--line));
    }

    article[data-tone='attention'] {
      border-color: color-mix(in srgb, var(--accent) 32%, var(--line));
      background: color-mix(in srgb, var(--accent) 4%, var(--surface));
    }

    span {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 900;
      text-transform: uppercase;
    }

    strong {
      overflow-wrap: anywhere;
      color: var(--text);
      font-size: 1.35rem;
      line-height: 1.05;
    }

    p {
      margin: 0;
      color: var(--muted);
      font-size: 0.74rem;
      font-weight: 760;
      line-height: 1.35;
    }

    @media (max-width: 980px) {
      .metric-strip {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 560px) {
      .metric-strip {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class MetricStripComponent {
  @Input() metrics: ExecutiveMetric[] = [];
  @Input() maxVisible = 4;
  @Input() ariaLabel = 'Executive metrics';

  protected get visibleMetrics() {
    return this.metrics.slice(0, Math.max(0, this.maxVisible));
  }

  protected metricAriaLabel(metric: ExecutiveMetric) {
    const base = `${metric.label}: ${metric.value}`;
    return metric.detail ? `${base}. ${metric.detail}` : base;
  }
}
