import {
  dateOnly,
  getBriefingReadiness,
  type BusinessArea,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type Program,
  type ValueItemContributionClaim,
} from '@value-trak/types';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';

export type KpiContributionReadiness = 'validated' | 'forecast' | 'needsEvidence';
export type KpiValueTiming = 'recent' | 'upcoming';

export type KpiContributionPath = {
  valueItemId: string;
  valueItemTitle: string;
  outcomeStatement: string;
  date: string;
  dateLabel: string;
  timing: KpiValueTiming;
  timingLabel: string;
  readiness: KpiContributionReadiness;
  readinessLabel: string;
  programId?: string;
  programName?: string;
  initiativeId?: string;
  initiativeName?: string;
  sourceSystemLabels: string[];
};

export type KpiContributionRow = {
  kpi: Kpi;
  family: string;
  businessAreaLabel: string;
  programs: Array<{ id: string; name: string }>;
  initiatives: Array<{ id: string; name: string }>;
  valueItems: KpiContributionPath[];
  recentValueItems: KpiContributionPath[];
  upcomingValueItems: KpiContributionPath[];
  movementLabel: string;
  movementSummary: string;
  sourceSystemLabels: string[];
  mix: {
    validated: number;
    forecast: number;
    needsEvidence: number;
  };
};

export function buildKpiContributionRows(input: {
  kpis: readonly Kpi[];
  valueItems: readonly IncrementalValueItem[];
  initiatives: readonly Initiative[];
  programs: readonly Program[];
  businessAreas?: readonly BusinessArea[];
  today?: string;
}): KpiContributionRow[] {
  const today = input.today ?? dateOnly();
  const kpiById = new Map(input.kpis.map((kpi) => [kpi.id, kpi]));
  const initiativeById = new Map(
    input.initiatives.map((initiative) => [initiative.id, initiative]),
  );
  const programById = new Map(input.programs.map((program) => [program.id, program]));
  const areaById = new Map((input.businessAreas ?? []).map((area) => [area.id, area]));
  const pathsByKpiId = new Map<string, KpiContributionPath[]>();

  for (const item of input.valueItems) {
    const linkedKpiIds = unique([
      ...(item.kpiIds ?? []),
      ...(item.linkedKPIs ?? []).map((kpi) => kpi.id),
    ]).filter((id) => kpiById.has(id));
    if (!linkedKpiIds.length) {
      continue;
    }

    const initiative = item.initiative ?? initiativeById.get(item.initiativeId);
    const program = initiative ? programById.get(initiative.programId) : undefined;
    const readiness = readinessForValueItem(item);
    const timing = timingForValueItem(item, today);
    const path: KpiContributionPath = {
      valueItemId: item.id,
      valueItemTitle: item.title,
      outcomeStatement: item.outcomeStatement,
      date: item.startDate,
      dateLabel: shortDate(item.startDate),
      timing,
      timingLabel: timing === 'recent' ? 'Recent' : 'Upcoming',
      readiness,
      readinessLabel: readinessLabel(readiness),
      programId: program?.id,
      programName: program?.name,
      initiativeId: initiative?.id,
      initiativeName: initiative?.shortTitle || initiative?.title,
      sourceSystemLabels: sourceSystemsForValueItem(item),
    };

    for (const kpiId of linkedKpiIds) {
      const paths = pathsByKpiId.get(kpiId) ?? [];
      paths.push(path);
      pathsByKpiId.set(kpiId, paths);
    }
  }

  return input.kpis
    .map((kpi) => {
      const valueItems = [...(pathsByKpiId.get(kpi.id) ?? [])].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      const recentValueItems = valueItems
        .filter((item) => item.timing === 'recent')
        .sort((a, b) => b.date.localeCompare(a.date));
      const upcomingValueItems = valueItems
        .filter((item) => item.timing === 'upcoming')
        .sort((a, b) => a.date.localeCompare(b.date));
      const programs = uniqueBy(
        valueItems
          .filter((item) => item.programId && item.programName)
          .map((item) => ({ id: item.programId!, name: item.programName! })),
        (item) => item.id,
      );
      const initiatives = uniqueBy(
        valueItems
          .filter((item) => item.initiativeId && item.initiativeName)
          .map((item) => ({ id: item.initiativeId!, name: item.initiativeName! })),
        (item) => item.id,
      );
      return {
        kpi,
        family: kpiFamily(kpi),
        businessAreaLabel: businessAreaLabelForKpi(kpi, valueItems, programById, areaById),
        programs,
        initiatives,
        valueItems,
        recentValueItems,
        upcomingValueItems,
        movementLabel: movementLabel(recentValueItems.length, upcomingValueItems.length),
        movementSummary: movementSummary(recentValueItems.length, upcomingValueItems.length),
        sourceSystemLabels: unique(valueItems.flatMap((item) => item.sourceSystemLabels)).slice(
          0,
          4,
        ),
        mix: {
          validated: valueItems.filter((item) => item.readiness === 'validated').length,
          forecast: valueItems.filter((item) => item.readiness === 'forecast').length,
          needsEvidence: valueItems.filter((item) => item.readiness === 'needsEvidence').length,
        },
      };
    })
    .sort(
      (a, b) =>
        b.valueItems.length - a.valueItems.length || a.kpi.kpiName.localeCompare(b.kpi.kpiName),
    );
}

export function kpiFamily(kpi: Kpi) {
  return (
    kpi.executiveFamily ||
    kpi.businessCapability ||
    kpi.operationalDomain ||
    kpi.measureCategory ||
    'Other operating measures'
  );
}

export function readinessForValueItem(item: IncrementalValueItem): KpiContributionReadiness {
  const claims = item.contributionClaims ?? [];
  if (!claims.length) {
    return 'needsEvidence';
  }
  if (claims.some((claim) => !claimHasEvidence(claim))) {
    return 'needsEvidence';
  }
  if (claims.some((claim) => claimIsValidated(claim))) {
    return 'validated';
  }
  if (claims.some((claim) => claimIsForecast(claim))) {
    return 'forecast';
  }
  if (claims.some((claim) => claimNeedsEvidenceOrReview(claim))) {
    return 'needsEvidence';
  }
  return 'forecast';
}

export function readinessLabel(readiness: KpiContributionReadiness) {
  if (readiness === 'validated') return 'Delivered';
  if (readiness === 'forecast') return 'Upcoming';
  return 'Missing value link';
}

function timingForValueItem(item: IncrementalValueItem, today: string): KpiValueTiming {
  return item.startDate <= today ? 'recent' : 'upcoming';
}

function movementLabel(recentCount: number, upcomingCount: number) {
  if (recentCount && upcomingCount) {
    return 'Recent support with forecast next';
  }
  if (recentCount) {
    return 'Recent roadmap value support';
  }
  if (upcomingCount) {
    return 'Forecast from upcoming value items';
  }
  return briefingEmptyState('kpiMetricNoRoadmapValue').title;
}

function movementSummary(recentCount: number, upcomingCount: number) {
  const recent = itemCount(recentCount, 'recent value item');
  const upcoming = itemCount(upcomingCount, 'upcoming value item');
  if (recentCount && upcomingCount) {
    return `${recent} and ${upcoming} show roadmap value associated with this source-owned metric.`;
  }
  if (recentCount) {
    return `${recent} show delivered roadmap value associated with this source-owned metric.`;
  }
  if (upcomingCount) {
    return `${upcoming} show forecast influence, not confirmed causation.`;
  }
  return briefingEmptyStateDescription('kpiMetricNoRoadmapValue');
}

function itemCount(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function businessAreaLabelForKpi(
  kpi: Kpi,
  valueItems: readonly KpiContributionPath[],
  programById: ReadonlyMap<string, Program>,
  areaById: ReadonlyMap<string, BusinessArea>,
) {
  const kpiArea = kpi.businessAreaId ? areaById.get(kpi.businessAreaId)?.name : undefined;
  if (kpiArea) return kpiArea;

  const linkedAreaNames = unique(
    valueItems
      .map((item) =>
        item.programId
          ? areaById.get(programById.get(item.programId)?.businessAreaId ?? '')?.name
          : undefined,
      )
      .filter((name): name is string => Boolean(name)),
  );
  if (linkedAreaNames.length === 1) return linkedAreaNames[0];
  if (linkedAreaNames.length > 1) return 'Portfolio-wide';
  return kpiFamily(kpi);
}

function sourceSystemsForValueItem(item: IncrementalValueItem) {
  return unique(
    (item.contributionClaims ?? []).flatMap((claim) =>
      (claim.evidenceSignals ?? []).flatMap((signal) => [
        signal.sourceSystem ?? '',
        signal.sourceLabel ?? '',
      ]),
    ),
  ).filter(Boolean);
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}

function claimNeedsEvidenceOrReview(claim: ValueItemContributionClaim) {
  const readiness = getBriefingReadiness(claim);
  return (
    readiness === 'needs_evidence' ||
    readiness === 'needs_revision' ||
    readiness === 'at_risk' ||
    readiness === 'not_ready'
  );
}

function claimIsValidated(claim: ValueItemContributionClaim) {
  const readiness = getBriefingReadiness(claim);
  return (
    readiness === 'ready' ||
    claim.realizationStatus === 'validated' ||
    claim.realizationStatus === 'realized' ||
    claim.realizationStatus === 'partially_realized'
  );
}

function claimIsForecast(claim: ValueItemContributionClaim) {
  return (
    claim.realizationStatus === 'hypothesized' ||
    claim.realizationStatus === 'planned' ||
    claim.realizationStatus === 'forecasted' ||
    claim.realizationStatus === 'in_progress'
  );
}

function claimHasEvidence(claim: ValueItemContributionClaim) {
  return Boolean((claim.evidenceSignals ?? []).length || claim.evidenceSignalIds.length);
}

function unique(values: readonly string[]) {
  return [...new Set(values)];
}

function uniqueBy<T>(items: readonly T[], keyFor: (item: T) => string) {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = keyFor(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
