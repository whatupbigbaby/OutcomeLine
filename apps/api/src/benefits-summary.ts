import type {
  BenefitAreaSummary,
  BenefitAssurance,
  BenefitBusinessSegment,
  BenefitClaimReadinessLane,
  BenefitConfidence,
  BenefitEvidenceHighlight,
  BenefitHeadlineImpact,
  BenefitInvestmentType,
  BenefitStory,
  BenefitSummary,
  ExecutiveBenefitRealizationStage,
  ExecutiveBenefitType,
  FinanceValidationStatus,
  IncrementalValueItem,
  Initiative,
  LeadershipDecisionRecommendation,
  OperationsReviewStatus,
  OutcomeMappingContributionClaim,
  OutcomeMappingEvidenceLedgerEntry,
  OutcomeMappingOutcomeCard,
  Program,
  ValueTemplate,
} from '@value-trak/types';
import { buildOutcomeMapping } from './outcome-mapping';

type BenefitSummaryInput = {
  programs: Program[];
  initiatives: Initiative[];
  valueItems: IncrementalValueItem[];
  templates: ValueTemplate[];
  now?: string;
};

type BenefitStoryDefinition = {
  id: string;
  title: string;
  executiveSummary: string;
  benefitStatement: string;
  investmentAreaName: string;
  investmentType: BenefitInvestmentType;
  businessSegment: BenefitBusinessSegment;
  businessArea: string;
  benefitCategory: string;
  benefitType: ExecutiveBenefitType;
  whereItShowedUp: string;
  sourceOutcomeNames: string[];
  programNameIncludes: string[];
  evidenceKeywords: string[];
  preferredHeadlineKeywords: string[];
  financeValidationStatus?: FinanceValidationStatus;
  impactedSiteOrLine?: string;
  impactedProgramOrAircraftFamily?: string;
  impactedFleetOrCustomerSegment?: string;
  operationalChange: string;
};

type ScopedContributionClaim = {
  outcome: OutcomeMappingOutcomeCard;
  claim: OutcomeMappingContributionClaim;
};

type BenefitRiskProfile = {
  hasValidationWarning: boolean;
  hasStaleEvidence: boolean;
  hasForecastOnly: boolean;
  hasWeakAttribution: boolean;
  missingOwner: boolean;
  missingReviewDate: boolean;
  hasManualEstimateHeadline: boolean;
  hasEvidenceReuseRisk: boolean;
  hasWeakEvidence: boolean;
  hasNoEvidence: boolean;
};

const STORY_DEFINITIONS: BenefitStoryDefinition[] = [
  {
    id: 'benefit-material-shortage-risk-reduced',
    title: 'Material Shortage Risk Reduced',
    executiveSummary:
      'Material readiness work is reducing schedule disruption risk by exposing shortages earlier and tying part availability to aircraft-level execution.',
    benefitStatement:
      'Earlier shortage visibility and start-of-work material readiness give production control more time to protect committed milestones.',
    investmentAreaName: 'Material Readiness and Supply Constraints',
    investmentType: 'Data / Visibility',
    businessSegment: 'Supply Chain',
    businessArea: 'Material & Supplier Readiness',
    benefitCategory: 'Material Shortage Risk Reduced',
    benefitType: 'Risk Reduction',
    whereItShowedUp:
      'Final assembly material constraint management, supplier commitments, and work-release readiness.',
    sourceOutcomeNames: [
      'Schedule Adherence',
      'Aircraft Delivery Performance',
      'Production Stability',
      'Supplier Commitment Performance',
    ],
    programNameIncludes: ['Material Readiness'],
    evidenceKeywords: [
      'shortage',
      'material',
      'asn',
      'po',
      'supplier',
      'inventory accuracy',
      'availability at start',
    ],
    preferredHeadlineKeywords: ['shortage warning', 'material availability', 'asn accuracy'],
    operationalChange:
      'Shortage warnings now surface earlier in the planning cycle, giving planners time to resolve supplier and PO constraints before release risk escalates.',
  },
  {
    id: 'benefit-completion-readiness-improved',
    title: 'Completion Readiness Improved',
    executiveSummary:
      'Completion readiness work is improving delivery confidence by making late-stage blockers, inspection packages, and closeout records visible before release risk escalates.',
    benefitStatement:
      'Completion teams can see and reduce release blockers earlier, improving confidence that aircraft are ready to move from finished to released.',
    investmentAreaName: 'Production Completion Readiness',
    investmentType: 'Technology + Process',
    businessSegment: 'Manufacturing',
    businessArea: 'Delivery & Rate Readiness',
    benefitCategory: 'Completion Readiness Improved',
    benefitType: 'Operational',
    whereItShowedUp:
      'Final assembly closeout, late-stage blocker control, inspection readiness, and aircraft release handoff.',
    sourceOutcomeNames: [
      'Schedule Adherence',
      'Aircraft Delivery Performance',
      'Completion Readiness',
      'Production Stability',
    ],
    programNameIncludes: ['Production Completion'],
    evidenceKeywords: [
      'blocker',
      'blocked wip',
      'inspection',
      'closeout',
      'finished-to-released',
      'release',
      'completion',
    ],
    preferredHeadlineKeywords: ['blockers closed', 'blocked wip', 'closeout', 'inspection'],
    operationalChange:
      'Completion blockers are closing faster and blocker aging is visible by aircraft line, but release readiness still depends on current inspection and closeout proof.',
  },
  {
    id: 'benefit-engineering-response-improved',
    title: 'Engineering Response Improved',
    executiveSummary:
      'Manufacturing engineering response work is shortening the loop between engineering decisions and shop-floor execution.',
    benefitStatement:
      'Faster engineering response and clearer production guidance reduce avoidable delay, routing ambiguity, and aging constraints.',
    investmentAreaName: 'Manufacturing Engineering Response',
    investmentType: 'Technology + Process',
    businessSegment: 'Engineering',
    businessArea: 'Manufacturing Engineering Responsiveness',
    benefitCategory: 'Engineering Response Improved',
    benefitType: 'Operational',
    whereItShowedUp:
      'Shop-floor engineering queues, released-change readiness, routing clarification, and work instruction updates.',
    sourceOutcomeNames: [
      'Schedule Adherence',
      'First-Pass Yield',
      'Rework and Scrap Reduction',
      'Engineering Change Cycle Time',
    ],
    programNameIncludes: ['Manufacturing Engineering'],
    evidenceKeywords: [
      'engineering',
      'plm',
      'mes',
      'routing',
      'work instruction',
      'sla',
      'disposition',
      'clarification',
    ],
    preferredHeadlineKeywords: ['response aging', 'released change', 'engineering response', 'disposition'],
    operationalChange:
      'Engineering response queues are moving faster, reducing waiting time for routing clarification, work instruction updates, and shop-floor release decisions.',
  },
  {
    id: 'benefit-quality-execution-improved',
    title: 'Quality Execution Improved',
    executiveSummary:
      'Quality and routing signals show early evidence that execution ambiguity and repeat process errors are being reduced.',
    benefitStatement:
      'Better routing clarity, work instruction quality, and rework visibility create the proof needed before claiming yield improvement.',
    investmentAreaName: 'Manufacturing Engineering Response',
    investmentType: 'Technology + Process',
    businessSegment: 'Quality',
    businessArea: 'Quality, Rework & Compliance',
    benefitCategory: 'Quality Execution Improved',
    benefitType: 'Compliance / Quality',
    whereItShowedUp:
      'Routing clarification loops, work instruction aging, repeat process errors, and quality execution reviews.',
    sourceOutcomeNames: ['First-Pass Yield', 'Rework and Scrap Reduction', 'Cost of Poor Quality'],
    programNameIncludes: ['Manufacturing Engineering', 'Quality'],
    evidenceKeywords: [
      'fpy',
      'first-pass',
      'rework',
      'scrap',
      'clarification',
      'defect',
      'ncr',
      'revision aging',
      'repeat',
    ],
    preferredHeadlineKeywords: ['clarification', 'revision', 'rework', 'repeat'],
    operationalChange:
      'Routing and work-instruction ambiguity is being reduced, but FPY, NCR aging, repeat-defect, escape-risk, and compliance evidence still have to validate the quality claim.',
  },
  {
    id: 'benefit-working-capital-control-improved',
    title: 'Working Capital Control Improved',
    executiveSummary:
      'MRB and BFE visibility work is improving control of trapped inventory, but financial value remains forecast until Finance validates the release.',
    benefitStatement:
      'Aged MRB, BFE status, and disposition cycle evidence support a working-capital hypothesis without presenting dollars as realized.',
    investmentAreaName: 'MRB, BFE, and Working Capital Readiness',
    investmentType: 'Data / Visibility',
    businessSegment: 'Finance',
    businessArea: 'Working Capital & Inventory Control',
    benefitCategory: 'Working Capital Control Improved',
    benefitType: 'Financial',
    whereItShowedUp:
      'MRB disposition queues, BFE visibility, aged inventory reviews, and finance operating reviews.',
    sourceOutcomeNames: [
      'Working Capital Released',
      'Inventory Carrying Cost Reduction',
      'MRB Inventory Reduction',
      'BFE Visibility and Control',
    ],
    programNameIncludes: ['Working Capital', 'MRB', 'BFE'],
    evidenceKeywords: [
      'mrb',
      'bfe',
      'working capital',
      'aged inventory',
      'inventory',
      'buffer',
      'disposition',
      'finance',
    ],
    preferredHeadlineKeywords: ['working capital', 'mrb disposition', 'aged mrb'],
    financeValidationStatus: 'Forecast',
    operationalChange:
      'MRB disposition, BFE visibility, and aged-inventory reviews give operations better control of trapped material before Finance validates any capital release.',
  },
  {
    id: 'benefit-aog-response-improved',
    title: 'AOG Response Improved',
    executiveSummary:
      'AOG response work is improving aircraft availability risk by reducing response friction across engineering disposition, repair readiness, and urgent service queues.',
    benefitStatement:
      'Measured AOG response evidence shows support teams are responding faster to aircraft-on-ground issues.',
    investmentAreaName: 'MRO and AOG Service Readiness',
    investmentType: 'Technology + Process',
    businessSegment: 'Product Support',
    businessArea: 'Product Support / MRO Responsiveness',
    benefitCategory: 'AOG Response Improved',
    benefitType: 'Customer / Fleet',
    whereItShowedUp:
      'AOG engineering response, urgent service queues, technical disposition, repair instruction readiness, and service parts readiness.',
    sourceOutcomeNames: [
      'AOG Downtime',
      'Aircraft Availability',
      'Service Turn Time',
      'First-Time Fix Rate',
      'Service Parts Fill Rate',
    ],
    programNameIncludes: ['Product Support', 'MRO', 'AOG'],
    evidenceKeywords: [
      'aog',
      'aircraft availability',
      'service',
      'repair',
      'first-time fix',
      'technical disposition',
      'sla',
      'stockout',
    ],
    preferredHeadlineKeywords: ['aog', 'response aging', 'median response', 'disposition cycle'],
    impactedFleetOrCustomerSegment: 'Urgent AOG and high-priority service cases',
    operationalChange:
      'AOG response improved through faster repair disposition, clearer service instructions, and better service-parts readiness for urgent field events.',
  },
  {
    id: 'benefit-downtime-avoided-machine-visibility',
    title: 'Downtime Avoided Through Machine Readiness',
    executiveSummary:
      'Machine readiness work is making equipment health observable earlier and reducing downtime response uncertainty.',
    benefitStatement:
      'Critical machine signals create the evidence base for reducing the operational impact of unplanned downtime.',
    investmentAreaName: 'Factory Machine Readiness',
    investmentType: 'Technology',
    businessSegment: 'Manufacturing',
    businessArea: 'Labor, Tooling & Asset Productivity',
    benefitCategory: 'Downtime Avoided',
    benefitType: 'Operational',
    whereItShowedUp:
      'Critical machining cells, equipment health signals, maintenance response, and downtime reviews.',
    sourceOutcomeNames: [
      'OEE',
      'Production Stability',
      'Unplanned Downtime Reduction',
      'Labor Efficiency',
    ],
    programNameIncludes: ['Machine Readiness', 'Factory Machine', 'Critical Machining'],
    evidenceKeywords: [
      'machine',
      'equipment health',
      'downtime',
      'mtbf',
      'mttr',
      'maintenance warning',
      'readiness',
    ],
    preferredHeadlineKeywords: ['downtime', 'machine readiness', 'maintenance warning'],
    impactedSiteOrLine: 'Critical machining cell',
    operationalChange:
      'Critical-machine readiness is making downtime risk visible earlier, but stale operations evidence must be refreshed before claiming sustained OEE or flow improvement.',
  },
];

const BUSINESS_AREA_ORDER = [
  'Delivery & Rate Readiness',
  'Production Flow & Stability',
  'Material & Supplier Readiness',
  'Quality, Rework & Compliance',
  'Manufacturing Engineering Responsiveness',
  'Working Capital & Inventory Control',
  'Product Support / MRO Responsiveness',
  'Labor, Tooling & Asset Productivity',
] as const;

const HEADLINE_STORY_PRIORITY = [
  'benefit-material-shortage-risk-reduced',
  'benefit-completion-readiness-improved',
  'benefit-downtime-avoided-machine-visibility',
  'benefit-aog-response-improved',
  'benefit-working-capital-control-improved',
  'benefit-engineering-response-improved',
];

const BUSINESS_AREA_MEANINGS: Record<string, string> = {
  'Delivery & Rate Readiness':
    'Can we deliver aircraft and major commitments more predictably?',
  'Production Flow & Stability':
    'Is the factory more stable and less disrupted?',
  'Material & Supplier Readiness':
    'Are shortages and supplier constraints visible early enough to act?',
  'Quality, Rework & Compliance':
    'Are we reducing defects, rework, escape risk, and compliance exposure?',
  'Manufacturing Engineering Responsiveness':
    'Is engineering resolving shop-floor constraints faster?',
  'Working Capital & Inventory Control':
    'Are trapped inventory, MRB, BFE, and buffers better controlled?',
  'Product Support / MRO Responsiveness':
    'Are fielded aircraft supported faster and with less disruption?',
  'Labor, Tooling & Asset Productivity':
    'Are people, tools, equipment, and facilities being used more effectively?',
};

export function buildBenefitSummary(input: BenefitSummaryInput): BenefitSummary {
  const audit = buildOutcomeMapping(input);
  const stories = STORY_DEFINITIONS.map((definition) =>
    buildBenefitStory(definition, audit.outcomes, audit.evidenceLedger.entries),
  ).filter(
    (story) =>
      story.evidenceHighlights.length > 0 || story.linkedContributionClaimIds.length > 0,
  );

  const headlineImpacts = [...stories]
    .sort(sortStoriesForHeadlineUse)
    .map((story) => headlineFromStory(story))
    .filter((impact): impact is BenefitHeadlineImpact => Boolean(impact))
    .slice(0, 6);
  const attentionItems = stories.filter((story) =>
    ['Forecast Only', 'Evidence Weak', 'Stale / Needs Review'].includes(story.benefitAssurance) ||
    story.decisionRecommendation === 'Validate' ||
    story.decisionRecommendation === 'Fix' ||
    story.financeValidationStatus === 'Forecast',
  );

  const sortedStories = [...stories].sort(sortStoriesForExecutiveUse);

  return {
    headlineImpacts,
    executiveReadyCount: stories.filter((story) => story.benefitAssurance === 'Executive Ready')
      .length,
    operationallyCredibleCount: stories.filter(
      (story) => story.benefitAssurance === 'Operationally Credible',
    ).length,
    forecastCount: stories.filter(
      (story) => story.benefitAssurance === 'Forecast Only' || story.realizationStage === 'Forecast',
    ).length,
    needsEvidenceCount: stories.filter(
      (story) => story.benefitAssurance === 'Evidence Weak' || story.realizationStage === 'Needs Evidence',
    ).length,
    atRiskCount: stories.filter(
      (story) => story.benefitAssurance === 'Stale / Needs Review' || story.realizationStage === 'At Risk',
    ).length,
    decisionsNeededCount: stories.filter((story) =>
      ['Validate', 'Watch', 'Fix', 'Reassess', 'Stop'].includes(story.decisionRecommendation),
    ).length,
    financeValidationNeededCount: stories.filter(
      (story) => story.financeValidationStatus === 'Forecast',
    ).length,
    benefitAreaSummaries: buildBenefitAreaSummaries(stories),
    topBenefitStories: sortedStories,
    attentionItems,
  };
}

function buildBenefitStory(
  definition: BenefitStoryDefinition,
  outcomes: OutcomeMappingOutcomeCard[],
  ledgerEntries: OutcomeMappingEvidenceLedgerEntry[],
): BenefitStory {
  const sourceOutcomes = outcomes.filter((outcome) =>
    definition.sourceOutcomeNames.includes(outcome.outcomeName),
  );
  const scopedEntries = ledgerEntries.filter((entry) => entryMatchesDefinition(entry, definition));
  const scopedEntryClaimIds = new Set(scopedEntries.map((entry) => entry.claimId));
  const sourceClaims = sourceOutcomes
    .flatMap((outcome) =>
      outcome.contributionClaims.map((claim) => ({ outcome, claim })),
    )
    .filter(
      ({ claim }) => scopedEntryClaimIds.has(claim.id) || claimMatchesDefinition(claim, definition),
    );
  const evidenceHighlights = buildEvidenceHighlights(scopedEntries, definition).slice(0, 4);
  const linkedOutcomeIds = unique([
    ...sourceClaims.map(({ outcome }) => outcome.outcomeId),
    ...scopedEntries.map((entry) => entry.outcomeId).filter(Boolean),
  ]);
  const linkedLeadingIndicatorIds = unique(
    scopedEntries.map((entry) => entry.leadingIndicatorId).filter(isString),
  );
  const linkedContributionClaimIds = unique([
    ...sourceClaims.map(({ claim }) => claim.id),
    ...scopedEntries.map((entry) => entry.claimId),
  ]);
  const primaryProgramIds = unique(scopedEntries.map((entry) => entry.programId).filter(isString));
  const primaryProgramNames = unique(
    [
      ...scopedEntries.map((entry) => entry.programName),
      ...sourceClaims.map(({ claim }) => claim.programName),
    ].filter(isString),
  );
  const linkedInitiativeIds = unique(
    scopedEntries.map((entry) => entry.initiativeId).filter(isString),
  );
  const linkedValueItemIds = unique(
    scopedEntries.map((entry) => entry.valueItemId).filter(isString),
  );
  const reviewWarnings = buildReviewWarnings(definition, sourceClaims, evidenceHighlights);
  const riskProfile = buildRiskProfile(definition, sourceClaims, evidenceHighlights);
  const sourceSystems = unique(
    evidenceHighlights.map((evidence) => evidence.sourceSystem).filter(Boolean),
  );
  const benefitAssurance = deriveBenefitAssurance(
    definition,
    scopedEntries,
    evidenceHighlights,
    sourceClaims,
    riskProfile,
  );
  const confidence = deriveConfidence(benefitAssurance, evidenceHighlights, definition, riskProfile);
  const realizationStage = deriveRealizationStage(benefitAssurance, definition, riskProfile);
  const decisionRecommendation = deriveDecisionRecommendation(
    benefitAssurance,
    definition,
    riskProfile,
  );
  const financeValidationStatus =
    definition.financeValidationStatus ?? ('Not Financial' as FinanceValidationStatus);
  const financialImpact =
    definition.financeValidationStatus === 'Forecast'
      ? buildFinancialImpact(evidenceHighlights)
      : undefined;
  const operationsReviewStatus = deriveOperationsReviewStatus(benefitAssurance);
  const topTimeWindow = evidenceHighlights.find((evidence) => evidence.timeWindow)?.timeWindow;
  const claimReadinessLane = claimReadinessLaneFor(benefitAssurance, riskProfile);
  const decisionOwner =
    financeValidationStatus === 'Forecast'
      ? sourceClaims.find(({ claim }) => claim.reviewOwner)?.claim.reviewOwner ??
        'Finance validation owner needed'
      : sourceClaims.find(({ claim }) => claim.reviewOwner)?.claim.reviewOwner ??
        sourceClaims.find(({ outcome }) => outcome.owner)?.outcome.owner;
  const accountableOwner =
    sourceClaims.find(({ claim }) => claim.reviewOwner)?.claim.reviewOwner ??
    sourceClaims.find(({ outcome }) => outcome.owner)?.outcome.owner;

  return {
    id: definition.id,
    title: definition.title,
    executiveSummary: definition.executiveSummary,
    benefitStatement: definition.benefitStatement,
    investmentAreaId: primaryProgramIds[0],
    investmentAreaName: definition.investmentAreaName,
    investmentType: definition.investmentType,
    primaryProgramIds,
    primaryProgramNames: primaryProgramNames.length
      ? primaryProgramNames
      : [definition.investmentAreaName],
    linkedInitiativeIds,
    linkedValueItemIds,
    businessSegment: definition.businessSegment,
    businessArea: definition.businessArea,
    benefitCategory: definition.benefitCategory,
    benefitType: definition.benefitType,
    impactedSiteOrLine: definition.impactedSiteOrLine,
    impactedProgramOrAircraftFamily: definition.impactedProgramOrAircraftFamily,
    impactedFleetOrCustomerSegment: definition.impactedFleetOrCustomerSegment,
    whereItShowedUp: definition.whereItShowedUp,
    primaryInvestmentName: definition.investmentAreaName,
    supportingContributorNames: supportingContributorNames(primaryProgramNames, definition),
    affectedOperatingArea: definition.whereItShowedUp,
    operationalChange: definition.operationalChange,
    claimReadinessLane,
    claimReadinessSummary: claimReadinessSummaryFor(claimReadinessLane, riskProfile),
    neededBeforeClaim: neededBeforeClaimFor(definition, riskProfile),
    realizationStage,
    confidence,
    benefitAssurance,
    evidenceHighlights,
    operationalImpacts: evidenceHighlights
      .filter((evidence) => evidence.evidenceRole !== 'Financial Signal')
      .slice(0, 3)
      .map((evidence) => ({
        label: evidence.label,
        value: evidence.displayValue,
        displayValue: evidence.displayValue,
        context: definition.whereItShowedUp,
        sourceSystem: evidence.sourceSystem,
        timeWindow: evidence.timeWindow,
      })),
    financialImpact,
    timeWindow: topTimeWindow,
    sourceSystems,
    primarySourceOfTruth: sourceSystems[0],
    accountableOwner,
    decisionOwner,
    decisionRecommendation,
    decisionPosture: decisionPostureFor(definition, decisionRecommendation, benefitAssurance, riskProfile),
    decisionRationale: decisionRationale(
      definition,
      benefitAssurance,
      financeValidationStatus,
      riskProfile,
    ),
    nextAction: nextActionFor(definition, decisionRecommendation, benefitAssurance, riskProfile),
    financeValidationStatus,
    operationsReviewStatus,
    linkedOutcomeIds,
    linkedLeadingIndicatorIds,
    linkedContributionClaimIds,
    lastReviewedAt: topTimeWindow,
    reviewCadence: reviewCadenceFor(definition),
    reviewWarnings,
  };
}

function entryMatchesDefinition(
  entry: OutcomeMappingEvidenceLedgerEntry,
  definition: BenefitStoryDefinition,
) {
  const keywordHaystack = [
    entry.leadingIndicatorName,
    entry.programName,
    entry.initiativeName,
    entry.valueItemTitle,
    entry.signalName,
    entry.signalSummary,
    entry.displayValue,
    entry.sourceSystem,
    entry.sourceLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  const programMatch = definition.programNameIncludes.some((token) =>
    (entry.programName ?? '').toLowerCase().includes(token.toLowerCase()),
  );
  const outcomeMatch = definition.sourceOutcomeNames.includes(entry.outcomeName);
  const keywordMatch = definition.evidenceKeywords.some((keyword) =>
    keywordHaystack.includes(keyword.toLowerCase()),
  );
  return programMatch && (keywordMatch || outcomeMatch);
}

function claimMatchesDefinition(
  claim: OutcomeMappingContributionClaim,
  definition: BenefitStoryDefinition,
) {
  const keywordHaystack = [
    claim.outcomeName,
    claim.programName,
    claim.initiativeName,
    claim.valueItemTitle,
    ...claim.linkedLeadingIndicatorNames,
    claim.recommendedExecutiveInterpretation,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  const programMatch = definition.programNameIncludes.some((token) =>
    [
      claim.programName,
      claim.initiativeName,
      claim.valueItemTitle,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(token.toLowerCase()),
  );
  const outcomeMatch = definition.sourceOutcomeNames.includes(claim.outcomeName);
  const keywordMatch = definition.evidenceKeywords.some((keyword) =>
    keywordHaystack.includes(keyword.toLowerCase()),
  );
  return programMatch && (keywordMatch || outcomeMatch);
}

function buildEvidenceHighlights(
  entries: OutcomeMappingEvidenceLedgerEntry[],
  definition: BenefitStoryDefinition,
): BenefitEvidenceHighlight[] {
  const byEvidenceId = new Map<
    string,
    { entry: OutcomeMappingEvidenceLedgerEntry; claimIds: Set<string> }
  >();
  for (const entry of entries) {
    const evidenceKey = canonicalEvidenceKey(entry);
    const existing = byEvidenceId.get(evidenceKey);
    if (existing) {
      existing.claimIds.add(entry.claimId);
      if (scoreEvidence(entry, definition) > scoreEvidence(existing.entry, definition)) {
        existing.entry = entry;
      }
      continue;
    }
    byEvidenceId.set(evidenceKey, { entry, claimIds: new Set([entry.claimId]) });
  }
  return [...byEvidenceId.values()]
    .map(({ entry, claimIds }) => ({
      id: canonicalEvidenceKey(entry),
      label: entry.signalName,
      displayValue: entry.displayValue ?? entry.signalSummary,
      evidenceType: mapEvidenceType(entry.evidenceType),
      evidenceRole: inferEvidenceRole(entry),
      sourceSystem: entry.sourceSystem ?? entry.sourceLabel ?? 'Source pending',
      sourceCredibility: sourceCredibility(entry),
      confidence: labelConfidence(entry.confidence),
      isStale: entry.freshness === 'stale',
      supportsClaimCount: claimIds.size,
      evidenceUseLabel:
        claimIds.size > 1 ? `Used across ${claimIds.size} linked records` : 'Single scoped evidence signal',
      concentrationRisk: claimIds.size >= 4,
      comparisonContext: entry.signalSummary,
      timeWindow: entry.timeWindow,
    }))
    .sort((a, b) => {
      const rowA = entries.find((entry) => canonicalEvidenceKey(entry) === a.id);
      const rowB = entries.find((entry) => canonicalEvidenceKey(entry) === b.id);
      return scoreEvidence(rowB, definition) - scoreEvidence(rowA, definition);
    });
}

function scoreEvidence(
  entry: OutcomeMappingEvidenceLedgerEntry | undefined,
  definition: BenefitStoryDefinition,
) {
  if (!entry) return 0;
  const text = `${entry.signalName} ${entry.signalSummary} ${entry.displayValue ?? ''}`.toLowerCase();
  const preferredIndex = definition.preferredHeadlineKeywords.findIndex((keyword) =>
    text.includes(keyword.toLowerCase()),
  );
  const preferred = preferredIndex >= 0 ? 70 - preferredIndex * 8 : 0;
  const financePriority =
    definition.financeValidationStatus === 'Forecast' &&
    (text.includes('$') || text.includes('working capital') || text.includes('forecast'))
      ? 55
      : 0;
  const evidenceTypeScore: Record<string, number> = {
    measured: 30,
    observed: 24,
    estimated: 16,
    qualitative: 8,
  };
  const strengthScore: Record<string, number> = {
    strong: 15,
    moderate: 8,
    weak: 2,
  };
  const freshnessScore = entry.freshness === 'current' ? 12 : entry.freshness === 'unknown' ? 4 : -20;
  const confidenceScore: Record<string, number> = {
    high: 8,
    medium: 4,
    low: 0,
  };
  return (
    financePriority +
    preferred +
    (evidenceTypeScore[entry.evidenceType] ?? 0) +
    (strengthScore[entry.evidenceStrength] ?? 0) +
    freshnessScore +
    (confidenceScore[entry.confidence] ?? 0)
  );
}

function buildRiskProfile(
  definition: BenefitStoryDefinition,
  sourceClaims: ScopedContributionClaim[],
  evidenceHighlights: BenefitEvidenceHighlight[],
): BenefitRiskProfile {
  const claimWarnings = sourceClaims.flatMap(({ claim }) => claim.reviewFlags ?? []);
  const briefingWarnings = sourceClaims.map(({ claim }) => claim.briefingReadiness);
  const topEvidence = evidenceHighlights[0];
  const hasValidationWarning = [...claimWarnings, ...briefingWarnings].some((warning) =>
    [
      'Validation Needed',
      'Forecast Needs Review',
      'Evidence Needed',
      'Attribution Unclear',
      'At Risk',
      'Additive Warning',
    ].includes(warning),
  );
  const hasWeakAttribution = sourceClaims.some(({ claim }) =>
    ['unknown', 'correlated_signal'].includes(claim.attributionStrength),
  );
  const hasClaimOwner = sourceClaims.some(
    ({ claim, outcome }) => Boolean(claim.reviewOwner) || Boolean(outcome.owner),
  );
  const hasReviewDate = sourceClaims.some(({ claim }) => Boolean(claim.nextReviewDate));

  return {
    hasValidationWarning,
    hasStaleEvidence:
      evidenceHighlights.some((evidence) => evidence.isStale) ||
      claimWarnings.includes('Stale Evidence'),
    hasForecastOnly: definition.financeValidationStatus === 'Forecast',
    hasWeakAttribution,
    missingOwner: sourceClaims.length > 0 && !hasClaimOwner,
    missingReviewDate: sourceClaims.length > 0 && !hasReviewDate,
    hasManualEstimateHeadline:
      Boolean(topEvidence) &&
      (topEvidence!.sourceCredibility === 'Manual Estimate' ||
        (topEvidence!.evidenceType === 'Estimated' &&
          topEvidence!.sourceCredibility !== 'Finance Reviewed')),
    hasEvidenceReuseRisk: evidenceHighlights.some((evidence) => evidence.concentrationRisk),
    hasWeakEvidence:
      evidenceHighlights.some((evidence) => evidence.confidence === 'Low') ||
      evidenceHighlights.every((evidence) =>
        ['Qualitative', 'Estimated'].includes(evidence.evidenceType),
      ),
    hasNoEvidence: evidenceHighlights.length === 0,
  };
}

function deriveBenefitAssurance(
  definition: BenefitStoryDefinition,
  scopedEntries: OutcomeMappingEvidenceLedgerEntry[],
  evidenceHighlights: BenefitEvidenceHighlight[],
  sourceClaims: ScopedContributionClaim[],
  risk: BenefitRiskProfile,
): BenefitAssurance {
  if (definition.financeValidationStatus === 'Forecast') return 'Forecast Only';
  if (!evidenceHighlights.length) return 'Evidence Weak';
  if (evidenceHighlights.some((evidence) => evidence.isStale)) return 'Stale / Needs Review';
  if (risk.hasWeakAttribution || risk.hasManualEstimateHeadline || risk.hasEvidenceReuseRisk) {
    return risk.hasWeakEvidence ? 'Evidence Weak' : 'Operationally Credible';
  }
  if (risk.hasValidationWarning || risk.missingOwner || risk.missingReviewDate) {
    return risk.hasWeakEvidence ? 'Evidence Weak' : 'Operationally Credible';
  }
  const measured = evidenceHighlights.filter((evidence) => evidence.evidenceType === 'Measured').length;
  const strongSource = evidenceHighlights.some(
    (evidence) =>
      evidence.sourceCredibility === 'System of Record' ||
      evidence.sourceCredibility === 'Governed Operational Review' ||
      evidence.sourceCredibility === 'Operational Review',
  );
  const briefingReady =
    scopedEntries.some((entry) => entry.briefingReadiness === 'Ready for Briefing') ||
    sourceClaims.some(({ claim }) => claim.briefingReadiness === 'Ready for Briefing');
  if (briefingReady && measured >= 2 && strongSource) return 'Executive Ready';
  if (measured > 0 || strongSource) return 'Operationally Credible';
  if (evidenceHighlights.some((evidence) => evidence.evidenceType === 'Observed')) {
    return 'Directional Only';
  }
  return 'Evidence Weak';
}

function deriveConfidence(
  assurance: BenefitAssurance,
  evidenceHighlights: BenefitEvidenceHighlight[],
  definition: BenefitStoryDefinition,
  risk: BenefitRiskProfile,
): BenefitConfidence {
  if (definition.financeValidationStatus === 'Forecast') return 'Needs Validation';
  if (
    risk.hasValidationWarning ||
    risk.hasStaleEvidence ||
    risk.hasWeakAttribution ||
    risk.missingOwner ||
    risk.missingReviewDate ||
    risk.hasManualEstimateHeadline ||
    risk.hasEvidenceReuseRisk ||
    risk.hasWeakEvidence
  ) {
    return 'Needs Validation';
  }
  if (assurance === 'Executive Ready') return 'High';
  if (assurance === 'Operationally Credible') return 'Medium';
  if (assurance === 'Directional Only') return 'Medium';
  if (!evidenceHighlights.length) return 'Low';
  return 'Needs Validation';
}

function deriveRealizationStage(
  assurance: BenefitAssurance,
  definition: BenefitStoryDefinition,
  risk: BenefitRiskProfile,
): ExecutiveBenefitRealizationStage {
  if (definition.financeValidationStatus === 'Forecast') return 'Forecast';
  if (assurance === 'Executive Ready' && !risk.hasValidationWarning) return 'Realized';
  if (assurance === 'Operationally Credible') return 'Strong Directional';
  if (assurance === 'Directional Only') return 'Early Operational Signal';
  if (assurance === 'Evidence Weak') return 'Needs Evidence';
  return 'At Risk';
}

function deriveDecisionRecommendation(
  assurance: BenefitAssurance,
  definition: BenefitStoryDefinition,
  risk: BenefitRiskProfile,
): LeadershipDecisionRecommendation {
  if (definition.financeValidationStatus === 'Forecast') return 'Validate';
  if (assurance === 'Stale / Needs Review') return 'Fix';
  if (assurance === 'Evidence Weak') return 'Fix';
  if (risk.missingOwner || risk.missingReviewDate || risk.hasWeakAttribution) {
    return 'Validate';
  }
  if (risk.hasManualEstimateHeadline || risk.hasEvidenceReuseRisk) return 'Validate';
  if (risk.hasValidationWarning && assurance === 'Operationally Credible') return 'Continue';
  if (risk.hasValidationWarning) return 'Validate';
  if (assurance === 'Executive Ready') {
    return definition.id === 'benefit-aog-response-improved' ? 'Continue' : 'Scale';
  }
  if (assurance === 'Operationally Credible') return 'Continue';
  if (assurance === 'Directional Only') return 'Validate';
  return 'Watch';
}

function deriveOperationsReviewStatus(assurance: BenefitAssurance): OperationsReviewStatus {
  if (assurance === 'Executive Ready') return 'Ready for Briefing';
  if (assurance === 'Operationally Credible') return 'Reviewed';
  if (assurance === 'Directional Only') return 'Reviewed';
  return 'Needs Review';
}

function decisionRationale(
  definition: BenefitStoryDefinition,
  assurance: BenefitAssurance,
  financeValidationStatus: FinanceValidationStatus,
  risk: BenefitRiskProfile,
) {
  if (financeValidationStatus === 'Forecast') {
    return 'The operational control signals are useful, but the dollar value remains a financial hypothesis until Finance validates exposure, baseline, and release timing.';
  }
  if (risk.hasStaleEvidence) {
    return 'The operating story is plausible, but the latest proof is stale and should be refreshed before leaders treat it as a current claim.';
  }
  if (risk.hasValidationWarning || risk.hasWeakAttribution) {
    return 'The proof package is credible enough to keep reviewing, but attribution or validation warnings prevent a claim-ready executive posture.';
  }
  if (risk.missingOwner || risk.missingReviewDate) {
    return 'The story needs a named validation owner and review date before leadership can safely act on the recommendation.';
  }
  if (risk.hasManualEstimateHeadline || risk.hasEvidenceReuseRisk) {
    return 'The headline proof needs independent validation because the evidence is estimated or reused across linked roadmap records.';
  }
  if (assurance === 'Executive Ready') {
    if (definition.id === 'benefit-aog-response-improved') {
      return 'AOG response improved through faster repair disposition, clearer service instructions, and better service-parts visibility.';
    }
    if (definition.id === 'benefit-material-shortage-risk-reduced') {
      return 'Shortage risk visibility improved by surfacing supplier and PO constraints earlier in the planning cycle.';
    }
    return `${definition.title} has current, scoped operating evidence that can be briefed at the stated investment and operating-area scope.`;
  }
  if (assurance === 'Operationally Credible') {
    return 'Operational evidence is credible, but the story should stay framed as continue and validate broader impact before it becomes a claim.';
  }
  if (assurance === 'Stale / Needs Review') {
    return 'The story has useful proof, but evidence freshness needs repair before leadership review.';
  }
  return 'The story needs stronger measured or observed proof before it should be treated as executive-ready.';
}

function nextActionFor(
  definition: BenefitStoryDefinition,
  decision: LeadershipDecisionRecommendation,
  assurance: BenefitAssurance,
  risk: BenefitRiskProfile,
) {
  if (definition.financeValidationStatus === 'Forecast') {
    return 'Confirm finance-reviewed baseline, current exposure, validation owner, and release timing.';
  }
  if (risk.hasStaleEvidence) return 'Refresh the evidence time window and get operating review sign-off.';
  if (risk.missingOwner) return 'Assign a validation owner before this benefit appears in a claim-ready readout.';
  if (risk.missingReviewDate) return 'Set the next evidence review date before making a scale or claim decision.';
  if (risk.hasValidationWarning || risk.hasWeakAttribution) {
    return 'Keep the story in validation and resolve attribution or review warnings before claim.';
  }
  if (decision === 'Scale') {
    return 'Use the current evidence package to identify the next aircraft line, queue, or site for scale.';
  }
  if (decision === 'Continue') return 'Continue the operating review cadence and add broader impact context.';
  if (assurance === 'Stale / Needs Review') return 'Refresh the evidence time window and source confirmation.';
  return 'Add measured or observed evidence before the next executive review.';
}

function decisionPostureFor(
  definition: BenefitStoryDefinition,
  decision: LeadershipDecisionRecommendation,
  assurance: BenefitAssurance,
  risk: BenefitRiskProfile,
) {
  if (definition.financeValidationStatus === 'Forecast') {
    return 'Do not claim until Finance validates';
  }
  if (risk.missingOwner) return 'Do not claim until validation owner signs off';
  if (risk.missingReviewDate) return 'Do not claim until review date is set';
  if (risk.hasStaleEvidence) return 'Continue with evidence refresh';
  if (risk.hasValidationWarning || risk.hasWeakAttribution) {
    return 'Credible, needs validation';
  }
  if (risk.hasManualEstimateHeadline || risk.hasEvidenceReuseRisk) {
    return 'Validate independent proof before claim';
  }
  if (assurance === 'Executive Ready' && decision === 'Scale') return 'Ready to brief and scale';
  if (assurance === 'Executive Ready') return 'Ready to brief';
  if (assurance === 'Operationally Credible') return 'Continue with validation';
  if (assurance === 'Directional Only') return 'Validate before claim';
  return 'Do not claim until proof improves';
}

function claimReadinessLaneFor(
  assurance: BenefitAssurance,
  risk: BenefitRiskProfile,
): BenefitClaimReadinessLane {
  if (assurance === 'Executive Ready' && !hasClaimBlockingRisk(risk)) return 'Ready to brief';
  if (assurance === 'Operationally Credible' || assurance === 'Directional Only') {
    return 'Credible, still validating';
  }
  return 'Do not claim yet / needs proof';
}

function claimReadinessSummaryFor(
  lane: BenefitClaimReadinessLane,
  risk: BenefitRiskProfile,
) {
  if (lane === 'Ready to brief') {
    return 'Current, scoped, evidence-backed story with no unresolved validation warnings.';
  }
  if (risk.hasForecastOnly) return 'Operational control proof exists, but financial value is forecast.';
  if (risk.hasStaleEvidence) return 'Credible mechanism, but proof freshness blocks a claim.';
  if (risk.hasValidationWarning || risk.hasWeakAttribution) {
    return 'Credible signal, but validation or attribution warnings remain unresolved.';
  }
  if (risk.hasManualEstimateHeadline || risk.hasEvidenceReuseRisk) {
    return 'Useful signal, but headline evidence needs independent confirmation.';
  }
  return lane === 'Credible, still validating'
    ? 'Operationally credible, but not yet safe to claim as realized.'
    : 'Proof package is not strong enough for executive claim language.';
}

function neededBeforeClaimFor(
  definition: BenefitStoryDefinition,
  risk: BenefitRiskProfile,
) {
  if (!hasClaimBlockingRisk(risk) && !risk.hasNoEvidence) return undefined;
  if (definition.financeValidationStatus === 'Forecast') {
    return 'Needed before claim: Finance validation owner, current exposure baseline, and finance-reviewed release timing.';
  }
  if (definition.id === 'benefit-quality-execution-improved') {
    return 'Proof missing: FPY trend, NCR aging, repeat defect trend, escape risk, inspection readiness, and compliance review.';
  }
  if (definition.id === 'benefit-completion-readiness-improved') {
    return 'Needed before claim: current blocker aging, inspection readiness, release readiness, and operating review sign-off.';
  }
  if (definition.id === 'benefit-downtime-avoided-machine-visibility') {
    return 'Needed before claim: refreshed downtime evidence, connected-asset scope, and operations review sign-off.';
  }
  if (definition.id === 'benefit-engineering-response-improved') {
    return 'Needed before claim: current response-aging trend, routing-clarification aging, and manufacturing engineering review sign-off.';
  }
  if (definition.id === 'benefit-aog-response-improved') {
    return 'Needed before claim: validated service-turn or downtime movement and product-support review sign-off.';
  }
  if (definition.id === 'benefit-material-shortage-risk-reduced') {
    return 'Needed before claim: current shortage-warning trend, material-at-start evidence, and supply readiness owner sign-off.';
  }
  return 'Needed before claim: current measured proof, validation owner, review date, and operating review sign-off.';
}

function hasClaimBlockingRisk(risk: BenefitRiskProfile) {
  return (
    risk.hasValidationWarning ||
    risk.hasStaleEvidence ||
    risk.hasForecastOnly ||
    risk.hasWeakAttribution ||
    risk.missingOwner ||
    risk.missingReviewDate ||
    risk.hasManualEstimateHeadline ||
    risk.hasEvidenceReuseRisk ||
    risk.hasWeakEvidence ||
    risk.hasNoEvidence
  );
}

function supportingContributorNames(
  programNames: string[],
  definition: BenefitStoryDefinition,
) {
  return programNames
    .filter((name) => name !== definition.investmentAreaName)
    .filter((name) => !definition.programNameIncludes.some((token) => name === token))
    .slice(0, 4);
}

function reviewCadenceFor(definition: BenefitStoryDefinition) {
  if (definition.financeValidationStatus === 'Forecast') return 'Quarterly finance review';
  if (definition.businessArea.includes('Product Support')) return 'Monthly service review';
  if (definition.businessArea.includes('Working Capital')) return 'Quarterly finance review';
  return 'Monthly operational review';
}

function buildReviewWarnings(
  definition: BenefitStoryDefinition,
  sourceClaims: ScopedContributionClaim[],
  evidenceHighlights: BenefitEvidenceHighlight[],
) {
  const warnings = new Set<string>();
  if (!evidenceHighlights.length) warnings.add('Evidence package needed');
  if (evidenceHighlights.some((evidence) => evidence.isStale)) {
    warnings.add('Refresh stale evidence before leadership review');
  }
  if (definition.financeValidationStatus === 'Forecast') {
    warnings.add('Financial value is forecast until Finance validates it');
  }
  if (!sourceClaims.some(({ claim, outcome }) => claim.reviewOwner || outcome.owner)) {
    warnings.add('Validation owner needed before claim');
  }
  if (!sourceClaims.some(({ claim }) => claim.nextReviewDate)) {
    warnings.add('Review date needed before claim');
  }
  if (evidenceHighlights.some((evidence) => evidence.concentrationRisk)) {
    warnings.add('Evidence reused across linked roadmap records');
  }
  for (const { claim } of sourceClaims) {
    if (claim.briefingReadiness !== 'Ready for Briefing') {
      warnings.add(claim.briefingReadiness);
    }
    for (const warning of claim.reviewFlags ?? []) {
      warnings.add(warning);
    }
  }
  return [...warnings];
}

function buildFinancialImpact(
  evidenceHighlights: BenefitEvidenceHighlight[],
) {
  const financialEvidence = evidenceHighlights.find(
    (evidence) =>
      evidence.evidenceRole === 'Financial Signal' ||
      evidence.displayValue.includes('$') ||
      evidence.label.toLowerCase().includes('capital'),
  );
  if (!financialEvidence) return undefined;
  return {
    displayValue: financialEvidence.displayValue,
    stage: 'Forecast' as const,
    financeValidated: false,
    validationStatus: 'Forecast' as FinanceValidationStatus,
    isForecast: true,
    caveat: 'Forecast only. Do not present as realized until Finance validates the benefit.',
  };
}

function headlineFromStory(story: BenefitStory): BenefitHeadlineImpact | undefined {
  const evidence =
    story.evidenceHighlights.find((candidate) =>
      story.financialImpact ? candidate.displayValue === story.financialImpact.displayValue : false,
    ) ?? story.evidenceHighlights[0];
  if (!evidence?.displayValue) return undefined;
  return {
    id: `${story.id}-headline`,
    label: evidence.label,
    displayValue: evidence.displayValue,
    businessArea: story.businessArea,
    confidence: story.confidence,
    benefitAssurance: story.benefitAssurance,
    realizationStage: story.realizationStage,
    sourceSystem: evidence.sourceSystem,
    timeWindow: evidence.timeWindow,
    linkedBenefitStoryId: story.id,
    linkedBenefitStoryTitle: story.title,
    supportingStoryId: story.id,
    supportingStoryTitle: story.title,
    isForecast: story.financeValidationStatus === 'Forecast' || story.financialImpact?.isForecast,
  };
}

function buildBenefitAreaSummaries(stories: BenefitStory[]): BenefitAreaSummary[] {
  const byArea = groupBy(stories, (story) => story.businessArea);
  const areaNames = unique([
    ...BUSINESS_AREA_ORDER,
    ...[...byArea.keys()].filter(
      (area) => !BUSINESS_AREA_ORDER.includes(area as (typeof BUSINESS_AREA_ORDER)[number]),
    ),
  ]);
  return areaNames.map((areaName) => {
    const areaStories = byArea.get(areaName) ?? [];
    const strongest = areaStories
      .flatMap((story) => story.evidenceHighlights.map((evidence) => ({ story, evidence })))
      .sort((a, b) => evidenceDisplayPriority(b.evidence) - evidenceDisplayPriority(a.evidence))[0];
    const decisionCounts = countBy(areaStories, (story) => story.decisionRecommendation);
    const assuranceCounts = countBy(areaStories, (story) => story.benefitAssurance);
    return {
      businessArea: areaName,
      areaName,
      executiveMeaning: BUSINESS_AREA_MEANINGS[areaName] ?? 'Benefit stories for this aerospace operating area.',
      storyCount: areaStories.length,
      strongestEvidenceLabel: strongest?.evidence.label,
      strongestEvidenceValue: strongest?.evidence.displayValue,
      assuranceSummary: formatCounts(assuranceCounts) || 'No active benefit stories',
      decisionSummary: formatCounts(decisionCounts) || 'No leadership action queued',
      storyIds: areaStories.map((story) => story.id),
    };
  });
}

function evidenceDisplayPriority(evidence: BenefitEvidenceHighlight) {
  const typeScore: Record<BenefitEvidenceHighlight['evidenceType'], number> = {
    Measured: 4,
    Observed: 3,
    Estimated: 2,
    Qualitative: 1,
  };
  return typeScore[evidence.evidenceType] + (evidence.isStale ? -2 : 0);
}

function sortStoriesForExecutiveUse(a: BenefitStory, b: BenefitStory) {
  const assuranceRank: Record<BenefitAssurance, number> = {
    'Executive Ready': 6,
    'Operationally Credible': 5,
    'Directional Only': 4,
    'Forecast Only': 3,
    'Stale / Needs Review': 2,
    'Evidence Weak': 1,
  };
  return (
    assuranceRank[b.benefitAssurance] - assuranceRank[a.benefitAssurance] ||
    b.evidenceHighlights.length - a.evidenceHighlights.length ||
    a.title.localeCompare(b.title)
  );
}

function sortStoriesForHeadlineUse(a: BenefitStory, b: BenefitStory) {
  const rank = (story: BenefitStory) => {
    const index = HEADLINE_STORY_PRIORITY.indexOf(story.id);
    return index >= 0 ? index : HEADLINE_STORY_PRIORITY.length;
  };
  return rank(a) - rank(b) || sortStoriesForExecutiveUse(a, b);
}

function mapEvidenceType(evidenceType: string): BenefitEvidenceHighlight['evidenceType'] {
  if (evidenceType === 'measured') return 'Measured';
  if (evidenceType === 'estimated') return 'Estimated';
  if (evidenceType === 'qualitative_proof') return 'Qualitative';
  return 'Observed';
}

function inferEvidenceRole(entry: OutcomeMappingEvidenceLedgerEntry): BenefitEvidenceHighlight['evidenceRole'] {
  const evidenceText = `${entry.leadingIndicatorName ?? ''} ${entry.signalName} ${entry.signalSummary} ${entry.displayValue ?? ''}`.toLowerCase();
  const text = `${entry.outcomeName} ${evidenceText}`.toLowerCase();
  if (
    evidenceText.includes('$') ||
    evidenceText.includes('forecast') ||
    evidenceText.includes('finance') ||
    evidenceText.includes('capital release')
  ) {
    return 'Financial Signal';
  }
  if (text.includes('readiness') || text.includes('connected') || text.includes('availability')) {
    return 'Operational Proof';
  }
  if (text.includes('risk') || text.includes('shortage') || text.includes('blocked')) {
    return 'Risk Signal';
  }
  if (text.includes('sla') || text.includes('cycle') || text.includes('queue') || text.includes('control')) {
    return 'Control Signal';
  }
  return 'Operational Proof';
}

function sourceCredibility(entry: OutcomeMappingEvidenceLedgerEntry): BenefitEvidenceHighlight['sourceCredibility'] {
  const source = `${entry.sourceSystem ?? ''} ${entry.sourceLabel ?? ''}`.toLowerCase();
  if (source.includes('finance')) return 'Finance Reviewed';
  if (entry.evidenceType === 'estimated') return 'Manual Estimate';
  if (entry.evidenceStrength === 'weak') return 'Directional Signal';
  if (entry.evidenceType === 'qualitative_proof') return 'Qualitative Input';
  if (source.includes('manual')) return 'Manually Maintained Tracker';
  if (source.includes('review') || source.includes('huddle') || source.includes('package')) {
    return 'Governed Operational Review';
  }
  return 'System of Record';
}

function canonicalEvidenceKey(entry: OutcomeMappingEvidenceLedgerEntry) {
  if (entry.evidenceId.startsWith('evidence-value-')) return entry.evidenceId;
  return entry.evidenceId.replace(/-value-.+$/, '');
}

function labelConfidence(confidence: string) {
  if (confidence === 'high') return 'High';
  if (confidence === 'low') return 'Low';
  return 'Medium';
}

function formatCounts(counts: Map<string, number>) {
  return [...counts.entries()].map(([label, count]) => `${count} ${label}`).join(' / ');
}

function unique<T>(items: T[]) {
  return [...new Set(items)];
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function groupBy<T, K>(items: T[], keyFor: (item: T) => K) {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    map.set(key, [...(map.get(key) ?? []), item]);
  }
  return map;
}

function countBy<T>(items: T[], keyFor: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = keyFor(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
