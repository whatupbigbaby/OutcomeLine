import {
  getBriefingReadiness,
  leadingIndicatorById,
  outcomeMetricById,
  type EvidenceSignal,
  type IncrementalValueItem,
  type ValueItemContributionClaim,
} from '@value-trak/types';
import { normalizeSearchText } from './search/local-search';

export type FinanceConfidenceState =
  | 'financiallyValidated'
  | 'financeReviewedForecast'
  | 'operationallyEvidenced'
  | 'forecastHypothesis'
  | 'needsValidation'
  | 'needsEvidence'
  | 'doNotClaimYet'
  | 'notFinancialOperationalOnly';

export type FinanceConfidenceTone =
  | 'validated'
  | 'forecast'
  | 'evidence'
  | 'validation'
  | 'quiet';

export type FinanceConfidenceSummary = {
  state: FinanceConfidenceState;
  label: string;
  tone: FinanceConfidenceTone;
  isFinanciallyRelevant: boolean;
  showOnInitiativeCard: boolean;
  summary: string;
  claimLanguage: string;
  proofNeeded: string;
  nextProofStep: string;
  relatedValueItemIds: string[];
  evidenceSignalIds: string[];
  financialClaimCount: number;
};

export type InitiativeFinanceConfidenceInput = {
  valueItems: readonly IncrementalValueItem[];
  contextText?: readonly string[];
};

type ItemFinanceFacts = {
  item: IncrementalValueItem;
  claims: readonly ValueItemContributionClaim[];
  signals: readonly EvidenceSignal[];
  isFinanciallyRelevant: boolean;
  financialClaimCount: number;
  hasEvidence: boolean;
  hasFinanceSource: boolean;
  hasWeakEvidence: boolean;
  hasUnreadyClaim: boolean;
  hasFinanceReviewedForecast: boolean;
  hasValidatedFinancialClaim: boolean;
  hasRealizedOperationalProof: boolean;
  hasForecastPosture: boolean;
};

type RollupStateDefinition = {
  state: FinanceConfidenceState;
  priority: number;
};

const STATE_LABELS: Record<FinanceConfidenceState, string> = {
  financiallyValidated: 'Financially validated',
  financeReviewedForecast: 'Finance-reviewed forecast',
  operationallyEvidenced: 'Operationally evidenced',
  forecastHypothesis: 'Forecast hypothesis',
  needsValidation: 'Needs validation',
  needsEvidence: 'Needs evidence',
  doNotClaimYet: 'Do not claim yet',
  notFinancialOperationalOnly: 'Not financial / operational value only',
};

const STATE_TONES: Record<FinanceConfidenceState, FinanceConfidenceTone> = {
  financiallyValidated: 'validated',
  financeReviewedForecast: 'forecast',
  operationallyEvidenced: 'evidence',
  forecastHypothesis: 'forecast',
  needsValidation: 'validation',
  needsEvidence: 'validation',
  doNotClaimYet: 'quiet',
  notFinancialOperationalOnly: 'quiet',
};

const ROLLUP_PRIORITY: RollupStateDefinition[] = [
  { state: 'needsEvidence', priority: 0 },
  { state: 'needsValidation', priority: 1 },
  { state: 'forecastHypothesis', priority: 2 },
  { state: 'financeReviewedForecast', priority: 3 },
  { state: 'operationallyEvidenced', priority: 4 },
  { state: 'financiallyValidated', priority: 5 },
];

const FINANCIAL_CONTRIBUTION_TYPES = new Set([
  'cost_avoidance',
  'working_capital_release',
]);

const FINANCIAL_OUTCOME_IDS = new Set([
  'outcome-working-capital-released',
  'outcome-inventory-carrying-cost-reduction',
  'outcome-mrb-inventory-reduction',
  'outcome-bfe-visibility-control',
  'outcome-quality-cost-reduction',
  'outcome-scrap-rework-cost-reduction',
  'outcome-operating-cost-reduction',
]);

const FINANCIAL_INDICATOR_IDS = new Set([
  'indicator-inventory-buffer-days',
  'indicator-mrb-inventory-value',
  'indicator-aged-mrb-over-90',
  'indicator-aged-mrb-over-180',
  'indicator-bfe-status-visibility',
  'indicator-inventory-value',
  'indicator-scrap-cost',
  'indicator-rework-cost',
]);

const FINANCIAL_UNIT_PREFIXES = ['dollars', 'inventory_value', 'scrap_dollars', 'rework_dollars'];
const FINANCIAL_UNIT_VALUES = new Set(['mrb_value', 'bfe_value']);

const FINANCIAL_TERMS = [
  'finance',
  'financial',
  'financial benefit',
  'finance validation',
  'finance reviewed',
  'finance-reviewed',
  'savings',
  'saving',
  'cost savings',
  'cost avoidance',
  'avoided cost',
  'cost reduction',
  'dollars',
  'dollar',
  '$',
  'working capital',
  'working-capital',
  'capital release',
  'inventory exposure',
  'inventory value',
  'carrying cost',
  'released value',
  'cash release',
  'mrb value',
  'bfe value',
  'scrap dollars',
  'rework dollars',
];

export function financeConfidenceForInitiative(
  input: InitiativeFinanceConfidenceInput,
): FinanceConfidenceSummary {
  const itemSummaries = input.valueItems.map((item) => financeConfidenceForValueItem(item));
  const relevantSummaries = itemSummaries.filter((summary) => summary.isFinanciallyRelevant);
  const contextRelevant = contextHasFinancialLanguage(input.contextText ?? []);
  if (!input.valueItems.length) {
    return summaryForState(contextRelevant ? 'doNotClaimYet' : 'notFinancialOperationalOnly', {
      isFinanciallyRelevant: contextRelevant,
      showOnInitiativeCard: contextRelevant,
      summary: contextRelevant
        ? 'Financial value language is present, but no dated proof point is attached yet.'
        : 'Operational value only; no financial benefit claim is shown.',
      claimLanguage: contextRelevant
        ? 'Do not claim financial value until an Incremental Value Item, evidence, and validation path are attached.'
        : 'No financial claim is being made.',
      proofNeeded: contextRelevant
        ? 'Capture a proof point with source evidence before briefing any financial claim.'
        : 'No finance validation needed unless a financial benefit is introduced.',
      nextProofStep: contextRelevant
        ? 'Add the first proof point and attach the source evidence before claiming benefit.'
        : 'Keep operational proof current.',
    });
  }

  if (!relevantSummaries.length) {
    return summaryForState('notFinancialOperationalOnly', {
      isFinanciallyRelevant: false,
      summary: 'Operational value only; no financial benefit claim is shown.',
      claimLanguage: 'No financial claim is being made.',
      proofNeeded: 'No finance validation needed unless a financial benefit is introduced.',
      nextProofStep: 'Keep operational proof current.',
    });
  }

  const selectedState = strongestCautionState(relevantSummaries.map((summary) => summary.state));
  const relatedValueItemIds = uniqueStrings(
    relevantSummaries.flatMap((summary) => summary.relatedValueItemIds),
  );
  const evidenceSignalIds = uniqueStrings(
    relevantSummaries.flatMap((summary) => summary.evidenceSignalIds),
  );
  const financialClaimCount = relevantSummaries.reduce(
    (total, summary) => total + summary.financialClaimCount,
    0,
  );
  return summaryForState(selectedState, {
    isFinanciallyRelevant: true,
    showOnInitiativeCard: true,
    relatedValueItemIds,
    evidenceSignalIds,
    financialClaimCount,
  });
}

export function financeConfidenceForValueItem(
  item: IncrementalValueItem,
): FinanceConfidenceSummary {
  const facts = financeFactsForItem(item);
  if (!facts.isFinanciallyRelevant) {
    return summaryForState('notFinancialOperationalOnly', {
      isFinanciallyRelevant: false,
      relatedValueItemIds: [item.id],
      evidenceSignalIds: facts.signals.map((signal) => signal.id),
      financialClaimCount: facts.financialClaimCount,
      summary: 'Operational value only; no financial benefit claim is shown.',
      claimLanguage: 'No financial claim is being made.',
      proofNeeded: 'No finance validation needed unless a financial benefit is introduced.',
      nextProofStep: 'Keep operational proof current.',
    });
  }

  let state: FinanceConfidenceState;
  if (!facts.hasEvidence || !facts.claims.length) {
    state = 'needsEvidence';
  } else if (facts.hasWeakEvidence || facts.hasUnreadyClaim) {
    state = 'needsValidation';
  } else if (facts.hasValidatedFinancialClaim) {
    state = 'financiallyValidated';
  } else if (facts.hasFinanceReviewedForecast) {
    state = 'financeReviewedForecast';
  } else if (facts.hasRealizedOperationalProof) {
    state = 'operationallyEvidenced';
  } else if (facts.hasForecastPosture) {
    state = 'forecastHypothesis';
  } else {
    state = 'needsValidation';
  }

  return summaryForState(state, {
    isFinanciallyRelevant: true,
    showOnInitiativeCard: true,
    relatedValueItemIds: [item.id],
    evidenceSignalIds: facts.signals.map((signal) => signal.id),
    financialClaimCount: facts.financialClaimCount,
  });
}

function financeFactsForItem(item: IncrementalValueItem): ItemFinanceFacts {
  const claims = item.contributionClaims ?? [];
  const signals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const corpus = financeCorpusForItem(item);
  const financialClaims = claims.filter((claim) => claimIsFinancial(claim));
  const isFinanciallyRelevant =
    financialClaims.length > 0 ||
    signals.some(signalHasFinanceSource) ||
    FINANCIAL_TERMS.some((term) => containsPhrase(corpus, term));
  const hasEvidence = Boolean(item.evidenceSummary?.trim()) || signals.length > 0;
  const hasFinanceSource = signals.some(signalHasFinanceSource);
  const hasWeakEvidence = signals.some(
    (signal) =>
      signal.confidence === 'low' ||
      signal.evidenceStrength === 'weak' ||
      signal.freshness === 'stale',
  );
  const hasUnreadyClaim = claims.some((claim) => {
    const readiness = getBriefingReadiness(claim);
    return (
      (readiness === 'needs_evidence' && !hasEvidence) ||
      ['at_risk', 'not_ready'].includes(readiness) ||
      (readiness === 'needs_revision' && !claim.forecastedImpact) ||
      claim.attributionStrength === 'unknown' ||
      claim.confidence === 'low'
    );
  });
  const hasFinanceReviewedForecast = claims.some(
    (claim) =>
      claimIsFinancial(claim) &&
      (claim.forecastedImpact?.estimateType === 'finance_reviewed' || hasFinanceSource) &&
      !['validated'].includes(claim.realizationStatus),
  );
  const hasValidatedFinancialClaim = claims.some(
    (claim) =>
      claimIsFinancial(claim) &&
      claim.realizationStatus === 'validated' &&
      hasFinanceSource &&
      !hasWeakEvidence,
  );
  const hasRealizedOperationalProof = claims.some(
    (claim) =>
      claimIsFinancial(claim) &&
      ['realized', 'partially_realized'].includes(claim.realizationStatus) &&
      hasEvidence,
  );
  const hasForecastPosture =
    claims.length === 0 ||
    claims.some(
      (claim) =>
        claimIsFinancial(claim) &&
        (claim.forecastedImpact ||
          ['hypothesized', 'planned', 'forecasted', 'in_progress'].includes(
            claim.realizationStatus,
          )),
    );

  return {
    item,
    claims,
    signals,
    isFinanciallyRelevant,
    financialClaimCount: financialClaims.length,
    hasEvidence,
    hasFinanceSource,
    hasWeakEvidence,
    hasUnreadyClaim,
    hasFinanceReviewedForecast,
    hasValidatedFinancialClaim,
    hasRealizedOperationalProof,
    hasForecastPosture,
  };
}

function claimIsFinancial(claim: ValueItemContributionClaim) {
  if (FINANCIAL_CONTRIBUTION_TYPES.has(claim.contributionType)) {
    return true;
  }
  if (FINANCIAL_OUTCOME_IDS.has(claim.outcomeMetricId)) {
    return true;
  }
  const outcome = outcomeMetricById(claim.outcomeMetricId);
  if (
    outcome?.businessCapability === 'finance_working_capital' ||
    unitIsFinancial(outcome?.unitOfMeasure)
  ) {
    return true;
  }
  if (
    (claim.leadingIndicatorIds ?? []).some((indicatorId) => {
      const indicator = leadingIndicatorById(indicatorId);
      return (
        FINANCIAL_INDICATOR_IDS.has(indicatorId) ||
        indicator?.businessCapability === 'finance_working_capital' ||
        unitIsFinancial(indicator?.unitOfMeasure)
      );
    })
  ) {
    return true;
  }
  const forecast = claim.forecastedImpact;
  const rawClaimText = [
    claim.claimSummary,
    claim.valueHypothesis,
    claim.leadershipInterpretation,
    claim.forecastedImpact?.displayValue,
    claim.forecastedImpact?.assumption,
    claim.assumptionNotes,
    claim.reviewNotes,
  ]
    .filter(Boolean)
    .join(' ');
  if (rawClaimText.includes('$')) {
    return true;
  }
  if (
    forecast &&
    (unitIsFinancial(forecast.unitOfMeasure) ||
      FINANCIAL_TERMS.some((term) =>
        containsPhrase(normalizeSearchText([forecast.displayValue, forecast.assumption]), term),
      ))
  ) {
    return true;
  }
  return FINANCIAL_TERMS.some((term) =>
    containsPhrase(
      normalizeSearchText([
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        claim.assumptionNotes,
        claim.reviewNotes,
      ]),
      term,
    ),
  );
}

function financeCorpusForItem(item: IncrementalValueItem) {
  return normalizeSearchText([
    item.title,
    item.outcomeStatement,
    item.technicalInputSummary,
    item.evidenceSummary,
    item.notes,
    item.sourceTemplateTitle,
    item.valueCategory?.categoryName,
    item.valueCategory?.description,
    item.valueSubType?.subtypeName,
    item.valueSubType?.description,
    ...(item.linkedKPIs ?? []).flatMap((kpi) => [
      kpi.kpiName,
      kpi.description,
      kpi.operationalDomain,
      kpi.businessCapability,
      kpi.primaryMeasureName,
      kpi.unitOfMeasure,
    ]),
    ...(item.contributionClaims ?? []).flatMap((claim) => [
      claim.claimSummary,
      claim.valueHypothesis,
      claim.leadershipInterpretation,
      claim.contributionType,
      claim.forecastedImpact?.displayValue,
      claim.forecastedImpact?.unitOfMeasure,
      claim.forecastedImpact?.assumption,
      claim.reviewOwner,
      claim.reviewNotes,
      outcomeMetricById(claim.outcomeMetricId)?.name,
      outcomeMetricById(claim.outcomeMetricId)?.businessCapability,
      outcomeMetricById(claim.outcomeMetricId)?.unitOfMeasure,
      ...(claim.leadingIndicatorIds ?? []).flatMap((indicatorId) => {
        const indicator = leadingIndicatorById(indicatorId);
        return [
          indicatorId,
          indicator?.name,
          indicator?.businessCapability,
          indicator?.unitOfMeasure,
        ];
      }),
      ...(claim.evidenceSignals ?? []).flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.sourceLabel,
        signal.sourceSystem,
        signal.displayValue,
        signal.displayDelta,
        signal.unitOfMeasure,
        signal.reviewOwner,
        signal.nextProofStep,
        signal.notes,
      ]),
    ]),
  ]);
}

function contextHasFinancialLanguage(values: readonly string[]) {
  if (values.join(' ').includes('$')) {
    return true;
  }
  const corpus = normalizeSearchText(values);
  return FINANCIAL_TERMS.some((term) => containsPhrase(corpus, term));
}

function signalHasFinanceSource(signal: EvidenceSignal) {
  const text = normalizeSearchText([
    signal.sourceSystem,
    signal.sourceLabel,
    signal.signalName,
    signal.signalSummary,
    signal.notes,
    signal.reviewOwner,
  ]);
  return (
    signal.sourceSystem === 'Finance Validation' ||
    signal.sourceSystem === 'Finance' ||
    containsPhrase(text, 'finance validation') ||
    containsPhrase(text, 'finance validated') ||
    containsPhrase(text, 'finance reviewed') ||
    containsPhrase(text, 'finance-reviewed')
  );
}

function unitIsFinancial(unit?: string) {
  if (!unit) {
    return false;
  }
  return (
    FINANCIAL_UNIT_VALUES.has(unit) ||
    FINANCIAL_UNIT_PREFIXES.some((prefix) => unit.startsWith(prefix))
  );
}

function strongestCautionState(states: readonly FinanceConfidenceState[]) {
  const priorities = new Map(ROLLUP_PRIORITY.map((entry) => [entry.state, entry.priority]));
  return (
    states
      .filter((state) => state !== 'notFinancialOperationalOnly' && state !== 'doNotClaimYet')
      .sort((a, b) => (priorities.get(a) ?? 99) - (priorities.get(b) ?? 99))[0] ??
    'notFinancialOperationalOnly'
  );
}

function summaryForState(
  state: FinanceConfidenceState,
  overrides: Partial<FinanceConfidenceSummary> = {},
): FinanceConfidenceSummary {
  const base = defaultSummary(state);
  const isFinanciallyRelevant =
    overrides.isFinanciallyRelevant ?? state !== 'notFinancialOperationalOnly';
  return {
    state,
    label: STATE_LABELS[state],
    tone: STATE_TONES[state],
    isFinanciallyRelevant,
    showOnInitiativeCard: overrides.showOnInitiativeCard ?? isFinanciallyRelevant,
    summary: overrides.summary ?? base.summary,
    claimLanguage: overrides.claimLanguage ?? base.claimLanguage,
    proofNeeded: overrides.proofNeeded ?? base.proofNeeded,
    nextProofStep: overrides.nextProofStep ?? base.nextProofStep,
    relatedValueItemIds: overrides.relatedValueItemIds ?? [],
    evidenceSignalIds: overrides.evidenceSignalIds ?? [],
    financialClaimCount: overrides.financialClaimCount ?? 0,
  };
}

function defaultSummary(state: FinanceConfidenceState) {
  const summaries: Record<
    FinanceConfidenceState,
    Pick<FinanceConfidenceSummary, 'summary' | 'claimLanguage' | 'proofNeeded' | 'nextProofStep'>
  > = {
    financiallyValidated: {
      summary: 'Finance validation is attached to a validated financial claim.',
      claimLanguage: 'Financial value can be briefed as validated when the source evidence remains current.',
      proofNeeded: 'Keep finance validation evidence current for review.',
      nextProofStep: 'Refresh Finance validation evidence on the review cadence.',
    },
    financeReviewedForecast: {
      summary: 'Finance has reviewed the forecast posture, but realized value is not validated.',
      claimLanguage: 'Use as finance-reviewed forecast, not realized or validated benefit.',
      proofNeeded: 'Actual Finance validation is needed before realized-benefit language.',
      nextProofStep:
        'Keep forecast labeled until Finance and operations confirm actual realized value.',
    },
    operationallyEvidenced: {
      summary: 'Operational proof supports the story, but Finance validation is not attached.',
      claimLanguage: 'Brief as operational evidence; do not claim validated financial benefit.',
      proofNeeded: 'Finance validation is needed before dollar benefit language.',
      nextProofStep:
        'Attach Finance validation or keep the value framed as operational evidence only.',
    },
    forecastHypothesis: {
      summary: 'Financial value is still a forecast hypothesis.',
      claimLanguage: 'Use as forecast contribution, not delivered value proof.',
      proofNeeded: 'Operational proof and finance review are needed before claiming benefit.',
      nextProofStep: 'Attach operational proof and Finance review before claiming financial value.',
    },
    needsValidation: {
      summary: 'Financial posture needs validation before executive briefing language.',
      claimLanguage: 'Do not present as realized or validated until attribution and source strength improve.',
      proofNeeded: 'Confirm attribution, evidence strength, and Finance validation owner.',
      nextProofStep: 'Validate attribution and Finance posture before using benefit language.',
    },
    needsEvidence: {
      summary: 'Financial language is present, but source evidence is not strong enough yet.',
      claimLanguage: 'Do not claim financial benefit until source evidence is attached.',
      proofNeeded: 'Attach source evidence before any financial claim.',
      nextProofStep: 'Attach source evidence and the Finance review path before briefing.',
    },
    doNotClaimYet: {
      summary: 'Financial value language is present, but the proof package is missing.',
      claimLanguage: 'Do not claim financial value yet.',
      proofNeeded: 'Capture proof-point evidence and validation context first.',
      nextProofStep: 'Capture the value proof and validation path before briefing.',
    },
    notFinancialOperationalOnly: {
      summary: 'Operational value only; no financial benefit claim is shown.',
      claimLanguage: 'No financial claim is being made.',
      proofNeeded: 'No finance validation needed unless a financial benefit is introduced.',
      nextProofStep: 'Keep operational proof current.',
    },
  };
  return summaries[state];
}

function containsPhrase(corpus: string, phrase: string) {
  const normalized = normalizeSearchText(phrase);
  if (!normalized) {
    return false;
  }
  if (normalized === '$') {
    return corpus.includes('$');
  }
  if (!normalized.includes(' ')) {
    return corpus.split(' ').some((word) => word === normalized || word.startsWith(normalized));
  }
  const pattern = new RegExp(`(^| )${escapeRegExp(normalized)}( |$)`);
  return pattern.test(corpus);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}
