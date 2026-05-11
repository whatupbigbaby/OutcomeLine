import {
  classifyValueTiming,
  contributionClaimReviewBadges,
  resolveStoryWindow,
  type IncrementalValueItem,
} from '@value-trak/types';
import {
  buildExecutiveValueItemRollup,
  type ExecutiveValueItemRollup,
} from './executive-value-rollups';

export type ProgramHealthLabel = 'On track' | 'Watch' | 'Needs decision';
export type ProgramHealthTone = 'strong' | 'watch' | 'validation' | 'risk';

export type ProgramHealthInput = {
  totalValueItems: number;
  readyToBrief: number;
  needsEvidence: number;
  needsValidation?: number;
  atRiskOrAttentionNeeded?: number;
  upcomingHighImpactNotReady?: number;
  staleEvidence?: number;
  valueItemsWithoutClaims?: number;
};

export type ProgramHealth = {
  label: ProgramHealthLabel;
  tone: ProgramHealthTone;
  explanation: string;
  reason: string;
};

export type ProgramHealthValueItemOptions = {
  attentionItemIds?: ReadonlySet<string>;
  highImpactThreshold?: number;
  storyWindow?: ReturnType<typeof resolveStoryWindow>;
};

const DEFAULT_HIGH_IMPACT_THRESHOLD = 7;

export function classifyProgramHealth(input: ProgramHealthInput): ProgramHealth {
  const normalized = normalizeHealthInput(input);
  const validationGaps =
    normalized.needsEvidence +
    normalized.needsValidation +
    normalized.staleEvidence +
    normalized.valueItemsWithoutClaims;
  const readyRatio = normalized.totalValueItems
    ? normalized.readyToBrief / normalized.totalValueItems
    : 0;

  if (
    normalized.atRiskOrAttentionNeeded > 0 ||
    normalized.upcomingHighImpactNotReady > 0 ||
    (normalized.totalValueItems > 0 && readyRatio < 0.25 && validationGaps > 0)
  ) {
    return {
      label: 'Needs decision',
      tone: 'risk',
      explanation:
        'Leadership attention is needed before this program value story is briefed.',
      reason: healthReason(
        normalized,
        `${normalized.atRiskOrAttentionNeeded} attention ${plural(normalized.atRiskOrAttentionNeeded, 'item')}; ${normalized.upcomingHighImpactNotReady} high-impact upcoming ${plural(normalized.upcomingHighImpactNotReady, 'item')} not ready.`,
      ),
    };
  }

  if (
    normalized.totalValueItems === 0 ||
    normalized.valueItemsWithoutClaims > 0 ||
    normalized.needsValidation > 0 ||
    normalized.needsEvidence >= Math.max(1, normalized.readyToBrief) ||
    readyRatio < 0.5
  ) {
    return {
      label: 'Watch',
      tone: 'validation',
      explanation:
        'The value story needs stronger evidence, outcome linkage, or validation before leadership can rely on it.',
      reason: healthReason(
        normalized,
        `${validationGaps} validation ${plural(validationGaps, 'gap')} across ${normalized.totalValueItems} value ${plural(normalized.totalValueItems, 'item')}.`,
      ),
    };
  }

  if (validationGaps > 0 || readyRatio < 0.75) {
    return {
      label: 'Watch',
      tone: 'watch',
      explanation:
        'Some value is ready to brief, with remaining proof or value-link gaps to monitor.',
      reason: healthReason(
        normalized,
        `${normalized.readyToBrief}/${normalized.totalValueItems} value ${plural(normalized.totalValueItems, 'item')} ready to brief; ${validationGaps} ${plural(validationGaps, 'gap')} ${validationGaps === 1 ? 'remains' : 'remain'}.`,
      ),
    };
  }

  return {
    label: 'On track',
    tone: 'strong',
    explanation:
      'Most visible value is ready to brief and no major proof gaps need leadership attention.',
    reason: healthReason(
      normalized,
      `${normalized.readyToBrief}/${normalized.totalValueItems} value ${plural(normalized.totalValueItems, 'item')} ready to brief.`,
    ),
  };
}

export function programHealthFromExecutiveRollup(
  rollup: ExecutiveValueItemRollup,
  extra: Partial<
    Pick<ProgramHealthInput, 'upcomingHighImpactNotReady' | 'staleEvidence' | 'atRiskOrAttentionNeeded'>
  > = {},
): ProgramHealth {
  return classifyProgramHealth({
    totalValueItems: rollup.totalValueItems,
    readyToBrief: rollup.readyToBrief,
    needsEvidence: rollup.needsEvidence,
    needsValidation: rollup.needsValidation,
    atRiskOrAttentionNeeded:
      extra.atRiskOrAttentionNeeded ?? rollup.atRiskOrAttentionNeeded,
    upcomingHighImpactNotReady: extra.upcomingHighImpactNotReady ?? 0,
    staleEvidence: extra.staleEvidence ?? 0,
    valueItemsWithoutClaims: rollup.valueItemsWithoutClaims,
  });
}

export function programHealthFromValueItems(
  items: readonly IncrementalValueItem[],
  options: ProgramHealthValueItemOptions = {},
): ProgramHealth {
  const rollup = buildExecutiveValueItemRollup(items, {
    attentionItemIds: options.attentionItemIds,
  });
  const storyWindow = options.storyWindow ?? resolveStoryWindow();
  const highImpactThreshold = options.highImpactThreshold ?? DEFAULT_HIGH_IMPACT_THRESHOLD;
  const upcomingHighImpactNotReady = items.filter(
    (item) =>
      classifyValueTiming(item.startDate, storyWindow) === 'upcoming' &&
      item.impactScore >= highImpactThreshold &&
      !rollup.itemIds.readyToBrief.has(item.id),
  ).length;
  return programHealthFromExecutiveRollup(rollup, {
    upcomingHighImpactNotReady,
    staleEvidence: staleEvidenceCount(items),
  });
}

export function programHealthDisplayClass(health: Pick<ProgramHealth, 'tone'>) {
  return `program-health-${health.tone}`;
}

function staleEvidenceCount(items: readonly IncrementalValueItem[]) {
  return items
    .flatMap((item) => item.contributionClaims ?? [])
    .filter((claim) => contributionClaimReviewBadges(claim).includes('stale_evidence')).length;
}

function normalizeHealthInput(input: ProgramHealthInput): Required<ProgramHealthInput> {
  return {
    totalValueItems: Math.max(0, input.totalValueItems),
    readyToBrief: Math.max(0, input.readyToBrief),
    needsEvidence: Math.max(0, input.needsEvidence),
    needsValidation: Math.max(0, input.needsValidation ?? 0),
    atRiskOrAttentionNeeded: Math.max(0, input.atRiskOrAttentionNeeded ?? 0),
    upcomingHighImpactNotReady: Math.max(0, input.upcomingHighImpactNotReady ?? 0),
    staleEvidence: Math.max(0, input.staleEvidence ?? 0),
    valueItemsWithoutClaims: Math.max(0, input.valueItemsWithoutClaims ?? 0),
  };
}

function healthReason(input: Required<ProgramHealthInput>, fallback: string) {
  if (!input.totalValueItems) {
    return 'No incremental value items are linked yet.';
  }
  return fallback;
}

function plural(count: number, singular: string) {
  return count === 1 ? singular : `${singular}s`;
}
