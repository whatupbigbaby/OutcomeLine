import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ivt-empty-state',
  imports: [CommonModule],
  template: `
    <div class="empty-state-container">
      <div class="empty-visual" *ngIf="icon">
        <span class="material-icons">{{ icon }}</span>
      </div>
      <p class="eyebrow" *ngIf="eyebrow">{{ eyebrow }}</p>
      <h2>{{ title }}</h2>
      <p class="description">{{ description }}</p>
      <div class="empty-actions" *ngIf="ctaLabel">
        <button type="button" class="primary-action" (click)="ctaClicked.emit()">
          {{ ctaLabel }}
        </button>
      </div>
    </div>
  `,
  styles: `
    .empty-state-container {
      display: grid;
      place-content: center;
      text-align: center;
      padding: 6rem 2rem;
      max-width: 480px;
      margin: 0 auto;
      animation: fade-in 400ms ease;
    }
    .empty-visual {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 88px;
      height: 88px;
      border-radius: 28px;
      background: var(--surface-2);
      color: var(--primary);
      margin: 0 auto 1.5rem;
      font-size: 2.8rem;
      box-shadow: var(--shadow-sm);
    }
    .eyebrow { 
      font-size: 0.75rem; 
      text-transform: uppercase; 
      letter-spacing: 0.1em; 
      color: var(--primary); 
      font-weight: 800; 
      margin-bottom: 0.75rem; 
    }
    h2 { margin: 0; font-size: 1.65rem; font-weight: 700; letter-spacing: -0.01em; }
    .description { 
      color: var(--muted); 
      font-size: 1.05rem;
      line-height: 1.6; 
      margin: 1rem 0 2.5rem; 
    }
    .primary-action { 
      padding: 0.8rem 2.4rem;
      font-weight: 600;
      border-radius: 10px;
    }
  `
})
export class EmptyStateComponent {
  @Input() title: string = 'No results found';
  @Input() description: string = 'Try adjusting your filters or search terms.';
  @Input() icon?: string;
  @Input() eyebrow?: string;
  @Input() ctaLabel?: string;
  @Output() ctaClicked = new EventEmitter<void>();
}
