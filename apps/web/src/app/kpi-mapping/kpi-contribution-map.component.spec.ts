import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Kpi,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { KpiContributionMapComponent } from './kpi-contribution-map.component';

describe('KpiContributionMapComponent', () => {
  let fixture: ComponentFixture<KpiContributionMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KpiContributionMapComponent],
      providers: [
        provideRouter([]),
        {
          provide: ValueTrakApi,
          useValue: {
            kpis: () =>
              of([kpi('kpi-schedule', 'Schedule Adherence'), kpi('kpi-empty', 'AOG Duration')]),
            businessAreas: () =>
              of([
                {
                  id: 'area-1',
                  name: 'Supply Chain',
                  code: 'SC',
                  description: 'Supply chain execution.',
                },
              ]),
            programs: () =>
              of([
                {
                  id: 'program-1',
                  name: 'Material Readiness',
                  description: 'Material readiness program',
                  businessAreaId: 'area-1',
                  sponsorName: 'Operations Sponsor',
                  startDate: '2026-01-01',
                  endDate: '2026-12-31',
                },
              ]),
            initiatives: () =>
              of([
                {
                  id: 'initiative-1',
                  programId: 'program-1',
                  title: 'Shortage visibility',
                  shortTitle: 'Shortage visibility',
                  description: 'Material shortage visibility',
                  initiativeType: 'project',
                  status: 'in_progress',
                  businessAreaId: 'area-1',
                  owner: {
                    id: 'user-1',
                    email: 'owner@example.com',
                    displayName: 'Owner',
                    roles: ['contributor'],
                    isActive: true,
                  },
                  sponsorName: 'Operations Sponsor',
                  beneficiarySummary: 'Production control',
                  startDate: '2026-01-01',
                  endDate: '2026-06-30',
                  valueItemCount: 1,
                  averageImpactScore: 7,
                },
              ]),
            valueItems: () =>
              of([
                valueItem('value-1', {
                  startDate: '2020-05-01',
                  kpiIds: ['kpi-schedule'],
                  contributionClaims: [
                    {
                      ...createContributionClaimDraft({
                        valueItemId: 'value-1',
                        outcomeMetricId: 'outcome-schedule-adherence',
                        leadingIndicatorIds: ['indicator-material-availability-start'],
                        contributionType: 'risk_reduction',
                        attributionStrength: 'contributing',
                        realizationStatus: 'validated',
                        confidence: 'high',
                        evidenceSignalIds: ['evidence-value-1'],
                      }),
                      evidenceSignals: [evidenceSignal('evidence-value-1', 'value-1')],
                    },
                  ],
                }),
                valueItem('value-2', {
                  title: 'Supplier recovery forecast',
                  outcomeStatement:
                    'Forecasts supplier recovery before the next production control review.',
                  startDate: '2099-06-01',
                  kpiIds: ['kpi-schedule'],
                }),
              ]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(KpiContributionMapComponent);
    fixture.detectChanges();
  });

  it('renders KPI / Metric value movement without showing unlinked metrics as executive cards', () => {
    const text = fixture.nativeElement.textContent as string;
    const cardText = String(fixture.nativeElement.querySelector('.kpi-map-grid')?.textContent);
    const backstageText = String(
      fixture.nativeElement.querySelector('.unlinked-handoff')?.textContent,
    );

    expect(text).toContain('Metrics tied to roadmap value');
    expect(text).toContain('OutcomeLine connects roadmap work to KPI / Metric signals');
    expect(text).toContain('Schedule Adherence');
    expect(text).toContain('KPI / Metric / Supply Chain');
    expect(text).toContain('Current trend / forecast');
    expect(text).toContain('Recent support with forecast next');
    expect(text).toContain('On track');
    expect(text).toContain('Recent Value Items');
    expect(text).toContain('Upcoming Value Items');
    expect(text).toContain('Material Readiness');
    expect(text).toContain('Shortage visibility');
    expect(text).toContain('Supplier recovery forecast');
    expect(text).toContain('Missing value link');
    expect(text).toContain('Source context: ERP');
    expect(text).toContain('No baseline, current value, target, ROI, or direct causation');
    expect(text).toContain('Missing value link handoff');
    expect(text).toContain('Open Briefing Readiness');
    expect(text).toContain('Program + Initiative + Value Item + KPI / Metric');
    expect(
      (fixture.nativeElement.querySelector('.support-detail') as HTMLElement).textContent,
    ).toContain('OutcomeLine maps roadmap value association only');
    expect(text).toContain('1 unlinked metric record is hidden');
    expect(cardText).not.toContain('AOG Duration');
    expect(backstageText).toContain('AOG Duration');
    expect(backstageText).toContain('This KPI / Metric is source-owned');
    expect(backstageText).toContain('Next: Add or link a Value Item through Briefing Readiness.');
    expect(fixture.nativeElement.querySelector('.kpi-card')?.classList.contains('executive-card')).toBe(
      true,
    );
    expect(
      (fixture.nativeElement.querySelector('.kpi-card .executive-card-eyebrow') as HTMLElement)
        .textContent,
    ).toContain('KPI / Metric / Supply Chain');
    expect(
      (fixture.nativeElement.querySelector('.kpi-card .executive-card-business-value') as HTMLElement)
        .textContent,
    ).toContain('source-owned metric');
    expect(
      (fixture.nativeElement.querySelector('.value-path-list small') as HTMLElement).textContent,
    ).toContain('Material Readiness / Shortage visibility');
    const readinessLink = fixture.nativeElement.querySelector(
      '.missing-link-panel a[href*="/outcome-mapping"]',
    ) as HTMLAnchorElement;
    const programPathLink = fixture.nativeElement.querySelector(
      '.value-path-list .path-actions a[href*="/programs/"]',
    ) as HTMLAnchorElement;
    const initiativePathLink = fixture.nativeElement.querySelector(
      '.value-path-list .path-actions a[href*="/initiatives"]',
    ) as HTMLAnchorElement;

    expect(readinessLink.getAttribute('href')).toContain('governanceSource=kpi-mapping');
    expect(readinessLink.getAttribute('href')).toContain('kpiId=kpi-schedule');
    expect(readinessLink.getAttribute('href')).toMatch(/valueItemIds=value-1(?:%2C|,)value-2/);
    expect(programPathLink.getAttribute('href')).toContain('/programs/program-1');
    expect(programPathLink.getAttribute('href')).toContain('valueItemIds=value-1');
    expect(programPathLink.getAttribute('href')).toContain('#program-value-proof');
    expect(initiativePathLink.getAttribute('href')).toContain('initiativeId=initiative-1');
    expect(initiativePathLink.getAttribute('href')).toContain('valueItemIds=value-1');
  });
});

function kpi(id: string, name: string): Kpi {
  return {
    id,
    kpiKey: id,
    kpiName: name,
    description: `${name} remains owned by its source system.`,
    unitOfMeasure: 'count',
    executiveFamily: 'Production readiness',
  };
}

function evidenceSignal(id: string, valueItemId: string): EvidenceSignal {
  return {
    id,
    contributionClaimId: `claim-${valueItemId}`,
    valueItemId,
    evidenceType: 'observed_outcome_signal',
    signalName: 'ERP operating review',
    signalSummary: 'ERP operating review evidence supports the contribution posture.',
    relatedLeadingIndicatorId: 'indicator-material-availability-start',
    unitOfMeasure: 'count',
    timeWindow: '2026-05',
    sourceLabel: 'ERP operating review',
    sourceSystem: 'ERP',
    freshness: 'current',
    confidence: 'medium',
    evidenceStrength: 'moderate',
  };
}

function valueItem(
  id: string,
  overrides: Partial<IncrementalValueItem> = {},
): IncrementalValueItem {
  return {
    id,
    initiativeId: 'initiative-1',
    valueCategoryId: 'cat-1',
    title: 'Material shortage warning',
    outcomeStatement: 'Improves material readiness before scheduled production starts.',
    impactScore: 7,
    impactLabel: 'High impact',
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    startDate: '2026-06-01',
    endDate: null,
    isPointInTime: true,
    kpiIds: [],
    contributionClaims: [],
    createdBy: {
      id: 'user-1',
      email: 'owner@example.com',
      displayName: 'Owner',
      roles: ['contributor'],
      isActive: true,
    },
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}
