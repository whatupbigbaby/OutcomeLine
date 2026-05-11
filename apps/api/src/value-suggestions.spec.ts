import { ValueTrakService } from './value-trak.service';
import { InMemoryValueTrakRepository } from './repositories/in-memory-value-trak.repository';

describe('value suggestion outcome mapping', () => {
  const service = new ValueTrakService(new InMemoryValueTrakRepository());

  it('returns optional outcome contribution mapping guidance with value suggestions', async () => {
    const suggestions = await service.generateSuggestions({
      programName: 'Material Readiness and Supply Constraints',
      programObjective:
        'Reduce production disruption by identifying material constraints earlier.',
      programBusinessAreaName: 'Supply Chain',
      initiativeTitle: 'Aircraft-Level Material Constraint Visibility',
      initiativeDescription: 'Expose shortage risk before work release.',
      parentOutcomeNames: ['Schedule Adherence'],
      technicalInputSummary:
        'Built a supplier shortage visibility workflow showing material readiness before production start.',
    });

    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].outcomeContributionSuggestion).toBeDefined();
    expect(
      suggestions[0].outcomeContributionSuggestion?.likelyBusinessOutcomeMetrics.map(
        (metric) => metric.name,
      ),
    ).toContain('Schedule Adherence');
    expect(
      suggestions[0].outcomeContributionSuggestion?.likelyLeadingIndicators.length,
    ).toBeGreaterThan(0);
    expect(
      suggestions[0].outcomeContributionSuggestion?.defaultAttributionStrength,
    ).not.toBe('direct');
  });

  it('suggests Schedule Adherence and Shortage Advance Warning Days for material readiness value items', async () => {
    const suggestion = await service.suggestValueItemOutcomeMapping({
      programName: 'Material Readiness and Supply Constraints',
      programObjective: 'Reduce production disruption by identifying material constraints earlier.',
      parentOutcomeNames: ['Schedule Adherence'],
      valueCategoryName: 'Supply Chain Performance',
      valueSubTypeName: 'Material Readiness',
      templateName: 'Material Readiness',
      title: 'Earlier identification of critical part shortages',
      description: 'Expose shortage risk before work starts.',
      technicalInputSummary: 'Shortage risk visible before production control releases work.',
    });

    expect(
      suggestion.likelyBusinessOutcomeMetrics.map((metric) => metric.name),
    ).toContain('Schedule Adherence');
    expect(
      suggestion.likelyLeadingIndicators.map((indicator) => indicator.name),
    ).toContain('Shortage Advance Warning Days');
    expect(suggestion.suggestedConfidence).toBe('High');
    expect(suggestion.whySuggested.join(' ')).toContain('Material Readiness');
  });

  it.each([
    [
      'Late-stage blocker burn-down for aircraft closeout',
      'Blocked WIP and completion blockers are visible by owner before release readiness reviews.',
      ['Schedule Adherence', 'Aircraft Delivery Performance'],
      ['Blocked WIP Aging', 'Completion Blockers Closed per Week'],
    ],
    [
      'Faster engineering response to routing clarification issues',
      'Manufacturing engineering SLA and PLM to MES change flow are visible for shop-floor support tickets.',
      ['Schedule Adherence', 'First-Pass Yield'],
      ['Engineering Response Cycle Time'],
    ],
    [
      'AOG service engineering response visibility',
      'AOG response, repair instruction readiness, first-time fix, and service parts delays are tracked for field support.',
      ['AOG Downtime', 'Aircraft Availability'],
      ['AOG Engineering Response Time'],
    ],
    [
      'MRB and BFE working capital visibility',
      'Aged MRB, BFE status, trapped inventory, and disposition aging are visible by owner.',
      ['Working Capital Released', 'MRB Inventory Reduction'],
      ['MRB Inventory Value'],
    ],
    [
      'Critical machine predictive maintenance telemetry',
      'MTConnect telemetry, MTBF, MTTR, and predictive maintenance signals show unplanned downtime risk.',
      ['OEE', 'Unplanned Downtime Reduction'],
      ['Critical Machine Connectivity', 'MTTR'],
    ],
  ])(
    'maps %s to the expected aerospace outcome family',
    async (title, technicalInputSummary, expectedOutcomes, expectedIndicators) => {
      const suggestion = await service.suggestValueItemOutcomeMapping({
        title,
        technicalInputSummary,
      });
      const outcomeNames =
        suggestion.likelyBusinessOutcomeMetrics.map((metric) => metric.name);
      const indicatorNames =
        suggestion.likelyLeadingIndicators.map((indicator) => indicator.name);

      expect(outcomeNames.some((name) => expectedOutcomes.includes(name))).toBe(true);
      expect(indicatorNames.some((name) => expectedIndicators.includes(name))).toBe(true);
      expect(suggestion.whySuggested.length).toBeGreaterThan(0);
    },
  );

  it('keeps vague keyword-only suggestions low confidence without fake KPI deltas', async () => {
    const suggestion = await service.suggestValueItemOutcomeMapping({
      technicalInputSummary: 'Improve visibility for teams.',
    });

    expect(suggestion.suggestedConfidence).toBe('Low');
    expect(suggestion.fallbackReason).toContain('Manual review recommended');
    expect(JSON.stringify(suggestion)).not.toMatch(/[+-]\d+(\.\d+)?%/);
  });
});
