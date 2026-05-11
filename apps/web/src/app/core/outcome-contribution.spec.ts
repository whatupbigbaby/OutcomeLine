import { describe, expect, it } from 'vitest';
import { suggestOutcomeContributionFromValueItem } from '@value-trak/types';

describe('outcome contribution suggestion helpers', () => {
  it('merges program and initiative context when value item fields are sparse', () => {
    const suggestion = suggestOutcomeContributionFromValueItem(
      {
        title: '',
        outcomeStatement: '',
      },
      {
        programName: 'Production Completion Readiness',
        programObjective: 'Protect committed aircraft delivery performance.',
        programBusinessAreaName: 'Manufacturing',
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

  it('uses parent outcome names to bias the likely outcome order', () => {
    const suggestion = suggestOutcomeContributionFromValueItem(
      {
        title: 'Faster urgent service recovery support',
        valueSubTypeName: 'AOG Engineering',
        outcomeStatement: 'Service engineering responds faster to urgent AOG cases.',
      },
      undefined,
      {
        initiativeTitle: 'Urgent service recovery',
        initiativeDescription: 'Reduce cycle time for urgent engineering response.',
        parentOutcomeNames: ['Schedule Adherence'],
      },
    );

    expect(suggestion.likelyBusinessOutcomeMetrics[0].name).toBe('Schedule Adherence');
    expect(suggestion.likelyBusinessOutcomeMetrics.map((metric) => metric.name)).toContain(
      'AOG Downtime',
    );
  });

  it.each([
    {
      label: 'Material Readiness',
      input: {
        title: 'Earlier material readiness for production starts',
        valueSubTypeName: 'Material Readiness',
        outcomeStatement: 'Production teams can see material gaps before scheduled starts.',
      },
      outcome: 'Schedule Adherence',
      indicator: 'Material Availability at Start of Work',
      contributionType: 'risk_reduction',
    },
    {
      label: 'AOG Response',
      input: {
        title: 'Faster urgent service recovery support',
        valueSubTypeName: 'AOG Engineering',
        outcomeStatement: 'Service engineering responds faster to urgent AOG cases.',
      },
      outcome: 'AOG Downtime',
      indicator: 'AOG Engineering Response Time',
      contributionType: 'cycle_time_reduction',
    },
    {
      label: 'Schedule Adherence',
      input: {
        title: 'Blocked WIP aging control',
        valueSubTypeName: 'Schedule Adherence',
        outcomeStatement: 'Line leaders can resolve aging blocked work before schedule risk escalates.',
      },
      outcome: 'Schedule Adherence',
      indicator: 'Material Availability at Start of Work',
      contributionType: 'risk_reduction',
    },
  ])('suggests expected defaults for $label language', ({ input, outcome, indicator, contributionType }) => {
    const suggestion = suggestOutcomeContributionFromValueItem(input);

    expect(suggestion.likelyBusinessOutcomeMetrics.map((metric) => metric.name)).toContain(outcome);
    expect(suggestion.likelyLeadingIndicators.map((candidate) => candidate.name)).toContain(indicator);
    expect(suggestion.defaultContributionType).toBe(contributionType);
    expect(suggestion.defaultAttributionStrength).toBe('contributing');
    expect(suggestion.suggestedClaimSummary).toContain(outcome);
  });
});
