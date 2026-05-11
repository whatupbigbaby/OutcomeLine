import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { AdvancedFilterDisclosureComponent } from './advanced-filter-disclosure.component';
import { ExecutiveBriefComponent } from './executive-brief.component';
import { ExecutivePageHeaderComponent } from './executive-page-header.component';
import type { ExecutiveMetric } from './metric-strip.component';
import { TrustBadgeComponent } from './trust-badge.component';

@Component({
  imports: [
    AdvancedFilterDisclosureComponent,
    ExecutiveBriefComponent,
    ExecutivePageHeaderComponent,
    TrustBadgeComponent,
  ],
  template: `
    <ivt-executive-page-header
      eyebrow="Program value workbench"
      title="Production Completion Readiness"
      takeaway="Completion proof is improving, but one evidence gap must close before the next leadership readout."
      [metadata]="['Generated today', 'Manufacturing Operations']"
      [metrics]="metrics"
      primaryCtaLabel="Add proof point"
      (primaryCta)="handleCta()"
    >
      <button executive-header-actions type="button" class="secondary-action">Capture brief</button>
    </ivt-executive-page-header>

    <ivt-executive-brief
      brief="Value is landing through material readiness. One story needs evidence before leadership treats it as briefable."
    ></ivt-executive-brief>

    <ivt-advanced-filter-disclosure
      title="Advanced scan controls"
      summary="Open for taxonomy, grouping, and density filters."
      [activeCount]="2"
      (openChange)="handleOpen($event)"
    >
      <label>
        Outcome
        <select>
          <option>All supported outcomes</option>
        </select>
      </label>
    </ivt-advanced-filter-disclosure>

    <ivt-trust-badge
      label="Ready to brief"
      tone="good"
      detail="Evidence and review posture are strong enough for leadership."
    ></ivt-trust-badge>
  `,
})
class PrimitiveHostComponent {
  metrics: ExecutiveMetric[] = [
    { label: 'Ready to brief', value: 2, detail: 'Evidence-backed stories', tone: 'good' },
    { label: 'Forecast', value: 4, detail: 'Still forecast-labeled', tone: 'upcoming' },
    { label: 'Needs evidence', value: 1, detail: 'Proof gap remains', tone: 'attention' },
    { label: 'Sponsor attention', value: 'None', detail: 'No blocker flagged' },
    { label: 'Hidden fifth metric', value: 99, detail: 'Should not render by default' },
  ];
  cta = vi.fn();
  openChanges: boolean[] = [];

  handleCta() {
    this.cta();
  }

  handleOpen(open: boolean) {
    this.openChanges.push(open);
  }
}

describe('executive UI primitives', () => {
  async function createFixture() {
    await TestBed.configureTestingModule({
      imports: [PrimitiveHostComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(PrimitiveHostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders a title, one takeaway, metadata, projected actions, and at most four metrics', async () => {
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('ivt-executive-page-header h1')?.textContent).toContain(
      'Production Completion Readiness',
    );
    expect(root.querySelector('.takeaway')?.textContent).toContain('one evidence gap must close');
    expect(root.querySelector('.metadata')?.textContent).toContain('Manufacturing Operations');
    expect(root.querySelector('.header-actions')?.textContent).toContain('Capture brief');
    expect(root.querySelectorAll('ivt-metric-strip article')).toHaveLength(4);
    expect(root.querySelector('ivt-metric-strip .metric-strip')?.getAttribute('role')).toBe(
      'list',
    );
    expect(root.querySelector('ivt-metric-strip article')?.getAttribute('role')).toBe('listitem');
    expect(root.querySelector('ivt-metric-strip article')?.getAttribute('aria-label')).toContain(
      'Ready to brief: 2. Evidence-backed stories',
    );
    expect(root.textContent).not.toContain('Hidden fifth metric');
  });

  it('renders a concise executive so-what brief', async () => {
    const fixture = await createFixture();
    const brief = fixture.nativeElement.querySelector('ivt-executive-brief') as HTMLElement;

    expect(brief.textContent).toContain('So what?');
    expect(brief.textContent).toContain('Value is landing through material readiness');
    expect(brief.textContent).toContain('needs evidence before leadership treats it as briefable');
  });

  it('emits primary CTA and starts advanced controls collapsed', async () => {
    const fixture = await createFixture();
    const host = fixture.componentInstance;
    const primaryButton = fixture.debugElement
      .queryAll(By.css('button'))
      .find((button) => button.nativeElement.textContent.includes('Add proof point'));
    primaryButton?.nativeElement.click();

    expect(host.cta).toHaveBeenCalledOnce();

    const details = fixture.nativeElement.querySelector(
      'ivt-advanced-filter-disclosure details',
    ) as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(details.getAttribute('aria-label')).toBe('Advanced scan controls');
    const summary = details.querySelector('summary') as HTMLElement;
    const content = details.querySelector('.advanced-filter-content') as HTMLElement;
    expect(summary.getAttribute('aria-controls')).toBe(content.id);
    expect(content.getAttribute('role')).toBe('group');
    expect(content.getAttribute('aria-labelledby')).toBe(summary.id);

    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    expect(host.openChanges).toEqual([true]);
  });

  it('uses compact trust badge tone and title detail', async () => {
    const fixture = await createFixture();
    const badge = fixture.nativeElement.querySelector('.trust-badge') as HTMLElement;

    expect(badge.textContent).toContain('Ready to brief');
    expect(badge.dataset['tone']).toBe('good');
    expect(badge.getAttribute('title')).toContain('Evidence and review posture');
    expect(badge.getAttribute('aria-label')).toContain(
      'Ready to brief: Evidence and review posture',
    );
  });
});
