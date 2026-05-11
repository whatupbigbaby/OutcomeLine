import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'ivt-executive-brief',
  imports: [CommonModule],
  template: `
    <section
      *ngIf="brief"
      class="executive-brief"
      [attr.data-tone]="tone"
      aria-label="Executive interpretation"
    >
      <span class="brief-label">{{ title }}</span>
      <p>{{ brief }}</p>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .executive-brief {
      display: grid;
      gap: 0.35rem;
      border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--line));
      border-radius: 8px;
      background: color-mix(in srgb, var(--surface) 86%, var(--primary) 6%);
      padding: 0.72rem 0.85rem;
      box-shadow: 0 8px 24px rgb(30 35 33 / 5%);
    }

    .brief-label {
      color: var(--primary);
      font-size: 0.68rem;
      font-weight: 900;
      letter-spacing: 0;
      text-transform: uppercase;
    }

    p {
      max-width: 96ch;
      margin: 0;
      color: var(--text);
      font-size: 0.94rem;
      font-weight: 760;
      line-height: 1.5;
    }

    .executive-brief[data-tone='attention'] {
      border-color: color-mix(in srgb, var(--danger) 22%, var(--line));
      background: color-mix(in srgb, var(--surface) 86%, var(--danger) 5%);
    }

    .executive-brief[data-tone='ready'] {
      border-color: color-mix(in srgb, var(--success) 22%, var(--line));
      background: color-mix(in srgb, var(--surface) 86%, var(--success) 5%);
    }

    .executive-brief[data-tone='forecast'] {
      border-color: color-mix(in srgb, var(--accent) 22%, var(--line));
      background: color-mix(in srgb, var(--surface) 86%, var(--accent) 5%);
    }
  `,
})
export class ExecutiveBriefComponent {
  @Input() title = 'So what?';
  @Input() brief = '';
  @Input() tone: 'neutral' | 'ready' | 'attention' | 'forecast' = 'neutral';
}
