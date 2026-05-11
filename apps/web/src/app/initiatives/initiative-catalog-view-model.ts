import {
  attributionStrengthLabel,
  classifyValueTiming,
  contributionClaimReviewBadges,
  contributionReviewBadgeLabel,
  contributionTypeLabel,
  evidenceTypeLabel,
  formatEvidenceSignalDisplay,
  getBriefingReadiness,
  getReviewState,
  interpolateNeedleMoverColor,
  leadingIndicatorById,
  outcomeMetricById,
  realizationStatusLabel,
  recommendedNextAction,
  resolveStoryWindow,
  reviewStateLabel,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type InitiativeStatus,
  type InitiativeType,
  type Kpi,
  type ProgramStatus,
  type ValueCategory,
  type ValueSubType,
} from '@value-trak/types';
import {
  evidenceSignalsForExecutiveValueItem,
  hasExecutiveEvidence,
} from '../core/executive-value-rollups';
import { financeConfidenceForValueItem } from '../core/finance-confidence';
import { classifyProgramHealth } from '../core/program-health';
import type {
  QualityReworkReadinessRollup,
  QualityReworkSignal,
} from '../core/quality-rework-readiness';
import {
  normalizeSearchText,
  type LocalSearchDocument,
  type LocalSearchField,
} from '../core/search/local-search';
import {
  MANUFACTURING_DOMAIN_DEFINITIONS,
  type CatalogChip,
  type ExecutiveInitiativeStatusLabel,
  type ExecutiveInitiativeStatusTone,
  type ImpactBandKey,
  type InitiativeCatalogBaseView,
  type InitiativeCatalogView,
  type InitiativeGroup,
  type InitiativeGroupDraft,
  type InitiativeReadiness,
  type InitiativeReadinessState,
  type InitiativeRelationship,
  type ProgramTile,
  type TimingFilter,
  type ValueCoverageState,
  type ValueItemDisplay,
} from './initiative-catalog.models';

export type ValueItemDisplayLookup = {
  kpiById: Map<string, Kpi>;
  categoryById: Map<string, ValueCategory>;
  subTypeById: Map<string, ValueSubType>;
};

export type ExecutiveInitiativeStatus = {
  label: ExecutiveInitiativeStatusLabel;
  tone: ExecutiveInitiativeStatusTone;
};

export function initiativeTypeLabel(type?: InitiativeType) {
  const labels: Record<InitiativeType, string> = {
    project: 'Roadmap work',
    enhancement: 'Improvement',
    run_business: 'Operational run',
    transformation: 'Transformation',
    pilot: 'Pilot',
  };
  return type ? labels[type] : 'Initiative';
}

export function initiativeStatusLabel(status?: InitiativeStatus | ProgramStatus | string) {
  const labels: Record<string, string> = {
    planned: 'Planned',
    active: 'Active',
    at_risk: 'Needs decision',
    in_progress: 'In flight',
    completed: 'Delivered',
    on_hold: 'Needs decision',
    cancelled: 'Stopped',
  };
  return labels[status ?? 'planned'] ?? 'Planned';
}

export function buildValueItemDisplay(
  item: IncrementalValueItem,
  lookup: ValueItemDisplayLookup,
): ValueItemDisplay {
  return {
    timing: valueItemTiming(item),
    status: valueItemStatus(item),
    typeLabel: valueItemTypeLabel(item, lookup),
    evidenceCue: evidenceCue(item),
    outcomeCue: valueItemOutcomeCue(item, lookup.kpiById),
    readinessCue: valueItemReadinessCue(item),
    nextAction: valueItemNextAction(item),
    claimCues: valueClaimCues(item),
    reviewCues: valueReviewCues(item),
    financeConfidence: financeConfidenceForValueItem(item),
    scoreColor: interpolateNeedleMoverColor(item.impactScore),
  };
}

export function buildInitiativeSearchDocument(
  view: InitiativeCatalogView,
  lookup: ValueItemDisplayLookup,
): LocalSearchDocument {
  return {
    title: view.initiative.title,
    fields: [
      { role: 'metadata', value: view.initiative.shortTitle },
      { role: 'metadata', value: view.initiative.description },
      { role: 'metadata', value: view.initiative.owner?.displayName },
      { role: 'metadata', value: view.initiative.owner?.email },
      { role: 'metadata', value: view.initiative.sponsorName },
      { role: 'metadata', value: view.initiative.beneficiarySummary },
      { role: 'metadata', value: view.initiative.status },
      { role: 'metadata', value: initiativeStatusLabel(view.initiative.status) },
      { role: 'metadata', value: view.initiative.initiativeType },
      { role: 'metadata', value: view.program?.name },
      { role: 'metadata', value: view.program?.objective },
      { role: 'metadata', value: view.program?.description },
      { role: 'metadata', value: view.program?.strategicTheme },
      { role: 'metadata', value: view.program?.sponsorName },
      { role: 'metadata', value: view.program?.ownerName },
      { role: 'metadata', value: view.area?.name },
      { role: 'metadata', value: view.area?.description },
      { role: 'metadata', value: view.parent?.title },
      { role: 'metadata', value: view.childInitiatives.map((initiative) => initiative.title) },
      { role: 'metadata', value: view.readiness.label },
      { role: 'metadata', value: view.readiness.summary },
      { role: 'metadata', value: view.evidenceSummary },
      {
        role: 'metadata',
        value: qualitySourceSearchText(
          view.sourceSystemSummary,
          view.qualityReworkReadiness.isRelevant,
        ),
      },
      { role: 'metadata', value: view.valueCoverageLabel },
      { role: 'metadata', value: view.releaseReadiness.primaryLabel },
      { role: 'metadata', value: view.releaseReadiness.summary },
      { role: 'metadata', value: view.releaseReadiness.evidenceLabel },
      { role: 'metadata', value: view.releaseReadiness.nextProofStep },
      { role: 'metadata', value: view.releaseReadiness.topics.map((topic) => topic.label) },
      { role: 'metadata', value: view.releaseReadiness.topics.map((topic) => topic.reason) },
      {
        role: 'metadata',
        value: view.releaseReadiness.relatedValueItems.map((item) => [
          item.title,
          item.reason,
          item.evidenceLabel,
          item.nextProofStep,
          item.topicLabels.join(' '),
        ]),
      },
      { role: 'metadata', value: view.materialReadiness.primaryLabel },
      { role: 'metadata', value: view.materialReadiness.summary },
      { role: 'metadata', value: view.materialReadiness.evidenceLabel },
      { role: 'metadata', value: view.materialReadiness.nextProofStep },
      { role: 'metadata', value: view.materialReadiness.topics.map((topic) => topic.label) },
      { role: 'metadata', value: view.materialReadiness.topics.map((topic) => topic.reason) },
      {
        role: 'metadata',
        value: view.materialReadiness.relatedValueItems.map((item) => [
          item.title,
          item.reason,
          item.evidenceLabel,
          item.nextProofStep,
          item.topicLabels.join(' '),
        ]),
      },
      { role: 'metadata', value: view.financeConfidence.label },
      { role: 'metadata', value: view.financeConfidence.summary },
      { role: 'metadata', value: view.financeConfidence.claimLanguage },
      { role: 'metadata', value: view.financeConfidence.proofNeeded },
      { role: 'metadata', value: view.financeConfidence.nextProofStep },
      {
        role: 'metadata',
        value: view.governanceContext.persistedRecords.map((record) => [
          record.sourceLabel,
          record.title,
          record.description,
          record.issueLabel,
          record.priorityLabel,
          record.reviewOwnerLabel,
          record.nextReviewLabel,
          record.resolutionPosture,
          record.reviewNote,
          record.recommendedNextStep,
          record.auditSummary,
        ]),
      },
      {
        role: 'metadata',
        value: view.governanceContext.generatedGuidance
          ? [
              view.governanceContext.generatedGuidance.sourceLabel,
              view.governanceContext.generatedGuidance.title,
              view.governanceContext.generatedGuidance.description,
              view.governanceContext.generatedGuidance.issueLabel,
              view.governanceContext.generatedGuidance.nextEvidenceStep,
            ]
          : undefined,
      },
      { role: 'metadata', value: view.engineeringReadiness.primaryLabel },
      { role: 'metadata', value: view.engineeringReadiness.summary },
      { role: 'metadata', value: view.engineeringReadiness.evidenceLabel },
      { role: 'metadata', value: view.engineeringReadiness.nextProofStep },
      { role: 'metadata', value: view.engineeringReadiness.dependencyRiskCue },
      { role: 'metadata', value: view.engineeringReadiness.topics.map((topic) => topic.label) },
      { role: 'metadata', value: view.engineeringReadiness.topics.map((topic) => topic.reason) },
      {
        role: 'metadata',
        value: view.engineeringReadiness.relatedValueItems.map((item) => [
          item.title,
          item.reason,
          item.evidenceLabel,
          item.nextProofStep,
          item.topicLabels.join(' '),
        ]),
      },
      ...qualityReworkSearchFieldsFor(view.qualityReworkReadiness),
      { role: 'metadata', value: view.primaryManufacturingDomain },
      { role: 'metadata', value: view.manufacturingDomains.map((chip) => chip.label) },
      { role: 'metadata', value: view.reviewOwnerLabel },
      { role: 'metadata', value: view.sponsorAttentionLabel },
      { role: 'metadata', value: quarterlyReviewCueFor(view) },
      { role: 'metadata', value: valueGapHeadlineFor(view) },
      { role: 'metadata', value: valueGapCopyFor(view) },
      { role: 'metadata', value: nextBestActionLabelFor(view) },
      { role: 'metadata', value: valueGapActionLabelFor(view) },
      { role: 'metadata', value: nextProofStepFor(view) },
      { role: 'metadata', value: supportedOutcomeLabelFor(view) },
      { role: 'metadata', value: businessOutcomeSummaryFor(view) },
      { role: 'metadata', value: view.kpiLinks.map((chip) => chip.label) },
      { role: 'metadata', value: view.allOutcomeChips.map((chip) => chip.label) },
      { role: 'metadata', value: view.valueTypes.map((chip) => chip.label) },
      { role: 'metadata', value: initiativeManufacturingDomainText(view) },
      { role: 'body', weight: 3, value: view.businessValueHeadline },
      { role: 'body', value: view.businessConsequence },
      { role: 'body', value: view.valuePlanSummary },
      { role: 'body', value: view.attentionReasons },
      {
        role: 'body',
        value: view.valueItems.map((item) =>
          valueItemSearchText(item, lookup, {
            includeQualitySourceTerms: view.qualityReworkReadiness.isRelevant,
          }),
        ),
      },
    ],
  };
}

const QUALITY_REWORK_GENERAL_SEARCH_TERMS = [
  'quality / rework',
  'quality rework',
  'quality risk',
  'rework risk',
] as const;

const QUALITY_REWORK_SIGNAL_SEARCH_TERMS: Record<QualityReworkSignal, readonly string[]> = {
  inspection_readiness: [
    'inspection hold',
    'inspection closure',
    'inspection readiness',
    'inspection backlog',
  ],
  escape_risk: [
    'quality escape',
    'quality escape containment',
    'defect',
    'defect escape',
    'containment',
    'corrective action',
  ],
  rework_reduction: ['rework', 'rework reduction', 'repair loop', 'repeated defect correction'],
  nonconformance_disposition: [
    'nonconformance',
    'NCR',
    'MRB disposition',
    'quality disposition',
    'defect disposition',
  ],
  quality_gate_closure: ['quality gate', 'quality gate closure', 'inspection gate', 'release gate'],
  first_pass_yield_support: [
    'first-pass yield',
    'first pass yield',
    'FPY',
    'defect prevention',
    'right-first-time',
  ],
  scrap_risk_visibility: [
    'scrap',
    'scrap risk',
    'rejection',
    'material loss',
    'defect-driven waste',
  ],
};

const QUALITY_REWORK_SOURCE_SEARCH_TERMS = [
  'QMS',
  'Quality Inspection',
  'MRB System',
  'inspection record',
  'nonconformance record',
] as const;

function qualityReworkSearchFieldsFor(rollup: QualityReworkReadinessRollup): LocalSearchField[] {
  if (!rollup.isRelevant) {
    return [];
  }

  return [
    {
      role: 'metadata',
      weight: 2.1,
      value: uniqueStrings([
        ...QUALITY_REWORK_GENERAL_SEARCH_TERMS,
        rollup.label,
        rollup.summary,
        rollup.readinessLabel,
        ...qualityReworkSignalChipLabelsFor(rollup),
        ...rollup.signals.flatMap((signal) => QUALITY_REWORK_SIGNAL_SEARCH_TERMS[signal]),
        ...rollup.matchedReasons,
      ]),
    },
  ];
}

export function qualityReworkCardBodyFor(rollup: QualityReworkReadinessRollup) {
  if (rollup.signals.includes('first_pass_yield_support')) {
    return rollup.readinessLabel === 'Needs evidence'
      ? 'Supports first-pass-yield visibility; actual FPY movement still needs source proof.'
      : 'Supports first-pass-yield visibility; review evidence before claiming actual movement.';
  }
  const phrases = rollup.signals.map(qualityReworkSignalPhrase).filter(Boolean).slice(0, 2);
  if (phrases.length >= 2) {
    return `Supports ${phrases[0]} and ${phrases[1]}.`;
  }
  if (phrases.length === 1) {
    return `Supports ${phrases[0]}.`;
  }
  return 'Supports quality/rework risk visibility.';
}

export function qualityReworkEvidenceLineFor(rollup: QualityReworkReadinessRollup) {
  return rollup.evidenceNeed;
}

export function qualityReworkSignalChipLabelsFor(rollup: QualityReworkReadinessRollup, limit = 3) {
  return rollup.signals.slice(0, Math.max(0, limit)).map(qualityReworkSignalChipLabel);
}

function qualityReworkSignalChipLabel(signal: QualityReworkSignal) {
  return qualityReworkSignalPhrase(signal);
}

function qualityReworkSignalPhrase(signal: QualityReworkSignal) {
  const phrases: Record<QualityReworkSignal, string> = {
    inspection_readiness: 'inspection closure',
    escape_risk: 'quality escape containment',
    rework_reduction: 'rework-risk visibility',
    nonconformance_disposition: 'nonconformance disposition',
    quality_gate_closure: 'quality-gate closure',
    first_pass_yield_support: 'first-pass-yield visibility',
    scrap_risk_visibility: 'scrap-risk visibility',
  };
  return phrases[signal];
}

export function withGroupMetrics(group: InitiativeGroupDraft): InitiativeGroup {
  const valueItemCount = group.items.reduce((total, item) => total + item.valueItemCount, 0);
  const recentValueItemCount = group.items.reduce(
    (total, item) => total + item.recentValueItemCount,
    0,
  );
  const upcomingValueItemCount = group.items.reduce(
    (total, item) => total + item.upcomingValueItemCount,
    0,
  );
  const averageImpactScore = averageScore(group.items.map((item) => item.averageImpactScore));
  const readyCount = group.items.filter((item) => item.readiness.state === 'readyToBrief').length;
  const needsProofCount = group.items.filter((item) =>
    ['needsEvidence', 'needsValidation', 'noValueStory'].includes(item.readiness.state),
  ).length;
  const attentionCount = group.items.filter((item) => item.needsAttention).length;
  const needsEvidenceOrAttentionCount = group.items.filter(
    (item) => item.evidenceNeeded || item.needsAttention,
  ).length;
  const needsDecisionCount = group.items.filter(
    (item) => item.executiveStatusLabel === 'Needs decision',
  ).length;
  const dueThisQuarterCount = group.items.filter((item) => item.dueThisQuarter).length;
  const upcomingHighImpactNotReady = group.items.filter(
    (item) =>
      item.dueThisQuarter &&
      item.averageImpactScore >= 7 &&
      item.readiness.state !== 'readyToBrief',
  ).length;
  const health = classifyProgramHealth({
    totalValueItems: valueItemCount,
    readyToBrief: readyCount,
    needsEvidence: group.items.filter((item) => item.evidenceNeeded).length,
    needsValidation: group.items.filter((item) => item.readiness.state === 'needsValidation')
      .length,
    atRiskOrAttentionNeeded: attentionCount,
    upcomingHighImpactNotReady,
    valueItemsWithoutClaims: group.items.filter((item) => item.valueItemCount === 0).length,
  });
  const topConsequence = topLabel(group.items.map((item) => item.businessConsequence));
  let executiveStory = `${topConsequence}. ${recentValueItemCount} recent and ${upcomingValueItemCount} upcoming value item${upcomingValueItemCount === 1 ? '' : 's'} are attached to this Program.`;
  if (needsDecisionCount > 0) {
    executiveStory = `${topConsequence}. ${needsDecisionCount} initiative${needsDecisionCount === 1 ? '' : 's'} need a leadership decision before the value story is brief-ready.`;
  } else if (upcomingValueItemCount > 0) {
    executiveStory = `${topConsequence}. Upcoming value is visible through ${upcomingValueItemCount} value item${upcomingValueItemCount === 1 ? '' : 's'} tied to Program initiatives.`;
  } else if (recentValueItemCount > 0) {
    executiveStory = `${topConsequence}. Recent value is visible through ${recentValueItemCount} delivered value item${recentValueItemCount === 1 ? '' : 's'}.`;
  }
  return {
    ...group,
    valueItemCount,
    recentValueItemCount,
    upcomingValueItemCount,
    averageImpactScore,
    readyCount,
    needsProofCount,
    needsEvidenceOrAttentionCount,
    dueThisQuarterCount,
    needsDecisionCount,
    attentionCount,
    executiveStory,
    health,
  };
}

export function relatedInitiativesFor(
  view: InitiativeCatalogView,
  views: InitiativeCatalogView[],
): InitiativeRelationship[] {
  const linkIds = new Set([
    ...view.allOutcomeChips.map((chip) => chip.id),
    ...view.valueTypes.map((chip) => chip.id),
  ]);
  return views
    .filter((candidate) => candidate.initiative.id !== view.initiative.id)
    .filter(
      (candidate) =>
        candidate.initiative.id !== view.parent?.id &&
        !view.childInitiatives.some((child) => child.id === candidate.initiative.id),
    )
    .filter((candidate) => {
      const candidateLinks = [
        ...candidate.allOutcomeChips.map((chip) => chip.id),
        ...candidate.valueTypes.map((chip) => chip.id),
      ];
      return (
        candidateLinks.some((id) => linkIds.has(id)) ||
        candidate.initiative.programId === view.initiative.programId
      );
    })
    .sort((a, b) => {
      const aRelation = relationshipPriority(view, a);
      const bRelation = relationshipPriority(view, b);
      return (
        aRelation - bRelation ||
        b.averageImpactScore - a.averageImpactScore ||
        a.initiative.title.localeCompare(b.initiative.title)
      );
    })
    .slice(0, 6)
    .map((related) => ({
      initiative: related.initiative,
      program: related.program,
      reason: relationshipReasonFor(view, related),
    }));
}

export function scoreBarFor(score: number, color = interpolateNeedleMoverColor(score)) {
  const width = Math.max(6, Math.min(100, Math.round(score * 10)));
  return `linear-gradient(90deg, ${color} ${width}%, color-mix(in srgb, ${color} 10%, transparent) ${width}%)`;
}

export function supportedOutcomeLabelFor(view: InitiativeCatalogBaseView) {
  const labels = view.allOutcomeChips.slice(0, 2).map((chip) => chip.label);
  if (labels.length) {
    return labels.join(' / ');
  }
  return 'Outcome link needed';
}

export function nextBestActionLabelFor(view: InitiativeCatalogBaseView) {
  if (!view.valueItemCount) {
    return 'Add value item';
  }
  if (view.readiness.state === 'atRisk') {
    return 'Resolve blocker';
  }
  if (view.evidenceNeeded || view.readiness.state === 'needsEvidence') {
    return 'Attach evidence';
  }
  if (!view.allOutcomeChips.length || !view.valueTypes.length) {
    return 'Clarify value story';
  }
  if (
    view.readiness.state === 'forecast' ||
    view.readiness.state === 'needsValidation' ||
    view.highImpactLowReadiness
  ) {
    return 'Review forecast';
  }
  if (view.readiness.state === 'readyToBrief') {
    return 'Delivered';
  }
  return 'Clarify value story';
}

export function nextProofStepFor(view: InitiativeCatalogBaseView) {
  if (!view.valueItemCount) {
    return 'Add the first value item to show what business value lands over time.';
  }
  if (view.readiness.state === 'needsEvidence') {
    return 'Attach evidence before this can support executive review.';
  }
  if (view.readiness.state === 'needsValidation' || view.readiness.state === 'forecast') {
    return 'Confirm attribution and validation before sponsor review.';
  }
  if (view.readiness.state === 'atRisk') {
    return 'Review sponsor attention before using this in an executive readout.';
  }
  return 'Keep value proof current for the next review.';
}

export function valueGapActionLabelFor(view: InitiativeCatalogBaseView) {
  if (!view.valueItemCount) {
    return 'Add first value item';
  }
  if (view.readiness.state === 'needsEvidence') {
    return 'Strengthen evidence';
  }
  return '';
}

export function valueGapHeadlineFor(view: InitiativeCatalogBaseView) {
  if (!view.valueItemCount) {
    return 'Needs value coverage';
  }
  if (view.readiness.state === 'needsEvidence') {
    return 'Missing value link';
  }
  return 'Value story attention';
}

export function valueGapCopyFor(view: InitiativeCatalogBaseView) {
  if (!view.valueItemCount) {
    return 'Add the first value item to show what business value lands over time.';
  }
  if (view.readiness.state === 'needsEvidence') {
    return 'Evidence is needed before this can support executive review.';
  }
  return view.readiness.summary;
}

export function quarterlyReviewCueFor(view: InitiativeCatalogBaseView) {
  if (view.readiness.state === 'readyToBrief') {
    return 'Delivered value is ready for the quarterly operating review.';
  }
  if (view.readiness.state === 'atRisk') {
    return 'Needs decision before this story enters the review pack.';
  }
  if (view.evidenceNeeded) {
    return 'Missing value link before this can support a leadership readout.';
  }
  if (view.highImpactLowReadiness) {
    return 'High-impact story needs validation owner and next proof step.';
  }
  if (view.valueCoverageState !== 'covered') {
    return 'Value coverage is thin; add proof points before relying on the story.';
  }
  if (view.readiness.state === 'forecast') {
    return 'Upcoming; keep validation path visible for sponsors.';
  }
  return 'Keep proof current for the next quarterly operating review.';
}

export function manufacturingDomainsFor(
  initiative: Initiative,
  valueItems: IncrementalValueItem[],
  program: ProgramTile | undefined,
  area: BusinessArea | undefined,
  outcomeLinks: CatalogChip[],
  indicatorLinks: CatalogChip[],
  kpiLinks: CatalogChip[],
  valueTypes: CatalogChip[],
) {
  const corpus = normalizeSearchText(
    [
      initiative.title,
      initiative.shortTitle,
      initiative.description,
      initiative.beneficiarySummary,
      initiative.sponsorName,
      program?.name,
      program?.objective,
      program?.description,
      area?.name,
      area?.description,
      outcomeLinks.map((chip) => chip.label).join(' '),
      indicatorLinks.map((chip) => chip.label).join(' '),
      kpiLinks.map((chip) => chip.label).join(' '),
      valueTypes.map((chip) => chip.label).join(' '),
      valueItems.map((item) => valueItemDomainCorpus(item)).join(' '),
    ]
      .filter(Boolean)
      .join(' '),
  );
  return MANUFACTURING_DOMAIN_DEFINITIONS.map((definition) => ({
    definition,
    count: definition.terms.filter((term) => corpus.includes(normalizeSearchText(term))).length,
  }))
    .filter((match) => match.count > 0)
    .sort((a, b) => b.count - a.count || a.definition.label.localeCompare(b.definition.label))
    .map(({ definition, count }) => ({
      id: definition.id,
      label: definition.label,
      count,
    }));
}

export function sourceSystemSummaryFor(valueItems: IncrementalValueItem[]) {
  const systems = uniqueStrings(
    valueItems
      .flatMap((item) => evidenceSignalsForItem(item))
      .map((signal) => signal.sourceSystem || signal.sourceLabel || ''),
  ).slice(0, 3);
  if (systems.length) {
    return systems.join(' / ');
  }
  if (valueItems.some((item) => item.evidenceSummary?.trim())) {
    return 'Narrative evidence captured';
  }
  return 'No source system captured';
}

export function valueCoverageFor(
  valueItems: IncrementalValueItem[],
  outcomeLinks: CatalogChip[],
  valueTypes: CatalogChip[],
): { state: ValueCoverageState; label: string } {
  if (!valueItems.length) {
    return { state: 'none', label: 'No proof points attached' };
  }
  if (!outcomeLinks.length && !valueTypes.length) {
    return {
      state: 'low',
      label: `${valueItems.length} proof point${valueItems.length === 1 ? '' : 's'} without outcome or value-type coverage`,
    };
  }
  if (!outcomeLinks.length) {
    return {
      state: 'low',
      label: `${valueItems.length} proof point${valueItems.length === 1 ? '' : 's'} need outcome linkage`,
    };
  }
  if (!valueTypes.length) {
    return {
      state: 'low',
      label: `${valueItems.length} proof point${valueItems.length === 1 ? '' : 's'} need value-type coverage`,
    };
  }
  if (!valueItems.some((item) => hasValueEvidence(item))) {
    return {
      state: 'low',
      label: `${valueItems.length} proof point${valueItems.length === 1 ? '' : 's'} need evidence before review`,
    };
  }
  return {
    state: 'covered',
    label: `${valueItems.length} proof point${valueItems.length === 1 ? '' : 's'} with outcome, value-type, and evidence coverage`,
  };
}

export function evidenceNeededFor(
  valueItems: IncrementalValueItem[],
  readiness: InitiativeReadiness,
) {
  if (readiness.state === 'needsEvidence') {
    return true;
  }
  return valueItems.some(
    (item) =>
      !hasValueEvidence(item) ||
      (item.contributionClaims ?? []).some(
        (claim) =>
          getBriefingReadiness(claim) === 'needs_evidence' ||
          (claim.evidenceSignals ?? []).some(
            (signal) =>
              signal.freshness === 'stale' ||
              signal.evidenceStrength === 'weak' ||
              signal.confidence === 'low',
          ),
      ),
  );
}

export function sponsorAttentionNeededFor(
  readinessState: InitiativeReadinessState,
  dueThisQuarter: boolean,
  highImpactLowReadiness: boolean,
  attentionReasons: string[],
  averageImpactScore: number,
) {
  return (
    readinessState === 'atRisk' ||
    highImpactLowReadiness ||
    (dueThisQuarter && readinessState !== 'readyToBrief') ||
    averageImpactScore >= 9 ||
    attentionReasons.some((reason) =>
      [
        'Forecast needs validation',
        'Ending soon',
        'High impact but weak value story',
        'Needle mover not brief-ready',
      ].includes(reason),
    )
  );
}

export function reviewOwnerLabelFor(initiative: Initiative, program?: ProgramTile) {
  return (
    initiative.owner?.displayName ||
    program?.ownerName ||
    program?.sponsorName ||
    initiative.sponsorName ||
    'Review owner needed'
  );
}

export function sponsorAttentionLabelFor(
  initiative: Initiative,
  program: ProgramTile | undefined,
  sponsorAttentionNeeded: boolean,
  attentionReasons: string[],
) {
  const sponsor = initiative.sponsorName || program?.sponsorName || 'Sponsor';
  const owner = reviewOwnerLabelFor(initiative, program);
  if (sponsorAttentionNeeded) {
    return `${sponsor}: ${attentionReasons[0] ?? 'review value proof before briefing'}`;
  }
  return `${owner}: no sponsor escalation`;
}

export function outcomeChipsForItems(items: IncrementalValueItem[]) {
  return countedChips(
    items.flatMap((item) =>
      (item.contributionClaims ?? []).map((claim) => ({
        id: `outcome:${claim.outcomeMetricId}`,
        label: outcomeMetricById(claim.outcomeMetricId)?.name ?? claim.outcomeMetricId,
      })),
    ),
  );
}

export function leadingIndicatorChipsForItems(items: IncrementalValueItem[]) {
  return countedChips(
    items.flatMap((item) =>
      (item.contributionClaims ?? []).flatMap((claim) =>
        (claim.leadingIndicatorIds ?? []).map((indicatorId) => ({
          id: `indicator:${indicatorId}`,
          label: leadingIndicatorById(indicatorId)?.name ?? indicatorId,
        })),
      ),
    ),
  );
}

export function kpiChipsForItems(items: IncrementalValueItem[], kpiById: Map<string, Kpi>) {
  return countedChips(
    items.flatMap((item) => {
      const linked = item.linkedKPIs ?? [];
      const fromIds = (item.kpiIds ?? [])
        .map((id) => kpiById.get(id))
        .filter((kpi): kpi is Kpi => Boolean(kpi));
      return [...linked, ...fromIds].map((kpi) => ({
        id: `kpi:${kpi.id}`,
        label: kpi.kpiName,
      }));
    }),
  );
}

export function valueTypeChipsForItems(
  items: IncrementalValueItem[],
  categoryById: Map<string, ValueCategory>,
) {
  return countedChips(
    items.map((item) => {
      const category = item.valueCategory ?? categoryById.get(item.valueCategoryId);
      return {
        id: item.valueCategoryId,
        label:
          category?.shortName || category?.displayName || category?.categoryName || 'Value type',
      };
    }),
  );
}

export function countedChips(chips: Array<{ id: string; label: string }>) {
  const counts = new Map<string, CatalogChip>();
  for (const chip of chips) {
    const existing = counts.get(chip.id);
    counts.set(chip.id, {
      ...chip,
      count: (existing?.count ?? 0) + 1,
    });
  }
  return Array.from(counts.values()).sort(
    (a, b) => (b.count ?? 0) - (a.count ?? 0) || a.label.localeCompare(b.label),
  );
}

export function readinessForInitiative(
  initiative: Initiative,
  valueItems: IncrementalValueItem[],
  outcomeLinks: CatalogChip[],
  indicatorLinks: CatalogChip[],
  kpiLinks: CatalogChip[],
): InitiativeReadiness {
  const claims = valueItems.flatMap((item) => item.contributionClaims ?? []);
  const readinesses = claims.map((claim) => getBriefingReadiness(claim));
  const hasEvidence = valueItems.some((item) => hasValueEvidence(item));
  const hasOutcomeLink =
    outcomeLinks.length > 0 || indicatorLinks.length > 0 || kpiLinks.length > 0;
  const hasForecast = claims.some((claim) =>
    ['forecasted', 'hypothesized', 'planned', 'in_progress'].includes(claim.realizationStatus),
  );
  const hasAtRiskClaim = claims.some((claim) => claim.realizationStatus === 'at_risk');
  const hasLowConfidence =
    valueItems.some((item) => item.confidenceLevel === 'low') ||
    claims.some((claim) => claim.confidence === 'low');
  const hasStaleOrUnclearClaim = claims.some((claim) => {
    const badges = contributionClaimReviewBadges(claim);
    return (
      claim.attributionStrength === 'unknown' ||
      !claim.leadershipInterpretation?.trim() ||
      badges.includes('stale_evidence') ||
      badges.includes('attribution_unclear') ||
      badges.includes('validation_needed')
    );
  });

  if (initiative.status === 'on_hold' || initiative.status === 'cancelled' || hasAtRiskClaim) {
    return {
      state: 'atRisk',
      label: 'Needs decision',
      summary: 'Roadmap or value claim needs leadership review before briefing.',
    };
  }
  if (!valueItems.length) {
    return {
      state: 'noValueStory',
      label: 'Missing value link',
      summary: 'Add the first incremental value item before briefing this story.',
    };
  }
  if (!hasEvidence || readinesses.includes('needs_evidence')) {
    return {
      state: 'needsEvidence',
      label: 'Missing value link',
      summary: 'Value claims need proof before they are board-ready.',
    };
  }
  if (readinesses.includes('ready')) {
    return {
      state: 'readyToBrief',
      label: 'Delivered',
      summary: 'Evidence, attribution, and review posture can support an executive readout.',
    };
  }
  if (hasLowConfidence || hasStaleOrUnclearClaim || (!hasOutcomeLink && hasEvidence)) {
    return {
      state: 'needsValidation',
      label: 'Watch',
      summary:
        'The value story has signals, but needs stronger attribution, review, or outcome linkage.',
    };
  }
  if (
    hasForecast ||
    valueItems.some((item) =>
      ['directional', 'estimated_numeric'].includes(item.quantificationType),
    )
  ) {
    return {
      state: 'forecast',
      label: 'Upcoming',
      summary: 'Expected value is described but should stay forecast-labeled until validated.',
    };
  }
  return {
    state: 'needsValidation',
    label: 'Watch',
    summary: 'Evidence exists, but briefing readiness is not yet strong enough.',
  };
}

export function businessValueHeadlineFor(
  initiative: Initiative,
  valueItems: IncrementalValueItem[],
) {
  let strongestValueItem: IncrementalValueItem | undefined;
  for (const item of valueItems) {
    if (!strongestValueItem || item.impactScore > strongestValueItem.impactScore) {
      strongestValueItem = item;
    }
  }
  if (strongestValueItem?.outcomeStatement?.trim()) {
    return strongestValueItem.outcomeStatement;
  }
  if (initiative.beneficiarySummary?.trim()) {
    return initiative.beneficiarySummary;
  }
  if (initiative.description?.trim()) {
    return initiative.description;
  }
  return 'Business value headline is not captured yet.';
}

export function businessConsequenceFor(
  initiative: Initiative,
  valueItems: IncrementalValueItem[],
  outcomeLinks: CatalogChip[],
  indicatorLinks: CatalogChip[],
  valueTypes: CatalogChip[],
  areaName: string,
) {
  const corpus = [
    initiative.title,
    initiative.description,
    initiative.beneficiarySummary,
    areaName,
    ...valueItems.flatMap((item) => [
      item.title,
      item.outcomeStatement,
      item.evidenceSummary,
      item.technicalInputSummary,
    ]),
    ...outcomeLinks.map((chip) => chip.label),
    ...indicatorLinks.map((chip) => chip.label),
    ...valueTypes.map((chip) => chip.label),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (
    includesAny(corpus, [
      'aog',
      'field service',
      'repair instruction',
      'service turn',
      'aircraft availability',
    ])
  ) {
    return 'Improves AOG / field service readiness';
  }
  if (includesAny(corpus, ['material', 'shortage', 'staged', 'parts', 'stockout'])) {
    return 'Improves material readiness before work release';
  }
  if (includesAny(corpus, ['supplier', 'po ', 'purchase order', 'asn', 'commitment', 'past-due'])) {
    return 'Improves supplier commitment visibility';
  }
  if (
    includesAny(corpus, [
      'mrb',
      'bfe',
      'working capital',
      'inventory exposure',
      'capital release',
      'carrying cost',
    ])
  ) {
    return 'Reduces working capital or inventory exposure';
  }
  if (
    includesAny(corpus, [
      'engineering',
      'routing',
      'instruction',
      'plm',
      'mes',
      'disposition',
      'digital thread',
    ])
  ) {
    return 'Improves engineering response and instruction readiness';
  }
  if (
    includesAny(corpus, [
      'release',
      'completion',
      'closeout',
      'inspection',
      'blocker',
      'delivery readiness',
      'final assembly',
    ])
  ) {
    return 'Reduces aircraft release blockers';
  }
  if (includesAny(corpus, ['machine', 'oee', 'downtime', 'predictive', 'connectivity'])) {
    return 'Reduces production disruption risk';
  }
  if (valueTypes[0] && outcomeLinks[0]) {
    return `Strengthens ${valueTypes[0].label} evidence for ${outcomeLinks[0].label}`;
  }
  return 'Needs value proof to explain operational consequence';
}

export function valuePlanSummary(valueItems: IncrementalValueItem[], today: string) {
  if (!valueItems.length) {
    return '0 attached';
  }
  const delivered = valueItems.filter((item) => item.startDate <= today).length;
  const planned = valueItems.length - delivered;
  if (delivered && planned) {
    return `${delivered} delivered / ${planned} planned`;
  }
  if (planned) {
    return `${planned} planned`;
  }
  return `${delivered} delivered`;
}

export function evidenceReadinessSummary(
  valueItems: IncrementalValueItem[],
  readiness: InitiativeReadiness,
) {
  if (!valueItems.length) {
    return 'No proof points';
  }
  const evidenceCount = valueItems.filter((item) => hasValueEvidence(item)).length;
  const claimCount = valueItems.reduce(
    (total, item) => total + (item.contributionClaims?.length ?? 0),
    0,
  );
  if (readiness.state === 'readyToBrief') {
    return `${evidenceCount} evidence-backed item${evidenceCount === 1 ? '' : 's'}`;
  }
  if (readiness.state === 'forecast') {
    return 'Forecast value; keep validation visible';
  }
  if (readiness.state === 'needsEvidence') {
    return `${claimCount || valueItems.length} claim${claimCount === 1 ? '' : 's'} need proof`;
  }
  return readiness.label;
}

export function isDueThisQuarter(value: string | null | undefined, today: string) {
  if (!value) {
    return false;
  }
  return quarterKey(value) === quarterKey(today);
}

export function attentionReasonsFor(
  initiative: Initiative,
  valueItems: IncrementalValueItem[],
  outcomeLinks: CatalogChip[],
  indicatorLinks: CatalogChip[],
  kpiLinks: CatalogChip[],
  valueTypes: CatalogChip[],
  readinessState: InitiativeReadinessState,
  averageImpactScore: number,
  timingKey: TimingFilter,
  highImpactLowReadiness: boolean,
) {
  const reasons: string[] = [];
  if (!valueItems.length) {
    reasons.push('No proof points attached');
  }
  if (valueItems.length > 0 && !outcomeLinks.length && !indicatorLinks.length && !kpiLinks.length) {
    reasons.push('Missing outcome or operating signal');
  }
  if (valueItems.length > 0 && !valueTypes.length) {
    reasons.push('Missing value type coverage');
  }
  if (initiative.status === 'on_hold' || initiative.status === 'cancelled') {
    reasons.push(`Roadmap state is ${initiativeStatusLabel(initiative.status)}`);
  }
  if (readinessState === 'forecast') {
    reasons.push('Upcoming needs validation');
  }
  if (readinessState === 'needsEvidence') {
    reasons.push('Missing value link');
  }
  if (valueItems.some((item) => item.confidenceLevel === 'low')) {
    reasons.push('Low-confidence proof point');
  }
  if (timingKey === 'endingSoon') {
    reasons.push('Ending soon');
  }
  if (highImpactLowReadiness) {
    reasons.push('High impact but weak value story');
  }
  if (averageImpactScore >= 9 && readinessState !== 'readyToBrief') {
    reasons.push('Needle mover not brief-ready');
  }
  return uniqueStrings(reasons);
}

export function timingForInitiative(
  initiative: Initiative,
  today: string,
  soon: string,
): { key: TimingFilter; label: string } {
  const start = initiative.startDate;
  const end = initiative.endDate;
  if (!start || !end) {
    return { key: 'noTiming', label: 'No timing' };
  }
  if (end >= today && end <= soon) {
    return { key: 'endingSoon', label: 'Ending soon' };
  }
  if (start <= today && end >= today) {
    return { key: 'current', label: 'Current' };
  }
  if (start > today) {
    return { key: 'upcoming', label: 'Upcoming' };
  }
  return { key: 'past', label: 'Past window' };
}

export function quarterKeysFor(initiative: Initiative) {
  return uniqueStrings(
    [quarterKey(initiative.startDate), quarterKey(initiative.endDate)].filter(Boolean),
  );
}

export function quarterRange(initiative: Initiative) {
  const keys = quarterKeysFor(initiative);
  if (!keys.length) {
    return 'No quarter';
  }
  if (keys.length === 1) {
    return quarterLabelFromKey(keys[0]);
  }
  return `${quarterLabelFromKey(keys[0])} to ${quarterLabelFromKey(keys[keys.length - 1])}`;
}

export function quarterKey(value?: string | null) {
  if (!value) {
    return '';
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return `${date.getUTCFullYear()}Q${quarter}`;
}

export function quarterLabelFromKey(key: string) {
  const match = /^(\d{4})Q([1-4])$/.exec(key);
  return match ? `Q${match[2]} ${match[1]}` : 'No quarter';
}

export function impactBandFor(score: number): Exclude<ImpactBandKey, 'all'> {
  if (score >= 9) {
    return 'needle';
  }
  if (score >= 7) {
    return 'high';
  }
  if (score >= 5) {
    return 'solid';
  }
  if (score >= 2.5) {
    return 'emerging';
  }
  return 'low';
}

export function impactBandLabel(band: Exclude<ImpactBandKey, 'all'>) {
  const labels: Record<Exclude<ImpactBandKey, 'all'>, string> = {
    low: 'Low impact',
    emerging: 'Emerging impact',
    solid: 'Solid impact',
    high: 'High impact',
    needle: 'Needle mover',
  };
  return labels[band];
}

export function impactBandOrder(band: Exclude<ImpactBandKey, 'all'>) {
  return {
    needle: 1,
    high: 2,
    solid: 3,
    emerging: 4,
    low: 5,
  }[band];
}

export function readinessOrder(state: InitiativeReadinessState) {
  return {
    atRisk: 1,
    needsEvidence: 2,
    needsValidation: 3,
    noValueStory: 4,
    forecast: 5,
    readyToBrief: 6,
  }[state];
}

export function attentionSortScore(view: InitiativeCatalogView) {
  return (
    (view.needsAttention ? 100 : 0) +
    view.attentionReasons.length * 10 +
    (view.highImpactLowReadiness ? 25 : 0) +
    (view.dueThisQuarter ? 8 : 0) +
    Math.round(view.averageImpactScore)
  );
}

export function endDateSortValue(endDate?: string | null) {
  const parsed = endDate ? Date.parse(`${endDate}T00:00:00Z`) : Number.POSITIVE_INFINITY;
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}

export function statusOrder(status: InitiativeStatus) {
  return {
    in_progress: 1,
    planned: 2,
    on_hold: 3,
    completed: 4,
    cancelled: 5,
  }[status];
}

export function averageScore(values: number[]) {
  const valid = values.filter((value) => Number.isFinite(value));
  return valid.length ? valid.reduce((total, value) => total + value, 0) / valid.length : 0;
}

export function areaGroupSubline(areaName?: string) {
  const name = areaName?.toLowerCase() ?? '';
  if (includesAny(name, ['manufacturing'])) {
    return 'Aircraft release, blocker reduction, and production readiness work';
  }
  if (includesAny(name, ['supply', 'material'])) {
    return 'Material readiness, supplier commitment, and inventory exposure work';
  }
  if (includesAny(name, ['engineering'])) {
    return 'Engineering response, routing quality, and digital-thread readiness work';
  }
  if (includesAny(name, ['support', 'mro', 'field', 'service'])) {
    return 'Aircraft availability, AOG response, and field readiness work';
  }
  if (includesAny(name, ['finance'])) {
    return 'Finance validation, forecast posture, and working-capital value work';
  }
  if (includesAny(name, ['quality', 'governance'])) {
    return 'Evidence quality, inspection readiness, and governance assurance work';
  }
  return 'Operating domain view of roadmap value work';
}

export function businessOutcomeSummaryFor(view: InitiativeCatalogBaseView) {
  const links = view.allOutcomeChips;
  if (!view.valueItemCount) {
    return 'Add the first Value Item so this Initiative has a dated business outcome to brief.';
  }
  if (!links.length) {
    return `${view.valueItemCount} proof point${view.valueItemCount === 1 ? ' is' : 's are'} attached, but no operating outcome link is visible yet. Add or accept value-story linkage to strengthen the value story.`;
  }
  const valueTypes = view.valueTypes
    .map((chip) => chip.label)
    .slice(0, 2)
    .join(', ');
  return `${view.valueItemCount} proof point${view.valueItemCount === 1 ? '' : 's'} ${view.valueItemCount === 1 ? 'connects' : 'connect'} this initiative to ${links
    .slice(0, 2)
    .map((chip) => chip.label)
    .join(', ')}${valueTypes ? ` with value coverage in ${valueTypes}` : ''}.`;
}

export function valueItemTimingCountsFor(valueItems: IncrementalValueItem[]) {
  const storyWindow = resolveStoryWindow();
  let recent = 0;
  let upcoming = 0;
  for (const item of valueItems) {
    const timing = classifyValueTiming(item.startDate, storyWindow);
    if (timing === 'recent') {
      recent += 1;
    } else if (timing === 'upcoming') {
      upcoming += 1;
    }
  }
  return { recent, upcoming };
}

export function recentValueItemsFor(valueItems: IncrementalValueItem[]) {
  const storyWindow = resolveStoryWindow();
  return valueItems
    .filter((item) => classifyValueTiming(item.startDate, storyWindow) === 'recent')
    .sort((a, b) => b.startDate.localeCompare(a.startDate) || a.title.localeCompare(b.title));
}

export function upcomingValueItemsFor(valueItems: IncrementalValueItem[]) {
  const storyWindow = resolveStoryWindow();
  return valueItems
    .filter((item) => classifyValueTiming(item.startDate, storyWindow) === 'upcoming')
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
}

export function primaryMetricLabelFor(outcomeLinks: CatalogChip[], kpiLinks: CatalogChip[]) {
  return kpiLinks[0]?.label ?? outcomeLinks[0]?.label ?? 'KPI / Metric link pending';
}

export function executiveOutcomeSentenceFor(value: string) {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return 'Business outcome needs a concise value statement before briefing.';
  }
  const firstSentence = trimmed.match(/^.+?[.!?](?:\s|$)/)?.[0]?.trim();
  const sentence = firstSentence || trimmed;
  return sentence.length > 170 ? `${sentence.slice(0, 167).trim()}...` : sentence;
}

export function executiveStatusForInitiative(
  initiative: Initiative,
  readiness: InitiativeReadiness,
  sponsorAttentionNeeded: boolean,
  highImpactLowReadiness: boolean,
  evidenceNeeded: boolean,
): ExecutiveInitiativeStatus {
  if (initiative.status === 'completed') {
    return { label: 'Delivered', tone: 'complete' };
  }
  if (
    initiative.status === 'on_hold' ||
    initiative.status === 'cancelled' ||
    readiness.state === 'atRisk' ||
    sponsorAttentionNeeded ||
    highImpactLowReadiness
  ) {
    return { label: 'Needs decision', tone: 'decision' };
  }
  if (
    evidenceNeeded ||
    readiness.state === 'needsEvidence' ||
    readiness.state === 'needsValidation' ||
    readiness.state === 'noValueStory'
  ) {
    return { label: 'Watch', tone: 'watch' };
  }
  return { label: 'On track', tone: 'onTrack' };
}

export function hasValueEvidence(item: IncrementalValueItem) {
  return hasExecutiveEvidence(item);
}

export function evidenceSignalsForItem(item: IncrementalValueItem) {
  return evidenceSignalsForExecutiveValueItem(item);
}

export function uniqueChips(chips: CatalogChip[]) {
  const seen = new Map<string, CatalogChip>();
  for (const chip of chips) {
    if (!seen.has(chip.id)) {
      seen.set(chip.id, chip);
    }
  }
  return Array.from(seen.values());
}

export function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function valueItemStatus(item: IncrementalValueItem) {
  if (item.confidenceLevel === 'low' && !hasValueEvidence(item)) {
    return 'Missing value link';
  }
  const storyWindow = resolveStoryWindow();
  const timing = classifyValueTiming(item.startDate, storyWindow);
  if (timing === 'recent') {
    return item.contributionClaims?.some((claim) =>
      ['realized', 'validated'].includes(claim.realizationStatus),
    )
      ? 'Delivered'
      : 'Delivered';
  }
  if (timing === 'upcoming') {
    return 'Upcoming';
  }
  const realized = item.contributionClaims?.find((claim) =>
    ['realized', 'validated', 'partially_realized'].includes(claim.realizationStatus),
  );
  return realized ? 'Delivered' : 'On track';
}

function valueItemTiming(item: IncrementalValueItem) {
  const start = shortDate(item.startDate);
  if (!item.isPointInTime && item.endDate) {
    return `${start} to ${shortDate(item.endDate)}`;
  }
  return start;
}

function valueItemTypeLabel(item: IncrementalValueItem, lookup: ValueItemDisplayLookup) {
  const category =
    item.valueCategory?.categoryName ??
    lookup.categoryById.get(item.valueCategoryId)?.categoryName ??
    'Value type';
  const subType =
    item.valueSubType?.subtypeName ??
    lookup.subTypeById.get(item.valueSubTypeId ?? '')?.subtypeName ??
    '';
  return subType ? `${category} / ${subType}` : category;
}

function evidenceCue(item: IncrementalValueItem) {
  if (item.evidenceSummary?.trim()) {
    return item.evidenceSummary;
  }
  const evidenceSignals = evidenceSignalsForItem(item);
  if (evidenceSignals.length) {
    const first = formatEvidenceSignalDisplay(evidenceSignals[0]);
    return `${evidenceSignals.length} proof record${evidenceSignals.length === 1 ? '' : 's'}: ${first.primary}`;
  }
  if (item.contributionClaims?.length) {
    return 'Outcome claim exists, but supporting proof is not captured yet.';
  }
  return 'This value story needs proof before it is ready to brief.';
}

function valueItemOutcomeCue(item: IncrementalValueItem, kpiById: Map<string, Kpi>) {
  const claim = item.contributionClaims?.[0];
  if (claim) {
    const outcome = outcomeMetricById(claim.outcomeMetricId)?.name ?? 'Linked business outcome';
    const indicator = claim.leadingIndicatorIds
      ?.map((indicatorId) => leadingIndicatorById(indicatorId)?.name)
      .filter(Boolean)[0];
    return indicator ? `${outcome} via ${indicator}` : outcome;
  }
  const linkedKpi =
    item.linkedKPIs?.[0] ?? (item.kpiIds ?? []).map((kpiId) => kpiById.get(kpiId)).find(Boolean);
  return linkedKpi?.kpiName ?? 'Outcome link needed before briefing';
}

function valueItemReadinessCue(item: IncrementalValueItem) {
  const claim = item.contributionClaims?.[0];
  if (claim) {
    const readiness = getBriefingReadiness(claim);
    if (readiness === 'ready') return 'Delivered';
    if (readiness === 'needs_evidence' || readiness === 'not_ready') return 'Missing value link';
    if (readiness === 'at_risk' || readiness === 'needs_revision') return 'Needs decision';
    return 'Watch';
  }
  if (hasValueEvidence(item)) {
    return 'Evidence captured; outcome linkage still needed';
  }
  return 'Missing value link';
}

function valueItemNextAction(item: IncrementalValueItem) {
  const claim = item.contributionClaims?.[0];
  return claim ? recommendedNextAction(claim) : 'Link outcome and add evidence';
}

function valueClaimCues(item: IncrementalValueItem) {
  return (item.contributionClaims ?? []).slice(0, 3).map((claim) => {
    const outcome = outcomeMetricById(claim.outcomeMetricId)?.name ?? 'business outcome';
    return `${attributionStrengthLabel(claim.attributionStrength)} ${contributionTypeLabel(claim.contributionType).toLowerCase()} for ${outcome}`;
  });
}

function valueReviewCues(item: IncrementalValueItem) {
  return uniqueStrings(
    (item.contributionClaims ?? []).flatMap((claim) => [
      realizationStatusLabel(claim.realizationStatus),
      reviewStateLabel(getReviewState(claim)),
      ...contributionClaimReviewBadges(claim).map((badge) => contributionReviewBadgeLabel(badge)),
    ]),
  ).slice(0, 4);
}

type ValueItemSearchTextOptions = {
  includeQualitySourceTerms?: boolean;
};

function valueItemSearchText(
  item: IncrementalValueItem,
  lookup: ValueItemDisplayLookup,
  options: ValueItemSearchTextOptions = {},
) {
  const includeQualitySourceTerms = options.includeQualitySourceTerms ?? true;
  const display = buildValueItemDisplay(item, lookup);
  const category = item.valueCategory ?? lookup.categoryById.get(item.valueCategoryId);
  const subType = item.valueSubType ?? lookup.subTypeById.get(item.valueSubTypeId ?? '');
  const kpisById = (item.kpiIds ?? [])
    .map((kpiId) => lookup.kpiById.get(kpiId))
    .filter((kpi): kpi is Kpi => Boolean(kpi));
  const linkedKpis = [...(item.linkedKPIs ?? []), ...kpisById];
  return [
    item.title,
    item.outcomeStatement,
    item.technicalInputSummary,
    item.evidenceSummary,
    item.notes,
    qualitySourceSearchText(item.sourceTemplateTitle, includeQualitySourceTerms),
    item.impactLabel,
    item.confidenceLevel,
    item.quantificationType,
    category?.categoryName,
    category?.shortName,
    category?.displayName,
    category?.categoryKey,
    category?.description,
    subType?.subtypeName,
    subType?.shortName,
    subType?.displayName,
    subType?.subtypeKey,
    subType?.description,
    display.typeLabel,
    display.evidenceCue,
    display.status,
    display.readinessCue,
    display.outcomeCue,
    display.financeConfidence.label,
    display.financeConfidence.summary,
    display.financeConfidence.claimLanguage,
    display.financeConfidence.proofNeeded,
    display.financeConfidence.nextProofStep,
    ...display.claimCues,
    ...display.reviewCues,
    ...linkedKpis.map((kpi) =>
      [
        kpi.kpiName,
        kpi.kpiKey,
        kpi.description,
        kpi.operationalDomain,
        kpi.primaryMeasureName,
        kpi.businessCapability,
        kpi.unitOfMeasure,
      ].join(' '),
    ),
    ...(item.contributionClaims ?? []).map((claim) =>
      [
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        claim.contributionType,
        claim.attributionStrength,
        claim.realizationStatus,
        claim.confidence,
        claim.reviewCadence,
        claim.reviewOwner,
        claim.reviewNotes,
        outcomeMetricById(claim.outcomeMetricId)?.name,
        ...(claim.leadingIndicatorIds ?? []).map((id) => leadingIndicatorById(id)?.name),
        ...(claim.evidenceSignals ?? []).map((signal) =>
          [
            evidenceTypeLabel(signal.evidenceType),
            signal.signalName,
            signal.signalSummary,
            qualitySourceSearchText(signal.sourceLabel, includeQualitySourceTerms),
            qualitySourceSearchText(signal.sourceSystem, includeQualitySourceTerms),
            signal.displayValue,
            signal.freshness,
            signal.reviewOwner,
            signal.nextProofStep,
            signal.operationalUnit,
            signal.site,
            signal.plant,
            signal.productionLine,
            signal.manufacturingCell,
            signal.supplierName,
            signal.productFamily,
          ].join(' '),
        ),
      ].join(' '),
    ),
  ].join(' ');
}

function qualitySourceSearchText(value: unknown, includeQualitySourceTerms: boolean) {
  if (includeQualitySourceTerms || value == null) {
    return value;
  }
  let text = String(value);
  for (const term of QUALITY_REWORK_SOURCE_SEARCH_TERMS) {
    text = text.replace(qualitySourceTermPattern(term), ' ');
  }
  return text.replace(/\s+/g, ' ').trim();
}

function qualitySourceTermPattern(term: string) {
  return new RegExp(`\\b${escapeRegExp(term).replace(/\s+/g, '\\s+')}\\b`, 'gi');
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function valueItemDomainCorpus(item: IncrementalValueItem) {
  return [
    item.title,
    item.outcomeStatement,
    item.technicalInputSummary,
    item.evidenceSummary,
    item.notes,
    item.sourceTemplateTitle,
    item.valueCategory?.categoryName,
    item.valueSubType?.subtypeName,
    ...(item.linkedKPIs ?? []).map((kpi) =>
      [
        kpi.kpiName,
        kpi.description,
        kpi.operationalDomain,
        kpi.primaryMeasureName,
        kpi.businessCapability,
      ].join(' '),
    ),
    ...(item.contributionClaims ?? []).flatMap((claim) => [
      claim.claimSummary,
      claim.valueHypothesis,
      claim.leadershipInterpretation,
      claim.reviewOwner,
      claim.reviewNotes,
      ...(claim.evidenceSignals ?? []).map((signal) =>
        [
          signal.signalName,
          signal.signalSummary,
          signal.sourceLabel,
          signal.sourceSystem,
          signal.operationalUnit,
          signal.site,
          signal.plant,
          signal.productionLine,
          signal.manufacturingCell,
          signal.supplierName,
          signal.productFamily,
          signal.reviewOwner,
          signal.nextProofStep,
        ].join(' '),
      ),
    ]),
  ].join(' ');
}

function initiativeManufacturingDomainText(view: InitiativeCatalogBaseView) {
  const baseText = [
    view.program?.name,
    view.program?.objective,
    view.area?.name,
    view.businessConsequence,
    view.valueItems.map((item) => `${item.title} ${item.outcomeStatement}`).join(' '),
  ].join(' ');
  return [baseText, contextualManufacturingSearchText(baseText)].join(' ');
}

function contextualManufacturingSearchText(value: string) {
  const text = normalizeSearchText(value);
  const aliases: string[] = [];
  if (/\b(material|supplier|shortage|inventory|procurement|asn)\b/.test(text)) {
    aliases.push(
      'manufacturing material readiness supply chain ERP MRP procurement supplier portal shortage review',
    );
  }
  if (/\b(mrb|bfe)\b/.test(text)) {
    aliases.push(
      'MRB BFE material review board buyer furnished equipment quality disposition working capital',
    );
  }
  if (/\b(final assembly|assembly|aircraft delivery|delivery)\b/.test(text)) {
    aliases.push('manufacturing final assembly line aircraft delivery release readiness');
  }
  if (/\b(production|completion|wip|line|schedule|closeout|release)\b/.test(text)) {
    aliases.push('MES operations BI work release production control completion dashboard');
  }
  if (/\b(quality|inspection|fpy|nonconformance|rework|scrap)\b/.test(text)) {
    aliases.push('QMS MRB quality inspection nonconformance first pass yield FPY');
  }
  if (/\b(aog|mro|service|field|customer|repair)\b/.test(text)) {
    aliases.push('MRO CRM field service product support AOG response');
  }
  if (/\b(machine|asset|tool|oee|downtime|maintenance|iot)\b/.test(text)) {
    aliases.push('IoT platform maintenance CMMS machine telemetry OEE downtime');
  }
  return aliases.join(' ');
}

function relationshipReasonFor(source: InitiativeCatalogView, related: InitiativeCatalogView) {
  if (source.parent?.id === related.initiative.id) {
    return 'Parent initiative';
  }
  if (source.childInitiatives.some((child) => child.id === related.initiative.id)) {
    return 'Child initiative';
  }
  const sourceLinks = new Set(source.allOutcomeChips.map((chip) => chip.id));
  if (related.allOutcomeChips.some((chip) => sourceLinks.has(chip.id))) {
    return 'Shared outcome';
  }
  const sourceTypes = new Set(source.valueTypes.map((chip) => chip.id));
  if (related.valueTypes.some((chip) => sourceTypes.has(chip.id))) {
    return 'Shared value type';
  }
  return 'Same program';
}

function relationshipPriority(source: InitiativeCatalogView, related: InitiativeCatalogView) {
  if (source.parent?.id === related.initiative.id) {
    return 1;
  }
  if (source.childInitiatives.some((child) => child.id === related.initiative.id)) {
    return 2;
  }
  if (related.initiative.programId === source.initiative.programId) {
    return 5;
  }
  return 9;
}

function topLabel(labels: string[]) {
  const counts = new Map<string, number>();
  for (const label of labels.filter(Boolean)) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return (
    Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ??
    'Portfolio value coverage is still forming'
  );
}

function includesAny(text: string, values: string[]) {
  return values.some((value) => text.includes(value));
}

function shortDate(value?: string | null) {
  if (!value) {
    return 'No date';
  }
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}
