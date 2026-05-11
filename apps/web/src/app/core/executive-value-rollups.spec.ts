import { createContributionClaimDraft, type EvidenceSignal, type IncrementalValueItem } from '@value-trak/types';
import {
  buildExecutiveClaimRollup,
  buildExecutiveInitiativeRollup,
  buildExecutiveValueItemRollup,
  hasExecutiveEvidence,
  valueItemNeedsExecutiveEvidence,
} from './executive-value-rollups';

describe('executive value rollups', () => {
  it('classifies ready, forecast, evidence, validation, and attention value items consistently', () => {
    const ready = valueItem('ready-value', [
      claim('ready-value', {
        realizationStatus: 'validated',
        evidenceSignals: [signal('ready-evidence')],
      }),
    ]);
    const needsEvidence = valueItem('needs-evidence', [
      claim('needs-evidence', { evidenceSignals: [] }),
    ]);
    const needsValidation = valueItem('needs-validation', [
      claim('needs-validation', {
        confidence: 'low',
        evidenceSignals: [signal('weak-evidence', { evidenceStrength: 'weak', confidence: 'low' })],
      }),
    ]);
    const noStory = valueItem('no-story', []);
    const atRisk = valueItem('at-risk', [
      claim('at-risk', { realizationStatus: 'at_risk', evidenceSignals: [signal('risk-evidence')] }),
    ]);

    const rollup = buildExecutiveValueItemRollup(
      [ready, needsEvidence, needsValidation, noStory, atRisk],
      { attentionItemIds: new Set(['at-risk']) },
    );

    expect(rollup.readyToBrief).toBe(1);
    expect(rollup.forecastReviewNeeded).toBe(2);
    expect(rollup.needsEvidence).toBe(2);
    expect(rollup.validationOrEvidenceNeeded).toBe(3);
    expect(rollup.atRiskOrAttentionNeeded).toBe(1);
    expect(rollup.valueItemsWithoutClaims).toBe(1);
    expect(rollup.itemIds.readyToBrief.has('ready-value')).toBe(true);
    expect(rollup.itemIds.validationOrEvidenceNeeded.has('no-story')).toBe(true);
  });

  it('keeps evidence checks contribution-safe and source-backed', () => {
    const withEvidenceSummary = valueItem('summary-only', [], {
      evidenceSummary: 'Observed in the material readiness review.',
    });
    const withClaimOnly = valueItem('claim-only', [claim('claim-only')]);

    expect(hasExecutiveEvidence(withEvidenceSummary)).toBe(true);
    expect(valueItemNeedsExecutiveEvidence(withEvidenceSummary)).toBe(true);
    expect(hasExecutiveEvidence(withClaimOnly)).toBe(false);
    expect(valueItemNeedsExecutiveEvidence(withClaimOnly)).toBe(true);
  });

  it('rolls contribution claims into executive readiness buckets', () => {
    const readyClaim = claim('ready-claim', {
      realizationStatus: 'validated',
      evidenceSignals: [signal('ready-claim-evidence')],
    });
    const staleClaim = claim('stale-claim', {
      evidenceSignals: [signal('stale-evidence', { freshness: 'stale' })],
    });
    const riskClaim = claim('risk-claim', { realizationStatus: 'at_risk' });

    const rollup = buildExecutiveClaimRollup([readyClaim, staleClaim, riskClaim]);

    expect(rollup.claims).toBe(3);
    expect(rollup.readyToBrief).toBe(1);
    expect(rollup.staleEvidence).toBe(1);
    expect(rollup.atRisk).toBe(1);
    expect(rollup.attentionNeeded).toBeGreaterThanOrEqual(2);
    expect(rollup.forecastReviewNeeded).toBe(1);
  });

  it('rolls initiative catalog posture without route-specific metric math', () => {
    const rollup = buildExecutiveInitiativeRollup([
      {
        readinessState: 'readyToBrief',
        valueItemCount: 2,
        evidenceNeeded: false,
        needsAttention: false,
        dueThisQuarter: true,
        averageImpactScore: 8,
      },
      {
        readinessState: 'needsEvidence',
        valueItemCount: 1,
        evidenceNeeded: true,
        needsAttention: true,
        dueThisQuarter: false,
        averageImpactScore: 5,
      },
      {
        readinessState: 'noValueStory',
        valueItemCount: 0,
        evidenceNeeded: true,
        needsAttention: true,
        dueThisQuarter: true,
        averageImpactScore: 7.5,
      },
    ]);

    expect(rollup.totalInitiatives).toBe(3);
    expect(rollup.readyToBrief).toBe(1);
    expect(rollup.needsEvidence).toBe(2);
    expect(rollup.unsupportedStories).toBe(1);
    expect(rollup.highImpactDueThisQuarter).toBe(2);
  });
});

function valueItem(
  id: string,
  contributionClaims: IncrementalValueItem['contributionClaims'] = [],
  overrides: Partial<IncrementalValueItem> = {},
): IncrementalValueItem {
  return {
    id,
    initiativeId: 'initiative-1',
    valueCategoryId: 'cat-1',
    title: id,
    outcomeStatement: 'Improve material readiness before production release.',
    impactScore: 7,
    impactLabel: 'High impact',
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    startDate: '2026-06-01',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '',
    notes: '',
    kpiIds: [],
    contributionClaims,
    createdBy: {
      id: 'user-1',
      email: 'value.owner@example.com',
      displayName: 'Value Owner',
      roles: ['contributor'],
      isActive: true,
    },
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}

function claim(
  valueItemId: string,
  overrides: Partial<ReturnType<typeof createContributionClaimDraft>> = {},
) {
  return {
    ...createContributionClaimDraft({
      valueItemId,
      outcomeMetricId: 'outcome-schedule-adherence',
      leadingIndicatorIds: ['indicator-material-availability-start'],
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
      realizationStatus: 'forecasted',
      confidence: 'medium',
      reviewCadence: 'monthly',
      nextReviewDate: '2026-06-01',
      evidenceSignalIds: overrides.evidenceSignals?.map((item) => item.id) ?? [],
    }),
    ...overrides,
  };
}

function signal(id: string, overrides: Partial<EvidenceSignal> = {}): EvidenceSignal {
  return {
    id,
    contributionClaimId: 'claim-1',
    valueItemId: 'value-1',
    evidenceType: 'measured',
    signalName: 'Material readiness',
    signalSummary: 'Material readiness evidence is source-backed.',
    relatedLeadingIndicatorId: 'indicator-material-availability-start',
    unitOfMeasure: 'percent',
    displayValue: '84% material readiness',
    timeWindow: '2026-05-01',
    sourceLabel: 'MES readiness review',
    sourceSystem: 'MES',
    freshness: 'current',
    confidence: 'high',
    evidenceStrength: 'strong',
    ...overrides,
  };
}
