import {
  getBriefingReadiness,
  leadingIndicatorById,
  outcomeMetricById,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type Program,
  type ValueCategory,
  type ValueItemContributionClaim,
  type ValueSubType,
} from '@value-trak/types';
import { normalizeSearchText } from './search/local-search';

export type QualityReworkSignal =
  | 'inspection_readiness'
  | 'escape_risk'
  | 'rework_reduction'
  | 'nonconformance_disposition'
  | 'quality_gate_closure'
  | 'first_pass_yield_support'
  | 'scrap_risk_visibility';

export type QualityReworkReadinessLabel =
  | 'Forecast'
  | 'Operationally evidenced'
  | 'Needs validation'
  | 'Needs evidence'
  | 'Ready to brief';

export type QualityReworkReadinessRollup = {
  isRelevant: boolean;
  signals: QualityReworkSignal[];
  label: string;
  summary: string;
  evidenceNeed: string;
  readinessLabel: QualityReworkReadinessLabel;
  matchedReasons: string[];
  relatedValueItemIds: string[];
};

export type QualityReworkReadinessInput = {
  initiative: Initiative;
  valueItems: IncrementalValueItem[];
  program?: Program;
  area?: BusinessArea;
  categoryById?: ReadonlyMap<string, ValueCategory>;
  subTypeById?: ReadonlyMap<string, ValueSubType>;
  kpiById?: ReadonlyMap<string, Kpi>;
};

type SignalDefinition = {
  signal: QualityReworkSignal;
  label: string;
  reason: string;
  evidenceSubject: string;
  terms: string[];
  contextualTerms?: Array<{ term: string; context: string[]; label: string }>;
  outcomeIds?: string[];
  indicatorIds?: string[];
};

type SignalScore = {
  definition: SignalDefinition;
  score: number;
  matchedTerms: Set<string>;
  relatedValueItemIds: Set<string>;
};

type TextCorpus = {
  operationalText: string;
  sourceText: string;
};

const SIGNAL_DEFINITIONS: readonly SignalDefinition[] = [
  {
    signal: 'inspection_readiness',
    label: 'Inspection readiness',
    reason: 'Improves visibility into inspection readiness',
    evidenceSubject: 'inspection readiness',
    terms: [
      'inspection hold',
      'inspection closure',
      'inspection closeout',
      'inspection backlog',
      'inspection readiness',
      'inspection package',
      'final inspection',
    ],
    indicatorIds: [
      'indicator-inspection-package-readiness',
      'indicator-closeout-record-completeness',
    ],
  },
  {
    signal: 'escape_risk',
    label: 'Escape risk',
    reason: 'Helps reduce risk around quality escape containment',
    evidenceSubject: 'quality escape risk',
    terms: [
      'quality escape',
      'escape containment',
      'defect escape',
      'defect containment',
      'containment',
      'containment action',
      'corrective action',
      'repeat defect',
    ],
    outcomeIds: ['outcome-cost-of-poor-quality', 'outcome-first-pass-yield'],
    indicatorIds: ['indicator-repeat-process-error-count'],
  },
  {
    signal: 'rework_reduction',
    label: 'Rework reduction',
    reason: 'Supports rework risk reduction',
    evidenceSubject: 'rework risk',
    terms: [
      'rework',
      'rework reduction',
      'rework risk',
      'rework closure',
      'repair loop',
      'repair loops',
      'repeated defect correction',
      'repeat defect correction',
    ],
    outcomeIds: ['outcome-rework-scrap-reduction'],
    indicatorIds: ['indicator-repeat-process-error-count'],
  },
  {
    signal: 'nonconformance_disposition',
    label: 'Nonconformance disposition',
    reason: 'Improves visibility into nonconformance disposition',
    evidenceSubject: 'nonconformance disposition',
    terms: [
      'nonconformance',
      'non conformance',
      'ncr',
      'mrb',
      'mrb disposition',
      'material review board',
      'nonconformance disposition',
      'ncr disposition',
      'quality disposition',
      'defect disposition',
    ],
    contextualTerms: [
      {
        term: 'disposition',
        context: ['nonconformance', 'non conformance', 'ncr', 'mrb', 'quality', 'defect'],
        label: 'quality disposition',
      },
    ],
    outcomeIds: ['outcome-mrb-inventory-reduction'],
    indicatorIds: ['indicator-mrb-disposition-cycle-time'],
  },
  {
    signal: 'quality_gate_closure',
    label: 'Quality gate closure',
    reason: 'Supports quality gate closure',
    evidenceSubject: 'quality gate closure',
    terms: [
      'quality gate',
      'quality gate closure',
      'inspection gate',
      'release gate',
      'gate closure',
      'quality closure',
      'quality blocker',
      'quality blockers',
    ],
    contextualTerms: [
      {
        term: 'closure',
        context: ['quality', 'inspection', 'gate', 'release'],
        label: 'quality closure',
      },
    ],
    outcomeIds: ['outcome-completion-readiness'],
    indicatorIds: [
      'indicator-closeout-record-completeness',
      'indicator-inspection-package-readiness',
    ],
  },
  {
    signal: 'first_pass_yield_support',
    label: 'First-pass-yield support',
    reason: 'Supports first-pass-yield visibility',
    evidenceSubject: 'first-pass-yield visibility',
    terms: [
      'first pass yield',
      'first pass yield support',
      'first pass yield visibility',
      'fpy',
      'defect prevention',
      'right first time',
      'right first-time',
      'right-first-time',
    ],
    outcomeIds: ['outcome-first-pass-yield'],
    indicatorIds: [
      'indicator-repeat-process-error-count',
      'indicator-routing-clarification-issue-rate',
      'indicator-work-instruction-revision-aging',
      'indicator-inspection-package-readiness',
    ],
  },
  {
    signal: 'scrap_risk_visibility',
    label: 'Scrap risk visibility',
    reason: 'Improves visibility into scrap risk',
    evidenceSubject: 'scrap risk',
    terms: [
      'scrap',
      'scrap risk',
      'scrap visibility',
      'rejection',
      'rejections',
      'material loss',
      'material losses',
      'defect driven waste',
      'defect-driven waste',
      'defect waste',
    ],
    outcomeIds: ['outcome-rework-scrap-reduction', 'outcome-cost-of-poor-quality'],
  },
] as const;

const SOURCE_CONTEXT_TERMS = [
  'qms',
  'quality inspection',
  'mrb system',
  'inspection record',
  'nonconformance record',
] as const;

const EMPTY_ROLLUP: QualityReworkReadinessRollup = {
  isRelevant: false,
  signals: [],
  label: 'No quality / rework signal',
  summary:
    'No operational quality, rework, or escape-risk signal is visible from current value proof.',
  evidenceNeed: 'Evidence: QMS inspection record or MRB disposition aging needed.',
  readinessLabel: 'Needs evidence',
  matchedReasons: [],
  relatedValueItemIds: [],
};

export function deriveQualityReworkReadiness(
  input: QualityReworkReadinessInput,
): QualityReworkReadinessRollup {
  const aggregateScores = new Map<QualityReworkSignal, SignalScore>();
  const initiativeCorpus = buildInitiativeCorpus(input);
  mergeScores(aggregateScores, scoreSignals(initiativeCorpus.operationalText));

  const valueMatches = input.valueItems
    .map((item) => {
      const corpus = buildValueItemCorpus(item, input);
      const scores = scoreSignals(corpus.operationalText, item);
      return {
        item,
        corpus,
        scores,
        totalScore: totalScore(scores),
      };
    })
    .filter((match) => match.totalScore > 0);

  for (const match of valueMatches) {
    mergeScores(aggregateScores, match.scores);
  }

  const sortedScores = sortedSignalScores(aggregateScores);
  if (!sortedScores.length) {
    return emptyQualityReworkReadiness();
  }

  const relatedValueItemIds = orderedRelatedValueItemIds(input.valueItems, sortedScores);
  const relatedValueItems = input.valueItems.filter((item) =>
    relatedValueItemIds.includes(item.id),
  );
  const sourceMatches = sourceContextMatches([
    initiativeCorpus.sourceText,
    ...valueMatches.map((match) => match.corpus.sourceText),
  ]);
  const readinessLabel = readinessLabelFor(relatedValueItems);

  return {
    isRelevant: true,
    signals: sortedScores.map((score) => score.definition.signal),
    label: sortedScores[0].definition.reason,
    summary: summaryFor(sortedScores, relatedValueItemIds.length),
    evidenceNeed: evidenceNeedFor(readinessLabel, sortedScores),
    readinessLabel,
    matchedReasons: matchedReasonsFor(sortedScores, sourceMatches),
    relatedValueItemIds,
  };
}

export function qualityReworkReadinessLabel(state: QualityReworkReadinessLabel) {
  return state;
}

function buildInitiativeCorpus(input: QualityReworkReadinessInput): TextCorpus {
  const { initiative, program, area } = input;
  return {
    operationalText: normalizeSearchText([
      program?.name,
      program?.objective,
      program?.description,
      program?.strategicTheme,
      initiative.title,
      initiative.shortTitle,
      initiative.description,
      initiative.beneficiarySummary,
      initiative.sponsorName,
      initiative.status,
      initiative.initiativeType,
      area?.name,
      area?.description,
    ]),
    sourceText: '',
  };
}

function buildValueItemCorpus(
  item: IncrementalValueItem,
  input: QualityReworkReadinessInput,
): TextCorpus {
  const category = item.valueCategory ?? input.categoryById?.get(item.valueCategoryId);
  const subType = item.valueSubType ?? input.subTypeById?.get(item.valueSubTypeId ?? '');
  const kpis = [
    ...(item.linkedKPIs ?? []),
    ...(item.kpiIds ?? [])
      .map((id) => input.kpiById?.get(id))
      .filter((kpi): kpi is Kpi => Boolean(kpi)),
  ];
  const claims = item.contributionClaims ?? [];
  return {
    operationalText: normalizeSearchText([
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
      kpis.map(kpiText),
      claims.map(claimOperationalText),
    ]),
    sourceText: normalizeSearchText(claims.map(claimSourceText)),
  };
}

function kpiText(kpi: Kpi) {
  return [
    kpi.kpiKey,
    kpi.kpiName,
    kpi.description,
    kpi.businessCapability,
    kpi.executiveFamily,
    kpi.operationalDomain,
    kpi.measureCategory,
    kpi.primaryMeasureName,
    kpi.operationalImpactMeasure?.name,
  ].join(' ');
}

function claimOperationalText(claim: ValueItemContributionClaim) {
  const outcome = outcomeMetricById(claim.outcomeMetricId);
  return [
    claim.claimSummary,
    claim.valueHypothesis,
    claim.leadershipInterpretation,
    claim.contributionType,
    claim.attributionStrength,
    claim.realizationStatus,
    claim.assumptionNotes,
    claim.dependencyNotes,
    claim.reviewNotes,
    claim.forecastedImpact?.displayValue,
    claim.forecastedImpact?.assumption,
    claim.forecastedImpact?.estimateType,
    outcome?.name,
    outcome?.description,
    outcome?.systemOfRecord,
    ...(claim.leadingIndicatorIds ?? []).map((id) => {
      const indicator = leadingIndicatorById(id);
      return [indicator?.name, indicator?.description, indicator?.typicalSourceSystem].join(' ');
    }),
    ...(claim.evidenceSignals ?? []).map((signal) =>
      [
        signal.signalName,
        signal.signalSummary,
        signal.displayValue,
        signal.displayDelta,
        signal.operationalUnit,
        signal.site,
        signal.plant,
        signal.productionLine,
        signal.manufacturingCell,
        signal.productFamily,
        signal.reviewOwner,
        signal.nextProofStep,
        signal.notes,
      ].join(' '),
    ),
  ].join(' ');
}

function claimSourceText(claim: ValueItemContributionClaim) {
  return (claim.evidenceSignals ?? [])
    .map((signal) => [signal.sourceLabel, signal.sourceSystem].join(' '))
    .join(' ');
}

function scoreSignals(corpus: string, item?: IncrementalValueItem) {
  const scores = new Map<QualityReworkSignal, SignalScore>();
  for (const definition of SIGNAL_DEFINITIONS) {
    const matchedTerms = new Set<string>();
    let score = 0;
    for (const term of definition.terms) {
      if (containsPhrase(corpus, term)) {
        matchedTerms.add(term);
        score += 3;
      }
    }
    for (const contextual of definition.contextualTerms ?? []) {
      if (
        containsPhrase(corpus, contextual.term) &&
        contextual.context.some((contextTerm) => containsPhrase(corpus, contextTerm))
      ) {
        matchedTerms.add(contextual.label);
        score += 2;
      }
    }
    for (const outcomeId of definition.outcomeIds ?? []) {
      const outcome = outcomeMetricById(outcomeId);
      if (outcome && (containsPhrase(corpus, outcome.name) || containsPhrase(corpus, outcome.id))) {
        matchedTerms.add(outcome.name);
        score += 4;
      }
    }
    for (const indicatorId of definition.indicatorIds ?? []) {
      const indicator = leadingIndicatorById(indicatorId);
      if (
        indicator &&
        (containsPhrase(corpus, indicator.name) || containsPhrase(corpus, indicator.id))
      ) {
        matchedTerms.add(indicator.name);
        score += 5;
      }
    }
    if (score > 0) {
      scores.set(definition.signal, {
        definition,
        score,
        matchedTerms,
        relatedValueItemIds: new Set(item ? [item.id] : []),
      });
    }
  }
  return scores;
}

function mergeScores(
  target: Map<QualityReworkSignal, SignalScore>,
  source: Map<QualityReworkSignal, SignalScore>,
) {
  for (const [signal, score] of source) {
    const current = target.get(signal);
    if (!current) {
      target.set(signal, {
        ...score,
        matchedTerms: new Set(score.matchedTerms),
        relatedValueItemIds: new Set(score.relatedValueItemIds),
      });
      continue;
    }
    current.score += score.score;
    for (const term of score.matchedTerms) {
      current.matchedTerms.add(term);
    }
    for (const id of score.relatedValueItemIds) {
      current.relatedValueItemIds.add(id);
    }
  }
}

function sortedSignalScores(scores: Map<QualityReworkSignal, SignalScore>) {
  return Array.from(scores.values()).sort(
    (a, b) =>
      b.score - a.score || signalOrder(a.definition.signal) - signalOrder(b.definition.signal),
  );
}

function orderedRelatedValueItemIds(
  valueItems: IncrementalValueItem[],
  scores: readonly SignalScore[],
) {
  const matchedIds = new Set(scores.flatMap((score) => Array.from(score.relatedValueItemIds)));
  return valueItems.map((item) => item.id).filter((id) => matchedIds.has(id));
}

function readinessLabelFor(valueItems: IncrementalValueItem[]): QualityReworkReadinessLabel {
  if (!valueItems.length) {
    return 'Needs evidence';
  }
  const claims = valueItems.flatMap((item) => item.contributionClaims ?? []);
  const evidenceSignals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const hasEvidence =
    valueItems.some((item) => Boolean(item.evidenceSummary?.trim())) || evidenceSignals.length > 0;
  if (!hasEvidence) {
    return 'Needs evidence';
  }
  const hasWeakEvidence =
    evidenceSignals.some(
      (signal) =>
        signal.evidenceStrength === 'weak' ||
        signal.confidence === 'low' ||
        signal.freshness === 'stale',
    ) || claims.some((claim) => claim.confidence === 'low');
  const hasReadinessGap = claims.some((claim) =>
    ['at_risk', 'needs_evidence', 'needs_revision', 'not_ready'].includes(
      getBriefingReadiness(claim),
    ),
  );
  if (hasWeakEvidence || hasReadinessGap) {
    return 'Needs validation';
  }
  const hasActualStatus = claims.some((claim) =>
    ['validated', 'realized', 'partially_realized'].includes(claim.realizationStatus),
  );
  const hasObservedEvidence = evidenceSignals.some(
    (signal) =>
      ['measured', 'observed_outcome_signal', 'realization_review'].includes(signal.evidenceType) &&
      signal.evidenceStrength !== 'weak' &&
      signal.confidence !== 'low',
  );
  if (hasActualStatus && hasObservedEvidence) {
    return 'Operationally evidenced';
  }
  if (hasActualStatus) {
    return 'Ready to brief';
  }
  if (
    claims.some((claim) =>
      ['forecasted', 'planned', 'hypothesized', 'in_progress'].includes(claim.realizationStatus),
    )
  ) {
    return 'Forecast';
  }
  return 'Needs validation';
}

function summaryFor(scores: readonly SignalScore[], relatedValueItemCount: number) {
  const signalText = formatList(
    scores.slice(0, 3).map((score) => score.definition.label.toLowerCase()),
  );
  if (relatedValueItemCount > 0) {
    return `${relatedValueItemCount} proof point${
      relatedValueItemCount === 1 ? '' : 's'
    } support quality/rework risk review through ${signalText}.`;
  }
  return `Roadmap text indicates quality/rework relevance through ${signalText}; add dated proof before briefing.`;
}

function evidenceNeedFor(
  readinessLabel: QualityReworkReadinessLabel,
  scores: readonly SignalScore[],
) {
  if (
    scores.some((score) => score.definition.signal === 'first_pass_yield_support') &&
    !['Operationally evidenced', 'Ready to brief'].includes(readinessLabel)
  ) {
    return 'Evidence: FPY support signal only; do not claim FPY movement without validated measure evidence.';
  }
  if (readinessLabel === 'Operationally evidenced') {
    return 'Evidence: operational proof exists; validate freshness before executive briefing.';
  }
  if (readinessLabel === 'Ready to brief') {
    return 'Evidence: inspection/MRB proof is ready to support briefing.';
  }
  if (readinessLabel === 'Forecast') {
    return 'Evidence: forecast only; refresh QMS/MRB proof before briefing as observed value.';
  }
  if (readinessLabel === 'Needs validation') {
    return 'Evidence: forecast only; refresh QMS/MRB proof before briefing as observed value.';
  }
  return 'Evidence: QMS inspection record or MRB disposition aging needed.';
}

function matchedReasonsFor(scores: readonly SignalScore[], sourceMatches: string[]) {
  const reasons = scores.map((score) => {
    const terms = Array.from(score.matchedTerms)
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 4);
    const suffix = terms.length ? `: ${terms.join(', ')}` : '';
    return `${score.definition.reason}${suffix}.`;
  });
  if (sourceMatches.length) {
    reasons.push(`Source cue available after operational match: ${sourceMatches.join(', ')}.`);
  }
  return reasons;
}

function sourceContextMatches(corpusParts: readonly string[]) {
  const corpus = corpusParts.join(' ');
  return SOURCE_CONTEXT_TERMS.filter((term) => containsPhrase(corpus, term)).map(sourceTermLabel);
}

function sourceTermLabel(term: (typeof SOURCE_CONTEXT_TERMS)[number]) {
  const labels: Record<(typeof SOURCE_CONTEXT_TERMS)[number], string> = {
    qms: 'QMS',
    'quality inspection': 'Quality Inspection',
    'mrb system': 'MRB System',
    'inspection record': 'inspection record',
    'nonconformance record': 'nonconformance record',
  };
  return labels[term];
}

function emptyQualityReworkReadiness(): QualityReworkReadinessRollup {
  return {
    ...EMPTY_ROLLUP,
    signals: [],
    matchedReasons: [],
    relatedValueItemIds: [],
  };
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

function totalScore(scores: Map<QualityReworkSignal, SignalScore>) {
  let total = 0;
  for (const score of scores.values()) {
    total += score.score;
  }
  return total;
}

function signalOrder(signal: QualityReworkSignal) {
  return SIGNAL_DEFINITIONS.findIndex((definition) => definition.signal === signal);
}

function formatList(values: string[]) {
  if (values.length <= 1) {
    return values[0] ?? 'quality/rework risk';
  }
  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`;
  }
  return `${values.slice(0, -1).join(', ')}, and ${values[values.length - 1]}`;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
