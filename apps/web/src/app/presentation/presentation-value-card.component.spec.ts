import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { PresentationTimelineValueCard } from './presentation-timeline-view-model';
import { PresentationValueCardComponent } from './presentation-value-card.component';

@Component({
  imports: [PresentationValueCardComponent],
  template: `
    @for (card of cards; track card.id) {
      <ivt-presentation-value-card [card]="card"></ivt-presentation-value-card>
    }
    <ivt-presentation-value-card [card]="clusterCard" [count]="3" visualState="forecast">
    </ivt-presentation-value-card>
  `,
})
class PresentationValueCardHostComponent {
  cards: PresentationTimelineValueCard[] = [
    valueCard(
      'delivered',
      'Reduced delay caused by missing completion records',
      'delivered',
      'validated',
      8.6,
    ),
    valueCard(
      'upcoming',
      'Supplier shortage signals before line impact',
      'upcoming',
      'forecast',
      7.2,
    ),
    valueCard(
      'validation',
      'Improved routing proof before review',
      'needsValidation',
      'evidence-needed',
      6.4,
    ),
    {
      ...valueCard(
        'finance-review',
        'Working capital release forecast',
        'upcoming',
        'forecast',
        8.1,
      ),
      statusLabel: 'Finance review',
      businessValue: 'Finance validates release before leadership claims value.',
    },
    valueCard('risk', 'Reduced factory execution risk', 'atRisk', 'at-risk', 9.5),
  ];
  clusterCard = {
    ...valueCard('cluster', '+3 material readiness gains', 'upcoming', 'forecast', 7.4),
    shortDescription: 'material readiness',
    businessValue: 'Near-term value grouped around material readiness.',
  };
}

describe('PresentationValueCardComponent', () => {
  it('renders the title, status/timing cue, score badge, divider, and business value', async () => {
    await TestBed.configureTestingModule({
      imports: [PresentationValueCardHostComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(PresentationValueCardHostComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const cards = [...root.querySelectorAll('.presentation-value-card')];

    expect(cards).toHaveLength(6);
    expect(cards[0].querySelector('.presentation-value-card-heading')?.textContent).toContain(
      'Reduced delay caused by missing completion records',
    );
    expect(cards[0].querySelector('.presentation-value-card-heading')?.textContent).toContain(
      '8.6',
    );
    expect(cards[0].querySelector('.presentation-value-status')?.textContent).toContain(
      'Delivered',
    );
    expect(cards[0].textContent).toContain('8.6');
    expect(cards[0].getAttribute('data-score-tier')).toBe('high');
    expect(cards[0].getAttribute('data-highlight')).toBe('recent-delivered');
    expect(cards[0].querySelector('.presentation-value-score')?.getAttribute('aria-label')).toBe(
      'Value score 8.6 out of 10.',
    );
    expect(cards[0].textContent).toContain('Reduced delay caused by missing completion records');
    expect(cards[0].querySelector('.presentation-value-card-divider')).toBeTruthy();
    expect(cards[0].textContent).toContain('Protects committed deliveries with cleaner proof');
    expect(cards[1].querySelector('.presentation-value-status')?.textContent).toContain('Upcoming');
    expect(cards[2].querySelector('.presentation-value-status')?.textContent).toContain('Watch');
    expect(cards[3].querySelector('.presentation-value-status')?.textContent).toContain(
      'Finance review',
    );
    expect(cards[3].getAttribute('aria-label')).toContain('Finance review');
    expect(cards[4].querySelector('.presentation-value-status')?.textContent).toContain(
      'Needs decision',
    );
    expect(cards[4].getAttribute('aria-label')).toContain('Needs decision');
    expect(cards[4].getAttribute('data-state')).toBe('at-risk');
    expect(cards[5].textContent).toContain('+3 material readiness gains');
    expect(cards[5].textContent).not.toContain('Grouped material readiness value');
    expect(cards[5].getAttribute('aria-label')).toContain('Top value score 7.4 out of 10.');
    expect(root.textContent).not.toContain('Contribution claim');
    expect(root.textContent).not.toContain('Evidence signal');
    expect(root.textContent).not.toContain('Repair queue');
    expect(root.textContent).not.toContain('Mapping rule');
    expect(root.textContent).not.toContain('Coverage matrix');
    expect(root.textContent).not.toContain('Unsupported story');
    expect(root.textContent).not.toContain('Forecast needs review');
    for (const card of cards) {
      expect(card.querySelector('.presentation-value-score')?.textContent?.trim()).toMatch(
        /^\d+\.\d$/,
      );
      expect(card.querySelector('.presentation-value-status')?.textContent?.trim()).toBeTruthy();
      expect(card.querySelector('.presentation-value-card-divider')).toBeTruthy();
      expect(
        card.querySelector('.presentation-value-card-title')?.textContent?.trim(),
      ).toBeTruthy();
      expect(
        card.querySelector('.presentation-value-card-business')?.textContent?.trim(),
      ).toBeTruthy();
    }
  });
});

function valueCard(
  id: string,
  title: string,
  status: PresentationTimelineValueCard['status'],
  visualState: PresentationTimelineValueCard['visualState'],
  score: number,
): PresentationTimelineValueCard {
  const selectionRoles =
    status === 'delivered'
      ? (['recent-delivered', 'ready-to-brief'] as const)
      : status === 'upcoming'
        ? (['near-term-upcoming'] as const)
        : status === 'needsValidation'
          ? (['sponsor-attention', 'needs-validation'] as const)
          : (['sponsor-attention'] as const);
  return {
    id,
    title,
    shortDescription: title,
    businessValue: 'Protects committed deliveries with cleaner proof before leadership review.',
    valueScore: score,
    valueScoreLabel: score.toFixed(1),
    status,
    statusLabel: status,
    visualState,
    date: '2026-05-15',
    initiativeId: 'initiative-1',
    initiativeName: 'Supplier visibility',
    programId: 'program-1',
    programName: 'Material readiness',
    categoryTags: ['Material Readiness'],
    kpiTags: ['Shortage Advance Warning Days'],
    evidenceReadinessLabel: 'Evidence ready',
    readinessStatusLabel: 'Ready to brief',
    compactDisplayLabel: `${title} ${score.toFixed(1)}`,
    selectionRoles: [...selectionRoles],
    primarySelectionRole: selectionRoles[0],
    decisionNeeded: 'Confirm review',
    leadershipAction: 'Confirm review',
    highImpact: score >= 8.5,
  };
}
