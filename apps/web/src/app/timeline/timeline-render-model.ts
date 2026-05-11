import type {
  BusinessArea,
  EvidenceSignal,
  IncrementalValueItem,
  Initiative,
  Program,
  SavedCadenceView,
  TimelineMarker,
  TimelinePreset,
  TimelineResponse,
  TimelineView,
  ValueCategory,
  ValueSubType,
} from '@value-trak/types';
import { NEEDLE_MOVER_HIGH_THRESHOLD, getBriefingReadiness } from '@value-trak/types';
import { buildTimelineDensityLayout, type TimelineDensityLayout } from '../core/timeline-density';
import { dateLeftPercent, dateWidthPercent } from './timeline-axis';
import {
  buildExecutiveDecisionStripFromDecisions,
  buildOperationsPressureSummaryFromDecisions,
  clusterDecisionSummary,
  deriveMarkerDecision,
  type ExecutiveDecisionStrip,
  type OperationsPressure,
  type TimelineMarkerContext,
  type TimelineMarkerDecision,
  type TimelineMarkerDecisionContext,
} from './timeline-decision-instrument';
import { flattenTimelineInitiatives, type TimelineInitiativeRow } from './timeline-view-model';
import {
  buildExecutiveTimelineRow,
  type ExecutiveTimelineMarkerVm,
  type ExecutiveTimelineRowVm,
} from '../core/executive-briefing-view-model';

export type TimelineLookupModel = {
  programById: Map<string, Program>;
  initiativeById: Map<string, Initiative>;
  valueItemById: Map<string, IncrementalValueItem>;
  areaById: Map<string, BusinessArea>;
  categoryById: Map<string, ValueCategory>;
  subTypeById: Map<string, ValueSubType>;
  initiativesByProgram: Map<string, Initiative[]>;
  valueItemsByInitiative: Map<string, IncrementalValueItem[]>;
  evidenceByValueItem: Map<string, EvidenceSignal[]>;
};

export type TimelineRenderRow = TimelineInitiativeRow<
  TimelineResponse['programs'][number]['initiatives'][number]
> & {
  visibleMarkers: TimelineMarker[];
  briefing: ExecutiveTimelineRowVm;
  markerBriefingById: Map<string, ExecutiveTimelineMarkerVm>;
  layout: TimelineDensityLayout;
  highImpactCount: number;
  topCategories: string[];
  decisionCue: Pick<TimelineMarkerDecision, 'action' | 'decisionNeeded'>;
  initiativeLeft: number;
  initiativeWidth: number;
};

export type TimelineRenderProgram = {
  program: TimelineResponse['programs'][number];
  rows: TimelineRenderRow[];
  summary: TimelineProgramLaneSummary;
};

export type TimelineProgramLaneSummary = {
  initiativeCount: number;
  valueItemCount: number;
  readyToBrief: number;
  needsEvidence: number;
  nextValueDate?: string;
};

export type TimelineKpiMetricGapSummary = {
  count: number;
  label: string;
  detail: string;
  examples: string[];
  briefingReadinessQueryParams: {
    focusSource: 'timeline';
    issue: 'value-item-kpi';
    programIds?: string;
    initiativeIds?: string;
    valueItemIds?: string;
  };
};

export type TimelineRenderModel = {
  programs: TimelineRenderProgram[];
  rowsByProgramId: Map<string, TimelineRenderRow[]>;
  rowById: Map<string, TimelineRenderRow>;
  markerById: Map<string, TimelineMarker>;
  markerContextById: Map<string, TimelineMarkerContext>;
  markerDecisionById: Map<string, TimelineMarkerDecision>;
  clusterSummaryById: Map<string, ReturnType<typeof clusterDecisionSummary>>;
  clusterProofPointsById: Map<string, TimelineMarker[]>;
  visibleMarkers: TimelineMarker[];
  visibleMarkerContexts: TimelineMarkerContext[];
  visibleMarkerDecisionContexts: TimelineMarkerDecisionContext[];
  executiveDecisionStrip: ExecutiveDecisionStrip;
  operationsPressureSummary: OperationsPressure[];
  kpiMetricGapSummary: TimelineKpiMetricGapSummary;
};

export type TimelineRenderModelOptions = {
  startDate: string;
  endDate: string;
  view: TimelineView;
  preset: TimelinePreset;
  labelsEnabled: boolean;
  expandedInitiativeIds: ReadonlySet<string>;
  presentation: boolean;
  today: string;
  activeSavedView?: SavedCadenceView | null;
  reviewBaselineDate?: string;
};

const DEFAULT_DECISION_CUE = {
  action: 'Confirm review' as const,
  decisionNeeded: 'Decision needed: confirm review cadence before leadership readout.',
};
const LABEL_ACTION_WEIGHT: Record<TimelineMarkerDecision['action'], number> = {
  Escalate: 5,
  Unblock: 5,
  'Refresh evidence': 4,
  'Refresh proof': 4,
  Validate: 4,
  Fund: 3,
  'De-scope': 3,
  'Assign owner': 3,
  Accelerate: 2,
  'Confirm review': 1,
};

export function buildTimelineLookupModel(input: {
  programs: readonly Program[];
  initiatives: readonly Initiative[];
  valueItems: readonly IncrementalValueItem[];
  businessAreas: readonly BusinessArea[];
  categories: readonly ValueCategory[];
  subTypes: readonly ValueSubType[];
}): TimelineLookupModel {
  const initiativesByProgram = new Map<string, Initiative[]>();
  const valueItemsByInitiative = new Map<string, IncrementalValueItem[]>();
  const evidenceByValueItem = new Map<string, EvidenceSignal[]>();

  for (const initiative of input.initiatives) {
    pushMapValue(initiativesByProgram, initiative.programId, initiative);
  }
  for (const valueItem of input.valueItems) {
    pushMapValue(valueItemsByInitiative, valueItem.initiativeId, valueItem);
    evidenceByValueItem.set(
      valueItem.id,
      (valueItem.contributionClaims ?? []).flatMap((claim) => claim.evidenceSignals ?? []),
    );
  }

  return {
    programById: new Map(input.programs.map((item) => [item.id, item])),
    initiativeById: new Map(input.initiatives.map((item) => [item.id, item])),
    valueItemById: new Map(input.valueItems.map((item) => [item.id, item])),
    areaById: new Map(input.businessAreas.map((item) => [item.id, item])),
    categoryById: new Map(input.categories.map((item) => [item.id, item])),
    subTypeById: new Map(input.subTypes.map((item) => [item.id, item])),
    initiativesByProgram,
    valueItemsByInitiative,
    evidenceByValueItem,
  };
}

export function buildTimelineRenderModel(
  timeline: TimelineResponse | null | undefined,
  options: TimelineRenderModelOptions,
): TimelineRenderModel {
  const programs: TimelineRenderProgram[] = [];
  const rowsByProgramId = new Map<string, TimelineRenderRow[]>();
  const rowById = new Map<string, TimelineRenderRow>();
  const markerById = new Map<string, TimelineMarker>();
  const markerContextById = new Map<string, TimelineMarkerContext>();
  const markerDecisionById = new Map<string, TimelineMarkerDecision>();
  const clusterSummaryById = new Map<string, ReturnType<typeof clusterDecisionSummary>>();
  const clusterProofPointsById = new Map<string, TimelineMarker[]>();
  const visibleMarkerContexts: TimelineMarkerContext[] = [];

  const decisionFor = (context: TimelineMarkerContext) => {
    const cached = markerDecisionById.get(context.marker.id);
    if (cached) {
      return cached;
    }
    const decision = deriveMarkerDecision(context, options.today);
    markerDecisionById.set(context.marker.id, decision);
    markerContextById.set(context.marker.id, context);
    return decision;
  };

  for (const program of timeline?.programs ?? []) {
    const rows = orderTimelineRowsForExecutiveRead(
      flattenTimelineInitiatives(program.initiatives).map((row) => {
        const visibleMarkers = visibleMarkersFor(row.initiative, options);
        for (const marker of visibleMarkers) {
          decisionFor({ marker, initiative: row.initiative, program });
        }
        const layout = buildTimelineDensityLayout(visibleMarkers, {
          startDate: options.startDate,
          endDate: options.endDate,
          view: options.view,
          preset: options.preset,
          labelsEnabled: options.labelsEnabled,
          expanded: options.expandedInitiativeIds.has(row.initiative.id),
          presentation: options.presentation,
          markerPriority: (marker) =>
            timelineValueLabelPriority(marker, markerDecisionById.get(marker.id), options),
        });
        const briefing = buildExecutiveTimelineRow({
          initiative: row.initiative,
          program,
          markers: visibleMarkers,
        });
        const renderRow: TimelineRenderRow = {
          ...row,
          visibleMarkers,
          briefing,
          markerBriefingById: new Map(briefing.markers.map((marker) => [marker.markerId, marker])),
          layout,
          highImpactCount: visibleMarkers.filter((marker) => isHighNeedleMover(marker)).length,
          topCategories: topCategoriesFor(visibleMarkers),
          decisionCue: initiativeDecisionCue(visibleMarkers, markerDecisionById),
          initiativeLeft: dateLeftPercent(
            row.initiative.startDate,
            options.startDate,
            options.endDate,
          ),
          initiativeWidth: dateWidthPercent(
            row.initiative.startDate,
            row.initiative.endDate,
            options.startDate,
            options.endDate,
          ),
        };

        for (const node of layout.nodes) {
          if (node.kind === 'cluster') {
            clusterSummaryById.set(node.id, clusterDecisionSummary(node.markers, options.today));
            clusterProofPointsById.set(node.id, clusterProofPointsFor(node.markers));
          }
        }
        rowById.set(row.initiative.id, renderRow);
        return renderRow;
      }),
      options.today,
    );
    programs.push({ program, rows, summary: programLaneSummary(rows, options.today) });
    rowsByProgramId.set(program.id, rows);

    // Preserve the backend/source marker order for summary and decision-strip
    // derivations; row flattening can reorder parent/child display hierarchy.
    for (const initiative of program.initiatives) {
      for (const marker of visibleMarkersFor(initiative, options)) {
        const context = { marker, initiative, program };
        markerById.set(marker.id, marker);
        visibleMarkerContexts.push(context);
        decisionFor(context);
      }
    }
  }

  const visibleMarkers = visibleMarkerContexts.map((context) => context.marker);
  const visibleMarkerDecisionContexts = visibleMarkerContexts.map((context) => ({
    context,
    decision: markerDecisionById.get(context.marker.id) ?? decisionFor(context),
  }));

  return {
    programs,
    rowsByProgramId,
    rowById,
    markerById,
    markerContextById,
    markerDecisionById,
    clusterSummaryById,
    clusterProofPointsById,
    visibleMarkers,
    visibleMarkerContexts,
    visibleMarkerDecisionContexts,
    executiveDecisionStrip: buildExecutiveDecisionStripFromDecisions(
      visibleMarkerDecisionContexts,
      options.activeSavedView,
      options.today,
      options.reviewBaselineDate,
    ),
    operationsPressureSummary: buildOperationsPressureSummaryFromDecisions(
      visibleMarkerDecisionContexts,
    ),
    kpiMetricGapSummary: kpiMetricGapSummary(visibleMarkerContexts),
  };
}

export function timelineMarkerKpiPathLabel(marker: TimelineMarker) {
  const metricName = marker.kpis[0]?.kpiName?.trim();
  return metricName ? `KPI / Metric: ${metricName}` : 'KPI / Metric link needed';
}

export function timelineMarkerHierarchyPath(
  marker: TimelineMarker,
  context: {
    initiative?: Pick<Initiative, 'shortTitle' | 'title'>;
    program?: Pick<Program, 'name'>;
  } = {},
) {
  const programName = context.program?.name?.trim() || 'Program link needed';
  const initiativeName =
    context.initiative?.shortTitle?.trim() ||
    context.initiative?.title?.trim() ||
    'Initiative link needed';
  const valueItemTitle = marker.title?.trim() || 'Value Item title needed';
  return [
    'Portfolio',
    `Program: ${programName}`,
    `Initiative: ${initiativeName}`,
    `Value Item: ${valueItemTitle}`,
    timelineMarkerKpiPathLabel(marker),
  ].join(' > ');
}

export function timelineMarkerSummaryCue(
  marker: TimelineMarker,
  context: {
    initiative?: Pick<Initiative, 'shortTitle' | 'title'>;
    program?: Pick<Program, 'name'>;
  } = {},
) {
  const programName = context.program?.name?.trim() || 'Program link needed';
  const initiativeName =
    context.initiative?.shortTitle?.trim() ||
    context.initiative?.title?.trim() ||
    'Initiative link needed';
  return `${timelineMarkerKpiPathLabel(marker)} | Program / Initiative: ${programName} / ${initiativeName}`;
}

function visibleMarkersFor(
  initiative: TimelineResponse['programs'][number]['initiatives'][number],
  options: Pick<TimelineRenderModelOptions, 'startDate' | 'endDate'>,
) {
  return initiative.valueMarkers.filter(
    (marker) => marker.startDate >= options.startDate && marker.startDate <= options.endDate,
  );
}

function orderTimelineRowsForExecutiveRead(rows: TimelineRenderRow[], today: string) {
  return [...rows].sort(
    (a, b) =>
      rowExecutivePriority(b, today) - rowExecutivePriority(a, today) ||
      a.initiative.startDate.localeCompare(b.initiative.startDate) ||
      a.initiative.title.localeCompare(b.initiative.title),
  );
}

function rowExecutivePriority(row: TimelineRenderRow, today: string) {
  if (!row.visibleMarkers.length) {
    return -row.depth;
  }
  const maxImpact = Math.max(...row.visibleMarkers.map((marker) => marker.impactScore));
  const timingWeight = row.visibleMarkers.some((marker) => marker.timing === 'recent')
    ? 260
    : row.visibleMarkers.some((marker) => marker.timing === 'upcoming')
      ? 180
      : 0;
  const nearestValueWeight = Math.max(
    ...row.visibleMarkers.map((marker) => dateUrgencyScore(marker.startDate, today)),
  );
  return (
    1000 +
    Math.min(row.visibleMarkers.length, 4) * 70 +
    maxImpact * 24 +
    timingWeight +
    nearestValueWeight +
    actionPriority(row.decisionCue.action) * 30 -
    row.depth * 8
  );
}

function initiativeDecisionCue(
  visibleMarkers: TimelineMarker[],
  decisionsById: Map<string, TimelineMarkerDecision>,
) {
  const decisions = visibleMarkers
    .map((marker) => decisionsById.get(marker.id))
    .filter((decision): decision is TimelineMarkerDecision => Boolean(decision))
    .sort((a, b) => actionPriority(b.action) - actionPriority(a.action));
  return decisions[0] ?? DEFAULT_DECISION_CUE;
}

function actionPriority(action: string) {
  if (action === 'Escalate' || action === 'Unblock') {
    return 4;
  }
  if (action === 'Refresh evidence' || action === 'Validate') {
    return 3;
  }
  if (action === 'Fund' || action === 'De-scope') {
    return 2;
  }
  return 1;
}

function topCategoriesFor(visibleMarkers: TimelineMarker[]) {
  const counts = new Map<string, number>();
  for (const marker of visibleMarkers) {
    counts.set(marker.valueCategoryName, (counts.get(marker.valueCategoryName) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category)
    .slice(0, 3);
}

function programLaneSummary(
  rows: readonly TimelineRenderRow[],
  today: string,
): TimelineProgramLaneSummary {
  const visibleMarkers = rows.flatMap((row) => row.visibleMarkers);
  const readyItemIds = new Set<string>();
  const needsEvidenceItemIds = new Set<string>();
  for (const marker of visibleMarkers) {
    const claims = marker.contributionClaims ?? [];
    const hasEvidence =
      Boolean(marker.evidenceSummary?.trim()) ||
      claims.some((claim) => claim.evidenceSignals?.length);
    if (
      claims.some((claim) => getBriefingReadiness(claim) === 'ready') ||
      claims.some(
        (claim) =>
          claim.realizationStatus === 'validated' || claim.realizationStatus === 'realized',
      )
    ) {
      readyItemIds.add(marker.id);
    }
    if (
      !claims.length ||
      !hasEvidence ||
      claims.some((claim) => getBriefingReadiness(claim) === 'needs_evidence')
    ) {
      needsEvidenceItemIds.add(marker.id);
    }
  }
  return {
    initiativeCount: rows.length,
    valueItemCount: visibleMarkers.length,
    readyToBrief: readyItemIds.size,
    needsEvidence: needsEvidenceItemIds.size,
    nextValueDate: nextValueDate(visibleMarkers, today),
  };
}

function kpiMetricGapSummary(
  contexts: readonly TimelineMarkerContext[],
): TimelineKpiMetricGapSummary {
  const gaps = contexts.filter(({ marker }) => !hasKpiMetricLink(marker));
  const sortedGaps = [...gaps].sort(compareGapPriority);
  const briefingReadinessQueryParams = briefingReadinessQueryParamsFor(sortedGaps);
  const count = gaps.length;
  if (!count) {
    return {
      count: 0,
      label: 'All visible value moments have KPI / Metric links',
      detail: 'Source-owned measures are linked for this visible timeline scope.',
      examples: [],
      briefingReadinessQueryParams,
    };
  }

  const examples = sortedGaps
    .slice(0, 3)
    .map(({ marker, initiative, program }) => {
      const initiativeName =
        initiative?.shortTitle?.trim() || initiative?.title?.trim() || 'Initiative link needed';
      const programName = program?.name?.trim() || 'Program link needed';
      return `${marker.title} | ${programName} / ${initiativeName}`;
    });
  const momentLabel = count === 1 ? 'value moment needs' : 'value moments need';
  return {
    count,
    label: `${count} visible ${momentLabel} KPI / Metric link`,
    detail:
      'Add source-owned measures before briefing so the roadmap story does not rely on value score alone.',
    examples,
    briefingReadinessQueryParams,
  };
}

function briefingReadinessQueryParamsFor(contexts: readonly TimelineMarkerContext[]) {
  return {
    focusSource: 'timeline' as const,
    issue: 'value-item-kpi' as const,
    programIds: joinedIds(contexts.map(({ program }) => program?.id)),
    initiativeIds: joinedIds(contexts.map(({ initiative }) => initiative?.id)),
    valueItemIds: joinedIds(contexts.map(({ marker }) => marker.id)),
  };
}

function joinedIds(ids: Array<string | null | undefined>) {
  const uniqueIds = ids.filter((id): id is string => Boolean(id?.trim()));
  const joined = [...new Set(uniqueIds)].join(',');
  return joined || undefined;
}

function compareGapPriority(a: TimelineMarkerContext, b: TimelineMarkerContext) {
  return (
    b.marker.impactScore - a.marker.impactScore ||
    a.marker.startDate.localeCompare(b.marker.startDate) ||
    a.marker.title.localeCompare(b.marker.title)
  );
}

function hasKpiMetricLink(marker: TimelineMarker) {
  return (marker.kpis ?? []).some(
    (kpi) => Boolean(kpi.kpiName?.trim()) || Boolean(kpi.kpiKey?.trim()) || Boolean(kpi.id),
  );
}

function nextValueDate(markers: readonly TimelineMarker[], today: string) {
  return markers
    .map((marker) => marker.startDate)
    .filter((date) => date >= today)
    .sort()[0];
}

function clusterProofPointsFor(markers: TimelineMarker[]) {
  return [...markers]
    .sort((a, b) => b.impactScore - a.impactScore || a.startDate.localeCompare(b.startDate))
    .slice(0, 6);
}

function isHighNeedleMover(marker: TimelineMarker) {
  return marker.impactScore >= NEEDLE_MOVER_HIGH_THRESHOLD;
}

function timelineValueLabelPriority(
  marker: TimelineMarker,
  decision: TimelineMarkerDecision | undefined,
  options: Pick<TimelineRenderModelOptions, 'preset' | 'today'>,
) {
  const timing = marker.timing ?? 'outside';
  const timingScore =
    (options.preset === 'recent_wins' && timing === 'recent') ||
    (options.preset === 'upcoming' && timing === 'upcoming')
      ? 120
      : timing === 'recent' || timing === 'upcoming'
        ? 44
        : 0;
  const postureScore = decision
    ? toneScore(decision.evidencePosture.tone) +
      toneScore(decision.financePosture.tone) +
      (decision.valuePostures.some((posture) => posture.key === 'validated') ? 80 : 0) +
      (decision.valuePostures.some((posture) => posture.key === 'forecast_only') ? 100 : 0) +
      (decision.qualityGravity ? 160 : 0) +
      LABEL_ACTION_WEIGHT[decision.action] * 120
    : 0;
  return (
    marker.impactScore * 90 +
    timingScore +
    postureScore +
    dateUrgencyScore(marker.startDate, options.today) +
    (isHighNeedleMover(marker) ? 70 : 0) +
    Math.min(marker.kpis.length, 3) * 8
  );
}

function toneScore(tone: TimelineMarkerDecision['evidencePosture']['tone']) {
  const scores: Record<TimelineMarkerDecision['evidencePosture']['tone'], number> = {
    critical: 520,
    warning: 160,
    positive: 54,
    neutral: 12,
  };
  return scores[tone];
}

function dateUrgencyScore(date: string, today: string) {
  const markerDate = Date.parse(`${date}T00:00:00Z`);
  const todayDate = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(markerDate) || Number.isNaN(todayDate)) {
    return 0;
  }
  const days = Math.abs(markerDate - todayDate) / (24 * 60 * 60 * 1000);
  if (days <= 30) {
    return 70;
  }
  if (days <= 90) {
    return 38;
  }
  return 0;
}

function pushMapValue<TKey, TValue>(map: Map<TKey, TValue[]>, key: TKey, value: TValue) {
  const values = map.get(key) ?? [];
  values.push(value);
  map.set(key, values);
}
