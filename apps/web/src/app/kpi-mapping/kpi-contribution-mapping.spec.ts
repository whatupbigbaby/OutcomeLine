import {
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Kpi,
} from '@value-trak/types';
import { buildKpiContributionRows, readinessForValueItem } from './kpi-contribution-mapping';

describe('KPI contribution mapping helpers', () => {
  it('rolls contribution paths by KPI without implying source-system ownership', () => {
    const rows = buildKpiContributionRows({
      kpis: [kpi('kpi-schedule', 'Schedule Adherence'), kpi('kpi-empty', 'Inventory Turns')],
      businessAreas: [
        {
          id: 'area-1',
          name: 'Supply Chain',
          code: 'SC',
          description: 'Supply chain execution.',
        },
      ],
      programs: [
        {
          id: 'program-1',
          name: 'Material Readiness',
          description: 'Readiness program',
          businessAreaId: 'area-1',
          sponsorName: 'Ops Sponsor',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      ],
      initiatives: [
        {
          id: 'initiative-1',
          programId: 'program-1',
          title: 'Shortage visibility',
          shortTitle: 'Shortage visibility',
          description: 'Material shortage visibility',
          initiativeType: 'project',
          status: 'in_progress',
          businessAreaId: 'area-1',
          owner: {
            id: 'user-1',
            email: 'owner@example.com',
            displayName: 'Owner',
            roles: ['contributor'],
            isActive: true,
          },
          sponsorName: 'Ops Sponsor',
          beneficiarySummary: 'Production control',
          startDate: '2026-01-01',
          endDate: '2026-06-30',
          valueItemCount: 1,
          averageImpactScore: 7,
        },
      ],
      valueItems: [
        valueItem('value-1', {
          initiativeId: 'initiative-1',
          startDate: '2099-06-01',
          kpiIds: ['kpi-schedule'],
          contributionClaims: [
            createContributionClaimDraft({
              valueItemId: 'value-1',
              outcomeMetricId: 'outcome-schedule-adherence',
              leadingIndicatorIds: ['indicator-material-availability-start'],
              contributionType: 'risk_reduction',
              attributionStrength: 'contributing',
              realizationStatus: 'forecasted',
              confidence: 'medium',
              reviewCadence: 'monthly',
              nextReviewDate: '2026-06-01',
              evidenceSignalIds: [],
            }),
          ],
        }),
        valueItem('recent-value', {
          initiativeId: 'initiative-1',
          startDate: '2020-05-01',
          kpiIds: ['kpi-schedule'],
          contributionClaims: [
            {
              ...createContributionClaimDraft({
                valueItemId: 'recent-value',
                outcomeMetricId: 'outcome-schedule-adherence',
                leadingIndicatorIds: ['indicator-material-availability-start'],
                contributionType: 'enabling',
                attributionStrength: 'contributing',
                realizationStatus: 'validated',
                confidence: 'high',
                evidenceSignalIds: ['evidence-1'],
              }),
              evidenceSignals: [evidenceSignal('evidence-1', 'recent-value')],
            },
          ],
        }),
      ],
      today: '2026-05-08',
    });

    expect(rows[0].kpi.kpiName).toBe('Schedule Adherence');
    expect(rows[0].businessAreaLabel).toBe('Supply Chain');
    expect(rows[0].programs).toEqual([{ id: 'program-1', name: 'Material Readiness' }]);
    expect(rows[0].initiatives).toEqual([{ id: 'initiative-1', name: 'Shortage visibility' }]);
    expect(rows[0].movementLabel).toBe('Recent support with forecast next');
    expect(rows[0].movementSummary).toBe(
      '1 recent value item and 1 upcoming value item show roadmap value associated with this source-owned metric.',
    );
    expect(rows[0].sourceSystemLabels).toEqual(['MES', 'Operating review']);
    expect(rows[0].recentValueItems).toHaveLength(1);
    expect(rows[0].upcomingValueItems).toHaveLength(1);
    expect(rows[0].upcomingValueItems[0]).toMatchObject({
      valueItemTitle: 'value-1',
      readiness: 'needsEvidence',
      readinessLabel: 'Missing value link',
      timing: 'upcoming',
      timingLabel: 'Upcoming',
    });
    expect(rows.find((row) => row.kpi.id === 'kpi-empty')?.valueItems.length).toBe(0);
  });

  it('separates forecast and validated contribution posture', () => {
    expect(
      readinessForValueItem(
        valueItem('forecast', {
          contributionClaims: [
            {
              ...createContributionClaimDraft({
                valueItemId: 'forecast',
                outcomeMetricId: 'outcome-schedule-adherence',
                leadingIndicatorIds: ['indicator-material-availability-start'],
                contributionType: 'enabling',
                attributionStrength: 'contributing',
                realizationStatus: 'forecasted',
                confidence: 'medium',
                evidenceSignalIds: ['evidence-1'],
              }),
              evidenceSignals: [evidenceSignal('evidence-1', 'forecast')],
            },
          ],
        }),
      ),
    ).toBe('forecast');

    expect(
      readinessForValueItem(
        valueItem('validated', {
          contributionClaims: [
            {
              ...createContributionClaimDraft({
                valueItemId: 'validated',
                outcomeMetricId: 'outcome-schedule-adherence',
                leadingIndicatorIds: ['indicator-material-availability-start'],
                contributionType: 'enabling',
                attributionStrength: 'contributing',
                realizationStatus: 'validated',
                confidence: 'high',
                evidenceSignalIds: ['evidence-1'],
              }),
              evidenceSignals: [evidenceSignal('evidence-1', 'validated')],
            },
          ],
        }),
      ),
    ).toBe('validated');
  });
});

function kpi(id: string, name: string): Kpi {
  return {
    id,
    kpiKey: id,
    kpiName: name,
    description: `${name} remains owned by its source system.`,
    unitOfMeasure: 'count',
    executiveFamily: 'Production readiness',
  };
}

function evidenceSignal(id: string, valueItemId: string): EvidenceSignal {
  return {
    id,
    contributionClaimId: `claim-${valueItemId}`,
    valueItemId,
    evidenceType: 'observed_outcome_signal',
    signalName: 'Operating review evidence',
    signalSummary: 'Observed operating evidence supports the contribution posture.',
    relatedLeadingIndicatorId: 'indicator-material-availability-start',
    unitOfMeasure: 'count',
    timeWindow: '2026-05',
    sourceLabel: 'Operating review',
    sourceSystem: 'MES',
    freshness: 'current',
    confidence: 'medium',
    evidenceStrength: 'moderate',
  };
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
    outcomeStatement: 'Improves material readiness before scheduled production starts.',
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
      email: 'owner@example.com',
      displayName: 'Owner',
      roles: ['contributor'],
      isActive: true,
    },
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}
