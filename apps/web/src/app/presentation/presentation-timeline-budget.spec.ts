import { describe, expect, it } from 'vitest';
import { resolvePresentationTimelineBudget } from './presentation-timeline-budget';

describe('presentation timeline budget', () => {
  it('uses the concise All Programs caps when no program scope is selected', () => {
    const budget = resolvePresentationTimelineBudget({
      selectedPortfolioPreset: 'all-programs',
      density: 'standard',
      hasExplicitProgramScope: false,
      configuredMaxInitiativeRows: 8,
      configuredMaxValueCardsPerRow: 6,
    });

    expect(budget).toMatchObject({
      profile: 'all-programs-concise',
      maxVisibleProgramGroups: 5,
      maxVisibleInitiativeRows: 5,
      maxVisibleValueCards: 8,
      maxVisibleValueCardsPerRow: 2,
      maxVisibleSponsorAttentionItemsPerProgram: 1,
      maxLegendItems: 5,
      maxStatusLabelsPerRow: 0,
      maxHeaderMetricCards: 3,
    });
  });

  it('uses focused caps for portfolio presets and only lets configuration reduce them', () => {
    const budget = resolvePresentationTimelineBudget({
      selectedPortfolioPreset: 'manufacturing',
      density: 'detail',
      hasExplicitProgramScope: false,
      configuredMaxInitiativeRows: 3,
      configuredMaxValueCardsPerRow: 1,
    });

    expect(budget).toMatchObject({
      profile: 'focused-preset',
      maxVisibleProgramGroups: 4,
      maxVisibleInitiativeRows: 3,
      maxVisibleValueCards: 10,
      maxVisibleValueCardsPerRow: 1,
    });
  });

  it.each(['manufacturing', 'supply-chain', 'engineering', 'customer-support'] as const)(
    'keeps the %s preset inside focused one-slide budgets',
    (selectedPortfolioPreset) => {
      const budget = resolvePresentationTimelineBudget({
        selectedPortfolioPreset,
        density: 'standard',
        hasExplicitProgramScope: false,
        configuredMaxInitiativeRows: 12,
        configuredMaxValueCardsPerRow: 5,
      });

      expect(budget).toMatchObject({
        profile: 'focused-preset',
        maxVisibleProgramGroups: 4,
        maxVisibleInitiativeRows: 6,
        maxVisibleValueCards: 10,
        maxVisibleValueCardsPerRow: 2,
        maxVisibleSponsorAttentionItemsPerProgram: 1,
        maxStatusLabelsPerRow: 0,
      });
    },
  );
});
