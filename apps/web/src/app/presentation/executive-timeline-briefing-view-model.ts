import { formatNeedleMoverScore } from '@value-trak/types';
import type { PresentationTimelineBudget } from './presentation-timeline-budget';
import type {
  PresentationTimelineCallout,
  PresentationTimelineEmptyState,
  PresentationTimelineExportMetadata,
  PresentationTimelineFilterState,
  PresentationTimelineFocusChip,
  PresentationTimelineInitiativeRow,
  PresentationTimelineLaneLayout,
  PresentationTimelinePreset,
  PresentationTimelineProgramGroup,
  PresentationTimelineSelectionRole,
  PresentationTimelineStatusLabel,
  PresentationTimelineValueCard,
  PresentationTimelineViewModel,
} from './presentation-timeline-view-model';
import type { PresentationTimelineMode } from '../core/value-story-view-state';

export type ExecutiveBriefingBudget = PresentationTimelineBudget;
export type ExecutiveValueCalloutCard = PresentationTimelineValueCard;
export type ExecutiveTimelineHighlight = PresentationTimelineCallout;

export type ExecutiveBriefingOmittedSummary = {
  hiddenInitiativeCount: number;
  hiddenValueItemCount: number;
  groupedValueItemCount: number;
  hiddenSponsorAttentionCount: number;
  filteredSponsorAttentionCount: number;
  overflowSummary: string;
  footerAdvisory: string;
  overloaded: boolean;
  overloadRecommendation: string;
};

export type ExecutiveInitiativeStoryRow = {
  id: string;
  programId: string;
  programName: string;
  programDisplayName: string;
  initiativeId: string;
  initiativeName: string;
  initiativeDisplayName: string;
  businessOutcome: string;
  primaryMetricLabel: string;
  initiativeStatus: PresentationTimelineInitiativeRow['initiativeStatus'];
  startDate: string;
  endDate?: string | null;
  selectedValueCards: ExecutiveValueCalloutCard[];
  valueCardCount: number;
  omittedValueCardCount: number;
  statusLabels: PresentationTimelineStatusLabel[];
  slideRowIndex: number;
  layout: PresentationTimelineLaneLayout;
};

export type ExecutiveProgramStoryGroup = {
  programId: string;
  programName: string;
  programDisplayName: string;
  businessTheme: string;
  businessAreaId?: string;
  sponsorName?: string;
  ownerName?: string;
  rows: ExecutiveInitiativeStoryRow[];
  selectedValueCards: ExecutiveValueCalloutCard[];
  summary: {
    initiativeCount: number;
    valueItemCount: number;
    deliveredCount: number;
    upcomingCount: number;
    attentionNeededCount: number;
    averageValueScore: number;
    averageValueScoreLabel: string;
    healthLabel: string;
    healthTone: PresentationTimelineProgramGroup['summary']['healthTone'];
  };
};

export type ExecutiveTimelineBriefingSummary = {
  programCount: number;
  initiativeCount: number;
  visibleInitiativeCount: number;
  selectedValueCardCount: number;
  deliveredCount: number;
  upcomingCount: number;
  sponsorAttentionCount: number;
  needsValidationCount: number;
  financeReviewValueCardCount: number;
  financeReviewFooterNote: string;
  sourceProofValueCardCount: number;
  sourceProofFooterNote: string;
  kpiMetricGapValueCardCount: number;
  kpiMetricGapFooterNote: string;
};

export type ExecutiveTimelineBriefingViewModel = {
  briefingTitle: string;
  portfolioPreset: PresentationTimelinePreset;
  portfolioPresetLabel: string;
  horizon: PresentationTimelineMode;
  horizonLabel: string;
  storyHeadline: string;
  recentDeliveredHighlight: ExecutiveTimelineHighlight;
  nearTermValueHighlight: ExecutiveTimelineHighlight;
  sponsorAttentionHighlight: ExecutiveTimelineHighlight;
  headerMetricCards: ExecutiveTimelineHighlight[];
  valueFocusChips: PresentationTimelineFocusChip[];
  programStoryGroups: ExecutiveProgramStoryGroup[];
  selectedValueCards: ExecutiveValueCalloutCard[];
  omittedSummary: ExecutiveBriefingOmittedSummary;
  summary: ExecutiveTimelineBriefingSummary;
  emptyState: PresentationTimelineEmptyState | null;
  budget: ExecutiveBriefingBudget;
  exportMetadata: PresentationTimelineExportMetadata;
  filterState: PresentationTimelineFilterState;
  generatedAt: string;
  selectedPortfolioPreset: PresentationTimelinePreset;
  selectedDateHorizon: PresentationTimelineMode;
  visibleInitiativeCount: number;
};

// Stage 2 model: the source PresentationTimelineViewModel may still carry
// filter/detail collections for working-route controls. This function creates
// the executive slide contract after preset filtering, prioritization, hard
// budget enforcement, and card collision layout have already run.
export function buildExecutiveTimelineBriefingViewModel(
  source: PresentationTimelineViewModel,
): ExecutiveTimelineBriefingViewModel {
  const programStoryGroups = source.visibleProgramGroups.map(executiveProgramGroup);
  const selectedValueCards = programStoryGroups.flatMap((group) => group.selectedValueCards);
  const headerMetricCards = source.summary.callouts.slice(
    0,
    source.filterState.budget.maxHeaderMetricCards,
  );
  const recentDeliveredHighlight = highlightFor(
    headerMetricCards,
    'recently-delivered',
    'Recently Delivered',
  );
  const nearTermValueHighlight = highlightFor(headerMetricCards, 'coming-next', 'Near-Term Value');
  const sponsorAttentionHighlight = highlightFor(
    headerMetricCards,
    'decision-needed',
    'Sponsor Attention',
  );

  return {
    briefingTitle: source.exportMetadata.slideTitle,
    portfolioPreset: source.selectedPortfolioPreset,
    portfolioPresetLabel: source.filterState.selectedPortfolioPresetLabel,
    horizon: source.selectedDateHorizon,
    horizonLabel: source.filterState.selectedDateHorizonLabel,
    storyHeadline: source.exportMetadata.briefingHeadline,
    recentDeliveredHighlight,
    nearTermValueHighlight,
    sponsorAttentionHighlight,
    headerMetricCards,
    valueFocusChips: source.summary.focusChips,
    programStoryGroups,
    selectedValueCards,
    omittedSummary: {
      hiddenInitiativeCount: source.summary.hiddenInitiativeCount,
      hiddenValueItemCount: source.summary.hiddenValueItemCount,
      groupedValueItemCount: programStoryGroups.reduce(
        (count, group) =>
          count +
          group.rows.reduce((rowCount, row) => rowCount + row.layout.clusteredEventCount, 0),
        0,
      ),
      hiddenSponsorAttentionCount: source.summary.hiddenSponsorAttentionCount,
      filteredSponsorAttentionCount: source.summary.filteredSponsorAttentionCount,
      overflowSummary: source.summary.overflowSummary,
      footerAdvisory: source.summary.footerAdvisory,
      overloaded: source.summary.overloaded,
      overloadRecommendation: source.summary.overloadRecommendation,
    },
    summary: {
      programCount: programStoryGroups.length,
      initiativeCount: programStoryGroups.reduce((count, group) => count + group.rows.length, 0),
      visibleInitiativeCount: source.summary.visibleInitiativeCount,
      selectedValueCardCount: selectedValueCards.length,
      deliveredCount: selectedValueCards.filter((card) =>
        hasSelectionRole(card, 'recent-delivered'),
      ).length,
      upcomingCount: selectedValueCards.filter((card) =>
        hasSelectionRole(card, 'near-term-upcoming'),
      ).length,
      sponsorAttentionCount: selectedValueCards.filter((card) =>
        hasSelectionRole(card, 'sponsor-attention'),
      ).length,
      needsValidationCount: selectedValueCards.filter((card) => card.status === 'needsValidation')
        .length,
      financeReviewValueCardCount: source.summary.financeReviewValueCardCount,
      financeReviewFooterNote: source.summary.financeReviewFooterNote,
      sourceProofValueCardCount: source.summary.sourceProofValueCardCount,
      sourceProofFooterNote: source.summary.sourceProofFooterNote,
      kpiMetricGapValueCardCount: source.summary.kpiMetricGapValueCardCount,
      kpiMetricGapFooterNote: source.summary.kpiMetricGapFooterNote,
    },
    emptyState: source.summary.emptyState,
    budget: source.filterState.budget,
    exportMetadata: source.exportMetadata,
    filterState: source.filterState,
    generatedAt: source.generatedAt,
    selectedPortfolioPreset: source.selectedPortfolioPreset,
    selectedDateHorizon: source.selectedDateHorizon,
    visibleInitiativeCount: source.summary.visibleInitiativeCount,
  };
}

function executiveProgramGroup(
  group: PresentationTimelineProgramGroup,
): ExecutiveProgramStoryGroup {
  const rows = group.rows.map(executiveInitiativeRow);
  const selectedValueCards = rows.flatMap((row) => row.selectedValueCards);
  return {
    programId: group.programId,
    programName: group.programName,
    programDisplayName: group.programDisplayName,
    businessTheme: group.businessTheme,
    businessAreaId: group.businessAreaId,
    sponsorName: group.sponsorName,
    ownerName: group.ownerName,
    rows,
    selectedValueCards,
    summary: executiveProgramSummary(rows, selectedValueCards),
  };
}

function executiveInitiativeRow(
  row: PresentationTimelineInitiativeRow,
): ExecutiveInitiativeStoryRow {
  const selectedValueCards = [...row.visibleValueCards];
  return {
    id: row.id,
    programId: row.programId,
    programName: row.programName,
    programDisplayName: row.programDisplayName,
    initiativeId: row.initiativeId,
    initiativeName: row.initiativeName,
    initiativeDisplayName: row.initiativeDisplayName,
    businessOutcome: row.businessOutcome,
    primaryMetricLabel: row.primaryMetricLabel,
    initiativeStatus: row.initiativeStatus,
    startDate: row.startDate,
    endDate: row.endDate,
    selectedValueCards,
    valueCardCount: selectedValueCards.length,
    omittedValueCardCount: row.hiddenValueCardCount,
    statusLabels: row.statusLabels,
    slideRowIndex: row.slideRowIndex,
    layout: row.layout,
  };
}

function executiveProgramSummary(
  rows: ExecutiveInitiativeStoryRow[],
  selectedValueCards: ExecutiveValueCalloutCard[],
): ExecutiveProgramStoryGroup['summary'] {
  const averageValueScore = averageScore(selectedValueCards);
  const health = executiveProgramHealthLabel(selectedValueCards);
  return {
    initiativeCount: rows.length,
    valueItemCount: selectedValueCards.length,
    deliveredCount: selectedValueCards.filter((card) => hasSelectionRole(card, 'recent-delivered'))
      .length,
    upcomingCount: selectedValueCards.filter((card) => hasSelectionRole(card, 'near-term-upcoming'))
      .length,
    attentionNeededCount: selectedValueCards.filter(executiveAttentionCard).length,
    averageValueScore,
    averageValueScoreLabel: averageValueScore
      ? `Avg ${formatNeedleMoverScore(averageValueScore)}`
      : '',
    healthLabel: health.healthLabel,
    healthTone: health.healthTone,
  };
}

function highlightFor(
  callouts: readonly ExecutiveTimelineHighlight[],
  id: string,
  label: string,
): ExecutiveTimelineHighlight {
  return (
    callouts.find((callout) => callout.id === id) ?? {
      id,
      label,
      title: 'No value moment in scope',
      detail: 'Adjust filters or widen the horizon before briefing.',
      count: 0,
      countLabel: '0 value moments',
      readinessLabel: 'Needs value moment',
      tone: 'neutral',
      state: 'neutral',
    }
  );
}

function executiveProgramHealthLabel(
  cards: ExecutiveValueCalloutCard[],
): Pick<ExecutiveProgramStoryGroup['summary'], 'healthLabel' | 'healthTone'> {
  if (cards.some((card) => card.status === 'atRisk' || card.visualState === 'at-risk')) {
    return { healthLabel: 'Needs decision', healthTone: 'at-risk' };
  }
  if (
    cards.some(
      (card) => card.status === 'needsValidation' || card.visualState === 'evidence-needed',
    )
  ) {
    return { healthLabel: 'Watch', healthTone: 'evidence-needed' };
  }
  if (cards.some((card) => hasSelectionRole(card, 'recent-delivered'))) {
    return { healthLabel: 'Delivered', healthTone: 'positive' };
  }
  if (cards.some((card) => hasSelectionRole(card, 'near-term-upcoming'))) {
    return { healthLabel: 'Near-term watch', healthTone: 'forecast' };
  }
  return { healthLabel: 'Watch', healthTone: 'neutral' };
}

function executiveAttentionCard(card: ExecutiveValueCalloutCard) {
  return (
    hasSelectionRole(card, 'sponsor-attention') ||
    card.status === 'atRisk' ||
    card.status === 'needsValidation' ||
    card.visualState === 'at-risk' ||
    card.visualState === 'evidence-needed' ||
    card.leadershipAction !== 'Confirm review'
  );
}

function hasSelectionRole(
  card: ExecutiveValueCalloutCard,
  role: PresentationTimelineSelectionRole,
) {
  return card.selectionRoles.includes(role);
}

function averageScore(cards: ExecutiveValueCalloutCard[]) {
  const scores = cards.map((card) => card.valueScore).filter(Number.isFinite);
  if (!scores.length) {
    return 0;
  }
  return Math.round((scores.reduce((total, score) => total + score, 0) / scores.length) * 10) / 10;
}
