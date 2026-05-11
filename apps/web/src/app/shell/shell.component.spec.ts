import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { ValueTrakApi } from '../core/api.service';
import { ThemeService } from '../core/theme.service';
import { ViewportService } from '../core/viewport.service';
import { ShellComponent } from './shell.component';

@Component({
  template: '',
})
class EmptyRouteComponent {}

describe('ShellComponent executive navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  async function renderShell(options: { isMobile?: boolean } = {}) {
    const viewportMock = {
      isMobile: signal(options.isMobile ?? true),
      isSmallScreen: signal(false),
      isTablet: signal(false),
      isDesktop: signal(true),
    };
    const apiMock = {
      me: () =>
        of({
          id: 'user-demo',
          displayName: 'Demo User',
          email: 'demo@example.com',
          roles: ['viewer'],
          isActive: true,
        }),
    };

    await TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [
        provideRouter([{ path: '', component: EmptyRouteComponent }]),
        { provide: ValueTrakApi, useValue: apiMock },
        { provide: ViewportService, useValue: viewportMock },
        { provide: ThemeService, useValue: {} },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('keeps the primary navigation aligned to the executive hierarchy', async () => {
    const fixture = await renderShell();
    const host = fixture.nativeElement as HTMLElement;
    const brandLogo = host.querySelector<HTMLImageElement>('.app-brand-logo');
    const primaryLabels = Array.from(host.querySelectorAll('.nav-rail nav > a .nav-label')).map(
      (element) => element.textContent?.trim(),
    );

    expect(host.querySelector('.app-brand')?.textContent).toContain('OutcomeLine');
    expect(host.querySelector('.app-brand')?.textContent).toContain(
      'Business value delivered over time.',
    );
    expect(brandLogo?.getAttribute('src')).toBe('assets/branding/OutcomeLineLogo.png');
    expect(brandLogo?.getAttribute('alt')).toBe('OutcomeLine');
    expect(primaryLabels).toEqual([
      'Portfolio',
      'Programs',
      'Timeline',
      'Initiatives',
      'Value Items',
      'Metrics',
      'Presentation',
    ]);
    expect(primaryLabels).not.toContain('Dashboard');
    expect(primaryLabels).not.toContain('Admin');
    expect(primaryLabels).not.toContain('Governance');
  });

  it('keeps governance and template utilities backstage instead of primary', async () => {
    const fixture = await renderShell();
    const host = fixture.nativeElement as HTMLElement;
    const backstageLinks = Array.from(host.querySelectorAll('.backstage-nav-links a')).map(
      (element) => element.textContent?.trim(),
    );

    expect(host.querySelector('.nav-story-hint')?.textContent).toContain(
      'Portfolio > Program > Initiative > Value Item > KPI / Metric',
    );
    expect(backstageLinks).toEqual([
      'Value Patterns',
      'Metric Trends',
      'Briefing Readiness',
      'Metric Links',
    ]);
    expect(host.querySelector('.library-open-button')?.getAttribute('aria-label')).toBe(
      'Use Value Pattern',
    );
    const quickActionLabels = Array.from(
      host.querySelectorAll('.quick-create-actions .quick-action-label'),
    ).map((element) => element.textContent?.trim());
    expect(quickActionLabels).toEqual([
      'Capture Value Item',
      'Add Initiative',
      'Use Value Pattern',
    ]);
  });

  it('defers global search from the first shell render while keeping hierarchy search discoverable', async () => {
    const fixture = await renderShell({ isMobile: false });
    const host = fixture.nativeElement as HTMLElement;
    const searchPlaceholder = host.querySelector('.global-search-placeholder') as HTMLElement;

    expect(searchPlaceholder).toBeTruthy();
    expect(searchPlaceholder.textContent).toContain('Programs, Value Items, KPI / Metrics');
    expect(searchPlaceholder.getAttribute('aria-label')).toBe('Load global search');
    expect(host.querySelector('ivt-global-search')).toBeNull();
  });
});
