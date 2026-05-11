import { describe, expect, it } from 'vitest';
import type {
  TimelineMarker,
  TimelineResponse,
  ValueItemContributionClaim,
} from '@value-trak/types';
import {
  businessArea,
  evidenceSignal,
  parentInitiative,
  parentValueMarker,
  program,
  scheduleContributionClaim,
  shortageWarningKpi,
  valueCategory,
} from '../testing/value-trak-test-fixtures';
import {
  buildPresentationTimelinePresetScope,
  buildPresentationTimelineViewModel,
  parsePresentationTimelineDensity,
  parsePresentationTimelinePortfolioPreset,
  parsePresentationTimelineValueFocus,
  presentationGroupedValueMomentCopy,
  resolvePresentationTimelineFilters,
  resolvePresentationTimelineConfiguration,
  scorePresentationTimelinePresetMatch,
  type PresentationTimelineValueCard,
} from './presentation-timeline-view-model';

describe('presentation timeline view model', () => {
  it('maps timeline markers into presentation value cards and executive summaries', () => {
    const delivered = timelineMarker(
      'delivered-value',
      'Delivered supplier recovery',
      '2026-04-15',
      8.6,
      {
        timing: 'recent',
        contributionClaims: [claim('delivered-value', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker(
      'upcoming-value',
      'Forecasted shortage protection',
      '2026-06-15',
      7.4,
      {
        timing: 'upcoming',
        contributionClaims: [claim('upcoming-value', 'forecasted', 'medium')],
      },
    );
    const atRisk = timelineMarker(
      'at-risk-value',
      'Supplier commitment at risk',
      '2026-05-20',
      6.9,
      {
        confidenceLevel: 'low',
        contributionClaims: [claim('at-risk-value', 'at_risk', 'low')],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [delivered, upcoming, atRisk],
        valueItemCount: 3,
        averageImpactScore: 7.6,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      businessAreas: [businessArea],
      programs: [program],
      categories: [valueCategory],
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    const cards = viewModel.programGroups[0].rows[0].valueCards;
    const visibleGroup = viewModel.visibleProgramGroups[0];
    expect(viewModel.selectedPortfolioPreset).toBe('supply-chain');
    expect(viewModel.selectedDateHorizon).toBe('annual');
    expect(visibleGroup).toMatchObject({
      programName: program.name,
      businessTheme: program.objective,
    });
    expect(visibleGroup.rows[0]).toMatchObject({
      initiativeDisplayName: parentInitiative.shortTitle,
      businessOutcome: expect.stringContaining('Delivered supplier recovery'),
      primaryMetricLabel: shortageWarningKpi.kpiName,
      attentionSignal: { label: 'Needs decision', tone: 'at-risk' },
      summary: {
        deliveredCount: 1,
        upcomingCount: 1,
        attentionNeededCount: 3,
      },
    });
    expect(visibleGroup.summary).toMatchObject({
      deliveredCount: 1,
      upcomingCount: 1,
      attentionNeededCount: 3,
      healthLabel: 'Needs decision',
      healthTone: 'at-risk',
    });
    expect(cards.map((card) => card.status)).toEqual(['delivered', 'needsValidation', 'atRisk']);
    expect(cards[0]).toMatchObject({
      id: 'delivered-value',
      valueScore: 8.6,
      valueScoreLabel: '8.6',
      programId: program.id,
      initiativeId: parentInitiative.id,
      compactDisplayLabel: 'Delivered 8.6',
    });
    expect(cards[1].businessValue).toContain('Forecasted shortage protection');
    expect(cards[1].kpiTags).toEqual([shortageWarningKpi.kpiName]);
    expect(viewModel.summary.overallValueCounts).toContainEqual({
      id: 'at-risk',
      label: 'Needs decision',
      count: 0,
    });
    expect(viewModel.summary.hiddenValueItemCount).toBeGreaterThan(0);
    expect(viewModel.summary.recentDeliveredValueSummary).toContain('Delivered supplier recovery');
    expect(viewModel.summary.nearTermUpcomingValueSummary).toContain(
      'Forecasted shortage protection',
    );
    expect(viewModel.summary.sponsorAttentionSummary).toContain(
      'Supply-chain value moments need attention',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Recently delivered for supply chain: Delivered supplier recovery',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Near-term supply value: Forecasted shortage protection',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain('Supply attention:');
    expect(viewModel.summary.callouts[0]).toMatchObject({
      id: 'recently-delivered',
      label: 'Recent Supply Value',
      count: 1,
      countLabel: '1 value moment',
      readinessLabel: 'On track',
    });
    expect(viewModel.summary.callouts[2].detail).not.toContain('claim');
    expect(viewModel.exportMetadata.screenshotSafe).toBe(true);
  });

  it('maps existing Impact Index into a one-decimal 1.0-10.0 presentation badge score', () => {
    const lowDisplayScore = timelineMarker(
      'low-display-score',
      'Low source score still receives a readable badge',
      '2026-04-15',
      0.2,
      { contributionClaims: [claim('low-display-score', 'validated', 'medium')] },
    );
    const highDisplayScore = timelineMarker(
      'high-display-score',
      'High source score is capped for badge display',
      '2026-06-15',
      10.8,
      { contributionClaims: [claim('high-display-score', 'forecasted', 'medium')] },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [lowDisplayScore, highDisplayScore],
        valueItemCount: 2,
        averageImpactScore: 5.5,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      generatedAt: '2026-05-03',
    });

    const cards = viewModel.programGroups[0].rows[0].valueCards;
    const lowCard = cards.find((card) => card.id === 'low-display-score');
    const highCard = cards.find((card) => card.id === 'high-display-score');

    expect(lowCard).toMatchObject({
      valueScore: 1,
      valueScoreLabel: '1.0',
      compactDisplayLabel: 'Delivered 1.0',
    });
    expect(highCard).toMatchObject({
      valueScore: 10,
      valueScoreLabel: '10.0',
      compactDisplayLabel: 'Watch',
    });
    expect(`${lowCard?.businessValue} ${highCard?.businessValue}`).not.toMatch(/ROI|KPI delta/i);
  });

  it('classifies visible cards into recent delivered, near-term upcoming, and sponsor attention windows', () => {
    const oldDelivered = timelineMarker(
      'old-delivered',
      'Prior delivered proof outside lookback',
      '2025-12-15',
      5.2,
      {
        timing: 'recent',
        contributionClaims: [claim('old-delivered', 'validated', 'medium')],
      },
    );
    const recentDelivered = timelineMarker(
      'recent-delivered-window',
      'Recent material recovery delivered',
      '2026-04-15',
      6.8,
      {
        timing: 'recent',
        contributionClaims: [claim('recent-delivered-window', 'validated', 'medium')],
      },
    );
    const nearTermUpcoming = timelineMarker(
      'near-term-window',
      'Near-term supplier protection',
      '2026-06-15',
      7.1,
      {
        timing: 'upcoming',
        contributionClaims: [claim('near-term-window', 'forecasted', 'medium')],
      },
    );
    const attention = timelineMarker(
      'attention-window',
      'Supplier recovery blocked',
      '2026-07-10',
      8.7,
      {
        confidenceLevel: 'low',
        contributionClaims: [claim('attention-window', 'at_risk', 'low')],
      },
    );
    const filters = resolvePresentationTimelineFilters(
      {},
      'annual',
      { get: () => null },
      '2026-05-03',
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [oldDelivered, recentDelivered, nearTermUpcoming, attention],
        valueItemCount: 4,
        averageImpactScore: 7,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters,
      selectedDateHorizon: 'annual',
      generatedAt: '2026-05-03',
    });

    const row = viewModel.visibleInitiativeRows[0];
    const cardsById = new Map(row.valueCards.map((card) => [card.id, card]));

    expect(viewModel.filterState.selectionWindow).toMatchObject({
      recentStartDate: '2026-01-01',
      recentEndDate: '2026-05-03',
      upcomingStartDate: '2026-05-04',
      upcomingEndDate: '2026-09-30',
    });
    expect(cardsById.get('old-delivered')?.selectionRoles).not.toContain('recent-delivered');
    expect(cardsById.get('old-delivered')?.selectionRoles).toContain('sponsor-attention');
    expect(cardsById.get('recent-delivered-window')?.selectionRoles).toContain('recent-delivered');
    expect(cardsById.get('recent-delivered-window')?.primarySelectionRole).toBe('recent-delivered');
    expect(cardsById.get('near-term-window')?.selectionRoles).toContain('near-term-upcoming');
    expect(cardsById.get('attention-window')?.selectionRoles).toEqual(
      expect.arrayContaining(['sponsor-attention']),
    );
    expect(viewModel.summary.callouts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'recently-delivered',
          count: 1,
          title: 'Recent material recovery delivered',
        }),
        expect.objectContaining({
          id: 'coming-next',
          count: 0,
        }),
        expect.objectContaining({
          id: 'decision-needed',
          count: 2,
          title: 'Supplier recovery blocked',
          readinessLabel: 'Needs decision',
        }),
      ]),
    );
    expect(viewModel.summary.deliveredCount).toBe(1);
    expect(viewModel.summary.upcomingCount).toBe(0);
    expect(viewModel.summary.sponsorAttentionCount).toBeGreaterThanOrEqual(1);
  });

  it('keeps header summary counts aligned to the rendered presentation view model cards', () => {
    const delivered = timelineMarker(
      'summary-delivered',
      'Delivered material readiness proof',
      '2026-04-15',
      8.2,
      {
        timing: 'recent',
        contributionClaims: [claim('summary-delivered', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker(
      'summary-upcoming',
      'Upcoming supplier recovery proof',
      '2026-06-15',
      8.4,
      {
        timing: 'upcoming',
        contributionClaims: [claim('summary-upcoming', 'forecasted', 'medium')],
      },
    );
    const attention = timelineMarker(
      'summary-attention',
      'Sponsor path needed for shortage recovery',
      '2026-07-01',
      8.9,
      {
        timing: 'upcoming',
        confidenceLevel: 'low',
        contributionClaims: [claim('summary-attention', 'at_risk', 'low')],
      },
    );
    const validation = timelineMarker(
      'summary-validation',
      'Validation needed for forecasted part availability',
      '2026-07-15',
      7.8,
      {
        timing: 'upcoming',
        contributionClaims: [],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [delivered, upcoming, attention, validation],
        valueItemCount: 4,
        averageImpactScore: 8.3,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedValueFocus: [
        'recent-delivered',
        'near-term-upcoming',
        'sponsor-attention',
        'needs-validation',
      ],
      generatedAt: '2026-05-03',
    });
    const renderedCards = viewModel.visibleInitiativeRows.flatMap((row) => row.visibleValueCards);

    expect(viewModel.summary.visibleValueItemCount).toBe(renderedCards.length);
    expect(viewModel.summary.deliveredCount).toBe(
      countCardsByRole(renderedCards, 'recent-delivered'),
    );
    expect(viewModel.summary.upcomingCount).toBe(
      countCardsByRole(renderedCards, 'near-term-upcoming'),
    );
    expect(viewModel.summary.sponsorAttentionCount).toBe(
      countCardsByRole(renderedCards, 'sponsor-attention'),
    );
    expect(viewModel.summary.needsValidationCount).toBe(
      renderedCards.filter((card) => card.status === 'needsValidation').length,
    );
    expect(
      viewModel.summary.callouts.find((callout) => callout.id === 'recently-delivered')?.count,
    ).toBe(viewModel.summary.deliveredCount);
    expect(viewModel.summary.callouts.find((callout) => callout.id === 'coming-next')?.count).toBe(
      viewModel.summary.upcomingCount,
    );
    expect(
      viewModel.summary.callouts.find((callout) => callout.id === 'decision-needed')?.count,
    ).toBe(viewModel.summary.sponsorAttentionCount);
  });

  it('keeps program grouping complete while limiting the visible one-page lane set', () => {
    const programs = Array.from({ length: 7 }, (_item, index) => {
      const marker = timelineMarker(
        `value-${index + 1}`,
        `Program ${index + 1} value proof`,
        `2026-0${(index % 5) + 2}-15`,
        5.5 + index * 0.4,
      );
      return {
        ...program,
        id: `program-${index + 1}`,
        name: `Program ${index + 1} Command Center`,
        valueItemCount: 1,
        averageImpactScore: marker.impactScore,
        initiatives: [
          {
            ...parentInitiative,
            id: `initiative-${index + 1}`,
            programId: `program-${index + 1}`,
            title: `Initiative ${index + 1}`,
            shortTitle: `Initiative ${index + 1}`,
            valueMarkers: [marker],
            valueItemCount: 1,
            averageImpactScore: marker.impactScore,
          },
        ],
      };
    });

    const viewModel = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs,
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.programGroups).toHaveLength(7);
    expect(viewModel.visibleProgramGroups).toHaveLength(5);
    expect(viewModel.visibleProgramGroups.every((group) => group.rows.length === 1)).toBe(true);
    expect(viewModel.visibleInitiativeRows).toHaveLength(5);
    expect(viewModel.summary.hiddenInitiativeCount).toBe(2);
    expect(viewModel.filterState.budget).toMatchObject({
      profile: 'all-programs-concise',
      maxVisibleProgramGroups: 5,
      maxVisibleValueCards: 8,
      maxVisibleValueCardsPerRow: 2,
    });
    expect(viewModel.programGroups[0].rows[0].initiativeDisplayName).toBe('Initiative 1');
    expect(viewModel.programGroups[0].rows[0].valueCards[0].programName).toBe(
      'Program 1 Command Center',
    );

    const configuredView = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs,
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      maxInitiativeRows: 4,
      maxValueCardsPerInitiative: 2,
      density: 'detail',
      generatedAt: '2026-05-03',
    });
    expect(configuredView.visibleInitiativeRows).toHaveLength(4);
    expect(configuredView.visibleProgramGroups).toHaveLength(4);
    expect(configuredView.filterState).toMatchObject({
      maxInitiativeRows: 4,
      maxValueCardsPerInitiative: 2,
      density: 'detail',
    });
  });

  it('keeps All Programs concise while allowing preset-specific program detail', () => {
    const initiatives = Array.from({ length: 3 }, (_item, index) => {
      const marker = timelineMarker(
        `multi-value-${index + 1}`,
        `Material readiness value ${index + 1}`,
        `2026-0${index + 4}-15`,
        7.2 + index * 0.4,
        {
          valueCategoryName: 'Material Readiness',
        },
      );
      return {
        ...parentInitiative,
        id: `multi-initiative-${index + 1}`,
        title: `Material workstream ${index + 1}`,
        shortTitle: `Material Workstream ${index + 1}`,
        valueMarkers: [marker],
        valueItemCount: 1,
        averageImpactScore: marker.impactScore,
      };
    });
    const timeline = timelineResponse(initiatives);

    const allPrograms = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      maxInitiativeRows: 6,
      generatedAt: '2026-05-03',
    });
    const supplyChain = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      maxInitiativeRows: 6,
      density: 'detail',
      generatedAt: '2026-05-03',
    });

    expect(allPrograms.visibleProgramGroups[0].rows).toHaveLength(1);
    expect(supplyChain.visibleProgramGroups[0].rows.length).toBeGreaterThan(1);
    expect(supplyChain.visibleProgramGroups[0].rows).toHaveLength(2);
    expect(supplyChain.summary.hiddenValueItemCount).toBeGreaterThan(0);
  });

  it('aggregates All Programs lanes at program level before rendering cards', () => {
    const delivered = timelineMarker(
      'program-lane-delivered',
      'Delivered material proof',
      '2026-04-12',
      9.1,
      {
        timing: 'recent',
        contributionClaims: [claim('program-lane-delivered', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker(
      'program-lane-upcoming',
      'Upcoming shortage recovery',
      '2026-06-18',
      8.9,
      {
        timing: 'upcoming',
        contributionClaims: [claim('program-lane-upcoming', 'forecasted', 'high')],
      },
    );
    const lowPriority = timelineMarker(
      'program-lane-low',
      'Low priority future cleanup',
      '2026-10-18',
      4.3,
      {
        timing: 'upcoming',
        contributionClaims: [claim('program-lane-low', 'forecasted', 'medium')],
      },
    );
    const programName = 'Portfolio Material Readiness';
    const timeline: TimelineResponse = {
      timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
      storyWindow: storyWindow(),
      programs: [
        {
          ...program,
          id: 'portfolio-material-readiness',
          name: programName,
          objective: 'Material readiness, shortage recovery, and supplier confidence.',
          strategicTheme: 'Material readiness portfolio story',
          valueItemCount: 3,
          averageImpactScore: 8.8,
          initiatives: [
            {
              ...parentInitiative,
              id: 'program-lane-delivered-initiative',
              programId: 'portfolio-material-readiness',
              title: 'Delivered material readiness initiative',
              shortTitle: 'Delivered initiative',
              valueMarkers: [delivered],
              valueItemCount: 1,
              averageImpactScore: 9.1,
            },
            {
              ...parentInitiative,
              id: 'program-lane-upcoming-initiative',
              programId: 'portfolio-material-readiness',
              title: 'Upcoming shortage recovery initiative',
              shortTitle: 'Upcoming initiative',
              valueMarkers: [upcoming, lowPriority],
              valueItemCount: 2,
              averageImpactScore: 7.2,
            },
          ],
        },
      ],
    };

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      generatedAt: '2026-05-03',
    });

    const row = viewModel.visibleProgramGroups[0].rows[0];
    expect(row.id).toBe('portfolio-material-readiness::program-story-lane');
    expect(row.initiativeDisplayName).toBe(programName);
    expect(row.businessOutcome).toContain('Material readiness');
    expect(row.statusLabels).toEqual([]);
    expect(row.visibleValueCards.map((card) => card.id)).toEqual([
      'program-lane-delivered',
      'program-lane-upcoming',
    ]);
    expect(row.visibleValueCards.some((card) => card.id === 'program-lane-low')).toBe(false);
    expect(row.visibleValueCards).toHaveLength(2);
    expect(viewModel.summary.hiddenInitiativeCount).toBe(1);
    expect(viewModel.exportMetadata.concisePortfolioView).toBe(true);
  });

  it('selects a concise balanced All Programs portfolio story over lower-priority clutter', () => {
    const programs = Array.from({ length: 6 }, (_item, index) => {
      const programId = `major-program-${index + 1}`;
      const highValueDelivered = timelineMarker(
        `${programId}-delivered`,
        `Delivered proof ${index + 1}`,
        '2026-04-10',
        9.1,
        {
          timing: 'recent',
          contributionClaims: [claim(`${programId}-delivered`, 'validated', 'high')],
        },
      );
      const nearTermReady = timelineMarker(
        `${programId}-upcoming`,
        `Near-term value ${index + 1}`,
        '2026-06-10',
        8.8,
        {
          timing: 'upcoming',
          contributionClaims: [claim(`${programId}-upcoming`, 'forecasted', 'high')],
        },
      );
      const attention = timelineMarker(
        `${programId}-attention`,
        `Needs decision ${index + 1}`,
        '2026-07-10',
        8.6,
        {
          confidenceLevel: 'low',
          timing: 'upcoming',
          contributionClaims: [claim(`${programId}-attention`, 'at_risk', 'low')],
        },
      );
      const lowPriority = timelineMarker(
        `${programId}-low-priority`,
        `Lower-priority follow-up ${index + 1}`,
        '2026-10-10',
        4.2,
        {
          timing: 'upcoming',
          contributionClaims: [claim(`${programId}-low-priority`, 'forecasted', 'medium')],
        },
      );
      const lowerInitiativeMarker = timelineMarker(
        `${programId}-lower-initiative`,
        `Lower initiative value ${index + 1}`,
        '2026-08-10',
        5.8,
        {
          timing: 'upcoming',
          contributionClaims: [claim(`${programId}-lower-initiative`, 'forecasted', 'medium')],
        },
      );

      return {
        ...program,
        id: programId,
        name: `Major Program ${index + 1}`,
        valueItemCount: 5,
        averageImpactScore: 8.8,
        initiatives: [
          {
            ...parentInitiative,
            id: `${programId}-priority-row`,
            programId,
            title: `Priority initiative ${index + 1}`,
            shortTitle: `Priority Initiative ${index + 1}`,
            valueMarkers: [highValueDelivered, nearTermReady, attention, lowPriority],
            valueItemCount: 4,
            averageImpactScore: 8.6,
          },
          {
            ...parentInitiative,
            id: `${programId}-lower-row`,
            programId,
            title: `Lower initiative ${index + 1}`,
            shortTitle: `Lower Initiative ${index + 1}`,
            valueMarkers: [lowerInitiativeMarker],
            valueItemCount: 1,
            averageImpactScore: 5.8,
          },
        ],
      };
    });

    const viewModel = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs,
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.exportMetadata.concisePortfolioView).toBe(true);
    expect(viewModel.visibleProgramGroups).toHaveLength(5);
    expect(viewModel.visibleProgramGroups.every((group) => group.rows.length === 1)).toBe(true);
    expect(viewModel.visibleInitiativeRows).toHaveLength(5);
    expect(viewModel.visibleInitiativeRows.every((row) => row.visibleValueCards.length <= 2)).toBe(
      true,
    );
    expect(
      viewModel.visibleInitiativeRows.reduce(
        (total, row) => total + row.visibleValueCards.length,
        0,
      ),
    ).toBeLessThanOrEqual(8);
    expect(viewModel.exportMetadata.legendItems.length).toBeLessThanOrEqual(5);
    expect(viewModel.summary.callouts.length).toBeLessThanOrEqual(3);
    for (const row of viewModel.visibleInitiativeRows) {
      const visibleIds = row.visibleValueCards.map((card) => card.id);
      expect(visibleIds.some((id) => id.endsWith('-low-priority'))).toBe(false);
      expect(row.statusLabels.length).toBeLessThanOrEqual(
        viewModel.filterState.budget.maxStatusLabelsPerRow,
      );
      expect(row.hiddenValueCardCount).toBeGreaterThan(0);
    }
    const visibleIds = viewModel.visibleInitiativeRows.flatMap((row) =>
      row.visibleValueCards.map((card) => card.id),
    );
    expect(visibleIds.some((id) => id.endsWith('-delivered'))).toBe(true);
    expect(visibleIds.some((id) => id.endsWith('-upcoming'))).toBe(true);
    expect(viewModel.summary.sponsorAttentionCount).toBeGreaterThan(0);
    expect(viewModel.summary.hiddenInitiativeCount).toBe(7);
    expect(viewModel.summary.hiddenValueItemCount).toBeGreaterThanOrEqual(12);
    expect(viewModel.summary.overflowSummary).toContain('Concise All Programs view');
    expect(viewModel.summary.overflowSummary).toContain('filters may hide lower-priority work');
  });

  it('enforces focused preset budgets before the slide renders', () => {
    const programs = Array.from({ length: 5 }, (_item, programIndex) => {
      const programId = `material-budget-program-${programIndex + 1}`;
      return {
        ...program,
        id: programId,
        name: `Material Readiness Budget Program ${programIndex + 1}`,
        objective: 'Improve material readiness, supplier control, and part availability.',
        description: 'Supply-chain operating review program.',
        valueItemCount: 6,
        averageImpactScore: 8.7,
        initiatives: Array.from({ length: 2 }, (_initiative, initiativeIndex) => {
          const initiativeId = `${programId}-initiative-${initiativeIndex + 1}`;
          return {
            ...parentInitiative,
            id: initiativeId,
            programId,
            title: `Supplier control initiative ${programIndex + 1}.${initiativeIndex + 1}`,
            shortTitle: `Supplier Control ${programIndex + 1}.${initiativeIndex + 1}`,
            description: 'Reduce shortage risk and improve part availability confidence.',
            valueMarkers: Array.from({ length: 3 }, (_marker, markerIndex) =>
              timelineMarker(
                `${initiativeId}-value-${markerIndex + 1}`,
                `Supplier control value with long executive wording ${programIndex + 1}.${initiativeIndex + 1}.${markerIndex + 1}`,
                `2026-0${markerIndex + 4}-12`,
                9 - markerIndex * 0.3,
                {
                  outcomeStatement:
                    'Improved material readiness confidence so teams can act before shortages affect operations and protect supplier recovery plans.',
                  valueCategoryName: 'Material Readiness',
                  timing: markerIndex === 0 ? 'recent' : 'upcoming',
                  contributionClaims: [
                    claim(
                      `${initiativeId}-value-${markerIndex + 1}`,
                      markerIndex === 0 ? 'validated' : 'forecasted',
                      'high',
                    ),
                  ],
                },
              ),
            ),
            valueItemCount: 3,
            averageImpactScore: 8.7,
          };
        }),
      };
    });

    const viewModel = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs,
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      maxInitiativeRows: 8,
      maxValueCardsPerInitiative: 6,
      density: 'detail',
      generatedAt: '2026-05-03',
    });

    const budget = viewModel.filterState.budget;
    const visibleCards = viewModel.visibleInitiativeRows.flatMap((row) => row.visibleValueCards);

    expect(budget).toMatchObject({
      profile: 'focused-preset',
      maxVisibleProgramGroups: 4,
      maxVisibleInitiativeRows: 6,
      maxVisibleValueCards: 10,
      maxVisibleValueCardsPerRow: 2,
    });
    expect(viewModel.visibleProgramGroups.length).toBeLessThanOrEqual(
      budget.maxVisibleProgramGroups,
    );
    expect(viewModel.visibleInitiativeRows.length).toBeLessThanOrEqual(
      budget.maxVisibleInitiativeRows,
    );
    expect(visibleCards.length).toBeLessThanOrEqual(budget.maxVisibleValueCards);
    expect(
      viewModel.visibleInitiativeRows.every(
        (row) => row.visibleValueCards.length <= budget.maxVisibleValueCardsPerRow,
      ),
    ).toBe(true);
    expect(
      visibleCards.every((card) => card.title.length <= budget.maxTitleCharactersPerCard),
    ).toBe(true);
    expect(
      visibleCards.every(
        (card) => card.businessValue.length <= budget.maxBusinessValueCharactersPerCard,
      ),
    ).toBe(true);
    expect(viewModel.summary.hiddenValueItemCount).toBeGreaterThan(0);
  });

  it('shows only material sponsor-attention cards in focused presets', () => {
    const lowAttention = timelineMarker(
      'low-sponsor-attention',
      'Routine validation follow-up',
      '2026-07-10',
      7.2,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'Supply planners need routine validation before treating the shortage follow-up as briefable.',
        valueCategoryName: 'Supply Chain Performance',
        contributionClaims: [claim('low-sponsor-attention', 'at_risk', 'low')],
      },
    );
    const materialAttention = timelineMarker(
      'material-sponsor-attention',
      'Supplier recovery decision',
      '2026-07-12',
      8.8,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'Supplier recovery needs sponsor action before shortage risk affects aircraft work packages.',
        valueCategoryName: 'Supply Chain Performance',
        contributionClaims: [claim('material-sponsor-attention', 'at_risk', 'low')],
      },
    );
    const supplyProgram = seedTimelineProgram(
      'focused-supply-program',
      'Material Readiness and Supplier Constraint Recovery',
      'Material readiness, supplier recovery, procurement constraints, and shortage protection.',
      'Material readiness and supplier recovery',
      materialAttention,
      true,
    );
    supplyProgram.valueItemCount = 2;
    supplyProgram.initiatives[0] = {
      ...supplyProgram.initiatives[0],
      valueMarkers: [lowAttention, materialAttention],
      valueItemCount: 2,
      averageImpactScore: 8,
    };

    const viewModel = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs: [supplyProgram],
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      selectedValueFocus: ['sponsor-attention'],
      maxValueCardsPerInitiative: 2,
      generatedAt: '2026-05-03',
    });

    const visibleCards = viewModel.visibleInitiativeRows.flatMap((row) => row.visibleValueCards);
    expect(visibleCards.map((card) => card.id)).toEqual(['material-sponsor-attention']);
    expect(viewModel.summary.hiddenValueItemCount).toBe(1);
    expect(viewModel.summary.sponsorAttentionSummary).toContain('Supplier recovery decision');
  });

  it('applies value focus and value-card caps before slide layout', () => {
    const markers = Array.from({ length: 5 }, (_item, index) =>
      timelineMarker(
        `upcoming-${index + 1}`,
        `Upcoming value ${index + 1}`,
        `2026-06-${String(index + 10).padStart(2, '0')}`,
        7.1 + index * 0.2,
        {
          timing: 'upcoming',
          contributionClaims: [claim(`upcoming-${index + 1}`, 'forecasted', 'medium')],
        },
      ),
    );
    const validationMarker = timelineMarker('validation-needed', 'Needs proof', '2026-07-01', 8, {
      timing: 'upcoming',
      contributionClaims: [],
    });
    const deliveredMarker = timelineMarker(
      'delivered-proof',
      'Delivered proof',
      '2026-04-01',
      8.4,
      {
        timing: 'recent',
        contributionClaims: [claim('delivered-proof', 'validated', 'high')],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [deliveredMarker, ...markers, validationMarker],
        valueItemCount: 7,
        averageImpactScore: 7.8,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedValueFocus: ['near-term-upcoming'],
      maxValueCardsPerInitiative: 2,
      generatedAt: '2026-05-03',
    });

    const row = viewModel.visibleInitiativeRows[0];
    expect(row.valueCards.map((card) => card.id)).not.toContain('delivered-proof');
    expect(row.visibleValueCards).toHaveLength(2);
    expect(row.hiddenValueCardCount).toBe(row.valueCards.length - 2);
    expect(row.hiddenValueCardCount).toBeGreaterThan(0);
    expect(viewModel.filterState.selectedValueFocusLabels).toEqual(['Near-term upcoming']);
  });

  it('returns an executive empty state when no programs match the briefing scope', () => {
    const viewModel = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs: [],
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-programs',
      title: 'No manufacturing programs match this briefing scope',
    });
    expect(viewModel.summary.emptyState?.action).toContain('Use All Programs');
  });

  it('distinguishes matching programs with no value moments from blank slide failure', () => {
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.programGroups).toHaveLength(1);
    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-program-value-items',
      title: 'Programs match, but no value moments are in scope',
    });
  });

  it('uses manufacturing-readiness empty copy for manufacturing briefing slides with no value moments', () => {
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.programGroups).toHaveLength(1);
    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-program-value-items',
      title: 'No manufacturing-readiness value moments in scope',
      detail: expect.stringContaining(
        'production completion, inspection, quality closure, machine-readiness, or release-blocker proof points',
      ),
      action: expect.stringContaining('Program > Initiative > Value Item'),
    });
    expect(viewModel.summary.emptyState?.action).toContain('KPI / Metric');
  });

  it('uses material-readiness empty copy for supply-chain briefing slides with no value moments', () => {
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.programGroups).toHaveLength(1);
    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-program-value-items',
      title: 'No material-readiness value moments in scope',
      detail: expect.stringContaining('supplier-risk, shortage, inventory, or spares proof points'),
      action: expect.stringContaining('Program > Initiative > Value Item'),
    });
    expect(viewModel.summary.emptyState?.action).toContain('KPI / Metric');
  });

  it('uses engineering-readiness empty copy for engineering briefing slides with no value moments', () => {
    const emptyInitiative = {
      ...parentInitiative,
      valueMarkers: [],
      valueItemCount: 0,
      averageImpactScore: 0,
    };
    const timeline = timelineResponseForPrograms([
      {
        ...program,
        id: 'program-empty-engineering',
        name: 'Manufacturing Engineering Response',
        objective:
          'Manufacturing engineering response, routing quality, work instructions, and PLM-to-MES readiness.',
        strategicTheme: 'Manufacturing engineering response and routing quality',
        initiatives: [emptyInitiative],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'engineering',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.programGroups).toHaveLength(1);
    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-program-value-items',
      title: 'No engineering-readiness value moments in scope',
      detail: expect.stringContaining(
        'engineering response, routing, work-instruction, PLM-to-MES, or disposition proof points',
      ),
      action: expect.stringContaining('Program > Initiative > Value Item'),
    });
    expect(viewModel.summary.emptyState?.action).toContain('KPI / Metric');
  });

  it('uses service-readiness empty copy for customer-support briefing slides with no value moments', () => {
    const emptyInitiative = {
      ...parentInitiative,
      valueMarkers: [],
      valueItemCount: 0,
      averageImpactScore: 0,
    };
    const timeline = timelineResponseForPrograms([
      {
        ...program,
        id: 'program-empty-customer-support',
        name: 'MRO and AOG Service Readiness',
        objective:
          'Product support, MRO, AOG response, field service, spares recovery, and return-to-service coordination.',
        strategicTheme: 'Product support and AOG response',
        initiatives: [emptyInitiative],
        valueItemCount: 0,
        averageImpactScore: 0,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'customer-support',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.programGroups).toHaveLength(1);
    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-program-value-items',
      title: 'No service-readiness value moments in scope',
      detail: expect.stringContaining(
        'AOG, MRO, field-response, spares recovery, or return-to-service proof points',
      ),
      action: expect.stringContaining('Program > Initiative > Value Item'),
    });
    expect(viewModel.summary.emptyState?.action).toContain('KPI / Metric');
  });

  it('warns when high-value sponsor attention is filtered out by selected value focus', () => {
    const attention = timelineMarker(
      'filtered-attention',
      'Supplier recovery blocked',
      '2026-07-10',
      9.2,
      {
        timing: 'upcoming',
        confidenceLevel: 'low',
        contributionClaims: [claim('filtered-attention', 'at_risk', 'low')],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [attention],
        valueItemCount: 1,
        averageImpactScore: 9.2,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedValueFocus: ['recent-delivered'],
      generatedAt: '2026-05-03',
    });

    expect(viewModel.visibleProgramGroups).toHaveLength(0);
    expect(viewModel.summary.filteredSponsorAttentionCount).toBe(1);
    expect(viewModel.summary.hiddenSponsorAttentionCount).toBe(1);
    expect(viewModel.summary.footerAdvisory).toContain(
      'outside selected status filters; include Needs sponsor attention',
    );
    expect(viewModel.summary.emptyState).toMatchObject({
      kind: 'no-selected-value-items',
      title: 'All Programs hidden by selected value focus',
      detail: expect.stringContaining('All Programs has 1 value moment in this horizon'),
      action: 'Include Needs decision or broaden value focus before briefing.',
    });
    expect(viewModel.summary.emptyState?.detail).toContain(
      'selected focus is Recent delivered',
    );
    expect(viewModel.summary.emptyState?.detail).toContain(
      '1 high-value Needs decision item sits outside that focus',
    );
  });

  it('uses deterministic presentation fallbacks for missing value copy, score, and readiness', () => {
    const incompleteMarker = timelineMarker(
      'missing-copy-score-readiness',
      'Implemented API feed',
      '2026-06-10',
      8.1,
      {
        outcomeStatement: undefined,
        impactScore: undefined,
        kpis: undefined,
        contributionClaims: undefined,
        evidenceSummary: undefined,
      } as Partial<TimelineMarker>,
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [incompleteMarker],
        valueItemCount: 1,
        averageImpactScore: 0,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      generatedAt: '2026-05-03',
    });
    const card = viewModel.visibleInitiativeRows[0].visibleValueCards[0];

    expect(card.valueScore).toBe(5);
    expect(card.valueScoreLabel).toBe('5.0');
    expect(card.kpiTags).toEqual([]);
    expect(card.title).not.toContain('Implemented API feed');
    expect(card.businessValue).toBe('Earlier material shortage signals before line impact.');
    expect(card.evidenceReadinessLabel).toBe('decision needed');
    expect(card.readinessStatusLabel).toBeTruthy();
  });

  it('flags overloaded one-page selections and suggests a narrower briefing view', () => {
    const programs = Array.from({ length: 8 }, (_item, index) => {
      const marker = timelineMarker(
        `overload-value-${index + 1}`,
        `High-priority value ${index + 1}`,
        `2026-06-${String(index + 10).padStart(2, '0')}`,
        8.1,
        {
          timing: 'upcoming',
          contributionClaims: [claim(`overload-value-${index + 1}`, 'forecasted', 'medium')],
        },
      );
      return {
        ...program,
        id: `overload-program-${index + 1}`,
        name: `Overload Program ${index + 1}`,
        valueItemCount: 1,
        averageImpactScore: 8.1,
        initiatives: [
          {
            ...parentInitiative,
            id: `overload-initiative-${index + 1}`,
            programId: `overload-program-${index + 1}`,
            title: `Overload initiative ${index + 1}`,
            shortTitle: `Overload Initiative ${index + 1}`,
            valueMarkers: [marker],
            valueItemCount: 1,
            averageImpactScore: 8.1,
          },
        ],
      };
    });

    const viewModel = buildPresentationTimelineViewModel({
      timeline: {
        timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
        storyWindow: storyWindow(),
        programs,
      },
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      maxInitiativeRows: 8,
      density: 'detail',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.summary.overloaded).toBe(true);
    expect(viewModel.visibleInitiativeRows.length).toBeLessThan(programs.length);
    expect(viewModel.summary.overloadRecommendation).toContain('narrower portfolio preset');
    expect(viewModel.summary.footerAdvisory).toContain('Large result compressed');
  });

  it('builds business-facing grouped value cards for dense value windows', () => {
    const delivered = timelineMarker(
      'cluster-delivered',
      'Delivered line-side material readiness',
      '2026-06-10',
      8.4,
      {
        timing: 'recent',
        outcomeStatement:
          'Delivered line-side material readiness removes expedite churn before final assembly.',
        valueCategoryName: 'Material Readiness',
        contributionClaims: [claim('cluster-delivered', 'validated', 'high')],
      },
    );
    const strongestUpcoming = timelineMarker(
      'cluster-upcoming',
      'Supplier commitment protection',
      '2026-06-11',
      9.1,
      {
        timing: 'upcoming',
        outcomeStatement:
          'Supplier commitment visibility protects the next production start from shortage churn.',
        valueCategoryName: 'Material Readiness',
        contributionClaims: [claim('cluster-upcoming', 'forecasted', 'medium')],
      },
    );
    const attention = timelineMarker(
      'cluster-attention',
      'Sponsor path needed',
      '2026-06-12',
      6.8,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'Sponsor decision needed on constrained supplier recovery path before June build.',
        contributionClaims: [claim('cluster-attention', 'at_risk', 'low')],
      },
    );
    const lowerPriority = timelineMarker(
      'cluster-low',
      'Future material follow-up',
      '2026-06-13',
      5.6,
      {
        timing: 'upcoming',
        outcomeStatement:
          'Future material follow-up is tracked after the priority recovery moments.',
        contributionClaims: [claim('cluster-low', 'forecasted', 'medium')],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [delivered, strongestUpcoming, attention, lowerPriority],
        valueItemCount: 4,
        averageImpactScore: 7.5,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedValueFocus: [
        'recent-delivered',
        'near-term-upcoming',
        'sponsor-attention',
        'needs-validation',
      ],
      density: 'executive-concise',
      generatedAt: '2026-05-03',
    });

    const nodes = viewModel.visibleInitiativeRows[0].layout.nodes;
    const clusters = nodes.filter((node) => node.kind === 'cluster');
    const representedIds = nodes.flatMap((node) =>
      node.kind === 'cluster' ? node.valueCards.map((card) => card.id) : [node.valueCard.id],
    );
    const priorityCluster = clusters.find((node) =>
      node.kind === 'cluster'
        ? ['cluster-delivered', 'cluster-upcoming'].every((id) =>
            node.valueCards.some((card) => card.id === id),
          )
        : false,
    );

    expect(representedIds.sort()).toEqual(
      viewModel.visibleInitiativeRows[0].visibleValueCards.map((card) => card.id).sort(),
    );
    expect(priorityCluster).toBeTruthy();
    if (!priorityCluster || priorityCluster.kind !== 'cluster') {
      return;
    }
    expect(priorityCluster.valueCards.map((card) => card.id)).toEqual(
      expect.arrayContaining(['cluster-delivered', 'cluster-upcoming']),
    );
    expect(priorityCluster.representativeCard).toMatchObject({
      title: '+2 material readiness risks',
      shortDescription: 'material readiness',
      businessValue: 'Watch across material readiness.',
      valueScoreLabel: '9.1',
    });
    expect(priorityCluster.tooltip).toContain('2 value moments grouped');
    expect(priorityCluster.tooltip).toContain('top score 9.1');
  });

  it('selects concise grouped card themes without raw item names', () => {
    const materialCopy = presentationGroupedValueMomentCopy(
      [
        groupedCardCopy('material-1', 'Supplier recovery item A', 'Material Readiness'),
        groupedCardCopy('material-2', 'Shortage visibility item B', 'Supply Chain Performance'),
        groupedCardCopy('material-3', 'Spare availability item C', 'Inventory Readiness'),
      ],
      'delivered',
    );
    const engineeringCopy = presentationGroupedValueMomentCopy(
      [
        groupedCardCopy('engineering-1', 'MRB disposition tracker', 'Engineering Response'),
        groupedCardCopy('engineering-2', 'Digital thread blocker view', 'Engineering Response'),
        groupedCardCopy('engineering-3', 'PLM change flow', 'Digital Thread'),
        groupedCardCopy('engineering-4', 'Technical disposition follow-up', 'Engineering Response'),
      ],
      'upcoming',
    );
    const supportCopy = presentationGroupedValueMomentCopy(
      [
        groupedCardCopy('support-1', 'AOG validation blocked', 'Customer Support'),
        groupedCardCopy('support-2', 'Return-to-service proof gap', 'MRO Support'),
      ],
      'atRisk',
    );

    expect(materialCopy).toEqual({
      title: '+3 material readiness gains',
      theme: 'material readiness',
      businessValue: 'Delivered value grouped around material readiness.',
    });
    expect(engineeringCopy).toEqual({
      title: '+4 engineering response improvements',
      theme: 'engineering response',
      businessValue: 'Near-term value grouped around engineering response.',
    });
    expect(supportCopy).toEqual({
      title: '+2 support readiness risks',
      theme: 'support readiness',
      businessValue: 'Needs decision across support readiness.',
    });
    expect(`${materialCopy.title} ${engineeringCopy.title} ${supportCopy.title}`).not.toContain(
      'tracker',
    );
  });

  it('filters canonical seed-style programs through deterministic presentation presets', () => {
    const timeline = seedPresetTimeline();

    const manufacturing = buildPresentationTimelinePresetScope(timeline, 'manufacturing');
    const manufacturingNames = manufacturing.timeline.programs.map((item) => item.name);
    expect(manufacturingNames).toContain('Production Completion Readiness');
    expect(manufacturingNames).toContain('Manufacturing Engineering Response');
    expect(manufacturingNames).toContain(
      'Factory Machine Readiness',
    );
    expect(manufacturingNames).not.toContain('Material Readiness and Supply Constraints');
    expect(manufacturingNames).not.toContain('MRB, BFE, and Working Capital Readiness');
    expect(manufacturingNames).not.toContain('MRO and AOG Service Readiness');
    expect(
      manufacturing.matches.find((match) => match.programName.includes('Manufacturing Engineering'))
        ?.matchedTerms,
    ).toEqual(
      expect.arrayContaining(['manufacturing engineering', 'routing', 'work instructions']),
    );

    const supplyChain = buildPresentationTimelinePresetScope(timeline, 'supply-chain');
    const supplyNames = supplyChain.timeline.programs.map((item) => item.name);
    expect(supplyNames).toContain('Material Readiness and Supply Constraints');
    expect(supplyNames).toContain('MRB, BFE, and Working Capital Readiness');
    expect(supplyNames).not.toContain('Production Completion Readiness');
    expect(supplyNames).not.toContain('MRO and AOG Service Readiness');
    expect(
      supplyChain.matches.find((match) => match.programName.includes('Material Readiness'))
        ?.matchedTerms,
    ).toEqual(expect.arrayContaining(['material readiness', 'shortage', 'supplier']));

    const engineering = buildPresentationTimelinePresetScope(timeline, 'engineering');
    const engineeringNames = engineering.timeline.programs.map((item) => item.name);
    expect(engineeringNames).toContain('Manufacturing Engineering Response');
    expect(engineeringNames).toContain('MRB, BFE, and Working Capital Readiness');
    expect(engineeringNames).not.toContain('Production Completion Readiness');
    expect(engineeringNames).not.toContain('Material Readiness and Supply Constraints');
    expect(engineeringNames).not.toContain('MRO and AOG Service Readiness');
    expect(
      engineering.matches.find((match) => match.programName.includes('Manufacturing Engineering'))
        ?.matchedTerms,
    ).toEqual(expect.arrayContaining(['digital thread', 'plm', 'routing', 'work instructions']));
    expect(
      engineering.matches.find((match) => match.programName.includes('MRB, BFE'))
        ?.matchedTerms,
    ).toEqual(expect.arrayContaining(['bfe', 'mrb']));

    const customerSupport = buildPresentationTimelinePresetScope(timeline, 'customer-support');
    expect(customerSupport.timeline.programs.map((item) => item.name)).toEqual([
      'MRO and AOG Service Readiness',
    ]);
    expect(
      customerSupport.matches.find((match) => match.programName.includes('MRO and AOG'))
        ?.matchedTerms,
    ).toEqual(
      expect.arrayContaining(['aog', 'depot repair', 'field service', 'mro']),
    );

    const aogScore = scorePresentationTimelinePresetMatch(
      timeline.programs.find((item) => item.name.includes('AOG'))!,
      'customer-support',
    );
    expect(aogScore.included).toBe(true);
    expect(aogScore.matchedTerms).toContain('aog');

    const allPrograms = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      generatedAt: '2026-05-03',
    });
    expect(allPrograms.programGroups).toHaveLength(6);
    expect(allPrograms.visibleInitiativeRows.length).toBeLessThanOrEqual(6);
  });

  it('builds a manufacturing-specific one-page operating review story', () => {
    const delivered = timelineMarker(
      'manufacturing-delivered',
      'Implemented completion dashboard',
      '2026-04-22',
      8.7,
      {
        outcomeStatement: 'Production leaders can see build blockers before release risk grows.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
        contributionClaims: [claim('manufacturing-delivered', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker(
      'manufacturing-upcoming',
      'Predictive maintenance alert readiness',
      '2026-06-15',
      8.4,
      {
        outcomeStatement:
          'Maintenance teams can validate machine alerts before downtime risk interrupts production flow.',
        valueCategoryName: 'Operations Technology',
        contributionClaims: [claim('manufacturing-upcoming', 'forecasted', 'high')],
      },
    );
    const attention = timelineMarker(
      'manufacturing-attention',
      'Routing validation blocker',
      '2026-07-01',
      8.9,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'Manufacturing engineering needs routing validation before build adoption.',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
        contributionClaims: [claim('manufacturing-attention', 'at_risk', 'low')],
      },
    );
    const materialNoise = timelineMarker(
      'material-noise',
      'Supplier shortage warning',
      '2026-05-15',
      9.1,
      {
        outcomeStatement:
          'Supply chain teams can see supplier commitment risk before production start.',
        valueCategoryName: 'Material Readiness',
      },
    );
    const supportNoise = timelineMarker(
      'support-noise',
      'AOG return-to-service response',
      '2026-05-20',
      9.2,
      {
        outcomeStatement: 'Customer support teams improve AOG and return-to-service response.',
        valueCategoryName: 'Field Service and MRO Support',
      },
    );
    const timeline: TimelineResponse = {
      timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
      storyWindow: storyWindow(),
      programs: [
        seedTimelineProgram(
          'manufacturing-flow-review',
          'Production Completion Readiness',
          'Build completion, inspection readiness, and release blockers for final assembly.',
          'Production completion and release readiness',
          delivered,
          true,
        ),
        seedTimelineProgram(
          'machine-readiness-review',
          'Factory Machine Readiness',
          'Machine connectivity, predictive maintenance, telemetry, and downtime readiness.',
          'Machine connectivity and predictive maintenance',
          upcoming,
          true,
        ),
        seedTimelineProgram(
          'manufacturing-engineering-review',
          'Manufacturing Engineering Response',
          'Manufacturing engineering response, routing quality, work instructions, and PLM-to-MES change flow.',
          'Manufacturing engineering response and routing quality',
          attention,
          true,
        ),
        seedTimelineProgram(
          'material-readiness-review',
          'Material Readiness and Supply Constraints',
          'Supplier constraints, shortages, purchase order follow-up, and material availability.',
          'Material readiness and supply constraints',
          materialNoise,
          true,
        ),
        seedTimelineProgram(
          'customer-support-review',
          'MRO and AOG Service Readiness',
          'Product support, MRO, AOG, field service, warranty, depot repair, and return-to-service.',
          'Product support and AOG response',
          supportNoise,
          true,
        ),
      ],
    };

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.exportMetadata.slideTitle).toBe('Manufacturing Value Delivery Timeline');
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Recently delivered for manufacturing: Production leaders can see build blockers',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Near-term build value: Predictive maintenance alert readiness.',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Build/readiness attention: Routing validation blocker.',
    );
    expect(viewModel.summary.callouts.map((callout) => callout.label)).toEqual([
      'Recent Build Value',
      'Near-Term Build Value',
      'Build / Readiness Attention',
    ]);
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).toEqual(
      expect.arrayContaining([
        'Production Completion Readiness',
        'Factory Machine Readiness',
        'Manufacturing Engineering Response',
      ]),
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Material Readiness and Supply Constraints',
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'MRO and AOG Service Readiness',
    );
    expect(viewModel.summary.sponsorAttentionSummary).toContain('Build/readiness blocker');

    const visibleCardText = viewModel.visibleInitiativeRows
      .flatMap((row) => row.visibleValueCards)
      .map((card) => `${card.title} ${card.businessValue}`)
      .join(' ');
    expect(visibleCardText).not.toMatch(/implemented dashboard/i);
    expect(visibleCardText).toContain('Production leaders can see build blockers');
    expect(visibleCardText).toContain('machine alerts');
    expect(visibleCardText).toContain('routing validation');
    expect(visibleCardText).not.toContain('Supplier shortage warning');
    expect(visibleCardText).not.toContain('AOG return-to-service response');
  });

  it('prioritizes Manufacturing quality-gate and inspection-closure proof over generic items', () => {
    const qualityGate = timelineMarker(
      'mfg-quality-gate-closure',
      'Quality gate closure readiness',
      '2026-06-18',
      8.1,
      {
        outcomeStatement:
          'Final assembly leaders see quality gate closure and inspection closure blockers before release decision.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
        kpis: [],
        contributionClaims: [],
      },
    );
    const genericDashboard = timelineMarker(
      'mfg-generic-dashboard',
      'Migrated station status dashboard',
      '2026-06-12',
      8.5,
      {
        outcomeStatement:
          'Manufacturing users can open the station status dashboard for daily review.',
        valueCategoryName: 'Operations Technology',
        kpis: [],
        contributionClaims: [],
      },
    );
    const genericWorkflow = timelineMarker(
      'mfg-generic-workflow',
      'Updated operating review workflow',
      '2026-06-20',
      8.3,
      {
        outcomeStatement:
          'Manufacturing supervisors can view operating review tasks in a standard workflow.',
        valueCategoryName: 'Operations Technology',
        kpis: [],
        contributionClaims: [],
      },
    );
    const timeline = timelineResponseForPrograms([
      seedTimelineProgramWithMarkers(
        'mfg-quality-review',
        'Production Completion Quality Review',
        'Manufacturing operating review for production completion, final assembly release readiness, and quality gate closure.',
        'Production completion and quality gate closure',
        [genericDashboard, qualityGate, genericWorkflow],
        true,
      ),
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      maxInitiativeRows: 1,
      maxValueCardsPerInitiative: 1,
      generatedAt: '2026-05-03',
    });

    const cards = visibleValueCards(viewModel);
    expect(cards.map((card) => card.id)).toEqual(['mfg-quality-gate-closure']);
    expect(visibleCardText(viewModel)).toMatch(/quality gate closure|inspection closure/i);
    expect(visibleCardText(viewModel)).not.toMatch(
      /station status dashboard|operating review workflow/i,
    );
  });

  it('does not treat QMS-only migration or dashboard work as a Manufacturing quality/rework story', () => {
    const qmsOnlyClaim: ValueItemContributionClaim = {
      ...claim('mfg-qms-only', 'forecasted', 'medium'),
      confidence: 'low',
      evidenceSignalIds: ['evidence-qms-only'],
      evidenceSignals: [
        {
          ...evidenceSignal,
          id: 'evidence-qms-only',
          signalName: 'QMS migration record',
          signalSummary: 'The migrated dashboard is available for configuration review.',
          sourceLabel: 'QMS',
          sourceSystem: 'QMS',
          confidence: 'low',
          evidenceStrength: 'weak',
        },
      ],
    };
    const qmsOnly = timelineMarker('mfg-qms-only', 'QMS dashboard migration', '2026-06-12', 7.7, {
      outcomeStatement:
        'System users can open the migrated QMS dashboard for configuration records.',
      technicalInputSummary: 'Migrated the QMS database and dashboard shell.',
      valueCategoryName: 'Operations Technology',
      kpis: [],
      contributionClaims: [qmsOnlyClaim],
    });
    const inspectionClosure = timelineMarker(
      'mfg-inspection-closure',
      'Inspection closure readiness',
      '2026-06-18',
      8.1,
      {
        outcomeStatement:
          'Final assembly leaders see inspection closure blockers before release gate decision.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
        kpis: [],
        contributionClaims: [],
      },
    );
    const timeline = timelineResponseForPrograms([
      seedTimelineProgramWithMarkers(
        'mfg-qms-guardrail',
        'Production Completion Quality Review',
        'Manufacturing operating review for production completion and final assembly release readiness.',
        'Production completion and release readiness',
        [qmsOnly, inspectionClosure],
        true,
      ),
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      maxInitiativeRows: 1,
      maxValueCardsPerInitiative: 1,
      generatedAt: '2026-05-03',
    });

    const cards = visibleValueCards(viewModel);
    expect(cards.map((card) => card.id)).toEqual(['mfg-inspection-closure']);
    expect(visibleCardText(viewModel)).toContain('inspection closure blockers');
    expect(visibleCardText(viewModel)).not.toMatch(
      /qms dashboard migration|migrated qms dashboard/i,
    );
  });

  it('allows Manufacturing FPY-support language without generating actual FPY movement claims', () => {
    const fpySupport = timelineMarker(
      'mfg-fpy-support',
      'FPY support visibility',
      '2026-06-24',
      8.2,
      {
        outcomeStatement:
          'Supports first-pass-yield visibility for defect-prevention readiness before the team claims outcomes.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
        contributionClaims: [],
      },
    );
    const timeline = timelineResponseForPrograms([
      seedTimelineProgramWithMarkers(
        'mfg-fpy-review',
        'Production Completion Quality Review',
        'Manufacturing operating review for production completion, final assembly release readiness, and FPY support.',
        'Production completion and first-pass-yield readiness',
        [fpySupport],
        true,
      ),
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      maxInitiativeRows: 1,
      maxValueCardsPerInitiative: 1,
      generatedAt: '2026-05-03',
    });

    const text = visibleCardText(viewModel);
    expect(text).toMatch(/supports first-pass-yield visibility|fpy support/i);
    expect(text).not.toMatch(
      /increased FPY|improved FPY|actual FPY movement|increased first-pass yield|improved first-pass yield|reduced scrap cost|saved \$|directly improved KPI/i,
    );
  });

  it('keeps All Programs balanced instead of over-selecting quality/rework items', () => {
    const inspection = timelineMarker(
      'all-quality-inspection',
      'Inspection closure readiness',
      '2026-05-20',
      8.7,
      {
        outcomeStatement:
          'Final assembly leaders see inspection closure blockers before release gate review.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
      },
    );
    const rework = timelineMarker(
      'all-quality-rework',
      'Rework risk visibility',
      '2026-06-12',
      8.5,
      {
        outcomeStatement:
          'Manufacturing leaders see rework risk and repeated defect correction queues before operating review.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
      },
    );
    const fpy = timelineMarker('all-quality-fpy', 'FPY support visibility', '2026-06-20', 8.4, {
      outcomeStatement:
        'Supports first-pass-yield visibility for defect-prevention readiness before claiming outcomes.',
      valueCategoryName: 'Production Completion and Delivery Readiness',
    });
    const scrap = timelineMarker('all-quality-scrap', 'Scrap risk visibility', '2026-07-01', 8.3, {
      outcomeStatement:
        'Manufacturing leaders improve visibility into scrap risk and rejection queues.',
      valueCategoryName: 'Production Completion and Delivery Readiness',
    });
    const material = timelineMarker(
      'all-material-shortage',
      'Supplier shortage warning',
      '2026-05-15',
      8.4,
      {
        outcomeStatement:
          'Supply chain teams see shortage and supplier commitment risk before production start.',
        valueCategoryName: 'Material Readiness',
      },
    );
    const engineering = timelineMarker(
      'all-engineering-routing',
      'Engineering response and routing quality',
      '2026-06-15',
      8.5,
      {
        outcomeStatement:
          'Shop-floor teams get faster engineering response, routing clarity, and PLM-to-MES change readiness.',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
      },
    );
    const support = timelineMarker(
      'all-support-aog',
      'AOG return-to-service response',
      '2026-07-15',
      8.6,
      {
        outcomeStatement:
          'Customer support teams improve AOG, MRO, field service, depot repair, and return-to-service response.',
        valueCategoryName: 'Field Service and MRO Support',
      },
    );
    const timeline = timelineResponseForPrograms([
      seedTimelineProgramWithMarkers(
        'all-quality',
        'Quality Escape and Inspection Review',
        'Inspection closure, rework risk, scrap risk, and FPY support for manufacturing review.',
        'Quality and rework risk visibility',
        [inspection, rework, fpy, scrap],
        true,
      ),
      seedTimelineProgram(
        'all-material',
        'Material Readiness and Supply Constraints',
        'Supplier constraints, shortages, purchase order follow-up, and material availability.',
        'Material readiness and supply constraints',
        material,
        true,
      ),
      seedTimelineProgram(
        'all-engineering',
        'Manufacturing Engineering Response',
        'Manufacturing engineering response, routing quality, work instructions, and PLM-to-MES change flow.',
        'Manufacturing engineering response and routing quality',
        engineering,
        true,
      ),
      seedTimelineProgram(
        'all-support',
        'MRO and AOG Service Readiness',
        'Product support, MRO, AOG, field service, warranty, depot repair, and return-to-service.',
        'Product support and AOG response',
        support,
        true,
      ),
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'all-programs',
      maxInitiativeRows: 4,
      maxValueCardsPerInitiative: 2,
      generatedAt: '2026-05-03',
    });

    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).toEqual(
      expect.arrayContaining([
        'Quality Escape and Inspection Review',
        'Material Readiness and Supply Constraints',
        'Manufacturing Engineering Response',
        'MRO and AOG Service Readiness',
      ]),
    );

    const cards = visibleValueCards(viewModel);
    const qualityCards = cards.filter((card) =>
      /inspection closure|rework|first-pass-yield|fpy|scrap/i.test(
        `${card.title} ${card.businessValue}`,
      ),
    );
    expect(qualityCards.length).toBeLessThan(cards.length);
    expect(qualityCards.length).toBeLessThanOrEqual(2);
  });

  it('builds a supply-chain-specific one-page executive story', () => {
    const delivered = timelineMarker(
      'supply-delivered',
      'Implemented supplier feed dashboard',
      '2026-04-08',
      8.8,
      {
        outcomeStatement:
          'Supply planners see supplier delays before shortages disrupt production.',
        valueCategoryName: 'Supply Chain Performance',
        contributionClaims: [claim('supply-delivered', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker('supply-upcoming', 'Added spares screen', '2026-06-18', 8.6, {
      outcomeStatement: 'MRO planners see spare-part availability before dispatch.',
      valueCategoryName: 'Inventory and Spare Parts Optimization',
      contributionClaims: [claim('supply-upcoming', 'forecasted', 'high')],
    });
    const attention = timelineMarker(
      'supply-attention',
      'Supplier recovery blocked',
      '2026-07-08',
      9.1,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'Supplier recovery needs sponsor action before shortage risk hits aircraft work packages.',
        valueCategoryName: 'Supply Chain Performance',
        contributionClaims: [claim('supply-attention', 'at_risk', 'low')],
      },
    );
    const workingCapital = timelineMarker(
      'supply-working-capital',
      'Working capital release forecast needs finance validation',
      '2026-08-15',
      8.2,
      {
        outcomeStatement:
          'Finance and inventory teams can review excess buffer exposure before treating working-capital release as realized.',
        valueCategoryName: 'Inventory and Spare Parts Optimization',
        contributionClaims: [claim('supply-working-capital', 'forecasted', 'medium')],
      },
    );
    const manufacturingNoise = timelineMarker(
      'manufacturing-noise',
      'Completion blockers closed before release risk',
      '2026-04-22',
      9.2,
      {
        outcomeStatement:
          'Production control can close late-stage blockers before they threaten aircraft release timing.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
      },
    );
    const supportNoise = timelineMarker(
      'customer-support-noise',
      'AOG engineering disposition faster',
      '2026-05-20',
      9.3,
      {
        outcomeStatement:
          'Service engineering can disposition urgent AOG issues before return-to-service delay grows.',
        valueCategoryName: 'Field Service and MRO Support',
      },
    );
    const timeline: TimelineResponse = {
      timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
      storyWindow: storyWindow(),
      programs: [
        seedTimelineProgram(
          'supply-material-review',
          'Material Readiness and Supply Constraints',
          'Supplier control, shortage warning, procurement constraints, and material availability before production need.',
          'Material readiness and supplier control',
          delivered,
          true,
        ),
        seedTimelineProgram(
          'supply-spares-review',
          'MRO Service Spares Recovery',
          'Supply-chain-owned MRO spares, replenishment, stockout recovery, and part availability.',
          'MRO spares recovery and part availability',
          upcoming,
          true,
        ),
        seedTimelineProgram(
          'supply-working-capital-review',
          'MRB, BFE, and Working Capital Readiness',
          'MRB inventory, BFE status, inventory exposure, and finance-reviewed working capital release.',
          'Working capital and inventory exposure',
          workingCapital,
          true,
        ),
        seedTimelineProgram(
          'supply-supplier-control-review',
          'Supplier Control and Procurement Constraint Recovery',
          'Past-due PO lines, supplier recovery, procurement constraints, and shortage escalation.',
          'Supplier control and procurement recovery',
          attention,
          true,
        ),
        seedTimelineProgram(
          'manufacturing-flow-noise',
          'Production Completion Readiness',
          'Build completion, inspection readiness, and release blockers for final assembly.',
          'Production completion and release readiness',
          manufacturingNoise,
          true,
        ),
        seedTimelineProgram(
          'customer-support-noise',
          'MRO and AOG Service Readiness',
          'AOG, field service, service engineering, warranty, depot repair, and return-to-service.',
          'Product support and AOG response',
          supportNoise,
          true,
        ),
      ],
    };

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.exportMetadata.slideTitle).toBe('Supply Chain Value Delivery Timeline');
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Recently delivered for supply chain: Supply planners see supplier delays',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Near-term supply value: MRO planners see spare-part availability before',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Supply attention: Supplier recovery blocked.',
    );
    expect(viewModel.summary.callouts.map((callout) => callout.label)).toEqual([
      'Recent Supply Value',
      'Near-Term Supply Value',
      'Supply Attention',
    ]);
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).toEqual(
      expect.arrayContaining([
        'Material Readiness and Supply Constraints',
        'MRO Service Spares Recovery',
        'MRB, BFE, and Working Capital Readiness',
        'Supplier Control and Procurement Constraint Recovery',
      ]),
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Production Completion Readiness',
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'MRO and AOG Service Readiness',
    );
    expect(viewModel.summary.sponsorAttentionSummary).toContain('Shortage/supply blocker');

    const visibleCardText = viewModel.visibleInitiativeRows
      .flatMap((row) => row.visibleValueCards)
      .map((card) => `${card.title} ${card.businessValue}`)
      .join(' ');
    expect(visibleCardText).not.toMatch(/implemented supplier feed dashboard|added spares screen/i);
    expect(visibleCardText).toContain('supplier delays before shortages');
    expect(visibleCardText).toContain('spare-part availability');
    expect(visibleCardText).toContain('working-capital exposure');
    expect(visibleCardText).toContain('Supplier recovery');
    expect(visibleCardText).not.toContain('Completion blockers closed');
    expect(visibleCardText).not.toContain('AOG engineering disposition');

    const financeReviewCard = visibleValueCards(viewModel).find(
      (card) => card.id === 'supply-working-capital',
    );
    expect(financeReviewCard).toMatchObject({
      status: 'needsValidation',
      statusLabel: 'Finance review',
      visualState: 'evidence-needed',
    });
    expect(financeReviewCard?.statusLabel).not.toBe('Delivered');
    expect(viewModel.summary.financeReviewValueCardCount).toBe(1);
    expect(viewModel.summary.financeReviewFooterNote).toBe(
      'Finance review: forecast savings or capital release need Finance validation.',
    );
  });

  it('publishes a slide-level source-proof cue for supplier/material forecast cards', () => {
    const sourceProofGap = timelineMarker(
      'supplier-source-proof-gap',
      'Supplier recovery needs source proof',
      '2026-06-18',
      8.7,
      {
        outcomeStatement:
          'Supplier recovery teams can brief shortage risk once Supplier Portal, ASN, or ERP confirmation is attached.',
        technicalInputSummary:
          'Supplier commitment and ASN recovery forecast still needs source proof before the executive review.',
        valueCategoryName: 'Supply Chain Performance',
        contributionClaims: [
          {
            ...scheduleContributionClaim,
            id: 'claim-supplier-source-proof-gap',
            valueItemId: 'supplier-source-proof-gap',
            realizationStatus: 'forecasted',
            confidence: 'medium',
            claimSummary:
              'Supplier recovery contribution remains forecast until source proof confirms supplier commitment movement.',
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
          },
        ],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [sourceProofGap],
        valueItemCount: 1,
        averageImpactScore: sourceProofGap.impactScore,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    const sourceProofCard = visibleValueCards(viewModel).find(
      (card) => card.id === 'supplier-source-proof-gap',
    );
    expect(sourceProofCard).toMatchObject({
      statusLabel: 'Source proof',
      sourceProofCaveatLabel: 'Supplier Portal / ASN / ERP confirmation needed',
      visualState: 'evidence-needed',
    });
    expect(viewModel.summary.sourceProofValueCardCount).toBe(1);
    expect(viewModel.summary.sourceProofFooterNote).toBe(
      'Source proof: 1 visible supplier/material value moment needs Supplier Portal / ASN / ERP confirmation before briefing.',
    );
  });

  it('publishes a slide-level source-proof cue for factory-machine forecast cards', () => {
    const sourceProofGap = timelineMarker(
      'machine-source-proof-gap',
      'Machine capacity needs source proof',
      '2026-06-18',
      8.8,
      {
        outcomeStatement:
          'Operations leaders can brief constrained machine capacity once Machine Telemetry, CMMS, or maintenance work-order proof confirms the forecast.',
        technicalInputSummary:
          'OEE and downtime forecast still needs source proof before the executive review.',
        valueCategoryName: 'Manufacturing Performance',
        beneficiaryType: 'manufacturing',
        evidenceSummary: 'Manual machine readiness review needs source-system confirmation.',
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
          {
            ...scheduleContributionClaim,
            id: 'claim-machine-source-proof-gap',
            valueItemId: 'machine-source-proof-gap',
            realizationStatus: 'forecasted',
            confidence: 'medium',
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
          },
        ],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        title: 'Factory machine readiness',
        description: 'OEE, downtime, constrained machine capacity, and CMMS readiness.',
        beneficiarySummary: 'Machine readiness and constrained equipment capacity.',
        valueMarkers: [sourceProofGap],
        valueItemCount: 1,
        averageImpactScore: sourceProofGap.impactScore,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'manufacturing',
      generatedAt: '2026-05-03',
    });

    const sourceProofCard = visibleValueCards(viewModel).find(
      (card) => card.id === 'machine-source-proof-gap',
    );
    expect(sourceProofCard).toMatchObject({
      statusLabel: 'Source proof',
      sourceProofCaveatLabel:
        'Machine Telemetry / CMMS / Maintenance Work Order confirmation needed',
      visualState: 'evidence-needed',
    });
    expect(viewModel.summary.sourceProofValueCardCount).toBe(1);
    expect(viewModel.summary.sourceProofFooterNote).toBe(
      'Source proof: 1 visible factory-machine value moment needs Machine Telemetry / CMMS / Maintenance Work Order confirmation before briefing.',
    );
  });

  it('publishes a slide-level cue when visible value cards lack KPI / Metric links', () => {
    const metricGap = timelineMarker(
      'supplier-proof-metric-gap',
      'Supplier recovery proof needs metric link',
      '2026-06-12',
      8.6,
      {
        outcomeStatement:
          'Supplier recovery teams have a brief-ready value story, but still need a source-owned measure before leadership review.',
        valueCategoryName: 'Supplier Risk Reduction',
        kpis: [],
        contributionClaims: [claim('supplier-proof-metric-gap', 'forecasted', 'medium')],
      },
    );
    const measuredValue = timelineMarker(
      'supplier-proof-measured',
      'Supplier recovery tied to shortage warning',
      '2026-06-20',
      8.4,
      {
        outcomeStatement:
          'Supplier recovery teams can show shortage-warning coverage before material shortages affect completion plans.',
        valueCategoryName: 'Supplier Risk Reduction',
        contributionClaims: [claim('supplier-proof-measured', 'forecasted', 'medium')],
      },
    );
    const timeline = timelineResponse([
      {
        ...parentInitiative,
        valueMarkers: [metricGap, measuredValue],
        valueItemCount: 2,
        averageImpactScore: 8.5,
      },
    ]);

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'supply-chain',
      generatedAt: '2026-05-03',
    });

    expect(
      visibleValueCards(viewModel).find((card) => card.id === 'supplier-proof-metric-gap')
        ?.kpiTags,
    ).toEqual([]);
    expect(viewModel.summary.kpiMetricGapValueCardCount).toBe(1);
    expect(viewModel.summary.kpiMetricGapFooterNote).toBe(
      'KPI / Metric link needed: 1 visible value moment needs a source-owned measure before briefing.',
    );
  });

  it('builds an engineering-specific one-page executive story', () => {
    const delivered = timelineMarker(
      'engineering-delivered',
      'Implemented engineering queue dashboard',
      '2026-04-10',
      9.0,
      {
        outcomeStatement:
          'Manufacturing engineering closes production dispositions before build confidence erodes.',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
        kpis: [],
        contributionClaims: [claim('engineering-delivered', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker(
      'engineering-upcoming',
      'Added PLM change flow view',
      '2026-06-20',
      8.8,
      {
        outcomeStatement:
          'Engineering and shop-floor teams see PLM-to-MES change readiness before routing rework.',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
        kpis: [],
        contributionClaims: [claim('engineering-upcoming', 'forecasted', 'high')],
      },
    );
    const attention = timelineMarker(
      'engineering-attention',
      'Disposition backlog blocker',
      '2026-07-10',
      9.2,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'MRB disposition aging needs sponsor action before high-value hardware remains blocked.',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
        kpis: [],
        contributionClaims: [claim('engineering-attention', 'at_risk', 'low')],
      },
    );
    const serviceEngineering = timelineMarker(
      'engineering-service',
      'Published repair instruction workflow',
      '2026-08-12',
      8.4,
      {
        outcomeStatement:
          'Service engineering can issue approved repair instructions before return-to-service delay grows.',
        valueCategoryName: 'Service Engineering Effectiveness',
        kpis: [],
        contributionClaims: [claim('engineering-service', 'forecasted', 'high')],
      },
    );
    const productionNoise = timelineMarker(
      'engineering-production-noise',
      'Completion blockers closed before release risk',
      '2026-04-24',
      9.3,
      {
        outcomeStatement:
          'Production control can close late-stage blockers before they threaten aircraft release timing.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
        kpis: [],
      },
    );
    const supplyNoise = timelineMarker(
      'engineering-supply-noise',
      'Supplier shortage warning',
      '2026-05-18',
      9.1,
      {
        outcomeStatement:
          'Supply chain teams see shortage and supplier commitment risk before production start.',
        valueCategoryName: 'Material Readiness',
        kpis: [],
      },
    );
    const supportNoise = timelineMarker(
      'engineering-support-noise',
      'AOG case visibility',
      '2026-05-24',
      8.9,
      {
        outcomeStatement:
          'Customer support teams see AOG case aging before operator escalation grows.',
        valueCategoryName: 'Field Service and MRO Support',
        kpis: [],
      },
    );
    const timeline: TimelineResponse = {
      timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
      storyWindow: storyWindow(),
      programs: [
        seedTimelineProgram(
          'engineering-response-review',
          'Manufacturing Engineering Response',
          'Manufacturing engineering response, production issue response, routing quality, and shop-floor engineering support.',
          'Manufacturing engineering response and production confidence',
          delivered,
          true,
        ),
        seedTimelineProgram(
          'engineering-change-flow-review',
          'Engineering Change Flow and Digital Thread Readiness',
          'PLM-to-MES digital thread, engineering change flow, routing clarification, and work-instruction readiness.',
          'Engineering change flow and digital thread',
          upcoming,
          true,
        ),
        seedTimelineProgram(
          'engineering-mrb-disposition-review',
          'MRB / BFE Engineering Disposition Visibility',
          'MRB visibility, BFE visibility, technical disposition aging, and engineering disposition cycle time.',
          'MRB BFE engineering disposition',
          attention,
          true,
        ),
        seedTimelineProgram(
          'service-engineering-review',
          'Service Engineering Repair Instruction Response',
          'Service engineering response, repair instructions, service documentation, and return-to-service technical support.',
          'Service engineering repair instruction readiness',
          serviceEngineering,
          true,
        ),
        seedTimelineProgram(
          'production-completion-noise',
          'Production Completion Readiness',
          'Build completion, inspection readiness, and release blockers for final assembly.',
          'Production completion and release readiness',
          productionNoise,
          true,
        ),
        seedTimelineProgram(
          'material-readiness-noise',
          'Material Readiness and Supply Constraints',
          'Supplier control, shortage warning, procurement constraints, and material availability before production need.',
          'Material readiness and supplier control',
          supplyNoise,
          true,
        ),
        seedTimelineProgram(
          'customer-support-noise',
          'MRO and AOG Service Readiness',
          'AOG, field service, warranty, depot repair, and operator return-to-service coordination.',
          'Product support and AOG response',
          supportNoise,
          true,
        ),
      ],
    };

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'engineering',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.exportMetadata.slideTitle).toBe('Engineering Value Delivery Timeline');
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Recently delivered for engineering: Manufacturing engineering closes production',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Near-term engineering value: Engineering and shop-floor teams see PLM-to-MES',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Engineering attention: Disposition backlog blocker.',
    );
    expect(viewModel.summary.callouts.map((callout) => callout.label)).toEqual([
      'Recent Engineering Value',
      'Near-Term Engineering Value',
      'Engineering Attention',
    ]);
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).toEqual(
      expect.arrayContaining([
        'Manufacturing Engineering Response',
        'Engineering Change Flow and Digital Thread Readiness',
        'MRB / BFE Engineering Disposition Visibility',
        'Service Engineering Repair Instruction Response',
      ]),
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Production Completion Readiness',
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Material Readiness and Supply Constraints',
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'MRO and AOG Service Readiness',
    );
    expect(viewModel.summary.sponsorAttentionSummary).toContain('Engineering blocker');

    const visibleCardText = viewModel.visibleInitiativeRows
      .flatMap((row) => row.visibleValueCards)
      .map((card) => `${card.title} ${card.businessValue}`)
      .join(' ');
    expect(visibleCardText).not.toMatch(
      /implemented engineering queue dashboard|added plm change flow view|published repair instruction workflow/i,
    );
    expect(visibleCardText).toContain('production dispositions');
    expect(visibleCardText).toContain('PLM-to-MES change readiness');
    expect(visibleCardText).toContain('repair instructions');
    expect(visibleCardText).toContain('MRB disposition aging');
    expect(visibleCardText).not.toContain('Supplier shortage warning');
    expect(visibleCardText).not.toContain('Completion blockers closed');
    expect(visibleCardText).not.toContain('AOG case visibility');
  });

  it('builds a customer-support-specific one-page executive story', () => {
    const delivered = timelineMarker(
      'support-delivered',
      'Implemented AOG workflow',
      '2026-04-12',
      9.0,
      {
        outcomeStatement:
          'Support teams return grounded aircraft to service faster with AOG response proof.',
        valueCategoryName: 'Field Service and MRO Support',
        kpis: [],
        contributionClaims: [claim('support-delivered', 'validated', 'high')],
      },
    );
    const upcoming = timelineMarker(
      'support-upcoming',
      'Added field service portal',
      '2026-06-18',
      8.8,
      {
        outcomeStatement:
          'Field teams can reduce customer escalation aging with earlier service recovery signals.',
        valueCategoryName: 'Customer Support Effectiveness',
        kpis: [],
        contributionClaims: [claim('support-upcoming', 'forecasted', 'high')],
      },
    );
    const attention = timelineMarker(
      'support-attention',
      'AOG validation blocked',
      '2026-07-08',
      9.1,
      {
        confidenceLevel: 'low',
        outcomeStatement:
          'Return-to-service story needs validation before support leadership can brief AOG recovery confidence.',
        valueCategoryName: 'Field Service and MRO Support',
        kpis: [],
        contributionClaims: [claim('support-attention', 'at_risk', 'low')],
      },
    );
    const sparesRecovery = timelineMarker(
      'support-spares',
      'Published spares recovery view',
      '2026-08-14',
      8.3,
      {
        outcomeStatement:
          'MRO planners see service-spares recovery before depot repair delays grow.',
        valueCategoryName: 'Inventory and Spare Parts Optimization',
        kpis: [],
        contributionClaims: [claim('support-spares', 'forecasted', 'medium')],
      },
    );
    const productionNoise = timelineMarker(
      'support-production-noise',
      'Completion blockers closed before release risk',
      '2026-04-20',
      9.3,
      {
        outcomeStatement:
          'Production control can close late-stage blockers before they threaten aircraft release timing.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
        kpis: [],
      },
    );
    const supplyNoise = timelineMarker(
      'support-supply-noise',
      'Supplier shortage warning',
      '2026-05-16',
      9.2,
      {
        outcomeStatement:
          'Supply chain teams see shortage and supplier commitment risk before production start.',
        valueCategoryName: 'Material Readiness',
        kpis: [],
      },
    );
    const engineeringNoise = timelineMarker(
      'support-engineering-noise',
      'Engineering response and routing quality',
      '2026-06-12',
      8.9,
      {
        outcomeStatement:
          'Manufacturing engineering closes production dispositions before build confidence erodes.',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
        kpis: [],
      },
    );
    const timeline: TimelineResponse = {
      timeWindow: { startDate: '2026-01-01', endDate: '2026-12-31', view: 'year' },
      storyWindow: storyWindow(),
      programs: [
        seedTimelineProgram(
          'support-aog-review',
          'MRO and AOG Service Readiness',
          'Product support, MRO, AOG response, field service, warranty, depot repair, and return-to-service confidence.',
          'Product support MRO AOG response',
          delivered,
          true,
        ),
        seedTimelineProgram(
          'field-service-review',
          'Field Service and Customer Escalation Recovery',
          'Field service response, customer escalation aging, warranty support, and operator support confidence.',
          'Field service escalation recovery',
          upcoming,
          true,
        ),
        seedTimelineProgram(
          'aog-validation-review',
          'AOG Service Validation and Return-to-Service Support',
          'AOG validation, aircraft-on-ground recovery, service leadership attention, and return-to-service support.',
          'AOG validation and return-to-service support',
          attention,
          true,
        ),
        seedTimelineProgram(
          'depot-spares-review',
          'Depot Repair and Service Spares Recovery',
          'Depot repair, MRO spares, service-parts recovery, spare recovery, and repair turnaround support.',
          'Depot repair and service spares recovery',
          sparesRecovery,
          true,
        ),
        seedTimelineProgram(
          'production-completion-noise',
          'Production Completion Readiness',
          'Build completion, inspection readiness, and release blockers for final assembly.',
          'Production completion and release readiness',
          productionNoise,
          true,
        ),
        seedTimelineProgram(
          'material-readiness-noise',
          'Material Readiness and Supply Constraints',
          'Supplier control, shortage warning, procurement constraints, and material availability before production need.',
          'Material readiness and supplier control',
          supplyNoise,
          true,
        ),
        seedTimelineProgram(
          'engineering-response-noise',
          'Manufacturing Engineering Response',
          'Manufacturing engineering response, production issue response, routing quality, and PLM-to-MES readiness.',
          'Manufacturing engineering response and digital thread',
          engineeringNoise,
          true,
        ),
      ],
    };

    const viewModel = buildPresentationTimelineViewModel({
      timeline,
      filters: { preset: 'presentation' },
      selectedDateHorizon: 'annual',
      selectedPortfolioPreset: 'customer-support',
      generatedAt: '2026-05-03',
    });

    expect(viewModel.exportMetadata.slideTitle).toBe('Customer Support Value Delivery Timeline');
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Recently delivered for customer support: Support teams return grounded aircraft',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Near-term service value: Field teams can reduce customer escalation aging',
    );
    expect(viewModel.exportMetadata.briefingHeadline).toContain(
      'Support attention: AOG validation blocked.',
    );
    expect(viewModel.summary.callouts.map((callout) => callout.label)).toEqual([
      'Recent Support Value',
      'Near-Term Service Value',
      'Support Attention',
    ]);
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).toEqual(
      expect.arrayContaining([
        'MRO and AOG Service Readiness',
        'Field Service and Customer Escalation Recovery',
        'AOG Service Validation and Return-to-Service Support',
        'Depot Repair and Service Spares Recovery',
      ]),
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Production Completion Readiness',
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Material Readiness and Supply Constraints',
    );
    expect(viewModel.visibleProgramGroups.map((group) => group.programName)).not.toContain(
      'Manufacturing Engineering Response',
    );
    expect(viewModel.summary.sponsorAttentionSummary).toContain('AOG/service blocker');

    const visibleCardText = viewModel.visibleInitiativeRows
      .flatMap((row) => row.visibleValueCards)
      .map((card) => `${card.title} ${card.businessValue}`)
      .join(' ');
    expect(visibleCardText).not.toMatch(
      /implemented aog workflow|added field service portal|published spares recovery view/i,
    );
    expect(visibleCardText).toContain('return grounded aircraft to service');
    expect(visibleCardText).toContain('customer escalation aging');
    expect(visibleCardText).toContain('service-spares recovery');
    expect(visibleCardText).toContain('AOG validation blocked');
    expect(visibleCardText).not.toContain('Completion blockers closed');
    expect(visibleCardText).not.toContain('Supplier shortage warning');
    expect(visibleCardText).not.toContain('production dispositions');
  });

  it('resolves presentation defaults and portfolio presets separately from working timeline state', () => {
    const defaults = resolvePresentationTimelineFilters(
      {},
      'strategic',
      { get: () => null },
      '2026-05-08',
    );
    expect(defaults).toMatchObject({
      preset: 'presentation',
      view: 'two_year',
      startDate: '2026-01-01',
      endDate: '2029-12-31',
      recentWindowDays: '180',
      upcomingWindowDays: '540',
    });

    const explicitWindow = resolvePresentationTimelineFilters(
      {
        preset: 'recent_wins',
        startDate: '2026-03-01',
        endDate: '2026-08-31',
        view: 'half_year',
      },
      'annual',
      { get: (name) => (name === 'startDate' ? '2026-03-01' : null) },
      '2026-05-08',
    );
    expect(explicitWindow).toMatchObject({
      preset: 'recent_wins',
      view: 'half_year',
      startDate: '2026-03-01',
      endDate: '2026-08-31',
    });

    expect(
      parsePresentationTimelinePortfolioPreset({
        get: (name) => (name === 'portfolioPreset' ? 'Supply Chain' : null),
      }),
    ).toBe('supply-chain');

    expect(
      parsePresentationTimelineValueFocus({
        get: (name) =>
          name === 'valueFocus' ? 'recent delivered,ready to brief,needs validation' : null,
      }),
    ).toEqual(['recent-delivered', 'ready-to-brief', 'needs-validation']);

    expect(
      parsePresentationTimelineDensity({
        get: (name) => (name === 'density' ? 'Executive Concise' : null),
      }),
    ).toBe('executive-concise');

    expect(
      resolvePresentationTimelineConfiguration({
        selectedDateHorizon: 'strategic',
        density: 'executive-concise',
        maxInitiativeRows: 20,
        maxValueCardsPerInitiative: 0,
        selectedValueFocus: [],
      }),
    ).toMatchObject({
      selectedPortfolioPreset: 'all-programs',
      selectedDateHorizon: 'strategic',
      density: 'executive-concise',
      maxInitiativeRows: 8,
      maxValueCardsPerInitiative: 1,
      selectedValueFocus: ['recent-delivered', 'near-term-upcoming', 'sponsor-attention'],
    });
  });
});

function timelineResponse(
  initiatives: TimelineResponse['programs'][number]['initiatives'],
): TimelineResponse {
  return {
    timeWindow: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      view: 'year',
    },
    storyWindow: storyWindow(),
    programs: [
      {
        ...program,
        initiatives,
        valueItemCount: initiatives.reduce(
          (count, initiative) => count + initiative.valueMarkers.length,
          0,
        ),
        averageImpactScore: 7.8,
      },
    ],
  };
}

function timelineResponseForPrograms(programs: TimelineResponse['programs']): TimelineResponse {
  return {
    timeWindow: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      view: 'year',
    },
    storyWindow: storyWindow(),
    programs,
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
    outcomeStatement: `${title} protects supplier and material readiness decisions.`,
    startDate,
    impactScore,
    timing: startDate <= '2026-05-03' ? 'recent' : 'upcoming',
    updatedAt: `${startDate}T00:00:00.000Z`,
    ...overrides,
  };
}

function groupedCardCopy(
  id: string,
  title: string,
  category: string,
): PresentationTimelineValueCard {
  return {
    id,
    title,
    shortDescription: title,
    businessValue: `${title} improves ${category} confidence before review.`,
    valueScore: 8,
    valueScoreLabel: '8.0',
    status: 'upcoming',
    statusLabel: 'Upcoming',
    visualState: 'forecast',
    date: '2026-06-15',
    initiativeId: 'initiative-1',
    initiativeName: 'Grouped theme test',
    programId: 'program-1',
    programName: category,
    categoryTags: [category],
    kpiTags: [],
    evidenceReadinessLabel: 'Ready to brief',
    readinessStatusLabel: 'Ready to brief',
    compactDisplayLabel: title,
    selectionRoles: ['near-term-upcoming'],
    primarySelectionRole: 'near-term-upcoming',
    decisionNeeded: 'Confirm review',
    leadershipAction: 'Confirm review',
    highImpact: false,
  };
}

function seedTimelineProgramWithMarkers(
  id: string,
  name: string,
  objective: string,
  strategicTheme: string,
  markers: TimelineMarker[],
  preserveMarkerDetails = false,
): TimelineResponse['programs'][number] {
  const base = seedTimelineProgram(
    id,
    name,
    objective,
    strategicTheme,
    markers[0] ?? parentValueMarker,
    preserveMarkerDetails,
  );
  const valueMarkers = preserveMarkerDetails
    ? markers
    : markers.map((marker) => ({
        ...marker,
        kpis: [],
        contributionClaims: [],
      }));
  const averageImpactScore =
    valueMarkers.length > 0
      ? valueMarkers.reduce((total, marker) => total + marker.impactScore, 0) / valueMarkers.length
      : 0;
  return {
    ...base,
    valueItemCount: valueMarkers.length,
    averageImpactScore,
    initiatives: [
      {
        ...base.initiatives[0],
        valueMarkers,
        valueItemCount: valueMarkers.length,
        averageImpactScore,
      },
    ],
  };
}

function seedPresetTimeline(): TimelineResponse {
  const programs = [
    seedTimelineProgram(
      'seed-production',
      'Production Completion Readiness',
      'Completion blocker closure and inspection readiness for final assembly.',
      'Production completion and delivery readiness',
      timelineMarker('seed-production-value', 'Completion blocker closure', '2026-04-15', 8.3, {
        outcomeStatement:
          'Final assembly leaders see completion blockers and inspection readiness earlier.',
        valueCategoryName: 'Production Completion and Delivery Readiness',
      }),
    ),
    seedTimelineProgram(
      'seed-material',
      'Material Readiness and Supply Constraints',
      'Supplier constraints, shortages, purchase order follow-up, and material availability.',
      'Material readiness and supply constraint visibility',
      timelineMarker('seed-material-value', 'Supplier shortage warning', '2026-05-15', 8.1, {
        outcomeStatement:
          'Supply chain teams see shortage and supplier commitment risk before production start.',
        valueCategoryName: 'Material Readiness',
      }),
    ),
    seedTimelineProgram(
      'seed-mrb-bfe',
      'MRB, BFE, and Working Capital Readiness',
      'MRB, BFE, inventory exposure, and working capital visibility.',
      'MRB BFE working capital visibility',
      timelineMarker('seed-mrb-value', 'MRB and BFE exposure review', '2026-06-15', 7.9, {
        outcomeStatement:
          'Leaders see aged MRB, BFE readiness, inventory exposure, and working capital risk.',
        valueCategoryName: 'Inventory and Spare Parts Optimization',
      }),
    ),
    seedTimelineProgram(
      'seed-engineering',
      'Manufacturing Engineering Response',
      'Manufacturing engineering response, digital thread, PLM, routing, and work instructions.',
      'Manufacturing engineering digital thread',
      timelineMarker(
        'seed-engineering-value',
        'Engineering response and routing quality',
        '2026-07-15',
        8.5,
        {
          outcomeStatement:
            'Shop-floor teams get faster engineering response, routing clarity, and PLM-to-MES change readiness.',
          valueCategoryName: 'Manufacturing Engineering Effectiveness',
        },
      ),
    ),
    seedTimelineProgram(
      'seed-aog',
      'MRO and AOG Service Readiness',
      'Product support, MRO, AOG, field service, warranty, depot repair, and return-to-service.',
      'Product support MRO AOG response',
      timelineMarker('seed-aog-value', 'AOG return-to-service response', '2026-08-15', 8.8, {
        outcomeStatement:
          'Customer support teams improve AOG, MRO, field service, depot repair, and return-to-service response.',
        valueCategoryName: 'Field Service and MRO Support',
      }),
    ),
    seedTimelineProgram(
      'seed-machine',
      'Factory Machine Readiness',
      'Machine visibility, predictive maintenance, critical machining, OEE, and downtime.',
      'Machine visibility predictive maintenance',
      timelineMarker(
        'seed-machine-value',
        'Predictive maintenance alert readiness',
        '2026-09-15',
        8.4,
        {
          outcomeStatement:
            'Shop-floor operations leaders use machine telemetry and predictive maintenance alerts to reduce downtime risk.',
          valueCategoryName: 'Operations Technology',
        },
      ),
    ),
  ];
  return {
    timeWindow: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      view: 'year',
    },
    storyWindow: storyWindow(),
    programs,
  };
}

function seedTimelineProgram(
  id: string,
  name: string,
  objective: string,
  strategicTheme: string,
  marker: TimelineMarker,
  preserveMarkerDetails = false,
): TimelineResponse['programs'][number] {
  const cleanMarker = preserveMarkerDetails
    ? marker
    : {
        ...marker,
        kpis: [],
        contributionClaims: [],
      };
  return {
    ...program,
    id,
    name,
    objective,
    description: objective,
    strategicTheme,
    valueItemCount: 1,
    averageImpactScore: marker.impactScore,
    initiatives: [
      {
        ...parentInitiative,
        id: `${id}-initiative`,
        programId: id,
        title: `${name} initiative`,
        shortTitle: name.split(' / ')[0],
        description: objective,
        beneficiarySummary: objective,
        valueMarkers: [cleanMarker],
        valueItemCount: 1,
        averageImpactScore: cleanMarker.impactScore,
      },
    ],
  };
}

function countCardsByRole(cards: Array<{ selectionRoles: string[] }>, role: string) {
  return cards.filter((card) => card.selectionRoles.includes(role)).length;
}

function visibleValueCards(viewModel: ReturnType<typeof buildPresentationTimelineViewModel>) {
  return viewModel.visibleInitiativeRows.flatMap((row) => row.visibleValueCards);
}

function visibleCardText(viewModel: ReturnType<typeof buildPresentationTimelineViewModel>) {
  return visibleValueCards(viewModel)
    .map(
      (card) =>
        `${card.title} ${card.businessValue} ${card.shortDescription} ${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
    )
    .join(' ');
}

function claim(
  valueItemId: string,
  realizationStatus: ValueItemContributionClaim['realizationStatus'],
  confidence: ValueItemContributionClaim['confidence'],
): ValueItemContributionClaim {
  return {
    ...scheduleContributionClaim,
    id: `claim-${valueItemId}`,
    valueItemId,
    realizationStatus,
    confidence,
    evidenceSignalIds: [evidenceSignal.id],
    evidenceSignals: [evidenceSignal],
  };
}

function storyWindow(): NonNullable<TimelineResponse['storyWindow']> {
  return {
    today: '2026-05-03',
    recentWindowDays: 90,
    upcomingWindowDays: 180,
    recentStartDate: '2026-02-02',
    recentEndDate: '2026-05-03',
    upcomingStartDate: '2026-05-04',
    upcomingEndDate: '2026-10-30',
  };
}
