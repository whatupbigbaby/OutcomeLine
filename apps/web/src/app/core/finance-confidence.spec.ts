import { createContributionClaimDraft, type EvidenceSignal, type IncrementalValueItem } from '@value-trak/types';
import { describe, expect, it } from 'vitest';
import { existingValueItem, parentInitiativeBase } from '../testing/value-trak-test-fixtures';
import { financeConfidenceForInitiative, financeConfidenceForValueItem } from './finance-confidence';

const financeEvidence: EvidenceSignal = {
  id: 'evidence-finance-validation',
  evidenceType: 'realization_review',
  signalName: 'Finance validation review',
  signalSummary: 'Finance validation confirmed actual working-capital release evidence.',
  relatedOutcomeMetricId: 'outcome-working-capital-released',
  relatedLeadingIndicatorId: 'indicator-inventory-buffer-days',
  unitOfMeasure: 'dollars_released',
  displayValue: '$420K validated release',
  sourceLabel: 'Finance validation package',
  sourceSystem: 'Finance Validation',
  freshness: 'current',
  confidence: 'high',
  evidenceStrength: 'strong',
};

const erpEvidence: EvidenceSignal = {
  ...financeEvidence,
  id: 'evidence-erp-inventory',
  evidenceType: 'measured',
  signalName: 'Inventory exposure visibility',
  signalSummary: 'ERP inventory review shows excess buffer exposure by program.',
  displayValue: '18 buffer days exposed',
  sourceLabel: 'ERP inventory review',
  sourceSystem: 'ERP',
};

function financeValueItem(
  overrides: Partial<IncrementalValueItem> = {},
  claimOverrides: Partial<ReturnType<typeof createContributionClaimDraft>> = {},
  evidenceSignals: EvidenceSignal[] = [erpEvidence],
): IncrementalValueItem {
  const claim = {
    ...createContributionClaimDraft({
      initiativeId: parentInitiativeBase.id,
      valueItemId: 'value-working-capital',
      outcomeMetricId: 'outcome-working-capital-released',
      leadingIndicatorIds: ['indicator-inventory-buffer-days'],
      contributionType: 'working_capital_release',
      attributionStrength: 'contributing',
      realizationStatus: 'forecasted',
      confidence: 'medium',
      reviewCadence: 'monthly',
      nextReviewDate: '2026-09-30',
      evidenceSignalIds: evidenceSignals.map((signal) => signal.id),
      forecastedImpact: {
        value: 420000,
        unitOfMeasure: 'dollars_released',
        displayValue: '$420K forecasted working capital release',
        timeHorizon: 'FY26',
        estimateType: 'owner_estimate',
        assumption: 'Inventory buffer days convert to releasable working capital only after Finance validates timing.',
        confidence: 'medium',
      },
    }),
    ...claimOverrides,
    evidenceSignals,
  };
  return {
    ...existingValueItem,
    id: 'value-working-capital',
    title: 'Working capital release forecast',
    outcomeStatement:
      'Inventory owners can review forecast working capital exposure before any release is claimed.',
    technicalInputSummary: 'Inventory exposure and buffer-day evidence for finance review.',
    evidenceSummary: evidenceSignals.length
      ? 'ERP inventory review supports exposure visibility.'
      : 'Owner forecast for working-capital release.',
    notes: 'Keep forecast dollars separated from validated release.',
    contributionClaims: [claim],
    kpiIds: [],
    linkedKPIs: [],
    ...overrides,
  };
}

describe('finance confidence derivation', () => {
  it('keeps forecast savings language out of financially validated posture', () => {
    const item = financeValueItem(
      {
        title: 'Labor savings forecast',
        outcomeStatement: 'Forecast savings from reduced rework loops need finance review.',
        evidenceSummary: 'Owner estimate for savings; no Finance validation attached.',
      },
      {
        contributionType: 'cost_avoidance',
        forecastedImpact: {
          value: 250000,
          unitOfMeasure: 'dollars_avoided',
          displayValue: '$250K forecast savings hypothesis',
          timeHorizon: 'FY26',
          estimateType: 'owner_estimate',
          assumption: 'Savings depend on rework avoidance and finance review.',
          confidence: 'medium',
        },
      },
      [],
    );

    const confidence = financeConfidenceForValueItem(item);

    expect(confidence.label).toBe('Forecast hypothesis');
    expect(confidence.label).not.toBe('Financially validated');
    expect(confidence.claimLanguage).toContain('forecast contribution');
  });

  it('labels finance-reviewed working-capital value as forecast until actual validation exists', () => {
    const item = financeValueItem(
      {},
      {
        forecastedImpact: {
          value: 420000,
          unitOfMeasure: 'dollars_released',
          displayValue: '$420K finance-reviewed working capital forecast',
          timeHorizon: 'FY26',
          estimateType: 'finance_reviewed',
          assumption: 'Finance reviewed the forecast basis but actual release timing is pending.',
          confidence: 'high',
        },
      },
      [financeEvidence],
    );

    const confidence = financeConfidenceForValueItem(item);

    expect(confidence.label).toBe('Finance-reviewed forecast');
    expect(confidence.claimLanguage).toContain('not realized or validated benefit');
    expect(confidence.label).not.toBe('Financially validated');
  });

  it('requires Finance validation before working-capital stories become financially validated', () => {
    const operationalItem = financeValueItem(
      {},
      {
        realizationStatus: 'realized',
        forecastedImpact: undefined,
      },
      [erpEvidence],
    );
    const validatedItem = financeValueItem(
      {},
      {
        realizationStatus: 'validated',
        confidence: 'high',
        forecastedImpact: undefined,
      },
      [financeEvidence],
    );

    expect(financeConfidenceForValueItem(operationalItem).label).toBe('Operationally evidenced');
    expect(financeConfidenceForValueItem(validatedItem).label).toBe('Financially validated');
  });

  it('keeps financial language without proof in needs-evidence or do-not-claim posture', () => {
    const item = financeValueItem(
      {
        evidenceSummary: '',
        notes: 'Savings claim needs source proof.',
      },
      {},
      [],
    );

    const itemConfidence = financeConfidenceForValueItem(item);
    const initiativeConfidence = financeConfidenceForInitiative({
      valueItems: [],
      contextText: ['Working capital release and inventory exposure initiative'],
    });

    expect(itemConfidence.label).toBe('Needs evidence');
    expect(initiativeConfidence.label).toBe('Do not claim yet');
    expect(initiativeConfidence.showOnInitiativeCard).toBe(true);
  });

  it('does not clutter operational-only value items with finance posture', () => {
    const confidence = financeConfidenceForValueItem(existingValueItem);

    expect(confidence.label).toBe('Not financial / operational value only');
    expect(confidence.isFinanciallyRelevant).toBe(false);
    expect(confidence.showOnInitiativeCard).toBe(false);
  });
});
