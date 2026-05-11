export type TimelineGranularity = 'day' | 'week' | 'month';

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
  updatedInitiativeDates?: Record<string, { startDate?: string; endDate?: string }>;
  updatedValueItemDates?: Record<string, string | undefined>;
};

export type TimelineEditValidationIssue = {
  severity: 'error' | 'warning';
  field: string;
  message: string;
  entityId?: string;
};

export function dateFromTimelineX(
  x: number,
  viewport: { startDate: string; endDate: string },
  timelineRect: { left: number; width: number },
) {
  const start = dateToMs(viewport.startDate);
  const end = dateToMs(viewport.endDate);
  const width = Math.max(1, timelineRect.width);
  const percent = Math.max(0, Math.min(1, (x - timelineRect.left) / width));
  return msToDate(start + (end - start) * percent);
}

export function snapDateToTimelineGranularity(date: string, granularity: TimelineGranularity) {
  const value = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(value.getTime())) {
    return date;
  }
  if (granularity === 'day') {
    return msToDate(value.getTime());
  }
  if (granularity === 'week') {
    const day = value.getUTCDay();
    value.setUTCDate(value.getUTCDate() + (day === 0 ? -6 : 1 - day));
    return msToDate(value.getTime());
  }
  value.setUTCDate(1);
  return msToDate(value.getTime());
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
      issues.push({ severity: 'error', field: 'title', message: 'Proof point title is required.', entityId });
    }
    if (!valueItem.initiativeId) {
      issues.push({ severity: 'error', field: 'initiativeId', message: 'Proof point initiative is required.', entityId });
    }
    validateRequiredDate(issues, 'startDate', valueItem.startDate, 'Proof point date is required.', entityId);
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
    validateRequiredDate(issues, 'startDate', date, 'Proof point date is required.', entityId);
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
