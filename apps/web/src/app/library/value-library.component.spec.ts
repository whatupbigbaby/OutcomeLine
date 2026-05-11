import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CreateValueItemRequest,
  IncrementalValueItem,
  Initiative,
  Kpi,
  Program,
  ValueCategory,
  ValueSubType,
  ValueItemContributionClaim,
  ValueTemplate,
} from '@value-trak/types';
import {
  businessArea,
  existingValueItem,
  parentInitiativeBase,
  program,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
  valueTemplate,
} from '../testing/value-trak-test-fixtures';
import { ValueTrakApi } from '../core/api.service';
import { LOCAL_SEARCH_DEBOUNCE_MS } from '../core/search/local-search';
import { ValueEntryDrawerComponent } from '../timeline/value-entry-drawer.component';
import { ValueLibraryComponent } from './value-library.component';

const missingKpiMetricFilterValue = '__missing_kpi_metric_link__';

type ValueLibraryState = {
  setSearch: (value: string) => void;
  filteredTemplates: () => ValueTemplate[];
  groupedTemplates: () => Array<{
    category: ValueCategory;
    templateCount: number;
    subtypeGroups: Array<{
      subType: ValueSubType;
      templates: ValueTemplate[];
    }>;
  }>;
  filteredValueStoryCards: () => Array<{
    item: IncrementalValueItem;
    programName: string;
    initiativeName: string;
    timingGroupLabel: string;
    dateLabel: string;
    kpiMetricLabel: string;
    valueScoreLabel: string;
    valueChainBucketName: string;
    readinessLabel: string;
  }>;
  domainFilter: { set: (value: string) => void };
  kpiTagFilter: { set: (value: string) => void };
  storyProgramFilter: { set: (value: string) => void };
  storyValueChainFilter: { set: (value: string) => void };
  storyReadinessFilter: { set: (value: string) => void };
  storyHorizonFilter: { set: (value: string) => void };
  storyKpiFilter: { set: (value: string) => void };
  selectCategory: (categoryId: string) => void;
  selectSubType: (categoryId: string, subTypeId: string) => void;
  selectPreviewTemplate: (template: ValueTemplate) => void;
  openCreateValue: (template: ValueTemplate) => void;
  categoryTemplateCount: (categoryId: string) => number;
  subtypeTemplateCount: (subtypeId: string) => number;
  displayCategoryNameById: (categoryId: string) => string;
  displaySubTypeNameById: (subtypeId: string) => string;
};

type DrawerState = {
  model: {
    initiativeId: string;
    sourceTemplateId: string;
    title: string;
    outcomeStatement: string;
    valueCategoryId: string;
    valueSubTypeId: string;
    kpiIds: string[];
  };
  errors: () => Record<string, string | undefined>;
};

const supplyTemplate: ValueTemplate = {
  ...valueTemplate,
  templateName: 'Supplier Commitment Recovery',
  shortLabel: 'Supplier recovery',
  defaultTitle: 'Faster shortage recovery from supplier commitment gaps',
  defaultOutcomeStatement:
    'Supply teams prioritize late purchase orders, supplier commitment gaps, and buyer follow-up sooner.',
  suggestedKpiKeywords: [
    'Shortage Advance Warning Days',
    'Past-Due PO Lines',
    'PO Confirmation Cycle Time',
    'ASN Accuracy',
    'Supplier Slip Warning Days',
  ],
  kpiTags: ['Material Readiness', 'Shortage Warning', 'Supplier Commitment'],
  evidenceType: 'Forecast',
  measureStyle: 'Partially Quantified',
};

const engineeringCategory: ValueCategory = {
  ...valueCategory,
  id: 'category-mfg-engineering',
  categoryKey: 'manufacturing-engineering',
  categoryName: 'Manufacturing Engineering Effectiveness',
  shortName: 'Mfg. Engineering',
  displayName: 'Mfg. Engineering',
};

const engineeringSubType: ValueSubType = {
  ...valueSubType,
  id: 'subtype-engineering-response',
  valueCategoryId: engineeringCategory.id,
  subtypeKey: 'engineering-response',
  subtypeName: 'Engineering Response to Production Issues',
  shortName: 'Engineering Response',
};

const unrelatedTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-cabin',
  valueSubTypeId: valueSubType.id,
  templateName: 'Cabin configuration handoff',
  shortLabel: 'Cabin handoff',
  defaultTitle: 'Cleaner cabin configuration handoff',
  defaultOutcomeStatement: 'Cabin teams reduce rework in configuration handoffs.',
  suggestedKpiKeywords: ['handoff quality'],
  functionalScope: 'Cabin Operations',
};

const manufacturingOperationsTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-production-flow',
  templateName: 'Production Completion Flow',
  shortLabel: 'Production flow',
  defaultTitle: 'Reduced delay from open completion blockers',
  defaultOutcomeStatement: 'Shop-floor teams remove late-operation bottlenecks before release.',
  suggestedKpiKeywords: ['completion blockers', 'WIP visibility', 'throughput'],
  kpiTags: ['Throughput', 'WIP Visibility'],
  functionalScope: 'Manufacturing Operations',
};

const machineCategory: ValueCategory = {
  ...valueCategory,
  id: 'category-manufacturing-performance',
  categoryKey: 'manufacturing-performance',
  categoryName: 'Manufacturing Performance',
  shortName: 'Mfg. Performance',
  displayName: 'Mfg. Performance',
};

const machineSubType: ValueSubType = {
  ...valueSubType,
  id: 'subtype-downtime-reduction',
  valueCategoryId: machineCategory.id,
  subtypeKey: 'downtime-reduction',
  subtypeName: 'Downtime Reduction',
  shortName: 'Downtime Reduction',
};

const machineCapacityTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-machine-capacity',
  valueCategoryId: machineCategory.id,
  valueSubTypeId: machineSubType.id,
  templateName: 'Machine Capacity Risk',
  shortLabel: 'Machine capacity',
  defaultTitle: 'Machine capacity risk surfaced before downtime impact',
  defaultOutcomeStatement:
    'Operations teams see constrained-machine risk and downtime signals before capacity is lost.',
  defaultDescription:
    'Use when Machine Telemetry, CMMS, or maintenance work-order proof can support a factory-machine readiness story.',
  suggestedKpiKeywords: [
    'OEE',
    'Unplanned Downtime',
    'Machine Telemetry',
    'CMMS',
    'Maintenance Work Order',
    'MTBF',
    'MTTR',
  ],
  kpiTags: ['OEE', 'Unplanned Downtime', 'Critical Machine Connectivity'],
  impactTypes: ['Risk', 'Throughput'],
  evidenceType: 'Forecast',
  measureStyle: 'Partially Quantified',
  functionalScope: 'Manufacturing Operations',
};

const manufacturingEngineeringTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-engineering-response',
  valueCategoryId: engineeringCategory.id,
  valueSubTypeId: engineeringSubType.id,
  templateName: 'Manufacturing Engineering Response',
  shortLabel: 'Engineering response',
  defaultTitle: 'Faster engineering disposition for production issues',
  defaultOutcomeStatement: 'Production teams wait less for MRB and routing decisions.',
  suggestedKpiKeywords: ['engineering response', 'MRB disposition', 'routing quality'],
  kpiTags: ['Engineering Response', 'MRB Disposition'],
  functionalScope: 'Manufacturing Engineering',
};

const serviceMroTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-aog-response',
  templateName: 'AOG Service Response',
  shortLabel: 'AOG response',
  defaultTitle: 'Faster technical response for AOG events',
  defaultOutcomeStatement: 'Service teams reduce delay in return-to-service decisions.',
  suggestedKpiKeywords: ['AOG response', 'return to service', 'repair turnaround'],
  kpiTags: ['AOG Response', 'Return to Service'],
  functionalScope: 'Service / MRO',
};

const customerSupportTemplate: ValueTemplate = {
  ...valueTemplate,
  id: 'template-customer-escalation',
  templateName: 'Customer Support Escalation Visibility',
  shortLabel: 'Customer escalation',
  defaultTitle: 'Faster customer support escalation response',
  defaultOutcomeStatement:
    'Customer support teams resolve field escalations with clearer case visibility.',
  suggestedKpiKeywords: ['customer support', 'case aging', 'escalation response'],
  kpiTags: ['Customer Response', 'Case Aging'],
  functionalScope: 'Customer Support',
};

const aogResponseKpi: Kpi = {
  ...shortageWarningKpi,
  id: 'kpi-aog-engineering-response',
  kpiKey: 'aog-engineering-response-time',
  kpiName: 'AOG Engineering Response Time',
  description: 'Time for service engineering to respond to urgent aircraft-on-ground issues.',
  unitOfMeasure: 'hours',
};

const serviceProgram: Program = {
  ...program,
  id: 'program-service-aog',
  name: 'MRO and AOG Service Readiness',
  objective:
    'Improve AOG response, service engineering coordination, spares recovery, and return-to-service flow.',
  description:
    'Service and product support teams coordinate urgent field issues before aircraft remain grounded.',
  strategicTheme: 'Product support and AOG response',
  sponsorName: 'Service Operations Sponsor',
};

const serviceInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-service-aog',
  programId: serviceProgram.id,
  title: 'AOG return-to-service coordination',
  shortTitle: 'AOG coordination',
  description: 'Coordinate service response, spares recovery, and return-to-service decision flow.',
  beneficiarySummary: 'Field service, MRO, and operator support teams',
  valueItemCount: 1,
  averageImpactScore: 8.6,
};

const aogServiceClaim: ValueItemContributionClaim = {
  ...existingValueItem.contributionClaims![0],
  id: 'claim-aog-service',
  programId: serviceProgram.id,
  initiativeId: serviceInitiative.id,
  valueItemId: 'value-aog-service',
  outcomeMetricId: 'outcome-aog-readiness',
  leadingIndicatorIds: ['indicator-aog-response-time'],
  claimSummary: 'AOG Support Desk review is linked to return-to-service response confidence.',
  valueHypothesis:
    'Service teams can resolve urgent field escalations faster when AOG response aging is visible.',
  leadershipInterpretation:
    'Return-to-service confidence improves when AOG response proof is visible before review.',
  evidenceSignalIds: ['evidence-aog-support-desk'],
  evidenceSignals: [
    {
      id: 'evidence-aog-support-desk',
      contributionClaimId: 'claim-aog-service',
      programId: serviceProgram.id,
      initiativeId: serviceInitiative.id,
      valueItemId: 'value-aog-service',
      evidenceType: 'qualitative_proof',
      signalName: 'AOG Support Desk response review',
      signalSummary:
        'Service operations reviewed response-aging cases before return-to-service decisions.',
      relatedOutcomeMetricId: 'outcome-aog-readiness',
      relatedLeadingIndicatorId: 'indicator-aog-response-time',
      sourceSystem: 'AOG Support Desk',
      sourceLabel: 'AOG Support Desk escalation review',
      operationalUnit: 'Field service response desk',
      customerSegment: 'Aircraft operators',
      nextProofStep: 'Confirm return-to-service decision owner for the next service review.',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    },
  ],
};

const aogServiceValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-aog-service',
  initiativeId: serviceInitiative.id,
  sourceTemplateId: serviceMroTemplate.id,
  sourceTemplateTitle: serviceMroTemplate.templateName,
  title: 'AOG return-to-service response confidence',
  outcomeStatement:
    'Service teams reduce delay in return-to-service decisions with clearer AOG response proof.',
  technicalInputSummary: 'Field response desk reviewed AOG support aging and escalation blockers.',
  impactScore: 8.6,
  confidenceLevel: 'medium',
  beneficiaryType: 'field_service',
  startDate: '2026-04-22',
  evidenceSummary: 'AOG Support Desk review shows return-to-service blockers ready for follow-up.',
  notes: 'Review service response ownership before the next operator readiness meeting.',
  kpiIds: [aogResponseKpi.id],
  contributionClaims: [aogServiceClaim],
  linkedKPIs: [aogResponseKpi],
  initiative: serviceInitiative,
  updatedAt: '2026-04-22T00:00:00.000Z',
};

const machineConnectivityKpi: Kpi = {
  ...shortageWarningKpi,
  id: 'kpi-critical-machine-connectivity',
  kpiKey: 'critical-machine-connectivity',
  kpiName: 'Critical Machine Connectivity',
  description: 'Share of constrained machines sending usable readiness signals.',
  businessAreaId: businessArea.id,
  unitOfMeasure: '%',
};

const machineProgram: Program = {
  ...program,
  id: 'program-factory-machine-readiness',
  name: 'Factory Machine Readiness',
  objective: 'Surface constrained-machine risk before production capacity is lost.',
  description:
    'Operations and maintenance leaders review machine-health proof before downtime affects the build plan.',
  strategicTheme: 'Machine readiness and constrained capacity',
  sponsorName: 'Manufacturing Operations Sponsor',
};

const machineInitiative: Initiative = {
  ...parentInitiativeBase,
  id: 'initiative-machine-capacity',
  programId: machineProgram.id,
  title: 'Critical machine capacity visibility',
  shortTitle: 'Machine capacity',
  description: 'Surface constrained-machine readiness and maintenance proof before line impact.',
  beneficiarySummary: 'Manufacturing operations and maintenance teams',
  valueItemCount: 1,
  averageImpactScore: 8.8,
};

const machineCapacityClaim: ValueItemContributionClaim = {
  ...existingValueItem.contributionClaims![0],
  id: 'claim-machine-capacity',
  programId: machineProgram.id,
  initiativeId: machineInitiative.id,
  valueItemId: 'value-machine-capacity-proof',
  outcomeMetricId: 'outcome-machine-readiness',
  leadingIndicatorIds: ['indicator-critical-machine-connectivity'],
  claimSummary: 'Machine Telemetry review is linked to constrained-machine readiness confidence.',
  valueHypothesis:
    'Production teams can protect capacity when constrained-machine risk is visible before downtime impact.',
  leadershipInterpretation:
    'Machine-capacity confidence improves when source proof is ready before the operating review.',
  evidenceSignalIds: ['evidence-machine-telemetry'],
  evidenceSignals: [
    {
      id: 'evidence-machine-telemetry',
      contributionClaimId: 'claim-machine-capacity',
      programId: machineProgram.id,
      initiativeId: machineInitiative.id,
      valueItemId: 'value-machine-capacity-proof',
      evidenceType: 'qualitative_proof',
      signalName: 'Constrained-machine readiness review',
      signalSummary:
        'Operations reviewed constrained-machine readiness before capacity was lost.',
      relatedOutcomeMetricId: 'outcome-machine-readiness',
      relatedLeadingIndicatorId: 'indicator-critical-machine-connectivity',
      sourceSystem: 'Machine Telemetry',
      sourceLabel: 'Critical machine connectivity review',
      operationalUnit: 'Final assembly operations',
      productionLine: 'Fuselage completion line',
      nextProofStep: 'Confirm the next maintenance review owner before the production review.',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    },
  ],
};

const machineCapacityValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-machine-capacity-proof',
  initiativeId: machineInitiative.id,
  valueCategoryId: machineCategory.id,
  valueSubTypeId: machineSubType.id,
  sourceTemplateId: machineCapacityTemplate.id,
  sourceTemplateTitle: machineCapacityTemplate.templateName,
  title: 'Machine capacity risk surfaced before downtime impact',
  outcomeStatement:
    'Operations teams see constrained-machine risk before production capacity is lost.',
  technicalInputSummary:
    'Critical machine readiness was reviewed before the operating cadence meeting.',
  impactScore: 8.8,
  confidenceLevel: 'medium',
  beneficiaryType: 'manufacturing',
  startDate: '2026-04-26',
  evidenceSummary: 'Machine Telemetry proof is ready for constrained-machine review.',
  notes: 'Review maintenance ownership before the next production readiness meeting.',
  kpiIds: [machineConnectivityKpi.id],
  contributionClaims: [machineCapacityClaim],
  linkedKPIs: [machineConnectivityKpi],
  valueCategory: machineCategory,
  valueSubType: machineSubType,
  initiative: machineInitiative,
  updatedAt: '2026-04-26T00:00:00.000Z',
};

const machineSourceProofGapClaim: ValueItemContributionClaim = {
  ...machineCapacityClaim,
  id: 'claim-machine-source-proof-gap',
  valueItemId: 'value-machine-source-proof-gap',
  claimSummary: 'CMMS maintenance proof still needs confirmation before machine-capacity review.',
  leadershipInterpretation:
    'Downtime-risk confidence improves when Machine Telemetry, CMMS, or maintenance work-order proof is confirmed before the operating review.',
  evidenceSignalIds: [],
  evidenceSignals: [],
};

const machineSourceProofGapValueItem: IncrementalValueItem = {
  ...machineCapacityValueItem,
  id: 'value-machine-source-proof-gap',
  title: 'Machine proof needed before downtime review',
  outcomeStatement:
    'Operations leaders can brief constrained-machine risk once machine source proof is confirmed.',
  technicalInputSummary:
    'CMMS maintenance work orders still need confirmation before downtime-risk review.',
  evidenceSummary:
    'Machine Telemetry and maintenance work-order proof still need source confirmation.',
  notes: 'Confirm the CMMS owner and machine telemetry refresh before the next production review.',
  contributionClaims: [machineSourceProofGapClaim],
  updatedAt: '2026-04-27T00:00:00.000Z',
};

const missingKpiValueItem: IncrementalValueItem = {
  ...existingValueItem,
  id: 'value-supplier-proof-needs-metric',
  title: 'Supplier delay proof needs a metric link',
  outcomeStatement:
    'Supply teams improve visibility into supplier delays before release plans are at risk.',
  technicalInputSummary:
    'Supplier Portal review is available, but the source-owned KPI / Metric is not linked yet.',
  evidenceSummary: 'Supplier Portal proof is ready for source-owned metric linkage.',
  startDate: '2026-04-25',
  kpiIds: [],
  linkedKPIs: [],
  contributionClaims: [],
  updatedAt: '2026-04-25T00:00:00.000Z',
};

function createApiMock() {
  return {
    categories: vi.fn(() => of([valueCategory, machineCategory, engineeringCategory])),
    subTypes: vi.fn(() => of([valueSubType, machineSubType, engineeringSubType])),
    templates: vi.fn(() =>
      of([
        unrelatedTemplate,
        manufacturingOperationsTemplate,
        machineCapacityTemplate,
        manufacturingEngineeringTemplate,
        serviceMroTemplate,
        customerSupportTemplate,
        supplyTemplate,
      ]),
    ),
    valueItems: vi.fn(() => of([existingValueItem])),
    programs: vi.fn(() => of([{ ...program, valueItemCount: 1, averageImpactScore: 8.2 }])),
    initiatives: vi.fn(() => of([parentInitiativeBase])),
    kpis: vi.fn(() => of([shortageWarningKpi])),
    createValueItem: vi.fn((_payload: CreateValueItemRequest) => of({} as IncrementalValueItem)),
  };
}

describe('ValueLibraryComponent search', () => {
  let routeQueryParamMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let routeData: BehaviorSubject<Record<string, unknown>>;
  let api: ReturnType<typeof createApiMock>;

  beforeEach(async () => {
    routeQueryParamMap = new BehaviorSubject(convertToParamMap({}));
    routeData = new BehaviorSubject<Record<string, unknown>>({ mode: 'catalog' });
    api = createApiMock();
    await TestBed.configureTestingModule({
      imports: [ValueLibraryComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: routeQueryParamMap.asObservable(),
            data: routeData.asObservable(),
          },
        },
        { provide: ValueTrakApi, useValue: api },
      ],
    }).compileComponents();
  });

  function createLibrary() {
    const fixture = TestBed.createComponent(ValueLibraryComponent);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as ValueLibraryState;
  }

  function createLibraryFixture() {
    const fixture = TestBed.createComponent(ValueLibraryComponent);
    fixture.detectChanges();
    return {
      fixture,
      state: fixture.componentInstance as unknown as ValueLibraryState,
    };
  }

  function search(state: ValueLibraryState, query: string) {
    vi.useFakeTimers();
    state.setSearch(query);
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    return state.filteredTemplates().map((template) => template.id);
  }

  it('matches functional scope and KPI keywords', () => {
    const state = createLibrary();

    expect(search(state, 'Supply Chain')).toContain(valueTemplate.id);
    expect(search(state, 'shortage warning')).toContain(valueTemplate.id);
    expect(search(state, 'Material Readiness')).toContain(valueTemplate.id);
    expect(search(state, 'Forecast evidence')).toContain(valueTemplate.id);
    expect(search(state, 'Engineering Response to Production Issues')).toContain(
      manufacturingEngineeringTemplate.id,
    );
  });

  it('matches source-system language and manufacturing operating domains', () => {
    const state = createLibrary();

    expect(search(state, 'ERP shortage')).toContain(valueTemplate.id);
    expect(search(state, 'supplier forecast')).toContain(valueTemplate.id);
    expect(search(state, 'Supplier Portal ASN')).toContain(valueTemplate.id);
    expect(search(state, 'PO confirmation supplier commitment')).toContain(valueTemplate.id);
    expect(search(state, 'OEE CMMS')).toContain(machineCapacityTemplate.id);
    expect(search(state, 'Machine Telemetry maintenance work order')).toContain(
      machineCapacityTemplate.id,
    );
    expect(search(state, 'manufacturing readiness')).toContain(valueTemplate.id);
    expect(search(state, 'evidence posture forecast')).toContain(valueTemplate.id);
  });

  it('shows manufacturing-aware empty-state guidance when search has no match', () => {
    const { fixture, state } = createLibraryFixture();

    vi.useFakeTimers();
    state.setSearch('hydraulic nacelle qualification');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('No reusable value patterns match this lens.');
    expect(text).toContain('Search covers value pattern title, outcome statement, domain');
    expect(text).toContain('MRB, shortage, AOG, FPY, OEE, supplier, evidence, forecast, finance');
    expect(text).toContain('Clear filters');
  });

  it('frames the library as the reusable value catalog only', () => {
    const { fixture, state } = createLibraryFixture();

    state.selectPreviewTemplate(supplyTemplate);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('Reusable value catalog');
    expect(text).toContain('Value Library');
    expect(text).toContain('Reusable pattern catalog');
    expect(text).toContain('Create pattern');
    expect(text).toContain('Example outcome');
    expect(text).toContain('Best fit: Supply Chain / Aerospace');
    expect(text).toContain('Outcome focus');
    expect(text).toContain('Schedule Adherence');
    expect(text).toContain('KPI / Metric fit');
    expect(text).toContain(shortageWarningKpi.kpiName);
    expect(text).toContain('Proof posture');
    expect(text).toContain('Forecast evidence');
    expect(text).toContain('Source proof fit');
    expect(text).toContain('Supplier Portal / ERP / ASN Accuracy');
    expect(text).toContain('KPI tags');
    expect(text).toContain('Evidence');
    expect(text).toContain('Use this pattern');
    expect(text).not.toContain('Business value story inventory');
    expect(text).not.toContain('Proof points ready to reuse in briefs');
    expect(text).not.toContain(existingValueItem.title);
    expect(text).not.toContain('Copy brief');
    expect(text).not.toContain('Value Template Library');
  });

  it('surfaces machine-capacity patterns with source-proof fit before handoff', () => {
    const { fixture, state } = createLibraryFixture();

    expect(search(state, 'OEE CMMS')).toContain(machineCapacityTemplate.id);

    state.selectPreviewTemplate(machineCapacityTemplate);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('Machine capacity risk surfaced before downtime impact');
    expect(text).toContain('Outcome focus');
    expect(text).toContain('KPI / Metric fit');
    expect(text).toContain('OEE');
    expect(text).toContain('Proof posture');
    expect(text).toContain('Forecast evidence');
    expect(text).toContain('Source proof fit');
    expect(text).toContain('Machine Telemetry / CMMS / Maintenance Work Order');
    expect(text).toContain('Use this pattern');
  });

  it('frames value stories as a clean Value Item inventory page', () => {
    routeData.next({ mode: 'stories' });
    const { fixture } = createLibraryFixture();

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('Incremental value inventory');
    expect(text).toContain('Value Items');
    expect(text).toContain('Incremental value gains');
    expect(text).toContain('Value Items delivered or coming next');
    expect(text).toContain(existingValueItem.title);
    expect(text).toContain(existingValueItem.outcomeStatement);
    expect(text).toContain(program.name);
    expect(text).toContain(parentInitiativeBase.title);
    expect(text).toContain('Upcoming May 15');
    expect(text).toContain('KPI / Metric source signal');
    expect(text).toContain(shortageWarningKpi.kpiName);
    expect(text).toContain('Value score 8.2');
    expect(text).toContain('Copy brief');
    expect(text).toContain('Portfolio / all Programs');
    expect(text).toContain('Recent and Upcoming');
    expect(text).toContain('All KPI / Metrics');
    expect(text).not.toContain('All value-chain buckets');
    expect(text).not.toContain('All readiness');
    expect(text).not.toContain('Reusable pattern catalog');
    expect(text).not.toContain('Create pattern');
    expect(text).not.toContain('Use this pattern');
    expect(text).not.toContain('Contribution claim');
    expect(text).not.toContain('Evidence signal');
    expect(text).not.toContain('Repair queue');
    expect(text).not.toContain('Mapping rule');
    expect(text).not.toContain('Coverage matrix');
    expect(text).not.toContain('Unsupported story');
    expect(text).not.toContain('Forecast needs review');

    const valueCard = fixture.nativeElement.querySelector('.value-story-card') as HTMLElement;
    expect(valueCard.classList.contains('executive-card')).toBe(true);
    expect(valueCard.querySelector('.executive-card-eyebrow')?.textContent).toContain(
      'Value Item / Upcoming',
    );
    expect(valueCard.querySelector('.executive-card-business-value')?.textContent).toContain(
      existingValueItem.outcomeStatement,
    );
    expect(valueCard.querySelector('.executive-card-consequence')?.textContent).toContain(
      'Why it matters',
    );
    expect(valueCard.querySelector('.executive-card-status')?.textContent).toContain('Upcoming');
    expect(valueCard.querySelector('.executive-card-cue--wide')?.textContent).toContain(
      'Hierarchy',
    );
  });

  it('filters Value Item cards by program, recent/upcoming timing, KPI / Metric, and search', () => {
    const state = createLibrary();

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);
    expect(state.filteredValueStoryCards()[0]).toMatchObject({
      programName: program.name,
      initiativeName: parentInitiativeBase.title,
      timingGroupLabel: 'Upcoming',
      dateLabel: 'Expected May 15',
      kpiMetricLabel: shortageWarningKpi.kpiName,
      valueScoreLabel: 'Value score 8.2',
    });

    state.storyProgramFilter.set(program.id);
    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);

    state.storyHorizonFilter.set('recent');
    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([]);
    state.storyHorizonFilter.set('upcoming');
    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);

    state.storyKpiFilter.set(shortageWarningKpi.id);
    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);
    vi.useFakeTimers();
    state.setSearch('shortage warning');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);
  });

  it('isolates Value Item cards missing source-owned KPI / Metric links', () => {
    routeData.next({ mode: 'stories' });
    api.valueItems.mockReturnValue(of([existingValueItem, missingKpiValueItem]));
    const { fixture, state } = createLibraryFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain('Missing KPI / Metric link');

    state.storyKpiFilter.set(missingKpiMetricFilterValue);
    fixture.detectChanges();

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      missingKpiValueItem.id,
    ]);
    expect(root.textContent).toContain(
      '1 Value Item needs a source-owned KPI / Metric link before executive briefing.',
    );
    expect(root.textContent).toContain('Briefing readiness handoff');
    expect(root.textContent).toContain('Focus the KPI / Metric cleanup checklist');
    const readinessLink = root.querySelector(
      'a[href*="/outcome-mapping"]',
    ) as HTMLAnchorElement | null;
    expect(readinessLink?.textContent).toContain('Review these gaps');
    expect(readinessLink?.getAttribute('href')).toContain('focusSource=value-stories');
    expect(readinessLink?.getAttribute('href')).toContain(
      `valueItemIds=${missingKpiValueItem.id}`,
    );
    expect(root.textContent).toContain('Supplier delay proof needs a metric link');
    expect(root.textContent).not.toContain(existingValueItem.title);

    state.storyKpiFilter.set(shortageWarningKpi.id);
    fixture.detectChanges();
    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);
    expect(root.textContent).not.toContain('Briefing readiness handoff');
  });

  it('finds service/AOG proof points by source proof while preserving empty-query Program hierarchy', () => {
    routeData.next({ mode: 'stories' });
    api.valueItems.mockReturnValue(of([existingValueItem, aogServiceValueItem]));
    api.programs.mockReturnValue(
      of([
        { ...program, valueItemCount: 1, averageImpactScore: 8.2 },
        { ...serviceProgram, valueItemCount: 1, averageImpactScore: 8.6 },
      ]),
    );
    api.initiatives.mockReturnValue(of([parentInitiativeBase, serviceInitiative]));
    api.kpis.mockReturnValue(of([shortageWarningKpi, aogResponseKpi]));
    const { fixture, state } = createLibraryFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      aogServiceValueItem.id,
      existingValueItem.id,
    ]);
    expect(root.textContent).toContain('Program');
    expect(root.textContent).toContain('MRO and AOG Service Readiness');
    expect(root.textContent).toContain('Material Readiness and Supply Constraints');

    vi.useFakeTimers();
    state.setSearch('AOG Support Desk');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      aogServiceValueItem.id,
    ]);
    expect(root.textContent).toContain(
      '1 matching Value Item across Value Item, Program, Initiative, KPI / Metric, source proof, and next proof step.',
    );
    expect(root.textContent).toContain('AOG return-to-service response confidence');
    expect(root.textContent).toContain('AOG Engineering Response Time');
    expect(root.textContent).toContain('MRO and AOG Service Readiness');
    expect(root.textContent).not.toContain(existingValueItem.title);

    vi.useFakeTimers();
    state.setSearch('not-a-service-proof-match');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    expect(root.textContent).toContain('source proof, or evidence context');
    expect(root.textContent).toContain('Try AOG Support Desk, return-to-service');
  });

  it('shows source-proof search context for Supplier Portal proof points', () => {
    routeData.next({ mode: 'stories' });
    api.valueItems.mockReturnValue(of([existingValueItem, missingKpiValueItem]));
    const { fixture, state } = createLibraryFixture();
    const root = fixture.nativeElement as HTMLElement;

    vi.useFakeTimers();
    state.setSearch('Supplier Portal');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      missingKpiValueItem.id,
    ]);
    expect(root.textContent).toContain(
      '1 matching Value Item across Value Item, Program, Initiative, KPI / Metric, source proof, and next proof step.',
    );
    expect(root.textContent).toContain('Supplier delay proof needs a metric link');
    expect(root.textContent).toContain('Material Readiness and Supply Constraints');
    expect(root.textContent).toContain('KPI / Metric source signal');
    expect(root.textContent).toContain('KPI / Metric link needed');
    expect(root.textContent).not.toContain(aogServiceValueItem.title);
  });

  it('finds machine proof points by CMMS aliases while preserving executive context', () => {
    routeData.next({ mode: 'stories' });
    api.valueItems.mockReturnValue(of([existingValueItem, machineCapacityValueItem]));
    api.programs.mockReturnValue(
      of([
        { ...program, valueItemCount: 1, averageImpactScore: 8.2 },
        { ...machineProgram, valueItemCount: 1, averageImpactScore: 8.8 },
      ]),
    );
    api.initiatives.mockReturnValue(of([parentInitiativeBase, machineInitiative]));
    api.kpis.mockReturnValue(of([shortageWarningKpi, machineConnectivityKpi]));
    const { fixture, state } = createLibraryFixture();
    const root = fixture.nativeElement as HTMLElement;

    vi.useFakeTimers();
    state.setSearch('CMMS maintenance work orders');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      machineCapacityValueItem.id,
    ]);
    expect(root.textContent).toContain(
      '1 matching Value Item across Value Item, Program, Initiative, KPI / Metric, source proof, and next proof step.',
    );
    expect(root.textContent).toContain(
      'Machine proof search includes Machine Telemetry, CMMS, and maintenance work orders.',
    );
    expect(root.textContent).toContain('Machine capacity risk surfaced before downtime impact');
    expect(root.textContent).toContain('Factory Machine Readiness');
    expect(root.textContent).toContain('Critical Machine Connectivity');
    expect(root.textContent).toContain('KPI / Metric source signal');
    expect(root.textContent).not.toContain(existingValueItem.title);

    vi.useFakeTimers();
    state.setSearch('not-a-machine-proof-match');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    expect(root.textContent).toContain(
      'Try AOG Support Desk, return-to-service, Supplier Portal, MRB, Machine Telemetry, CMMS',
    );
  });

  it('hands machine proof search gaps to scoped Briefing Readiness', () => {
    routeData.next({ mode: 'stories' });
    api.valueItems.mockReturnValue(of([existingValueItem, machineSourceProofGapValueItem]));
    api.programs.mockReturnValue(
      of([
        { ...program, valueItemCount: 1, averageImpactScore: 8.2 },
        { ...machineProgram, valueItemCount: 1, averageImpactScore: 8.8 },
      ]),
    );
    api.initiatives.mockReturnValue(of([parentInitiativeBase, machineInitiative]));
    api.kpis.mockReturnValue(of([shortageWarningKpi, machineConnectivityKpi]));
    const { fixture, state } = createLibraryFixture();
    const root = fixture.nativeElement as HTMLElement;

    vi.useFakeTimers();
    state.setSearch('CMMS maintenance work orders');
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    vi.useRealTimers();
    fixture.detectChanges();

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      machineSourceProofGapValueItem.id,
    ]);
    expect(root.textContent).toContain('Machine proof handoff');
    expect(root.textContent).toContain('Focus machine source-proof cleanup');
    expect(root.textContent).toContain(
      '1 needs Machine Telemetry / CMMS / Maintenance Work Order proof before leaders treat the downtime-risk story as briefable.',
    );
    const readinessLink = root.querySelector(
      'a[href*="/outcome-mapping"][href*="issue=machine-source-proof"]',
    ) as HTMLAnchorElement | null;
    const decodedHref = decodeURIComponent(readinessLink?.getAttribute('href') ?? '');
    expect(readinessLink?.textContent).toContain('Review machine proof');
    expect(decodedHref).toContain('focusSource=value-stories');
    expect(decodedHref).toContain(`programIds=${machineProgram.id}`);
    expect(decodedHref).toContain(`initiativeIds=${machineInitiative.id}`);
    expect(decodedHref).toContain(`valueItemIds=${machineSourceProofGapValueItem.id}`);
  });

  it('preserves Program, Initiative, Value Item, and timing context on Value Item drillbacks', () => {
    routeData.next({ mode: 'stories' });
    routeQueryParamMap.next(
      convertToParamMap({
        programIds: program.id,
        initiativeIds: parentInitiativeBase.id,
        valueItemIds: existingValueItem.id,
        timing: 'upcoming',
        focusSource: 'program-detail',
      }),
    );
    const { fixture, state } = createLibraryFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(state.filteredValueStoryCards().map((card) => card.item.id)).toEqual([
      existingValueItem.id,
    ]);
    expect(root.textContent).toContain('Current drillback context');
    expect(root.textContent).toContain(program.name);
    expect(root.textContent).toContain(parentInitiativeBase.title);
    expect(root.textContent).toContain('upcoming value');

    const programLink = root.querySelector('a[href*="/programs/"]') as HTMLAnchorElement;
    const initiativeLink = root.querySelector('a[href*="/initiatives"]') as HTMLAnchorElement;

    expect(programLink.getAttribute('href')).toContain(`valueItemIds=${existingValueItem.id}`);
    expect(programLink.getAttribute('href')).toContain('#program-value-proof');
    expect(initiativeLink.getAttribute('href')).toContain(
      `initiativeId=${parentInitiativeBase.id}`,
    );
    expect(initiativeLink.getAttribute('href')).toContain(`valueItemIds=${existingValueItem.id}`);
  });

  it('filters by business domain lenses', () => {
    const state = createLibrary();

    state.domainFilter.set('manufacturing_operations');
    expect(state.filteredTemplates().map((template) => template.id)).toEqual([
      manufacturingOperationsTemplate.id,
      machineCapacityTemplate.id,
    ]);

    state.domainFilter.set('manufacturing_engineering');
    expect(state.filteredTemplates().map((template) => template.id)).toEqual([
      manufacturingEngineeringTemplate.id,
    ]);

    state.domainFilter.set('service_mro');
    expect(state.filteredTemplates().map((template) => template.id)).toEqual([
      serviceMroTemplate.id,
    ]);

    state.domainFilter.set('supply_chain_inventory');
    expect(state.filteredTemplates().map((template) => template.id)).toContain(valueTemplate.id);

    state.domainFilter.set('customer_support');
    expect(state.filteredTemplates().map((template) => template.id)).toEqual([
      customerSupportTemplate.id,
    ]);
  });

  it('combines category, subtype, KPI tag, and text filters', () => {
    const state = createLibrary();

    state.selectCategory(engineeringCategory.id);
    expect(state.filteredTemplates().map((template) => template.id)).toEqual([
      manufacturingEngineeringTemplate.id,
    ]);

    state.selectSubType(engineeringCategory.id, engineeringSubType.id);
    state.kpiTagFilter.set('Engineering Response');
    expect(state.filteredTemplates().map((template) => template.id)).toEqual([
      manufacturingEngineeringTemplate.id,
    ]);

    expect(search(state, 'routing')).toEqual([manufacturingEngineeringTemplate.id]);
  });

  it('keeps catalog grouping, counts, and label lookups stable from route indexes', () => {
    const state = createLibrary();

    const groups = state.groupedTemplates();
    const supplyGroup = groups.find((group) => group.category.id === valueCategory.id);
    const machineGroup = groups.find((group) => group.category.id === machineCategory.id);
    const engineeringGroup = groups.find((group) => group.category.id === engineeringCategory.id);

    expect(state.displayCategoryNameById(valueCategory.id)).toBe('Material Readiness');
    expect(state.displayCategoryNameById(machineCategory.id)).toBe('Mfg. Performance');
    expect(state.displayCategoryNameById(engineeringCategory.id)).toBe('Mfg. Engineering');
    expect(state.displayCategoryNameById('missing-category')).toBe('Value domain');
    expect(state.displaySubTypeNameById(valueSubType.id)).toBe('Shortage Warning');
    expect(state.displaySubTypeNameById(machineSubType.id)).toBe('Downtime Reduction');
    expect(state.displaySubTypeNameById(engineeringSubType.id)).toBe('Engineering Response');
    expect(state.displaySubTypeNameById('missing-subtype')).toBe('Pattern type');
    expect(state.categoryTemplateCount(valueCategory.id)).toBe(5);
    expect(state.categoryTemplateCount(machineCategory.id)).toBe(1);
    expect(state.categoryTemplateCount(engineeringCategory.id)).toBe(1);
    expect(state.subtypeTemplateCount(valueSubType.id)).toBe(5);
    expect(state.subtypeTemplateCount(machineSubType.id)).toBe(1);
    expect(state.subtypeTemplateCount(engineeringSubType.id)).toBe(1);
    expect(supplyGroup?.templateCount).toBe(5);
    expect(supplyGroup?.subtypeGroups[0]?.templates.map((template) => template.id)).toEqual([
      unrelatedTemplate.id,
      manufacturingOperationsTemplate.id,
      serviceMroTemplate.id,
      customerSupportTemplate.id,
      supplyTemplate.id,
    ]);
    expect(machineGroup?.templateCount).toBe(1);
    expect(machineGroup?.subtypeGroups[0]?.templates.map((template) => template.id)).toEqual([
      machineCapacityTemplate.id,
    ]);
    expect(engineeringGroup?.templateCount).toBe(1);
    expect(engineeringGroup?.subtypeGroups[0]?.templates.map((template) => template.id)).toEqual([
      manufacturingEngineeringTemplate.id,
    ]);
  });

  it('finds reusable patterns by KPI tag and contributor domain together', () => {
    const state = createLibrary();

    state.domainFilter.set('supply_chain_inventory');
    state.kpiTagFilter.set('Shortage Warning');
    expect(search(state, 'material readiness')).toEqual([supplyTemplate.id]);

    state.domainFilter.set('service_mro');
    state.kpiTagFilter.set('AOG Response');
    expect(search(state, 'return to service')).toEqual([serviceMroTemplate.id]);
  });

  it('opens the shared value drawer with editable pattern prefill and requires global initiative selection', () => {
    const { fixture, state } = createLibraryFixture();

    state.openCreateValue(supplyTemplate);
    fixture.detectChanges();

    const drawerDebug = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent));
    const drawer = drawerDebug.componentInstance as ValueEntryDrawerComponent & DrawerState;
    const text = String(drawerDebug.nativeElement.textContent).replace(/\s+/g, ' ');
    const selectedPatternCardText = String(
      drawerDebug.query(By.css('.selected-template-card')).nativeElement.textContent,
    ).replace(/\s+/g, ' ');

    expect(text).toContain('Capture Incremental Value Item');
    expect(text).toContain('Opened from Value Library');
    expect(text).toContain(
      'Save keeps this Program > Initiative > Value Item path intact; add the source-owned KPI / Metric now or resolve it in Briefing Readiness.',
    );
    expect(text).toContain('Editable pattern draft');
    expect(text).toContain('Choose the initiative where this value showed up before saving.');
    expect(selectedPatternCardText).toContain('KPI / Metric');
    expect(selectedPatternCardText).toContain(shortageWarningKpi.kpiName);
    expect(selectedPatternCardText).toContain('Proof source hint');
    expect(selectedPatternCardText).toContain('Supplier Portal');
    expect(drawer.model).toMatchObject({
      initiativeId: '',
      sourceTemplateId: supplyTemplate.id,
      title: supplyTemplate.defaultTitle,
      outcomeStatement: supplyTemplate.defaultOutcomeStatement,
      valueCategoryId: supplyTemplate.valueCategoryId,
      valueSubTypeId: supplyTemplate.valueSubTypeId,
      kpiIds: [shortageWarningKpi.id],
    });

    drawer.save();
    expect(api.createValueItem).not.toHaveBeenCalled();
    expect(drawer.errors()).toMatchObject({
      initiativeId: 'Choose where this value showed up.',
    });

    drawer.model.initiativeId = parentInitiativeBase.id;
    drawer.save();

    expect(api.createValueItem).toHaveBeenCalledOnce();
    expect(api.createValueItem).toHaveBeenCalledWith(
      expect.objectContaining({
        initiativeId: parentInitiativeBase.id,
        sourceTemplateId: supplyTemplate.id,
        title: supplyTemplate.defaultTitle,
        outcomeStatement: supplyTemplate.defaultOutcomeStatement,
        valueCategoryId: supplyTemplate.valueCategoryId,
        valueSubTypeId: supplyTemplate.valueSubTypeId,
        kpiIds: [shortageWarningKpi.id],
      }),
    );
  });

  it('opens machine-capacity patterns with the full proof-source family in the shared drawer', () => {
    const { fixture, state } = createLibraryFixture();

    state.openCreateValue(machineCapacityTemplate);
    fixture.detectChanges();

    const drawerDebug = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent));
    const selectedPatternCardText = String(
      drawerDebug.query(By.css('.selected-template-card')).nativeElement.textContent,
    ).replace(/\s+/g, ' ');
    const contextText = String(
      drawerDebug.query(By.css('.capture-context-card')).nativeElement.textContent,
    ).replace(/\s+/g, ' ');

    expect(selectedPatternCardText).toContain('Machine capacity risk surfaced before downtime impact');
    expect(selectedPatternCardText).toContain('Proof source hint');
    expect(selectedPatternCardText).toContain(
      'Machine Telemetry / CMMS / Maintenance Work Order',
    );
    expect(contextText).toContain('Proof source');
    expect(contextText).toContain('Machine Telemetry / CMMS / Maintenance Work Order');
  });

  it('preserves library program and initiative context when present in the route', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        programId: program.id,
        initiativeId: parentInitiativeBase.id,
      }),
    );
    const { fixture, state } = createLibraryFixture();

    state.openCreateValue(supplyTemplate);
    fixture.detectChanges();

    const drawerDebug = fixture.debugElement.query(By.directive(ValueEntryDrawerComponent));
    const drawer = drawerDebug.componentInstance as ValueEntryDrawerComponent & DrawerState;
    const text = String(drawerDebug.nativeElement.textContent).replace(/\s+/g, ' ');

    expect(drawer.model.initiativeId).toBe(parentInitiativeBase.id);
    expect(text).toContain('Value Library -> Reusable pattern');
    expect(text).toContain(program.name);
    expect(text).toContain(parentInitiativeBase.title);
    expect(text).toContain(
      'Program and initiative context came from where you opened the library.',
    );
  });
});
