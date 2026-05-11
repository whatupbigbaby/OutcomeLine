import {
  getBriefingReadiness,
  type IncrementalValueItem,
  type OutcomeMappingGap,
  type RepairAction,
  type TimelineMarker,
  type ValueItemContributionClaim,
} from '@value-trak/types';

export type LeadershipDecisionType =
  | 'Scale'
  | 'Validate'
  | 'Re-scope'
  | 'Unblock'
  | 'Defer'
  | 'Retire';

export type LeadershipDecisionStatus = 'Recommended' | 'Recorded' | 'In review' | 'Resolved';

export type LeadershipDecisionTargetType =
  | 'Program'
  | 'Initiative'
  | 'Value item'
  | 'Benefit story';

export type LeadershipDecisionItem = {
  id: string;
  decision: LeadershipDecisionType;
  targetLabel: string;
  targetType: LeadershipDecisionTargetType;
  reason: string;
  owner?: string;
  status: LeadershipDecisionStatus;
  dateLabel: string;
  priority: number;
};

export type LeadershipDecisionSource = {
  id: string;
  title: string;
  targetType?: LeadershipDecisionTargetType;
  programName?: string;
  initiativeName?: string;
  ownerName?: string;
  outcomeStatement?: string;
  evidenceSummary?: string;
  startDate?: string;
  timing?: 'recent' | 'upcoming' | 'outside';
  impactScore?: number;
  contributionClaims?: readonly ValueItemContributionClaim[];
  initiativeStatus?: string;
};

export type LeadershipDecisionLedgerInput = {
  sources?: readonly LeadershipDecisionSource[];
  repairActions?: readonly RepairAction[];
  gaps?: readonly OutcomeMappingGap[];
  limit?: number;
};

const SHORT_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

export function buildLeadershipDecisionLedger({
  sources = [],
  repairActions = [],
  gaps = [],
  limit = 5,
}: LeadershipDecisionLedgerInput): LeadershipDecisionItem[] {
  const decisions = [
    ...repairActions.map(repairActionToLeadershipDecision),
    ...gaps.filter((gap) => gap.count > 0).map(gapToLeadershipDecision),
    ...sources.map(sourceToLeadershipDecision).filter(isDecision),
  ];

  const deduped = new Map<string, LeadershipDecisionItem>();
  for (const decision of decisions.sort(compareLeadershipDecisions)) {
    const key = `${decision.targetType}:${decision.targetLabel}:${decision.decision}`;
    if (!deduped.has(key)) {
      deduped.set(key, decision);
    }
  }

  return [...deduped.values()].slice(0, limit);
}

export function incrementalValueItemToDecisionSource(
  item: IncrementalValueItem,
  programName?: string,
): LeadershipDecisionSource {
  return {
    id: item.id,
    title: item.title,
    targetType: 'Value item',
    programName,
    initiativeName: item.initiative?.shortTitle || item.initiative?.title,
    ownerName: item.initiative?.owner?.displayName || item.initiative?.sponsorName,
    outcomeStatement: item.outcomeStatement,
    evidenceSummary: item.evidenceSummary,
    startDate: item.startDate,
    impactScore: item.impactScore,
    contributionClaims: item.contributionClaims ?? [],
    initiativeStatus: item.initiative?.status,
  };
}

export function timelineMarkerToDecisionSource(
  marker: TimelineMarker,
  context: { initiativeName?: string; programName?: string; ownerName?: string } = {},
): LeadershipDecisionSource {
  return {
    id: marker.id,
    title: marker.title,
    targetType: 'Value item',
    programName: context.programName,
    initiativeName: context.initiativeName,
    ownerName: context.ownerName,
    outcomeStatement: marker.outcomeStatement,
    evidenceSummary: marker.evidenceSummary,
    startDate: marker.startDate,
    timing: marker.timing,
    impactScore: marker.impactScore,
    contributionClaims: marker.contributionClaims ?? [],
  };
}

export function repairActionToLeadershipDecision(action: RepairAction): LeadershipDecisionItem {
  return {
    id: `repair-${action.id}`,
    decision: decisionForRepairAction(action),
    targetLabel: action.businessContext || action.title,
    targetType: targetTypeForRepairAction(action),
    reason: action.recommendedNextStep || action.description,
    owner: action.ownerName,
    status: statusForRepairAction(action),
    dateLabel: action.dueDate ? `Review by ${formatShortDate(action.dueDate)}` : 'Review window open',
    priority: priorityForRepairAction(action),
  };
}

function sourceToLeadershipDecision(
  source: LeadershipDecisionSource,
): LeadershipDecisionItem | null {
  if (source.initiativeStatus === 'cancelled') {
    return sourceDecision(source, 'Retire', 'Roadmap work is cancelled; confirm the value story should stay visible.', 4);
  }
  if (source.initiativeStatus === 'on_hold') {
    return sourceDecision(source, 'Defer', 'Roadmap work is on hold; decide whether the value story remains in scope.', 4);
  }

  const claim = strongestClaim(source.contributionClaims ?? []);
  if (!claim) {
    return sourceDecision(
      source,
      'Validate',
      'No supported value claim is linked yet; validate the business outcome before briefing.',
      3,
    );
  }

  const readiness = getBriefingReadiness(claim);
  if (claim.realizationStatus === 'at_risk' || readiness === 'at_risk') {
    return sourceDecision(
      source,
      'Unblock',
      'Value story is at risk; remove the blocker before leadership treats it as briefable.',
      0,
    );
  }
  if (readiness === 'needs_evidence') {
    return sourceDecision(
      source,
      'Validate',
      'Evidence is needed before this value story is ready to brief.',
      1,
    );
  }
  if (readiness === 'needs_validation') {
    return sourceDecision(
      source,
      'Validate',
      'Forecast or attribution needs validation before this becomes an executive-ready story.',
      2,
    );
  }
  if (readiness === 'needs_revision' || readiness === 'not_ready') {
    return sourceDecision(
      source,
      'Re-scope',
      'Value story needs clearer outcome language before it can support a leadership decision.',
      3,
    );
  }
  if (readiness === 'ready' && (source.impactScore ?? 0) >= 7) {
    return sourceDecision(
      source,
      'Scale',
      'Ready to brief with strong impact posture; decide whether to scale the operating pattern.',
      5,
      'Recorded',
    );
  }

  return null;
}

function gapToLeadershipDecision(gap: OutcomeMappingGap): LeadershipDecisionItem {
  const targetLabel =
    gap.affectedRecordSamples[0] ||
    gap.affectedOutcomeNames[0] ||
    gap.affectedProgramNames[0] ||
    'Portfolio value story';
  return {
    id: `gap-${gap.gapId}`,
    decision: decisionForGap(gap),
    targetLabel,
    targetType: gap.affectedRecordSamples.length ? 'Value item' : 'Benefit story',
    reason: gap.recommendedAction || gap.actionLabel || gap.title,
    status: 'Recommended',
    dateLabel: 'Review in governance',
    priority: gap.severity === 'high' ? 1 : gap.severity === 'medium' ? 3 : 5,
  };
}

function sourceDecision(
  source: LeadershipDecisionSource,
  decision: LeadershipDecisionType,
  reason: string,
  priority: number,
  status: LeadershipDecisionStatus = 'Recommended',
): LeadershipDecisionItem {
  return {
    id: `source-${source.id}-${decision}`,
    decision,
    targetLabel: source.title,
    targetType: source.targetType ?? 'Value item',
    reason,
    owner: source.ownerName,
    status,
    dateLabel: source.startDate ? formatSourceDate(source.startDate, source.timing) : 'Review window open',
    priority,
  };
}

function strongestClaim(claims: readonly ValueItemContributionClaim[]) {
  return [...claims].sort((a, b) => claimPriority(a) - claimPriority(b))[0];
}

function claimPriority(claim: ValueItemContributionClaim) {
  const readiness = getBriefingReadiness(claim);
  if (claim.realizationStatus === 'at_risk' || readiness === 'at_risk') return 0;
  if (readiness === 'needs_evidence') return 1;
  if (readiness === 'needs_validation') return 2;
  if (readiness === 'needs_revision' || readiness === 'not_ready') return 3;
  if (readiness === 'ready') return 4;
  return 5;
}

function decisionForRepairAction(action: RepairAction): LeadershipDecisionType {
  if (action.priority === 'executive_attention') return 'Unblock';
  if (action.issueType === 'value_statement_unclear' || action.issueType === 'kpi_mapping_gap') {
    return 'Re-scope';
  }
  return 'Validate';
}

function decisionForGap(gap: OutcomeMappingGap): LeadershipDecisionType {
  const text = `${gap.title} ${gap.recommendedAction} ${gap.actionLabel}`;
  if (gap.severity === 'high' && /risk|at[- ]risk|block/i.test(text)) {
    return 'Unblock';
  }
  if (/statement|mapping|scope|unclear/i.test(text)) {
    return 'Re-scope';
  }
  return 'Validate';
}

function targetTypeForRepairAction(action: RepairAction): LeadershipDecisionTargetType {
  if (action.scopeType === 'program') return 'Program';
  if (action.scopeType === 'initiative') return 'Initiative';
  if (action.scopeType === 'value_item') return 'Value item';
  return 'Benefit story';
}

function statusForRepairAction(action: RepairAction): LeadershipDecisionStatus {
  if (action.status === 'resolved') return 'Resolved';
  if (action.status === 'assigned' || action.status === 'in_review') return 'In review';
  return 'Recorded';
}

function priorityForRepairAction(action: RepairAction) {
  if (action.status === 'resolved') return 8;
  if (action.priority === 'executive_attention') return 0;
  if (action.priority === 'high') return 1;
  if (action.priority === 'medium') return 3;
  return 5;
}

function compareLeadershipDecisions(a: LeadershipDecisionItem, b: LeadershipDecisionItem) {
  return a.priority - b.priority || a.decision.localeCompare(b.decision) || a.targetLabel.localeCompare(b.targetLabel);
}

function isDecision(item: LeadershipDecisionItem | null): item is LeadershipDecisionItem {
  return Boolean(item);
}

function formatSourceDate(date: string, timing?: LeadershipDecisionSource['timing']) {
  const prefix = timing === 'upcoming' ? 'Forecast' : timing === 'recent' ? 'Proof' : 'Review';
  return `${prefix}: ${formatShortDate(date)}`;
}

function formatShortDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : SHORT_DATE.format(parsed);
}
