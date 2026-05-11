import type {
  AttributionStrength,
  BenefitRealizationStatus,
  BusinessOutcomeMetric,
  ContributionClaim,
  EvidenceSignal,
  EvidenceType,
  IncrementalValueItem,
  Initiative,
  OutcomeMappingCoverageCell,
  OutcomeMappingCoverageGapReason,
  OutcomeMappingCoverageCellStatus,
  OutcomeMappingCoverageMatrix,
  OutcomeMappingCoverageOutcomeColumn,
  OutcomeMappingEvidenceLedger,
  OutcomeMappingEvidenceLedgerEntry,
  OutcomeMappingContributionClaim,
  OutcomeMappingEvidenceSignal,
  OutcomeMappingGap,
  OutcomeMappingLinkedRecord,
  OutcomeMappingMix,
  OutcomeMappingOutcomeCard,
  OutcomeMappingSourceContext,
  OutcomeMappingStrongestEvidenceSignal,
  OutcomeMappingResponse,
  OutcomeMappingSummary,
  OutcomeMappingTemplateRule,
  Program,
  ReviewCadence,
  ValueTemplate,
} from '@value-trak/types';
import {
  attributionStrengthLabel,
  briefingReadinessLabel,
  BUSINESS_OUTCOME_METRICS,
  businessCapabilityLabel,
  contributionClaimReviewBadges,
  contributionReviewBadgeLabel,
  contributionTypeLabel,
  evidenceTypeLabel,
  formatEvidenceSignalDisplay,
  generateExecutiveTalkingPoint,
  getBriefingReadiness,
  latestEvidenceSignal,
  LEADING_OPERATIONAL_INDICATORS,
  leadingIndicatorById,
  outcomeMetricById,
  realizationStatusLabel,
  reviewCadenceLabel,
  unitLabel,
  VALUE_LIBRARY_OPERATIONAL_MAPPINGS,
} from '@value-trak/types';

const CADENCE_DAYS: Record<ReviewCadence, number> = {
  weekly: 7,
  monthly: 31,
  quarterly: 92,
  program_gate: 92,
  ad_hoc: 60,
};

const DEFAULT_STALE_DAYS = 60;
const DEFAULT_NOW = '2026-05-01';

type OutcomeMappingInput = {
  programs: Program[];
  initiatives: Initiative[];
  valueItems: IncrementalValueItem[];
  templates: ValueTemplate[];
  now?: string;
};

type EnrichedClaim = {
  claim: ContributionClaim & { evidenceSignals?: EvidenceSignal[] };
  valueItem?: IncrementalValueItem;
  initiative?: Initiative;
  program?: Program;
};

export function buildOutcomeMapping(input: OutcomeMappingInput): OutcomeMappingResponse {
  const now = input.now ?? DEFAULT_NOW;
  const programById = new Map(input.programs.map((program) => [program.id, program]));
  const initiativeById = new Map(input.initiatives.map((initiative) => [initiative.id, initiative]));
  const valueItemsByInitiative = groupBy(input.valueItems, (item) => item.initiativeId);
  const claims = input.valueItems.flatMap((valueItem) => {
    const initiative = initiativeById.get(valueItem.initiativeId);
    const program = initiative ? programById.get(initiative.programId) : undefined;
    return (valueItem.contributionClaims ?? []).map((claim) => ({
      claim,
      valueItem,
      initiative,
      program,
    }));
  });
  const claimsByOutcome = groupBy(claims, (row) => row.claim.outcomeMetricId);
  const outcomeCards = BUSINESS_OUTCOME_METRICS.map((outcome) =>
    buildOutcomeCard(outcome, claimsByOutcome.get(outcome.id) ?? [], now),
  ).sort((a, b) => {
    const contributorDelta =
      b.influencedByValueItemCount + b.influencedByInitiativeCount + b.influencedByProgramCount -
      (a.influencedByValueItemCount + a.influencedByInitiativeCount + a.influencedByProgramCount);
    return contributorDelta || a.outcomeName.localeCompare(b.outcomeName);
  });
  const gaps = buildGaps({
    claims,
    outcomeCards,
    valueItems: input.valueItems,
    initiatives: input.initiatives,
    templates: input.templates,
    programById,
    initiativeById,
    valueItemsByInitiative,
    now,
  });
  const coverageMatrix = buildCoverageMatrix(input.programs, outcomeCards, claims, now);
  const evidenceLedger = buildEvidenceLedger(claims, now);
  const sourceQuality = buildSourceQualitySummary(input.programs, input.valueItems, claims);
  const summary: OutcomeMappingSummary = {
    businessOutcomeCount: BUSINESS_OUTCOME_METRICS.length,
    activeContributionClaimCount: claims.length,
    leadingIndicatorCount: LEADING_OPERATIONAL_INDICATORS.length,
    evidenceSignalCount: claims.reduce(
      (total, row) => total + (row.claim.evidenceSignals?.length ?? 0),
      0,
    ),
    claimsNeedingReviewCount: claims.filter((row) =>
      getClaimReviewFlags(row.claim, now).length > 0,
    ).length,
    briefingReadyClaimCount: claims.filter(
      (row) => getBriefingReadiness(row.claim, { now }) === 'ready',
    ).length,
    outcomesWithoutContributorsCount: outcomeCards.filter(
      (card) => card.influencedByValueItemCount === 0,
    ).length,
    staleEvidenceCount: claims.filter((row) => isEvidenceStale(row.claim, now)).length,
    ...sourceQuality,
  };
  return {
    summary,
    outcomes: outcomeCards,
    gaps,
    templateRules: buildTemplateRules(input.templates),
    coverageMatrix,
    evidenceLedger,
    filters: {
      operatingDomains: unique(outcomeCards.map((card) => card.operatingDomain)),
      businessCapabilities: unique(outcomeCards.map((card) => card.businessCapability)),
      programs: input.programs.map((program) => ({
        id: program.id,
        name: program.name,
        subtitle: program.objective,
        status: program.status,
      })),
      outcomes: BUSINESS_OUTCOME_METRICS.map((outcome) => ({
        id: outcome.id,
        name: outcome.name,
        subtitle: businessCapabilityLabel(outcome.businessCapability),
      })),
    },
  };
}

function buildSourceQualitySummary(
  programs: Program[],
  valueItems: IncrementalValueItem[],
  claims: EnrichedClaim[],
): Pick<
  OutcomeMappingSummary,
  | 'duplicateProgramNameCount'
  | 'valueItemsWithoutMappingCount'
  | 'claimsWithoutEvidenceCount'
  | 'evidenceSignalsMissingSourceCount'
  | 'forecastClaimsAdditiveSafeCount'
  | 'sourceQualityIssueCount'
  | 'sourceQualityStatus'
> {
  const programNameCounts = programs.reduce<Record<string, number>>((counts, program) => {
    counts[program.name] = (counts[program.name] ?? 0) + 1;
    return counts;
  }, {});
  const duplicateProgramNameCount = Object.values(programNameCounts).filter(
    (count) => count > 1,
  ).length;
  const valueItemsWithoutMappingCount = valueItems.filter(
    (item) => item.kpiIds.length === 0 && (item.contributionClaims ?? []).length === 0,
  ).length;
  const claimsWithoutEvidenceCount = claims.filter(
    (row) => (row.claim.evidenceSignals ?? []).length === 0,
  ).length;
  const evidenceSignalsMissingSourceCount = claims
    .flatMap((row) => row.claim.evidenceSignals ?? [])
    .filter(
      (signal) =>
        !signal.sourceLabel ||
        !signal.sourceSystem ||
        !signal.freshness ||
        !signal.reviewOwner,
    ).length;
  const forecastClaimsAdditiveSafeCount = claims.filter(
    (row) => row.claim.forecastedImpact && row.claim.additiveSafe,
  ).length;
  const sourceQualityIssueCount =
    duplicateProgramNameCount +
    valueItemsWithoutMappingCount +
    claimsWithoutEvidenceCount +
    evidenceSignalsMissingSourceCount +
    forecastClaimsAdditiveSafeCount;

  return {
    duplicateProgramNameCount,
    valueItemsWithoutMappingCount,
    claimsWithoutEvidenceCount,
    evidenceSignalsMissingSourceCount,
    forecastClaimsAdditiveSafeCount,
    sourceQualityIssueCount,
    sourceQualityStatus:
      sourceQualityIssueCount === 0 ? ('clean' as const) : ('needs_attention' as const),
  };
}

function buildOutcomeCard(
  outcome: BusinessOutcomeMetric,
  rows: EnrichedClaim[],
  now: string,
): OutcomeMappingOutcomeCard {
  const uniqueClaims = uniqueRecords(rows.map((row) => row.claim));
  const evidenceSignalRows = rows.flatMap((row) =>
    (row.claim.evidenceSignals ?? []).map((signal) => ({
      signal,
      claimId: row.claim.id,
    })),
  );
  const evidenceById = new Map<
    string,
    { signal: EvidenceSignal; linkedClaimIds: Set<string> }
  >();
  for (const row of evidenceSignalRows) {
    const existing = evidenceById.get(row.signal.id) ?? {
      signal: row.signal,
      linkedClaimIds: new Set<string>(),
    };
    existing.linkedClaimIds.add(row.claimId);
    evidenceById.set(row.signal.id, existing);
  }
  const dedupedEvidenceSignals = [...evidenceById.values()].map((row) => row.signal);
  const linkedPrograms = uniqueRecords(
    rows
      .map((row) => row.program)
      .filter(Boolean)
      .map((program) => ({
        id: program!.id,
        name: program!.name,
        subtitle: program!.objective,
        status: program!.status,
      })),
  );
  const linkedInitiatives = uniqueRecords(
    rows
      .map((row) => row.initiative)
      .filter(Boolean)
      .map((initiative) => ({
        id: initiative!.id,
        name: initiative!.title,
        subtitle: initiative!.beneficiarySummary,
        status: initiative!.status,
      })),
  );
  const linkedValueItems = uniqueRecords(
    rows
      .map((row) => row.valueItem)
      .filter(Boolean)
      .map((valueItem) => ({
        id: valueItem!.id,
        name: valueItem!.title,
        subtitle: valueItem!.outcomeStatement,
        status: valueItem!.confidenceLevel,
      })),
  );
  const leadingIndicators = uniqueRecords(
    rows
      .flatMap((row) => row.claim.leadingIndicatorIds ?? [])
      .map((id) => leadingIndicatorById(id))
      .filter(Boolean)
      .map((indicator) => ({
        id: indicator!.id,
        name: indicator!.name,
        unitOfMeasure: indicator!.unitOfMeasure,
        unitLabel: unitLabel(indicator!.unitOfMeasure),
        sourceSystem: indicator!.typicalSourceSystem,
      })),
  );
  const contributionClaims = rows.map((row) =>
    toOutcomeMappingContributionClaim(row, outcome, now),
  );
  const reviewFlags = unique(
    contributionClaims.flatMap((claim) => claim.reviewFlags),
  );
  const briefingReadiness = rows.map((row) => getBriefingReadiness(row.claim, { now }));
  const hasStaleEvidence = rows.some((row) => isEvidenceStale(row.claim, now));
  const hasEvidenceNeeded =
    rows.length > 0 &&
    rows.some((row) => !(row.claim.evidenceSignals ?? []).length || getBriefingReadiness(row.claim, { now }) === 'needs_evidence' || getBriefingReadiness(row.claim, { now }) === 'not_ready');
  const hasForecastWithoutObservedSignal =
    rows.some((row) => row.claim.realizationStatus === 'forecasted') &&
    !dedupedEvidenceSignals.some((signal) =>
      ['measured', 'observed_outcome_signal', 'realization_review'].includes(signal.evidenceType),
    );
  const hasValidationNeeded = briefingReadiness.some((readiness) =>
    ['needs_validation', 'needs_revision', 'at_risk'].includes(readiness),
  );
  const isBriefingReady =
    rows.length > 0 &&
    rows.some((row) => getBriefingReadiness(row.claim, { now }) === 'ready') &&
    !hasStaleEvidence &&
    !hasEvidenceNeeded &&
    !hasForecastWithoutObservedSignal;
  const primaryReviewReadiness = outcomeReviewReadiness({
    hasRows: rows.length > 0,
    isBriefingReady,
    hasStaleEvidence,
    hasEvidenceNeeded,
    hasForecastWithoutObservedSignal,
    hasValidationNeeded,
  });
  const strongestEvidenceSignals = buildStrongestEvidenceSignals(evidenceById, now);
  const evidenceTypeMix = mix(dedupedEvidenceSignals.map((signal) => evidenceTypeBucket(signal)));
  const signalRoleMix = mix(dedupedEvidenceSignals.map((signal) => signalRoleForEvidence(signal)));
  const contributionTypeMix = mix(
    rows.map((row) => contributionTypeLabel(row.claim.contributionType)),
  );
  const attributionStrengthMix = mix(
    rows.map((row) => attributionStrengthLabel(row.claim.attributionStrength)),
  );
  const primaryOutcomeChain = buildPrimaryOutcomeChain(
    outcome,
    linkedValueItems,
    linkedInitiatives,
    linkedPrograms,
    leadingIndicators,
  );
  const executiveSummary = outcomeExecutiveSummary(
    outcome.name,
    strongestEvidenceSignals[0],
    leadingIndicators[0]?.name,
    primaryReviewReadiness,
  );
  const availableAreaCopy = `No active roadmap contribution has been mapped yet. Treat this as an available outcome area, not an OutcomeLine-owned KPI baseline.`;
  return {
    outcomeId: outcome.id,
    outcomeName: outcome.name,
    operatingDomain: operatingDomainFor(outcome),
    businessCapability: businessCapabilityLabel(outcome.businessCapability),
    systemOfRecord: outcome.systemOfRecord,
    unitOfMeasure: outcome.unitOfMeasure,
    unitLabel: unitLabel(outcome.unitOfMeasure),
    lagType: outcome.lagType,
    updateCadence: cadenceText(outcome.updateCadence),
    owner: outcome.businessOwner ?? outcome.metricOwner,
    influencedByProgramCount: linkedPrograms.length,
    influencedByInitiativeCount: linkedInitiatives.length,
    influencedByValueItemCount: linkedValueItems.length,
    uniqueProgramCount: linkedPrograms.length,
    uniqueInitiativeCount: linkedInitiatives.length,
    uniqueValueItemCount: linkedValueItems.length,
    uniqueContributionClaimCount: uniqueClaims.length,
    uniqueEvidenceSignalCount: dedupedEvidenceSignals.length,
    primaryReviewReadiness,
    reviewWarnings: reviewFlags,
    isBriefingReady,
    isMapped: rows.length > 0,
    hasActiveContributors: rows.length > 0,
    hasStaleEvidence,
    hasForecastWithoutObservedSignal,
    hasValidationNeeded,
    hasEvidenceNeeded,
    leadingIndicators,
    evidenceMix: evidenceTypeMix,
    evidenceTypeMix,
    signalRoleMix,
    attributionMix: attributionStrengthMix,
    attributionStrengthMix,
    contributionTypeMix,
    realizationStatusMix: mix(
      rows.map((row) => realizationStatusLabel(row.claim.realizationStatus)),
    ),
    reviewFlags,
    topLinkedPrograms: linkedPrograms.slice(0, 3),
    topLinkedInitiatives: linkedInitiatives.slice(0, 3),
    topLinkedValueItems: linkedValueItems.slice(0, 3),
    allLinkedPrograms: linkedPrograms,
    allLinkedInitiatives: linkedInitiatives,
    allLinkedValueItems: linkedValueItems,
    linkedPrograms,
    linkedInitiatives,
    linkedValueItems,
    contributionClaims,
    strongestEvidenceSignals,
    executiveSummary,
    primaryOutcomeChain,
    executiveInterpretation: rows.length
      ? executiveSummary
      : availableAreaCopy,
  };
}

function toOutcomeMappingContributionClaim(
  row: EnrichedClaim,
  outcome: BusinessOutcomeMetric,
  now: string,
): OutcomeMappingContributionClaim {
  const evidenceSignals = row.claim.evidenceSignals ?? [];
  return {
    id: row.claim.id,
    outcomeMetricId: outcome.id,
    outcomeName: outcome.name,
    programName: row.program?.name,
    initiativeName: row.initiative?.title,
    valueItemTitle: row.valueItem?.title,
    linkedLeadingIndicatorNames: (row.claim.leadingIndicatorIds ?? [])
      .map((id) => leadingIndicatorById(id)?.name)
      .filter(Boolean) as string[],
    contributionType: row.claim.contributionType,
    contributionTypeLabel: contributionTypeLabel(row.claim.contributionType),
    attributionStrength: row.claim.attributionStrength,
    attributionStrengthLabel: attributionStrengthLabel(row.claim.attributionStrength),
    realizationStatus: row.claim.realizationStatus,
    realizationStatusLabel: realizationStatusLabel(row.claim.realizationStatus),
    confidence: row.claim.confidence,
    reviewCadence: row.claim.reviewCadence,
    reviewCadenceLabel: reviewCadenceLabel(row.claim.reviewCadence),
    nextReviewDate: row.claim.nextReviewDate,
    reviewOwner: row.claim.reviewOwner,
    evidenceCount: evidenceSignals.length,
    evidenceMix: mix(evidenceSignals.map((signal) => evidenceTypeLabel(signal.evidenceType))),
    reviewFlags: getClaimReviewFlags(row.claim, now),
    briefingReadiness: briefingReadinessLabel(getBriefingReadiness(row.claim, { now })),
    recommendedExecutiveInterpretation: generateExecutiveTalkingPoint(
      row.claim,
      evidenceSignals,
      outcome,
    ),
  };
}

function toEvidenceSignal(signal: EvidenceSignal, now: string): OutcomeMappingEvidenceSignal {
  const display = formatEvidenceSignalDisplay(signal);
  return {
    id: signal.id,
    signalName: signal.signalName,
    signalSummary: signal.signalSummary,
    evidenceType: signal.evidenceType,
    evidenceTypeLabel: evidenceTypeLabel(signal.evidenceType),
    displayValue: signal.displayValue ?? display.primary,
    unitOfMeasure: signal.unitOfMeasure,
    timeWindow: signal.timeWindow,
    sourceLabel: signal.sourceLabel,
    sourceSystem: signal.sourceSystem,
    operationalUnit: signal.operationalUnit,
    site: signal.site,
    plant: signal.plant,
    productionLine: signal.productionLine,
    manufacturingCell: signal.manufacturingCell,
    supplierName: signal.supplierName,
    productFamily: signal.productFamily,
    customerSegment: signal.customerSegment,
    reviewOwner: signal.reviewOwner,
    nextProofStep: signal.nextProofStep,
    confidence: signal.confidence,
    evidenceStrength: signal.evidenceStrength,
    freshness:
      signal.freshness ??
      (signal.timeWindow
        ? daysSince(signal.timeWindow, now) > DEFAULT_STALE_DAYS
          ? 'stale'
          : 'current'
        : 'unknown'),
  };
}

function buildStrongestEvidenceSignals(
  evidenceById: Map<string, { signal: EvidenceSignal; linkedClaimIds: Set<string> }>,
  now: string,
): OutcomeMappingStrongestEvidenceSignal[] {
  return [...evidenceById.values()]
    .map(({ signal, linkedClaimIds }) => {
      const projected = toEvidenceSignal(signal, now);
      return {
        ...projected,
        evidenceId: signal.id,
        label: signal.signalName,
        evidenceTypeDisplay: evidenceTypeBucket(signal) ?? evidenceTypeLabel(signal.evidenceType),
        signalRole: signalRoleForEvidence(signal),
        linkedClaimCount: linkedClaimIds.size,
        isStale: projected.freshness === 'stale',
      };
    })
    .sort((a, b) => evidenceSort(a, b) || b.linkedClaimCount - a.linkedClaimCount)
    .slice(0, 3);
}

function evidenceTypeBucket(signal: EvidenceSignal) {
  if (signal.evidenceType === 'measured') return 'Measured';
  if (signal.evidenceType === 'estimated') return 'Estimated';
  if (signal.evidenceType === 'qualitative_proof') return 'Qualitative';
  return 'Observed';
}

function signalRoleForEvidence(signal: EvidenceSignal) {
  if (signal.evidenceType === 'risk_signal') return 'Risk Signal';
  if (signal.evidenceType === 'control_signal') return 'Control Signal';
  if (signal.evidenceType === 'adoption_signal') return 'Adoption Signal';
  if (signal.evidenceType === 'realization_review') return 'Financial Signal';
  const text = `${signal.signalName} ${signal.signalSummary} ${signal.relatedLeadingIndicatorId ?? ''} ${signal.unitOfMeasure ?? ''}`.toLowerCase();
  if (/(readiness|availability|complete|closeout|inspection|blocker|shortage|stockout)/.test(text)) {
    return 'Readiness Signal';
  }
  if (/(capital|cost|finance|inventory|mrb|bfe|dollar|\$)/.test(text)) {
    return 'Financial Signal';
  }
  if (/(risk|aging|past-due|downtime|delay|warning)/.test(text)) return 'Risk Signal';
  if (/(connected|visibility|usable|control|accuracy|telemetry)/.test(text)) return 'Control Signal';
  return 'Control Signal';
}

function outcomeReviewReadiness(input: {
  hasRows: boolean;
  isBriefingReady: boolean;
  hasStaleEvidence: boolean;
  hasEvidenceNeeded: boolean;
  hasForecastWithoutObservedSignal: boolean;
  hasValidationNeeded: boolean;
}) {
  if (!input.hasRows) return 'No Active Contributor';
  if (input.isBriefingReady) return 'Ready for Briefing';
  if (input.hasEvidenceNeeded) return 'Evidence Needed';
  if (input.hasStaleEvidence) return 'Stale Evidence';
  if (input.hasForecastWithoutObservedSignal) return 'Forecast Needs Review';
  if (input.hasValidationNeeded) return 'Validation Needed';
  return 'Current';
}

function buildPrimaryOutcomeChain(
  outcome: BusinessOutcomeMetric,
  linkedValueItems: OutcomeMappingLinkedRecord[],
  linkedInitiatives: OutcomeMappingLinkedRecord[],
  linkedPrograms: OutcomeMappingLinkedRecord[],
  leadingIndicators: Array<{ name: string }>,
) {
  const roadmapWorkLabel =
    linkedValueItems[0]?.name ?? linkedInitiatives[0]?.name ?? linkedPrograms[0]?.name;
  const leadingIndicatorLabel = leadingIndicators[0]?.name;
  if (!roadmapWorkLabel || !leadingIndicatorLabel) return undefined;
  return {
    roadmapWorkLabel,
    leadingIndicatorLabel,
    outcomeLabel: outcome.name,
  };
}

function outcomeExecutiveSummary(
  outcomeName: string,
  strongestEvidence: OutcomeMappingStrongestEvidenceSignal | undefined,
  leadingIndicatorName: string | undefined,
  readiness: string,
) {
  const evidencePhrase = strongestEvidence
    ? `${strongestEvidence.evidenceTypeDisplay.toLowerCase()} evidence shows ${strongestEvidence.displayValue ?? strongestEvidence.label}`
    : 'Contribution claims need stronger evidence';
  const indicatorPhrase = leadingIndicatorName ? ` through ${leadingIndicatorName}` : '';
  const copy: Record<string, string> = {
    'Schedule Adherence':
      'Measured shortage and blocker signals show roadmap work is improving schedule protection through earlier material visibility and completion-risk control.',
    OEE:
      'Machine visibility work is improving production stability by increasing telemetry coverage, signal usability, and downtime response insight.',
    'First-Pass Yield':
      'Manufacturing engineering and quality work is enabling FPY improvement by reducing clarification loops and repeat process errors.',
    'Supplier Commitment Performance':
      'Supplier visibility work is improving commitment reliability by exposing ASN accuracy, past-due PO risk, and shortage impact earlier.',
    'Aircraft Delivery Performance':
      'Completion readiness work is supporting delivery confidence by tracking closeout readiness, late-stage blockers, and finished-to-released cycle time.',
    'Working Capital Released':
      'Inventory visibility work is building the evidence needed to release trapped working capital through MRB aging, BFE visibility, and disposition cycle-time control.',
    'AOG Downtime':
      'AOG response work is reducing downtime risk by improving engineering response, technical disposition speed, and repair readiness.',
  };
  if (copy[outcomeName]) return copy[outcomeName];
  if (readiness === 'No Active Contributor') {
    return 'No active roadmap contribution has been mapped yet. Treat this as an available outcome area, not an OutcomeLine-owned KPI baseline.';
  }
  return `${evidencePhrase}, supporting ${outcomeName}${indicatorPhrase}.`;
}

function buildGaps(input: {
  claims: EnrichedClaim[];
  outcomeCards: OutcomeMappingOutcomeCard[];
  valueItems: IncrementalValueItem[];
  initiatives: Initiative[];
  templates: ValueTemplate[];
  programById: Map<string, Program>;
  initiativeById: Map<string, Initiative>;
  valueItemsByInitiative: Map<string, IncrementalValueItem[]>;
  now: string;
}): OutcomeMappingGap[] {
  const rows: OutcomeMappingGap[] = [];
  addGap(rows, {
    type: 'value_items_without_outcome_links',
    title: 'Value Items Without Outcome Links',
    severity: 'high',
    records: input.valueItems.filter((item) => !(item.contributionClaims ?? []).length),
    sample: (item) => item.title,
    programs: (item) => programNamesForValueItem(item, input.initiativeById, input.programById),
    outcomes: () => [],
    source: (item) => sourceContextForValueItem(item, input.initiativeById, input.programById),
    recommendedAction:
      'Link each active proof point to a business outcome and conservative contribution claim before leadership review.',
    actionLabel: 'Map value items',
  });
  addGap(rows, {
    type: 'initiatives_without_contribution_claims',
    title: 'Initiatives Without Contribution Claims',
    severity: 'medium',
    records: input.initiatives.filter((initiative) => {
      if (['completed', 'cancelled'].includes(initiative.status)) return false;
      const items = input.valueItemsByInitiative.get(initiative.id) ?? [];
      return items.length > 0 && items.every((item) => !(item.contributionClaims ?? []).length);
    }),
    sample: (initiative) => initiative.title,
    programs: (initiative) => [input.programById.get(initiative.programId)?.name].filter(Boolean) as string[],
    outcomes: () => [],
    source: (initiative) => sourceContextForInitiative(initiative, input.programById),
    recommendedAction:
      'Add at least one contribution claim for the initiative or its active proof points.',
    actionLabel: 'Review initiatives',
  });
  addGap(rows, {
    type: 'claims_without_evidence',
    title: 'Claims Without Evidence',
    severity: 'high',
    records: input.claims.filter((row) => !(row.claim.evidenceSignals ?? []).length),
    sample: (row) => row.valueItem?.title ?? row.claim.claimSummary,
    programs: (row) => [row.program?.name].filter(Boolean) as string[],
    outcomes: (row) => [outcomeMetricById(row.claim.outcomeMetricId)?.name].filter(Boolean) as string[],
    source: (row) => sourceContextForClaim(row),
    recommendedAction:
      'Add measured, estimated, observed, or qualitative evidence before treating the claim as briefing-ready.',
    actionLabel: 'Add evidence',
  });
  addGap(rows, {
    type: 'claims_with_unknown_attribution',
    title: 'Claims With Unknown Attribution',
    severity: 'medium',
    records: input.claims.filter((row) => row.claim.attributionStrength === 'unknown'),
    sample: (row) => row.valueItem?.title ?? row.claim.claimSummary,
    programs: (row) => [row.program?.name].filter(Boolean) as string[],
    outcomes: (row) => [outcomeMetricById(row.claim.outcomeMetricId)?.name].filter(Boolean) as string[],
    source: (row) => sourceContextForClaim(row),
    recommendedAction:
      'Clarify whether the claim is direct, contributing, enabling, risk reduction, or a correlated signal.',
    actionLabel: 'Clarify attribution',
  });
  addGap(rows, {
    type: 'forecasted_claims_without_observed_signals',
    title: 'Forecasted Claims Without Observed Signals',
    severity: 'medium',
    records: input.claims.filter(
      (row) =>
        row.claim.realizationStatus === 'forecasted' &&
        !(row.claim.evidenceSignals ?? []).some((signal) =>
          ['observed_outcome_signal', 'measured'].includes(signal.evidenceType),
        ),
    ),
    sample: (row) => row.valueItem?.title ?? row.claim.claimSummary,
    programs: (row) => [row.program?.name].filter(Boolean) as string[],
    outcomes: (row) => [outcomeMetricById(row.claim.outcomeMetricId)?.name].filter(Boolean) as string[],
    source: (row) => sourceContextForClaim(row),
    recommendedAction:
      'Add an observed or measured signal, or keep the claim explicitly forecasted in executive wording.',
    actionLabel: 'Review forecasts',
  });
  addGap(rows, {
    type: 'stale_evidence',
    title: 'Stale Evidence',
    severity: 'medium',
    records: input.claims.filter((row) => isEvidenceStale(row.claim, input.now)),
    sample: (row) => row.valueItem?.title ?? row.claim.claimSummary,
    programs: (row) => [row.program?.name].filter(Boolean) as string[],
    outcomes: (row) => [outcomeMetricById(row.claim.outcomeMetricId)?.name].filter(Boolean) as string[],
    source: (row) => sourceContextForLatestEvidence(row) ?? sourceContextForClaim(row),
    recommendedAction:
      'Refresh the latest evidence signal or move the claim into the next realization review.',
    actionLabel: 'Refresh evidence',
  });
  addGap(rows, {
    type: 'at_risk_claims',
    title: 'At-Risk Claims',
    severity: 'high',
    records: input.claims.filter(
      (row) =>
        row.claim.realizationStatus === 'at_risk' ||
        getClaimReviewFlags(row.claim, input.now).some((flag) =>
          ['At Risk', 'Evidence Needed', 'Validation Needed'].includes(flag),
        ),
    ),
    sample: (row) => row.valueItem?.title ?? row.claim.claimSummary,
    programs: (row) => [row.program?.name].filter(Boolean) as string[],
    outcomes: (row) => [outcomeMetricById(row.claim.outcomeMetricId)?.name].filter(Boolean) as string[],
    source: (row) => sourceContextForClaim(row),
    recommendedAction:
      'Review recovery path, evidence maturity, and executive interpretation before briefing.',
    actionLabel: 'Review at risk',
  });
  addGap(rows, {
    type: 'outcomes_with_no_active_contributors',
    title: 'Outcomes With No Active Contributors',
    severity: 'low',
    records: input.outcomeCards.filter((card) => card.influencedByValueItemCount === 0),
    sample: (card) => card.outcomeName,
    programs: () => [],
    outcomes: (card) => [card.outcomeName],
    source: (card) => sourceContextForOutcome(card),
    recommendedAction:
      'Either map active roadmap work to this outcome or leave it as an unmapped enterprise outcome area.',
    actionLabel: 'Review outcomes',
  });
  const indicatorClaimRows = new Map<string, EnrichedClaim[]>();
  for (const row of input.claims) {
    for (const indicatorId of row.claim.leadingIndicatorIds ?? []) {
      const list = indicatorClaimRows.get(indicatorId) ?? [];
      list.push(row);
      indicatorClaimRows.set(indicatorId, list);
    }
  }
  addGap(rows, {
    type: 'leading_indicators_with_no_evidence',
    title: 'Leading Indicators With No Evidence',
    severity: 'medium',
    records: [...indicatorClaimRows.entries()].filter(([, rowsForIndicator]) =>
      rowsForIndicator.every((row) => !(row.claim.evidenceSignals ?? []).some((signal) => signal.relatedLeadingIndicatorId)),
    ),
    sample: ([indicatorId]) => leadingIndicatorById(indicatorId)?.name ?? indicatorId,
    programs: ([, rowsForIndicator]) => unique(rowsForIndicator.map((row) => row.program?.name).filter(Boolean) as string[]),
    outcomes: ([, rowsForIndicator]) => unique(rowsForIndicator.map((row) => outcomeMetricById(row.claim.outcomeMetricId)?.name).filter(Boolean) as string[]),
    source: ([, rowsForIndicator]) =>
      rowsForIndicator.flatMap((row) => {
        const source = sourceContextForClaim(row);
        return source ? [source] : [];
      }),
    recommendedAction:
      'Attach evidence to the leading indicator so the outcome story is supported by nearer-term operational signals.',
    actionLabel: 'Add indicator evidence',
  });
  addGap(rows, {
    type: 'template_rules_missing_defaults',
    title: 'Template Rules Missing Defaults',
    severity: 'low',
    records: buildTemplateRules(input.templates).filter(
      (rule) => !rule.likelyOutcomeNames.length || !rule.likelyLeadingIndicatorNames.length,
    ),
    sample: (rule) => rule.templateName,
    programs: () => [],
    outcomes: (rule) => rule.likelyOutcomeNames,
    source: (rule) => sourceContextForTemplateRule(rule),
    recommendedAction:
      'Add default likely outcomes and leading indicators to improve future creation-flow suggestions.',
    actionLabel: 'Review rules',
  });
  addGap(rows, {
    type: 'weak_cross_level_alignment',
    title: 'Weak Cross-Level Alignment',
    severity: 'low',
    records: input.claims.filter((row) => {
      if (!row.program?.objective) return false;
      const text = row.program.objective.toLowerCase();
      const outcome = outcomeMetricById(row.claim.outcomeMetricId)?.name.toLowerCase() ?? '';
      return outcome && !outcome.split(/\s+/).some((word) => word.length > 5 && text.includes(word));
    }),
    sample: (row) => `${row.valueItem?.title ?? row.claim.claimSummary} -> ${outcomeMetricById(row.claim.outcomeMetricId)?.name ?? 'Outcome'}`,
    programs: (row) => [row.program?.name].filter(Boolean) as string[],
    outcomes: (row) => [outcomeMetricById(row.claim.outcomeMetricId)?.name].filter(Boolean) as string[],
    source: (row) => sourceContextForClaim(row),
    recommendedAction:
      'Check that value-item outcome links match the parent program thesis or add a program-level interpretation.',
    actionLabel: 'Check alignment',
  });
  return rows.sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
}

function buildCoverageMatrix(
  programs: Program[],
  outcomeCards: OutcomeMappingOutcomeCard[],
  claims: EnrichedClaim[],
  now: string,
): OutcomeMappingCoverageMatrix {
  const claimsByProgram = groupBy(claims, (row) => row.program?.id);
  const outcomeColumns: OutcomeMappingCoverageOutcomeColumn[] = outcomeCards.map((card) => ({
    outcomeId: card.outcomeId,
    outcomeName: card.outcomeName,
    fullName: card.outcomeName,
    shortName: shortOutcomeName(card.outcomeName),
    operatingDomain: card.operatingDomain,
    businessCapability: card.businessCapability,
    strategicGroup: strategicGroupForOutcome(card),
    unitOfMeasure: card.unitOfMeasure,
    lagType: card.lagType,
    claimCount: card.contributionClaims.length,
    evidenceCount: card.contributionClaims.reduce((total, claim) => total + claim.evidenceCount, 0),
  }));
  const rows = programs.map((program) => {
    const programClaims = claimsByProgram.get(program.id) ?? [];
    const outcomeCoverage = outcomeColumns.map((outcome) => {
      const cellClaims = programClaims.filter(
        (row) => row.claim.outcomeMetricId === outcome.outcomeId,
      );
      const evidenceSignals = cellClaims.flatMap((row) => row.claim.evidenceSignals ?? []);
      const mappedClaims = cellClaims.map((row) =>
        toOutcomeMappingContributionClaim(
          row,
          outcomeMetricById(row.claim.outcomeMetricId)!,
          now,
        ),
      );
      const projectedEvidence = evidenceSignals.map((signal) => toEvidenceSignal(signal, now));
      const strongestEvidence = projectedEvidence.sort(evidenceSort)[0];
      const latestEvidence = latestProjectedEvidence(projectedEvidence);
      const briefingReadyClaimCount = cellClaims.filter(
        (row) => getBriefingReadiness(row.claim, { now }) === 'ready',
      ).length;
      const needsReviewCount = mappedClaims.filter((claim) => claim.reviewFlags.length > 0).length;
      const measuredEvidenceCount = evidenceSignals.filter(
        (signal) => signal.evidenceType === 'measured',
      ).length;
      const observedEvidenceCount = evidenceSignals.filter(
        (signal) => signal.evidenceType === 'observed_outcome_signal',
      ).length;
      const qualitativeEvidenceCount = evidenceSignals.filter(
        (signal) => signal.evidenceType === 'qualitative_proof',
      ).length;
      const hasStaleEvidence = cellClaims.some((row) => isEvidenceStale(row.claim, now));
      const hasUnknownAttribution = cellClaims.some(
        (row) => !row.claim.attributionStrength || row.claim.attributionStrength === 'unknown',
      );
      const hasForecastWithoutObservedSignal =
        cellClaims.some((row) => row.claim.realizationStatus === 'forecasted') &&
        measuredEvidenceCount + observedEvidenceCount === 0;
      const hasAtRiskStatus = cellClaims.some((row) => row.claim.realizationStatus === 'at_risk');
      const status = coverageStatus(
        cellClaims.length,
        evidenceSignals.length,
        briefingReadyClaimCount,
        needsReviewCount,
        {
          hasAtRiskStatus,
          hasForecastWithoutObservedSignal,
          hasStaleEvidence,
          hasUnknownAttribution,
        },
      );
      const gapReason = coverageGapReason({
        claimCount: cellClaims.length,
        evidenceSignalCount: evidenceSignals.length,
        hasAtRiskStatus,
        hasForecastWithoutObservedSignal,
        hasStaleEvidence,
        hasUnknownAttribution,
        needsReviewCount,
      });
      const isActionableGap = Boolean(
        gapReason &&
          gapReason !== 'no_contributor' &&
          (status === 'weak' ||
            status === 'atRisk' ||
            status === 'needsEvidence' ||
            hasForecastWithoutObservedSignal ||
            hasStaleEvidence ||
            hasUnknownAttribution),
      );
      const isExecutiveReady =
        briefingReadyClaimCount > 0 &&
        evidenceSignals.length > 0 &&
        needsReviewCount === 0 &&
        !hasStaleEvidence &&
        !hasUnknownAttribution &&
        !hasForecastWithoutObservedSignal &&
        !hasAtRiskStatus;

      return {
        rowId: program.id,
        columnOutcomeId: outcome.outcomeId,
        outcomeId: outcome.outcomeId,
        outcomeName: outcome.outcomeName,
        status,
        claimCount: cellClaims.length,
        evidenceSignalCount: evidenceSignals.length,
        evidenceCount: evidenceSignals.length,
        measuredEvidenceCount,
        observedEvidenceCount,
        qualitativeEvidenceCount,
        briefingReadyClaimCount,
        needsReviewCount,
        latestEvidenceLabel: latestEvidence?.signalName,
        latestEvidenceDisplayValue: latestEvidence?.displayValue,
        strongestEvidenceLabel: strongestEvidence?.signalName,
        strongestEvidence,
        dominantAttribution: mix(
          cellClaims.map((row) => attributionStrengthLabel(row.claim.attributionStrength)),
        )[0]?.label,
        dominantRealizationStatus: mix(
          cellClaims.map((row) => realizationStatusLabel(row.claim.realizationStatus)),
        )[0]?.label,
        hasStaleEvidence,
        hasUnknownAttribution,
        hasForecastWithoutObservedSignal,
        hasReviewWarning: needsReviewCount > 0,
        isExecutiveReady,
        isActionableGap,
        gapReason,
        gapReasonLabel: gapReason ? coverageGapReasonLabel(gapReason) : undefined,
        linkedProgramIds: cellClaims.length ? [program.id] : [],
        linkedInitiativeIds: unique(
          cellClaims.map((row) => row.initiative?.id).filter(Boolean) as string[],
        ),
        linkedValueItemIds: unique(
          cellClaims.map((row) => row.valueItem?.id).filter(Boolean) as string[],
        ),
        linkedClaimIds: cellClaims.map((row) => row.claim.id),
        interpretation: coverageInterpretation(program.name, outcome.outcomeName, status),
      };
    });
    const mappedOutcomeCount = outcomeCoverage.filter((cell) => cell.status !== 'gap').length;
    const gapOutcomeCount = outcomeCoverage.length - mappedOutcomeCount;
    const totalClaimCount = outcomeCoverage.reduce((total, cell) => total + cell.claimCount, 0);
    const totalEvidenceSignalCount = outcomeCoverage.reduce(
      (total, cell) => total + cell.evidenceSignalCount,
      0,
    );
    const statuses = outcomeCoverage.map((cell) => cell.status);
    const strongCount = statuses.filter((status) => status === 'strong').length;
    const emergingCount = statuses.filter((status) => status === 'emerging').length;
    const weakCount = statuses.filter(
      (status) => status === 'weak' || status === 'atRisk' || status === 'needsEvidence',
    ).length;
    const coverageHealth = rowCoverageHealth(statuses);
    const operatingDomain =
      dominantValue(
        outcomeCoverage
          .filter((cell) => cell.status !== 'gap')
          .map((cell) => outcomeColumns.find((column) => column.outcomeId === cell.outcomeId)?.strategicGroup),
      ) ?? program.strategicTheme ?? 'Roadmap Outcome Thesis';

    return {
      programId: program.id,
      programName: program.name,
      programObjective: program.objective,
      programThesis: program.objective,
      operatingDomain,
      overallCoverageStatus: coverageHealth,
      outcomeCoverage,
      totalClaimCount,
      totalEvidenceSignalCount,
      mappedOutcomeCount,
      gapOutcomeCount,
      strongCount,
      emergingCount,
      weakCount,
      gapCount: gapOutcomeCount,
      executiveReadyCount: outcomeCoverage.filter((cell) => cell.isExecutiveReady).length,
      needsEvidenceCount: outcomeCoverage.filter(
        (cell) => cell.status === 'needsEvidence' || cell.gapReason === 'evidence_needed',
      ).length,
      coverageHealth,
    };
  });
  const statuses = rows.flatMap((row) => row.outcomeCoverage.map((cell) => cell.status));
  const flatCells = rows.flatMap((row) => row.outcomeCoverage);
  const insight = buildCoverageMatrixInsight(outcomeColumns, flatCells);

  return {
    outcomeColumns,
    rows,
    insight,
    totals: {
      programCount: rows.length,
      outcomeCount: outcomeColumns.length,
      strongCellCount: statuses.filter((status) => status === 'strong').length,
      emergingCellCount: statuses.filter((status) => status === 'emerging').length,
      weakCellCount: statuses.filter((status) => status === 'weak').length,
      gapCellCount: statuses.filter((status) => status === 'gap').length,
      atRiskCellCount: statuses.filter((status) => status === 'atRisk').length,
      needsEvidenceCellCount: statuses.filter((status) => status === 'needsEvidence').length,
      executiveReadyCellCount: flatCells.filter((cell) => cell.isExecutiveReady).length,
      actionableGapCellCount: flatCells.filter((cell) => cell.isActionableGap).length,
    },
  };
}

function buildEvidenceLedger(
  claims: EnrichedClaim[],
  now: string,
): OutcomeMappingEvidenceLedger {
  const entries: OutcomeMappingEvidenceLedgerEntry[] = claims.flatMap((row) => {
    const outcome = outcomeMetricById(row.claim.outcomeMetricId);
    if (!outcome) return [];
    const claimReadiness = briefingReadinessLabel(getBriefingReadiness(row.claim, { now }));
    return (row.claim.evidenceSignals ?? []).map((signal) => {
      const projectedSignal = toEvidenceSignal(signal, now);
      const leadingIndicatorId = signal.relatedLeadingIndicatorId ?? row.claim.leadingIndicatorIds?.[0];
      const leadingIndicator = leadingIndicatorId
        ? leadingIndicatorById(leadingIndicatorId)
        : undefined;
      return {
        evidenceId: signal.id,
        claimId: row.claim.id,
        outcomeId: outcome.id,
        outcomeName: outcome.name,
        leadingIndicatorId,
        leadingIndicatorName: leadingIndicator?.name,
        programId: row.program?.id,
        programName: row.program?.name,
        initiativeId: row.initiative?.id,
        initiativeName: row.initiative?.title,
        valueItemId: row.valueItem?.id,
        valueItemTitle: row.valueItem?.title,
        evidenceType: signal.evidenceType,
        evidenceTypeLabel: projectedSignal.evidenceTypeLabel,
        displayValue: projectedSignal.displayValue,
        signalName: signal.signalName,
        signalSummary: signal.signalSummary,
        sourceLabel: signal.sourceLabel,
        sourceSystem: signal.sourceSystem,
        timeWindow: signal.timeWindow,
        operationalUnit: signal.operationalUnit,
        site: signal.site,
        plant: signal.plant,
        productionLine: signal.productionLine,
        manufacturingCell: signal.manufacturingCell,
        supplierName: signal.supplierName,
        productFamily: signal.productFamily,
        customerSegment: signal.customerSegment,
        reviewOwner: signal.reviewOwner,
        nextProofStep: signal.nextProofStep,
        freshness: projectedSignal.freshness,
        confidence: signal.confidence,
        evidenceStrength: signal.evidenceStrength,
        attributionStrengthLabel: attributionStrengthLabel(row.claim.attributionStrength),
        realizationStatusLabel: realizationStatusLabel(row.claim.realizationStatus),
        briefingReadiness: claimReadiness,
        executiveUse: evidenceExecutiveUse(row, outcome.name, projectedSignal),
      };
    });
  }).sort(evidenceLedgerSort);

  return {
    entries,
    totals: {
      entryCount: entries.length,
      measuredCount: entries.filter((entry) => entry.evidenceType === 'measured').length,
      observedCount: entries.filter((entry) => entry.evidenceType === 'observed_outcome_signal').length,
      qualitativeCount: entries.filter((entry) => entry.evidenceType === 'qualitative_proof').length,
      staleCount: entries.filter((entry) => entry.freshness === 'stale').length,
      weakEvidenceCount: entries.filter((entry) => entry.evidenceStrength === 'weak').length,
      strongEvidenceCount: entries.filter((entry) => entry.evidenceStrength === 'strong').length,
    },
    filters: {
      evidenceTypes: unique(entries.map((entry) => entry.evidenceTypeLabel)),
      sourceSystems: unique(
        entries
          .map((entry) => entry.sourceSystem ?? entry.sourceLabel)
          .filter(Boolean) as string[],
      ),
      freshness: unique(entries.map((entry) => entry.freshness)) as Array<
        'current' | 'stale' | 'unknown'
      >,
      outcomes: uniqueRecords(
        entries.map((entry) => ({
          id: entry.outcomeId,
          name: entry.outcomeName,
        })),
      ),
      programs: uniqueRecords(
        entries
          .filter((entry) => entry.programId && entry.programName)
          .map((entry) => ({
            id: entry.programId!,
            name: entry.programName!,
          })),
      ),
    },
  };
}

function buildTemplateRules(templates: ValueTemplate[]): OutcomeMappingTemplateRule[] {
  const templateKeys = new Set(templates.flatMap(templateMappingKeys));
  const requiredKeys = [
    'AOG Response / AOG Engineering',
    'Avoided Operational Waste',
    'Bottleneck Reduction',
    'Build Completion Readiness',
    'Engineering Response',
    'Material Readiness',
    'Inventory Cost',
    'Labor Productivity',
    'Parts Substitution',
    'Predictive Maintenance',
    'Production Flow Improvement',
    'Quality Escape / Nonconformance',
    'Repair Instructions',
    'Routing Quality',
    'Schedule Adherence',
    'Service Continuity',
    'Supplier Commitment',
    'Technical Disposition Speed',
    'Work Instruction Quality',
    'Yield & Rework',
    'Tooling & Asset Readiness',
  ];
  return unique([...requiredKeys, ...templateKeys])
    .map((key) => {
      const mapping = VALUE_LIBRARY_OPERATIONAL_MAPPINGS[key];
      const outcomes = (mapping?.likelyOutcomeMetricIds ?? [])
        .map((id) => outcomeMetricById(id))
        .filter(Boolean);
      const indicators = (mapping?.leadingIndicatorIds ?? [])
        .map((id) => leadingIndicatorById(id))
        .filter(Boolean);
      const contributionType = mapping?.contributionTypes?.[0] ?? 'contributing';
      const defaultContributionType = contributionTypeLabel(contributionType);
      const defaultAttributionStrength = attributionStrengthLabel(
        mapping?.attributionDefault ?? 'contributing',
      );
      const defaultEvidenceTypes = evidenceTypesForRule(
        key,
        (mapping?.defaultEvidenceTypes ?? []).map((type) => evidenceTypeLabel(type)),
      );
      const unitOptions = (mapping?.defaultUnitOptions ?? []).map((unit) => unitLabel(unit));
      const suggestedSourceSystems = sourceSystemsForRule(
        key,
        indicators.map((indicator) => indicator!.typicalSourceSystem).filter(Boolean) as string[],
      );
      const likelyOutcomeNames = outcomes.map((outcome) => outcome!.name);
      const likelyLeadingIndicatorNames = indicators.map((indicator) =>
        normalizeIndicatorName(indicator!.name),
      );
      const confidence = confidenceForRule(key);
      const ruleHealth = ruleHealthForRule({
        rule: key,
        confidence,
        likelyOutcomeNames,
        likelyLeadingIndicatorNames,
        defaultEvidenceTypes,
        suggestedSourceSystems,
      });
      const leadershipInterpretationTemplate = leadershipTemplateForRule(
        key,
        mapping?.leadershipInterpretationTemplate,
      );
      return {
        ruleId: `rule-${slug(key)}`,
        templateName: key,
        valueCategory: categoryForRule(key),
        templateFamily: templateFamilyForRule(key),
        operatingDomain: operatingDomainForRule(key, mapping?.likelyOutcomeMetricIds ?? []),
        domainDescription: domainDescriptionForRule(key),
        usedWhen: usedWhenForRule(key),
        likelyOutcomeNames,
        primaryOutcomeName: likelyOutcomeNames[0],
        likelyLeadingIndicatorNames,
        primaryLeadingIndicatorNames: likelyLeadingIndicatorNames.slice(0, 3),
        defaultContributionType,
        defaultAttributionStrength,
        defaultEvidenceTypes,
        unitOptions,
        suggestedSourceSystems,
        leadershipInterpretationTemplate,
        ruleExplanation: ruleExplanationForRule(key, likelyOutcomeNames, likelyLeadingIndicatorNames),
        reviewCadence: reviewCadenceLabel(reviewCadenceForRule(key)),
        confidence,
        ruleHealth,
        proofExamples: proofExamplesForRule(key),
        suggestionPreview: {
          suggestedOutcome: likelyOutcomeNames[0],
          suggestedLeadingIndicator: likelyLeadingIndicatorNames[0],
          suggestedContributionType: defaultContributionType,
          suggestedAttributionStrength: defaultAttributionStrength,
          suggestedEvidenceType: defaultEvidenceTypes[0],
          suggestedUnit: unitOptions[0],
          suggestedLeadershipWording: leadershipInterpretationTemplate,
        },
        explanation: `${key} templates default to conservative outcome influence claims backed by leading operational evidence, not score-first KPI ownership.`,
      };
    })
    .sort(
      (a, b) =>
        operatingDomainOrder(a.operatingDomain) - operatingDomainOrder(b.operatingDomain) ||
        a.templateName.localeCompare(b.templateName),
    );
}

function addGap<T>(
  target: OutcomeMappingGap[],
  options: {
    type: OutcomeMappingGap['gapType'];
    title: string;
    severity: OutcomeMappingGap['severity'];
    records: T[];
    sample: (record: T) => string;
    programs: (record: T) => string[];
    outcomes: (record: T) => string[];
    source?: (
      record: T,
    ) =>
      | OutcomeMappingSourceContext
      | OutcomeMappingSourceContext[]
      | undefined;
    recommendedAction: string;
    actionLabel: string;
  },
) {
  if (!options.records.length) return;
  const sourceContexts = uniqueSourceContexts(
    options.records
      .flatMap((record) => options.source?.(record) ?? [])
      .filter(Boolean) as OutcomeMappingSourceContext[],
  ).slice(0, 5);
  target.push({
    gapId: `gap-${options.type}`,
    gapType: options.type,
    title: options.title,
    severity: options.severity,
    count: options.records.length,
    affectedProgramNames: unique(options.records.flatMap(options.programs)).slice(0, 5),
    affectedOutcomeNames: unique(options.records.flatMap(options.outcomes)).slice(0, 5),
    affectedRecordSamples: unique(options.records.map(options.sample)).slice(0, 5),
    recommendedAction: options.recommendedAction,
    actionLabel: options.actionLabel,
    isActionEnabled: false,
    sourceContexts,
  });
}

function sourceContextForValueItem(
  item: IncrementalValueItem,
  initiativeById: Map<string, Initiative>,
  programById: Map<string, Program>,
): OutcomeMappingSourceContext | undefined {
  const initiative = initiativeById.get(item.initiativeId);
  const program = initiative ? programById.get(initiative.programId) : undefined;
  if (!initiative && !program) return undefined;
  return {
    contextId: `value-item-${item.id}`,
    contextType: 'value_item',
    label: item.title,
    sourcePath: program ? 'program_detail' : 'timeline',
    programId: program?.id,
    programName: program?.name,
    initiativeId: initiative?.id,
    initiativeName: initiative?.title,
    valueItemId: item.id,
    valueItemTitle: item.title,
  };
}

function sourceContextForInitiative(
  initiative: Initiative,
  programById: Map<string, Program>,
): OutcomeMappingSourceContext {
  const program = programById.get(initiative.programId);
  return {
    contextId: `initiative-${initiative.id}`,
    contextType: 'initiative',
    label: initiative.title,
    sourcePath: program ? 'program_detail' : 'initiative_catalog',
    programId: program?.id,
    programName: program?.name,
    initiativeId: initiative.id,
    initiativeName: initiative.title,
  };
}

function sourceContextForClaim(row: EnrichedClaim): OutcomeMappingSourceContext | undefined {
  if (!row.claim.id) return undefined;
  const outcome = outcomeMetricById(row.claim.outcomeMetricId);
  return {
    contextId: `claim-${row.claim.id}`,
    contextType: 'contribution_claim',
    label: row.valueItem?.title ?? row.claim.claimSummary,
    sourcePath: row.program ? 'program_detail' : 'timeline',
    programId: row.program?.id,
    programName: row.program?.name,
    initiativeId: row.initiative?.id,
    initiativeName: row.initiative?.title,
    valueItemId: row.valueItem?.id,
    valueItemTitle: row.valueItem?.title,
    contributionClaimId: row.claim.id,
    outcomeId: outcome?.id,
    outcomeName: outcome?.name,
  };
}

function sourceContextForLatestEvidence(row: EnrichedClaim): OutcomeMappingSourceContext | undefined {
  const signal = latestEvidenceSignal(row.claim.evidenceSignals ?? []);
  if (!signal) return undefined;
  const outcome = outcomeMetricById(row.claim.outcomeMetricId);
  return {
    contextId: `evidence-${signal.id}`,
    contextType: 'evidence_signal',
    label: signal.signalName,
    sourcePath: 'evidence_register',
    programId: row.program?.id,
    programName: row.program?.name,
    initiativeId: row.initiative?.id,
    initiativeName: row.initiative?.title,
    valueItemId: row.valueItem?.id,
    valueItemTitle: row.valueItem?.title,
    contributionClaimId: row.claim.id,
    evidenceSignalId: signal.id,
    outcomeId: outcome?.id,
    outcomeName: outcome?.name,
  };
}

function sourceContextForOutcome(card: OutcomeMappingOutcomeCard): OutcomeMappingSourceContext {
  return {
    contextId: `outcome-${card.outcomeId}`,
    contextType: 'outcome',
    label: card.outcomeName,
    sourcePath: 'benefit_story_audit',
    outcomeId: card.outcomeId,
    outcomeName: card.outcomeName,
  };
}

function sourceContextForTemplateRule(
  rule: OutcomeMappingTemplateRule,
): OutcomeMappingSourceContext {
  return {
    contextId: `template-rule-${rule.ruleId}`,
    contextType: 'template_rule',
    label: rule.templateName,
    sourcePath: 'mapping_rules',
    templateRuleId: rule.ruleId,
    outcomeName: rule.primaryOutcomeName,
  };
}

function uniqueSourceContexts(contexts: OutcomeMappingSourceContext[]) {
  return [...new Map(contexts.map((context) => [context.contextId, context])).values()];
}

function getClaimReviewFlags(claim: ContributionClaim & { evidenceSignals?: EvidenceSignal[] }, now: string) {
  return contributionClaimReviewBadges(claim, {
    now,
    reviewCadenceDays: claim.reviewCadence ? CADENCE_DAYS[claim.reviewCadence] : DEFAULT_STALE_DAYS,
  }).map(contributionReviewBadgeLabel);
}

function isEvidenceStale(
  claim: ContributionClaim & { evidenceSignals?: EvidenceSignal[] },
  now: string,
) {
  const latest = latestEvidenceSignal(claim.evidenceSignals ?? []);
  if (latest?.freshness === 'stale') return true;
  if (latest?.freshness === 'current') return false;
  if (!latest?.timeWindow) return false;
  const threshold = claim.reviewCadence ? CADENCE_DAYS[claim.reviewCadence] : DEFAULT_STALE_DAYS;
  return daysSince(latest.timeWindow, now) > threshold;
}

function mix(values: Array<string | undefined>): OutcomeMappingMix[] {
  const counts = new Map<string, number>();
  for (const value of values.filter(Boolean) as string[]) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function groupBy<T>(items: T[], key: (item: T) => string | undefined) {
  const grouped = new Map<string, T[]>();
  for (const item of items) {
    const id = key(item);
    if (!id) continue;
    const rows = grouped.get(id) ?? [];
    rows.push(item);
    grouped.set(id, rows);
  }
  return grouped;
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

function uniqueRecords<T extends { id: string }>(records: T[]) {
  return [...new Map(records.map((record) => [record.id, record])).values()];
}

function daysSince(date: string, now: string) {
  const parsed = Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
  const parsedNow = Date.parse(`${now.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(parsed) || !Number.isFinite(parsedNow)) return 0;
  return Math.floor((parsedNow - parsed) / (24 * 60 * 60 * 1000));
}

function evidenceSort(a: OutcomeMappingEvidenceSignal, b: OutcomeMappingEvidenceSignal) {
  const strengthRank = { strong: 0, moderate: 1, weak: 2 };
  return strengthRank[a.evidenceStrength] - strengthRank[b.evidenceStrength];
}

function latestProjectedEvidence(evidenceSignals: OutcomeMappingEvidenceSignal[]) {
  return [...evidenceSignals].sort((a, b) => {
    const left = Date.parse(`${a.timeWindow ?? '1900-01-01'}T00:00:00Z`);
    const right = Date.parse(`${b.timeWindow ?? '1900-01-01'}T00:00:00Z`);
    return right - left || evidenceSort(a, b);
  })[0];
}

function shortOutcomeName(outcomeName: string) {
  const knownNames: Record<string, string> = {
    'Aircraft Delivery Performance': 'Delivery',
    'Schedule Adherence': 'Schedule',
    'Completion Readiness': 'Readiness',
    'Production Stability': 'Stability',
    'Supplier Commitment Performance': 'Supplier Commit',
    'Working Capital Released': 'Working Capital',
    'Inventory Carrying Cost Reduction': 'Carrying Cost',
    'MRB Inventory Reduction': 'MRB Inventory',
    'BFE Visibility and Control': 'BFE Control',
    'First-Pass Yield': 'FPY',
    'Rework and Scrap Reduction': 'Rework / Scrap',
    'Engineering Change Cycle Time': 'Eng Change',
    'AOG Downtime': 'AOG',
    'Aircraft Availability': 'Availability',
    'Service Turn Time': 'Service Turn',
    'First-Time Fix Rate': 'First-Time Fix',
    'Service Parts Fill Rate': 'Parts Fill',
    OEE: 'OEE',
    'Unplanned Downtime Reduction': 'Downtime',
    'Labor Efficiency': 'Labor',
  };
  return knownNames[outcomeName] ?? outcomeName.replace(/\b(Performance|Reduction|Visibility|Control)\b/g, '').trim();
}

function strategicGroupForOutcome(outcome: Pick<OutcomeMappingCoverageOutcomeColumn, 'outcomeName' | 'businessCapability' | 'operatingDomain'>) {
  const text = `${outcome.outcomeName} ${outcome.businessCapability} ${outcome.operatingDomain}`.toLowerCase();
  if (text.includes('working capital') || text.includes('inventory') || text.includes('bfe') || text.includes('mrb')) {
    return 'Finance / Working Capital';
  }
  if (text.includes('supplier') || text.includes('material') || text.includes('supply')) {
    return 'Supply Chain';
  }
  if (text.includes('quality') || text.includes('yield') || text.includes('rework') || text.includes('scrap')) {
    return 'Quality';
  }
  if (text.includes('aog') || text.includes('aircraft availability') || text.includes('service') || text.includes('fix')) {
    return 'Customer / Product Support';
  }
  if (text.includes('oee') || text.includes('downtime') || text.includes('machine') || text.includes('maintenance')) {
    return 'Operations Technology';
  }
  if (text.includes('labor') || text.includes('facilities')) {
    return 'Labor / Facilities';
  }
  if (text.includes('engineering change') || text.includes('digital thread')) {
    return 'Digital Thread';
  }
  return 'Production Performance';
}

function dominantValue(values: Array<string | undefined>) {
  return mix(values)[0]?.label;
}

function coverageGapReason(input: {
  claimCount: number;
  evidenceSignalCount: number;
  hasAtRiskStatus: boolean;
  hasForecastWithoutObservedSignal: boolean;
  hasStaleEvidence: boolean;
  hasUnknownAttribution: boolean;
  needsReviewCount: number;
}): OutcomeMappingCoverageGapReason | undefined {
  if (input.claimCount === 0) return 'no_contributor';
  if (input.hasAtRiskStatus) return 'at_risk';
  if (input.evidenceSignalCount === 0) return 'evidence_needed';
  if (input.hasStaleEvidence) return 'stale_proof';
  if (input.hasUnknownAttribution) return 'unknown_attribution';
  if (input.hasForecastWithoutObservedSignal) return 'forecast_without_observed';
  if (input.needsReviewCount > 0) return 'review_needed';
  return undefined;
}

function coverageGapReasonLabel(reason: OutcomeMappingCoverageGapReason) {
  const labels: Record<OutcomeMappingCoverageGapReason, string> = {
    no_contributor: 'No Contributor',
    evidence_needed: 'Evidence Needed',
    stale_proof: 'Stale Proof',
    unknown_attribution: 'Unknown Attribution',
    forecast_without_observed: 'Forecast Only',
    review_needed: 'Review Needed',
    at_risk: 'At Risk',
    misaligned: 'Misaligned',
  };
  return labels[reason];
}

function buildCoverageMatrixInsight(
  outcomeColumns: OutcomeMappingCoverageOutcomeColumn[],
  cells: OutcomeMappingCoverageCell[],
) {
  const groupByOutcome = new Map(outcomeColumns.map((column) => [column.outcomeId, column.strategicGroup]));
  const strongCounts = new Map<string, number>();
  const gapCounts = new Map<string, number>();

  for (const cell of cells) {
    const group = groupByOutcome.get(cell.outcomeId) ?? 'Roadmap Outcome Thesis';
    if (cell.status === 'strong' || cell.isExecutiveReady) {
      strongCounts.set(group, (strongCounts.get(group) ?? 0) + 1);
    }
    if (
      cell.status === 'gap' ||
      cell.status === 'weak' ||
      cell.status === 'needsEvidence' ||
      cell.status === 'atRisk' ||
      cell.isActionableGap
    ) {
      gapCounts.set(group, (gapCounts.get(group) ?? 0) + 1);
    }
  }

  const strongestDomains = topMapLabels(strongCounts, 3);
  const largestGapDomains = topMapLabels(gapCounts, 3);
  const evidenceBackedOutcomeCount = new Set(
    cells.filter((cell) => cell.evidenceCount > 0).map((cell) => cell.outcomeId),
  ).size;
  const needsEvidenceCount = cells.filter(
    (cell) => cell.status === 'needsEvidence' || cell.gapReason === 'evidence_needed',
  ).length;
  const executiveReadyCount = cells.filter((cell) => cell.isExecutiveReady).length;
  const strongestText = strongestDomains.length
    ? formatList(strongestDomains)
    : 'the mapped aerospace outcome stories';
  const gapText = largestGapDomains.length
    ? formatList(largestGapDomains)
    : 'claims that still need evidence';

  return {
    strongestDomains,
    largestGapDomains,
    evidenceBackedOutcomeCount,
    needsEvidenceCount,
    executiveReadyCount,
    suggestedBriefingText: `Coverage is strongest in ${strongestText}. The largest evidence gaps are concentrated in ${gapText}. ${evidenceBackedOutcomeCount} outcomes have evidence-backed claims, with ${executiveReadyCount} program-outcome mappings ready for executive use.`,
  };
}

function topMapLabels(counts: Map<string, number>, limit: number) {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label]) => label);
}

function formatList(values: string[]) {
  if (values.length <= 1) return values[0] ?? '';
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(', ')}, and ${values[values.length - 1]}`;
}

function coverageStatus(
  claimCount: number,
  evidenceSignalCount: number,
  briefingReadyClaimCount: number,
  needsReviewCount: number,
  flags: {
    hasAtRiskStatus: boolean;
    hasForecastWithoutObservedSignal: boolean;
    hasStaleEvidence: boolean;
    hasUnknownAttribution: boolean;
  },
): OutcomeMappingCoverageCellStatus {
  if (claimCount === 0) return 'gap';
  if (flags.hasAtRiskStatus) return 'atRisk';
  if (evidenceSignalCount === 0 || flags.hasForecastWithoutObservedSignal) return 'needsEvidence';
  if (flags.hasStaleEvidence || flags.hasUnknownAttribution) return 'weak';
  if (briefingReadyClaimCount > 0 && evidenceSignalCount > 0 && needsReviewCount === 0) {
    return 'strong';
  }
  if (evidenceSignalCount > 0 && briefingReadyClaimCount > 0) return 'emerging';
  if (evidenceSignalCount > 0 && needsReviewCount < claimCount) return 'emerging';
  return 'weak';
}

function rowCoverageHealth(
  statuses: OutcomeMappingCoverageCellStatus[],
): OutcomeMappingCoverageCellStatus {
  const mappedStatuses = statuses.filter((status) => status !== 'gap');
  if (!mappedStatuses.length) return 'gap';
  if (mappedStatuses.filter((status) => status === 'strong').length >= 2) return 'strong';
  if (mappedStatuses.some((status) => status === 'strong' || status === 'emerging')) {
    return 'emerging';
  }
  if (mappedStatuses.some((status) => status === 'atRisk')) return 'atRisk';
  if (mappedStatuses.some((status) => status === 'needsEvidence')) return 'needsEvidence';
  return 'weak';
}

function coverageInterpretation(
  programName: string,
  outcomeName: string,
  status: OutcomeMappingCoverageCellStatus,
) {
  if (status === 'strong') {
    return `${programName} has evidence-backed contribution claims that are ready to support the ${outcomeName} value story.`;
  }
  if (status === 'emerging') {
    return `${programName} has an emerging ${outcomeName} story, but evidence freshness or review flags should be checked before briefing.`;
  }
  if (status === 'weak') {
    return `${programName} is mapped to ${outcomeName}, but the claim needs stronger evidence, attribution, or validation.`;
  }
  if (status === 'atRisk') {
    return `${programName} has an at-risk ${outcomeName} contribution that should be reviewed before executive use.`;
  }
  if (status === 'needsEvidence') {
    return `${programName} is mapped to ${outcomeName}, but the claim needs observed, measured, or qualitative proof.`;
  }
  return `${programName} has no active mapped contribution to ${outcomeName}.`;
}

function evidenceExecutiveUse(
  row: EnrichedClaim,
  outcomeName: string,
  signal: OutcomeMappingEvidenceSignal,
) {
  const value = signal.displayValue ?? signal.signalName;
  const attribution = attributionStrengthLabel(row.claim.attributionStrength).toLowerCase();
  return `Use ${value} as ${signal.evidenceTypeLabel.toLowerCase()} support for ${outcomeName}; keep attribution framed as ${attribution}.`;
}

function evidenceLedgerSort(
  a: OutcomeMappingEvidenceLedgerEntry,
  b: OutcomeMappingEvidenceLedgerEntry,
) {
  const freshnessRank = { current: 0, unknown: 1, stale: 2 };
  const strengthRank = { strong: 0, moderate: 1, weak: 2 };
  const dateDelta =
    Date.parse(`${b.timeWindow ?? '1900-01-01'}T00:00:00Z`) -
    Date.parse(`${a.timeWindow ?? '1900-01-01'}T00:00:00Z`);
  return (
    freshnessRank[a.freshness] - freshnessRank[b.freshness] ||
    strengthRank[a.evidenceStrength] - strengthRank[b.evidenceStrength] ||
    dateDelta ||
    a.signalName.localeCompare(b.signalName)
  );
}

function programNamesForValueItem(
  item: IncrementalValueItem,
  initiativeById: Map<string, Initiative>,
  programById: Map<string, Program>,
) {
  const initiative = initiativeById.get(item.initiativeId);
  return [initiative ? programById.get(initiative.programId)?.name : undefined].filter(
    Boolean,
  ) as string[];
}

function templateMappingKeys(template: ValueTemplate) {
  const text = [
    template.templateName,
    template.defaultTitle,
    template.shortTitle,
    template.displayTitle,
    template.defaultOutcomeStatement,
    ...(template.kpiTags ?? []),
    ...(template.suggestedKpiKeywords ?? []),
  ].join(' ');
  return Object.keys(VALUE_LIBRARY_OPERATIONAL_MAPPINGS).filter((key) =>
    text.toLowerCase().includes(key.toLowerCase()),
  );
}

function categoryForRule(rule: string) {
  if (rule.includes('Material') || rule.includes('Supply')) return 'Supply Chain / Material Readiness';
  if (rule.includes('Inventory') || rule.includes('MRB') || rule.includes('BFE')) return 'Inventory / Working Capital';
  if (rule.includes('AOG') || rule.includes('Service') || rule.includes('Repair') || rule.includes('Disposition') || rule.includes('Parts')) return 'Product Support / MRO';
  if (rule.includes('Engineering') || rule.includes('Instruction') || rule.includes('Routing')) return 'Manufacturing Engineering';
  if (rule.includes('Quality') || rule.includes('Yield') || rule.includes('Nonconformance')) return 'Quality';
  if (rule.includes('Tooling') || rule.includes('Asset')) return 'Operations Technology';
  if (rule.includes('Predictive') || rule.includes('Maintenance')) return 'Operations Technology';
  if (rule.includes('Labor') || rule.includes('Waste')) return 'Labor / Facilities';
  return 'Production Completion';
}

function templateFamilyForRule(rule: string) {
  if (rule.includes('AOG') || rule.includes('Service') || rule.includes('Repair') || rule.includes('Disposition') || rule.includes('Parts')) return 'Product support response';
  if (rule.includes('Material') || rule.includes('Supply') || rule.includes('Supplier')) return 'Supply constraint visibility';
  if (rule.includes('Inventory') || rule.includes('MRB') || rule.includes('BFE')) return 'Working capital control';
  if (rule.includes('Engineering') || rule.includes('Instruction') || rule.includes('Routing')) return 'Digital thread response';
  if (rule.includes('Quality') || rule.includes('Yield') || rule.includes('Nonconformance')) return 'Quality execution';
  if (rule.includes('Predictive') || rule.includes('Tooling') || rule.includes('Asset')) return 'Operations technology';
  if (rule.includes('Labor') || rule.includes('Waste')) return 'Operational efficiency';
  return 'Production completion';
}

function operatingDomainForRule(rule: string, outcomeIds: string[]) {
  if (rule.includes('AOG') || rule.includes('Service') || rule.includes('Repair') || rule.includes('Disposition') || rule.includes('Parts')) return 'Product Support / MRO';
  if (rule.includes('Material') || rule.includes('Supply') || rule.includes('Supplier')) return 'Supply Chain / Material Readiness';
  if (rule.includes('Inventory') || rule.includes('MRB') || rule.includes('BFE')) return 'Finance / Working Capital';
  if (rule.includes('Engineering') || rule.includes('Instruction') || rule.includes('Routing')) return 'Manufacturing Engineering';
  if (rule.includes('Quality') || rule.includes('Yield') || rule.includes('Nonconformance')) return 'Quality';
  if (rule.includes('Predictive') || rule.includes('Tooling') || rule.includes('Asset')) return 'Operations Technology';
  if (rule.includes('Labor') || rule.includes('Waste')) return 'Labor / Facilities';
  return operatingDomainForOutcomeIds(outcomeIds);
}

function domainDescriptionForRule(rule: string) {
  const domain = operatingDomainForRule(rule, VALUE_LIBRARY_OPERATIONAL_MAPPINGS[rule]?.likelyOutcomeMetricIds ?? []);
  const descriptions: Record<string, string> = {
    'Production Completion': 'Rules for blockers, release readiness, flow interruptions, and final assembly confidence.',
    'Supply Chain / Material Readiness': 'Rules for supplier commitments, shortages, material availability, and aircraft-level schedule risk.',
    'Manufacturing Engineering': 'Rules for engineering response, routings, work instructions, and PLM-to-MES change flow.',
    Quality: 'Rules for defects, inspection readiness, nonconformance, recurrence, and rework loops.',
    'Product Support / MRO': 'Rules for AOG response, technical disposition, repair instruction readiness, and service parts support.',
    'Finance / Working Capital': 'Rules for trapped inventory, MRB/BFE visibility, aged material, buffers, and disposition delays.',
    'Operations Technology': 'Rules for machine connectivity, predictive maintenance, downtime, MTBF, MTTR, and equipment health.',
    'Labor / Facilities': 'Rules for operational waste, labor productivity, waiting time, and avoidable effort.',
  };
  return descriptions[domain] ?? 'Rules for translating value-library language into outcome contribution defaults.';
}

function usedWhenForRule(rule: string) {
  const copy: Record<string, string> = {
    'AOG Response / AOG Engineering':
      'Used when value language references AOG response, field support delays, service engineering queues, repair approvals, or aircraft availability.',
    'Avoided Operational Waste':
      'Used when value language references labor savings, material waste, rework loops, waiting time, excess handling, duplicate effort, or avoidable operating cost.',
    'Bottleneck Reduction':
      'Used when value language references blocked WIP, queue aging, production constraints, line-of-balance risk, or late-stage blockers.',
    'Build Completion Readiness':
      'Used when value language references aircraft closeout, inspection readiness, blocker burn-down, release readiness, or finished-to-released flow.',
    'Engineering Response':
      'Used when value language references engineering requests, production support tickets, routing clarification, work instruction changes, or PLM-to-MES flow.',
    'Inventory Cost':
      'Used when value language references aged MRB, BFE visibility, inventory buffers, trapped working capital, or disposition cycle time.',
    'Labor Productivity':
      'Used when value language references crew wait time, labor hours, touch time versus wait time, rework loops, material delays, or missing instructions and tools.',
    'Material Readiness':
      'Used when value language references shortages, part readiness, supplier commitments, ASN accuracy, past-due POs, or material availability at start of work.',
    'Parts Substitution':
      'Used when value language references approved alternate parts, substitution approvals, stockout mitigation, part-driven service delays, or repair turnaround risk.',
    'Production Flow Improvement':
      'Used when value language references work movement, station flow, queue aging, handoff delays, blocker ownership, or throughput across production areas.',
    'Repair Instructions':
      'Used when value language references repair guidance, repair approval flow, instruction availability, shop-floor repair execution, or service engineering support.',
    'Routing Quality':
      'Used when value language references routing ambiguity, clarification loops, mismatched work instructions, repeat process errors, or shop-floor execution variance.',
    'Schedule Adherence':
      'Used when value language references blocker aging, material readiness, engineering response, committed milestone risk, or schedule protection.',
    'Service Continuity':
      'Used when value language references unresolved AOG cases, service part availability, technical disposition delays, fleet support continuity, or customer disruption.',
    'Supplier Commitment':
      'Used when value language references supplier commitments, PO confirmation, ASN quality, supplier slip warnings, or inbound production risk.',
    'Technical Disposition Speed':
      'Used when value language references issue-to-disposition cycle time, technical approval queues, service engineering decisions, or production issue closure.',
    'Quality Escape / Nonconformance':
      'Used when value language references defects, nonconformance, inspection backlog, repeat process errors, corrective action, or rework recurrence.',
    'Predictive Maintenance':
      'Used when value language references machine connectivity, equipment health, unplanned downtime, MTBF, MTTR, or predictive alerts.',
    'Tooling & Asset Readiness':
      'Used when value language references critical assets, machine availability, tooling readiness, downtime, MTBF, or MTTR.',
    'Work Instruction Quality':
      'Used when value language references aged work instructions, unclear production steps, repeat process errors, routing ambiguity, or shop-floor clarification loops.',
    'Yield & Rework':
      'Used when value language references first-pass yield, rework hours, scrap, repeat process errors, defect recurrence, or quality release delays.',
  };
  return copy[rule] ?? `Used when template language resembles ${rule.toLowerCase()} value patterns.`;
}

function operatingDomainFor(outcome: BusinessOutcomeMetric) {
  return businessCapabilityLabel(outcome.businessCapability);
}

function operatingDomainForOutcomeIds(ids: string[]) {
  const first = ids.map((id) => outcomeMetricById(id)).find(Boolean);
  return first ? operatingDomainFor(first) : 'Aerospace value library';
}

function leadershipTemplateForRule(rule: string, fallback?: string) {
  const copy: Record<string, string> = {
    'AOG Response / AOG Engineering':
      'Improves aircraft availability by reducing response friction across engineering disposition, repair instructions, service parts readiness, and field support.',
    'Avoided Operational Waste':
      'Frames the work as operational efficiency value by showing where labor, material, rework, waiting time, or excess movement is reduced across the production system.',
    'Bottleneck Reduction':
      'Positions the work as schedule-protection value by showing how production constraints are surfaced, owned, and reduced before they threaten aircraft delivery.',
    'Build Completion Readiness':
      'Connects completion readiness work to delivery confidence by showing whether late-stage blockers, inspection packages, and closeout records are ready for release.',
    'Engineering Response':
      'Shows how faster engineering-to-shop-floor response reduces avoidable delay, routing ambiguity, rework risk, and aging production constraints.',
    'Inventory Cost':
      'Frames the work as working-capital control by exposing aged inventory, buffer growth, MRB/BFE blockers, and disposition delays.',
    'Labor Productivity':
      'Connects labor productivity work to throughput by showing whether crews spend less time waiting on material, instructions, tools, approvals, or rework loops.',
    'Material Readiness':
      'Reduces schedule disruption by surfacing part shortages earlier and tying material availability to aircraft-level work execution.',
    'Parts Substitution':
      'Improves service continuity by showing where approved substitutions reduce part-driven delays, stockout impact, or repair turnaround risk.',
    'Production Flow Improvement':
      'Frames the work as throughput value by showing how work moves with fewer blockers, shorter queues, and clearer ownership across production flow.',
    'Repair Instructions':
      'Improves service and production response by making repair guidance easier to find, approve, and execute when aircraft or shop-floor issues arise.',
    'Routing Quality':
      'Reduces rework and ambiguity by improving routing clarity, reducing clarification loops, and helping work instructions match how production is actually executed.',
    'Schedule Adherence':
      'Connects roadmap work to schedule protection by showing how blockers, material constraints, and engineering response risks are reduced before they impact committed milestones.',
    'Service Continuity':
      'Improves customer and fleet support by reducing disruption from unresolved AOG cases, unavailable service parts, and delayed technical dispositions.',
    'Supplier Commitment':
      'Improves supplier performance visibility by connecting past-due commitments, ASN accuracy, and shortage risk to production impact.',
    'Technical Disposition Speed':
      'Reduces service and production delay by shortening the time from issue discovery to approved technical disposition.',
    'Quality Escape / Nonconformance':
      'Improves production and customer confidence by reducing defect recurrence, inspection backlog, NCR aging, and rework loops.',
    'Predictive Maintenance':
      'Improves production stability by making equipment health visible earlier and reducing the operational impact of unplanned downtime.',
    'Tooling & Asset Readiness':
      'Improves production stability by making critical tooling, equipment, and machine readiness visible before downtime or missing assets disrupt work.',
    'Work Instruction Quality':
      'Improves execution quality by reducing aged instructions, routing ambiguity, repeated process errors, and avoidable shop-floor clarification loops.',
    'Yield & Rework':
      'Improves quality execution by exposing defects, repeat process errors, and rework drivers early enough to reduce recurrence and release delays.',
  };
  if (copy[rule]) return copy[rule];
  if (fallback && !fallback.includes('This value item should be interpreted as contribution evidence')) {
    return fallback;
  }
  return `Frames ${rule.toLowerCase()} work as an evidence-backed contribution story with explicit attribution, source-system proof, and leadership-safe interpretation.`;
}

function ruleExplanationForRule(
  rule: string,
  likelyOutcomeNames: string[],
  likelyLeadingIndicatorNames: string[],
) {
  const copy: Record<string, string> = {
    'AOG Response / AOG Engineering':
      'Recommended because AOG response work usually contributes to Aircraft Availability through engineering response time, technical disposition cycle time, repair instruction availability, and service parts readiness.',
    'Bottleneck Reduction':
      'Recommended because bottleneck work commonly supports Schedule Adherence and Production Stability through blocked WIP aging, high-risk blocker count, blocker closure, and downtime signals.',
    'Build Completion Readiness':
      'Recommended because completion readiness work commonly supports delivery confidence through inspection readiness, closeout completeness, finished-to-released cycle time, and blocked WIP signals.',
    'Engineering Response':
      'Recommended because manufacturing engineering response work commonly supports Schedule Adherence, First-Pass Yield, and Engineering Change Cycle Time through response SLA, work instruction aging, routing clarification, and PLM-to-MES flow signals.',
    'Inventory Cost':
      'Recommended because inventory-cost work usually contributes to Working Capital Released through MRB inventory value, aged MRB, buffer days, BFE visibility, and disposition cycle evidence.',
    'Labor Productivity':
      'Recommended because labor productivity work should only map to Labor Efficiency when wait time, labor-hour, rework, material-delay, or instruction/tool availability evidence explains where crew capacity is being released.',
    'Material Readiness':
      'Recommended because material readiness work usually influences schedule adherence through shortage warning days, material availability, past-due POs, and supplier commitment signals.',
    'Parts Substitution':
      'Recommended because approved substitution work can support Service Parts Fill Rate and Service Turn Time when service parts stockout days, repair instruction readiness, and technical disposition cycle time show reduced part-driven delay.',
    'Production Flow Improvement':
      'Recommended because production flow work broadly supports Operations Throughput when blocked WIP, queue aging, handoff delay, and material readiness evidence show work moving with less waiting.',
    'Repair Instructions':
      'Recommended because repair instruction work supports faster service or shop-floor execution when approved guidance is available, searchable, and connected to technical disposition cycle-time evidence.',
    'Routing Quality':
      'Recommended because routing quality work supports First-Pass Yield and Rework Reduction when clarification issue rate, work instruction aging, repeat process errors, and rework signals improve.',
    'Schedule Adherence':
      'Recommended only when the template describes schedule-protection mechanisms such as blocker aging, material readiness, engineering response, or committed milestone risk rather than simply naming the outcome.',
    'Service Continuity':
      'Recommended because service continuity work supports AOG Downtime, Service Turn Time, and Service Parts Fill Rate when SLA, service parts stockout, and technical disposition evidence show reduced customer disruption.',
    'Technical Disposition Speed':
      'Recommended because technical disposition work supports service and production cycle-time outcomes when issue-to-approved-disposition time is reduced and attribution remains tied to service engineering decisions.',
    'Predictive Maintenance':
      'Recommended because predictive maintenance work usually contributes to OEE and Production Stability through machine connectivity, IoT data usability, MTBF, MTTR, and predictive alert effectiveness.',
    'Tooling & Asset Readiness':
      'Recommended because tooling and asset readiness work supports OEE and throughput when downtime, MTBF, MTTR, and readiness evidence shows critical equipment is available before work is released.',
    'Work Instruction Quality':
      'Recommended because work instruction quality supports yield and rework outcomes when revision aging, routing clarification, repeat process errors, and rework signals show less execution ambiguity.',
    'Yield & Rework':
      'Recommended because yield and rework work supports First-Pass Yield, Rework Reduction, and Cost of Poor Quality when repeat process errors, rework hours, scrap, or defect recurrence evidence improves.',
  };
  if (copy[rule]) return copy[rule];
  const outcome = likelyOutcomeNames[0] ?? 'a business outcome';
  const indicators = likelyLeadingIndicatorNames.slice(0, 3).join(', ') || 'leading operational evidence';
  return `Recommended because this template commonly supports ${outcome} through ${indicators}.`;
}

function proofExamplesForRule(rule: string) {
  const copy: Record<string, string[]> = {
    'AOG Response / AOG Engineering': [
      'Median AOG engineering response time',
      'Percent AOG resolved within SLA',
      'Technical disposition cycle time',
      'Service Parts Stockout Days',
    ],
    'Avoided Operational Waste': [
      'Labor wait time by production area',
      'Queue aging tied to idle crews',
      'Rework loops or excess handling reduced',
      'Inventory carrying impact reviewed with finance',
    ],
    'Bottleneck Reduction': [
      'Blocked WIP aging',
      'High-risk blocker count',
      'Completion blockers closed per week',
      'Queue aging by production area',
    ],
    'Build Completion Readiness': [
      'Inspection package readiness',
      'Closeout record completeness',
      'Finished-to-released cycle time',
      'Late-stage blocker aging',
    ],
    'Engineering Response': [
      'Engineering response cycle time',
      'SLA adherence',
      'Work instruction revision aging',
      'Routing clarification issue rate',
      'PLM-to-MES change flow time',
    ],
    'Inventory Cost': [
      'MRB inventory value',
      'Aged MRB over 90/180 days',
      'BFE status visibility',
      'Inventory buffer days',
      'MRB disposition cycle time',
    ],
    'Labor Productivity': [
      'Labor wait time by crew or station',
      'Labor hours avoided with attribution notes',
      'Touch time versus wait time',
      'Rework hours tied to productivity loss',
    ],
    'Material Readiness': [
      'Material availability at start of work',
      'Shortage advance warning days',
      'Past-due PO lines',
      'ASN accuracy',
      'Inventory accuracy',
    ],
    'Parts Substitution': [
      'Service Parts Stockout Days',
      'Approved substitution cycle time',
      'Repair instruction availability',
      'Part-driven service delay avoided',
    ],
    'Production Flow Improvement': [
      'Blocked WIP aging',
      'Queue aging by production area',
      'Handoff delay by station',
      'Work owner visibility before release',
    ],
    'Repair Instructions': [
      'Repair instruction availability',
      'Approved repair guidance cycle time',
      'Technical disposition cycle time',
      'Repeat repair clarification count',
    ],
    'Routing Quality': [
      'Routing clarification issue rate',
      'Work instruction revision aging',
      'Repeat process error count',
      'Rework signals',
    ],
    'Schedule Adherence': [
      'Blocked WIP aging',
      'Material availability at start of work',
      'Engineering response cycle time',
      'Committed milestone risk reduced',
    ],
    'Service Continuity': [
      'Percent AOG resolved within SLA',
      'Service Parts Stockout Days',
      'Technical disposition cycle time',
      'Open support cases tied to unavailable parts',
    ],
    'Technical Disposition Speed': [
      'Technical disposition cycle time',
      'Issue-to-approval queue aging',
      'Disposition backlog by function',
      'Service or production cases awaiting approval',
    ],
    'Predictive Maintenance': [
      'Critical machines reporting usable telemetry',
      'MTTR visible by asset family',
      'Predictive alerts reviewed against downtime events',
    ],
    'Tooling & Asset Readiness': [
      'Unplanned downtime',
      'MTBF',
      'MTTR',
      'Critical tooling readiness before work release',
    ],
    'Work Instruction Quality': [
      'Work instruction revision aging',
      'Routing clarification issue rate',
      'Repeat process error count',
      'Rework hours tied to instruction defects',
    ],
    'Yield & Rework': [
      'First-pass yield',
      'Repeat process error count',
      'Rework hours',
      'Scrap or defect recurrence signals',
    ],
  };
  return copy[rule] ?? [
    'Measured operational signal tied to the mapped outcome',
    'Observed adoption or workflow proof from the source system',
    'Qualitative owner review explaining attribution limits',
  ];
}

function sourceSystemsForRule(rule: string, indicatorSources: string[]) {
  const extraSources: Record<string, string[]> = {
    'AOG Response / AOG Engineering': ['AOG Support Desk', 'PLM', 'Maintenance Work Order System', 'Inventory/Spares System'],
    'Avoided Operational Waste': ['MES', 'QMS', 'ERP', 'Finance Validation'],
    'Bottleneck Reduction': ['MES', 'Machine Telemetry', 'QMS'],
    'Build Completion Readiness': ['MES', 'Quality Inspection', 'QMS'],
    'Engineering Response': ['PLM', 'MES', 'QMS', 'MRB System'],
    'Inventory Cost': ['Inventory/Spares System', 'MRB System', 'Finance Validation', 'ERP'],
    'Labor Productivity': ['MES', 'Quality Inspection', 'QMS'],
    'Material Readiness': ['ERP', 'Supplier Portal', 'Inventory/Spares System', 'MES'],
    'Parts Substitution': ['Inventory/Spares System', 'AOG Support Desk', 'PLM'],
    'Predictive Maintenance': ['Machine Telemetry', 'CMMS', 'Maintenance Work Order System'],
    'Production Flow Improvement': ['MES', 'Machine Telemetry', 'Quality Inspection'],
    'Repair Instructions': ['Maintenance Work Order System', 'PLM', 'QMS'],
    'Routing Quality': ['MES', 'PLM', 'QMS'],
    'Schedule Adherence': ['MES', 'ERP', 'PLM', 'Quality Inspection'],
    'Service Continuity': ['AOG Support Desk', 'Maintenance Work Order System', 'Inventory/Spares System'],
    'Supplier Commitment': ['ERP', 'Supplier Portal', 'Inventory/Spares System'],
    'Technical Disposition Speed': ['AOG Support Desk', 'PLM', 'Maintenance Work Order System'],
    'Quality Escape / Nonconformance': ['QMS', 'Quality Inspection', 'MRB System', 'MES'],
    'Tooling & Asset Readiness': ['MES', 'CMMS', 'Machine Telemetry'],
    'Work Instruction Quality': ['PLM', 'MES', 'QMS'],
    'Yield & Rework': ['Quality Inspection', 'QMS', 'MES'],
  };
  return unique([...(extraSources[rule] ?? []), ...indicatorSources]);
}

function evidenceTypesForRule(rule: string, fallback: string[]) {
  const preferred: Record<string, string[]> = {
    'AOG Response / AOG Engineering': ['Measured', 'Observed Outcome Signal', 'Realization Review'],
    'Avoided Operational Waste': ['Measured', 'Estimated', 'Qualitative Proof'],
    'Bottleneck Reduction': ['Measured', 'Risk Signal', 'Observed Outcome Signal'],
    'Build Completion Readiness': ['Measured', 'Risk Signal', 'Qualitative Proof'],
    'Engineering Response': ['Measured', 'Observed Outcome Signal', 'Qualitative Proof'],
    'Inventory Cost': ['Measured', 'Estimated', 'Realization Review'],
    'Labor Productivity': ['Measured', 'Estimated', 'Qualitative Proof'],
    'Material Readiness': ['Measured', 'Risk Signal', 'Observed Outcome Signal'],
    'Parts Substitution': ['Measured', 'Observed Outcome Signal', 'Qualitative Proof'],
    'Production Flow Improvement': ['Measured', 'Directional Signal', 'Qualitative Proof'],
    'Repair Instructions': ['Measured', 'Observed Outcome Signal', 'Qualitative Proof'],
    'Routing Quality': ['Measured', 'Observed Outcome Signal', 'Qualitative Proof'],
    'Schedule Adherence': ['Measured', 'Risk Signal', 'Directional Signal'],
    'Service Continuity': ['Measured', 'Observed Outcome Signal', 'Realization Review'],
    'Technical Disposition Speed': ['Measured', 'Observed Outcome Signal', 'Qualitative Proof'],
    'Tooling & Asset Readiness': ['Measured', 'Control Signal', 'Risk Signal'],
    'Work Instruction Quality': ['Measured', 'Control Signal', 'Qualitative Proof'],
    'Yield & Rework': ['Measured', 'Observed Outcome Signal', 'Realization Review'],
  };
  return preferred[rule] ?? unique(fallback);
}

function normalizeIndicatorName(name: string) {
  if (name === 'Stockout Days') return 'Service Parts Stockout Days';
  if (name === 'Technical Disposition Speed') return 'Technical Disposition Cycle Time';
  return name;
}

function ruleHealthForRule(input: {
  rule: string;
  confidence: 'high' | 'medium' | 'low';
  likelyOutcomeNames: string[];
  likelyLeadingIndicatorNames: string[];
  defaultEvidenceTypes: string[];
  suggestedSourceSystems: string[];
}): OutcomeMappingTemplateRule['ruleHealth'] {
  const overrides: Record<string, OutcomeMappingTemplateRule['ruleHealth']> = {
    'AOG Response / AOG Engineering': 'strong',
    'Avoided Operational Waste': 'broad',
    'Bottleneck Reduction': 'evidenceSensitive',
    'Build Completion Readiness': 'strong',
    'Engineering Response': 'evidenceSensitive',
    'Inventory Cost': 'strong',
    'Labor Productivity': 'evidenceSensitive',
    'Material Readiness': 'strong',
    'Parts Substitution': 'evidenceSensitive',
    'Production Flow Improvement': 'broad',
    'Repair Instructions': 'evidenceSensitive',
    'Routing Quality': 'evidenceSensitive',
    'Schedule Adherence': 'broad',
    'Service Continuity': 'evidenceSensitive',
    'Technical Disposition Speed': 'evidenceSensitive',
    'Tooling & Asset Readiness': 'evidenceSensitive',
    'Work Instruction Quality': 'evidenceSensitive',
    'Yield & Rework': 'evidenceSensitive',
  };
  if (
    !input.likelyOutcomeNames.length ||
    !input.likelyLeadingIndicatorNames.length ||
    !input.defaultEvidenceTypes.length ||
    !input.suggestedSourceSystems.length
  ) {
    return 'needsDefaults';
  }
  if (overrides[input.rule]) return overrides[input.rule];
  if (input.confidence === 'low') return 'needsReview';
  if (
    input.defaultEvidenceTypes.some((type) => type === 'Measured' || type === 'Observed') &&
    (input.rule.includes('AOG') ||
      input.rule.includes('Inventory') ||
      input.rule.includes('Predictive') ||
      input.rule.includes('Engineering'))
  ) {
    return 'evidenceSensitive';
  }
  if (input.confidence === 'high' && input.likelyOutcomeNames.length <= 4) return 'strong';
  return 'broad';
}

function reviewCadenceForRule(rule: string): ReviewCadence {
  if (rule.includes('Inventory') || rule.includes('Capital')) return 'quarterly';
  if (
    rule.includes('AOG') ||
    rule.includes('Material') ||
    rule.includes('Completion') ||
    rule.includes('Service') ||
    rule.includes('Engineering') ||
    rule.includes('Quality') ||
    rule.includes('Yield') ||
    rule.includes('Routing') ||
    rule.includes('Instruction') ||
    rule.includes('Predictive') ||
    rule.includes('Tooling') ||
    rule.includes('Asset')
  ) return 'monthly';
  return 'program_gate';
}

function confidenceForRule(rule: string): 'high' | 'medium' {
  const highConfidence = new Set([
    'AOG Response / AOG Engineering',
    'Build Completion Readiness',
    'Inventory Cost',
    'Material Readiness',
  ]);
  return highConfidence.has(rule) ? 'high' : 'medium';
}

function operatingDomainOrder(domain: string) {
  const order = [
    'Production Completion',
    'Supply Chain / Material Readiness',
    'Manufacturing Engineering',
    'Quality',
    'Product Support / MRO',
    'Finance / Working Capital',
    'Operations Technology',
    'Labor / Facilities',
  ];
  const index = order.indexOf(domain);
  return index === -1 ? order.length : index;
}

function cadenceText(value: string) {
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function severityRank(severity: OutcomeMappingGap['severity']) {
  return severity === 'high' ? 0 : severity === 'medium' ? 1 : 2;
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
