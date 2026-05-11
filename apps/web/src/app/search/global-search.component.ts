import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ValueTrakApi } from '../core/api.service';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';
import {
  formatNeedleMoverScore,
  type BeneficiaryType,
  type BusinessArea,
  type ConfidenceLevel,
  type IncrementalValueItem,
  type Initiative,
  type InitiativeStatus,
  type InitiativeType,
  type Kpi,
  type Program,
  type QuantificationType,
  type ValueCategory,
  type ValueSubType,
} from '@value-trak/types';

type ProgramRollup = Program & { valueItemCount: number; averageImpactScore: number };
type SearchValueItem = IncrementalValueItem & {
  linkedKPIs?: Kpi[];
  valueCategory?: ValueCategory;
  valueSubType?: ValueSubType;
  initiative?: Initiative;
};
type SearchEntityType = 'program' | 'initiative' | 'value' | 'metric' | 'backstage';
type SearchResultGroupKey = 'programs' | 'initiatives' | 'values' | 'metrics' | 'backstage';
type SearchResult = {
  key: string;
  type: SearchEntityType;
  group: SearchResultGroupKey;
  id: string;
  title: string;
  subtitle: string;
  description: string;
  hierarchyContext: string;
  businessValue: string;
  eyebrow: string;
  matchReason: string;
  meta: string[];
  score: number;
  timingCue?: string;
  kpiCue?: string;
  programId?: string;
  initiativeId?: string;
  valueItemId?: string;
  metricId?: string;
};
type SearchResultGroup = {
  key: SearchResultGroupKey;
  label: string;
  helper: string;
  results: SearchResult[];
};
type SearchMatchCandidate = {
  label: string;
  value: string | undefined;
};
type SearchReviewContext = {
  entityLabel: string;
  hierarchyLabel: string;
  valueStatement: string;
  readinessLabel: string;
  readinessTone: 'ready' | 'forecast' | 'evidence' | 'attention';
  evidenceLabel: string;
  timingLabel: string;
  nextStep: string;
  primaryActionLabel: string;
  stats: string[];
};
type InitiativeHierarchyRow = {
  initiative: Initiative;
  depth: number;
  childCount: number;
};
type ConfirmationState = {
  title: string;
  message: string;
  confirmLabel: string;
};
type BlockedChildCandidate = {
  initiative: Initiative;
  parent: Initiative | null;
};
type ProgramForm = {
  name: string;
  description: string;
  businessAreaId: string;
  sponsorName: string;
  startDate: string;
  endDate: string;
};
type InitiativeForm = {
  programId: string;
  parentInitiativeId: string;
  title: string;
  shortTitle: string;
  description: string;
  initiativeType: InitiativeType;
  status: InitiativeStatus;
  businessAreaId: string;
  sponsorName: string;
  beneficiarySummary: string;
  startDate: string;
  endDate: string;
};
type ValueForm = {
  initiativeId: string;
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
  endDate: string;
  isPointInTime: boolean;
  evidenceSummary: string;
  notes: string;
  kpiIds: string[];
};

const SEARCH_DEBOUNCE_MS = 110;
const MAX_RESULTS = 14;
const MAX_RESULTS_PER_GROUP = 4;
const SEARCH_GROUP_DEFINITIONS: Array<{
  key: SearchResultGroupKey;
  label: string;
  helper: string;
}> = [
  {
    key: 'programs',
    label: 'Programs',
    helper: 'Primary business containers',
  },
  {
    key: 'initiatives',
    label: 'Initiatives',
    helper: 'Roadmap work under Programs',
  },
  {
    key: 'values',
    label: 'Value Items',
    helper: 'Delivered or upcoming value moments',
  },
  {
    key: 'metrics',
    label: 'KPI / Metrics',
    helper: 'Source-owned operational signals',
  },
  {
    key: 'backstage',
    label: 'Backstage support',
    helper: 'Source proof and value-link detail',
  },
];

@Component({
  selector: 'ivt-global-search',
  imports: [FormsModule, NgTemplateOutlet],
  templateUrl: './global-search.component.html',
  styleUrl: './global-search.component.css',
})
export class GlobalSearchComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly formatNeedleMoverScore = formatNeedleMoverScore;
  protected readonly briefingEmptyState = briefingEmptyState;
  protected readonly briefingEmptyStateDescription = briefingEmptyStateDescription;
  protected readonly loading = signal(true);
  protected readonly searchInput = signal('');
  protected readonly searchQuery = signal('');
  protected readonly searchSettling = signal(false);
  protected readonly panelOpen = signal(false);
  protected readonly highlightedIndex = signal(0);
  protected readonly selectedResult = signal<SearchResult | null>(null);
  protected readonly editMode = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveMessage = signal('');
  protected readonly saveError = signal('');

  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly programs = signal<ProgramRollup[]>([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<SearchValueItem[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly subTypes = signal<ValueSubType[]>([]);
  protected readonly kpis = signal<Kpi[]>([]);

  protected programInitiativeToAdd = '';
  protected childInitiativeToAdd = '';
  protected selectedKpiId = '';
  protected programForm: ProgramForm = this.emptyProgramForm();
  protected initiativeForm: InitiativeForm = this.emptyInitiativeForm();
  protected childCreateForm: InitiativeForm = this.emptyInitiativeForm();
  protected valueForm: ValueForm = this.emptyValueForm();
  protected readonly childCreateOpen = signal(false);
  protected readonly childCreateSaving = signal(false);
  protected readonly childCreateError = signal('');
  protected readonly confirmationState = signal<ConfirmationState | null>(null);
  private confirmationAction: (() => void) | null = null;

  protected readonly selectedProgram = computed(() => {
    const selected = this.selectedResult();
    return selected?.type === 'program'
      ? this.programs().find((program) => program.id === selected.id) ?? null
      : null;
  });

  protected readonly selectedInitiative = computed(() => {
    const selected = this.selectedResult();
    return selected?.type === 'initiative'
      ? this.initiatives().find((initiative) => initiative.id === selected.id) ?? null
      : null;
  });

  protected readonly selectedValue = computed(() => {
    const selected = this.selectedResult();
    const valueItemId =
      selected?.type === 'value'
        ? selected.id
        : selected?.type === 'backstage'
          ? selected.valueItemId
          : undefined;
    return valueItemId
      ? this.valueItems().find((value) => value.id === valueItemId) ?? null
      : null;
  });

  protected readonly selectedKpi = computed(() => {
    const selected = this.selectedResult();
    const metricId = selected?.type === 'metric' ? selected.metricId ?? selected.id : undefined;
    return metricId ? this.kpis().find((kpi) => kpi.id === metricId) ?? null : null;
  });

  protected readonly canEditSelected = computed(() => {
    const selected = this.selectedResult();
    return selected?.type === 'program' || selected?.type === 'initiative' || selected?.type === 'value';
  });

  protected readonly selectedReviewContext = computed<SearchReviewContext | null>(() => {
    const selected = this.selectedResult();
    if (!selected) {
      return null;
    }
    if (selected.type === 'backstage') {
      return this.backstageReviewContext(selected);
    }
    const kpi = this.selectedKpi();
    if (kpi) {
      return this.metricReviewContext(kpi, selected);
    }
    const program = this.selectedProgram();
    if (program) {
      return this.programReviewContext(program, selected);
    }
    const initiative = this.selectedInitiative();
    if (initiative) {
      return this.initiativeReviewContext(initiative, selected);
    }
    const value = this.selectedValue();
    if (value) {
      return this.valueReviewContext(value, selected);
    }
    return null;
  });

  protected readonly results = computed(() => {
    const query = this.searchQuery().trim();
    if (!query) {
      return [];
    }
    const allResults = [
      ...this.programs().map((program) => this.programResult(program, query)),
      ...this.initiatives().map((initiative) => this.initiativeResult(initiative, query)),
      ...this.valueItems().map((value) => this.valueResult(value, query)),
      ...this.kpis().map((kpi) => this.metricResult(kpi, query)),
      ...this.valueItems().map((value) => this.backstageResult(value, query)),
    ]
      .filter((result): result is SearchResult => result !== null && result.score > 0)
      .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    return this.prioritizedResults(allResults);
  });

  protected readonly resultGroups = computed<SearchResultGroup[]>(() => {
    const byGroup = new Map<SearchResultGroupKey, SearchResult[]>();
    for (const result of this.results()) {
      const group = byGroup.get(result.group) ?? [];
      group.push(result);
      byGroup.set(result.group, group);
    }
    return SEARCH_GROUP_DEFINITIONS.map((definition) => ({
      ...definition,
      results: byGroup.get(definition.key) ?? [],
    })).filter((group) => group.results.length);
  });

  protected readonly activeDescendantId = computed(() =>
    this.panelOpen() && this.results()[this.highlightedIndex()]
      ? this.resultId(this.highlightedIndex())
      : null,
  );

  constructor() {
    this.loadData();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.panelOpen.set(false);
    }
  }

  setSearchInput(value: string) {
    this.searchInput.set(value);
    this.highlightedIndex.set(0);
    this.saveMessage.set('');
    this.saveError.set('');
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.panelOpen.set(true);
    this.searchSettling.set(Boolean(value.trim()));
    this.searchTimer = setTimeout(() => {
      this.searchQuery.set(value);
      this.searchSettling.set(false);
      this.clampHighlight();
    }, SEARCH_DEBOUNCE_MS);
  }

  openPanel() {
    this.panelOpen.set(true);
  }

  clearSearch() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchInput.set('');
    this.searchQuery.set('');
    this.searchSettling.set(false);
    this.highlightedIndex.set(0);
    this.panelOpen.set(false);
  }

  seedSearch(value: string) {
    this.setSearchInput(value);
  }

  onSearchKeydown(event: KeyboardEvent) {
    if (!this.panelOpen() && event.key !== 'Escape') {
      this.panelOpen.set(true);
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const count = this.results().length;
      this.highlightedIndex.set(count ? Math.min(count - 1, this.highlightedIndex() + 1) : 0);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlightedIndex.set(Math.max(0, this.highlightedIndex() - 1));
      return;
    }
    if (event.key === 'Enter') {
      const result = this.results()[this.highlightedIndex()];
      if (result) {
        event.preventDefault();
        this.selectResult(result);
      }
      return;
    }
    if (event.key === 'Escape') {
      this.panelOpen.set(false);
    }
  }

  resultId(index: number) {
    return `global-search-result-${index}`;
  }

  resultIndex(result: SearchResult) {
    return this.results().findIndex((candidate) => candidate.key === result.key);
  }

  selectResult(result: SearchResult) {
    this.selectedResult.set(result);
    this.editMode.set(false);
    this.panelOpen.set(false);
    this.saveMessage.set('');
    this.saveError.set('');
    this.programInitiativeToAdd = '';
    this.childInitiativeToAdd = '';
    this.selectedKpiId = '';
    this.closeChildCreateModal();
    this.closeConfirmation();
    this.hydrateFormsFromSelection();
  }

  closeDetail() {
    this.selectedResult.set(null);
    this.editMode.set(false);
    this.saveMessage.set('');
    this.saveError.set('');
    this.programInitiativeToAdd = '';
    this.childInitiativeToAdd = '';
    this.closeChildCreateModal();
    this.closeConfirmation();
  }

  showEditDetails() {
    this.editMode.set(true);
  }

  hideEditDetails() {
    this.editMode.set(false);
    this.closeChildCreateModal();
    this.closeConfirmation();
  }

  openPrimaryRoute() {
    const selected = this.selectedResult();
    if (!selected) {
      return;
    }
    if (selected.type === 'program') {
      this.openProgramDetail(selected);
      return;
    }
    if (selected.type === 'initiative') {
      this.openInitiativeCatalog(selected);
      return;
    }
    if (selected.type === 'metric') {
      this.openMetricMap(selected);
      return;
    }
    if (selected.type === 'backstage') {
      this.openBriefingReadiness(selected);
      return;
    }
    this.openTimelineFocus(selected);
  }

  openTimelineFocus(result: SearchResult | null = this.selectedResult()) {
    if (!result) {
      return;
    }
    const continuityParams = this.timelineContinuityParams();
    const queryParams = {
      ...continuityParams,
      preset: continuityParams['preset'] ?? 'value_focus',
      programIds: this.programIdForResult(result) || undefined,
      initiativeIds:
        result.type === 'initiative'
          ? result.id
          : result.type === 'value' || result.type === 'backstage'
            ? result.initiativeId
            : undefined,
      valueItemIds:
        result.type === 'value'
          ? result.id
          : result.type === 'backstage'
            ? result.valueItemId
            : undefined,
    };
    this.closeDetail();
    void this.router.navigate(['/timeline'], { queryParams });
  }

  openProgramDetail(result: SearchResult | null = this.selectedResult()) {
    if (!result) {
      return;
    }
    const programId = this.programIdForResult(result);
    if (!programId) {
      return;
    }
    const queryParams = {
      initiativeIds:
        result.type === 'initiative'
          ? result.id
          : result.type === 'value' || result.type === 'backstage'
            ? result.initiativeId
            : undefined,
      valueItemIds:
        result.type === 'value'
          ? result.id
          : result.type === 'backstage'
            ? result.valueItemId
            : undefined,
    };
    this.closeDetail();
    void this.router.navigate(['/programs', programId], { queryParams });
  }

  openInitiativeCatalog(result: SearchResult | null = this.selectedResult()) {
    if (!result) {
      return;
    }
    const initiativeId = result.type === 'initiative' ? result.id : result.initiativeId;
    if (!initiativeId) {
      this.openProgramDetail(result);
      return;
    }
    const programId = this.programIdForResult(result);
    this.closeDetail();
    void this.router.navigate(['/initiatives'], {
      queryParams: {
        initiativeId,
        programIds: programId || undefined,
      },
    });
  }

  openMetricMap(result: SearchResult | null = this.selectedResult()) {
    if (!result) {
      return;
    }
    const selectedKpi = result.metricId
      ? this.kpis().find((kpi) => kpi.id === result.metricId)
      : null;
    this.closeDetail();
    void this.router.navigate(['/kpi-mapping'], {
      queryParams: {
        search: selectedKpi?.kpiName || result.title,
      },
    });
  }

  openBriefingReadiness(result: SearchResult | null = this.selectedResult()) {
    this.closeDetail();
    void this.router.navigate(['/outcome-mapping'], {
      queryParams: {
        valueItemIds: result?.valueItemId || undefined,
        programIds: result ? this.programIdForResult(result) || undefined : undefined,
      },
    });
  }

  saveProgram(program: ProgramRollup) {
    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    const dates = orderedDates(this.programForm.startDate, this.programForm.endDate);
    this.api
      .updateProgram(program.id, {
        name: this.programForm.name.trim() || program.name,
        description: this.programForm.description,
        businessAreaId: this.programForm.businessAreaId || program.businessAreaId,
        sponsorName: this.programForm.sponsorName,
        startDate: dates.startDate,
        endDate: dates.endDate,
      })
      .subscribe({
        next: (updated) => {
          this.programs.set(
            this.programs().map((candidate) => (candidate.id === updated.id ? updated : candidate)),
          );
          this.selectedResult.set(this.resultFromProgram(updated));
          this.saving.set(false);
          this.saveMessage.set('Program updated. The roadmap now uses the revised program context.');
          this.hydrateFormsFromSelection();
        },
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(this.errorMessage(error, 'Program update failed. Check required fields and try again.'));
        },
      });
  }

  saveInitiative(initiative: Initiative) {
    if (
      initiative.parentInitiativeId &&
      this.initiativeForm.programId &&
      this.initiativeForm.programId !== initiative.programId
    ) {
      this.saveError.set('Remove the current parent relationship before moving this initiative to another program.');
      return;
    }
    if (
      this.childInitiatives(initiative.id).length &&
      this.initiativeForm.programId &&
      this.initiativeForm.programId !== initiative.programId
    ) {
      this.saveError.set('Move or unlink child initiatives before changing this parent initiative to another program.');
      return;
    }
    if (
      initiative.parentInitiativeId &&
      this.initiativeForm.parentInitiativeId &&
      this.initiativeForm.parentInitiativeId !== initiative.parentInitiativeId
    ) {
      this.saveError.set('This initiative already has a parent. Remove that relationship first, then attach it elsewhere.');
      return;
    }
    if (initiative.parentInitiativeId && !this.initiativeForm.parentInitiativeId) {
      const parent = this.initiativeForId(initiative.parentInitiativeId);
      this.openConfirmation(
        {
          title: 'Remove parent relationship?',
          message: `${initiative.title} will become a top-level initiative under ${this.programName(initiative.programId)}${parent ? ` instead of nesting under ${parent.title}` : ''}.`,
          confirmLabel: 'Remove parent',
        },
        () => this.persistInitiativeUpdate(initiative),
      );
      return;
    }
    this.persistInitiativeUpdate(initiative);
  }

  private persistInitiativeUpdate(initiative: Initiative) {
    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    const dates = orderedDates(this.initiativeForm.startDate, this.initiativeForm.endDate);
    const parentInitiativeId =
      this.initiativeForm.parentInitiativeId && this.initiativeForm.parentInitiativeId !== initiative.id
        ? this.initiativeForm.parentInitiativeId
        : null;
    this.api
      .updateInitiative(initiative.id, {
        programId: this.initiativeForm.programId || initiative.programId,
        parentInitiativeId,
        title: this.initiativeForm.title.trim() || initiative.title,
        shortTitle:
          this.initiativeForm.shortTitle.trim() ||
          this.initiativeForm.title.trim() ||
          initiative.shortTitle,
        description: this.initiativeForm.description,
        initiativeType: this.initiativeForm.initiativeType,
        status: this.initiativeForm.status,
        businessAreaId: this.initiativeForm.businessAreaId || initiative.businessAreaId,
        sponsorName: this.initiativeForm.sponsorName,
        beneficiarySummary: this.initiativeForm.beneficiarySummary,
        startDate: dates.startDate,
        endDate: dates.endDate,
      })
      .subscribe({
        next: (updated) => {
          this.initiatives.set(
            this.initiatives().map((candidate) =>
              candidate.id === updated.id ? updated : candidate,
            ),
          );
          this.selectedResult.set(this.resultFromInitiative(updated));
          this.saving.set(false);
          this.saveMessage.set('Initiative updated, including its program and parent relationship.');
          this.refreshDataKeepingSelection();
        },
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(this.errorMessage(error, 'Initiative update failed. Check required fields and try again.'));
        },
      });
  }

  saveValue(value: SearchValueItem) {
    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    const impactScore = Math.max(0, Math.min(10, Number(this.valueForm.impactScore) || 0));
    this.api
      .updateValueItem(value.id, {
        initiativeId: this.valueForm.initiativeId || value.initiativeId,
        valueCategoryId: this.valueForm.valueCategoryId || value.valueCategoryId,
        valueSubTypeId: this.valueForm.valueSubTypeId || null,
        title: this.valueForm.title.trim() || value.title,
        outcomeStatement: this.valueForm.outcomeStatement.trim() || value.outcomeStatement,
        technicalInputSummary: this.valueForm.technicalInputSummary.trim() || undefined,
        impactScore,
        quantificationType: this.valueForm.quantificationType,
        confidenceLevel: this.valueForm.confidenceLevel,
        beneficiaryType: this.valueForm.beneficiaryType,
        startDate: this.valueForm.startDate || value.startDate,
        endDate: this.valueForm.endDate || null,
        isPointInTime: this.valueForm.isPointInTime,
        evidenceSummary: this.valueForm.evidenceSummary.trim() || undefined,
        notes: this.valueForm.notes.trim() || undefined,
        kpiIds: this.valueForm.kpiIds,
      })
      .subscribe({
        next: (updated) => {
          const nextValue = updated as SearchValueItem;
          this.valueItems.set(
            this.valueItems().map((candidate) =>
              candidate.id === nextValue.id ? nextValue : candidate,
            ),
          );
          this.selectedResult.set(this.resultFromValue(nextValue));
          this.saving.set(false);
          this.saveMessage.set('Value item updated, including initiative and KPI relationships.');
          this.refreshDataKeepingSelection();
        },
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(this.errorMessage(error, 'Value item update failed. Check required fields and try again.'));
        },
      });
  }

  attachInitiativeToProgram(program: ProgramRollup) {
    if (!this.programInitiativeToAdd) {
      return;
    }
    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    this.api
      .updateInitiative(this.programInitiativeToAdd, { programId: program.id, parentInitiativeId: null })
      .subscribe({
        next: () => {
          this.programInitiativeToAdd = '';
          this.saving.set(false);
          this.saveMessage.set('Initiative relationship added to this program.');
          this.refreshDataKeepingSelection();
        },
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(this.errorMessage(error, 'Could not add that initiative to the program.'));
        },
      });
  }

  addChildInitiativeRelation(parent: Initiative) {
    if (!this.childInitiativeToAdd) {
      this.saveError.set('Choose an initiative to nest under this parent.');
      return;
    }
    const child = this.initiativeForId(this.childInitiativeToAdd);
    if (!child) {
      this.saveError.set('That initiative could not be found.');
      return;
    }
    if (child.parentInitiativeId && child.parentInitiativeId !== parent.id) {
      const currentParent = this.initiativeForId(child.parentInitiativeId);
      this.saveError.set(
        `${child.title} already belongs to ${currentParent?.title ?? 'another parent initiative'}. Remove that relationship first.`,
      );
      return;
    }
    if (child.parentInitiativeId === parent.id) {
      this.saveMessage.set(`${child.title} is already nested under ${parent.title}.`);
      this.childInitiativeToAdd = '';
      return;
    }
    if (child.programId !== parent.programId) {
      this.saveError.set('Child initiatives must stay within the same parent program.');
      return;
    }
    if (this.wouldCreateInitiativeCycle(parent.id, child.id)) {
      this.saveError.set('That parent-child link would create a hierarchy loop.');
      return;
    }

    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    this.api
      .updateInitiative(child.id, { programId: parent.programId, parentInitiativeId: parent.id })
      .subscribe({
        next: () => {
          this.childInitiativeToAdd = '';
          this.saving.set(false);
          this.saveMessage.set(`${child.title} now nests under ${parent.title}.`);
          this.refreshDataKeepingSelection();
        },
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(this.errorMessage(error, 'Could not add that child initiative.'));
        },
      });
  }

  openChildCreateModal(parent: Initiative) {
    const program = this.programs().find((candidate) => candidate.id === parent.programId);
    this.childCreateForm = {
      programId: parent.programId,
      parentInitiativeId: parent.id,
      title: '',
      shortTitle: '',
      description: '',
      initiativeType: parent.initiativeType,
      status: 'planned',
      businessAreaId: parent.businessAreaId || program?.businessAreaId || '',
      sponsorName: parent.sponsorName || program?.sponsorName || '',
      beneficiarySummary: parent.beneficiarySummary,
      startDate: parent.startDate,
      endDate: parent.endDate,
    };
    this.childCreateError.set('');
    this.childCreateOpen.set(true);
  }

  closeChildCreateModal() {
    this.childCreateOpen.set(false);
    this.childCreateSaving.set(false);
    this.childCreateError.set('');
    this.childCreateForm = this.emptyInitiativeForm();
  }

  createChildInitiative(parent: Initiative) {
    const title = this.childCreateForm.title.trim();
    if (!title) {
      this.childCreateError.set('Child initiative name is required.');
      return;
    }

    this.childCreateSaving.set(true);
    this.childCreateError.set('');
    const dates = orderedDates(this.childCreateForm.startDate, this.childCreateForm.endDate);
    this.api
      .createInitiative({
        programId: this.childCreateForm.programId || parent.programId,
        parentInitiativeId: parent.id,
        title,
        shortTitle: this.childCreateForm.shortTitle.trim() || title,
        description: this.childCreateForm.description.trim(),
        initiativeType: this.childCreateForm.initiativeType,
        status: this.childCreateForm.status,
        businessAreaId: this.childCreateForm.businessAreaId || parent.businessAreaId,
        sponsorName: this.childCreateForm.sponsorName.trim() || parent.sponsorName,
        beneficiarySummary:
          this.childCreateForm.beneficiarySummary.trim() || parent.beneficiarySummary,
        startDate: dates.startDate || parent.startDate,
        endDate: dates.endDate || parent.endDate,
      })
      .subscribe({
        next: (created) => {
          this.childCreateSaving.set(false);
          this.closeChildCreateModal();
          this.saveMessage.set(`${created.title} was created and linked under ${parent.title}.`);
          this.initiatives.set([...this.initiatives(), created]);
          this.refreshDataKeepingSelection();
        },
        error: (error) => {
          this.childCreateSaving.set(false);
          this.childCreateError.set(
            this.errorMessage(error, 'Child initiative could not be created.'),
          );
        },
      });
  }

  confirmRemoveParentRelation(initiative: Initiative) {
    const parent = initiative.parentInitiativeId
      ? this.initiativeForId(initiative.parentInitiativeId)
      : null;
    if (!parent) {
      return;
    }
    this.openConfirmation(
      {
        title: 'Remove parent relationship?',
        message: `${initiative.title} will become a top-level initiative in ${this.programName(initiative.programId)}.`,
        confirmLabel: 'Remove parent',
      },
      () => this.removeParentRelation(initiative, parent.title),
    );
  }

  confirmRemoveChildRelation(parent: Initiative, child: Initiative) {
    this.openConfirmation(
      {
        title: 'Remove child relationship?',
        message: `${child.title} will no longer appear as a child of ${parent.title}. Its value items and details will stay intact.`,
        confirmLabel: 'Remove child',
      },
      () => this.removeParentRelation(child, parent.title),
    );
  }

  confirmAction() {
    const action = this.confirmationAction;
    this.closeConfirmation();
    action?.();
  }

  closeConfirmation() {
    this.confirmationState.set(null);
    this.confirmationAction = null;
  }

  openInitiativeFromRelation(initiative: Initiative) {
    this.selectResult(this.resultFromInitiative(initiative));
  }

  openValueFromRelation(value: SearchValueItem) {
    this.selectResult(this.resultFromValue(value));
  }

  setValueImpact(value: number | string) {
    this.valueForm.impactScore = Math.round((Number(value) || 0) * 10) / 10;
  }

  setValueCategory(valueCategoryId: string) {
    this.valueForm.valueCategoryId = valueCategoryId;
    if (
      this.valueForm.valueSubTypeId &&
      !this.subTypesForCategory(valueCategoryId).some(
        (subType) => subType.id === this.valueForm.valueSubTypeId,
      )
    ) {
      this.valueForm.valueSubTypeId = '';
    }
  }

  addKpiToValue() {
    if (this.selectedKpiId && !this.valueForm.kpiIds.includes(this.selectedKpiId)) {
      this.valueForm.kpiIds = [...this.valueForm.kpiIds, this.selectedKpiId];
    }
    this.selectedKpiId = '';
  }

  removeKpiFromValue(kpiId: string) {
    this.valueForm.kpiIds = this.valueForm.kpiIds.filter((id) => id !== kpiId);
  }

  availableKpisForValue() {
    return this.kpis().filter((kpi) => !this.valueForm.kpiIds.includes(kpi.id));
  }

  programInitiatives(programId: string) {
    return this.initiatives().filter((initiative) => initiative.programId === programId);
  }

  initiativesOutsideProgram(programId: string) {
    return this.initiatives().filter((initiative) => initiative.programId !== programId);
  }

  parentInitiativeOptions(initiative: Initiative, programId: string) {
    if (initiative.parentInitiativeId) {
      return this.initiatives().filter((candidate) => candidate.id === initiative.parentInitiativeId);
    }
    return this.initiatives()
      .filter(
        (candidate) =>
          candidate.id !== initiative.id &&
          candidate.programId === programId &&
          !this.isDescendantInitiative(initiative.id, candidate.id),
      )
      .sort(sortInitiatives);
  }

  childInitiatives(initiativeId: string) {
    return this.initiatives()
      .filter((initiative) => initiative.parentInitiativeId === initiativeId)
      .sort(sortInitiatives);
  }

  hierarchyTrail(initiative: Initiative) {
    const trail: Initiative[] = [];
    const visited = new Set<string>();
    let cursor = initiative.parentInitiativeId ? this.initiativeForId(initiative.parentInitiativeId) : null;
    while (cursor && !visited.has(cursor.id)) {
      trail.unshift(cursor);
      visited.add(cursor.id);
      cursor = cursor.parentInitiativeId ? this.initiativeForId(cursor.parentInitiativeId) : null;
    }
    return trail;
  }

  childHierarchyRows(initiativeId: string) {
    const root = this.initiativeForId(initiativeId);
    if (!root) {
      return [];
    }
    return flattenInitiativeHierarchy(
      this.initiatives().filter((candidate) => candidate.programId === root.programId),
      initiativeId,
    );
  }

  eligibleChildInitiatives(parent: Initiative) {
    const excludedIds = new Set([
      parent.id,
      ...this.childHierarchyRows(parent.id).map((row) => row.initiative.id),
    ]);
    return this.initiatives()
      .filter(
        (candidate) =>
          candidate.programId === parent.programId &&
          !excludedIds.has(candidate.id) &&
          !candidate.parentInitiativeId,
      )
      .sort(sortInitiatives);
  }

  blockedChildCandidates(parent: Initiative): BlockedChildCandidate[] {
    const excludedIds = new Set([
      parent.id,
      ...this.childHierarchyRows(parent.id).map((row) => row.initiative.id),
    ]);
    return this.initiatives()
      .filter(
        (candidate) =>
          candidate.programId === parent.programId &&
          !excludedIds.has(candidate.id) &&
          Boolean(candidate.parentInitiativeId) &&
          candidate.parentInitiativeId !== parent.id,
      )
      .sort(sortInitiatives)
      .map((initiative) => ({
        initiative,
        parent: initiative.parentInitiativeId ? this.initiativeForId(initiative.parentInitiativeId) : null,
      }));
  }

  valueItemsForInitiative(initiativeId: string) {
    return this.valueItems().filter((value) => value.initiativeId === initiativeId);
  }

  siblingValueItems(valueId: string, initiativeId: string) {
    return this.valueItems().filter(
      (value) => value.id !== valueId && value.initiativeId === initiativeId,
    );
  }

  initiativeForId(initiativeId: string) {
    return this.initiatives().find((initiative) => initiative.id === initiativeId) ?? null;
  }

  programIdForInitiative(initiativeId: string) {
    return this.initiativeForId(initiativeId)?.programId ?? '';
  }

  programName(programId: string | undefined) {
    return this.programs().find((program) => program.id === programId)?.name ?? 'Unassigned';
  }

  areaName(areaId: string | undefined) {
    return this.businessAreas().find((area) => area.id === areaId)?.name ?? 'Unassigned';
  }

  categoryName(categoryId: string | undefined) {
    return this.categories().find((category) => category.id === categoryId)?.categoryName ?? 'Value';
  }

  subTypeName(subTypeId: string | undefined) {
    return this.subTypes().find((subType) => subType.id === subTypeId)?.subtypeName ?? '';
  }

  kpiName(kpiId: string) {
    return this.kpis().find((kpi) => kpi.id === kpiId)?.kpiName ?? kpiId;
  }

  subTypesForCategory(valueCategoryId: string) {
    return this.subTypes().filter((subType) => subType.valueCategoryId === valueCategoryId);
  }

  private programReviewContext(program: ProgramRollup, selected: SearchResult): SearchReviewContext {
    const initiatives = this.programInitiatives(program.id);
    const values = this.valueItemsForProgram(program.id);
    const readiness = this.rollupReadiness(values, initiatives);
    const readyCount = values.filter((value) => this.isReadyValue(value)).length;
    const evidenceNeededCount = values.filter((value) => this.needsEvidenceValue(value)).length;
    return {
      entityLabel: 'Program',
      hierarchyLabel: `${program.name} -> ${initiatives.length} initiative${initiatives.length === 1 ? '' : 's'}`,
      valueStatement:
        program.description ||
        `${program.name} has ${values.length} captured value item${values.length === 1 ? '' : 's'} across its roadmap initiatives.`,
      readinessLabel: readiness.label,
      readinessTone: readiness.tone,
      evidenceLabel: values.length
        ? `${readyCount} ready to brief / ${evidenceNeededCount} need stronger evidence`
        : 'No value items have been captured for this program yet.',
      timingLabel: this.dateRangeLabel(program.startDate, program.endDate),
      nextStep: readiness.nextStep,
      primaryActionLabel: 'Open Program Detail',
      stats: [
        `${values.length} value item${values.length === 1 ? '' : 's'}`,
        `${initiatives.length} initiative${initiatives.length === 1 ? '' : 's'}`,
        selected.matchReason,
      ],
    };
  }

  private initiativeReviewContext(initiative: Initiative, selected: SearchResult): SearchReviewContext {
    const values = this.valueItemsForInitiative(initiative.id);
    const readiness = this.initiativeReadiness(initiative, values);
    const parentTrail = this.hierarchyTrail(initiative).map((parent) => parent.shortTitle || parent.title);
    const hierarchy = [
      this.programName(initiative.programId),
      ...parentTrail,
      initiative.shortTitle || initiative.title,
    ].join(' -> ');
    return {
      entityLabel: 'Initiative',
      hierarchyLabel: hierarchy,
      valueStatement:
        initiative.beneficiarySummary ||
        initiative.description ||
        `${initiative.title} supports ${values.length} captured value item${values.length === 1 ? '' : 's'}.`,
      readinessLabel: readiness.label,
      readinessTone: readiness.tone,
      evidenceLabel: readiness.evidenceLabel,
      timingLabel: this.dateRangeLabel(initiative.startDate, initiative.endDate),
      nextStep: readiness.nextStep,
      primaryActionLabel: 'Open Initiative Catalog',
      stats: [
        `${values.length} value item${values.length === 1 ? '' : 's'}`,
        `${this.childInitiatives(initiative.id).length} child phase${this.childInitiatives(initiative.id).length === 1 ? '' : 's'}`,
        selected.matchReason,
      ],
    };
  }

  private valueReviewContext(value: SearchValueItem, selected: SearchResult): SearchReviewContext {
    const initiative = this.initiativeForId(value.initiativeId);
    const readiness = this.valueReadiness(value, initiative ?? undefined);
    return {
      entityLabel: 'Value item',
      hierarchyLabel: [
        initiative ? this.programName(initiative.programId) : 'Unassigned program',
        initiative?.shortTitle || initiative?.title || 'Unassigned initiative',
        value.title,
      ].join(' -> '),
      valueStatement: value.outcomeStatement || value.title,
      readinessLabel: readiness.label,
      readinessTone: readiness.tone,
      evidenceLabel: readiness.evidenceLabel,
      timingLabel: this.dateRangeLabel(value.startDate, value.endDate),
      nextStep: readiness.nextStep,
      primaryActionLabel: 'Open Value on Timeline',
      stats: [
        this.categoryName(value.valueCategoryId),
        `${this.confidenceLabel(value.confidenceLevel)} confidence`,
        selected.matchReason,
      ],
    };
  }

  private metricReviewContext(kpi: Kpi, selected: SearchResult): SearchReviewContext {
    const values = this.valueItemsForKpi(kpi.id);
    const programs = this.programsForValues(values);
    const initiatives = this.initiativesForValues(values);
    const timing = this.valueTimingSummary(values);
    return {
      entityLabel: 'KPI / Metric',
      hierarchyLabel: selected.hierarchyContext,
      valueStatement:
        kpi.description ||
        `${kpi.kpiName} is a source-owned operational signal linked to roadmap Value Items.`,
      readinessLabel: values.length ? 'On track' : 'Missing value link',
      readinessTone: values.length ? 'ready' : 'evidence',
      evidenceLabel: values.length
        ? `${values.length} roadmap Value Item${values.length === 1 ? '' : 's'} are associated with this source-owned signal.`
        : 'No roadmap Value Items are linked to this KPI / Metric yet.',
      timingLabel: timing,
      nextStep: values.length
        ? 'Open Metric Links to review the Program and Initiative value paths without treating OutcomeLine as the metric owner.'
        : 'Link a Value Item before using this metric in an executive briefing.',
      primaryActionLabel: 'Open Metric Links',
      stats: [
        `${programs.length} Program${programs.length === 1 ? '' : 's'}`,
        `${initiatives.length} Initiative${initiatives.length === 1 ? '' : 's'}`,
        selected.matchReason,
      ],
    };
  }

  private backstageReviewContext(selected: SearchResult): SearchReviewContext {
    const value = this.selectedValue();
    const readiness = value ? this.valueReadiness(value, this.initiativeForId(value.initiativeId) ?? undefined) : null;
    return {
      entityLabel: 'Backstage support',
      hierarchyLabel: selected.hierarchyContext,
      valueStatement:
        value?.outcomeStatement ||
        selected.businessValue ||
        'Source proof and value-link support for executive briefing readiness.',
      readinessLabel: readiness?.label ?? 'Briefing readiness',
      readinessTone: readiness?.tone ?? 'evidence',
      evidenceLabel:
        value?.evidenceSummary?.trim() ||
        'Contributor detail, source proof, and validation support remain available without crowding the default search result.',
      timingLabel: value ? this.dateRangeLabel(value.startDate, value.endDate) : selected.timingCue || 'Timing not set',
      nextStep: 'Open Briefing Readiness to review the support path with governance detail kept backstage.',
      primaryActionLabel: 'Open Briefing Readiness',
      stats: [
        selected.kpiCue || 'KPI / Metric cue needed',
        selected.timingCue || 'Timing not set',
        selected.matchReason,
      ],
    };
  }

  private valueItemsForProgram(programId: string) {
    const initiativeIds = new Set(this.programInitiatives(programId).map((initiative) => initiative.id));
    return this.valueItems().filter((value) => initiativeIds.has(value.initiativeId));
  }

  private valueItemsForKpi(kpiId: string) {
    return this.valueItems().filter(
      (value) =>
        value.kpiIds?.includes(kpiId) ||
        value.linkedKPIs?.some((linkedKpi) => linkedKpi.id === kpiId),
    );
  }

  private initiativesForValues(values: SearchValueItem[]) {
    const initiativeIds = new Set(values.map((value) => value.initiativeId));
    return this.initiatives().filter((initiative) => initiativeIds.has(initiative.id));
  }

  private programsForValues(values: SearchValueItem[]) {
    const programIds = new Set(
      this.initiativesForValues(values).map((initiative) => initiative.programId),
    );
    return this.programs().filter((program) => programIds.has(program.id));
  }

  private prioritizedResults(results: SearchResult[]) {
    const byGroup = new Map<SearchResultGroupKey, SearchResult[]>();
    for (const result of results) {
      const group = byGroup.get(result.group) ?? [];
      group.push(result);
      byGroup.set(result.group, group);
    }
    const chosen: SearchResult[] = [];
    for (const definition of SEARCH_GROUP_DEFINITIONS) {
      const groupResults = (byGroup.get(definition.key) ?? [])
        .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
        .slice(0, MAX_RESULTS_PER_GROUP);
      for (const result of groupResults) {
        if (chosen.length < MAX_RESULTS) {
          chosen.push(result);
        }
      }
    }
    if (chosen.length >= MAX_RESULTS) {
      return chosen;
    }
    const chosenKeys = new Set(chosen.map((result) => result.key));
    for (const result of results) {
      if (chosen.length >= MAX_RESULTS) {
        break;
      }
      if (!chosenKeys.has(result.key)) {
        chosen.push(result);
        chosenKeys.add(result.key);
      }
    }
    return chosen;
  }

  private rollupReadiness(values: SearchValueItem[], initiatives: Initiative[]) {
    if (initiatives.some((initiative) => this.needsSponsorAttention(initiative))) {
      return {
        label: 'Needs decision',
        tone: 'attention' as const,
        nextStep: 'Review paused or blocked initiatives before using this story in an executive discussion.',
      };
    }
    if (!values.length) {
      return {
        label: 'Missing value link',
        tone: 'evidence' as const,
        nextStep: 'Capture at least one business value item so the program has a reviewable value story.',
      };
    }
    const readyCount = values.filter((value) => this.isReadyValue(value)).length;
    const evidenceNeededCount = values.filter((value) => this.needsEvidenceValue(value)).length;
    if (readyCount >= Math.min(2, values.length) && evidenceNeededCount === 0) {
      return {
        label: 'Delivered',
        tone: 'ready' as const,
        nextStep: 'Open Program Detail to brief the strongest outcomes with their evidence caveats visible.',
      };
    }
    if (evidenceNeededCount > 0) {
      return {
        label: 'Missing value link',
        tone: 'evidence' as const,
        nextStep: 'Strengthen evidence summaries before this program anchors a leadership review.',
      };
    }
    return {
      label: 'Upcoming',
      tone: 'forecast' as const,
      nextStep: 'Use the timeline focus to confirm when the forecast value is expected to land.',
    };
  }

  private initiativeReadiness(initiative: Initiative, values: SearchValueItem[]) {
    if (this.needsSponsorAttention(initiative)) {
      return {
        label: 'Needs decision',
        tone: 'attention' as const,
        evidenceLabel: 'Initiative status needs leadership context before executive use.',
        nextStep: 'Open Initiative Catalog to review the status and value coverage with its program context.',
      };
    }
    if (!values.length) {
      return {
        label: 'Missing value link',
        tone: 'evidence' as const,
        evidenceLabel: 'No value items are linked to this initiative yet.',
        nextStep: 'Add or link a value item before using this initiative in a benefit story.',
      };
    }
    const readyCount = values.filter((value) => this.isReadyValue(value)).length;
    const evidenceNeededCount = values.filter((value) => this.needsEvidenceValue(value)).length;
    if (readyCount > 0 && evidenceNeededCount === 0) {
      return {
        label: 'Delivered',
        tone: 'ready' as const,
        evidenceLabel: `${readyCount} value item${readyCount === 1 ? '' : 's'} have enough evidence for briefing.`,
        nextStep: 'Open the initiative to review the supporting value items and hierarchy context.',
      };
    }
    if (evidenceNeededCount > 0) {
      return {
        label: 'Missing value link',
        tone: 'evidence' as const,
        evidenceLabel: `${evidenceNeededCount} value item${evidenceNeededCount === 1 ? '' : 's'} need stronger evidence basis.`,
        nextStep: 'Open the initiative and strengthen the evidence basis before sponsor review.',
      };
    }
    return {
      label: 'Upcoming',
      tone: 'forecast' as const,
      evidenceLabel: 'Value items are captured, but evidence should be monitored as the roadmap progresses.',
      nextStep: 'Open the timeline focus to review timing and related value items.',
    };
  }

  private valueReadiness(value: SearchValueItem, initiative?: Initiative) {
    if (initiative && this.needsSponsorAttention(initiative)) {
      return {
        label: 'Needs decision',
        tone: 'attention' as const,
        evidenceLabel: 'The parent initiative needs leadership context before this value item is briefed.',
        nextStep: 'Open the initiative or program context before using this value item in a review.',
      };
    }
    if (this.isReadyValue(value)) {
      return {
        label: 'Delivered',
        tone: 'ready' as const,
        evidenceLabel: value.evidenceSummary?.trim() || 'Evidence basis is captured on the value item.',
        nextStep: 'Open the timeline focus to see where this ready value lands in the roadmap story.',
      };
    }
    if (this.needsEvidenceValue(value)) {
      return {
        label: 'Missing value link',
        tone: 'evidence' as const,
        evidenceLabel: value.evidenceSummary?.trim() || 'No evidence summary is captured yet.',
        nextStep: 'Open contributor detail only if you need to strengthen the source proof or value language.',
      };
    }
    return {
      label: 'Upcoming',
      tone: 'forecast' as const,
      evidenceLabel: value.evidenceSummary?.trim() || 'Forecast value should be validated as evidence matures.',
      nextStep: 'Open the timeline focus to review timing and nearby value items.',
    };
  }

  private isReadyValue(value: SearchValueItem) {
    return (
      value.quantificationType === 'measured_numeric' ||
      (value.confidenceLevel === 'high' && this.hasEvidence(value))
    );
  }

  private needsEvidenceValue(value: SearchValueItem) {
    return !this.hasEvidence(value) || value.confidenceLevel === 'low';
  }

  private hasEvidence(value: SearchValueItem) {
    return Boolean(value.evidenceSummary?.trim());
  }

  private needsSponsorAttention(initiative: Initiative) {
    return initiative.status === 'on_hold' || initiative.status === 'cancelled';
  }

  private confidenceLabel(value: ConfidenceLevel | undefined) {
    return value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : 'Medium';
  }

  private dateRangeLabel(startDate: string | undefined, endDate: string | null | undefined) {
    if (startDate && endDate && startDate !== endDate) {
      return `${startDate} to ${endDate}`;
    }
    return startDate || endDate || 'Timing not set';
  }

  private timelineContinuityParams() {
    const currentParams = this.router.parseUrl(this.router.url).queryParams as Record<string, unknown>;
    const keepKeys = [
      'preset',
      'view',
      'startDate',
      'endDate',
      'viewportStart',
      'viewportEnd',
      'timelineHorizonStart',
      'timelineHorizonEnd',
      'zoomLevel',
      'businessAreaId',
      'valueCategoryId',
      'impactScore',
      'confidence',
      'recentWindowDays',
      'upcomingWindowDays',
      'reviewBaselineDate',
    ];
    return Object.fromEntries(
      keepKeys
        .map((key) => {
          const value = currentParams[key];
          return typeof value === 'string' && value.trim() ? [key, value] : null;
        })
        .filter((entry): entry is [string, string] => Boolean(entry)),
    );
  }

  private loadData(afterLoad?: () => void) {
    this.loading.set(true);
    forkJoin({
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      valueItems: this.api.valueItems(),
      categories: this.api.categories(),
      subTypes: this.api.subTypes(),
      kpis: this.api.kpis(),
    }).subscribe({
      next: (result) => {
        this.businessAreas.set(result.businessAreas);
        this.programs.set(result.programs);
        this.initiatives.set(result.initiatives);
        this.valueItems.set(result.valueItems as SearchValueItem[]);
        this.categories.set(result.categories);
        this.subTypes.set(result.subTypes);
        this.kpis.set(result.kpis);
        this.loading.set(false);
        this.hydrateFormsFromSelection();
        afterLoad?.();
      },
      error: () => {
        this.loading.set(false);
        this.saveError.set('Search index could not load from the API.');
      },
    });
  }

  private refreshDataKeepingSelection() {
    this.loadData(() => this.hydrateFormsFromSelection());
  }

  private hydrateFormsFromSelection() {
    const program = this.selectedProgram();
    if (program) {
      this.programForm = {
        name: program.name,
        description: program.description,
        businessAreaId: program.businessAreaId,
        sponsorName: program.sponsorName,
        startDate: program.startDate,
        endDate: program.endDate,
      };
      return;
    }

    const initiative = this.selectedInitiative();
    if (initiative) {
      this.initiativeForm = {
        programId: initiative.programId,
        parentInitiativeId: initiative.parentInitiativeId ?? '',
        title: initiative.title,
        shortTitle: initiative.shortTitle,
        description: initiative.description,
        initiativeType: initiative.initiativeType,
        status: initiative.status,
        businessAreaId: initiative.businessAreaId,
        sponsorName: initiative.sponsorName,
        beneficiarySummary: initiative.beneficiarySummary,
        startDate: initiative.startDate,
        endDate: initiative.endDate,
      };
      return;
    }

    const value = this.selectedValue();
    if (value) {
      this.valueForm = {
        initiativeId: value.initiativeId,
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
        endDate: value.endDate ?? '',
        isPointInTime: value.isPointInTime,
        evidenceSummary: value.evidenceSummary ?? '',
        notes: value.notes ?? '',
        kpiIds: [...(value.kpiIds ?? [])],
      };
    }
  }

  private programResult(program: ProgramRollup, query: string) {
    const candidates: SearchMatchCandidate[] = [
      { label: 'Program name', value: program.name },
      { label: 'Value thesis', value: program.description },
      { label: 'Program sponsor', value: program.sponsorName },
      { label: 'Business area', value: this.areaName(program.businessAreaId) },
    ];
    const fields = [...candidates.map((candidate) => candidate.value ?? ''), 'program portfolio strategic roadmap'];
    const score = scoreFields(fields, query, program.name);
    return score
      ? {
          ...this.resultFromProgram(program),
          matchReason: matchReason(candidates, query, 'Program context'),
          score,
        }
      : null;
  }

  private initiativeResult(initiative: Initiative, query: string) {
    const candidates: SearchMatchCandidate[] = [
      { label: 'Initiative name', value: initiative.title },
      { label: 'Short label', value: initiative.shortTitle },
      { label: 'Value context', value: initiative.description },
      { label: 'Program sponsor', value: initiative.sponsorName },
      { label: 'Supported outcome', value: initiative.beneficiarySummary },
      { label: 'Readiness state', value: initiative.status },
      { label: 'Initiative type', value: initiative.initiativeType },
      { label: 'Program', value: this.programName(initiative.programId) },
      { label: 'Business area', value: this.areaName(initiative.businessAreaId) },
    ];
    const fields = [...candidates.map((candidate) => candidate.value ?? ''), 'initiative roadmap project workstream'];
    const score = scoreFields(fields, query, initiative.title);
    return score
      ? {
          ...this.resultFromInitiative(initiative),
          matchReason: matchReason(candidates, query, 'Initiative context'),
          score,
        }
      : null;
  }

  private valueResult(value: SearchValueItem, query: string) {
    const initiative = this.initiativeForId(value.initiativeId);
    const candidates: SearchMatchCandidate[] = [
      { label: 'Value title', value: value.title },
      { label: 'Outcome statement', value: value.outcomeStatement },
      { label: 'Source language', value: value.technicalInputSummary },
      { label: 'Proof source', value: value.evidenceSummary },
      { label: 'Review note', value: value.notes },
      { label: 'Benefit posture', value: value.impactLabel },
      { label: 'Readiness state', value: value.confidenceLevel },
      { label: 'Category', value: this.categoryName(value.valueCategoryId) },
      { label: 'Subtype', value: this.subTypeName(value.valueSubTypeId) },
      { label: 'Initiative name', value: initiative?.title },
      { label: 'Program', value: initiative ? this.programName(initiative.programId) : '' },
      { label: 'Supported outcome', value: value.kpiIds.map((kpiId) => this.kpiName(kpiId)).join(' ') },
    ];
    const fields = [...candidates.map((candidate) => candidate.value ?? ''), 'incremental value value item outcome milestone KPI'];
    const score = scoreFields(fields, query, value.title);
    return score
      ? {
          ...this.resultFromValue(value),
          matchReason: matchReason(candidates, query, 'Value story'),
          score,
        }
      : null;
  }

  private metricResult(kpi: Kpi, query: string) {
    const values = this.valueItemsForKpi(kpi.id);
    const initiatives = this.initiativesForValues(values);
    const programs = this.programsForValues(values);
    const candidates: SearchMatchCandidate[] = [
      { label: 'KPI / Metric', value: kpi.kpiName },
      { label: 'Metric description', value: kpi.description },
      { label: 'Business area', value: this.areaName(kpi.businessAreaId) },
      { label: 'Executive family', value: kpi.executiveFamily },
      { label: 'Operational domain', value: kpi.operationalDomain },
      { label: 'Measure category', value: kpi.measureCategory },
      { label: 'Primary measure', value: kpi.primaryMeasureName },
      { label: 'Linked Programs', value: programs.map((program) => program.name).join(' ') },
      { label: 'Linked Initiatives', value: initiatives.map((initiative) => initiative.title).join(' ') },
      { label: 'Linked Value Items', value: values.map((value) => value.title).join(' ') },
    ];
    const fields = [
      ...candidates.map((candidate) => candidate.value ?? ''),
      'KPI Metric source-owned operational signal roadmap value movement',
    ];
    const score = scoreFields(fields, query, kpi.kpiName);
    return score
      ? {
          ...this.resultFromMetric(kpi),
          matchReason: matchReason(candidates, query, 'KPI / Metric context'),
          score,
        }
      : null;
  }

  private backstageResult(value: SearchValueItem, query: string) {
    const supportCorpus = this.backstageSupportCorpus(value);
    const candidates: SearchMatchCandidate[] = [
      { label: 'Source proof', value: value.evidenceSummary },
      { label: 'Contributor note', value: value.notes },
      { label: 'Source handoff', value: value.technicalInputSummary },
      { label: 'Value pattern', value: value.sourceTemplateTitle },
      { label: 'Validation support', value: supportCorpus },
    ];
    const fields = [
      ...candidates.map((candidate) => candidate.value ?? ''),
      'briefing readiness source proof value link validation support contributor detail backstage ContributionClaim EvidenceSignal RepairAction repair queue mapping rule coverage matrix claim lifecycle',
    ];
    const score = scoreFields(fields, query, `Support for ${value.title}`);
    return score
      ? {
          ...this.resultFromBackstageValue(value),
          matchReason: matchReason(candidates, query, 'Backstage support'),
          score: Math.max(1, score - 12),
        }
      : null;
  }

  private resultFromProgram(program: ProgramRollup): SearchResult {
    const values = this.valueItemsForProgram(program.id);
    const initiatives = this.programInitiatives(program.id);
    return {
      key: `program:${program.id}`,
      type: 'program',
      group: 'programs',
      id: program.id,
      title: program.name,
      subtitle: `Portfolio > Program | ${this.areaName(program.businessAreaId)}`,
      description:
        program.description ||
        `${program.valueItemCount} Value Items across roadmap Initiatives.`,
      hierarchyContext: `Portfolio > ${program.name}`,
      businessValue:
        program.description ||
        `${program.name} connects ${initiatives.length} Initiative${initiatives.length === 1 ? '' : 's'} to incremental Value Items.`,
      eyebrow: 'Program',
      matchReason: 'Program context',
      meta: [
        `${initiatives.length} Initiative${initiatives.length === 1 ? '' : 's'}`,
        `${program.valueItemCount} Value Item${program.valueItemCount === 1 ? '' : 's'}`,
        program.sponsorName || 'Sponsor not assigned',
      ],
      score: 0,
      timingCue: this.valueTimingSummary(values),
      kpiCue: this.topKpiCueForValues(values),
      programId: program.id,
    };
  }

  private resultFromInitiative(initiative: Initiative): SearchResult {
    const values = this.valueItemsForInitiative(initiative.id);
    const programName = this.programName(initiative.programId);
    return {
      key: `initiative:${initiative.id}`,
      type: 'initiative',
      group: 'initiatives',
      id: initiative.id,
      title: initiative.title,
      subtitle: `Portfolio > ${programName} > Initiative`,
      description:
        initiative.beneficiarySummary ||
        initiative.description ||
        'Business outcome needs a concise executive statement.',
      hierarchyContext: `Portfolio > ${programName} > ${initiative.shortTitle || initiative.title}`,
      businessValue:
        initiative.beneficiarySummary ||
        initiative.description ||
        `${initiative.title} needs a business outcome statement before briefing.`,
      eyebrow: 'Initiative',
      matchReason: 'Initiative context',
      meta: [
        this.executiveStatusForInitiative(initiative),
        `${initiative.valueItemCount} Value Item${initiative.valueItemCount === 1 ? '' : 's'}`,
        this.areaName(initiative.businessAreaId),
      ],
      score: 0,
      timingCue: this.valueTimingSummary(values),
      kpiCue: this.topKpiCueForValues(values),
      programId: initiative.programId,
    };
  }

  private resultFromValue(value: SearchValueItem): SearchResult {
    const initiative = this.initiativeForId(value.initiativeId);
    const programName = initiative ? this.programName(initiative.programId) : 'Unassigned Program';
    const initiativeName = initiative?.shortTitle || initiative?.title || 'Unassigned Initiative';
    return {
      key: `value:${value.id}`,
      type: 'value',
      group: 'values',
      id: value.id,
      title: value.title,
      subtitle: `Portfolio > ${programName} > ${initiativeName} > Value Item`,
      description:
        value.outcomeStatement || 'Business value statement needed before executive briefing.',
      hierarchyContext: `Portfolio > ${programName} > ${initiativeName}`,
      businessValue:
        value.outcomeStatement || 'Business value statement needed before executive briefing.',
      eyebrow: 'Value Item',
      matchReason: 'Value story',
      meta: [
        `Value score ${formatNeedleMoverScore(value.impactScore)}`,
        value.startDate || 'Date needed',
        this.categoryName(value.valueCategoryId),
      ],
      score: 0,
      timingCue: this.valueTimingCue(value),
      kpiCue: this.kpiCueForValue(value),
      programId: initiative?.programId,
      initiativeId: value.initiativeId,
      valueItemId: value.id,
    };
  }

  private resultFromMetric(kpi: Kpi): SearchResult {
    const values = this.valueItemsForKpi(kpi.id);
    const programs = this.programsForValues(values);
    const initiatives = this.initiativesForValues(values);
    return {
      key: `metric:${kpi.id}`,
      type: 'metric',
      group: 'metrics',
      id: kpi.id,
      title: kpi.kpiName,
      subtitle: `Portfolio > KPI / Metric | ${this.areaName(kpi.businessAreaId)}`,
      description:
        kpi.description ||
        'Source-owned operational metric linked to roadmap Value Items.',
      hierarchyContext: programs.length
        ? `Portfolio > ${programs.length} Program${programs.length === 1 ? '' : 's'} > KPI / Metric`
        : 'Portfolio > KPI / Metric',
      businessValue:
        values.length > 0
          ? `${values.length} Value Item${values.length === 1 ? '' : 's'} associated with this source-owned operational signal.`
          : 'No Value Items are linked yet; keep this backstage until the value path is clear.',
      eyebrow: 'KPI / Metric',
      matchReason: 'KPI / Metric context',
      meta: [
        `${programs.length} Program${programs.length === 1 ? '' : 's'}`,
        `${initiatives.length} Initiative${initiatives.length === 1 ? '' : 's'}`,
        `${values.length} Value Item${values.length === 1 ? '' : 's'}`,
      ],
      score: 0,
      timingCue: this.valueTimingSummary(values),
      kpiCue: 'Source-owned KPI / Metric',
      metricId: kpi.id,
      programId: programs.length === 1 ? programs[0].id : undefined,
      initiativeId: initiatives.length === 1 ? initiatives[0].id : undefined,
    };
  }

  private resultFromBackstageValue(value: SearchValueItem): SearchResult {
    const initiative = this.initiativeForId(value.initiativeId);
    const programName = initiative ? this.programName(initiative.programId) : 'Unassigned Program';
    const initiativeName = initiative?.shortTitle || initiative?.title || 'Unassigned Initiative';
    const sourceProofCount = this.sourceProofCount(value);
    return {
      key: `backstage:${value.id}`,
      type: 'backstage',
      group: 'backstage',
      id: `${value.id}:support`,
      title: `Support for ${value.title}`,
      subtitle: `Portfolio > ${programName} > ${initiativeName} > Value Item support`,
      description: 'Source proof, validation support, and contributor detail for this Value Item.',
      hierarchyContext: `Portfolio > ${programName} > ${initiativeName} > ${value.title}`,
      businessValue:
        value.outcomeStatement ||
        'Business value statement needed before executive briefing.',
      eyebrow: 'Backstage support',
      matchReason: 'Backstage support',
      meta: [
        sourceProofCount
          ? `${sourceProofCount} source proof item${sourceProofCount === 1 ? '' : 's'}`
          : 'Source proof needed',
        value.kpiIds?.length ? 'Value link support' : 'KPI / Metric link needed',
      ],
      score: 0,
      timingCue: this.valueTimingCue(value),
      kpiCue: this.kpiCueForValue(value),
      programId: initiative?.programId,
      initiativeId: value.initiativeId,
      valueItemId: value.id,
    };
  }

  private valueTimingSummary(values: SearchValueItem[]) {
    if (!values.length) {
      return 'No Value Items linked';
    }
    const recent = values.filter((value) => !this.isUpcomingValue(value)).length;
    const upcoming = values.length - recent;
    if (recent && upcoming) {
      return `${recent} recent / ${upcoming} upcoming`;
    }
    if (upcoming) {
      return `${upcoming} upcoming`;
    }
    return `${recent} recent`;
  }

  private valueTimingCue(value: SearchValueItem) {
    const date = value.startDate || value.endDate || '';
    if (!date) {
      return 'Date needed';
    }
    return `${this.isUpcomingValue(value) ? 'Upcoming' : 'Delivered'} ${date}`;
  }

  private topKpiCueForValues(values: SearchValueItem[]) {
    const counts = new Map<string, number>();
    for (const value of values) {
      for (const kpiId of value.kpiIds ?? []) {
        counts.set(kpiId, (counts.get(kpiId) ?? 0) + 1);
      }
      for (const linkedKpi of value.linkedKPIs ?? []) {
        counts.set(linkedKpi.id, (counts.get(linkedKpi.id) ?? 0) + 1);
      }
    }
    const topKpiId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return topKpiId ? `KPI / Metric: ${this.kpiName(topKpiId)}` : 'KPI / Metric link needed';
  }

  private kpiCueForValue(value: SearchValueItem) {
    const names = [
      ...new Set([
        ...(value.kpiIds ?? []).map((kpiId) => this.kpiName(kpiId)),
        ...(value.linkedKPIs ?? []).map((kpi) => kpi.kpiName),
      ]),
    ].filter(Boolean);
    if (!names.length) {
      return 'KPI / Metric link needed';
    }
    const visibleNames = names.slice(0, 2).join(', ');
    return `KPI / Metric: ${visibleNames}${names.length > 2 ? ` +${names.length - 2}` : ''}`;
  }

  private isUpcomingValue(value: SearchValueItem) {
    const date = parseSearchDate(value.startDate || value.endDate || '');
    if (!date) {
      return true;
    }
    return date.getTime() > startOfToday().getTime();
  }

  private executiveStatusForInitiative(initiative: Initiative) {
    if (initiative.status === 'completed') {
      return 'Complete';
    }
    if (initiative.status === 'on_hold' || initiative.status === 'cancelled') {
      return 'Needs decision';
    }
    if (initiative.status === 'in_progress') {
      return 'On track';
    }
    return 'Upcoming';
  }

  private backstageSupportCorpus(value: SearchValueItem) {
    return (value.contributionClaims ?? [])
      .flatMap((claim) => [
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        claim.reviewOwner,
        claim.reviewNotes,
        claim.nextReviewDate,
        claim.realizationStatus,
        claim.confidence,
        ...(claim.evidenceSignals ?? []).flatMap((signal) => [
          signal.signalName,
          signal.signalSummary,
          signal.sourceLabel,
          signal.sourceSystem,
          signal.operationalUnit,
          signal.site,
          signal.plant,
          signal.productionLine,
          signal.supplierName,
          signal.productFamily,
          signal.customerSegment,
          signal.reviewOwner,
          signal.nextProofStep,
          signal.notes,
        ]),
      ])
      .filter((value): value is string => Boolean(value))
      .join(' ');
  }

  private sourceProofCount(value: SearchValueItem) {
    const signalCount = (value.contributionClaims ?? []).reduce(
      (count, claim) => count + (claim.evidenceSignals?.length ?? 0),
      0,
    );
    return signalCount + (value.evidenceSummary?.trim() ? 1 : 0);
  }

  private programIdForResult(result: SearchResult) {
    if (result.type === 'program') {
      return result.id;
    }
    if (result.programId) {
      return result.programId;
    }
    if (result.type === 'value') {
      return this.programIdForInitiative(result.initiativeId ?? '');
    }
    return '';
  }

  private clampHighlight() {
    const max = Math.max(0, this.results().length - 1);
    this.highlightedIndex.set(Math.min(this.highlightedIndex(), max));
  }

  private removeParentRelation(initiative: Initiative, formerParentTitle: string) {
    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');
    this.api
      .updateInitiative(initiative.id, { parentInitiativeId: null })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.saveMessage.set(`${initiative.title} is no longer nested under ${formerParentTitle}.`);
          this.refreshDataKeepingSelection();
        },
        error: (error) => {
          this.saving.set(false);
          this.saveError.set(
            this.errorMessage(error, 'The initiative relationship could not be removed.'),
          );
        },
      });
  }

  private openConfirmation(state: ConfirmationState, action: () => void) {
    this.confirmationAction = action;
    this.confirmationState.set(state);
  }

  private wouldCreateInitiativeCycle(parentId: string, childId: string) {
    return parentId === childId || this.childHierarchyRows(childId).some((row) => row.initiative.id === parentId);
  }

  private isDescendantInitiative(rootId: string, candidateId: string) {
    return this.childHierarchyRows(rootId).some((row) => row.initiative.id === candidateId);
  }

  private errorMessage(error: unknown, fallback: string) {
    const payload = (error as { error?: { message?: string | string[]; errors?: Array<{ message?: string }> } })?.error;
    if (Array.isArray(payload?.message) && payload.message.length) {
      return payload.message.join(' ');
    }
    if (typeof payload?.message === 'string' && payload.message.trim()) {
      return payload.message;
    }
    if (Array.isArray(payload?.errors) && payload.errors.length) {
      const message = payload.errors
        .map((item) => item.message)
        .filter((value): value is string => Boolean(value))
        .join(' ');
      if (message) {
        return message;
      }
    }
    const directMessage = (error as { message?: string })?.message;
    return typeof directMessage === 'string' && directMessage.trim() ? directMessage : fallback;
  }

  private emptyProgramForm(): ProgramForm {
    return { name: '', description: '', businessAreaId: '', sponsorName: '', startDate: '', endDate: '' };
  }

  private emptyInitiativeForm(): InitiativeForm {
    return {
      programId: '',
      parentInitiativeId: '',
      title: '',
      shortTitle: '',
      description: '',
      initiativeType: 'project',
      status: 'planned',
      businessAreaId: '',
      sponsorName: '',
      beneficiarySummary: '',
      startDate: '',
      endDate: '',
    };
  }

  private emptyValueForm(): ValueForm {
    return {
      initiativeId: '',
      valueCategoryId: '',
      valueSubTypeId: '',
      title: '',
      outcomeStatement: '',
      technicalInputSummary: '',
      impactScore: 5,
      quantificationType: 'qualitative',
      confidenceLevel: 'medium',
      beneficiaryType: 'internal_operations',
      startDate: '',
      endDate: '',
      isPointInTime: true,
      evidenceSummary: '',
      notes: '',
      kpiIds: [],
    };
  }
}

function orderedDates(startDate: string, endDate: string) {
  if (startDate && endDate && startDate > endDate) {
    return { startDate: endDate, endDate: startDate };
  }
  return { startDate, endDate };
}

function scoreFields(fields: string[], query: string, title: string) {
  const normalizedQuery = normalize(query);
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (!tokens.length) {
    return 0;
  }
  let score = 0;
  const normalizedTitle = normalize(title);
  if (normalizedTitle === normalizedQuery) {
    score += 120;
  } else if (normalizedTitle.startsWith(normalizedQuery)) {
    score += 80;
  } else if (normalizedTitle.includes(normalizedQuery)) {
    score += 45;
  }
  fields.forEach((field, fieldIndex) => {
    const normalizedField = normalize(field);
    if (!normalizedField) {
      return;
    }
    if (normalizedField.includes(normalizedQuery)) {
      score += Math.max(8, 30 - fieldIndex * 3);
    }
    for (const token of tokens) {
      if (normalizedField.split(' ').some((word) => word.startsWith(token))) {
        score += Math.max(3, 12 - fieldIndex);
      } else if (normalizedField.includes(token)) {
        score += Math.max(1, 5 - fieldIndex);
      }
    }
  });
  return score;
}

function matchReason(candidates: SearchMatchCandidate[], query: string, fallback: string) {
  const normalizedQuery = normalize(query);
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  const match = candidates.find((candidate) =>
    normalizedFieldMatches(candidate.value, normalizedQuery, tokens),
  );
  if (!match) {
    return fallback;
  }
  const snippet = compactSnippet(match.value);
  return snippet ? `${match.label}: ${snippet}` : match.label;
}

function normalizedFieldMatches(
  value: string | undefined,
  normalizedQuery: string,
  tokens: string[],
) {
  const normalizedValue = normalize(value);
  if (!normalizedValue) {
    return false;
  }
  if (normalizedValue.includes(normalizedQuery)) {
    return true;
  }
  return tokens.every((token) =>
    normalizedValue.split(' ').some((word) => word.startsWith(token) || word.includes(token)),
  );
}

function compactSnippet(value: string | undefined, maxLength = 76) {
  const compact = (value ?? '').replace(/\s+/g, ' ').trim();
  if (compact.length <= maxLength) {
    return compact;
  }
  return `${compact.slice(0, maxLength - 1).trim()}...`;
}

function parseSearchDate(value: string) {
  if (!value) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(year, month - 1, day);
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function normalize(value: string | undefined) {
  return (value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function flattenInitiativeHierarchy(initiatives: Initiative[], rootId: string) {
  const childrenByParent = new Map<string, Initiative[]>();
  for (const initiative of initiatives) {
    if (!initiative.parentInitiativeId) {
      continue;
    }
    const bucket = childrenByParent.get(initiative.parentInitiativeId) ?? [];
    bucket.push(initiative);
    childrenByParent.set(initiative.parentInitiativeId, bucket);
  }
  for (const bucket of childrenByParent.values()) {
    bucket.sort(sortInitiatives);
  }

  const rows: InitiativeHierarchyRow[] = [];
  const visited = new Set<string>();
  const walk = (parentId: string, depth: number) => {
    for (const child of childrenByParent.get(parentId) ?? []) {
      if (visited.has(child.id)) {
        continue;
      }
      visited.add(child.id);
      rows.push({
        initiative: child,
        depth,
        childCount: childrenByParent.get(child.id)?.length ?? 0,
      });
      walk(child.id, depth + 1);
    }
  };
  walk(rootId, 1);
  return rows;
}

function sortInitiatives(a: Initiative, b: Initiative) {
  return a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title);
}
