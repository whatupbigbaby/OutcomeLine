import { buildOutcomeMapping } from './outcome-mapping';
import { initiatives, programs, valueItems, valueTemplates } from './data/seed-data';

describe('Outcome Mapping workbench projection', () => {
  const mapping = buildOutcomeMapping({
    programs,
    initiatives,
    valueItems,
    templates: valueTemplates,
    now: '2026-05-01',
  });

  it('calculates the summary from contribution claims and evidence signals', () => {
    expect(mapping.summary.businessOutcomeCount).toBeGreaterThan(10);
    expect(mapping.summary.activeContributionClaimCount).toBeGreaterThan(20);
    expect(mapping.summary.leadingIndicatorCount).toBeGreaterThan(15);
    expect(mapping.summary.evidenceSignalCount).toBeGreaterThan(20);
    expect(mapping.summary.claimsNeedingReviewCount).toBeGreaterThan(0);
    expect(mapping.summary.briefingReadyClaimCount).toBeGreaterThan(0);
  });

  it('rolls up outcome card contributors without using fake KPI deltas', () => {
    const schedule = mapping.outcomes.find(
      (outcome) => outcome.outcomeName === 'Schedule Adherence',
    );

    expect(schedule).toBeDefined();
    expect(schedule?.influencedByProgramCount).toBeGreaterThan(0);
    expect(schedule?.influencedByInitiativeCount).toBeGreaterThan(0);
    expect(schedule?.influencedByValueItemCount).toBeGreaterThan(0);
    expect(JSON.stringify(schedule)).not.toContain('+4.2%');
  });

  it('calculates evidence, attribution, and realization mixes', () => {
    const workingCapital = mapping.outcomes.find(
      (outcome) => outcome.outcomeName === 'Working Capital Released',
    );

    expect(workingCapital?.evidenceMix.length).toBeGreaterThan(0);
    expect(workingCapital?.attributionMix.some((mix) => mix.label === 'Contributing')).toBe(true);
    expect(workingCapital?.realizationStatusMix.length).toBeGreaterThan(0);
  });

  it('builds executive-readable outcome cards with deduped counts and separated semantics', () => {
    const schedule = mapping.outcomes.find(
      (outcome) => outcome.outcomeName === 'Schedule Adherence',
    );
    const unmapped = mapping.outcomes.find((outcome) => !outcome.hasActiveContributors);

    expect(schedule?.hasActiveContributors).toBe(true);
    expect(schedule?.uniqueProgramCount).toBe(
      new Set(schedule?.allLinkedPrograms.map((record) => record.id)).size,
    );
    expect(schedule?.uniqueInitiativeCount).toBe(
      new Set(schedule?.allLinkedInitiatives.map((record) => record.id)).size,
    );
    expect(schedule?.uniqueValueItemCount).toBe(
      new Set(schedule?.allLinkedValueItems.map((record) => record.id)).size,
    );
    expect(schedule?.uniqueEvidenceSignalCount).toBeGreaterThanOrEqual(
      new Set(schedule?.strongestEvidenceSignals.map((signal) => signal.evidenceId)).size,
    );
    expect(schedule?.evidenceTypeMix.length).toBeGreaterThan(0);
    expect(schedule?.signalRoleMix.length).toBeGreaterThan(0);
    expect(schedule?.contributionTypeMix.some((item) => item.label === 'Risk Reduction')).toBe(true);
    expect(schedule?.attributionStrengthMix.some((item) => item.label === 'Risk Reduction')).toBe(false);
    expect(schedule?.primaryReviewReadiness).toBeTruthy();
    expect(schedule?.primaryOutcomeChain?.outcomeLabel).toBe('Schedule Adherence');
    expect(schedule?.topLinkedPrograms.length).toBeLessThanOrEqual(3);
    expect(schedule?.strongestEvidenceSignals.length).toBeLessThanOrEqual(3);

    expect(unmapped?.primaryReviewReadiness).toBe('No Active Contributor');
    expect(unmapped?.executiveInterpretation).toContain('not an OutcomeLine-owned KPI baseline');
  });

  it('aggregates reused evidence signals and exposes linked claim counts', () => {
    const highlightedEvidence = mapping.outcomes
      .flatMap((outcome) => outcome.strongestEvidenceSignals)
      .find((signal) => signal.evidenceId);
    const sourceItem = valueItems.find((item) =>
      item.contributionClaims?.some((claim) =>
        claim.evidenceSignals?.some(
          (signal) => signal.id === highlightedEvidence?.evidenceId,
        ),
      ),
    );
    const sourceClaim = sourceItem?.contributionClaims?.find((claim) =>
      claim.evidenceSignals?.some(
        (signal) => signal.id === highlightedEvidence?.evidenceId,
      ),
    );
    const sourceEvidenceId = highlightedEvidence?.evidenceId;

    expect(sourceEvidenceId).toBeDefined();
    expect(sourceItem).toBeDefined();
    expect(sourceClaim).toBeDefined();

    const duplicateClaim = {
      ...sourceClaim!,
      id: `${sourceClaim!.id}-duplicate-evidence-test`,
      claimSummary: `${sourceClaim!.claimSummary} duplicate evidence test`,
    };
    const duplicateValueItems = valueItems.map((item) =>
      item.id === sourceItem!.id
        ? {
            ...item,
            contributionClaims: [...(item.contributionClaims ?? []), duplicateClaim],
          }
        : item,
    );
    const duplicateMapping = buildOutcomeMapping({
      programs,
      initiatives,
      valueItems: duplicateValueItems,
      templates: valueTemplates,
      now: '2026-05-01',
    });
    const outcome = duplicateMapping.outcomes.find(
      (candidate) => candidate.outcomeId === sourceClaim!.outcomeMetricId,
    );
    const reusedEvidence = outcome?.strongestEvidenceSignals.find(
      (signal) => signal.evidenceId === sourceEvidenceId,
    );

    expect(
      outcome?.strongestEvidenceSignals.filter(
        (signal) => signal.evidenceId === sourceEvidenceId,
      ),
    ).toHaveLength(1);
    expect(reusedEvidence?.linkedClaimCount).toBeGreaterThan(1);
  });

  it('detects review gaps while keeping seeded value items outcome-linked', () => {
    expect(mapping.gaps.some((gap) => gap.gapType === 'value_items_without_outcome_links')).toBe(false);
    expect(mapping.gaps.some((gap) => gap.gapType === 'claims_without_evidence')).toBe(false);
    expect(mapping.gaps.some((gap) => gap.gapType === 'stale_evidence')).toBe(true);
    expect(mapping.gaps.some((gap) => gap.gapType === 'forecasted_claims_without_observed_signals')).toBe(true);
    expect(mapping.summary.staleEvidenceCount).toBeGreaterThan(0);
  });

  it('exposes stable source contexts for generated readiness guidance when source IDs exist', () => {
    const staleEvidenceGap = mapping.gaps.find((gap) => gap.gapType === 'stale_evidence');
    const forecastGap = mapping.gaps.find(
      (gap) => gap.gapType === 'forecasted_claims_without_observed_signals',
    );

    expect(staleEvidenceGap?.sourceContexts?.length).toBeGreaterThan(0);
    expect(
      staleEvidenceGap?.sourceContexts?.some(
        (context) =>
          context.contextType === 'evidence_signal' &&
          Boolean(context.evidenceSignalId) &&
          Boolean(context.contributionClaimId) &&
          Boolean(context.valueItemId) &&
          Boolean(context.initiativeId) &&
          Boolean(context.programId),
      ),
    ).toBe(true);
    expect(
      forecastGap?.sourceContexts?.some(
        (context) =>
          context.contextType === 'contribution_claim' &&
          Boolean(context.contributionClaimId) &&
          Boolean(context.valueItemId) &&
          Boolean(context.programId),
      ),
    ).toBe(true);
    expect(JSON.stringify(staleEvidenceGap?.sourceContexts)).not.toContain('fabricated');
  });

  it('reports clean seed source-quality metrics for KPI Mapping', () => {
    expect(mapping.summary.sourceQualityStatus).toBe('clean');
    expect(mapping.summary.sourceQualityIssueCount).toBe(0);
    expect(mapping.summary.duplicateProgramNameCount).toBe(0);
    expect(mapping.summary.valueItemsWithoutMappingCount).toBe(0);
    expect(mapping.summary.claimsWithoutEvidenceCount).toBe(0);
    expect(mapping.summary.evidenceSignalsMissingSourceCount).toBe(0);
    expect(mapping.summary.forecastClaimsAdditiveSafeCount).toBe(0);
  });

  it('returns code-backed template rule output for required aerospace domains', () => {
    const ruleNames = mapping.templateRules.map((rule) => rule.templateName);

    expect(ruleNames).toContain('AOG Response / AOG Engineering');
    expect(ruleNames).toContain('Bottleneck Reduction');
    expect(ruleNames).toContain('Build Completion Readiness');
    expect(ruleNames).toContain('Engineering Response');
    expect(ruleNames).toContain('Inventory Cost');
    expect(ruleNames).toContain('Material Readiness');
    expect(ruleNames).toContain('Predictive Maintenance');

    const aogRule = mapping.templateRules.find(
      (rule) => rule.templateName === 'AOG Response / AOG Engineering',
    );

    expect(aogRule?.ruleHealth).toBeTruthy();
    expect(aogRule?.usedWhen).toContain('AOG response');
    expect(aogRule?.ruleExplanation).toContain('Recommended because');
    expect(aogRule?.suggestionPreview.suggestedOutcome).toBe('AOG Downtime');
    expect(aogRule?.leadershipInterpretationTemplate).toContain('aircraft availability');
    expect(aogRule?.suggestedSourceSystems).toContain('AOG Support Desk');
    expect(aogRule?.proofExamples.length).toBeGreaterThan(0);
  });

  it('projects template rules with normalized governance content, health, and evidence expectations', () => {
    const placeholder =
      'This value item should be interpreted as contribution evidence for the linked business outcome, with attribution strength made explicit.';
    const requiredDomainSpecificRules = [
      'AOG Response / AOG Engineering',
      'Bottleneck Reduction',
      'Build Completion Readiness',
      'Engineering Response',
      'Inventory Cost',
      'Labor Productivity',
      'Material Readiness',
      'Parts Substitution',
      'Production Flow Improvement',
      'Repair Instructions',
      'Routing Quality',
      'Schedule Adherence',
      'Service Continuity',
      'Technical Disposition Speed',
      'Tooling & Asset Readiness',
      'Work Instruction Quality',
      'Yield & Rework',
    ];
    const proofRequiredRules = [
      'AOG Response / AOG Engineering',
      'Build Completion Readiness',
      'Engineering Response',
      'Inventory Cost',
      'Material Readiness',
      'Bottleneck Reduction',
    ];
    const usedWhenRequiredRules = [
      'AOG Response / AOG Engineering',
      'Bottleneck Reduction',
      'Build Completion Readiness',
      'Engineering Response',
      'Inventory Cost',
      'Material Readiness',
    ];

    expect(
      mapping.templateRules.some((rule) =>
        rule.leadershipInterpretationTemplate.includes(placeholder),
      ),
    ).toBe(false);
    expect(new Set(mapping.templateRules.map((rule) => rule.confidence)).size).toBeGreaterThan(1);
    expect(mapping.templateRules.every((rule) => rule.ruleHealth)).toBe(true);
    expect(
      mapping.templateRules.some((rule) =>
        rule.likelyLeadingIndicatorNames.some((indicator) => indicator === 'Stockout Days'),
      ),
    ).toBe(false);

    for (const name of requiredDomainSpecificRules) {
      const rule = mapping.templateRules.find((candidate) => candidate.templateName === name);
      expect(rule).toBeDefined();
      expect(rule?.leadershipInterpretationTemplate).toBeTruthy();
      expect(rule?.leadershipInterpretationTemplate).not.toContain(placeholder);
      expect(rule?.ruleExplanation).toContain('Recommended');
      expect(rule?.defaultEvidenceTypes.length).toBeGreaterThan(0);
      expect(rule?.suggestedSourceSystems.length).toBeGreaterThan(0);
      expect(rule?.suggestionPreview.suggestedLeadershipWording).toBe(
        rule?.leadershipInterpretationTemplate,
      );
    }

    for (const name of proofRequiredRules) {
      const rule = mapping.templateRules.find((candidate) => candidate.templateName === name);
      expect(rule?.proofExamples.length).toBeGreaterThanOrEqual(3);
    }

    for (const name of usedWhenRequiredRules) {
      const rule = mapping.templateRules.find((candidate) => candidate.templateName === name);
      expect(rule?.usedWhen).toContain('Used when');
    }
  });

  it('builds a program-to-outcome coverage matrix with readable status cells', () => {
    expect(mapping.coverageMatrix.outcomeColumns.length).toBe(mapping.summary.businessOutcomeCount);
    expect(mapping.coverageMatrix.rows.length).toBe(mapping.filters.programs.length);
    expect(mapping.coverageMatrix.totals.strongCellCount).toBeGreaterThan(0);
    expect(mapping.coverageMatrix.totals.gapCellCount).toBeGreaterThan(0);
    expect(mapping.coverageMatrix.insight.suggestedBriefingText).toContain('Coverage is strongest');
    expect(mapping.coverageMatrix.insight.evidenceBackedOutcomeCount).toBeGreaterThan(0);

    const scheduleColumn = mapping.coverageMatrix.outcomeColumns.find(
      (column) => column.outcomeName === 'Schedule Adherence',
    );

    expect(scheduleColumn?.shortName).toBe('Schedule');
    expect(scheduleColumn?.strategicGroup).toBeTruthy();
    expect(scheduleColumn?.claimCount).toBeGreaterThan(0);

    const productionProgram = mapping.coverageMatrix.rows.find(
      (row) => row.programName === 'Production Completion Readiness',
    );
    const deliveryCell = productionProgram?.outcomeCoverage.find(
      (cell) => cell.outcomeName === 'Aircraft Delivery Performance',
    );

    expect(deliveryCell?.claimCount).toBeGreaterThan(0);
    expect(deliveryCell?.interpretation).toContain('Aircraft Delivery Performance');
    expect(deliveryCell?.rowId).toBe(productionProgram?.programId);
    expect(deliveryCell?.columnOutcomeId).toBe(deliveryCell?.outcomeId);
    expect(deliveryCell?.linkedClaimIds.length).toBeGreaterThan(0);
    expect(deliveryCell?.measuredEvidenceCount ?? 0).toBeGreaterThanOrEqual(0);
    expect(deliveryCell?.strongestEvidenceLabel || deliveryCell?.latestEvidenceLabel).toBeTruthy();

    const actionableGap = mapping.coverageMatrix.rows
      .flatMap((row) => row.outcomeCoverage)
      .find((cell) => cell.isActionableGap);

    expect(actionableGap?.gapReasonLabel).toBeTruthy();
    expect(mapping.coverageMatrix.totals.actionableGapCellCount).toBeGreaterThan(0);
  });

  it('flattens evidence into a ledger with claim and roadmap context', () => {
    expect(mapping.evidenceLedger.entries.length).toBe(mapping.summary.evidenceSignalCount);
    expect(mapping.evidenceLedger.totals.measuredCount).toBeGreaterThan(0);
    expect(mapping.evidenceLedger.totals.qualitativeCount).toBeGreaterThan(0);
    expect(mapping.evidenceLedger.totals.staleCount).toBeGreaterThan(0);

    const entry = mapping.evidenceLedger.entries.find(
      (row) => row.outcomeName === 'Schedule Adherence' && row.programName,
    );

    expect(entry?.claimId).toBeTruthy();
    expect(entry?.executiveUse).toContain('attribution');
    expect(entry?.sourceLabel || entry?.sourceSystem).toBeTruthy();
    expect(entry?.freshness).toMatch(/current|stale|unknown/);
    expect(
      entry?.operationalUnit ||
        entry?.plant ||
        entry?.productionLine ||
        entry?.manufacturingCell ||
        entry?.supplierName ||
        entry?.productFamily ||
        entry?.customerSegment,
    ).toBeTruthy();
    expect(entry?.reviewOwner).toBeTruthy();
    expect(entry?.nextProofStep).toBeTruthy();
  });

  it('seeds coherent connected mappings across the required story groups', () => {
    const programNames = mapping.filters.programs.map((program) => program.name);

    expect(programNames).toContain('Production Completion Readiness');
    expect(programNames).toContain('Material Readiness and Supply Constraints');
    expect(programNames).toContain('MRB, BFE, and Working Capital Readiness');
    expect(programNames).toContain('Manufacturing Engineering Response');
    expect(programNames).toContain('MRO and AOG Service Readiness');
    expect(programNames).toContain(
      'Factory Machine Readiness',
    );
    expect(programNames).toContain('Production Completion Readiness - Final Assembly Line 2');
    expect(programNames).toContain('Material Readiness - Wing Line Constraint Cell');
    expect(programNames).toContain('Manufacturing Engineering Response - Structures');
    expect(programNames).toContain(
      'Factory Machine Readiness - Critical Machining Cell',
    );
  });
});
