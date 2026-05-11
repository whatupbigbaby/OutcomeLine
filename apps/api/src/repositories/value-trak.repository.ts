import type {
  BusinessArea,
  AddEvidenceSignalRequest,
  CreateInitiativeRequest,
  CreateProgramRequest,
  CreateRepairActionRequest,
  CreateSavedViewRequest,
  CreateValueItemRequest,
  CreateValueItemFromTemplateRequest,
  CreateValueTemplateCategoryRequest,
  CreateValueTemplateRequest,
  CreateValueTemplateSubtypeRequest,
  DashboardSummary,
  IncrementalValueItem,
  Initiative,
  Kpi,
  PatchContributionClaimReviewRequest,
  PatchEvidenceSignalRequest,
  Program,
  RecordRepairActionReviewRequest,
  RepairAction,
  RepairActionAuditEvent,
  RepairActionFilters,
  SavedCadenceView,
  TimelineResponse,
  UpdateInitiativeRequest,
  UpdateProgramRequest,
  UpdateRepairActionRequest,
  UpdateSavedViewRequest,
  UpdateValueItemRequest,
  UpdateValueTemplateCategoryRequest,
  UpdateValueTemplateRequest,
  UpdateValueTemplateSubtypeRequest,
  UserSummary,
  ValueCategory,
  ValueStoryFilters,
  ValueSubType,
  ValueTemplate,
} from '@value-trak/types';

export type TimelineFilters = ValueStoryFilters;
export type DashboardFilters = ValueStoryFilters;

export type InitiativeFilters = {
  programId?: string;
  programIds?: string[];
  businessAreaId?: string;
  search?: string;
};

export type ValueItemFilters = {
  initiativeId?: string;
  valueCategoryId?: string;
  businessAreaId?: string;
  programId?: string;
  programIds?: string[];
  impactScore?: string;
  confidence?: string;
  startDate?: string;
  endDate?: string;
};

export type TemplateFilters = {
  search?: string;
  valueCategoryId?: string;
  valueSubTypeId?: string;
  kpiTag?: string;
  measureStyle?: string;
  evidenceType?: string;
  source?: 'seeded' | 'custom';
  onlyCustom?: boolean;
  onlySeeded?: boolean;
  hasSuggestedKpis?: boolean;
};

export type ProgramWithRollup = Program & {
  valueItemCount: number;
  averageImpactScore: number;
};

export type Awaitable<T> = T | Promise<T>;

export type EnrichedValueItem = IncrementalValueItem & {
  linkedKPIs: Kpi[];
  valueCategory?: ValueCategory;
  valueSubType?: ValueSubType;
  initiative?: Initiative;
};

export interface AuthRepository {
  login(email: string): Awaitable<{ user: UserSummary; token: string }>;
  currentUser(): Awaitable<UserSummary>;
}

export interface ReferenceRepository {
  listBusinessAreas(): Awaitable<BusinessArea[]>;
}

export interface ProgramRepository {
  listPrograms(): Awaitable<ProgramWithRollup[]>;
  createProgram(input: CreateProgramRequest): Awaitable<ProgramWithRollup>;
  updateProgram(
    id: string,
    input: UpdateProgramRequest,
  ): Awaitable<ProgramWithRollup>;
}

export interface InitiativeRepository {
  listInitiatives(filters?: InitiativeFilters): Awaitable<Initiative[]>;
  getInitiative(id: string): Awaitable<Initiative>;
  createInitiative(input: CreateInitiativeRequest): Awaitable<Initiative>;
  updateInitiative(
    id: string,
    input: UpdateInitiativeRequest,
  ): Awaitable<Initiative>;
}

export interface ValueItemRepository {
  listValueItems(filters?: ValueItemFilters): Awaitable<EnrichedValueItem[]>;
  createValueItem(input: CreateValueItemRequest): Awaitable<EnrichedValueItem>;
  createValueItemFromTemplate(
    templateId: string,
    input: CreateValueItemFromTemplateRequest,
  ): Awaitable<EnrichedValueItem>;
  updateValueItem(
    id: string,
    input: UpdateValueItemRequest,
  ): Awaitable<EnrichedValueItem>;
  patchContributionClaimReview(
    valueItemId: string,
    claimId: string,
    input: PatchContributionClaimReviewRequest,
  ): Awaitable<EnrichedValueItem>;
  addEvidenceSignal(
    valueItemId: string,
    claimId: string,
    input: AddEvidenceSignalRequest,
  ): Awaitable<EnrichedValueItem>;
  patchEvidenceSignal(
    valueItemId: string,
    claimId: string,
    evidenceSignalId: string,
    input: PatchEvidenceSignalRequest,
  ): Awaitable<EnrichedValueItem>;
}

export interface TaxonomyRepository {
  listCategories(): Awaitable<ValueCategory[]>;
  createCategory(
    input: CreateValueTemplateCategoryRequest,
  ): Awaitable<ValueCategory>;
  updateCategory(
    id: string,
    input: UpdateValueTemplateCategoryRequest,
  ): Awaitable<ValueCategory>;
  listSubTypes(categoryId?: string): Awaitable<ValueSubType[]>;
  createSubType(
    input: CreateValueTemplateSubtypeRequest,
  ): Awaitable<ValueSubType>;
  updateSubType(
    id: string,
    input: UpdateValueTemplateSubtypeRequest,
  ): Awaitable<ValueSubType>;
  listTemplates(filters?: TemplateFilters): Awaitable<ValueTemplate[]>;
  createTemplate(input: CreateValueTemplateRequest): Awaitable<ValueTemplate>;
  updateTemplate(
    id: string,
    input: UpdateValueTemplateRequest,
  ): Awaitable<ValueTemplate>;
  duplicateTemplate(id: string): Awaitable<ValueTemplate>;
}

export interface KpiRepository {
  listKpis(search?: string): Awaitable<Kpi[]>;
}

export interface ProjectionRepository {
  timeline(filters: TimelineFilters): Awaitable<TimelineResponse>;
  dashboard(filters?: DashboardFilters): Awaitable<DashboardSummary>;
}

export interface SavedViewRepository {
  listSavedViews(): Awaitable<SavedCadenceView[]>;
  createSavedView(input: CreateSavedViewRequest): Awaitable<SavedCadenceView>;
  updateSavedView(
    id: string,
    input: UpdateSavedViewRequest,
  ): Awaitable<SavedCadenceView>;
  deleteSavedView(id: string): Awaitable<{ success: true }>;
}

export interface RepairActionRepository {
  listRepairActions(filters?: RepairActionFilters): Awaitable<RepairAction[]>;
  createRepairAction(input: CreateRepairActionRequest): Awaitable<RepairAction>;
  updateRepairAction(
    id: string,
    input: UpdateRepairActionRequest,
  ): Awaitable<RepairAction>;
  recordRepairActionReview(
    id: string,
    input: RecordRepairActionReviewRequest,
  ): Awaitable<RepairAction>;
  appendRepairActionAuditEvent(
    actionId: string,
    event: Omit<RepairActionAuditEvent, 'id' | 'actionId' | 'createdAt'>,
  ): Awaitable<RepairAction>;
}

export interface ValueTrakRepository
  extends
    AuthRepository,
    ReferenceRepository,
    ProgramRepository,
    InitiativeRepository,
    ValueItemRepository,
    TaxonomyRepository,
    KpiRepository,
    ProjectionRepository,
    SavedViewRepository,
    RepairActionRepository {
  readonly mode: 'memory' | 'postgres';
}

export const VALUE_TRAK_REPOSITORY = Symbol('VALUE_TRAK_REPOSITORY');
