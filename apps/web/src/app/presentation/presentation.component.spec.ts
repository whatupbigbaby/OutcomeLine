import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DashboardSummary, TimelineMarker, TimelineResponse } from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import {
  businessArea,
  parentInitiative,
  program,
  shortageWarningKpi,
  valueCategory,
} from '../testing/value-trak-test-fixtures';
import { PresentationComponent } from './presentation.component';

describe('PresentationComponent timeline configuration', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('keeps the presentation timeline route artifact-only by default', async () => {
    const { fixture } = await renderPresentation();
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeNull();
    expect(root.querySelector('.presentation-export-button')).toBeNull();
    expect(root.querySelector('.presentation-capture-button')).toBeNull();
    expect(root.querySelector('select[aria-label="Portfolio preset"]')).toBeNull();
    expect(root.querySelector('.presentation-timing-selector')).toBeNull();
    expect(
      root.querySelector('.presentation-page')?.classList.contains('presentation-configured-route'),
    ).toBe(false);
    expect(root.querySelector('.executive-slide select')).toBeNull();
    expect(root.querySelector('.executive-slide.ppt-safe-slide')).toBeTruthy();
    expect(slide.textContent).toContain('Executive Roadmap Briefing');
    expect(slide.textContent).toContain('Scope');
    expect(slide.textContent).toContain('Recent / delivered value');
    expect(slide.textContent).toContain('Material Readiness and Supply Constraints');
    expect(slide.textContent).toContain('Earlier supplier shortage warning');
    expect(slide.querySelector('.presentation-row-metric')?.textContent).toContain(
      `KPI / Metric: ${shortageWarningKpi.kpiName}`,
    );
    expect(slide.textContent).toContain('Value score');
    expect(slide.textContent).not.toContain('Contribution claim');
    expect(slide.textContent).not.toContain('Evidence signal');
    expect(slide.textContent).not.toContain('Repair queue');
    expect(slide.textContent).not.toContain('Mapping rule');
    expect(slide.textContent).not.toContain('Coverage matrix');
    expect(slide.textContent).not.toContain('Unsupported story');
    expect(slide.textContent).not.toContain('Forecast needs review');
  });

  it('renders opt-in working configuration outside the slide and regenerates from the draft', async () => {
    const { api, fixture } = await renderPresentation({}, createApiMock(), { configure: 'true' });
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeTruthy();
    expect(
      root.querySelector('.presentation-page')?.classList.contains('presentation-configured-route'),
    ).toBe(true);
    expect(root.querySelector('.executive-slide select')).toBeNull();
    expect(root.querySelector('.presentation-export-button')).toBeTruthy();
    expect(root.querySelector('.presentation-capture-button')).toBeTruthy();
    expect(root.querySelector('.executive-slide .presentation-export-button')).toBeNull();
    expect(root.querySelector('.executive-slide .presentation-capture-button')).toBeNull();
    expect(root.textContent).toContain('Timeline slide builder');
    expect(root.querySelector('.presentation-preview-guidance')?.textContent).toContain('programs');
    const portfolioOptions = Array.from(
      root.querySelectorAll('select[aria-label="Portfolio preset"] option'),
    ).map((option) => option.textContent?.trim());
    expect(portfolioOptions).toEqual([
      'Customer Support',
      'Manufacturing',
      'Supply Chain',
      'Engineering',
      'All Programs concise',
    ]);
    expect((root.querySelector('select[aria-label="Horizon"]') as HTMLSelectElement).value).toBe(
      'annual',
    );
    expect(
      (root.querySelector('select[aria-label="Slide density"]') as HTMLSelectElement).value,
    ).toBe('standard');
    expect(root.querySelector('.presentation-timing-selector')?.textContent).toContain(
      'Recent delivered',
    );
    expect(root.querySelector('.presentation-timing-selector')?.textContent).toContain(
      'Near-term upcoming',
    );
    expect(root.querySelector('.presentation-timing-selector')?.closest('details')).toBeNull();
    expect(root.querySelector('.presentation-more-filters')?.textContent).toContain(
      'Additional emphasis',
    );
    expect(root.querySelector('.presentation-more-filters')?.textContent).toContain('Max rows');
    expect(root.querySelector('.presentation-more-filters')?.textContent).toContain(
      'Cards per row',
    );
    expect(
      root
        .querySelector('.presentation-more-filters .presentation-status-selector')
        ?.closest('details')
        ?.classList.contains('presentation-more-filters'),
    ).toBe(true);
    expect(root.textContent).toContain('All Programs');
    expect(root.querySelector('.timeline-slide-header-main')?.textContent).toContain(
      'Executive Roadmap Briefing',
    );
    expect(root.querySelector('.slide-subtitle')?.textContent).toContain('Recently delivered:');
    expect(root.querySelector('.slide-scope-summary')?.textContent).toContain('Scope');
    expect(root.querySelector('.slide-scope-summary')?.textContent).toContain('All Programs');
    expect(root.querySelector('.slide-scope-summary')?.textContent).toContain(
      'Portfolio roadmap value briefing',
    );
    expect(root.querySelector('.axis-label')?.textContent).toContain('Program lane');
    expect(root.querySelector('.presentation-program-lane-kicker')).toBeNull();
    expect(root.querySelector('.presentation-program-summary')).toBeNull();
    expect(root.querySelector('.presentation-row-metrics')).toBeNull();
    expect(root.querySelector('.executive-callout-strip .callout-count')).toBeTruthy();
    expect(root.querySelector('.presentation-legend')?.textContent).toContain(
      'Value score 1.0-10.0',
    );
    expect(root.querySelector('.presentation-legend')?.textContent).toContain(
      'Recent / delivered value',
    );
    expect(root.querySelectorAll('.presentation-legend span').length).toBeLessThanOrEqual(5);
    expect(root.querySelector('.timeline-slide-footer')?.textContent).toContain(
      'Value statements reflect current brief-ready support and forecast posture.',
    );
    expect(root.querySelector('.timeline-slide-footer')?.textContent).toContain('Generated');
    expect(root.querySelector('.timeline-slide-footer')?.textContent).toContain(
      'may hide lower-priority work',
    );
    expect(root.querySelector('.footer-selection-note')?.textContent).toContain('Selected');

    const portfolio = root.querySelector(
      'select[aria-label="Portfolio preset"]',
    ) as HTMLSelectElement;
    portfolio.value = 'supply-chain';
    portfolio.dispatchEvent(new Event('change'));

    const horizon = root.querySelector('select[aria-label="Horizon"]') as HTMLSelectElement;
    horizon.value = 'strategic';
    horizon.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(root.querySelector('.presentation-config-heading')?.textContent).toContain(
      'Draft changes pending',
    );
    expect(root.querySelector('.slide-briefing-meta')?.textContent).toContain('All Programs');

    const button = root.querySelector('.presentation-regenerate-button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();

    expect(api.timeline).toHaveBeenCalledTimes(2);
    expect(api.timeline.mock.calls[1][0]).toMatchObject({
      preset: 'presentation',
      view: 'two_year',
    });
    expect(root.querySelector('.slide-briefing-meta')?.textContent).toContain('Supply Chain');
    expect(root.querySelector('.presentation-program-summary')).toBeNull();
    expect(root.querySelector('.presentation-row-metrics')).toBeNull();
    expect(root.querySelector('.presentation-config-heading')?.textContent).toContain(
      'Slide is current',
    );
  });

  it('keeps capture timeline free of configuration controls', async () => {
    const { fixture } = await renderPresentation({ capture: true });
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeNull();
    expect(root.querySelector('.presentation-export-button')).toBeNull();
    expect(root.querySelector('.presentation-capture-button')).toBeNull();
    expect(root.querySelector('.executive-slide select')).toBeNull();
    expect(root.querySelector('.executive-slide')).toBeTruthy();
    expect(slide.textContent).toContain('Executive Roadmap Briefing');
    expect(slide.textContent).not.toMatch(
      /Contribution claim|Evidence signal|Repair queue|Mapping rule|Coverage matrix|Unsupported story|Forecast needs review/,
    );
  });

  it('adds a slide footer caveat when finance-review value cards are visible', async () => {
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: financeReviewTimelineResponse() }),
      { portfolioPreset: 'supply-chain' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(slide.textContent).toContain('Finance review');
    expect(slide.querySelector('.footer-finance-note')?.textContent).toContain(
      'forecast savings or capital release need Finance validation',
    );
    expect(slide.querySelector('.footer-finance-note')?.textContent).not.toContain(
      'Contribution claim',
    );
  });

  it('adds a slide footer cue when visible value moments need KPI / Metric links', async () => {
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: missingKpiMetricTimelineResponse() }),
      { portfolioPreset: 'supply-chain' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(slide.textContent).toContain('Supplier recovery proof needs metric link');
    expect(slide.querySelector('.footer-metric-gap-note')?.textContent).toContain(
      'KPI / Metric link needed: 1 visible value moment needs a source-owned measure before briefing.',
    );
    expect(slide.querySelector('.footer-metric-gap-note')?.textContent).not.toContain(
      'Contribution claim',
    );
  });

  it('adds a slide footer source-proof cue for supplier forecast cards needing confirmation', async () => {
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: sourceProofTimelineResponse() }),
      { portfolioPreset: 'supply-chain' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(slide.textContent).toContain('Supplier recovery needs source proof');
    expect(slide.querySelector('.presentation-value-status')?.textContent).toContain(
      'Source proof',
    );
    expect(slide.querySelector('.footer-source-proof-note')?.textContent).toContain(
      'Supplier Portal / ASN / ERP confirmation before briefing',
    );
    expect(slide.querySelector('.footer-source-proof-note')?.textContent).not.toContain(
      'Contribution claim',
    );
  });

  it('adds a slide footer source-proof cue for machine forecast cards needing confirmation', async () => {
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: machineSourceProofTimelineResponse() }),
      { portfolioPreset: 'manufacturing' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(slide.textContent).toContain('Machine capacity needs source proof');
    expect(slide.querySelector('.presentation-value-status')?.textContent).toContain(
      'Source proof',
    );
    expect(slide.querySelector('.footer-source-proof-note')?.textContent).toContain(
      'Machine Telemetry / CMMS / Maintenance Work Order confirmation before briefing',
    );
    expect(slide.querySelector('.footer-source-proof-note')?.textContent).not.toContain(
      'Contribution claim',
    );
  });

  it('renders a manufacturing-readiness empty state for manufacturing slides with no value moments', async () => {
    const emptyManufacturingTimeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: emptyManufacturingTimeline }),
      { portfolioPreset: 'manufacturing' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeNull();
    expect(root.querySelector('.presentation-empty-state')).toBeTruthy();
    expect(slide.textContent).toContain('No manufacturing-readiness value moments in scope');
    expect(slide.textContent).toContain(
      'production completion, inspection, quality closure, machine-readiness, or release-blocker proof points',
    );
    expect(slide.textContent).toContain('Program > Initiative > Value Item');
    expect(slide.textContent).toContain('KPI / Metric');
  });

  it('renders a material-readiness empty state for supply-chain slides with no value moments', async () => {
    const emptySupplyTimeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: emptySupplyTimeline }),
      { portfolioPreset: 'supply-chain' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeNull();
    expect(root.querySelector('.presentation-empty-state')).toBeTruthy();
    expect(slide.textContent).toContain('No material-readiness value moments in scope');
    expect(slide.textContent).toContain(
      'supplier-risk, shortage, inventory, or spares proof points',
    );
    expect(slide.textContent).toContain('Program > Initiative > Value Item');
    expect(slide.textContent).toContain('KPI / Metric');
  });

  it('renders an engineering-readiness empty state for engineering slides with no value moments', async () => {
    const emptyInitiative = {
      ...parentInitiative,
      valueMarkers: [],
      valueItemCount: 0,
      averageImpactScore: 0,
    };
    const emptyEngineeringTimeline = {
      ...timelineResponse([emptyInitiative]),
      programs: [
        {
          ...program,
          id: 'program-empty-engineering',
          name: 'Manufacturing Engineering Response',
          objective:
            'Manufacturing engineering response, routing quality, work instructions, and PLM-to-MES readiness.',
          strategicTheme: 'Manufacturing engineering response and routing quality',
          initiatives: [emptyInitiative],
          valueItemCount: 0,
          averageImpactScore: 0,
        },
      ],
    };
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: emptyEngineeringTimeline }),
      { portfolioPreset: 'engineering' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeNull();
    expect(root.querySelector('.presentation-empty-state')).toBeTruthy();
    expect(slide.textContent).toContain('No engineering-readiness value moments in scope');
    expect(slide.textContent).toContain(
      'engineering response, routing, work-instruction, PLM-to-MES, or disposition proof points',
    );
    expect(slide.textContent).toContain('Program > Initiative > Value Item');
    expect(slide.textContent).toContain('KPI / Metric');
  });

  it('renders a service-readiness empty state for customer-support slides with no value moments', async () => {
    const emptyInitiative = {
      ...parentInitiative,
      valueMarkers: [],
      valueItemCount: 0,
      averageImpactScore: 0,
    };
    const emptySupportTimeline = {
      ...timelineResponse([emptyInitiative]),
      programs: [
        {
          ...program,
          id: 'program-empty-customer-support',
          name: 'MRO and AOG Service Readiness',
          objective:
            'Product support, MRO, AOG response, field service, spares recovery, and return-to-service coordination.',
          strategicTheme: 'Product support and AOG response',
          initiatives: [emptyInitiative],
          valueItemCount: 0,
          averageImpactScore: 0,
        },
      ],
    };
    const { fixture } = await renderPresentation(
      {},
      createApiMock({ timeline: emptySupportTimeline }),
      { portfolioPreset: 'customer-support' },
    );
    const root = fixture.nativeElement as HTMLElement;
    const slide = root.querySelector('.executive-slide') as HTMLElement;

    expect(root.querySelector('.presentation-config-panel')).toBeNull();
    expect(root.querySelector('.presentation-empty-state')).toBeTruthy();
    expect(slide.textContent).toContain('No service-readiness value moments in scope');
    expect(slide.textContent).toContain(
      'AOG, MRO, field-response, spares recovery, or return-to-service proof points',
    );
    expect(slide.textContent).toContain('Program > Initiative > Value Item');
    expect(slide.textContent).toContain('KPI / Metric');
  });

  it('keeps the export canvas unmounted while the initial briefing view is prepared', async () => {
    const pendingTimeline = new Subject<TimelineResponse>();
    const { fixture } = await renderPresentation({}, createApiMock({ pendingTimeline }));
    const root = fixture.nativeElement as HTMLElement;

    const preparingShell = root.querySelector('.presentation-preparing-shell');
    expect(preparingShell).toBeTruthy();
    expect(preparingShell?.getAttribute('data-export-hidden')).toBe('true');
    expect(root.querySelector('.executive-slide')).toBeNull();
    expect(root.textContent).toContain('Preparing briefing view');

    pendingTimeline.next(timelineResponse());
    pendingTimeline.complete();
    fixture.detectChanges();

    expect(root.querySelector('.presentation-preparing-shell')).toBeNull();
    expect(root.querySelector('.executive-slide.ppt-safe-slide')).toBeTruthy();
  });

  it('regenerates through the preparing state before swapping in the completed slide', async () => {
    const secondTimeline = new Subject<TimelineResponse>();
    const api = createApiMock({ secondTimeline });
    const { fixture } = await renderPresentation({}, api, { configure: 'true' });
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.executive-slide')).toBeTruthy();

    const button = root.querySelector('.presentation-regenerate-button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();

    expect(api.timeline).toHaveBeenCalledTimes(2);
    expect(root.querySelector('.presentation-preparing-shell')).toBeTruthy();
    expect(root.querySelector('.executive-slide')).toBeNull();
    expect(root.textContent).toContain('Regenerating slide from selected filters');

    secondTimeline.next(timelineResponse());
    secondTimeline.complete();
    fixture.detectChanges();

    expect(root.querySelector('.presentation-preparing-shell')).toBeNull();
    expect(root.querySelector('.executive-slide.ppt-safe-slide')).toBeTruthy();
  });
});

async function renderPresentation(
  data: Record<string, unknown> = {},
  api = createApiMock(),
  queryParams: Record<string, string> = {},
) {
  await TestBed.configureTestingModule({
    imports: [PresentationComponent],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            data,
            queryParamMap: convertToParamMap(queryParams),
          },
        },
      },
      { provide: ValueTrakApi, useValue: api },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(PresentationComponent);
  fixture.detectChanges();
  return { api, fixture };
}

function createApiMock(
  options: {
    timeline?: TimelineResponse;
    pendingTimeline?: Subject<TimelineResponse>;
    secondTimeline?: Subject<TimelineResponse>;
  } = {},
) {
  const timeline = options.timeline ?? timelineResponse();
  let timelineCallCount = 0;
  return {
    dashboard: vi.fn((_params?: Record<string, string | undefined>) =>
      of({ storyWindow: timeline.storyWindow } as DashboardSummary),
    ),
    timeline: vi.fn((_params?: Record<string, string | undefined>) => {
      timelineCallCount += 1;
      if (timelineCallCount === 1 && options.pendingTimeline) {
        return options.pendingTimeline.asObservable();
      }
      if (timelineCallCount === 2 && options.secondTimeline) {
        return options.secondTimeline.asObservable();
      }
      return of(timeline);
    }),
    businessAreas: vi.fn(() => of([businessArea])),
    programs: vi.fn(() => of([{ ...program, valueItemCount: 1, averageImpactScore: 8.2 }])),
    categories: vi.fn(() => of([valueCategory])),
  };
}

function timelineResponse(
  initiatives: TimelineResponse['programs'][number]['initiatives'] = [parentInitiative],
): TimelineResponse {
  return {
    timeWindow: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      view: 'year',
    },
    storyWindow: {
      today: '2026-05-03',
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: '2026-02-02',
      recentEndDate: '2026-05-03',
      upcomingStartDate: '2026-05-04',
      upcomingEndDate: '2026-10-30',
    },
    programs: [
      {
        ...program,
        initiatives,
        valueItemCount: initiatives.reduce((count, initiative) => count + initiative.valueItemCount, 0),
        averageImpactScore: initiatives.length
          ? initiatives.reduce((sum, initiative) => sum + initiative.averageImpactScore, 0) /
            initiatives.length
          : 0,
      },
    ],
  };
}

function financeReviewTimelineResponse(): TimelineResponse {
  const baseMarker = parentInitiative.valueMarkers[0];
  const baseClaim = baseMarker.contributionClaims?.[0];
  const financeReviewMarker: TimelineMarker = {
    ...baseMarker,
    id: 'finance-review-working-capital',
    title: 'Working capital release forecast needs finance validation',
    outcomeStatement:
      'Finance and inventory teams review inventory exposure before treating working-capital release as realized.',
    technicalInputSummary:
      'Inventory exposure forecast with working capital and Finance validation pending.',
    startDate: '2026-06-15',
    timing: 'upcoming',
    valueCategoryName: 'Inventory and Spare Parts Optimization',
    contributionClaims: baseClaim
      ? [
          {
            ...baseClaim,
            id: 'claim-finance-review-working-capital',
            valueItemId: 'finance-review-working-capital',
            realizationStatus: 'forecasted',
            confidence: 'medium',
            claimSummary:
              'Forecast capital release from inventory exposure; Finance validation pending.',
            valueHypothesis:
              'Inventory buffers may release working capital after Finance validates actual release.',
            evidenceSignals: (baseClaim.evidenceSignals ?? []).map((signal) => ({
              ...signal,
              id: 'evidence-finance-review-working-capital',
              signalName: 'Finance validation path',
              signalSummary: 'Finance review pending for forecast capital release.',
              sourceLabel: 'Finance Validation',
              sourceSystem: 'Finance Validation',
              displayValue: '$420K forecast capital release',
            })),
          },
        ]
      : [],
  };

  return timelineResponse([
    {
      ...parentInitiative,
      valueMarkers: [financeReviewMarker],
      valueItemCount: 1,
      averageImpactScore: financeReviewMarker.impactScore,
    },
  ]);
}

function missingKpiMetricTimelineResponse(): TimelineResponse {
  const baseMarker = parentInitiative.valueMarkers[0];
  const metricGapMarker: TimelineMarker = {
    ...baseMarker,
    id: 'supplier-recovery-metric-gap',
    title: 'Supplier recovery proof needs metric link',
    outcomeStatement:
      'Supplier recovery teams have a brief-ready value story, but still need a source-owned measure before leadership review.',
    technicalInputSummary:
      'Supplier recovery proof point needs KPI / Metric linkage before the executive briefing.',
    startDate: '2026-06-18',
    timing: 'upcoming',
    kpis: [],
  };

  return timelineResponse([
    {
      ...parentInitiative,
      valueMarkers: [metricGapMarker],
      valueItemCount: 1,
      averageImpactScore: metricGapMarker.impactScore,
    },
  ]);
}

function sourceProofTimelineResponse(): TimelineResponse {
  const baseMarker = parentInitiative.valueMarkers[0];
  const baseClaim = baseMarker.contributionClaims?.[0];
  const sourceProofMarker: TimelineMarker = {
    ...baseMarker,
    id: 'supplier-recovery-source-proof-gap',
    title: 'Supplier recovery needs source proof',
    outcomeStatement:
      'Supplier recovery teams can brief shortage risk once Supplier Portal, ASN, or ERP confirmation is attached.',
    technicalInputSummary:
      'Supplier commitment and ASN recovery forecast still needs source proof before the executive review.',
    startDate: '2026-06-18',
    timing: 'upcoming',
    valueCategoryName: 'Supply Chain Performance',
    contributionClaims: baseClaim
      ? [
          {
            ...baseClaim,
            id: 'claim-supplier-recovery-source-proof-gap',
            valueItemId: 'supplier-recovery-source-proof-gap',
            realizationStatus: 'forecasted',
            confidence: 'medium',
            claimSummary:
              'Supplier recovery remains forecast until source proof confirms supplier commitment movement.',
            evidenceSignalIds: ['evidence-supplier-recovery-source-proof-gap'],
            evidenceSignals: (baseClaim.evidenceSignals ?? []).map((signal) => ({
              ...signal,
              id: 'evidence-supplier-recovery-source-proof-gap',
              signalName: 'Manual supplier commitment review',
              signalSummary:
                'Supplier commitment review is not yet confirmed by Supplier Portal, ASN, or ERP proof.',
              sourceLabel: 'Manual Review',
              sourceSystem: 'Manual Review',
            })),
          },
        ]
      : [],
  };

  return timelineResponse([
    {
      ...parentInitiative,
      valueMarkers: [sourceProofMarker],
      valueItemCount: 1,
      averageImpactScore: sourceProofMarker.impactScore,
    },
  ]);
}

function machineSourceProofTimelineResponse(): TimelineResponse {
  const baseMarker = parentInitiative.valueMarkers[0];
  const baseClaim = baseMarker.contributionClaims?.[0];
  const sourceProofMarker: TimelineMarker = {
    ...baseMarker,
    id: 'machine-capacity-source-proof-gap',
    title: 'Machine capacity needs source proof',
    outcomeStatement:
      'Operations leaders can brief constrained machine capacity once Machine Telemetry, CMMS, or maintenance work-order proof confirms the forecast.',
    technicalInputSummary:
      'OEE and downtime forecast still needs source proof before the executive review.',
    startDate: '2026-06-18',
    timing: 'upcoming',
    beneficiaryType: 'manufacturing',
    valueCategoryName: 'Manufacturing Performance',
    evidenceSummary: 'Manual machine readiness review needs source-system confirmation.',
    kpis: [
      {
        ...shortageWarningKpi,
        id: 'kpi-oee',
        kpiKey: 'oee',
        kpiName: 'OEE',
        description: 'Overall equipment effectiveness for constrained factory assets.',
        unitOfMeasure: '%',
      },
    ],
    contributionClaims: baseClaim
      ? [
          {
            ...baseClaim,
            id: 'claim-machine-capacity-source-proof-gap',
            valueItemId: 'machine-capacity-source-proof-gap',
            realizationStatus: 'forecasted',
            confidence: 'medium',
            claimSummary:
              'Machine capacity story remains forecast until source proof confirms OEE and downtime movement.',
            valueHypothesis:
              'Improving critical machine connectivity should support OEE and unplanned downtime over the review horizon.',
            leadershipInterpretation:
              'Treat this as factory-machine readiness contribution evidence until CMMS or Machine Telemetry confirms the movement.',
            evidenceSignalIds: ['evidence-machine-capacity-source-proof-gap'],
            evidenceSignals: (baseClaim.evidenceSignals ?? []).map((signal) => ({
              ...signal,
              id: 'evidence-machine-capacity-source-proof-gap',
              signalName: 'Manual OEE readiness review',
              signalSummary:
                'Machine capacity review is not yet confirmed by Machine Telemetry, CMMS, or maintenance work-order proof.',
              sourceLabel: 'Manual Review',
              sourceSystem: 'Manual Review',
            })),
          },
        ]
      : [],
  };

  return timelineResponse([
    {
      ...parentInitiative,
      title: 'Factory machine readiness',
      description: 'OEE, downtime, constrained machine capacity, and CMMS readiness.',
      beneficiarySummary: 'Machine readiness and constrained equipment capacity.',
      valueMarkers: [sourceProofMarker],
      valueItemCount: 1,
      averageImpactScore: sourceProofMarker.impactScore,
    },
  ]);
}
