import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import type {
  ApiEnvelope,
  AddEvidenceSignalRequest,
  BenefitTrendSummary,
  BenefitSummary,
  BusinessArea,
  CreateInitiativeRequest,
  CreateProgramRequest,
  CreateRepairActionRequest,
  CreateSavedViewRequest,
  CreateValueItemFromTemplateRequest,
  CreateValueItemRequest,
  CreateValueTemplateCategoryRequest,
  CreateValueTemplateRequest,
  CreateValueTemplateSubtypeRequest,
  DashboardSummary,
  GenerateValueSuggestionsRequest,
  IncrementalValueItem,
  Initiative,
  Kpi,
  OutcomeContributionSuggestion,
  OutcomeContributionSuggestionInput,
  OutcomeMappingResponse,
  PatchContributionClaimReviewRequest,
  PatchEvidenceSignalRequest,
  Program,
  ProgramDetailResponse,
  SavedCadenceView,
  RecordRepairActionReviewRequest,
  RepairAction,
  RepairActionFilters,
  TimelineResponse,
  UpdateInitiativeRequest,
  UpdateProgramRequest,
  UpdateRepairActionRequest,
  UpdateSavedViewRequest,
  UpdateValueItemRequest,
  UpdateValueTemplateCategoryRequest,
  UpdateValueTemplateRequest,
  UpdateValueTemplateSubtypeRequest,
  ValueStoryFilters,
  UserSummary,
  ValueCategory,
  ValueSubType,
  ValueSuggestion,
  ValueTemplate,
} from '@value-trak/types';
import { normalizeApiBaseUrl, VALUE_TRAK_API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class ValueTrakApi {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = normalizeApiBaseUrl(inject(VALUE_TRAK_API_BASE_URL));

  login(email: string, password: string) {
    return this.post<{ user: UserSummary; token: string }>('auth/login', { email, password });
  }

  me() {
    return this.get<UserSummary>('auth/me');
  }

  businessAreas() {
    return this.get<BusinessArea[]>('business-areas');
  }

  programs() {
    return this.get<Array<Program & { valueItemCount: number; averageImpactScore: number }>>(
      'programs',
    );
  }

  programDetail(id: string) {
    return this.get<ProgramDetailResponse>(`programs/${id}`);
  }

  createProgram(payload: CreateProgramRequest) {
    return this.post<Program & { valueItemCount: number; averageImpactScore: number }>('programs', payload);
  }

  updateProgram(id: string, payload: UpdateProgramRequest) {
    return this.patch<Program & { valueItemCount: number; averageImpactScore: number }>(
      `programs/${id}`,
      payload,
    );
  }

  initiatives(params: Record<string, string | undefined> = {}) {
    return this.get<Initiative[]>('initiatives', params);
  }

  createInitiative(payload: CreateInitiativeRequest) {
    return this.post<Initiative>('initiatives', payload);
  }

  updateInitiative(id: string, payload: UpdateInitiativeRequest) {
    return this.patch<Initiative>(`initiatives/${id}`, payload);
  }

  valueItems(params: Record<string, string | undefined> = {}) {
    return this.get<IncrementalValueItem[]>('value-items', params);
  }

  createValueItem(payload: CreateValueItemRequest) {
    return this.post<IncrementalValueItem>('value-items', payload);
  }

  updateValueItem(id: string, payload: UpdateValueItemRequest) {
    return this.patch<IncrementalValueItem>(`value-items/${id}`, payload);
  }

  repairActions(params: Partial<Record<keyof RepairActionFilters, string | undefined>> = {}) {
    return this.get<RepairAction[]>('repair-actions', params);
  }

  createRepairAction(payload: CreateRepairActionRequest) {
    return this.post<RepairAction>('repair-actions', payload);
  }

  updateRepairAction(id: string, payload: UpdateRepairActionRequest) {
    return this.patch<RepairAction>(`repair-actions/${id}`, payload);
  }

  recordRepairActionReview(id: string, payload: RecordRepairActionReviewRequest) {
    return this.post<RepairAction>(`repair-actions/${id}/reviews`, payload);
  }

  patchContributionClaimReview(
    valueItemId: string,
    claimId: string,
    payload: PatchContributionClaimReviewRequest,
  ) {
    return this.patch<IncrementalValueItem>(
      `value-items/${valueItemId}/contribution-claims/${claimId}/review`,
      payload,
    );
  }

  addEvidenceSignal(
    valueItemId: string,
    claimId: string,
    payload: AddEvidenceSignalRequest,
  ) {
    return this.post<IncrementalValueItem>(
      `value-items/${valueItemId}/contribution-claims/${claimId}/evidence-signals`,
      payload,
    );
  }

  patchEvidenceSignal(
    valueItemId: string,
    claimId: string,
    evidenceSignalId: string,
    payload: PatchEvidenceSignalRequest,
  ) {
    return this.patch<IncrementalValueItem>(
      `value-items/${valueItemId}/contribution-claims/${claimId}/evidence-signals/${evidenceSignalId}`,
      payload,
    );
  }

  timeline(params: ValueStoryFilters = {}) {
    return this.get<TimelineResponse>('roadmap/timeline', params);
  }

  dashboard(params: ValueStoryFilters = {}) {
    return this.get<DashboardSummary>('dashboard/summary', params);
  }

  outcomeMapping() {
    return this.get<OutcomeMappingResponse>('outcome-mapping');
  }

  benefitSummary() {
    return this.get<BenefitSummary>('benefits/summary');
  }

  benefitTrends() {
    return this.get<BenefitTrendSummary>('benefits/trends');
  }

  suggestValueItemOutcomeMapping(payload: OutcomeContributionSuggestionInput) {
    return this.post<OutcomeContributionSuggestion>('outcome-mapping/suggest-value-item', payload);
  }

  categories() {
    return this.get<ValueCategory[]>('value-categories');
  }

  createCategory(payload: CreateValueTemplateCategoryRequest) {
    return this.post<ValueCategory>('value-categories', payload);
  }

  updateCategory(id: string, payload: UpdateValueTemplateCategoryRequest) {
    return this.patch<ValueCategory>(`value-categories/${id}`, payload);
  }

  subTypes(valueCategoryId?: string) {
    return this.get<ValueSubType[]>('value-subtypes', { valueCategoryId });
  }

  createSubType(payload: CreateValueTemplateSubtypeRequest) {
    return this.post<ValueSubType>('value-subtypes', payload);
  }

  updateSubType(id: string, payload: UpdateValueTemplateSubtypeRequest) {
    return this.patch<ValueSubType>(`value-subtypes/${id}`, payload);
  }

  templates(params: Record<string, string | undefined> = {}) {
    return this.get<ValueTemplate[]>('value-templates', params);
  }

  createTemplate(payload: CreateValueTemplateRequest) {
    return this.post<ValueTemplate>('value-templates', payload);
  }

  updateTemplate(id: string, payload: UpdateValueTemplateRequest) {
    return this.patch<ValueTemplate>(`value-templates/${id}`, payload);
  }

  duplicateTemplate(id: string) {
    return this.post<ValueTemplate>(`value-templates/${id}/duplicate`, {});
  }

  createValueItemFromTemplate(
    templateId: string,
    payload: CreateValueItemFromTemplateRequest,
  ) {
    return this.post<IncrementalValueItem>(
      `value-templates/${templateId}/value-items`,
      payload,
    );
  }

  kpis(search?: string) {
    return this.get<Kpi[]>('kpis', { search });
  }

  suggestions(payload: GenerateValueSuggestionsRequest) {
    return this.post<{ suggestions: ValueSuggestion[] }>('suggestions/value-items', payload).pipe(
      map((result) => result.suggestions),
    );
  }

  savedViews() {
    return this.get<SavedCadenceView[]>('saved-views');
  }

  createSavedView(payload: CreateSavedViewRequest) {
    return this.post<SavedCadenceView>('saved-views', payload);
  }

  updateSavedView(id: string, payload: UpdateSavedViewRequest) {
    return this.patch<SavedCadenceView>(`saved-views/${id}`, payload);
  }

  deleteSavedView(id: string) {
    return this.delete<{ success: true }>(`saved-views/${id}`);
  }

  private get<T>(path: string, params: Record<string, string | undefined> = {}) {
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) {
        httpParams = httpParams.set(key, value);
      }
    }
    return this.http
      .get<ApiEnvelope<T>>(`${this.apiBaseUrl}/${path}`, { params: httpParams })
      .pipe(map((response) => response.data));
  }

  private post<T>(path: string, body: unknown) {
    return this.http
      .post<ApiEnvelope<T>>(`${this.apiBaseUrl}/${path}`, body)
      .pipe(map((response) => response.data));
  }

  private patch<T>(path: string, body: unknown) {
    return this.http
      .patch<ApiEnvelope<T>>(`${this.apiBaseUrl}/${path}`, body)
      .pipe(map((response) => response.data));
  }

  private delete<T>(path: string) {
    return this.http
      .delete<ApiEnvelope<T>>(`${this.apiBaseUrl}/${path}`)
      .pipe(map((response) => response.data));
  }
}
