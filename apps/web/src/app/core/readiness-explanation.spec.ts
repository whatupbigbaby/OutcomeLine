import type { EvidenceSignal, ValueItemContributionClaim } from '@value-trak/types';
import { explainContributionClaimReadiness, explainReadiness } from './readiness-explanation';

function claim(overrides: Partial<ValueItemContributionClaim> = {}): ValueItemContributionClaim {
  return {
    id: 'claim-1',
    outcomeMetricId: 'outcome-1',
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    claimSummary: 'Improves material readiness before release.',
    valueHypothesis: 'Shortage risk should be visible earlier.',
    leadershipInterpretation: 'Use as forecast until source evidence is attached.',
    realizationStatus: 'forecasted',
    confidence: 'medium',
    additiveSafe: true,
    evidenceSignalIds: [],
    ...overrides,
  };
}

function signal(overrides: Partial<EvidenceSignal> = {}): EvidenceSignal {
  return {
    id: 'evidence-1',
    evidenceType: 'measured',
    signalName: 'Material readiness',
    signalSummary: 'Material readiness review is source-backed.',
    confidence: 'high',
    evidenceStrength: 'strong',
    freshness: 'current',
    ...overrides,
  };
}

describe('readiness explanation', () => {
  it('explains each executive readiness state without raw field names', () => {
    const states = [
      explainReadiness({ state: 'ready', hasEvidence: true }),
      explainReadiness({ state: 'forecast', isForecast: true }),
      explainReadiness({ state: 'needs_evidence' }),
      explainReadiness({ state: 'needs_validation', hasWeakEvidence: true }),
      explainReadiness({ state: 'at_risk', isAtRisk: true }),
    ];

    expect(states.map((state) => state.label)).toEqual([
      'Delivered',
      'Upcoming',
      'Missing value link',
      'Watch',
      'Needs decision',
    ]);
    expect(JSON.stringify(states)).not.toMatch(/ContributionClaim|EvidenceSignal|realizationStatus/i);
  });

  it('keeps forecast separate from realized proof', () => {
    const explanation = explainContributionClaimReadiness(
      claim({
        evidenceSignalIds: ['evidence-1'],
        evidenceSignals: [signal()],
      }),
    );

    expect(explanation.label).toBe('Upcoming');
    expect(explanation.why).toContain('expected or in flight');
    expect(explanation.nextStep).toBe('Review forecast');
  });

  it('moves validated evidence-backed claims to ready to brief', () => {
    const explanation = explainContributionClaimReadiness(
      claim({
        realizationStatus: 'validated',
        evidenceSignalIds: ['evidence-1'],
        evidenceSignals: [signal()],
      }),
    );

    expect(explanation.label).toBe('Delivered');
    expect(explanation.evidenceStatus).toContain('Evidence is attached');
  });

  it('calls out missing and stale evidence as different next steps', () => {
    const missing = explainContributionClaimReadiness(claim());
    const stale = explainContributionClaimReadiness(
      claim({
        evidenceSignalIds: ['evidence-1'],
        evidenceSignals: [signal({ freshness: 'stale' })],
      }),
    );

    expect(missing).toMatchObject({
      label: 'Missing value link',
      nextStep: 'Attach evidence',
    });
    expect(stale).toMatchObject({
      label: 'Watch',
      nextStep: 'Refresh evidence',
    });
  });

  it('prioritizes at-risk blockers over other readiness cues', () => {
    const explanation = explainContributionClaimReadiness(
      claim({
        realizationStatus: 'at_risk',
        evidenceSignalIds: ['evidence-1'],
        evidenceSignals: [signal()],
      }),
    );

    expect(explanation).toMatchObject({
      label: 'Needs decision',
      nextStep: 'Resolve blocker',
    });
  });
});
