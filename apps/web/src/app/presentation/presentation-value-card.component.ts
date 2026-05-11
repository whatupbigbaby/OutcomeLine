import { Component, Input } from '@angular/core';
import type { PresentationTimelineValueCard } from './presentation-timeline-view-model';

@Component({
  selector: 'ivt-presentation-value-card',
  imports: [],
  templateUrl: './presentation-value-card.component.html',
  styleUrl: './presentation-value-card.component.css',
})
export class PresentationValueCardComponent {
  @Input({ required: true }) card!: PresentationTimelineValueCard;
  @Input() count = 1;
  @Input() visualState?: PresentationTimelineValueCard['visualState'];

  protected get tone() {
    return this.visualState ?? this.card?.visualState ?? 'forecast';
  }

  protected get statusLabel() {
    const customLabel = this.customStatusLabel;
    if (customLabel) {
      return customLabel;
    }
    if (this.card.status === 'delivered' || this.tone === 'validated') {
      return 'Delivered';
    }
    if (this.card.status === 'atRisk' || this.tone === 'at-risk') {
      return 'Needs decision';
    }
    if (this.card.status === 'needsValidation' || this.tone === 'evidence-needed') {
      return 'Watch';
    }
    return 'Upcoming';
  }

  protected get titleText() {
    if (this.count > 1) {
      const title = this.card.title || '';
      return title.startsWith(`+${this.count}`) ? title : `+${this.count} value moments`;
    }
    return this.card.title || this.card.shortDescription;
  }

  protected get businessValueText() {
    return this.card.businessValue || this.card.shortDescription || this.card.title;
  }

  protected get scoreTier() {
    const score = this.numericScore;
    if (score >= 8.5) {
      return 'high';
    }
    if (score >= 7 || this.card.highImpact) {
      return 'strong';
    }
    return 'standard';
  }

  protected get highlightRole() {
    const role = this.card.primarySelectionRole;
    return role && role !== 'none' ? role : null;
  }

  protected get scoreText() {
    return this.numericScore.toFixed(1);
  }

  protected get scoreAccessibleLabel() {
    if (this.count > 1) {
      return `Top value score ${this.scoreText} out of 10.`;
    }
    return `Value score ${this.scoreText} out of 10.`;
  }

  protected get ariaLabel() {
    return `${this.statusLabel}: ${this.titleText}. ${this.scoreAccessibleLabel} ${this.businessValueText}`;
  }

  private get numericScore() {
    const fromValue = Number(this.card.valueScore);
    if (Number.isFinite(fromValue)) {
      return Math.max(1, Math.min(10, Math.round(fromValue * 10) / 10));
    }
    const fromLabel = Number(this.card.valueScoreLabel);
    if (Number.isFinite(fromLabel)) {
      return Math.max(1, Math.min(10, Math.round(fromLabel * 10) / 10));
    }
    return 1;
  }

  private get customStatusLabel() {
    const label = (this.card?.statusLabel ?? '').trim();
    if (!label) {
      return '';
    }
    const normalizedLabel = this.normalizedStatusLabel(label);
    return normalizedLabel === this.defaultStatusLabelForCardStatus ? '' : normalizedLabel;
  }

  private normalizedStatusLabel(label: string) {
    if (label === 'delivered') {
      return 'Delivered';
    }
    if (label === 'upcoming') {
      return 'Upcoming';
    }
    if (label === 'needsValidation') {
      return 'Watch';
    }
    if (label === 'atRisk') {
      return 'Needs decision';
    }
    return label;
  }

  private get defaultStatusLabelForCardStatus() {
    if (this.card.status === 'delivered') {
      return 'Delivered';
    }
    if (this.card.status === 'atRisk') {
      return 'Needs decision';
    }
    if (this.card.status === 'needsValidation') {
      return 'Watch';
    }
    return 'Upcoming';
  }
}
