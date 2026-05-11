import { describe, expect, it } from 'vitest';
import type {
  TimelineMarker,
  TimelineResponse,
  ValueItemContributionClaim,
} from '@value-trak/types';
import {
  evidenceSignal,
  parentInitiative,
  parentValueMarker,
  program,
  scheduleContributionClaim,
  shortageWarningKpi,
} from '../testing/value-trak-test-fixtures';
import { buildExecutiveTimelineBriefingViewModel } from './executive-timeline-briefing-view-model';
import { buildPresentationTimelineViewModel } from './presentation-timeline-view-model';

describe('executive timeline briefing view model', () => {
  it('publishes only the curated slide story after presentation budgets are applied', () => {
    const source = buildPresentationTimelineViewModel({
      timeline: timelineResponse([
        timelineMarker('delivered-proof', 'Delivered supplier recovery', '2026-04-10', 9.1, {
          timing: 'recent',
          contributionClaims: [claim('delivered-proof', 'validated', 'high')],
        }),
        timelineMarker('upcoming-value', 'Forecast shortage protection', '2026-06-12', 8.6, {
          timing: 'upcoming',
          contributionClaims: [claim('upcoming-value', 'forecasted', 'medium')],
        }),
        timelineMarker('attention-value', 'Supplier commitment needs decision', '2026-07-12', 8.2, {
          timing: 'upcoming',
          confidenceLevel: 'low',
          contributionClaims: [claim('attention-value', 'at_risk', 'low')],
        }),
        timelineMarker('lower-priority', 'Lower priority follow-up', '2026-10-12', 4.5, {
          timing: 'upcoming',
          contributionClaims: [claim('lower-priority', 'forecasted', 'medium')],
        }),
      ]),
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      maxInitiativeRows: 1,
      maxValueCardsPerInitiative: 2,
      generatedAt: '2026-05-03',
    });

    const briefing = buildExecutiveTimelineBriefingViewModel(source);
    const group = briefing.programStoryGroups[0];
    const row = group.rows[0];

    expect((briefing as { programGroups?: unknown }).programGroups).toBeUndefined();
    expect((briefing as { visibleProgramGroups?: unknown }).visibleProgramGroups).toBeUndefined();
    expect((briefing as { visibleInitiativeRows?: unknown }).visibleInitiativeRows).toBeUndefined();
    expect((row as { valueCards?: unknown }).valueCards).toBeUndefined();
    expect((row as { visibleValueCards?: unknown }).visibleValueCards).toBeUndefined();
    expect(row.primaryMetricLabel).toBe(shortageWarningKpi.kpiName);
    expect(row.selectedValueCards).toHaveLength(2);
    expect(row.valueCardCount).toBe(row.selectedValueCards.length);
    expect(briefing.selectedValueCards).toEqual(row.selectedValueCards);
    expect(group.summary.valueItemCount).toBe(row.selectedValueCards.length);
    expect(group.summary.deliveredCount).toBeLessThanOrEqual(row.selectedValueCards.length);
    expect(briefing.omittedSummary.hiddenValueItemCount).toBeGreaterThan(0);
  });

  it('carries the executive headline, highlight cards, budget, and export metadata', () => {
    const source = buildPresentationTimelineViewModel({
      timeline: timelineResponse([
        timelineMarker('delivered-proof', 'Delivered material visibility', '2026-04-10', 8.9, {
          timing: 'recent',
          contributionClaims: [claim('delivered-proof', 'validated', 'high')],
        }),
        timelineMarker('upcoming-value', 'Near-term supplier readiness', '2026-06-12', 8.4, {
          timing: 'upcoming',
          contributionClaims: [claim('upcoming-value', 'forecasted', 'medium')],
        }),
      ]),
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    const briefing = buildExecutiveTimelineBriefingViewModel(source);

    expect(briefing.briefingTitle).toContain('Value Timeline');
    expect(briefing.portfolioPreset).toBe('supply-chain');
    expect(briefing.portfolioPresetLabel).toBe('Supply Chain');
    expect(briefing.horizon).toBe('annual');
    expect(briefing.storyHeadline).toContain('Recently delivered for supply chain:');
    expect(briefing.recentDeliveredHighlight.id).toBe('recently-delivered');
    expect(briefing.nearTermValueHighlight.id).toBe('coming-next');
    expect(briefing.sponsorAttentionHighlight.id).toBe('decision-needed');
    expect(briefing.headerMetricCards).toHaveLength(3);
    expect(briefing.budget.maxHeaderMetricCards).toBe(3);
    expect(briefing.exportMetadata.screenshotSafe).toBe(true);
    expect(briefing.exportMetadata.generatedAt).toContain('2026-05-03');
  });

  it('publishes a slide-level finance review caveat from visible cards', () => {
    const source = buildPresentationTimelineViewModel({
      timeline: timelineResponse([
        timelineMarker(
          'working-capital-review',
          'Working capital release forecast needs finance validation',
          '2026-06-12',
          8.6,
          {
            outcomeStatement:
              'Finance and inventory teams review inventory exposure before treating working-capital release as realized.',
            valueCategoryName: 'Inventory and Spare Parts Optimization',
            contributionClaims: [
              claim('working-capital-review', 'forecasted', 'medium', {
                claimSummary:
                  'Forecast capital release from inventory exposure; Finance validation pending.',
                valueHypothesis:
                  'Inventory buffers may release working capital after Finance validates actual release.',
              }),
            ],
          },
        ),
      ]),
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    const briefing = buildExecutiveTimelineBriefingViewModel(source);

    expect(briefing.selectedValueCards[0]).toMatchObject({
      statusLabel: 'Finance review',
    });
    expect(briefing.summary.financeReviewValueCardCount).toBe(1);
    expect(briefing.summary.financeReviewFooterNote).toBe(
      'Finance review: forecast savings or capital release need Finance validation.',
    );
  });

  it('publishes a slide-level supplier source-proof caveat from visible cards', () => {
    const source = buildPresentationTimelineViewModel({
      timeline: timelineResponse([
        timelineMarker(
          'supplier-source-proof-gap',
          'Supplier recovery needs source proof',
          '2026-06-12',
          8.6,
          {
            outcomeStatement:
              'Supplier recovery teams can brief shortage risk once Supplier Portal, ASN, or ERP confirmation is attached.',
            technicalInputSummary:
              'Supplier commitment and ASN recovery forecast still needs source proof before the executive review.',
            valueCategoryName: 'Supply Chain Performance',
            contributionClaims: [
              claim('supplier-source-proof-gap', 'forecasted', 'medium', {
                claimSummary:
                  'Supplier recovery remains forecast until source proof confirms supplier commitment movement.',
                evidenceSignalIds: ['evidence-supplier-source-proof-gap'],
                evidenceSignals: [
                  {
                    ...evidenceSignal,
                    id: 'evidence-supplier-source-proof-gap',
                    signalName: 'Manual supplier commitment review',
                    signalSummary:
                      'Supplier commitment review is not yet confirmed by Supplier Portal, ASN, or ERP proof.',
                    sourceLabel: 'Manual Review',
                    sourceSystem: 'Manual Review',
                  },
                ],
              }),
            ],
          },
        ),
      ]),
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    const briefing = buildExecutiveTimelineBriefingViewModel(source);

    expect(briefing.selectedValueCards[0]).toMatchObject({
      statusLabel: 'Source proof',
      sourceProofCaveatLabel: 'Supplier Portal / ASN / ERP confirmation needed',
    });
    expect(briefing.summary.sourceProofValueCardCount).toBe(1);
    expect(briefing.summary.sourceProofFooterNote).toBe(
      'Source proof: 1 visible supplier/material value moment needs Supplier Portal / ASN / ERP confirmation before briefing.',
    );
  });

  it('publishes a slide-level factory-machine source-proof caveat from visible cards', () => {
    const source = buildPresentationTimelineViewModel({
      timeline: timelineResponse([
        timelineMarker(
          'machine-source-proof-gap',
          'Machine capacity needs source proof',
          '2026-06-12',
          8.7,
          {
            outcomeStatement:
              'Operations leaders can brief constrained machine capacity once Machine Telemetry, CMMS, or maintenance work-order proof confirms the forecast.',
            technicalInputSummary:
              'OEE and downtime forecast still needs source proof before the executive review.',
            valueCategoryName: 'Manufacturing Performance',
            beneficiaryType: 'manufacturing',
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
            contributionClaims: [
              claim('machine-source-proof-gap', 'forecasted', 'medium', {
                claimSummary:
                  'Machine capacity story remains forecast until source proof confirms OEE and downtime movement.',
                valueHypothesis:
                  'Improving critical machine connectivity should support OEE and unplanned downtime over the review horizon.',
                leadershipInterpretation:
                  'Treat this as factory-machine readiness contribution evidence until CMMS or Machine Telemetry confirms the movement.',
                evidenceSignalIds: ['evidence-machine-source-proof-gap'],
                evidenceSignals: [
                  {
                    ...evidenceSignal,
                    id: 'evidence-machine-source-proof-gap',
                    signalName: 'Manual OEE readiness review',
                    signalSummary:
                      'Machine capacity review is not yet confirmed by Machine Telemetry, CMMS, or maintenance work-order proof.',
                    sourceLabel: 'Manual Review',
                    sourceSystem: 'Manual Review',
                  },
                ],
              }),
            ],
          },
        ),
      ]),
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      generatedAt: '2026-05-03',
    });

    const briefing = buildExecutiveTimelineBriefingViewModel(source);

    expect(briefing.selectedValueCards[0]).toMatchObject({
      statusLabel: 'Source proof',
      sourceProofCaveatLabel:
        'Machine Telemetry / CMMS / Maintenance Work Order confirmation needed',
    });
    expect(briefing.summary.sourceProofValueCardCount).toBe(1);
    expect(briefing.summary.sourceProofFooterNote).toBe(
      'Source proof: 1 visible factory-machine value moment needs Machine Telemetry / CMMS / Maintenance Work Order confirmation before briefing.',
    );
  });
});

function timelineResponse(markers: TimelineMarker[]): TimelineResponse {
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
        initiatives: [
          {
            ...parentInitiative,
            valueMarkers: markers,
            valueItemCount: markers.length,
            averageImpactScore:
              markers.reduce((total, marker) => total + marker.impactScore, 0) / markers.length,
          },
        ],
        valueItemCount: markers.length,
        averageImpactScore:
          markers.reduce((total, marker) => total + marker.impactScore, 0) / markers.length,
      },
    ],
  };
}

function timelineMarker(
  id: string,
  title: string,
  startDate: string,
  impactScore: number,
  overrides: Partial<TimelineMarker> = {},
): TimelineMarker {
  return {
    ...parentValueMarker,
    id,
    title,
    outcomeStatement: `${title} protects material readiness decisions.`,
    startDate,
    impactScore,
    timing: startDate <= '2026-05-03' ? 'recent' : 'upcoming',
    updatedAt: `${startDate}T00:00:00.000Z`,
    ...overrides,
  };
}

function claim(
  valueItemId: string,
  realizationStatus: ValueItemContributionClaim['realizationStatus'],
  confidence: ValueItemContributionClaim['confidence'],
  overrides: Partial<ValueItemContributionClaim> = {},
): ValueItemContributionClaim {
  return {
    ...scheduleContributionClaim,
    id: `claim-${valueItemId}`,
    valueItemId,
    realizationStatus,
    confidence,
    evidenceSignalIds: [evidenceSignal.id],
    evidenceSignals: [evidenceSignal],
    ...overrides,
  };
}
