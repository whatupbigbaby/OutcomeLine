import {
  contributionClaimReviewBadges,
  getBriefingReadiness,
  type BenefitRealizationStatus,
  type ValueItemContributionClaim,
} from '@value-trak/types';

export type ValueReadinessState =
  | 'ready'
  | 'forecast'
  | 'needs_evidence'
  | 'needs_validation'
  | 'at_risk';

export type ReadinessExplanation = {
  state: ValueReadinessState;
  label: 'On track' | 'Watch' | 'Needs decision' | 'Delivered' | 'Upcoming' | 'Missing value link';
  why: string;
  nextStep: string;
  evidenceStatus: string;
  tone: 'good' | 'upcoming' | 'attention' | 'risk';
};

export type ReadinessExplanationInput = {
  state: ValueReadinessState | string;
  evidenceStatus?: string;
  hasEvidence?: boolean;
  hasStaleEvidence?: boolean;
  hasWeakEvidence?: boolean;
  isForecast?: boolean;
  isAtRisk?: boolean;
  nextAction?: string;
};

const FORECAST_STATUSES = new Set<BenefitRealizationStatus>([
  'hypothesized',
  'planned',
  'forecasted',
  'in_progress',
]);

export function explainReadiness(input: ReadinessExplanationInput): ReadinessExplanation {
  const state = normalizeReadinessState(input);
  const definition = definitionForState(state);
  return {
    state,
    label: definition.label,
    why: definition.why(input),
    nextStep: input.nextAction?.trim() || definition.nextStep(input),
    evidenceStatus: evidenceStatusFor(input, state),
    tone: definition.tone,
  };
}

export function explainContributionClaimReadiness(
  claim: ValueItemContributionClaim | undefined,
  options: { evidenceSummary?: string; nextAction?: string } = {},
): ReadinessExplanation {
  if (!claim) {
    return explainReadiness({
      state: 'needs_evidence',
      evidenceStatus: options.evidenceSummary,
      hasEvidence: Boolean(options.evidenceSummary?.trim()),
      nextAction: options.nextAction || 'Add outcome link and evidence',
    });
  }

  const readiness = getBriefingReadiness(claim);
  const badges = contributionClaimReviewBadges(claim);
  const evidenceSignals = claim.evidenceSignals ?? [];
  const hasEvidence = Boolean(options.evidenceSummary?.trim()) || evidenceSignals.length > 0;
  const hasStaleEvidence =
    badges.includes('stale_evidence') || evidenceSignals.some((signal) => signal.freshness === 'stale');
  const hasWeakEvidence =
    evidenceSignals.some(
      (signal) => signal.evidenceStrength === 'weak' || signal.confidence === 'low',
    ) || badges.includes('validation_needed');

  if (claim.realizationStatus === 'at_risk' || readiness === 'at_risk') {
    return explainReadiness({
      state: 'at_risk',
      hasEvidence,
      hasStaleEvidence,
      hasWeakEvidence,
      nextAction: options.nextAction || 'Resolve blocker',
    });
  }
  if (readiness === 'needs_evidence') {
    return explainReadiness({
      state: 'needs_evidence',
      hasEvidence,
      hasStaleEvidence,
      hasWeakEvidence,
      nextAction: options.nextAction || 'Attach evidence',
    });
  }
  if (
    ['validated', 'realized', 'partially_realized'].includes(claim.realizationStatus) &&
    hasEvidence &&
    !hasStaleEvidence &&
    !hasWeakEvidence
  ) {
    return explainReadiness({
      state: 'ready',
      hasEvidence,
      nextAction: options.nextAction || 'Keep evidence current',
    });
  }
  if (hasStaleEvidence || readiness === 'needs_validation' || readiness === 'needs_revision') {
    return explainReadiness({
      state: 'needs_validation',
      hasEvidence,
      hasStaleEvidence,
      hasWeakEvidence,
      nextAction: options.nextAction || (hasStaleEvidence ? 'Refresh evidence' : 'Review validation'),
    });
  }
  if (FORECAST_STATUSES.has(claim.realizationStatus)) {
    return explainReadiness({
      state: 'forecast',
      hasEvidence,
      hasWeakEvidence,
      isForecast: true,
      nextAction: options.nextAction || 'Review forecast',
    });
  }
  if (readiness === 'ready') {
    return explainReadiness({
      state: 'ready',
      hasEvidence,
      nextAction: options.nextAction || 'Keep evidence current',
    });
  }

  return explainReadiness({
    state: 'needs_validation',
    hasEvidence,
    hasWeakEvidence,
    nextAction: options.nextAction || 'Clarify readiness',
  });
}

function normalizeReadinessState(input: ReadinessExplanationInput): ValueReadinessState {
  const state = `${input.state}`.toLowerCase();
  if (input.isAtRisk || /risk|blocked|attention|sponsor/.test(state)) return 'at_risk';
  if (/ready|executive ready|brief/.test(state) && !input.isForecast) return 'ready';
  if (input.isForecast || /forecast|directional|tracking/.test(state)) return 'forecast';
  if (/evidence|proof|no value|not_ready|not ready/.test(state)) return 'needs_evidence';
  if (/validation|validate|revision|stale|review|credible|operationally/.test(state)) {
    return 'needs_validation';
  }
  return 'needs_validation';
}

function definitionForState(state: ValueReadinessState) {
  const definitions = {
    ready: {
      label: 'Delivered' as const,
      tone: 'good' as const,
      why: (input: ReadinessExplanationInput) =>
        input.hasEvidence === false
          ? 'The story is marked ready, but the proof package should still be checked.'
          : 'Evidence and review posture are strong enough for leadership use.',
      nextStep: () => 'Keep evidence current',
    },
    forecast: {
      label: 'Upcoming' as const,
      tone: 'upcoming' as const,
      why: () => 'The value story is expected or in flight, but observed proof is not complete yet.',
      nextStep: () => 'Review forecast',
    },
    needs_evidence: {
      label: 'Missing value link' as const,
      tone: 'attention' as const,
      why: () => 'The story needs stronger proof before leadership can treat it as briefable.',
      nextStep: () => 'Attach evidence',
    },
    needs_validation: {
      label: 'Watch' as const,
      tone: 'attention' as const,
      why: (input: ReadinessExplanationInput) =>
        input.hasStaleEvidence
          ? 'Evidence exists, but it is stale for the current review window.'
          : input.hasWeakEvidence
            ? 'Evidence exists, but source strength or attribution still needs review.'
            : 'The story needs review before it can move into a leadership-ready posture.',
      nextStep: (input: ReadinessExplanationInput) =>
        input.hasStaleEvidence ? 'Refresh evidence' : 'Confirm validation',
    },
    at_risk: {
      label: 'Needs decision' as const,
      tone: 'risk' as const,
      why: () => 'A blocker, weak posture, or sponsor issue could prevent this value from landing.',
      nextStep: () => 'Resolve blocker',
    },
  };
  return definitions[state];
}

function evidenceStatusFor(input: ReadinessExplanationInput, state: ValueReadinessState) {
  if (input.evidenceStatus?.trim()) {
    return input.evidenceStatus;
  }
  if (input.hasStaleEvidence) {
    return 'Evidence attached, but refresh is needed.';
  }
  if (input.hasWeakEvidence) {
    return 'Evidence attached, but source strength needs review.';
  }
  if (input.hasEvidence) {
    return state === 'forecast'
      ? 'Evidence path is visible; observed proof still needs validation.'
      : 'Evidence is attached for review.';
  }
  return 'No usable evidence is attached yet.';
}
