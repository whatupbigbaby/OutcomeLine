import {
  executiveReviewPresetFor,
  executiveReviewPresetsFor,
  executiveReviewSurfaceForUrl,
  targetPathForExecutiveReviewSurface,
} from './executive-review-presets';

describe('executive review presets', () => {
  it('creates shareable timeline and dashboard presets over existing value-story filters', () => {
    expect(executiveReviewPresetFor('timeline', 'quarterly-operating-review')?.queryParams)
      .toEqual(
        expect.objectContaining({
          executiveReview: 'quarterly-operating-review',
          preset: 'value_focus',
          view: 'quarter',
          zoomLevel: 'quarter',
        }),
      );

    expect(executiveReviewPresetFor('dashboard', 'evidence-gap-review')?.queryParams)
      .toEqual(
        expect.objectContaining({
          executiveReview: 'evidence-gap-review',
          preset: 'value_focus',
          view: 'year',
          confidence: 'low',
        }),
      );
  });

  it('maps initiative review modes to the existing catalog filters and lenses', () => {
    expect(executiveReviewPresetFor('initiatives', 'material-constraint-review')?.queryParams)
      .toEqual(
        expect.objectContaining({
          executiveReview: 'material-constraint-review',
          domain: 'materialReadiness',
          materialReadiness: '1',
          sort: 'attentionPriority',
        }),
      );

    expect(executiveReviewPresetFor('initiatives', 'evidence-gap-review')?.queryParams)
      .toEqual(
        expect.objectContaining({
          readiness: 'needsEvidence',
          evidenceNeeded: '1',
          sort: 'readinessPriority',
        }),
      );
  });

  it('uses local benefit search as the lightweight benefits review lens', () => {
    expect(executiveReviewPresetFor('benefits', 'aog-product-support-review')?.queryParams)
      .toEqual(
        expect.objectContaining({
          executiveReview: 'aog-product-support-review',
          search: 'AOG service MRO field support return to service',
        }),
      );
  });

  it('exposes the same five executive presets on each supported surface', () => {
    expect(executiveReviewPresetsFor('dashboard').map((preset) => preset.label)).toEqual([
      'Quarterly Operating Review',
      'Manufacturing Readiness Review',
      'Material Constraint Review',
      'AOG / Product Support Review',
      'Evidence Gap Review',
    ]);
  });

  it('detects only the working routes that should show the compact selector', () => {
    expect(executiveReviewSurfaceForUrl('/timeline?view=year')).toBe('timeline');
    expect(executiveReviewSurfaceForUrl('/dashboard/executive')).toBe('dashboard');
    expect(executiveReviewSurfaceForUrl('/presentation/timeline')).toBeNull();
    expect(targetPathForExecutiveReviewSurface('initiatives')).toBe('/initiatives');
  });
});
