import { buildBenefitSummary } from './benefits-summary';
import { initiatives, programs, valueItems, valueTemplates } from './data/seed-data';

describe('Executive Benefit Summary projection', () => {
  const summary = buildBenefitSummary({
    programs,
    initiatives,
    valueItems,
    templates: valueTemplates,
    now: '2026-05-01',
  });

  const story = (title: string) =>
    summary.topBenefitStories.find((candidate) => candidate.title === title);

  it('derives a BenefitSummary from existing roadmap governance data', () => {
    expect(summary.topBenefitStories.length).toBeGreaterThanOrEqual(7);
    expect(summary.headlineImpacts.length).toBeGreaterThanOrEqual(4);
    expect(summary.benefitAreaSummaries.length).toBeGreaterThanOrEqual(8);
    expect(summary.executiveReadyCount + summary.operationallyCredibleCount).toBeGreaterThan(0);
    expect(summary.decisionsNeededCount).toBeGreaterThan(0);
  });

  it('does not create executive benefit stories from catalog outcomes alone', () => {
    const emptySummary = buildBenefitSummary({
      programs,
      initiatives,
      valueItems: [],
      templates: valueTemplates,
      now: '2026-05-01',
    });

    expect(emptySummary.topBenefitStories).toHaveLength(0);
    expect(emptySummary.headlineImpacts).toHaveLength(0);
    expect(emptySummary.executiveReadyCount).toBe(0);
    expect(emptySummary.decisionsNeededCount).toBe(0);
    expect(emptySummary.benefitAreaSummaries).toHaveLength(8);
    expect(emptySummary.benefitAreaSummaries.every((area) => area.storyCount === 0)).toBe(true);
  });

  it('splits broad Schedule Adherence evidence into separate material and completion benefit stories', () => {
    const material = story('Material Shortage Risk Reduced');
    const completion = story('Completion Readiness Improved');

    expect(material).toBeDefined();
    expect(completion).toBeDefined();
    expect(material?.linkedOutcomeIds).toContain('outcome-schedule-adherence');
    expect(completion?.linkedOutcomeIds).toContain('outcome-schedule-adherence');
    expect(material?.investmentAreaName).toContain('Material Readiness');
    expect(completion?.investmentAreaName).toContain('Production Completion');
    expect(material?.evidenceHighlights.some((evidence) => evidence.displayValue.includes('12.4'))).toBe(
      true,
    );
    expect(completion?.evidenceHighlights.some((evidence) => evidence.displayValue.includes('31'))).toBe(
      true,
    );
  });

  it('aggregates repeated evidence and exposes support count without duplicating rows', () => {
    const sourceItem = valueItems.find((item) =>
      item.contributionClaims?.some((claim) =>
        claim.evidenceSignals?.some((signal) =>
          signal.id.startsWith('evidence-shortage-warning-days'),
        ),
      ),
    );
    const sourceClaim = sourceItem?.contributionClaims?.find((claim) =>
      claim.evidenceSignals?.some((signal) =>
        signal.id.startsWith('evidence-shortage-warning-days'),
      ),
    );
    expect(sourceItem).toBeDefined();
    expect(sourceClaim).toBeDefined();

    const duplicateValueItems = valueItems.map((item) =>
      item.id === sourceItem!.id
        ? {
            ...item,
            contributionClaims: [
              ...(item.contributionClaims ?? []),
              {
                ...sourceClaim!,
                id: `${sourceClaim!.id}-benefit-duplicate`,
                claimSummary: `${sourceClaim!.claimSummary} duplicate for benefit projection`,
              },
            ],
          }
        : item,
    );
    const duplicateSummary = buildBenefitSummary({
      programs,
      initiatives,
      valueItems: duplicateValueItems,
      templates: valueTemplates,
      now: '2026-05-01',
    });
    const material = duplicateSummary.topBenefitStories.find(
      (candidate) => candidate.title === 'Material Shortage Risk Reduced',
    );
    const repeatedEvidence = material?.evidenceHighlights.find(
      (evidence) => evidence.id === 'evidence-shortage-warning-days',
    );

    expect(
      material?.evidenceHighlights.filter(
        (evidence) => evidence.id === 'evidence-shortage-warning-days',
      ),
    ).toHaveLength(1);
    expect(repeatedEvidence?.supportsClaimCount).toBeGreaterThan(1);
    expect(repeatedEvidence?.evidenceUseLabel).toContain('Used across');
  });

  it('labels forecast financial benefit as forecast and keeps finance validation status visible', () => {
    const workingCapital = story('Working Capital Control Improved');

    expect(workingCapital?.financialImpact?.isForecast).toBe(true);
    expect(workingCapital?.financialImpact?.validationStatus).toBe('Forecast');
    expect(workingCapital?.financialImpact?.stage).toBe('Forecast');
    expect(workingCapital?.financialImpact?.financeValidated).toBe(false);
    expect(workingCapital?.financeValidationStatus).toBe('Forecast');
    expect(workingCapital?.realizationStage).toBe('Forecast');
    expect(workingCapital?.realizationStage).not.toBe('Realized');
    expect(workingCapital?.financeValidationStatus).not.toBe('Finance Validated');
    expect(workingCapital?.decisionRecommendation).toBe('Validate');
  });

  it('derives assurance and leadership decisions from evidence maturity', () => {
    const assurances = new Set(summary.topBenefitStories.map((item) => item.benefitAssurance));
    const decisions = new Set(summary.topBenefitStories.map((item) => item.decisionRecommendation));

    expect(assurances.has('Executive Ready') || assurances.has('Operationally Credible')).toBe(true);
    expect(assurances.has('Operationally Credible')).toBe(true);
    expect(assurances.has('Forecast Only')).toBe(true);
    expect(assurances.has('Stale / Needs Review') || assurances.has('Evidence Weak')).toBe(true);
    expect(decisions.has('Validate')).toBe(true);
    expect(decisions.has('Scale') || decisions.has('Continue')).toBe(true);
    expect(
      summary.topBenefitStories.every(
        (candidate) =>
          candidate.benefitAssurance !== 'Executive Ready' ||
          (candidate.claimReadinessLane === 'Ready to brief' &&
            candidate.reviewWarnings.length === 0),
      ),
    ).toBe(true);
  });

  it('separates claim-ready stories from validation and do-not-claim stories', () => {
    const workingCapital = story('Working Capital Control Improved');
    const machineVisibility = story('Downtime Avoided Through Machine Readiness');

    expect(workingCapital?.claimReadinessLane).toBe('Do not claim yet / needs proof');
    expect(workingCapital?.decisionPosture).toBe('Do not claim until Finance validates');
    expect(workingCapital?.neededBeforeClaim).toContain('Finance validation owner');
    expect(workingCapital?.operationalChange).toContain('MRB disposition');
    expect(machineVisibility?.claimReadinessLane).toBe('Do not claim yet / needs proof');
    expect(machineVisibility?.neededBeforeClaim).toContain('refreshed downtime evidence');
    expect(summary.topBenefitStories.some((candidate) => candidate.operationalChange)).toBe(true);
  });

  it('derives Evidence Weak when a benefit story has claims but no usable proof', () => {
    const evidenceWeakSummary = buildBenefitSummary({
      programs,
      initiatives,
      valueItems: valueItems.map((item) => ({
        ...item,
        contributionClaims: item.contributionClaims?.map((claim) => ({
          ...claim,
          evidenceSignals: [],
          evidenceSignalIds: [],
        })),
      })),
      templates: valueTemplates,
      now: '2026-05-01',
    });
    const material = evidenceWeakSummary.topBenefitStories.find(
      (candidate) => candidate.title === 'Material Shortage Risk Reduced',
    );

    expect(material?.benefitAssurance).toBe('Evidence Weak');
    expect(material?.realizationStage).toBe('Needs Evidence');
    expect(material?.decisionRecommendation).toBe('Fix');
  });

  it('maps benefit stories into aerospace business areas', () => {
    expect(story('Material Shortage Risk Reduced')?.businessArea).toBe('Material & Supplier Readiness');
    expect(story('Completion Readiness Improved')?.businessArea).toBe('Delivery & Rate Readiness');
    expect(story('Engineering Response Improved')?.businessArea).toBe(
      'Manufacturing Engineering Responsiveness',
    );
    expect(story('AOG Response Improved')?.businessArea).toBe(
      'Product Support / MRO Responsiveness',
    );
    expect(
      summary.benefitAreaSummaries.map((area) => area.businessArea),
    ).toEqual(
      expect.arrayContaining([
        'Delivery & Rate Readiness',
        'Production Flow & Stability',
        'Material & Supplier Readiness',
        'Quality, Rework & Compliance',
        'Manufacturing Engineering Responsiveness',
        'Working Capital & Inventory Control',
        'Product Support / MRO Responsiveness',
        'Labor, Tooling & Asset Productivity',
      ]),
    );
  });

  it('keeps executive-facing strings free of raw mapping mechanics and fake KPI deltas', () => {
    const strings = collectStrings(summary).join(' ');

    expect(strings).not.toContain('ContributionClaim');
    expect(strings).not.toContain('EvidenceSignal');
    expect(strings).not.toContain('AttributionStrength');
    expect(strings).not.toContain('+4.2%');
  });

  it('only creates headline impacts when a supporting evidence highlight exists', () => {
    for (const impact of summary.headlineImpacts) {
      const supportingStory = summary.topBenefitStories.find(
        (candidate) => candidate.id === impact.linkedBenefitStoryId,
      );
      expect(supportingStory).toBeDefined();
      expect(
        supportingStory?.evidenceHighlights.some(
          (evidence) => evidence.displayValue === impact.displayValue,
        ),
      ).toBe(true);
    }
    expect(summary.headlineImpacts.map((impact) => impact.displayValue)).toEqual(
      expect.arrayContaining([
        '12.4 warning days',
        '31 blockers closed/week',
        '$1.2M forecasted release',
      ]),
    );
    expect(summary.headlineImpacts.some((impact) => /min/.test(impact.displayValue))).toBe(true);
  });

  it('does not conflate operational benefits with financial impact', () => {
    const workingCapital = story('Working Capital Control Improved');
    const material = story('Material Shortage Risk Reduced');
    const aog = story('AOG Response Improved');

    expect(workingCapital?.financialImpact).toBeDefined();
    expect(material?.financialImpact).toBeUndefined();
    expect(aog?.financialImpact).toBeUndefined();
    expect(material?.operationalImpacts.length).toBeGreaterThan(0);
  });

  it('keeps stale machine readiness evidence out of Executive Ready assurance', () => {
    const machineVisibility = story('Downtime Avoided Through Machine Readiness');

    expect(machineVisibility?.evidenceHighlights.some((evidence) => evidence.isStale)).toBe(true);
    expect(machineVisibility?.benefitAssurance).not.toBe('Executive Ready');
    expect(machineVisibility?.benefitAssurance).toBe('Stale / Needs Review');
    expect(machineVisibility?.decisionRecommendation).toBe('Fix');
  });
});

function collectStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((item) => collectStrings(item));
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap((item) => collectStrings(item));
  }
  return [];
}
