import type {
  BeneficiaryType,
  BenefitRealizationStatus,
  BriefingReadiness,
  ConfidenceLevel,
  EvidenceSignal,
  GenerateValueSuggestionsRequest,
  IncrementalValueItem,
  Initiative,
  Kpi,
  OutcomeContributionSuggestionInput,
  Program,
  QuantificationType,
  ValueCategory,
  ValueItemContributionClaim,
  ValueSubType,
  ValueTemplate,
} from '@value-trak/types';
import { contributionClaimReviewBadges, getBriefingReadiness } from '@value-trak/types';

export type ValueEntryDrawerMode = 'create' | 'edit' | 'quick-add' | 'contextual-add';

export type ValueEntryDraft = {
  id: string;
  initiativeId: string;
  sourceTemplateId: string;
  valueCategoryId: string;
  valueSubTypeId: string;
  title: string;
  outcomeStatement: string;
  technicalInputSummary: string;
  impactScore: number;
  quantificationType: QuantificationType;
  confidenceLevel: ConfidenceLevel;
  beneficiaryType: BeneficiaryType;
  startDate: string;
  endDate: string | null;
  isPointInTime: boolean;
  evidenceSummary: string;
  notes: string;
  kpiIds: string[];
  contributionClaims: ValueItemContributionClaim[];
};

export type ValueEntryDrawerLookupInputs = {
  programs?: readonly Program[];
  initiatives?: readonly Initiative[];
  categories?: readonly ValueCategory[];
  subTypes?: readonly ValueSubType[];
  templates?: readonly ValueTemplate[];
  kpis?: readonly Kpi[];
};

export type ValueEntryDrawerLookups = {
  programById: ReadonlyMap<string, Program>;
  initiativeById: ReadonlyMap<string, Initiative>;
  categoryById: ReadonlyMap<string, ValueCategory>;
  subTypeById: ReadonlyMap<string, ValueSubType>;
  templateById: ReadonlyMap<string, ValueTemplate>;
  kpiById: ReadonlyMap<string, Kpi>;
};

export type ValueEntryCaptureViewModel = {
  drawerMode: ValueEntryDrawerMode;
  selectedProgram: Program | null;
  selectedInitiative: Initiative | null;
  title: string;
  businessOutcomeStatement: string;
  technicalInputSummary: string;
  category: ValueCategory | null;
  subType: ValueSubType | null;
  selectedTemplate: ValueTemplate | null;
  kpiValueTags: Kpi[];
  timing: {
    startDate: string;
    endDate: string | null;
    isPointInTime: boolean;
  };
  forecastActualValidation: {
    impactScore: number;
    quantificationType: QuantificationType;
    confidenceLevel: ConfidenceLevel;
    realizationStatuses: BenefitRealizationStatus[];
    hasForecastPosture: boolean;
    hasActualEvidence: boolean;
    hasFinanceValidationEvidence: boolean;
  };
  evidenceReadiness: {
    evidenceSummary: string;
    hasEvidenceSummary: boolean;
    contributionClaimCount: number;
    evidenceSignalCount: number;
    sourceSystems: string[];
    readinessStates: BriefingReadiness[];
    reviewBadges: string[];
  };
};

export type ValueEntryDraftQualityTone = 'good' | 'attention' | 'upcoming';

export type ValueEntryDraftQualitySignal = {
  id: string;
  label: string;
  detail: string;
  tone: ValueEntryDraftQualityTone;
};

export type ValueEntrySaveFeedback = {
  action: 'created' | 'updated';
  title: string;
  attachmentLabel: string;
  readinessLabel: string;
  readinessDetail: string;
  tone: ValueEntryDraftQualityTone;
  summary: string;
  qualitySignals: ValueEntryDraftQualitySignal[];
  continuationDetail?: string;
};

export function createBlankValueEntryDraft(): ValueEntryDraft {
  return {
    id: '',
    initiativeId: '',
    sourceTemplateId: '',
    valueCategoryId: '',
    valueSubTypeId: '',
    title: '',
    outcomeStatement: '',
    technicalInputSummary: '',
    impactScore: 5,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    beneficiaryType: 'internal_operations',
    startDate: '2026-06-30',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '',
    notes: '',
    kpiIds: [],
    contributionClaims: [],
  };
}

export function valueEntryDraftFromValueItem(value: IncrementalValueItem): ValueEntryDraft {
  return {
    id: value.id,
    initiativeId: value.initiativeId,
    sourceTemplateId: value.sourceTemplateId ?? '',
    valueCategoryId: value.valueCategoryId,
    valueSubTypeId: value.valueSubTypeId ?? '',
    title: value.title,
    outcomeStatement: value.outcomeStatement,
    technicalInputSummary: value.technicalInputSummary ?? '',
    impactScore: value.impactScore,
    quantificationType: value.quantificationType,
    confidenceLevel: value.confidenceLevel ?? 'medium',
    beneficiaryType: value.beneficiaryType ?? 'internal_operations',
    startDate: value.startDate,
    endDate: value.endDate ?? null,
    isPointInTime: value.isPointInTime,
    evidenceSummary: value.evidenceSummary ?? '',
    notes: value.notes ?? '',
    kpiIds: value.kpiIds ?? [],
    contributionClaims: value.contributionClaims ?? [],
  };
}

export function buildValueEntryDrawerLookups(
  inputs: ValueEntryDrawerLookupInputs,
): ValueEntryDrawerLookups {
  return {
    programById: mapById(inputs.programs),
    initiativeById: mapById(inputs.initiatives),
    categoryById: mapById(inputs.categories),
    subTypeById: mapById(inputs.subTypes),
    templateById: mapById(inputs.templates),
    kpiById: mapById(inputs.kpis),
  };
}

export function resolveValueEntryDrawerMode(input: {
  valueItem?: IncrementalValueItem | null;
  selectedInitiativeId?: string | null;
  selectedDate?: string | null;
  contextLabel?: string | null;
}): ValueEntryDrawerMode {
  if (input.valueItem?.id) {
    return 'edit';
  }
  if (input.selectedInitiativeId && input.contextLabel?.trim()) {
    return 'contextual-add';
  }
  if (input.selectedInitiativeId || input.selectedDate) {
    return 'quick-add';
  }
  return 'create';
}

export function buildValueEntryCaptureViewModel(
  draft: ValueEntryDraft,
  lookups: ValueEntryDrawerLookups,
  drawerMode: ValueEntryDrawerMode,
): ValueEntryCaptureViewModel {
  const selectedInitiative = lookups.initiativeById.get(draft.initiativeId) ?? null;
  const selectedProgram = selectedInitiative
    ? (lookups.programById.get(selectedInitiative.programId) ?? null)
    : null;
  const category = lookups.categoryById.get(draft.valueCategoryId) ?? null;
  const subType = lookups.subTypeById.get(draft.valueSubTypeId) ?? null;
  const selectedTemplate = lookups.templateById.get(draft.sourceTemplateId) ?? null;
  const kpiValueTags = draft.kpiIds
    .map((kpiId) => lookups.kpiById.get(kpiId))
    .filter((kpi): kpi is Kpi => Boolean(kpi));
  const contributionClaims = draft.contributionClaims ?? [];
  const evidenceSignals = contributionClaims.flatMap((claim) => claim.evidenceSignals ?? []);
  const realizationStatuses = uniqueValues(
    contributionClaims.map((claim) => claim.realizationStatus).filter(Boolean),
  );
  const sourceSystems = uniqueValues(
    evidenceSignals.map((signal) => signal.sourceSystem).filter(isPresent),
  );
  const readinessStates = uniqueValues(
    contributionClaims.map((claim) => getBriefingReadiness(claim)),
  );
  const reviewBadges = uniqueValues(
    contributionClaims.flatMap((claim) => contributionClaimReviewBadges(claim)),
  );

  return {
    drawerMode,
    selectedProgram,
    selectedInitiative,
    title: draft.title,
    businessOutcomeStatement: draft.outcomeStatement,
    technicalInputSummary: draft.technicalInputSummary,
    category,
    subType,
    selectedTemplate,
    kpiValueTags,
    timing: {
      startDate: draft.startDate,
      endDate: draft.endDate,
      isPointInTime: draft.isPointInTime,
    },
    forecastActualValidation: {
      impactScore: draft.impactScore,
      quantificationType: draft.quantificationType,
      confidenceLevel: draft.confidenceLevel,
      realizationStatuses,
      hasForecastPosture: hasForecastPosture(draft, realizationStatuses),
      hasActualEvidence: hasActualEvidence(contributionClaims, evidenceSignals),
      hasFinanceValidationEvidence: sourceSystems.includes('Finance Validation'),
    },
    evidenceReadiness: {
      evidenceSummary: draft.evidenceSummary,
      hasEvidenceSummary: Boolean(draft.evidenceSummary.trim()),
      contributionClaimCount: contributionClaims.length,
      evidenceSignalCount: evidenceSignals.length,
      sourceSystems,
      readinessStates,
      reviewBadges,
    },
  };
}

export function buildValueEntrySuggestionRequest(
  draft: ValueEntryDraft,
  viewModel: ValueEntryCaptureViewModel,
  outcomeContext: Partial<OutcomeContributionSuggestionInput> = {},
): GenerateValueSuggestionsRequest {
  const initiative = viewModel.selectedInitiative;
  const program = viewModel.selectedProgram;

  return {
    initiativeTitle: initiative?.title ?? outcomeContext.initiativeTitle,
    initiativeDescription: initiative?.description ?? outcomeContext.initiativeDescription,
    businessAreaId: initiative?.businessAreaId,
    title: draft.title,
    description: draft.outcomeStatement,
    valueItemTitle: draft.title,
    valueItemDescription: draft.outcomeStatement,
    valueCategoryName: viewModel.category?.categoryName ?? outcomeContext.valueCategoryName,
    valueSubTypeName: viewModel.subType?.subtypeName ?? outcomeContext.valueSubTypeName,
    templateName: viewModel.selectedTemplate?.templateName ?? outcomeContext.templateName,
    operatingDomain: outcomeContext.operatingDomain,
    programName: outcomeContext.programName ?? program?.name,
    programObjective: outcomeContext.programObjective ?? program?.objective,
    programBusinessAreaName: outcomeContext.programBusinessAreaName,
    parentOutcomeNames: outcomeContext.parentOutcomeNames,
    targetUsers: initiative?.beneficiarySummary ? [initiative.beneficiarySummary] : [],
    technicalInputSummary: draft.technicalInputSummary,
  };
}

export function buildOutcomeContributionSuggestionInput(
  draft: ValueEntryDraft,
  viewModel: ValueEntryCaptureViewModel,
  outcomeContext: Partial<OutcomeContributionSuggestionInput> = {},
): OutcomeContributionSuggestionInput {
  const initiative = viewModel.selectedInitiative;
  const program = viewModel.selectedProgram;

  return {
    programId: outcomeContext.programId ?? program?.id,
    initiativeId: outcomeContext.initiativeId ?? initiative?.id ?? draft.initiativeId,
    parentInitiativeId:
      outcomeContext.parentInitiativeId ?? initiative?.parentInitiativeId ?? undefined,
    title: draft.title,
    description: draft.outcomeStatement,
    outcomeStatement: draft.outcomeStatement,
    technicalInputSummary: draft.technicalInputSummary,
    valueCategoryId: draft.valueCategoryId || outcomeContext.valueCategoryId || undefined,
    valueCategoryName: viewModel.category?.categoryName ?? outcomeContext.valueCategoryName,
    valueSubTypeId: draft.valueSubTypeId || outcomeContext.valueSubTypeId || undefined,
    valueSubTypeName: viewModel.subType?.subtypeName ?? outcomeContext.valueSubTypeName,
    sourceTemplateId: draft.sourceTemplateId || outcomeContext.sourceTemplateId || undefined,
    templateName: viewModel.selectedTemplate?.templateName ?? outcomeContext.templateName,
    kpiNames: viewModel.kpiValueTags.map((kpi) => kpi.kpiName),
    operatingDomain: outcomeContext.operatingDomain,
    existingProgramOutcomeIds: outcomeContext.existingProgramOutcomeIds,
    existingInitiativeOutcomeIds: outcomeContext.existingInitiativeOutcomeIds,
    programName: outcomeContext.programName ?? program?.name,
    programObjective: outcomeContext.programObjective ?? program?.objective,
    programBusinessAreaName: outcomeContext.programBusinessAreaName,
    initiativeTitle: outcomeContext.initiativeTitle ?? initiative?.title,
    initiativeDescription: outcomeContext.initiativeDescription ?? initiative?.description,
    parentOutcomeNames: outcomeContext.parentOutcomeNames,
  };
}

export function buildValueEntryDraftQualitySignals(
  draft: ValueEntryDraft,
  viewModel: ValueEntryCaptureViewModel,
): ValueEntryDraftQualitySignal[] {
  const signals: ValueEntryDraftQualitySignal[] = [];
  const hasEvidence =
    viewModel.evidenceReadiness.hasEvidenceSummary ||
    viewModel.evidenceReadiness.evidenceSignalCount > 0;
  const hasActualOrReadyPosture =
    viewModel.forecastActualValidation.hasActualEvidence ||
    viewModel.evidenceReadiness.readinessStates.includes('ready') ||
    draft.quantificationType === 'measured_numeric';

  if (!draft.initiativeId || !viewModel.selectedInitiative) {
    signals.push({
      id: 'missing-initiative',
      label: 'Choose where the value showed up',
      detail:
        'Attach this proof point to the initiative that leaders should see in the roadmap story.',
      tone: 'attention',
    });
  }
  if (!draft.outcomeStatement.trim()) {
    signals.push({
      id: 'missing-outcome',
      label: 'Add the business outcome',
      detail: 'A short outcome statement helps leaders understand who benefits and what changed.',
      tone: 'attention',
    });
  }
  if (!draft.startDate) {
    signals.push({
      id: 'missing-timing',
      label: 'Add when the value shows up',
      detail: 'Timing keeps forecast and actual proof in the right place on the value timeline.',
      tone: 'attention',
    });
  }
  if (!draft.kpiIds.length) {
    signals.push({
      id: 'missing-kpi-tags',
      label: 'Add measure tags if you know them',
      detail:
        'Measure tags help connect this proof point to operating signals, but they do not block save.',
      tone: 'upcoming',
    });
  }
  if (hasActualOrReadyPosture && !hasEvidence) {
    signals.push({
      id: 'actual-needs-evidence',
      label: 'Add evidence before briefing as Actual/Observed',
      detail:
        'Actual/Observed or ready-to-brief value needs a source, review note, or proof record before leaders rely on it.',
      tone: 'attention',
    });
  }

  if (!signals.length) {
    signals.push({
      id: 'story-shape-ready',
      label: 'Good capture shape',
      detail:
        'This proof point has context, timing, outcome language, measure tags, and evidence posture.',
      tone: 'good',
    });
  }

  return signals;
}

export function summarizeValueEntryReadiness(
  viewModel: ValueEntryCaptureViewModel,
): Pick<ValueEntrySaveFeedback, 'readinessLabel' | 'readinessDetail' | 'tone'> {
  const readinessStates = viewModel.evidenceReadiness.readinessStates;
  const hasEvidence =
    viewModel.evidenceReadiness.hasEvidenceSummary ||
    viewModel.evidenceReadiness.evidenceSignalCount > 0;
  const actualStatuses = ['partially_realized', 'realized', 'validated'];
  const hasActualStatus = viewModel.forecastActualValidation.realizationStatuses.some((status) =>
    actualStatuses.includes(status),
  );

  if (readinessStates.includes('ready')) {
    return {
      readinessLabel: 'Delivered',
      readinessDetail:
        'The accepted value-story link has evidence and attribution context for leadership review.',
      tone: 'good',
    };
  }
  if (
    !hasEvidence ||
    readinessStates.some((state) => ['needs_evidence', 'not_ready'].includes(state))
  ) {
    return {
      readinessLabel: 'Missing value link',
      readinessDetail:
        'The value story is saved, but add a source, review note, or proof record before briefing it as proof.',
      tone: 'attention',
    };
  }
  if (
    readinessStates.some((state) =>
      ['needs_validation', 'needs_revision', 'at_risk'].includes(state),
    )
  ) {
    return {
      readinessLabel: 'Watch',
      readinessDetail:
        'The value story has support, but the claim posture should be reviewed before executive use.',
      tone: 'attention',
    };
  }
  if (hasActualStatus || viewModel.forecastActualValidation.hasActualEvidence) {
    return {
      readinessLabel: 'Delivered',
      readinessDetail:
        'Observed or reviewed proof is attached. Confirm evidence strength before treating it as brief-ready.',
      tone: 'good',
    };
  }
  if (viewModel.forecastActualValidation.hasForecastPosture) {
    return {
      readinessLabel: 'Upcoming',
      readinessDetail:
        'This is useful expected value. Keep it separate from actual proof until evidence is reviewed.',
      tone: 'upcoming',
    };
  }
  return {
    readinessLabel: 'On track',
    readinessDetail:
      'The proof point is saved with qualitative value language. Evidence can be strengthened later.',
    tone: 'upcoming',
  };
}

export function buildValueEntrySaveFeedback(input: {
  action: 'created' | 'updated';
  draft: ValueEntryDraft;
  viewModel: ValueEntryCaptureViewModel;
}): ValueEntrySaveFeedback {
  const title = input.draft.title.trim() || 'Value proof point';
  const initiative = input.viewModel.selectedInitiative;
  const program = input.viewModel.selectedProgram;
  const attachmentLabel = initiative
    ? `${initiative.shortTitle || initiative.title}${program ? ` in ${program.name}` : ''}`
    : 'the selected initiative';
  const readiness = summarizeValueEntryReadiness(input.viewModel);
  const actionLabel = input.action === 'created' ? 'Created' : 'Updated';

  return {
    ...readiness,
    action: input.action,
    title,
    attachmentLabel,
    qualitySignals: buildValueEntryDraftQualitySignals(input.draft, input.viewModel),
    summary: `${actionLabel} "${title}" for ${attachmentLabel}. ${readiness.readinessLabel}.`,
  };
}

function mapById<T extends { id: string }>(
  items: readonly T[] | undefined,
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items ?? []) {
    map.set(item.id, item);
  }
  return map;
}

function uniqueValues<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

function isPresent<T>(value: T | null | undefined | ''): value is T {
  return Boolean(value);
}

function hasForecastPosture(
  draft: ValueEntryDraft,
  realizationStatuses: readonly BenefitRealizationStatus[],
): boolean {
  return (
    ['directional', 'estimated_numeric'].includes(draft.quantificationType) ||
    realizationStatuses.some((status) =>
      ['hypothesized', 'planned', 'forecasted', 'in_progress'].includes(status),
    )
  );
}

function hasActualEvidence(
  contributionClaims: readonly ValueItemContributionClaim[],
  evidenceSignals: readonly EvidenceSignal[],
): boolean {
  return (
    contributionClaims.some((claim) =>
      ['partially_realized', 'realized', 'validated'].includes(claim.realizationStatus),
    ) ||
    evidenceSignals.some((signal) =>
      ['measured', 'observed_outcome_signal', 'realization_review'].includes(signal.evidenceType),
    )
  );
}
