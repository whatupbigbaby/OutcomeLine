import {
  getBriefingReadiness,
  leadingIndicatorById,
  outcomeMetricById,
  type BusinessArea,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type Program,
  type ValueCategory,
  type ValueSubType,
} from '@value-trak/types';
import { normalizeSearchText } from './search/local-search';

export type AircraftReleaseReadinessTopicKey =
  | 'shortageBlockers'
  | 'mrbAging'
  | 'engineeringHolds'
  | 'inspectionCloseout'
  | 'supplierCommitments'
  | 'aogReadiness'
  | 'materialReadiness'
  | 'productionBlockers'
  | 'qualityClosure'
  | 'releaseBlockers';

export type AircraftReleaseReadinessEvidenceState =
  | 'validated'
  | 'forecast'
  | 'needsValidation'
  | 'evidenceNeeded';

export type AircraftReleaseReadinessTopic = {
  key: AircraftReleaseReadinessTopicKey;
  label: string;
  reason: string;
  count: number;
};

export type AircraftReleaseValueItem = {
  id: string;
  title: string;
  reason: string;
  evidenceState: AircraftReleaseReadinessEvidenceState;
  evidenceLabel: string;
  nextProofStep: string;
  topicKeys: AircraftReleaseReadinessTopicKey[];
  topicLabels: string[];
  impactScore: number;
};

export type AircraftReleaseReadinessRollup = {
  isRelevant: boolean;
  primaryLabel: string;
  summary: string;
  evidenceState: AircraftReleaseReadinessEvidenceState;
  evidenceLabel: string;
  nextProofStep: string;
  topics: AircraftReleaseReadinessTopic[];
  relatedValueItems: AircraftReleaseValueItem[];
};

export type AircraftReleaseReadinessInput = {
  initiative: Initiative;
  valueItems: IncrementalValueItem[];
  program?: Program;
  area?: BusinessArea;
  categoryById?: ReadonlyMap<string, ValueCategory>;
  subTypeById?: ReadonlyMap<string, ValueSubType>;
  kpiById?: ReadonlyMap<string, Kpi>;
};

type TopicDefinition = {
  key: AircraftReleaseReadinessTopicKey;
  label: string;
  reason: string;
  terms: string[];
  outcomeIds?: string[];
  indicatorIds?: string[];
  sourceSystems?: EvidenceSignal['sourceSystem'][];
};

const TOPICS: TopicDefinition[] = [
  {
    key: 'shortageBlockers',
    label: 'Shortage blockers',
    reason: 'Reduces shortage blockers',
    terms: [
      'shortage',
      'missing part',
      'missing parts',
      'stockout',
      'constraint',
      'part constraint',
      'shortage warning',
      'service parts stockout',
    ],
    outcomeIds: ['outcome-supplier-commitment-performance'],
    indicatorIds: ['indicator-shortage-warning-days', 'indicator-stockout-days'],
    sourceSystems: ['ERP', 'Inventory/Spares System'],
  },
  {
    key: 'mrbAging',
    label: 'MRB aging',
    reason: 'Accelerates MRB disposition',
    terms: ['mrb', 'material review board', 'disposition', 'aged mrb', 'nonconformance aging'],
    outcomeIds: ['outcome-mrb-inventory-reduction'],
    indicatorIds: [
      'indicator-mrb-disposition-cycle-time',
      'indicator-aged-mrb-over-90',
      'indicator-aged-mrb-over-180',
    ],
    sourceSystems: ['MRB System', 'QMS'],
  },
  {
    key: 'engineeringHolds',
    label: 'Engineering holds',
    reason: 'Clears engineering release dependency',
    terms: [
      'engineering hold',
      'engineering response',
      'engineering release',
      'plm release',
      'routing clarification',
      'work instruction',
      'digital thread',
      'configuration release',
      'configuration control',
    ],
    outcomeIds: ['outcome-engineering-change-cycle-time'],
    indicatorIds: [
      'indicator-engineering-response-cycle-time',
      'indicator-shop-floor-engineering-sla',
      'indicator-work-instruction-revision-aging',
      'indicator-plm-to-mes-change-flow-time',
      'indicator-engineering-change-incorporation-lag',
    ],
    sourceSystems: ['PLM'],
  },
  {
    key: 'inspectionCloseout',
    label: 'Inspection closeout',
    reason: 'Improves inspection closeout',
    terms: [
      'inspection closeout',
      'inspection package',
      'inspection readiness',
      'closeout record',
      'record completeness',
      'finished to released',
      'finished to release',
    ],
    outcomeIds: ['outcome-completion-readiness'],
    indicatorIds: [
      'indicator-inspection-package-readiness',
      'indicator-closeout-record-completeness',
      'indicator-finished-to-released-cycle-time',
    ],
    sourceSystems: ['Quality Inspection', 'QMS', 'MES'],
  },
  {
    key: 'supplierCommitments',
    label: 'Supplier commitments',
    reason: 'Improves supplier commitment readiness',
    terms: [
      'supplier commitment',
      'supplier slip',
      'past due po',
      'past due purchase order',
      'asn',
      'vendor commitment',
      'supplier recovery',
    ],
    outcomeIds: ['outcome-supplier-commitment-performance'],
    indicatorIds: [
      'indicator-past-due-po-lines',
      'indicator-asn-accuracy',
      'indicator-supplier-slip-warning-days',
      'indicator-po-confirmation-cycle-time',
    ],
    sourceSystems: ['Supplier Portal', 'ERP'],
  },
  {
    key: 'aogReadiness',
    label: 'AOG readiness',
    reason: 'Improves AOG readiness',
    terms: [
      'aog',
      'aircraft on ground',
      'urgent service',
      'return to service',
      'return-to-service',
      'repair instruction',
      'technical disposition',
    ],
    outcomeIds: [
      'outcome-aog-downtime',
      'outcome-aircraft-availability',
      'outcome-service-turn-time',
    ],
    indicatorIds: [
      'indicator-aog-engineering-response-time',
      'indicator-aog-sla',
      'indicator-repair-instruction-availability',
      'indicator-technical-disposition-cycle-time',
      'indicator-first-time-fix-readiness',
    ],
    sourceSystems: ['AOG Support Desk', 'Maintenance Work Order System'],
  },
  {
    key: 'materialReadiness',
    label: 'Material readiness',
    reason: 'Improves material readiness before release',
    terms: [
      'material readiness',
      'material availability',
      'work release',
      'pre release material',
      'inventory accuracy',
      'kit readiness',
      'parts staged',
    ],
    outcomeIds: ['outcome-production-stability'],
    indicatorIds: [
      'indicator-material-availability-start',
      'indicator-inventory-accuracy',
      'indicator-shortage-warning-days',
    ],
    sourceSystems: ['MES', 'ERP', 'Inventory/Spares System'],
  },
  {
    key: 'productionBlockers',
    label: 'Production blockers',
    reason: 'Reduces production completion blockers',
    terms: [
      'completion blocker',
      'completion blockers',
      'blocked wip',
      'late stage blocker',
      'production completion',
      'final assembly',
      'release risk',
      'delivery readiness',
    ],
    outcomeIds: ['outcome-completion-readiness'],
    indicatorIds: [
      'indicator-blocked-wip-aging',
      'indicator-completion-blockers-closed',
      'indicator-late-stage-high-risk-blockers',
    ],
    sourceSystems: ['MES', 'Manual Review'],
  },
  {
    key: 'qualityClosure',
    label: 'Quality closure',
    reason: 'Supports quality closure before release',
    terms: [
      'quality closure',
      'quality hold',
      'nonconformance',
      'non conformance',
      'rework closure',
      'first pass yield',
      'fpy',
      'quality escape',
    ],
    outcomeIds: ['outcome-first-pass-yield', 'outcome-rework-scrap-reduction'],
    indicatorIds: [
      'indicator-repeat-process-error-count',
      'indicator-inspection-package-readiness',
    ],
    sourceSystems: ['QMS', 'Quality Inspection', 'MRB System'],
  },
  {
    key: 'releaseBlockers',
    label: 'Release blockers',
    reason: 'Reduces release blocker risk',
    terms: [
      'aircraft release',
      'release readiness',
      'release blocker',
      'release blockers',
      'ready to ship',
      'readiness to ship',
      'finished to released',
      'release to next step',
    ],
    outcomeIds: ['outcome-completion-readiness'],
    indicatorIds: [
      'indicator-finished-to-released-cycle-time',
      'indicator-late-stage-high-risk-blockers',
    ],
    sourceSystems: ['MES', 'QMS', 'Quality Inspection'],
  },
];

const EMPTY_ROLLUP: AircraftReleaseReadinessRollup = {
  isRelevant: false,
  primaryLabel: 'No aircraft release signal',
  summary: 'No aircraft release readiness signal is visible from current value proof.',
  evidenceState: 'evidenceNeeded',
  evidenceLabel: 'Evidence needed before release claim',
  nextProofStep: 'Attach release-readiness proof before using this as an aircraft release story.',
  topics: [],
  relatedValueItems: [],
};

export function deriveAircraftReleaseReadiness(
  input: AircraftReleaseReadinessInput,
): AircraftReleaseReadinessRollup {
  const initiativeScores = scoreCorpus(buildInitiativeCorpus(input));
  const relatedValueItems = input.valueItems
    .map((item) => {
      const scores = scoreCorpus(buildValueItemCorpus(item, input));
      return { item, scores, totalScore: totalScore(scores) };
    })
    .filter((match) => match.totalScore >= 2)
    .map((match) => releaseValueItemFor(match.item, match.scores))
    .sort(
      (a, b) =>
        stateOrder(a.evidenceState) - stateOrder(b.evidenceState) ||
        b.impactScore - a.impactScore ||
        a.title.localeCompare(b.title),
    );
  const aggregateScores = new Map<AircraftReleaseReadinessTopicKey, number>(initiativeScores);
  for (const related of relatedValueItems) {
    for (const key of related.topicKeys) {
      aggregateScores.set(key, (aggregateScores.get(key) ?? 0) + 3);
    }
  }
  const topics = topicsFromScores(aggregateScores);
  if (!topics.length) {
    return EMPTY_ROLLUP;
  }
  const evidenceState = rollupEvidenceState(relatedValueItems);
  const proofPointCount = relatedValueItems.length;
  const topicText = topics
    .slice(0, 3)
    .map((topic) => topic.label.toLowerCase())
    .join(' / ');
  const summary = proofPointCount
    ? `${proofPointCount} proof point${proofPointCount === 1 ? '' : 's'} support aircraft release readiness through ${topicText}.`
    : `Initiative wording indicates aircraft release readiness relevance through ${topicText}; add dated proof before briefing.`;
  return {
    isRelevant: true,
    primaryLabel: topics[0].reason,
    summary,
    evidenceState,
    evidenceLabel: evidenceLabel(evidenceState),
    nextProofStep: rollupNextProofStep(relatedValueItems, topics[0]),
    topics,
    relatedValueItems,
  };
}

function releaseValueItemFor(
  item: IncrementalValueItem,
  scores: Map<AircraftReleaseReadinessTopicKey, number>,
): AircraftReleaseValueItem {
  const topics = topicsFromScores(scores);
  const evidenceState = itemEvidenceState(item);
  return {
    id: item.id,
    title: item.title,
    reason: topics[0]?.reason ?? 'Supports aircraft release readiness',
    evidenceState,
    evidenceLabel: evidenceLabel(evidenceState),
    nextProofStep: itemNextProofStep(item, topics[0]),
    topicKeys: topics.map((topic) => topic.key),
    topicLabels: topics.map((topic) => topic.label),
    impactScore: item.impactScore,
  };
}

function buildInitiativeCorpus(input: AircraftReleaseReadinessInput) {
  const { initiative, program, area } = input;
  return normalizeSearchText([
    initiative.title,
    initiative.shortTitle,
    initiative.description,
    initiative.beneficiarySummary,
    initiative.sponsorName,
    program?.name,
    program?.objective,
    program?.description,
    area?.name,
    area?.description,
  ]);
}

function buildValueItemCorpus(item: IncrementalValueItem, input: AircraftReleaseReadinessInput) {
  const category = item.valueCategory ?? input.categoryById?.get(item.valueCategoryId);
  const subType = item.valueSubType ?? input.subTypeById?.get(item.valueSubTypeId ?? '');
  const kpis = [
    ...(item.linkedKPIs ?? []),
    ...(item.kpiIds ?? [])
      .map((id) => input.kpiById?.get(id))
      .filter((kpi): kpi is Kpi => Boolean(kpi)),
  ];
  return normalizeSearchText([
    item.title,
    item.outcomeStatement,
    item.technicalInputSummary,
    item.evidenceSummary,
    item.notes,
    category?.categoryKey,
    category?.categoryName,
    category?.shortName,
    category?.displayName,
    category?.description,
    subType?.subtypeKey,
    subType?.subtypeName,
    subType?.shortName,
    subType?.displayName,
    subType?.description,
    kpis.map((kpi) =>
      [
        kpi.kpiName,
        kpi.description,
        kpi.businessCapability,
        kpi.operationalDomain,
        kpi.primaryMeasureName,
      ].join(' '),
    ),
    (item.contributionClaims ?? []).map((claim) =>
      [
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        claim.contributionType,
        claim.attributionStrength,
        claim.realizationStatus,
        outcomeMetricById(claim.outcomeMetricId)?.name,
        ...(claim.leadingIndicatorIds ?? []).map((id) => leadingIndicatorById(id)?.name),
        ...(claim.evidenceSignals ?? []).map((signal) =>
          [
            signal.signalName,
            signal.signalSummary,
            signal.sourceLabel,
            signal.sourceSystem,
            signal.displayValue,
            signal.operationalUnit,
            signal.productionLine,
            signal.manufacturingCell,
            signal.supplierName,
            signal.productFamily,
            signal.nextProofStep,
          ].join(' '),
        ),
      ].join(' '),
    ),
  ]);
}

function scoreCorpus(corpus: string) {
  const scores = new Map<AircraftReleaseReadinessTopicKey, number>();
  for (const topic of TOPICS) {
    let score = 0;
    for (const term of topic.terms) {
      if (containsPhrase(corpus, term)) {
        score += 2;
      }
    }
    for (const outcomeId of topic.outcomeIds ?? []) {
      const outcome = outcomeMetricById(outcomeId);
      if (outcome && containsPhrase(corpus, outcome.name)) {
        score += 4;
      }
    }
    for (const indicatorId of topic.indicatorIds ?? []) {
      const indicator = leadingIndicatorById(indicatorId);
      if (indicator && containsPhrase(corpus, indicator.name)) {
        score += 5;
      }
    }
    for (const source of topic.sourceSystems ?? []) {
      if (source && containsPhrase(corpus, source)) {
        score += 1;
      }
    }
    if (score > 0) {
      scores.set(topic.key, score);
    }
  }
  return scores;
}

function topicsFromScores(scores: Map<AircraftReleaseReadinessTopicKey, number>) {
  return TOPICS.map((definition) => ({
    key: definition.key,
    label: definition.label,
    reason: definition.reason,
    count: scores.get(definition.key) ?? 0,
  }))
    .filter((topic) => topic.count > 0)
    .sort((a, b) => b.count - a.count || topicOrder(a.key) - topicOrder(b.key));
}

function itemEvidenceState(item: IncrementalValueItem): AircraftReleaseReadinessEvidenceState {
  const claims = item.contributionClaims ?? [];
  const signals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const hasEvidence = Boolean(item.evidenceSummary?.trim()) || signals.length > 0;
  if (!hasEvidence) {
    return 'evidenceNeeded';
  }
  if (!claims.length) {
    return 'needsValidation';
  }
  const hasWeakSignal = signals.some(
    (signal) =>
      signal.freshness === 'stale' ||
      signal.evidenceStrength === 'weak' ||
      signal.confidence === 'low',
  );
  const hasUnreadyClaim = claims.some(
    (claim) =>
      getBriefingReadiness(claim) !== 'ready' ||
      claim.attributionStrength === 'unknown' ||
      claim.confidence === 'low',
  );
  if (hasWeakSignal || hasUnreadyClaim) {
    return 'needsValidation';
  }
  if (
    claims.some((claim) =>
      ['realized', 'validated', 'partially_realized'].includes(claim.realizationStatus),
    )
  ) {
    return 'validated';
  }
  return 'forecast';
}

function rollupEvidenceState(
  relatedValueItems: AircraftReleaseValueItem[],
): AircraftReleaseReadinessEvidenceState {
  if (!relatedValueItems.length) {
    return 'evidenceNeeded';
  }
  const states = relatedValueItems.map((item) => item.evidenceState);
  if (states.includes('evidenceNeeded')) {
    return 'evidenceNeeded';
  }
  if (states.includes('needsValidation')) {
    return 'needsValidation';
  }
  if (states.includes('forecast')) {
    return 'forecast';
  }
  return 'validated';
}

function rollupNextProofStep(
  relatedValueItems: AircraftReleaseValueItem[],
  primaryTopic: AircraftReleaseReadinessTopic,
) {
  const weakest = relatedValueItems.find((item) =>
    ['evidenceNeeded', 'needsValidation'].includes(item.evidenceState),
  );
  if (weakest) {
    return weakest.nextProofStep;
  }
  if (relatedValueItems.length) {
    return 'Keep release-readiness evidence current for the next aircraft release review.';
  }
  return `Attach a dated proof point that shows how this initiative ${primaryTopic.reason.toLowerCase()}.`;
}

function itemNextProofStep(
  item: IncrementalValueItem,
  primaryTopic?: AircraftReleaseReadinessTopic,
) {
  const explicitStep = (item.contributionClaims ?? [])
    .flatMap((claim) => claim.evidenceSignals ?? [])
    .map((signal) => signal.nextProofStep)
    .find((step): step is string => Boolean(step?.trim()));
  if (explicitStep) {
    return explicitStep;
  }
  if (itemEvidenceState(item) === 'evidenceNeeded') {
    return `Attach source evidence showing this proof point ${primaryTopic?.reason.toLowerCase() ?? 'supports aircraft release readiness'}.`;
  }
  if (itemEvidenceState(item) === 'needsValidation') {
    return 'Validate attribution and evidence strength before using this in an aircraft release brief.';
  }
  return 'Keep source evidence refreshed for the next aircraft release review.';
}

export function aircraftReleaseEvidenceStateLabel(state: AircraftReleaseReadinessEvidenceState) {
  return evidenceLabel(state);
}

function evidenceLabel(state: AircraftReleaseReadinessEvidenceState) {
  const labels: Record<AircraftReleaseReadinessEvidenceState, string> = {
    validated: 'Validated release-readiness proof',
    forecast: 'Forecast contribution; validation path visible',
    needsValidation: 'Needs validation before release brief',
    evidenceNeeded: 'Evidence needed before release claim',
  };
  return labels[state];
}

function containsPhrase(corpus: string, phrase: string) {
  const normalized = normalizeSearchText(phrase);
  if (!normalized) {
    return false;
  }
  if (!normalized.includes(' ')) {
    return corpus.split(' ').some((word) => word === normalized || word.startsWith(normalized));
  }
  const pattern = new RegExp(`(^| )${escapeRegExp(normalized)}( |$)`);
  return pattern.test(corpus);
}

function totalScore(scores: Map<AircraftReleaseReadinessTopicKey, number>) {
  let total = 0;
  for (const score of scores.values()) {
    total += score;
  }
  return total;
}

function stateOrder(state: AircraftReleaseReadinessEvidenceState) {
  return {
    evidenceNeeded: 1,
    needsValidation: 2,
    forecast: 3,
    validated: 4,
  }[state];
}

function topicOrder(key: AircraftReleaseReadinessTopicKey) {
  return TOPICS.findIndex((topic) => topic.key === key);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
