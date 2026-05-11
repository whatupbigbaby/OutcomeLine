import { NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  classifyValueTiming,
  createContributionClaimDraft,
  generateValueSuggestionsFromRequest,
  normalizeTimelinePreset,
  resolveStoryWindow,
  suggestOutcomeContributionFromValueItem,
  type StoryWindowDefinition,
  type AddEvidenceSignalRequest,
  type CreateInitiativeRequest,
  type CreateProgramRequest,
  type CreateRepairActionRequest,
  type CreateValueItemFromTemplateRequest,
  type CreateValueItemRequest,
  type CreateValueTemplateCategoryRequest,
  type CreateValueTemplateRequest,
  type CreateValueTemplateSubtypeRequest,
  type DashboardSummary,
  type GenerateValueSuggestionsRequest,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type PatchContributionClaimReviewRequest,
  type PatchEvidenceSignalRequest,
  type Program,
  type RecordRepairActionReviewRequest,
  type RepairAction,
  type RepairActionAuditEvent,
  type RepairActionAuditEventType,
  type RepairActionFilters,
  type SavedCadenceView,
  type SavedViewSurfaceType,
  type TimelineMarker,
  type TimelineResponse,
  type TimelinePreset,
  type UpdateInitiativeRequest,
  type UpdateProgramRequest,
  type UpdateRepairActionRequest,
  type UpdateSavedViewRequest,
  type UpdateValueItemRequest,
  type UpdateValueTemplateCategoryRequest,
  type UpdateValueTemplateRequest,
  type UpdateValueTemplateSubtypeRequest,
  type ValueCategory,
  type ValueItemContributionClaim,
  type ValueSuggestion,
  type ValueSubType,
  type ValueTemplate,
  type EvidenceSignal,
} from '@value-trak/types';
import { impactLabel } from '../common/envelope';
import {
  NEEDLE_MOVER_HIGH_THRESHOLD,
  NEEDLE_MOVER_MIN,
  NEEDLE_MOVER_PRESENTATION_THRESHOLD,
  roundNeedleMoverScore,
} from '../common/needle-mover-score';
import {
  businessAreas,
  initiatives as seededInitiatives,
  kpis,
  programs as seededPrograms,
  users,
  valueCategories,
  valueItems as seededValueItems,
  valueSubTypes,
  valueTemplates,
} from '../data/seed-data';
import type {
  DashboardFilters,
  TimelineFilters,
  TemplateFilters,
  ValueItemFilters,
  ValueTrakRepository,
} from './value-trak.repository';
import {
  assembleContributionClaimsForValueItem,
  normalizeContributionClaimsForValueItem,
  type NormalizedContributionClaimRecord,
  type NormalizedEvidenceSignalRecord,
} from './claim-evidence-normalization';

export class InMemoryValueTrakRepository implements ValueTrakRepository {
  readonly mode = 'memory' as const;
  private readonly users = structuredClone(users);
  private readonly businessAreas = structuredClone(businessAreas);
  private readonly programs: Program[] = structuredClone(seededPrograms);
  private readonly initiatives: Initiative[] =
    structuredClone(seededInitiatives);
  private readonly categories = structuredClone(valueCategories);
  private readonly subTypes = structuredClone(valueSubTypes);
  private readonly templates = structuredClone(valueTemplates);
  private readonly kpis = structuredClone(kpis);
  private readonly valueItems: IncrementalValueItem[] =
    structuredClone(seededValueItems);
  private readonly contributionClaimRecords = new Map<
    string,
    NormalizedContributionClaimRecord
  >();
  private readonly evidenceSignalRecords = new Map<
    string,
    NormalizedEvidenceSignalRecord
  >();
  private readonly repairActions: RepairAction[] = this.seedRepairActions();
  private readonly savedViews: SavedCadenceView[] = [
    {
      id: 'saved-view-supply-chain-lt',
      name: 'Supply Chain LT value review',
      surfaceType: 'presentation-timeline',
      state: {
        preset: 'presentation',
        view: 'year',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        programIds: this.programs
          .filter(
            (program) =>
              program.name.toLowerCase().includes('supply') ||
              program.name.toLowerCase().includes('readiness'),
          )
          .map((program) => program.id)
          .slice(0, 2)
          .join(','),
      },
      createdAt: new Date('2026-01-15T14:00:00Z').toISOString(),
      updatedAt: new Date('2026-01-15T14:00:00Z').toISOString(),
    },
    {
      id: 'saved-view-dense-lt-portfolio',
      name: 'Dense LT portfolio review',
      surfaceType: 'presentation-timeline',
      state: {
        preset: 'presentation',
        view: 'year',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        impactScore: '5',
        programIds: [
          'program-supply-chain-optimization',
          'program-smart-factory',
          'program-delivery-readiness',
          'program-manufacturing-engineering-effectiveness',
        ].join(','),
      },
      createdAt: new Date('2026-04-17T12:00:00Z').toISOString(),
      updatedAt: new Date('2026-04-17T12:00:00Z').toISOString(),
    },
    {
      id: 'saved-view-smart-factory-review',
      name: 'Factory Machine Readiness program review',
      surfaceType: 'presentation-timeline',
      state: {
        preset: 'presentation',
        view: 'year',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        impactScore: '5',
        programIds: 'program-smart-factory',
      },
      createdAt: new Date('2026-04-17T12:05:00Z').toISOString(),
      updatedAt: new Date('2026-04-17T12:05:00Z').toISOString(),
    },
  ];

  constructor() {
    for (const item of this.valueItems) {
      this.replaceContributionClaimRecords(
        item.id,
        item.contributionClaims ?? [],
      );
    }
  }

  login(email: string) {
    const user =
      this.users.find(
        (candidate) => candidate.email.toLowerCase() === email.toLowerCase(),
      ) ?? this.users[0];
    return { user, token: 'demo-local-token' };
  }

  currentUser() {
    return this.users[0];
  }

  listBusinessAreas() {
    return this.businessAreas;
  }

  listPrograms() {
    return this.programs.map((program) => this.enrichProgram(program));
  }

  createProgram(input: CreateProgramRequest) {
    const program: Program = {
      id: `program-${randomUUID()}`,
      name: input.name,
      objective: input.objective ?? '',
      description: input.description ?? '',
      businessAreaId: input.businessAreaId,
      ownerName: input.ownerName ?? '',
      sponsorName: input.sponsorName ?? '',
      status: input.status ?? 'planned',
      strategicTheme: input.strategicTheme ?? '',
      startDate: input.startDate,
      endDate: input.endDate,
    };
    this.programs.push(program);
    return this.enrichProgram(program);
  }

  updateProgram(id: string, input: UpdateProgramRequest) {
    const index = this.programs.findIndex((candidate) => candidate.id === id);
    if (index < 0) {
      throw new NotFoundException(`Program ${id} was not found.`);
    }
    const current = this.programs[index];
    const updated: Program = {
      ...current,
      ...input,
      objective: input.objective ?? current.objective,
      description: input.description ?? current.description,
      ownerName: input.ownerName ?? current.ownerName,
      sponsorName: input.sponsorName ?? current.sponsorName,
      status: input.status ?? current.status,
      strategicTheme: input.strategicTheme ?? current.strategicTheme,
    };
    this.programs[index] = updated;
    return this.enrichProgram(updated);
  }

  listInitiatives(
    filters: {
      programId?: string;
      programIds?: string[];
      businessAreaId?: string;
      search?: string;
    } = {},
  ) {
    const programIds = this.programIdSet(filters);
    return this.initiatives
      .filter(
        (initiative) => !programIds || programIds.has(initiative.programId),
      )
      .filter(
        (initiative) =>
          !filters.businessAreaId ||
          initiative.businessAreaId === filters.businessAreaId,
      )
      .filter(
        (initiative) =>
          !filters.search ||
          `${initiative.title} ${initiative.description}`
            .toLowerCase()
            .includes(filters.search.toLowerCase()),
      )
      .map((initiative) => this.enrichInitiative(initiative));
  }

  getInitiative(id: string) {
    const initiative = this.initiatives.find(
      (candidate) => candidate.id === id,
    );
    if (!initiative) {
      throw new NotFoundException(`Initiative ${id} was not found.`);
    }
    return this.enrichInitiative(initiative);
  }

  createInitiative(input: CreateInitiativeRequest) {
    const initiative: Initiative = {
      id: `initiative-${randomUUID()}`,
      programId: input.programId,
      parentInitiativeId: input.parentInitiativeId ?? null,
      title: input.title,
      shortTitle: input.shortTitle ?? input.title,
      description: input.description ?? '',
      initiativeType: input.initiativeType,
      status: input.status,
      businessAreaId: input.businessAreaId,
      owner: this.currentUser(),
      sponsorName: input.sponsorName ?? '',
      beneficiarySummary: input.beneficiarySummary ?? '',
      startDate: input.startDate,
      endDate: input.endDate,
      valueItemCount: 0,
      averageImpactScore: 0,
    };
    this.initiatives.push(initiative);
    return this.enrichInitiative(initiative);
  }

  updateInitiative(id: string, input: UpdateInitiativeRequest) {
    const index = this.initiatives.findIndex(
      (candidate) => candidate.id === id,
    );
    if (index < 0) {
      throw new NotFoundException(`Initiative ${id} was not found.`);
    }
    const current = this.initiatives[index];
    const updated: Initiative = {
      ...current,
      ...input,
      parentInitiativeId:
        input.parentInitiativeId === undefined
          ? (current.parentInitiativeId ?? null)
          : (input.parentInitiativeId ?? null),
      shortTitle: input.shortTitle ?? current.shortTitle,
      description: input.description ?? current.description,
      sponsorName: input.sponsorName ?? current.sponsorName,
      beneficiarySummary:
        input.beneficiarySummary ?? current.beneficiarySummary,
    };
    this.initiatives[index] = updated;
    return this.enrichInitiative(updated);
  }

  listValueItems(filters: ValueItemFilters = {}) {
    return this.filterValueItems(filters).map((item) =>
      this.enrichValueItem(this.withContributionClaims(item)),
    );
  }

  createValueItem(input: CreateValueItemRequest) {
    if (
      !this.initiatives.some(
        (initiative) => initiative.id === input.initiativeId,
      )
    ) {
      throw new NotFoundException(
        `Initiative ${input.initiativeId} was not found.`,
      );
    }
    const sourceTemplate = input.sourceTemplateId
      ? this.findTemplate(input.sourceTemplateId)
      : undefined;
    const createdAt = new Date().toISOString();
    const item: IncrementalValueItem = {
      id: `value-${randomUUID()}`,
      initiativeId: input.initiativeId,
      sourceTemplateId: input.sourceTemplateId,
      sourceTemplateVersion:
        input.sourceTemplateVersion ?? sourceTemplate?.version,
      sourceTemplateTitle:
        input.sourceTemplateTitle ??
        sourceTemplate?.displayTitle ??
        sourceTemplate?.defaultTitle,
      createdFromTemplateAt:
        input.createdFromTemplateAt ?? (sourceTemplate ? createdAt : undefined),
      valueCategoryId: input.valueCategoryId,
      valueSubTypeId: input.valueSubTypeId,
      title: input.title,
      outcomeStatement: input.outcomeStatement,
      technicalInputSummary: input.technicalInputSummary,
      impactScore: roundNeedleMoverScore(input.impactScore),
      impactLabel: impactLabel(input.impactScore),
      quantificationType: input.quantificationType,
      confidenceLevel: input.confidenceLevel ?? 'medium',
      beneficiaryType: input.beneficiaryType,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      isPointInTime: input.isPointInTime,
      evidenceSummary: input.evidenceSummary,
      notes: input.notes,
      kpiIds: input.kpiIds ?? [],
      contributionClaims:
        input.contributionClaims ??
        this.suggestContributionClaimsForInput(input),
      createdBy: this.currentUser(),
      updatedAt: createdAt,
    };
    this.valueItems.push(item);
    this.replaceContributionClaimRecords(
      item.id,
      item.contributionClaims ?? [],
    );
    return this.enrichValueItem(this.withContributionClaims(item));
  }

  createValueItemFromTemplate(
    templateId: string,
    input: CreateValueItemFromTemplateRequest,
  ) {
    const template = this.findTemplate(templateId);
    return this.createValueItem({
      initiativeId: input.initiativeId,
      sourceTemplateId: template.id,
      sourceTemplateVersion: template.version ?? 1,
      sourceTemplateTitle: template.displayTitle ?? template.defaultTitle,
      createdFromTemplateAt: new Date().toISOString(),
      valueCategoryId: template.valueCategoryId,
      valueSubTypeId: template.valueSubTypeId,
      title: input.title ?? template.displayTitle ?? template.defaultTitle,
      outcomeStatement:
        input.outcomeStatement ?? template.defaultOutcomeStatement,
      impactScore: input.impactScore ?? template.defaultNeedleMoverScore ?? 6,
      quantificationType: template.defaultQuantificationType,
      confidenceLevel: input.confidenceLevel ?? 'medium',
      beneficiaryType: template.defaultBeneficiaryType,
      startDate: input.startDate,
      endDate: null,
      isPointInTime: true,
      evidenceSummary: input.evidenceSummary,
      notes: input.notes,
      kpiIds: input.kpiIds ?? this.kpiIdsForTemplate(template),
      contributionClaims:
        input.contributionClaims ??
        this.suggestContributionClaimsForInput({
          initiativeId: input.initiativeId,
          sourceTemplateId: template.id,
          valueCategoryId: template.valueCategoryId,
          valueSubTypeId: template.valueSubTypeId,
          title: input.title ?? template.displayTitle ?? template.defaultTitle,
          outcomeStatement:
            input.outcomeStatement ?? template.defaultOutcomeStatement,
          impactScore:
            input.impactScore ?? template.defaultNeedleMoverScore ?? 6,
          quantificationType: template.defaultQuantificationType,
          confidenceLevel: input.confidenceLevel ?? 'medium',
          beneficiaryType: template.defaultBeneficiaryType,
          startDate: input.startDate,
          isPointInTime: true,
          evidenceSummary: input.evidenceSummary,
          notes: input.notes,
          kpiIds: input.kpiIds ?? this.kpiIdsForTemplate(template),
        }),
    });
  }

  updateValueItem(id: string, input: UpdateValueItemRequest) {
    const index = this.valueItems.findIndex((candidate) => candidate.id === id);
    if (index < 0) {
      throw new NotFoundException(`Value item ${id} was not found.`);
    }
    const current = this.withContributionClaims(this.valueItems[index]);
    const impactScore = roundNeedleMoverScore(
      input.impactScore ?? current.impactScore,
    );
    const sourceTemplate =
      input.sourceTemplateId === undefined || input.sourceTemplateId === null
        ? undefined
        : this.findTemplate(input.sourceTemplateId);
    const templateAssignedAt =
      sourceTemplate && sourceTemplate.id !== current.sourceTemplateId
        ? new Date().toISOString()
        : current.createdFromTemplateAt;
    const updated: IncrementalValueItem = {
      ...current,
      ...input,
      sourceTemplateId:
        input.sourceTemplateId === undefined
          ? current.sourceTemplateId
          : (input.sourceTemplateId ?? undefined),
      sourceTemplateVersion:
        input.sourceTemplateId === undefined
          ? current.sourceTemplateVersion
          : sourceTemplate?.version,
      sourceTemplateTitle:
        input.sourceTemplateId === undefined
          ? current.sourceTemplateTitle
          : (sourceTemplate?.displayTitle ?? sourceTemplate?.defaultTitle),
      createdFromTemplateAt:
        input.sourceTemplateId === undefined
          ? current.createdFromTemplateAt
          : input.sourceTemplateId === null
            ? undefined
            : templateAssignedAt,
      valueSubTypeId:
        input.valueSubTypeId === undefined
          ? current.valueSubTypeId
          : (input.valueSubTypeId ?? undefined),
      technicalInputSummary:
        input.technicalInputSummary ?? current.technicalInputSummary,
      impactScore,
      impactLabel: impactLabel(impactScore),
      confidenceLevel: input.confidenceLevel ?? current.confidenceLevel,
      beneficiaryType: input.beneficiaryType ?? current.beneficiaryType,
      endDate:
        input.endDate === undefined ? current.endDate : (input.endDate ?? null),
      evidenceSummary: input.evidenceSummary ?? current.evidenceSummary,
      notes: input.notes ?? current.notes,
      kpiIds: input.kpiIds ?? current.kpiIds,
      contributionClaims:
        input.contributionClaims ?? current.contributionClaims,
      updatedAt: new Date().toISOString(),
    };
    this.valueItems[index] = updated;
    this.replaceContributionClaimRecords(
      updated.id,
      updated.contributionClaims ?? [],
    );
    return this.enrichValueItem(this.withContributionClaims(updated));
  }

  patchContributionClaimReview(
    valueItemId: string,
    claimId: string,
    input: PatchContributionClaimReviewRequest,
  ) {
    const item = this.findValueItem(valueItemId);
    const claims = this.updateContributionClaim(item, claimId, (claim) => {
      const reviewedAt =
        input.lastReviewedAt ??
        input.lastReviewedDate ??
        new Date().toISOString().slice(0, 10);
      return {
        ...claim,
        realizationStatus:
          input.realizationStatus ?? input.status ?? claim.realizationStatus,
        attributionStrength:
          input.attributionStrength ??
          input.attribution ??
          claim.attributionStrength,
        confidence: input.confidence ?? claim.confidence,
        reviewCadence: input.reviewCadence ?? claim.reviewCadence,
        lastReviewedDate:
          input.lastReviewedAt || input.lastReviewedDate || input.reviewNotes
            ? reviewedAt
            : claim.lastReviewedDate,
        nextReviewDate:
          input.nextReviewAt ?? input.nextReviewDate ?? claim.nextReviewDate,
        reviewOwner: input.reviewOwner ?? claim.reviewOwner,
        reviewNotes: input.reviewNotes ?? claim.reviewNotes,
        revisionHistory:
          input.realizationStatus ||
          input.status ||
          input.confidence ||
          input.attribution ||
          input.attributionStrength
            ? [
                ...(claim.revisionHistory ?? []),
                {
                  id: `revision-${randomUUID()}`,
                  revisedAt: new Date().toISOString(),
                  previousRealizationStatus: claim.realizationStatus,
                  revisedRealizationStatus:
                    input.realizationStatus ??
                    input.status ??
                    claim.realizationStatus,
                  previousForecastedImpact: claim.forecastedImpact,
                  revisedForecastedImpact: claim.forecastedImpact,
                  revisionSummary:
                    input.auditNote ??
                    input.reviewNotes ??
                    'Claim review updated from Roadmap Value Governance.',
                  revisedBy: input.actorName,
                },
              ]
            : claim.revisionHistory,
      };
    });
    return this.updateValueItem(valueItemId, { contributionClaims: claims });
  }

  addEvidenceSignal(
    valueItemId: string,
    claimId: string,
    input: AddEvidenceSignalRequest,
  ) {
    const item = this.findValueItem(valueItemId);
    const claims = this.updateContributionClaim(item, claimId, (claim) => {
      const signal: EvidenceSignal = {
        id: `evidence-${randomUUID()}`,
        contributionClaimId: claim.id,
        programId: claim.programId,
        initiativeId: claim.initiativeId ?? item.initiativeId,
        valueItemId,
        evidenceType: input.evidenceType ?? 'realization_review',
        signalName: input.signalName,
        signalSummary: input.signalSummary,
        relatedOutcomeMetricId: claim.outcomeMetricId,
        relatedLeadingIndicatorId: claim.leadingIndicatorIds?.[0],
        unitOfMeasure: input.unitOfMeasure,
        displayValue: input.displayValue,
        timeWindow: input.timeWindow ?? new Date().toISOString().slice(0, 10),
        sourceLabel: input.sourceLabel,
        sourceSystem: input.sourceSystem,
        freshness: input.freshness,
        operationalUnit: input.operationalUnit,
        site: input.site,
        plant: input.plant,
        productionLine: input.productionLine,
        manufacturingCell: input.manufacturingCell,
        supplierName: input.supplierName,
        productFamily: input.productFamily,
        customerSegment: input.customerSegment,
        reviewOwner: input.reviewOwner,
        nextProofStep: input.nextProofStep,
        confidence: input.confidence ?? 'medium',
        evidenceStrength: input.evidenceStrength ?? 'moderate',
        notes: input.notes,
      };
      return {
        ...claim,
        evidenceSignalIds: [
          ...new Set([...(claim.evidenceSignalIds ?? []), signal.id]),
        ],
        evidenceSignals: [...(claim.evidenceSignals ?? []), signal],
      };
    });
    return this.updateValueItem(valueItemId, { contributionClaims: claims });
  }

  patchEvidenceSignal(
    valueItemId: string,
    claimId: string,
    evidenceSignalId: string,
    input: PatchEvidenceSignalRequest,
  ) {
    const item = this.findValueItem(valueItemId);
    const claims = this.updateContributionClaim(item, claimId, (claim) => {
      const signals = claim.evidenceSignals ?? [];
      if (!signals.some((signal) => signal.id === evidenceSignalId)) {
        throw new NotFoundException(
          `Evidence signal ${evidenceSignalId} was not found.`,
        );
      }
      return {
        ...claim,
        evidenceSignals: signals.map((signal) =>
          signal.id === evidenceSignalId
            ? {
                ...signal,
                sourceLabel: input.sourceLabel ?? signal.sourceLabel,
                sourceSystem: input.sourceSystem ?? signal.sourceSystem,
                freshness: input.freshness ?? signal.freshness,
                operationalUnit:
                  input.operationalUnit ?? signal.operationalUnit,
                site: input.site ?? signal.site,
                plant: input.plant ?? signal.plant,
                productionLine: input.productionLine ?? signal.productionLine,
                manufacturingCell:
                  input.manufacturingCell ?? signal.manufacturingCell,
                supplierName: input.supplierName ?? signal.supplierName,
                productFamily: input.productFamily ?? signal.productFamily,
                customerSegment:
                  input.customerSegment ?? signal.customerSegment,
                reviewOwner: input.reviewOwner ?? signal.reviewOwner,
                nextProofStep: input.nextProofStep ?? signal.nextProofStep,
                evidenceStrength:
                  input.evidenceStrength ?? signal.evidenceStrength,
                confidence: input.confidence ?? signal.confidence,
                notes: input.notes ?? signal.notes,
                signalName: input.signalName ?? signal.signalName,
                signalSummary: input.signalSummary ?? signal.signalSummary,
                displayValue: input.displayValue ?? signal.displayValue,
                timeWindow: input.timeWindow ?? signal.timeWindow,
              }
            : signal,
        ),
      };
    });
    return this.updateValueItem(valueItemId, { contributionClaims: claims });
  }

  listRepairActions(filters: RepairActionFilters = {}) {
    return this.repairActions
      .filter((action) => {
        if (filters.scopeType && action.scopeType !== filters.scopeType)
          return false;
        if (filters.scopeId && action.scopeId !== filters.scopeId) return false;
        if (filters.status && action.status !== filters.status) return false;
        if (!filters.includeResolved && action.status === 'resolved')
          return false;
        return true;
      })
      .map((action) => this.cloneRepairAction(action))
      .sort(
        (a, b) =>
          this.repairPriorityRank(a.priority) -
            this.repairPriorityRank(b.priority) ||
          b.updatedAt.localeCompare(a.updatedAt),
      );
  }

  createRepairAction(input: CreateRepairActionRequest) {
    const now = new Date().toISOString();
    const action: RepairAction = {
      id: `repair-action-${randomUUID()}`,
      scopeType: input.scopeType,
      scopeId: input.scopeId,
      issueType: input.issueType,
      title: input.title,
      description: input.description,
      recommendedNextStep: input.recommendedNextStep,
      status: input.ownerName ? 'assigned' : 'open',
      priority: input.priority ?? 'medium',
      ownerName: input.ownerName,
      dueDate: input.dueDate,
      createdAt: now,
      updatedAt: now,
      programId: input.programId,
      initiativeId: input.initiativeId,
      valueItemId: input.valueItemId,
      contributionClaimId: input.contributionClaimId,
      evidenceSignalId: input.evidenceSignalId,
      outcomeMetricId: input.outcomeMetricId,
      businessContext: input.businessContext,
      auditEvents: [
        this.newRepairAuditEvent('pending', 'created', {
          note: 'Governance repair action created.',
          actorName: input.actorName ?? this.currentUser().displayName,
          createdAt: now,
        }),
        ...(input.ownerName
          ? [
              this.newRepairAuditEvent('pending', 'assigned', {
                note: `Assigned owner: ${input.ownerName}.`,
                actorName: input.actorName ?? this.currentUser().displayName,
                createdAt: now,
              }),
            ]
          : []),
      ],
    };
    action.auditEvents = action.auditEvents.map((event) => ({
      ...event,
      actionId: action.id,
    }));
    this.repairActions.unshift(action);
    return this.cloneRepairAction(action);
  }

  updateRepairAction(id: string, input: UpdateRepairActionRequest) {
    const action = this.requireRepairAction(id);
    const previousStatus = action.status;
    const ownerChanged =
      input.ownerName !== undefined && input.ownerName !== action.ownerName;
    action.title = input.title ?? action.title;
    action.description = input.description ?? action.description;
    action.recommendedNextStep =
      input.recommendedNextStep ?? action.recommendedNextStep;
    action.priority = input.priority ?? action.priority;
    action.ownerName = input.ownerName ?? action.ownerName;
    action.dueDate = input.dueDate ?? action.dueDate;
    action.businessContext = input.businessContext ?? action.businessContext;
    action.status =
      input.status ??
      (ownerChanged && action.status === 'open' ? 'assigned' : action.status);
    if (action.status === 'resolved' && previousStatus !== 'resolved') {
      action.resolvedAt = new Date().toISOString();
    }
    if (action.status === 'reopened' && previousStatus !== 'reopened') {
      action.reopenedAt = new Date().toISOString();
      action.resolvedAt = undefined;
    }
    action.updatedAt = new Date().toISOString();

    if (ownerChanged) {
      this.pushRepairAuditEvent(action, 'assigned', {
        note:
          input.note ?? `Assigned owner: ${action.ownerName ?? 'Unassigned'}.`,
        actorName: input.actorName,
      });
    }
    if (previousStatus !== action.status) {
      this.pushRepairAuditEvent(action, this.eventForStatus(action.status), {
        note:
          input.note ??
          `Status changed from ${previousStatus} to ${action.status}.`,
        actorName: input.actorName,
      });
    }
    if (!ownerChanged && previousStatus === action.status && input.note) {
      this.pushRepairAuditEvent(action, 'review_recorded', {
        note: input.note,
        actorName: input.actorName,
      });
    }
    return this.cloneRepairAction(action);
  }

  recordRepairActionReview(id: string, input: RecordRepairActionReviewRequest) {
    const action = this.requireRepairAction(id);
    const previousStatus = action.status;
    action.status =
      input.status ??
      (action.status === 'resolved' ? action.status : 'in_review');
    if (action.status === 'resolved' && previousStatus !== 'resolved') {
      action.resolvedAt = new Date().toISOString();
    }
    action.updatedAt = new Date().toISOString();
    this.pushRepairAuditEvent(action, 'review_recorded', {
      note: input.note,
      actorName: input.actorName,
    });
    if (previousStatus !== action.status) {
      this.pushRepairAuditEvent(action, this.eventForStatus(action.status), {
        note: `Status changed from ${previousStatus} to ${action.status} after review.`,
        actorName: input.actorName,
      });
    }
    return this.cloneRepairAction(action);
  }

  appendRepairActionAuditEvent(
    actionId: string,
    event: Omit<RepairActionAuditEvent, 'id' | 'actionId' | 'createdAt'>,
  ) {
    const action = this.requireRepairAction(actionId);
    action.updatedAt = new Date().toISOString();
    this.pushRepairAuditEvent(action, event.eventType, {
      note: event.note,
      actorName: event.actorName,
    });
    return this.cloneRepairAction(action);
  }

  listCategories() {
    return this.categories;
  }

  createCategory(input: CreateValueTemplateCategoryRequest) {
    const now = new Date().toISOString();
    const category: ValueCategory = {
      id: `cat-${randomUUID()}`,
      categoryKey: slug(input.categoryName),
      categoryName: input.categoryName,
      shortName: input.shortName ?? input.categoryName,
      displayName: input.shortName ?? input.categoryName,
      description: input.description ?? '',
      colorToken: input.colorToken ?? '#0f8f84',
      iconKey: input.iconKey ?? 'target',
      sortOrder: this.categories.length + 1,
      isSeeded: false,
      createdAt: now,
      updatedAt: now,
    };
    this.categories.push(category);
    return category;
  }

  updateCategory(id: string, input: UpdateValueTemplateCategoryRequest) {
    const index = this.categories.findIndex((candidate) => candidate.id === id);
    if (index < 0) {
      throw new NotFoundException(`Category ${id} was not found.`);
    }
    const updated = {
      ...this.categories[index],
      categoryName: input.categoryName ?? this.categories[index].categoryName,
      categoryKey: input.categoryName
        ? slug(input.categoryName)
        : this.categories[index].categoryKey,
      shortName: input.shortName ?? this.categories[index].shortName,
      displayName: input.shortName ?? this.categories[index].displayName,
      description: input.description ?? this.categories[index].description,
      colorToken: input.colorToken ?? this.categories[index].colorToken,
      iconKey: input.iconKey ?? this.categories[index].iconKey,
      updatedAt: new Date().toISOString(),
    };
    this.categories[index] = updated;
    return updated;
  }

  listSubTypes(categoryId?: string) {
    return this.subTypes.filter(
      (subType) => !categoryId || subType.valueCategoryId === categoryId,
    );
  }

  createSubType(input: CreateValueTemplateSubtypeRequest) {
    if (
      !this.categories.some((category) => category.id === input.valueCategoryId)
    ) {
      throw new NotFoundException(
        `Category ${input.valueCategoryId} was not found.`,
      );
    }
    const now = new Date().toISOString();
    const subType: ValueSubType = {
      id: `sub-${randomUUID()}`,
      valueCategoryId: input.valueCategoryId,
      subtypeKey: slug(input.subtypeName),
      subtypeName: input.subtypeName,
      shortName: input.shortName ?? input.subtypeName,
      displayName: input.shortName ?? input.subtypeName,
      description: input.description ?? '',
      sortOrder:
        this.subTypes.filter(
          (candidate) => candidate.valueCategoryId === input.valueCategoryId,
        ).length + 1,
      isSeeded: false,
      createdAt: now,
      updatedAt: now,
    };
    this.subTypes.push(subType);
    return subType;
  }

  updateSubType(id: string, input: UpdateValueTemplateSubtypeRequest) {
    const index = this.subTypes.findIndex((candidate) => candidate.id === id);
    if (index < 0) {
      throw new NotFoundException(`Subtype ${id} was not found.`);
    }
    const updated = {
      ...this.subTypes[index],
      valueCategoryId:
        input.valueCategoryId ?? this.subTypes[index].valueCategoryId,
      subtypeName: input.subtypeName ?? this.subTypes[index].subtypeName,
      subtypeKey: input.subtypeName
        ? slug(input.subtypeName)
        : this.subTypes[index].subtypeKey,
      shortName: input.shortName ?? this.subTypes[index].shortName,
      displayName: input.shortName ?? this.subTypes[index].displayName,
      description: input.description ?? this.subTypes[index].description,
      updatedAt: new Date().toISOString(),
    };
    this.subTypes[index] = updated;
    return updated;
  }

  listTemplates(filters: TemplateFilters = {}) {
    return this.templates.filter((template) => {
      const matchesSearch =
        !filters.search ||
        `${template.templateName} ${template.shortLabel} ${template.defaultTitle} ${template.shortTitle ?? ''} ${template.displayTitle ?? ''} ${template.defaultOutcomeStatement} ${this.categoryName(template.valueCategoryId)} ${this.subtypeName(template.valueSubTypeId)} ${template.functionalScope} ${template.industryScope} ${template.suggestedKpiKeywords.join(' ')} ${(template.kpiTags ?? []).join(' ')} ${(template.suggestedKpis ?? []).map((kpi) => kpi.label).join(' ')}`
          .toLowerCase()
          .includes(filters.search.toLowerCase());
      return (
        matchesSearch &&
        (!filters.valueCategoryId ||
          template.valueCategoryId === filters.valueCategoryId) &&
        (!filters.valueSubTypeId ||
          template.valueSubTypeId === filters.valueSubTypeId) &&
        (!filters.kpiTag ||
          (template.kpiTags ?? []).includes(filters.kpiTag)) &&
        (!filters.measureStyle ||
          template.measureStyle === filters.measureStyle) &&
        (!filters.evidenceType ||
          template.evidenceType === filters.evidenceType) &&
        (!filters.source ||
          (filters.source === 'seeded'
            ? template.isSeeded !== false
            : template.isSeeded === false)) &&
        (!filters.onlySeeded || template.isSeeded !== false) &&
        (!filters.onlyCustom || template.isSeeded === false) &&
        (!filters.hasSuggestedKpis || (template.suggestedKpis?.length ?? 0) > 0)
      );
    });
  }

  createTemplate(input: CreateValueTemplateRequest) {
    const now = new Date().toISOString();
    const template: ValueTemplate = {
      id: `template-${randomUUID()}`,
      valueCategoryId: input.valueCategoryId,
      valueSubTypeId: input.valueSubTypeId,
      templateName: input.templateName ?? input.defaultTitle,
      shortLabel: input.shortLabel ?? input.shortTitle ?? input.defaultTitle,
      defaultTitle: input.defaultTitle,
      shortTitle: input.shortTitle ?? input.defaultTitle,
      displayTitle: input.shortTitle ?? input.defaultTitle,
      defaultOutcomeStatement: input.defaultOutcomeStatement,
      defaultDescription: input.defaultDescription ?? '',
      defaultQuantificationType:
        input.defaultQuantificationType ?? 'qualitative',
      defaultBeneficiaryType:
        input.defaultBeneficiaryType ?? 'internal_operations',
      impactTypes: input.impactTypes ?? ['Visibility'],
      evidenceType: input.evidenceType ?? 'Estimated',
      measureStyle: input.measureStyle ?? 'Partially Quantified',
      kpiTags: input.kpiTags ?? [],
      suggestedKpis: input.suggestedKpis ?? [],
      defaultNeedleMoverScore: input.defaultNeedleMoverScore ?? 6,
      suggestedKpiKeywords: input.suggestedKpiKeywords ?? input.kpiTags ?? [],
      industryScope: input.industryScope ?? 'custom',
      functionalScope: input.functionalScope ?? 'custom',
      isSeeded: false,
      isActive: true,
      version: 1,
      createdBy: this.currentUser().displayName,
      createdAt: now,
      updatedAt: now,
    };
    this.templates.push(template);
    return template;
  }

  updateTemplate(id: string, input: UpdateValueTemplateRequest) {
    const index = this.templates.findIndex((candidate) => candidate.id === id);
    if (index < 0) {
      throw new NotFoundException(`Template ${id} was not found.`);
    }
    const current = this.templates[index];
    const updated = {
      ...current,
      ...input,
      templateName: input.templateName ?? current.templateName,
      shortLabel: input.shortLabel ?? input.shortTitle ?? current.shortLabel,
      defaultTitle: input.defaultTitle ?? current.defaultTitle,
      shortTitle: input.shortTitle ?? current.shortTitle,
      displayTitle:
        input.shortTitle ?? input.defaultTitle ?? current.displayTitle,
      version: (current.version ?? 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    this.templates[index] = updated;
    return updated;
  }

  duplicateTemplate(id: string) {
    const template = this.findTemplate(id);
    return this.createTemplate({
      valueCategoryId: template.valueCategoryId,
      valueSubTypeId: template.valueSubTypeId,
      templateName: `${template.templateName} copy`,
      shortLabel: template.shortLabel,
      defaultTitle: template.defaultTitle,
      shortTitle: template.shortTitle ?? template.displayTitle,
      defaultOutcomeStatement: template.defaultOutcomeStatement,
      defaultDescription: template.defaultDescription,
      defaultQuantificationType: template.defaultQuantificationType,
      defaultBeneficiaryType: template.defaultBeneficiaryType,
      impactTypes: template.impactTypes,
      evidenceType: template.evidenceType,
      measureStyle: template.measureStyle,
      kpiTags: template.kpiTags,
      suggestedKpis: template.suggestedKpis,
      defaultNeedleMoverScore: template.defaultNeedleMoverScore,
      suggestedKpiKeywords: template.suggestedKpiKeywords,
      industryScope: template.industryScope,
      functionalScope: template.functionalScope,
    });
  }

  listKpis(search?: string) {
    return this.kpis.filter(
      (kpi) =>
        !search ||
        `${kpi.kpiName} ${kpi.description}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
  }

  listSavedViews() {
    return [...this.savedViews].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  createSavedView(input: {
    name: string;
    surfaceType: SavedViewSurfaceType;
    state: SavedCadenceView['state'];
  }) {
    const now = new Date().toISOString();
    const savedView: SavedCadenceView = {
      id: `saved-view-${randomUUID()}`,
      name: input.name,
      surfaceType: input.surfaceType,
      state: input.state,
      createdAt: now,
      updatedAt: now,
    };
    this.savedViews.unshift(savedView);
    return savedView;
  }

  updateSavedView(id: string, input: UpdateSavedViewRequest) {
    const index = this.savedViews.findIndex((view) => view.id === id);
    if (index < 0) {
      throw new NotFoundException(`Saved view ${id} was not found.`);
    }
    const next = {
      ...this.savedViews[index],
      ...input,
      state: input.state ?? this.savedViews[index].state,
      updatedAt: new Date().toISOString(),
    };
    this.savedViews[index] = next;
    return next;
  }

  deleteSavedView(id: string) {
    const index = this.savedViews.findIndex((view) => view.id === id);
    if (index < 0) {
      throw new NotFoundException(`Saved view ${id} was not found.`);
    }
    this.savedViews.splice(index, 1);
    return { success: true as const };
  }

  timeline(filters: TimelineFilters): TimelineResponse {
    const preset = normalizeTimelinePreset(filters);
    const storyWindow = resolveStoryWindow(filters);
    const fallbackWindow = this.defaultTimelineRange(preset, storyWindow);
    const startDate = filters.startDate ?? fallbackWindow.startDate;
    const endDate = filters.endDate ?? fallbackWindow.endDate;
    const minImpact = this.minimumImpact(filters.impactScore, preset);
    const programIds = this.programIdSetFromStoryFilters(filters);
    const programs = this.programs
      .filter((program) => !programIds || programIds.has(program.id))
      .filter(
        (program) =>
          !filters.businessAreaId ||
          program.businessAreaId === filters.businessAreaId ||
          this.initiatives.some(
            (initiative) =>
              initiative.programId === program.id &&
              initiative.businessAreaId === filters.businessAreaId,
          ),
      )
      .map((program) => {
        const initiatives = this.initiatives
          .filter((initiative) => initiative.programId === program.id)
          .filter(
            (initiative) =>
              !filters.businessAreaId ||
              initiative.businessAreaId === filters.businessAreaId,
          )
          .map((initiative) => ({
            ...this.enrichInitiative(initiative),
            valueMarkers: this.valueItems
              .filter((item) => item.initiativeId === initiative.id)
              .filter((item) => item.impactScore >= minImpact)
              .filter(
                (item) =>
                  !filters.valueCategoryId ||
                  item.valueCategoryId === filters.valueCategoryId,
              )
              .filter(
                (item) =>
                  !filters.confidence ||
                  item.confidenceLevel === filters.confidence,
              )
              .filter(
                (item) =>
                  item.startDate >= startDate && item.startDate <= endDate,
              )
              .filter((item) => this.matchesPreset(item, preset, storyWindow))
              .map((item) => this.toTimelineMarker(item, storyWindow)),
          }))
          .filter(
            (initiative) =>
              initiative.valueMarkers.length > 0 ||
              (!filters.valueCategoryId && preset === 'full'),
          );
        const impacts = initiatives.flatMap((initiative) =>
          initiative.valueMarkers.map((marker) => marker.impactScore),
        );
        return {
          ...program,
          initiatives,
          valueItemCount: impacts.length,
          averageImpactScore: this.average(impacts),
        };
      })
      .filter((program) => program.initiatives.length > 0);
    return {
      timeWindow: { startDate, endDate, view: filters.view ?? 'year' },
      preset,
      storyWindow,
      programs,
    };
  }

  dashboard(filters: DashboardFilters = {}): DashboardSummary {
    const preset = normalizeTimelinePreset(filters);
    const storyWindow = resolveStoryWindow(filters);
    const minImpact = this.minimumImpact(filters.impactScore, preset);
    const filteredItems = this.filterValueItems({
      businessAreaId: filters.businessAreaId,
      programId: filters.programId,
      programIds: this.programIdArray(filters),
      valueCategoryId: filters.valueCategoryId,
      impactScore: String(minImpact),
      confidence: filters.confidence,
      startDate: filters.startDate,
      endDate: filters.endDate,
    }).filter((item) => this.matchesPreset(item, preset, storyWindow));
    const markers = filteredItems.map((item) =>
      this.toTimelineMarker(item, storyWindow),
    );
    const visibleInitiativeIds = new Set(
      filteredItems.map((item) => item.initiativeId),
    );
    const visibleProgramIds = new Set(
      this.initiatives
        .filter((initiative) => visibleInitiativeIds.has(initiative.id))
        .map((initiative) => initiative.programId),
    );
    const scopedProgramIds = this.programIdSetFromStoryFilters(filters);
    const scopedInitiatives = this.initiatives
      .filter(
        (initiative) =>
          !scopedProgramIds || scopedProgramIds.has(initiative.programId),
      )
      .filter(
        (initiative) =>
          !filters.businessAreaId ||
          initiative.businessAreaId === filters.businessAreaId,
      )
      .filter(
        (initiative) =>
          visibleInitiativeIds.has(initiative.id) ||
          (preset === 'full' && !filters.valueCategoryId),
      );
    const scopedPrograms = this.programs
      .filter(
        (program) => !scopedProgramIds || scopedProgramIds.has(program.id),
      )
      .filter(
        (program) =>
          !filters.businessAreaId ||
          program.businessAreaId === filters.businessAreaId ||
          this.initiatives.some(
            (initiative) =>
              initiative.programId === program.id &&
              initiative.businessAreaId === filters.businessAreaId,
          ),
      )
      .filter(
        (program) =>
          visibleProgramIds.has(program.id) ||
          (preset === 'full' && !filters.valueCategoryId),
      );
    return {
      totals: {
        programCount: scopedPrograms.length,
        initiativeCount: scopedInitiatives.length,
        valueItemCount: filteredItems.length,
        averageImpactScore: this.average(
          filteredItems.map((item) => item.impactScore),
        ),
        highImpactCount: filteredItems.filter(
          (item) => item.impactScore >= NEEDLE_MOVER_HIGH_THRESHOLD,
        ).length,
      },
      storyWindow,
      recentValueItems: markers
        .filter((item) => item.timing === 'recent')
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .slice(0, 5),
      upcomingValueItems: markers
        .filter((item) => item.timing === 'upcoming')
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .slice(0, 5),
      categoryDistribution: this.categories
        .map((category) => {
          const items = filteredItems.filter(
            (item) => item.valueCategoryId === category.id,
          );
          return {
            categoryId: category.id,
            categoryName: category.categoryName,
            count: items.length,
            impactTotal: items.reduce(
              (total, item) => total + item.impactScore,
              0,
            ),
          };
        })
        .filter((row) => row.count > 0)
        .sort((a, b) => b.impactTotal - a.impactTotal),
      impactDistribution: scoreDistribution(
        filteredItems.map((item) => item.impactScore),
      ),
      topInitiatives: scopedInitiatives
        .map((initiative) =>
          this.enrichInitiativeWithItems(initiative, filteredItems),
        )
        .map((initiative) => ({
          id: initiative.id,
          title: initiative.title,
          valueItemCount: initiative.valueItemCount,
          averageImpactScore: initiative.averageImpactScore,
          businessAreaName:
            this.businessAreas.find(
              (area) => area.id === initiative.businessAreaId,
            )?.name ?? 'Unassigned',
        }))
        .sort((a, b) => b.averageImpactScore - a.averageImpactScore)
        .slice(0, 5),
      kpiAlignment: this.kpis
        .map((kpi) => ({
          kpiId: kpi.id,
          kpiName: kpi.kpiName,
          unitOfMeasure: kpi.unitOfMeasure,
          linkedValueItemCount: filteredItems.filter((item) =>
            item.kpiIds.includes(kpi.id),
          ).length,
          impactTotal: filteredItems
            .filter((item) => item.kpiIds.includes(kpi.id))
            .reduce((total, item) => total + item.impactScore, 0),
        }))
        .filter((row) => row.linkedValueItemCount > 0)
        .sort((a, b) => b.linkedValueItemCount - a.linkedValueItemCount),
    };
  }

  generateSuggestions(
    input: GenerateValueSuggestionsRequest,
  ): ValueSuggestion[] {
    return generateValueSuggestionsFromRequest(input, {
      templates: this.templates,
      categories: this.categories,
      subTypes: this.subTypes,
      kpis: this.kpis,
    });
  }

  private enrichProgram(program: Program) {
    const initiatives = this.initiatives.filter(
      (initiative) => initiative.programId === program.id,
    );
    const impacts = initiatives.flatMap((initiative) =>
      this.valueItems
        .filter((item) => item.initiativeId === initiative.id)
        .map((item) => item.impactScore),
    );
    return {
      ...program,
      valueItemCount: impacts.length,
      averageImpactScore: this.average(impacts),
    };
  }

  private findValueItem(id: string) {
    const item = this.valueItems.find((candidate) => candidate.id === id);
    if (!item) {
      throw new NotFoundException(`Value item ${id} was not found.`);
    }
    return this.withContributionClaims(item);
  }

  private updateContributionClaim(
    item: IncrementalValueItem,
    claimId: string,
    update: (claim: ValueItemContributionClaim) => ValueItemContributionClaim,
  ) {
    const claims = item.contributionClaims ?? [];
    if (!claims.some((claim) => claim.id === claimId)) {
      throw new NotFoundException(
        `Contribution claim ${claimId} was not found.`,
      );
    }
    return claims.map((claim) =>
      claim.id === claimId ? update(claim) : claim,
    );
  }

  private replaceContributionClaimRecords(
    valueItemId: string,
    claims: ValueItemContributionClaim[],
  ) {
    for (const [claimId, record] of this.contributionClaimRecords) {
      if (record.valueItemId === valueItemId) {
        this.contributionClaimRecords.delete(claimId);
      }
    }
    for (const [signalId, record] of this.evidenceSignalRecords) {
      if (record.valueItemId === valueItemId) {
        this.evidenceSignalRecords.delete(signalId);
      }
    }

    const normalized = normalizeContributionClaimsForValueItem(
      valueItemId,
      claims,
    );
    for (const record of normalized.contributionClaims) {
      this.contributionClaimRecords.set(record.claim.id, record);
    }
    for (const record of normalized.evidenceSignals) {
      this.evidenceSignalRecords.set(record.signal.id, record);
    }
  }

  private withContributionClaims(item: IncrementalValueItem) {
    return {
      ...item,
      contributionClaims: assembleContributionClaimsForValueItem(
        [...this.contributionClaimRecords.values()].filter(
          (record) => record.valueItemId === item.id,
        ),
        [...this.evidenceSignalRecords.values()].filter(
          (record) => record.valueItemId === item.id,
        ),
        item.contributionClaims ?? [],
      ),
    };
  }

  private seedRepairActions(): RepairAction[] {
    const now = '2026-05-03T12:00:00.000Z';
    const materialItem = this.valueItems.find(
      (item) => item.id === 'value-material-availability-work-release',
    );
    const materialClaim = materialItem?.contributionClaims?.[0];
    const workingCapitalItem = this.valueItems.find(
      (item) => item.id === 'value-working-capital-forecast',
    );
    const workingCapitalClaim = workingCapitalItem?.contributionClaims?.[0];
    const machineItem = this.valueItems.find(
      (item) => item.id === 'value-predictive-alert-validation',
    );
    const machineClaim = machineItem?.contributionClaims?.[0];
    const seeds: Array<Omit<RepairAction, 'auditEvents'>> = [];

    if (materialItem && materialClaim) {
      seeds.push({
        id: 'repair-action-material-release-evidence',
        scopeType: 'contribution_claim',
        scopeId: materialClaim.id,
        issueType: 'weak_evidence',
        title:
          'Strengthen material availability evidence before leadership review',
        description:
          'The schedule-adherence benefit story has a useful control signal, but it still needs measured material availability proof before it is safe to brief as realized value.',
        recommendedNextStep:
          'Attach material availability evidence from the next work-release readiness review and record whether attribution remains contributing.',
        status: 'assigned',
        priority: 'high',
        ownerName: 'Supply readiness lead',
        dueDate: '2026-05-30',
        createdAt: now,
        updatedAt: now,
        programId: 'program-material-readiness',
        initiativeId: materialItem.initiativeId,
        valueItemId: materialItem.id,
        contributionClaimId: materialClaim.id,
        evidenceSignalId: materialClaim.evidenceSignals?.[0]?.id,
        outcomeMetricId: materialClaim.outcomeMetricId,
        businessContext: 'Material Readiness / Schedule Adherence',
      });
    }

    if (workingCapitalItem && workingCapitalClaim) {
      seeds.push({
        id: 'repair-action-working-capital-finance-validation',
        scopeType: 'contribution_claim',
        scopeId: workingCapitalClaim.id,
        issueType: 'forecast_needs_validation',
        title: 'Validate working-capital forecast with Finance',
        description:
          'The working-capital release story includes a forecasted financial value. It should stay out of executive-ready benefit language until Finance validates the release mechanism.',
        recommendedNextStep:
          'Record Finance review notes, keep the claim forecasted, and only resolve once the financial validation caveat is addressed.',
        status: 'open',
        priority: 'executive_attention',
        dueDate: '2026-06-15',
        createdAt: now,
        updatedAt: now,
        programId: 'program-mrb-bfe-working-capital',
        initiativeId: workingCapitalItem.initiativeId,
        valueItemId: workingCapitalItem.id,
        contributionClaimId: workingCapitalClaim.id,
        evidenceSignalId: workingCapitalClaim.evidenceSignals?.[0]?.id,
        outcomeMetricId: workingCapitalClaim.outcomeMetricId,
        businessContext: 'MRB, BFE, and Working Capital Readiness',
      });
    }

    if (machineItem && machineClaim) {
      seeds.push({
        id: 'repair-action-machine-visibility-review-refresh',
        scopeType: 'evidence_signal',
        scopeId: machineClaim.evidenceSignals?.[0]?.id ?? machineClaim.id,
        issueType: 'stale_review',
        title: 'Refresh machine-readiness review evidence',
        description:
          'Machine-readiness proof is useful, but stale review timing weakens the OEE and downtime story for the next executive readout.',
        recommendedNextStep:
          'Record a fresh operations review and update the evidence source window before marking the story ready for executive use.',
        status: 'reopened',
        priority: 'medium',
        ownerName: 'Operations technology lead',
        dueDate: '2026-05-20',
        reopenedAt: '2026-05-03T12:00:00.000Z',
        createdAt: '2026-04-15T12:00:00.000Z',
        updatedAt: now,
        programId: 'program-ops-tech-machine-visibility',
        initiativeId: machineItem.initiativeId,
        valueItemId: machineItem.id,
        contributionClaimId: machineClaim.id,
        evidenceSignalId: machineClaim.evidenceSignals?.[0]?.id,
        outcomeMetricId: machineClaim.outcomeMetricId,
        businessContext: 'Factory Machine Readiness / OEE',
      });
    }

    return seeds.map((seed) => ({
      ...seed,
      auditEvents: [
        this.newRepairAuditEvent(seed.id, 'created', {
          note: 'Seeded governance action for demo value-story review.',
          actorName: 'OutcomeLine seed',
          createdAt: seed.createdAt,
        }),
        ...(seed.status === 'assigned'
          ? [
              this.newRepairAuditEvent(seed.id, 'assigned', {
                note: `Assigned owner: ${seed.ownerName}.`,
                actorName: 'OutcomeLine seed',
                createdAt: seed.updatedAt,
              }),
            ]
          : []),
        ...(seed.status === 'reopened'
          ? [
              this.newRepairAuditEvent(seed.id, 'reopened', {
                note: 'Reopened for follow-up after evidence aged past the review window.',
                actorName: 'OutcomeLine seed',
                createdAt: seed.updatedAt,
              }),
            ]
          : []),
      ],
    }));
  }

  private requireRepairAction(id: string) {
    const action = this.repairActions.find((candidate) => candidate.id === id);
    if (!action) {
      throw new NotFoundException(`Repair action ${id} was not found.`);
    }
    return action;
  }

  private cloneRepairAction(action: RepairAction): RepairAction {
    return structuredClone(action);
  }

  private pushRepairAuditEvent(
    action: RepairAction,
    eventType: RepairActionAuditEventType,
    options: { note?: string; actorName?: string; createdAt?: string } = {},
  ) {
    action.auditEvents.push(
      this.newRepairAuditEvent(action.id, eventType, options),
    );
  }

  private newRepairAuditEvent(
    actionId: string,
    eventType: RepairActionAuditEventType,
    options: { note?: string; actorName?: string; createdAt?: string } = {},
  ): RepairActionAuditEvent {
    return {
      id: `repair-audit-${randomUUID()}`,
      actionId,
      eventType,
      note: options.note,
      actorName: options.actorName ?? this.currentUser().displayName,
      createdAt: options.createdAt ?? new Date().toISOString(),
    };
  }

  private eventForStatus(
    status: RepairAction['status'],
  ): RepairActionAuditEventType {
    if (status === 'resolved') return 'resolved';
    if (status === 'reopened') return 'reopened';
    return 'status_changed';
  }

  private repairPriorityRank(priority: RepairAction['priority']) {
    return {
      executive_attention: 0,
      high: 1,
      medium: 2,
      low: 3,
    }[priority];
  }

  private enrichInitiative(initiative: Initiative): Initiative {
    const items = this.valueItems.filter(
      (item) => item.initiativeId === initiative.id,
    );
    return this.enrichInitiativeWithItems(initiative, items);
  }

  private enrichInitiativeWithItems(
    initiative: Initiative,
    items: IncrementalValueItem[],
  ): Initiative {
    const initiativeItems = items.filter(
      (item) => item.initiativeId === initiative.id,
    );
    return {
      ...initiative,
      valueItemCount: initiativeItems.length,
      averageImpactScore: this.average(
        initiativeItems.map((item) => item.impactScore),
      ),
    };
  }

  private enrichValueItem(item: IncrementalValueItem) {
    return {
      ...item,
      linkedKPIs: this.kpis.filter((kpi) => item.kpiIds.includes(kpi.id)),
      valueCategory: this.categories.find(
        (category) => category.id === item.valueCategoryId,
      ),
      valueSubType: this.subTypes.find(
        (subType) => subType.id === item.valueSubTypeId,
      ),
      initiative: this.initiatives.find(
        (initiative) => initiative.id === item.initiativeId,
      ),
    };
  }

  private toTimelineMarker(
    item: IncrementalValueItem,
    storyWindow = resolveStoryWindow(),
  ): TimelineMarker {
    const itemWithClaims = this.withContributionClaims(item);
    const category = this.categories.find(
      (candidate) => candidate.id === itemWithClaims.valueCategoryId,
    );
    return {
      id: itemWithClaims.id,
      title: itemWithClaims.title,
      outcomeStatement: itemWithClaims.outcomeStatement,
      technicalInputSummary: itemWithClaims.technicalInputSummary,
      startDate: itemWithClaims.startDate,
      endDate: itemWithClaims.endDate,
      impactScore: itemWithClaims.impactScore,
      impactLabel: itemWithClaims.impactLabel,
      valueCategoryId: itemWithClaims.valueCategoryId,
      valueCategoryName: category?.categoryName ?? 'Unassigned',
      quantificationType: itemWithClaims.quantificationType,
      confidenceLevel: itemWithClaims.confidenceLevel,
      beneficiaryType: itemWithClaims.beneficiaryType,
      evidenceSummary: itemWithClaims.evidenceSummary,
      notes: itemWithClaims.notes,
      updatedAt: itemWithClaims.updatedAt,
      sourceTemplateTitle: itemWithClaims.sourceTemplateTitle,
      kpis: this.kpis.filter((kpi) => itemWithClaims.kpiIds.includes(kpi.id)),
      contributionClaims: itemWithClaims.contributionClaims,
      timing: classifyValueTiming(itemWithClaims.startDate, storyWindow),
    };
  }

  private filterValueItems(filters: ValueItemFilters = {}) {
    const programIds = this.programIdSet(filters);
    return this.valueItems
      .filter(
        (item) =>
          !filters.initiativeId || item.initiativeId === filters.initiativeId,
      )
      .filter(
        (item) =>
          !filters.valueCategoryId ||
          item.valueCategoryId === filters.valueCategoryId,
      )
      .filter(
        (item) =>
          !filters.impactScore ||
          item.impactScore >= Number(filters.impactScore),
      )
      .filter(
        (item) =>
          !filters.confidence || item.confidenceLevel === filters.confidence,
      )
      .filter(
        (item) => !filters.startDate || item.startDate >= filters.startDate,
      )
      .filter((item) => !filters.endDate || item.startDate <= filters.endDate)
      .filter((item) => {
        const initiative = this.initiatives.find(
          (candidate) => candidate.id === item.initiativeId,
        );
        return (
          (!filters.businessAreaId ||
            initiative?.businessAreaId === filters.businessAreaId) &&
          (!programIds ||
            (initiative?.programId
              ? programIds.has(initiative.programId)
              : false))
        );
      });
  }

  private programIdArray(filters: {
    programId?: string;
    programIds?: string | string[];
  }) {
    return Array.from(
      new Set(
        [
          ...(Array.isArray(filters.programIds)
            ? filters.programIds
            : (filters.programIds?.split(',') ?? [])),
          filters.programId,
        ]
          .map((value) => value?.trim())
          .filter(Boolean) as string[],
      ),
    );
  }

  private programIdSet(filters: { programId?: string; programIds?: string[] }) {
    const ids = Array.from(
      new Set(
        [...(filters.programIds ?? []), filters.programId].filter(
          Boolean,
        ) as string[],
      ),
    );
    return ids.length ? new Set(ids) : undefined;
  }

  private programIdSetFromStoryFilters(filters: {
    programId?: string;
    programIds?: string;
  }) {
    const ids = this.programIdArray(filters);
    return ids.length ? new Set(ids) : undefined;
  }

  private matchesPreset(
    item: IncrementalValueItem,
    preset: TimelinePreset,
    storyWindow: StoryWindowDefinition,
  ) {
    const timing = classifyValueTiming(item.startDate, storyWindow);
    if (preset === 'recent_wins') {
      return timing === 'recent';
    }
    if (preset === 'upcoming') {
      return timing === 'upcoming';
    }
    return true;
  }

  private defaultTimelineRange(
    preset: TimelinePreset,
    storyWindow: StoryWindowDefinition,
  ) {
    if (preset === 'recent_wins') {
      return {
        startDate: storyWindow.recentStartDate,
        endDate: storyWindow.recentEndDate,
      };
    }
    if (preset === 'upcoming') {
      return {
        startDate: storyWindow.upcomingStartDate,
        endDate: storyWindow.upcomingEndDate,
      };
    }
    return {
      startDate: this.addYears(storyWindow.today, -1),
      endDate: this.addYears(storyWindow.today, 3),
    };
  }

  private minimumImpact(
    impactScore: string | undefined,
    preset: TimelinePreset,
  ) {
    return Math.max(
      Number(impactScore ?? NEEDLE_MOVER_MIN),
      preset === 'presentation' || preset === 'value_focus'
        ? NEEDLE_MOVER_PRESENTATION_THRESHOLD
        : NEEDLE_MOVER_MIN,
    );
  }

  private average(values: number[]) {
    return values.length
      ? Math.round(
          (values.reduce((total, value) => total + value, 0) / values.length) *
            10,
        ) / 10
      : 0;
  }

  private addYears(date: string, years: number) {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCFullYear(value.getUTCFullYear() + years);
    return value.toISOString().slice(0, 10);
  }

  private findTemplate(id: string) {
    const template = this.templates.find((candidate) => candidate.id === id);
    if (!template) {
      throw new NotFoundException(`Template ${id} was not found.`);
    }
    return template;
  }

  private kpiIdsForTemplate(template: ValueTemplate) {
    const explicit = (template.suggestedKpis ?? [])
      .map((suggested) => suggested.id)
      .filter(Boolean) as string[];
    if (explicit.length) {
      return explicit;
    }
    const keywordText =
      `${template.suggestedKpiKeywords.join(' ')} ${(template.kpiTags ?? []).join(' ')}`.toLowerCase();
    return this.kpis
      .filter((kpi) =>
        kpi.kpiName
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .some((word) => word.length > 3 && keywordText.includes(word)),
      )
      .slice(0, 3)
      .map((kpi) => kpi.id);
  }

  private suggestContributionClaimsForInput(input: CreateValueItemRequest) {
    const category = this.categories.find(
      (candidate) => candidate.id === input.valueCategoryId,
    );
    const subType = this.subTypes.find(
      (candidate) => candidate.id === input.valueSubTypeId,
    );
    const template = input.sourceTemplateId
      ? this.templates.find(
          (candidate) => candidate.id === input.sourceTemplateId,
        )
      : undefined;
    const initiative = this.initiatives.find(
      (candidate) => candidate.id === input.initiativeId,
    );
    const program = initiative
      ? this.programs.find((candidate) => candidate.id === initiative.programId)
      : undefined;
    const suggestion = suggestOutcomeContributionFromValueItem(
      {
        title: input.title,
        outcomeStatement: input.outcomeStatement,
        technicalInputSummary: input.technicalInputSummary,
        valueCategoryName: category?.categoryName,
        valueSubTypeName: subType?.subtypeName,
        templateName: template?.templateName,
        kpiNames: (input.kpiIds ?? [])
          .map((kpiId) => this.kpis.find((kpi) => kpi.id === kpiId)?.kpiName)
          .filter((name): name is string => Boolean(name)),
      },
      {
        programName: program?.name,
        programObjective: program?.objective,
        programBusinessAreaName: this.businessAreas.find(
          (area) => area.id === program?.businessAreaId,
        )?.name,
      },
      {
        initiativeTitle: initiative?.title,
        initiativeDescription: initiative?.description,
      },
    );
    const outcome = suggestion.likelyBusinessOutcomeMetrics[0];
    if (!outcome) {
      return [];
    }
    return [
      createContributionClaimDraft({
        initiativeId: input.initiativeId,
        outcomeMetricId: outcome.id,
        leadingIndicatorIds: suggestion.likelyLeadingIndicators
          .slice(0, 2)
          .map((indicator) => indicator.id),
        contributionType: suggestion.defaultContributionType,
        attributionStrength: suggestion.defaultAttributionStrength,
        realizationStatus: 'hypothesized',
        confidence: input.confidenceLevel ?? 'medium',
        claimSummary: suggestion.suggestedClaimSummary,
        valueHypothesis: suggestion.suggestedValueHypothesis,
        leadershipInterpretation: suggestion.suggestedLeadershipInterpretation,
        reviewCadence: suggestion.suggestedReviewCadence,
        nextReviewDate: nextReviewDate(
          input.startDate,
          suggestion.suggestedReviewCadence,
        ),
        reviewOwner: program?.ownerName ?? initiative?.sponsorName,
        evidenceSignalIds: [],
      }),
    ];
  }

  private categoryName(categoryId: string) {
    return (
      this.categories.find((category) => category.id === categoryId)
        ?.categoryName ?? ''
    );
  }

  private subtypeName(subtypeId: string) {
    return (
      this.subTypes.find((subType) => subType.id === subtypeId)?.subtypeName ??
      ''
    );
  }
}

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\//g, ' ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function scoreDistribution(scores: number[]) {
  const bands = [
    { impactScore: 0, min: 0, max: 2.5 },
    { impactScore: 2.5, min: 2.5, max: 5 },
    { impactScore: 5, min: 5, max: 7 },
    { impactScore: 7, min: 7, max: 9 },
    { impactScore: 9, min: 9, max: 10.1 },
  ];
  return bands.map((band) => ({
    impactScore: band.impactScore,
    count: scores.filter((score) => score >= band.min && score < band.max)
      .length,
  }));
}

function nextReviewDate(startDate: string, cadence?: string) {
  const date = new Date(
    `${startDate || new Date().toISOString().slice(0, 10)}T00:00:00Z`,
  );
  const days = cadence === 'quarterly' ? 90 : cadence === 'weekly' ? 7 : 30;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
