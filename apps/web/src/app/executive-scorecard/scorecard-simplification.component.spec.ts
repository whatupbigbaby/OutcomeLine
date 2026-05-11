import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ScorecardPresentationBoardComponent } from './scorecard-presentation-board.component';
import { ScorecardReadinessStripComponent } from './scorecard-readiness-strip.component';
import type {
  ScorecardAttentionItemVm,
  ScorecardBenefitReadinessVm,
  ScorecardKpiRollupVm,
  ScorecardProgramRollupVm,
  ScorecardUpcomingItemVm,
  ScorecardValueItemVm,
} from './executive-scorecard.component';

@Component({
  imports: [ScorecardPresentationBoardComponent, ScorecardReadinessStripComponent],
  template: `
    <ivt-scorecard-readiness-strip [states]="states" />
    <ivt-scorecard-presentation-board
      headline="Recent and upcoming incremental value across the portfolio"
      supportingText="Production blockers closed while supplier shortage and AOG recovery value remains visible."
      dateRangeLabel="May 2025 - May 2029"
      [recentDelivered]="recentDelivered"
      [upcomingMoments]="upcomingMoments"
      [leadershipAttention]="leadershipAttention"
      [programRollups]="programRollups"
      [kpiRollups]="kpiRollups"
    />
  `,
})
class ScorecardSimplificationHostComponent {
  states: ScorecardBenefitReadinessVm[] = [
    {
      key: 'forecasted_value',
      label: 'Upcoming value',
      count: 4,
      description: 'Upcoming value remains clearly forecast-labeled.',
      tone: 'forecast',
    },
    {
      key: 'ready_to_brief',
      label: 'Delivered value',
      count: 3,
      description: 'Evidence-backed proof is ready for leadership.',
      exampleLabel: 'Material readiness recovery',
      tone: 'ready',
    },
    {
      key: 'validation_evidence_needed',
      label: 'Watch value',
      count: 2,
      description: 'Proof is not strong enough for claim language.',
      tone: 'evidence',
    },
    {
      key: 'attention_needed',
      label: 'Needs decision value',
      count: 1,
      description: 'Sponsor action is needed before briefing.',
      tone: 'risk',
    },
  ];

  recentDelivered: ScorecardValueItemVm[] = [
    valueItem('recent-1', 'Inspection escape prevention', 'May 2026'),
    valueItem('recent-2', 'Supplier shortage recovery', 'Apr 2026'),
    valueItem('recent-3', 'Blocked inventory released to build', 'Mar 2026'),
    valueItem('recent-hidden', 'Hidden delivered proof', 'Feb 2026'),
  ];

  upcomingMoments: ScorecardUpcomingItemVm[] = [
    upcomingItem('upcoming-1', 'Kit readiness checkpoint', 'Jun 2026'),
    upcomingItem('upcoming-2', 'AOG spares decision', 'Jul 2026'),
    upcomingItem('upcoming-3', 'Engineering response threshold', 'Aug 2026'),
    upcomingItem('upcoming-hidden', 'Hidden upcoming proof', 'Sep 2026'),
  ];

  leadershipAttention: ScorecardAttentionItemVm[] = [
    attentionItem('attention-1', 'Material forecast needs validation'),
    attentionItem('attention-2', 'Engineering response needs owner'),
    attentionItem('attention-3', 'Supplier commitment needs sponsor'),
    attentionItem('attention-hidden', 'Hidden fourth attention item'),
  ];

  programRollups: ScorecardProgramRollupVm[] = [
    programRollup('program-1', 'Production Completion Readiness'),
    programRollup('program-2', 'Material Readiness Visibility'),
    programRollup('program-3', 'MRO and AOG Service Readiness'),
    programRollup('program-hidden', 'Hidden fourth program'),
  ];

  kpiRollups: ScorecardKpiRollupVm[] = [
    kpiRollup('kpi-1', 'Aircraft release blockers cleared'),
    kpiRollup('kpi-2', 'Supplier shortage exposure'),
    kpiRollup('kpi-3', 'AOG recovery cycle time'),
    kpiRollup('kpi-hidden', 'Hidden fourth metric'),
  ];
}

describe('scorecard simplification display components', () => {
  async function createFixture(options: { emptyBoard?: boolean } = {}) {
    await TestBed.configureTestingModule({
      imports: [ScorecardSimplificationHostComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(ScorecardSimplificationHostComponent);
    if (options.emptyBoard) {
      const host = fixture.componentInstance;
      host.recentDelivered = [];
      host.upcomingMoments = [];
      host.leadershipAttention = [];
      host.programRollups = [];
      host.kpiRollups = [];
    }
    fixture.detectChanges();
    return fixture;
  }

  it('renders the four executive readiness states without claim mechanics', async () => {
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.benefit-readiness-strip article')).toHaveLength(4);
    expect(root.textContent).toContain('Upcoming value');
    expect(root.textContent).toContain('Delivered value');
    expect(root.textContent).toContain('Watch value');
    expect(root.textContent).toContain('Needs decision value');
    expect(root.textContent).not.toContain('ContributionClaim');
    expect(root.textContent).not.toContain('EvidenceSignal');
    expect(root.textContent).not.toContain('RepairAction');
  });

  it('caps presentation slide content to executive-readable samples', async () => {
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.recent-value-card .presentation-board-list li')).toHaveLength(3);
    expect(root.querySelectorAll('.upcoming-value-card .presentation-board-list li')).toHaveLength(
      3,
    );
    expect(root.querySelectorAll('.attention-value-card .presentation-board-list li')).toHaveLength(
      3,
    );
    expect(root.querySelectorAll('.presentation-kpi-card .presentation-board-list li')).toHaveLength(
      3,
    );
    expect(root.textContent).not.toContain('Hidden delivered proof');
    expect(root.textContent).not.toContain('Hidden upcoming proof');
    expect(root.textContent).not.toContain('Hidden fourth attention item');
    expect(root.textContent).not.toContain('Hidden fourth program');
    expect(root.textContent).not.toContain('Hidden fourth metric');
  });

  it('keeps empty states explicit when no proof is in the current view', async () => {
    const fixture = await createFixture({ emptyBoard: true });
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('No recent Value Items yet');
    expect(root.textContent).toContain('No upcoming Value Items yet');
    expect(root.textContent).toContain('No immediate leadership decision');
    expect(root.textContent).toContain('No roadmap value linked yet');
    expect(root.textContent).toContain('Next: Add a delivered Value Item or widen the recent window.');
  });
});

function valueItem(id: string, title: string, dateLabel: string): ScorecardValueItemVm {
  return {
    id,
    title,
    programName: 'Production Completion Readiness',
    dateLabel,
    summary: `${title} improves the executive value story.`,
  };
}

function upcomingItem(id: string, title: string, dateLabel: string): ScorecardUpcomingItemVm {
  return {
    id,
    title,
    programName: 'Material Readiness Visibility',
    dateLabel,
    summary: `${title} remains forecast-labeled until proof lands.`,
  };
}

function attentionItem(id: string, title: string): ScorecardAttentionItemVm {
  return {
    id,
    title,
    programName: 'Manufacturing Engineering Response',
    severityBand: 'high',
    reasonLabel: 'Needs decision',
    riskSummary: 'Leadership action is needed before the next readout.',
    neededAction: 'Assign owner and attach source evidence.',
  };
}

function programRollup(id: string, programName: string): ScorecardProgramRollupVm {
  return {
    programId: id,
    programName,
    realizedLabel: '2 delivered',
    forecastLabel: '3 forecast',
    atRiskLabel: '1 watch',
    valueSignalLabel: 'Recent proof',
    confidenceLabel: 'Medium confidence',
    topOutcomeLabel: 'Schedule protection',
    executiveCue: 'Watch near-term proof.',
    healthBand: 'watch',
    healthLabel: 'Watch',
    healthReason: 'One proof point needs evidence.',
  };
}

function kpiRollup(id: string, kpiName: string): ScorecardKpiRollupVm {
  return {
    kpiId: id,
    kpiName,
    businessCapabilityLabel: 'Manufacturing flow',
    executiveFamily: 'Manufacturing flow',
    operationalDomain: 'program outcome',
    measureCategory: 'source-owned business outcome metric',
    metricDisplayValue: 'Source-owned measure',
    unitLabel: 'System of Record: MES / ERP',
    deltaLabel: 'Snapshot: operating review',
    trendDirection: 'flat',
    evidenceLabel: 'Operational proof',
    evidenceStrengthLabel: 'moderate evidence',
    confidenceLabel: 'medium confidence',
    statusMixLabel: '1 delivered / 1 forecast / 0 at risk',
    proofTypeMixLabel: 'operational proof',
    attributionMixLabel: 'contributing attribution',
    realizationStatusLabel: '1 delivered / 1 forecast / 0 at risk',
    leadershipInterpretation: `${kpiName} is influenced by linked Value Items; source systems own baseline movement.`,
    primaryContributionThemes: ['Risk reduction'],
    claimsNeedingReviewLabel: '0 value stories needing review',
    contributingProgramsLabel: '1 programs',
    contributingInitiativesLabel: '1 initiatives',
    contributingValueItemsLabel: '2 proof points',
    supportingKpis: [],
    linkedValueItemsLabel: '2 linked outcomes',
    impactLabel: '6 normalized value signal',
    realizedLabel: '1 delivered',
    forecastLabel: '1 forecast',
    atRiskLabel: '0 at risk',
    sortValue: 6,
  };
}
