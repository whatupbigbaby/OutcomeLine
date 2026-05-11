import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, type ParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CreateInitiativeRequest,
  CreateValueItemRequest,
  EvidenceSignal,
  IncrementalValueItem,
  Initiative,
  OutcomeContributionSuggestionInput,
  ProgramDetailResponse,
  TimelineInitiative,
  TimelineMarker,
  UpdateValueItemRequest,
  ValueSuggestion,
  ValueItemContributionClaim,
} from '@value-trak/types';
import {
  businessArea,
  childInitiative,
  existingValueItem,
  evidenceSignal,
  parentInitiative,
  parentValueMarker,
  program,
  programDetail,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
  valueSuggestion,
  valueTemplate,
} from '../testing/value-trak-test-fixtures';
import { ValueTrakApi } from '../core/api.service';
import { LOCAL_SEARCH_DEBOUNCE_MS } from '../core/search/local-search';
import { ValueEntryDrawerComponent } from '../timeline/value-entry-drawer.component';
import { ProgramDetailComponent } from './program-detail.component';

type ProgramDetailState = {
  detail: () => ProgramDetailResponse | null;
  openValueDrawer: (initiativeId?: string | null) => void;
  openValueEditDrawer: (valueItemId: string) => void;
  closeValueDrawer: () => void;
  openCreateInitiative: (parentInitiativeId?: string | null) => void;
  saveInitiative: () => void;
  addFirstValueItemForCreatedInitiative: (initiativeId: string) => void;
  dismissCreatedInitiativePrompt: () => void;
  setRoadmapSearch: (value: string) => void;
  flatInitiatives: () => TimelineInitiative[];
  valueDrawerPrograms: () => Array<{ id: string }>;
  valueDrawerInitiatives: () => TimelineInitiative[];
  valueDrawerContextLabel: () => string;
  valueDrawerContextHelperText: () => string;
  filteredTopLevelInitiatives: () => TimelineInitiative[];
  visibleChildHierarchyRows: (parentId: string) => Array<{ initiative: TimelineInitiative }>;
  filteredMarkers: (initiative: TimelineInitiative) => TimelineMarker[];
  initiativeNeedsFirstValueItem: (initiative: TimelineInitiative) => boolean;
  valueDrawerOpen: () => boolean;
  selectedValueInitiativeId: () => string | null;
  selectedValueDate: () => string | null;
  valueDrawerOutcomeContext: () => Partial<OutcomeContributionSuggestionInput>;
  initiativeEditorOpen: () => boolean;
  initiativeForm: CreateInitiativeRequest;
  createdInitiativePrompt: () => Initiative | null;
  creationNotice: () => string;
  programBriefCaptureMode: () => boolean;
  activeFilterChips: () => Array<{ label: string; value: string }>;
};

function createApiMock() {
  return {
    programDetail: vi.fn((_id: string) => of(programDetail)),
    businessAreas: vi.fn(() => of([businessArea])),
    categories: vi.fn(() => of([valueCategory])),
    subTypes: vi.fn(() => of([valueSubType])),
    templates: vi.fn(() => of([valueTemplate])),
    kpis: vi.fn(() => of([shortageWarningKpi])),
    valueItems: vi.fn((_params: Record<string, string | undefined>) => of([existingValueItem])),
    suggestions: vi.fn((_payload: unknown) => of([valueSuggestion] as ValueSuggestion[])),
    createValueItem: vi.fn((_payload: CreateValueItemRequest) => of({} as IncrementalValueItem)),
    updateValueItem: vi.fn((_id: string, _payload: UpdateValueItemRequest) =>
      of({} as IncrementalValueItem),
    ),
    createInitiative: vi.fn((_payload: CreateInitiativeRequest) => of(parentInitiative)),
    updateInitiative: vi.fn(() => of(parentInitiative)),
    updateProgram: vi.fn(() => of(program)),
  };
}

describe('ProgramDetailComponent', () => {
  let api: ReturnType<typeof createApiMock>;
  let queryParamMap$: BehaviorSubject<ParamMap>;

  beforeEach(async () => {
    api = createApiMock();
    queryParamMap$ = new BehaviorSubject(convertToParamMap({}));
    await TestBed.configureTestingModule({
      imports: [ProgramDetailComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ programId: program.id })),
            queryParamMap: queryParamMap$.asObservable(),
          },
        },
        { provide: ValueTrakApi, useValue: api },
      ],
    }).compileComponents();
  });

  function createProgramFixture() {
    const fixture = TestBed.createComponent(ProgramDetailComponent);
    fixture.detectChanges();
    return {
      fixture,
      component: fixture.componentInstance,
      state: fixture.componentInstance as unknown as ProgramDetailState,
    };
  }

  function buttonByText(fixture: ReturnType<typeof createProgramFixture>['fixture'], text: string) {
    const button = fixture.debugElement
      .queryAll(By.css('button'))
      .find((candidate) => candidate.nativeElement.textContent.includes(text));
    expect(button, `button containing "${text}"`).toBeTruthy();
    return button!;
  }

  it('loads route data through mocked ValueTrakApi only', () => {
    const { fixture, state } = createProgramFixture();

    expect(api.programDetail).toHaveBeenCalledWith(program.id);
    expect(api.businessAreas).toHaveBeenCalledOnce();
    expect(api.categories).toHaveBeenCalledOnce();
    expect(api.subTypes).toHaveBeenCalledOnce();
    expect(api.templates).toHaveBeenCalledOnce();
    expect(api.kpis).toHaveBeenCalledOnce();
    expect(api.valueItems).toHaveBeenCalledWith({ programId: program.id });
    expect(state.detail()?.program.name).toBe(program.name);
    expect(fixture.nativeElement.textContent).toContain(program.name);
    expect(
      fixture.debugElement.query(By.css('.capture-brief-action'))?.nativeElement.textContent,
    ).toContain('Capture program brief');
  });

  it('keeps Program Detail executive-first with drill-in workbench sections collapsed', () => {
    const { fixture } = createProgramFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.program-value-brief h1')?.textContent).toContain(program.name);
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      'Program Value Brief',
    );
    expect(root.querySelector('.program-value-brief')?.textContent).toContain('Recent Value Items');
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      'Upcoming Value Items',
    );
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      'Which workstreams are driving value',
    );
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      'KPI / Metric Impact',
    );
    const journey = root.querySelector('.program-value-journey') as HTMLElement;
    expect(journey).toBeTruthy();
    expect(journey.textContent).toContain('Program Value Journey');
    expect(journey.textContent).toContain('Past / recent');
    expect(journey.textContent).toContain('Current / near term');
    expect(journey.textContent).toContain('Upcoming');
    expect(journey.textContent).toContain(parentValueMarker.title);
    expect(journey.textContent).toContain(parentInitiative.shortTitle ?? parentInitiative.title);
    expect(journey.textContent).toContain('KPI / Metric: Schedule Adherence');
    expect(journey.textContent).toContain('Upcoming');
    const leadershipFocus = root.querySelector('.program-leadership-focus') as HTMLElement;
    expect(leadershipFocus).toBeTruthy();
    expect(leadershipFocus.textContent).toContain('Leadership focus');
    expect(leadershipFocus.textContent).toContain('What leaders should do next');
    expect(leadershipFocus.querySelectorAll('article').length).toBeLessThanOrEqual(4);
    expect(leadershipFocus.textContent).toContain(
      'Validate upcoming value item timing before briefing',
    );
    expect(leadershipFocus.textContent).toContain('Missing value link');
    for (const internalTerm of [
      'repair queue',
      'contribution claim',
      'evidence signal',
      'mapping rule',
      'unsupported story',
      'forecast needs review',
    ]) {
      expect(leadershipFocus.textContent?.toLowerCase()).not.toContain(internalTerm);
    }
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      parentValueMarker.title,
    );
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      parentInitiative.shortTitle ?? parentInitiative.title,
    );
    expect(root.querySelector('.program-value-brief')?.textContent).toContain(
      'KPI / Metric: Schedule Adherence',
    );
    expect(root.querySelector('.program-brief-secondary-actions')?.textContent).toContain(
      'Edit Program',
    );
    expect(root.querySelector('.program-brief-secondary-actions')?.textContent).toContain(
      'Add Initiative',
    );
    expect(root.querySelector('.program-brief-secondary-actions')?.textContent).toContain(
      'Add Value Item',
    );

    const supportWorkbench = root.querySelector(
      'details.program-support-workbench',
    ) as HTMLDetailsElement;

    expect(supportWorkbench.open).toBe(false);
    expect(
      journey.compareDocumentPosition(supportWorkbench) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(supportWorkbench.textContent).toContain('Contributor workbench');
    expect(supportWorkbench.textContent).toContain(
      'Open validation support, contributor detail',
    );

    const captureStrip = root.querySelector(
      'details.program-value-capture-strip',
    ) as HTMLDetailsElement;
    const reviewControls = root.querySelector(
      'details.program-workbench-toolbar',
    ) as HTMLDetailsElement;
    const outcomeMatrix = root.querySelector(
      'details.program-measures-section',
    ) as HTMLDetailsElement;

    expect(captureStrip.open).toBe(false);
    expect(reviewControls.open).toBe(false);
    expect(outcomeMatrix.open).toBe(false);
    expect(captureStrip.textContent).toContain('Open proof coverage, gaps, and add actions');
    expect(reviewControls.textContent).toContain('Open search, timing');
    expect(outcomeMatrix.textContent).toContain('Open validation support');
  });

  it('summarizes manufacturing engineering proof gaps at program level', () => {
    const engineeringCategory = {
      ...valueCategory,
      id: 'category-manufacturing-engineering',
      categoryKey: 'manufacturing-engineering',
      categoryName: 'Manufacturing Engineering Effectiveness',
      description:
        'Engineering response, routing quality, instruction readiness, and production support.',
    };
    const engineeringResponseMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-engineering-response-gap',
      title: 'Engineering response queue aging',
      outcomeStatement:
        'Production supervisors can see aged engineering constraints before avoidable delay grows.',
      technicalInputSummary:
        'Shop-floor engineering response queue needs source proof by production area.',
      evidenceSummary: '',
      notes: 'Engineering response cycle time proof has not been linked to the operating review.',
      valueCategoryId: engineeringCategory.id,
      valueCategoryName: engineeringCategory.categoryName,
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const routingMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-routing-quality-gap',
      title: 'Routing clarification dependency risk',
      outcomeStatement:
        'Build teams can identify routing clarification loops before production release is held.',
      technicalInputSummary:
        'Routing quality, routing clarification issues, and dependency risk need source proof.',
      evidenceSummary: '',
      notes: 'Routing accuracy proof is needed from MES or PLM before the operating review.',
      valueCategoryId: engineeringCategory.id,
      valueCategoryName: engineeringCategory.categoryName,
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const engineeringResponseInitiative: TimelineInitiative = {
      ...parentInitiative,
      id: 'initiative-engineering-response',
      parentInitiativeId: null,
      title: 'Shop-floor engineering response',
      shortTitle: 'Engineering response',
      description: 'Improve engineering response and shop-floor engineering SLA visibility.',
      valueMarkers: [engineeringResponseMarker],
      valueItemCount: 1,
    };
    const routingInitiative: TimelineInitiative = {
      ...childInitiative,
      id: 'initiative-routing-quality',
      parentInitiativeId: null,
      title: 'Routing quality readiness',
      shortTitle: 'Routing quality',
      description:
        'Reduce routing dependency risk and routing clarification loops before production release.',
      valueMarkers: [routingMarker],
      valueItemCount: 1,
    };

    api.businessAreas.mockReturnValueOnce(
      of([
        {
          ...businessArea,
          name: 'Manufacturing Engineering',
          description: 'Manufacturing engineering response and routing quality.',
        },
      ]),
    );
    api.categories.mockReturnValueOnce(of([valueCategory, engineeringCategory]));
    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          name: 'Manufacturing Engineering Response',
          objective: 'Shorten engineering response and routing clarification loops before impact.',
          strategicTheme: 'Manufacturing engineering response',
          initiatives: [engineeringResponseInitiative, routingInitiative],
          valueItemCount: 2,
        },
        rollup: {
          ...programDetail.rollup,
          totalInitiatives: 2,
          childInitiatives: 0,
          incrementalValueItems: 2,
          deliveredValueItems: 0,
          upcomingValueItems: 2,
          kpiMeasuresImpacted: 0,
          forecastImpactTotal:
            engineeringResponseMarker.impactScore + routingMarker.impactScore,
        },
        kpiRollups: [],
        recentDeliveredValueItems: [],
        upcomingValueItems: [engineeringResponseMarker, routingMarker],
      }),
    );

    const { fixture } = createProgramFixture();
    const cue = fixture.nativeElement.querySelector(
      '.program-engineering-proof-cue',
    ) as HTMLElement;
    const text = String(cue?.textContent).replace(/\s+/g, ' ');
    const cueCards = Array.from(cue.querySelectorAll('article')).map((card) =>
      String(card.textContent).replace(/\s+/g, ' '),
    );

    expect(cue).toBeTruthy();
    expect(text).toContain('Manufacturing engineering proof');
    expect(text).toContain('2 engineering proof points need KPI / Metric linkage');
    expect(cueCards[0]).toContain('Initiatives');
    expect(cueCards[0]).toContain('2');
    expect(cueCards[0]).toContain('engineering-readiness workstreams');
    expect(cueCards[1]).toContain('KPI / Metric gaps');
    expect(cueCards[1]).toContain('2');
    expect(cueCards[2]).toContain('Proof to refresh');
    expect(cueCards[2]).toContain('2');
    expect(text).toContain('Engineering response');
    expect(text).toContain('Routing quality');
    expect(text).toContain('Engineering Response Cycle Time');
    expect(text).not.toMatch(/ROI|technical delivery status|baseline ownership/i);
  });

  it('hands multiple Program KPI / Metric gaps to focused Briefing Readiness', () => {
    const supplierGapMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-supplier-gap-needs-metric',
      title: 'Supplier shortage risk surfaced before line impact',
      outcomeStatement:
        'Material planners can see supplier commitment gaps before production shortages affect the line.',
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const completionGapMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-completion-gap-needs-metric',
      title: 'Open completion blockers visible before release review',
      outcomeStatement:
        'Program leaders can see unresolved completion blockers before final release review.',
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const supplierInitiative: TimelineInitiative = {
      ...parentInitiative,
      id: 'initiative-supplier-gap',
      title: 'Supplier risk visibility',
      shortTitle: 'Supplier risk',
      valueMarkers: [supplierGapMarker],
      valueItemCount: 1,
    };
    const completionInitiative: TimelineInitiative = {
      ...childInitiative,
      id: 'initiative-completion-gap',
      parentInitiativeId: null,
      title: 'Completion blocker visibility',
      shortTitle: 'Completion blockers',
      valueMarkers: [completionGapMarker],
      valueItemCount: 1,
    };

    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          initiatives: [supplierInitiative, completionInitiative],
          valueItemCount: 2,
        },
        rollup: {
          ...programDetail.rollup,
          totalInitiatives: 2,
          childInitiatives: 0,
          incrementalValueItems: 2,
          deliveredValueItems: 0,
          upcomingValueItems: 2,
          kpiMeasuresImpacted: 0,
        },
        kpiRollups: [],
        recentDeliveredValueItems: [],
        upcomingValueItems: [supplierGapMarker, completionGapMarker],
      }),
    );

    const { fixture } = createProgramFixture();
    const focus = fixture.nativeElement.querySelector('.program-leadership-focus') as HTMLElement;
    const focusText = String(focus.textContent).replace(/\s+/g, ' ');
    const readinessLink = Array.from(focus.querySelectorAll('a')).find((link) =>
      String(link.textContent).includes('Review in Briefing Readiness'),
    ) as HTMLAnchorElement | undefined;
    const decodedHref = decodeURIComponent(readinessLink?.getAttribute('href') ?? '');

    expect(focusText).toContain('2 Value Items need KPI / Metric links');
    expect(focusText).toContain(
      'Multiple proof points need source-owned metric cues before this Program is ready for executive review.',
    );
    expect(readinessLink).toBeTruthy();
    expect(decodedHref).toContain('/outcome-mapping');
    expect(decodedHref).toContain(`programIds=${program.id}`);
    expect(decodedHref).toContain('initiativeIds=initiative-supplier-gap,initiative-completion-gap');
    expect(decodedHref).toContain(
      'valueItemIds=value-supplier-gap-needs-metric,value-completion-gap-needs-metric',
    );
    expect(decodedHref).toContain('focusSource=program-detail');
  });

  it('names supplier and ASN source-proof gaps in Program leadership focus', () => {
    const supplierCommitmentMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-supplier-commitment-proof-gap',
      title: 'Supplier commitment gaps visible before production shortages',
      outcomeStatement:
        'Material planners can see late supplier commitments before shortage recovery slips.',
      technicalInputSummary:
        'Supplier commitment and ASN follow-up still need source proof before operating review.',
      evidenceSummary: '',
      notes: '',
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const purchaseOrderMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-purchase-order-proof-gap',
      title: 'Purchase order confirmation delays surfaced for shortage recovery',
      outcomeStatement:
        'Buyers can see which supplier promises need recovery action before line impact.',
      technicalInputSummary:
        'PO confirmation and past-due supplier lines need source proof before briefing.',
      evidenceSummary: '',
      notes: '',
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const supplierCommitmentInitiative: TimelineInitiative = {
      ...parentInitiative,
      id: 'initiative-supplier-commitment-proof',
      title: 'Supplier commitment recovery',
      shortTitle: 'Supplier commitments',
      valueMarkers: [supplierCommitmentMarker],
      valueItemCount: 1,
    };
    const purchaseOrderInitiative: TimelineInitiative = {
      ...childInitiative,
      id: 'initiative-po-confirmation-proof',
      parentInitiativeId: null,
      title: 'Purchase order confirmation recovery',
      shortTitle: 'PO confirmation',
      valueMarkers: [purchaseOrderMarker],
      valueItemCount: 1,
    };

    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          initiatives: [supplierCommitmentInitiative, purchaseOrderInitiative],
          valueItemCount: 2,
        },
        rollup: {
          ...programDetail.rollup,
          totalInitiatives: 2,
          childInitiatives: 0,
          incrementalValueItems: 2,
          deliveredValueItems: 0,
          upcomingValueItems: 2,
          kpiMeasuresImpacted: 0,
        },
        kpiRollups: [],
        recentDeliveredValueItems: [],
        upcomingValueItems: [supplierCommitmentMarker, purchaseOrderMarker],
      }),
    );

    const { fixture } = createProgramFixture();
    const focus = fixture.nativeElement.querySelector('.program-leadership-focus') as HTMLElement;
    const focusText = String(focus.textContent).replace(/\s+/g, ' ');
    const sourceProofLink = Array.from(focus.querySelectorAll('a')).find((link) =>
      String(link.textContent).includes('Review source proof'),
    ) as HTMLAnchorElement | undefined;
    const decodedHref = decodeURIComponent(sourceProofLink?.getAttribute('href') ?? '');

    expect(focusText).toContain('Source proof gap');
    expect(focusText).toContain('2 supplier/material Value Items need source proof');
    expect(focusText).toContain('Supplier Portal / ASN / ERP');
    expect(focusText).toContain('source-owned KPI / Metric linkage');
    expect(sourceProofLink).toBeTruthy();
    expect(decodedHref).toContain('/outcome-mapping');
    expect(decodedHref).toContain(`programIds=${program.id}`);
    expect(decodedHref).toContain(
      'initiativeIds=initiative-supplier-commitment-proof,initiative-po-confirmation-proof',
    );
    expect(decodedHref).toContain(
      'valueItemIds=value-supplier-commitment-proof-gap,value-purchase-order-proof-gap',
    );
    expect(decodedHref).toContain('focusSource=program-detail');
    expect(focusText).not.toMatch(/ROI|technical delivery status|baseline ownership/i);
  });

  it('names machine-readiness source-proof gaps in Program leadership focus', () => {
    const capacityRiskMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-machine-capacity-proof-gap',
      title: 'Machine capacity risk surfaced before downtime impact',
      outcomeStatement:
        'Operations leaders can see constrained machine capacity before schedule recovery is affected.',
      technicalInputSummary:
        'OEE and Machine Telemetry review needs source proof before operating review.',
      evidenceSummary: '',
      notes: '',
      sourceTemplateTitle: 'Machine capacity risk surfaced before downtime impact',
      valueCategoryName: 'Manufacturing Performance',
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const maintenanceAlertMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-maintenance-alert-proof-gap',
      title: 'Predictive maintenance alerts visible before critical-machine downtime',
      outcomeStatement:
        'Production teams can act on maintenance alerts before a critical machine blocks flow.',
      technicalInputSummary:
        'CMMS and maintenance work order proof is needed before briefing downtime risk.',
      evidenceSummary: '',
      notes: '',
      valueCategoryName: 'Manufacturing Performance',
      kpis: [],
      contributionClaims: [],
      timing: 'upcoming',
    };
    const machineCapacityInitiative: TimelineInitiative = {
      ...parentInitiative,
      id: 'initiative-machine-capacity-proof',
      title: 'Critical machining capacity visibility',
      shortTitle: 'Machine capacity',
      valueMarkers: [capacityRiskMarker],
      valueItemCount: 1,
    };
    const maintenanceAlertInitiative: TimelineInitiative = {
      ...childInitiative,
      id: 'initiative-maintenance-alert-proof',
      parentInitiativeId: null,
      title: 'Predictive maintenance alert readiness',
      shortTitle: 'Maintenance alerts',
      valueMarkers: [maintenanceAlertMarker],
      valueItemCount: 1,
    };

    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          name: 'Factory Machine Readiness - Critical Machining Cell',
          objective: 'Surface constrained-machine risk before downtime affects schedule recovery.',
          strategicTheme: 'Factory Machine Readiness',
          initiatives: [machineCapacityInitiative, maintenanceAlertInitiative],
          valueItemCount: 2,
        },
        rollup: {
          ...programDetail.rollup,
          totalInitiatives: 2,
          childInitiatives: 0,
          incrementalValueItems: 2,
          deliveredValueItems: 0,
          upcomingValueItems: 2,
          kpiMeasuresImpacted: 0,
        },
        kpiRollups: [],
        recentDeliveredValueItems: [],
        upcomingValueItems: [capacityRiskMarker, maintenanceAlertMarker],
      }),
    );

    const { fixture } = createProgramFixture();
    const focus = fixture.nativeElement.querySelector('.program-leadership-focus') as HTMLElement;
    const focusText = String(focus.textContent).replace(/\s+/g, ' ');
    const machineProofLink = Array.from(focus.querySelectorAll('a')).find((link) =>
      String(link.textContent).includes('Review machine proof'),
    ) as HTMLAnchorElement | undefined;
    const decodedHref = decodeURIComponent(machineProofLink?.getAttribute('href') ?? '');

    expect(focusText).toContain('Machine proof gap');
    expect(focusText).toContain('2 machine-readiness Value Items need source proof');
    expect(focusText).toContain('Machine Telemetry / CMMS / Maintenance Work Order');
    expect(focusText).toContain('source-owned KPI / Metric linkage');
    expect(machineProofLink).toBeTruthy();
    expect(decodedHref).toContain('/outcome-mapping');
    expect(decodedHref).toContain(`programIds=${program.id}`);
    expect(decodedHref).toContain(
      'initiativeIds=initiative-machine-capacity-proof,initiative-maintenance-alert-proof',
    );
    expect(decodedHref).toContain(
      'valueItemIds=value-machine-capacity-proof-gap,value-maintenance-alert-proof-gap',
    );
    expect(decodedHref).toContain('focusSource=program-detail');
    expect(focusText).not.toMatch(/ROI|technical delivery status|baseline ownership/i);
  });

  it('builds focused Timeline and Value Items drillbacks from Program Detail', () => {
    const { fixture } = createProgramFixture();
    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    const hrefs = links.map((link) => link.getAttribute('href') ?? '');

    expect(
      hrefs.some((href) => href.includes('/timeline') && href.includes(`programIds=${program.id}`)),
    ).toBe(true);
    expect(
      hrefs.some((href) => href.includes('/timeline') && href.includes('preset=value_focus')),
    ).toBe(true);
    expect(
      hrefs.some(
        (href) =>
          href.includes('/value-stories') &&
          href.includes(`programIds=${program.id}`) &&
          href.includes('focusSource=program-detail'),
      ),
    ).toBe(true);
    expect(
      hrefs.some((href) => href.includes('/value-stories') && href.includes('timing=recent')),
    ).toBe(true);
    expect(
      hrefs.some((href) => href.includes('/value-stories') && href.includes('timing=upcoming')),
    ).toBe(true);
  });

  it('opens the existing value drawer from the Program Value Journey strip', () => {
    const { fixture, state } = createProgramFixture();
    const journeyCard = fixture.debugElement.query(By.css('.program-value-journey-card'));

    expect(journeyCard).toBeTruthy();
    journeyCard.triggerEventHandler('click');
    fixture.detectChanges();

    expect(state.valueDrawerOpen()).toBe(true);
    expect(state.creationNotice()).toContain(parentValueMarker.title);
    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent & {
      model: {
        initiativeId: string;
        title: string;
        startDate: string;
      };
    };

    expect(drawer.model).toMatchObject({
      initiativeId: existingValueItem.initiativeId,
      title: existingValueItem.title,
      startDate: existingValueItem.startDate,
    });
  });

  it('shows a useful Leadership focus empty state when no action is needed', () => {
    const readyClaim = {
      ...parentValueMarker.contributionClaims![0],
      realizationStatus: 'validated' as const,
      confidence: 'high' as const,
      leadershipInterpretation:
        'Shortage warning behavior is operationally sustained for the operating review.',
    };
    const readyMarker: TimelineMarker = {
      ...parentValueMarker,
      startDate: '2026-04-15',
      timing: 'recent',
      contributionClaims: [readyClaim],
    };
    const readyInitiative: TimelineInitiative = {
      ...parentInitiative,
      status: 'completed',
      valueMarkers: [readyMarker],
    };
    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          initiatives: [readyInitiative],
          valueItemCount: 1,
        },
        rollup: {
          ...programDetail.rollup,
          totalInitiatives: 1,
          activeInitiatives: 0,
          childInitiatives: 0,
          incrementalValueItems: 1,
          deliveredValueItems: 1,
          upcomingValueItems: 0,
          atRiskValueItems: 0,
          realizedImpactTotal: readyMarker.impactScore,
          forecastImpactTotal: 0,
        },
        kpiRollups: [
          {
            ...programDetail.kpiRollups[0],
            realizedValueItemCount: 1,
            forecastValueItemCount: 0,
            mostRecentDeliveredValueItem: readyMarker,
            nextUpcomingValueItem: undefined,
          },
        ],
        recentDeliveredValueItems: [readyMarker],
        upcomingValueItems: [],
      }),
    );

    const { fixture } = createProgramFixture();
    const leadershipFocus = fixture.nativeElement.querySelector(
      '.program-leadership-focus',
    ) as HTMLElement;

    expect(leadershipFocus.querySelectorAll('article')).toHaveLength(0);
    expect(leadershipFocus.textContent).toContain(
      'No leadership decision needed for this Program.',
    );
    expect(fixture.nativeElement.textContent).toContain('No upcoming Value Items yet');
    expect(fixture.nativeElement.textContent).toContain(
      'The review cannot show what value is coming next until a dated future proof point is attached.',
    );
  });

  it('guides missing Program recent and upcoming Value Items without admin language', () => {
    const emptyInitiative: TimelineInitiative = {
      ...parentInitiative,
      valueMarkers: [],
      valueItemCount: 0,
    };
    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          initiatives: [emptyInitiative],
          valueItemCount: 0,
        },
        rollup: {
          ...programDetail.rollup,
          incrementalValueItems: 0,
          deliveredValueItems: 0,
          upcomingValueItems: 0,
          atRiskValueItems: 0,
          realizedImpactTotal: 0,
          forecastImpactTotal: 0,
        },
        kpiRollups: [],
        recentDeliveredValueItems: [],
        upcomingValueItems: [],
      }),
    );
    api.valueItems.mockReturnValueOnce(of([]));

    const { fixture } = createProgramFixture();
    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');

    expect(text).toContain('No recent Value Items yet');
    expect(text).toContain('Leaders need at least one dated proof point');
    expect(text).toContain('No upcoming Value Items yet');
    expect(text).toContain('Add the next expected Value Item');
    expect(text).not.toMatch(/repair queue|mapping rule|ContributionClaim|EvidenceSignal/i);
  });

  it('renders the program brief capture artifact without working controls', () => {
    queryParamMap$.next(convertToParamMap({ programBrief: 'capture' }));
    const { fixture, state } = createProgramFixture();
    fixture.detectChanges();

    expect(state.programBriefCaptureMode()).toBe(true);
    const artifact = fixture.debugElement.query(By.css('.program-brief-capture'));
    expect(artifact).toBeTruthy();
    const artifactText = artifact.nativeElement.textContent as string;

    expect(artifactText).toContain('Program brief');
    expect(artifactText).toContain(program.name);
    expect(artifactText).toContain('Value thesis');
    expect(artifactText).toContain('Proof / readiness posture');
    expect(artifactText).toContain('Strongest supported outcomes');
    expect(artifactText).toContain('Proof, forecast, and review caveats');
    expect(artifactText).toContain('Leadership recommendation');
    expect(artifactText).toContain('Next proof question');
    expect(artifactText).toContain('Upcoming');
    expect(artifactText).toContain('Next review / proof step');
    expect(artifactText).toContain('external operating systems remain the source of record');
    expect(artifact.query(By.css('button, a, input, select, textarea, details'))).toBeNull();
  });

  it('adds a finance-validation guardrail to program brief capture when financial forecasts are present', () => {
    const financeEvidence: EvidenceSignal = {
      id: 'evidence-finance-review',
      contributionClaimId: 'claim-finance-forecast',
      programId: program.id,
      initiativeId: parentInitiative.id,
      valueItemId: 'value-finance-forecast',
      evidenceType: 'estimated',
      signalName: 'Finance forecast review',
      signalSummary: 'Finance reviewed the inventory buffer release forecast but not actual release.',
      relatedOutcomeMetricId: 'outcome-working-capital-released',
      relatedLeadingIndicatorId: 'indicator-inventory-buffer-days',
      unitOfMeasure: 'dollars_released',
      forecastValue: 1200000,
      displayValue: 'Forecast $1.2M capital release',
      sourceLabel: 'Finance inventory exposure review',
      sourceSystem: 'Finance Validation',
      freshness: 'current',
      confidence: 'medium',
      evidenceStrength: 'moderate',
      reviewOwner: 'Finance validation owner',
      nextProofStep: 'Validate actual release timing before using savings language.',
    };
    const financeClaim: ValueItemContributionClaim = {
      id: 'claim-finance-forecast',
      programId: program.id,
      initiativeId: parentInitiative.id,
      valueItemId: 'value-finance-forecast',
      outcomeMetricId: 'outcome-working-capital-released',
      leadingIndicatorIds: ['indicator-inventory-buffer-days'],
      contributionType: 'working_capital_release',
      attributionStrength: 'contributing',
      claimSummary: 'Inventory buffer visibility may support working capital release.',
      valueHypothesis:
        'The value remains a forecast until Finance validates actual inventory release.',
      leadershipInterpretation:
        'Use as a finance-reviewed forecast, not realized savings or validated benefit.',
      forecastedImpact: {
        value: 1200000,
        unitOfMeasure: 'dollars_released',
        displayValue: 'Forecast $1.2M capital release',
        timeHorizon: '2026 operating review',
        estimateType: 'finance_reviewed',
        assumption: 'Finance reviewed the forecast, but actual release is not validated.',
        confidence: 'medium',
      },
      realizationStatus: 'forecasted',
      confidence: 'medium',
      reviewCadence: 'quarterly',
      nextReviewDate: '2026-09-30',
      reviewOwner: 'Finance validation owner',
      reviewNotes: 'Finance validation is still needed before actual benefit language.',
      additiveSafe: false,
      additiveWarning: 'Do not add this forecast into realized benefit totals.',
      evidenceSignalIds: [financeEvidence.id],
      evidenceSignals: [financeEvidence],
    };
    const financeMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-finance-forecast',
      title: 'Inventory buffer finance review',
      outcomeStatement:
        'Finance can review forecast working capital release once inventory exposure is validated.',
      evidenceSummary: 'Finance review captured a forecast only; actual release is not validated.',
      kpis: [
        {
          ...shortageWarningKpi,
          id: 'kpi-working-capital-released',
          kpiKey: 'working-capital-released',
          kpiName: 'Working Capital Released',
          unitOfMeasure: 'dollars_released',
        },
      ],
      contributionClaims: [financeClaim],
      timing: 'upcoming',
    };
    const financeInitiative: TimelineInitiative = {
      ...parentInitiative,
      title: 'Inventory buffer validation',
      shortTitle: 'Buffer validation',
      valueMarkers: [financeMarker],
      valueItemCount: 1,
    };
    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          initiatives: [financeInitiative],
          valueItemCount: 1,
        },
        rollup: {
          ...programDetail.rollup,
          incrementalValueItems: 1,
          deliveredValueItems: 0,
          upcomingValueItems: 1,
          forecastImpactTotal: 8.2,
        },
        recentDeliveredValueItems: [],
        upcomingValueItems: [financeMarker],
      }),
    );

    queryParamMap$.next(convertToParamMap({ programBrief: 'capture' }));
    const { fixture } = createProgramFixture();
    fixture.detectChanges();

    const artifact = fixture.debugElement.query(By.css('.program-brief-capture'));
    const artifactText = String(artifact.nativeElement.textContent).replace(/\s+/g, ' ');

    expect(artifactText).toContain('Finance validation: 1 financial proof point');
    expect(artifactText).toContain('Finance-reviewed forecast');
    expect(artifactText).toContain(
      'keep it labeled Forecast until actual release or savings are validated',
    );
    expect(artifactText).not.toMatch(/realized savings|validated benefit total/i);
  });

  it('opens the value drawer with fallback and explicit initiative context', () => {
    const { state } = createProgramFixture();

    state.openValueDrawer();

    expect(state.valueDrawerOpen()).toBe(true);
    expect(state.selectedValueInitiativeId()).toBe(parentInitiative.id);
    expect(state.selectedValueDate()).toBe(parentInitiative.startDate);

    state.openValueDrawer(childInitiative.id);

    expect(state.selectedValueInitiativeId()).toBe(childInitiative.id);
    expect(state.selectedValueDate()).toBe(childInitiative.startDate);
  });

  it('builds drawer outcome context from program, initiative, and existing outcome links', () => {
    const { state } = createProgramFixture();

    state.openValueDrawer(parentInitiative.id);

    expect(state.valueDrawerOutcomeContext()).toEqual({
      programId: program.id,
      initiativeId: parentInitiative.id,
      parentInitiativeId: undefined,
      programName: program.name,
      programObjective: program.objective,
      programBusinessAreaName: businessArea.name,
      initiativeTitle: parentInitiative.title,
      initiativeDescription: parentInitiative.description,
      parentOutcomeNames: ['Schedule Adherence'],
    });
  });

  it('compiles the drawer template with the outcomeContext binding', () => {
    const { fixture, state } = createProgramFixture();
    state.openValueDrawer(parentInitiative.id);

    fixture.detectChanges();

    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent;
    expect(drawer.outcomeContext).toMatchObject({
      programId: program.id,
      initiativeId: parentInitiative.id,
      programName: program.name,
      programObjective: program.objective,
      programBusinessAreaName: businessArea.name,
      parentOutcomeNames: ['Schedule Adherence'],
    });
  });

  it('passes program-scoped initiatives and breadcrumb copy into the shared drawer', () => {
    const { fixture, state } = createProgramFixture();

    state.openValueDrawer();
    fixture.detectChanges();

    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent;
    const drawerText = String(
      fixture.debugElement.query(By.css('ivt-value-entry-drawer')).nativeElement.textContent,
    ).replace(/\s+/g, ' ');

    expect(drawer.programs.map((candidate) => candidate.id)).toEqual([program.id]);
    expect(drawer.initiatives.map((candidate) => candidate.id)).toEqual([
      parentInitiative.id,
      childInitiative.id,
    ]);
    expect(drawer.contextLabel).toBe('Program Detail');
    expect(drawer.contextHelperText).toContain(program.name);
    expect(drawer.contextHelperText).toContain('Initiative choices are limited to this program');
    expect(drawerText).toContain('Opened from Program Detail');
    expect(drawerText).toContain(
      'Save keeps this Program > Initiative > Value Item path intact; add the source-owned KPI / Metric now or resolve it in Briefing Readiness.',
    );
  });

  it('covers Program Detail add proof point prefill, save, refresh, and visible proof row', async () => {
    vi.useFakeTimers();
    try {
      const createdMarker: TimelineMarker = {
        ...parentValueMarker,
        id: 'value-created-shortage-recovery',
        title: 'Faster shortage recovery decisions',
        outcomeStatement:
          'Supply teams resolve high-risk shortage decisions earlier before final assembly starts.',
        startDate: '2026-07-15',
        impactScore: 7.6,
        impactLabel: 'High impact',
      };
      const createdValueItem: IncrementalValueItem = {
        ...existingValueItem,
        id: createdMarker.id,
        title: createdMarker.title,
        outcomeStatement: createdMarker.outcomeStatement,
        startDate: createdMarker.startDate,
        impactScore: createdMarker.impactScore,
        impactLabel: createdMarker.impactLabel,
      };
      const refreshedDetail: ProgramDetailResponse = {
        ...programDetail,
        program: {
          ...programDetail.program,
          valueItemCount: 2,
          initiatives: [
            {
              ...parentInitiative,
              valueItemCount: 2,
              valueMarkers: [parentValueMarker, createdMarker],
            },
            childInitiative,
          ],
        },
        rollup: {
          ...programDetail.rollup,
          incrementalValueItems: 2,
          upcomingValueItems: 2,
          forecastImpactTotal: 15.8,
        },
        kpiRollups: [
          {
            ...programDetail.kpiRollups[0],
            relatedValueItemCount: 2,
            forecastValueItemCount: 2,
            impactTotal: 15.8,
            nextUpcomingValueItem: createdMarker,
          },
        ],
        valueCategoryRollups: [
          {
            ...programDetail.valueCategoryRollups[0],
            count: 2,
            upcomingCount: 2,
            impactTotal: 15.8,
          },
        ],
        upcomingValueItems: [parentValueMarker, createdMarker],
      };
      let created = false;
      api.programDetail.mockImplementation(() => of(created ? refreshedDetail : programDetail));
      api.valueItems.mockImplementation(() =>
        of(created ? [existingValueItem, createdValueItem] : [existingValueItem]),
      );
      api.createValueItem.mockImplementation((payload: CreateValueItemRequest) => {
        created = true;
        return of({ ...createdValueItem, ...payload } as IncrementalValueItem);
      });

      const { fixture } = createProgramFixture();
      buttonByText(fixture, 'Add proof point to program').triggerEventHandler('click');
      fixture.detectChanges();

      const drawerDebug = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent));
      const drawer = drawerDebug.componentInstance as ValueEntryDrawerComponent & {
        model: {
          initiativeId: string;
          title: string;
          outcomeStatement: string;
          valueCategoryId: string;
          valueSubTypeId: string;
          kpiIds: string[];
          startDate: string;
        };
        save(): void;
      };

      expect(drawer.programs.map((candidate) => candidate.id)).toEqual([program.id]);
      expect(drawer.initiatives.map((candidate) => candidate.id)).toEqual([
        parentInitiative.id,
        childInitiative.id,
      ]);
      expect(drawer.model.initiativeId).toBe(parentInitiative.id);

      drawer.model.title = createdMarker.title;
      drawer.model.outcomeStatement = createdMarker.outcomeStatement;
      drawer.model.valueCategoryId = valueCategory.id;
      drawer.model.valueSubTypeId = valueSubType.id;
      drawer.model.kpiIds = [shortageWarningKpi.id];
      drawer.model.startDate = createdMarker.startDate;
      drawer.save();

      expect(api.createValueItem).toHaveBeenCalledWith(
        expect.objectContaining({
          initiativeId: parentInitiative.id,
          title: createdMarker.title,
          outcomeStatement: createdMarker.outcomeStatement,
          valueCategoryId: valueCategory.id,
          valueSubTypeId: valueSubType.id,
          kpiIds: [shortageWarningKpi.id],
        }),
      );

      vi.advanceTimersByTime(1200);
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.programDetail).toHaveBeenCalledTimes(2);
      expect(api.valueItems).toHaveBeenCalledTimes(2);
      expect(fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))).toBeNull();
      expect(String(fixture.nativeElement.textContent)).toContain(createdMarker.title);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows contributor value capture status and a gap review action', () => {
    const { fixture, state } = createProgramFixture();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Contributor value capture');
    expect(text).toContain('Total initiatives');
    expect(text).toContain('With Incremental Value Items');
    expect(text).toContain('Missing Incremental Value Items');
    expect(text).toContain('Upcoming Value Items');
    expect(text).toContain('Delivered Value Items');
    expect(text).toContain('Missing value link');
    expect(text).toContain('Add proof point to program');
    expect(text).toContain('Add proof point to selected initiative');
    expect(text).toContain('Review gaps');
    expect(text).toContain('No incremental value item');
    expect(text).toContain('Add the first value item to show what business value lands over time.');
    expect(text).toContain('Add first value item');
    expect(text).toMatch(/Upcoming|Missing value link|Delivered|Actual\/Observed captured/);

    expect(state.initiativeNeedsFirstValueItem(childInitiative)).toBe(true);
    buttonByText(fixture, 'Add first value item').triggerEventHandler('click');
    fixture.detectChanges();

    expect(state.valueDrawerOpen()).toBe(true);
    expect(state.selectedValueInitiativeId()).toBe(childInitiative.id);
    state.closeValueDrawer();

    buttonByText(fixture, 'Review gaps').triggerEventHandler('click');
    fixture.detectChanges();

    expect(state.activeFilterChips()).toContainEqual({
      label: 'Value capture',
      value: 'Gaps',
    });
    expect(fixture.nativeElement.textContent).toContain('Value capture: Gaps');
    expect(state.creationNotice()).toContain('Showing workstreams missing value items');
  });

  it('uses clicked initiative context when Program Detail opens a section proof point', () => {
    const { fixture, state } = createProgramFixture();

    state.openValueDrawer(childInitiative.id);
    fixture.detectChanges();

    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent;
    const drawerText = fixture.debugElement.query(By.css('ivt-value-entry-drawer')).nativeElement
      .textContent as string;

    expect(state.selectedValueInitiativeId()).toBe(childInitiative.id);
    expect(drawer.contextHelperText).toContain(childInitiative.title);
    expect(drawerText).toContain(program.name);
    expect(drawerText).toContain(childInitiative.title);
  });

  it('loads edit fields from the existing proof point without applying new prefill defaults', () => {
    const { fixture, state } = createProgramFixture();

    state.openValueEditDrawer(existingValueItem.id);
    fixture.detectChanges();

    const drawer = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as ValueEntryDrawerComponent & {
      model: {
        initiativeId: string;
        title: string;
        startDate: string;
      };
      selectedInitiativeId: string;
      selectedDate: string;
    };

    expect(drawer.model).toMatchObject({
      initiativeId: existingValueItem.initiativeId,
      title: existingValueItem.title,
      startDate: existingValueItem.startDate,
    });

    drawer.selectedInitiativeId = childInitiative.id;
    drawer.selectedDate = childInitiative.startDate;

    expect(drawer.model).toMatchObject({
      initiativeId: existingValueItem.initiativeId,
      title: existingValueItem.title,
      startDate: existingValueItem.startDate,
    });
  });

  it('prefills child initiative creation from the selected parent initiative', () => {
    const { state } = createProgramFixture();

    state.openCreateInitiative(parentInitiative.id);

    expect(state.initiativeEditorOpen()).toBe(true);
    expect(state.initiativeForm).toMatchObject({
      programId: program.id,
      parentInitiativeId: parentInitiative.id,
      initiativeType: 'enhancement',
      businessAreaId: parentInitiative.businessAreaId,
      sponsorName: parentInitiative.sponsorName,
      beneficiarySummary: parentInitiative.beneficiarySummary,
      startDate: parentInitiative.startDate,
      endDate: parentInitiative.endDate,
    });
    expect(state.creationNotice()).toContain(parentInitiative.title);
  });

  it('keeps program initiative creation guided and offers the first proof point after save', () => {
    const { fixture, state } = createProgramFixture();

    state.openCreateInitiative();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const drawerText = root.querySelector('.program-editor-panel')?.textContent ?? '';
    const advanced = root.querySelector('.initiative-advanced-fields') as HTMLDetailsElement;

    expect(drawerText).toContain('Business problem / opportunity');
    expect(drawerText).toContain('Expected outcome');
    expect(drawerText).toContain('Suggested value category / KPI tags');
    expect(advanced.open).toBe(false);
    expect(state.initiativeForm.programId).toBe(program.id);

    state.initiativeForm.title = 'Supplier constraint recovery';
    state.initiativeForm.description = 'Recover shortage visibility for constrained build parts.';
    state.initiativeForm.beneficiarySummary =
      'Production control sees material risk early enough to act.';
    state.saveInitiative();
    fixture.detectChanges();

    expect(api.createInitiative).toHaveBeenCalledWith(
      expect.objectContaining({
        programId: program.id,
        title: 'Supplier constraint recovery',
        description: 'Recover shortage visibility for constrained build parts.',
        beneficiarySummary: 'Production control sees material risk early enough to act.',
      }),
    );
    expect(state.createdInitiativePrompt()?.id).toBe(parentInitiative.id);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Add first proof point');
  });

  it('preserves parent roadmap context when a child initiative matches search', () => {
    const { state } = createProgramFixture();

    vi.useFakeTimers();
    state.setRoadmapSearch('wing line');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();

    expect(state.filteredTopLevelInitiatives().map((initiative) => initiative.id)).toContain(
      parentInitiative.id,
    );
    expect(
      state.visibleChildHierarchyRows(parentInitiative.id).map((row) => row.initiative.id),
    ).toContain(childInitiative.id);
  });

  it('preserves parent roadmap context when child proof-point text matches search', () => {
    const childMarker: TimelineMarker = {
      ...parentValueMarker,
      id: 'value-marker-child-mrb',
      title: 'MRB disposition evidence refresh',
      outcomeStatement:
        'Quality teams close MRB disposition evidence gaps before aircraft release.',
      kpis: [],
      contributionClaims: [],
      valueCategoryName: 'Quality',
    };
    const childWithMarker: TimelineInitiative = {
      ...childInitiative,
      valueMarkers: [childMarker],
    };
    api.programDetail.mockReturnValueOnce(
      of({
        ...programDetail,
        program: {
          ...programDetail.program,
          initiatives: [parentInitiative, childWithMarker],
        },
      }),
    );
    const { state } = createProgramFixture();

    vi.useFakeTimers();
    state.setRoadmapSearch('MRB evidence');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();

    const visibleChild = state.visibleChildHierarchyRows(parentInitiative.id)[0]?.initiative;
    expect(state.filteredTopLevelInitiatives().map((initiative) => initiative.id)).toContain(
      parentInitiative.id,
    );
    expect(visibleChild?.id).toBe(childInitiative.id);
    expect(state.filteredMarkers(visibleChild!).map((marker) => marker.id)).toEqual([
      childMarker.id,
    ]);
  });

  it('finds value-item evidence text while keeping initiative context visible', () => {
    const { state } = createProgramFixture();

    vi.useFakeTimers();
    state.setRoadmapSearch('ERP shortage review');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();

    expect(state.filteredTopLevelInitiatives().map((initiative) => initiative.id)).toEqual([
      parentInitiative.id,
    ]);
    expect(state.filteredMarkers(parentInitiative).map((marker) => marker.id)).toEqual([
      parentValueMarker.id,
    ]);
  });

  it('restores the normal roadmap hierarchy when search is cleared', () => {
    const { state } = createProgramFixture();

    vi.useFakeTimers();
    state.setRoadmapSearch('wing line');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    state.setRoadmapSearch('');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();

    expect(state.filteredTopLevelInitiatives().map((initiative) => initiative.id)).toEqual([
      parentInitiative.id,
    ]);
    expect(
      state.visibleChildHierarchyRows(parentInitiative.id).map((row) => row.initiative.id),
    ).toEqual([childInitiative.id]);
    expect(state.filteredMarkers(parentInitiative).map((marker) => marker.id)).toEqual([
      parentValueMarker.id,
    ]);
  });

  it('surfaces Metric Trends source context and opens the linked proof point', () => {
    queryParamMap$.next(
      convertToParamMap({
        valueItemIds: parentValueMarker.id,
        initiativeIds: parentInitiative.id,
        evidenceSignalIds: evidenceSignal.id,
      }),
    );
    const { fixture, state } = createProgramFixture();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Metric trend source');
    expect(fixture.nativeElement.textContent).toContain('You arrived from Metric Trends');
    expect(fixture.nativeElement.textContent).toContain(
      'Portfolio > Program > Initiative > Value Item > KPI / Metric',
    );
    expect(fixture.nativeElement.textContent).toContain('Linked proof points');
    expect(fixture.nativeElement.textContent).toContain('Source proof links');
    expect(fixture.nativeElement.textContent).toContain('Review posture');
    expect(fixture.nativeElement.textContent).toContain(parentValueMarker.title);
    expect(fixture.nativeElement.textContent).toContain('ERP shortage review');
    expect(fixture.nativeElement.textContent).toContain('Review proof');
    expect(fixture.nativeElement.textContent).toContain('Open proof point');
    expect(fixture.nativeElement.textContent).toContain('Back to Metric Trends');
    expect(fixture.nativeElement.textContent).toContain('Metric movement proof');
    expect(fixture.debugElement.query(By.css('.value-marker-row.trend-focused'))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('a[href="/benefits/trends"]'))).toBeTruthy();

    buttonByText(fixture, 'Open proof point').triggerEventHandler('click');
    fixture.detectChanges();

    expect(state.valueDrawerOpen()).toBe(true);
    expect(state.creationNotice()).toContain(parentValueMarker.title);
  });

  it('handles mismatched Metric Trends source IDs without showing false proof', () => {
    queryParamMap$.next(
      convertToParamMap({
        valueItemIds: 'missing-value-item',
        initiativeIds: 'missing-initiative',
        evidenceSignalIds: 'missing-evidence',
      }),
    );
    const { fixture } = createProgramFixture();
    fixture.detectChanges();

    const panel = fixture.debugElement.query(By.css('.program-trend-source-panel'));
    expect(panel).toBeTruthy();
    const panelText = panel.nativeElement.textContent as string;

    expect(panelText).toContain('The trend source could not be matched to current proof records.');
    expect(panelText).toContain('No current incremental value items match this source link.');
    expect(panelText).toContain('No proof signals match the supplied source IDs.');
    expect(panelText).toContain('Back to Metric Trends');
    expect(panelText).not.toContain(parentValueMarker.title);
    expect(fixture.debugElement.query(By.css('.value-marker-row.trend-focused'))).toBeNull();
  });

  it('runs the mocked UI flow from Program Detail drawer open through suggestion, mapping, and save', async () => {
    const { fixture } = createProgramFixture();
    buttonByText(fixture, 'Add proof point to program').triggerEventHandler('click');
    fixture.detectChanges();

    const technicalSummary = 'Added a supplier shortage warning workspace.';
    const technicalInputDebug = fixture.debugElement.query(
      By.css('textarea[name="technicalInput"]'),
    );
    const technicalInput = technicalInputDebug.nativeElement as HTMLTextAreaElement;
    technicalInput.value = technicalSummary;
    technicalInput.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();
    const drawerState = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent))
      .componentInstance as unknown as { model: { technicalInputSummary: string } };
    drawerState.model.technicalInputSummary = technicalSummary;
    expect(drawerState.model.technicalInputSummary).toBe(technicalSummary);

    buttonByText(fixture, 'Generate suggestions').triggerEventHandler('click');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.suggestions).toHaveBeenCalledWith(
      expect.objectContaining({
        programName: program.name,
        programObjective: program.objective,
        programBusinessAreaName: businessArea.name,
        parentOutcomeNames: ['Schedule Adherence'],
      }),
    );

    buttonByText(fixture, 'Apply all').triggerEventHandler('click');
    fixture.detectChanges();

    buttonByText(fixture, 'Accept Link').triggerEventHandler('click');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      (buttonByText(fixture, 'Save proof point').nativeElement as HTMLButtonElement).disabled,
    ).toBe(false);
    fixture.debugElement.query(By.css('form.drawer-form')).triggerEventHandler('ngSubmit', {});
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.createValueItem).toHaveBeenCalledOnce();
    const payload = api.createValueItem.mock.calls[0][0];
    expect(payload).toMatchObject({
      initiativeId: parentInitiative.id,
      title: valueSuggestion.suggestedTitle,
      outcomeStatement: valueSuggestion.suggestedOutcomeStatement,
      valueCategoryId: valueCategory.id,
      valueSubTypeId: valueSubType.id,
      kpiIds: [shortageWarningKpi.id],
    });
    expect(payload.contributionClaims).toHaveLength(1);
    expect(payload.contributionClaims?.[0]).toMatchObject({
      outcomeMetricId: 'outcome-schedule-adherence',
      contributionType: 'risk_reduction',
    });
  });
});
