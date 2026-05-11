import {
  getBriefingReadiness,
  type EvidenceSignal,
  type TimelineInitiative,
  type TimelineMarker,
} from '@value-trak/types';

export type ProgramTrendFocusIds = {
  valueItemIds: ReadonlySet<string>;
  initiativeIds: ReadonlySet<string>;
  evidenceSignalIds: ReadonlySet<string>;
};

export type TrendFocusProofRow = {
  valueItemId: string;
  title: string;
  initiativeTitle: string;
  dateLabel: string;
  evidenceLabel: string;
  evidenceSummary: string;
  evidenceSignalIds: string[];
  readinessLabel: string;
  evidencePostureLabel: string;
};

export type TrendFocusContext = {
  hasMatchedProof: boolean;
  heading: string;
  narrative: string;
  valueItemCount: number;
  valueItemCue: string;
  evidenceCount: number;
  evidenceCue: string;
  readinessLabel: string;
  evidencePostureLabel: string;
  primaryValueItemId: string | null;
};

export function parseProgramDetailIdSet(value: string | null) {
  return new Set(
    (value ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean),
  );
}

export function isProgramTrendFocusedMarker(
  marker: TimelineMarker,
  initiative: TimelineInitiative,
  focus: ProgramTrendFocusIds,
  markerEvidenceSignals: EvidenceSignal[],
) {
  if (!focus.valueItemIds.size && !focus.initiativeIds.size && !focus.evidenceSignalIds.size) {
    return false;
  }
  if (focus.valueItemIds.has(marker.id)) {
    return true;
  }
  if (markerEvidenceSignals.some((signal) => focus.evidenceSignalIds.has(signal.id))) {
    return true;
  }
  if (focus.valueItemIds.size || focus.evidenceSignalIds.size) {
    return false;
  }
  return focus.initiativeIds.has(initiative.id);
}

export function trendFocusHeading(rows: readonly TrendFocusProofRow[]) {
  if (rows.length === 1) {
    return rows[0].title;
  }
  if (rows.length > 1) {
    return `${rows.length} value proof points linked to the trend movement`;
  }
  return 'Trend marker source context';
}

export function trendFocusNarrative(rows: readonly TrendFocusProofRow[]) {
  if (!rows.length) {
    return 'The trend source could not be matched to current value proof.';
  }
  const initiativeNames = [...new Set(rows.map((row) => row.initiativeTitle))].join(' / ');
  return `You arrived from Metric Trends. Review the highlighted proof point and source trail behind the observed movement in ${initiativeNames}.`;
}

export function buildTrendFocusContext(rows: readonly TrendFocusProofRow[]): TrendFocusContext {
  const evidenceIds = new Set(rows.flatMap((row) => row.evidenceSignalIds));
  if (!rows.length) {
    return {
      hasMatchedProof: false,
      heading: 'Trend marker source context',
      narrative:
        'The trend source could not be matched to current proof records. Return to Metric Trends or review whether the source records changed.',
      valueItemCount: 0,
      valueItemCue: 'No current incremental value items match this source link.',
      evidenceCount: 0,
      evidenceCue: 'No proof signals match the supplied source IDs.',
      readinessLabel: 'Not matched',
      evidencePostureLabel: 'No proof shown',
      primaryValueItemId: null,
    };
  }
  return {
    hasMatchedProof: true,
    heading: trendFocusHeading(rows),
    narrative: trendFocusNarrative(rows),
    valueItemCount: rows.length,
    valueItemCue:
      rows.length === 1
        ? 'One proof point supports the selected benefit movement.'
        : 'These proof points contributed to the selected benefit movement.',
    evidenceCount: evidenceIds.size,
    evidenceCue: evidenceIds.size
      ? 'Source-labeled evidence is linked to the highlighted proof.'
      : 'Evidence summary is present, but no linked signal ID was supplied.',
    readinessLabel: trendFocusContextReadinessLabel(rows),
    evidencePostureLabel: trendFocusContextEvidencePostureLabel(rows),
    primaryValueItemId: rows[0]?.valueItemId ?? null,
  };
}

export function deriveTrendFocusEvidenceLabel(
  matchingSignals: readonly EvidenceSignal[],
  fallbackEvidenceLabel: string,
) {
  if (matchingSignals.length) {
    const sourceLabels = matchingSignals
      .map((signal) => signal.sourceLabel)
      .filter((source): source is string => Boolean(source));
    if (sourceLabels.length) {
      return `Evidence source: ${sourceLabels.slice(0, 2).join(' / ')}`;
    }
    return `${matchingSignals.length} linked proof record${matchingSignals.length === 1 ? '' : 's'}`;
  }
  return fallbackEvidenceLabel;
}

export function deriveTrendFocusEvidenceSummary(
  marker: TimelineMarker,
  matchingSignals: readonly EvidenceSignal[],
  markerSignals: readonly EvidenceSignal[],
) {
  const signal = matchingSignals[0] ?? markerSignals[0];
  if (signal?.displayValue) {
    return `${signal.displayValue}: ${signal.signalSummary}`;
  }
  if (signal?.signalSummary) {
    return signal.signalSummary;
  }
  return marker.evidenceSummary || marker.outcomeStatement;
}

export function deriveTrendFocusReadinessLabel(marker: TimelineMarker) {
  const claims = marker.contributionClaims ?? [];
  if (!claims.length) {
    return marker.evidenceSummary ? 'Evidence captured' : 'Review posture not available';
  }
  if (claims.some((claim) => getBriefingReadiness(claim) === 'ready')) {
    return 'Delivered';
  }
  if (claims.some((claim) => getBriefingReadiness(claim) === 'needs_validation')) {
    return 'Watch';
  }
  if (claims.some((claim) => getBriefingReadiness(claim) === 'needs_evidence')) {
    return 'Missing value link';
  }
  if (claims.some((claim) => claim.realizationStatus === 'at_risk')) {
    return 'Needs decision';
  }
  const readiness = getBriefingReadiness(claims[0]);
  if (readiness === 'needs_revision' || readiness === 'not_ready') return 'Needs decision';
  return 'Watch';
}

export function deriveTrendFocusEvidencePostureLabel(
  marker: TimelineMarker,
  linkedSignals: readonly EvidenceSignal[],
) {
  if (!linkedSignals.length) {
    return marker.evidenceSummary ? 'On track' : 'Missing value link';
  }
  const strong = linkedSignals.filter(
    (signal) => signal.evidenceStrength === 'strong' || signal.confidence === 'high',
  ).length;
  const sourceLabels = linkedSignals
    .map((signal) => signal.sourceLabel)
    .filter((source): source is string => Boolean(source));
  if (strong) {
    return sourceLabels.length ? 'Strong source-backed evidence' : 'Strong evidence';
  }
  return sourceLabels.length ? 'Source-backed evidence' : 'Evidence linked';
}

export function trendFocusContextReadinessLabel(rows: readonly TrendFocusProofRow[]) {
  const labels = rows.map((row) => row.readinessLabel);
  if (labels.some((label) => label === 'Delivered')) {
    return 'Delivered';
  }
  if (labels.some((label) => label === 'Watch')) {
    return 'Watch';
  }
  if (labels.some((label) => label === 'Missing value link')) {
    return 'Missing value link';
  }
  if (labels.some((label) => label === 'Needs decision')) {
    return 'Needs decision';
  }
  return labels[0] ?? 'Review posture available';
}

export function trendFocusContextEvidencePostureLabel(rows: readonly TrendFocusProofRow[]) {
  const labels = rows.map((row) => row.evidencePostureLabel);
  if (labels.some((label) => label.includes('Strong'))) {
    return 'Strong source-backed evidence';
  }
  if (labels.some((label) => label.includes('Source-backed'))) {
    return 'Source-backed evidence';
  }
  if (labels.some((label) => label.includes('summary'))) {
    return 'Evidence summary only';
  }
  return labels[0] ?? 'Evidence linked';
}
