import { Component, Input } from '@angular/core';
import {
  formatNeedleMoverScore,
  interpolateNeedleMoverColor,
  needleMoverBandLabel,
} from '@value-trak/types';

@Component({
  selector: 'ivt-needle-mover-badge',
  template: `
    <span
      class="needle-mover-badge"
      [style.--needle-color]="color"
      [attr.aria-label]="'Impact Index ' + score + ', ' + label"
    >
      <strong>{{ score }}</strong>
      <span>{{ label }}</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    .needle-mover-badge {
      --needle-color: #06b6d4;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-height: 28px;
      border: 1px solid color-mix(in srgb, var(--needle-color) 42%, #dbe3ea);
      border-radius: 8px;
      background: color-mix(in srgb, var(--needle-color) 11%, #ffffff);
      color: #0f172a;
      padding: 0.22rem 0.5rem;
      white-space: nowrap;
    }

    strong {
      color: var(--needle-color);
      font-size: 0.92rem;
      font-weight: 950;
      letter-spacing: 0;
      line-height: 1;
    }

    span span {
      color: #334155;
      font-size: 0.72rem;
      font-weight: 850;
      letter-spacing: 0;
    }
  `,
})
export class NeedleMoverBadgeComponent {
  @Input() value: number | string | null | undefined = 0;

  protected get score() {
    return formatNeedleMoverScore(this.value);
  }

  protected get label() {
    return needleMoverBandLabel(this.value);
  }

  protected get color() {
    return interpolateNeedleMoverColor(this.value);
  }
}
