export type BriefingEmptyStateKey =
  | 'programNoRecentValue'
  | 'programNoUpcomingValue'
  | 'initiativeNoValueItems'
  | 'valueItemNoKpiMetric'
  | 'kpiMetricNoRoadmapValue'
  | 'timelineRowNoValueMoments'
  | 'briefingReadinessNoBlockers'
  | 'searchNoResults';

export type BriefingEmptyStateCopy = {
  title: string;
  explanation: string;
  whyItMatters: string;
  actionLabel?: string;
};

const EMPTY_STATES: Record<BriefingEmptyStateKey, BriefingEmptyStateCopy> = {
  programNoRecentValue: {
    title: 'No recent Value Items yet',
    explanation: 'This Program has no delivered Value Item in the current briefing window.',
    whyItMatters:
      'Leaders need at least one dated proof point to see what business value has already landed.',
    actionLabel: 'Add a delivered Value Item or widen the recent window.',
  },
  programNoUpcomingValue: {
    title: 'No upcoming Value Items yet',
    explanation: 'This Program has no expected Value Item in the current briefing window.',
    whyItMatters:
      'The review cannot show what value is coming next until a dated future proof point is attached.',
    actionLabel: 'Add the next expected Value Item or widen the upcoming window.',
  },
  initiativeNoValueItems: {
    title: 'No Value Items attached yet',
    explanation: 'This Initiative has no dated business value proof point.',
    whyItMatters:
      'Executives can see the workstream, but not the incremental value it has delivered or will deliver.',
    actionLabel: 'Add a Value Item tied to the Program, Initiative, date, and KPI / Metric.',
  },
  valueItemNoKpiMetric: {
    title: 'KPI / Metric link needed',
    explanation: 'This Value Item has business value language but no source-owned KPI / Metric cue.',
    whyItMatters:
      'The briefing needs a measurable outcome signal so the value story is more than a delivery note.',
    actionLabel: 'Link a KPI / Metric before briefing.',
  },
  kpiMetricNoRoadmapValue: {
    title: 'No roadmap value linked yet',
    explanation:
      'This KPI / Metric is source-owned, but no Program, Initiative, or Value Item explains how roadmap work supports it.',
    whyItMatters:
      'Keep it backstage until a value path can show why the metric belongs in the executive review.',
    actionLabel: 'Add or link a Value Item through Briefing Readiness.',
  },
  timelineRowNoValueMoments: {
    title: 'No value moments in this timeline row',
    explanation:
      'This Initiative has planning dates, but no visible recent or upcoming Value Item in the current window.',
    whyItMatters:
      'The timeline reads as a schedule until a value moment shows what business outcome lands.',
    actionLabel: 'Add a Value Item or widen the time horizon.',
  },
  briefingReadinessNoBlockers: {
    title: 'No briefing blockers in this scope',
    explanation:
      'The visible Programs, Initiatives, Value Items, and KPI / Metric links are complete enough for this review lens.',
    whyItMatters:
      'That lets the product owner focus on the value story instead of fixing missing links.',
    actionLabel: 'Keep this check in the review prep path.',
  },
  searchNoResults: {
    title: 'No hierarchy match found',
    explanation:
      'No Program, Initiative, Value Item, KPI / Metric, or backstage support item matches this search.',
    whyItMatters:
      'Try terms from the value hierarchy or an aerospace outcome such as shortage, AOG, completion, MRB, or downtime.',
    actionLabel: 'Clear search and try a broader value phrase.',
  },
};

export function briefingEmptyState(key: BriefingEmptyStateKey): BriefingEmptyStateCopy {
  return EMPTY_STATES[key];
}

export function briefingEmptyStateDescription(key: BriefingEmptyStateKey): string {
  const copy = briefingEmptyState(key);
  return [copy.explanation, copy.whyItMatters, copy.actionLabel ? `Next: ${copy.actionLabel}` : '']
    .filter(Boolean)
    .join(' ');
}
