import { describe, expect, it } from 'vitest';
import {
  compressBusinessValueStatement,
  fallbackBusinessOutcomeCopy,
  getPresentationBusinessValue,
  getPresentationValueTitle,
} from './presentation-copy';

describe('presentation copy compression', () => {
  it('translates implementation dashboard language into short completion value copy', () => {
    const marker = markerCopy({
      title: 'Implemented dashboard for missing completion records and inspection holds',
      outcomeStatement:
        'Implemented dashboard for missing completion records and inspection holds across final assembly review.',
      valueCategoryName: 'Production Completion and Delivery Readiness',
    });

    const title = getPresentationValueTitle({ marker });
    const businessValue = getPresentationBusinessValue({ marker });

    expect(title).toBe('Reduced delay from missing completion records');
    expect(title.length).toBeLessThanOrEqual(55);
    expect(businessValue).toBe('Reduced delay from missing completion records.');
    expect(businessValue.length).toBeLessThanOrEqual(80);
    expect(`${title} ${businessValue}`).not.toMatch(/implemented|dashboard/i);
  });

  it('compresses supplier integration copy without surfacing integration mechanics', () => {
    const marker = markerCopy({
      title: 'Completed integration for supplier commitment data and ASN feeds',
      outcomeStatement: '',
      valueCategoryName: 'Supply Chain Performance',
      technicalInputSummary: 'Completed integration for supplier commitment data and ASN feeds',
    });

    expect(getPresentationValueTitle({ marker })).toBe(
      'Supplier shortage signals before line impact',
    );
    expect(getPresentationBusinessValue({ marker })).toBe(
      'Supplier shortage signals before line impact.',
    );
  });

  it('translates certification and conformity artifacts into release-readiness slide copy', () => {
    const marker = markerCopy({
      title: 'Built conformity package tracker for FAA airworthiness release readiness',
      outcomeStatement: '',
      valueCategoryName: 'Production Completion and Delivery Readiness',
      technicalInputSummary:
        'Built conformity package tracker for FAA airworthiness release readiness',
    });

    expect(getPresentationValueTitle({ marker })).toBe(
      'Certification readiness surfaced before release risk',
    );
    expect(getPresentationBusinessValue({ marker })).toBe(
      'Certification readiness surfaced before release risk.',
    );
    expect(
      `${getPresentationValueTitle({ marker })} ${getPresentationBusinessValue({ marker })}`,
    ).not.toMatch(/built|tracker|faa/i);
  });

  it('uses service and routing business language for technical workflow/database examples', () => {
    const serviceTitle = getPresentationValueTitle({
      marker: markerCopy({
        title:
          'Built workflow for fast service engineering disposition of urgent field repair issues',
        valueCategoryName: 'Service Engineering Effectiveness',
      }),
    });
    const routingTitle = getPresentationValueTitle({
      marker: markerCopy({
        title: 'Migrated database for routing quality issue tracking',
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
      }),
    });

    expect(serviceTitle).toBe('Faster engineering disposition for urgent service work');
    expect(routingTitle).toBe('Improved confidence in production routing quality');
  });

  it('compresses filler-heavy business value statements at a word boundary', () => {
    const compressed = compressBusinessValueStatement(
      'This capability enables teams to improve confidence in production routing quality through the use of cleaner review signals and fewer manual checks before leadership review.',
      74,
    );

    expect(compressed.length).toBeLessThanOrEqual(74);
    expect(compressed).toMatch(/^Improve|^Improved/);
    expect(compressed).not.toMatch(/through the use of|in order to/i);
  });

  it('provides deterministic fallback business outcome copy without fake KPI or ROI claims', () => {
    const fallback = fallbackBusinessOutcomeCopy({
      title: 'Migrated database',
      valueCategoryName: 'Material Readiness',
      technicalInputSummary: 'API feed for shortage and supplier visibility',
    });

    expect(fallback).toBe('Earlier material shortage signals before line impact');
    expect(fallback).not.toMatch(/roi|\$|percent|%|kpi delta|baseline/i);
  });
});

function markerCopy(overrides: {
  title?: string;
  outcomeStatement?: string;
  technicalInputSummary?: string;
  valueCategoryName?: string;
}) {
  return {
    title: overrides.title ?? '',
    outcomeStatement: overrides.outcomeStatement ?? '',
    technicalInputSummary: overrides.technicalInputSummary ?? '',
    valueCategoryName: overrides.valueCategoryName ?? '',
  };
}
