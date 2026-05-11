import {
  briefingReadinessLabel,
  formatEvidenceSignalDisplay,
  generateExecutiveTalkingPoint,
  getBriefingReadiness,
  getReviewState,
  outcomeMetricById,
  recommendedNextAction,
  reviewStateLabel,
  type BriefingReadiness,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Initiative,
  type ValueItemContributionClaim,
} from '@value-trak/types';
import { hasExecutiveEvidence } from './executive-value-rollups';

export type ExecutiveBriefingQueueState =
  | 'readyToBrief'
  | 'forecastOnly'
  | 'needsEvidence'
  | 'needsValidation'
  | 'sponsorAttention'
  | 'doNotClaimYet'
  | 'atRiskBlocked';

export type ExecutiveBriefingQueueStateCard = {
  state: ExecutiveBriefingQueueState;
  label: string;
  count: number;
  description: string;
  tone: 'ready' | 'forecast' | 'evidence' | 'validation' | 'attention' | 'risk' | 'quiet';
};

export type ExecutiveBriefingQueueItem = {
  id: string;
  initiativeId: string;
  title: string;
  programName: string;
  businessAreaName: string;
  primaryState: ExecutiveBriefingQueueState;
  stateLabel: string;
  states: ExecutiveBriefingQueueState[];
  priority: number;
  operationalConsequence: string;
  proofCue: string;
  claimLanguage: string;
  nextProofStep: string;
  recommendedExecutiveAction: string;
  reasons: string[];
  valueItemIds: string[];
  evidenceSignalIds: string[];
};

export type ExecutiveBriefingQueue = {
  items: ExecutiveBriefingQueueItem[];
  stateCards: ExecutiveBriefingQueueStateCard[];
};

export type ExecutiveBriefingQueueSource = {
  initiative: Pick<
    Initiative,
    'id' | 'title' | 'status' | 'sponsorName' | 'averageImpactScore'
  >;
  programName?: string;
  businessAreaName?: string;
  readinessState: string;
  readinessLabel: string;
  readinessSummary: string;
  valueItems: readonly IncrementalValueItem[];
  valueCoverageState?: string;
  valueCoverageLabel?: string;
  evidenceNeeded?: boolean;
  sponsorAttentionNeeded?: boolean;
  sponsorAttentionLabel?: string;
  attentionReasons?: readonly string[];
  businessConsequence?: string;
  supportedOutcomeLabel?: string;
  businessOutcomeSummary?: string;
  nextProofStep?: string;
  quarterlyReviewCue?: string;
  reviewOwnerLabel?: string;
};

type ContributionEntry = {
  item: IncrementalValueItem;
  claim: ValueItemContributionClaim;
  readiness: BriefingReadiness;
};

type StateDefinition = Omit<ExecutiveBriefingQueueStateCard, 'count'>;

const STATE_DEFINITIONS: StateDefinition[] = [
  {
    state: 'readyToBrief',
    label: 'Delivered',
    description: 'Evidence-backed stories for leadership readout',
    tone: 'ready',
  },
  {
    state: 'forecastOnly',
    label: 'Upcoming',
    description: 'Expected value with validation path visible',
    tone: 'forecast',
  },
  {
    state: 'needsEvidence',
    label: 'Missing value link',
    description: 'Proof needed before leadership use',
    tone: 'evidence',
  },
  {
    state: 'needsValidation',
    label: 'Watch',
    description: 'Attribution, review, or source strength is not ready',
    tone: 'validation',
  },
  {
    state: 'sponsorAttention',
    label: 'Needs decision',
    description: 'Sponsor decision or proof path needs review',
    tone: 'attention',
  },
  {
    state: 'doNotClaimYet',
    label: 'Missing value link',
    description: 'No briefable value story is established',
    tone: 'quiet',
  },
  {
    state: 'atRiskBlocked',
    label: 'Needs decision',
    description: 'Blocked, cancelled, or recovery path unclear',
    tone: 'risk',
  },
];

const PRIMARY_PRIORITY: Record<ExecutiveBriefingQueueState, number> = {
  atRiskBlocked: 0,
  needsEvidence: 1,
  needsValidation: 2,
  sponsorAttention: 3,
  forecastOnly: 4,
  readyToBrief: 5,
  doNotClaimYet: 6,
};

const FORECAST_STATUSES = new Set([
  'hypothesized',
  'planned',
  'forecasted',
  'in_progress',
]);

const REALIZED_STATUSES = new Set(['partially_realized', 'realized', 'validated']);

export function buildExecutiveBriefingQueue(
  sources: readonly ExecutiveBriefingQueueSource[],
): ExecutiveBriefingQueue {
  const items = sources.map((source) => briefingQueueItemFor(source)).sort(compareQueueItems);
  return {
    items,
    stateCards: STATE_DEFINITIONS.map((definition) => ({
      ...definition,
      count: items.filter((item) => item.states.includes(definition.state)).length,
    })),
  };
}

export function executiveBriefingQueueStateLabel(state: ExecutiveBriefingQueueState) {
  return STATE_DEFINITIONS.find((definition) => definition.state === state)?.label ?? state;
}

function briefingQueueItemFor(source: ExecutiveBriefingQueueSource): ExecutiveBriefingQueueItem {
  const entries = contributionEntries(source.valueItems);
  const primaryEntry = primaryContributionEntry(entries);
  const states = briefingStatesFor(source, entries);
  const primaryState = states[0] ?? 'doNotClaimYet';
  const reasons = queueReasonsFor(source, primaryEntry, states);
  const evidenceSignals = entries.flatMap((entry) => entry.claim.evidenceSignals ?? []);
  return {
    id: `briefing-${source.initiative.id}`,
    initiativeId: source.initiative.id,
    title: source.initiative.title,
    programName: source.programName || 'No program',
    businessAreaName: source.businessAreaName || 'Unassigned business area',
    primaryState,
    stateLabel: executiveBriefingQueueStateLabel(primaryState),
    states,
    priority: PRIMARY_PRIORITY[primaryState],
    operationalConsequence:
      source.businessConsequence ||
      source.businessOutcomeSummary ||
      'Operational consequence needs value-story framing.',
    proofCue: proofCueFor(source, primaryEntry, evidenceSignals),
    claimLanguage: claimLanguageFor(source, primaryEntry, primaryState),
    nextProofStep: nextProofStepFor(source, primaryEntry, primaryState),
    recommendedExecutiveAction: recommendedExecutiveActionFor(primaryState),
    reasons,
    valueItemIds: source.valueItems.map((item) => item.id),
    evidenceSignalIds: evidenceSignals.map((signal) => signal.id),
  };
}

function briefingStatesFor(
  source: ExecutiveBriefingQueueSource,
  entries: ContributionEntry[],
): ExecutiveBriefingQueueState[] {
  const states = new Set<ExecutiveBriefingQueueState>();
  const hasValueItems = source.valueItems.length > 0;
  const hasContributionClaims = entries.length > 0;
  const hasEvidence = source.valueItems.some((item) => hasExecutiveEvidence(item));
  const hasReadyClaim = entries.some((entry) => entry.readiness === 'ready');
  const hasForecastOnlyClaims =
    hasContributionClaims &&
    entries.every((entry) => FORECAST_STATUSES.has(entry.claim.realizationStatus)) &&
    entries.every((entry) => !REALIZED_STATUSES.has(entry.claim.realizationStatus));
  const hasWeakEvidence = entries.some((entry) =>
    (entry.claim.evidenceSignals ?? []).some(
      (signal) =>
        signal.evidenceStrength === 'weak' ||
        signal.confidence === 'low' ||
        signal.freshness === 'stale',
    ),
  );
  const hasValidationGap = entries.some(
    (entry) =>
      ['needs_revision', 'not_ready'].includes(entry.readiness) ||
      (entry.readiness === 'needs_validation' &&
        !FORECAST_STATUSES.has(entry.claim.realizationStatus)),
  );
  const hasEvidenceGap = entries.some((entry) => entry.readiness === 'needs_evidence');
  const attentionReasons = source.attentionReasons ?? [];

  if (
    source.readinessState === 'atRisk' ||
    source.initiative.status === 'on_hold' ||
    source.initiative.status === 'cancelled' ||
    entries.some((entry) => entry.readiness === 'at_risk') ||
    attentionReasons.some((reason) => /blocked|at risk|recovery|cancelled|on hold/i.test(reason))
  ) {
    states.add('atRiskBlocked');
  }

  if (source.readinessState === 'noValueStory' || !hasValueItems || source.valueCoverageState === 'none') {
    states.add('doNotClaimYet');
  }

  if (!states.has('doNotClaimYet') && (source.evidenceNeeded || hasEvidenceGap || !hasEvidence)) {
    states.add('needsEvidence');
  }

  if (
    source.readinessState === 'needsValidation' ||
    hasValidationGap ||
    hasWeakEvidence ||
    source.valueCoverageState === 'low'
  ) {
    states.add('needsValidation');
  }

  if (source.sponsorAttentionNeeded || attentionReasons.length > 0) {
    states.add('sponsorAttention');
  }

  if (source.readinessState === 'forecast' || hasForecastOnlyClaims) {
    states.add('forecastOnly');
  }

  if (source.readinessState === 'readyToBrief' || hasReadyClaim) {
    states.add('readyToBrief');
  }

  if (!states.size) {
    states.add('needsValidation');
  }

  return [...states].sort((a, b) => PRIMARY_PRIORITY[a] - PRIMARY_PRIORITY[b]);
}

function contributionEntries(valueItems: readonly IncrementalValueItem[]): ContributionEntry[] {
  return valueItems.flatMap((item) =>
    (item.contributionClaims ?? []).map((claim) => ({
      item,
      claim,
      readiness: getBriefingReadiness(claim),
    })),
  );
}

function primaryContributionEntry(entries: ContributionEntry[]) {
  return [...entries].sort((a, b) => {
    const readinessDelta = briefingReadinessRank(a.readiness) - briefingReadinessRank(b.readiness);
    if (readinessDelta) {
      return readinessDelta;
    }
    return b.item.impactScore - a.item.impactScore || a.item.title.localeCompare(b.item.title);
  })[0];
}

function briefingReadinessRank(readiness: BriefingReadiness) {
  const rank: Record<BriefingReadiness, number> = {
    at_risk: 0,
    needs_evidence: 1,
    needs_validation: 2,
    needs_revision: 3,
    not_ready: 4,
    ready: 5,
  };
  return rank[readiness];
}

function proofCueFor(
  source: ExecutiveBriefingQueueSource,
  primaryEntry: ContributionEntry | undefined,
  evidenceSignals: EvidenceSignal[],
) {
  const strongest = strongestEvidenceSignal(evidenceSignals);
  if (strongest) {
    return `${executiveStatusLabelForText(source.readinessLabel)}: ${formatEvidenceSignalDisplay(strongest).primary}`;
  }
  if (primaryEntry) {
    return `${executiveClaimReadinessLabel(primaryEntry.readiness)}: ${recommendedNextAction(primaryEntry.claim)}`;
  }
  return `${executiveStatusLabelForText(source.readinessLabel)}: ${
    source.valueCoverageLabel || source.readinessSummary
  }`;
}

function claimLanguageFor(
  source: ExecutiveBriefingQueueSource,
  primaryEntry: ContributionEntry | undefined,
  primaryState: ExecutiveBriefingQueueState,
) {
  if (primaryEntry) {
    const outcome = outcomeMetricById(primaryEntry.claim.outcomeMetricId);
    const talkingPoint = generateExecutiveTalkingPoint(
      primaryEntry.claim,
      primaryEntry.claim.evidenceSignals ?? [],
      outcome,
    );
    if (primaryState === 'forecastOnly') {
      return `Upcoming: ${primaryEntry.claim.claimSummary}`;
    }
    if (primaryState === 'readyToBrief') {
      return talkingPoint;
    }
    if (primaryState === 'atRiskBlocked') {
      return `Sponsor decision: ${primaryEntry.claim.claimSummary}`;
    }
    return `Proof needed: ${primaryEntry.claim.claimSummary}`;
  }
  if (primaryState === 'doNotClaimYet') {
    return 'Do not brief as delivered value until a dated proof point and contribution claim are captured.';
  }
  return source.businessOutcomeSummary || source.supportedOutcomeLabel || source.readinessSummary;
}

function nextProofStepFor(
  source: ExecutiveBriefingQueueSource,
  primaryEntry: ContributionEntry | undefined,
  primaryState: ExecutiveBriefingQueueState,
) {
  if (source.nextProofStep?.trim()) {
    return source.nextProofStep;
  }
  if (primaryEntry) {
    return recommendedNextAction(primaryEntry.claim);
  }
  if (primaryState === 'doNotClaimYet') {
    return 'Capture the first proof point and contribution claim before briefing.';
  }
  return 'Confirm the next evidence step with the review owner.';
}

function recommendedExecutiveActionFor(state: ExecutiveBriefingQueueState) {
  const actions: Record<ExecutiveBriefingQueueState, string> = {
    readyToBrief: 'Use delivered value in leadership readout; keep evidence current.',
    forecastOnly: 'Brief as Upcoming; keep the validation path visible.',
    needsEvidence: 'Ask for the next evidence step before briefing.',
    needsValidation: 'Confirm attribution, review cadence, or source strength before claiming.',
    sponsorAttention: 'Use as a leadership decision item; confirm the proof path.',
    doNotClaimYet: 'Keep as Missing value link until proof and claim language exist.',
    atRiskBlocked: 'Clarify unblock or recovery path before claiming value.',
  };
  return actions[state];
}

function queueReasonsFor(
  source: ExecutiveBriefingQueueSource,
  primaryEntry: ContributionEntry | undefined,
  states: ExecutiveBriefingQueueState[],
) {
  const reasons = new Set<string>();
  for (const state of states.slice(0, 3)) {
    reasons.add(executiveBriefingQueueStateLabel(state));
  }
  if (source.readinessSummary) {
    reasons.add(source.readinessSummary);
  }
  if (source.valueCoverageLabel) {
    reasons.add(source.valueCoverageLabel);
  }
  for (const reason of source.attentionReasons ?? []) {
    reasons.add(reason);
  }
  if (primaryEntry) {
    reasons.add(executiveClaimReadinessLabel(primaryEntry.readiness));
    reasons.add(reviewStateLabel(getReviewState(primaryEntry.claim)));
  }
  if (source.quarterlyReviewCue) {
    reasons.add(source.quarterlyReviewCue);
  }
  return [...reasons].slice(0, 6);
}

function executiveClaimReadinessLabel(readiness: BriefingReadiness) {
  switch (readiness) {
    case 'ready':
      return 'Delivered';
    case 'needs_evidence':
      return 'Missing value link';
    case 'at_risk':
      return 'Needs decision';
    case 'needs_validation':
    case 'needs_revision':
    case 'not_ready':
      return 'Watch';
  }
}

function executiveStatusLabelForText(label: string) {
  if (/ready|validated|actual|observed/i.test(label)) return 'Delivered';
  if (/forecast|upcoming/i.test(label)) return 'Upcoming';
  if (/evidence|proof|no value|missing/i.test(label)) return 'Missing value link';
  if (/risk|blocked|attention|sponsor|decision/i.test(label)) return 'Needs decision';
  if (/validation|validate|review|watch/i.test(label)) return 'Watch';
  if (/track|strong/i.test(label)) return 'On track';
  return label;
}

function strongestEvidenceSignal(signals: EvidenceSignal[]) {
  const strengthRank = { strong: 3, moderate: 2, weak: 1 };
  const confidenceRank = { high: 3, medium: 2, low: 1 };
  return [...signals].sort(
    (a, b) =>
      strengthRank[b.evidenceStrength] - strengthRank[a.evidenceStrength] ||
      confidenceRank[b.confidence] - confidenceRank[a.confidence] ||
      (b.timeWindow ?? '').localeCompare(a.timeWindow ?? '') ||
      a.signalName.localeCompare(b.signalName),
  )[0];
}

function compareQueueItems(a: ExecutiveBriefingQueueItem, b: ExecutiveBriefingQueueItem) {
  return (
    a.priority - b.priority ||
    b.valueItemIds.length - a.valueItemIds.length ||
    a.title.localeCompare(b.title)
  );
}
