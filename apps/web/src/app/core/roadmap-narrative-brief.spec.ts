import {
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
} from '@value-trak/types';
import {
  buildRoadmapNarrativeBrief,
  buildValueItemNarrativeBrief,
} from './roadmap-narrative-brief';

describe('roadmap narrative brief', () => {
  it('builds short copy-ready narrative text from route data', () => {
    const brief = buildRoadmapNarrativeBrief({
      name: 'Material Readiness',
      businessOutcome: 'Supply teams see high-risk shortages before final assembly starts.',
      timing: 'Landing this quarter',
      readiness: 'Delivered',
      programName: 'Production Completion',
      initiativeName: 'Supplier constraint visibility',
    });

    expect(brief).toBe(
      'Material Readiness. Supply teams see high-risk shortages before final assembly starts. Context: Production Completion / Supplier constraint visibility. Timing: Landing this quarter. Readiness: Delivered.',
    );
    expect(brief).not.toMatch(/\bROI\b|KPI delta|owned baseline|direct causation/i);
  });

  it('keeps forecast and evidence caveats visible for value items that are not ready', () => {
    const brief = buildValueItemNarrativeBrief(
      valueItem('forecast-gap', [
        claim('forecast-gap', {
          evidenceSignals: [],
        }),
      ]),
    );

    expect(brief).toContain('Readiness: Missing value link.');
    expect(brief).toContain('Caveat: Attach source evidence before briefing.');
    expect(brief).not.toContain('actual benefit achieved');
  });

  it('allows ready-to-brief value items without adding unsupported caveats', () => {
    const brief = buildValueItemNarrativeBrief(
      valueItem('ready', [
        claim('ready', {
          realizationStatus: 'validated',
          evidenceSignals: [signal('ready-proof')],
        }),
      ]),
    );

    expect(brief).toContain('Readiness: Delivered.');
    expect(brief).not.toContain('Caveat:');
  });
});

function valueItem(
  id: string,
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
    startDate: '2026-06-01',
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
