import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import {
  PortfolioLandingComponent,
  type PortfolioLandingVm,
  type PortfolioValueItemVm,
} from './portfolio-landing.component';

@Component({
  imports: [PortfolioLandingComponent],
  template: `
    <ivt-portfolio-landing [portfolio]="portfolio" (valueSelected)="selectedValue = $event" />
  `,
})
class PortfolioLandingHostComponent {
  selectedValue: PortfolioValueItemVm | null = null;
  portfolio: PortfolioLandingVm = {
    headline: '3 Value Items delivered recently; 2 Value Items coming next.',
    summary:
      'Production Completion Readiness is carrying the strongest current signal. Next expected value is Kit readiness checkpoint on Jun 2026.',
    dateRangeLabel: 'Jan 2026 to Dec 2026',
    recentCountLabel: '3',
    upcomingCountLabel: '2',
    programCountLabel: '2',
    recentDelivered: [
      {
        id: 'recent-1',
        title: 'Inspection escape prevention',
        parentProgramName: 'Production Completion Readiness',
        parentInitiativeName: 'Release readiness',
        dateLabel: 'May 2026',
        date: '2026-05-01',
        businessValueStatement: 'Quality can catch closeout blockers before aircraft release.',
        kpiMetricLabel: 'Aircraft Delivery Performance',
        kpiMetricIds: ['kpi-delivery'],
        timing: 'recent',
        timingLabel: 'Recent',
        statusLabel: 'Delivered',
        statusTone: 'delivered',
        whyItMatters:
          'Reduces late quality surprises, rework, and release-readiness risk.',
      },
    ],
    upcomingValue: [
      {
        id: 'upcoming-1',
        title: 'Kit readiness checkpoint',
        parentProgramName: 'Material Readiness Visibility',
        parentInitiativeName: 'Material readiness',
        dateLabel: 'Jun 2026',
        date: '2026-06-01',
        businessValueStatement:
          'Supply readiness teams can see shortage risk before station start.',
        kpiMetricLabel: 'Material Availability at Start of Work',
        kpiMetricIds: ['kpi-material'],
        timing: 'upcoming',
        timingLabel: 'Upcoming',
        statusLabel: 'Upcoming',
        statusTone: 'upcoming',
        whyItMatters:
          'Shows supplier and part-availability risk early enough to protect line starts and service commitments.',
      },
    ],
    attentionPrograms: [
      {
        programId: 'program-1',
        programName: 'Production Completion Readiness',
        businessAreaName: 'Manufacturing Operations',
        valueStory: 'Protect aircraft release by exposing closeout blockers earlier.',
        recentValueItemCount: 2,
        upcomingValueItemCount: 1,
        topMetricLabel: 'Aircraft Delivery Performance',
        initiativeCount: 3,
        statusLabel: 'Needs decision',
        statusTone: 'decision',
        statusReason: 'Leadership attention is needed before this value story is briefed.',
        whyItMatters:
          'Protects aircraft release by exposing completion blockers before final review.',
        topActiveInitiativeName: 'Release readiness',
        recentValueStory: 'Inspection escape prevention (May 2026)',
        nextValueStory: 'Kit readiness checkpoint (Jun 2026)',
        leadershipAttention:
          'Leadership decision needed before this value story is used in review.',
      },
      {
        programId: 'program-2',
        programName: 'Material Readiness Visibility',
        businessAreaName: 'Supply Chain',
        valueStory: 'Reduce material surprises before work reaches the line.',
        recentValueItemCount: 1,
        upcomingValueItemCount: 1,
        topMetricLabel: 'Material Availability at Start of Work',
        initiativeCount: 2,
        statusLabel: 'Watch',
        statusTone: 'watch',
        statusReason: 'Some value is visible, with proof or timing still being confirmed.',
        whyItMatters:
          'Shows supplier and part-availability risk early enough to protect line starts and service commitments.',
        topActiveInitiativeName: 'Material readiness',
        recentValueStory: 'Supplier exception review (Apr 2026)',
        nextValueStory: 'Shortage risk review (Jun 2026)',
        leadershipAttention: 'Confirm timing and source proof before leadership review.',
      },
    ],
    metricSummaries: [
      {
        metricLabel: 'Aircraft Delivery Performance',
        linkedValueItemCount: 3,
        recentValueItemCount: 2,
        upcomingValueItemCount: 1,
        movementLabel: '2 recent Value Items / 1 upcoming Value Item',
        primaryProgramName: 'Production Completion Readiness',
        linkedPrograms: [{ id: 'program-1', name: 'Production Completion Readiness' }],
        linkedInitiatives: [{ id: 'initiative-1', name: 'Release readiness' }],
        statusLabel: 'On track',
        statusTone: 'on-track',
        supportText:
          "Tied to roadmap Value Items; read movement with the metric owner's source data.",
        interpretation:
          'Aircraft Delivery Performance is connected to 2 recent Value Items / 1 upcoming Value Item; use this as roadmap contribution context, not a standalone enterprise KPI claim.',
      },
      {
        metricLabel: 'Material Availability at Start of Work',
        linkedValueItemCount: 2,
        recentValueItemCount: 1,
        upcomingValueItemCount: 1,
        movementLabel: '1 recent Value Item / 1 upcoming Value Item',
        primaryProgramName: 'Material Readiness Visibility',
        linkedPrograms: [{ id: 'program-2', name: 'Material Readiness Visibility' }],
        linkedInitiatives: [{ id: 'initiative-2', name: 'Material readiness' }],
        statusLabel: 'On track',
        statusTone: 'on-track',
        supportText:
          "Tied to roadmap Value Items; read movement with the metric owner's source data.",
        interpretation:
          'Material Availability at Start of Work is connected to 1 recent Value Item / 1 upcoming Value Item; use this as roadmap contribution context, not a standalone enterprise KPI claim.',
      },
    ],
  };
}

describe('PortfolioLandingComponent', () => {
  async function render() {
    await TestBed.configureTestingModule({
      imports: [PortfolioLandingHostComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(PortfolioLandingHostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders a 60-second portfolio briefing without backstage mechanics', async () => {
    const fixture = await render();
    const root = fixture.nativeElement as HTMLElement;
    const text = root.textContent ?? '';

    expect(text).toContain('Portfolio');
    expect(text).toContain('Recent and upcoming incremental value across the portfolio');
    expect(text).toContain('What changed, what is next, and where leadership should focus.');
    expect(
      root.querySelector('.portfolio-hierarchy-hint')?.textContent?.replace(/\s+/g, ''),
    ).toBe('Portfolio>Program>Initiative>ValueItem>KPI/Metric');
    expect(text).toContain('Executive interpretation');
    expect(text).toContain('What landed recently');
    expect(text).toContain('Top recent Value Items');
    expect(text).toContain('What is coming next');
    expect(text).toContain('Top upcoming Value Items');
    expect(text).toContain('Where leadership should focus');
    expect(text).toContain('Decision points before the next review');
    expect(text).toContain('Source-owned KPI / Metric movement');
    expect(text).toContain('Metric relationships supported by Value Items');
    expect(text).toContain('Top KPI / Metric');
    expect(text).not.toContain('ContributionClaim');
    expect(text).not.toContain('EvidenceSignal');
    expect(text).not.toContain('RepairAction');
    expect(text).not.toContain('Contribution claim');
    expect(text).not.toContain('Evidence signal');
    expect(text).not.toContain('Repair queue');
    expect(text).not.toContain('Mapping rule');
    expect(text).not.toContain('Coverage matrix');
    expect(text).not.toContain('Unsupported story');
    expect(text).not.toContain('Forecast needs review');
    expect(root.querySelector('.portfolio-value-card')?.classList.contains('executive-card')).toBe(
      true,
    );
    expect(root.querySelector('.portfolio-value-card .executive-card-eyebrow')?.textContent).toContain(
      'Value Item / Recent',
    );
    expect(root.querySelector('.portfolio-value-card .executive-card-consequence')?.textContent).toContain(
      'Business consequence',
    );
    expect(root.querySelectorAll('.portfolio-program-card')).toHaveLength(2);
    expect(root.querySelectorAll('.portfolio-metric-card')).toHaveLength(2);
  });

  it('keeps executive-rich cards substantial without adding chip-stack clutter', async () => {
    const fixture = await render();
    const root = fixture.nativeElement as HTMLElement;
    const valueCards = Array.from(root.querySelectorAll('.portfolio-value-card'));
    const programCards = Array.from(root.querySelectorAll('.portfolio-program-card'));
    const metricCards = Array.from(root.querySelectorAll('.portfolio-metric-card'));

    expect(valueCards.length).toBeGreaterThanOrEqual(2);
    for (const card of valueCards) {
      expect(card.querySelector('.executive-card-eyebrow')?.textContent).toMatch(
        /Value Item \/ (Recent|Upcoming)/,
      );
      expect(card.querySelector('strong')?.textContent?.trim()).toBeTruthy();
      expect(card.querySelector('.executive-card-business-value')?.textContent).toMatch(/\w+/);
      expect(card.querySelector('.executive-card-consequence')?.textContent).toMatch(
        /business consequence/i,
      );
      expect(card.querySelectorAll('.executive-card-cue').length).toBeLessThanOrEqual(3);
    }

    for (const card of programCards) {
      expect(card.querySelector('.executive-card-eyebrow')?.textContent).toContain('Program /');
      expect(card.querySelector('.executive-card-business-value')?.textContent).toMatch(/\w+/);
      expect(card.querySelector('.executive-card-consequence')?.textContent).toContain(
        'Why it matters',
      );
      expect(card.querySelectorAll('.executive-card-cue').length).toBeLessThanOrEqual(4);
    }

    for (const card of metricCards) {
      expect(card.querySelector('.executive-card-eyebrow')?.textContent).toContain('KPI / Metric');
      expect(card.querySelector('.executive-card-business-value')?.textContent).toContain(
        'Value Item',
      );
      expect(card.querySelector('.executive-card-consequence')?.textContent).toContain(
        'Source-owned read',
      );
    }
  });

  it('keeps program cards focused on mission, value moments, one metric, and one status', async () => {
    const fixture = await render();
    const firstCard = fixture.nativeElement.querySelector('.portfolio-program-card') as HTMLElement;
    const facts = firstCard.querySelectorAll('.portfolio-program-facts div');

    expect(firstCard.textContent).toContain('Production Completion Readiness');
    expect(firstCard.textContent).toContain('Protect aircraft release');
    expect(firstCard.textContent).toContain('Release readiness');
    expect(firstCard.textContent).toContain('Inspection escape prevention');
    expect(firstCard.textContent).toContain('Kit readiness checkpoint');
    expect(firstCard.textContent).toContain('Aircraft Delivery Performance');
    expect(firstCard.textContent).toContain('Needs decision');
    expect(firstCard.textContent).toContain('Decision read');
    expect(firstCard.textContent).toContain(
      'Decide the next leadership action before this Program is used in the review.',
    );
    expect(firstCard.querySelector('.executive-card-eyebrow')?.textContent).toContain(
      'Program / Manufacturing Operations',
    );
    expect(firstCard.querySelector('.executive-card-status')?.textContent).toContain(
      'Needs decision',
    );
    expect(facts).toHaveLength(4);
  });

  it('ties KPI / Metric movement to Value Items without fake ROI or unsupported deltas', async () => {
    const fixture = await render();
    const root = fixture.nativeElement as HTMLElement;
    const firstMetric = root.querySelector('.portfolio-metric-card') as HTMLElement;
    const text = firstMetric.textContent ?? '';

    expect(text).toContain('Aircraft Delivery Performance');
    expect(text).toContain('Linked Value Items');
    expect(text).toContain('Source-owned read');
    expect(text).toContain('2 recent Value Items / 1 upcoming Value Item');
    expect(text).toContain('roadmap contribution context');
    expect(text).not.toMatch(/ROI|delta|baseline/i);
  });

  it('opens value detail through the selected value output', async () => {
    const fixture = await render();
    const host = fixture.componentInstance;
    const firstValue = fixture.nativeElement.querySelector(
      '.portfolio-value-list button',
    ) as HTMLButtonElement;

    firstValue.click();
    fixture.detectChanges();

    expect(host.selectedValue?.id).toBe('recent-1');
  });
});
