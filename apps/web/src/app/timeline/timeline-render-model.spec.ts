import { describe, expect, it } from 'vitest';
import type { TimelineMarker, TimelineResponse } from '@value-trak/types';
import {
  businessArea,
  childInitiative,
  existingValueItem,
  parentInitiative,
  parentValueMarker,
  program,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
} from '../testing/value-trak-test-fixtures';
import {
  buildTimelineLookupModel,
  buildTimelineRenderModel,
  timelineMarkerHierarchyPath,
  timelineMarkerKpiPathLabel,
  timelineMarkerSummaryCue,
} from './timeline-render-model';

describe('timeline render model helpers', () => {
  it('preserves display hierarchy while keeping source-order marker summaries stable', () => {
    const childMarker = timelineMarker(
      'child-value',
      'Wing line shortage recovery',
      '2026-04-15',
      7.4,
    );
    const timeline = timelineResponse([
      {
        ...childInitiative,
        valueMarkers: [childMarker],
        valueItemCount: 1,
        averageImpactScore: 7.4,
      },
      parentInitiative,
    ]);

    const model = buildTimelineRenderModel(timeline, renderOptions());

    expect(model.programs[0].rows.map((row) => row.initiative.id)).toEqual([
      parentInitiative.id,
      childInitiative.id,
    ]);
    expect(model.rowById.get(parentInitiative.id)?.childCount).toBe(1);
    expect(model.visibleMarkers.map((marker) => marker.id)).toEqual([
      childMarker.id,
      parentValueMarker.id,
    ]);
    expect(model.markerContextById.get(childMarker.id)?.initiative?.id).toBe(childInitiative.id);
    expect(model.markerContextById.get(childMarker.id)?.program?.id).toBe(program.id);
    expect(model.rowById.get(childInitiative.id)?.briefing).toMatchObject({
      program: { id: program.id, name: program.name },
      initiative: { id: childInitiative.id, name: childInitiative.shortTitle },
      recentValueItemCount: 1,
      kpiMetricLabel: shortageWarningKpi.kpiName,
    });
    expect(
      model.rowById.get(childInitiative.id)?.markerBriefingById.get(childMarker.id),
    ).toMatchObject({
      markerId: childMarker.id,
      businessValueStatement:
        'Wing line shortage recovery gives manufacturing leaders reviewable operating proof.',
      kpiMetricLabel: shortageWarningKpi.kpiName,
    });
  });

  it('summarizes program lanes from the filtered timeline window', () => {
    const readyMarker = timelineMarker(
      'ready-value',
      'Validated shortage recovery',
      '2026-05-15',
      8.4,
      {
        contributionClaims: [
          {
            ...parentValueMarker.contributionClaims![0],
            id: 'ready-claim',
            valueItemId: 'ready-value',
            realizationStatus: 'validated',
            confidence: 'high',
          },
        ],
      },
    );
    const needsEvidenceMarker = timelineMarker(
      'needs-evidence-value',
      'Forecast supplier recovery',
      '2026-06-10',
      7.1,
    );
    const outOfWindowMarker = timelineMarker(
      'later-value',
      'Later recovery proof',
      '2026-10-10',
      7.3,
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [readyMarker, needsEvidenceMarker, outOfWindowMarker],
      },
      childInitiative,
    ]);

    const model = buildTimelineRenderModel(timeline, renderOptions({ endDate: '2026-06-30' }));

    expect(model.programs[0].summary).toEqual({
      initiativeCount: 2,
      valueItemCount: 2,
      readyToBrief: 1,
      needsEvidence: 1,
      nextValueDate: '2026-05-15',
    });
  });

  it('orders visible timeline rows so value-bearing initiatives appear first', () => {
    const quietInitiative = {
      ...parentInitiative,
      id: 'quiet-groundwork',
      parentInitiativeId: null,
      title: 'Quiet planning groundwork',
      shortTitle: 'Planning',
      valueMarkers: [],
    };
    const valueMarker = timelineMarker(
      'visible-aog-value',
      'AOG response ready for review',
      '2026-05-01',
      8.7,
    );
    const valueInitiative = {
      ...childInitiative,
      id: 'value-bearing-workstream',
      parentInitiativeId: null,
      title: 'AOG response proof',
      shortTitle: 'AOG response',
      valueMarkers: [valueMarker],
    };
    const timeline = timelineResponse([quietInitiative, valueInitiative]);

    const model = buildTimelineRenderModel(timeline, renderOptions());

    expect(model.programs[0].rows.map((row) => row.initiative.id)).toEqual([
      valueInitiative.id,
      quietInitiative.id,
    ]);
    expect(model.visibleMarkers.map((marker) => marker.id)).toEqual([valueMarker.id]);
  });

  it('keeps dense hidden markers represented in cluster counts and summaries', () => {
    const denseMarkers = Array.from({ length: 8 }, (_item, index) =>
      timelineMarker(
        `dense-${index + 1}`,
        `MRB shortage proof ${index + 1}`,
        `2026-05-${String(index + 1).padStart(2, '0')}`,
        5 + index * 0.4,
      ),
    );
    const timeline = timelineResponse([{ ...parentInitiative, valueMarkers: denseMarkers }]);

    const model = buildTimelineRenderModel(timeline, renderOptions({ labelsEnabled: true }));
    const layout = model.rowById.get(parentInitiative.id)?.layout;
    const clusteredMarkers =
      layout?.nodes.reduce(
        (count, node) => count + (node.kind === 'cluster' ? node.markers.length : 1),
        0,
      ) ?? 0;
    const cluster = layout?.nodes.find((node) => node.kind === 'cluster');

    expect(layout?.density).toBe('high');
    expect(layout?.visibleEventCount).toBe(8);
    expect(clusteredMarkers).toBe(8);
    expect(cluster?.kind).toBe('cluster');
    if (cluster?.kind === 'cluster') {
      expect(cluster.markers).toHaveLength(8);
      expect(model.clusterSummaryById.get(cluster.id)?.text).toContain('8 value moments');
      expect(model.clusterSummaryById.get(cluster.id)?.hasRisk).toBe(true);
      expect(model.clusterProofPointsById.get(cluster.id)?.map((marker) => marker.id)).toEqual([
        'dense-8',
        'dense-7',
        'dense-6',
        'dense-5',
        'dense-4',
        'dense-3',
      ]);
    }
  });

  it('prioritizes executive value labels by attention, timing, and trust posture', () => {
    const attentionMarker = {
      ...timelineMarker('attention-value', 'Supplier commitment at risk', '2026-05-05', 2.8),
      confidenceLevel: 'low' as const,
      evidenceSummary: '',
    };
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [
          timelineMarker('ordinary-1', 'Later operating visibility', '2026-01-12', 6.1, {
            evidenceSummary: 'Reviewed in operating cadence.',
          }),
          timelineMarker('ordinary-2', 'Queue aging reduction', '2026-02-20', 6.4, {
            evidenceSummary: 'Reviewed in operating cadence.',
          }),
          timelineMarker('ordinary-3', 'Shortage signal coverage', '2026-03-28', 6.6, {
            evidenceSummary: 'Reviewed in operating cadence.',
          }),
          attentionMarker,
          timelineMarker('ordinary-4', 'Dispatch readiness review', '2026-06-18', 6.7, {
            evidenceSummary: 'Reviewed in operating cadence.',
          }),
          timelineMarker('ordinary-5', 'Supplier recovery review', '2026-08-04', 6.8, {
            evidenceSummary: 'Reviewed in operating cadence.',
          }),
          timelineMarker('ordinary-6', 'Later proof package', '2026-10-10', 7.0, {
            evidenceSummary: 'Reviewed in operating cadence.',
          }),
        ],
      },
    ]);

    const model = buildTimelineRenderModel(timeline, renderOptions({ labelsEnabled: true }));
    const labeledIds =
      model.rowById
        .get(parentInitiative.id)
        ?.layout.nodes.filter((node) => node.kind === 'marker' && node.showLabel)
        .map((node) => node.id) ?? [];
    expect(model.rowById.get(parentInitiative.id)?.layout.density).toBe('medium');
    expect(labeledIds).toContain(attentionMarker.id);
    expect(labeledIds.length).toBeLessThanOrEqual(3);
  });

  it('keeps program lanes readable when multiple initiatives carry value', () => {
    const recentMarker = timelineMarker(
      'completion-blocker-closed',
      'Production completion blocker closed',
      '2026-04-18',
      8.2,
    );
    const upcomingMarker = timelineMarker(
      'supplier-warning-ready',
      'Supplier shortage warning ready',
      '2026-06-12',
      8.5,
    );
    const quietInitiative = {
      ...parentInitiative,
      id: 'future-planning-row',
      parentInitiativeId: null,
      title: 'Next release planning',
      shortTitle: 'Planning',
      valueMarkers: [],
    };
    const recentInitiative = {
      ...childInitiative,
      id: 'completion-readiness',
      parentInitiativeId: null,
      title: 'Completion Readiness',
      shortTitle: 'Completion Readiness',
      valueMarkers: [recentMarker],
    };
    const upcomingInitiative = {
      ...childInitiative,
      id: 'supplier-control',
      parentInitiativeId: null,
      title: 'Supplier Control',
      shortTitle: 'Supplier Control',
      valueMarkers: [upcomingMarker],
    };

    const model = buildTimelineRenderModel(
      timelineResponse([quietInitiative, recentInitiative, upcomingInitiative]),
      renderOptions(),
    );

    const programSummary = model.programs[0].summary;
    expect(programSummary).toEqual({
      initiativeCount: 3,
      valueItemCount: 2,
      readyToBrief: 0,
      needsEvidence: 2,
      nextValueDate: '2026-06-12',
    });
    expect(model.programs[0].rows.map((row) => row.initiative.id)).toEqual([
      recentInitiative.id,
      upcomingInitiative.id,
      quietInitiative.id,
    ]);
    expect(model.programs[0].rows[0].layout.visibleEventCount).toBe(1);
    expect(model.programs[0].rows[1].layout.visibleEventCount).toBe(1);
    expect(model.programs[0].rows[2].layout.visibleEventCount).toBe(0);
  });

  it('builds an executive-readable marker hierarchy path down to KPI / Metric', () => {
    const marker = timelineMarker(
      'aog-path-proof',
      'AOG recovery coordination ready',
      '2026-07-18',
      8.4,
    );

    expect(
      timelineMarkerHierarchyPath(marker, {
        program,
        initiative: childInitiative,
      }),
    ).toBe(
      'Portfolio > Program: Material Readiness and Supply Constraints > Initiative: Wing shortages > Value Item: AOG recovery coordination ready > KPI / Metric: Shortage Advance Warning Days',
    );
    expect(timelineMarkerKpiPathLabel(marker)).toBe(
      'KPI / Metric: Shortage Advance Warning Days',
    );
  });

  it('keeps missing KPI / Metric context explicit in marker hierarchy paths', () => {
    const marker = timelineMarker(
      'missing-metric-proof',
      'Completion blocker review',
      '2026-08-04',
      6.8,
      { kpis: [] },
    );

    expect(timelineMarkerHierarchyPath(marker, { program, initiative: parentInitiative })).toBe(
      'Portfolio > Program: Material Readiness and Supply Constraints > Initiative: Supplier visibility > Value Item: Completion blocker review > KPI / Metric link needed',
    );
  });

  it('builds compact marker summary cues for timeline side-panel lists', () => {
    const marker = timelineMarker(
      'timeline-summary-proof',
      'Supplier commitment recovery ready',
      '2026-09-16',
      8.1,
    );

    expect(timelineMarkerSummaryCue(marker, { program, initiative: childInitiative })).toBe(
      'KPI / Metric: Shortage Advance Warning Days | Program / Initiative: Material Readiness and Supply Constraints / Wing shortages',
    );
  });

  it('keeps missing Program, Initiative, and KPI / Metric links explicit in summary cues', () => {
    const marker = timelineMarker(
      'timeline-summary-gaps',
      'Unassigned proof point',
      '2026-10-02',
      5.6,
      { kpis: [] },
    );

    expect(timelineMarkerSummaryCue(marker)).toBe(
      'KPI / Metric link needed | Program / Initiative: Program link needed / Initiative link needed',
    );
  });

  it('summarizes visible KPI / Metric link gaps for briefing support', () => {
    const metricGap = timelineMarker(
      'metric-gap-proof',
      'Supplier recovery needs metric link',
      '2026-06-12',
      8.9,
      { kpis: [] },
    );
    const measured = timelineMarker(
      'measured-proof',
      'Supplier recovery tied to shortage warning',
      '2026-06-18',
      8.2,
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [metricGap, measured],
        valueItemCount: 2,
      },
    ]);

    const model = buildTimelineRenderModel(timeline, renderOptions());

    expect(model.kpiMetricGapSummary).toMatchObject({
      count: 1,
      label: '1 visible value moment needs KPI / Metric link',
      detail:
        'Add source-owned measures before briefing so the roadmap story does not rely on value score alone.',
      examples: [
        'Supplier recovery needs metric link | Material Readiness and Supply Constraints / Supplier visibility',
      ],
      briefingReadinessQueryParams: {
        focusSource: 'timeline',
        issue: 'value-item-kpi',
        programIds: program.id,
        initiativeIds: parentInitiative.id,
        valueItemIds: metricGap.id,
      },
    });
  });

  it('builds stable lookup maps for timeline-adjacent data', () => {
    const lookups = buildTimelineLookupModel({
      programs: [program],
      initiatives: [parentInitiative, childInitiative],
      valueItems: [existingValueItem],
      businessAreas: [businessArea],
      categories: [valueCategory],
      subTypes: [valueSubType],
    });

    expect(lookups.programById.get(program.id)?.name).toBe(program.name);
    expect(lookups.areaById.get(businessArea.id)?.name).toBe(businessArea.name);
    expect(lookups.categoryById.get(valueCategory.id)?.categoryName).toBe(
      valueCategory.categoryName,
    );
    expect(lookups.initiativesByProgram.get(program.id)?.map((item) => item.id)).toEqual([
      parentInitiative.id,
      childInitiative.id,
    ]);
    expect(lookups.valueItemsByInitiative.get(parentInitiative.id)?.[0]?.id).toBe(
      existingValueItem.id,
    );
    expect(lookups.evidenceByValueItem.get(existingValueItem.id)).toHaveLength(1);
  });
});

function timelineResponse(
  initiatives: TimelineResponse['programs'][number]['initiatives'],
): TimelineResponse {
  return {
    timeWindow: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      view: 'year',
    },
    storyWindow: {
      today: '2026-05-03',
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: '2026-02-02',
      recentEndDate: '2026-05-03',
      upcomingStartDate: '2026-05-04',
      upcomingEndDate: '2026-10-30',
    },
    programs: [
      {
        ...program,
        initiatives,
        valueItemCount: initiatives.reduce(
          (count, initiative) => count + initiative.valueMarkers.length,
          0,
        ),
        averageImpactScore: 7.8,
      },
    ],
  };
}

function renderOptions(
  overrides: Partial<Parameters<typeof buildTimelineRenderModel>[1]> = {},
): Parameters<typeof buildTimelineRenderModel>[1] {
  return {
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    view: 'year',
    preset: 'full',
    labelsEnabled: false,
    expandedInitiativeIds: new Set<string>(),
    presentation: false,
    today: '2026-05-03',
    ...overrides,
  };
}

function timelineMarker(
  id: string,
  title: string,
  startDate: string,
  impactScore: number,
  overrides: Partial<TimelineMarker> = {},
): TimelineMarker {
  return {
    id,
    title,
    outcomeStatement: `${title} gives manufacturing leaders reviewable operating proof.`,
    startDate,
    endDate: null,
    impactScore,
    impactLabel: impactScore >= 8 ? 'High impact' : 'Solid impact',
    valueCategoryId: valueCategory.id,
    valueCategoryName: valueCategory.categoryName,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    kpis: [shortageWarningKpi],
    timing: startDate <= '2026-05-03' ? 'recent' : 'upcoming',
    updatedAt: `${startDate}T00:00:00.000Z`,
    ...overrides,
  };
}
