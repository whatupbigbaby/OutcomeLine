import {
  contributionClaimReviewBadges,
  getBriefingReadiness,
  type IncrementalValueItem,
  type ValueItemContributionClaim,
} from '@value-trak/types';

const FORECAST_REALIZATION_STATUSES = new Set([
  'hypothesized',
  'planned',
  'forecasted',
  'in_progress',
]);

const VALIDATED_REALIZATION_STATUSES = new Set(['realized', 'validated']);

export type ExecutiveValueItemRollup = {
  totalValueItems: number;
  totalClaims: number;
  readyToBrief: number;
  needsEvidence: number;
  needsValidation: number;
  validationOrEvidenceNeeded: number;
  forecastReviewNeeded: number;
  atRiskOrAttentionNeeded: number;
  actualOrObserved: number;
  valueItemsWithClaims: number;
  valueItemsWithoutClaims: number;
  valueItemsWithEvidence: number;
  valueItemsWithoutEvidence: number;
  itemIds: {
    readyToBrief: Set<string>;
    needsEvidence: Set<string>;
    needsValidation: Set<string>;
    validationOrEvidenceNeeded: Set<string>;
    forecastReviewNeeded: Set<string>;
    atRiskOrAttentionNeeded: Set<string>;
    actualOrObserved: Set<string>;
    valueItemsWithoutClaims: Set<string>;
  };
};

export type ExecutiveClaimRollup = {
  claims: number;
  readyToBrief: number;
  needsEvidence: number;
  needsValidation: number;
  needsRevision: number;
  staleEvidence: number;
  atRisk: number;
  realized: number;
  partiallyRealized: number;
  validated: number;
  forecastReviewNeeded: number;
  unknownAttribution: number;
  claimsWithEvidence: number;
  attentionNeeded: number;
  nextReviewDate?: string;
};

export type ExecutiveInitiativeRollupSource = {
  readinessState: string;
  valueItemCount: number;
  evidenceNeeded: boolean;
  needsAttention: boolean;
  dueThisQuarter: boolean;
  averageImpactScore: number;
};

export type ExecutiveInitiativeRollup = {
  totalInitiatives: number;
  readyToBrief: number;
  needsEvidence: number;
  needsValidationOrEvidence: number;
  attentionNeeded: number;
  unsupportedStories: number;
  highImpact: number;
  dueThisQuarter: number;
  highImpactDueThisQuarter: number;
  averageImpactScore: number;
};

export function evidenceSignalsForExecutiveValueItem(item: IncrementalValueItem) {
  return (item.contributionClaims ?? []).flatMap((claim) => claim.evidenceSignals ?? []);
}

export function hasExecutiveEvidence(item: IncrementalValueItem) {
  return Boolean(item.evidenceSummary?.trim()) || evidenceSignalsForExecutiveValueItem(item).length > 0;
}

export function valueItemNeedsExecutiveEvidence(item: IncrementalValueItem) {
  const claims = item.contributionClaims ?? [];
  if (!claims.length) {
    return true;
  }
  return (
    claims.some((claim) => getBriefingReadiness(claim) === 'needs_evidence') ||
    !hasExecutiveEvidence(item) ||
    (item.confidenceLevel === 'low' && !hasExecutiveEvidence(item))
  );
}

export function buildExecutiveClaimRollup(
  claims: readonly ValueItemContributionClaim[],
): ExecutiveClaimRollup {
  const nextReviewDate = claims
    .map((claim) => claim.nextReviewDate)
    .filter((date): date is string => Boolean(date))
    .sort()[0];
  const readiness = (claim: ValueItemContributionClaim) => getBriefingReadiness(claim);
  const reviewBadges = (claim: ValueItemContributionClaim) => contributionClaimReviewBadges(claim);
  const needsAttention = (claim: ValueItemContributionClaim) =>
    claim.realizationStatus === 'at_risk' ||
    readiness(claim) === 'needs_evidence' ||
    readiness(claim) === 'needs_revision' ||
    readiness(claim) === 'at_risk' ||
    readiness(claim) === 'not_ready' ||
    reviewBadges(claim).includes('stale_evidence') ||
    reviewBadges(claim).includes('validation_needed');
  return {
    claims: claims.length,
    readyToBrief: claims.filter((claim) => readiness(claim) === 'ready').length,
    needsEvidence: claims.filter((claim) => readiness(claim) === 'needs_evidence').length,
    needsValidation: claims.filter((claim) => readiness(claim) === 'needs_validation').length,
    needsRevision: claims.filter((claim) => readiness(claim) === 'needs_revision').length,
    staleEvidence: claims.filter((claim) => reviewBadges(claim).includes('stale_evidence')).length,
    atRisk: claims.filter((claim) => claim.realizationStatus === 'at_risk').length,
    realized: claims.filter((claim) => claim.realizationStatus === 'realized').length,
    partiallyRealized: claims.filter((claim) => claim.realizationStatus === 'partially_realized')
      .length,
    validated: claims.filter((claim) => claim.realizationStatus === 'validated').length,
    forecastReviewNeeded: claims.filter((claim) =>
      FORECAST_REALIZATION_STATUSES.has(claim.realizationStatus),
    ).length,
    unknownAttribution: claims.filter((claim) => claim.attributionStrength === 'unknown').length,
    claimsWithEvidence: claims.filter((claim) => Boolean(claim.evidenceSignals?.length)).length,
    attentionNeeded: claims.filter(needsAttention).length,
    nextReviewDate,
  };
}

export function buildExecutiveValueItemRollup(
  items: readonly IncrementalValueItem[],
  options: { attentionItemIds?: ReadonlySet<string> } = {},
): ExecutiveValueItemRollup {
  const entries = items.flatMap((item) =>
    (item.contributionClaims ?? []).map((claim) => ({ item, claim })),
  );
  const itemIdsFor = (
    predicate: (entry: { item: IncrementalValueItem; claim: ValueItemContributionClaim }) => boolean,
  ) => new Set(entries.filter(predicate).map((entry) => entry.item.id));
  const ready = itemIdsFor((entry) => getBriefingReadiness(entry.claim) === 'ready');
  const actualOrObserved = itemIdsFor((entry) =>
    VALIDATED_REALIZATION_STATUSES.has(entry.claim.realizationStatus),
  );
  const needsValidation = itemIdsFor((entry) => {
    const readiness = getBriefingReadiness(entry.claim);
    return readiness === 'needs_validation' || readiness === 'needs_revision';
  });
  const forecastReviewNeeded = itemIdsFor((entry) =>
    FORECAST_REALIZATION_STATUSES.has(entry.claim.realizationStatus),
  );
  const needsEvidence = new Set(
    items.filter((item) => valueItemNeedsExecutiveEvidence(item)).map((item) => item.id),
  );
  const valueItemsWithoutClaims = new Set(
    items.filter((item) => !(item.contributionClaims ?? []).length).map((item) => item.id),
  );
  const atRiskOrAttentionNeeded = new Set([
    ...(options.attentionItemIds ?? []),
    ...itemIdsFor(
      (entry) =>
        entry.claim.realizationStatus === 'at_risk' ||
        getBriefingReadiness(entry.claim) === 'at_risk',
    ),
  ]);
  const readyToBrief = new Set([...ready, ...actualOrObserved]);
  const validationOrEvidenceNeeded = new Set([
    ...needsValidation,
    ...needsEvidence,
    ...valueItemsWithoutClaims,
  ]);
  return {
    totalValueItems: items.length,
    totalClaims: entries.length,
    readyToBrief: readyToBrief.size,
    needsEvidence: needsEvidence.size,
    needsValidation: needsValidation.size,
    validationOrEvidenceNeeded: validationOrEvidenceNeeded.size,
    forecastReviewNeeded: forecastReviewNeeded.size,
    atRiskOrAttentionNeeded: atRiskOrAttentionNeeded.size,
    actualOrObserved: actualOrObserved.size,
    valueItemsWithClaims: items.length - valueItemsWithoutClaims.size,
    valueItemsWithoutClaims: valueItemsWithoutClaims.size,
    valueItemsWithEvidence: items.filter((item) => hasExecutiveEvidence(item)).length,
    valueItemsWithoutEvidence: items.filter((item) => !hasExecutiveEvidence(item)).length,
    itemIds: {
      readyToBrief,
      needsEvidence,
      needsValidation,
      validationOrEvidenceNeeded,
      forecastReviewNeeded,
      atRiskOrAttentionNeeded,
      actualOrObserved,
      valueItemsWithoutClaims,
    },
  };
}

export function buildExecutiveInitiativeRollup(
  sources: readonly ExecutiveInitiativeRollupSource[],
  options: { highImpactThreshold?: number } = {},
): ExecutiveInitiativeRollup {
  const highImpactThreshold = options.highImpactThreshold ?? 7;
  const totalScore = sources.reduce((total, source) => total + source.averageImpactScore, 0);
  return {
    totalInitiatives: sources.length,
    readyToBrief: sources.filter((source) => source.readinessState === 'readyToBrief').length,
    needsEvidence: sources.filter((source) => source.evidenceNeeded).length,
    needsValidationOrEvidence: sources.filter((source) =>
      ['needsEvidence', 'needsValidation'].includes(source.readinessState),
    ).length,
    attentionNeeded: sources.filter((source) => source.needsAttention).length,
    unsupportedStories: sources.filter((source) => source.valueItemCount === 0).length,
    highImpact: sources.filter((source) => source.averageImpactScore >= highImpactThreshold).length,
    dueThisQuarter: sources.filter((source) => source.dueThisQuarter).length,
    highImpactDueThisQuarter: sources.filter(
      (source) => source.averageImpactScore >= highImpactThreshold && source.dueThisQuarter,
    ).length,
    averageImpactScore: sources.length ? totalScore / sources.length : 0,
  };
}
