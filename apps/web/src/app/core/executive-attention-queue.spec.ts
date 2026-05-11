import type { OutcomeMappingGap, ValueItemContributionClaim } from '@value-trak/types';
import {
  buildExecutiveAttentionQueue,
  timelineMarkerToAttentionSource,
  type ExecutiveAttentionQueueSource,
} from './executive-attention-queue';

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

function source(overrides: Partial<ExecutiveAttentionQueueSource> = {}): ExecutiveAttentionQueueSource {
  return {
    id: 'value-1',
    title: 'Material constraint visibility',
    businessOutcome: 'Supplier shortage risk surfaced before line impact.',
    programName: 'Material Readiness',
    initiativeName: 'Supplier constraint cockpit',
    dueDate: '2026-06-15',
    impactScore: 8,
    evidenceSummary: '',
    valueItemCount: 1,
    contributionClaims: [claim()],
    detailHref: '/programs/program-1',
    ...overrides,
  };
}

function gap(overrides: Partial<OutcomeMappingGap> = {}): OutcomeMappingGap {
  return {
    gapId: 'gap-1',
    gapType: 'claims_without_evidence',
    title: 'Claims without evidence',
    severity: 'high',
    count: 2,
    affectedProgramNames: ['Material Readiness'],
    affectedOutcomeNames: ['Supplier delay visibility'],
    affectedRecordSamples: ['Supplier commitment risk'],
    recommendedAction: 'Attach source-backed evidence.',
    actionLabel: 'Attach evidence',
    isActionEnabled: true,
    ...overrides,
  };
}

describe('executive attention queue', () => {
  it('prioritizes at-risk stories while keeping the queue capped', () => {
    const items = buildExecutiveAttentionQueue({
      today: '2026-05-07',
      limit: 3,
      sources: [
        source({
          id: 'risk',
          title: 'AOG response blocker',
          businessOutcome: 'Faster engineering response to production and AOG issues.',
          contributionClaims: [
            claim({
              id: 'risk-claim',
              realizationStatus: 'at_risk',
              evidenceSignalIds: ['evidence-1'],
              evidenceSignals: [
                {
                  id: 'evidence-1',
                  evidenceType: 'measured',
                  signalName: 'AOG response',
                  signalSummary: 'Response time review shows blocker.',
                  confidence: 'high',
                  evidenceStrength: 'strong',
                  freshness: 'current',
                },
              ],
            }),
          ],
        }),
        source({ id: 'evidence', title: 'Evidence gap' }),
        source({ id: 'forecast', title: 'Forecast review' }),
        source({ id: 'no-value', title: 'No value', valueItemCount: 0, contributionClaims: [] }),
      ],
    });

    expect(items).toHaveLength(3);
    expect(items[0]).toMatchObject({
      title: 'AOG response blocker',
      reasonKey: 'at_risk',
      nextAction: 'Resolve blocker',
    });
  });

  it('detects high-impact due-soon stories that are not ready to brief', () => {
    const [item] = buildExecutiveAttentionQueue({
      today: '2026-05-07',
      sources: [
        source({
          dueDate: '2026-05-30',
          impactScore: 9,
          evidenceSummary: 'Operations review is planned.',
          contributionClaims: [],
        }),
      ],
    });

    expect(item.reasonKey).toBe('high_impact_due_soon_not_ready');
    expect(item.reason).toContain('High-impact value is due soon');
  });

  it('uses business-facing labels for evidence, forecast, stale evidence, and missing value stories', () => {
    const items = buildExecutiveAttentionQueue({
      today: '2026-05-07',
      sources: [
        source({ id: 'missing-evidence', contributionClaims: [claim({ id: 'missing' })] }),
        source({
          id: 'stale',
          title: 'MRB evidence refresh',
          evidenceSummary: 'MRB review exists.',
          contributionClaims: [
            claim({
              id: 'stale-claim',
              evidenceSignalIds: ['stale-evidence'],
              evidenceSignals: [
                {
                  id: 'stale-evidence',
                  evidenceType: 'measured',
                  signalName: 'MRB aging',
                  signalSummary: 'MRB aging proof is older than the review window.',
                  confidence: 'medium',
                  evidenceStrength: 'moderate',
                  freshness: 'stale',
                },
              ],
            }),
          ],
        }),
        source({
          id: 'no-value',
          title: 'Unmapped completion workstream',
          valueItemCount: 0,
          contributionClaims: [],
        }),
      ],
      limit: 5,
    });

    expect(items.map((item) => item.nextAction)).toEqual(
      expect.arrayContaining(['Attach evidence', 'Refresh evidence', 'Add value item']),
    );
    expect(JSON.stringify(items)).not.toMatch(/ContributionClaim|EvidenceSignal|repair/i);
  });

  it('turns governance gaps into concise attention items with detail links', () => {
    const [item] = buildExecutiveAttentionQueue({
      gaps: [
        gap({
          sourceContexts: [
            {
              contextId: 'value-1',
              contextType: 'value_item',
              label: 'Supplier commitment risk',
              sourcePath: 'program_detail',
              programId: 'program-1',
              programName: 'Material Readiness',
              valueItemTitle: 'Supplier commitment risk',
              outcomeName: 'Supplier delay visibility',
            },
          ],
        }),
      ],
    });

    expect(item).toMatchObject({
      businessOutcome: 'Supplier delay visibility',
      nextAction: 'Attach evidence',
      detailHref: '/programs/program-1',
      contextLabel: 'Material Readiness',
    });
  });

  it('maps timeline markers into queue sources without exposing mechanics', () => {
    const markerSource = timelineMarkerToAttentionSource(
      {
        id: 'marker-1',
        title: 'Completion blocker closure',
        outcomeStatement: 'Reduced delay caused by open completion blockers.',
        startDate: '2026-06-01',
        endDate: null,
        impactScore: 8,
        impactLabel: 'High impact',
        valueCategoryId: 'cat-1',
        valueCategoryName: 'Manufacturing performance',
        kpis: [],
        contributionClaims: [],
      },
      { programName: 'Production Completion', initiativeName: 'Blocker visibility' },
    );

    const [item] = buildExecutiveAttentionQueue({
      today: '2026-05-07',
      sources: [markerSource],
    });

    expect(item.businessOutcome).toBe('Reduced delay caused by open completion blockers.');
    expect(item.contextLabel).toBe('Production Completion / Blocker visibility');
  });
});
