import {
  dateOnly,
  formatNeedleMoverScore,
  type BusinessArea,
  type ConfidenceLevel,
  type Program,
  type TimelinePreset,
  type TimelineView,
  type TimelineZoomLevel,
  type ValueCategory,
  type ValueStoryFilters,
} from '@value-trak/types';

type QueryReader = {
  get(name: string): string | null;
  getAll?(name: string): string[];
};

export type ScopeChipInput = {
  filters: ValueStoryFilters;
  businessAreas?: BusinessArea[];
  programs?: Program[];
  categories?: ValueCategory[];
  includeDate?: boolean;
};

export type PresentationTimelineMode = 'near-term' | 'annual' | 'strategic';

export function defaultTimelineWindow(reference: Date | string = new Date()) {
  const today = dateOnly(reference);
  return {
    startDate: addYears(today, -1),
    endDate: addYears(today, 3),
  };
}

export function parseValueStoryViewState(params: QueryReader, fallbackPreset?: TimelinePreset): ValueStoryFilters {
  const preset = params.get('preset') ?? params.get('displayMode');
  const view = params.get('view');
  const programIds = parseProgramIds(params);
  const defaults = defaultTimelineWindow();
  const viewportStart = params.get('viewportStart') ?? params.get('startDate') ?? defaults.startDate;
  const viewportEnd = params.get('viewportEnd') ?? params.get('endDate') ?? defaults.endDate;
  const timelineHorizonStart = params.get('timelineHorizonStart') ?? defaults.startDate;
  const timelineHorizonEnd = params.get('timelineHorizonEnd') ?? defaults.endDate;
  const zoomLevel = params.get('zoomLevel');
  return stripEmptyFilters({
    preset: isTimelinePreset(preset) ? preset : fallbackPreset,
    view: isTimelineView(view) ? view : undefined,
    startDate: viewportStart,
    endDate: viewportEnd,
    viewportStart,
    viewportEnd,
    timelineHorizonStart,
    timelineHorizonEnd,
    zoomLevel: isTimelineZoomLevel(zoomLevel) ? zoomLevel : undefined,
    businessAreaId: params.get('businessAreaId') ?? undefined,
    programId: programIds.length === 1 ? programIds[0] : undefined,
    programIds: programIds.length ? programIds.join(',') : undefined,
    valueCategoryId: params.get('valueCategoryId') ?? undefined,
    impactScore: params.get('impactScore') ?? undefined,
    confidence: isConfidenceLevel(params.get('confidence')) ? params.get('confidence') as ConfidenceLevel : undefined,
    recentWindowDays: params.get('recentWindowDays') ?? undefined,
    upcomingWindowDays: params.get('upcomingWindowDays') ?? undefined,
    reviewBaselineDate: params.get('reviewBaselineDate') ?? undefined,
    initiativeIds: parseDelimitedParam(params, 'initiativeIds').join(',') || undefined,
    valueItemIds: parseDelimitedParam(params, 'valueItemIds').join(',') || undefined,
    evidenceSignalIds: parseDelimitedParam(params, 'evidenceSignalIds').join(',') || undefined,
  });
}

export function serializeValueStoryViewState(filters: ValueStoryFilters): ValueStoryFilters {
  const programIds = programIdArray(filters);
  const viewportStart = filters.viewportStart ?? filters.startDate;
  const viewportEnd = filters.viewportEnd ?? filters.endDate;
  return stripEmptyFilters({
    ...filters,
    startDate: viewportStart,
    endDate: viewportEnd,
    viewportStart,
    viewportEnd,
    programId: undefined,
    programIds: programIds.length ? programIds.join(',') : undefined,
    initiativeIds: uniqueCompact([filters.initiativeIds]).join(',') || undefined,
    valueItemIds: uniqueCompact([filters.valueItemIds]).join(',') || undefined,
    evidenceSignalIds: uniqueCompact([filters.evidenceSignalIds]).join(',') || undefined,
  });
}

export function programIdArray(filters: Pick<ValueStoryFilters, 'programId' | 'programIds'>): string[] {
  return uniqueCompact([...(filters.programIds?.split(',') ?? []), filters.programId]);
}

export function withProgramIds(filters: ValueStoryFilters, programIds: string[]): ValueStoryFilters {
  return serializeValueStoryViewState({ ...filters, programId: undefined, programIds: uniqueCompact(programIds).join(',') });
}

export function parsePresentationTimelineMode(
  params: QueryReader,
  fallback: PresentationTimelineMode = 'annual',
): PresentationTimelineMode {
  const mode = params.get('mode');
  return isPresentationTimelineMode(mode) ? mode : fallback;
}

export function presentationTimelineModeLabel(mode: PresentationTimelineMode) {
  const labels: Record<PresentationTimelineMode, string> = {
    'near-term': 'Near-term execution',
    annual: 'Annual operating review',
    strategic: 'Strategic value roadmap',
  };
  return labels[mode];
}

export function surfacePath(surfaceType: string) {
  const paths: Record<string, string> = {
    timeline: '/timeline',
    dashboard: '/dashboard',
    'presentation-timeline': '/presentation/timeline',
    'presentation-dashboard': '/presentation/dashboard',
    'capture-timeline': '/capture/timeline',
    'capture-dashboard': '/capture/dashboard',
  };
  return paths[surfaceType] ?? '/timeline';
}

export function presetLabel(value: TimelinePreset) {
  const labels: Record<TimelinePreset, string> = {
    full: 'Full Roadmap',
    value_focus: 'Value Focus',
    recent_wins: 'Recent Wins',
    upcoming: 'Upcoming Value',
    presentation: 'Presentation',
  };
  return labels[value];
}

export function buildScopeChips({ filters, businessAreas = [], programs = [], categories = [], includeDate = true }: ScopeChipInput) {
  const chips: string[] = [];
  const defaults = defaultTimelineWindow();
  const viewportStart = filters.viewportStart ?? filters.startDate ?? defaults.startDate;
  const viewportEnd = filters.viewportEnd ?? filters.endDate ?? defaults.endDate;
  if (filters.preset) {
    chips.push(presetLabel(filters.preset));
  }
  if (includeDate) {
    chips.push(`${viewportStart} to ${viewportEnd}`);
  }

  const businessArea = businessAreas.find((area) => area.id === filters.businessAreaId);
  const selectedProgramIds = new Set(programIdArray(filters));
  const selectedPrograms = programs.filter((item) => selectedProgramIds.has(item.id));
  const category = categories.find((item) => item.id === filters.valueCategoryId);
  if (businessArea) {
    chips.push(businessArea.name);
  } else if (filters.businessAreaId) {
    chips.push('Filtered business area');
  }
  if (selectedPrograms.length) {
    if (selectedPrograms.length <= 3) {
      chips.push(...selectedPrograms.map((program) => program.name));
    } else {
      chips.push(`${selectedPrograms.length} programs selected`);
    }
  } else if (selectedProgramIds.size) {
    chips.push(selectedProgramIds.size === 1 ? 'Filtered program' : `${selectedProgramIds.size} programs selected`);
  }
  if (category) {
    chips.push(category.categoryName);
  } else if (filters.valueCategoryId) {
    chips.push('Filtered category');
  }
  if (filters.impactScore) {
    chips.push(`Impact Index ${formatNeedleMoverScore(filters.impactScore)}+`);
  }
  if (filters.confidence) {
    chips.push(`${capitalize(filters.confidence)} confidence`);
  }
  return chips;
}

function stripEmptyFilters(filters: ValueStoryFilters): ValueStoryFilters {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => Boolean(value))) as ValueStoryFilters;
}

function parseProgramIds(params: QueryReader) {
  const repeated = params.getAll?.('programId') ?? [];
  return uniqueCompact([params.get('programIds'), params.get('programId'), ...repeated]);
}

function parseDelimitedParam(params: QueryReader, name: string) {
  return uniqueCompact([params.get(name), ...(params.getAll?.(name) ?? [])]);
}

function uniqueCompact(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      values
        .flatMap((value) => (value ?? '').split(','))
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

function isTimelinePreset(value: string | null): value is TimelinePreset {
  return value === 'full' || value === 'value_focus' || value === 'recent_wins' || value === 'upcoming' || value === 'presentation';
}

function isTimelineView(value: string | null): value is TimelineView {
  return value === 'quarter' || value === 'half_year' || value === 'year' || value === 'two_year';
}

function isTimelineZoomLevel(value: string | null): value is TimelineZoomLevel {
  return (
    value === 'roadmap' ||
    value === 'year' ||
    value === 'half_year' ||
    value === 'quarter' ||
    value === 'month' ||
    value === 'weeks'
  );
}

function isPresentationTimelineMode(value: string | null): value is PresentationTimelineMode {
  return value === 'near-term' || value === 'annual' || value === 'strategic';
}

function isConfidenceLevel(value: string | null): value is ConfidenceLevel {
  return value === 'high' || value === 'medium' || value === 'low';
}

function capitalize(value: string) {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function addYears(date: string, years: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCFullYear(value.getUTCFullYear() + years);
  return dateOnly(value);
}
