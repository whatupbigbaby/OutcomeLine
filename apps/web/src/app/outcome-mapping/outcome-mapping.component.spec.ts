import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  OutcomeMappingResponse,
  OutcomeMappingTemplateRule,
  RepairAction,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { OutcomeMappingComponent } from './outcome-mapping.component';

type OutcomeMappingState = {
  activeTab: { set(value: 'actions' | 'gaps' | 'rules'): void };
  viewModel: () => OutcomeMappingResponse | null;
  templateRuleSearch: { set(value: string): void };
  filteredTemplateRuleCount: (model: OutcomeMappingResponse) => number;
  filteredActiveOutcomeStories: (
    model: OutcomeMappingResponse,
  ) => OutcomeMappingResponse['outcomes'];
  filteredGaps: (model: OutcomeMappingResponse) => OutcomeMappingResponse['gaps'];
  filteredEvidenceEntries: (
    model: OutcomeMappingResponse,
  ) => OutcomeMappingResponse['evidenceLedger']['entries'];
  filteredPersistedRepairActions: () => RepairAction[];
};

const baseRule: OutcomeMappingTemplateRule = {
  ruleId: 'rule-shortage',
  templateName: 'Material Readiness Shortage Warning',
  valueCategory: 'Material Readiness',
  templateFamily: 'Shortage Warning',
  operatingDomain: 'Supply Chain',
  domainDescription: 'Rules for supply chain benefit evidence.',
  usedWhen: 'Use when teams describe supplier shortage warning or material availability.',
  likelyOutcomeNames: ['Schedule Adherence'],
  primaryOutcomeName: 'Schedule Adherence',
  likelyLeadingIndicatorNames: ['Shortage Advance Warning Days'],
  primaryLeadingIndicatorNames: ['Shortage Advance Warning Days'],
  defaultContributionType: 'risk reduction',
  defaultAttributionStrength: 'contributing',
  defaultEvidenceTypes: ['measured'],
  unitOptions: ['days'],
  suggestedSourceSystems: ['ERP shortage review'],
  leadershipInterpretationTemplate:
    'Material planners can act before shortages block final assembly.',
  ruleExplanation: 'Governance audit expects ERP evidence before this benefit is briefing-ready.',
  reviewCadence: 'monthly',
  confidence: 'high',
  ruleHealth: 'strong',
  proofExamples: ['ERP audit shows 11 days of shortage warning.'],
  suggestionPreview: {
    suggestedOutcome: 'Schedule Adherence',
    suggestedLeadingIndicator: 'Shortage Advance Warning Days',
    suggestedContributionType: 'risk reduction',
    suggestedAttributionStrength: 'contributing',
    suggestedEvidenceType: 'measured',
    suggestedUnit: 'days',
    suggestedLeadershipWording: 'Earlier warning reduces schedule risk.',
  },
  explanation: 'Maps material shortage language to schedule adherence governance.',
};

const response = {
  summary: {
    businessOutcomeCount: 2,
    activeContributionClaimCount: 0,
    evidenceSignalCount: 0,
    outcomesWithoutContributorsCount: 0,
    sourceQualityStatus: 'clean',
    sourceQualityIssueCount: 0,
    valueItemsWithoutMappingCount: 0,
    claimsWithoutEvidenceCount: 0,
  },
  outcomes: [
    {
      outcomeId: 'outcome-schedule-adherence',
      outcomeName: 'Schedule Adherence',
      operatingDomain: 'Supply Chain',
      businessCapability: 'Material Readiness',
      systemOfRecord: 'ERP audit',
      unitOfMeasure: 'days',
      unitLabel: 'Days',
      lagType: 'leading',
      updateCadence: 'monthly',
      owner: 'Supply readiness lead',
      influencedByProgramCount: 1,
      influencedByInitiativeCount: 1,
      influencedByValueItemCount: 1,
      uniqueProgramCount: 1,
      uniqueInitiativeCount: 1,
      uniqueValueItemCount: 1,
      uniqueContributionClaimCount: 1,
      uniqueEvidenceSignalCount: 1,
      primaryReviewReadiness: 'Ready for Briefing',
      reviewWarnings: [],
      isBriefingReady: true,
      isMapped: true,
      hasActiveContributors: true,
      hasStaleEvidence: false,
      hasForecastWithoutObservedSignal: false,
      hasValidationNeeded: false,
      hasEvidenceNeeded: false,
      leadingIndicators: [
        {
          id: 'indicator-shortage-warning-days',
          name: 'Shortage Advance Warning Days',
          unitOfMeasure: 'days',
          unitLabel: 'Days',
          sourceSystem: 'ERP',
        },
      ],
      evidenceMix: [{ label: 'Measured', count: 1 }],
      evidenceTypeMix: [{ label: 'Measured', count: 1 }],
      signalRoleMix: [],
      attributionMix: [{ label: 'Contributing', count: 1 }],
      attributionStrengthMix: [{ label: 'Contributing', count: 1 }],
      contributionTypeMix: [{ label: 'Risk reduction', count: 1 }],
      realizationStatusMix: [{ label: 'Forecasted', count: 1 }],
      topLinkedPrograms: [{ id: 'program-material', name: 'Material Readiness Program' }],
      topLinkedInitiatives: [{ id: 'initiative-material', name: 'Supplier constraint visibility' }],
      topLinkedValueItems: [{ id: 'value-material', name: 'Earlier supplier shortage warning' }],
      allLinkedPrograms: [{ id: 'program-material', name: 'Material Readiness Program' }],
      allLinkedInitiatives: [{ id: 'initiative-material', name: 'Supplier constraint visibility' }],
      allLinkedValueItems: [{ id: 'value-material', name: 'Earlier supplier shortage warning' }],
      linkedPrograms: [{ id: 'program-material', name: 'Material Readiness Program' }],
      linkedInitiatives: [{ id: 'initiative-material', name: 'Supplier constraint visibility' }],
      linkedValueItems: [{ id: 'value-material', name: 'Earlier supplier shortage warning' }],
      contributionClaims: [],
      strongestEvidenceSignals: [],
      executiveSummary: 'Schedule adherence story is supported by material readiness evidence.',
      executiveInterpretation: 'ERP audit evidence supports shortage warning readiness.',
    },
  ],
  gaps: [
    {
      gapId: 'gap-material-evidence',
      gapType: 'claims_without_evidence',
      title: 'Claims without source evidence',
      severity: 'high',
      count: 1,
      affectedProgramNames: ['Material Readiness Program'],
      affectedOutcomeNames: ['Schedule Adherence'],
      affectedRecordSamples: ['Earlier supplier shortage warning'],
      recommendedAction: 'Attach source evidence before executive review.',
      actionLabel: 'Add evidence',
      isActionEnabled: false,
      sourceContexts: [
        {
          contextId: 'claim-material',
          contextType: 'contribution_claim',
          label: 'Earlier supplier shortage warning',
          sourcePath: 'program_detail',
          programId: 'program-material',
          programName: 'Material Readiness Program',
          initiativeId: 'initiative-material',
          initiativeName: 'Supplier constraint visibility',
          valueItemId: 'value-material',
          valueItemTitle: 'Earlier supplier shortage warning',
          contributionClaimId: 'claim-material',
          outcomeId: 'outcome-schedule-adherence',
          outcomeName: 'Schedule Adherence',
        },
      ],
    },
    {
      gapId: 'gap-available-outcome',
      gapType: 'outcomes_with_no_active_contributors',
      title: 'Outcome area without active roadmap contribution',
      severity: 'low',
      count: 1,
      affectedProgramNames: [],
      affectedOutcomeNames: ['OEE'],
      affectedRecordSamples: ['OEE'],
      recommendedAction: 'Leave as an available outcome area until scoped work exists.',
      actionLabel: 'Review outcomes',
      isActionEnabled: false,
      sourceContexts: [],
    },
  ],
  templateRules: [
    baseRule,
    {
      ...baseRule,
      ruleId: 'rule-cabin',
      templateName: 'Cabin Configuration Handoff',
      valueCategory: 'Customer Experience',
      templateFamily: 'Cabin Handoff',
      operatingDomain: 'Cabin Operations',
      likelyOutcomeNames: ['Customer Delivery Quality'],
      likelyLeadingIndicatorNames: ['Cabin Handoff Defects'],
      suggestedSourceSystems: ['Cabin quality review'],
      ruleExplanation: 'Cabin quality evidence supports the handoff story.',
      proofExamples: ['Cabin quality review shows fewer handoff defects.'],
    },
  ],
  coverageMatrix: {
    outcomeColumns: [],
    rows: [],
    totals: {
      strong: 0,
      emerging: 0,
      weak: 0,
      atRisk: 0,
      needsEvidence: 0,
      gap: 0,
      notApplicable: 0,
    },
    insight: {
      strongestCoverageCount: 0,
      actionableGapCount: 0,
      needsEvidenceCount: 0,
      executiveReadyCount: 0,
      coverageHealth: 'gap',
    },
  },
  evidenceLedger: {
    entries: [
      {
        evidenceId: 'evidence-material',
        claimId: 'claim-material',
        outcomeId: 'outcome-schedule-adherence',
        outcomeName: 'Schedule Adherence',
        leadingIndicatorName: 'Shortage Advance Warning Days',
        programName: 'Material Readiness and Supply Constraints',
        initiativeName: 'Supplier constraint visibility',
        valueItemTitle: 'Earlier supplier shortage warning',
        evidenceType: 'measured',
        evidenceTypeLabel: 'Measured',
        displayValue: '11 days warning',
        signalName: 'ERP audit shortage evidence',
        signalSummary: 'ERP audit shows supplier shortage warning improved.',
        sourceLabel: 'ERP audit',
        sourceSystem: 'ERP',
        freshness: 'current',
        confidence: 'high',
        evidenceStrength: 'strong',
        attributionStrengthLabel: 'Contributing',
        realizationStatusLabel: 'Forecasted',
        briefingReadiness: 'Needs evidence',
        executiveUse: 'Use as source evidence only after readiness review.',
      },
    ],
    summary: {
      totalEvidenceSignals: 0,
      strongEvidenceSignals: 0,
      staleEvidenceSignals: 0,
      weakEvidenceSignals: 0,
      missingSourceSignals: 0,
    },
    filters: { evidenceTypes: [], freshness: [], outcomes: [], programs: [], sourceSystems: [] },
  },
  filters: {
    operatingDomains: [],
    businessCapabilities: [],
    programs: [],
    outcomes: [],
  },
} as unknown as OutcomeMappingResponse;

const persistedRepairAction: RepairAction = {
  id: 'repair-action-material',
  scopeType: 'contribution_claim',
  scopeId: 'claim-material',
  issueType: 'missing_evidence',
  title: 'Missing value link',
  description: 'Material readiness proof needs source evidence before executive use.',
  recommendedNextStep: 'Attach readiness evidence from the work-release review.',
  status: 'assigned',
  priority: 'high',
  ownerName: 'Supply readiness lead',
  dueDate: '2026-06-10',
  businessContext: 'Material Readiness / Schedule Adherence',
  createdAt: '2026-05-03T12:00:00.000Z',
  updatedAt: '2026-05-03T12:00:00.000Z',
  auditEvents: [],
  valueItemId: 'value-material',
  contributionClaimId: 'claim-material',
};

describe('OutcomeMappingComponent rules search', () => {
  let routeQueryParamMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  const apiMock = {
    outcomeMapping: vi.fn(() => of(response)),
    programs: vi.fn(() =>
      of([
        {
          id: 'program-material',
          name: 'Material Readiness Program',
          description: 'Material readiness value story.',
          businessAreaId: 'supply-chain',
          sponsorName: 'Supply VP',
          strategicTheme: 'Material readiness',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          valueItemCount: 3,
          averageImpactScore: 7,
        },
        {
          id: 'program-empty',
          name: 'Cabin Retrofit Program',
          description: 'Cabin retrofit planning.',
          businessAreaId: 'operations',
          sponsorName: 'Operations VP',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          valueItemCount: 0,
          averageImpactScore: 0,
        },
      ]),
    ),
    initiatives: vi.fn(() =>
      of([
        {
          id: 'initiative-material',
          programId: 'program-material',
          title: 'Supplier constraint visibility',
          shortTitle: 'Supplier visibility',
          description: 'Expose supplier constraints earlier.',
          initiativeType: 'project',
          status: 'in_progress',
          businessAreaId: 'supply-chain',
          owner: { id: 'user-1', name: 'Owner', email: 'owner@example.com' },
          sponsorName: 'Supply VP',
          beneficiarySummary: 'Production control',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          valueItemCount: 3,
          averageImpactScore: 7,
        },
        {
          id: 'initiative-empty',
          programId: 'program-empty',
          title: 'Cabin readiness planning',
          shortTitle: 'Cabin readiness',
          description: 'Plan cabin readiness work.',
          initiativeType: 'project',
          status: 'planned',
          businessAreaId: 'operations',
          owner: { id: 'user-1', name: 'Owner', email: 'owner@example.com' },
          sponsorName: 'Operations VP',
          beneficiarySummary: 'Final assembly',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          valueItemCount: 0,
          averageImpactScore: 0,
        },
      ]),
    ),
    valueItems: vi.fn(() =>
      of([
        {
          id: 'value-material',
          initiativeId: 'initiative-material',
          valueCategoryId: 'cat-material',
          title: 'Earlier supplier shortage warning',
          outcomeStatement: 'Material planners can act before shortages block final assembly.',
          impactScore: 8,
          impactLabel: 'High impact',
          quantificationType: 'qualitative',
          startDate: '2026-04-01',
          isPointInTime: true,
          kpiIds: ['kpi-schedule'],
          createdBy: { id: 'user-1', name: 'Owner', email: 'owner@example.com' },
          updatedAt: '2026-05-01T00:00:00.000Z',
        },
        {
          id: 'value-no-kpi',
          initiativeId: 'initiative-material',
          valueCategoryId: 'cat-material',
          title: 'Supplier escalation aging visible',
          outcomeStatement: 'Supply leaders can see escalation aging before it blocks aircraft release.',
          impactScore: 6,
          impactLabel: 'Solid impact',
          quantificationType: 'qualitative',
          startDate: '2026-04-15',
          isPointInTime: true,
          kpiIds: [],
          createdBy: { id: 'user-1', name: 'Owner', email: 'owner@example.com' },
          updatedAt: '2026-05-01T00:00:00.000Z',
        },
        {
          id: 'value-no-date',
          initiativeId: 'initiative-material',
          valueCategoryId: 'cat-material',
          title: 'Constraint review cadence confirmed',
          outcomeStatement: 'Production control has a clearer review cadence for constraints.',
          impactScore: 5,
          impactLabel: 'Emerging impact',
          quantificationType: 'qualitative',
          startDate: '',
          isPointInTime: true,
          kpiIds: ['kpi-schedule'],
          createdBy: { id: 'user-1', name: 'Owner', email: 'owner@example.com' },
          updatedAt: '2026-05-01T00:00:00.000Z',
        },
        {
          id: 'value-no-statement',
          initiativeId: 'initiative-material',
          valueCategoryId: 'cat-material',
          title: 'Readiness dashboard shipped',
          outcomeStatement: '',
          impactScore: 5,
          impactLabel: 'Emerging impact',
          quantificationType: 'qualitative',
          startDate: '2026-05-01',
          isPointInTime: true,
          kpiIds: ['kpi-schedule'],
          createdBy: { id: 'user-1', name: 'Owner', email: 'owner@example.com' },
          updatedAt: '2026-05-01T00:00:00.000Z',
        },
      ]),
    ),
    repairActions: vi.fn(() => of([persistedRepairAction])),
    updateRepairAction: vi.fn((id: string, payload: Partial<RepairAction> & { note?: string }) =>
      of({
        ...persistedRepairAction,
        ...payload,
        id,
        auditEvents: [
          ...persistedRepairAction.auditEvents,
          {
            id: 'repair-audit-update',
            actionId: id,
            eventType: payload.status === 'resolved' ? 'resolved' : 'assigned',
            note: payload.note,
            createdAt: '2026-05-03T12:30:00.000Z',
          },
        ],
      } as RepairAction),
    ),
    recordRepairActionReview: vi.fn(
      (id: string, payload: { note: string; status?: RepairAction['status'] }) =>
        of({
          ...persistedRepairAction,
          id,
          status: payload.status ?? 'in_review',
          auditEvents: [
            ...persistedRepairAction.auditEvents,
            {
              id: 'repair-audit-review',
              actionId: id,
              eventType: 'review_recorded',
              note: payload.note,
              createdAt: '2026-05-03T12:35:00.000Z',
            },
          ],
        } as RepairAction),
    ),
  };

  beforeEach(async () => {
    routeQueryParamMap = new BehaviorSubject(convertToParamMap({}));
    apiMock.outcomeMapping.mockClear();
    apiMock.programs.mockClear();
    apiMock.initiatives.mockClear();
    apiMock.valueItems.mockClear();
    apiMock.repairActions.mockClear();
    apiMock.updateRepairAction.mockClear();
    apiMock.recordRepairActionReview.mockClear();

    await TestBed.configureTestingModule({
      imports: [OutcomeMappingComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: routeQueryParamMap.asObservable(),
            snapshot: {
              queryParamMap: convertToParamMap({}),
              paramMap: convertToParamMap({}),
            },
          },
        },
        { provide: ValueTrakApi, useValue: apiMock },
      ],
    }).compileComponents();
  });

  it('filters governance rules by audit and evidence text without exposing editing controls', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();
    const state = fixture.componentInstance as unknown as OutcomeMappingState;
    const model = state.viewModel();
    expect(model).toBeTruthy();

    state.activeTab.set('rules');
    state.templateRuleSearch.set('ERP audit');
    fixture.detectChanges();

    expect(state.filteredTemplateRuleCount(model!)).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Material Readiness Shortage Warning');
    expect(fixture.nativeElement.textContent).not.toContain('Cabin Configuration Handoff');
    expect(fixture.debugElement.queryAll(By.css('textarea, [contenteditable="true"]')).length).toBe(
      0,
    );
    expect(fixture.nativeElement.textContent).not.toContain('Save rule');
  });

  it('filters governance audit, gap, evidence, and saved-record surfaces by local search fields', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();
    const state = fixture.componentInstance as unknown as OutcomeMappingState;
    const model = state.viewModel();
    expect(model).toBeTruthy();

    state.templateRuleSearch.set('Schedule Adherence');
    expect(state.filteredActiveOutcomeStories(model!)).toHaveLength(1);

    state.templateRuleSearch.set('Attach source evidence');
    expect(state.filteredGaps(model!)).toHaveLength(1);

    state.templateRuleSearch.set('ERP audit');
    expect(state.filteredEvidenceEntries(model!)).toHaveLength(1);

    state.templateRuleSearch.set('Supply readiness lead');
    expect(state.filteredPersistedRepairActions()).toHaveLength(1);
  });

  it('matches generated source context without merging saved support records', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();
    const state = fixture.componentInstance as unknown as OutcomeMappingState;
    const model = state.viewModel();
    expect(model).toBeTruthy();

    state.templateRuleSearch.set('program detail');

    expect(state.filteredGaps(model!)).toHaveLength(1);
    expect(state.filteredGaps(model!)[0].gapId).toBe('gap-material-evidence');
    expect(state.filteredPersistedRepairActions()).toHaveLength(0);
  });

  it('renders saved support records separately from generated guidance', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();
    const state = fixture.componentInstance as unknown as OutcomeMappingState;

    state.activeTab.set('actions');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(apiMock.repairActions).toHaveBeenCalledWith({ includeResolved: 'true' });
    expect(text).toContain('Attention guidance');
    expect(text).toContain('Briefing readiness attention');
    expect(text).toContain('Value stories needing proof');
    expect(text).toContain('Saved support records');
    expect(text).toContain('Saved support record');
    expect(text).toContain('Missing value link');
    expect(text).toContain('Material readiness proof needs source support before executive use.');
    expect(text).toContain('Review owner recorded');
    expect(text).toContain('Supply readiness lead');
    expect(text).toContain('Review by Jun 10');
    expect(text).toContain('Update support review');
    expect(text).toContain('Review owner');
    expect(text).toContain('Next proof step due');
    expect(text).toContain('Open Value Story Timeline');
    expect(text).not.toContain('Ticket');
    expect(text).not.toContain('Task');
    expect(text).not.toContain('Queue');
    expect(text).not.toContain('Assignment');
    expect(text).not.toContain('Backlog grooming');
    expect(text).not.toContain('Repair task');
    expect(text).not.toContain('repair mechanics');
    expect(text).not.toContain('Repair Queue');
  });

  it('opens with a Briefing Readiness checklist before backstage support detail', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const summary = fixture.debugElement.query(By.css('.briefing-readiness-hero'))
      .nativeElement as HTMLElement;
    const metrics = summary.querySelectorAll('.summary-strip article');
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;
    const backstage = fixture.debugElement.query(By.css('.lineage-advanced-panel'))
      .nativeElement as HTMLDetailsElement;
    const text = fixture.nativeElement.textContent;

    expect(metrics).toHaveLength(4);
    expect(summary.textContent).toContain('Program > Initiative > Value Item > KPI / Metric');
    expect(summary.textContent).toContain('Briefing blockers');
    expect(summary.textContent).toContain('Missing value links');
    expect(summary.textContent).toContain('Timing or story gaps');
    expect(summary.textContent).toContain('Needs decision');
    expect(summary.textContent).toContain('OutcomeLine is not a generic project tracker');
    expect(readinessIssues.textContent).toContain('Programs without clear value story');
    expect(readinessIssues.textContent).toContain('Cabin Retrofit Program needs a clearer value story');
    expect(readinessIssues.textContent).toContain('Initiatives without Value Items');
    expect(readinessIssues.textContent).toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).toContain('Upcoming Value Items missing date clarity');
    expect(readinessIssues.textContent).toContain('Constraint review cadence confirmed needs an expected date');
    expect(readinessIssues.textContent).toContain(
      'Recent Value Items missing business value statement',
    );
    expect(readinessIssues.textContent).toContain('Readiness dashboard shipped needs a business value statement');
    expect(readinessIssues.textContent).toContain('Items needing executive decision');
    expect(readinessIssues.textContent).toContain('Why it blocks the brief');
    expect(readinessIssues.textContent).toContain('Recommended next action');
    expect(readinessIssues.textContent).toContain('Portfolio > Program: Cabin Retrofit Program');
    expect(readinessIssues.textContent).toContain(
      'Program > Initiative > Value Item: Material Readiness Program > Supplier constraint visibility > Supplier escalation aging visible',
    );
    expect(readinessIssues.textContent).toContain(
      'Link the best KPI / Metric, or mark the Value Item as not brief-ready until the metric owner is confirmed.',
    );
    expect(readinessIssues.textContent).toContain('Review decision context');
    expect(readinessIssues.textContent).toContain('Attach readiness source support');
    expect(readinessIssues.textContent).not.toContain('Attach readiness evidence');
    expect(backstage.open).toBe(false);
    expect(text).not.toContain('Governance Inventory');
    expect(text).not.toContain('contribution claims /');
  });

  it('narrows Briefing Readiness issues to routed Value Item context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'value-stories',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Value Items');
    expect(routeContext.textContent).toContain('1 Value Item');
    expect(routeContext.textContent).toContain('Value Item metric cleanup');
    expect(routeContext.textContent).toContain('missing KPI / Metric cleanup');
    expect(routeContext.textContent).toContain(
      'source-owned KPI / Metric before executive review',
    );
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
    expect(readinessIssues.textContent).not.toContain(
      'Readiness dashboard shipped needs a business value statement',
    );
  });

  it('explains Value Items machine source-proof handoffs with scoped cleanup context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'value-stories',
        issue: 'machine-source-proof',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Value Items');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item');
    expect(routeContext.textContent).toContain('Machine source proof cleanup');
    expect(routeContext.textContent).toContain('machine source-proof cleanup');
    expect(routeContext.textContent).toContain('Machine Telemetry / CMMS / Maintenance Work Order proof');
    expect(routeContext.textContent).toContain(
      'source-owned KPI / Metric links before executive review',
    );
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
  });

  it('explains Program Gallery comparison handoffs with scoped missing metric context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'program-gallery',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Program Gallery comparison');
    expect(routeContext.textContent).toContain('missing KPI / Metric links');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item');
    expect(routeContext.textContent).toContain('source-owned measures before the executive brief');
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
  });

  it('explains Program Detail leadership-focus handoffs with scoped missing metric context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'program-detail',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Program Detail leadership focus');
    expect(routeContext.textContent).toContain('missing KPI / Metric links');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item');
    expect(routeContext.textContent).toContain('source-owned measures before the executive brief');
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
  });

  it('explains Review Pack readiness handoffs with saved cadence context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'review-pack',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Review Pack readiness check');
    expect(routeContext.textContent).toContain('saved cadence blockers');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item');
    expect(routeContext.textContent).toContain('source-owned measures before the operating review');
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
  });

  it('explains Metric Links handoffs with KPI / Metric contribution path context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        governanceSource: 'kpi-mapping',
        kpiId: 'kpi-material-readiness',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Metric Links');
    expect(routeContext.textContent).toContain('KPI / Metric contribution path support gaps');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item / 1 KPI / Metric');
    expect(routeContext.textContent).toContain('confirm source-owned measures before the executive brief');
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
  });

  it('explains Metric Trends handoffs with source-proof and validation context', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'metric-trends',
        kpiId: 'kpi-material-readiness',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Metric Trends');
    expect(routeContext.textContent).toContain('Scope');
    expect(routeContext.textContent).toContain('Why');
    expect(routeContext.textContent).toContain('Metric movement proof check');
    expect(routeContext.textContent).toContain('source-proof and validation support');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item / 1 KPI / Metric');
    expect(routeContext.textContent).toContain(
      'before leadership uses the metric movement story',
    );
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
  });

  it('explains Timeline briefing-support handoffs with scoped visible value blockers', () => {
    routeQueryParamMap.next(
      convertToParamMap({
        focusSource: 'timeline',
        programIds: 'program-material',
        initiativeIds: 'initiative-material',
        valueItemIds: 'value-no-kpi',
      }),
    );
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const routeContext = fixture.debugElement.query(By.css('.readiness-route-context'))
      .nativeElement as HTMLElement;
    const readinessIssues = fixture.debugElement.query(By.css('.briefing-readiness-sections'))
      .nativeElement as HTMLElement;

    expect(routeContext.textContent).toContain('Context from Timeline briefing support');
    expect(routeContext.textContent).toContain('visible value moments missing KPI / Metric links');
    expect(routeContext.textContent).toContain('1 Program / 1 Initiative / 1 Value Item');
    expect(routeContext.textContent).toContain('source-owned measures before the executive brief');
    expect(readinessIssues.textContent).toContain('Value Items without KPI / Metric');
    expect(readinessIssues.textContent).toContain('Supplier escalation aging visible has no KPI / Metric');
    expect(readinessIssues.textContent).not.toContain(
      'Cabin Retrofit Program needs a clearer value story',
    );
    expect(readinessIssues.textContent).not.toContain('Cabin readiness planning has no Value Items');
    expect(readinessIssues.textContent).not.toContain(
      'Constraint review cadence confirmed needs an expected date',
    );
  });

  it('persists narrow saved support review updates', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();
    const state = fixture.componentInstance as unknown as OutcomeMappingState;

    state.activeTab.set('actions');
    fixture.detectChanges();

    const ownerInput = fixture.debugElement.query(By.css('input[aria-label^="Review owner"]'))
      .nativeElement as HTMLInputElement;
    ownerInput.value = 'Operations evidence owner';
    ownerInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const ownerButton = fixture.debugElement
      .queryAll(By.css('.governance-review-panel button'))
      .find((button) => button.nativeElement.textContent.includes('Save owner'));
    ownerButton?.nativeElement.click();
    fixture.detectChanges();

    expect(apiMock.updateRepairAction).toHaveBeenCalledWith(
      'repair-action-material',
      expect.objectContaining({
        ownerName: 'Operations evidence owner',
        note: 'Review owner recorded: Operations evidence owner.',
      }),
    );

    const noteInput = fixture.debugElement.query(By.css('textarea[aria-label^="Review note"]'))
      .nativeElement as HTMLTextAreaElement;
    noteInput.value = 'Evidence review confirmed the source package is still being validated.';
    noteInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const noteButton = fixture.debugElement
      .queryAll(By.css('.governance-review-panel button'))
      .find((button) => button.nativeElement.textContent.includes('Record review note'));
    noteButton?.nativeElement.click();
    fixture.detectChanges();

    expect(apiMock.recordRepairActionReview).toHaveBeenCalledWith('repair-action-material', {
      note: 'Evidence review confirmed the source package is still being validated.',
      status: 'in_review',
    });

    const resolveButton = fixture.debugElement
      .queryAll(By.css('.governance-review-panel button'))
      .find((button) => button.nativeElement.textContent.includes('Resolve after review'));
    resolveButton?.nativeElement.click();

    expect(apiMock.updateRepairAction).toHaveBeenLastCalledWith('repair-action-material', {
      status: 'resolved',
      note: 'Resolved after support review.',
    });
  });

  it('renders generated drillbacks only when stable source contexts exist', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();
    const state = fixture.componentInstance as unknown as OutcomeMappingState;

    state.activeTab.set('actions');
    fixture.detectChanges();

    const generatedCards = fixture.debugElement.queryAll(By.css('.repair-action-card'));
    expect(generatedCards.length).toBeGreaterThan(1);
    expect(generatedCards[0].nativeElement.textContent).toContain('Open proof point');
    expect(generatedCards[1].nativeElement.textContent).not.toContain('Open proof point');

    state.activeTab.set('gaps');
    fixture.detectChanges();

    const gapCards = fixture.debugElement.queryAll(By.css('.gap-card'));
    expect(gapCards[0].nativeElement.textContent).toContain('Open proof point');
    expect(gapCards[1].nativeElement.textContent).not.toContain('Open proof point');
  });

  it('renders benefit story navigation with Briefing Readiness active', () => {
    const fixture = TestBed.createComponent(OutcomeMappingComponent);
    fixture.detectChanges();

    const nav = fixture.debugElement.query(By.css('.benefit-story-nav'))
      .nativeElement as HTMLElement;
    const active = nav.querySelector('a[aria-current="page"]');

    expect(nav.textContent).toContain('Metrics Summary');
    expect(nav.textContent).toContain('Metric Trends');
    expect(nav.textContent).toContain('Briefing Readiness');
    expect(active?.textContent?.trim()).toBe('Briefing Readiness');
  });
});
