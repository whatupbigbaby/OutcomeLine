import { createContributionClaimDraft, type EvidenceSignal, type IncrementalValueItem } from '@value-trak/types';
import {
  buildManufacturingValueChainSummary,
  incrementalValueItemToValueChainLensItem,
  valueChainBucketForItem,
} from './manufacturing-value-chain-lens';

describe('manufacturing value chain lens', () => {
  it('maps taxonomy and KPI language into deterministic manufacturing value-chain buckets', () => {
    expect(bucketFor({ valueCategoryName: 'Production Planning', kpiNames: ['Schedule Adherence'] }))
      .toBe('plan');
    expect(
      bucketFor({
        valueCategoryName: 'Supply Chain Performance',
        valueSubTypeName: 'Material Readiness',
        kpiNames: ['Supplier On-Time Delivery'],
      }),
    ).toBe('source');
    expect(
      bucketFor({
        valueCategoryName: 'Manufacturing Engineering Effectiveness',
        valueSubTypeName: 'Work Instruction Quality',
        kpiNames: ['Engineering Response Time to Production Issues'],
      }),
    ).toBe('build');
    expect(
      bucketFor({
        valueCategoryName: 'Quality Performance',
        valueSubTypeName: 'MRB Disposition',
        kpiNames: ['First Pass Yield'],
      }),
    ).toBe('quality');
    expect(
      bucketFor({
        valueCategoryName: 'Production Completion and Delivery Readiness',
        valueSubTypeName: 'Aircraft Release Readiness',
        kpiNames: ['Final Acceptance Cycle Time'],
      }),
    ).toBe('deliver');
    expect(
      bucketFor({
        valueCategoryName: 'MRO and AOG Service Readiness',
        valueSubTypeName: 'Return-to-Service Support',
        kpiNames: ['AOG Duration'],
      }),
    ).toBe('support');
    expect(
      bucketFor({
        valueCategoryName: 'Inventory and Working Capital',
        valueSubTypeName: 'Working Capital Release',
        kpiNames: ['Inventory Carrying Cost'],
      }),
    ).toBe('finance');
  });

  it('rolls ready, evidence-needed, and forecast mix without implying KPI ownership', () => {
    const ready = valueItem('ready-quality', {
      valueCategory: {
        id: 'quality',
        categoryKey: 'quality',
        categoryName: 'Quality Performance',
        description: 'Quality value',
        colorToken: '#0f766e',
      },
      contributionClaims: [
        claim('ready-quality', {
          realizationStatus: 'validated',
          evidenceSignals: [signal('quality-proof')],
        }),
      ],
      outcomeStatement: 'Reduced quality blocker aging before final acceptance.',
      impactScore: 9,
    });
    const needsEvidence = valueItem('source-gap', {
      valueCategory: {
        id: 'source',
        categoryKey: 'source',
        categoryName: 'Supply Chain Performance',
        description: 'Source value',
        colorToken: '#2563eb',
      },
      contributionClaims: [],
      outcomeStatement: 'Supplier shortage risk surfaced before line impact.',
    });
    const forecast = valueItem('capital-forecast', {
      valueCategory: {
        id: 'finance',
        categoryKey: 'finance',
        categoryName: 'Inventory and Working Capital',
        description: 'Finance value',
        colorToken: '#a16207',
      },
      contributionClaims: [
        claim('capital-forecast', {
          realizationStatus: 'forecasted',
          evidenceSignals: [signal('finance-review', { sourceSystem: 'Finance Validation' })],
        }),
      ],
      outcomeStatement: 'Forecast working-capital exposure for finance review.',
    });

    const summary = buildManufacturingValueChainSummary(
      [ready, needsEvidence, forecast].map(incrementalValueItemToValueChainLensItem),
    );

    expect(summary.find((bucket) => bucket.id === 'quality')).toMatchObject({
      count: 1,
      ready: 1,
      needsEvidence: 0,
      forecast: 0,
      topOutcomeExample: 'Reduced quality blocker aging before final acceptance.',
    });
    expect(summary.find((bucket) => bucket.id === 'source')).toMatchObject({
      count: 1,
      ready: 0,
      needsEvidence: 1,
      forecast: 0,
    });
    expect(summary.find((bucket) => bucket.id === 'finance')).toMatchObject({
      count: 1,
      ready: 0,
      needsEvidence: 0,
      forecast: 1,
    });
  });
});

function bucketFor(overrides: {
  valueCategoryName?: string;
  valueSubTypeName?: string;
  kpiNames?: string[];
}) {
  return valueChainBucketForItem({
    id: 'item',
    title: 'Value item',
    outcomeStatement: 'Operating value',
    ...overrides,
  });
}

function valueItem(
  id: string,
  overrides: Partial<IncrementalValueItem> = {},
): IncrementalValueItem {
  return {
    id,
    initiativeId: 'initiative-1',
    valueCategoryId: 'cat-1',
    title: id,
    outcomeStatement: 'Manufacturing value outcome.',
    impactScore: 7,
    impactLabel: 'High impact',
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    startDate: '2026-06-01',
    endDate: null,
    isPointInTime: true,
    kpiIds: [],
    contributionClaims: [],
    createdBy: {
      id: 'user-1',
      email: 'value.owner@example.com',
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
      nextReviewDate: '2026-06-01',
      evidenceSignalIds: overrides.evidenceSignals?.map((item) => item.id) ?? [],
    }),
    ...overrides,
  };
}

function signal(id: string, overrides: Partial<EvidenceSignal> = {}): EvidenceSignal {
  return {
    id,
    contributionClaimId: 'claim-1',
    valueItemId: 'value-1',
    evidenceType: 'measured',
    signalName: 'Manufacturing evidence',
    signalSummary: 'Source-backed evidence supports the stated contribution posture.',
    relatedLeadingIndicatorId: 'indicator-material-availability-start',
    unitOfMeasure: 'count',
    displayValue: '12 items',
    timeWindow: '2026-05-01',
    sourceLabel: 'Operating review',
    sourceSystem: 'MES',
    freshness: 'current',
    confidence: 'high',
    evidenceStrength: 'strong',
    ...overrides,
  };
}
