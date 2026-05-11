import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  BenefitTrendPoint,
  BenefitTrendReadiness,
  BenefitTrendSeries,
  BenefitTrendSummary,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { BenefitTrendsComponent } from './benefit-trends.component';

describe('BenefitTrendsComponent executive controls', () => {
  const apiMock = {
    benefitTrends: vi.fn(() => of(benefitTrendsFixture())),
  };

  beforeEach(async () => {
    apiMock.benefitTrends.mockClear();

    await TestBed.configureTestingModule({
      imports: [BenefitTrendsComponent],
      providers: [
        provideRouter([{ path: 'benefits/trends', component: BenefitTrendsComponent }]),
        { provide: ValueTrakApi, useValue: apiMock },
      ],
    }).compileComponents();
  });

  function createFixture() {
    const fixture = TestBed.createComponent(BenefitTrendsComponent);
    fixture.detectChanges();
    return fixture;
  }

  function buttonByText(fixture: ReturnType<typeof createFixture>, label: string) {
    const button = fixture.debugElement
      .queryAll(By.css('button'))
      .find((candidate) => candidate.nativeElement.textContent.includes(label));
    expect(button, `button containing "${label}"`).toBeTruthy();
    return button!;
  }

  it('keeps only search visible before backstage trend refinement controls', () => {
    const fixture = createFixture();

    const panel = fixture.debugElement.query(By.css('.trend-control-panel'))
      .nativeElement as HTMLElement;
    const directClassNames = Array.from(panel.children).map((child) =>
      Array.from(child.classList),
    );

    expect(panel.textContent).toContain('Search');
    expect(panel.textContent).toContain('Refine view');
    expect(directClassNames.some((classes) => classes.includes('trend-view-toggle'))).toBe(false);
    expect(directClassNames.some((classes) => classes.includes('trend-filter-row'))).toBe(false);
  });

  it('filters trend cards and command counts by refined status filter', () => {
    const fixture = createFixture();

    buttonByText(fixture, 'Watch').triggerEventHandler('click', {});
    fixture.detectChanges();

    const text = normalizedText(fixture);
    expect(fixture.debugElement.queryAll(By.css('.trend-card')).length).toBe(1);
    expect(text).toContain('Aged completion blockers');
    expect(text).not.toContain('Pre-build kit readiness');
    expect(text).toContain('1 metric movement in the selected view');
  });

  it('renders local metric navigation with Metric Trends active', () => {
    const fixture = createFixture();

    const nav = fixture.debugElement.query(By.css('.benefit-story-nav'))
      .nativeElement as HTMLElement;
    const active = nav.querySelector('a[aria-current="page"]');

    expect(nav.textContent).toContain('Metrics Summary');
    expect(nav.textContent).toContain('Metric Trends');
    expect(nav.textContent).toContain('Briefing Readiness');
    expect(active?.textContent?.trim()).toBe('Metric Trends');
  });

  it('labels source-owned metric movement and roadmap value associations clearly', () => {
    const fixture = createFixture();
    const text = normalizedText(fixture);
    const chart = fixture.debugElement.query(By.css('.trend-chart svg')).nativeElement as SVGElement;
    const titleId = chart.getAttribute('aria-labelledby')?.split(' ')[0] ?? '';
    const descriptionId = chart.getAttribute('aria-labelledby')?.split(' ')[1] ?? '';
    const title = fixture.nativeElement.querySelector(`#${titleId}`) as SVGTitleElement;
    const description = fixture.nativeElement.querySelector(`#${descriptionId}`) as SVGDescElement;

    expect(text).toContain('Source-owned operational metric');
    expect(text).toContain('Roadmap value associated with this signal');
    expect(text).toContain('Forecast influence, not confirmed causation');
    expect(text).toContain('Actual / observed path');
    expect(text).toContain('Forecast path');
    expect(text).toContain('Initiative: Line constraint aging control');
    expect(text).toContain('Production Completion Readiness / Line constraint aging control');
    expect(chart.getAttribute('role')).toBe('img');
    expect(chart.getAttribute('aria-labelledby')).toContain('trend-chart-title-');
    expect(title.textContent).toContain('Metric trend chart for');
    expect(description.textContent).toContain('Source-owned operational metric');
    expect(description.textContent).toContain('Forecast influence, not confirmed causation');
  });

  it('keeps chart marker links connected to Value Item, Program, and Initiative context', () => {
    const fixture = createFixture();
    const markerCard = fixture.debugElement.query(
      By.css('.value-marker-list a[href*="value-aged-blocker-heat-map"]'),
    ).nativeElement as HTMLAnchorElement;
    const valueItemsLink = fixture.debugElement.query(
      By.css('.series-link-row a[href*="/value-stories"][href*="program-manufacturing-flow"]'),
    ).nativeElement as HTMLAnchorElement;
    const href = markerCard.getAttribute('href') ?? '';
    const valueItemsHref = valueItemsLink.getAttribute('href') ?? '';
    const text = normalizedText({ nativeElement: markerCard });

    expect(text).toContain('Aging blocker heat map released');
    expect(text).toContain('Production Completion Readiness / Line constraint aging control');
    expect(text).toContain('Actual / observed association');
    expect(text).toContain('Roadmap value associated with this signal');
    expect(href).toContain('/programs/program-manufacturing-flow');
    expect(href).toContain('valueItemIds=value-aged-blocker-heat-map');
    expect(href).toContain('focusSource=metric-trends');
    expect(href).toContain('#trend-source');
    expect(valueItemsHref).toContain('/value-stories');
    expect(valueItemsHref).toContain('programIds=program-manufacturing-flow');
    expect(valueItemsHref).toContain('valueItemIds=value-aged-blocker-heat-map');
  });

  it('searches benefits, programs, variance, and proof point labels locally', () => {
    const fixture = createFixture();
    const input = fixture.debugElement.query(By.css('#benefit-trend-search'))
      .nativeElement as HTMLInputElement;

    input.value = 'kit shortage';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const text = normalizedText(fixture);
    expect(fixture.debugElement.queryAll(By.css('.trend-card')).length).toBe(1);
    expect(text).toContain('Pre-build kit readiness');
    expect(text).toContain('Kit shortage reason codes');
    expect(text).not.toContain('Aged completion blockers');

    input.value = 'ERP kit actual';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const erpText = normalizedText(fixture);
    expect(erpText).toContain('Pre-build kit readiness');
    expect(erpText).not.toContain('Forecast inventory buffer days');

    input.value = 'Finance validation';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const financeText = normalizedText(fixture);
    expect(financeText).toContain('Forecast inventory buffer days');
    expect(financeText).not.toContain('Pre-build kit readiness');

    input.value = 'Manufacturing Engineering evidence needed';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const engineeringText = normalizedText(fixture);
    expect(engineeringText).toContain('Engineering response evidence package');
    expect(engineeringText).not.toContain('Aged completion blockers');
  });

  it('sorts cards by the selected executive priority', () => {
    const fixture = createFixture();
    const select = fixture.debugElement.query(By.css('#benefit-trend-sort'))
      .nativeElement as HTMLSelectElement;

    select.value = 'highest_variance';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const firstMetric = fixture.debugElement.query(By.css('.trend-card h3')).nativeElement
      .textContent;
    expect(firstMetric.trim()).toBe('Aged completion blockers');
  });

  it('pulls attention trends into an executive review section', () => {
    const fixture = createFixture();

    buttonByText(fixture, 'Attention view').triggerEventHandler('click', {});
    fixture.detectChanges();

    const attention = fixture.debugElement.query(By.css('.executive-attention')).nativeElement
      .textContent;
    expect(attention).toContain('Metric movement needing leadership read');
    expect(attention).toContain('Aged completion blockers');
    expect(attention).toContain('Forecast inventory buffer days');
    expect(attention).toContain('Engineering response evidence package');
    expect(attention).not.toContain('Pre-build kit readiness');
  });

  it('uses service-readiness attention copy for forecast-only AOG metric stories', () => {
    const summary = benefitTrendsFixture();
    const serviceForecast: BenefitTrendSeries = {
      ...summary.series[2],
      id: 'trend-program-aog-service-readiness-response-time',
      programId: 'program-aog-service-readiness',
      programName: 'MRO and AOG Service Readiness',
      initiativeIds: ['initiative-aog-return-to-service-queue'],
      valueItemIds: [
        'value-aog-support-desk-response-forecast',
        'value-return-to-service-recovery-forecast',
      ],
      valueCategoryNames: ['Field Service and MRO Support'],
      valueSubTypeNames: ['Aircraft-on-Ground Response Support'],
      kpiId: 'kpi-aog-response-time',
      kpiNames: ['AOG engineering response time'],
      measureId: 'indicator-aog-return-to-service-response',
      metricLabel: 'AOG return-to-service response time',
      unitOfMeasure: 'median_hours',
      baselineValue: 14,
      forecastFinalValue: 9,
      evidenceSummary: {
        ...(summary.series[2].evidenceSummary ?? {}),
        sourceSystems: ['AOG Support Desk'],
        missingEvidenceReason:
          'Forecast AOG response movement is not yet backed by return-to-service proof.',
      },
      points: [
        trendPoint(
          '2025 Q2',
          '2025-06-20',
          11,
          undefined,
          'AOG support desk response forecast',
          'value-aog-support-desk-response-forecast',
          'forecast_only',
        ),
        trendPoint(
          '2025 Q4',
          '2025-11-07',
          9,
          undefined,
          'Return-to-service recovery forecast',
          'value-return-to-service-recovery-forecast',
          'forecast_only',
        ),
      ],
    };
    apiMock.benefitTrends.mockReturnValueOnce(
      of({
        ...summary,
        portfolioRollup: {
          ...summary.portfolioRollup,
          totalSeries: summary.portfolioRollup.totalSeries + 1,
          forecastOnlyCount: summary.portfolioRollup.forecastOnlyCount + 1,
          evidenceGaps: summary.portfolioRollup.evidenceGaps + 1,
        },
        series: [...summary.series, serviceForecast],
      }),
    );
    const fixture = createFixture();

    buttonByText(fixture, 'Attention view').triggerEventHandler('click', {});
    fixture.detectChanges();

    const attention = fixture.debugElement.query(By.css('.executive-attention')).nativeElement
      .textContent;
    expect(attention).toContain('AOG return-to-service response time');
    expect(attention).toContain(
      'Keep the AOG / service-readiness story as upcoming value until AOG Support Desk or return-to-service source proof is available.',
    );
  });

  it('uses material-readiness attention copy for forecast-only supplier metric stories', () => {
    const summary = benefitTrendsFixture();
    const supplierForecast: BenefitTrendSeries = {
      ...summary.series[2],
      id: 'trend-program-material-readiness-supplier-shortage-warning',
      programId: 'program-material-readiness',
      programName: 'Material Readiness and Supply Constraints',
      initiativeIds: ['initiative-supplier-commitment-recovery'],
      valueItemIds: [
        'value-supplier-portal-commitment-forecast',
        'value-asn-shortage-recovery-forecast',
      ],
      valueCategoryNames: ['Supply Chain Performance'],
      valueSubTypeNames: ['Supplier Visibility'],
      kpiId: 'kpi-supplier-slip-warning-days',
      kpiNames: ['Supplier slip warning days'],
      measureId: 'indicator-shortage-advance-warning-days',
      metricLabel: 'Supplier shortage recovery warning days',
      unitOfMeasure: 'count',
      baselineValue: 6,
      forecastFinalValue: 10,
      evidenceSummary: {
        ...(summary.series[2].evidenceSummary ?? {}),
        sourceSystems: ['Supplier Portal', 'ERP'],
        missingEvidenceReason:
          'Forecast supplier shortage movement is not yet backed by Supplier Portal proof.',
      },
      points: [
        trendPoint(
          '2025 Q2',
          '2025-06-20',
          8,
          undefined,
          'Supplier Portal commitment forecast',
          'value-supplier-portal-commitment-forecast',
          'forecast_only',
        ),
        trendPoint(
          '2025 Q4',
          '2025-11-07',
          10,
          undefined,
          'ASN shortage recovery forecast',
          'value-asn-shortage-recovery-forecast',
          'forecast_only',
        ),
      ],
    };
    apiMock.benefitTrends.mockReturnValueOnce(
      of({
        ...summary,
        portfolioRollup: {
          ...summary.portfolioRollup,
          totalSeries: summary.portfolioRollup.totalSeries + 1,
          forecastOnlyCount: summary.portfolioRollup.forecastOnlyCount + 1,
          evidenceGaps: summary.portfolioRollup.evidenceGaps + 1,
        },
        series: [...summary.series, supplierForecast],
      }),
    );
    const fixture = createFixture();

    buttonByText(fixture, 'Attention view').triggerEventHandler('click', {});
    fixture.detectChanges();

    const attention = fixture.debugElement.query(By.css('.executive-attention')).nativeElement
      .textContent;
    expect(attention).toContain('Supplier shortage recovery warning days');
    expect(attention).toContain(
      'Keep the supplier / material-readiness story as upcoming value until Supplier Portal, ERP, or inventory proof confirms the movement.',
    );
  });

  it('uses machine-readiness attention copy for forecast-only downtime metric stories', () => {
    const summary = benefitTrendsFixture();
    const machineForecast: BenefitTrendSeries = {
      ...summary.series[2],
      id: 'trend-program-factory-machine-readiness-downtime-risk',
      programId: 'program-factory-machine-readiness',
      programName: 'Factory Machine Readiness',
      initiativeIds: ['initiative-predictive-maintenance-alerting'],
      valueItemIds: [
        'value-machine-telemetry-forecast',
        'value-cmms-downtime-risk-forecast',
      ],
      valueCategoryNames: ['Manufacturing Operations Execution'],
      valueSubTypeNames: ['Tooling and Asset Readiness'],
      kpiId: 'kpi-unplanned-downtime',
      kpiNames: ['Unplanned downtime'],
      measureId: 'indicator-unplanned-downtime',
      metricLabel: 'Unplanned downtime risk',
      unitOfMeasure: 'downtime_minutes',
      baselineValue: 520,
      forecastFinalValue: 380,
      evidenceSummary: {
        ...(summary.series[2].evidenceSummary ?? {}),
        sourceSystems: ['Machine Telemetry', 'CMMS'],
        missingEvidenceReason:
          'Forecast downtime movement is not yet backed by machine telemetry proof.',
      },
      points: [
        trendPoint(
          '2025 Q2',
          '2025-06-20',
          440,
          undefined,
          'Machine telemetry forecast',
          'value-machine-telemetry-forecast',
          'forecast_only',
        ),
        trendPoint(
          '2025 Q4',
          '2025-11-07',
          380,
          undefined,
          'CMMS downtime risk forecast',
          'value-cmms-downtime-risk-forecast',
          'forecast_only',
        ),
      ],
    };
    apiMock.benefitTrends.mockReturnValueOnce(
      of({
        ...summary,
        portfolioRollup: {
          ...summary.portfolioRollup,
          totalSeries: summary.portfolioRollup.totalSeries + 1,
          forecastOnlyCount: summary.portfolioRollup.forecastOnlyCount + 1,
          evidenceGaps: summary.portfolioRollup.evidenceGaps + 1,
        },
        series: [...summary.series, machineForecast],
      }),
    );
    const fixture = createFixture();

    buttonByText(fixture, 'Attention view').triggerEventHandler('click', {});
    fixture.detectChanges();

    const attention = fixture.debugElement.query(By.css('.executive-attention')).nativeElement
      .textContent;
    expect(attention).toContain('Unplanned downtime risk');
    expect(attention).toContain(
      'Keep the factory machine-readiness story as upcoming value until Machine Telemetry, CMMS, or maintenance work-order proof confirms the movement.',
    );
  });

  it('keeps briefing support, source systems, and last evidence dates backstage', () => {
    const fixture = createFixture();

    const trustSummaries = fixture.debugElement.queryAll(By.css('.trust-summary'));
    const backstage = fixture.debugElement.queryAll(By.css('.trend-backstage-details'));
    const text = normalizedText(fixture);

    expect(trustSummaries.length).toBe(4);
    expect(backstage.length).toBe(4);
    expect(text).toContain('Source proof and validation support');
    expect(text).toContain('Briefing support');
    expect(text).toContain('Actual movement is backed by kit readiness dashboard export');
    expect(text).toContain('ERP');
    expect(text).toContain('Last source proof: 2025-09-12');
    expect(text).toContain('Forecast movement is not yet backed by achieved proof.');
  });

  it('shows category and operational-measure coverage from the visible trend set', () => {
    const fixture = createFixture();
    const text = normalizedText(fixture);

    expect(text).toContain('Value categories represented');
    expect(text).toContain('Production Completion and Delivery Readiness');
    expect(text).toContain('Supply Chain Performance');
    expect(text).toContain('Operational measures represented');
    expect(text).toContain('Aged completion blockers (Work-in-progress aging)');
    expect(text).toContain('actual markers / 0 forecast markers');
  });

  it('renders operating-review causes, decisions, next proof steps, and proof-trail drillbacks', () => {
    const fixture = createFixture();
    const text = normalizedText(fixture);
    const proofTrail = fixture.debugElement.query(
      By.css('.trend-card.behind_forecast footer a:first-child'),
    ).nativeElement as HTMLAnchorElement;
    const briefingReadiness = fixture.debugElement.query(
      By.css('.trend-card.behind_forecast footer a[href*="/outcome-mapping"]'),
    ).nativeElement as HTMLAnchorElement;
    const href = proofTrail.getAttribute('href') ?? '';
    const readinessHref = briefingReadiness.getAttribute('href') ?? '';

    expect(text).toContain('Behind / ahead reason');
    expect(text).toContain('current proof still points to operational blockers');
    expect(text).toContain('Needs decision on the blocker or recovery story');
    expect(text).toContain('Review blocker recovery source proof before the next operating review');
    expect(href).toContain('/programs/program-manufacturing-flow');
    expect(href).toContain('valueItemIds=value-aged-blocker-heat-map');
    expect(href).toContain('evidenceSignalIds=evidence-value-aged-blocker-heat-map');
    expect(href).toContain('#trend-source');
    expect(readinessHref).toContain('/outcome-mapping');
    expect(readinessHref).toContain('programIds=program-manufacturing-flow');
    expect(readinessHref).toContain('valueItemIds=value-aged-blocker-heat-map');
    expect(readinessHref).toContain('kpiId=kpi-work-in-progress-aging');
    expect(readinessHref).toContain('focusSource=metric-trends');
  });

  it('shows business-facing empty copy for no-result searches', () => {
    const fixture = createFixture();
    const input = fixture.debugElement.query(By.css('#benefit-trend-search'))
      .nativeElement as HTMLInputElement;

    expect(input.getAttribute('placeholder')).toBe(
      'Search KPI / Metric, Program, Value Item, or source proof.',
    );

    input.value = 'no such proof point';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const text = normalizedText(fixture);
    expect(text).toContain('No metric movement stories match this search');
    expect(text).toContain('Try a KPI / Metric name, Program, Initiative, Value Item');
    expect(text).toContain('Supplier Portal, MRB System, AOG Support Desk, or Finance Validation');
  });
});

function normalizedText(fixture: { nativeElement: HTMLElement }) {
  return String(fixture.nativeElement.textContent).replace(/\s+/g, ' ').trim();
}

function benefitTrendsFixture(): BenefitTrendSummary {
  return {
    generatedAt: '2026-05-01T00:00:00.000Z',
    portfolioRollup: {
      totalSeries: 4,
      benefitsImproving: 2,
      behindForecast: 1,
      actualsValidated: 2,
      evidenceGaps: 2,
      forecastOnlyCount: 1,
      readyToBriefCount: 1,
      validatingCount: 0,
      strongestImprovingProgram: {
        programId: 'program-manufacturing-flow',
        programName: 'Production Completion Readiness',
        improvementLabel: '15.5% improvement from baseline',
      },
      largestVariance: {
        seriesId: 'trend-program-manufacturing-flow-aged-completion-blockers',
        metricLabel: 'Aged completion blockers',
        programName: 'Production Completion Readiness',
        varianceLabel: '5 behind forecast',
      },
    },
    series: [
      {
        id: 'trend-program-manufacturing-flow-aged-completion-blockers',
        programId: 'program-manufacturing-flow',
        programName: 'Production Completion Readiness',
        initiativeIds: ['initiative-line-constraint-aging-control'],
        valueItemIds: [
          'value-aged-blocker-heat-map',
          'value-daily-constraint-aging-review',
          'value-blocker-escalation-alerts',
        ],
        valueCategoryIds: ['cat-completion'],
        valueCategoryNames: ['Production Completion and Delivery Readiness'],
        valueSubTypeIds: ['sub-completion-readiness'],
        valueSubTypeNames: ['Build Completion Readiness'],
        kpiId: 'kpi-work-in-progress-aging',
        kpiNames: ['Work-in-progress aging'],
        measureId: 'indicator-aged-completion-blockers',
        metricLabel: 'Aged completion blockers',
        unitOfMeasure: 'count',
        valueDirection: 'decrease',
        baselineValue: 200,
        forecastFinalValue: 164,
        actualFinalValue: 169,
        varianceLabel: '5 behind forecast',
        readiness: 'behind_forecast',
        evidencePosture: 'validated_actuals',
        trustLabel: 'Behind forecast',
        trustReasons: [
          'Actual movement is backed by MES completion aging snapshot, blocked WIP aging report, and supervisor recovery board extract evidence, but the actual line trails forecast.',
        ],
        evidenceSummary: {
          evidenceSignalCount: 3,
          validatedEvidenceCount: 3,
          sourceSystems: ['MES'],
          lastEvidenceDate: '2025-05-30',
        },
        briefableActualPointCount: 3,
        forecastOnlyPointCount: 0,
        operatingReview: {
          currentMovement: 'Actual path: 200 baseline to 169',
          forecastActualPosture:
            'Actual line is 5 behind forecast; explain the recovery path before briefing.',
          varianceExplanation:
            'Behind forecast because current proof still points to operational blockers in the supporting proof points.',
          varianceReason: 'operational_blocker',
          decisionImplication:
            'Needs decision on the blocker or recovery story before briefing.',
          nextProofStep: 'Review blocker recovery evidence before the next operating review.',
          supportingProofPoints: [
            {
              valueItemId: 'value-aged-blocker-heat-map',
              valueItemTitle: 'Aging blocker heat map released',
              initiativeId: 'initiative-line-constraint-aging-control',
              initiativeName: 'Line constraint aging control',
              evidenceSignalIds: ['evidence-value-aged-blocker-heat-map'],
              evidenceSourceLabels: ['MES completion aging snapshot'],
              readiness: 'behind_forecast',
            },
          ],
        },
        points: [
          trendPoint(
            '2024 Q2',
            '2024-06-28',
            188,
            190,
            'Aging blocker heat map released',
            'value-aged-blocker-heat-map',
            'behind_forecast',
          ),
          trendPoint(
            '2024 Q4',
            '2024-12-13',
            176,
            178,
            'Daily constraint aging review adopted',
            'value-daily-constraint-aging-review',
            'behind_forecast',
          ),
          trendPoint(
            '2025 Q2',
            '2025-05-30',
            164,
            169,
            'Blocker escalation alerts rolled out',
            'value-blocker-escalation-alerts',
            'ready_to_brief',
          ),
        ],
      },
      {
        id: 'trend-program-material-readiness-pre-build-kit-readiness',
        programId: 'program-material-readiness',
        programName: 'Material Readiness and Supply Constraints',
        initiativeIds: ['initiative-kitting-exception-closure-cell'],
        valueItemIds: [
          'value-kit-shortage-reason-codes',
          'value-part-substitution-review',
          'value-pre-build-kit-readiness-check',
        ],
        valueCategoryIds: ['cat-supply-chain'],
        valueCategoryNames: ['Supply Chain Performance'],
        valueSubTypeIds: ['sub-supplier-visibility'],
        valueSubTypeNames: ['Supplier Visibility'],
        kpiId: 'kpi-material-readiness-rate',
        kpiNames: ['Material readiness at start of work'],
        measureId: 'indicator-pre-build-kit-readiness',
        metricLabel: 'Pre-build kit readiness',
        unitOfMeasure: 'percent',
        valueDirection: 'increase',
        baselineValue: 72,
        forecastFinalValue: 82,
        actualFinalValue: 83.4,
        varianceLabel: '1.4% better than forecast',
        readiness: 'ready_to_brief',
        evidencePosture: 'validated_actuals',
        trustLabel: 'Ready to brief',
        trustReasons: [
          'Actual movement is backed by kit readiness dashboard export and part shortage exception report evidence.',
        ],
        evidenceSummary: {
          evidenceSignalCount: 3,
          validatedEvidenceCount: 3,
          sourceSystems: ['ERP'],
          lastEvidenceDate: '2025-09-12',
        },
        briefableActualPointCount: 3,
        forecastOnlyPointCount: 0,
        points: [
          trendPoint(
            '2024 Q3',
            '2024-08-23',
            76,
            77.2,
            'Kit shortage reason codes',
            'value-kit-shortage-reason-codes',
            'validating',
          ),
          trendPoint(
            '2025 Q1',
            '2025-02-14',
            79.5,
            80.4,
            'Part-substitution review workflow',
            'value-part-substitution-review',
            'validating',
          ),
          trendPoint(
            '2025 Q3',
            '2025-09-12',
            82,
            83.4,
            'Pre-build kit readiness check',
            'value-pre-build-kit-readiness-check',
            'ready_to_brief',
          ),
        ],
      },
      {
        id: 'trend-program-mrb-bfe-working-capital-forecast-buffer-days',
        programId: 'program-mrb-bfe-working-capital',
        programName: 'MRB, BFE, and Working Capital Readiness',
        initiativeIds: ['initiative-forecast-benefit-validation-gap'],
        valueItemIds: [
          'value-forecast-buffer-hypothesis',
          'value-forecast-buffer-validation-needed',
        ],
        valueCategoryIds: ['cat-inventory'],
        valueCategoryNames: ['Inventory and Spare Parts Optimization'],
        valueSubTypeIds: ['sub-spare-parts-availability'],
        valueSubTypeNames: ['Spare Parts Availability'],
        kpiId: 'kpi-inventory-aging',
        kpiNames: ['Inventory buffer days'],
        measureId: 'indicator-inventory-buffer-days',
        metricLabel: 'Forecast inventory buffer days',
        unitOfMeasure: 'inventory_buffer_days',
        valueDirection: 'decrease',
        baselineValue: 18,
        forecastFinalValue: 15.2,
        varianceLabel: 'Forecast only',
        readiness: 'forecast_only',
        evidencePosture: 'forecast_only',
        trustLabel: 'Forecast only',
        trustReasons: ['Forecast movement is not yet backed by achieved proof.'],
        evidenceSummary: {
          evidenceSignalCount: 2,
          validatedEvidenceCount: 0,
          sourceSystems: ['Finance'],
          missingEvidenceReason: 'Forecast movement is not yet backed by achieved proof.',
          lastEvidenceDate: '2025-11-07',
        },
        briefableActualPointCount: 0,
        forecastOnlyPointCount: 2,
        points: [
          trendPoint(
            '2025 Q2',
            '2025-06-20',
            16.4,
            undefined,
            'Inventory buffer forecast hypothesis',
            'value-forecast-buffer-hypothesis',
            'forecast_only',
          ),
          trendPoint(
            '2025 Q4',
            '2025-11-07',
            15.2,
            undefined,
            'Finance validation needed',
            'value-forecast-buffer-validation-needed',
            'forecast_only',
          ),
        ],
      },
      {
        id: 'trend-program-engineering-response-evidence-package',
        programId: 'program-engineering-response',
        programName: 'Manufacturing Engineering Response',
        initiativeIds: ['initiative-engineering-evidence-refresh'],
        valueItemIds: ['value-engineering-intake-rules', 'value-engineering-sla-evidence-refresh'],
        valueCategoryIds: ['cat-engineering'],
        valueCategoryNames: ['Manufacturing Engineering Effectiveness'],
        valueSubTypeIds: ['sub-engineering-response'],
        valueSubTypeNames: ['Engineering Response to Production Issues'],
        kpiId: 'kpi-engineering-response-time',
        kpiNames: ['Engineering response time'],
        measureId: 'indicator-engineering-response-aging',
        metricLabel: 'Engineering response evidence package',
        unitOfMeasure: 'median_hours',
        valueDirection: 'decrease',
        baselineValue: 42,
        forecastFinalValue: 34,
        varianceLabel: 'Evidence needed',
        readiness: 'evidence_needed',
        evidencePosture: 'evidence_gap',
        trustLabel: 'Evidence needed',
        trustReasons: [
          'Actual movement was entered, but the available proof is too weak to brief as an actual.',
        ],
        evidenceSummary: {
          evidenceSignalCount: 2,
          validatedEvidenceCount: 0,
          sourceSystems: ['Manual Review'],
          missingEvidenceReason:
            'Actual movement was entered, but the available proof is too weak to brief as an actual.',
          lastEvidenceDate: '2025-09-26',
        },
        briefableActualPointCount: 0,
        forecastOnlyPointCount: 2,
        points: [
          trendPoint(
            '2025 Q1',
            '2025-03-21',
            38,
            undefined,
            'Production issue intake rules',
            'value-engineering-intake-rules',
            'evidence_needed',
          ),
          trendPoint(
            '2025 Q3',
            '2025-09-26',
            34,
            undefined,
            'SLA evidence refresh needed',
            'value-engineering-sla-evidence-refresh',
            'evidence_needed',
          ),
        ],
      },
    ],
  };
}

function trendPoint(
  period: string,
  date: string,
  forecastValue: number,
  actualValue: number | undefined,
  label: string,
  valueItemId: string,
  readiness: BenefitTrendReadiness,
): BenefitTrendPoint {
  return {
    period,
    date,
    forecastValue,
    actualValue,
    valueItemIds: [valueItemId],
    valueItemTitles: [label],
    initiativeIds: ['initiative-seed'],
    evidenceSignalIds: [`evidence-${valueItemId}`],
    evidenceSourceLabels: ['Seeded evidence source'],
    label,
    readiness,
    forecastLabel: `${forecastValue} forecast`,
    actualLabel: actualValue === undefined ? undefined : `${actualValue} actual`,
  };
}
