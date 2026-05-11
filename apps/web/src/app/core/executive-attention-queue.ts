import {
  contributionClaimReviewBadges,
  getBriefingReadiness,
  type OutcomeMappingGap,
  type OutcomeMappingSourceContext,
  type TimelineMarker,
  type ValueItemContributionClaim,
} from '@value-trak/types';

export type ExecutiveAttentionReasonKey =
  | 'high_impact_due_soon_not_ready'
  | 'missing_evidence'
  | 'forecast_review_needed'
  | 'at_risk'
  | 'no_linked_value_items'
  | 'stale_evidence';

export type ExecutiveAttentionTone = 'attention' | 'risk' | 'forecast' | 'evidence';

export type ExecutiveAttentionQueueSource = {
  id: string;
  title: string;
  businessOutcome?: string;
  programName?: string;
  initiativeName?: string;
  dueDate?: string | null;
  impactScore?: number | null;
  evidenceSummary?: string;
  valueItemCount?: number;
  contributionClaims?: readonly ValueItemContributionClaim[];
  detailHref?: string;
};

export type ExecutiveAttentionQueueItem = {
  id: string;
  title: string;
  businessOutcome: string;
  reasonKey: ExecutiveAttentionReasonKey;
  reason: string;
  nextAction: string;
  detailHref: string;
  contextLabel: string;
  dueDateLabel?: string;
  score: number;
  tone: ExecutiveAttentionTone;
};

export type ExecutiveAttentionQueueInput = {
  sources?: readonly ExecutiveAttentionQueueSource[];
  gaps?: readonly OutcomeMappingGap[];
  limit?: number;
  today?: string;
};

type ReasonCandidate = {
  key: ExecutiveAttentionReasonKey;
  score: number;
  reason: string;
  nextAction: string;
  tone: ExecutiveAttentionTone;
};

const FORECAST_STATUSES = new Set(['hypothesized', 'planned', 'forecasted', 'in_progress']);
const READY_READINESS = new Set(['ready']);
const DEFAULT_LIMIT = 5;
const DUE_SOON_DAYS = 90;
const HIGH_IMPACT_THRESHOLD = 7;

const SHORT_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

export function buildExecutiveAttentionQueue({
  sources = [],
  gaps = [],
  limit = DEFAULT_LIMIT,
  today = dateOnly(new Date()),
}: ExecutiveAttentionQueueInput): ExecutiveAttentionQueueItem[] {
  const items = [
    ...sources.map((source) => sourceToAttentionItem(source, today)).filter(isAttentionItem),
    ...gaps.flatMap(gapToAttentionItems),
  ].sort(compareAttentionItems);

  const deduped = new Map<string, ExecutiveAttentionQueueItem>();
  for (const item of items) {
    const key = `${item.reasonKey}:${item.title}:${item.contextLabel}`;
    if (!deduped.has(key)) {
      deduped.set(key, item);
    }
  }

  return [...deduped.values()].slice(0, limit);
}

export function timelineMarkerToAttentionSource(
  marker: TimelineMarker,
  context: { programName?: string; initiativeName?: string; detailHref?: string } = {},
): ExecutiveAttentionQueueSource {
  return {
    id: marker.id,
    title: marker.title,
    businessOutcome: marker.outcomeStatement,
    programName: context.programName,
    initiativeName: context.initiativeName,
    dueDate: marker.startDate,
    impactScore: marker.impactScore,
    evidenceSummary: marker.evidenceSummary,
    valueItemCount: 1,
    contributionClaims: marker.contributionClaims ?? [],
    detailHref: context.detailHref,
  };
}

function sourceToAttentionItem(
  source: ExecutiveAttentionQueueSource,
  today: string,
): ExecutiveAttentionQueueItem | null {
  const reasons = attentionReasonsForSource(source, today);
  const primary = reasons.sort((a, b) => b.score - a.score || a.reason.localeCompare(b.reason))[0];
  if (!primary) {
    return null;
  }

  const impactBoost = Math.min(12, Math.max(0, source.impactScore ?? 0));
  const dueBoost = source.dueDate && daysBetween(today, source.dueDate) <= 30 ? 6 : 0;
  const contextLabel = [source.programName, source.initiativeName].filter(Boolean).join(' / ');

  return {
    id: `attention-${source.id}-${primary.key}`,
    title: source.title,
    businessOutcome: source.businessOutcome?.trim() || source.title,
    reasonKey: primary.key,
    reason: primary.reason,
    nextAction: primary.nextAction,
    detailHref: source.detailHref || '/dashboard',
    contextLabel: contextLabel || 'Portfolio value story',
    dueDateLabel: source.dueDate ? `Review ${formatShortDate(source.dueDate)}` : undefined,
    score: primary.score + impactBoost + dueBoost,
    tone: primary.tone,
  };
}

function attentionReasonsForSource(
  source: ExecutiveAttentionQueueSource,
  today: string,
): ReasonCandidate[] {
  const claims = source.contributionClaims ?? [];
  const readiness = claims.map((claim) => getBriefingReadiness(claim));
  const reviewBadges = claims.flatMap((claim) => contributionClaimReviewBadges(claim));
  const evidenceSignals = claims.flatMap((claim) => claim.evidenceSignals ?? []);
  const hasEvidence =
    Boolean(source.evidenceSummary?.trim()) ||
    evidenceSignals.some((signal) => signal.evidenceStrength !== 'weak');
  const hasReadyClaim = readiness.some((state) => READY_READINESS.has(state));
  const hasClaim = claims.length > 0;
  const reasons: ReasonCandidate[] = [];

  if ((source.valueItemCount ?? 1) === 0) {
    reasons.push({
      key: 'no_linked_value_items',
      score: 94,
      reason: 'No incremental value item is linked to this roadmap story yet.',
      nextAction: 'Add value item',
      tone: 'attention',
    });
  }

  if (
    claims.some((claim) => claim.realizationStatus === 'at_risk') ||
    readiness.includes('at_risk') ||
    reviewBadges.includes('at_risk')
  ) {
    reasons.push({
      key: 'at_risk',
      score: 104,
      reason: 'This value story is at risk before leadership can rely on it.',
      nextAction: 'Resolve blocker',
      tone: 'risk',
    });
  }

  if (!hasEvidence || readiness.includes('needs_evidence') || reviewBadges.includes('evidence_needed')) {
    reasons.push({
      key: 'missing_evidence',
      score: 84,
      reason: 'Evidence is missing or too weak for an executive readout.',
      nextAction: 'Attach evidence',
      tone: 'evidence',
    });
  }

  if (
    claims.some((claim) => FORECAST_STATUSES.has(claim.realizationStatus)) ||
    reviewBadges.includes('forecast_needs_review') ||
    reviewBadges.includes('validation_needed')
  ) {
    reasons.push({
      key: 'forecast_review_needed',
      score: 68,
      reason: 'Forecast language needs review before the value story is briefed as proof.',
      nextAction: 'Review forecast',
      tone: 'forecast',
    });
  }

  if (
    evidenceSignals.some((signal) => signal.freshness === 'stale') ||
    reviewBadges.includes('stale_evidence')
  ) {
    reasons.push({
      key: 'stale_evidence',
      score: 90,
      reason: 'Evidence is stale for the next leadership review window.',
      nextAction: 'Refresh evidence',
      tone: 'evidence',
    });
  }

  if (
    (source.impactScore ?? 0) >= HIGH_IMPACT_THRESHOLD &&
    source.dueDate &&
    daysBetween(today, source.dueDate) >= 0 &&
    daysBetween(today, source.dueDate) <= DUE_SOON_DAYS &&
    (!hasClaim || !hasReadyClaim)
  ) {
    reasons.push({
      key: 'high_impact_due_soon_not_ready',
      score: 88,
      reason: 'High-impact value is due soon but is not ready to brief.',
      nextAction: hasEvidence ? 'Confirm readiness' : 'Attach evidence',
      tone: 'attention',
    });
  }

  return reasons;
}

function gapToAttentionItems(gap: OutcomeMappingGap): ExecutiveAttentionQueueItem[] {
  if (gap.count <= 0) {
    return [];
  }

  const reason = reasonForGap(gap);
  const contexts = gap.sourceContexts?.length ? gap.sourceContexts.slice(0, 3) : [undefined];
  return contexts.map((context, index) => {
    const title =
      context?.valueItemTitle ||
      context?.initiativeName ||
      gap.affectedRecordSamples[index] ||
      gap.affectedOutcomeNames[0] ||
      gap.title;
    const programName = context?.programName || gap.affectedProgramNames[0];
    const outcomeName = context?.outcomeName || gap.affectedOutcomeNames[0];
    return {
      id: `attention-gap-${gap.gapId}-${context?.contextId ?? index}`,
      title,
      businessOutcome: outcomeName || `${gap.count} value ${gap.count === 1 ? 'story' : 'stories'} need review`,
      reasonKey: reason.key,
      reason: reason.reason,
      nextAction: reason.nextAction,
      detailHref: contextHref(context) || '/outcome-mapping',
      contextLabel: programName || 'Briefing Readiness',
      score: severityScore(gap.severity) + reason.score,
      tone: reason.tone,
    };
  });
}

function reasonForGap(gap: OutcomeMappingGap): ReasonCandidate {
  if (gap.gapType === 'stale_evidence') {
    return {
      key: 'stale_evidence',
      score: 76,
      reason: 'Evidence is stale for the next leadership review window.',
      nextAction: 'Refresh evidence',
      tone: 'evidence',
    };
  }
  if (gap.gapType === 'forecasted_claims_without_observed_signals') {
    return {
      key: 'forecast_review_needed',
      score: 68,
      reason: 'Forecast language needs observed proof or finance validation before briefing.',
      nextAction: 'Review forecast',
      tone: 'forecast',
    };
  }
  if (gap.gapType === 'at_risk_claims') {
    return {
      key: 'at_risk',
      score: 104,
      reason: 'This value story is at risk before leadership can rely on it.',
      nextAction: 'Resolve blocker',
      tone: 'risk',
    };
  }
  if (
    gap.gapType === 'initiatives_without_contribution_claims' ||
    gap.gapType === 'value_items_without_outcome_links'
  ) {
    return {
      key: 'no_linked_value_items',
      score: 72,
      reason: 'The roadmap story needs a linked value outcome before briefing.',
      nextAction: 'Add value item',
      tone: 'attention',
    };
  }
  return {
    key: 'missing_evidence',
    score: 84,
    reason: 'Evidence is missing or too weak for an executive readout.',
    nextAction: 'Attach evidence',
    tone: 'evidence',
  };
}

function contextHref(context?: OutcomeMappingSourceContext) {
  if (!context) {
    return undefined;
  }
  if (context.sourcePath === 'program_detail' && context.programId) {
    return `/programs/${context.programId}`;
  }
  if (context.sourcePath === 'initiative_catalog') {
    return '/initiatives';
  }
  if (context.sourcePath === 'timeline') {
    return '/timeline';
  }
  if (context.sourcePath === 'evidence_register') {
    return '/outcome-mapping';
  }
  return '/outcome-mapping';
}

function compareAttentionItems(a: ExecutiveAttentionQueueItem, b: ExecutiveAttentionQueueItem) {
  return b.score - a.score || a.title.localeCompare(b.title) || a.reason.localeCompare(b.reason);
}

function severityScore(severity: OutcomeMappingGap['severity']) {
  if (severity === 'high') return 20;
  if (severity === 'medium') return 10;
  return 4;
}

function daysBetween(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00Z`).getTime();
  const end = new Date(`${endDate}T00:00:00Z`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.floor((end - start) / 86_400_000);
}

function formatShortDate(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : SHORT_DATE.format(parsed);
}

function dateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

function isAttentionItem(item: ExecutiveAttentionQueueItem | null): item is ExecutiveAttentionQueueItem {
  return Boolean(item);
}
