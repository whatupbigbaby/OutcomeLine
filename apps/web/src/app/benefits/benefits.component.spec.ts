import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type {
  BenefitStory,
  BenefitSummary,
  BenefitTrendSummary,
  IncrementalValueItem,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { BenefitsComponent } from './benefits.component';

describe('BenefitsComponent benefit story navigation', () => {
  async function render() {
    TestBed.resetTestingModule();
    const apiMock = {
      benefitSummary: vi.fn(() => of(benefitsFixture())),
      benefitTrends: vi.fn(() => of(benefitTrendsFixture())),
      valueItems: vi.fn(() => of(valueItemsFixture())),
    };

    await TestBed.configureTestingModule({
      imports: [BenefitsComponent],
      providers: [
        provideRouter([{ path: 'benefits', component: BenefitsComponent }]),
        { provide: ValueTrakApi, useValue: apiMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BenefitsComponent);
    fixture.detectChanges();
    return { fixture, apiMock };
  }

  it('renders local metric navigation with Metrics Summary active', async () => {
    const { fixture } = await render();

    const nav = fixture.debugElement.query(By.css('.benefit-story-nav'))
      .nativeElement as HTMLElement;
    const active = nav.querySelector('a[aria-current="page"]');

    expect(nav.textContent).toContain('Metrics Summary');
    expect(nav.textContent).toContain('Metric Trends');
    expect(nav.textContent).toContain('Briefing Readiness');
    expect(active?.textContent?.trim()).toBe('Metrics Summary');
  });

  it('renders a Metric Trends CTA and rollup from the trends endpoint', async () => {
    const { fixture, apiMock } = await render();

    const entry = fixture.debugElement.query(By.css('.benefit-trends-entry'))
      .nativeElement as HTMLElement;
    const text = entry.textContent ?? '';

    expect(apiMock.benefitTrends).toHaveBeenCalledTimes(1);
    expect(text).toContain('Metric Trends');
    expect(text).toContain(
      'Compare forecast KPI / Metric movement against actual / observed value delivered from achieved roadmap increments.',
    );
    expect(text).toContain('Improving trends');
    expect(text).toContain('Watch');
    expect(text).toContain('Actual/Observed');
    expect(text).toContain('Missing value link');
    expect(text).toContain('Source-backed movement; forecast and actual stay separate.');
    expect(text).toContain('3');
    expect(text).toContain('1');
  });

  it('renders compact benefit trend small multiples without implying KPI ownership', async () => {
    const { fixture } = await render();

    const cards = fixture.debugElement.query(By.css('.benefit-trend-small-multiples'))
      .nativeElement as HTMLElement;
    const text = cards.textContent ?? '';
    const miniCards = cards.querySelectorAll('.benefit-trend-mini-card');

    expect(text).toContain('Forecast vs validated movement by benefit area');
    expect(text).toContain('Directional readout only; source systems own official KPI actuals.');
    expect(text).toContain('Material & Supplier Readiness');
    expect(text).toContain('1 delivered / 0 upcoming / 0 watch');
    expect(text).toContain('1 linked value items');
    expect(cards.querySelector('.mini-forecast-line')).toBeTruthy();
    expect(cards.querySelector('.mini-actual-line')).toBeTruthy();
    expect(miniCards.length).toBeGreaterThan(0);
    expect(text).not.toContain('ROI');
  });

  it('keeps the default executive readout to four benefit movement metrics', async () => {
    const { fixture } = await render();

    const summary = fixture.debugElement.query(By.css('.benefit-movement-workbench'))
      .nativeElement as HTMLElement;
    const metrics = Array.from(
      summary.querySelectorAll<HTMLElement>('.benefit-primary-metrics article'),
    );
    const text = summary.textContent ?? '';

    expect(metrics).toHaveLength(4);
    expect(text).toContain('Outcome movement');
    expect(text).toContain('Outcomes improving');
    expect(text).toContain('Source-owned signals');
    expect(text).toContain('Upcoming value');
    expect(text).toContain('Missing value link');
    expect(text).toContain('Program driving movement');
    expect(text).toContain('Top attention item');
    expect(text).toContain('official measure actuals remain with source systems');
  });

  it('renders operational outcome stories tied to Program, Initiative, Value Item, and KPI / Metric cues', async () => {
    const { fixture } = await render();

    const stories = fixture.debugElement.query(By.css('.outcome-story-section'))
      .nativeElement as HTMLElement;
    const text = stories.textContent ?? '';

    expect(text).toContain('Outcome movement connected to roadmap value');
    expect(text).toContain('Portfolio > Program > Initiative > Value Item > KPI / Metric');
    expect(text).toContain('Material Shortage Risk Reduced');
    expect(text).toContain('Material Readiness and Supply Constraints');
    expect(text).toContain('Initiative: Supplier shortage warning');
    expect(text).toContain('Value supporting this outcome');
    expect(text).toContain('Supplier shortage warning delivered');
    expect(text).toContain('Upcoming value expected to influence this outcome');
    expect(text).toContain('KPI / Metric cue');
    expect(text).toContain('Shortage advance warning');
    expect(text).not.toContain('Contribution claim');
    expect(text).not.toContain('Evidence signal');
  });

  it('keeps dense supporting benefit detail collapsed behind the executive readout', async () => {
    const { fixture } = await render();

    const host = fixture.nativeElement as HTMLElement;
    const rollup = host.querySelector('.benefit-detail-rollup') as HTMLDetailsElement | null;
    const executiveReadout = host.querySelector('.benefit-movement-workbench') as HTMLElement;

    expect(rollup).toBeTruthy();
    expect(rollup?.open).toBe(false);
    expect(rollup?.querySelector('summary')?.textContent).toContain('decisions needed');
    expect(rollup?.querySelector('summary')?.textContent).not.toContain('sponsor queue');
    expect(rollup?.textContent).toContain('Benefit Area Breakdown');
    expect(rollup?.textContent).toContain('Benefit readiness lanes');
    expect(rollup?.textContent).toContain('Needs decision');
    expect(executiveReadout.textContent).toContain('Top attention item');
    expect(executiveReadout.textContent).toContain('Outcome movement connected to roadmap value');
    expect(executiveReadout.textContent).not.toContain('Evidence Package');
    expect(executiveReadout.textContent).not.toContain('Source Audit');
    expect(executiveReadout.textContent).not.toContain('Roadmap Value Governance');
  });

  it('links to trend filters for ready, behind-forecast, and evidence-needed reviews', async () => {
    const { fixture } = await render();

    const host = fixture.nativeElement as HTMLElement;
    const links = Array.from(
      host.querySelectorAll<HTMLAnchorElement>('.benefit-trends-entry a'),
    ).map((link) => ({
      text: (link.textContent ?? '').trim(),
      href: link.getAttribute('href') ?? '',
    }));

    expect(links.find((link) => link.text === 'Open Metric Trends')?.href).toBe(
      '/benefits/trends',
    );
    expect(links.find((link) => link.text === 'Delivered movement')?.href).toContain(
      'filter=ready_to_brief',
    );
    expect(links.find((link) => link.text === 'Watch review')?.href).toContain(
      'filter=behind_forecast',
    );
    expect(links.find((link) => link.text === 'Missing value link')?.href).toContain(
      'filter=evidence_needed',
    );
  });
});

function benefitsFixture(): BenefitSummary {
  const story = {
    id: 'benefit-material',
    title: 'Material Shortage Risk Reduced',
    executiveSummary:
      'Material readiness work is reducing schedule disruption risk through earlier shortage visibility.',
    benefitStatement:
      'Earlier shortage visibility gives production control more time to protect committed milestones.',
    investmentAreaId: 'program-material',
    investmentAreaName: 'Material Readiness and Supply Constraints',
    investmentType: 'Data / Visibility',
    primaryProgramIds: ['program-material'],
    primaryProgramNames: ['Material Readiness and Supply Constraints'],
    linkedInitiativeIds: ['initiative-material'],
    linkedValueItemIds: ['value-shortage-warning', 'value-shortage-next'],
    businessSegment: 'Supply Chain',
    businessArea: 'Material & Supplier Readiness',
    benefitCategory: 'Schedule protection',
    benefitType: 'Risk Reduction',
    whereItShowedUp: 'Final assembly material constraint management.',
    primaryInvestmentName: 'Material Readiness and Supply Constraints',
    supportingContributorNames: [],
    affectedOperatingArea: 'Final assembly material constraint management.',
    operationalChange:
      'Shortage warnings now surface earlier in the planning cycle so planners can resolve constraints before release risk escalates.',
    claimReadinessLane: 'Ready to brief',
    claimReadinessSummary:
      'Current, scoped, evidence-backed story with no unresolved validation warnings.',
    realizationStage: 'Strong Directional',
    confidence: 'High',
    benefitAssurance: 'Executive Ready',
    evidenceHighlights: [
      {
        id: 'evidence-shortage-warning',
        label: 'Shortage advance warning',
        displayValue: '12.4 warning days',
        evidenceType: 'Measured',
        evidenceRole: 'Risk Signal',
        sourceSystem: 'ERP',
        sourceCredibility: 'System of Record',
        confidence: 'High',
        isStale: false,
        supportsClaimCount: 3,
        evidenceUseLabel: 'Used across 3 linked records',
        comparisonContext: 'Average shortage warning improved to 12.4 days.',
        timeWindow: 'FY26 Q1',
      },
    ],
    operationalImpacts: [
      {
        label: 'Shortage advance warning',
        displayValue: '12.4 warning days',
        context: 'Material constraint management',
        sourceSystem: 'ERP',
        timeWindow: 'FY26 Q1',
      },
    ],
    timeWindow: 'FY26 Q1',
    sourceSystems: ['ERP', 'MES'],
    primarySourceOfTruth: 'ERP',
    decisionRecommendation: 'Scale',
    decisionPosture: 'Ready to brief and scale',
    decisionRationale:
      'Evidence is strong enough to use this story in an executive benefit discussion.',
    nextAction: 'Scale the material readiness operating review to the next aircraft line.',
    financeValidationStatus: 'Not Financial',
    operationsReviewStatus: 'Ready for Briefing',
    linkedOutcomeIds: ['outcome-schedule-adherence'],
    linkedLeadingIndicatorIds: ['indicator-shortage-warning-days'],
    linkedContributionClaimIds: ['mapping-material'],
    lastReviewedAt: 'FY26 Q1',
    reviewCadence: 'Monthly operational review',
    reviewWarnings: [],
  } as unknown as BenefitStory;

  return {
    headlineImpacts: [
      {
        id: 'headline-material',
        label: 'Shortage advance warning',
        displayValue: '12.4 warning days',
        linkedBenefitStoryId: story.id,
        linkedBenefitStoryTitle: story.title,
        supportingStoryId: story.id,
        supportingStoryTitle: story.title,
        businessArea: story.businessArea,
        confidence: story.confidence,
        benefitAssurance: story.benefitAssurance,
        realizationStage: story.realizationStage,
        sourceSystem: 'ERP',
        timeWindow: 'FY26 Q1',
      },
    ],
    executiveReadyCount: 1,
    operationallyCredibleCount: 0,
    forecastCount: 0,
    needsEvidenceCount: 0,
    atRiskCount: 0,
    decisionsNeededCount: 0,
    financeValidationNeededCount: 0,
    benefitAreaSummaries: [
      {
        businessArea: 'Material & Supplier Readiness',
        areaName: 'Material & Supplier Readiness',
        executiveMeaning:
          'Whether material constraints and supplier commitments are visible early enough to protect schedule.',
        storyCount: 1,
        strongestEvidenceLabel: 'Shortage advance warning',
        strongestEvidenceValue: '12.4 warning days',
        assuranceSummary: '1 Executive Ready',
        decisionSummary: '1 Scale',
        storyIds: [story.id],
      },
    ],
    topBenefitStories: [story],
    attentionItems: [],
  } as unknown as BenefitSummary;
}

function valueItemsFixture(): IncrementalValueItem[] {
  return [
    {
      id: 'value-shortage-warning',
      initiativeId: 'initiative-material',
      valueCategoryId: 'benefit-material',
      title: 'Supplier shortage warning delivered',
      outcomeStatement:
        'Supplier shortage warning now gives production control more time to protect final assembly milestones.',
      impactScore: 82,
      impactLabel: 'High',
      quantificationType: 'Operational Metric',
      startDate: '2026-04-15',
      isPointInTime: true,
      kpiIds: ['kpi-shortage-warning'],
      linkedKPIs: [{ id: 'kpi-shortage-warning', name: 'Shortage advance warning' }],
      initiative: {
        id: 'initiative-material',
        programId: 'program-material',
        title: 'Supplier shortage warning',
        shortTitle: 'Shortage warning',
      },
      createdBy: {
        id: 'user-1',
        email: 'owner@example.com',
        displayName: 'Value owner',
        roles: ['contributor'],
        isActive: true,
      },
      updatedAt: '2026-04-15T00:00:00.000Z',
    },
    {
      id: 'value-shortage-next',
      initiativeId: 'initiative-material',
      valueCategoryId: 'benefit-material',
      title: 'Next supplier constraint review expected',
      outcomeStatement:
        'Next supplier constraint review is expected to reduce late material surprises before work release.',
      impactScore: 68,
      impactLabel: 'Medium',
      quantificationType: 'Operational Metric',
      startDate: '2026-06-15',
      isPointInTime: true,
      kpiIds: ['kpi-shortage-warning'],
      linkedKPIs: [{ id: 'kpi-shortage-warning', name: 'Shortage advance warning' }],
      initiative: {
        id: 'initiative-material',
        programId: 'program-material',
        title: 'Supplier shortage warning',
        shortTitle: 'Shortage warning',
      },
      createdBy: {
        id: 'user-1',
        email: 'owner@example.com',
        displayName: 'Value owner',
        roles: ['contributor'],
        isActive: true,
      },
      updatedAt: '2026-04-15T00:00:00.000Z',
    },
  ] as unknown as IncrementalValueItem[];
}

function benefitTrendsFixture(): BenefitTrendSummary {
  return {
    generatedAt: '2026-05-01T00:00:00.000Z',
    portfolioRollup: {
      totalSeries: 5,
      benefitsImproving: 3,
      behindForecast: 1,
      actualsValidated: 2,
      evidenceGaps: 1,
      forecastOnlyCount: 1,
      readyToBriefCount: 2,
      validatingCount: 1,
      strongestImprovingProgram: {
        programId: 'program-material',
        programName: 'Material Readiness and Supply Constraints',
        improvementLabel: '11.4% improvement from baseline',
      },
      largestVariance: {
        seriesId: 'trend-aged-blockers',
        metricLabel: 'Aged completion blockers',
        programName: 'Production Completion Readiness',
        varianceLabel: '5 behind forecast',
      },
    },
    series: [
      {
        id: 'trend-material',
        programId: 'program-material',
        programName: 'Material Readiness and Supply Constraints',
        initiativeIds: ['initiative-material'],
        valueItemIds: ['value-shortage-warning'],
        valueCategoryIds: ['benefit-material'],
        valueCategoryNames: ['Material & Supplier Readiness'],
        valueSubTypeIds: ['sub-material-warning'],
        valueSubTypeNames: ['Shortage warning'],
        kpiId: 'kpi-shortage-warning',
        kpiNames: ['Shortage warning days'],
        measureId: 'measure-shortage-warning-days',
        metricLabel: 'Shortage advance warning',
        unitOfMeasure: 'days',
        valueDirection: 'increase',
        baselineValue: 8,
        forecastFinalValue: 13,
        actualFinalValue: 12.4,
        varianceLabel: '0.6 behind forecast',
        readiness: 'ready_to_brief',
        evidencePosture: 'validated_actuals',
        trustLabel: 'Ready to brief',
        trustReasons: ['ERP shortage review has current measured proof.'],
        evidenceSummary: {
          evidenceSignalCount: 2,
          validatedEvidenceCount: 2,
          sourceSystems: ['ERP'],
          lastEvidenceDate: '2026-05-01',
        },
        briefableActualPointCount: 2,
        forecastOnlyPointCount: 0,
        points: [
          {
            period: 'Q1',
            date: '2026-01-31',
            forecastValue: 10,
            actualValue: 9.5,
            valueItemIds: ['value-shortage-warning'],
            initiativeIds: ['initiative-material'],
            evidenceSignalIds: ['evidence-shortage-warning'],
            label: 'Shortage warning improved',
            readiness: 'ready_to_brief',
            forecastLabel: '10 forecast days',
            actualLabel: '9.5 observed days',
          },
          {
            period: 'Q2',
            date: '2026-04-30',
            forecastValue: 13,
            actualValue: 12.4,
            valueItemIds: ['value-shortage-warning'],
            initiativeIds: ['initiative-material'],
            evidenceSignalIds: ['evidence-shortage-warning'],
            label: 'Warning window held',
            readiness: 'ready_to_brief',
            forecastLabel: '13 forecast days',
            actualLabel: '12.4 observed days',
          },
        ],
      },
    ],
  };
}
