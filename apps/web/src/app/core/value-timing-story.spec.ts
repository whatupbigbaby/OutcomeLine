import {
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
} from '@value-trak/types';
import { buildValueTimingStory, classifyValueItemTimingStory } from './value-timing-story';

describe('value timing story', () => {
  const today = '2026-05-07';

  it('classifies recent, current-quarter, upcoming, and validation-needed value items', () => {
    expect(
      classifyValueItemTimingStory(
        valueItem('recent-ready', '2026-05-01', [
          claim('recent-ready', {
            realizationStatus: 'validated',
            evidenceSignals: [signal('recent-proof')],
          }),
        ]),
        { today },
      ),
    ).toBe('recentlyDelivered');

    expect(
      classifyValueItemTimingStory(
        valueItem('quarter-ready', '2026-06-15', [
          claim('quarter-ready', {
            realizationStatus: 'validated',
            evidenceSignals: [signal('quarter-proof')],
          }),
        ]),
        { today },
      ),
    ).toBe('landingThisQuarter');

    expect(
      classifyValueItemTimingStory(
        valueItem('future-ready', '2026-10-15', [
          claim('future-ready', {
            realizationStatus: 'validated',
            evidenceSignals: [signal('future-proof')],
          }),
        ]),
        { today },
      ),
    ).toBe('upcoming');

    expect(
      classifyValueItemTimingStory(
        valueItem('forecast-gap', '2026-06-01', [claim('forecast-gap')]),
        {
          today,
        },
      ),
    ).toBe('needsValidation');
  });

  it('builds a compact executive story with program and initiative links', () => {
    const story = buildValueTimingStory(
      [
        valueItem('recent-ready', '2026-05-01', [
          claim('recent-ready', {
            realizationStatus: 'validated',
            evidenceSignals: [signal('recent-proof')],
          }),
        ]),
        valueItem('forecast-gap', '2026-06-01', [claim('forecast-gap')]),
      ],
      {
        today,
        programs: [
          {
            id: 'program-1',
            name: 'Material Readiness',
            objective: 'Improve material readiness.',
            description: 'Improve material readiness.',
            businessAreaId: 'area-1',
            sponsorName: 'Executive Sponsor',
            startDate: '2026-01-01',
            endDate: '2026-12-31',
          },
        ],
        initiatives: [
          {
            id: 'initiative-1',
            programId: 'program-1',
            parentInitiativeId: null,
            title: 'Supplier constraint visibility',
            shortTitle: 'Supplier visibility',
            description: 'Improve supplier constraints.',
            initiativeType: 'project',
            status: 'in_progress',
            businessAreaId: 'area-1',
            owner: {
              id: 'user-1',
              email: 'owner@example.com',
              displayName: 'Value Owner',
              roles: ['contributor'],
              isActive: true,
            },
            sponsorName: 'Executive Sponsor',
            beneficiarySummary: 'Supply chain',
            startDate: '2026-01-01',
            endDate: '2026-12-31',
            valueItemCount: 2,
            averageImpactScore: 7,
          },
        ],
      },
    );

    expect(story.headline).toBe(
      '1 recently delivered, 0 landing this quarter, 1 on watch.',
    );
    expect(
      story.buckets.find((bucket) => bucket.key === 'recentlyDelivered')?.items[0],
    ).toMatchObject({
      programName: 'Material Readiness',
      initiativeName: 'Supplier constraint visibility',
      routerLink: ['/programs', 'program-1'],
      readinessLabel: 'Delivered',
    });
    expect(story.buckets.find((bucket) => bucket.key === 'needsValidation')?.count).toBe(1);
  });
});

function valueItem(
  id: string,
  startDate: string,
  contributionClaims: IncrementalValueItem['contributionClaims'],
): IncrementalValueItem {
  return {
    id,
    initiativeId: 'initiative-1',
    valueCategoryId: 'category-1',
    title: id,
    outcomeStatement: 'Improved material readiness before production release.',
    impactScore: 7,
    impactLabel: 'High impact',
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    startDate,
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '',
    notes: '',
    kpiIds: [],
    contributionClaims,
    createdBy: {
      id: 'user-1',
      email: 'owner@example.com',
      displayName: 'Value Owner',
      roles: ['contributor'],
      isActive: true,
    },
    updatedAt: '2026-05-01T00:00:00.000Z',
  };
}

function claim(
  valueItemId: string,
  overrides: Partial<ReturnType<typeof createContributionClaimDraft>> = {},
) {
  return {
    ...createContributionClaimDraft({
      valueItemId,
      outcomeMetricId: 'outcome-schedule-adherence',
      leadingIndicatorIds: ['indicator-material-availability-start'],
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
      realizationStatus: 'forecasted',
      confidence: 'medium',
      reviewCadence: 'monthly',
      nextReviewDate: '2026-06-30',
      evidenceSignalIds: overrides.evidenceSignals?.map((item) => item.id) ?? [],
    }),
    ...overrides,
  };
}

function signal(id: string, overrides: Partial<EvidenceSignal> = {}): EvidenceSignal {
  return {
    id,
    evidenceType: 'measured',
    signalName: 'Material readiness',
    signalSummary: 'Readiness proof is source-backed.',
    displayValue: '84% ready',
    sourceLabel: 'MES readiness review',
    sourceSystem: 'MES',
    confidence: 'high',
    evidenceStrength: 'strong',
    freshness: 'current',
    ...overrides,
  };
}
