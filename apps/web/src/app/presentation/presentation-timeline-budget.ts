export type PresentationTimelineBudgetPreset =
  | 'manufacturing'
  | 'supply-chain'
  | 'engineering'
  | 'customer-support'
  | 'all-programs';

export type PresentationTimelineBudgetDensity = 'executive-concise' | 'standard' | 'detail';

export type PresentationTimelineBudgetProfile = 'all-programs-concise' | 'focused-preset';

export type PresentationTimelineBudget = {
  profile: PresentationTimelineBudgetProfile;
  maxVisibleProgramGroups: number;
  maxVisibleInitiativeRows: number;
  maxVisibleValueCards: number;
  maxVisibleValueCardsPerRow: number;
  maxVisibleSponsorAttentionItemsPerProgram: number;
  maxTitleCharactersPerCard: number;
  maxBusinessValueCharactersPerCard: number;
  maxLegendItems: number;
  maxStatusLabelsPerRow: number;
  maxHeaderMetricCards: number;
};

export type ResolvePresentationTimelineBudgetInput = {
  selectedPortfolioPreset: PresentationTimelineBudgetPreset;
  density: PresentationTimelineBudgetDensity;
  hasExplicitProgramScope: boolean;
  configuredMaxInitiativeRows: number;
  configuredMaxValueCardsPerRow: number;
};

const ALL_PROGRAMS_CONCISE_BUDGET: PresentationTimelineBudget = {
  profile: 'all-programs-concise',
  maxVisibleProgramGroups: 5,
  maxVisibleInitiativeRows: 5,
  maxVisibleValueCards: 8,
  maxVisibleValueCardsPerRow: 2,
  maxVisibleSponsorAttentionItemsPerProgram: 1,
  maxTitleCharactersPerCard: 56,
  maxBusinessValueCharactersPerCard: 96,
  maxLegendItems: 5,
  maxStatusLabelsPerRow: 0,
  maxHeaderMetricCards: 3,
};

const FOCUSED_PRESET_BUDGET: PresentationTimelineBudget = {
  profile: 'focused-preset',
  maxVisibleProgramGroups: 4,
  maxVisibleInitiativeRows: 6,
  maxVisibleValueCards: 10,
  maxVisibleValueCardsPerRow: 2,
  maxVisibleSponsorAttentionItemsPerProgram: 1,
  maxTitleCharactersPerCard: 64,
  maxBusinessValueCharactersPerCard: 112,
  maxLegendItems: 5,
  maxStatusLabelsPerRow: 0,
  maxHeaderMetricCards: 3,
};

// Hard presentation budgets define the maximum readable content before the
// slide enters HTML rendering. Configuration controls can reduce these numbers
// but cannot expand them, which keeps screenshot/export output deterministic.
// Row status-label budget is intentionally zero: row labels are limited to
// project/program name plus one business outcome so the cards and header carry
// the executive story without duplicate chips.
export function resolvePresentationTimelineBudget(
  input: ResolvePresentationTimelineBudgetInput,
): PresentationTimelineBudget {
  const base =
    input.selectedPortfolioPreset === 'all-programs' && !input.hasExplicitProgramScope
      ? ALL_PROGRAMS_CONCISE_BUDGET
      : FOCUSED_PRESET_BUDGET;
  const densityMaxRows = input.density === 'executive-concise' ? 5 : base.maxVisibleInitiativeRows;
  const densityMaxCards = input.density === 'executive-concise' ? 8 : base.maxVisibleValueCards;

  return {
    ...base,
    maxVisibleInitiativeRows: Math.min(
      base.maxVisibleInitiativeRows,
      densityMaxRows,
      positiveCap(input.configuredMaxInitiativeRows, base.maxVisibleInitiativeRows),
    ),
    maxVisibleValueCards: Math.min(base.maxVisibleValueCards, densityMaxCards),
    maxVisibleValueCardsPerRow: Math.min(
      base.maxVisibleValueCardsPerRow,
      positiveCap(input.configuredMaxValueCardsPerRow, base.maxVisibleValueCardsPerRow),
    ),
  };
}

function positiveCap(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}
