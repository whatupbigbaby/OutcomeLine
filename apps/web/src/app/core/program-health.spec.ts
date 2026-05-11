import { createContributionClaimDraft, type EvidenceSignal, type IncrementalValueItem } from '@value-trak/types';
import { classifyProgramHealth, programHealthFromValueItems } from './program-health';

describe('program health classification', () => {
  it('classifies strong programs without creating a financial score', () => {
    const health = classifyProgramHealth({
      totalValueItems: 3,
      readyToBrief: 3,
      needsEvidence: 0,
    });

    expect(health.label).toBe('On track');
    expect(health.tone).toBe('strong');
    expect(health.explanation).toContain('ready to brief');
    expect(health.reason).not.toContain('score');
  });

  it('keeps partially supported portfolios on watch', () => {
    const health = classifyProgramHealth({
      totalValueItems: 4,
      readyToBrief: 3,
      needsEvidence: 1,
    });

    expect(health.label).toBe('Watch');
    expect(health.reason).toContain('3/4');
  });

  it('labels evidence-heavy gaps as watch', () => {
    const health = classifyProgramHealth({
      totalValueItems: 4,
      readyToBrief: 1,
      needsEvidence: 2,
      needsValidation: 1,
    });

    expect(health.label).toBe('Watch');
    expect(health.explanation).toContain('stronger evidence');
  });

  it('labels explicit attention and high-impact upcoming gaps as needing decision', () => {
    const health = classifyProgramHealth({
      totalValueItems: 5,
      readyToBrief: 3,
      needsEvidence: 1,
      atRiskOrAttentionNeeded: 1,
      upcomingHighImpactNotReady: 1,
    });

    expect(health.label).toBe('Needs decision');
    expect(health.explanation).toContain('Leadership attention');
  });

  it('derives health from value item readiness and upcoming high-impact proof', () => {
    const ready = valueItem('ready-value', {
      startDate: '2026-05-20',
      contributionClaims: [
        claim('ready-value', {
          realizationStatus: 'validated',
          evidenceSignals: [signal('ready-evidence')],
        }),
      ],
    });
    const upcomingGap = valueItem('upcoming-gap', {
      impactScore: 8,
      startDate: '2026-06-20',
      contributionClaims: [claim('upcoming-gap', { evidenceSignals: [] })],
    });

    const health = programHealthFromValueItems([ready, upcomingGap], {
      storyWindow: {
        today: '2026-05-07',
        recentWindowDays: 90,
        upcomingWindowDays: 180,
        recentStartDate: '2026-02-06',
        recentEndDate: '2026-05-07',
        upcomingStartDate: '2026-05-08',
        upcomingEndDate: '2026-11-03',
      },
    });

    expect(health.label).toBe('Needs decision');
    expect(health.reason).toContain('high-impact upcoming');
  });
});

function valueItem(
  id: string,
  overrides: Partial<IncrementalValueItem> = {},
): IncrementalValueItem {
  return {
    id,
    initiativeId: 'initiative-1',
    valueCategoryId: 'category-1',
    title: id,
    outcomeStatement: 'Improve manufacturing readiness before release.',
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
    contributionClaims: [],
    createdBy: {
      id: 'user-1',
      email: 'owner@example.com',
      displayName: 'Value Owner',
      roles: ['contributor'],
      isActive: true,
    },
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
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
    signalName: 'Manufacturing readiness',
    signalSummary: 'Readiness proof is source-backed.',
    unitOfMeasure: 'percent',
    displayValue: '84% ready',
    sourceLabel: 'MES readiness review',
    sourceSystem: 'MES',
    confidence: 'high',
    evidenceStrength: 'strong',
    freshness: 'current',
    ...overrides,
  };
}
