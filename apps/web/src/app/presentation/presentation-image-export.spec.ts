import { describe, expect, it } from 'vitest';
import {
  PRESENTATION_TIMELINE_EXPORT_HEIGHT,
  PRESENTATION_TIMELINE_EXPORT_WIDTH,
  createPresentationTimelineImageFilename,
} from './presentation-image-export';

describe('presentation timeline image export helpers', () => {
  it('uses a PowerPoint-friendly 16:9 export size', () => {
    expect(PRESENTATION_TIMELINE_EXPORT_WIDTH).toBe(1920);
    expect(PRESENTATION_TIMELINE_EXPORT_HEIGHT).toBe(1080);
  });

  it('builds a deterministic filename with product, preset, horizon, year, and generated date', () => {
    expect(
      createPresentationTimelineImageFilename({
        selectedDateHorizon: 'annual',
        filterState: {
          selectedPortfolioPresetLabel: 'Supply Chain',
        },
        exportMetadata: {
          generatedAt: '2026-05-08T04:14:09.109Z',
          timeWindow: {
            startDate: '2026-01-01',
            endDate: '2026-12-31',
            view: 'year',
          },
        },
      }),
    ).toBe('OutcomeLine-Supply-Chain-annual-2026-generated-2026-05-08.png');
  });

  it('keeps multi-year strategic horizons clear in the filename', () => {
    expect(
      createPresentationTimelineImageFilename({
        selectedDateHorizon: 'strategic',
        filterState: {
          selectedPortfolioPresetLabel: 'Manufacturing / Quality',
        },
        exportMetadata: {
          generatedAt: '2026-05-08',
          timeWindow: {
            startDate: '2026-01-01',
            endDate: '2027-12-31',
            view: 'year',
          },
        },
      }),
    ).toBe('OutcomeLine-Manufacturing-Quality-strategic-2026-2027-generated-2026-05-08.png');
  });
});
