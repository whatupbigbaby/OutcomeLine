import type { RepairAction, ValueItemContributionClaim } from '@value-trak/types';
import {
  buildLeadershipDecisionLedger,
  repairActionToLeadershipDecision,
  type LeadershipDecisionSource,
} from './leadership-decision-ledger';

function claim(
  overrides: Partial<ValueItemContributionClaim> = {},
): ValueItemContributionClaim {
  return {
    id: 'claim-1',
    outcomeMetricId: 'outcome-1',
    contributionType: 'cycle_time_reduction',
    attributionStrength: 'contributing',
    claimSummary: 'Shorter material shortage response',
    valueHypothesis: 'Improves release readiness',
    leadershipInterpretation: 'Use as forecast until evidence is attached',
    realizationStatus: 'forecasted',
    confidence: 'medium',
    additiveSafe: true,
    evidenceSignalIds: [],
    ...overrides,
  };
}

function repairAction(overrides: Partial<RepairAction> = {}): RepairAction {
  return {
    id: 'repair-1',
    scopeType: 'value_item',
    scopeId: 'value-1',
    issueType: 'forecast_needs_validation',
    title: 'Validate material readiness forecast',
    description: 'Forecast needs operations review.',
    recommendedNextStep: 'Validate shortage reduction with source evidence.',
    status: 'assigned',
    priority: 'high',
    ownerName: 'Operations sponsor',
    dueDate: '2026-06-15',
    createdAt: '2026-05-01',
    updatedAt: '2026-05-02',
    auditEvents: [],
    businessContext: 'Material readiness proof point',
    ...overrides,
  };
}

describe('leadership decision ledger', () => {
  it('reuses saved repair actions as recorded leadership decisions', () => {
    const decision = repairActionToLeadershipDecision(repairAction());

    expect(decision).toMatchObject({
        decision: 'Validate',
        targetLabel: 'Material readiness proof point',
        targetType: 'Value item',
        owner: 'Operations sponsor',
        status: 'In review',
        dateLabel: 'Review by Jun 15',
    });
  });

  it('prioritizes unblock decisions for at-risk value stories', () => {
    const sources: LeadershipDecisionSource[] = [
      {
        id: 'value-1',
        title: 'AOG response coverage',
        startDate: '2026-05-20',
        impactScore: 8,
        contributionClaims: [
          claim({
            id: 'claim-risk',
            realizationStatus: 'at_risk',
            evidenceSignalIds: ['evidence-1'],
          }),
        ],
      },
      {
        id: 'value-2',
        title: 'Kit readiness scan',
        startDate: '2026-05-12',
        contributionClaims: [],
      },
    ];

    const decisions = buildLeadershipDecisionLedger({ sources, limit: 2 });

    expect(decisions[0]).toMatchObject({
        decision: 'Unblock',
        targetLabel: 'AOG response coverage',
    });
    expect(decisions[1]).toMatchObject({
        decision: 'Validate',
        targetLabel: 'Kit readiness scan',
    });
  });

  it('keeps the ledger capped for executive scan paths', () => {
    const decisions = buildLeadershipDecisionLedger({
      repairActions: [
        repairAction({ id: 'repair-1', businessContext: 'Story 1' }),
        repairAction({ id: 'repair-2', businessContext: 'Story 2' }),
        repairAction({ id: 'repair-3', businessContext: 'Story 3' }),
      ],
      sources: [
        { id: 'value-1', title: 'Story 4', contributionClaims: [] },
        { id: 'value-2', title: 'Story 5', contributionClaims: [] },
      ],
      limit: 4,
    });

    expect(decisions.length).toBe(4);
  });
});
