import {
  getBriefingReadiness,
  type IncrementalValueItem,
  type Kpi,
  type TimelineMarker,
  type ValueItemContributionClaim,
} from '@value-trak/types';

export type ManufacturingValueChainBucketId =
  | 'plan'
  | 'source'
  | 'build'
  | 'quality'
  | 'deliver'
  | 'support'
  | 'finance';

export type ManufacturingValueChainLensItem = {
  id: string;
  title: string;
  outcomeStatement?: string;
  technicalInputSummary?: string;
  evidenceSummary?: string;
  notes?: string;
  impactScore?: number;
  valueCategoryName?: string;
  valueSubTypeName?: string;
  kpiNames?: readonly string[];
  contributionClaims?: readonly ValueItemContributionClaim[];
};

export type ManufacturingValueChainBucketSummary = {
  id: ManufacturingValueChainBucketId;
  name: string;
  count: number;
  ready: number;
  needsEvidence: number;
  forecast: number;
  topOutcomeExample: string;
};

type BucketDefinition = {
  id: ManufacturingValueChainBucketId;
  name: string;
  keywords: readonly string[];
};

const FORECAST_REALIZATION_STATUSES = new Set([
  'hypothesized',
  'planned',
  'forecasted',
  'in_progress',
]);

const READY_REALIZATION_STATUSES = new Set(['realized', 'validated']);

const BUCKETS: readonly BucketDefinition[] = [
  {
    id: 'finance',
    name: 'Finance / Working Capital',
    keywords: [
      'working capital',
      'capital release',
      'finance',
      'financial',
      'inventory carrying',
      'carrying cost',
      'buffer level',
      'excess inventory',
      'dollars',
    ],
  },
  {
    id: 'support',
    name: 'Support',
    keywords: [
      'aog',
      'aircraft on ground',
      'mro',
      'service',
      'field support',
      'product support',
      'warranty',
      'operator support',
      'return-to-service',
      'repair instruction',
      'technical disposition',
      'spares',
      'fleet readiness',
      'customer support',
    ],
  },
  {
    id: 'source',
    name: 'Source',
    keywords: [
      'source',
      'supplier',
      'procurement',
      'purchase order',
      'past-due po',
      'asn',
      'shortage',
      'material readiness',
      'material availability',
      'kit readiness',
      'kitting',
      'inventory accuracy',
      'stockout',
      'lead time',
      'replenishment',
      'supply chain',
    ],
  },
  {
    id: 'deliver',
    name: 'Deliver',
    keywords: [
      'deliver',
      'delivery',
      'release readiness',
      'aircraft release',
      'ready to ship',
      'ready-to-ship',
      'shipment',
      'final acceptance',
      'completion readiness',
      'record completion',
      'customer delivery',
      'delivery commitment',
    ],
  },
  {
    id: 'plan',
    name: 'Plan',
    keywords: [
      'production planning',
      'plan',
      'planning',
      'schedule',
      'roadmap',
      'demand forecast',
      'capacity',
      'cadence',
      'portfolio',
      'prioritization',
      'commitment',
    ],
  },
  {
    id: 'build',
    name: 'Build',
    keywords: [
      'build',
      'manufacturing engineering',
      'production',
      'manufacturing',
      'shop floor',
      'shop-floor',
      'wip',
      'throughput',
      'bottleneck',
      'routing',
      'work instruction',
      'engineering response',
      'digital thread',
      'plm',
      'mes',
      'tooling',
      'fixture',
      'machine',
      'oee',
      'downtime',
      'process',
    ],
  },
  {
    id: 'quality',
    name: 'Quality',
    keywords: [
      'quality',
      'mrb',
      'nonconformance',
      'ncr',
      'inspection',
      'first pass yield',
      'fpy',
      'rework',
      'scrap',
      'defect',
      'disposition',
      'bfe',
    ],
  },
];

const FALLBACK_BUCKET = BUCKETS.find((bucket) => bucket.id === 'plan') ?? BUCKETS[0];

export function manufacturingValueChainBuckets() {
  return BUCKETS.map(({ id, name }) => ({ id, name }));
}

export function incrementalValueItemToValueChainLensItem(
  item: IncrementalValueItem,
): ManufacturingValueChainLensItem {
  return {
    id: item.id,
    title: item.title,
    outcomeStatement: item.outcomeStatement,
    technicalInputSummary: item.technicalInputSummary,
    evidenceSummary: item.evidenceSummary,
    notes: item.notes,
    impactScore: item.impactScore,
    valueCategoryName: item.valueCategory?.categoryName,
    valueSubTypeName: item.valueSubType?.subtypeName,
    kpiNames: item.linkedKPIs?.map((kpi) => kpi.kpiName),
    contributionClaims: item.contributionClaims,
  };
}

export function timelineMarkerToValueChainLensItem(
  marker: TimelineMarker,
): ManufacturingValueChainLensItem {
  return {
    id: marker.id,
    title: marker.title,
    outcomeStatement: marker.outcomeStatement,
    technicalInputSummary: marker.technicalInputSummary,
    evidenceSummary: marker.evidenceSummary,
    notes: marker.notes,
    impactScore: marker.impactScore,
    valueCategoryName: marker.valueCategoryName,
    kpiNames: marker.kpis.map((kpi: Kpi) => kpi.kpiName),
    contributionClaims: marker.contributionClaims,
  };
}

export function valueChainBucketForItem(
  item: ManufacturingValueChainLensItem,
): ManufacturingValueChainBucketId {
  const categoryText = [item.valueCategoryName, item.valueSubTypeName]
    .filter((value): value is string => Boolean(value))
    .join(' ')
    .toLowerCase();
  const categoryMatch = BUCKETS.find((bucket) =>
    bucket.keywords.some((keyword) => categoryText.includes(keyword)),
  );
  if (categoryMatch) {
    return categoryMatch.id;
  }
  const haystack = normalizedItemText(item);
  return (
    BUCKETS.find((bucket) => bucket.keywords.some((keyword) => haystack.includes(keyword))) ??
    FALLBACK_BUCKET
  ).id;
}

export function buildManufacturingValueChainSummary(
  items: readonly ManufacturingValueChainLensItem[],
): ManufacturingValueChainBucketSummary[] {
  const grouped = new Map<ManufacturingValueChainBucketId, ManufacturingValueChainLensItem[]>();
  for (const item of items) {
    const bucketId = valueChainBucketForItem(item);
    grouped.set(bucketId, [...(grouped.get(bucketId) ?? []), item]);
  }

  return BUCKETS.map((bucket) => {
    const bucketItems = grouped.get(bucket.id) ?? [];
    const topItem = [...bucketItems].sort(
      (a, b) => (b.impactScore ?? 0) - (a.impactScore ?? 0),
    )[0];
    return {
      id: bucket.id,
      name: bucket.name,
      count: bucketItems.length,
      ready: bucketItems.filter((item) => readinessStateForItem(item) === 'ready').length,
      needsEvidence: bucketItems.filter((item) => readinessStateForItem(item) === 'needsEvidence')
        .length,
      forecast: bucketItems.filter((item) => readinessStateForItem(item) === 'forecast').length,
      topOutcomeExample:
        topItem?.outcomeStatement?.trim() || topItem?.title || 'No value item mapped yet.',
    };
  }).filter((bucket) => bucket.count > 0);
}

function readinessStateForItem(
  item: ManufacturingValueChainLensItem,
): 'ready' | 'needsEvidence' | 'forecast' {
  const claims = item.contributionClaims ?? [];
  if (!claims.length) {
    return 'needsEvidence';
  }
  const hasEvidence =
    Boolean(item.evidenceSummary?.trim()) ||
    claims.some((claim) => Boolean(claim.evidenceSignals?.length));
  if (
    claims.some((claim) =>
      ['needs_evidence', 'not_ready', 'at_risk'].includes(getBriefingReadiness(claim)),
    )
  ) {
    return 'needsEvidence';
  }
  if (!hasEvidence) {
    return 'needsEvidence';
  }
  if (claims.some((claim) => getBriefingReadiness(claim) === 'ready')) {
    return 'ready';
  }
  if (claims.some((claim) => READY_REALIZATION_STATUSES.has(claim.realizationStatus))) {
    return 'ready';
  }
  if (claims.some((claim) => FORECAST_REALIZATION_STATUSES.has(claim.realizationStatus))) {
    return 'forecast';
  }
  if (
    claims.some((claim) =>
      ['needs_validation', 'needs_revision'].includes(getBriefingReadiness(claim)),
    )
  ) {
    return 'needsEvidence';
  }
  return 'needsEvidence';
}

function normalizedItemText(item: ManufacturingValueChainLensItem) {
  return [
    item.valueCategoryName,
    item.valueSubTypeName,
    ...(item.kpiNames ?? []),
    item.title,
    item.outcomeStatement,
    item.technicalInputSummary,
    item.evidenceSummary,
    item.notes,
    ...(item.contributionClaims ?? []).flatMap((claim) => [
      claim.claimSummary,
      claim.valueHypothesis,
      claim.leadershipInterpretation,
      claim.forecastedImpact?.displayValue,
      claim.forecastedImpact?.assumption,
      ...(claim.evidenceSignals ?? []).flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.sourceSystem,
        signal.sourceLabel,
        signal.displayValue,
      ]),
    ]),
  ]
    .filter((value): value is string => Boolean(value))
    .join(' ')
    .toLowerCase();
}
