import type {
  IncrementalValueItem,
  Initiative,
  RepairAction,
  RepairActionIssueType,
  RepairActionPriority,
  RepairActionStatus,
} from '@value-trak/types';
import type { FinanceConfidenceSummary } from '../core/finance-confidence';

type InitiativeGovernanceInput = {
  initiative: Initiative;
  program?: { id: string; name?: string };
  valueItems: readonly IncrementalValueItem[];
  readiness: { state: string; label: string; summary: string };
  evidenceNeeded: boolean;
  valueCoverageState: string;
  valueCoverageLabel: string;
  sourceSystemSummary: string;
  financeConfidence?: FinanceConfidenceSummary;
};

export type InitiativeGovernanceRecordView = {
  action: RepairAction;
  id: string;
  sourceLabel: 'Saved support record';
  title: string;
  description: string;
  recommendedNextStep: string;
  issueLabel: string;
  priorityLabel: string;
  reviewOwnerLabel: string;
  nextReviewLabel: string;
  resolutionPosture: string;
  reviewNote?: string;
  auditSummary: string;
  isResolved: boolean;
  isReopened: boolean;
};

export type InitiativeGeneratedGovernanceGuidance = {
  id: string;
  sourceLabel: 'Generated readiness guidance';
  title: string;
  description: string;
  nextEvidenceStep: string;
  issueLabel: string;
};

export type InitiativeGovernanceContext = {
  persistedRecords: InitiativeGovernanceRecordView[];
  generatedGuidance?: InitiativeGeneratedGovernanceGuidance;
  hasContext: boolean;
};

export function governanceContextForInitiative(
  view: InitiativeGovernanceInput,
  actions: readonly RepairAction[],
): InitiativeGovernanceContext {
  const persistedRecords = actions
    .filter((action) => isRelatedGovernanceRecord(view, action))
    .sort(compareRepairActions)
    .map(governanceRecordView);
  const generatedGuidance = generatedGovernanceGuidance(view);
  return {
    persistedRecords,
    generatedGuidance,
    hasContext: persistedRecords.length > 0 || Boolean(generatedGuidance),
  };
}

function isRelatedGovernanceRecord(view: InitiativeGovernanceInput, action: RepairAction) {
  const valueItemIds = new Set(view.valueItems.map((item) => item.id));
  const contributionClaimIds = new Set(
    view.valueItems.flatMap((item) => (item.contributionClaims ?? []).map((claim) => claim.id)),
  );
  const evidenceSignalIds = new Set(
    view.valueItems.flatMap((item) =>
      (item.contributionClaims ?? []).flatMap((claim) => [
        ...(claim.evidenceSignalIds ?? []),
        ...(claim.evidenceSignals ?? []).map((signal) => signal.id),
      ]),
    ),
  );

  if (action.initiativeId === view.initiative.id) return true;
  if (action.scopeType === 'initiative' && action.scopeId === view.initiative.id) return true;
  if (action.valueItemId && valueItemIds.has(action.valueItemId)) return true;
  if (action.scopeType === 'value_item' && valueItemIds.has(action.scopeId)) return true;
  if (action.contributionClaimId && contributionClaimIds.has(action.contributionClaimId)) {
    return true;
  }
  if (action.scopeType === 'contribution_claim' && contributionClaimIds.has(action.scopeId)) {
    return true;
  }
  if (action.evidenceSignalId && evidenceSignalIds.has(action.evidenceSignalId)) return true;
  if (action.scopeType === 'evidence_signal' && evidenceSignalIds.has(action.scopeId)) return true;
  return (
    action.scopeType === 'program' &&
    action.scopeId === view.initiative.programId &&
    !action.initiativeId &&
    !action.valueItemId
  );
}

function governanceRecordView(action: RepairAction): InitiativeGovernanceRecordView {
  return {
    action,
    id: action.id,
    sourceLabel: 'Saved support record',
    title: action.title,
    description: action.description,
    recommendedNextStep: action.recommendedNextStep,
    issueLabel: issueLabel(action.issueType),
    priorityLabel: priorityLabel(action.priority),
    reviewOwnerLabel: action.ownerName ? `Review owner: ${action.ownerName}` : 'Review owner needed',
    nextReviewLabel: action.dueDate ? `Next review: ${shortDate(action.dueDate)}` : 'Next review date needed',
    resolutionPosture: statusLabel(action.status),
    reviewNote: latestReviewNote(action),
    auditSummary: auditSummary(action),
    isResolved: action.status === 'resolved',
    isReopened: action.status === 'reopened',
  };
}

function generatedGovernanceGuidance(
  view: InitiativeGovernanceInput,
): InitiativeGeneratedGovernanceGuidance | undefined {
  if (!view.valueItems.length) {
    return {
      id: `${view.initiative.id}:no-value-story`,
      sourceLabel: 'Generated readiness guidance',
      title: 'Value story needs its first proof point',
      description:
        'No saved support record is created here; the initiative needs dated source proof before review state can be governed.',
      nextEvidenceStep:
        'Add the first value proof point, then review whether a saved support record is needed.',
      issueLabel: 'Source proof gap',
    };
  }
  if (view.evidenceNeeded) {
    return {
      id: `${view.initiative.id}:evidence-gap`,
      sourceLabel: 'Generated readiness guidance',
      title: 'Source proof needs review',
      description:
        'The catalog derived a source proof gap from the current value story. Use Briefing Readiness if this should become a saved support record.',
      nextEvidenceStep:
        'Review source proof strength, source context, and next proof step before briefing.',
      issueLabel: 'Source proof gap',
    };
  }
  if (
    view.financeConfidence?.isFinanciallyRelevant &&
    ['needsEvidence', 'needsValidation', 'forecastHypothesis', 'financeReviewedForecast'].includes(
      view.financeConfidence.state,
    )
  ) {
    return {
      id: `${view.initiative.id}:finance-validation`,
      sourceLabel: 'Generated readiness guidance',
      title: 'Financial confidence needs validation',
      description:
        'Financial language is derived as forecast or validation-needed until Finance validation is explicitly attached.',
      nextEvidenceStep: view.financeConfidence.nextProofStep,
      issueLabel: 'Forecast validation gap',
    };
  }
  if (view.sourceSystemSummary === 'No source system captured') {
    return {
      id: `${view.initiative.id}:source-context`,
      sourceLabel: 'Generated readiness guidance',
      title: 'Source context is missing',
      description:
        'The value story has no source-system cue yet, so validation support should confirm where proof will come from.',
      nextEvidenceStep:
        'Attach source context or source proof before using the story in an executive readout.',
      issueLabel: 'Missing source context',
    };
  }
  if (view.readiness.state === 'needsValidation' || view.readiness.state === 'atRisk') {
    return {
      id: `${view.initiative.id}:readiness-validation`,
      sourceLabel: 'Generated readiness guidance',
      title: 'Readiness posture needs validation',
      description:
        'The catalog derived a readiness concern from attribution, review, or sponsor-attention signals.',
      nextEvidenceStep: view.readiness.summary,
      issueLabel: view.readiness.state === 'atRisk' ? 'Needs decision' : 'Watch',
    };
  }
  if (view.valueCoverageState !== 'covered') {
    return {
      id: `${view.initiative.id}:coverage-gap`,
      sourceLabel: 'Generated readiness guidance',
      title: 'Value coverage is thin',
      description:
        'Coverage guidance is generated from existing proof points and remains separate from saved support records.',
      nextEvidenceStep: view.valueCoverageLabel,
      issueLabel: 'Value-story coverage gap',
    };
  }
  return undefined;
}

function latestReviewNote(action: RepairAction) {
  return cleanGovernanceNote(
    [...action.auditEvents]
      .reverse()
      .find(
        (event) =>
          Boolean(event.note) &&
          ['review_recorded', 'resolved', 'reopened', 'status_changed', 'assigned'].includes(
            event.eventType,
          ),
      )?.note,
  );
}

function auditSummary(action: RepairAction) {
  const event = action.auditEvents.at(-1);
  if (!event) {
    return 'Saved support record created.';
  }
  return [eventTypeLabel(event.eventType), cleanGovernanceNote(event.note)].filter(Boolean).join(': ');
}

function cleanGovernanceNote(note?: string) {
  return note
    ?.replace(/assigned owner/gi, 'readiness owner')
    .replace(/governance repair record/gi, 'saved support record')
    .replace(/repair action/gi, 'support record')
    .replace(/governance record/gi, 'support record');
}

function issueLabel(issueType: RepairActionIssueType) {
  const labels: Record<RepairActionIssueType, string> = {
    missing_evidence: 'Source proof gap',
    weak_evidence: 'Source proof needs strengthening',
    attribution_unclear: 'Attribution needs clarification',
    forecast_needs_validation: 'Forecast validation gap',
    stale_review: 'Stale proof',
    value_statement_unclear: 'Value statement clarity',
    kpi_mapping_gap: 'Outcome/source context gap',
    realization_status_unclear: 'Realization posture unclear',
  };
  return labels[issueType];
}

function priorityLabel(priority: RepairActionPriority) {
  const labels: Record<RepairActionPriority, string> = {
    low: 'Low review urgency',
    medium: 'Medium review urgency',
    high: 'High review urgency',
    executive_attention: 'Needs decision',
  };
  return labels[priority];
}

function statusLabel(status: RepairActionStatus) {
  const labels: Record<RepairActionStatus, string> = {
    open: 'Review needed',
    assigned: 'Review owner recorded',
    in_review: 'Review underway',
    resolved: 'Resolved after review',
    reopened: 'Reopened for source proof review',
  };
  return labels[status];
}

function eventTypeLabel(eventType: RepairAction['auditEvents'][number]['eventType']) {
  return eventType
    .split('_')
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}

function compareRepairActions(a: RepairAction, b: RepairAction) {
  return (
    priorityRank(a.priority) - priorityRank(b.priority) ||
    statusRank(a.status) - statusRank(b.status) ||
    (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31') ||
    a.title.localeCompare(b.title)
  );
}

function priorityRank(priority: RepairActionPriority) {
  if (priority === 'executive_attention' || priority === 'high') return 0;
  if (priority === 'medium') return 1;
  return 2;
}

function statusRank(status: RepairActionStatus) {
  if (status === 'reopened') return 0;
  if (status === 'assigned' || status === 'in_review') return 1;
  if (status === 'open') return 2;
  return 3;
}

function shortDate(value: string) {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
