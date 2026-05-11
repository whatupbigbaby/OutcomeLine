import { describe, expect, it } from 'vitest';
import type {
  IncrementalValueItem,
  Initiative,
  Kpi,
  Program,
  UserSummary,
} from '@value-trak/types';
import {
  buildExecutiveInitiativeCard,
  buildExecutiveKpiMetricSummaries,
  buildExecutivePortfolioSummary,
  buildExecutiveProgramCard,
  buildExecutiveTimelineRow,
  buildExecutiveValueItemCard,
} from './executive-briefing-view-model';

const user: UserSummary = {
  id: 'user-1',
  email: 'value.owner@example.com',
  displayName: 'Value Owner',
  roles: ['contributor'],
  isActive: true,
};

const program: Program = {
  id: 'program-release',
  name: 'Production Completion Readiness',
  objective: 'Protect aircraft release by exposing completion blockers before final review.',
  description: 'Manufacturing leaders can see release readiness by Program and Initiative.',
  businessAreaId: 'ba-manufacturing',
  sponsorName: 'VP Manufacturing',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
};

const initiative: Initiative = {
  id: 'initiative-release',
  programId: program.id,
  title: 'Final Assembly Release Readiness',
  shortTitle: 'Release Readiness',
  description: 'Reduce aircraft release surprises before final assembly review.',
  initiativeType: 'transformation',
  status: 'in_progress',
  businessAreaId: 'ba-manufacturing',
  owner: user,
  sponsorName: 'VP Manufacturing',
  beneficiarySummary: 'Manufacturing leaders can see release blockers before aircraft handoff.',
  startDate: '2026-02-01',
  endDate: '2026-10-31',
  valueItemCount: 2,
  averageImpactScore: 7.6,
};

const kpi: Kpi = {
  id: 'kpi-release',
  kpiKey: 'aircraft_release_readiness',
  kpiName: 'Aircraft Release Readiness',
  description: 'Source-owned release readiness signal.',
};

function valueItem(overrides: Partial<IncrementalValueItem> = {}): IncrementalValueItem {
  return {
    id: overrides.id ?? 'value-release-1',
    initiativeId: overrides.initiativeId ?? initiative.id,
    valueCategoryId: 'cat-readiness',
    title: overrides.title ?? 'Release blocker review adopted',
    outcomeStatement:
      overrides.outcomeStatement ??
      'Manufacturing leaders can see completion blockers before aircraft handoff.',
    impactScore: overrides.impactScore ?? 7.5,
    impactLabel: overrides.impactLabel ?? 'High impact',
    quantificationType: overrides.quantificationType ?? 'directional',
    confidenceLevel: overrides.confidenceLevel ?? 'medium',
    startDate: overrides.startDate ?? '2026-04-20',
    endDate: overrides.endDate ?? null,
    isPointInTime: overrides.isPointInTime ?? true,
    evidenceSummary: overrides.evidenceSummary,
    notes: overrides.notes,
    kpiIds: overrides.kpiIds ?? [kpi.id],
    linkedKPIs: overrides.linkedKPIs ?? [kpi],
    contributionClaims: overrides.contributionClaims,
    initiative: overrides.initiative ?? initiative,
    createdBy: overrides.createdBy ?? user,
    updatedAt: overrides.updatedAt ?? '2026-04-21',
  };
}

describe('executive briefing view models', () => {
  it('maps raw value items into briefing cards without raw governance structures', () => {
    const card = buildExecutiveValueItemCard(valueItem(), {
      programs: [program],
      initiatives: [initiative],
      kpis: [kpi],
    });

    expect(card).toMatchObject({
      title: 'Release blocker review adopted',
      parentProgramName: 'Production Completion Readiness',
      parentInitiativeName: 'Final Assembly Release Readiness',
      hierarchyLabel: 'Production Completion Readiness / Final Assembly Release Readiness',
      businessValueStatement:
        'Manufacturing leaders can see completion blockers before aircraft handoff.',
      kpiMetricLabel: 'Aircraft Release Readiness',
      kpiMetricCueLabel: 'Aircraft Release Readiness',
      timingLabel: 'Recent',
      timingStatusLabel: 'Delivered Apr 20',
      statusLabel: 'Delivered',
      whyItMatters:
        'Protects aircraft release by exposing completion blockers before final review.',
      hasBusinessValueStatement: true,
      hasKpiMetric: true,
      hasInitiativeContext: true,
      hasProgramContext: true,
    });
    expect('contributionClaims' in card).toBe(false);
    expect('evidenceSummary' in card).toBe(false);
  });

  it('gives Value Item cards actionable missing-link fallbacks without exposing governance data', () => {
    const card = buildExecutiveValueItemCard({
      ...valueItem({
        title: '',
        outcomeStatement: '',
        startDate: '',
        kpiIds: [],
        linkedKPIs: [],
        contributionClaims: [],
      }),
      initiative: undefined,
      initiativeId: '',
    });

    expect(card).toMatchObject({
      title: 'Value Item title needed',
      parentProgramName: 'Program link needed',
      parentInitiativeName: 'Initiative link needed',
      hierarchyLabel: 'Program link needed / Initiative link needed',
      businessValueStatement: 'Business value statement needed before this Value Item is briefed.',
      kpiMetricLabel: 'KPI / Metric link pending',
      kpiMetricCueLabel: 'KPI / Metric link needed',
      dateLabel: 'Date unclear',
      timingStatusLabel: 'Upcoming date unclear',
      statusLabel: 'Missing value link',
      hasBusinessValueStatement: false,
      hasKpiMetric: false,
      hasInitiativeContext: false,
      hasProgramContext: false,
    });
    expect('contributionClaims' in card).toBe(false);
    expect('evidenceSummary' in card).toBe(false);
  });

  it('builds Program and Initiative cards around hierarchy, value timing, and KPI / Metric', () => {
    const recent = valueItem();
    const upcoming = valueItem({
      id: 'value-release-2',
      title: 'Upcoming release gate review',
      startDate: '2026-06-10',
    });

    const programCard = buildExecutiveProgramCard({
      program,
      initiatives: [initiative],
      valueItems: [recent, upcoming],
      recentValueItems: [recent],
      upcomingValueItems: [upcoming],
      businessArea: {
        id: 'ba-manufacturing',
        name: 'Manufacturing Operations',
        code: 'MFG',
        description: 'Production completion and release readiness.',
      },
      kpis: [kpi],
      today: '2026-05-08',
    });
    const initiativeCard = buildExecutiveInitiativeCard({
      initiative,
      program,
      valueItems: [recent, upcoming],
      kpis: [kpi],
      today: '2026-05-08',
    });

    expect(programCard).toMatchObject({
      programName: 'Production Completion Readiness',
      recentValueItemCount: 1,
      upcomingValueItemCount: 1,
      topMetricLabel: 'Aircraft Release Readiness',
      initiativeCount: 1,
      topActiveInitiativeName: 'Release Readiness',
      recentValueStory: 'Release blocker review adopted (Apr 20)',
      nextValueStory: 'Upcoming release gate review (Jun 10)',
      whyItMatters:
        'Protects aircraft release by exposing completion blockers before final review.',
    });
    expect(initiativeCard).toMatchObject({
      initiativeName: 'Final Assembly Release Readiness',
      parentProgramName: 'Production Completion Readiness',
      recentValueItemCount: 1,
      upcomingValueItemCount: 1,
      kpiMetricLabel: 'Aircraft Release Readiness',
      whyItMatters:
        'Protects aircraft release by exposing completion blockers before final review.',
      nextValueMoment: 'Upcoming release gate review expected Jun 10',
    });
  });

  it('builds Portfolio summary and KPI / Metric summaries from simple card models', () => {
    const recent = valueItem();
    const upcoming = valueItem({
      id: 'value-release-2',
      title: 'Upcoming release gate review',
      startDate: '2026-06-10',
    });
    const portfolio = buildExecutivePortfolioSummary({
      valueItems: [recent, upcoming],
      recentValueItems: [recent],
      upcomingValueItems: [upcoming],
      programs: [program],
      initiatives: [initiative],
      kpis: [kpi],
      dateRangeLabel: 'Apr 2026 to Jun 2026',
      today: '2026-05-08',
    });
    const metric = buildExecutiveKpiMetricSummaries({
      valueItems: [recent, upcoming],
      programs: [program],
      initiatives: [initiative],
      kpis: [kpi],
      today: '2026-05-08',
    })[0];

    expect(portfolio.headline).toBe('1 Value Item delivered recently; 1 Value Item coming next.');
    expect(portfolio.recentDelivered[0].businessValueStatement).toContain('completion blockers');
    expect(portfolio.metricSummaries[0].metricLabel).toBe('Aircraft Release Readiness');
    expect(metric).toMatchObject({
      metricLabel: 'Aircraft Release Readiness',
      linkedValueItemCount: 2,
      recentValueItemCount: 1,
      upcomingValueItemCount: 1,
      primaryProgramName: 'Production Completion Readiness',
      statusLabel: 'On track',
      interpretation:
        'Aircraft Release Readiness is connected to 1 recent Value Item / 1 upcoming Value Item; use this as roadmap contribution context, not a standalone enterprise KPI claim.',
    });
  });

  it('builds Timeline row and marker models that expose only the briefing fields', () => {
    const marker = {
      id: 'marker-release',
      title: 'Release blocker review adopted',
      outcomeStatement: 'Manufacturing leaders can see completion blockers before handoff.',
      startDate: '2026-04-20',
      impactScore: 7.5,
      impactLabel: 'High impact' as const,
      valueCategoryId: 'cat-readiness',
      valueCategoryName: 'Operational readiness',
      kpis: [kpi],
      timing: 'recent' as const,
    };
    const row = buildExecutiveTimelineRow({
      program,
      initiative,
      markers: [marker],
    });

    expect(row).toMatchObject({
      program: { id: program.id, name: 'Production Completion Readiness' },
      initiative: { id: initiative.id, name: 'Release Readiness' },
      recentValueItemCount: 1,
      kpiMetricLabel: 'Aircraft Release Readiness',
      statusLabel: 'Delivered',
    });
    expect(row.markers[0]).toMatchObject({
      markerId: 'marker-release',
      businessValueStatement: 'Manufacturing leaders can see completion blockers before handoff.',
      kpiMetricLabel: 'Aircraft Release Readiness',
      timingLabel: 'Recent',
    });
    expect('kpis' in row.markers[0]).toBe(false);
    expect('contributionClaims' in row.markers[0]).toBe(false);
  });
});
