import {
  dateOnly,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type Program,
  type RepairAction,
  type ValueCategory,
  type ValueStoryFilters,
} from '@value-trak/types';
import { deriveAircraftReleaseReadiness } from '../core/aircraft-release-readiness';
import {
  buildExecutiveBriefingQueue,
  type ExecutiveBriefingQueueItem,
} from '../core/executive-briefing-queue';
import { financeConfidenceForInitiative } from '../core/finance-confidence';
import { deriveManufacturingEngineeringReadiness } from '../core/manufacturing-engineering-readiness';
import { programIdArray } from '../core/value-story-view-state';
import { deriveSupplyChainMaterialReadiness } from '../core/supply-chain-material-readiness';
import {
  attentionReasonsFor,
  businessConsequenceFor,
  evidenceNeededFor,
  isDueThisQuarter,
  kpiChipsForItems,
  leadingIndicatorChipsForItems,
  nextProofStepFor,
  outcomeChipsForItems,
  readinessForInitiative,
  reviewOwnerLabelFor,
  sourceSystemSummaryFor,
  sponsorAttentionLabelFor,
  sponsorAttentionNeededFor,
  timingForInitiative,
  valueCoverageFor,
  valueTypeChipsForItems,
} from '../initiatives/initiative-catalog-view-model';
import type {
  InitiativeCatalogBaseView,
  InitiativeReadinessState,
  ProgramTile,
} from '../initiatives/initiative-catalog.models';

export type ReviewPackCatalogLens =
  | 'aircraftRelease'
  | 'materialReadiness'
  | 'manufacturingEngineering'
  | 'portfolio';

export type ReviewPackCatalogContext = {
  source?: string;
  search?: string;
  selectedInitiativeId?: string;
  readiness?: string;
  lens?: ReviewPackCatalogLens;
  releaseReadinessOnly?: boolean;
  materialReadinessOnly?: boolean;
  engineeringReadinessOnly?: boolean;
  evidenceNeededOnly?: boolean;
  sponsorAttentionOnly?: boolean;
  businessAreaIds?: readonly string[];
  valueTypeIds?: readonly string[];
};

export type InitiativePacketTone =
  | 'proof'
  | 'forecast'
  | 'evidence'
  | 'risk'
  | 'decision'
  | 'ready'
  | 'neutral';

export type InitiativePacketMetric = {
  label: string;
  value: string;
  detail: string;
  tone: InitiativePacketTone;
};

export type InitiativePacketItem = {
  id: string;
  initiativeId: string;
  title: string;
  programName: string;
  businessAreaName: string;
  label: string;
  detail: string;
  nextStep: string;
  evidenceCue: string;
  path: string;
  queryParams: Record<string, string | undefined>;
  tone: InitiativePacketTone;
};

export type InitiativePacketSection = {
  label: string;
  description: string;
  tone: InitiativePacketTone;
  count: number;
  items: InitiativePacketItem[];
};

export type InitiativeReviewPacket = {
  hasCatalogContext: boolean;
  sourceLabel: string;
  lensLabel: string;
  scopeLabel: string;
  catalogQueryParams: Record<string, string | undefined>;
  metrics: InitiativePacketMetric[];
  sections: InitiativePacketSection[];
};

type InitiativePacketModel = {
  initiative: Initiative;
  program?: ProgramTile;
  area?: BusinessArea;
  valueItems: IncrementalValueItem[];
  readinessState: InitiativeReadinessState;
  readinessLabel: string;
  businessConsequence: string;
  nextProofStep: string;
  sourceSystemSummary: string;
  evidenceNeeded: boolean;
  sponsorAttentionNeeded: boolean;
  sponsorAttentionLabel: string;
  releaseRelevant: boolean;
  releaseLabel: string;
  materialRelevant: boolean;
  materialLabel: string;
  materialProofGap: boolean;
  materialProofLabel: string;
  materialProofEvidence: string;
  materialProofNextStep: string;
  engineeringRelevant: boolean;
  engineeringLabel: string;
  engineeringProofGap: boolean;
  engineeringProofLabel: string;
  engineeringProofEvidence: string;
  engineeringProofNextStep: string;
  financeRisk: boolean;
  forecastRisk: boolean;
  governanceConcernCount: number;
  upcomingProofCount: number;
  blockerLabel: string;
  blockerEvidence: string;
  briefingItem?: ExecutiveBriefingQueueItem;
  priority: number;
};

export type BuildInitiativeReviewPacketInput = {
  initiatives: readonly Initiative[];
  valueItems: readonly IncrementalValueItem[];
  programs: readonly Program[];
  businessAreas: readonly BusinessArea[];
  categories: readonly ValueCategory[];
  repairActions: readonly RepairAction[];
  filters: ValueStoryFilters;
  catalogContext?: ReviewPackCatalogContext;
  referenceDate?: Date | string;
};

const MAX_SECTION_ITEMS = 2;

export function buildInitiativeReviewPacket({
  initiatives,
  valueItems,
  programs,
  businessAreas,
  categories,
  repairActions,
  filters,
  catalogContext = {},
  referenceDate = new Date(),
}: BuildInitiativeReviewPacketInput): InitiativeReviewPacket {
  const today = dateOnly(referenceDate);
  const soon = addDays(today, 90);
  const programById = new Map(programs.map((program) => [program.id, program as ProgramTile]));
  const areaById = new Map(businessAreas.map((area) => [area.id, area]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const valueItemsByInitiative = groupBy(valueItems, (item) => item.initiativeId);
  const programIds = new Set(programIdArray(filters));
  const businessAreaIds = new Set([
    filters.businessAreaId,
    ...(catalogContext.businessAreaIds ?? []),
  ].filter(Boolean) as string[]);
  const valueTypeIds = new Set([
    filters.valueCategoryId,
    ...(catalogContext.valueTypeIds ?? []),
  ].filter(Boolean) as string[]);
  const selectedInitiativeIds = new Set(
    splitIds(filters.initiativeIds ?? catalogContext.selectedInitiativeId),
  );
  const selectedValueItemIds = new Set(splitIds(filters.valueItemIds));
  const minimumImpact = Number(filters.impactScore ?? 0);

  const baseModels = initiatives
    .map((initiative) =>
      modelForInitiative({
        initiative,
        valueItems: valueItemsByInitiative.get(initiative.id) ?? [],
        program: programById.get(initiative.programId),
        area: areaById.get(initiative.businessAreaId),
        categoryById,
        repairActions,
        today,
        soon,
      }),
    )
    .filter((model) =>
      matchesScope(model, {
        programIds,
        businessAreaIds,
        valueTypeIds,
        selectedValueItemIds,
        minimumImpact,
      }),
    );

  const queue = buildExecutiveBriefingQueue(
    baseModels.map((model) => ({
      initiative: model.initiative,
      programName: model.program?.name,
      businessAreaName: model.area?.name,
      readinessState: model.readinessState,
      readinessLabel: model.readinessLabel,
      readinessSummary: model.readinessLabel,
      valueItems: model.valueItems,
      evidenceNeeded: model.evidenceNeeded,
      sponsorAttentionNeeded: model.sponsorAttentionNeeded,
      sponsorAttentionLabel: model.sponsorAttentionLabel,
      businessConsequence: model.businessConsequence,
      nextProofStep: model.nextProofStep,
      reviewOwnerLabel: reviewOwnerLabelFor(model.initiative, model.program),
    })),
  );
  const queueByInitiativeId = new Map(queue.items.map((item) => [item.initiativeId, item]));

  let models: InitiativePacketModel[] = baseModels
    .map((model) => ({
      ...model,
      briefingItem: queueByInitiativeId.get(model.initiative.id),
    }))
    .filter((model) => matchesCatalogContext(model, catalogContext))
    .sort(comparePacketModels(catalogContext, selectedInitiativeIds));

  if (!models.length && selectedInitiativeIds.size) {
    models = baseModels
      .filter((model) => selectedInitiativeIds.has(model.initiative.id))
      .sort(comparePacketModels(catalogContext, selectedInitiativeIds));
  }

  const readyModels = models.filter(
    (model) =>
      model.readinessState === 'readyToBrief' ||
      model.briefingItem?.states.includes('readyToBrief'),
  );
  const proofNeededModels = models.filter(
    (model) =>
      model.evidenceNeeded ||
      model.readinessState === 'needsEvidence' ||
      model.readinessState === 'needsValidation' ||
      model.briefingItem?.states.some((state) => state === 'needsEvidence' || state === 'needsValidation'),
  );
  const sponsorModels = models.filter(
    (model) =>
      model.sponsorAttentionNeeded ||
      model.briefingItem?.states.includes('sponsorAttention'),
  );
  const materialProofModels = models.filter((model) => model.materialProofGap);
  const engineeringProofModels = models.filter((model) => model.engineeringProofGap);
  const blockerModels = models.filter(
    (model) => model.releaseRelevant || model.readinessState === 'atRisk',
  );

  return {
    hasCatalogContext: catalogContext.source === 'initiative-catalog' || Boolean(catalogContext.lens),
    sourceLabel:
      catalogContext.source === 'initiative-catalog'
        ? 'Initiative Catalog context'
        : 'Saved cadence initiative context',
    lensLabel: lensLabel(catalogContext),
    scopeLabel: scopeLabel(models, programIds, businessAreaIds),
    catalogQueryParams: catalogQueryParams(filters, catalogContext),
    metrics: [
      metric('Delivered', readyModels.length, 'Source-supported initiative stories for leadership readout.', 'ready'),
      metric('Upcoming support', models.reduce((total, model) => total + model.upcomingProofCount, 0), 'Upcoming value items and source-support points in the review horizon.', 'forecast'),
      metric('Needs source support', proofNeededModels.length, 'Stories needing clearer source support, attribution, or validation before briefing.', proofNeededModels.length ? 'evidence' : 'ready'),
      metric('Material proof gaps', materialProofModels.length, 'Material-readiness stories needing KPI / Metric, evidence, validation, or Finance caveats.', materialProofModels.length ? 'evidence' : 'ready'),
      metric('Engineering proof gaps', engineeringProofModels.length, 'Engineering-response stories needing source-owned KPI / Metric or operational proof.', engineeringProofModels.length ? 'evidence' : 'ready'),
      metric('Forecast risk', models.filter((model) => model.forecastRisk).length, 'Forecast-only or finance-validation-sensitive value kept caveated.', 'risk'),
      metric('Sponsor decisions', sponsorModels.length, 'Initiatives needing sponsor attention before the weekly readout.', sponsorModels.length ? 'decision' : 'ready'),
      metric('Trust concerns', models.reduce((total, model) => total + model.governanceConcernCount, 0), 'Saved support records tied to value-story readiness concerns.', 'evidence'),
    ],
    sections: [
      section(
        'Initiatives ready to brief',
        'Source-supported stories that can enter the leadership packet.',
        'ready',
        readyModels,
        (model) => itemForModel(model, 'Delivered', model.briefingItem?.claimLanguage ?? model.businessConsequence, model.nextProofStep, 'ready', filters, catalogContext),
      ),
      section(
        'Value stories needing support',
        'Source-support gaps, validation gaps, or forecast-only stories that need caveats.',
        'evidence',
        proofNeededModels,
        (model) => itemForModel(model, model.readinessLabel, model.briefingItem?.proofCue ?? model.sourceSystemSummary, model.nextProofStep, 'evidence', filters, catalogContext),
      ),
      section(
        'Material readiness proof gaps',
        'Supplier, shortage, inventory, or material-readiness stories needing source-owned support before the readout.',
        'evidence',
        materialProofModels,
        (model) => itemForModel(model, model.materialProofLabel, model.materialProofEvidence, model.materialProofNextStep, 'evidence', filters, catalogContext),
      ),
      section(
        'Engineering readiness proof gaps',
        'Engineering response, routing, work-instruction, PLM-to-MES, or disposition stories needing source-owned support before the readout.',
        'evidence',
        engineeringProofModels,
        (model) => itemForModel(model, model.engineeringProofLabel, model.engineeringProofEvidence, model.engineeringProofNextStep, 'evidence', filters, catalogContext),
      ),
      section(
        'Needs decision',
        'Sponsor decisions and review-sensitive value stories for the weekly operating readout.',
        'decision',
        sponsorModels,
        (model) => itemForModel(model, 'Sponsor decision', model.sponsorAttentionLabel, model.briefingItem?.recommendedExecutiveAction ?? model.nextProofStep, 'decision', filters, catalogContext),
      ),
      section(
        'Aircraft release and operating blockers',
        'Aircraft release or at-risk operating stories that still need leadership attention.',
        'risk',
        blockerModels,
        (model) => itemForModel(model, model.blockerLabel, model.blockerEvidence, model.nextProofStep, model.readinessState === 'readyToBrief' ? 'proof' : 'risk', filters, catalogContext),
      ),
    ],
  };
}

function modelForInitiative({
  initiative,
  valueItems,
  program,
  area,
  categoryById,
  repairActions,
  today,
  soon,
}: {
  initiative: Initiative;
  valueItems: IncrementalValueItem[];
  program?: ProgramTile;
  area?: BusinessArea;
  categoryById: ReadonlyMap<string, ValueCategory>;
  repairActions: readonly RepairAction[];
  today: string;
  soon: string;
}): InitiativePacketModel {
  const outcomeLinks = outcomeChipsForItems(valueItems);
  const indicatorLinks = leadingIndicatorChipsForItems(valueItems);
  const kpiLinks = kpiChipsForItems(valueItems, new Map());
  const valueTypes = valueTypeChipsForItems(valueItems, categoryById as Map<string, ValueCategory>);
  const readiness = readinessForInitiative(initiative, valueItems, outcomeLinks, indicatorLinks, kpiLinks);
  const valueCoverage = valueCoverageFor(valueItems, outcomeLinks, valueTypes);
  const averageImpactScore = valueItems.length
    ? valueItems.reduce((total, item) => total + item.impactScore, 0) / valueItems.length
    : initiative.averageImpactScore;
  const timing = timingForInitiative(initiative, today, soon);
  const dueThisQuarter = isDueThisQuarter(initiative.endDate, today);
  const highImpactLowReadiness =
    averageImpactScore >= 7 && !['readyToBrief', 'forecast'].includes(readiness.state);
  const attentionReasons = attentionReasonsFor(
    initiative,
    valueItems,
    outcomeLinks,
    indicatorLinks,
    kpiLinks,
    valueTypes,
    readiness.state,
    averageImpactScore,
    timing.key,
    highImpactLowReadiness,
  );
  const sponsorNeeded = sponsorAttentionNeededFor(
    readiness.state,
    dueThisQuarter,
    highImpactLowReadiness,
    attentionReasons,
    averageImpactScore,
  );
  const release = deriveAircraftReleaseReadiness({ initiative, valueItems, program, area, categoryById });
  const material = deriveSupplyChainMaterialReadiness({ initiative, valueItems, program, area, categoryById });
  const engineering = deriveManufacturingEngineeringReadiness({ initiative, valueItems, program, area, categoryById });
  const hasSourceMetricLink = Boolean(outcomeLinks.length || indicatorLinks.length || kpiLinks.length);
  const financeConfidence = financeConfidenceForInitiative({
    valueItems,
    contextText: [initiative.title, initiative.description, program?.name ?? '', area?.name ?? ''],
  });
  const evidenceNeeded = evidenceNeededFor(valueItems, readiness);
  const sourceSummary = sourceSystemSummaryFor(valueItems);
  const baseView = {
    initiative,
    program,
    area,
    valueItems,
    outcomeLinks,
    indicatorLinks,
    kpiLinks,
    valueTypes,
    allOutcomeChips: [...outcomeLinks, ...indicatorLinks, ...kpiLinks],
    valueItemCount: valueItems.length,
    readiness,
    valueCoverageState: valueCoverage.state,
    evidenceNeeded,
    highImpactLowReadiness,
  } as unknown as InitiativeCatalogBaseView;
  const relatedRepairActions = repairActions.filter((action) =>
    action.initiativeId === initiative.id ||
    valueItems.some((item) => action.valueItemId === item.id),
  );
  const blocker = blockerFor(release, material, engineering, readiness.state);
  const forecastRisk =
    financeConfidence.state === 'forecastHypothesis' ||
    financeConfidence.state === 'financeReviewedForecast' ||
    financeConfidence.state === 'needsValidation' ||
    valueItems.some((item) =>
      ['directional', 'estimated_numeric'].includes(item.quantificationType),
    );

  return {
    initiative,
    program,
    area,
    valueItems,
    readinessState: readiness.state,
    readinessLabel: readiness.label,
    businessConsequence: businessConsequenceFor(
      initiative,
      valueItems,
      outcomeLinks,
      indicatorLinks,
      valueTypes,
      area?.name ?? '',
    ),
    nextProofStep: nextProofStepFor(baseView),
    sourceSystemSummary: sourceSummary,
    evidenceNeeded,
    sponsorAttentionNeeded: sponsorNeeded,
    sponsorAttentionLabel: sponsorAttentionLabelFor(
      initiative,
      program,
      sponsorNeeded,
      attentionReasons,
    ),
    releaseRelevant: release.isRelevant,
    releaseLabel: release.primaryLabel,
    materialRelevant: material.isRelevant,
    materialLabel: material.primaryLabel,
    materialProofGap: domainProofGap({
      isRelevant: material.isRelevant,
      evidenceState: material.evidenceState,
      readinessState: readiness.state,
      evidenceNeeded,
      hasSourceMetricLink,
    }),
    materialProofLabel: domainProofLabel('Material readiness', material.evidenceState, hasSourceMetricLink),
    materialProofEvidence: domainProofEvidence(material.primaryLabel, material.evidenceLabel, material.topics),
    materialProofNextStep: domainProofNextStep(material.nextProofStep, hasSourceMetricLink),
    engineeringRelevant: engineering.isRelevant,
    engineeringLabel: engineering.primaryLabel,
    engineeringProofGap: domainProofGap({
      isRelevant: engineering.isRelevant,
      evidenceState: engineering.evidenceState,
      readinessState: readiness.state,
      evidenceNeeded,
      hasSourceMetricLink,
    }),
    engineeringProofLabel: domainProofLabel('Engineering readiness', engineering.evidenceState, hasSourceMetricLink),
    engineeringProofEvidence: domainProofEvidence(engineering.primaryLabel, engineering.evidenceLabel, engineering.topics),
    engineeringProofNextStep: domainProofNextStep(engineering.nextProofStep, hasSourceMetricLink),
    financeRisk: financeConfidence.showOnInitiativeCard && financeConfidence.state !== 'financiallyValidated',
    forecastRisk,
    governanceConcernCount: relatedRepairActions.filter((action) => action.status !== 'resolved').length,
    upcomingProofCount: valueItems.filter((item) => item.startDate >= today).length,
    blockerLabel: blocker.label,
    blockerEvidence: blocker.evidence,
    priority: priorityFor(readiness.state, sponsorNeeded, evidenceNeeded, averageImpactScore),
  };
}

function matchesScope(
  model: InitiativePacketModel,
  scope: {
    programIds: Set<string>;
    businessAreaIds: Set<string>;
    valueTypeIds: Set<string>;
    selectedValueItemIds: Set<string>;
    minimumImpact: number;
  },
) {
  if (scope.programIds.size && !scope.programIds.has(model.initiative.programId)) return false;
  if (scope.businessAreaIds.size && !scope.businessAreaIds.has(model.initiative.businessAreaId)) return false;
  if (
    scope.valueTypeIds.size &&
    !model.valueItems.some((item) => scope.valueTypeIds.has(item.valueCategoryId))
  ) {
    return false;
  }
  if (
    scope.selectedValueItemIds.size &&
    !model.valueItems.some((item) => scope.selectedValueItemIds.has(item.id))
  ) {
    return false;
  }
  if (scope.minimumImpact && model.valueItems.length && Math.max(...model.valueItems.map((item) => item.impactScore)) < scope.minimumImpact) {
    return false;
  }
  return true;
}

function matchesCatalogContext(model: InitiativePacketModel, context: ReviewPackCatalogContext) {
  const lens = context.lens;
  if ((context.releaseReadinessOnly || lens === 'aircraftRelease') && !model.releaseRelevant) return false;
  if ((context.materialReadinessOnly || lens === 'materialReadiness') && !model.materialRelevant) return false;
  if ((context.engineeringReadinessOnly || lens === 'manufacturingEngineering') && !model.engineeringRelevant) return false;
  if (context.evidenceNeededOnly && !model.evidenceNeeded) return false;
  if (context.sponsorAttentionOnly && !model.sponsorAttentionNeeded) return false;
  if (context.readiness && context.readiness !== 'all' && model.readinessState !== context.readiness) {
    return false;
  }
  const query = context.search?.trim().toLowerCase();
  if (query) {
    const corpus = [
      model.initiative.title,
      model.initiative.shortTitle,
      model.program?.name,
      model.area?.name,
      model.businessConsequence,
      model.releaseLabel,
      model.materialLabel,
      model.engineeringLabel,
      ...model.valueItems.flatMap((item) => [item.title, item.outcomeStatement, item.evidenceSummary]),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!query.split(/\s+/).every((term) => corpus.includes(term))) {
      return false;
    }
  }
  return true;
}

function itemForModel(
  model: InitiativePacketModel,
  label: string,
  detail: string,
  nextStep: string,
  tone: InitiativePacketTone,
  filters: ValueStoryFilters,
  context: ReviewPackCatalogContext,
): InitiativePacketItem {
  return {
    id: `${label}-${model.initiative.id}`,
    initiativeId: model.initiative.id,
    title: model.initiative.title,
    programName: model.program?.name ?? 'No program',
    businessAreaName: model.area?.name ?? 'Unassigned business area',
    label,
    detail,
    nextStep,
    evidenceCue: model.sourceSystemSummary,
    path: '/initiatives',
    queryParams: {
      ...catalogQueryParams(filters, context),
      initiativeId: model.initiative.id,
      programIds: model.initiative.programId,
    },
    tone,
  };
}

function section(
  label: string,
  description: string,
  tone: InitiativePacketTone,
  models: InitiativePacketModel[],
  mapItem: (model: InitiativePacketModel) => InitiativePacketItem,
): InitiativePacketSection {
  return {
    label,
    description,
    tone,
    count: models.length,
    items: models.slice(0, MAX_SECTION_ITEMS).map(mapItem),
  };
}

function metric(
  label: string,
  count: number,
  detail: string,
  tone: InitiativePacketTone,
): InitiativePacketMetric {
  return {
    label,
    value: String(count),
    detail,
    tone,
  };
}

function blockerFor(
  release: ReturnType<typeof deriveAircraftReleaseReadiness>,
  material: ReturnType<typeof deriveSupplyChainMaterialReadiness>,
  engineering: ReturnType<typeof deriveManufacturingEngineeringReadiness>,
  readinessState: InitiativeReadinessState,
) {
  if (release.isRelevant) {
    return { label: 'Aircraft release readiness', evidence: `${release.primaryLabel}: ${release.evidenceLabel}` };
  }
  if (material.isRelevant) {
    return { label: 'Material readiness', evidence: `${material.primaryLabel}: ${material.evidenceLabel}` };
  }
  if (engineering.isRelevant) {
    return { label: 'Manufacturing engineering', evidence: `${engineering.primaryLabel}: ${engineering.evidenceLabel}` };
  }
  return {
    label: readinessState === 'atRisk' ? 'Blocked or at-risk value' : 'Operating blocker review',
    evidence: 'Review blocker reduction and next proof step before the packet.',
  };
}

function domainProofGap({
  isRelevant,
  evidenceState,
  readinessState,
  evidenceNeeded,
  hasSourceMetricLink,
}: {
  isRelevant: boolean;
  evidenceState: string;
  readinessState: InitiativeReadinessState;
  evidenceNeeded: boolean;
  hasSourceMetricLink: boolean;
}) {
  if (!isRelevant) return false;
  return (
    !hasSourceMetricLink ||
    evidenceNeeded ||
    ['atRisk', 'needsEvidence', 'needsValidation', 'forecast', 'noValueStory'].includes(readinessState) ||
    evidenceState !== 'validated'
  );
}

function domainProofLabel(
  domain: 'Material readiness' | 'Engineering readiness',
  evidenceState: string,
  hasSourceMetricLink: boolean,
) {
  if (!hasSourceMetricLink) return `${domain} KPI / Metric link needed`;
  if (evidenceState === 'financeReviewPending') return 'Material readiness Finance review';
  if (evidenceState === 'evidenceNeeded') return `${domain} source proof needed`;
  if (evidenceState === 'needsValidation') return `${domain} validation needed`;
  if (evidenceState === 'forecast') return `${domain} forecast proof`;
  return `${domain} proof check`;
}

function domainProofEvidence(
  primaryLabel: string,
  evidenceLabel: string,
  topics: readonly { label: string }[],
) {
  const focus = topics.slice(0, 2).map((topic) => topic.label).join(' / ');
  return focus
    ? `${primaryLabel}: ${evidenceLabel}. Focus: ${focus}.`
    : `${primaryLabel}: ${evidenceLabel}.`;
}

function domainProofNextStep(nextProofStep: string, hasSourceMetricLink: boolean) {
  return hasSourceMetricLink
    ? nextProofStep
    : 'Link a source-owned KPI / Metric before using this story in the packet.';
}

function comparePacketModels(
  context: ReviewPackCatalogContext,
  selectedInitiativeIds: ReadonlySet<string>,
) {
  return (a: InitiativePacketModel, b: InitiativePacketModel) => {
    const selectedDelta =
      Number(selectedInitiativeIds.has(b.initiative.id)) -
      Number(selectedInitiativeIds.has(a.initiative.id));
    if (selectedDelta) return selectedDelta;
    const lensDelta = lensScore(b, context) - lensScore(a, context);
    if (lensDelta) return lensDelta;
    return a.priority - b.priority || b.initiative.averageImpactScore - a.initiative.averageImpactScore;
  };
}

function lensScore(model: InitiativePacketModel, context: ReviewPackCatalogContext) {
  if (context.lens === 'aircraftRelease' || context.releaseReadinessOnly) {
    return Number(model.releaseRelevant);
  }
  if (context.lens === 'materialReadiness' || context.materialReadinessOnly) {
    return Number(model.materialRelevant);
  }
  if (context.lens === 'manufacturingEngineering' || context.engineeringReadinessOnly) {
    return Number(model.engineeringRelevant);
  }
  return Number(model.releaseRelevant) + Number(model.materialRelevant) + Number(model.engineeringRelevant);
}

function priorityFor(
  readinessState: InitiativeReadinessState,
  sponsorAttention: boolean,
  evidenceNeeded: boolean,
  averageImpactScore: number,
) {
  const statePriority: Record<InitiativeReadinessState, number> = {
    atRisk: 0,
    needsEvidence: 1,
    needsValidation: 2,
    forecast: 3,
    readyToBrief: 4,
    noValueStory: 5,
  };
  return (
    statePriority[readinessState] -
    (sponsorAttention ? 0.4 : 0) -
    (evidenceNeeded ? 0.2 : 0) -
    averageImpactScore / 100
  );
}

function lensLabel(context: ReviewPackCatalogContext) {
  if (context.lens === 'aircraftRelease' || context.releaseReadinessOnly) return 'Aircraft release readiness lens';
  if (context.lens === 'materialReadiness' || context.materialReadinessOnly) return 'Supply / material readiness lens';
  if (context.lens === 'manufacturingEngineering' || context.engineeringReadinessOnly) return 'Manufacturing engineering lens';
  return context.source === 'initiative-catalog' ? 'Initiative Catalog lens context' : 'Portfolio readiness context';
}

function scopeLabel(
  models: readonly InitiativePacketModel[],
  programIds: ReadonlySet<string>,
  businessAreaIds: ReadonlySet<string>,
) {
  const programCount = new Set(models.map((model) => model.initiative.programId)).size;
  if (programIds.size === 1 && models[0]?.program?.name) return models[0].program.name;
  if (programCount > 1) return `${programCount} programs with initiative value context`;
  if (businessAreaIds.size) return 'Filtered business-area initiative context';
  return 'Saved review initiative context';
}

function catalogQueryParams(
  filters: ValueStoryFilters,
  context: ReviewPackCatalogContext,
): Record<string, string | undefined> {
  return {
    programIds: filters.programIds ?? filters.programId,
    initiativeId: context.selectedInitiativeId,
    businessAreaIds: context.businessAreaIds?.join(',') || filters.businessAreaId,
    valueTypeIds: context.valueTypeIds?.join(',') || filters.valueCategoryId,
    search: context.search,
    readiness: context.readiness,
    releaseReadiness: context.releaseReadinessOnly || context.lens === 'aircraftRelease' ? '1' : undefined,
    materialReadiness: context.materialReadinessOnly || context.lens === 'materialReadiness' ? '1' : undefined,
    engineeringReadiness:
      context.engineeringReadinessOnly || context.lens === 'manufacturingEngineering' ? '1' : undefined,
    evidenceNeeded: context.evidenceNeededOnly ? '1' : undefined,
    sponsorAttention: context.sponsorAttentionOnly ? '1' : undefined,
    advanced: context.source === 'initiative-catalog' ? '1' : undefined,
  };
}

function groupBy<T>(items: readonly T[], keyFor: (item: T) => string) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    const bucket = map.get(key) ?? [];
    bucket.push(item);
    map.set(key, bucket);
  }
  return map;
}

function splitIds(value?: string) {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return dateOnly(value);
}
