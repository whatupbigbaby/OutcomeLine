import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AddEvidenceSignalRequest,
  BenefitTrendSummary,
  BenefitSummary,
  ConfidenceLevel,
  CreateRepairActionRequest,
  GenerateValueSuggestionsRequest,
  IncrementalValueItem,
  Initiative,
  PatchContributionClaimReviewRequest,
  PatchEvidenceSignalRequest,
  OutcomeMappingResponse,
  ProgramDetailResponse,
  ProgramKpiRollup,
  RecordRepairActionReviewRequest,
  RepairActionFilters,
  TimelineMarker,
  UpdateRepairActionRequest,
  ValueSuggestion,
  ValueCategory,
  Kpi,
  OutcomeContributionSuggestion,
  OutcomeContributionSuggestionInput,
} from '@value-trak/types';
import {
  classifyValueTiming,
  generateValueSuggestionsFromRequest,
  resolveStoryWindow,
  suggestOutcomeContributionFromValueItem,
} from '@value-trak/types';
import {
  VALUE_TRAK_REPOSITORY,
  type InitiativeFilters,
  type TemplateFilters,
  type DashboardFilters,
  type TimelineFilters,
  type ValueItemFilters,
  type ValueTrakRepository,
} from './repositories/value-trak.repository';
import type {
  CreateInitiativeDto,
  CreateProgramDto,
  CreateSavedViewDto,
  CreateValueItemFromTemplateDto,
  CreateValueItemDto,
  CreateValueTemplateCategoryDto,
  CreateValueTemplateDto,
  CreateValueTemplateSubtypeDto,
  UpdateInitiativeDto,
  UpdateProgramDto,
  UpdateSavedViewDto,
  UpdateValueItemDto,
  UpdateValueTemplateCategoryDto,
  UpdateValueTemplateDto,
  UpdateValueTemplateSubtypeDto,
} from './value-trak.dto';
import { buildOutcomeMapping } from './outcome-mapping';
import { buildBenefitSummary } from './benefits-summary';
import { buildBenefitTrendSummary } from './benefit-trends';

@Injectable()
export class ValueTrakService {
  constructor(
    @Inject(VALUE_TRAK_REPOSITORY)
    private readonly repository: ValueTrakRepository,
  ) {}

  repositoryMode() {
    return this.repository.mode;
  }

  login(email: string) {
    return this.repository.login(email);
  }

  currentUser() {
    return this.repository.currentUser();
  }

  listBusinessAreas() {
    return this.repository.listBusinessAreas();
  }

  listPrograms() {
    return this.repository.listPrograms();
  }

  async getProgramDetail(id: string): Promise<ProgramDetailResponse> {
    const [programs, initiatives, valueItems, categories] = await Promise.all([
      this.repository.listPrograms(),
      this.repository.listInitiatives({ programIds: [id] }),
      this.repository.listValueItems({ programIds: [id] }),
      this.repository.listCategories(),
    ]);
    const program = programs.find((candidate) => candidate.id === id);
    if (!program) {
      throw new NotFoundException(`Program ${id} was not found.`);
    }
    const storyWindow = resolveStoryWindow();
    const initiativeById = new Map(initiatives.map((item) => [item.id, item]));
    const markerByValueItem = new Map(
      valueItems.map((item) => [
        item.id,
        this.toProgramMarker(item, categories, storyWindow),
      ]),
    );
    const timelineInitiatives = initiatives.map((initiative) => ({
      ...initiative,
      valueMarkers: valueItems
        .filter((item) => item.initiativeId === initiative.id)
        .map((item) => markerByValueItem.get(item.id)!)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    }));
    const delivered = valueItems.filter(
      (item) => classifyValueTiming(item.startDate, storyWindow) === 'recent',
    );
    const upcoming = valueItems.filter(
      (item) => classifyValueTiming(item.startDate, storyWindow) === 'upcoming',
    );
    const atRisk = valueItems.filter((item) => {
      const initiative = initiativeById.get(item.initiativeId);
      return (
        item.confidenceLevel === 'low' ||
        initiative?.status === 'on_hold' ||
        initiative?.status === 'cancelled'
      );
    });
    const impactAverage = this.average(
      valueItems.map((item) => item.impactScore),
    );
    const realizedImpactTotal = delivered.reduce(
      (total, item) => total + item.impactScore,
      0,
    );
    const forecastImpactTotal = upcoming.reduce(
      (total, item) => total + item.impactScore,
      0,
    );
    const kpiRollups = this.programKpiRollups(valueItems, markerByValueItem);
    return {
      program: {
        ...program,
        initiatives: timelineInitiatives,
        valueItemCount: valueItems.length,
        averageImpactScore: impactAverage,
      },
      rollup: {
        totalInitiatives: initiatives.length,
        activeInitiatives: initiatives.filter(
          (initiative) => initiative.status === 'in_progress',
        ).length,
        childInitiatives: initiatives.filter(
          (initiative) => !!initiative.parentInitiativeId,
        ).length,
        incrementalValueItems: valueItems.length,
        deliveredValueItems: delivered.length,
        upcomingValueItems: upcoming.length,
        atRiskValueItems: atRisk.length,
        averageImpactScore: impactAverage,
        kpiMeasuresImpacted: kpiRollups.length,
        realizedImpactTotal: Math.round(realizedImpactTotal * 10) / 10,
        forecastImpactTotal: Math.round(forecastImpactTotal * 10) / 10,
      },
      kpiRollups,
      valueCategoryRollups: categories
        .map((category) => {
          const scopedItems = valueItems.filter(
            (item) => item.valueCategoryId === category.id,
          );
          return {
            categoryId: category.id,
            categoryName: category.categoryName,
            count: scopedItems.length,
            deliveredCount: scopedItems.filter(
              (item) =>
                classifyValueTiming(item.startDate, storyWindow) === 'recent',
            ).length,
            upcomingCount: scopedItems.filter(
              (item) =>
                classifyValueTiming(item.startDate, storyWindow) === 'upcoming',
            ).length,
            impactTotal: scopedItems.reduce(
              (total, item) => total + item.impactScore,
              0,
            ),
          };
        })
        .filter((rollup) => rollup.count > 0)
        .sort((a, b) => b.impactTotal - a.impactTotal),
      recentDeliveredValueItems: delivered
        .map((item) => markerByValueItem.get(item.id)!)
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .slice(0, 8),
      upcomingValueItems: upcoming
        .map((item) => markerByValueItem.get(item.id)!)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .slice(0, 8),
    };
  }

  createProgram(input: CreateProgramDto) {
    return this.repository.createProgram(input);
  }

  updateProgram(id: string, input: UpdateProgramDto) {
    return this.repository.updateProgram(id, input);
  }

  listInitiatives(filters: InitiativeFilters = {}) {
    return this.repository.listInitiatives(filters);
  }

  getInitiative(id: string) {
    return this.repository.getInitiative(id);
  }

  createInitiative(input: CreateInitiativeDto) {
    return this.validateAndCreateInitiative(input);
  }

  updateInitiative(id: string, input: UpdateInitiativeDto) {
    return this.validateAndUpdateInitiative(id, input);
  }

  listValueItems(filters: ValueItemFilters = {}) {
    return this.repository.listValueItems(filters);
  }

  async createValueItem(input: CreateValueItemDto) {
    await this.validateValueItemDraft(input, {
      sourceTemplateIdProvided: input.sourceTemplateId !== undefined,
    });
    return this.repository.createValueItem(input);
  }

  async createValueItemFromTemplate(
    templateId: string,
    input: CreateValueItemFromTemplateDto,
  ) {
    await this.validateValueItemFromTemplateDraft(templateId, input);
    return this.repository.createValueItemFromTemplate(templateId, input);
  }

  async updateValueItem(id: string, input: UpdateValueItemDto) {
    const current = (await this.repository.listValueItems()).find(
      (candidate) => candidate.id === id,
    );
    if (!current) {
      throw new NotFoundException(`Value item ${id} was not found.`);
    }
    const next = {
      initiativeId: input.initiativeId ?? current.initiativeId,
      sourceTemplateId:
        input.sourceTemplateId === undefined
          ? current.sourceTemplateId
          : input.sourceTemplateId,
      valueCategoryId: input.valueCategoryId ?? current.valueCategoryId,
      valueSubTypeId:
        input.valueSubTypeId === undefined
          ? current.valueSubTypeId
          : input.valueSubTypeId,
      impactScore: input.impactScore ?? current.impactScore,
      startDate: input.startDate ?? current.startDate,
      endDate:
        input.endDate === undefined ? (current.endDate ?? null) : input.endDate,
      isPointInTime: input.isPointInTime ?? current.isPointInTime,
      kpiIds: input.kpiIds ?? current.kpiIds,
    };
    await this.validateValueItemDraft(next, {
      sourceTemplateIdProvided: input.sourceTemplateId !== undefined,
    });
    return this.repository.updateValueItem(id, input);
  }

  listRepairActions(filters: RepairActionFilters = {}) {
    return this.repository.listRepairActions(filters);
  }

  createRepairAction(input: CreateRepairActionRequest) {
    return this.repository.createRepairAction(input);
  }

  updateRepairAction(id: string, input: UpdateRepairActionRequest) {
    return this.repository.updateRepairAction(id, input);
  }

  recordRepairActionReview(id: string, input: RecordRepairActionReviewRequest) {
    return this.repository.recordRepairActionReview(id, input);
  }

  async patchContributionClaimReview(
    valueItemId: string,
    claimId: string,
    input: PatchContributionClaimReviewRequest,
  ) {
    const item = await this.repository.patchContributionClaimReview(
      valueItemId,
      claimId,
      input,
    );
    if (input.repairActionId) {
      await this.repository.appendRepairActionAuditEvent(input.repairActionId, {
        eventType: 'claim_updated',
        note:
          input.auditNote ??
          input.reviewNotes ??
          'Contribution claim review updated from Roadmap Value Governance.',
        actorName: input.actorName ?? (await this.currentUser()).displayName,
      });
    }
    return item;
  }

  async addEvidenceSignal(
    valueItemId: string,
    claimId: string,
    input: AddEvidenceSignalRequest,
  ) {
    const item = await this.repository.addEvidenceSignal(
      valueItemId,
      claimId,
      input,
    );
    if (input.repairActionId) {
      await this.repository.appendRepairActionAuditEvent(input.repairActionId, {
        eventType: 'evidence_added',
        note: input.auditNote ?? `Evidence added: ${input.signalName}.`,
        actorName: input.actorName ?? (await this.currentUser()).displayName,
      });
    }
    return item;
  }

  async patchEvidenceSignal(
    valueItemId: string,
    claimId: string,
    evidenceSignalId: string,
    input: PatchEvidenceSignalRequest,
  ) {
    const item = await this.repository.patchEvidenceSignal(
      valueItemId,
      claimId,
      evidenceSignalId,
      input,
    );
    if (input.repairActionId) {
      await this.repository.appendRepairActionAuditEvent(input.repairActionId, {
        eventType: 'evidence_added',
        note:
          input.auditNote ??
          input.notes ??
          'Evidence signal updated from Roadmap Value Governance.',
        actorName: input.actorName ?? (await this.currentUser()).displayName,
      });
    }
    return item;
  }

  listCategories() {
    return this.repository.listCategories();
  }

  createCategory(input: CreateValueTemplateCategoryDto) {
    return this.repository.createCategory(input);
  }

  updateCategory(id: string, input: UpdateValueTemplateCategoryDto) {
    return this.repository.updateCategory(id, input);
  }

  listSubTypes(categoryId?: string) {
    return this.repository.listSubTypes(categoryId);
  }

  createSubType(input: CreateValueTemplateSubtypeDto) {
    return this.repository.createSubType(input);
  }

  updateSubType(id: string, input: UpdateValueTemplateSubtypeDto) {
    return this.repository.updateSubType(id, input);
  }

  listTemplates(filters: TemplateFilters = {}) {
    return this.repository.listTemplates(filters);
  }

  createTemplate(input: CreateValueTemplateDto) {
    return this.repository.createTemplate(input);
  }

  updateTemplate(id: string, input: UpdateValueTemplateDto) {
    return this.repository.updateTemplate(id, input);
  }

  duplicateTemplate(id: string) {
    return this.repository.duplicateTemplate(id);
  }

  listKpis(search?: string) {
    return this.repository.listKpis(search);
  }

  timeline(filters: TimelineFilters) {
    return this.repository.timeline(filters);
  }

  dashboard(filters: DashboardFilters = {}) {
    return this.repository.dashboard(filters);
  }

  async outcomeMapping(): Promise<OutcomeMappingResponse> {
    const [programs, initiatives, valueItems, templates] = await Promise.all([
      this.repository.listPrograms(),
      this.repository.listInitiatives(),
      this.repository.listValueItems(),
      this.repository.listTemplates(),
    ]);
    return buildOutcomeMapping({
      programs,
      initiatives,
      valueItems,
      templates,
    });
  }

  async benefitSummary(): Promise<BenefitSummary> {
    const [programs, initiatives, valueItems, templates] = await Promise.all([
      this.repository.listPrograms(),
      this.repository.listInitiatives(),
      this.repository.listValueItems(),
      this.repository.listTemplates(),
    ]);
    return buildBenefitSummary({
      programs,
      initiatives,
      valueItems,
      templates,
    });
  }

  async benefitTrends(): Promise<BenefitTrendSummary> {
    const [programs, initiatives, valueItems, categories, subTypes, kpis] =
      await Promise.all([
        this.repository.listPrograms(),
        this.repository.listInitiatives(),
        this.repository.listValueItems(),
        this.repository.listCategories(),
        this.repository.listSubTypes(),
        this.repository.listKpis(),
      ]);
    return buildBenefitTrendSummary({
      programs,
      initiatives,
      valueItems,
      categories,
      subTypes,
      kpis,
    });
  }

  async suggestValueItemOutcomeMapping(
    input: OutcomeContributionSuggestionInput,
  ): Promise<OutcomeContributionSuggestion> {
    const [
      programs,
      initiatives,
      businessAreas,
      categories,
      subTypes,
      templates,
    ] = await Promise.all([
      this.repository.listPrograms(),
      this.repository.listInitiatives(),
      this.repository.listBusinessAreas(),
      this.repository.listCategories(),
      this.repository.listSubTypes(),
      this.repository.listTemplates(),
    ]);
    const initiative = input.initiativeId
      ? initiatives.find((candidate) => candidate.id === input.initiativeId)
      : undefined;
    const parentInitiative = input.parentInitiativeId
      ? initiatives.find(
          (candidate) => candidate.id === input.parentInitiativeId,
        )
      : undefined;
    const program = input.programId
      ? programs.find((candidate) => candidate.id === input.programId)
      : initiative
        ? programs.find((candidate) => candidate.id === initiative.programId)
        : undefined;
    const template = input.sourceTemplateId
      ? templates.find((candidate) => candidate.id === input.sourceTemplateId)
      : undefined;
    const category = input.valueCategoryId
      ? categories.find((candidate) => candidate.id === input.valueCategoryId)
      : undefined;
    const subType = input.valueSubTypeId
      ? subTypes.find((candidate) => candidate.id === input.valueSubTypeId)
      : undefined;

    return suggestOutcomeContributionFromValueItem({
      ...input,
      title: input.title,
      outcomeStatement: input.outcomeStatement ?? input.description,
      technicalInputSummary: input.technicalInputSummary ?? input.description,
      valueCategoryName: input.valueCategoryName ?? category?.categoryName,
      valueSubTypeName: input.valueSubTypeName ?? subType?.subtypeName,
      templateName: input.templateName ?? template?.templateName,
      kpiNames: input.kpiNames ?? [],
      programName: input.programName ?? program?.name,
      programObjective: input.programObjective ?? program?.objective,
      programBusinessAreaName:
        input.programBusinessAreaName ??
        businessAreas.find(
          (candidate) => candidate.id === program?.businessAreaId,
        )?.name,
      initiativeTitle:
        input.initiativeTitle ?? initiative?.title ?? parentInitiative?.title,
      initiativeDescription:
        input.initiativeDescription ??
        initiative?.description ??
        parentInitiative?.description,
    });
  }

  listSavedViews() {
    return this.repository.listSavedViews();
  }

  createSavedView(input: CreateSavedViewDto) {
    return this.repository.createSavedView(input);
  }

  updateSavedView(id: string, input: UpdateSavedViewDto) {
    return this.repository.updateSavedView(id, input);
  }

  deleteSavedView(id: string) {
    return this.repository.deleteSavedView(id);
  }

  async generateSuggestions(
    input: GenerateValueSuggestionsRequest,
  ): Promise<ValueSuggestion[]> {
    const [templates, categories, subTypes, kpis] = await Promise.all([
      this.repository.listTemplates(),
      this.repository.listCategories(),
      this.repository.listSubTypes(),
      this.repository.listKpis(),
    ]);
    return generateValueSuggestionsFromRequest(input, {
      templates,
      categories,
      subTypes,
      kpis,
    });
  }

  private programKpiRollups(
    valueItems: IncrementalValueItem[],
    markerByValueItem: Map<string, TimelineMarker>,
  ): ProgramKpiRollup[] {
    const storyWindow = resolveStoryWindow();
    const rows = new Map<string, { kpi: Kpi; items: IncrementalValueItem[] }>();
    for (const item of valueItems) {
      for (const kpi of item.linkedKPIs ?? []) {
        const row = rows.get(kpi.id) ?? { kpi, items: [] };
        row.items.push(item);
        rows.set(kpi.id, row);
      }
    }
    return Array.from(rows.values())
      .map(({ kpi, items }) => {
        const delivered = items
          .filter(
            (item) =>
              classifyValueTiming(item.startDate, storyWindow) === 'recent',
          )
          .sort((a, b) => b.startDate.localeCompare(a.startDate));
        const upcoming = items
          .filter(
            (item) =>
              classifyValueTiming(item.startDate, storyWindow) === 'upcoming',
          )
          .sort((a, b) => a.startDate.localeCompare(b.startDate));
        const impactTotal = items.reduce(
          (total, item) => total + item.impactScore,
          0,
        );
        const confidenceLevel: ConfidenceLevel = items.some(
          (item) => item.confidenceLevel === 'low',
        )
          ? 'low'
          : items.every((item) => item.confidenceLevel === 'high')
            ? 'high'
            : 'medium';
        return {
          kpiId: kpi.id,
          kpiName: kpi.kpiName,
          unitOfMeasure: kpi.unitOfMeasure,
          relatedValueItemCount: items.length,
          realizedValueItemCount: delivered.length,
          forecastValueItemCount: upcoming.length,
          impactTotal: Math.round(impactTotal * 10) / 10,
          averageImpactScore: this.average(
            items.map((item) => item.impactScore),
          ),
          confidenceLevel,
          mostRecentDeliveredValueItem: delivered[0]
            ? markerByValueItem.get(delivered[0].id)
            : undefined,
          nextUpcomingValueItem: upcoming[0]
            ? markerByValueItem.get(upcoming[0].id)
            : undefined,
        };
      })
      .sort((a, b) => b.impactTotal - a.impactTotal);
  }

  private toProgramMarker(
    item: IncrementalValueItem,
    categories: ValueCategory[],
    storyWindow = resolveStoryWindow(),
  ): TimelineMarker {
    const category = categories.find(
      (candidate) => candidate.id === item.valueCategoryId,
    );
    return {
      id: item.id,
      title: item.title,
      outcomeStatement: item.outcomeStatement,
      technicalInputSummary: item.technicalInputSummary,
      startDate: item.startDate,
      endDate: item.endDate,
      impactScore: item.impactScore,
      impactLabel: item.impactLabel,
      valueCategoryId: item.valueCategoryId,
      valueCategoryName:
        item.valueCategory?.categoryName ??
        category?.categoryName ??
        'Unassigned',
      quantificationType: item.quantificationType,
      confidenceLevel: item.confidenceLevel,
      beneficiaryType: item.beneficiaryType,
      evidenceSummary: item.evidenceSummary,
      notes: item.notes,
      updatedAt: item.updatedAt,
      sourceTemplateTitle: item.sourceTemplateTitle,
      kpis: item.linkedKPIs ?? [],
      contributionClaims: item.contributionClaims,
      timing: classifyValueTiming(item.startDate, storyWindow),
    };
  }

  private average(values: number[]) {
    if (!values.length) {
      return 0;
    }
    return (
      Math.round(
        (values.reduce((total, value) => total + value, 0) / values.length) *
          10,
      ) / 10
    );
  }

  private async validateAndCreateInitiative(input: CreateInitiativeDto) {
    await this.validateInitiativeDraft(input);
    await this.validateInitiativeHierarchy(input);
    return this.repository.createInitiative(input);
  }

  private async validateAndUpdateInitiative(
    id: string,
    input: UpdateInitiativeDto,
  ) {
    const current = await this.repository.getInitiative(id);
    const nextProgramId = input.programId ?? current.programId;
    const nextParentInitiativeId =
      input.parentInitiativeId === undefined
        ? (current.parentInitiativeId ?? null)
        : (input.parentInitiativeId ?? null);
    const next = {
      ...current,
      ...input,
      programId: nextProgramId,
      parentInitiativeId: nextParentInitiativeId,
    };
    await this.validateInitiativeDraft(next);
    await this.validateInitiativeHierarchy(next, {
      currentId: id,
      existingParentInitiativeId: current.parentInitiativeId ?? null,
      existingProgramId: current.programId,
    });
    return this.repository.updateInitiative(id, input);
  }

  private async validateInitiativeHierarchy(
    input: Pick<CreateInitiativeDto, 'programId' | 'parentInitiativeId'>,
    options: {
      currentId?: string;
      existingParentInitiativeId?: string | null;
      existingProgramId?: string;
    } = {},
  ) {
    const parentInitiativeId = input.parentInitiativeId ?? null;
    const initiatives =
      options.currentId || parentInitiativeId
        ? await this.repository.listInitiatives()
        : [];

    if (
      options.currentId &&
      options.existingProgramId &&
      options.existingProgramId !== input.programId &&
      initiatives.some(
        (candidate) => candidate.parentInitiativeId === options.currentId,
      )
    ) {
      throw new BadRequestException(
        'Move or unlink child initiatives before changing this parent initiative to another program.',
      );
    }

    if (!parentInitiativeId) {
      return;
    }

    if (options.currentId && parentInitiativeId === options.currentId) {
      throw new BadRequestException(
        'An initiative cannot be linked as its own parent.',
      );
    }

    const parentInitiative = initiatives.find(
      (candidate) => candidate.id === parentInitiativeId,
    );
    if (!parentInitiative) {
      throw new BadRequestException(
        'The selected parent initiative was not found.',
      );
    }

    if (parentInitiative.programId !== input.programId) {
      throw new BadRequestException(
        'Child initiatives must stay within the same parent program.',
      );
    }

    if (
      options.currentId &&
      options.existingParentInitiativeId &&
      parentInitiativeId !== options.existingParentInitiativeId
    ) {
      throw new BadRequestException(
        'This initiative already has a parent. Remove the current parent link before attaching it elsewhere.',
      );
    }

    if (
      options.currentId &&
      this.wouldCreateInitiativeCycle(
        initiatives,
        options.currentId,
        parentInitiativeId,
      )
    ) {
      throw new BadRequestException(
        'That parent-child link would create a hierarchy loop.',
      );
    }
  }

  private wouldCreateInitiativeCycle(
    initiatives: Initiative[],
    currentId: string,
    candidateParentId: string,
  ) {
    let cursor = initiatives.find(
      (candidate) => candidate.id === candidateParentId,
    );
    while (cursor?.parentInitiativeId) {
      if (cursor.parentInitiativeId === currentId) {
        return true;
      }
      cursor = initiatives.find(
        (candidate) => candidate.id === cursor?.parentInitiativeId,
      );
    }
    return candidateParentId === currentId;
  }

  private async validateInitiativeDraft(
    input: Pick<
      CreateInitiativeDto,
      'programId' | 'businessAreaId' | 'startDate' | 'endDate'
    >,
  ) {
    const [programs, businessAreas] = await Promise.all([
      this.repository.listPrograms(),
      this.repository.listBusinessAreas(),
    ]);
    if (!programs.some((program) => program.id === input.programId)) {
      throw new NotFoundException(`Program ${input.programId} was not found.`);
    }
    if (!businessAreas.some((area) => area.id === input.businessAreaId)) {
      throw new NotFoundException(
        `Business area ${input.businessAreaId} was not found.`,
      );
    }
    this.validateDateOrder(
      input.startDate,
      input.endDate,
      'Initiative end date must be on or after the start date.',
    );
  }

  private async validateValueItemFromTemplateDraft(
    templateId: string,
    input: Pick<CreateValueItemFromTemplateDto, 'initiativeId' | 'startDate'>,
  ) {
    const [initiatives, templates] = await Promise.all([
      this.repository.listInitiatives(),
      this.repository.listTemplates(),
    ]);
    if (
      !initiatives.some((initiative) => initiative.id === input.initiativeId)
    ) {
      throw new NotFoundException(
        `Initiative ${input.initiativeId} was not found.`,
      );
    }
    if (!templates.some((template) => template.id === templateId)) {
      throw new NotFoundException(`Template ${templateId} was not found.`);
    }
    if (!input.startDate) {
      throw new BadRequestException('Value item start date is required.');
    }
  }

  private async validateValueItemDraft(
    input: {
      initiativeId: string;
      sourceTemplateId?: string | null;
      valueCategoryId: string;
      valueSubTypeId?: string | null;
      impactScore: number;
      startDate: string;
      endDate?: string | null;
      isPointInTime: boolean;
      kpiIds?: string[];
    },
    options: { sourceTemplateIdProvided?: boolean } = {},
  ) {
    const [initiatives, categories, subTypes, kpis, templates] =
      await Promise.all([
        this.repository.listInitiatives(),
        this.repository.listCategories(),
        this.repository.listSubTypes(),
        this.repository.listKpis(),
        options.sourceTemplateIdProvided
          ? this.repository.listTemplates()
          : Promise.resolve([]),
      ]);

    if (
      !initiatives.some((initiative) => initiative.id === input.initiativeId)
    ) {
      throw new NotFoundException(
        `Initiative ${input.initiativeId} was not found.`,
      );
    }
    if (!categories.some((category) => category.id === input.valueCategoryId)) {
      throw new NotFoundException(
        `Value category ${input.valueCategoryId} was not found.`,
      );
    }
    if (input.valueSubTypeId) {
      const subType = subTypes.find(
        (candidate) => candidate.id === input.valueSubTypeId,
      );
      if (!subType) {
        throw new NotFoundException(
          `Value subtype ${input.valueSubTypeId} was not found.`,
        );
      }
      if (subType.valueCategoryId !== input.valueCategoryId) {
        throw new BadRequestException(
          'Value subtype must belong to the selected value category.',
        );
      }
    }
    if (
      options.sourceTemplateIdProvided &&
      input.sourceTemplateId &&
      !templates.some((template) => template.id === input.sourceTemplateId)
    ) {
      throw new NotFoundException(
        `Template ${input.sourceTemplateId} was not found.`,
      );
    }
    const unknownKpiId = (input.kpiIds ?? []).find(
      (kpiId) => !kpis.some((kpi) => kpi.id === kpiId),
    );
    if (unknownKpiId) {
      throw new NotFoundException(`KPI ${unknownKpiId} was not found.`);
    }
    if (
      !Number.isFinite(input.impactScore) ||
      input.impactScore < 0 ||
      input.impactScore > 10
    ) {
      throw new BadRequestException(
        'Impact Index must be between 0.0 and 10.0.',
      );
    }
    if (!input.startDate) {
      throw new BadRequestException('Value item start date is required.');
    }
    if (!input.isPointInTime && !input.endDate) {
      throw new BadRequestException(
        'Value item end date is required when value spans a date range.',
      );
    }
    if (
      input.isPointInTime &&
      input.endDate &&
      input.endDate !== input.startDate
    ) {
      throw new BadRequestException(
        'Point-in-time value items can only use the same start and end date.',
      );
    }
    this.validateDateOrder(
      input.startDate,
      input.endDate ?? undefined,
      'Value item end date must be on or after the start date.',
    );
  }

  private validateDateOrder(
    startDate: string,
    endDate: string | null | undefined,
    message: string,
  ) {
    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException(message);
    }
  }
}
