import {
  addDays,
  businessOutcomeMetricForKpi,
  classifyValueTiming,
  dateOnly,
  formatNeedleMoverScore,
  getBriefingReadiness,
  leadingOperationalIndicatorForKpi,
  outcomeMetricById,
  resolveStoryWindow,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type Program,
  type TimelineMarker,
  type ValueItemContributionClaim,
} from '@value-trak/types';
import { briefingEmptyState } from './briefing-empty-states';
import { programHealthFromValueItems } from './program-health';

export type ExecutiveStatusLabel =
  | 'On track'
  | 'Watch'
  | 'Needs decision'
  | 'Delivered'
  | 'Upcoming'
  | 'Missing value link';

export type ExecutiveStatusTone =
  | 'on-track'
  | 'watch'
  | 'decision'
  | 'delivered'
  | 'upcoming'
  | 'missing';

export type ExecutiveTiming = 'recent' | 'upcoming' | 'outside';

export type ExecutiveRelationshipLink = {
  id?: string;
  name: string;
};

export type ExecutiveValueItemCardVm = {
  id: string;
  title: string;
  parentProgramId?: string;
  parentProgramName: string;
  parentInitiativeId?: string;
  parentInitiativeName: string;
  hierarchyLabel?: string;
  date: string;
  dateLabel: string;
  timingStatusLabel?: string;
  businessValueStatement: string;
  kpiMetricLabel: string;
  kpiMetricCueLabel?: string;
  kpiMetricIds: string[];
  valueScoreLabel?: string;
  timing: ExecutiveTiming;
  timingLabel: 'Recent' | 'Upcoming' | 'Outside';
  statusLabel: ExecutiveStatusLabel;
  statusTone: ExecutiveStatusTone;
  whyItMatters: string;
  leadershipAttention?: string;
  hasBusinessValueStatement?: boolean;
  hasKpiMetric?: boolean;
  hasInitiativeContext?: boolean;
  hasProgramContext?: boolean;
};

export type ExecutiveProgramCardVm = {
  programId: string;
  programName: string;
  businessAreaName: string;
  valueStory: string;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  topMetricLabel: string;
  initiativeCount: number;
  statusLabel: ExecutiveStatusLabel;
  statusTone: ExecutiveStatusTone;
  statusReason: string;
  whyItMatters: string;
  topActiveInitiativeId?: string;
  topActiveInitiativeName: string;
  recentValueStory: string;
  nextValueStory: string;
  leadershipAttention?: string;
};

export type ExecutiveInitiativeStatusTone = 'onTrack' | 'watch' | 'decision' | 'complete';

export type ExecutiveInitiativeCardVm = {
  initiativeId: string;
  initiativeName: string;
  parentProgramId?: string;
  parentProgramName: string;
  businessAreaName: string;
  businessOutcomeStatement: string;
  startDate: string;
  endDate?: string | null;
  dateLabel: string;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  kpiMetricLabel: string;
  statusLabel: Exclude<ExecutiveStatusLabel, 'Upcoming' | 'Missing value link'>;
  statusTone: ExecutiveInitiativeStatusTone;
  valueItems: ExecutiveValueItemCardVm[];
  whyItMatters: string;
  nextValueMoment: string;
  leadershipAttention?: string;
};

export type ExecutiveKpiMetricSummaryVm = {
  metricLabel: string;
  linkedValueItemCount: number;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  movementLabel: string;
  primaryProgramName: string;
  linkedPrograms: ExecutiveRelationshipLink[];
  linkedInitiatives: ExecutiveRelationshipLink[];
  statusLabel: ExecutiveStatusLabel;
  statusTone: ExecutiveStatusTone;
  supportText: string;
  interpretation: string;
};

export type ExecutivePortfolioSummaryVm = {
  headline: string;
  summary: string;
  dateRangeLabel: string;
  recentCountLabel: string;
  upcomingCountLabel: string;
  programCountLabel: string;
  recentDelivered: ExecutiveValueItemCardVm[];
  upcomingValue: ExecutiveValueItemCardVm[];
  attentionPrograms: ExecutiveProgramCardVm[];
  metricSummaries: ExecutiveKpiMetricSummaryVm[];
};

export type ExecutiveTimelineMarkerVm = ExecutiveValueItemCardVm & {
  markerId: string;
};

export type ExecutiveTimelineRowVm = {
  program: ExecutiveRelationshipLink;
  initiative: ExecutiveRelationshipLink;
  businessValueStatement: string;
  startDate: string;
  endDate?: string | null;
  dateLabel: string;
  recentValueItemCount: number;
  upcomingValueItemCount: number;
  kpiMetricLabel: string;
  statusLabel: ExecutiveStatusLabel;
  statusTone: ExecutiveStatusTone;
  markers: ExecutiveTimelineMarkerVm[];
};

export type ExecutiveBriefingLookup = {
  initiatives?: readonly Initiative[];
  programs?: readonly Program[];
  businessAreas?: readonly BusinessArea[];
  kpis?: readonly Kpi[];
};

export type BuildExecutivePortfolioSummaryInput = ExecutiveBriefingLookup & {
  valueItems: readonly IncrementalValueItem[];
  recentValueItems?: readonly IncrementalValueItem[];
  upcomingValueItems?: readonly IncrementalValueItem[];
  attentionValueItems?: readonly IncrementalValueItem[];
  dateRangeLabel: string;
  today?: string;
};

export function buildExecutivePortfolioSummary(
  input: BuildExecutivePortfolioSummaryInput,
): ExecutivePortfolioSummaryVm {
  const today = input.today ?? dateOnly();
  const recentValueItems =
    input.recentValueItems ?? input.valueItems.filter((item) => item.startDate <= today);
  const upcomingValueItems =
    input.upcomingValueItems ??
    input.valueItems.filter(
      (item) => item.startDate > today && item.startDate <= addDays(today, 180),
    );
  const attentionValueItems = input.attentionValueItems ?? [];
  const lookup = buildExecutiveLookup(input);
  const programCards = buildExecutiveProgramCards({
    programs: input.programs ?? [],
    initiatives: input.initiatives ?? [],
    valueItems: input.valueItems,
    recentValueItems,
    upcomingValueItems,
    businessAreas: input.businessAreas,
    kpis: input.kpis,
    today,
  });
  const strongestProgram = programCards[0]?.programName ?? 'the portfolio';
  const nextValue = [...upcomingValueItems].sort(
    (a, b) => a.startDate.localeCompare(b.startDate) || b.impactScore - a.impactScore,
  )[0];
  const headline = `${itemCount(recentValueItems.length, 'Value Item')} delivered recently; ${itemCount(
    upcomingValueItems.length,
    'Value Item',
  )} coming next.`;
  const nextValueProgram = nextValue
    ? buildExecutiveValueItemCard(nextValue, lookup, { today }).parentProgramName
    : '';
  const baseSummary = nextValue
    ? `${strongestProgram} is carrying the strongest current signal. Next expected value is ${nextValue.title} on ${shortDate(
        nextValue.startDate,
      )}, tied back to ${nextValueProgram}.`
    : `${strongestProgram} is carrying the strongest current signal. No near-term Value Item is forecast in the selected portfolio horizon.`;

  return {
    headline,
    summary: attentionValueItems.length
      ? `${baseSummary} Leadership should watch ${itemCount(
          attentionValueItems.length,
          'value item',
        )} before the next briefing.`
      : baseSummary,
    dateRangeLabel: input.dateRangeLabel,
    recentCountLabel: String(recentValueItems.length),
    upcomingCountLabel: String(upcomingValueItems.length),
    programCountLabel: String(programCards.length),
    recentDelivered: recentValueItems
      .slice(0, 5)
      .map((item) => buildExecutiveValueItemCard(item, lookup, { today })),
    upcomingValue: upcomingValueItems
      .slice(0, 5)
      .map((item) => buildExecutiveValueItemCard(item, lookup, { today })),
    attentionPrograms: attentionProgramCards(programCards),
    metricSummaries: buildExecutiveKpiMetricSummaries({
      valueItems: input.valueItems,
      initiatives: input.initiatives,
      programs: input.programs,
      businessAreas: input.businessAreas,
      kpis: input.kpis,
      today,
    }).slice(0, 3),
  };
}

export function buildExecutiveProgramCard(input: {
  program: Program;
  initiatives: readonly Initiative[];
  valueItems: readonly IncrementalValueItem[];
  recentValueItems?: readonly IncrementalValueItem[];
  upcomingValueItems?: readonly IncrementalValueItem[];
  businessArea?: BusinessArea;
  kpis?: readonly Kpi[];
  today?: string;
}): ExecutiveProgramCardVm {
  const today = input.today ?? dateOnly();
  const initiativeIds = new Set(input.initiatives.map((initiative) => initiative.id));
  const scopedItems = input.valueItems.filter((item) => initiativeIds.has(item.initiativeId));
  const recentItems =
    input.recentValueItems ??
    scopedItems.filter((item) => valueItemTiming(item.startDate, today) === 'recent');
  const upcomingItems =
    input.upcomingValueItems ??
    scopedItems.filter((item) => valueItemTiming(item.startDate, today) === 'upcoming');
  const recentValueItemCount = recentItems.filter((item) =>
    itemBelongsToInitiatives(item, initiativeIds),
  ).length;
  const upcomingValueItemCount = upcomingItems.filter((item) =>
    itemBelongsToInitiatives(item, initiativeIds),
  ).length;
  const lookup = buildExecutiveLookup({
    programs: [input.program],
    initiatives: input.initiatives,
    businessAreas: input.businessArea ? [input.businessArea] : [],
    kpis: input.kpis,
  });
  const metricLabel = topMetricLabel(scopedItems, lookup);
  const health = programHealthFromValueItems(scopedItems);
  const status = programStatus(
    health.tone,
    recentValueItemCount,
    upcomingValueItemCount,
    metricLabel,
  );
  const topInitiative = topActiveInitiative(input.initiatives, scopedItems);
  const topRecentValue = topRecentValueItem(scopedItems, today);
  const nextValue = nextUpcomingValueItem(scopedItems, today);
  const valueStory = programValueStory(input.program, scopedItems);

  return {
    programId: input.program.id,
    programName: input.program.name,
    businessAreaName: input.businessArea?.name ?? 'Portfolio-wide',
    valueStory,
    recentValueItemCount,
    upcomingValueItemCount,
    topMetricLabel: metricLabel,
    initiativeCount: input.initiatives.length,
    statusLabel: status.label,
    statusTone: status.tone,
    statusReason: status.reason,
    whyItMatters: consequenceLineFor([
      valueStory,
      topRecentValue?.outcomeStatement,
      nextValue?.outcomeStatement,
      metricLabel,
      input.businessArea?.name,
    ]),
    topActiveInitiativeId: topInitiative?.id,
    topActiveInitiativeName:
      topInitiative?.shortTitle || topInitiative?.title || 'No active Initiative attached',
    recentValueStory: valueMomentLine(topRecentValue, 'No recent Value Item in this Program view'),
    nextValueStory: valueMomentLine(nextValue, 'No upcoming Value Item in this Program view'),
    leadershipAttention: leadershipAttentionForStatus(status.label),
  };
}

export function buildExecutiveInitiativeCard(input: {
  initiative: Initiative;
  valueItems: readonly IncrementalValueItem[];
  program?: Program;
  businessArea?: BusinessArea;
  kpis?: readonly Kpi[];
  today?: string;
}): ExecutiveInitiativeCardVm {
  const today = input.today ?? dateOnly();
  const lookup = buildExecutiveLookup({
    programs: input.program ? [input.program] : [],
    initiatives: [input.initiative],
    businessAreas: input.businessArea ? [input.businessArea] : [],
    kpis: input.kpis,
  });
  const valueItems = input.valueItems.filter((item) => item.initiativeId === input.initiative.id);
  const valueItemCards = valueItems.map((item) =>
    buildExecutiveValueItemCard(item, lookup, { today }),
  );
  const recentValueItemCount = valueItemCards.filter((item) => item.timing === 'recent').length;
  const upcomingValueItemCount = valueItemCards.filter((item) => item.timing === 'upcoming').length;
  const status = initiativeStatus(input.initiative, valueItemCards);
  const businessOutcomeStatement = conciseSentence(
    input.initiative.beneficiarySummary || input.initiative.description,
    'Business outcome needs a concise value statement before briefing.',
  );

  return {
    initiativeId: input.initiative.id,
    initiativeName: input.initiative.title,
    parentProgramId: input.program?.id,
    parentProgramName: input.program?.name ?? 'No program',
    businessAreaName: input.businessArea?.name ?? 'Unassigned area',
    businessOutcomeStatement,
    startDate: input.initiative.startDate,
    endDate: input.initiative.endDate,
    dateLabel: dateRange(input.initiative.startDate, input.initiative.endDate),
    recentValueItemCount,
    upcomingValueItemCount,
    kpiMetricLabel: topMetricLabel(valueItems, lookup),
    statusLabel: status.label,
    statusTone: status.tone,
    valueItems: valueItemCards,
    whyItMatters: consequenceLineFor([
      businessOutcomeStatement,
      valueItemCards[0]?.businessValueStatement,
      topMetricLabel(valueItems, lookup),
      input.businessArea?.name,
    ]),
    nextValueMoment: initiativeNextValueMoment(valueItemCards),
    leadershipAttention: leadershipAttentionForStatus(status.label),
  };
}

export function buildExecutiveValueItemCard(
  item: IncrementalValueItem,
  lookup: ExecutiveBriefingLookup | ExecutiveLookup = {},
  options: { today?: string } = {},
): ExecutiveValueItemCardVm {
  const resolved = isExecutiveLookup(lookup) ? lookup : buildExecutiveLookup(lookup);
  const initiative = item.initiative ?? resolved.initiativeById.get(item.initiativeId);
  const program = initiative?.programId
    ? resolved.programById.get(initiative.programId)
    : undefined;
  const timing = valueItemTiming(item.startDate, options.today);
  const status = valueItemStatus(item, timing);
  const metric = metricLabelForItem(item, resolved);
  const hasBusinessValueStatement = Boolean(item.outcomeStatement?.trim());
  const hasKpiMetric = metric.label !== 'KPI / Metric link pending';
  const hasInitiativeContext = Boolean(initiative);
  const hasProgramContext = Boolean(program);
  const hasDate = isValidDateOnly(item.startDate);
  const parentProgramName = program?.name ?? 'Program link needed';
  const parentInitiativeName = initiative?.title ?? 'Initiative link needed';
  const timingVerb = timing === 'recent' ? 'Delivered' : 'Upcoming';

  return {
    id: item.id,
    title: item.title?.trim() || 'Value Item title needed',
    parentProgramId: program?.id,
    parentProgramName,
    parentInitiativeId: initiative?.id ?? item.initiativeId,
    parentInitiativeName,
    hierarchyLabel: `${parentProgramName} / ${parentInitiativeName}`,
    date: item.startDate,
    dateLabel: hasDate
      ? `${item.startDate <= (options.today ?? dateOnly()) ? 'Achieved' : 'Expected'} ${shortDate(
          item.startDate,
        )}`
      : 'Date unclear',
    timingStatusLabel: hasDate
      ? `${timingVerb} ${shortDate(item.startDate)}`
      : 'Upcoming date unclear',
    businessValueStatement: conciseSentence(
      item.outcomeStatement,
      'Business value statement needed before this Value Item is briefed.',
    ),
    kpiMetricLabel: metric.label,
    kpiMetricCueLabel: hasKpiMetric ? metric.label : briefingEmptyState('valueItemNoKpiMetric').title,
    kpiMetricIds: metric.ids,
    valueScoreLabel: `Value score ${formatNeedleMoverScore(item.impactScore)}`,
    timing,
    timingLabel: timingLabel(timing),
    statusLabel: status.label,
    statusTone: status.tone,
    whyItMatters: consequenceLineFor([
      item.title,
      item.outcomeStatement,
      metric.label,
      initiative?.title,
      program?.name,
    ]),
    leadershipAttention: leadershipAttentionForStatus(status.label),
    hasBusinessValueStatement,
    hasKpiMetric,
    hasInitiativeContext,
    hasProgramContext,
  };
}

export function buildExecutiveKpiMetricSummaries(input: {
  valueItems: readonly IncrementalValueItem[];
  initiatives?: readonly Initiative[];
  programs?: readonly Program[];
  businessAreas?: readonly BusinessArea[];
  kpis?: readonly Kpi[];
  today?: string;
}): ExecutiveKpiMetricSummaryVm[] {
  const today = input.today ?? dateOnly();
  const lookup = buildExecutiveLookup(input);
  const grouped = new Map<string, IncrementalValueItem[]>();

  for (const item of input.valueItems) {
    for (const label of metricLabelsForItem(item, lookup)) {
      if (label === 'KPI / Metric link pending') {
        continue;
      }
      const current = grouped.get(label) ?? [];
      if (!current.some((existing) => existing.id === item.id)) {
        current.push(item);
      }
      grouped.set(label, current);
    }
  }

  return [...grouped.entries()]
    .map(([metricLabel, linkedItems]) => {
      const cards = linkedItems.map((item) => buildExecutiveValueItemCard(item, lookup, { today }));
      const recentValueItemCount = cards.filter((item) => item.timing === 'recent').length;
      const upcomingValueItemCount = cards.filter((item) => item.timing === 'upcoming').length;
      const status = metricMovementStatus(recentValueItemCount, upcomingValueItemCount);
      const linkedPrograms = uniqueLinks(
        cards.map((card) => ({ id: card.parentProgramId, name: card.parentProgramName })),
      );
      const linkedInitiatives = uniqueLinks(
        cards.map((card) => ({ id: card.parentInitiativeId, name: card.parentInitiativeName })),
      );
      return {
        metricLabel,
        linkedValueItemCount: linkedItems.length,
        recentValueItemCount,
        upcomingValueItemCount,
        movementLabel: metricMovementLabel(recentValueItemCount, upcomingValueItemCount),
        primaryProgramName: linkedPrograms[0]?.name ?? 'Portfolio-wide value',
        linkedPrograms,
        linkedInitiatives,
        statusLabel: status.label,
        statusTone: status.tone,
        supportText:
          "Tied to roadmap Value Items; read movement with the metric owner's source data.",
        interpretation: metricInterpretation(
          metricLabel,
          recentValueItemCount,
          upcomingValueItemCount,
        ),
      };
    })
    .sort(
      (a, b) =>
        b.linkedValueItemCount - a.linkedValueItemCount ||
        b.recentValueItemCount +
          b.upcomingValueItemCount -
          (a.recentValueItemCount + a.upcomingValueItemCount) ||
        a.metricLabel.localeCompare(b.metricLabel),
    );
}

export function buildExecutiveTimelineMarker(
  marker: TimelineMarker,
  context: { initiative?: Initiative; program?: Program } = {},
): ExecutiveTimelineMarkerVm {
  const initiative = context.initiative
    ? ({
        ...context.initiative,
        programId: context.program?.id ?? context.initiative.programId,
      } as Initiative)
    : undefined;
  const card = buildExecutiveValueItemCard(timelineMarkerToValueItem(marker, initiative), {
    initiatives: initiative ? [initiative] : [],
    programs: context.program ? [context.program] : [],
    kpis: marker.kpis,
  });
  const markerTiming = marker.timing ?? card.timing;
  return {
    ...card,
    markerId: marker.id,
    dateLabel: shortDate(marker.startDate),
    timing: markerTiming,
    timingLabel: timingLabel(markerTiming),
    timingStatusLabel: `${markerTiming === 'recent' ? 'Delivered' : markerTiming === 'upcoming' ? 'Upcoming' : 'Timing'} ${shortDate(marker.startDate)}`,
  };
}

export function buildExecutiveTimelineRow(input: {
  initiative: Initiative;
  program: Program;
  markers: readonly TimelineMarker[];
}): ExecutiveTimelineRowVm {
  const markerCards = input.markers.map((marker) =>
    buildExecutiveTimelineMarker(marker, {
      initiative: input.initiative,
      program: input.program,
    }),
  );
  const recentValueItemCount = markerCards.filter((marker) => marker.timing === 'recent').length;
  const upcomingValueItemCount = markerCards.filter(
    (marker) => marker.timing === 'upcoming',
  ).length;
  const status = timelineRowStatus(input.initiative, markerCards);
  return {
    program: { id: input.program.id, name: input.program.name },
    initiative: {
      id: input.initiative.id,
      name: input.initiative.shortTitle || input.initiative.title,
    },
    businessValueStatement: conciseSentence(
      input.initiative.beneficiarySummary || input.initiative.description,
      'Business outcome needs a concise value statement before briefing.',
    ),
    startDate: input.initiative.startDate,
    endDate: input.initiative.endDate,
    dateLabel: dateRange(input.initiative.startDate, input.initiative.endDate),
    recentValueItemCount,
    upcomingValueItemCount,
    kpiMetricLabel: topName(
      markerCards
        .map((marker) => marker.kpiMetricLabel)
        .filter((label) => label !== 'KPI / Metric link pending'),
      'KPI / Metric link pending',
    ),
    statusLabel: status.label,
    statusTone: status.tone,
    markers: markerCards,
  };
}

type ExecutiveLookup = {
  initiativeById: Map<string, Initiative>;
  programById: Map<string, Program>;
  areaById: Map<string, BusinessArea>;
  kpiById: Map<string, Kpi>;
};

function buildExecutiveProgramCards(input: {
  programs: readonly Program[];
  initiatives: readonly Initiative[];
  valueItems: readonly IncrementalValueItem[];
  recentValueItems: readonly IncrementalValueItem[];
  upcomingValueItems: readonly IncrementalValueItem[];
  businessAreas?: readonly BusinessArea[];
  kpis?: readonly Kpi[];
  today: string;
}) {
  const initiativesByProgram = groupBy(input.initiatives, (initiative) => initiative.programId);
  const businessAreaById = new Map((input.businessAreas ?? []).map((area) => [area.id, area]));
  const programById = new Map(input.programs.map((program) => [program.id, program]));
  const programIds = new Set([
    ...input.programs.map((program) => program.id),
    ...input.valueItems
      .map((item) => item.initiative?.programId)
      .filter((id): id is string => Boolean(id)),
  ]);
  return [...programIds]
    .map((programId) => {
      const program = programById.get(programId);
      const initiatives = initiativesByProgram.get(programId) ?? [];
      const initiativeIds = new Set(initiatives.map((initiative) => initiative.id));
      const scopedItems = input.valueItems.filter((item) =>
        itemBelongsToInitiatives(item, initiativeIds),
      );
      if (!program && !scopedItems.length) {
        return null;
      }
      const fallbackProgram = program ?? fallbackProgramFromItems(programId, scopedItems);
      return buildExecutiveProgramCard({
        program: fallbackProgram,
        initiatives,
        valueItems: input.valueItems,
        recentValueItems: input.recentValueItems,
        upcomingValueItems: input.upcomingValueItems,
        businessArea: businessAreaById.get(fallbackProgram.businessAreaId),
        kpis: input.kpis,
        today: input.today,
      });
    })
    .filter((card): card is ExecutiveProgramCardVm => Boolean(card))
    .sort(
      (a, b) =>
        b.recentValueItemCount +
          b.upcomingValueItemCount -
          (a.recentValueItemCount + a.upcomingValueItemCount) ||
        a.programName.localeCompare(b.programName),
    );
}

function buildExecutiveLookup(input: ExecutiveBriefingLookup): ExecutiveLookup {
  return {
    initiativeById: new Map((input.initiatives ?? []).map((item) => [item.id, item])),
    programById: new Map((input.programs ?? []).map((item) => [item.id, item])),
    areaById: new Map((input.businessAreas ?? []).map((item) => [item.id, item])),
    kpiById: new Map((input.kpis ?? []).map((item) => [item.id, item])),
  };
}

function isExecutiveLookup(
  input: ExecutiveBriefingLookup | ExecutiveLookup,
): input is ExecutiveLookup {
  return 'initiativeById' in input;
}

function valueItemTiming(date: string, today = dateOnly()): ExecutiveTiming {
  if (!isValidDateOnly(date)) {
    return 'upcoming';
  }
  const timing = classifyValueTiming(date, resolveStoryWindow({}, today));
  if (timing === 'recent' || timing === 'upcoming') {
    return timing;
  }
  return date <= today ? 'recent' : 'upcoming';
}

function timingLabel(timing: ExecutiveTiming): 'Recent' | 'Upcoming' | 'Outside' {
  if (timing === 'recent') return 'Recent';
  if (timing === 'upcoming') return 'Upcoming';
  return 'Outside';
}

function valueItemStatus(
  item: Pick<IncrementalValueItem, 'kpiIds' | 'linkedKPIs' | 'contributionClaims'>,
  timing: ExecutiveTiming,
): { label: ExecutiveStatusLabel; tone: ExecutiveStatusTone } {
  const linkedMetrics = [...(item.kpiIds ?? []), ...(item.linkedKPIs ?? []).map((kpi) => kpi.id)];
  if (!linkedMetrics.length && !(item.contributionClaims ?? []).length) {
    return { label: 'Missing value link', tone: 'missing' };
  }
  if ((item.contributionClaims ?? []).some((claim) => claimNeedsDecision(claim))) {
    return { label: 'Needs decision', tone: 'decision' };
  }
  if (timing === 'recent') {
    return { label: 'Delivered', tone: 'delivered' };
  }
  if (timing === 'upcoming') {
    return { label: 'Upcoming', tone: 'upcoming' };
  }
  return { label: 'Watch', tone: 'watch' };
}

function initiativeStatus(
  initiative: Initiative,
  valueItems: readonly ExecutiveValueItemCardVm[],
): { label: ExecutiveInitiativeCardVm['statusLabel']; tone: ExecutiveInitiativeStatusTone } {
  if (initiative.status === 'completed') return { label: 'Delivered', tone: 'complete' };
  if (
    initiative.status === 'on_hold' ||
    initiative.status === 'cancelled' ||
    valueItems.some((item) => item.statusLabel === 'Needs decision')
  ) {
    return { label: 'Needs decision', tone: 'decision' };
  }
  if (!valueItems.length || valueItems.some((item) => item.statusLabel === 'Missing value link')) {
    return { label: 'Watch', tone: 'watch' };
  }
  return { label: 'On track', tone: 'onTrack' };
}

function timelineRowStatus(
  initiative: Initiative,
  markers: readonly ExecutiveTimelineMarkerVm[],
): { label: ExecutiveStatusLabel; tone: ExecutiveStatusTone } {
  if (markers.some((marker) => marker.statusLabel === 'Needs decision')) {
    return { label: 'Needs decision', tone: 'decision' };
  }
  if (!markers.length || markers.some((marker) => marker.statusLabel === 'Missing value link')) {
    return { label: 'Missing value link', tone: 'missing' };
  }
  if (initiative.status === 'completed' || markers.every((marker) => marker.timing === 'recent')) {
    return { label: 'Delivered', tone: 'delivered' };
  }
  if (markers.every((marker) => marker.timing === 'upcoming')) {
    return { label: 'Upcoming', tone: 'upcoming' };
  }
  return { label: 'On track', tone: 'on-track' };
}

function programStatus(
  healthTone: string,
  recentCount: number,
  upcomingCount: number,
  metricLabel: string,
): { label: ExecutiveStatusLabel; tone: ExecutiveStatusTone; reason: string } {
  if (metricLabel === 'KPI / Metric link pending') {
    return {
      label: 'Missing value link',
      tone: 'missing',
      reason: 'Connect at least one Value Item to a source-owned KPI / Metric.',
    };
  }
  if (healthTone === 'risk') {
    return {
      label: 'Needs decision',
      tone: 'decision',
      reason: 'Leadership attention is needed before this value story is briefed.',
    };
  }
  if (healthTone === 'watch' || healthTone === 'validation') {
    return {
      label: 'Watch',
      tone: 'watch',
      reason: 'Some value is visible, with proof or timing still being confirmed.',
    };
  }
  if (recentCount > 0 && upcomingCount === 0) {
    return {
      label: 'Delivered',
      tone: 'delivered',
      reason: 'Recent Value Items are carrying the program story.',
    };
  }
  if (recentCount === 0 && upcomingCount > 0) {
    return {
      label: 'Upcoming',
      tone: 'upcoming',
      reason: 'Near-term Value Items are forecast for the next review window.',
    };
  }
  return {
    label: 'On track',
    tone: 'on-track',
    reason: 'Recent and upcoming value are both visible in the portfolio story.',
  };
}

function metricMovementStatus(
  recentCount: number,
  upcomingCount: number,
): { label: ExecutiveStatusLabel; tone: ExecutiveStatusTone } {
  if (recentCount > 0 && upcomingCount > 0) return { label: 'On track', tone: 'on-track' };
  if (upcomingCount > 0) return { label: 'Upcoming', tone: 'upcoming' };
  if (recentCount > 0) return { label: 'Delivered', tone: 'delivered' };
  return { label: 'Watch', tone: 'watch' };
}

function claimNeedsDecision(claim: ValueItemContributionClaim) {
  const readiness = getBriefingReadiness(claim);
  return readiness === 'at_risk' || readiness === 'needs_revision' || readiness === 'not_ready';
}

function metricLabelForItem(item: IncrementalValueItem, lookup: ExecutiveLookup) {
  const metrics = metricLabelsForItem(item, lookup);
  const label = topName(metrics, 'KPI / Metric link pending');
  const ids = unique([
    ...(item.linkedKPIs ?? []).map((kpi) => kpi.id),
    ...(item.kpiIds ?? []),
    ...(item.contributionClaims ?? []).map((claim) => claim.outcomeMetricId),
  ]);
  return { label, ids };
}

function metricLabelsForItem(item: IncrementalValueItem, lookup: ExecutiveLookup) {
  const linkedKpis = [
    ...(item.linkedKPIs ?? []),
    ...(item.kpiIds ?? [])
      .map((id) => lookup.kpiById.get(id))
      .filter((kpi): kpi is Kpi => Boolean(kpi)),
  ];
  const labels = [
    ...linkedKpis.map(executiveMetricLabel),
    ...(item.contributionClaims ?? []).map(
      (claim) => outcomeMetricById(claim.outcomeMetricId)?.name ?? claim.outcomeMetricId,
    ),
  ]
    .map((label) => label?.trim())
    .filter((label): label is string => Boolean(label));
  return unique(labels.length ? labels : ['KPI / Metric link pending']);
}

function executiveMetricLabel(kpi: Kpi) {
  return (
    businessOutcomeMetricForKpi(kpi)?.name ??
    leadingOperationalIndicatorForKpi(kpi)?.name ??
    kpi.primaryMeasureName ??
    kpi.kpiName
  );
}

function topMetricLabel(items: readonly IncrementalValueItem[], lookup: ExecutiveLookup) {
  return topName(
    items.flatMap((item) => metricLabelsForItem(item, lookup)).filter((label) => label.trim()),
    'KPI / Metric link pending',
  );
}

function programValueStory(program: Program | undefined, items: readonly IncrementalValueItem[]) {
  const topItem = [...items].sort((a, b) => b.impactScore - a.impactScore)[0];
  return conciseSentence(
    program?.objective?.trim() || topItem?.outcomeStatement || program?.description?.trim() || '',
    'Value story needs a clearer outcome statement.',
  );
}

function topActiveInitiative(
  initiatives: readonly Initiative[],
  items: readonly IncrementalValueItem[],
) {
  const itemCountByInitiative = new Map<
    string,
    { count: number; score: number; latestDate: string }
  >();
  for (const item of items) {
    const current = itemCountByInitiative.get(item.initiativeId) ?? {
      count: 0,
      score: 0,
      latestDate: '',
    };
    itemCountByInitiative.set(item.initiativeId, {
      count: current.count + 1,
      score: Math.max(current.score, item.impactScore ?? 0),
      latestDate: item.startDate > current.latestDate ? item.startDate : current.latestDate,
    });
  }
  return [...initiatives].sort((a, b) => {
    const aItems = itemCountByInitiative.get(a.id);
    const bItems = itemCountByInitiative.get(b.id);
    const aActive = a.status === 'in_progress' ? 1 : 0;
    const bActive = b.status === 'in_progress' ? 1 : 0;
    return (
      bActive - aActive ||
      (bItems?.count ?? 0) - (aItems?.count ?? 0) ||
      (bItems?.score ?? 0) - (aItems?.score ?? 0) ||
      (bItems?.latestDate ?? '').localeCompare(aItems?.latestDate ?? '') ||
      a.title.localeCompare(b.title)
    );
  })[0];
}

function topRecentValueItem(items: readonly IncrementalValueItem[], today: string) {
  return [...items]
    .filter((item) => valueItemTiming(item.startDate, today) === 'recent')
    .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.impactScore - a.impactScore)[0];
}

function nextUpcomingValueItem(items: readonly IncrementalValueItem[], today: string) {
  return [...items]
    .filter((item) => valueItemTiming(item.startDate, today) === 'upcoming')
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.impactScore - a.impactScore)[0];
}

function valueMomentLine(item: IncrementalValueItem | undefined, fallback: string) {
  if (!item) return fallback;
  return `${item.title} (${shortDate(item.startDate)})`;
}

function initiativeNextValueMoment(items: readonly ExecutiveValueItemCardVm[]) {
  const upcoming = [...items]
    .filter((item) => item.timing === 'upcoming')
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (upcoming) {
    return `${upcoming.title} expected ${shortDate(upcoming.date)}`;
  }
  const recent = [...items]
    .filter((item) => item.timing === 'recent')
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (recent) {
    return `${recent.title} delivered ${shortDate(recent.date)}`;
  }
  return briefingEmptyState('initiativeNoValueItems').title;
}

function leadershipAttentionForStatus(status: ExecutiveStatusLabel) {
  if (status === 'Needs decision') {
    return 'Leadership decision needed before this value story is used in review.';
  }
  if (status === 'Missing value link') {
    return briefingEmptyState('valueItemNoKpiMetric').actionLabel;
  }
  if (status === 'Watch') {
    return 'Confirm timing and source proof before leadership review.';
  }
  return undefined;
}

function consequenceLineFor(values: readonly (string | undefined)[]) {
  const text = values.filter(Boolean).join(' ').toLowerCase();
  if (
    /(aog|aircraft on ground|return to service|mro|depot|field service|operator|warranty|spares)/.test(
      text,
    )
  ) {
    return 'Improves AOG, service, and return-to-service coordination when parts or decisions constrain recovery.';
  }
  if (
    /(supplier|shortage|material|kit|kitting|part availability|purchase order|dock|inventory|stockout)/.test(
      text,
    )
  ) {
    return 'Shows supplier and part-availability risk early enough to protect line starts and service commitments.';
  }
  if (
    /(engineering|mrb|disposition|routing|work instruction|drawing|producibility|digital thread|plm)/.test(
      text,
    )
  ) {
    return 'Shortens the path from production issue to usable engineering decision.';
  }
  if (/(quality|inspection|rework|nonconformance|escape|fpy|first pass|scrap)/.test(text)) {
    return 'Reduces late quality surprises, rework, and release-readiness risk.';
  }
  if (/(machine|maintenance|downtime|oee|fixture|tooling|work center|capacity)/.test(text)) {
    return 'Protects factory capacity by surfacing machine and tooling risk before throughput is lost.';
  }
  if (/(working capital|blocked inventory|cash|inventory exposure|finance)/.test(text)) {
    return 'Reduces working capital tied up in blocked or unclear inventory decisions.';
  }
  if (/(release|completion|handoff|traveler|build readiness|line 2|station|blocker)/.test(text)) {
    return 'Protects aircraft release by exposing completion blockers before final review.';
  }
  if (/(schedule|delivery|throughput|cycle|delay|late)/.test(text)) {
    return 'Protects schedule adherence by turning roadmap work into dated value moments leaders can act on.';
  }
  return conciseSentence(
    values.find((value) => Boolean(value?.trim())),
    'Clarifies how roadmap work changes business outcomes before leadership review.',
  );
}

function metricInterpretation(metricLabel: string, recentCount: number, upcomingCount: number) {
  const countCopy = metricMovementLabel(recentCount, upcomingCount);
  return `${metricLabel} is connected to ${countCopy}; use this as roadmap contribution context, not a standalone enterprise KPI claim.`;
}

function metricMovementLabel(recentCount: number, upcomingCount: number) {
  if (recentCount > 0 && upcomingCount > 0) {
    return `${itemCount(recentCount, 'recent Value Item')} / ${itemCount(
      upcomingCount,
      'upcoming Value Item',
    )}`;
  }
  if (recentCount > 0) return itemCount(recentCount, 'recent Value Item');
  if (upcomingCount > 0) return itemCount(upcomingCount, 'upcoming Value Item');
  return briefingEmptyState('timelineRowNoValueMoments').title;
}

function attentionProgramCards(cards: readonly ExecutiveProgramCardVm[]) {
  const toneRank: Record<ExecutiveStatusTone, number> = {
    decision: 1,
    missing: 2,
    watch: 3,
    upcoming: 4,
    'on-track': 5,
    delivered: 6,
  };
  return cards
    .filter((card) => ['decision', 'missing', 'watch'].includes(card.statusTone))
    .sort(
      (a, b) =>
        toneRank[a.statusTone] - toneRank[b.statusTone] ||
        b.recentValueItemCount +
          b.upcomingValueItemCount -
          (a.recentValueItemCount + a.upcomingValueItemCount) ||
        a.programName.localeCompare(b.programName),
    );
}

function timelineMarkerToValueItem(
  marker: TimelineMarker,
  initiative?: Initiative,
): IncrementalValueItem {
  return {
    id: marker.id,
    initiativeId: initiative?.id ?? '',
    valueCategoryId: marker.valueCategoryId,
    title: marker.title,
    outcomeStatement: marker.outcomeStatement,
    technicalInputSummary: marker.technicalInputSummary,
    impactScore: marker.impactScore,
    impactLabel: marker.impactLabel,
    quantificationType: marker.quantificationType ?? 'directional',
    confidenceLevel: marker.confidenceLevel,
    beneficiaryType: marker.beneficiaryType,
    startDate: marker.startDate,
    endDate: marker.endDate,
    isPointInTime: !marker.endDate || marker.endDate === marker.startDate,
    evidenceSummary: marker.evidenceSummary,
    notes: marker.notes,
    kpiIds: marker.kpis.map((kpi) => kpi.id),
    linkedKPIs: marker.kpis,
    contributionClaims: marker.contributionClaims,
    valueCategory: {
      id: marker.valueCategoryId,
      categoryKey: marker.valueCategoryId,
      categoryName: marker.valueCategoryName,
      description: marker.valueCategoryName,
      colorToken: '#0f8f84',
    },
    initiative,
    createdBy: {
      id: 'timeline',
      displayName: 'Timeline',
      email: 'timeline@outcomeline.local',
      roles: ['contributor'],
      isActive: true,
    },
    updatedAt: marker.updatedAt ?? marker.startDate,
  };
}

function fallbackProgramFromItems(
  programId: string,
  items: readonly IncrementalValueItem[],
): Program {
  const initiative = items[0]?.initiative;
  return {
    id: programId,
    name: 'Unmapped program',
    description: 'Program value story needs clearer ownership.',
    businessAreaId: initiative?.businessAreaId ?? '',
    sponsorName: initiative?.sponsorName ?? 'Unassigned sponsor',
    startDate: initiative?.startDate ?? items[0]?.startDate ?? dateOnly(),
    endDate: initiative?.endDate ?? items[0]?.endDate ?? items[0]?.startDate ?? dateOnly(),
  };
}

function itemBelongsToInitiatives(item: IncrementalValueItem, initiativeIds: ReadonlySet<string>) {
  return (
    initiativeIds.has(item.initiativeId) ||
    Boolean(item.initiative && initiativeIds.has(item.initiative.id))
  );
}

function groupBy<T, TKey>(items: readonly T[], keyFor: (item: T) => TKey) {
  const grouped = new Map<TKey, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    grouped.set(key, [...(grouped.get(key) ?? []), item]);
  }
  return grouped;
}

function uniqueLinks(links: readonly ExecutiveRelationshipLink[]) {
  const seen = new Set<string>();
  const uniqueItems: ExecutiveRelationshipLink[] = [];
  for (const link of links) {
    if (!link.name || link.name === 'Unmapped program' || link.name === 'Unmapped initiative') {
      continue;
    }
    const key = link.id ?? link.name;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueItems.push(link);
    }
  }
  return uniqueItems;
}

function topName(names: readonly string[], fallback: string) {
  const counts = new Map<string, number>();
  for (const name of names) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return (
    [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ??
    fallback
  );
}

function unique(values: readonly string[]) {
  return [...new Set(values.filter((value) => Boolean(value?.trim())))];
}

function conciseSentence(value: string | undefined, fallback: string) {
  const trimmed = executiveSpecificSentence(value?.trim().replace(/\s+/g, ' ') ?? '');
  if (!trimmed) return fallback;
  const firstSentence = trimmed.match(/^.+?[.!?](?:\s|$)/)?.[0]?.trim() ?? trimmed;
  return firstSentence.length > 170 ? `${firstSentence.slice(0, 167).trim()}...` : firstSentence;
}

function executiveSpecificSentence(value: string) {
  if (!value) return value;
  const context = value.toLowerCase();

  if (/supplier/.test(context) && /(delay|shortage|recovery|commitment|promise)/.test(context)) {
    return replaceVagueLead(
      value,
      'Supplier shortage risk surfaced before line impact.',
    );
  }
  if (/(material|part|shortage|kit|kitting)/.test(context) && /(visibility|view|tracking|readiness)/.test(context)) {
    return replaceVagueLead(
      value,
      'Earlier material shortage signals before production or service impact.',
    );
  }
  if (/(mrb|nonconformance|aged inventory|blocked inventory|working capital)/.test(context)) {
    return replaceVagueLead(
      value,
      'Reduced working capital exposure from aged MRB and blocked inventory.',
    );
  }
  if (/(bfe|buyer furnished)/.test(context)) {
    return replaceVagueLead(value, 'Earlier BFE exception signals before receipt or release risk.');
  }
  if (/(aog|return-to-service|return to service|mro|field service|urgent service)/.test(context)) {
    return replaceVagueLead(value, 'Improved AOG recovery coordination when parts or decisions constrain service.');
  }
  if (/(customer case|support case|escalation|operator support)/.test(context)) {
    return replaceVagueLead(value, 'Reduced customer support delay from aged case blockers.');
  }
  if (/(engineering|disposition|routing|work instruction|change flow|plm)/.test(context)) {
    return replaceVagueLead(value, 'Faster engineering response to production and service issues.');
  }
  if (/(machine|equipment|asset|tooling|downtime|capacity|oee)/.test(context)) {
    return replaceVagueLead(value, 'Earlier machine and tooling risk signals before throughput is lost.');
  }
  if (/(completion|closeout|release|inspection hold|documentation|traveler|final assembly|blocker)/.test(context)) {
    return replaceVagueLead(value, 'Reduced delay caused by open production completion blockers.');
  }
  if (/(wip|work-in-progress|in-process|cell-level|cell level|shift handoff)/.test(context)) {
    return replaceVagueLead(value, 'Earlier warning of blocked in-process production work.');
  }
  return value;
}

function replaceVagueLead(value: string, replacement: string) {
  if (
    /^(improved|better|stronger|earlier|clearer)\s+(visibility|view|awareness|tracking|control|coordination|readiness|signal)\b/i.test(
      value,
    ) ||
    /^improved\s+(real-time\s+)?[a-z0-9 /-]+\s+visibility\b/i.test(value) ||
    /^better\s+[a-z0-9 /-]*visibility\b/i.test(value) ||
    /^stronger\s+[a-z0-9 /-]*visibility\b/i.test(value) ||
    /^earlier\s+[a-z0-9 /-]*visibility\b/i.test(value)
  ) {
    return replacement;
  }
  return value;
}

function itemCount(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function shortDate(value: string) {
  if (!isValidDateOnly(value)) {
    return 'date unclear';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}

function isValidDateOnly(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

function dateRange(startDate: string, endDate?: string | null) {
  if (!endDate || endDate === startDate) {
    return shortDate(startDate);
  }
  return `${shortDate(startDate)} - ${shortDate(endDate)}`;
}
