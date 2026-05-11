import type { ValueItemContributionClaim } from '@value-trak/types';
import {
  assembleContributionClaimsForValueItem,
  normalizeContributionClaimsForValueItem,
} from './claim-evidence-normalization';

describe('claim/evidence normalization helpers', () => {
  const claim: ValueItemContributionClaim = {
    id: 'claim-test',
    valueItemId: 'value-test',
    outcomeMetricId: 'outcome-schedule-adherence',
    leadingIndicatorIds: ['indicator-material-availability'],
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    claimSummary: 'Material readiness visibility may reduce schedule risk.',
    valueHypothesis:
      'Earlier shortage review gives planners more time to adjust work release.',
    leadershipInterpretation:
      'Treat as schedule-risk reduction until measured release evidence is reviewed.',
    realizationStatus: 'in_progress',
    confidence: 'medium',
    reviewCadence: 'monthly',
    reviewOwner: 'Supply readiness lead',
    additiveSafe: false,
    evidenceSignalIds: ['evidence-test'],
    evidenceSignals: [
      {
        id: 'evidence-test',
        evidenceType: 'realization_review',
        signalName: 'Work-release readiness review',
        signalSummary:
          'Operations reviewed shortage visibility against the release plan.',
        sourceLabel: 'Work-release readiness review',
        sourceSystem: 'Manual Review',
        confidence: 'medium',
        evidenceStrength: 'moderate',
      },
    ],
  };

  it('separates first-class claim and evidence records without losing trust metadata', () => {
    const normalized = normalizeContributionClaimsForValueItem('value-test', [
      claim,
    ]);

    expect(normalized.contributionClaims).toHaveLength(1);
    expect(normalized.evidenceSignals).toHaveLength(1);
    expect(normalized.contributionClaims[0].claim).toEqual(
      expect.objectContaining({
        id: 'claim-test',
        valueItemId: 'value-test',
        outcomeMetricId: 'outcome-schedule-adherence',
        realizationStatus: 'in_progress',
        reviewOwner: 'Supply readiness lead',
        additiveSafe: false,
        evidenceSignalIds: ['evidence-test'],
      }),
    );
    expect(normalized.contributionClaims[0].claim.evidenceSignals).toBeUndefined();
    expect(normalized.evidenceSignals[0].signal).toEqual(
      expect.objectContaining({
        id: 'evidence-test',
        contributionClaimId: 'claim-test',
        valueItemId: 'value-test',
        sourceLabel: 'Work-release readiness review',
        sourceSystem: 'Manual Review',
      }),
    );
  });

  it('assembles the legacy embedded value-item payload in stable source order', () => {
    const normalized = normalizeContributionClaimsForValueItem('value-test', [
      claim,
      { ...claim, id: 'claim-second', evidenceSignalIds: [], evidenceSignals: [] },
    ]);

    const assembled = assembleContributionClaimsForValueItem(
      normalized.contributionClaims,
      normalized.evidenceSignals,
    );

    expect(assembled.map((entry) => entry.id)).toEqual([
      'claim-test',
      'claim-second',
    ]);
    expect(assembled[0].evidenceSignals?.map((signal) => signal.id)).toEqual([
      'evidence-test',
    ]);
    expect(assembled[0].evidenceSignalIds).toEqual(['evidence-test']);
  });
});
