import {
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Initiative,
  type Program,
} from '@value-trak/types';
import { buildProgramComparisonRows, sortProgramComparisonRows } from './program-comparison';

describe('program comparison rollups', () => {
  const readinessProgram = program('program-ready', 'Production Completion Readiness');
  const attentionProgram = program('program-attention', 'Material Constraint Review', {
    status: 'at_risk',
  });
  const quietProgram = program('program-quiet', 'Quality Evidence Workstream');

  const readinessInitiative = initiative('initiative-ready', readinessProgram.id);
  const attentionInitiative = initiative('initiative-attention', attentionProgram.id, {
    status: 'on_hold',
  });
  const quietInitiative = initiative('initiative-quiet', quietProgram.id);

  it('compares programs with shared executive readiness interpretation', () => {
    const rows = buildProgramComparisonRows(
      [readinessProgram, attentionProgram, quietProgram],
      [readinessInitiative, attentionInitiative, quietInitiative],
      [
        valueItem('ready-value', readinessInitiative.id, [
          claim('ready-value', {
            realizationStatus: 'validated',
            evidenceSignals: [signal('ready-proof')],
          }),
        ]),
        valueItem('forecast-value', readinessInitiative.id, [
          claim('forecast-value', {
            evidenceSignals: [signal('forecast-proof')],
          }),
        ]),
        valueItem('attention-value', attentionInitiative.id, [
          claim('attention-value', { realizationStatus: 'at_risk' }),
        ]),
        valueItem('needs-evidence-value', quietInitiative.id, [
          claim('needs-evidence-value', { evidenceSignals: [] }),
        ]),
      ],
    );

    const ready = rows.find((row) => row.program.id === readinessProgram.id);
    const attention = rows.find((row) => row.program.id === attentionProgram.id);
    const quiet = rows.find((row) => row.program.id === quietProgram.id);

    expect(ready).toMatchObject({
      initiativeCount: 1,
      valueItemCount: 2,
      readyToBrief: 1,
      nearTermValueItems: 2,
      focusLabel: 'Review near-term value',
    });
    expect(ready?.health.label).toBe('Needs decision');
    expect(ready?.health.reason).toContain('high-impact upcoming');
    expect(attention).toMatchObject({
      attentionNeeded: 1,
      focusLabel: 'Leadership attention',
    });
    expect(attention?.health.label).toBe('Needs decision');
    expect(quiet).toMatchObject({
      needsEvidence: 1,
      focusLabel: 'Attach evidence',
    });
    expect(quiet?.health.label).toBe('Needs decision');
  });

  it('calls out missing KPI / Metric links before generic evidence work', () => {
    const rows = buildProgramComparisonRows(
      [quietProgram],
      [quietInitiative],
      [
        valueItem(
          'missing-metric-value',
          quietInitiative.id,
          [
            claim('missing-metric-value', {
              realizationStatus: 'validated',
              evidenceSignals: [signal('source-proof')],
            }),
          ],
          { kpiIds: [] },
        ),
      ],
    );

    expect(rows[0]).toMatchObject({
      missingMetricLinks: 1,
      missingMetricLinkInitiativeIds: [quietInitiative.id],
      missingMetricLinkValueItemIds: ['missing-metric-value'],
      focusLabel: 'Link KPI / Metric',
      focusDetail: '1 value item needs source-owned KPI / Metric links before briefing.',
    });
  });

  it('sorts leadership comparison by attention, readiness, and near-term value', () => {
    const rows = buildProgramComparisonRows(
      [readinessProgram, attentionProgram, quietProgram],
      [readinessInitiative, attentionInitiative, quietInitiative],
      [
        valueItem('ready-value', readinessInitiative.id, [
          claim('ready-value', {
            realizationStatus: 'validated',
            evidenceSignals: [signal('ready-proof')],
          }),
        ]),
        valueItem('near-term-value', readinessInitiative.id, [claim('near-term-value')]),
        valueItem('attention-value', attentionInitiative.id, [
          claim('attention-value', { realizationStatus: 'at_risk' }),
        ]),
        valueItem('needs-evidence-value', quietInitiative.id, [
          claim('needs-evidence-value', { evidenceSignals: [] }),
        ]),
      ],
    );

    expect(sortProgramComparisonRows(rows, 'attention')[0]?.program.id).toBe(attentionProgram.id);
    expect(sortProgramComparisonRows(rows, 'readiness')[0]?.program.id).toBe(readinessProgram.id);
    expect(sortProgramComparisonRows(rows, 'nearTerm')[0]?.program.id).toBe(readinessProgram.id);
  });
});

function program(id: string, name: string, overrides: Partial<Program> = {}): Program {
  return {
    id,
    name,
    objective: `${name} improves business value readiness.`,
    description: `${name} links roadmap work to supported value stories.`,
    businessAreaId: 'business-area-1',
    ownerName: 'Program Owner',
    sponsorName: 'Executive Sponsor',
    status: 'active',
    strategicTheme: 'Manufacturing readiness',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    ...overrides,
  };
}

function initiative(
  id: string,
  programId: string,
  overrides: Partial<Initiative> = {},
): Initiative {
  return {
    id,
    programId,
    parentInitiativeId: null,
    title: `${id} initiative`,
    shortTitle: id,
    description: 'Roadmap workstream for manufacturing value.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'business-area-1',
    owner: {
      id: 'user-1',
      email: 'owner@example.com',
      displayName: 'Value Owner',
      roles: ['contributor'],
      isActive: true,
    },
    sponsorName: 'Executive Sponsor',
    beneficiarySummary: 'Manufacturing operations',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    valueItemCount: 0,
    averageImpactScore: 0,
    ...overrides,
  };
}

function valueItem(
  id: string,
  initiativeId: string,
  contributionClaims: IncrementalValueItem['contributionClaims'] = [],
  overrides: Partial<IncrementalValueItem> = {},
): IncrementalValueItem {
  return {
    id,
    initiativeId,
    valueCategoryId: 'category-1',
    title: id,
    outcomeStatement: 'Improved readiness for manufacturing review.',
    impactScore: 7,
    impactLabel: 'High impact',
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    startDate: '2026-06-01',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '',
    notes: '',
    kpiIds: ['kpi-operational-readiness'],
    contributionClaims,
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
