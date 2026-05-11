import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ivt-skeleton-pattern',
  imports: [CommonModule],
  template: `
    <div [class]="'skeleton-base ' + variant" [style.width]="width" [style.height]="height">
      <div class="shimmer"></div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .skeleton-base {
      position: relative;
      overflow: hidden;
      background: var(--surface-2);
      border-radius: 8px;
    }
    .shimmer {
      position: absolute;
      inset: 0;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent);
      animation: shimmer 1.6s infinite ease-out;
    }
    @keyframes shimmer {
      from { transform: translateX(-100%); }
      to { transform: translateX(100%); }
    }
    .card { min-height: 140px; }
    .timeline-row { height: 80px; margin-bottom: 8px; }
    .list-item { height: 64px; border-radius: 6px; }
    .stat-tile { height: 100px; width: 100%; }
    .text { height: 1em; width: 80%; border-radius: 4px; }
    .heading { height: 1.5em; width: 60%; border-radius: 4px; }
  `
})
export class SkeletonPatternComponent {
  @Input() variant: 'card' | 'timeline-row' | 'list-item' | 'stat-tile' | 'text' | 'heading' = 'text';
  @Input() width: string = '100%';
  @Input() height?: string;
}
