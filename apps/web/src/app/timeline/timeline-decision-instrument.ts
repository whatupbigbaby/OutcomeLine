import {
  briefingReadinessLabel,
  contributionClaimReviewBadges,
  contributionReviewBadgeLabel,
  contributionTypeLabel,
  dateOnly,
  evidenceTypeLabel,
  formatEvidenceSignalDisplay,
  getBriefingReadiness,
  getReviewState,
  latestEvidenceSignal,
  leadingIndicatorById,
  outcomeMetricById,
  realizationStatusLabel,
  reviewStateLabel,
  type EvidenceSignal,
  type SavedCadenceView,
  type TimelineMarker,
  type TimelineResponse,
  type ValueItemContributionClaim,
} from '@value-trak/types';

export type TimelineLeadershipAction =
  | 'Accelerate'
  | 'Unblock'
  | 'Fund'
  | 'Validate'
  | 'De-scope'
  | 'Escalate'
  | 'Refresh evidence'
  | 'Refresh proof'
  | 'Assign owner'
  | 'Confirm review';

export type TimelinePostureTone = 'positive' | 'neutral' | 'warning' | 'critical';

export type TimelinePosture = {
  key: string;
  label: string;
  tone: TimelinePostureTone;
};

export type TimelineMarkerContext = {
  marker: TimelineMarker;
  initiative?: TimelineResponse['programs'][number]['initiatives'][number];
  program?: TimelineResponse['programs'][number];
};

export type OperationsPressure = {
  constraint: string;
  valueRelief: string;
  reliefExpected: string;
  confidence: string;
  tone: TimelinePostureTone;
};

export type TimelineMarkerDecision = {
  markerId: string;
  action: TimelineLeadershipAction;
  decisionNeeded: string;
  whyOutcomeChanges: string;
  operatingConsequence: string;
  evidencePosture: TimelinePosture;
  financePosture: TimelinePosture;
  valuePostures: TimelinePosture[];
  evidenceSource: string;
  evidenceSourceType: string;
  evidenceSourceDetail: string;
  lastUpdatedLabel: string;
  owner: string;
  confidence: string;
  validationState: string;
  staleEvidenceWarning?: string;
  consequenceLabels: string[];
  operationsPressure: OperationsPressure;
  customerProgramConsequence: string;
  nextReviewCue: string;
  qualityGravity?: TimelinePosture;
  primaryClaim?: ValueItemContributionClaim;
  primaryEvidence?: EvidenceSignal;
};

export type ExecutiveDecisionStripItem = {
  id: string;
  label: string;
  value: string;
  action: TimelineLeadershipAction;
  detail: string;
  tone: TimelinePostureTone;
};

export type ChangedSinceReviewSignal = {
  label: string;
  summary: string;
  baselineLabel: string;
  items: string[];
  hasSnapshot: boolean;
};

export type ExecutiveDecisionStrip = {
  headline: string;
  items: ExecutiveDecisionStripItem[];
  changedSinceReview: ChangedSinceReviewSignal;
};

export type TimelineMarkerDecisionContext = {
  context: TimelineMarkerContext;
  decision: TimelineMarkerDecision;
};

export function markerContextsFromTimeline(
  timeline: TimelineResponse | null | undefined,
  startDate?: string,
  endDate?: string,
): TimelineMarkerContext[] {
  const contexts: TimelineMarkerContext[] = [];
  for (const program of timeline?.programs ?? []) {
    for (const initiative of program.initiatives) {
      for (const marker of initiative.valueMarkers) {
        if (startDate && marker.startDate < startDate) {
          continue;
        }
        if (endDate && marker.startDate > endDate) {
          continue;
        }
        contexts.push({ marker, initiative, program });
      }
    }
  }
  return contexts;
}

export function buildExecutiveDecisionStrip(
  contexts: TimelineMarkerContext[],
  activeSavedView?: SavedCadenceView | null,
  today = dateOnly(),
  reviewBaselineDate?: string,
): ExecutiveDecisionStrip {
  const decisions = contexts.map((context) => ({ context, decision: deriveMarkerDecision(context, today) }));
  return buildExecutiveDecisionStripFromDecisions(
    decisions,
    activeSavedView,
    today,
    reviewBaselineDate,
  );
}

export function buildExecutiveDecisionStripFromDecisions(
  decisionContexts: TimelineMarkerDecisionContext[],
  activeSavedView?: SavedCadenceView | null,
  today = dateOnly(),
  reviewBaselineDate?: string,
): ExecutiveDecisionStrip {
  const decisions = decisionContexts.map((item) => item.decision);
  const decisionsNeeded = decisions.filter((decision) => decision.action !== 'Confirm review');
  const risks = decisions.filter((decision) =>
    ['critical', 'warning'].includes(decision.evidencePosture.tone) ||
    ['Escalate', 'Unblock', 'De-scope', 'Refresh evidence'].includes(decision.action),
  );
  const validated = decisions.filter((decision) =>
    decision.valuePostures.some((posture) => posture.key === 'validated' || posture.key === 'finance_reviewed' || posture.key === 'validated_finance'),
  );
  const weakEvidence = decisions.filter((decision) =>
    ['evidence_weak', 'evidence_stale', 'needs_validation', 'evidence_missing'].includes(decision.evidencePosture.key),
  );
  const forecastOnly = decisions.filter((decision) => decision.financePosture.key === 'forecast_only' || decision.valuePostures.some((posture) => posture.key === 'forecast_only'));
  const blockedLate = decisions.filter((decision) => isBlockedOrLate(decision, today));
  const financeQueue = decisions.filter((decision) => decision.financePosture.key === 'forecast_only').length;
  const qualityQueue = decisions.filter((decision) => decision.qualityGravity).length;
  const operationsQueue = decisions.filter((decision) =>
    ['warning', 'critical'].includes(decision.operationsPressure.tone),
  ).length;

  const topAction = decisionsNeeded[0]?.action ?? 'Confirm review';
  return {
    headline: decisionsNeeded.length
      ? `${decisionsNeeded.length} leadership decision${decisionsNeeded.length === 1 ? '' : 's'} in this view`
      : 'No urgent leadership decision surfaced in this view',
    items: [
      {
        id: 'decisions-needed',
        label: 'Decisions needed',
        value: String(decisionsNeeded.length),
        action: topAction,
        detail: summarizeDecisionTargets(decisionsNeeded, 'Ready for leadership challenge'),
        tone: decisionsNeeded.length ? 'warning' : 'neutral',
      },
      {
        id: 'risks-requiring-action',
        label: 'Risks requiring action',
        value: String(risks.length),
        action: risks.some((risk) => risk.action === 'Escalate') ? 'Escalate' : 'Unblock',
        detail: summarizeDecisionTargets(risks, 'No stale, blocked, or weak-proof value items'),
        tone: risks.length ? 'critical' : 'positive',
      },
      {
        id: 'validated-wins',
        label: 'Validated wins',
        value: String(validated.length),
        action: validated.length ? 'Accelerate' : 'Confirm review',
        detail: summarizeDecisionTargets(validated, 'No validated wins in the selected window'),
        tone: validated.length ? 'positive' : 'neutral',
      },
      {
        id: 'weak-proof-links',
        label: 'Proof gaps',
        value: String(weakEvidence.length),
        action: weakEvidence.length ? 'Refresh proof' : 'Confirm review',
        detail: summarizeDecisionTargets(weakEvidence, 'Proof support is reviewable'),
        tone: weakEvidence.length ? 'warning' : 'positive',
      },
      {
        id: 'forecast-only-value',
        label: 'Forecast-only value',
        value: String(forecastOnly.length),
        action: forecastOnly.length ? 'Validate' : 'Confirm review',
        detail: summarizeDecisionTargets(forecastOnly, 'No forecast-only financial value'),
        tone: forecastOnly.length ? 'warning' : 'positive',
      },
      {
        id: 'blocked-late',
        label: 'Blocked or late',
        value: String(blockedLate.length),
        action: blockedLate.length ? 'Unblock' : 'Confirm review',
        detail: summarizeDecisionTargets(blockedLate, 'No blocked or late value moments'),
        tone: blockedLate.length ? 'critical' : 'positive',
      },
      {
        id: 'validation-queue',
        label: 'Finance / Ops / Quality validation',
        value: String(financeQueue + operationsQueue + qualityQueue),
        action: financeQueue + operationsQueue + qualityQueue ? 'Validate' : 'Confirm review',
        detail: `Finance ${financeQueue} | Operations ${operationsQueue} | Quality ${qualityQueue}`,
        tone: financeQueue + operationsQueue + qualityQueue ? 'warning' : 'positive',
      },
    ],
    changedSinceReview: buildChangedSinceReview(
      decisionContexts,
      reviewBaselineDate ?? activeSavedView?.updatedAt?.slice(0, 10),
      today,
    ),
  };
}

export function buildOperationsPressureSummary(
  contexts: TimelineMarkerContext[],
  today = dateOnly(),
): OperationsPressure[] {
  return buildOperationsPressureSummaryFromDecisions(
    contexts.map((context) => ({ context, decision: deriveMarkerDecision(context, today) })),
  );
}

export function buildOperationsPressureSummaryFromDecisions(
  decisionContexts: TimelineMarkerDecisionContext[],
): OperationsPressure[] {
  const pressureByConstraint = new Map<string, TimelineMarkerDecision[]>();
  for (const { decision } of decisionContexts) {
    const existing = pressureByConstraint.get(decision.operationsPressure.constraint) ?? [];
    existing.push(decision);
    pressureByConstraint.set(decision.operationsPressure.constraint, existing);
  }
  return Array.from(pressureByConstraint.entries())
    .map(([constraint, decisions]) => {
      const sorted = decisions.sort(
        (a, b) => pressureScore(b) - pressureScore(a) || a.operationsPressure.reliefExpected.localeCompare(b.operationsPressure.reliefExpected),
      );
      const representative = sorted[0];
      return {
        constraint,
        valueRelief: representative.markerId ? representative.operationsPressure.valueRelief : `${decisions.length} value moments`,
        reliefExpected: representative.operationsPressure.reliefExpected,
        confidence: `${decisions.length} item${decisions.length === 1 ? '' : 's'} | ${representative.operationsPressure.confidence}`,
        tone: sorted.some((decision) => decision.operationsPressure.tone === 'critical')
          ? 'critical'
          : sorted.some((decision) => decision.operationsPressure.tone === 'warning')
            ? 'warning'
            : representative.operationsPressure.tone,
      };
    })
    .sort((a, b) => toneRank(b.tone) - toneRank(a.tone) || a.constraint.localeCompare(b.constraint))
    .slice(0, 4);
}

export function deriveMarkerDecision(
  contextOrMarker: TimelineMarkerContext | TimelineMarker,
  today = dateOnly(),
): TimelineMarkerDecision {
  const context = 'marker' in contextOrMarker ? contextOrMarker : { marker: contextOrMarker };
  const marker = context.marker;
  const claims = markerClaims(marker);
  const evidence = markerEvidenceSignals(marker);
  const primaryClaim = choosePrimaryClaim(claims, today);
  const primaryEvidence = latestEvidenceSignal(evidence);
  const evidencePosture = deriveEvidencePosture(marker, claims, evidence, today);
  const financePosture = deriveFinancePosture(marker, claims, evidence);
  const valuePostures = uniquePostures([
    evidencePosture,
    financePosture,
    deriveValueCredibilityPosture(marker, claims, evidence, today),
  ]);
  const consequenceLabels = aerospaceConsequenceLabels(marker, primaryClaim);
  const qualityGravity = qualityCompliancePosture(marker, consequenceLabels, evidencePosture, claims);
  const operationsPressure = operationsPressureForMarker(marker, context, consequenceLabels, today);
  const owner = primaryClaim?.reviewOwner || context.initiative?.owner?.displayName || context.program?.ownerName || context.program?.sponsorName || 'Owner not assigned';
  const source = evidenceSourceFor(primaryEvidence, marker, primaryClaim);
  const action = leadershipActionFor({
    marker,
    context,
    evidencePosture,
    financePosture,
    qualityGravity,
    operationsPressure,
    owner,
    today,
  });
  return {
    markerId: marker.id,
    action,
    decisionNeeded: decisionNeededText(action, marker, evidencePosture, financePosture, qualityGravity, operationsPressure),
    whyOutcomeChanges: whyThisWorkChangesOutcome(marker, primaryClaim),
    operatingConsequence: operatingConsequenceText(consequenceLabels, operationsPressure),
    evidencePosture,
    financePosture,
    valuePostures,
    evidenceSource: source.label,
    evidenceSourceType: source.type,
    evidenceSourceDetail: source.detail,
    lastUpdatedLabel: lastUpdatedLabel(marker, primaryClaim, primaryEvidence),
    owner,
    confidence: confidenceLabel(primaryClaim?.confidence ?? marker.confidenceLevel),
    validationState: validationStateLabel(marker, primaryClaim, evidencePosture, today),
    staleEvidenceWarning: staleEvidenceWarning(claims, evidencePosture, qualityGravity, today),
    consequenceLabels,
    operationsPressure,
    customerProgramConsequence: customerProgramConsequence(context, consequenceLabels),
    nextReviewCue: nextReviewCue(primaryClaim, today),
    qualityGravity,
    primaryClaim,
    primaryEvidence,
  };
}

export function clusterDecisionSummary(markers: TimelineMarker[], today = dateOnly()) {
  const decisions = markers.map((marker) => deriveMarkerDecision(marker, today));
  const validated = decisions.filter((decision) => decision.valuePostures.some((posture) => posture.key === 'validated')).length;
  const forecast = decisions.filter((decision) => decision.valuePostures.some((posture) => posture.key === 'forecast_only')).length;
  const stale = decisions.filter((decision) => decision.evidencePosture.key === 'evidence_stale').length;
  const weak = decisions.filter((decision) => ['evidence_weak', 'evidence_missing', 'needs_validation'].includes(decision.evidencePosture.key)).length;
  const blocked = decisions.filter((decision) => isBlockedOrLate(decision, today)).length;
  const cautions = [
    stale ? `${stale} stale` : '',
    weak ? `${weak} weak or validation-needed` : '',
    blocked ? `${blocked} blocked/late` : '',
    forecast ? `${forecast} forecast` : '',
  ].filter(Boolean);
  return {
    text: `${markers.length} value moments: ${validated} validated, ${forecast} forecast, ${stale} stale, ${blocked} blocked`,
    caution: cautions.length ? `Cluster includes ${cautions.join(', ')}. Open cluster to review validation risks.` : '',
    hasRisk: Boolean(stale || weak || blocked),
  };
}

function markerClaims(marker: TimelineMarker) {
  return marker.contributionClaims ?? [];
}

function markerEvidenceSignals(marker: TimelineMarker) {
  return markerClaims(marker).flatMap((claim) => claim.evidenceSignals ?? []);
}

function choosePrimaryClaim(claims: ValueItemContributionClaim[], today: string) {
  return [...claims].sort((a, b) => claimPriority(b, today) - claimPriority(a, today))[0];
}

function claimPriority(claim: ValueItemContributionClaim, today: string) {
  const readiness = getBriefingReadiness(claim, { now: today });
  const readinessScore: Record<string, number> = {
    ready: 70,
    needs_validation: 62,
    needs_revision: 58,
    at_risk: 74,
    needs_evidence: 50,
    not_ready: 42,
  };
  const statusScore: Record<string, number> = {
    validated: 70,
    realized: 62,
    partially_realized: 58,
    at_risk: 72,
    forecasted: 48,
    in_progress: 44,
    planned: 36,
    hypothesized: 32,
    not_realized: 26,
  };
  return (
    (readinessScore[readiness] ?? 0) +
    (statusScore[claim.realizationStatus] ?? 0) +
    (claim.evidenceSignals?.length ?? claim.evidenceSignalIds?.length ?? 0) * 4
  );
}

function deriveEvidencePosture(
  marker: TimelineMarker,
  claims: ValueItemContributionClaim[],
  evidence: EvidenceSignal[],
  today: string,
): TimelinePosture {
  const badges = claims.flatMap((claim) => contributionClaimReviewBadges(claim, { now: today }));
  if (claims.some((claim) => claim.realizationStatus === 'at_risk') || badges.includes('at_risk')) {
    return { key: 'unresolved_risk', label: 'Unresolved risk', tone: 'critical' };
  }
  if (badges.includes('stale_evidence')) {
    return { key: 'evidence_stale', label: 'Evidence stale', tone: 'critical' };
  }
  if (!evidence.length && !marker.evidenceSummary?.trim()) {
    return { key: 'evidence_missing', label: 'Evidence missing', tone: 'critical' };
  }
  if (badges.includes('validation_needed') || claims.some((claim) => getBriefingReadiness(claim, { now: today }) === 'needs_validation')) {
    return { key: 'needs_validation', label: 'Watch', tone: 'warning' };
  }
  if (evidence.some((signal) => signal.evidenceStrength === 'weak')) {
    return { key: 'evidence_weak', label: 'Evidence weak', tone: 'warning' };
  }
  if (claims.some((claim) => claim.realizationStatus === 'validated')) {
    return { key: 'validated', label: 'Validated', tone: 'positive' };
  }
  if (evidence.some((signal) => signal.evidenceType === 'measured' || signal.evidenceType === 'observed_outcome_signal' || signal.evidenceType === 'realization_review')) {
    return { key: 'operational_proof_only', label: 'Operational proof only', tone: 'positive' };
  }
  if (marker.quantificationType === 'directional' || evidence.some((signal) => signal.evidenceType === 'directional_signal')) {
    return { key: 'directional', label: 'Directional', tone: 'neutral' };
  }
  return { key: 'evidence_current', label: 'Evidence current', tone: 'positive' };
}

function deriveFinancePosture(
  marker: TimelineMarker,
  claims: ValueItemContributionClaim[],
  evidence: EvidenceSignal[],
): TimelinePosture {
  const financialEvidence = evidence.filter(isFinancialEvidence);
  const hasFinancialClaim = claims.some((claim) => isFinancialForecast(claim.forecastedImpact?.displayValue) || isFinancialForecast(claim.forecastedImpact?.unitOfMeasure));
  if (!financialEvidence.length && !hasFinancialClaim) {
    return { key: 'not_financial', label: 'Not financial', tone: 'neutral' };
  }
  if (claims.some((claim) => claim.realizationStatus === 'validated') && financialEvidence.some((signal) => isFinanceSource(signal.sourceSystem))) {
    return { key: 'validated_finance', label: 'Validated', tone: 'positive' };
  }
  if (financialEvidence.some((signal) => isFinanceSource(signal.sourceSystem) || /finance/i.test(signal.sourceLabel ?? ''))) {
    return { key: 'finance_reviewed', label: 'Finance-reviewed', tone: 'positive' };
  }
  if (claims.some((claim) => claim.realizationStatus === 'forecasted') || financialEvidence.length || hasFinancialClaim || marker.quantificationType === 'estimated_numeric') {
    return { key: 'forecast_only', label: 'Upcoming', tone: 'warning' };
  }
  return { key: 'not_financial', label: 'Not financial', tone: 'neutral' };
}

function deriveValueCredibilityPosture(
  marker: TimelineMarker,
  claims: ValueItemContributionClaim[],
  evidence: EvidenceSignal[],
  today: string,
): TimelinePosture {
  if (claims.some((claim) => claim.realizationStatus === 'validated')) {
    return { key: 'validated', label: 'Validated', tone: 'positive' };
  }
  if (claims.some((claim) => claim.realizationStatus === 'forecasted' || claim.realizationStatus === 'planned' || claim.realizationStatus === 'hypothesized') || marker.timing === 'upcoming') {
    return { key: 'forecast_only', label: 'Upcoming', tone: 'warning' };
  }
  if (evidence.some((signal) => signal.evidenceStrength === 'weak') || claims.some((claim) => contributionClaimReviewBadges(claim, { now: today }).includes('validation_needed'))) {
    return { key: 'evidence_weak', label: 'Evidence weak', tone: 'warning' };
  }
  if (marker.quantificationType === 'directional') {
    return { key: 'directional', label: 'Directional', tone: 'neutral' };
  }
  return { key: 'needs_validation', label: 'Watch', tone: 'warning' };
}

function aerospaceConsequenceLabels(marker: TimelineMarker, claim?: ValueItemContributionClaim): string[] {
  const text = [
    marker.title,
    marker.outcomeStatement,
    marker.technicalInputSummary,
    marker.valueCategoryName,
    marker.evidenceSummary,
    ...marker.kpis.map((kpi) => `${kpi.kpiName} ${kpi.description}`),
    claim?.claimSummary,
    claim?.valueHypothesis,
    claim?.leadershipInterpretation,
    claim ? outcomeMetricById(claim.outcomeMetricId)?.name : '',
    ...(claim?.leadingIndicatorIds ?? []).map((id) => leadingIndicatorById(id)?.name ?? ''),
  ].join(' ').toLowerCase();
  const labels: string[] = [];
  addLabelIf(labels, text, ['delivery', 'release', 'schedule adherence', 'completion', 'finished-to-released'], 'Delivery protection');
  addLabelIf(labels, text, ['shortage', 'missing part', 'material readiness', 'material availability'], 'Shortage risk');
  addLabelIf(labels, text, ['supplier', 'vendor', 'past-due po', 'po lines', 'asn'], 'Supplier recovery');
  addLabelIf(labels, text, ['bfe'], 'BFE visibility');
  addLabelIf(labels, text, ['long-lead', 'lead time', 'critical materials'], 'Long-lead constraint');
  addLabelIf(labels, text, ['mrb', 'nonconformance', 'disposition'], 'MRB aging');
  addLabelIf(labels, text, ['aog', 'aircraft on ground', 'urgent case'], 'AOG response');
  addLabelIf(labels, text, ['quality', 'containment', 'escape', 'first-pass', 'rework', 'qms'], 'Quality containment');
  addLabelIf(labels, text, ['audit', 'inspection package', 'inspection readiness', 'record completeness'], 'Audit readiness');
  addLabelIf(labels, text, ['certification', 'compliance'], 'Certification dependency');
  addLabelIf(labels, text, ['engineering response', 'plm', 'mes', 'routing', 'work instruction', 'change aging'], 'Engineering response');
  addLabelIf(labels, text, ['working capital', 'capital release', 'inventory', 'buffer', 'carrying cost'], 'Working capital exposure');
  addLabelIf(labels, text, ['customer', 'commitment', 'contract', 'operator'], 'Customer commitment');
  addLabelIf(labels, text, ['fleet', 'return-to-service', 'aircraft availability'], 'Fleet impact');
  addLabelIf(labels, text, ['spare', 'service parts', 'stockout', 'fill rate'], 'Service-parts readiness');
  addLabelIf(labels, text, ['machine', 'downtime', 'oee', 'mttr', 'telemetry'], 'Line disruption');
  return labels.length ? labels.slice(0, 4) : ['Operational visibility'];
}

function operationsPressureForMarker(
  marker: TimelineMarker,
  context: TimelineMarkerContext,
  labels: string[],
  today: string,
): OperationsPressure {
  const constraint = chooseConstraint(labels, marker);
  const statusBlocked = context.initiative?.status === 'on_hold' || context.initiative?.status === 'cancelled';
  const forecastLate = marker.startDate < today && markerClaims(marker).some((claim) =>
    ['forecasted', 'planned', 'hypothesized', 'in_progress', 'at_risk'].includes(claim.realizationStatus),
  );
  const tone: TimelinePostureTone = statusBlocked || forecastLate ? 'critical' : marker.confidenceLevel === 'low' ? 'warning' : 'neutral';
  const reliefExpected = marker.startDate >= today
    ? `Relief expected ${formatCompactDate(marker.startDate)}`
    : `Evidence reviewed ${formatCompactDate(latestActivityDate(marker) ?? marker.startDate)}`;
  return {
    constraint,
    valueRelief: marker.title,
    reliefExpected,
    confidence: confidenceLabel(markerClaims(marker)[0]?.confidence ?? marker.confidenceLevel),
    tone,
  };
}

function qualityCompliancePosture(
  marker: TimelineMarker,
  labels: string[],
  evidencePosture: TimelinePosture,
  claims: ValueItemContributionClaim[],
): TimelinePosture | undefined {
  const qualityRelevant = labels.some((label) =>
    ['Quality containment', 'Audit readiness', 'Certification dependency', 'MRB aging'].includes(label),
  ) || /quality|inspection|audit|certification|compliance|rework|escape/i.test(`${marker.title} ${marker.outcomeStatement} ${marker.valueCategoryName}`);
  if (!qualityRelevant) {
    return undefined;
  }
  if (evidencePosture.key === 'evidence_stale') {
    return { key: 'quality_stale', label: 'Compliance review needed', tone: 'critical' };
  }
  if (evidencePosture.key === 'evidence_missing' || evidencePosture.key === 'evidence_weak') {
    return { key: 'quality_weak', label: 'Containment evidence weak', tone: 'critical' };
  }
  if (claims.some((claim) => claim.realizationStatus === 'at_risk')) {
    return { key: 'quality_unresolved', label: 'Unresolved risk', tone: 'critical' };
  }
  if (labels.includes('Audit readiness')) {
    return { key: 'audit_ready', label: 'Audit readiness', tone: 'warning' };
  }
  return { key: 'release_critical', label: 'Release-critical', tone: 'warning' };
}

function leadershipActionFor(input: {
  marker: TimelineMarker;
  context: TimelineMarkerContext;
  evidencePosture: TimelinePosture;
  financePosture: TimelinePosture;
  qualityGravity?: TimelinePosture;
  operationsPressure: OperationsPressure;
  owner: string;
  today: string;
}): TimelineLeadershipAction {
  if (input.owner === 'Owner not assigned') {
    return 'Assign owner';
  }
  if (input.qualityGravity?.tone === 'critical') {
    return 'Escalate';
  }
  if (input.operationsPressure.tone === 'critical') {
    return 'Unblock';
  }
  if (input.evidencePosture.key === 'evidence_stale') {
    return 'Refresh evidence';
  }
  if (input.financePosture.key === 'forecast_only') {
    return input.marker.impactScore >= 8 ? 'Fund' : 'Validate';
  }
  if (input.evidencePosture.key === 'evidence_missing' && input.marker.confidenceLevel === 'low') {
    return 'De-scope';
  }
  if (['evidence_weak', 'needs_validation', 'directional'].includes(input.evidencePosture.key)) {
    return 'Validate';
  }
  if (input.evidencePosture.key === 'validated' && input.marker.impactScore >= 7.5) {
    return 'Accelerate';
  }
  return 'Confirm review';
}

function decisionNeededText(
  action: TimelineLeadershipAction,
  marker: TimelineMarker,
  evidencePosture: TimelinePosture,
  financePosture: TimelinePosture,
  qualityGravity: TimelinePosture | undefined,
  pressure: OperationsPressure,
) {
  if (qualityGravity?.tone === 'critical') {
    return `Decision needed: escalate stale or weak quality evidence before release-critical readout.`;
  }
  if (action === 'Unblock') {
    return `Decision needed: unblock ${pressure.constraint.toLowerCase()} path.`;
  }
  if (action === 'Fund') {
    return `Decision needed: fund scale-up after evidence refresh and finance validation.`;
  }
  if (action === 'De-scope') {
    return `Decision needed: de-scope unsupported value claim.`;
  }
  if (action === 'Refresh evidence') {
    return `Decision needed: refresh evidence before LT readout.`;
  }
  if (action === 'Assign owner') {
    return `Decision needed: assign accountable owner for validation.`;
  }
  if (action === 'Accelerate') {
    return `Decision needed: accelerate adoption or confirm next review.`;
  }
  if (financePosture.key === 'forecast_only') {
    return `Decision needed: validate finance posture before treating forecast as value.`;
  }
  if (['evidence_weak', 'needs_validation', 'directional', 'evidence_missing'].includes(evidencePosture.key)) {
    return `Decision needed: validate claim before LT readout.`;
  }
  return `Decision needed: confirm review cue for ${marker.title}.`;
}

function whyThisWorkChangesOutcome(marker: TimelineMarker, claim?: ValueItemContributionClaim) {
  const text = `${marker.title} ${marker.outcomeStatement} ${marker.technicalInputSummary ?? ''}`.toLowerCase();
  if (/shortage|material|supplier/.test(text)) {
    return 'Earlier shortage warnings give planners more time to recover supplier and material constraints before release risk escalates.';
  }
  if (/plm|mes|routing|work instruction|engineering response|clarification/.test(text)) {
    return 'PLM-to-MES and engineering-response clarity reduces waiting time for routing, work instruction, and production blocker issues.';
  }
  if (/aog|repair|return-to-service|technical disposition/.test(text)) {
    return 'AOG and repair disposition speed improves return-to-service confidence for urgent field and fleet commitments.';
  }
  if (/mrb|bfe|working capital|inventory/.test(text)) {
    return 'MRB, BFE, and inventory visibility lets leaders act on aged exposure before working capital and release risk harden.';
  }
  if (/quality|inspection|audit|certification|nonconformance|rework/.test(text)) {
    return 'Quality and compliance readiness evidence reduces surprise release holds, audit risk, and containment uncertainty.';
  }
  return claim?.valueHypothesis || claim?.leadershipInterpretation || marker.outcomeStatement;
}

function evidenceSourceFor(
  evidence: EvidenceSignal | undefined,
  marker: TimelineMarker,
  claim?: ValueItemContributionClaim,
) {
  if (!evidence) {
    return {
      label: marker.evidenceSummary?.trim() || claim?.reviewNotes || 'No supporting evidence source captured',
      type: marker.evidenceSummary?.trim() ? 'Manually maintained tracker' : 'Evidence missing',
      detail: 'Evidence source needs confirmation before executive use.',
    };
  }
  if (isFinanceSource(evidence.sourceSystem)) {
    return {
      label: evidence.sourceLabel || evidence.signalName,
      type: 'Finance-reviewed evidence',
      detail: formatEvidenceSignalDisplay(evidence).primary,
    };
  }
  if (evidence.sourceSystem && evidence.sourceSystem !== 'Manual Review') {
    return {
      label: evidence.sourceLabel || `${evidence.sourceSystem} evidence`,
      type: 'System of record',
      detail: `${evidence.sourceSystem} | ${evidenceTypeLabel(evidence.evidenceType)}`,
    };
  }
  if (evidence.evidenceType === 'estimated') {
    return {
      label: evidence.sourceLabel || evidence.signalName,
      type: 'Manual estimate',
      detail: formatEvidenceSignalDisplay(evidence).primary,
    };
  }
  if (evidence.evidenceType === 'directional_signal' || evidence.evidenceStrength === 'weak') {
    return {
      label: evidence.sourceLabel || evidence.signalName,
      type: 'Directional signal',
      detail: formatEvidenceSignalDisplay(evidence).primary,
    };
  }
  return {
    label: evidence.sourceLabel || evidence.signalName,
    type: 'Governed operational review',
    detail: `${evidence.sourceSystem ?? 'Manual Review'} | ${formatEvidenceSignalDisplay(evidence).primary}`,
  };
}

function validationStateLabel(
  marker: TimelineMarker,
  claim: ValueItemContributionClaim | undefined,
  evidencePosture: TimelinePosture,
  today: string,
) {
  if (!claim) {
    return evidencePosture.key === 'evidence_missing' ? 'Validation missing' : evidencePosture.label;
  }
  const readiness = getBriefingReadiness(claim, { now: today });
  return `${realizationStatusLabel(claim.realizationStatus)} | ${briefingReadinessLabel(readiness)} | ${contributionTypeLabel(claim.contributionType)}`;
}

function nextReviewCue(claim: ValueItemContributionClaim | undefined, today: string) {
  if (!claim?.nextReviewDate) {
    return 'Confirm review cadence';
  }
  const state = getReviewState(claim, { now: today });
  if (state === 'overdue') {
    return `Review overdue since ${formatCompactDate(claim.nextReviewDate)}`;
  }
  return `${reviewStateLabel(state)}: ${formatCompactDate(claim.nextReviewDate)}`;
}

function lastUpdatedLabel(
  marker: TimelineMarker,
  claim: ValueItemContributionClaim | undefined,
  evidence: EvidenceSignal | undefined,
) {
  const latest = latestActivityDate(marker, claim, evidence);
  if (!latest) {
    return 'Freshness unknown';
  }
  return formatCompactDate(latest);
}

function staleEvidenceWarning(
  claims: ValueItemContributionClaim[],
  evidencePosture: TimelinePosture,
  qualityGravity: TimelinePosture | undefined,
  today: string,
) {
  if (qualityGravity?.tone === 'critical') {
    return `${qualityGravity.label}: quality/compliance evidence needs leadership attention.`;
  }
  if (evidencePosture.key !== 'evidence_stale') {
    return undefined;
  }
  const badges = claims.flatMap((claim) => contributionClaimReviewBadges(claim, { now: today }));
  return badges.map(contributionReviewBadgeLabel).join(', ') || 'Evidence is stale.';
}

function customerProgramConsequence(context: TimelineMarkerContext, labels: string[]) {
  const programName = context.program?.name ?? 'Program not captured';
  if (labels.some((label) => ['Customer commitment', 'Fleet impact', 'Delivery protection', 'Service-parts readiness'].includes(label))) {
    return `${programName}: protects program-safe delivery, fleet, sustainment, or customer commitment exposure; no specific aircraft, contract, or customer detail is captured.`;
  }
  return `${programName}: program-safe operating consequence is captured without specific aircraft, fleet, contract, or customer details.`;
}

function operatingConsequenceText(labels: string[], pressure: OperationsPressure) {
  const primary = labels[0] ?? 'Operational consequence';
  return `${primary}: ${pressure.constraint}`;
}

function isBlockedOrLate(decision: TimelineMarkerDecision, today: string) {
  return (
    decision.operationsPressure.tone === 'critical' ||
    (decision.primaryClaim?.nextReviewDate ? decision.primaryClaim.nextReviewDate < today : false)
  );
}

function buildChangedSinceReview(
  decisionContexts: TimelineMarkerDecisionContext[],
  baselineDate: string | undefined,
  today: string,
): ChangedSinceReviewSignal {
  const decisions = decisionContexts.map((item) => item.decision);
  const horizonStart = baselineDate ?? addDays(today, -30);
  const changed = decisions.filter((decision) => {
    const context = decisionContexts.find((item) => item.context.marker.id === decision.markerId)?.context;
    const latest = context ? latestActivityDate(context.marker, decision.primaryClaim, decision.primaryEvidence) : undefined;
    return latest ? latest > horizonStart : false;
  });
  const newlyValidated = changed.filter((decision) => decision.valuePostures.some((posture) => posture.key === 'validated')).length;
  const newlyStale = decisions.filter((decision) => decision.evidencePosture.key === 'evidence_stale').length;
  const blocked = changed.filter((decision) => isBlockedOrLate(decision, today)).length;
  const forecastCloser = changed.filter((decision) =>
    decision.valuePostures.some((posture) => posture.key === 'forecast_only') &&
    !['evidence_missing', 'evidence_weak'].includes(decision.evidencePosture.key),
  ).length;
  const ownerNeeded = decisions.filter((decision) => decision.action === 'Assign owner').length;
  const postureChanges = changed.filter((decision) => decision.action !== 'Confirm review').length;
  return {
    label: 'Changed since last review',
    summary: baselineDate
      ? `${changed.length} item${changed.length === 1 ? '' : 's'} changed since ${formatCompactDate(baselineDate)}.`
      : 'No prior review snapshot available; using recent updates, review dates, and stale proof records only.',
    baselineLabel: baselineDate ? `Baseline ${formatCompactDate(baselineDate)}` : 'No prior review snapshot available',
    items: [
      `${newlyValidated} newly validated win${newlyValidated === 1 ? '' : 's'}`,
      `${newlyStale} stale evidence item${newlyStale === 1 ? '' : 's'}`,
      `${blocked} new blocked/late item${blocked === 1 ? '' : 's'}`,
      `${forecastCloser} forecast item${forecastCloser === 1 ? '' : 's'} closer to proof`,
      `${postureChanges} decision posture change${postureChanges === 1 ? '' : 's'}`,
      `${ownerNeeded} needing owner or validation`,
    ],
    hasSnapshot: Boolean(baselineDate),
  };
}

function summarizeDecisionTargets(decisions: TimelineMarkerDecision[], fallback: string) {
  if (!decisions.length) {
    return fallback;
  }
  return decisions
    .slice(0, 2)
    .map((decision) => decision.primaryClaim?.reviewOwner || decision.operationsPressure.constraint)
    .join(' | ');
}

function latestActivityDate(
  marker: TimelineMarker,
  claim?: ValueItemContributionClaim,
  evidence?: EvidenceSignal,
) {
  const candidates = [
    marker.updatedAt?.slice(0, 10),
    claim?.lastReviewedDate,
    evidence?.timeWindow,
    ...(claim?.evidenceSignals ?? []).map((signal) => signal.timeWindow),
    ...(claim?.revisionHistory ?? []).map((revision) => revision.revisedAt?.slice(0, 10)),
  ].filter((value): value is string => Boolean(value));
  return candidates.sort().reverse()[0];
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return dateOnly(value);
}

function confidenceLabel(value?: string) {
  if (!value) {
    return 'Confidence not captured';
  }
  return `${capitalize(value)} confidence`;
}

function chooseConstraint(labels: string[], marker: TimelineMarker) {
  if (labels.includes('Shortage risk')) return 'Material readiness / shortage recovery';
  if (labels.includes('Supplier recovery')) return 'Supplier recovery path';
  if (labels.includes('MRB aging')) return 'MRB aging / disposition backlog';
  if (labels.includes('AOG response')) return 'AOG turnaround / return-to-service';
  if (labels.includes('Quality containment') || labels.includes('Audit readiness')) return 'Quality containment / release readiness';
  if (labels.includes('Engineering response')) return 'Manufacturing engineering response';
  if (labels.includes('Working capital exposure') || labels.includes('BFE visibility')) return 'Working capital / inventory exposure';
  if (labels.includes('Customer commitment') || labels.includes('Fleet impact')) return 'Customer or fleet commitment risk';
  if (labels.includes('Line disruption')) return 'Line disruption / equipment downtime';
  if (labels.includes('Delivery protection')) return 'Aircraft delivery impact';
  return marker.valueCategoryName || 'Operating constraint';
}

function addLabelIf(labels: string[], text: string, keywords: string[], label: string) {
  if (!labels.includes(label) && keywords.some((keyword) => text.includes(keyword))) {
    labels.push(label);
  }
}

function isFinancialEvidence(signal: EvidenceSignal) {
  return (
    isFinanceSource(signal.sourceSystem) ||
    /finance|\$|dollar|capital|cost/i.test(
      `${signal.sourceLabel ?? ''} ${signal.signalName} ${signal.signalSummary} ${signal.displayValue ?? ''} ${signal.unitOfMeasure ?? ''}`,
    )
  );
}

function isFinanceSource(sourceSystem?: string) {
  return /finance/i.test(sourceSystem ?? '');
}

function isFinancialForecast(value?: string) {
  return Boolean(value && /dollar|capital|\$|finance|cost|released/i.test(value));
}

function uniquePostures(postures: TimelinePosture[]) {
  const seen = new Set<string>();
  return postures.filter((posture) => {
    if (seen.has(posture.key)) {
      return false;
    }
    seen.add(posture.key);
    return true;
  });
}

function pressureScore(decision: TimelineMarkerDecision) {
  return toneRank(decision.operationsPressure.tone) * 100 + (decision.markerId ? 1 : 0);
}

function toneRank(tone: TimelinePostureTone) {
  const scores: Record<TimelinePostureTone, number> = {
    critical: 4,
    warning: 3,
    positive: 2,
    neutral: 1,
  };
  return scores[tone];
}

function formatCompactDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function capitalize(value: string) {
  return value ? `${value.charAt(0).toUpperCase()}${value.slice(1).replace(/_/g, ' ')}` : value;
}
