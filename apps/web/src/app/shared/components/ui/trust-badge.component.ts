import { Component, Input } from '@angular/core';
import type { MetricTone } from './metric-strip.component';

@Component({
  selector: 'ivt-trust-badge',
  template: `
    <span
      class="trust-badge"
      [attr.data-tone]="tone"
      [attr.title]="detail || label"
      [attr.aria-label]="accessibleLabel"
    >
      {{ label }}
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      max-width: 100%;
    }

    .trust-badge {
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      min-height: 28px;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: var(--surface);
      color: var(--muted);
      padding: 0.24rem 0.58rem;
      font-size: 0.72rem;
      font-weight: 900;
      line-height: 1.1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .trust-badge[data-tone='good'] {
      border-color: color-mix(in srgb, var(--green) 34%, var(--line));
      background: color-mix(in srgb, var(--green) 8%, var(--surface));
      color: #047857;
    }

    .trust-badge[data-tone='upcoming'] {
      border-color: color-mix(in srgb, var(--primary) 32%, var(--line));
      background: color-mix(in srgb, var(--primary) 8%, var(--surface));
      color: var(--primary-strong);
    }

    .trust-badge[data-tone='attention'] {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--line));
      background: color-mix(in srgb, var(--accent) 7%, var(--surface));
      color: var(--accent);
    }

    :host-context(.dark-mode) .trust-badge[data-tone='good'] {
      color: #a7f3d0;
    }

    :host-context(.dark-mode) .trust-badge[data-tone='upcoming'] {
      color: #99f6e4;
    }

    :host-context(.dark-mode) .trust-badge[data-tone='attention'] {
      color: #fecdd3;
    }
  `,
})
export class TrustBadgeComponent {
  @Input() label = 'Missing value link';
  @Input() tone: MetricTone = 'neutral';
  @Input() detail?: string;

  protected get accessibleLabel() {
    return this.detail ? `${this.label}: ${this.detail}` : this.label;
  }
}
