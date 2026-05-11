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

export type SupplyChainMaterialReadinessTopicKey =
  | 'kitReadiness'
  | 'shortageVisibility'
  | 'shortageAdvanceWarning'
  | 'supplierCommitmentConfidence'
  | 'supplierConstraintVisibility'
  | 'inventoryExposure'
  | 'workingCapitalExposure'
  | 'mrbAging'
  | 'bfeMaterialReleaseReadiness'
  | 'sparesReadiness';

export type SupplyChainMaterialReadinessEvidenceState =
  | 'validated'
  | 'forecast'
  | 'financeReviewPending'
  | 'needsValidation'
  | 'evidenceNeeded';

export type SupplyChainMaterialReadinessTopic = {
  key: SupplyChainMaterialReadinessTopicKey;
  label: string;
  reason: string;
  evidenceSubject: string;
  count: number;
};

export type SupplyChainMaterialValueItem = {
  id: string;
  title: string;
  reason: string;
  evidenceState: SupplyChainMaterialReadinessEvidenceState;
  evidenceLabel: string;
  nextProofStep: string;
  topicKeys: SupplyChainMaterialReadinessTopicKey[];
  topicLabels: string[];
  impactScore: number;
};

export type SupplyChainMaterialTopicGroup = {
  topic: SupplyChainMaterialReadinessTopic;
  items: SupplyChainMaterialValueItem[];
};

export type SupplyChainMaterialReadinessRollup = {
  isRelevant: boolean;
  primaryLabel: string;
  summary: string;
  evidenceState: SupplyChainMaterialReadinessEvidenceState;
  evidenceLabel: string;
  nextProofStep: string;
  topics: SupplyChainMaterialReadinessTopic[];
  topicGroups: SupplyChainMaterialTopicGroup[];
  relatedValueItems: SupplyChainMaterialValueItem[];
};

export type SupplyChainMaterialReadinessInput = {
  initiative: Initiative;
  valueItems: IncrementalValueItem[];
  program?: Program;
  area?: BusinessArea;
  categoryById?: ReadonlyMap<string, ValueCategory>;
  subTypeById?: ReadonlyMap<string, ValueSubType>;
  kpiById?: ReadonlyMap<string, Kpi>;
};

type TopicDefinition = {
  key: SupplyChainMaterialReadinessTopicKey;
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
    key: 'kitReadiness',
    label: 'Kit readiness',
    reason: 'Improves kit readiness visibility',
    evidenceSubject: 'kit readiness visibility',
    terms: [
      'kit readiness',
      'kitting',
      'kit shortage',
      'parts staged',
      'point of use',
      'line side material',
      'lineside material',
      'material availability',
      'material ready',
      'material availability at start',
      'before start of work',
    ],
    outcomeIds: ['outcome-production-stability'],
    indicatorIds: [
      'indicator-material-availability-start',
      'indicator-inventory-accuracy',
    ],
    sourceSystems: ['ERP', 'MES', 'Inventory/Spares System'],
  },
  {
    key: 'shortageVisibility',
    label: 'Shortage visibility',
    reason: 'Improves shortage visibility',
    evidenceSubject: 'shortage visibility',
    terms: [
      'shortage visibility',
      'shortage risk',
      'shortage aging',
      'shortage review',
      'shortage blocker',
      'missing parts',
      'missing part',
      'part shortage',
      'parts shortage',
      'critical part shortage',
      'constrained parts',
      'stockout',
      'material constraint',
      'material constraints',
    ],
    outcomeIds: ['outcome-schedule-adherence', 'outcome-aircraft-delivery-performance'],
    indicatorIds: [
      'indicator-shortage-warning-days',
      'indicator-stockout-days',
      'indicator-service-parts-stockout-days',
      'indicator-past-due-po-lines',
    ],
    sourceSystems: ['ERP', 'Inventory/Spares System', 'Manual Review'],
  },
  {
    key: 'shortageAdvanceWarning',
    label: 'Shortage advance warning',
    reason: 'Improves shortage advance warning',
    evidenceSubject: 'shortage warning improvement',
    terms: [
      'shortage warning',
      'advance warning',
      'early warning',
      'earlier warning',
      'warning days',
      'days warning',
      'before impact',
      'before they block',
      'earlier identification',
      'risk signal',
      'delay awareness',
    ],
    outcomeIds: ['outcome-schedule-adherence', 'outcome-supplier-commitment-performance'],
    indicatorIds: [
      'indicator-shortage-warning-days',
      'indicator-supplier-slip-warning-days',
      'indicator-material-availability-start',
    ],
    sourceSystems: ['ERP', 'Supplier Portal', 'Inventory/Spares System'],
  },
  {
    key: 'supplierCommitmentConfidence',
    label: 'Supplier commitment confidence',
    reason: 'Improves supplier commitment confidence',
    evidenceSubject: 'supplier commitment confidence',
    terms: [
      'supplier commitment',
      'supplier commitments',
      'supplier promise',
      'supplier promises',
      'supplier recovery date',
      'supplier recovery dates',
      'supplier follow-up',
      'supplier follow up',
      'po confirmation',
      'purchase order confirmation',
      'past due po',
      'past due purchase order',
      'asn',
      'supplier on time',
      'supplier on-time',
      'supplier otd',
    ],
    outcomeIds: ['outcome-supplier-commitment-performance'],
    indicatorIds: [
      'indicator-po-confirmation-cycle-time',
      'indicator-past-due-po-lines',
      'indicator-asn-accuracy',
      'indicator-supplier-slip-warning-days',
    ],
    sourceSystems: ['Supplier Portal', 'ERP'],
  },
  {
    key: 'supplierConstraintVisibility',
    label: 'Supplier constraint visibility',
    reason: 'Improves supplier constraint visibility',
    evidenceSubject: 'supplier constraint visibility',
    terms: [
      'supplier constraint',
      'supplier constraints',
      'supplier risk',
      'supplier delay',
      'supplier delays',
      'supplier slip',
      'supplier slips',
      'constrained supplier',
      'constrained suppliers',
      'vendor constraint',
      'inbound material issue',
      'supplier recovery',
      'recovery log',
      'supplier status',
    ],
    outcomeIds: ['outcome-supplier-commitment-performance'],
    indicatorIds: [
      'indicator-supplier-slip-warning-days',
      'indicator-past-due-po-lines',
      'indicator-asn-accuracy',
    ],
    sourceSystems: ['Supplier Portal', 'ERP'],
  },
  {
    key: 'inventoryExposure',
    label: 'Inventory exposure',
    reason: 'Improves inventory exposure visibility',
    evidenceSubject: 'inventory exposure',
    terms: [
      'inventory exposure',
      'inventory buffer',
      'inventory buffers',
      'excess inventory',
      'carrying cost',
      'aged inventory',
      'on hand inventory',
      'on-hand inventory',
      'inventory accuracy',
      'inventory movement',
      'inventory coverage',
      'inventory value',
      'buffer days',
      'gi gr',
      'gigr',
    ],
    outcomeIds: [
      'outcome-inventory-carrying-cost-reduction',
      'outcome-working-capital-released',
      'outcome-mrb-inventory-reduction',
    ],
    indicatorIds: [
      'indicator-inventory-buffer-days',
      'indicator-inventory-accuracy',
      'indicator-gigr-discrepancy-rate',
      'indicator-mrb-inventory-value',
    ],
    sourceSystems: ['Inventory/Spares System', 'ERP', 'Finance Validation'],
  },
  {
    key: 'workingCapitalExposure',
    label: 'Working capital exposure',
    reason: 'Supports working capital exposure review',
    evidenceSubject: 'working capital exposure',
    terms: [
      'working capital',
      'working-capital',
      'capital release',
      'cash release',
      'finance validation',
      'finance review',
      'finance reviewed',
      'inventory carrying cost',
      'released value',
      'safe release',
    ],
    outcomeIds: ['outcome-working-capital-released', 'outcome-inventory-carrying-cost-reduction'],
    indicatorIds: ['indicator-inventory-buffer-days', 'indicator-mrb-inventory-value'],
    sourceSystems: ['Finance Validation', 'Finance', 'Inventory/Spares System'],
  },
  {
    key: 'mrbAging',
    label: 'MRB aging',
    reason: 'Improves MRB aging visibility',
    evidenceSubject: 'MRB aging visibility',
    terms: [
      'mrb',
      'mrb aging',
      'aged mrb',
      'mrb disposition',
      'material review board',
      'disposition cycle time',
      'mrb inventory',
      'mrb age buckets',
      'age buckets',
      'nonconformance aging',
    ],
    outcomeIds: ['outcome-mrb-inventory-reduction'],
    indicatorIds: [
      'indicator-mrb-disposition-cycle-time',
      'indicator-mrb-inventory-value',
      'indicator-aged-mrb-over-90',
      'indicator-aged-mrb-over-180',
    ],
    sourceSystems: ['MRB System', 'QMS', 'Finance Validation'],
  },
  {
    key: 'bfeMaterialReleaseReadiness',
    label: 'BFE / material release',
    reason: 'Improves BFE / material release readiness',
    evidenceSubject: 'BFE / material release readiness',
    terms: [
      'bfe',
      'buyer furnished equipment',
      'furnished equipment',
      'material release',
      'material release readiness',
      'receipt readiness',
      'missing document',
      'missing documents',
      'late bfe',
      'bfe status',
      'bfe visibility',
    ],
    outcomeIds: ['outcome-bfe-visibility-control', 'outcome-working-capital-released'],
    indicatorIds: ['indicator-bfe-status-visibility', 'indicator-inventory-buffer-days'],
    sourceSystems: ['ERP', 'Inventory/Spares System', 'Finance Validation'],
  },
  {
    key: 'sparesReadiness',
    label: 'Spares readiness',
    reason: 'Improves spares readiness visibility',
    evidenceSubject: 'spares readiness',
    terms: [
      'spares',
      'spare parts',
      'service parts',
      'critical parts',
      'service parts fill',
      'service parts stockout',
      'replenishment',
      'mro',
      'aog material',
      'support inventory',
    ],
    outcomeIds: [
      'outcome-service-parts-fill-rate',
      'outcome-aog-downtime',
      'outcome-aircraft-availability',
    ],
    indicatorIds: [
      'indicator-service-parts-stockout-days',
      'indicator-stockout-days',
      'indicator-material-availability-start',
    ],
    sourceSystems: ['Inventory/Spares System', 'AOG Support Desk', 'ERP'],
  },
];

const EMPTY_ROLLUP: SupplyChainMaterialReadinessRollup = {
  isRelevant: false,
  primaryLabel: 'No supply/material readiness signal',
  summary: 'No material readiness or supplier risk signal is visible from current value proof.',
  evidenceState: 'evidenceNeeded',
  evidenceLabel: 'Needs evidence: material readiness contribution',
  nextProofStep: 'Attach material, supplier, inventory, or finance-review proof before briefing.',
  topics: [],
  topicGroups: [],
  relatedValueItems: [],
};

export function deriveSupplyChainMaterialReadiness(
  input: SupplyChainMaterialReadinessInput,
): SupplyChainMaterialReadinessRollup {
  const initiativeScores = scoreCorpus(buildInitiativeCorpus(input));
  const relatedValueItems = input.valueItems
    .map((item) => {
      const corpus = buildValueItemCorpus(item, input);
      const scores = scoreCorpus(corpus);
      return { item, corpus, scores, totalScore: totalScore(scores) };
    })
    .filter((match) => match.totalScore >= 2)
    .map((match) => materialValueItemFor(match.item, match.scores, match.corpus))
    .sort(
      (a, b) =>
        stateOrder(a.evidenceState) - stateOrder(b.evidenceState) ||
        b.impactScore - a.impactScore ||
        a.title.localeCompare(b.title),
    );
  const aggregateScores = new Map<SupplyChainMaterialReadinessTopicKey, number>(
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
  const evidenceTopic = evidenceTopicFor(evidenceState, topics);
  const proofPointCount = relatedValueItems.length;
  const topicText = topics
    .slice(0, 3)
    .map((topic) => topic.label.toLowerCase())
    .join(' / ');
  const summary = proofPointCount
    ? `${proofPointCount} proof point${proofPointCount === 1 ? '' : 's'} support supply and material readiness through ${topicText}.`
    : `Initiative wording indicates supply or material readiness relevance through ${topicText}; add dated proof before briefing.`;
  return {
    isRelevant: true,
    primaryLabel: topics[0].reason,
    summary,
    evidenceState,
    evidenceLabel: evidenceLabel(evidenceState, evidenceTopic),
    nextProofStep: rollupNextProofStep(relatedValueItems, topics[0]),
    topics,
    topicGroups: topicGroupsFor(topics, relatedValueItems),
    relatedValueItems,
  };
}

function materialValueItemFor(
  item: IncrementalValueItem,
  scores: Map<SupplyChainMaterialReadinessTopicKey, number>,
  corpus: string,
): SupplyChainMaterialValueItem {
  const topics = topicsFromScores(scores);
  const evidenceState = itemEvidenceState(
    item,
    topics.map((topic) => topic.key),
    corpus,
  );
  const evidenceTopic = evidenceTopicFor(evidenceState, topics);
  return {
    id: item.id,
    title: item.title,
    reason: topics[0]?.reason ?? 'Supports supply and material readiness',
    evidenceState,
    evidenceLabel: evidenceLabel(evidenceState, evidenceTopic),
    nextProofStep: itemNextProofStep(item, evidenceState, topics[0]),
    topicKeys: topics.map((topic) => topic.key),
    topicLabels: topics.map((topic) => topic.label),
    impactScore: item.impactScore,
  };
}

function buildInitiativeCorpus(input: SupplyChainMaterialReadinessInput) {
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
    program?.strategicTheme,
    area?.name,
    area?.description,
  ]);
}

function buildValueItemCorpus(
  item: IncrementalValueItem,
  input: SupplyChainMaterialReadinessInput,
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
  const scores = new Map<SupplyChainMaterialReadinessTopicKey, number>();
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

function topicsFromScores(scores: Map<SupplyChainMaterialReadinessTopicKey, number>) {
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

function evidenceTopicFor(
  state: SupplyChainMaterialReadinessEvidenceState,
  topics: SupplyChainMaterialReadinessTopic[],
) {
  if (state === 'financeReviewPending') {
    return (
      topics.find((topic) => topic.key === 'inventoryExposure') ??
      topics.find((topic) => isFinanceSensitiveTopic(topic.key)) ??
      topics[0]
    );
  }
  return topics[0];
}

function topicGroupsFor(
  topics: SupplyChainMaterialReadinessTopic[],
  relatedValueItems: SupplyChainMaterialValueItem[],
): SupplyChainMaterialTopicGroup[] {
  return topics
    .map((topic) => ({
      topic,
      items: relatedValueItems.filter((item) => item.topicKeys.includes(topic.key)).slice(0, 3),
    }))
    .filter((group) => group.items.length > 0);
}

function itemEvidenceState(
  item: IncrementalValueItem,
  topicKeys: SupplyChainMaterialReadinessTopicKey[],
  corpus: string,
): SupplyChainMaterialReadinessEvidenceState {
  const claims = item.contributionClaims ?? [];
  const signals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const hasEvidence = Boolean(item.evidenceSummary?.trim()) || signals.length > 0;
  if (!hasEvidence) {
    return 'evidenceNeeded';
  }
  const financeReviewRequired = requiresFinanceReview(item, topicKeys, corpus);
  const hasWeakSignal = signals.some(
    (signal) =>
      signal.freshness === 'stale' ||
      signal.evidenceStrength === 'weak' ||
      signal.confidence === 'low',
  );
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
  if (financeReviewRequired && !hasFinanceValidatedClaim(item, hasWeakSignal, hasUnreadyClaim)) {
    return 'financeReviewPending';
  }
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

function requiresFinanceReview(
  item: IncrementalValueItem,
  topicKeys: SupplyChainMaterialReadinessTopicKey[],
  corpus: string,
) {
  if (!topicKeys.some(isFinanceSensitiveTopic)) {
    return false;
  }
  if (topicKeys.includes('workingCapitalExposure')) {
    return true;
  }
  const financeOutcomeIds = new Set([
    'outcome-working-capital-released',
    'outcome-inventory-carrying-cost-reduction',
    'outcome-mrb-inventory-reduction',
    'outcome-bfe-visibility-control',
  ]);
  const financeIndicatorIds = new Set([
    'indicator-inventory-buffer-days',
    'indicator-mrb-inventory-value',
    'indicator-aged-mrb-over-90',
    'indicator-aged-mrb-over-180',
    'indicator-bfe-status-visibility',
  ]);
  if (
    (item.contributionClaims ?? []).some(
      (claim) =>
        financeOutcomeIds.has(claim.outcomeMetricId) ||
        (claim.leadingIndicatorIds ?? []).some((id) => financeIndicatorIds.has(id)) ||
        claim.contributionType === 'working_capital_release' ||
        claim.forecastedImpact?.estimateType === 'finance_reviewed',
    )
  ) {
    return true;
  }
  return [
    'finance',
    'working capital',
    'working-capital',
    'capital release',
    'carrying cost',
    'inventory exposure',
    'inventory buffer',
    'excess inventory',
    'released value',
    'mrb inventory',
    'bfe value',
  ].some((phrase) => containsPhrase(corpus, phrase));
}

function hasFinanceValidatedClaim(
  item: IncrementalValueItem,
  hasWeakSignal: boolean,
  hasUnreadyClaim: boolean,
) {
  if (hasWeakSignal || hasUnreadyClaim) {
    return false;
  }
  const claims = item.contributionClaims ?? [];
  const signals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const hasValidatedStatus = claims.some((claim) =>
    ['realized', 'validated', 'partially_realized'].includes(claim.realizationStatus),
  );
  const hasFinanceSource = signals.some((signal) => {
    const sourceText = normalizeSearchText([
      signal.sourceSystem,
      signal.sourceLabel,
      signal.signalName,
      signal.signalSummary,
      signal.notes,
    ]);
    return (
      signal.sourceSystem === 'Finance Validation' ||
      signal.sourceSystem === 'Finance' ||
      containsPhrase(sourceText, 'finance validation') ||
      containsPhrase(sourceText, 'finance validated')
    );
  });
  return hasValidatedStatus && hasFinanceSource;
}

function rollupEvidenceState(
  relatedValueItems: SupplyChainMaterialValueItem[],
): SupplyChainMaterialReadinessEvidenceState {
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
  if (states.includes('financeReviewPending')) {
    return 'financeReviewPending';
  }
  if (states.includes('forecast')) {
    return 'forecast';
  }
  return 'validated';
}

function rollupNextProofStep(
  relatedValueItems: SupplyChainMaterialValueItem[],
  primaryTopic: SupplyChainMaterialReadinessTopic,
) {
  const weakest = relatedValueItems.find((item) =>
    ['evidenceNeeded', 'needsValidation', 'financeReviewPending', 'forecast'].includes(
      item.evidenceState,
    ),
  );
  if (weakest) {
    return weakest.nextProofStep;
  }
  if (relatedValueItems.length) {
    return 'Keep supply and material readiness proof current for the next operating review.';
  }
  return `Attach a dated proof point that shows how this initiative ${primaryTopic.reason.toLowerCase()}.`;
}

function itemNextProofStep(
  item: IncrementalValueItem,
  evidenceState: SupplyChainMaterialReadinessEvidenceState,
  primaryTopic?: SupplyChainMaterialReadinessTopic,
) {
  const explicitStep = (item.contributionClaims ?? [])
    .flatMap((claim) => claim.evidenceSignals ?? [])
    .map((signal) => signal.nextProofStep)
    .find((step): step is string => Boolean(step?.trim()));
  if (explicitStep) {
    return explicitStep;
  }
  if (evidenceState === 'financeReviewPending') {
    return 'Keep inventory or working-capital exposure forecast-labeled until Finance validates the source evidence.';
  }
  if (evidenceState === 'evidenceNeeded') {
    return `Attach source evidence showing this proof point ${primaryTopic?.reason.toLowerCase() ?? 'supports supply and material readiness'}.`;
  }
  if (evidenceState === 'needsValidation') {
    return 'Validate attribution and evidence strength before using this in a supply/material readiness brief.';
  }
  if (evidenceState === 'forecast') {
    return 'Confirm forecast assumptions with dated material, supplier, inventory, or finance-review evidence.';
  }
  return 'Keep source evidence refreshed for the next supply/material readiness review.';
}

export function supplyChainMaterialEvidenceStateLabel(
  state: SupplyChainMaterialReadinessEvidenceState,
  topic?: Pick<SupplyChainMaterialReadinessTopic, 'evidenceSubject'>,
) {
  return evidenceLabel(state, topic);
}

function evidenceLabel(
  state: SupplyChainMaterialReadinessEvidenceState,
  topic?: Pick<SupplyChainMaterialReadinessTopic, 'evidenceSubject'>,
) {
  const subject = topic?.evidenceSubject ?? 'material readiness contribution';
  const labels: Record<SupplyChainMaterialReadinessEvidenceState, string> = {
    validated: `Operationally evidenced: ${subject}`,
    forecast: `Forecast: ${subject}`,
    financeReviewPending: `Finance review pending: ${subject}`,
    needsValidation: `Needs validation: ${subject}`,
    evidenceNeeded: `Needs evidence: ${subject}`,
  };
  return labels[state];
}

function isFinanceSensitiveTopic(key: SupplyChainMaterialReadinessTopicKey) {
  return [
    'inventoryExposure',
    'workingCapitalExposure',
    'mrbAging',
    'bfeMaterialReleaseReadiness',
  ].includes(key);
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

function totalScore(scores: Map<SupplyChainMaterialReadinessTopicKey, number>) {
  let total = 0;
  for (const score of scores.values()) {
    total += score;
  }
  return total;
}

function stateOrder(state: SupplyChainMaterialReadinessEvidenceState) {
  return {
    evidenceNeeded: 1,
    needsValidation: 2,
    financeReviewPending: 3,
    forecast: 4,
    validated: 5,
  }[state];
}

function topicOrder(key: SupplyChainMaterialReadinessTopicKey) {
  return TOPICS.findIndex((topic) => topic.key === key);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
