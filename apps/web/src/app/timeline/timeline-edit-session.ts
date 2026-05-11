import {
  needleMoverBandLabel,
  type BusinessArea,
  type CreateInitiativeRequest,
  type CreateValueItemRequest,
  type IncrementalValueItem,
  type Initiative,
  type Program,
  type TimelineMarker,
  type TimelineResponse,
  type UserSummary,
  type ValueCategory,
} from '@value-trak/types';

export type DraftInitiative = {
  id: string;
  title: string;
  programId: string;
  parentInitiativeId: string;
  businessAreaId: string;
  beneficiarySummary: string;
  startDate: string;
  endDate: string;
};

export type DraftValueItem = {
  id: string;
  initiativeId: string;
  title: string;
  outcomeStatement: string;
  valueCategoryId: string;
  valueSubTypeId: string;
  impactScore: number;
  startDate: string;
};

export type TimelineEditSession = {
  createdInitiatives: DraftInitiative[];
  createdValueItems: DraftValueItem[];
  updatedInitiativeDates: Record<string, { startDate: string; endDate: string }>;
  updatedValueItemDates: Record<string, string>;
};

type TimelineDraftProjectionContext = {
  initiatives: readonly Initiative[];
  valueItems: readonly IncrementalValueItem[];
  categories: readonly ValueCategory[];
};

type TimelineCreateRequestContext = {
  programs: readonly Program[];
  initiatives: readonly Initiative[];
  businessAreas: readonly BusinessArea[];
};

const DEFAULT_DRAFT_OWNER: UserSummary = {
  id: 'timeline-edit-draft',
  email: 'timeline-edit@outcomeline.local',
  displayName: 'Timeline Edit Draft',
  roles: ['contributor'],
  isActive: true,
};

export function emptyTimelineEditSession(): TimelineEditSession {
  return {
    createdInitiatives: [],
    createdValueItems: [],
    updatedInitiativeDates: {},
    updatedValueItemDates: {},
  };
}

export function mergeTimelineWithEditSession(
  timeline: TimelineResponse,
  session: TimelineEditSession,
  context: TimelineDraftProjectionContext,
): TimelineResponse {
  const programs = timeline.programs.map((program) => {
    const createdInitiatives = session.createdInitiatives
      .filter((draft) => draft.programId === program.id)
      .map((draft) => draftToTimelineInitiative(draft, context));
    const initiatives = [...program.initiatives, ...createdInitiatives].map((initiative) => {
      const dateUpdate = session.updatedInitiativeDates[initiative.id];
      const valueMarkers = [
        ...initiative.valueMarkers.map((marker) => {
          const startDate = session.updatedValueItemDates[marker.id] ?? marker.startDate;
          return startDate === marker.startDate ? marker : { ...marker, startDate };
        }),
        ...session.createdValueItems
          .filter((draft) => draft.initiativeId === initiative.id)
          .map((draft) => draftToTimelineMarker(draft, context.categories)),
      ];
      return {
        ...initiative,
        startDate: dateUpdate?.startDate ?? initiative.startDate,
        endDate: dateUpdate?.endDate ?? initiative.endDate,
        valueMarkers,
        valueItemCount: valueMarkers.length,
      };
    });
    return {
      ...program,
      initiatives,
      valueItemCount:
        program.valueItemCount +
        createdInitiatives.reduce((count, initiative) => count + initiative.valueMarkers.length, 0) +
        session.createdValueItems.filter((draft) =>
          initiatives.some((initiative) => initiative.id === draft.initiativeId),
        ).length,
    };
  });
  return { ...timeline, programs };
}

export function toCreateInitiativeRequest(
  draft: DraftInitiative,
  context: TimelineCreateRequestContext,
): CreateInitiativeRequest {
  const program = context.programs.find((candidate) => candidate.id === draft.programId);
  const parent = context.initiatives.find((candidate) => candidate.id === draft.parentInitiativeId);
  const title = draft.title.trim() || 'New roadmap initiative';
  return {
    programId: draft.programId,
    parentInitiativeId: draft.parentInitiativeId || null,
    title,
    shortTitle: title.slice(0, 42),
    description: parent
      ? `Drafted from Timeline Edit Mode under ${parent.title}.`
      : 'Drafted from Timeline Edit Mode.',
    initiativeType: 'enhancement',
    status: 'planned',
    businessAreaId: draft.businessAreaId || program?.businessAreaId || context.businessAreas[0]?.id || '',
    sponsorName: program?.sponsorName || 'Timeline planning',
    beneficiarySummary: draft.beneficiarySummary || parent?.beneficiarySummary || program?.name || '',
    startDate: draft.startDate,
    endDate: draft.endDate,
  };
}

export function toCreateValueItemRequest(draft: DraftValueItem): CreateValueItemRequest {
  return {
    initiativeId: draft.initiativeId,
    valueCategoryId: draft.valueCategoryId,
    valueSubTypeId: draft.valueSubTypeId || undefined,
    title: draft.title.trim() || 'New value moment',
    outcomeStatement: draft.outcomeStatement.trim() || 'Business value outcome to be captured.',
    impactScore: draft.impactScore,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    startDate: draft.startDate,
    isPointInTime: true,
    kpiIds: [],
  };
}

function draftToTimelineInitiative(
  draft: DraftInitiative,
  context: TimelineDraftProjectionContext,
): TimelineResponse['programs'][number]['initiatives'][number] {
  const owner = context.initiatives[0]?.owner ?? context.valueItems[0]?.createdBy ?? DEFAULT_DRAFT_OWNER;
  return {
    id: draft.id,
    programId: draft.programId,
    parentInitiativeId: draft.parentInitiativeId || null,
    title: draft.title,
    shortTitle: draft.title.slice(0, 42),
    description: 'Drafted from Timeline Edit Mode.',
    initiativeType: 'enhancement',
    status: 'planned',
    businessAreaId: draft.businessAreaId,
    owner,
    sponsorName: 'Timeline planning',
    beneficiarySummary: draft.beneficiarySummary,
    startDate: draft.startDate,
    endDate: draft.endDate,
    valueItemCount: 0,
    averageImpactScore: 0,
    valueMarkers: [],
  };
}

function draftToTimelineMarker(
  draft: DraftValueItem,
  categories: readonly ValueCategory[],
): TimelineMarker {
  const category = categories.find((candidate) => candidate.id === draft.valueCategoryId);
  return {
    id: draft.id,
    title: draft.title,
    outcomeStatement: draft.outcomeStatement,
    startDate: draft.startDate,
    impactScore: draft.impactScore,
    impactLabel: needleMoverBandLabel(draft.impactScore),
    valueCategoryId: draft.valueCategoryId,
    valueCategoryName: category?.categoryName ?? 'Business value',
    kpis: [],
  };
}
