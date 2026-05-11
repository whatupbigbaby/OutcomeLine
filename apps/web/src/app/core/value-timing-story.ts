import {
  dateOnly,
  getBriefingReadiness,
  type IncrementalValueItem,
  type Initiative,
  type Program,
} from '@value-trak/types';
import { buildExecutiveValueItemRollup } from './executive-value-rollups';

export type ValueTimingStoryBucketKey =
  | 'recentlyDelivered'
  | 'landingThisQuarter'
  | 'upcoming'
  | 'needsValidation';

export type ValueTimingStoryItem = {
  id: string;
  title: string;
  outcome: string;
  date: string;
  dateLabel: string;
  readinessLabel: string;
  programName?: string;
  initiativeName?: string;
  routerLink?: string[];
};

export type ValueTimingStoryBucket = {
  key: ValueTimingStoryBucketKey;
  label: string;
  count: number;
  summary: string;
  items: ValueTimingStoryItem[];
};

export type ValueTimingStory = {
  buckets: ValueTimingStoryBucket[];
  headline: string;
};

export type ValueTimingStoryContext = {
  programs?: readonly Program[];
  initiatives?: readonly Initiative[];
  today?: string;
  itemLimit?: number;
};

export function classifyValueItemTimingStory(
  item: IncrementalValueItem,
  options: { today?: string } = {},
): ValueTimingStoryBucketKey {
  const today = options.today ?? dateOnly();
  const rollup = buildExecutiveValueItemRollup([item]);
  const needsValidation =
    rollup.validationOrEvidenceNeeded > 0 ||
    (item.contributionClaims ?? []).some((claim) =>
      ['needs_validation', 'needs_revision', 'needs_evidence', 'not_ready'].includes(
        getBriefingReadiness(claim),
      ),
    );

  if (needsValidation || (item.startDate <= today && rollup.forecastReviewNeeded > 0)) {
    return 'needsValidation';
  }

  if (item.startDate <= today) {
    return 'recentlyDelivered';
  }

  if (item.startDate <= currentQuarterEnd(today)) {
    return 'landingThisQuarter';
  }

  return 'upcoming';
}

export function buildValueTimingStory(
  valueItems: readonly IncrementalValueItem[],
  context: ValueTimingStoryContext = {},
): ValueTimingStory {
  const today = context.today ?? dateOnly();
  const itemLimit = context.itemLimit ?? 2;
  const programsById = new Map((context.programs ?? []).map((program) => [program.id, program]));
  const initiativesById = new Map(
    (context.initiatives ?? []).map((initiative) => [initiative.id, initiative]),
  );
  const buckets = new Map<ValueTimingStoryBucketKey, ValueTimingStoryItem[]>(
    bucketOrder.map((key) => [key, []]),
  );

  for (const item of valueItems) {
    const bucket = classifyValueItemTimingStory(item, { today });
    const initiative = item.initiative ?? initiativesById.get(item.initiativeId);
    const program = initiative?.programId ? programsById.get(initiative.programId) : undefined;
    buckets.get(bucket)?.push({
      id: item.id,
      title: item.title,
      outcome: item.outcomeStatement,
      date: item.startDate,
      dateLabel: shortDate(item.startDate),
      readinessLabel: readinessLabelForItem(item),
      programName: program?.name,
      initiativeName: initiative?.title,
      routerLink: program?.id ? ['/programs', program.id] : undefined,
    });
  }

  const sortedBuckets = bucketOrder.map((key) => {
    const items = [...(buckets.get(key) ?? [])].sort((a, b) =>
      key === 'recentlyDelivered' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    );
    return {
      key,
      label: bucketLabels[key],
      count: items.length,
      summary: bucketSummary(key, items.length),
      items: items.slice(0, itemLimit),
    };
  });

  return {
    buckets: sortedBuckets,
    headline: storyHeadline(sortedBuckets),
  };
}

const bucketOrder: ValueTimingStoryBucketKey[] = [
  'recentlyDelivered',
  'landingThisQuarter',
  'upcoming',
  'needsValidation',
];

const bucketLabels: Record<ValueTimingStoryBucketKey, string> = {
  recentlyDelivered: 'Recently delivered',
  landingThisQuarter: 'Landing this quarter',
  upcoming: 'Upcoming',
  needsValidation: 'Watch',
};

function readinessLabelForItem(item: IncrementalValueItem) {
  const rollup = buildExecutiveValueItemRollup([item]);
  if (rollup.readyToBrief) {
    return 'Delivered';
  }
  if (rollup.actualOrObserved) {
    return 'Delivered';
  }
  if (rollup.needsEvidence) {
    return 'Missing value link';
  }
  if (rollup.needsValidation) {
    return 'Watch';
  }
  if (rollup.forecastReviewNeeded) {
    return 'Upcoming';
  }
  return 'Upcoming';
}

function bucketSummary(key: ValueTimingStoryBucketKey, count: number) {
  const noun = count === 1 ? 'value item' : 'value items';
  switch (key) {
    case 'recentlyDelivered':
      return count
        ? `${count} ${noun} landed with reviewable readiness posture.`
        : 'No recently landed value items in this view.';
    case 'landingThisQuarter':
      return count
        ? `${count} ${noun} land in the current quarter.`
        : 'No current-quarter value landing in this view.';
    case 'upcoming':
      return count
        ? `${count} ${noun} sit beyond the current quarter.`
        : 'No later upcoming value in this view.';
    case 'needsValidation':
      return count
        ? `${count} ${noun} need a stronger value link before briefing.`
        : 'No watch items in this view.';
  }
}

function storyHeadline(buckets: ValueTimingStoryBucket[]) {
  const recent = buckets.find((bucket) => bucket.key === 'recentlyDelivered')?.count ?? 0;
  const quarter = buckets.find((bucket) => bucket.key === 'landingThisQuarter')?.count ?? 0;
  const validation = buckets.find((bucket) => bucket.key === 'needsValidation')?.count ?? 0;
  return `${recent} recently delivered, ${quarter} landing this quarter, ${validation} on watch.`;
}

function currentQuarterEnd(today: string) {
  const date = new Date(`${today}T00:00:00Z`);
  const quarterEndMonth = Math.floor(date.getUTCMonth() / 3) * 3 + 2;
  const quarterEnd = new Date(Date.UTC(date.getUTCFullYear(), quarterEndMonth + 1, 0));
  return quarterEnd.toISOString().slice(0, 10);
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}
