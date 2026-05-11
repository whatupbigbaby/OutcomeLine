import { describe, expect, it } from 'vitest';
import {
  scorePresentationValueItem,
  selectPresentationValueItems,
  type PresentationValuePriorityCard,
} from './presentation-value-prioritization';

describe('presentation value prioritization', () => {
  it('ranks high-value delivered proof, near-term ready value, then sponsor attention', () => {
    const delivered = card({
      id: 'delivered-proof',
      title: 'Delivered shortage recovery',
      date: '2026-04-15',
      valueScore: 9.1,
      status: 'delivered',
      visualState: 'validated',
      selectionRoles: ['recent-delivered', 'ready-to-brief'],
      evidenceReadinessLabel: 'delivered, evidence ready',
    });
    const upcoming = card({
      id: 'near-term-ready',
      title: 'Near-term part availability',
      date: '2026-06-15',
      valueScore: 8.7,
      status: 'upcoming',
      visualState: 'forecast',
      selectionRoles: ['near-term-upcoming'],
      evidenceReadinessLabel: 'upcoming, evidence ready',
    });
    const attention = card({
      id: 'sponsor-attention',
      title: 'Supplier decision needed',
      date: '2026-06-20',
      valueScore: 9.4,
      status: 'atRisk',
      visualState: 'at-risk',
      selectionRoles: ['sponsor-attention', 'needs-validation'],
      leadershipAction: 'Unblock',
      evidenceReadinessLabel: 'decision needed',
      readinessStatusLabel: 'Needs validation',
    });

    const options = { todayIso: '2026-05-03', portfolioPreset: 'supply-chain' as const };
    expect(scorePresentationValueItem(delivered, options)).toBeGreaterThan(
      scorePresentationValueItem(upcoming, options),
    );
    expect(scorePresentationValueItem(upcoming, options)).toBeGreaterThan(
      scorePresentationValueItem(attention, options),
    );
  });

  it('balances program coverage before filling extra slide space', () => {
    const selected = selectPresentationValueItems(
      [
        {
          item: 'program-1-primary',
          programId: 'program-1',
          card: card({ id: 'program-1-primary', programId: 'program-1', valueScore: 9.4 }),
        },
        {
          item: 'program-1-duplicate',
          programId: 'program-1',
          card: card({
            id: 'program-1-duplicate',
            programId: 'program-1',
            title: 'Delivered shortage recovery duplicate',
            businessValue:
              'Improved supplier shortage recovery so material teams can protect production starts.',
            valueScore: 9.1,
          }),
        },
        {
          item: 'program-2-primary',
          programId: 'program-2',
          card: card({
            id: 'program-2-primary',
            programId: 'program-2',
            title: 'Near-term AOG response',
            businessValue:
              'Improved AOG response confidence so support teams can protect return-to-service flow.',
            valueScore: 8.2,
            status: 'upcoming',
            visualState: 'forecast',
            selectionRoles: ['near-term-upcoming'],
          }),
        },
        {
          item: 'program-3-primary',
          programId: 'program-3',
          card: card({
            id: 'program-3-primary',
            programId: 'program-3',
            title: 'Engineering blocker decision',
            businessValue:
              'Improved engineering blocker visibility so leaders can resolve validation gaps sooner.',
            valueScore: 8.1,
            status: 'needsValidation',
            visualState: 'evidence-needed',
            selectionRoles: ['sponsor-attention', 'needs-validation'],
            leadershipAction: 'Validate',
          }),
        },
      ],
      {
        todayIso: '2026-05-03',
        portfolioPreset: 'all-programs',
        maxItems: 3,
        balanceProgramCoverage: true,
      },
    );

    expect(selected.map((item) => item.item)).toEqual([
      'program-1-primary',
      'program-2-primary',
      'program-3-primary',
    ]);
  });

  it('penalizes duplicate business themes when a different value story is available', () => {
    const selected = selectPresentationValueItems(
      [
        {
          item: 'primary-shortage',
          card: card({ id: 'primary-shortage', valueScore: 9.2 }),
        },
        {
          item: 'duplicate-shortage',
          card: card({
            id: 'duplicate-shortage',
            title: 'Delivered shortage recovery follow-up',
            businessValue:
              'Improved supplier shortage recovery so material teams can protect production starts.',
            valueScore: 9.0,
          }),
        },
        {
          item: 'distinct-readiness',
          card: card({
            id: 'distinct-readiness',
            title: 'Inspection readiness',
            businessValue:
              'Improved inspection readiness so final assembly leaders can reduce release delay.',
            valueScore: 8.1,
          }),
        },
      ],
      {
        todayIso: '2026-05-03',
        portfolioPreset: 'manufacturing',
        maxItems: 2,
      },
    );

    expect(selected.map((item) => item.item)).toEqual(['primary-shortage', 'distinct-readiness']);
  });
});

function card(
  overrides: Partial<PresentationValuePriorityCard> = {},
): PresentationValuePriorityCard {
  return {
    id: 'value-1',
    title: 'Delivered shortage recovery',
    shortDescription: 'Material teams see shortage risk earlier.',
    businessValue:
      'Improved supplier shortage recovery so material teams can protect production starts.',
    valueScore: 8.8,
    status: 'delivered',
    visualState: 'validated',
    date: '2026-04-15',
    programId: 'program-1',
    categoryTags: ['Material Readiness'],
    kpiTags: ['Shortage Advance Warning Days'],
    evidenceReadinessLabel: 'delivered, evidence ready',
    readinessStatusLabel: 'Evidence ready',
    selectionRoles: ['recent-delivered', 'ready-to-brief'],
    leadershipAction: 'Confirm review',
    highImpact: true,
    ...overrides,
  };
}
