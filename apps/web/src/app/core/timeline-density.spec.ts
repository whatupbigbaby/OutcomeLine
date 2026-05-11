import { describe, expect, it } from 'vitest';
import type { TimelineMarker } from '@value-trak/types';
import { buildTimelineDensityLayout } from './timeline-density';

describe('timeline density guardrails', () => {
  it('caps visible marker labels per initiative row while preserving recent and upcoming anchors', () => {
    const markers = [
      marker('recent-anchor', 'Production blocker closure', '2026-04-10', 7.4, 'recent'),
      marker('upcoming-anchor', 'Supplier shortage warning', '2026-07-10', 7.2, 'upcoming'),
      marker('recent-secondary', 'MRB disposition aging', '2026-03-12', 7.1, 'recent'),
      marker('upcoming-secondary', 'AOG spares readiness', '2026-08-15', 7.0, 'upcoming'),
      marker('outside-1', 'Machine downtime review', '2026-10-10', 6.8, 'outside'),
      marker('outside-2', 'Field escalation aging', '2026-11-12', 6.7, 'outside'),
    ];

    const layout = buildTimelineDensityLayout(markers, defaultOptions({ labelsEnabled: true }));
    const labeledIds = layout.nodes
      .filter((node) => node.kind === 'marker' && node.showLabel)
      .map((node) => node.id);

    expect(layout.hasSuppressedLabels).toBe(true);
    expect(layout.visibleLabelCount).toBeLessThanOrEqual(3);
    expect(labeledIds).toContain('recent-anchor');
    expect(labeledIds).toContain('upcoming-anchor');
  });

  it('clusters overlapping value items with a business summary instead of a count-only mark', () => {
    const markers = [
      marker('recent-1', 'Supplier commitment reviewed', '2026-05-01', 8.1, 'recent'),
      marker('recent-2', 'Blocked inventory released', '2026-05-02', 7.9, 'recent'),
      marker(
        'upcoming-1',
        'Shortage signal added to operating review',
        '2026-05-03',
        8.3,
        'upcoming',
      ),
      marker('upcoming-2', 'Line constraint alert prepared', '2026-05-04', 7.8, 'upcoming'),
    ];

    const layout = buildTimelineDensityLayout(markers, defaultOptions({ labelsEnabled: true }));
    const cluster = layout.nodes.find((node) => node.kind === 'cluster');

    expect(layout.density).toBe('high');
    expect(layout.hasClusters).toBe(true);
    expect(cluster?.kind).toBe('cluster');
    if (cluster?.kind === 'cluster') {
      expect(cluster.markers).toHaveLength(4);
      expect(cluster.summaryLabel).toContain('2 recent / 2 upcoming');
      expect(cluster.metricLabel).toContain('Supplier Shortage Early Warning');
      expect(cluster.businessThemeLabel).toContain('Shortage signal');
    }
  });

  it('clamps dense marks inside the timeline track so edge cards do not clip', () => {
    const markers = [
      marker('edge-1', 'Line blocker closed at window start', '2026-01-01', 8.4, 'recent'),
      marker('edge-2', 'Supplier shortage proof at window start', '2026-01-02', 8.2, 'recent'),
      marker('edge-3', 'Material readiness proof at window start', '2026-01-03', 8.0, 'recent'),
      marker('edge-4', 'AOG recovery proof at window start', '2026-01-04', 7.9, 'recent'),
    ];

    const layout = buildTimelineDensityLayout(markers, defaultOptions({ labelsEnabled: true }));
    const leftMost = Math.min(...layout.nodes.map((node) => node.left));

    expect(layout.hasClusters).toBe(true);
    expect(leftMost).toBeGreaterThan(8);
  });
});

function defaultOptions(
  overrides: Partial<Parameters<typeof buildTimelineDensityLayout>[1]> = {},
): Parameters<typeof buildTimelineDensityLayout>[1] {
  return {
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    view: 'year',
    preset: 'full',
    labelsEnabled: false,
    ...overrides,
  };
}

function marker(
  id: string,
  title: string,
  startDate: string,
  impactScore: number,
  timing: TimelineMarker['timing'],
): TimelineMarker {
  return {
    id,
    title,
    outcomeStatement: `${title} reduces manufacturing review ambiguity before executive briefing.`,
    startDate,
    endDate: null,
    impactScore,
    impactLabel: impactScore >= 8 ? 'High impact' : 'Solid impact',
    valueCategoryId: 'material-readiness',
    valueCategoryName: 'Material Readiness',
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    kpis: [
      {
        id: `${id}-metric`,
        kpiKey: 'supplier-shortage-warning',
        kpiName: 'Supplier Shortage Early Warning',
        description: 'External shortage warning signal used by operating review.',
      },
    ],
    timing,
    updatedAt: `${startDate}T00:00:00.000Z`,
  };
}
