import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Program } from '@value-trak/types';
import {
  businessArea,
  existingValueItem,
  parentInitiativeBase,
  program,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
} from '../testing/value-trak-test-fixtures';
import { ValueTrakApi } from '../core/api.service';
import { LOCAL_SEARCH_DEBOUNCE_MS } from '../core/search/local-search';
import { ProgramGalleryComponent } from './program-gallery.component';

type ProgramTile = Program & { valueItemCount: number; averageImpactScore: number };
type ProgramGalleryState = {
  setSearchText: (value: string) => void;
  filteredPrograms: () => ProgramTile[];
};

const unrelatedProgram: ProgramTile = {
  id: 'program-unrelated',
  name: 'Cabin Experience Refresh',
  objective: 'Improve cabin configuration handoff quality.',
  description: 'Passenger experience improvements for cabin configuration.',
  businessAreaId: 'area-cabin',
  ownerName: 'Cabin Owner',
  sponsorName: 'Cabin Sponsor',
  status: 'planned',
  startDate: '2026-01-01',
  endDate: '2026-09-30',
  valueItemCount: 0,
  averageImpactScore: 2,
};

function createApiMock() {
  return {
    businessAreas: vi.fn(() => of([businessArea, { id: 'area-cabin', name: 'Cabin', code: 'CAB', description: 'Cabin operations.' }])),
    programs: vi.fn(() => of([unrelatedProgram, { ...program, valueItemCount: 1, averageImpactScore: 8.2 }])),
    initiatives: vi.fn(() => of([parentInitiativeBase])),
    valueItems: vi.fn(() => of([{ ...existingValueItem, linkedKPIs: [shortageWarningKpi], valueCategory }])),
    categories: vi.fn(() => of([valueCategory])),
    kpis: vi.fn(() => of([shortageWarningKpi])),
    createProgram: vi.fn(),
  };
}

describe('ProgramGalleryComponent search', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [ProgramGalleryComponent],
      providers: [
        provideRouter([]),
        { provide: ValueTrakApi, useValue: createApiMock() },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function createGallery() {
    const fixture = TestBed.createComponent(ProgramGalleryComponent);
    fixture.detectChanges();
    return fixture.componentInstance as unknown as ProgramGalleryState;
  }

  function renderGallery() {
    const fixture = TestBed.createComponent(ProgramGalleryComponent);
    fixture.detectChanges();
    return fixture;
  }

  function search(state: ProgramGalleryState, query: string) {
    state.setSearchText(query);
    vi.advanceTimersByTime(LOCAL_SEARCH_DEBOUNCE_MS);
    return state.filteredPrograms().map((item) => item.id);
  }

  it('matches sponsor, owner, business area, initiative, and KPI context', () => {
    const state = createGallery();

    expect(search(state, 'Supply Chain Sponsor')).toEqual([program.id]);
    expect(search(state, 'Program Owner')).toEqual([program.id]);
    expect(search(state, 'Supply Chain')).toEqual([program.id]);
    expect(search(state, 'Supplier visibility')).toEqual([program.id]);
    expect(search(state, 'Shortage Advance Warning Days')).toEqual([program.id]);
    expect(search(state, 'Schedule Adherence')).toEqual([program.id]);
    expect(search(state, 'Earlier supplier shortage warning')).toEqual([program.id]);
  });

  it('matches value-story readiness, evidence source, and manufacturing context', () => {
    const state = createGallery();

    expect(search(state, 'forecast tracking')).toEqual([program.id]);
    expect(search(state, 'ERP shortage')).toEqual([program.id]);
    expect(search(state, 'final assembly shortage')).toEqual([program.id]);
  });

  it('restores the normal portfolio order when the query is empty', () => {
    const state = createGallery();

    expect(search(state, '')).toEqual([program.id, unrelatedProgram.id]);
    expect(search(state, 'cabin')).toEqual([unrelatedProgram.id]);
    expect(search(state, '')).toEqual([program.id, unrelatedProgram.id]);
  });

  it('renders a simple executive Program portfolio card before backstage comparison detail', () => {
    const fixture = renderGallery();
    const root = fixture.nativeElement as HTMLElement;
    const firstCard = root.querySelector('.program-value-card') as HTMLElement;
    const firstGroup = root.querySelector('.program-area-group') as HTMLElement;
    const supportDetail = root.querySelector('.program-support-panel') as HTMLDetailsElement;

    expect(root.textContent).toContain('Program portfolio');
    expect(root.querySelector('.program-area-groups')?.getAttribute('aria-label')).toBe(
      'Programs grouped by business area',
    );
    expect(firstGroup.textContent).toContain('Business area');
    expect(firstGroup.textContent).toContain('Supply Chain');
    expect(firstGroup.textContent).toContain('Programs');
    expect(firstGroup.textContent).toContain('Recent Value Items');
    expect(firstGroup.textContent).toContain('Upcoming Value Items');
    expect(firstGroup.textContent).toContain('Dominant KPI / Metric theme');
    expect(firstGroup.textContent).toContain('Leadership attention');
    expect(firstGroup.textContent).toContain('Schedule Adherence');
    expect(firstCard.querySelector('h2')?.textContent).toContain(program.name);
    expect(firstCard.textContent).toContain('Why it matters');
    expect(firstCard.textContent).toContain('Top active Initiative');
    expect(firstCard.textContent).toContain('Recent value delivered');
    expect(firstCard.textContent).toContain('Next expected value');
    expect(firstCard.textContent).toContain('Primary KPI / Metric');
    expect(firstCard.textContent).toContain('Roadmap contribution context');
    expect(root.textContent).toContain('KPI / Metric links');
    expect(root.textContent).not.toContain('Missing link');
    expect(firstCard.textContent).toContain('1 Initiative');
    expect(firstCard.textContent).toContain('Leadership attention');
    expect(firstCard.textContent).toContain('Open Program Detail');
    expect(root.textContent).not.toContain('Proof coverage');
    expect(root.textContent).not.toContain('Impact Index');
    expect(root.textContent).not.toContain('Contribution claim');
    expect(root.textContent).not.toContain('Evidence signal');
    expect(root.textContent).not.toContain('Repair queue');
    expect(root.textContent).not.toContain('Mapping rule');
    expect(root.textContent).not.toContain('Coverage matrix');
    expect(root.textContent).not.toContain('Unsupported story');
    expect(root.textContent).not.toContain('Forecast needs review');
    expect(firstCard.querySelectorAll('.executive-card-cue').length).toBeLessThanOrEqual(4);
    expect(firstCard.querySelector('.executive-card-business-value')?.textContent).toMatch(/\w+/);
    expect(firstCard.querySelector('.executive-card-consequence')?.textContent).toContain(
      'Why it matters',
    );
    expect(supportDetail.open).toBe(false);
    expect(root.querySelector('.program-filter-detail')?.hasAttribute('open')).toBe(false);
  });

  it('surfaces supplier and material source-proof needs on Program cards', () => {
    const api = TestBed.inject(ValueTrakApi) as unknown as ReturnType<typeof createApiMock>;
    const supplierProofGapValueItem = {
      ...existingValueItem,
      title: 'Supplier ASN gaps visible before line impact',
      outcomeStatement:
        'Supply teams can focus on late ASN commitments before shortages delay final assembly starts.',
      technicalInputSummary: 'Late supplier commitments are visible before production start.',
      evidenceSummary: 'Planner follow-up notes need source confirmation.',
      contributionClaims: [],
      linkedKPIs: [shortageWarningKpi],
      kpiIds: [shortageWarningKpi.id],
      valueCategory,
    };
    api.valueItems.mockReturnValue(of([supplierProofGapValueItem]));

    const fixture = renderGallery();
    const root = fixture.nativeElement as HTMLElement;
    const firstCard = root.querySelector('.program-value-card') as HTMLElement;
    const sourceCue = firstCard.querySelector('.executive-card-source-proof') as HTMLElement;

    expect(sourceCue.textContent).toContain('Source proof check');
    expect(sourceCue.textContent).toContain('1 supplier/material Value Item');
    expect(sourceCue.textContent).toContain('Supplier Portal, ASN, or ERP proof');
    expect(firstCard.querySelectorAll('.executive-card-cue').length).toBeLessThanOrEqual(4);
    expect(root.textContent).not.toContain('Contribution claim');
    expect(root.textContent).not.toContain('Evidence signal');
  });

  it('surfaces factory-machine source-proof needs on Program cards', () => {
    const api = TestBed.inject(ValueTrakApi) as unknown as ReturnType<typeof createApiMock>;
    const manufacturingArea = {
      id: 'area-manufacturing',
      name: 'Manufacturing Operations',
      code: 'MFG',
      description: 'Factory operations and machine readiness.',
    };
    const machineProgram = {
      ...program,
      id: 'program-machine-readiness',
      name: 'Factory Machine Readiness',
      objective: 'Surface constrained-equipment risk before unplanned downtime disrupts flow.',
      description: 'Improve OEE and downtime visibility for critical manufacturing assets.',
      businessAreaId: manufacturingArea.id,
      ownerName: 'Factory Owner',
      sponsorName: 'VP Manufacturing',
      strategicTheme: 'Machine capacity',
      valueItemCount: 1,
      averageImpactScore: 8.7,
    };
    const machineInitiative = {
      ...parentInitiativeBase,
      id: 'initiative-machine-visibility',
      programId: machineProgram.id,
      title: 'Critical machine visibility',
      shortTitle: 'Machine visibility',
      description: 'Expose constrained equipment and OEE risk before downtime affects flow.',
      businessAreaId: manufacturingArea.id,
      sponsorName: 'VP Manufacturing',
    };
    const oeeKpi = {
      ...shortageWarningKpi,
      id: 'kpi-oee',
      kpiKey: 'oee',
      kpiName: 'OEE',
      description: 'Source-owned operating signal for critical machine availability.',
      businessAreaId: manufacturingArea.id,
      unitOfMeasure: '%',
    };
    const machineCategory = {
      ...valueCategory,
      id: 'category-manufacturing-performance',
      categoryKey: 'manufacturing-performance',
      categoryName: 'Manufacturing Performance',
      description: 'Machine capacity and factory performance readiness.',
    };
    const machineSubType = {
      ...valueSubType,
      id: 'subtype-downtime-reduction',
      valueCategoryId: machineCategory.id,
      subtypeKey: 'downtime-reduction',
      subtypeName: 'Downtime Reduction',
      description: 'Machine downtime and asset-readiness proof.',
    };
    const machineProofGapValueItem = {
      ...existingValueItem,
      id: 'value-machine-capacity-risk',
      initiativeId: machineInitiative.id,
      sourceTemplateTitle: 'Machine capacity risk surfaced before downtime impact',
      valueCategoryId: machineCategory.id,
      valueSubTypeId: machineSubType.id,
      title: 'Machine capacity risk surfaced before downtime impact',
      outcomeStatement:
        'Manufacturing leaders can see constrained equipment risk before unplanned downtime disrupts line flow.',
      technicalInputSummary:
        'OEE and Machine Telemetry dashboard highlights critical machine downtime risk.',
      evidenceSummary: 'Maintenance review notes need machine source confirmation.',
      contributionClaims: [],
      linkedKPIs: [oeeKpi],
      kpiIds: [oeeKpi.id],
      valueCategory: machineCategory,
      valueSubType: machineSubType,
    };
    api.businessAreas.mockReturnValue(of([manufacturingArea]));
    api.programs.mockReturnValue(of([machineProgram]));
    api.initiatives.mockReturnValue(of([machineInitiative]));
    api.valueItems.mockReturnValue(of([machineProofGapValueItem]));
    api.categories.mockReturnValue(of([machineCategory]));
    api.kpis.mockReturnValue(of([oeeKpi]));

    const fixture = renderGallery();
    const root = fixture.nativeElement as HTMLElement;
    const firstCard = root.querySelector('.program-value-card') as HTMLElement;
    const sourceCue = firstCard.querySelector('.executive-card-source-proof') as HTMLElement;

    expect(firstCard.textContent).toContain('Factory Machine Readiness');
    expect(sourceCue.textContent).toContain('Machine proof check');
    expect(sourceCue.textContent).toContain('1 machine-readiness Value Item');
    expect(sourceCue.textContent).toContain(
      'Machine Telemetry, CMMS, or Maintenance Work Order proof',
    );
    expect(firstCard.querySelectorAll('.executive-card-cue').length).toBeLessThanOrEqual(4);
    expect(root.textContent).not.toContain('Contribution claim');
    expect(root.textContent).not.toContain('Evidence signal');
  });

  it('links comparison KPI / Metric gaps to focused Briefing Readiness', () => {
    const api = TestBed.inject(ValueTrakApi) as unknown as ReturnType<typeof createApiMock>;
    const missingMetricValueItem = {
      ...existingValueItem,
      kpiIds: [],
      linkedKPIs: [],
      valueCategory,
    };
    api.valueItems.mockReturnValue(of([missingMetricValueItem]));

    const fixture = renderGallery();
    const root = fixture.nativeElement as HTMLElement;
    const readinessLink = Array.from(root.querySelectorAll('a')).find((link) =>
      link.textContent?.includes('Review in Briefing Readiness'),
    );

    expect(root.textContent).toContain('Link KPI / Metric');
    expect(readinessLink?.getAttribute('href')).toContain('/outcome-mapping');
    expect(readinessLink?.getAttribute('href')).toContain(`programIds=${program.id}`);
    expect(readinessLink?.getAttribute('href')).toContain(
      `initiativeIds=${parentInitiativeBase.id}`,
    );
    expect(readinessLink?.getAttribute('href')).toContain(
      `valueItemIds=${missingMetricValueItem.id}`,
    );
    expect(readinessLink?.getAttribute('href')).toContain('focusSource=program-gallery');
  });
});
