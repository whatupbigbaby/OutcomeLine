import { describe, expect, it } from 'vitest';
import { briefingEmptyState, briefingEmptyStateDescription } from './briefing-empty-states';

describe('briefing empty states', () => {
  it('keeps missing-link copy business-facing and action-oriented', () => {
    expect(briefingEmptyState('valueItemNoKpiMetric')).toEqual({
      title: 'KPI / Metric link needed',
      explanation:
        'This Value Item has business value language but no source-owned KPI / Metric cue.',
      whyItMatters:
        'The briefing needs a measurable outcome signal so the value story is more than a delivery note.',
      actionLabel: 'Link a KPI / Metric before briefing.',
    });

    const allCopy = [
      briefingEmptyStateDescription('programNoRecentValue'),
      briefingEmptyStateDescription('programNoUpcomingValue'),
      briefingEmptyStateDescription('initiativeNoValueItems'),
      briefingEmptyStateDescription('kpiMetricNoRoadmapValue'),
      briefingEmptyStateDescription('timelineRowNoValueMoments'),
      briefingEmptyStateDescription('briefingReadinessNoBlockers'),
      briefingEmptyStateDescription('searchNoResults'),
    ].join(' ');

    expect(allCopy).toContain('executive review');
    expect(allCopy).toContain('Next:');
    expect(allCopy).not.toMatch(/repair queue|mapping rule|ContributionClaim|EvidenceSignal/i);
  });
});
