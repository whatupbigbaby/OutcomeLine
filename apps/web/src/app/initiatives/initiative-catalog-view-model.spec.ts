import { describe, expect, it } from 'vitest';

import type {
  CatalogChip,
  InitiativeCatalogBaseView,
  InitiativeReadinessState,
  ValueCoverageState,
} from './initiative-catalog.models';
import { nextBestActionLabelFor } from './initiative-catalog-view-model';

const outcomeChip: CatalogChip = { id: 'outcome-schedule', label: 'Schedule adherence' };
const valueTypeChip: CatalogChip = { id: 'type-flow', label: 'Production flow' };

function catalogView(
  overrides: {
    valueItemCount?: number;
    readinessState?: InitiativeReadinessState;
    allOutcomeChips?: CatalogChip[];
    valueTypes?: CatalogChip[];
    valueCoverageState?: ValueCoverageState;
    evidenceNeeded?: boolean;
    highImpactLowReadiness?: boolean;
  } = {},
): InitiativeCatalogBaseView {
  return {
    valueItemCount: overrides.valueItemCount ?? 1,
    readiness: {
      state: overrides.readinessState ?? 'readyToBrief',
      label: 'Delivered',
      summary: 'Ready for executive review.',
    },
    allOutcomeChips: overrides.allOutcomeChips ?? [outcomeChip],
    valueTypes: overrides.valueTypes ?? [valueTypeChip],
    valueCoverageState: overrides.valueCoverageState ?? 'covered',
    evidenceNeeded: overrides.evidenceNeeded ?? false,
    highImpactLowReadiness: overrides.highImpactLowReadiness ?? false,
  } as InitiativeCatalogBaseView;
}

describe('nextBestActionLabelFor', () => {
  it('asks for a value item before any other initiative action', () => {
    expect(
      nextBestActionLabelFor(
        catalogView({
          valueItemCount: 0,
          readinessState: 'atRisk',
          evidenceNeeded: true,
          allOutcomeChips: [],
          valueTypes: [],
        }),
      ),
    ).toBe('Add value item');
  });

  it('uses a blocker action for at-risk initiatives with value coverage', () => {
    expect(nextBestActionLabelFor(catalogView({ readinessState: 'atRisk' }))).toBe(
      'Resolve blocker',
    );
  });

  it('uses an evidence action when the story needs proof support', () => {
    expect(
      nextBestActionLabelFor(
        catalogView({ readinessState: 'needsEvidence', evidenceNeeded: true }),
      ),
    ).toBe('Attach evidence');
  });

  it('uses a value-story action when outcome or value coverage is missing', () => {
    expect(nextBestActionLabelFor(catalogView({ allOutcomeChips: [] }))).toBe(
      'Clarify value story',
    );
    expect(nextBestActionLabelFor(catalogView({ valueTypes: [] }))).toBe('Clarify value story');
  });

  it('uses a forecast review action for forecast or validation posture', () => {
    expect(nextBestActionLabelFor(catalogView({ readinessState: 'forecast' }))).toBe(
      'Review forecast',
    );
    expect(nextBestActionLabelFor(catalogView({ readinessState: 'needsValidation' }))).toBe(
      'Review forecast',
    );
    expect(nextBestActionLabelFor(catalogView({ highImpactLowReadiness: true }))).toBe(
      'Review forecast',
    );
  });

  it('uses delivered language for ready initiatives', () => {
    expect(nextBestActionLabelFor(catalogView({ readinessState: 'readyToBrief' }))).toBe(
      'Delivered',
    );
  });
});
