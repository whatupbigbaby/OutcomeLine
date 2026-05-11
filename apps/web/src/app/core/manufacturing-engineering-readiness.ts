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

export type ManufacturingEngineeringReadinessTopicKey =
  | 'engineeringResponse'
  | 'routingQuality'
  | 'workInstructionReadiness'
  | 'plmToMesReadiness'
  | 'repairInstructionAvailability'
  | 'dispositionCycleTime'
  | 'dependencyRisk'
  | 'releaseHolds'
  | 'engineeringChangeReadiness'
  | 'productionSupportResponse';

export type ManufacturingEngineeringReadinessEvidenceState =
  | 'validated'
  | 'forecast'
  | 'needsValidation'
  | 'evidenceNeeded';

export type ManufacturingEngineeringReadinessTopic = {
  key: ManufacturingEngineeringReadinessTopicKey;
  label: string;
  reason: string;
  evidenceSubject: string;
  count: number;
};

export type ManufacturingEngineeringValueItem = {
  id: string;
  title: string;
  reason: string;
  evidenceState: ManufacturingEngineeringReadinessEvidenceState;
  evidenceLabel: string;
  nextProofStep: string;
  topicKeys: ManufacturingEngineeringReadinessTopicKey[];
  topicLabels: string[];
  impactScore: number;
};

export type ManufacturingEngineeringTopicGroup = {
  topic: ManufacturingEngineeringReadinessTopic;
  items: ManufacturingEngineeringValueItem[];
};

export type ManufacturingEngineeringReadinessRollup = {
  isRelevant: boolean;
  primaryLabel: string;
  summary: string;
  evidenceState: ManufacturingEngineeringReadinessEvidenceState;
  evidenceLabel: string;
  nextProofStep: string;
  dependencyRiskCue: string;
  topics: ManufacturingEngineeringReadinessTopic[];
  topicGroups: ManufacturingEngineeringTopicGroup[];
  relatedValueItems: ManufacturingEngineeringValueItem[];
};

export type ManufacturingEngineeringReadinessInput = {
  initiative: Initiative;
  valueItems: IncrementalValueItem[];
  program?: Program;
  area?: BusinessArea;
  categoryById?: ReadonlyMap<string, ValueCategory>;
  subTypeById?: ReadonlyMap<string, ValueSubType>;
  kpiById?: ReadonlyMap<string, Kpi>;
};

type TopicDefinition = {
  key: ManufacturingEngineeringReadinessTopicKey;
  label: string;
  reason: string;
  evidenceSubject: string;
  terms: string[];
  outcomeIds?: string[];
  indicatorIds?: string[];
  sourceSystems?: EvidenceSignal['sourceSystem'][];
};

const TOPICS: TopicDefinition[] = [
  {
    key: 'engineeringResponse',
    label: 'Engineering response',
    reason: 'Improves engineering response',
    evidenceSubject: 'engineering response',
    terms: [
      'engineering response',
      'manufacturing engineering response',
      'shop floor engineering',
      'shop-floor engineering',
      'engineering sla',
      'response sla',
      'response aging',
      'engineering support',
      'technical support response',
      'production issue intake',
      'engineering issue queue',
    ],
    outcomeIds: ['outcome-engineering-change-cycle-time'],
    indicatorIds: [
      'indicator-engineering-response-cycle-time',
      'indicator-shop-floor-engineering-sla',
    ],
    sourceSystems: ['PLM', 'MES', 'Manual Review'],
  },
  {
    key: 'routingQuality',
    label: 'Routing quality',
    reason: 'Reduces routing dependency risk',
    evidenceSubject: 'routing quality',
    terms: [
      'routing quality',
      'routing clarification',
      'routing clarification issue',
      'routing clarification issues',
      'routing accuracy',
      'routing ambiguity',
      'unclear routing',
      'production routing',
      'process definition',
      'process definitions',
      'route quality',
      'routing root cause',
    ],
    indicatorIds: [
      'indicator-routing-clarification-issue-rate',
      'indicator-work-instruction-revision-aging',
    ],
    sourceSystems: ['MES', 'PLM', 'QMS'],
  },
  {
    key: 'workInstructionReadiness',
    label: 'Instruction readiness',
    reason: 'Improves instruction readiness',
    evidenceSubject: 'instruction readiness',
    terms: [
      'work instruction',
      'work instructions',
      'instruction readiness',
      'instruction quality',
      'instruction package',
      'instruction revision',
      'instruction aging',
      'digital work instruction',
      'digital work instructions',
      'manufacturing instruction',
      'outdated instruction',
      'operator instruction',
    ],
    indicatorIds: [
      'indicator-work-instruction-revision-aging',
      'indicator-routing-clarification-issue-rate',
      'indicator-repeat-process-error-count',
    ],
    sourceSystems: ['PLM', 'MES', 'QMS'],
  },
  {
    key: 'plmToMesReadiness',
    label: 'PLM-to-MES readiness',
    reason: 'Supports PLM-to-MES readiness',
    evidenceSubject: 'PLM-to-MES readiness',
    terms: [
      'plm-to-mes',
      'plm to mes',
      'plm mes',
      'mes readiness',
      'digital thread',
      'change flow',
      'plm release to mes',
      'engineering to production',
      'engineering to shop floor',
      'shop-floor adoption',
      'owner handoff',
      'owner handoffs',
    ],
    outcomeIds: ['outcome-engineering-change-cycle-time'],
    indicatorIds: [
      'indicator-plm-to-mes-change-flow-time',
      'indicator-engineering-change-incorporation-lag',
    ],
    sourceSystems: ['PLM', 'MES'],
  },
  {
    key: 'repairInstructionAvailability',
    label: 'Repair instruction availability',
    reason: 'Improves repair instruction availability',
    evidenceSubject: 'repair instruction availability',
    terms: [
      'repair instruction',
      'repair instructions',
      'repair guidance',
      'approved repair',
      'repair scheme',
      'repair instruction readiness',
      'return to service instruction',
      'return-to-service instruction',
      'service documentation',
    ],
    indicatorIds: [
      'indicator-repair-instruction-availability',
      'indicator-aog-engineering-response-time',
      'indicator-technical-disposition-cycle-time',
    ],
    sourceSystems: ['AOG Support Desk', 'Maintenance Work Order System', 'PLM'],
  },
  {
    key: 'dispositionCycleTime',
    label: 'Disposition cycle time',
    reason: 'Improves disposition cycle time',
    evidenceSubject: 'disposition cycle time',
    terms: [
      'technical disposition',
      'disposition cycle time',
      'disposition turnaround',
      'disposition speed',
      'mrb disposition',
      'engineering disposition',
      'disposition queue',
      'disposition owner',
      'reusable disposition',
      'repeat disposition',
      'ncr disposition',
    ],
    indicatorIds: [
      'indicator-technical-disposition-cycle-time',
      'indicator-mrb-disposition-cycle-time',
      'indicator-repeat-process-error-count',
    ],
    sourceSystems: ['PLM', 'MRB System', 'QMS'],
  },
  {
    key: 'dependencyRisk',
    label: 'Dependency risk',
    reason: 'Reduces engineering dependency risk',
    evidenceSubject: 'engineering dependency risk',
    terms: [
      'dependency risk',
      'engineering dependency',
      'dependent on engineering',
      'awaiting engineering',
      'waiting on engineering',
      'waiting for engineering',
      'blocker owner',
      'owner routing',
      'execution blocker',
      'execution blockers',
      'release dependency',
      'configuration dependency',
      'dependency checklist',
    ],
    indicatorIds: [
      'indicator-blocked-wip-aging',
      'indicator-late-stage-high-risk-blockers',
      'indicator-engineering-response-cycle-time',
    ],
    sourceSystems: ['MES', 'PLM', 'Manual Review'],
  },
  {
    key: 'releaseHolds',
    label: 'Release holds',
    reason: 'Reduces release hold risk',
    evidenceSubject: 'release hold risk',
    terms: [
      'engineering hold',
      'engineering holds',
      'release hold',
      'release holds',
      'plm release',
      'engineering release',
      'configuration release',
      'release gate',
      'work release',
      'production release',
      'outdated instructions',
    ],
    outcomeIds: ['outcome-engineering-change-cycle-time'],
    indicatorIds: [
      'indicator-plm-to-mes-change-flow-time',
      'indicator-engineering-change-incorporation-lag',
      'indicator-work-instruction-revision-aging',
    ],
    sourceSystems: ['PLM', 'MES', 'QMS'],
  },
  {
    key: 'engineeringChangeReadiness',
    label: 'Engineering change readiness',
    reason: 'Improves engineering change readiness',
    evidenceSubject: 'engineering change readiness',
    terms: [
      'engineering change',
      'engineering changes',
      'change readiness',
      'change incorporation',
      'change aging',
      'change control',
      'configuration change',
      'manufacturing-impacting change',
      'pending engineering change',
      'change release',
    ],
    outcomeIds: ['outcome-engineering-change-cycle-time'],
    indicatorIds: [
      'indicator-engineering-change-incorporation-lag',
      'indicator-plm-to-mes-change-flow-time',
      'indicator-engineering-response-cycle-time',
    ],
    sourceSystems: ['PLM', 'MES'],
  },
  {
    key: 'productionSupportResponse',
    label: 'Production support response',
    reason: 'Improves production support response',
    evidenceSubject: 'production support response',
    terms: [
      'production support',
      'shop floor support',
      'shop-floor support',
      'line support',
      'station support',
      'manufacturing support',
      'support escalation',
      'support queue',
      'support ticket',
      'production blocker response',
      'support response',
    ],
    indicatorIds: [
      'indicator-shop-floor-engineering-sla',
      'indicator-engineering-response-cycle-time',
    ],
    sourceSystems: ['MES', 'PLM', 'Manual Review'],
  },
];

const EMPTY_ROLLUP: ManufacturingEngineeringReadinessRollup = {
  isRelevant: false,
  primaryLabel: 'No manufacturing engineering signal',
  summary: 'No manufacturing engineering readiness signal is visible from current value proof.',
  evidenceState: 'evidenceNeeded',
  evidenceLabel: 'Needs evidence: engineering readiness contribution',
  nextProofStep: 'Attach PLM, MES, QMS, MRB, or production-support proof before briefing.',
  dependencyRiskCue:
    'Dependency risk cue: no engineering dependency risk is visible from current proof.',
  topics: [],
  topicGroups: [],
  relatedValueItems: [],
};

export function deriveManufacturingEngineeringReadiness(
  input: ManufacturingEngineeringReadinessInput,
): ManufacturingEngineeringReadinessRollup {
  const initiativeScores = scoreCorpus(buildInitiativeCorpus(input));
  const relatedValueItems = input.valueItems
    .map((item) => {
      const corpus = buildValueItemCorpus(item, input);
      const scores = scoreCorpus(corpus);
      return { item, corpus, scores, totalScore: totalScore(scores) };
    })
    .filter((match) => match.totalScore >= 2)
    .map((match) => engineeringValueItemFor(match.item, match.scores, match.corpus))
    .sort(
      (a, b) =>
        stateOrder(a.evidenceState) - stateOrder(b.evidenceState) ||
        b.impactScore - a.impactScore ||
        a.title.localeCompare(b.title),
    );
  const aggregateScores = new Map<ManufacturingEngineeringReadinessTopicKey, number>(
    initiativeScores,
  );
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
  const evidenceTopic = topics[0];
  const proofPointCount = relatedValueItems.length;
  const topicText = topics
    .slice(0, 3)
    .map((topic) => topic.label.toLowerCase())
    .join(' / ');
  const summary = proofPointCount
    ? `${proofPointCount} proof point${proofPointCount === 1 ? '' : 's'} support manufacturing engineering readiness through ${topicText}.`
    : `Initiative wording indicates manufacturing engineering relevance through ${topicText}; add dated proof before briefing.`;
  return {
    isRelevant: true,
    primaryLabel: topics[0].reason,
    summary,
    evidenceState,
    evidenceLabel: evidenceLabel(evidenceState, evidenceTopic),
    nextProofStep: rollupNextProofStep(relatedValueItems, topics[0]),
    dependencyRiskCue: dependencyRiskCueFor(input.initiative, topics, relatedValueItems, evidenceState),
    topics,
    topicGroups: topicGroupsFor(topics, relatedValueItems),
    relatedValueItems,
  };
}

function engineeringValueItemFor(
  item: IncrementalValueItem,
  scores: Map<ManufacturingEngineeringReadinessTopicKey, number>,
  corpus: string,
): ManufacturingEngineeringValueItem {
  const topics = topicsFromScores(scores);
  const evidenceState = itemEvidenceState(item, corpus);
  const evidenceTopic = topics[0];
  return {
    id: item.id,
    title: item.title,
    reason: topics[0]?.reason ?? 'Supports manufacturing engineering readiness',
    evidenceState,
    evidenceLabel: evidenceLabel(evidenceState, evidenceTopic),
    nextProofStep: itemNextProofStep(item, evidenceState, topics[0]),
    topicKeys: topics.map((topic) => topic.key),
    topicLabels: topics.map((topic) => topic.label),
    impactScore: item.impactScore,
  };
}

function buildInitiativeCorpus(input: ManufacturingEngineeringReadinessInput) {
  const { initiative, program, area } = input;
  return normalizeSearchText([
    initiative.title,
    initiative.shortTitle,
    initiative.description,
    initiative.beneficiarySummary,
    initiative.sponsorName,
    initiative.status,
    initiative.initiativeType,
    program?.name,
    program?.objective,
    program?.description,
    program?.strategicTheme,
    area?.name,
    area?.description,
  ]);
}

function buildValueItemCorpus(
  item: IncrementalValueItem,
  input: ManufacturingEngineeringReadinessInput,
) {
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
    item.sourceTemplateTitle,
    item.beneficiaryType,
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
        claim.forecastedImpact?.displayValue,
        claim.forecastedImpact?.assumption,
        claim.forecastedImpact?.estimateType,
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
  const scores = new Map<ManufacturingEngineeringReadinessTopicKey, number>();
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

function topicsFromScores(scores: Map<ManufacturingEngineeringReadinessTopicKey, number>) {
  return TOPICS.map((definition) => ({
    key: definition.key,
    label: definition.label,
    reason: definition.reason,
    evidenceSubject: definition.evidenceSubject,
    count: scores.get(definition.key) ?? 0,
  }))
    .filter((topic) => topic.count >= 2)
    .sort((a, b) => b.count - a.count || topicOrder(a.key) - topicOrder(b.key));
}

function topicGroupsFor(
  topics: ManufacturingEngineeringReadinessTopic[],
  relatedValueItems: ManufacturingEngineeringValueItem[],
): ManufacturingEngineeringTopicGroup[] {
  return topics
    .map((topic) => ({
      topic,
      items: relatedValueItems.filter((item) => item.topicKeys.includes(topic.key)).slice(0, 3),
    }))
    .filter((group) => group.items.length > 0);
}

function itemEvidenceState(
  item: IncrementalValueItem,
  corpus: string,
): ManufacturingEngineeringReadinessEvidenceState {
  const claims = item.contributionClaims ?? [];
  const signals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const hasEvidence = Boolean(item.evidenceSummary?.trim()) || signals.length > 0;
  if (!hasEvidence) {
    return 'evidenceNeeded';
  }
  const hasWeakSignal =
    signals.some(
      (signal) =>
        signal.freshness === 'stale' ||
        signal.evidenceStrength === 'weak' ||
        signal.confidence === 'low',
    ) || containsPhrase(corpus, 'draft proof');
  const hardReadinessGaps = new Set(['needs_evidence', 'needs_revision', 'at_risk', 'not_ready']);
  const hasUnreadyClaim =
    !claims.length ||
    claims.some((claim) => {
      const readiness = getBriefingReadiness(claim);
      return (
        hardReadinessGaps.has(readiness) ||
        claim.attributionStrength === 'unknown' ||
        claim.confidence === 'low'
      );
    });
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
  relatedValueItems: ManufacturingEngineeringValueItem[],
): ManufacturingEngineeringReadinessEvidenceState {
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
  relatedValueItems: ManufacturingEngineeringValueItem[],
  primaryTopic: ManufacturingEngineeringReadinessTopic,
) {
  const weakest = relatedValueItems.find((item) =>
    ['evidenceNeeded', 'needsValidation', 'forecast'].includes(item.evidenceState),
  );
  if (weakest) {
    return weakest.nextProofStep;
  }
  if (relatedValueItems.length) {
    return 'Keep manufacturing engineering readiness proof current for the next operating review.';
  }
  return `Attach a dated proof point that shows how this initiative ${primaryTopic.reason.toLowerCase()}.`;
}

function itemNextProofStep(
  item: IncrementalValueItem,
  evidenceState: ManufacturingEngineeringReadinessEvidenceState,
  primaryTopic?: ManufacturingEngineeringReadinessTopic,
) {
  const explicitStep = (item.contributionClaims ?? [])
    .flatMap((claim) => claim.evidenceSignals ?? [])
    .map((signal) => signal.nextProofStep)
    .find((step): step is string => Boolean(step?.trim()));
  if (explicitStep) {
    return explicitStep;
  }
  if (evidenceState === 'evidenceNeeded') {
    return `Attach source evidence showing this proof point ${primaryTopic?.reason.toLowerCase() ?? 'supports manufacturing engineering readiness'}.`;
  }
  if (evidenceState === 'needsValidation') {
    return 'Validate attribution and evidence strength before using this in a manufacturing engineering readiness brief.';
  }
  if (evidenceState === 'forecast') {
    return 'Confirm forecast assumptions with dated PLM, MES, QMS, MRB, or production-support evidence.';
  }
  return 'Keep source evidence refreshed for the next manufacturing engineering readiness review.';
}

function dependencyRiskCueFor(
  initiative: Initiative,
  topics: ManufacturingEngineeringReadinessTopic[],
  relatedValueItems: ManufacturingEngineeringValueItem[],
  evidenceState: ManufacturingEngineeringReadinessEvidenceState,
) {
  const topicKeys = new Set(topics.map((topic) => topic.key));
  const hasDependencyTopic = topicKeys.has('dependencyRisk') || topicKeys.has('releaseHolds');
  const isBlockedStatus = ['on_hold', 'at_risk'].includes(initiative.status ?? '');
  const evidenceWeak = ['evidenceNeeded', 'needsValidation'].includes(evidenceState);
  const weakItem = relatedValueItems.find((item) =>
    ['evidenceNeeded', 'needsValidation'].includes(item.evidenceState),
  );
  if ((hasDependencyTopic || isBlockedStatus) && evidenceWeak) {
    return 'Dependency risk cue: engineering dependency risk is visible and evidence is weak; confirm owner, unblock path, and source proof before relying on this brief.';
  }
  if (hasDependencyTopic || isBlockedStatus) {
    return 'Dependency risk cue: engineering dependency risk is visible; keep the owner and unblock path current.';
  }
  if (weakItem) {
    return 'Dependency risk cue: evidence is weak; validate source proof before relying on this engineering readiness claim.';
  }
  return 'Dependency risk cue: no unresolved engineering dependency risk is visible from current proof.';
}

export function manufacturingEngineeringEvidenceStateLabel(
  state: ManufacturingEngineeringReadinessEvidenceState,
  topic?: Pick<ManufacturingEngineeringReadinessTopic, 'evidenceSubject'>,
) {
  return evidenceLabel(state, topic);
}

function evidenceLabel(
  state: ManufacturingEngineeringReadinessEvidenceState,
  topic?: Pick<ManufacturingEngineeringReadinessTopic, 'evidenceSubject'>,
) {
  const subject = topic?.evidenceSubject ?? 'engineering readiness contribution';
  const labels: Record<ManufacturingEngineeringReadinessEvidenceState, string> = {
    validated: `Operationally evidenced: ${subject}`,
    forecast: `Forecast: ${subject}`,
    needsValidation: `Needs validation: ${subject}`,
    evidenceNeeded: `Needs evidence: ${subject}`,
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

function totalScore(scores: Map<ManufacturingEngineeringReadinessTopicKey, number>) {
  let total = 0;
  for (const score of scores.values()) {
    total += score;
  }
  return total;
}

function stateOrder(state: ManufacturingEngineeringReadinessEvidenceState) {
  return {
    evidenceNeeded: 1,
    needsValidation: 2,
    forecast: 3,
    validated: 4,
  }[state];
}

function topicOrder(key: ManufacturingEngineeringReadinessTopicKey) {
  return TOPICS.findIndex((topic) => topic.key === key);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
