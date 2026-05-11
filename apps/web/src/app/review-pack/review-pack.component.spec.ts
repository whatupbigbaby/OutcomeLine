import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type {
  BenefitSummary,
  BenefitTrendSummary,
  DashboardSummary,
  OutcomeMappingResponse,
  SavedCadenceView,
  TimelineMarker,
  TimelineResponse,
} from '@value-trak/types';
import {
  businessArea,
  existingValueItem,
  parentInitiative,
  parentValueMarker,
  program,
  valueCategory,
} from '../testing/value-trak-test-fixtures';
import { ValueTrakApi } from '../core/api.service';
import { ReviewPackComponent } from './review-pack.component';

describe('ReviewPackComponent operating review launcher', () => {
  async function render(queryParams: Record<string, string> = {}, routeData: Record<string, unknown> = {}) {
    TestBed.resetTestingModule();
    const apiMock = {
      savedViews: vi.fn(() => of([savedView()])),
      businessAreas: vi.fn(() => of([businessArea])),
      programs: vi.fn(() => of([{ ...program, valueItemCount: 3, averageImpactScore: 8.2 }])),
      categories: vi.fn(() => of([valueCategory])),
      dashboard: vi.fn(() => of(dashboardSummary())),
      timeline: vi.fn(() => of(timelineResponse())),
      benefitSummary: vi.fn(() => of(benefitSummary())),
      benefitTrends: vi.fn(() => of(benefitTrends())),
      outcomeMapping: vi.fn(() => of(outcomeMapping())),
      initiatives: vi.fn(() => of([parentInitiative])),
      valueItems: vi.fn(() => of([existingValueItem])),
      repairActions: vi.fn(() => of([repairAction()])),
    };

    await TestBed.configureTestingModule({
      imports: [ReviewPackComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? 'saved-review' : null),
              },
              queryParamMap: convertToParamMap(queryParams),
              data: routeData,
            },
          },
        },
        { provide: ValueTrakApi, useValue: apiMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ReviewPackComponent);
    fixture.detectChanges();
    return { fixture, apiMock };
  }

  it('frames the saved view as a manufacturing operating review with readiness signals', async () => {
    const { fixture, apiMock } = await render();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(apiMock.dashboard).toHaveBeenCalledWith(
      expect.objectContaining({
        programIds: program.id,
        impactScore: '5',
        startDate: '2026-01-01',
      }),
    );
    expect(apiMock.timeline).toHaveBeenCalledWith(expect.objectContaining({ programIds: program.id }));
    expect(apiMock.benefitSummary).toHaveBeenCalledTimes(1);
    expect(apiMock.benefitTrends).toHaveBeenCalledTimes(1);
    expect(apiMock.outcomeMapping).toHaveBeenCalledTimes(1);
    expect(apiMock.initiatives).toHaveBeenCalledTimes(1);
    expect(apiMock.valueItems).toHaveBeenCalledTimes(1);
    expect(apiMock.repairActions).toHaveBeenCalledWith({ includeResolved: 'true' });

    expect(text).toContain('Manufacturing operating review pack');
    expect(text).toContain('Run the review in six executive-readable steps');
    expect(text).toContain('Portfolio value summary');
    expect(text).toContain('Timeline of recent/upcoming value');
    expect(text).toContain('Program highlights');
    expect(text).toContain('KPI / Metric movement');
    expect(text).toContain('Briefing readiness / trust check');
    expect(text).toContain('Leadership decisions');
    expect(text).toContain('Program and Initiative support detail');
    expect(text).toContain('Initiatives ready to brief');
    expect(text).toContain('Value stories needing support');
    expect(text).toContain('Material readiness proof gaps');
    expect(text).toContain('Engineering readiness proof gaps');
    expect(text).toContain('Needs decision');
    expect(text).toContain('Aircraft release and operating blockers');
    expect(text).toContain('Trust concerns');
    expect(text).not.toContain('Release/material/engineering blockers');
    expect(text).toContain('Meeting sequence');
    expect(text).toContain('Current data opened with saved scope from Apr 17, 2026');
    expect(text).toContain('What landed recently');
    expect(text).toContain('Delivered');
    expect(text).toContain('Upcoming');
    expect(text).toContain('Missing value link');
    expect(text).toContain('Sponsor or leadership actions needed before the readout.');
    expect(text).toContain('Forecasts stay separate from delivered value, and saved filters travel with working drillbacks where supported.');
    expect(text).toContain('Briefing Readiness remains the deeper trust-check drillback.');
    expect(text).not.toContain('Contribution claim');
    expect(text).not.toContain('value claim');
    expect(text).not.toContain('Evidence signal');
    expect(text).not.toContain('Repair queue');
    expect(text).not.toContain('Mapping rule');
    expect(text).not.toContain('Coverage matrix');
  });

  it('launches meeting artifacts with saved cadence state preserved', async () => {
    const { fixture } = await render();
    const links = linkMap(fixture.nativeElement as HTMLElement);

    expect(links.get('Portfolio summary artifact')).toContain('/presentation/dashboard?');
    expect(links.get('Portfolio summary artifact')).toContain(`programIds=${program.id}`);
    expect(links.get('Portfolio summary artifact')).toContain('impactScore=5');
    expect(links.get('Timeline artifact')).toContain('/presentation/timeline?');
    expect(links.get('Open Program portfolio')).toContain('/programs?');
    expect(links.get('Open KPI / Metric trends')).toContain('/presentation/benefits/trends?');
    const readinessHref = decodeURIComponent(links.get('Open Briefing Readiness') ?? '');
    expect(readinessHref).toContain('/outcome-mapping?');
    expect(readinessHref).toContain('focusSource=review-pack');
    expect(readinessHref).toContain(`programIds=${program.id}`);
    expect(readinessHref).toContain(`initiativeIds=${parentInitiative.id}`);
    expect(readinessHref).toContain(`valueItemIds=${existingValueItem.id}`);
    expect(links.get('Review decisions in pack')).toContain('/review-pack/saved-review?');
    expect(links.get('Open Initiative Catalog')).toContain('/initiatives?');
    expect(links.get('Open Initiative Catalog')).toContain(`programIds=${program.id}`);
    expect(links.get('Timeline - Capture')).toContain('/capture/timeline?');
    expect(links.get('Portfolio Summary - Capture')).toContain('/capture/dashboard?');
    expect(links.get('KPI / Metric Summary - Capture')).toContain('/capture/benefits?');
    expect(links.get('Metric Trends - Capture')).toContain('/capture/benefits/trends?');
  });

  it('lets Initiative Catalog lens context override the saved review scope', async () => {
    const { fixture, apiMock } = await render({
      reviewSource: 'initiative-catalog',
      catalogLens: 'aircraftRelease',
      releaseReadiness: '1',
      programIds: program.id,
      initiativeId: parentInitiative.id,
      search: 'supplier',
    });
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    const links = linkMap(fixture.nativeElement as HTMLElement);

    expect(apiMock.dashboard).toHaveBeenCalledWith(
      expect.objectContaining({
        programIds: program.id,
        initiativeIds: parentInitiative.id,
      }),
    );
    expect(text).toContain('Initiative Catalog context');
    expect(text).toContain('Aircraft release readiness lens');
    expect(text).toContain('Reduces shortage blockers');

    const catalogHref = links.get('Open Initiative Catalog') ?? '';
    expect(catalogHref).toContain('/initiatives?');
    expect(catalogHref).toContain('releaseReadiness=1');
    expect(catalogHref).toContain(`initiativeId=${parentInitiative.id}`);
  });

  it('renders a clean presentation narrative pack without working controls', async () => {
    const { fixture } = await render({}, { presentation: true });
    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';

    expect(host.querySelector('.presentation-review-pack')).toBeTruthy();
    const sectionLabels = Array.from(host.querySelectorAll('.deck-section-nav span')).map(
      (section) => section.textContent?.trim(),
    );
    const coverSummaryLabels = Array.from(host.querySelectorAll('.deck-metric-grid article > span')).map(
      (label) => label.textContent?.trim(),
    );

    expect(sectionLabels).toEqual([
      'Portfolio value summary',
      'Timeline of recent/upcoming value',
      'Program highlights',
      'KPI / Metric movement',
      'Briefing readiness / trust check',
      'Leadership decisions',
    ]);
    expect(coverSummaryLabels).toEqual([
      'Portfolio value summary',
      'Timeline of recent/upcoming value',
      'Program highlights',
      'KPI / Metric movement',
      'Briefing readiness / trust check',
      'Leadership decisions',
    ]);
    expect(host.querySelector('.deck-hierarchy-cue')?.textContent).toContain(
      'Portfolio > Program > Initiative > Value Item > KPI / Metric',
    );
    expect(text).toContain('Portfolio value summary');
    expect(text).toContain('Timeline of recent/upcoming value');
    expect(text).toContain('Program highlights');
    expect(text).toContain('KPI / Metric movement');
    expect(text).toContain('Briefing readiness / trust check');
    expect(text).toContain('Leadership decisions');
    expect(text).toContain('Forecast value, actual / observed metric movement, and missing value links stay visibly separate.');
    expect(text).toContain('Unblock');
    expect(text).toContain('Validate');
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('input, select, textarea')).toBeNull();
    expect(host.querySelector('a')).toBeNull();
  });
});

function linkMap(host: HTMLElement) {
  return new Map(
    Array.from(host.querySelectorAll<HTMLAnchorElement>('a')).map((link) => [
      (link.querySelector('strong')?.textContent ?? link.textContent ?? '').trim(),
      link.getAttribute('href') ?? '',
    ]),
  );
}

function savedView(): SavedCadenceView {
  return {
    id: 'saved-review',
    name: 'Manufacturing LT operating review',
    surfaceType: 'presentation-timeline',
    state: {
      preset: 'presentation',
      view: 'year',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      impactScore: '5',
      programIds: program.id,
      initiativeIds: parentInitiative.id,
      valueItemIds: existingValueItem.id,
    },
    createdAt: '2026-04-17T12:00:00.000Z',
    updatedAt: '2026-04-17T12:00:00.000Z',
  };
}

function dashboardSummary(): DashboardSummary {
  return {
    totals: {
      programCount: 1,
      initiativeCount: 1,
      valueItemCount: 3,
      averageImpactScore: 8.2,
      highImpactCount: 2,
    },
    recentValueItems: [marker('recent-proof', 'Delivered shortage proof', 'recent')],
    upcomingValueItems: [parentValueMarker],
    categoryDistribution: [
      {
        categoryId: valueCategory.id,
        categoryName: valueCategory.categoryName,
        count: 3,
        impactTotal: 24,
      },
    ],
    impactDistribution: [{ impactScore: 8.2, count: 3 }],
    topInitiatives: [
      {
        id: parentInitiative.id,
        title: parentInitiative.title,
        valueItemCount: 3,
        averageImpactScore: 8.2,
        businessAreaName: businessArea.name,
      },
    ],
    kpiAlignment: [],
  };
}

function timelineResponse(): TimelineResponse {
  return {
    timeWindow: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      view: 'year',
    },
    programs: [
      {
        ...program,
        initiatives: [
          {
            ...parentInitiative,
            valueMarkers: [
              marker('recent-proof', 'Delivered shortage proof', 'recent'),
              parentValueMarker,
              marker('risk-proof', 'At-risk supplier recovery', 'upcoming', 'at_risk'),
            ],
          },
        ],
        valueItemCount: 3,
        averageImpactScore: 8.2,
      },
    ],
  };
}

function benefitSummary(): BenefitSummary {
  return {
    headlineImpacts: [],
    executiveReadyCount: 2,
    operationallyCredibleCount: 1,
    forecastCount: 1,
    needsEvidenceCount: 1,
    atRiskCount: 1,
    decisionsNeededCount: 2,
    financeValidationNeededCount: 1,
    benefitAreaSummaries: [],
    topBenefitStories: [],
    attentionItems: [],
  };
}

function benefitTrends(): BenefitTrendSummary {
  return {
    generatedAt: '2026-05-01T00:00:00.000Z',
    portfolioRollup: {
      totalSeries: 4,
      benefitsImproving: 2,
      behindForecast: 1,
      actualsValidated: 2,
      evidenceGaps: 1,
      forecastOnlyCount: 1,
      readyToBriefCount: 2,
      validatingCount: 1,
    },
    series: [],
  };
}

function outcomeMapping(): OutcomeMappingResponse {
  return {
    summary: {
      businessOutcomeCount: 2,
      activeContributionClaimCount: 3,
      leadingIndicatorCount: 2,
      evidenceSignalCount: 2,
      claimsNeedingReviewCount: 1,
      briefingReadyClaimCount: 1,
      outcomesWithoutContributorsCount: 0,
      staleEvidenceCount: 0,
      duplicateProgramNameCount: 0,
      valueItemsWithoutMappingCount: 1,
      claimsWithoutEvidenceCount: 1,
      evidenceSignalsMissingSourceCount: 0,
      forecastClaimsAdditiveSafeCount: 0,
      sourceQualityIssueCount: 1,
      sourceQualityStatus: 'needs_attention',
    },
    outcomes: [
      {
        outcomeId: 'outcome-ready',
        hasActiveContributors: true,
        hasEvidenceNeeded: false,
        hasForecastWithoutObservedSignal: false,
        hasStaleEvidence: false,
        hasValidationNeeded: false,
        reviewWarnings: [],
        isBriefingReady: true,
      },
      {
        outcomeId: 'outcome-evidence',
        hasActiveContributors: true,
        hasEvidenceNeeded: true,
        hasForecastWithoutObservedSignal: false,
        hasStaleEvidence: false,
        hasValidationNeeded: false,
        reviewWarnings: ['Evidence needed'],
        isBriefingReady: false,
      },
    ],
    gaps: [],
    templateRules: [],
    coverageMatrix: {
      totals: {
        needsEvidenceCellCount: 1,
      },
    },
    evidenceLedger: {
      entries: [],
      totals: {},
      filters: {},
    },
    filters: {},
  } as unknown as OutcomeMappingResponse;
}

function repairAction() {
  return {
    id: 'repair-action-shortage-evidence',
    scopeType: 'value_item',
    scopeId: existingValueItem.id,
    issueType: 'forecast_needs_validation',
    title: 'Validate shortage warning forecast',
    description: 'Forecast value needs weekly evidence review before the leadership packet.',
    recommendedNextStep: 'Review ERP shortage warning evidence with supply operations.',
    status: 'open',
    priority: 'executive_attention',
    ownerName: 'Supply Chain Sponsor',
    dueDate: '2026-06-15',
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
    auditEvents: [],
    programId: program.id,
    initiativeId: parentInitiative.id,
    valueItemId: existingValueItem.id,
  };
}

function marker(
  id: string,
  title: string,
  timing: TimelineMarker['timing'],
  realizationStatus: 'realized' | 'at_risk' = 'realized',
): TimelineMarker {
  return {
    ...parentValueMarker,
    id,
    title,
    timing,
    evidenceSummary: realizationStatus === 'at_risk' ? undefined : 'ERP review evidence.',
    contributionClaims: [
      {
        ...parentValueMarker.contributionClaims![0],
        id: `${id}-claim`,
        realizationStatus,
        evidenceSignals:
          realizationStatus === 'at_risk'
            ? []
            : parentValueMarker.contributionClaims![0].evidenceSignals,
      },
    ],
  };
}
