import type {
  EvidenceSignal,
  IncrementalValueItem,
  ValueItemContributionClaim,
} from '@value-trak/types';
import { buildBenefitTrendSummary } from './benefit-trends';
import {
  initiatives,
  kpis,
  programs,
  valueCategories,
  valueItems,
  valueSubTypes,
} from './data/seed-data';

describe('Benefit realization trends projection', () => {
  const summary = buildBenefitTrendSummary({
    programs,
    initiatives,
    valueItems,
    categories: valueCategories,
    subTypes: valueSubTypes,
    kpis,
    now: '2026-05-01T00:00:00.000Z',
  });

  it('returns deterministic seed-backed trend series', () => {
    expect(summary.generatedAt).toBe('2026-05-01T00:00:00.000Z');
    expect(summary.series.length).toBeGreaterThanOrEqual(18);
    expect(summary.series.map((series) => seriesOrderKey(series))).toEqual(
      [...summary.series].sort(compareSeriesForReading).map((series) => seriesOrderKey(series)),
    );

    const blockers = seriesByMetric('Aged completion blockers');
    expect(blockers?.programName).toBe('Production Completion Readiness');
    expect(blockers?.baselineValue).toBe(200);
    expect(blockers?.forecastFinalValue).toBe(164);
    expect(blockers?.actualFinalValue).toBe(169);
    expect(blockers?.varianceLabel).toContain('behind forecast');
    expect(blockers?.trustLabel).toBe('Behind forecast');
    expect(blockers?.evidenceSummary.sourceSystems).toEqual(['MES']);
    expect(blockers?.evidenceSummary.lastEvidenceDate).toBe('2025-04-18');
    expect(blockers?.briefableActualPointCount).toBe(3);
    expect(blockers?.operatingReview?.currentMovement).toContain('Actual path');
    expect(blockers?.operatingReview?.forecastActualPosture).toContain('explain the recovery path');
    expect(blockers?.operatingReview?.varianceReason).toBe('operational_blocker');
    expect(blockers?.operatingReview?.varianceExplanation).toContain('operational blockers');
    expect(blockers?.operatingReview?.decisionImplication).toContain('Sponsor attention');
    expect(blockers?.operatingReview?.supportingProofPoints.map((point) => point.valueItemId)).toEqual(
      expect.arrayContaining(['value-aged-blocker-heat-map']),
    );
    expect(blockers?.points.map((point) => point.date)).toEqual([
      '2024-05-15',
      '2024-11-20',
      '2025-04-18',
    ]);
    expect(blockers?.points.flatMap((point) => point.valueItemIds)).toEqual(
      expect.arrayContaining([
        'value-aged-blocker-heat-map',
        'value-daily-constraint-aging-review',
        'value-blocker-escalation-alerts',
      ]),
    );
  });

  it('threads newly seeded historical proof points into forecast and actual paths', () => {
    const aogDispatch = seriesByMetric('AOG dispatch response time');
    const travelerClosure = seriesByMetric('Late traveler closure time');

    expect(aogDispatch?.programName).toBe('MRO and AOG Service Readiness');
    expect(aogDispatch?.valueItemIds).toContain('value-historical-aog-dispatch-readiness');
    expect(aogDispatch?.valueCategoryNames).toContain('Field Service and MRO Support');
    expect(aogDispatch?.points).toHaveLength(1);
    expect(aogDispatch?.points[0]).toMatchObject({
      period: '2025 Q2',
      date: '2025-06-06',
      forecastValue: 7.1,
      actualValue: 7.3,
      readiness: 'behind_forecast',
    });
    expect(aogDispatch?.points[0].forecastLabel).toContain('forecast');
    expect(aogDispatch?.points[0].actualLabel).toContain('actual');

    expect(travelerClosure?.programName).toBe('Production Completion Readiness');
    expect(travelerClosure?.valueItemIds).toContain('value-historical-traveler-closure-cadence');
    expect(travelerClosure?.valueCategoryNames).toContain(
      'Production Completion and Delivery Readiness',
    );
    expect(travelerClosure?.readiness).toBe('ready_to_brief');
    expect(travelerClosure?.points[0]).toMatchObject({
      period: '2025 Q2',
      date: '2025-06-13',
      forecastValue: 6.1,
      actualValue: 6,
      readiness: 'ready_to_brief',
    });
  });

  it('rolls seed-backed trend evidence up by program, value category, and operational measure', () => {
    const programBreakdown = summary.portfolioRollup.programBreakdown ?? [];
    const categoryBreakdown = summary.portfolioRollup.categoryBreakdown ?? [];
    const measureRollups = summary.portfolioRollup.measureRollups ?? [];

    expect(
      programBreakdown.find((item) => item.id === 'program-manufacturing-flow')
        ?.sourceValueItemCount,
    ).toBeGreaterThanOrEqual(7);
    expect(
      categoryBreakdown.find(
        (item) => item.label === 'Production Completion and Delivery Readiness',
      )?.actualPointCount,
    ).toBeGreaterThanOrEqual(5);
    expect(
      categoryBreakdown.find(
        (item) => item.label === 'Inventory and Spare Parts Optimization',
      )?.forecastPointCount,
    ).toBeGreaterThan(0);
    expect(
      measureRollups.find((item) => item.measureId === 'indicator-late-stage-high-risk-blockers')
        ?.actualPointCount,
    ).toBeGreaterThanOrEqual(4);
  });

  it('only populates actual points from realized or validated claims with usable evidence', () => {
    const evidenceIndex = indexEvidence(valueItems);
    const actualPoints = summary.series.flatMap((series) =>
      series.points
        .filter((point) => point.actualValue !== undefined)
        .flatMap((point) => point.evidenceSignalIds),
    );

    expect(actualPoints.length).toBeGreaterThan(0);
    for (const evidenceSignalId of actualPoints) {
      const record = evidenceIndex.get(evidenceSignalId);
      expect(record).toBeDefined();
      expect(['realized', 'validated']).toContain(record?.claim.realizationStatus);
      expect([
        'measured',
        'observed_outcome_signal',
        'realization_review',
        'control_signal',
      ]).toContain(record?.signal.evidenceType);
      expect(record?.signal.evidenceStrength).not.toBe('weak');
      expect(record?.signal.currentValue).toEqual(expect.any(Number));
      expect(record?.signal.sourceLabel).toBeTruthy();
      expect(record?.signal.sourceSystem).toBeTruthy();
      expect(record?.signal.freshness).toBeTruthy();
      expect(record?.signal.reviewOwner).toBeTruthy();
      expect(record?.signal.nextProofStep).toBeTruthy();
      expect(record?.valueItem.startDate).toMatch(/^202[45]-/);
    }
  });

  it('does not mislabel forecast-only claims as actual trend points', () => {
    const forecastOnly = seriesByMetric('Forecast inventory buffer days');

    expect(forecastOnly).toBeDefined();
    expect(forecastOnly?.actualFinalValue).toBeUndefined();
    expect(forecastOnly?.readiness).toBe('forecast_only');
    expect(forecastOnly?.evidencePosture).toBe('forecast_only');
    expect(forecastOnly?.trustLabel).toBe('Forecast only');
    expect(forecastOnly?.forecastOnlyPointCount).toBe(forecastOnly?.points.length);
    expect(forecastOnly?.briefableActualPointCount).toBe(0);
    expect(forecastOnly?.operatingReview?.varianceReason).toBe('finance_validation_pending');
    expect(forecastOnly?.operatingReview?.decisionImplication).toContain(
      'Finance validates actual impact',
    );
    expect(forecastOnly?.operatingReview?.nextProofStep).toBeTruthy();
    expect(forecastOnly?.evidenceSummary.missingEvidenceReason).toContain(
      'Forecast movement is not yet backed',
    );
    expect(forecastOnly?.points.every((point) => point.actualValue === undefined)).toBe(true);
    expect(forecastOnly?.points.every((point) => point.forecastLabel?.includes('forecast'))).toBe(true);
  });

  it('labels ready-to-brief actual trends with source-backed trust language', () => {
    const kitReadiness = seriesByMetric('Pre-build kit readiness');

    expect(kitReadiness?.trustLabel).toBe('Ready to brief');
    expect(kitReadiness?.operatingReview?.varianceReason).toBe('validated_improvement');
    expect(kitReadiness?.operatingReview?.decisionImplication).toContain('Ready to brief');
    expect(kitReadiness?.trustReasons[0]).toContain('Actual movement is backed by');
    expect(kitReadiness?.evidenceSummary.evidenceSignalCount).toBe(3);
    expect(kitReadiness?.evidenceSummary.validatedEvidenceCount).toBe(3);
    expect(kitReadiness?.evidenceSummary.sourceSystems).toEqual(['ERP']);
    expect(kitReadiness?.evidenceSummary.lastEvidenceDate).toBe('2025-10-03');
    expect(kitReadiness?.briefableActualPointCount).toBe(3);
    expect(kitReadiness?.forecastOnlyPointCount).toBe(0);
    expect(seriesByMetric('MRB aging days')?.evidenceSummary.sourceSystems).toEqual(['MRB System']);
    expect(seriesByMetric('AOG first-response delay')?.evidenceSummary.sourceSystems).toEqual([
      'AOG Support Desk',
    ]);
    expect(seriesByMetric('Unplanned downtime')?.evidenceSummary.sourceSystems).toEqual([
      'Machine Telemetry',
    ]);
  });

  it('shows quality and service-spares trends with manufacturing evidence and safe variance posture', () => {
    const firstPassYield = seriesByMetric('First-pass yield');
    const serviceSpares = seriesByMetric('Service parts stockout days');

    expect(firstPassYield?.programName).toBe('Production Completion Readiness');
    expect(firstPassYield?.baselineValue).toBe(86);
    expect(firstPassYield?.forecastFinalValue).toBe(90);
    expect(firstPassYield?.actualFinalValue).toBe(89.2);
    expect(firstPassYield?.varianceLabel).toBe('0.8% behind forecast');
    expect(firstPassYield?.trustLabel).toBe('Behind forecast');
    expect(firstPassYield?.evidenceSummary.sourceSystems).toEqual([
      'QMS',
      'Quality Inspection',
    ]);
    expect(firstPassYield?.operatingReview?.varianceReason).toBe('operational_blocker');
    expect(
      firstPassYield?.operatingReview?.supportingProofPoints.map((point) => point.valueItemId),
    ).toEqual(expect.arrayContaining(['value-escape-prevention-huddle']));

    expect(serviceSpares?.programName).toBe('MRO and AOG Service Readiness');
    expect(serviceSpares?.baselineValue).toBe(15);
    expect(serviceSpares?.forecastFinalValue).toBe(9.2);
    expect(serviceSpares?.actualFinalValue).toBe(10.4);
    expect(serviceSpares?.varianceLabel).toBe('1.2 days behind forecast');
    expect(serviceSpares?.trustLabel).toBe('Behind forecast');
    expect(serviceSpares?.evidenceSummary.sourceSystems).toEqual([
      'AOG Support Desk',
      'Inventory/Spares System',
    ]);
    expect(serviceSpares?.operatingReview?.decisionImplication).toContain(
      'Sponsor attention',
    );
    expect(serviceSpares?.points.flatMap((point) => point.valueItemIds)).toEqual(
      expect.arrayContaining([
        'value-mro-stockout-recovery-cadence',
        'value-service-spares-aog-readiness',
      ]),
    );
  });

  it('keeps validating actuals distinct from ready-to-brief actuals', () => {
    const validatingSummary = buildBenefitTrendSummary({
      programs,
      initiatives,
      valueItems: [...valueItems, trendTestValueItem('validating')],
      now: '2026-05-01T00:00:00.000Z',
    });
    const validating = validatingSummary.series.find(
      (series) => series.metricLabel === 'Validation sample trend',
    );

    expect(validating?.actualFinalValue).toBe(92);
    expect(validating?.readiness).toBe('validating');
    expect(validating?.trustLabel).toBe('Validating');
    expect(validating?.trustReasons.join(' ')).toContain('need validation before briefing');
  });

  it('represents evidence-needed trends without promoting weak actuals', () => {
    const evidenceNeededSummary = buildBenefitTrendSummary({
      programs,
      initiatives,
      valueItems: [...valueItems, trendTestValueItem('evidence-needed')],
      now: '2026-05-01T00:00:00.000Z',
    });
    const evidenceNeeded = evidenceNeededSummary.series.find(
      (series) => series.metricLabel === 'Evidence needed sample trend',
    );

    expect(evidenceNeeded?.actualFinalValue).toBeUndefined();
    expect(evidenceNeeded?.readiness).toBe('evidence_needed');
    expect(evidenceNeeded?.evidencePosture).toBe('evidence_gap');
    expect(evidenceNeeded?.trustLabel).toBe('Evidence needed');
    expect(evidenceNeeded?.operatingReview?.varianceReason).toBe('evidence_gap');
    expect(evidenceNeeded?.operatingReview?.varianceExplanation).toContain('Evidence gap');
    expect(evidenceNeeded?.operatingReview?.decisionImplication).toContain('Hold out');
    expect(evidenceNeeded?.evidenceSummary.validatedEvidenceCount).toBe(0);
    expect(evidenceNeeded?.evidenceSummary.missingEvidenceReason).toContain('too weak');
    expect(evidenceNeeded?.points.every((point) => point.actualValue === undefined)).toBe(true);
  });

  it('represents evidence gaps honestly in the portfolio rollup', () => {
    expect(summary.portfolioRollup.evidenceGaps).toBeGreaterThan(0);
    expect(summary.portfolioRollup.forecastOnlyCount).toBeGreaterThan(0);
    expect(
      summary.series.some(
        (series) =>
          series.readiness === 'forecast_only' &&
          series.varianceLabel === 'Forecast only',
      ),
    ).toBe(true);
  });

  it('derives stale-proof variance reasons without hiding actual/forecast posture', () => {
    const staleSummary = buildBenefitTrendSummary({
      programs,
      initiatives,
      valueItems: [...valueItems, trendTestValueItem('stale')],
      now: '2026-05-01T00:00:00.000Z',
    });
    const stale = staleSummary.series.find(
      (series) => series.metricLabel === 'Stale proof sample trend',
    );

    expect(stale?.actualFinalValue).toBe(91);
    expect(stale?.readiness).toBe('validating');
    expect(stale?.operatingReview?.varianceReason).toBe('stale_proof');
    expect(stale?.operatingReview?.varianceExplanation).toContain('source freshness');
    expect(stale?.operatingReview?.decisionImplication).toContain('Refresh the source extract');
  });

  it('keeps trend language free of fake ROI and synthetic KPI deltas', () => {
    const strings = collectStrings(summary).join(' ');

    expect(strings).not.toMatch(/\bROI\b/i);
    expect(strings).not.toMatch(/return on investment/i);
    expect(strings).not.toContain('+4.2%');
    expect(strings).not.toMatch(/\$[0-9]/);
  });

  function seriesByMetric(metricLabel: string) {
    return summary.series.find((series) => series.metricLabel === metricLabel);
  }
});

function indexEvidence(valueItems: IncrementalValueItem[]) {
  const index = new Map<
    string,
    {
      valueItem: IncrementalValueItem;
      claim: ValueItemContributionClaim;
      signal: EvidenceSignal;
    }
  >();
  for (const valueItem of valueItems) {
    for (const claim of valueItem.contributionClaims ?? []) {
      for (const signal of claim.evidenceSignals ?? []) {
        index.set(signal.id, { valueItem, claim, signal });
      }
    }
  }
  return index;
}

function collectStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((item) => collectStrings(item));
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap((item) => collectStrings(item));
  }
  return [];
}

function trendTestValueItem(
  mode: 'validating' | 'evidence-needed' | 'stale',
): IncrementalValueItem {
  const base = valueItems[0];
  const claimId = `claim-${mode}-trend-test`;
  const evidenceId = `evidence-${mode}-trend-test`;
  const isEvidenceNeeded = mode === 'evidence-needed';
  const isStale = mode === 'stale';
  return {
    ...base,
    id: `value-${mode}-trend-test`,
    title: isEvidenceNeeded
      ? 'Weak proof actual sample'
      : isStale
        ? 'Stale proof actual sample'
        : 'Validating actual sample',
    outcomeStatement: isEvidenceNeeded
      ? 'A weak actual was entered but should not appear as actual benefit movement.'
      : isStale
        ? 'A stale actual should remain visible while prompting a source refresh before briefing.'
      : 'A realized actual exists but still needs validation before executive briefing.',
    technicalInputSummary: isEvidenceNeeded
      ? 'Manual sample proof is intentionally weak for projection testing.'
      : isStale
        ? 'Measured sample proof is intentionally stale for projection testing.'
      : 'Measured sample proof is realized but not validated.',
    startDate: '2025-06-12',
    kpiIds: ['kpi-material-readiness-rate'],
    contributionClaims: [
      {
        id: claimId,
        programId: 'program-material-readiness',
        initiativeId: 'initiative-shortage-risk-signal-pilot',
        valueItemId: `value-${mode}-trend-test`,
        outcomeMetricId: 'outcome-schedule-adherence',
        leadingIndicatorIds: ['indicator-material-availability-start'],
        contributionType: 'control_improvement',
        attributionStrength: 'contributing',
        claimSummary: isEvidenceNeeded
          ? 'Weak proof should block actual trend promotion.'
          : 'Realized proof should remain validating until the claim is validated.',
        valueHypothesis: 'The sample trend should move from 80 toward 90.',
        leadershipInterpretation: 'Use this sample only to test trend trust labels.',
        forecastedImpact: {
          value: 90,
          unitOfMeasure: 'percent',
          displayValue: '90% forecast',
          timeHorizon: '2025 Q2',
          estimateType: 'business_case',
          assumption: 'Projection test fixture.',
          confidence: 'medium',
        },
        realizationStatus: 'realized',
        confidence: isEvidenceNeeded ? 'low' : 'high',
        reviewCadence: 'monthly',
        lastReviewedDate: '2025-06-12',
        nextReviewDate: '2025-07-12',
        reviewOwner: 'Projection test owner',
        reviewNotes: 'Fixture claim for Benefit Trends projection tests.',
        additiveSafe: false,
        additiveWarning: 'Do not add this trend fixture to financial totals.',
        evidenceSignalIds: [evidenceId],
        evidenceSignals: [
          {
            id: evidenceId,
            contributionClaimId: claimId,
            programId: 'program-material-readiness',
            initiativeId: 'initiative-shortage-risk-signal-pilot',
            valueItemId: `value-${mode}-trend-test`,
            evidenceType: 'measured',
            signalName: isEvidenceNeeded
              ? 'Evidence needed sample trend'
              : isStale
                ? 'Stale proof sample trend'
                : 'Validation sample trend',
            signalSummary: isEvidenceNeeded
              ? 'Weak actual evidence should remain out of actual trend values.'
              : isStale
                ? 'Stale actual evidence should prompt a source freshness review.'
              : 'Realized actual evidence should render but remain validating.',
            relatedOutcomeMetricId: 'outcome-schedule-adherence',
            relatedLeadingIndicatorId: 'indicator-material-availability-start',
            unitOfMeasure: 'percent',
            baselineValue: 80,
            currentValue: isEvidenceNeeded ? 86 : isStale ? 91 : 92,
            forecastValue: 90,
            targetValue: 90,
            displayValue: `${isEvidenceNeeded ? 86 : isStale ? 91 : 92}% actual`,
            displayDelta: 'Fixture movement',
            timeWindow: '2025-06-12',
            sourceLabel: isEvidenceNeeded ? 'manual weak proof extract' : 'MES validation sample',
            sourceSystem: isEvidenceNeeded ? 'Manual Review' : 'MES',
            confidence: isEvidenceNeeded ? 'low' : 'high',
            evidenceStrength: isEvidenceNeeded ? 'weak' : 'strong',
            freshness: isStale ? 'stale' : 'current',
            reviewOwner: 'Projection test owner',
            nextProofStep: isStale
              ? 'Refresh the MES extract before the next briefing.'
              : 'Attach refreshed proof after the next review cycle.',
          },
        ],
        revisionHistory: [],
      },
    ],
  };
}

type BenefitTrendSeriesForOrder = {
  id: string;
  programName: string;
  metricLabel: string;
};

function compareSeriesForReading(
  a: BenefitTrendSeriesForOrder,
  b: BenefitTrendSeriesForOrder,
) {
  return (
    a.programName.localeCompare(b.programName) ||
    a.metricLabel.localeCompare(b.metricLabel) ||
    a.id.localeCompare(b.id)
  );
}

function seriesOrderKey(series: BenefitTrendSeriesForOrder) {
  return `${series.programName}::${series.metricLabel}::${series.id}`;
}
