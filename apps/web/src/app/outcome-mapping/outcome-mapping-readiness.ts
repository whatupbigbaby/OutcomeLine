import type {
  OutcomeMappingGap,
  OutcomeMappingOutcomeCard,
  OutcomeMappingResponse,
  RepairAction,
} from '@value-trak/types';

export type StoryReadinessLane =
  | 'ready'
  | 'validate'
  | 'evidence'
  | 'attention';

export type ValueStoryCard = {
  outcomeId: string;
  storyTitle: string;
  readinessLabel: string;
  lane: StoryReadinessLane;
  operatingContext: string;
  confidencePosture: string;
  programNames: string[];
  assurance: string;
  executiveStory: string;
  topBlocker: string;
  nextBestAction: string;
  attributionCaveat: string;
  outcome: string;
  linkedEvidence: string[];
  linkedGaps: string[];
  linkedRepairActions: string[];
};

export type StoryReadinessGroup = {
  lane: StoryReadinessLane;
  label: string;
  description: string;
  cards: ValueStoryCard[];
};

export type StoryReadinessHeroStrip = {
  readyToBrief: number;
  needsValidation: number;
  needsEvidence: number;
  sponsorAttention: number;
  savedGovernanceRecords: number;
};

const laneLabels: Record<StoryReadinessLane, string> = {
  ready: 'On track',
  validate: 'Watch',
  evidence: 'Missing value link',
  attention: 'Needs decision',
};

const laneDescriptions: Record<StoryReadinessLane, string> = {
  ready: 'Source proof is strong enough for executive benefit review.',
  validate: 'Forecast, attribution, or source context needs validation before briefing.',
  evidence: 'Proof basis is too thin for a safe executive benefit story.',
  attention: 'Sponsor action, stale proof, or risk could weaken the story.',
};

export function deriveStoryCards(
  model: OutcomeMappingResponse,
  savedGovernanceRecords: RepairAction[],
): ValueStoryCard[] {
  return model.outcomes.map((outcome) =>
    outcomeToStoryCard(
      outcome,
      gapsForOutcome(model.gaps, outcome),
      savedGovernanceRecords.filter((record) => record.outcomeMetricId === outcome.outcomeId),
    ),
  );
}

export function groupCardsIntoLanes(cards: ValueStoryCard[]): StoryReadinessGroup[] {
  const lanes: StoryReadinessLane[] = ['ready', 'validate', 'evidence', 'attention'];
  return lanes.map((lane) => ({
    lane,
    label: laneLabels[lane],
    description: laneDescriptions[lane],
    cards: cards.filter((card) => card.lane === lane),
  }));
}

export function deriveHeroStrip(
  cards: ValueStoryCard[],
  _model: OutcomeMappingResponse,
  savedGovernanceRecords: RepairAction[],
): StoryReadinessHeroStrip {
  return {
    readyToBrief: cards.filter((card) => card.lane === 'ready').length,
    needsValidation: cards.filter((card) => card.lane === 'validate').length,
    needsEvidence: cards.filter((card) => card.lane === 'evidence').length,
    sponsorAttention: cards.filter((card) => card.lane === 'attention').length,
    savedGovernanceRecords: savedGovernanceRecords.length,
  };
}

function outcomeToStoryCard(
  outcome: OutcomeMappingOutcomeCard,
  gaps: OutcomeMappingGap[],
  savedRecords: RepairAction[],
): ValueStoryCard {
  const lane = readinessLaneForOutcome(outcome);
  const linkedEvidence = outcome.strongestEvidenceSignals.map((signal) =>
    [signal.displayValue, signal.label, signal.sourceSystem].filter(Boolean).join(' / '),
  );
  const linkedRepairActions = savedRecords.map((record) => record.title);
  return {
    outcomeId: outcome.outcomeId,
    storyTitle: benefitStoryTitle(outcome),
    readinessLabel: laneLabels[lane],
    lane,
    operatingContext: outcome.primaryOutcomeChain?.roadmapWorkLabel || outcome.operatingDomain,
    confidencePosture: outcome.primaryReviewReadiness || (outcome.isBriefingReady ? 'On track' : 'Watch'),
    programNames: outcome.allLinkedPrograms.map((program) => program.name),
    assurance: assuranceForOutcome(outcome),
    executiveStory: outcome.executiveSummary || outcome.executiveInterpretation,
    topBlocker: topBlocker(outcome, gaps),
    nextBestAction: nextBestAction(outcome, gaps, savedRecords),
    attributionCaveat: attributionCaveat(outcome),
    outcome: outcome.outcomeName,
    linkedEvidence,
    linkedGaps: gaps.map((gap) => gap.title),
    linkedRepairActions,
  };
}

function readinessLaneForOutcome(outcome: OutcomeMappingOutcomeCard): StoryReadinessLane {
  if (outcome.reviewWarnings.length || outcome.hasStaleEvidence) return 'attention';
  if (outcome.hasEvidenceNeeded || outcome.uniqueEvidenceSignalCount === 0) return 'evidence';
  if (outcome.hasValidationNeeded || outcome.hasForecastWithoutObservedSignal) return 'validate';
  if (outcome.isBriefingReady) return 'ready';
  return outcome.isMapped ? 'validate' : 'evidence';
}

function benefitStoryTitle(outcome: OutcomeMappingOutcomeCard) {
  return outcome.primaryOutcomeChain
    ? `${outcome.primaryOutcomeChain.roadmapWorkLabel} supports ${outcome.outcomeName}`
    : `${outcome.outcomeName} value story`;
}

function assuranceForOutcome(outcome: OutcomeMappingOutcomeCard) {
  if (outcome.isBriefingReady) return 'Accepted mapping';
  if (outcome.hasEvidenceNeeded) return 'Unresolved proof gap';
  if (outcome.hasValidationNeeded || outcome.hasForecastWithoutObservedSignal) return 'Generated guidance';
  if (outcome.hasStaleEvidence) return 'Watch';
  return outcome.isMapped ? 'Saved support state' : 'Generated guidance';
}

function topBlocker(outcome: OutcomeMappingOutcomeCard, gaps: OutcomeMappingGap[]) {
  if (outcome.reviewWarnings[0]) return outcome.reviewWarnings[0];
  if (gaps[0]) return gaps[0].title;
  if (outcome.hasForecastWithoutObservedSignal) return 'Forecast story needs observed operating evidence.';
  if (outcome.hasValidationNeeded) return 'Validation is needed before executive briefing.';
  if (outcome.hasEvidenceNeeded) return 'Proof basis needs strengthening.';
  return 'No blocking readiness gap identified.';
}

function nextBestAction(
  outcome: OutcomeMappingOutcomeCard,
  gaps: OutcomeMappingGap[],
  savedRecords: RepairAction[],
) {
  if (savedRecords.some((record) => record.status !== 'resolved')) {
    return 'Review the saved support record and confirm the next readiness step.';
  }
  if (gaps[0]?.recommendedAction) return gaps[0].recommendedAction;
  if (outcome.strongestEvidenceSignals[0]?.nextProofStep) {
    return outcome.strongestEvidenceSignals[0].nextProofStep;
  }
  if (outcome.isBriefingReady) return 'Keep evidence fresh for the next executive review.';
  return 'Strengthen the evidence basis before using this story in an executive brief.';
}

function attributionCaveat(outcome: OutcomeMappingOutcomeCard) {
  const attribution = outcome.attributionStrengthMix[0]?.label;
  if (attribution) return `${attribution}; avoid treating contribution as source-system control.`;
  return 'Contribution story only; keep official measure accountability with source systems.';
}

function gapsForOutcome(gaps: OutcomeMappingGap[], outcome: OutcomeMappingOutcomeCard) {
  return gaps.filter(
    (gap) =>
      gap.affectedOutcomeNames.includes(outcome.outcomeName) ||
      gap.sourceContexts?.some((context) => context.outcomeId === outcome.outcomeId),
  );
}
