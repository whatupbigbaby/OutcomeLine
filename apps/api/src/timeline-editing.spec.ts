import {
  applyTimelineValueItemDateUpdate,
  clampDateRangeToHorizon,
  dateFromTimelineX,
  isTimelineEditDraftDirty,
  resetTimelineEditDraft,
  resizeTimelineDateRange,
  shiftDateRangeByDelta,
  snapDateToTimelineGranularity,
  timelineXFromDate,
  validateTimelineEditDraft,
} from '@value-trak/types';

describe('Timeline Edit Mode helpers', () => {
  const viewport = { startDate: '2026-01-01', endDate: '2026-01-31' };
  const rect = { left: 100, width: 300 };

  it('converts between x positions and dates inside the visible timeline', () => {
    expect(dateFromTimelineX(100, viewport, rect)).toBe('2026-01-01');
    expect(dateFromTimelineX(400, viewport, rect)).toBe('2026-01-31');
    expect(timelineXFromDate('2026-01-16', viewport, rect)).toBe(250);
  });

  it('snaps dates to day, week, or month granularity', () => {
    expect(snapDateToTimelineGranularity('2026-05-06', 'day')).toBe('2026-05-06');
    expect(snapDateToTimelineGranularity('2026-05-06', 'week')).toBe('2026-05-04');
    expect(snapDateToTimelineGranularity('2026-05-06', 'month')).toBe('2026-05-01');
  });

  it('preserves duration when shifting an initiative range', () => {
    expect(shiftDateRangeByDelta('2026-01-01', '2026-01-31', 125 * 24 * 60 * 60 * 1000)).toEqual({
      startDate: '2026-05-06',
      endDate: '2026-06-05',
    });
  });

  it('clamps dragged ranges to the loaded roadmap horizon', () => {
    expect(
      clampDateRangeToHorizon('2025-12-01', '2026-01-15', {
        startDate: '2026-01-01',
        endDate: '2026-12-31',
      }),
    ).toEqual({ startDate: '2026-01-01', endDate: '2026-02-15' });
  });

  it('keeps end date fixed when resizing from the left edge', () => {
    expect(resizeTimelineDateRange('2026-01-01', '2026-01-31', 'start', '2026-01-12')).toEqual({
      startDate: '2026-01-12',
      endDate: '2026-01-31',
    });
    expect(resizeTimelineDateRange('2026-01-01', '2026-01-31', 'start', '2026-02-10')).toEqual({
      startDate: '2026-01-31',
      endDate: '2026-01-31',
    });
  });

  it('keeps start date fixed when resizing from the right edge', () => {
    expect(resizeTimelineDateRange('2026-01-01', '2026-01-31', 'end', '2026-02-12')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-02-12',
    });
    expect(resizeTimelineDateRange('2026-01-01', '2026-01-31', 'end', '2025-12-10')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-01-01',
    });
  });

  it('tracks value item date updates without changing initiative relationship', () => {
    const next = applyTimelineValueItemDateUpdate(
      {
        createdInitiatives: [],
        createdValueItems: [],
        updatedInitiativeDates: {},
        updatedValueItemDates: {},
      },
      'value-1',
      '2026-05-06',
    );

    expect(next.updatedValueItemDates).toEqual({ 'value-1': '2026-05-06' });
    expect(next.createdValueItems).toEqual([]);
  });

  it('reports dirty state and cancel reset deterministically', () => {
    expect(isTimelineEditDraftDirty({})).toBe(false);
    expect(isTimelineEditDraftDirty({ updatedInitiativeDates: { 'initiative-1': { startDate: '2026-02-01' } } })).toBe(
      true,
    );
    expect(resetTimelineEditDraft()).toEqual({
      createdInitiatives: [],
      createdValueItems: [],
      updatedInitiativeDates: {},
      updatedValueItemDates: {},
    });
  });

  it('blocks invalid edit drafts and allows cancel to return to a clean draft', () => {
    const invalid = validateTimelineEditDraft({
      createdInitiatives: [{ title: '', programId: 'program-1', startDate: '2026-02-01', endDate: '2026-01-01' }],
      createdValueItems: [{ title: '', initiativeId: '', startDate: 'not-a-date' }],
    });
    expect(invalid.some((issue) => issue.field === 'title')).toBe(true);
    expect(invalid.some((issue) => issue.field === 'endDate')).toBe(true);
    expect(invalid.some((issue) => issue.field === 'initiativeId')).toBe(true);

    expect(validateTimelineEditDraft({ createdInitiatives: [], createdValueItems: [] })).toEqual([]);
  });
});
