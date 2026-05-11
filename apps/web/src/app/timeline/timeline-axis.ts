import { dateOnly, type TimelineZoomLevel } from '@value-trak/types';

export type TimelineTick = { key: string; label: string };
export type TimelineRangePreset = 'rolling' | 'next_12' | 'next_24' | 'calendar_year' | 'custom';
export type SemanticZoomLevel = TimelineZoomLevel;

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MIN_VIEWPORT_DAYS = 7;
export const MAX_VIEWPORT_DAYS = 8 * 365;

export function buildTimelineTicks(
  startDate: string,
  endDate: string,
  zoom: SemanticZoomLevel,
): TimelineTick[] {
  const ticks: TimelineTick[] = [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [{ key: 'window', label: 'Window' }];
  }

  if (zoom === 'weeks') {
    const totalDays = Math.round((end.getTime() - start.getTime()) / DAY_MS);
    const stepDays = totalDays > 21 ? 2 : 1;
    const cursor = new Date(start);
    while (cursor <= end && ticks.length < 72) {
      const month = cursor.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      const day = cursor.getUTCDate();
      ticks.push({ key: cursor.toISOString().slice(0, 10), label: `${month} ${day}` });
      cursor.setUTCDate(cursor.getUTCDate() + stepDays);
    }
    return ticks.length ? ticks : [{ key: 'window', label: 'Window' }];
  }

  if (zoom === 'month') {
    const cursor = new Date(start);
    while (cursor <= end && ticks.length < 72) {
      const month = cursor.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      const day = cursor.getUTCDate();
      ticks.push({ key: cursor.toISOString().slice(0, 10), label: `${month} ${day}` });
      cursor.setUTCDate(cursor.getUTCDate() + 7);
    }
    return ticks.length ? ticks : [{ key: 'window', label: 'Window' }];
  }

  const totalMonths =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth() +
    1;
  const stepMonths = totalMonths > 36 || zoom === 'roadmap' ? 3 : 1;
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cursor <= end && ticks.length < 72) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const label =
      stepMonths === 3
        ? `Q${Math.floor(month / 3) + 1} ${String(year).slice(2)}`
        : `${cursor.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })} ${String(year).slice(2)}`;
    ticks.push({ key: `${year}-${month}`, label });
    cursor.setUTCMonth(cursor.getUTCMonth() + stepMonths);
  }
  return ticks.length ? ticks : [{ key: 'window', label: 'Window' }];
}

export function resolveSemanticZoomLevel(startDate: string, endDate: string): SemanticZoomLevel {
  const duration = dateToUtcMs(endDate) - dateToUtcMs(startDate);
  const days = duration / DAY_MS;
  if (days <= 30) {
    return 'weeks';
  }
  if (days <= 62) {
    return 'month';
  }
  if (days <= 150) {
    return 'quarter';
  }
  if (days <= 330) {
    return 'half_year';
  }
  if (days <= 730) {
    return 'year';
  }
  return 'roadmap';
}

export function dateLeftPercent(date: string, startDate: string, endDate: string) {
  const start = dateToUtcMs(startDate);
  const end = dateToUtcMs(endDate);
  const current = dateToUtcMs(date);
  return Math.max(0, Math.min(100, ((current - start) / Math.max(end - start, 1)) * 100));
}

export function dateWidthPercent(
  startDate: string,
  endDate: string,
  viewportStartDate: string,
  viewportEndDate: string,
) {
  return Math.max(
    3,
    dateLeftPercent(endDate, viewportStartDate, viewportEndDate) -
      dateLeftPercent(startDate, viewportStartDate, viewportEndDate),
  );
}

export function isTimelineDateInRange(date: string, startDate: string, endDate: string) {
  return date >= startDate && date <= endDate;
}

export function clampTimelineDate(date: string, startDate: string, endDate: string) {
  if (date < startDate) {
    return startDate;
  }
  if (date > endDate) {
    return endDate;
  }
  return date;
}

export function addTimelineDays(date: string, days: number) {
  return msToTimelineDate(dateToUtcMs(date) + days * DAY_MS);
}

export function addTimelineYears(date: string, years: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCFullYear(value.getUTCFullYear() + years);
  return dateOnly(value);
}

export function dateToUtcMs(date: string) {
  return Date.parse(`${date}T00:00:00Z`);
}

export function msToTimelineDate(value: number) {
  return new Date(value).toISOString().slice(0, 10);
}
