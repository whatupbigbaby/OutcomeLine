import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
import { GlobalSearchComponent } from './global-search.component';

type SearchComponentHarness = GlobalSearchComponent & {
  setSearchInput: (value: string) => void;
  selectResult: (result: { type: string; id: string }) => void;
  openPrimaryRoute: () => void;
  results: () => Array<{ type: string; id: string; key: string; title: string }>;
};

describe('GlobalSearchComponent', () => {
  let fixture: ComponentFixture<GlobalSearchComponent>;
  let component: SearchComponentHarness;
  let router: Router;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [GlobalSearchComponent],
      providers: [
        provideRouter([]),
        {
          provide: ValueTrakApi,
          useValue: {
            businessAreas: vi.fn(() => of([businessArea])),
            programs: vi.fn(() =>
              of([{ ...program, valueItemCount: 1, averageImpactScore: 8.2 }]),
            ),
            initiatives: vi.fn(() => of([parentInitiativeBase])),
            valueItems: vi.fn(() =>
              of([
                {
                  ...existingValueItem,
                  evidenceSummary: 'ERP shortage review shows earlier supplier warning.',
                  notes: 'Briefing support should confirm the source proof before sponsor review.',
                },
              ]),
            ),
            categories: vi.fn(() => of([valueCategory])),
            subTypes: vi.fn(() => of([valueSubType])),
            kpis: vi.fn(() => of([shortageWarningKpi])),
            updateProgram: vi.fn(),
            updateInitiative: vi.fn(),
            updateValueItem: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalSearchComponent);
    component = fixture.componentInstance as unknown as SearchComponentHarness;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function search(query: string) {
    component.setSearchInput(query);
    vi.advanceTimersByTime(120);
    fixture.detectChanges();
  }

  it('groups search results by the executive hierarchy with business-readable copy', () => {
    search('shortage');

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Programs');
    expect(text).toContain('Initiatives');
    expect(text).toContain('Value Items');
    expect(text).toContain('KPI / Metrics');
    expect(text).toContain('Backstage support');
    expect(text).toContain('Portfolio > Material Readiness and Supply Constraints');
    expect(text).toContain('Supplier visibility');
    expect(text).toContain('Supply teams see high-risk shortages earlier before final assembly start.');
    expect(text).toContain('KPI / Metric: Shortage Advance Warning Days');
    expect(text).toContain('Source proof and value-link detail');
    expect(
      (fixture.nativeElement.querySelector('.search-result') as HTMLElement).getAttribute(
        'aria-selected',
      ),
    ).toBe('true');
    expect(text).not.toMatch(/ContributionClaim|EvidenceSignal|Repair queue|Mapping rule/i);
  });

  it('keeps contributor editing secondary after selecting a normal hierarchy result', () => {
    search('Earlier supplier shortage warning');
    const valueResult = component.results().find((result) => result.type === 'value');
    expect(valueResult).toBeTruthy();

    component.selectResult(valueResult!);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const drawer = fixture.nativeElement.querySelector('.search-detail-drawer') as HTMLElement;
    expect(text).toContain('Review context');
    expect(text).toContain('Contributor detail');
    expect(text).toContain('Open on Timeline');
    expect(drawer.getAttribute('role')).toBe('dialog');
    expect(drawer.getAttribute('aria-modal')).toBe('true');
    expect(drawer.getAttribute('aria-labelledby')).toBe('search-detail-title');
    expect(drawer.getAttribute('aria-describedby')).toBe('search-detail-subtitle');
    expect(drawer.querySelector('.drawer-close')?.getAttribute('aria-label')).toBe(
      'Close search result detail',
    );
    expect(text).not.toContain('Edit details');
  });

  it('routes metric and backstage results to their secondary support surfaces', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    search('Shortage Advance Warning Days');
    const metricResult = component.results().find((result) => result.type === 'metric');
    expect(metricResult).toBeTruthy();
    component.selectResult(metricResult!);
    component.openPrimaryRoute();
    expect(navigateSpy).toHaveBeenLastCalledWith(['/kpi-mapping'], {
      queryParams: { search: shortageWarningKpi.kpiName },
    });

    search('ERP shortage');
    const backstageResult = component.results().find((result) => result.type === 'backstage');
    expect(backstageResult).toBeTruthy();
    component.selectResult(backstageResult!);
    component.openPrimaryRoute();
    expect(navigateSpy).toHaveBeenLastCalledWith(['/outcome-mapping'], {
      queryParams: { valueItemIds: existingValueItem.id, programIds: program.id },
    });
  });

  it('shows business-facing guidance when search has no hierarchy match', () => {
    search('xqzbrv');

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('No hierarchy match found');
    expect(text).toContain(
      'No Program, Initiative, Value Item, KPI / Metric, or backstage support item matches this search.',
    );
    expect(text).toContain('shortage, AOG, completion, MRB, or downtime');
    expect(text).toContain('Clear search');
    expect(text).not.toMatch(/repair queue|mapping rule|ContributionClaim|EvidenceSignal/i);
  });
});
