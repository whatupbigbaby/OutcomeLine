import type {
  EvidenceSignal,
  ValueItemContributionClaim,
} from '@value-trak/types';

export type NormalizedContributionClaimRecord = {
  valueItemId: string;
  sortOrder: number;
  claim: ValueItemContributionClaim;
};

export type NormalizedEvidenceSignalRecord = {
  valueItemId: string;
  contributionClaimId: string;
  sortOrder: number;
  signal: EvidenceSignal;
};

export function normalizeContributionClaimsForValueItem(
  valueItemId: string,
  claims: readonly ValueItemContributionClaim[] = [],
) {
  const contributionClaims: NormalizedContributionClaimRecord[] = [];
  const evidenceSignals: NormalizedEvidenceSignalRecord[] = [];

  claims.forEach((claim, claimIndex) => {
    const nestedSignals = cloneEvidenceSignals(claim.evidenceSignals);
    const evidenceSignalIds = uniqueIds([
      ...(claim.evidenceSignalIds ?? []),
      ...nestedSignals.map((signal) => signal.id),
    ]);
    const { evidenceSignals: _nested, ...claimPayload } =
      structuredClone(claim);
    contributionClaims.push({
      valueItemId,
      sortOrder: claimIndex,
      claim: {
        ...claimPayload,
        valueItemId: claim.valueItemId ?? valueItemId,
        evidenceSignalIds,
      },
    });

    nestedSignals.forEach((signal, signalIndex) => {
      evidenceSignals.push({
        valueItemId,
        contributionClaimId: claim.id,
        sortOrder: signalIndex,
        signal: {
          ...signal,
          contributionClaimId: signal.contributionClaimId ?? claim.id,
          valueItemId: signal.valueItemId ?? valueItemId,
        },
      });
    });
  });

  return { contributionClaims, evidenceSignals };
}

export function assembleContributionClaimsForValueItem(
  claimRecords: readonly NormalizedContributionClaimRecord[],
  evidenceRecords: readonly NormalizedEvidenceSignalRecord[],
  fallbackClaims: readonly ValueItemContributionClaim[] = [],
): ValueItemContributionClaim[] {
  if (!claimRecords.length) {
    return structuredClone([...fallbackClaims]);
  }

  const evidenceByClaim = new Map<string, NormalizedEvidenceSignalRecord[]>();
  for (const record of evidenceRecords) {
    evidenceByClaim.set(record.contributionClaimId, [
      ...(evidenceByClaim.get(record.contributionClaimId) ?? []),
      record,
    ]);
  }

  return [...claimRecords]
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.claim.id.localeCompare(b.claim.id),
    )
    .map((record) => {
      const evidenceSignals = (evidenceByClaim.get(record.claim.id) ?? [])
        .sort(
          (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.signal.id.localeCompare(b.signal.id),
        )
        .map((evidence) => structuredClone(evidence.signal));
      const evidenceSignalIds = uniqueIds([
        ...(record.claim.evidenceSignalIds ?? []),
        ...evidenceSignals.map((signal) => signal.id),
      ]);
      return {
        ...structuredClone(record.claim),
        evidenceSignalIds,
        evidenceSignals,
      };
    });
}

function cloneEvidenceSignals(signals: EvidenceSignal[] = []) {
  return structuredClone(signals);
}

function uniqueIds(ids: string[]) {
  return [...new Set(ids.filter(Boolean))];
}
