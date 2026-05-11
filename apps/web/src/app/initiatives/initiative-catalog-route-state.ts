import type {
  ImpactBandKey,
  InitiativeGroupMode,
  InitiativeSort,
  ManufacturingDomainFilter,
  ReadinessFilter,
  TimingFilter,
  ValueCountFilter,
  ViewDensity,
} from './initiative-catalog.models';

type QueryReader = {
  get(name: string): string | null;
  getAll?(name: string): string[];
};

export type InitiativeCatalogRouteState = {
  initiativeId?: string;
  search?: string;
  groupBy?: InitiativeGroupMode;
  sortBy?: InitiativeSort;
  programIds?: string[];
  businessAreaIds?: string[];
  outcomeIds?: string[];
  valueTypeIds?: string[];
  status?: string;
  timing?: TimingFilter;
  quarter?: string;
  valueCount?: ValueCountFilter;
  impact?: ImpactBandKey;
  readiness?: ReadinessFilter;
  domain?: ManufacturingDomainFilter;
  noValueItemsOnly?: boolean;
  weakValueStoryOnly?: boolean;
  evidenceNeededOnly?: boolean;
  forecastOnly?: boolean;
  actualValueRecordedOnly?: boolean;
  needsAttentionOnly?: boolean;
  highImpactLowReadinessOnly?: boolean;
  dueThisQuarterOnly?: boolean;
  releaseReadinessOnly?: boolean;
  materialReadinessOnly?: boolean;
  engineeringReadinessOnly?: boolean;
  qualityReworkOnly?: boolean;
  density?: ViewDensity;
  advanced?: boolean;
};

const GROUP_MODES: InitiativeGroupMode[] = [
  'program',
  'businessArea',
  'kpi',
  'valueType',
  'status',
  'quarter',
  'impact',
  'readiness',
];
const SORT_MODES: InitiativeSort[] = [
  'highestImpact',
  'lowestImpact',
  'mostValueItems',
  'fewestValueItems',
  'earliestStart',
  'latestStart',
  'endingSoon',
  'readinessPriority',
  'attentionPriority',
  'programOrder',
  'businessAreaOrder',
  'statusOrder',
];
const TIMING_FILTERS: TimingFilter[] = [
  'all',
  'current',
  'upcoming',
  'endingSoon',
  'past',
  'noTiming',
];
const VALUE_COUNT_FILTERS: ValueCountFilter[] = ['all', 'none', 'has', 'oneTwo', 'threePlus'];
const IMPACT_FILTERS: ImpactBandKey[] = ['all', 'low', 'emerging', 'solid', 'high', 'needle'];
const READINESS_FILTERS: ReadinessFilter[] = [
  'all',
  'readyToBrief',
  'forecast',
  'needsValidation',
  'needsEvidence',
  'noValueStory',
  'atRisk',
];
const DOMAIN_FILTERS: ManufacturingDomainFilter[] = [
  'all',
  'materialReadiness',
  'productionCompletion',
  'qualityMrb',
  'engineeringRelease',
  'serviceReadiness',
  'machineReliability',
  'financeInventory',
];
const DENSITIES: ViewDensity[] = ['comfortable', 'compact'];

export function parseInitiativeCatalogRouteState(params: QueryReader): InitiativeCatalogRouteState {
  return {
    initiativeId: clean(params.get('initiativeId')),
    search: clean(params.get('search')),
    groupBy: oneOf(params.get('group'), GROUP_MODES),
    sortBy: oneOf(params.get('sort'), SORT_MODES),
    programIds: ids(params, 'programIds'),
    businessAreaIds: ids(params, 'businessAreaIds'),
    outcomeIds: ids(params, 'outcomeIds'),
    valueTypeIds: ids(params, 'valueTypeIds'),
    status: clean(params.get('status')),
    timing: oneOf(params.get('timing'), TIMING_FILTERS),
    quarter: clean(params.get('quarter')),
    valueCount: oneOf(params.get('valueCount'), VALUE_COUNT_FILTERS),
    impact: oneOf(params.get('impact'), IMPACT_FILTERS),
    readiness: oneOf(params.get('readiness'), READINESS_FILTERS),
    domain: oneOf(params.get('domain'), DOMAIN_FILTERS),
    noValueItemsOnly: flag(params.get('noValueItems')) || flag(params.get('noValueCoverage')),
    weakValueStoryOnly: flag(params.get('weakValueStory')),
    evidenceNeededOnly: flag(params.get('evidenceNeeded')),
    forecastOnly: flag(params.get('forecastOnly')),
    actualValueRecordedOnly: flag(params.get('actualValueRecorded')),
    needsAttentionOnly: flag(params.get('sponsorAttention')),
    highImpactLowReadinessOnly: flag(params.get('highImpactLowReadiness')),
    dueThisQuarterOnly: flag(params.get('dueThisQuarter')),
    releaseReadinessOnly: flag(params.get('releaseReadiness')),
    materialReadinessOnly: flag(params.get('materialReadiness')),
    engineeringReadinessOnly: flag(params.get('engineeringReadiness')),
    qualityReworkOnly: flag(params.get('qualityRework')),
    density: oneOf(params.get('density'), DENSITIES),
    advanced: flag(params.get('advanced')),
  };
}

export function serializeInitiativeCatalogRouteState(
  state: InitiativeCatalogRouteState,
): Record<string, string> {
  return stripEmpty({
    initiativeId: state.initiativeId,
    search: state.search,
    group: state.groupBy && state.groupBy !== 'program' ? state.groupBy : undefined,
    sort: state.sortBy && state.sortBy !== 'highestImpact' ? state.sortBy : undefined,
    programIds: state.programIds?.join(','),
    businessAreaIds: state.businessAreaIds?.join(','),
    outcomeIds: state.outcomeIds?.join(','),
    valueTypeIds: state.valueTypeIds?.join(','),
    status: state.status,
    timing: state.timing && state.timing !== 'all' ? state.timing : undefined,
    quarter: state.quarter,
    valueCount: state.valueCount && state.valueCount !== 'all' ? state.valueCount : undefined,
    impact: state.impact && state.impact !== 'all' ? state.impact : undefined,
    readiness: state.readiness && state.readiness !== 'all' ? state.readiness : undefined,
    domain: state.domain && state.domain !== 'all' ? state.domain : undefined,
    noValueItems: state.noValueItemsOnly ? '1' : undefined,
    weakValueStory: state.weakValueStoryOnly ? '1' : undefined,
    evidenceNeeded: state.evidenceNeededOnly ? '1' : undefined,
    forecastOnly: state.forecastOnly ? '1' : undefined,
    actualValueRecorded: state.actualValueRecordedOnly ? '1' : undefined,
    sponsorAttention: state.needsAttentionOnly ? '1' : undefined,
    highImpactLowReadiness: state.highImpactLowReadinessOnly ? '1' : undefined,
    dueThisQuarter: state.dueThisQuarterOnly ? '1' : undefined,
    releaseReadiness: state.releaseReadinessOnly ? '1' : undefined,
    materialReadiness: state.materialReadinessOnly ? '1' : undefined,
    engineeringReadiness: state.engineeringReadinessOnly ? '1' : undefined,
    qualityRework: state.qualityReworkOnly ? '1' : undefined,
    density: state.density && state.density !== 'comfortable' ? state.density : undefined,
    advanced: state.advanced ? '1' : undefined,
  });
}

export function routeParamsKey(params: Record<string, string>) {
  return Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

function ids(params: QueryReader, name: string) {
  return unique([params.get(name), ...(params.getAll?.(name) ?? [])]);
}

function unique(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      values
        .flatMap((value) => (value ?? '').split(','))
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

function clean(value: string | null) {
  const trimmed = value?.trim();
  return trimmed || undefined;
}

function flag(value: string | null) {
  return value === '1' || value === 'true' || value === 'yes';
}

function stripEmpty(values: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => Boolean(value))) as Record<
    string,
    string
  >;
}
