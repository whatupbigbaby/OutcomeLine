import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'ivt-advanced-filter-disclosure',
  imports: [CommonModule],
  template: `
    <details
      class="advanced-filter-disclosure"
      [open]="open"
      [attr.aria-label]="title"
      (toggle)="handleToggle($event)"
    >
      <summary [id]="summaryId" [attr.aria-controls]="contentId">
        <span>{{ eyebrow }}</span>
        <strong>{{ title }}</strong>
        <small>{{ summary }}</small>
        <em *ngIf="activeCount">{{ activeCount }}</em>
      </summary>
      <div
        class="advanced-filter-content"
        [id]="contentId"
        role="group"
        [attr.aria-labelledby]="summaryId"
      >
        <ng-content></ng-content>
      </div>
    </details>
  `,
  styles: `
    :host {
      display: block;
    }

    .advanced-filter-disclosure {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      box-shadow: 0 8px 24px rgb(30 35 33 / 5%);
      overflow: hidden;
    }

    summary {
      display: grid;
      grid-template-columns: minmax(120px, 0.34fr) minmax(0, 1fr) auto;
      gap: 0.28rem 0.75rem;
      align-items: center;
      padding: 0.78rem;
      cursor: pointer;
      list-style: none;
    }

    summary::-webkit-details-marker {
      display: none;
    }

    summary span {
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 900;
      text-transform: uppercase;
    }

    summary strong {
      min-width: 0;
      color: var(--text);
      line-height: 1.2;
    }

    summary small {
      grid-column: 2;
      color: var(--muted);
      font-size: 0.76rem;
      font-weight: 760;
      line-height: 1.35;
    }

    summary em {
      display: inline-grid;
      place-items: center;
      min-width: 1.65rem;
      min-height: 1.65rem;
      border-radius: 999px;
      background: var(--primary);
      color: #fff;
      font-size: 0.72rem;
      font-style: normal;
      font-weight: 950;
    }

    .advanced-filter-disclosure[open] summary {
      border-bottom: 1px solid var(--line);
    }

    .advanced-filter-content {
      padding: 0.78rem;
    }

    @media (max-width: 720px) {
      summary {
        grid-template-columns: 1fr auto;
      }

      summary small {
        grid-column: 1 / -1;
      }
    }
  `,
})
export class AdvancedFilterDisclosureComponent {
  private static nextId = 0;

  @Input() eyebrow = 'Advanced filters';
  @Input() title = 'More scan controls';
  @Input() summary = 'Open for deeper filters without crowding the executive read.';
  @Input() activeCount = 0;
  @Input() open = false;
  @Output() openChange = new EventEmitter<boolean>();

  protected readonly disclosureId = AdvancedFilterDisclosureComponent.nextId++;
  protected readonly summaryId = `advanced-filter-summary-${this.disclosureId}`;
  protected readonly contentId = `advanced-filter-content-${this.disclosureId}`;

  protected handleToggle(event: Event) {
    this.openChange.emit((event.target as HTMLDetailsElement).open);
  }
}
