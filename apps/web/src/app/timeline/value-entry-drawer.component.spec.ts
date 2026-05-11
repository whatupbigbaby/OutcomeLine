import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CreateValueItemRequest,
  GenerateValueSuggestionsRequest,
  IncrementalValueItem,
  OutcomeContributionSuggestionInput,
  UpdateValueItemRequest,
  ValueItemContributionClaim,
  ValueSuggestion,
  ValueTemplate,
  EvidenceSignal,
} from '@value-trak/types';
import {
  businessArea,
  existingValueItem,
  parentInitiative,
  program,
  scheduleContributionClaim,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
  valueSuggestion,
  valueTemplate,
} from '../testing/value-trak-test-fixtures';
import { ValueTrakApi } from '../core/api.service';
import { LOCAL_SEARCH_DEBOUNCE_MS } from '../core/search/local-search';
import { ValueEntryDrawerComponent } from './value-entry-drawer.component';
import type {
  ValueEntryDraftQualitySignal,
  ValueEntrySaveFeedback,
} from './value-entry-drawer-view-model';

const outcomeContext: Partial<OutcomeContributionSuggestionInput> = {
  programName: 'Material Readiness and Supply Constraints',
  programObjective: 'Expose supplier constraints before they block final assembly starts.',
  programBusinessAreaName: businessArea.name,
  parentOutcomeNames: ['Schedule Adherence'],
};

type DrawerState = {
  model: {
    id: string;
    initiativeId: string;
    title: string;
    outcomeStatement: string;
    technicalInputSummary: string;
    sourceTemplateId?: string;
    valueCategoryId: string;
    valueSubTypeId: string;
    impactScore: number;
    quantificationType: string;
    startDate: string;
    endDate: string | null;
    isPointInTime: boolean;
    evidenceSummary: string;
    notes: string;
    kpiIds: string[];
    contributionClaims: ValueItemContributionClaim[];
  };
  claimDraft: ValueItemContributionClaim;
  errors: () => Record<string, string | undefined>;
  saveError: () => string;
  saveSuccess: () => string;
  saveFeedback: () => ValueEntrySaveFeedback | null;
  saveClosePending: () => boolean;
  draftQualitySignals: () => ValueEntryDraftQualitySignal[];
  suggesting: () => boolean;
  suggestions: () => ValueSuggestion[];
  suggestionNotice: () => string;
  mappingApplied: () => boolean;
  mappingPanelMode: () => string;
  linkOutcomeOpen: () => boolean;
  evidenceDraft: {
    sourceSystem: EvidenceSignal['sourceSystem'] | '';
    sourceLabel: string;
    evidenceType: EvidenceSignal['evidenceType'];
    signalName: string;
    signalSummary: string;
  };
  evidenceSignals: () => NonNullable<ValueItemContributionClaim['evidenceSignals']>;
  setTemplateSearch: (value: string) => void;
  filteredTemplates: () => ValueTemplate[];
};

const aogTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-aog-response',
  templateName: 'AOG Response Time Reduction',
  shortLabel: 'AOG response',
  defaultTitle: 'Reduced AOG engineering response time',
  shortTitle: 'AOG response',
  defaultOutcomeStatement:
    'Product support teams reduce median AOG response time for grounded aircraft.',
  suggestedKpiKeywords: ['AOG response', 'downtime avoided'],
  functionalScope: 'Product Support',
};

const supplierCommitmentTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-supplier-commitment-recovery',
  templateName: 'Supplier Commitment Recovery',
  shortLabel: 'Supplier commitment',
  defaultTitle: 'Faster shortage recovery from supplier commitment gaps',
  shortTitle: 'Supplier recovery',
  defaultOutcomeStatement:
    'Supply teams can prioritize late purchase orders and ASN issues before supplier slips affect committed work.',
  defaultDescription:
    'Supplier Portal review for past-due PO confirmations, ASN accuracy, and supplier slip warnings.',
  suggestedKpiKeywords: ['Past-Due PO Lines', 'ASN Accuracy', 'supplier commitment'],
  functionalScope: 'Supply Chain',
};

const machineCapacityTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-machine-capacity',
  templateName: 'Machine Capacity Risk',
  shortLabel: 'Machine capacity',
  defaultTitle: 'Machine capacity risk surfaced before downtime impact',
  shortTitle: 'Machine capacity',
  defaultOutcomeStatement:
    'Operations teams see constrained-machine risk and downtime signals before capacity is lost.',
  defaultDescription:
    'Use when Machine Telemetry, CMMS, or maintenance work-order proof supports a factory-machine readiness story.',
  suggestedKpiKeywords: ['OEE', 'Unplanned Downtime', 'Machine Telemetry', 'CMMS'],
  kpiTags: ['OEE', 'Critical Machine Connectivity'],
  functionalScope: 'Manufacturing Operations',
};

const engineeringDrawerSuggestion: ValueSuggestion = {
  ...valueSuggestion,
  suggestedTitle: 'Reduced waiting time for engineering dispositions',
  suggestedOutcomeStatement:
    'Manufacturing and engineering teams can get disposition decisions and engineering support sooner, reducing waiting time for production blockers, deviations, or nonconformance closure.',
  suggestedValueCategory: {
    id: 'cat-engineering',
    categoryName: 'Manufacturing Engineering Effectiveness',
  },
  suggestedValueSubType: {
    id: 'sub-engineering-response',
    subtypeName: 'Engineering Response to Production Issues',
  },
  suggestedKPIs: [
    {
      id: 'kpi-technical-disposition',
      kpiKey: 'technical-disposition-turnaround',
      kpiName: 'Technical Disposition Turnaround Time',
      description: 'Elapsed time to provide approved engineering disposition.',
      businessAreaId: 'ba-eng',
      unitOfMeasure: 'hours',
    },
  ],
  explanation:
    'Strong match: matched engineering disposition / mrb support signals in the rough contributor text.',
};

const supplyDrawerSuggestion: ValueSuggestion = {
  ...valueSuggestion,
  suggestedTitle: 'Supplier shortage risk surfaced before line impact',
  suggestedOutcomeStatement:
    'Supply and material planning teams can see supplier delays, quality risk, and inbound material issues earlier, reducing surprise shortages before they affect committed work.',
  suggestedValueCategory: {
    id: 'cat-supply-chain',
    categoryName: 'Supply Chain Performance',
  },
  suggestedValueSubType: {
    id: 'sub-supplier-visibility',
    subtypeName: 'Supplier Visibility',
  },
  suggestedKPIs: [shortageWarningKpi],
  explanation:
    'Strong match: matched supplier delay visibility signals in the rough contributor text.',
};

@Component({
  imports: [ValueEntryDrawerComponent],
  template: `
    <ivt-value-entry-drawer
      [programs]="programs"
      [initiatives]="initiatives"
      [categories]="categories"
      [subTypes]="subTypes"
      [templates]="templates"
      [kpis]="kpis"
      [outcomeContext]="outcomeContext"
    ></ivt-value-entry-drawer>
  `,
})
class DrawerHostComponent {
  programs = [program];
  initiatives = [parentInitiative];
  categories = [valueCategory];
  subTypes = [valueSubType];
  templates = [valueTemplate];
  kpis = [shortageWarningKpi];
  outcomeContext = outcomeContext;
}

function createApiMock() {
  return {
    suggestions: vi.fn((_payload: GenerateValueSuggestionsRequest) => of([] as ValueSuggestion[])),
    createValueItem: vi.fn((_payload: CreateValueItemRequest) => of({} as IncrementalValueItem)),
    updateValueItem: vi.fn((_id: string, _payload: UpdateValueItemRequest) =>
      of({} as IncrementalValueItem),
    ),
  };
}

describe('ValueEntryDrawerComponent', () => {
  let api: ReturnType<typeof createApiMock>;

  beforeEach(async () => {
    api = createApiMock();
    await TestBed.configureTestingModule({
      imports: [DrawerHostComponent, ValueEntryDrawerComponent],
      providers: [{ provide: ValueTrakApi, useValue: api }],
    }).compileComponents();
  });

  function createDrawer(
    valueItem?: IncrementalValueItem,
    configureBeforeFirstRender?: (state: DrawerState) => void,
  ) {
    const fixture = TestBed.createComponent(ValueEntryDrawerComponent);
    fixture.componentRef.setInput('programs', [program]);
    fixture.componentRef.setInput('initiatives', [parentInitiative]);
    fixture.componentRef.setInput('categories', [valueCategory]);
    fixture.componentRef.setInput('subTypes', [valueSubType]);
    fixture.componentRef.setInput('templates', [valueTemplate]);
    fixture.componentRef.setInput('kpis', [shortageWarningKpi]);
    fixture.componentRef.setInput('outcomeContext', outcomeContext);
    if (valueItem) {
      fixture.componentRef.setInput('valueItem', valueItem);
    }
    configureBeforeFirstRender?.(fixture.componentInstance as unknown as DrawerState);
    fixture.detectChanges();
    return {
      fixture,
      component: fixture.componentInstance,
      state: fixture.componentInstance as unknown as DrawerState,
    };
  }

  function populateRequiredFields(state: DrawerState) {
    state.model.title = 'Supplier shortage warning';
    state.model.outcomeStatement = 'Supply teams see high-risk shortages earlier.';
    state.model.technicalInputSummary = 'Added a supplier shortage warning workspace.';
    state.model.valueCategoryId = valueCategory.id;
    state.model.valueSubTypeId = valueSubType.id;
    state.model.startDate = '2026-08-15';
  }

  it('accepts outcomeContext as an Angular input binding', () => {
    const fixture = TestBed.createComponent(DrawerHostComponent);

    fixture.detectChanges();

    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent;
    expect(drawer.outcomeContext).toEqual(outcomeContext);
  });

  it('blocks save when required fields are missing', () => {
    const { component, state } = createDrawer();
    state.model.title = '';
    state.model.outcomeStatement = '';
    state.model.valueCategoryId = '';

    component.save();

    expect(api.createValueItem).not.toHaveBeenCalled();
    expect(api.updateValueItem).not.toHaveBeenCalled();
    expect(state.errors()).toMatchObject({
      title: 'Add a short headline for the business value that changed.',
      outcomeStatement: 'Describe who benefits and what improved.',
      valueCategoryId: 'Choose the value type leaders should use to scan this proof point.',
    });
  });

  it('renders the fast-capture sections in business-value priority order', () => {
    const { fixture } = createDrawer();
    const text = fixture.nativeElement.textContent as string;
    const normalizedText = text.replace(/\s+/g, ' ');
    const drawer = fixture.nativeElement.querySelector('.value-drawer') as HTMLElement;
    const expectedOrder = [
      'Value Item title',
      'Need help wording this?',
      'Business value statement',
      'Where this belongs',
      'Date and status',
      'KPI / Metric and score',
      'Notes',
      'Evidence, source, and governance details',
    ];

    let previousIndex = -1;
    for (const label of expectedOrder) {
      const nextIndex = text.indexOf(label);
      expect(nextIndex).toBeGreaterThan(previousIndex);
      previousIndex = nextIndex;
    }
    expect(text).toContain('Current capture context');
    expect(text).toContain('Program and Initiative are carried forward when available.');
    expect(text).toContain('Confirm the placement once');
    expect(text).toContain('What value should leaders remember?');
    expect(text).toContain('What incremental value was delivered or is coming?');
    expect(text).toContain('Program');
    expect(text).toContain('Initiative');
    expect(text).toContain('Date achieved or expected');
    expect(text).toContain('Recent or Upcoming / status');
    expect(text).toContain('KPI / Metric impacted');
    expect(text).toContain('Add KPI / Metric when known');
    expect(text).toContain('save can continue while the source-owned measure is clarified');
    expect(normalizedText).toContain(
      'No KPI / Metric selected yet. Briefing Readiness will flag this as a Missing value link before executive review.',
    );
    expect(normalizedText).not.toContain('repair queue');
    expect(text).toContain('Value score (optional)');
    expect(text).toContain('Optional contributor context');
    expect(text).toContain('Value story check');
    expect(text).toContain('editable drafts');
    expect(text).toContain('nothing changes until you apply a specific field.');
    expect(drawer.getAttribute('role')).toBe('dialog');
    expect(drawer.getAttribute('aria-modal')).toBe('true');
    expect(drawer.getAttribute('aria-labelledby')).toBe('value-entry-drawer-title');
    expect(drawer.getAttribute('aria-describedby')).toBe('value-entry-drawer-description');
    expect(drawer.querySelector('#value-entry-drawer-title')?.textContent).toContain(
      'Capture Incremental Value Item',
    );
    expect(
      fixture.debugElement.query(By.css('.capture-context-card')).nativeElement.textContent,
    ).not.toContain('Proof source');
    expect(drawer.querySelector('.icon-button')?.getAttribute('aria-label')).toBe(
      'Close Value Item drawer',
    );
    expect(text).toContain('Need help wording this?');
    expect(
      fixture.debugElement.queryAll(By.css('details.advanced-capture-disclosure[open]')),
    ).toHaveLength(0);
    expect(fixture.debugElement.query(By.css('details.assist-disclosure'))).toBeTruthy();
    expect(
      fixture.debugElement.query(By.css('details.evidence-readiness-disclosure')),
    ).toBeTruthy();
    expect(fixture.debugElement.query(By.css('textarea[name="technicalInput"]'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('select[name="programId"]'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('select[name="initiativeId"]'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('select[name="captureStatus"]'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('select[name="kpiId"]'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('input[name="valueScore"]'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('textarea[name="notes"]'))).toBeTruthy();
    expect(
      fixture.debugElement.query(
        By.css('.business-value-section textarea[name="outcomeStatement"]'),
      ).nativeElement.rows,
    ).toBe(5);
    expect(
      fixture.debugElement.query(By.css('.secondary-notes-field textarea[name="notes"]'))
      .nativeElement.rows,
    ).toBe(1);
  });

  it('lets keyboard users dismiss the Value Item drawer with Escape', () => {
    const { fixture, component } = createDrawer();
    const closed = vi.fn();
    component.closed.subscribe(closed);
    const drawer = fixture.nativeElement.querySelector('.value-drawer') as HTMLElement;

    drawer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(closed).toHaveBeenCalledOnce();
  });

  it('prefills contextual initiative and date without opening advanced metadata by default', () => {
    const fixture = TestBed.createComponent(ValueEntryDrawerComponent);
    fixture.componentRef.setInput('programs', [program]);
    fixture.componentRef.setInput('initiatives', [parentInitiative]);
    fixture.componentRef.setInput('categories', [valueCategory]);
    fixture.componentRef.setInput('subTypes', [valueSubType]);
    fixture.componentRef.setInput('templates', [valueTemplate]);
    fixture.componentRef.setInput('kpis', [shortageWarningKpi]);
    fixture.componentRef.setInput('selectedInitiativeId', parentInitiative.id);
    fixture.componentRef.setInput('selectedDate', '2026-09-12');
    fixture.componentRef.setInput('contextLabel', 'Timeline capture');
    fixture.componentRef.setInput('contextHelperText', 'Opened from Timeline.');
    fixture.detectChanges();

    const state = fixture.componentInstance as unknown as DrawerState;
    const text = fixture.nativeElement.textContent as string;

    expect(state.model.initiativeId).toBe(parentInitiative.id);
    expect(state.model.startDate).toBe('2026-09-12');
    expect(text).toContain('Timeline capture');
    expect(text).toContain('Opened from Timeline capture');
    expect(text).toContain(
      'Save keeps this Program > Initiative > Value Item path intact; add the source-owned KPI / Metric now or resolve it in Briefing Readiness.',
    );
    expect(text).toContain(program.name);
    expect(text).toContain(parentInitiative.shortTitle);
    expect(text).toContain('2026-09-12');
    expect(
      fixture.debugElement.queryAll(By.css('details.advanced-capture-disclosure[open]')),
    ).toHaveLength(0);
  });

  it('shows the current proof source before save when a supplier pattern starts capture', () => {
    const fixture = TestBed.createComponent(ValueEntryDrawerComponent);
    fixture.componentRef.setInput('programs', [program]);
    fixture.componentRef.setInput('initiatives', [parentInitiative]);
    fixture.componentRef.setInput('categories', [valueCategory]);
    fixture.componentRef.setInput('subTypes', [valueSubType]);
    fixture.componentRef.setInput('templates', [valueTemplate, supplierCommitmentTemplate]);
    fixture.componentRef.setInput('kpis', [shortageWarningKpi]);
    fixture.componentRef.setInput('selectedInitiativeId', parentInitiative.id);
    fixture.componentRef.setInput('contextLabel', 'Value Library pattern');
    fixture.componentRef.setInput('sourceTemplateId', supplierCommitmentTemplate.id);
    fixture.detectChanges();

    const state = fixture.componentInstance as unknown as DrawerState;
    const contextText = fixture.debugElement.query(By.css('.capture-context-card')).nativeElement
      .textContent as string;

    expect(state.model.sourceTemplateId).toBe(supplierCommitmentTemplate.id);
    expect(state.evidenceDraft.sourceSystem).toBe('Supplier Portal');
    expect(contextText).toContain('Opened from Value Library pattern');
    expect(contextText).toContain(program.name);
    expect(contextText).toContain(parentInitiative.shortTitle);
    expect(contextText).toContain('Proof source');
    expect(contextText).toContain('Supplier Portal');
  });

  it('shows the machine proof source family before save when a machine pattern starts capture', () => {
    const fixture = TestBed.createComponent(ValueEntryDrawerComponent);
    fixture.componentRef.setInput('programs', [program]);
    fixture.componentRef.setInput('initiatives', [parentInitiative]);
    fixture.componentRef.setInput('categories', [valueCategory]);
    fixture.componentRef.setInput('subTypes', [valueSubType]);
    fixture.componentRef.setInput('templates', [valueTemplate, machineCapacityTemplate]);
    fixture.componentRef.setInput('kpis', [shortageWarningKpi]);
    fixture.componentRef.setInput('selectedInitiativeId', parentInitiative.id);
    fixture.componentRef.setInput('contextLabel', 'Value Library pattern');
    fixture.componentRef.setInput('sourceTemplateId', machineCapacityTemplate.id);
    fixture.detectChanges();

    const state = fixture.componentInstance as unknown as DrawerState;
    const contextText = fixture.debugElement.query(By.css('.capture-context-card')).nativeElement
      .textContent as string;
    const selectedPatternCardText = fixture.debugElement.query(By.css('.selected-template-card'))
      .nativeElement.textContent as string;

    expect(state.model.sourceTemplateId).toBe(machineCapacityTemplate.id);
    expect(state.evidenceDraft.sourceSystem).toBe('Machine Telemetry');
    expect(contextText).toContain('Proof source');
    expect(contextText).toContain('Machine Telemetry / CMMS / Maintenance Work Order');
    expect(selectedPatternCardText).toContain('Proof source hint');
    expect(selectedPatternCardText).toContain('Machine Telemetry / CMMS / Maintenance Work Order');
  });

  it('shows lightweight quality signals without blocking optional improvements', () => {
    const { fixture, state } = createDrawer();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('A few fields will strengthen the story');
    expect(text).toContain('Add the business outcome');
    expect(text).toContain('Add measure tags if you know them');
    state.model.startDate = '';
    expect(state.draftQualitySignals().map((signal) => signal.id)).toEqual(
      expect.arrayContaining(['missing-outcome', 'missing-timing', 'missing-kpi-tags']),
    );
  });

  it('does not request suggestions without technical input', () => {
    const { component, state } = createDrawer();
    state.model.technicalInputSummary = '   ';

    component.generateSuggestions();

    expect(api.suggestions).not.toHaveBeenCalled();
    expect(state.suggesting()).toBe(false);
    expect(state.suggestionNotice()).toContain('Add rough contributor text first');
  });

  it('resets suggestion loading state when the API errors', () => {
    api.suggestions.mockReturnValueOnce(throwError(() => new Error('suggestions unavailable')));
    const { component, state } = createDrawer();
    state.model.technicalInputSummary = 'Added a supplier shortage warning workspace.';

    component.generateSuggestions();

    expect(api.suggestions).toHaveBeenCalledOnce();
    expect(state.suggesting()).toBe(false);
    expect(state.suggestionNotice()).toContain('unavailable');
  });

  it('passes program and parent outcome context when generating suggestions', () => {
    const { component, state } = createDrawer();
    populateRequiredFields(state);

    component.generateSuggestions();

    expect(api.suggestions).toHaveBeenCalledOnce();
    expect(api.suggestions).toHaveBeenCalledWith(
      expect.objectContaining({
        programName: outcomeContext.programName,
        programObjective: outcomeContext.programObjective,
        programBusinessAreaName: outcomeContext.programBusinessAreaName,
        parentOutcomeNames: outcomeContext.parentOutcomeNames,
      }),
    );
  });

  it('keeps generated suggestions optional until the contributor applies them', () => {
    api.suggestions.mockReturnValueOnce(of([valueSuggestion]));
    const { component, state } = createDrawer();
    populateRequiredFields(state);
    state.model.title = 'Implemented supplier dashboard';
    state.model.outcomeStatement = 'Built a dashboard for planners.';

    component.generateSuggestions();

    expect(state.suggestions()).toEqual([valueSuggestion]);
    expect(state.suggestionNotice()).toContain('Nothing is overwritten until you apply a field');
    expect(state.model).toMatchObject({
      title: 'Implemented supplier dashboard',
      outcomeStatement: 'Built a dashboard for planners.',
      kpiIds: [],
    });

    component.applySuggestion(valueSuggestion);

    expect(state.model).toMatchObject({
      title: valueSuggestion.suggestedTitle,
      outcomeStatement: valueSuggestion.suggestedOutcomeStatement,
      valueCategoryId: valueCategory.id,
      valueSubTypeId: valueSubType.id,
      impactScore: valueSuggestion.suggestedImpactHint,
      quantificationType: valueSuggestion.suggestedQuantificationType,
      kpiIds: [shortageWarningKpi.id],
    });

    component.save();

    expect(api.createValueItem).toHaveBeenCalledWith(
      expect.objectContaining({
        initiativeId: parentInitiative.id,
        title: valueSuggestion.suggestedTitle,
        outcomeStatement: valueSuggestion.suggestedOutcomeStatement,
        technicalInputSummary: 'Added a supplier shortage warning workspace.',
        valueCategoryId: valueCategory.id,
        valueSubTypeId: valueSubType.id,
        kpiIds: [shortageWarningKpi.id],
      }),
    );
  });

  it('renders manufacturing engineering suggestions cleanly in the assisted-authoring panel', () => {
    api.suggestions.mockReturnValueOnce(of([engineeringDrawerSuggestion]));
    const { component, fixture, state } = createDrawer();
    state.model.technicalInputSummary =
      'MRB nonconformance disposition and waiver decisions are delaying production support.';

    component.generateSuggestions();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Editable draft business-value language');
    expect(text).toContain('Reduced waiting time for engineering dispositions');
    expect(text).toContain('reducing waiting time for production blockers');
    expect(text).toContain(
      'Manufacturing Engineering Effectiveness / Engineering Response to Production Issues',
    );
    expect(text).toContain('Technical Disposition Turnaround Time');
    expect(text).toContain('high confidence');
    expect(text).toContain('Apply all');
  });

  it('renders supply chain suggestions cleanly in the assisted-authoring panel', () => {
    api.suggestions.mockReturnValueOnce(of([supplyDrawerSuggestion]));
    const { component, fixture, state } = createDrawer();
    state.model.technicalInputSummary =
      'Supplier delay and shortage risk are affecting material readiness before production start.';

    component.generateSuggestions();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Editable draft business-value language');
    expect(text).toContain('Supplier shortage risk surfaced before line impact');
    expect(text).toContain('reducing surprise shortages');
    expect(text).toContain('Supply Chain Performance / Supplier Visibility');
    expect(text).toContain('Shortage Advance Warning Days');
    expect(text).toContain('high confidence');
    expect(text).toContain('Apply all');
  });

  it('applies assisted-authoring suggestion fields one at a time', () => {
    const { component, state } = createDrawer();
    state.model.title = 'Implemented dashboard';
    state.model.outcomeStatement = 'Completed supplier feed integration.';
    state.model.valueCategoryId = '';
    state.model.valueSubTypeId = '';
    state.model.kpiIds = [];

    component.applySuggestionTitle(valueSuggestion);

    expect(state.model.title).toBe(valueSuggestion.suggestedTitle);
    expect(state.model.outcomeStatement).toBe('Completed supplier feed integration.');
    expect(state.model.valueCategoryId).toBe('');
    expect(state.model.kpiIds).toEqual([]);

    component.applySuggestionOutcome(valueSuggestion);
    expect(state.model.outcomeStatement).toBe(valueSuggestion.suggestedOutcomeStatement);

    component.applySuggestionCategory(valueSuggestion);
    expect(state.model.valueCategoryId).toBe(valueCategory.id);
    expect(state.model.valueSubTypeId).toBe(valueSubType.id);

    component.applySuggestionKpis(valueSuggestion);
    component.applySuggestionKpis(valueSuggestion);
    expect(state.model.kpiIds).toEqual([shortageWarningKpi.id]);
  });

  it('supports accept, edit, and skip mapping flows', () => {
    const { component, fixture, state } = createDrawer();
    populateRequiredFields(state);

    component.acceptSuggestedMapping();

    expect(state.mappingApplied()).toBe(true);
    expect(state.mappingPanelMode()).toBe('accepted');
    expect(state.model.contributionClaims).toHaveLength(1);

    component.skipOutcomeMapping();

    expect(state.mappingApplied()).toBe(false);
    expect(state.mappingPanelMode()).toBe('skipped');
    expect(state.model.contributionClaims).toEqual([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('future value-link review');
    expect(fixture.nativeElement.textContent).toContain(
      'Save can continue without an outcome link',
    );

    component.editSuggestedMapping();
    expect(state.mappingPanelMode()).toBe('editing');
    expect(state.linkOutcomeOpen()).toBe(false);

    component.saveEditedSuggestedMapping();
    expect(state.mappingPanelMode()).toBe('accepted');
    expect(state.model.contributionClaims).toHaveLength(1);
  });

  it('hydrates existing contribution claims and evidence from valueItem input', () => {
    const { state } = createDrawer(existingValueItem);

    expect(state.model).toMatchObject({
      id: existingValueItem.id,
      initiativeId: existingValueItem.initiativeId,
      title: existingValueItem.title,
      contributionClaims: existingValueItem.contributionClaims,
    });
    expect(state.claimDraft).toMatchObject({
      outcomeMetricId: scheduleContributionClaim.outcomeMetricId,
      leadingIndicatorIds: scheduleContributionClaim.leadingIndicatorIds,
    });
    expect(state.evidenceSignals()).toHaveLength(1);
    expect(state.mappingApplied()).toBe(true);
    expect(state.mappingPanelMode()).toBe('accepted');
  });

  it('applies the suggested mapping and saves it with the create payload', () => {
    vi.useFakeTimers();
    const { component, state } = createDrawer();
    const saved = vi.fn();
    component.saved.subscribe(saved);
    populateRequiredFields(state);

    expect(() => component.applySuggestedMapping()).not.toThrow();

    const [claim] = state.model.contributionClaims;
    expect(claim).toMatchObject({
      initiativeId: parentInitiative.id,
      outcomeMetricId: 'outcome-schedule-adherence',
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
    });
    const leadingIndicatorIds = claim.leadingIndicatorIds ?? [];
    expect(leadingIndicatorIds.length).toBeGreaterThan(0);

    component.save();

    expect(api.createValueItem).toHaveBeenCalledOnce();
    expect(api.updateValueItem).not.toHaveBeenCalled();
    const payload = api.createValueItem.mock.calls[0][0];
    expect(payload.contributionClaims).toHaveLength(1);
    expect(payload.contributionClaims?.[0]).toMatchObject({
      outcomeMetricId: claim.outcomeMetricId,
      leadingIndicatorIds,
      claimSummary: claim.claimSummary,
      leadershipInterpretation: claim.leadershipInterpretation,
    });
    expect(state.saveFeedback()).toMatchObject({
      action: 'created',
      title: 'Supplier shortage warning',
      attachmentLabel: expect.stringContaining(parentInitiative.shortTitle),
    });
    expect(state.saveSuccess()).toContain('Created');
    expect(state.saveClosePending()).toBe(true);
    expect(saved).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1200);
    expect(saved).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('saves and adds another proof point without losing initiative context', () => {
    const { component, fixture, state } = createDrawer();
    const saved = vi.fn();
    const savedAndContinue = vi.fn();
    component.saved.subscribe(saved);
    component.savedAndContinue.subscribe(savedAndContinue);
    populateRequiredFields(state);
    state.model.sourceTemplateId = valueTemplate.id;
    state.model.kpiIds = [shortageWarningKpi.id];
    state.model.evidenceSummary = 'Pilot readiness review exists.';
    state.model.notes = 'Capture another similar shortage proof point next.';

    component.acceptSuggestedMapping();
    (component as unknown as { saveAndContinue: () => void }).saveAndContinue();

    expect(api.createValueItem).toHaveBeenCalledOnce();
    expect(api.updateValueItem).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(savedAndContinue).toHaveBeenCalledOnce();
    expect(state.model).toMatchObject({
      initiativeId: parentInitiative.id,
      sourceTemplateId: valueTemplate.id,
      valueCategoryId: valueCategory.id,
      valueSubTypeId: valueSubType.id,
      startDate: '2026-08-15',
      title: '',
      outcomeStatement: '',
      technicalInputSummary: '',
      evidenceSummary: '',
      notes: '',
      contributionClaims: [],
    });
    expect(state.saveSuccess()).toContain('Ready for another proof point');
    expect(state.saveFeedback()).toMatchObject({
      action: 'created',
      attachmentLabel: expect.stringContaining(parentInitiative.shortTitle),
      continuationDetail: expect.stringContaining('Next draft keeps'),
    });
    expect(state.saveFeedback()?.continuationDetail).toContain(parentInitiative.shortTitle);
    expect(state.saveFeedback()?.continuationDetail).toContain('Aug 15, 2026');
    expect(state.saveFeedback()?.continuationDetail).toContain(valueTemplate.defaultTitle);
    expect(state.saveFeedback()?.continuationDetail).toContain(shortageWarningKpi.kpiName);
    expect(state.saveFeedback()?.continuationDetail).toContain('Supplier Portal');
    expect(state.evidenceDraft.sourceSystem).toBe('Supplier Portal');
    fixture.detectChanges();
    const feedbackPanel = fixture.debugElement.query(By.css('.save-feedback-panel'));
    expect(feedbackPanel.nativeElement.textContent).toContain('Next draft keeps');
    expect(feedbackPanel.nativeElement.textContent).toContain(shortageWarningKpi.kpiName);
    expect(feedbackPanel.nativeElement.textContent).toContain('Source proof hint: Supplier Portal');
  });

  it('keeps Supplier Portal source proof context when KPI capture is skipped for the next draft', () => {
    const { component, fixture, state } = createDrawer();
    fixture.componentRef.setInput('templates', [valueTemplate, supplierCommitmentTemplate]);
    fixture.detectChanges();
    populateRequiredFields(state);
    state.model.sourceTemplateId = supplierCommitmentTemplate.id;
    state.model.title = 'Supplier commitment gaps surfaced before line impact';
    state.model.outcomeStatement =
      'Supply teams can prioritize late purchase orders and ASN issues before shortages affect committed work.';
    state.model.technicalInputSummary =
      'Supplier Portal view for past-due PO confirmations, ASN accuracy, and supplier slip warnings.';
    state.model.kpiIds = [];

    (component as unknown as { saveAndContinue: () => void }).saveAndContinue();

    expect(api.createValueItem).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceTemplateId: supplierCommitmentTemplate.id,
        kpiIds: [],
        contributionClaims: [],
        title: 'Supplier commitment gaps surfaced before line impact',
      }),
    );
    expect(state.model).toMatchObject({
      sourceTemplateId: supplierCommitmentTemplate.id,
      kpiIds: [],
      title: '',
      outcomeStatement: '',
      technicalInputSummary: '',
    });
    expect(state.evidenceDraft).toMatchObject({
      sourceSystem: 'Supplier Portal',
      sourceLabel: 'Supplier portal commitment review',
      evidenceType: 'directional_signal',
    });
    expect(state.saveFeedback()?.continuationDetail).toContain('Supplier Portal');
    expect(state.saveFeedback()?.continuationDetail).toContain('KPI / Metric can be added later');
    expect(state.saveFeedback()?.continuationDetail).not.toContain(shortageWarningKpi.kpiName);
    fixture.detectChanges();
    const feedbackText = fixture.debugElement.query(By.css('.save-feedback-panel')).nativeElement
      .textContent as string;
    expect(feedbackText).toContain('Source proof hint: Supplier Portal');
    expect(feedbackText).toContain('Briefing Readiness will flag the missing value link');
  });

  it('keeps machine proof source context when KPI capture is skipped for the next draft', () => {
    const { component, fixture, state } = createDrawer();
    fixture.componentRef.setInput('templates', [valueTemplate, machineCapacityTemplate]);
    fixture.detectChanges();
    populateRequiredFields(state);
    state.model.sourceTemplateId = machineCapacityTemplate.id;
    state.model.title = 'Machine capacity risk surfaced before downtime impact';
    state.model.outcomeStatement =
      'Operations teams see constrained-machine risk and downtime signals before capacity is lost.';
    state.model.technicalInputSummary =
      'Machine Telemetry and CMMS work-order review show OEE and downtime risk on constrained equipment.';
    state.model.kpiIds = [];

    (component as unknown as { saveAndContinue: () => void }).saveAndContinue();

    expect(api.createValueItem).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceTemplateId: machineCapacityTemplate.id,
        kpiIds: [],
        contributionClaims: [],
        title: 'Machine capacity risk surfaced before downtime impact',
      }),
    );
    expect(state.evidenceDraft).toMatchObject({
      sourceSystem: 'Machine Telemetry',
      sourceLabel: 'Machine telemetry extract',
      evidenceType: 'measured',
    });
    expect(state.saveFeedback()?.continuationDetail).toContain(
      'Machine Telemetry / CMMS / Maintenance Work Order',
    );
    expect(state.saveFeedback()?.continuationDetail).toContain('KPI / Metric can be added later');
    fixture.detectChanges();
    const feedbackText = fixture.debugElement.query(By.css('.save-feedback-panel')).nativeElement
      .textContent as string;
    expect(feedbackText).toContain(
      'Source proof hint: Machine Telemetry / CMMS / Maintenance Work Order',
    );
    expect(feedbackText).toContain('Briefing Readiness will flag the missing value link');
  });

  it('keeps suggested source system semantics when adding evidence without slowing keyboard template selection', () => {
    const { component, state } = createDrawer();
    populateRequiredFields(state);

    component.openOutcomeWorkflowFor('link');

    expect(state.evidenceDraft.sourceSystem).toBe('ERP');
    state.evidenceDraft.signalName = 'Shortage warning evidence';
    state.evidenceDraft.signalSummary = 'ERP shortage warning review captured for the pilot line.';
    state.evidenceDraft.sourceLabel = '';

    component.addEvidenceSignal();

    expect(state.evidenceSignals()[0]).toEqual(
      expect.objectContaining({
        sourceSystem: 'ERP',
        sourceLabel: 'ERP',
        signalName: 'Shortage warning evidence',
      }),
    );
  });

  it('offers optional manufacturing source hints from selected template context', () => {
    const { fixture, state } = createDrawer();
    fixture.componentRef.setInput('templates', [valueTemplate, aogTemplate]);
    state.model.sourceTemplateId = aogTemplate.id;
    fixture.detectChanges();

    const hint = fixture.debugElement.query(By.css('.evidence-hint-card'));

    expect(hint.nativeElement.textContent).toContain('AOG Support Desk');
    hint.query(By.css('button')).nativeElement.click();
    expect(state.evidenceDraft).toMatchObject({
      sourceSystem: 'AOG Support Desk',
      sourceLabel: 'AOG support desk review',
      evidenceType: 'measured',
    });
  });

  it('keeps finance-adjacent source hints in a Finance Validation posture', () => {
    const { fixture, state } = createDrawer(undefined, (draft) => {
      draft.model.title = 'Blocked inventory exposure surfaced before capital review';
      draft.model.outcomeStatement =
        'Supply and finance teams can review aged MRB exposure before any capital-release claim is validated.';
      draft.model.technicalInputSummary =
        'Built a blocked inventory forecast savings dashboard for carrying cost and working capital release review.';
    });

    const hint = fixture.debugElement.query(By.css('.evidence-hint-card'));
    const hintText = hint.nativeElement.textContent as string;

    expect(hintText).toContain('Finance Validation');
    expect(hintText).toContain('otherwise keep the value as Forecast');
    expect(hintText).not.toContain('ERP material planning review');

    hint.query(By.css('button')).nativeElement.click();
    expect(state.evidenceDraft).toMatchObject({
      sourceSystem: 'Finance Validation',
      sourceLabel: 'Finance validation review',
      evidenceType: 'realization_review',
    });
  });

  it('saves existing value items through updateValueItem', () => {
    vi.useFakeTimers();
    const { component, state } = createDrawer(existingValueItem);
    state.model.title = 'Updated supplier shortage warning';

    component.save();

    expect(api.createValueItem).not.toHaveBeenCalled();
    expect(api.updateValueItem).toHaveBeenCalledOnce();
    expect(api.updateValueItem).toHaveBeenCalledWith(
      existingValueItem.id,
      expect.objectContaining({
        title: 'Updated supplier shortage warning',
        contributionClaims: existingValueItem.contributionClaims,
      }),
    );
    expect(state.saveFeedback()).toMatchObject({
      action: 'updated',
      title: 'Updated supplier shortage warning',
    });
    expect(state.saveSuccess()).toContain('Updated');
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('selects the active template result with keyboard navigation', () => {
    const fixture = TestBed.createComponent(ValueEntryDrawerComponent);
    fixture.componentRef.setInput('programs', [program]);
    fixture.componentRef.setInput('initiatives', [parentInitiative]);
    fixture.componentRef.setInput('categories', [valueCategory]);
    fixture.componentRef.setInput('subTypes', [valueSubType]);
    fixture.componentRef.setInput('templates', [valueTemplate, aogTemplate]);
    fixture.componentRef.setInput('kpis', [shortageWarningKpi]);
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.css('input[name="templateSearch"]'))
      .nativeElement as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    const state = fixture.componentInstance as unknown as DrawerState;
    expect(state.model.sourceTemplateId).toBe(aogTemplate.id);
    expect(state.model.title).toBe(aogTemplate.defaultTitle);
  });

  it('keeps keyboard template selection after source-system ranked search', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ValueEntryDrawerComponent);
    fixture.componentRef.setInput('programs', [program]);
    fixture.componentRef.setInput('initiatives', [parentInitiative]);
    fixture.componentRef.setInput('categories', [valueCategory]);
    fixture.componentRef.setInput('subTypes', [valueSubType]);
    fixture.componentRef.setInput('templates', [valueTemplate, aogTemplate]);
    fixture.componentRef.setInput('kpis', [shortageWarningKpi]);
    fixture.detectChanges();

    const input = fixture.debugElement.query(By.css('input[name="templateSearch"]'))
      .nativeElement as HTMLInputElement;
    input.value = 'MRO AOG';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    fixture.detectChanges();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    const state = fixture.componentInstance as unknown as DrawerState;
    expect(state.model.sourceTemplateId).toBe(aogTemplate.id);
    expect(state.model.title).toBe(aogTemplate.defaultTitle);
    vi.useRealTimers();
  });

  it('ranks manufacturing templates by source-system and outcome terms', () => {
    vi.useFakeTimers();
    const { fixture, state } = createDrawer();
    fixture.componentRef.setInput('templates', [aogTemplate, valueTemplate]);
    fixture.detectChanges();

    state.setTemplateSearch('ERP shortage schedule adherence');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    fixture.detectChanges();

    expect(state.filteredTemplates().map((template) => template.id)[0]).toBe(valueTemplate.id);

    state.setTemplateSearch('AOG downtime support');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    fixture.detectChanges();

    expect(state.filteredTemplates().map((template) => template.id)[0]).toBe(aogTemplate.id);
    vi.useRealTimers();
  });
});
