export type TimelineGranularity = 'day' | 'week' | 'month';

export type TimelineRectLike = {
  left: number;
  width: number;
};

export type TimelineViewportLike = {
  startDate: string;
  endDate: string;
};

export type TimelineDateRange = {
  startDate: string;
  endDate: string;
};

export type TimelineHorizon = TimelineDateRange;

export type TimelineEditValidationIssue = {
  severity: 'error' | 'warning';
  field: string;
  message: string;
  entityId?: string;
};

export type TimelineEditValidationDraft = {
  createdInitiatives?: Array<{
    id?: string;
    title?: string;
    programId?: string;
    startDate?: string;
    endDate?: string;
  }>;
  createdValueItems?: Array<{
    id?: string;
    title?: string;
    initiativeId?: string;
    startDate?: string;
  }>;
  updatedInitiativeDates?: Record<string, Partial<TimelineDateRange>>;
  updatedValueItemDates?: Record<string, string | undefined>;
};

export type TimelineEditSessionDraft = Required<TimelineEditValidationDraft>;

const DAY_MS = 24 * 60 * 60 * 1000;

export function dateFromTimelineX(
  x: number,
  viewport: TimelineViewportLike,
  timelineRect: TimelineRectLike,
) {
  const start = dateToMs(viewport.startDate);
  const end = dateToMs(viewport.endDate);
  const width = Math.max(1, timelineRect.width);
  const percent = Math.max(0, Math.min(1, (x - timelineRect.left) / width));
  return msToDate(start + (end - start) * percent);
}

export function timelineXFromDate(
  date: string,
  viewport: TimelineViewportLike,
  timelineRect: TimelineRectLike,
) {
  const start = dateToMs(viewport.startDate);
  const end = dateToMs(viewport.endDate);
  const current = dateToMs(date);
  const percent = Math.max(0, Math.min(1, (current - start) / Math.max(1, end - start)));
  return timelineRect.left + timelineRect.width * percent;
}

export function snapDateToTimelineGranularity(
  date: string,
  granularity: TimelineGranularity,
) {
  const value = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(value.getTime())) {
    return date;
  }
  if (granularity === 'day') {
    return msToDate(value.getTime());
  }
  if (granularity === 'week') {
    const day = value.getUTCDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    value.setUTCDate(value.getUTCDate() + mondayOffset);
    return msToDate(value.getTime());
  }
  value.setUTCDate(1);
  return msToDate(value.getTime());
}

export function shiftDateRangeByDelta(
  startDate: string,
  endDate: string,
  deltaMs: number,
): TimelineDateRange {
  return {
    startDate: msToDate(dateToMs(startDate) + deltaMs),
    endDate: msToDate(dateToMs(endDate) + deltaMs),
  };
}

export function clampDateRangeToHorizon(
  startDate: string,
  endDate: string,
  horizon: TimelineHorizon,
): TimelineDateRange {
  const start = dateToMs(startDate);
  const end = dateToMs(endDate);
  const horizonStart = dateToMs(horizon.startDate);
  const horizonEnd = dateToMs(horizon.endDate);
  const duration = Math.max(0, end - start);
  let nextStart = start;
  let nextEnd = end;
  if (nextStart < horizonStart) {
    nextStart = horizonStart;
    nextEnd = horizonStart + duration;
  }
  if (nextEnd > horizonEnd) {
    nextEnd = horizonEnd;
    nextStart = Math.max(horizonStart, horizonEnd - duration);
  }
  return {
    startDate: msToDate(nextStart),
    endDate: msToDate(Math.max(nextStart, nextEnd)),
  };
}

export function resizeTimelineDateRange(
  startDate: string,
  endDate: string,
  edge: 'start' | 'end',
  nextDate: string,
): TimelineDateRange {
  if (edge === 'start') {
    return {
      startDate: nextDate <= endDate ? nextDate : endDate,
      endDate,
    };
  }

  return {
    startDate,
    endDate: nextDate >= startDate ? nextDate : startDate,
  };
}

export function applyTimelineValueItemDateUpdate(
  draft: TimelineEditValidationDraft,
  valueItemId: string,
  nextDate: string,
): TimelineEditSessionDraft {
  return normalizeTimelineEditDraft({
    ...draft,
    updatedValueItemDates: {
      ...(draft.updatedValueItemDates ?? {}),
      [valueItemId]: nextDate,
    },
  });
}

export function normalizeTimelineEditDraft(
  draft: TimelineEditValidationDraft = {},
): TimelineEditSessionDraft {
  return {
    createdInitiatives: [...(draft.createdInitiatives ?? [])],
    createdValueItems: [...(draft.createdValueItems ?? [])],
    updatedInitiativeDates: { ...(draft.updatedInitiativeDates ?? {}) },
    updatedValueItemDates: { ...(draft.updatedValueItemDates ?? {}) },
  };
}

export function isTimelineEditDraftDirty(draft: TimelineEditValidationDraft) {
  const normalized = normalizeTimelineEditDraft(draft);
  return (
    normalized.createdInitiatives.length > 0 ||
    normalized.createdValueItems.length > 0 ||
    Object.keys(normalized.updatedInitiativeDates).length > 0 ||
    Object.keys(normalized.updatedValueItemDates).length > 0
  );
}

export function resetTimelineEditDraft(): TimelineEditSessionDraft {
  return normalizeTimelineEditDraft();
}

export function validateTimelineEditDraft(draft: TimelineEditValidationDraft) {
  const issues: TimelineEditValidationIssue[] = [];
  for (const initiative of draft.createdInitiatives ?? []) {
    const entityId = initiative.id;
    if (!initiative.title?.trim()) {
      issues.push({ severity: 'error', field: 'title', message: 'Initiative title is required.', entityId });
    }
    if (!initiative.programId) {
      issues.push({ severity: 'error', field: 'programId', message: 'Initiative program is required.', entityId });
    }
    validateRequiredDate(issues, 'startDate', initiative.startDate, 'Initiative start date is required.', entityId);
    validateRequiredDate(issues, 'endDate', initiative.endDate, 'Initiative end date is required.', entityId);
    if (initiative.startDate && initiative.endDate && initiative.endDate < initiative.startDate) {
      issues.push({
        severity: 'error',
        field: 'endDate',
        message: 'Initiative end date must be on or after the start date.',
        entityId,
      });
    }
  }
  for (const valueItem of draft.createdValueItems ?? []) {
    const entityId = valueItem.id;
    if (!valueItem.title?.trim()) {
      issues.push({ severity: 'error', field: 'title', message: 'Value item title is required.', entityId });
    }
    if (!valueItem.initiativeId) {
      issues.push({
        severity: 'error',
        field: 'initiativeId',
        message: 'Value item initiative is required.',
        entityId,
      });
    }
    validateRequiredDate(issues, 'startDate', valueItem.startDate, 'Value item date is required.', entityId);
  }
  for (const [entityId, update] of Object.entries(draft.updatedInitiativeDates ?? {})) {
    if (update.startDate) {
      validateRequiredDate(issues, 'startDate', update.startDate, 'Initiative start date is required.', entityId);
    }
    if (update.endDate) {
      validateRequiredDate(issues, 'endDate', update.endDate, 'Initiative end date is required.', entityId);
    }
    if (update.startDate && update.endDate && update.endDate < update.startDate) {
      issues.push({
        severity: 'error',
        field: 'endDate',
        message: 'Initiative end date must be on or after the start date.',
        entityId,
      });
    }
  }
  for (const [entityId, date] of Object.entries(draft.updatedValueItemDates ?? {})) {
    validateRequiredDate(issues, 'startDate', date, 'Value item date is required.', entityId);
  }
  return issues;
}

function validateRequiredDate(
  issues: TimelineEditValidationIssue[],
  field: string,
  date: string | undefined,
  message: string,
  entityId?: string,
) {
  if (!date) {
    issues.push({ severity: 'error', field, message, entityId });
    return;
  }
  if (!Number.isFinite(Date.parse(`${date}T00:00:00Z`))) {
    issues.push({ severity: 'error', field, message: 'Date must be a valid ISO date.', entityId });
  }
}

function dateToMs(date: string) {
  return Date.parse(`${date}T00:00:00Z`);
}

function msToDate(value: number) {
  return new Date(value).toISOString().slice(0, 10);
}
