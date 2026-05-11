import {
  attributionStrengthLabel,
  contributionClaimReviewBadges,
  contributionReviewBadgeLabel,
  createContributionClaimDraft,
  briefingReadinessLabel,
  formatEvidenceSignalDisplay,
  generateExecutiveTalkingPoint,
  getBriefingReadiness,
  getReviewState,
  orderedEvidenceSignals,
  outcomeMetricById,
  realizationStatusLabel,
  reviseContributionClaim,
  suggestOutcomeContributionFromValueItem,
  type EvidenceSignal,
} from '@value-trak/types';

describe('operational impact contribution helpers', () => {
  it('suggests outcome contributions from material readiness language', () => {
    const suggestion = suggestOutcomeContributionFromValueItem({
      title: 'Earlier material readiness for production starts',
      valueSubTypeName: 'Material Readiness',
      outcomeStatement:
        'Production teams can see material gaps before scheduled starts.',
    });

    expect(suggestion.likelyBusinessOutcomeMetrics.map((metric) => metric.name)).toContain(
      'Schedule Adherence',
    );
    expect(suggestion.likelyLeadingIndicators.map((indicator) => indicator.name)).toContain(
      'Material Availability at Start of Work',
    );
    expect(suggestion.defaultContributionType).toBe('risk_reduction');
    expect(suggestion.defaultAttributionStrength).toBe('contributing');
    expect(suggestion.suggestedUnits).toContain('percent');
    expect(suggestion.suggestedClaimSummary).toContain('Schedule Adherence');
    expect(suggestion.suggestedReviewCadence).toBe('monthly');
  });

  it('inherits parent/program outcome context for new initiative suggestions', () => {
    const suggestion = suggestOutcomeContributionFromValueItem(
      {
        title: 'Inspection readiness child workflow',
        outcomeStatement: 'Inspection teams can close package gaps before release review.',
        parentOutcomeNames: ['Aircraft Delivery Performance', 'Schedule Adherence'],
      },
      {
        programName: 'Production Completion Readiness',
        programObjective: 'Protect committed aircraft delivery performance.',
      },
      {
        initiativeTitle: 'Inspection readiness child workflow',
        initiativeDescription: 'Control inspection package readiness and closeout record gaps.',
        parentOutcomeNames: ['Aircraft Delivery Performance', 'Schedule Adherence'],
      },
    );

    expect(suggestion.likelyBusinessOutcomeMetrics[0].name).toBe(
      'Aircraft Delivery Performance',
    );
    expect(suggestion.likelyLeadingIndicators.map((indicator) => indicator.name)).toContain(
      'Inspection Package Readiness',
    );
  });

  it('suggests value-item defaults from the AOG engineering template language', () => {
    const suggestion = suggestOutcomeContributionFromValueItem({
      title: 'Faster urgent service recovery support',
      valueSubTypeName: 'AOG Engineering',
      outcomeStatement: 'Service engineering responds faster to urgent AOG cases.',
    });

    expect(suggestion.likelyBusinessOutcomeMetrics.map((metric) => metric.name)).toContain(
      'AOG Downtime',
    );
    expect(suggestion.likelyLeadingIndicators.map((indicator) => indicator.name)).toContain(
      'AOG Engineering Response Time',
    );
    expect(suggestion.defaultAttributionStrength).toBe('contributing');
    expect(suggestion.suggestedEvidenceTypes).toContain('measured');
  });

  it('formats qualitative proof without requiring numeric values', () => {
    const signal: EvidenceSignal = {
      id: 'evidence-qualitative',
      evidenceType: 'qualitative_proof',
      signalName: 'Completion Blocker Visibility',
      signalSummary:
        'Line leaders now have shared visibility into late-stage completion blockers before release risk escalates.',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    };

    expect(formatEvidenceSignalDisplay(signal)).toEqual({
      primary:
        'Line leaders now have shared visibility into late-stage completion blockers before release risk escalates.',
      secondary: 'Qualitative Proof',
      requiresNumericValue: false,
    });
  });

  it('flags claims that need evidence, attribution, forecast, and additive review', () => {
    const claim = createContributionClaimDraft({
      outcomeMetricId: 'outcome-working-capital-released',
      leadingIndicatorIds: ['indicator-mrb-inventory-value'],
      contributionType: 'working_capital_release',
      attributionStrength: 'unknown',
      realizationStatus: 'forecasted',
      forecastedImpact: {
        displayValue: '$1.2M forecasted release',
        estimateType: 'owner_estimate',
        assumption: 'Finance review pending.',
        confidence: 'medium',
      },
    });

    const badges = contributionClaimReviewBadges(claim, {
      additiveRollupAttempted: true,
    }).map(contributionReviewBadgeLabel);

    expect(badges).toEqual(
      expect.arrayContaining([
        'Evidence Needed',
        'Forecast Needs Review',
        'Attribution Unclear',
        'Additive Warning',
      ]),
    );
  });

  it('keeps attribution and realization labels executive safe', () => {
    expect(attributionStrengthLabel('risk_reduction')).toBe('Contributing');
    expect(realizationStatusLabel('partially_realized')).toBe('Partially Realized');
  });

  it('preserves revision history when claim status changes', () => {
    const claim = createContributionClaimDraft({
      outcomeMetricId: 'outcome-schedule-adherence',
      leadingIndicatorIds: ['indicator-blocked-wip-aging'],
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
      realizationStatus: 'forecasted',
    });

    const revised = reviseContributionClaim(claim, {
      realizationStatus: 'partially_realized',
      revisionSummary: 'Observed WIP aging movement in operations review.',
      revisedAt: '2026-05-01T12:00:00.000Z',
    });

    expect(revised.realizationStatus).toBe('partially_realized');
    expect(revised.revisionHistory).toHaveLength(1);
    expect(revised.revisionHistory?.[0].previousRealizationStatus).toBe('forecasted');
  });

  it('classifies briefing readiness without treating it as business performance', () => {
    const claim = createContributionClaimDraft({
      outcomeMetricId: 'outcome-schedule-adherence',
      leadingIndicatorIds: ['indicator-blocked-wip-aging'],
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
      realizationStatus: 'forecasted',
      reviewCadence: 'monthly',
      nextReviewDate: '2026-05-15',
    });

    expect(getBriefingReadiness(claim, { now: '2026-05-01' })).toBe('needs_evidence');
    expect(briefingReadinessLabel('ready')).toBe('Ready for Briefing');
  });

  it('flags review cadence state', () => {
    expect(
      getReviewState(
        { reviewCadence: 'monthly', nextReviewDate: '2026-05-10' },
        { now: '2026-05-01', dueSoonDays: 14 },
      ),
    ).toBe('due_soon');
    expect(
      getReviewState(
        { reviewCadence: 'monthly', nextReviewDate: '2026-04-15' },
        { now: '2026-05-01' },
      ),
    ).toBe('overdue');
  });

  it('orders evidence signals chronologically', () => {
    const early: EvidenceSignal = {
      id: 'early',
      evidenceType: 'measured',
      signalName: 'Early signal',
      signalSummary: 'Early',
      timeWindow: '2026-03-01',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    };
    const late: EvidenceSignal = {
      ...early,
      id: 'late',
      signalName: 'Late signal',
      timeWindow: '2026-04-01',
    };

    expect(orderedEvidenceSignals([late, early]).map((signal) => signal.id)).toEqual([
      'early',
      'late',
    ]);
  });

  it('generates attribution-safe executive talking points', () => {
    const claim = createContributionClaimDraft({
      outcomeMetricId: 'outcome-aog-downtime',
      leadingIndicatorIds: ['indicator-aog-engineering-response-time'],
      contributionType: 'cycle_time_reduction',
      attributionStrength: 'contributing',
      realizationStatus: 'partially_realized',
    });
    const signal: EvidenceSignal = {
      id: 'aog-response',
      evidenceType: 'measured',
      signalName: 'AOG engineering response',
      signalSummary: 'Median response improved.',
      displayValue: '4.5 hrs median response',
      confidence: 'high',
      evidenceStrength: 'strong',
    };

    const talkingPoint = generateExecutiveTalkingPoint(
      claim,
      [signal],
      outcomeMetricById('outcome-aog-downtime'),
    );

    expect(talkingPoint).toContain('measured evidence shows 4.5 hrs median response');
    expect(talkingPoint).toContain('is contributing to AOG Downtime');
    expect(talkingPoint).not.toContain('caused');
  });

  it('uses qualitative wording when qualitative proof is strongest available evidence', () => {
    const claim = createContributionClaimDraft({
      outcomeMetricId: 'outcome-first-pass-yield',
      leadingIndicatorIds: ['indicator-work-instruction-revision-aging'],
      contributionType: 'quality_improvement',
      attributionStrength: 'enabling',
      realizationStatus: 'in_progress',
    });
    const signal: EvidenceSignal = {
      id: 'qualitative',
      evidenceType: 'qualitative_proof',
      signalName: 'Engineering review',
      signalSummary: 'manufacturing engineering found fewer recurring ambiguity themes',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    };

    const talkingPoint = generateExecutiveTalkingPoint(
      claim,
      [signal],
      outcomeMetricById('outcome-first-pass-yield'),
    );

    expect(talkingPoint).toContain('qualitative evidence suggests');
    expect(talkingPoint).toContain('is enabling future improvement in First-Pass Yield');
  });

  it('keeps forecasted briefing language distinct from validated impact', () => {
    const claim = createContributionClaimDraft({
      outcomeMetricId: 'outcome-working-capital-released',
      leadingIndicatorIds: ['indicator-mrb-inventory-value'],
      contributionType: 'working_capital_release',
      attributionStrength: 'contributing',
      realizationStatus: 'forecasted',
      forecastedImpact: {
        value: 420000,
        unitOfMeasure: 'dollars_released',
        displayValue: '$420K forecasted working capital release',
        estimateType: 'owner_estimate',
        assumption: 'Finance validation pending.',
        confidence: 'medium',
      },
    });

    const talkingPoint = generateExecutiveTalkingPoint(
      claim,
      [],
      outcomeMetricById('outcome-working-capital-released'),
    );

    expect(talkingPoint).toContain('forecast remains expected value');
    expect(talkingPoint).toContain('Forecasted impact is $420K forecasted working capital release');
    expect(talkingPoint).toContain('is contributing to Working Capital Released');
  });
});
