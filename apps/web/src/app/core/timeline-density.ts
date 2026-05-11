import {
  NEEDLE_MOVER_HIGH_THRESHOLD,
  type TimelineMarker,
  type TimelinePreset,
  type TimelineView,
  type ValueTiming,
} from '@value-trak/types';

export type TimelineDensityMode = 'low' | 'medium' | 'high';
export type TimelineClusterTiming = ValueTiming | 'mixed';
export type PresentationDensityHorizon = 'near-term' | 'annual' | 'strategic';

export type TimelineDensityMarkerNode = {
  kind: 'marker';
  id: string;
  marker: TimelineMarker;
  left: number;
  lane: number;
  priority: number;
  showLabel: boolean;
};

export type TimelineDensityClusterNode = {
  kind: 'cluster';
  id: string;
  markers: TimelineMarker[];
  representative: TimelineMarker;
  left: number;
  lane: number;
  priority: number;
  showLabel: boolean;
  clusterTiming: TimelineClusterTiming;
  highImpactCount: number;
  recentCount: number;
  upcomingCount: number;
  summaryLabel: string;
  metricLabel: string;
  businessThemeLabel: string;
  dateRangeLabel: string;
};

export type TimelineDensityNode = TimelineDensityMarkerNode | TimelineDensityClusterNode;

export type TimelineDensityLayout = {
  nodes: TimelineDensityNode[];
  density: TimelineDensityMode;
  lanes: number;
  hasClusters: boolean;
  hasSuppressedLabels: boolean;
  visibleEventCount: number;
  clusteredEventCount: number;
  visibleLabelCount: number;
  labelBudget: number;
};

export type TimelineDensityOptions = {
  startDate: string;
  endDate: string;
  view: TimelineView;
  preset: TimelinePreset;
  labelsEnabled: boolean;
  expanded?: boolean;
  presentation?: boolean;
  presentationHorizon?: PresentationDensityHorizon;
  presentationCardWidthPercent?: number;
  markerPriority?: (marker: TimelineMarker) => number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const WORKING_LABEL_CAP = 3;
const EXPANDED_LABEL_CAP = 4;
const PRESENTATION_LABEL_CAP = 2;

export function buildTimelineDensityLayout(
  markers: TimelineMarker[],
  options: TimelineDensityOptions,
): TimelineDensityLayout {
  const sorted = [...markers].sort(
    (a, b) => a.startDate.localeCompare(b.startDate) || b.impactScore - a.impactScore,
  );
  const density = resolveDensity(sorted, options);
  const grouped = shouldCluster(sorted, density, options)
    ? clusterMarkers(sorted, options)
    : sorted.map((marker) => [marker]);
  const nodes = grouped.map((group) => toNode(group, options));
  const markerNodes = nodes.filter(
    (node): node is TimelineDensityMarkerNode => node.kind === 'marker',
  );
  const labelBudget = resolveLabelBudget(markerNodes.length, density, options);
  const labeledIds = selectLabeledMarkerIds(markerNodes, labelBudget);
  const withLabels = nodes.map((node) =>
    node.kind === 'marker'
      ? { ...node, showLabel: options.labelsEnabled && labeledIds.has(node.id) }
      : node,
  );
  const positioned = assignCollisionLanes(withLabels, density, options);
  return {
    nodes: positioned,
    density,
    lanes: Math.max(1, ...positioned.map((node) => node.lane + 1)),
    hasClusters: positioned.some((node) => node.kind === 'cluster'),
    hasSuppressedLabels: options.labelsEnabled && markerNodes.length > labelBudget,
    visibleEventCount: markers.length,
    clusteredEventCount: positioned.reduce(
      (count, node) => count + (node.kind === 'cluster' ? node.markers.length : 0),
      0,
    ),
    visibleLabelCount: positioned.filter((node) => node.kind === 'marker' && node.showLabel).length,
    labelBudget,
  };
}

export function timelineNodeMarkers(node: TimelineDensityNode) {
  return node.kind === 'cluster' ? node.markers : [node.marker];
}

export function timelineNodeTitle(node: TimelineDensityNode) {
  if (node.kind === 'cluster') {
    return `${node.markers.length} value moments, ${node.summaryLabel}, near ${node.dateRangeLabel}`;
  }
  return node.marker.title;
}

export function timelineNodeTiming(node: TimelineDensityNode): TimelineClusterTiming {
  return node.kind === 'cluster' ? node.clusterTiming : (node.marker.timing ?? 'outside');
}

function resolveDensity(
  markers: TimelineMarker[],
  options: TimelineDensityOptions,
): TimelineDensityMode {
  if (options.presentation && options.presentationHorizon === 'strategic' && markers.length >= 2) {
    return 'high';
  }
  if (markers.length >= 4 && tightestGapPercent(markers, options) < 1.2) {
    return 'high';
  }
  if (options.presentation && markers.length >= 4) {
    return 'high';
  }
  if (markers.length <= 4) {
    return 'low';
  }
  const months = Math.max(1, visibleDays(options) / 30);
  const eventsPerMonth = markers.length / months;
  if (options.presentation && markers.length >= 6) {
    return 'high';
  }
  if (
    markers.length >= 14 ||
    eventsPerMonth >= 1.6 ||
    (options.view === 'two_year' && markers.length >= 9)
  ) {
    return 'high';
  }
  if (
    markers.length >= 7 ||
    eventsPerMonth >= 0.8 ||
    (options.view === 'two_year' && markers.length >= 6)
  ) {
    return 'medium';
  }
  return 'low';
}

function shouldCluster(
  markers: TimelineMarker[],
  density: TimelineDensityMode,
  options: TimelineDensityOptions,
) {
  if (options.expanded || markers.length < 2) {
    return false;
  }
  if (options.presentation && options.presentationHorizon === 'strategic') {
    return true;
  }
  return density === 'high';
}

function clusterMarkers(
  markers: TimelineMarker[],
  options: TimelineDensityOptions,
): TimelineMarker[][] {
  const bucketDays = clusterBucketDays(options);
  const groups: TimelineMarker[][] = [];
  let current: TimelineMarker[] = [];
  let anchorDay = 0;
  let lastGroupedDay = 0;
  for (const marker of markers) {
    const markerDay = dayNumber(marker.startDate);
    const nearCurrentCluster =
      current.length &&
      markerDay - lastGroupedDay <= bucketDays &&
      markerDay - anchorDay <= bucketDays * 2;
    if (!current.length || nearCurrentCluster) {
      if (!current.length) {
        anchorDay = markerDay;
      }
      current.push(marker);
      lastGroupedDay = markerDay;
    } else {
      groups.push(current);
      current = [marker];
      anchorDay = markerDay;
      lastGroupedDay = markerDay;
    }
  }
  if (current.length) {
    groups.push(current);
  }
  return groups;
}

function clusterBucketDays(options: TimelineDensityOptions) {
  const base: Record<TimelineView, number> = {
    quarter: 7,
    half_year: 14,
    year: 30,
    two_year: 45,
  };
  const presentationMultiplier: Record<PresentationDensityHorizon, number> = {
    'near-term': 0.85,
    annual: 1.2,
    strategic: 2.8,
  };
  const baseBucket = Math.round(
    base[options.view] *
      (options.presentation ? presentationMultiplier[options.presentationHorizon ?? 'annual'] : 1),
  );
  if (!options.presentationCardWidthPercent) {
    return baseBucket;
  }
  const cardWidthDays = Math.round(
    visibleDays(options) * (options.presentationCardWidthPercent / 100),
  );
  return Math.max(baseBucket, cardWidthDays);
}

function toNode(markers: TimelineMarker[], options: TimelineDensityOptions): TimelineDensityNode {
  if (markers.length === 1) {
    const marker = markers[0];
    return {
      kind: 'marker',
      id: marker.id,
      marker,
      left: dateLeft(marker.startDate, options),
      lane: 0,
      priority: resolveMarkerPriority(marker, options),
      showLabel: false,
    };
  }
  const representative = [...markers].sort(
    (a, b) => resolveMarkerPriority(b, options) - resolveMarkerPriority(a, options),
  )[0];
  const left =
    markers.reduce((total, marker) => total + dateLeft(marker.startDate, options), 0) /
    markers.length;
  const recentCount = markers.filter((marker) => marker.timing === 'recent').length;
  const upcomingCount = markers.filter((marker) => marker.timing === 'upcoming').length;
  const timingLabel = clusterTimingSummaryLabel(markers, recentCount, upcomingCount);
  const metricLabel = clusterMetricLabel(markers);
  const businessThemeLabel = compactText(representative.title, 44);
  return {
    kind: 'cluster',
    id: `cluster-${markers.map((marker) => marker.id).join('-')}`,
    markers,
    representative,
    left,
    lane: 0,
    priority: resolveMarkerPriority(representative, options) + markers.length,
    showLabel: false,
    clusterTiming: resolveClusterTiming(markers),
    highImpactCount: markers.filter((marker) => marker.impactScore >= NEEDLE_MOVER_HIGH_THRESHOLD)
      .length,
    recentCount,
    upcomingCount,
    summaryLabel: [timingLabel, metricLabel || businessThemeLabel].filter(Boolean).join(' | '),
    metricLabel,
    businessThemeLabel,
    dateRangeLabel: clusterDateRangeLabel(markers),
  };
}

function resolveClusterTiming(markers: TimelineMarker[]): TimelineClusterTiming {
  const recentCount = markers.filter((marker) => marker.timing === 'recent').length;
  const upcomingCount = markers.filter((marker) => marker.timing === 'upcoming').length;
  if (recentCount > upcomingCount && recentCount >= markers.length / 2) {
    return 'recent';
  }
  if (upcomingCount > recentCount && upcomingCount >= markers.length / 2) {
    return 'upcoming';
  }
  if (recentCount || upcomingCount) {
    return 'mixed';
  }
  return 'outside';
}

function resolveLabelBudget(
  markerCount: number,
  density: TimelineDensityMode,
  options: TimelineDensityOptions,
) {
  if (!options.labelsEnabled) {
    return 0;
  }
  if (options.presentation && options.presentationHorizon === 'strategic') {
    return Math.min(markerCount, 1);
  }
  if (options.presentation && options.presentationHorizon === 'near-term') {
    if (density === 'low') {
      return Math.min(markerCount, PRESENTATION_LABEL_CAP);
    }
    if (density === 'medium') {
      return Math.min(markerCount, PRESENTATION_LABEL_CAP);
    }
    return Math.min(markerCount, 1);
  }
  if (density === 'low') {
    return options.presentation
      ? Math.min(markerCount, PRESENTATION_LABEL_CAP)
      : Math.min(markerCount, WORKING_LABEL_CAP);
  }
  if (density === 'medium') {
    if (options.presentation) {
      return Math.min(markerCount, PRESENTATION_LABEL_CAP);
    }
    return Math.min(markerCount, options.expanded ? EXPANDED_LABEL_CAP : WORKING_LABEL_CAP);
  }
  return Math.min(markerCount, options.expanded && !options.presentation ? WORKING_LABEL_CAP : 1);
}

function selectLabeledMarkerIds(markerNodes: TimelineDensityMarkerNode[], labelBudget: number) {
  if (labelBudget <= 0) {
    return new Set<string>();
  }
  const selected: TimelineDensityMarkerNode[] = [];
  const selectedIds = new Set<string>();
  const sortedByPriority = [...markerNodes].sort(
    (a, b) => b.priority - a.priority || a.left - b.left || a.id.localeCompare(b.id),
  );
  const add = (node?: TimelineDensityMarkerNode) => {
    if (!node || selectedIds.has(node.id) || selected.length >= labelBudget) {
      return;
    }
    selected.push(node);
    selectedIds.add(node.id);
  };
  if (labelBudget >= 2) {
    add(sortedByPriority.find((node) => node.marker.timing === 'recent'));
    add(sortedByPriority.find((node) => node.marker.timing === 'upcoming'));
  }
  for (const node of sortedByPriority) {
    add(node);
  }
  return selectedIds;
}

function assignCollisionLanes(
  nodes: TimelineDensityNode[],
  density: TimelineDensityMode,
  options: TimelineDensityOptions,
): TimelineDensityNode[] {
  const sorted = [...nodes].sort((a, b) => a.left - b.left || b.priority - a.priority);
  const maxLanes = options.expanded ? 7 : options.presentation ? 2 : density === 'high' ? 6 : 4;
  const laneEnds = Array.from({ length: maxLanes }, () => -Infinity);
  const positioned: TimelineDensityNode[] = [];
  for (const node of sorted) {
    const width = nodeVisualWidth(node, density, options);
    const left = clampNodeLeft(node.left, width);
    let lane = laneEnds.findIndex((end) => left - width / 2 > end + 1);
    if (lane < 0) {
      lane = laneEnds.indexOf(Math.min(...laneEnds));
    }
    laneEnds[lane] = left + width / 2;
    positioned.push({ ...node, left, lane });
  }
  return positioned.sort((a, b) => b.priority - a.priority || a.left - b.left);
}

function nodeVisualWidth(
  node: TimelineDensityNode,
  density: TimelineDensityMode,
  options: TimelineDensityOptions,
) {
  if (options.presentationCardWidthPercent) {
    if (node.kind === 'cluster') {
      return Math.max(7.5, options.presentationCardWidthPercent * 0.55);
    }
    return options.presentationCardWidthPercent;
  }
  if (node.kind === 'cluster') {
    return density === 'high' ? 15.5 : 13.5;
  }
  if (node.showLabel) {
    const labelWidth: Record<TimelineView, number> = {
      quarter: 44,
      half_year: 34,
      year: 32,
      two_year: 25,
    };
    return density === 'low'
      ? Math.max(20, labelWidth[options.view] - 6)
      : labelWidth[options.view];
  }
  const compactWidth: Record<TimelineView, number> = {
    quarter: 28,
    half_year: 26,
    year: 25,
    two_year: 21,
  };
  return node.marker.impactScore >= NEEDLE_MOVER_HIGH_THRESHOLD
    ? compactWidth[options.view] + 2
    : compactWidth[options.view];
}

function clampNodeLeft(left: number, width: number) {
  const margin = 1.2;
  const half = Math.min(48, width / 2);
  return Math.max(half + margin, Math.min(100 - half - margin, left));
}

function clusterTimingSummaryLabel(
  markers: TimelineMarker[],
  recentCount: number,
  upcomingCount: number,
) {
  const outsideCount = markers.length - recentCount - upcomingCount;
  if (recentCount && upcomingCount) {
    return `${recentCount} recent / ${upcomingCount} upcoming`;
  }
  if (recentCount) {
    return `${recentCount} recent value ${recentCount === 1 ? 'moment' : 'moments'}`;
  }
  if (upcomingCount) {
    return `${upcomingCount} upcoming value ${upcomingCount === 1 ? 'moment' : 'moments'}`;
  }
  if (outsideCount) {
    return `${markers.length} value ${markers.length === 1 ? 'moment' : 'moments'}`;
  }
  return 'Value moments';
}

function clusterMetricLabel(markers: TimelineMarker[]) {
  const counts = new Map<string, number>();
  for (const marker of markers) {
    const metric = marker.kpis[0]?.kpiName?.trim();
    if (metric) {
      counts.set(metric, (counts.get(metric) ?? 0) + 1);
    }
  }
  const topMetric = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0]?.[0];
  if (topMetric) {
    return `KPI / Metric: ${compactText(topMetric, 34)}`;
  }
  const topCategory = markers
    .map((marker) => marker.valueCategoryName?.trim())
    .filter(Boolean)
    .sort()[0];
  return topCategory ? compactText(topCategory, 38) : '';
}

function clusterDateRangeLabel(markers: TimelineMarker[]) {
  const sortedDates = markers.map((marker) => marker.startDate).sort();
  const first = sortedDates[0];
  const last = sortedDates[sortedDates.length - 1];
  if (!first || first === last) {
    return first ?? '';
  }
  return `${first} to ${last}`;
}

function compactText(value: string, maxLength: number) {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}...`;
}

function resolveMarkerPriority(marker: TimelineMarker, options: TimelineDensityOptions) {
  return options.markerPriority?.(marker) ?? markerPriority(marker, options.preset);
}

function markerPriority(marker: TimelineMarker, preset: TimelinePreset) {
  const timing = marker.timing ?? 'outside';
  const timingScore =
    (preset === 'recent_wins' && timing === 'recent') ||
    (preset === 'upcoming' && timing === 'upcoming')
      ? 80
      : timing === 'recent' || timing === 'upcoming'
        ? 32
        : 0;
  return marker.impactScore * 100 + timingScore + Math.min(marker.kpis.length, 3) * 6;
}

function dateLeft(date: string, options: Pick<TimelineDensityOptions, 'startDate' | 'endDate'>) {
  const start = Date.parse(`${options.startDate}T00:00:00Z`);
  const end = Date.parse(`${options.endDate}T00:00:00Z`);
  const current = Date.parse(`${date}T00:00:00Z`);
  return Math.max(0, Math.min(100, ((current - start) / Math.max(end - start, 1)) * 100));
}

function visibleDays(options: Pick<TimelineDensityOptions, 'startDate' | 'endDate'>) {
  return Math.max(
    1,
    (Date.parse(`${options.endDate}T00:00:00Z`) - Date.parse(`${options.startDate}T00:00:00Z`)) /
      DAY_MS,
  );
}

function dayNumber(date: string) {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

function tightestGapPercent(markers: TimelineMarker[], options: TimelineDensityOptions) {
  const lefts = markers.map((marker) => dateLeft(marker.startDate, options)).sort((a, b) => a - b);
  let gap = Infinity;
  for (let index = 1; index < lefts.length; index += 1) {
    gap = Math.min(gap, lefts[index] - lefts[index - 1]);
  }
  return gap;
}
