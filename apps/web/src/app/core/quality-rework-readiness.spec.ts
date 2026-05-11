import type { IncrementalValueItem, ValueItemContributionClaim } from '@value-trak/types';
import { describe, expect, it } from 'vitest';
import {
  businessArea,
  evidenceSignal,
  existingValueItem,
  parentInitiativeBase,
  program,
  scheduleContributionClaim,
  valueCategory,
  valueSubType,
} from '../testing/value-trak-test-fixtures';
import { deriveQualityReworkReadiness, type QualityReworkSignal } from './quality-rework-readiness';

describe('quality rework readiness lens', () => {
  it('maps inspection hold and inspection closure to inspection readiness', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'inspection-readiness',
        'Inspection hold closure visibility',
        'Quality leaders can see inspection hold and inspection closure risk before release.',
        'Inspection backlog and inspection readiness evidence are visible for production review.',
      ),
    );

    expectPositiveSignal(rollup, 'inspection_readiness');
  });

  it('maps quality escape, containment, and corrective action to escape risk', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'escape-risk',
        'Quality escape containment review',
        'Manufacturing leaders can see quality escape and defect containment risk earlier.',
        'Corrective action and containment action context are visible before the operating review.',
      ),
    );

    expectPositiveSignal(rollup, 'escape_risk');
  });

  it('maps rework language to rework reduction', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'rework-reduction',
        'Rework risk visibility',
        'Cell leaders can see rework drivers before repeat repair loops slow production.',
        'Rework closure and repeated defect correction context are visible for review.',
      ),
    );

    expectPositiveSignal(rollup, 'rework_reduction');
  });

  it('maps nonconformance, NCR, and MRB disposition to nonconformance disposition', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'nonconformance-disposition',
        'NCR and MRB disposition readiness',
        'Quality teams can see nonconformance and NCR disposition aging before release.',
        'MRB disposition and quality disposition context are visible for the review.',
      ),
    );

    expectPositiveSignal(rollup, 'nonconformance_disposition');
  });

  it('maps quality gate closure to quality gate closure', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'quality-gate-closure',
        'Quality gate closure review',
        'Production leaders can see quality gate closure and release gate risk before briefing.',
        'Inspection gate and quality closure evidence are visible for the operating review.',
      ),
    );

    expectPositiveSignal(rollup, 'quality_gate_closure');
  });

  it('maps first-pass yield and FPY to first-pass-yield support', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'first-pass-yield',
        'First-pass yield readiness',
        'Manufacturing leaders can see first-pass yield and FPY readiness signals before review.',
        'Defect prevention and right-first-time context support first-pass-yield visibility.',
      ),
    );

    expectPositiveSignal(rollup, 'first_pass_yield_support');
    expect(`${rollup.label} ${rollup.summary} ${rollup.evidenceNeed}`).toMatch(
      /first-pass-yield (visibility|readiness)|first-pass-yield support/i,
    );
  });

  it('maps scrap and rejection language to scrap risk visibility', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'scrap-risk',
        'Scrap and rejection risk review',
        'Manufacturing leaders can see scrap risk and rejection patterns before material loss grows.',
        'Defect-driven waste and scrap visibility evidence are visible for review.',
      ),
    );

    expectPositiveSignal(rollup, 'scrap_risk_visibility');
  });

  it('does not mark QMS-only source work relevant without operational quality context', () => {
    const valueItem = genericValueItem(
      'qms-source-only',
      'Source-system evidence attached',
      'Users can see the technical audit trail after migration.',
      'Migration source record attached.',
      [claimWithSource('qms-source-only', 'QMS', 'QMS')],
    );

    const rollup = deriveQualityReworkReadiness(genericInput(valueItem, 'QMS Platform Migration'));

    expectNoRelevance(rollup);
  });

  it('does not mark a generic QMS dashboard implementation relevant without operational context', () => {
    const rollup = deriveQualityReworkReadiness(
      genericInput(
        genericValueItem(
          'qms-dashboard',
          'Dashboard implemented for QMS',
          'Quality users can open the new QMS dashboard after deployment.',
          'QMS dashboard implementation checklist completed.',
        ),
        'QMS Dashboard Implementation',
      ),
    );

    expectNoRelevance(rollup);
  });

  it('does not mark a generic quality-system database migration relevant', () => {
    const rollup = deriveQualityReworkReadiness(
      genericInput(
        genericValueItem(
          'quality-system-database',
          'Database migrated for quality system',
          'Quality system users can access migrated records in the new database.',
          'Database migration and validation checklist completed.',
        ),
        'Quality System Database Migration',
      ),
    );

    expectNoRelevance(rollup);
  });

  it('does not mark MRB System source text relevant without MRB disposition context', () => {
    const valueItem = genericValueItem(
      'mrb-source-only',
      'Source-system extract attached',
      'Users can view the technical migration audit trail.',
      'Source export checklist completed.',
      [claimWithSource('mrb-source-only', 'MRB System', 'MRB System')],
    );

    const rollup = deriveQualityReworkReadiness(genericInput(valueItem, 'Source Extract Review'));

    expectNoRelevance(rollup);
  });

  it('keeps FPY mentions without actual evidence in safe support language', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'fpy-forecast-only',
        'FPY readiness visibility',
        'Manufacturing leaders can review FPY and first-pass yield readiness before claiming movement.',
        '',
      ),
    );

    const copy = generatedCopy(rollup);
    expect(rollup.isRelevant).toBe(true);
    expect(rollup.signals).toContain('first_pass_yield_support');
    expect(rollup.readinessLabel).toBe('Needs evidence');
    expect(rollup.evidenceNeed).toBe(
      'Evidence: FPY support signal only; do not claim FPY movement without validated measure evidence.',
    );
    expect(copy).not.toMatch(FORBIDDEN_GENERATED_PHRASES);
  });

  it('uses concise missing-evidence copy when no proof is attached', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'missing-evidence-copy',
        'Inspection closure readiness',
        'Quality leaders can see inspection closure risk before release review.',
        '',
      ),
    );

    expect(rollup.readinessLabel).toBe('Needs evidence');
    expect(rollup.evidenceNeed).toBe(
      'Evidence: QMS inspection record or MRB disposition aging needed.',
    );
  });

  it('uses concise forecast evidence copy before observed proof is ready', () => {
    const valueItem = qualityValueItem(
      'forecast-evidence-copy',
      'Inspection closure forecast',
      'Quality leaders can see inspection closure risk before release review.',
      'Forecast QMS inspection record context is available for operating review.',
      [
        claimForReadiness('forecast-evidence-copy', {
          realizationStatus: 'forecasted',
          evidenceType: 'control_signal',
        }),
      ],
    );

    const rollup = deriveQualityReworkReadiness(inputWithValueItem(valueItem));

    expect(rollup.readinessLabel).toBe('Forecast');
    expect(rollup.evidenceNeed).toBe(
      'Evidence: forecast only; refresh QMS/MRB proof before briefing as observed value.',
    );
  });

  it('uses concise operational-proof copy when observed evidence exists', () => {
    const valueItem = qualityValueItem(
      'operational-evidence-copy',
      'MRB disposition closure proof',
      'Quality and engineering leaders can see MRB disposition closure risk before rework queues grow.',
      'Measured MRB disposition aging proof is available for operating review.',
      [
        claimForReadiness('operational-evidence-copy', {
          realizationStatus: 'partially_realized',
          evidenceType: 'measured',
        }),
      ],
    );

    const rollup = deriveQualityReworkReadiness(inputWithValueItem(valueItem));

    expect(rollup.readinessLabel).toBe('Operationally evidenced');
    expect(rollup.evidenceNeed).toBe(
      'Evidence: operational proof exists; validate freshness before executive briefing.',
    );
  });

  it('uses concise ready-to-brief evidence copy without implying KPI movement', () => {
    const valueItem = qualityValueItem(
      'ready-evidence-copy',
      'MRB disposition readiness proof',
      'Quality and engineering leaders can see MRB disposition risk before rework queues grow.',
      'MRB disposition aging proof is attached for briefing review.',
      [
        claimForReadiness('ready-evidence-copy', {
          realizationStatus: 'partially_realized',
          evidenceType: 'control_signal',
        }),
      ],
    );

    const rollup = deriveQualityReworkReadiness(inputWithValueItem(valueItem));

    expect(rollup.readinessLabel).toBe('Ready to brief');
    expect(rollup.evidenceNeed).toBe(
      'Evidence: inspection/MRB proof is ready to support briefing.',
    );
    expect(generatedCopy(rollup)).not.toMatch(FORBIDDEN_GENERATED_PHRASES);
  });

  it('does not generate financial, KPI ownership, or direct-improvement wording', () => {
    const rollup = deriveQualityReworkReadiness(
      inputFor(
        'unsafe-claim-source-text',
        'First-pass yield and scrap visibility',
        'The source notes mention saved $5M, owns first-pass yield, and directly improved KPI, but the generated lens copy must stay safe.',
        'Scrap visibility and defect prevention need validation before briefing.',
      ),
    );

    const copy = generatedCopy(rollup);
    expect(rollup.isRelevant).toBe(true);
    expect(copy).toMatch(SAFE_GENERATED_PHRASES);
    expect(copy).not.toMatch(FORBIDDEN_GENERATED_PHRASES);
  });
});

const FORBIDDEN_GENERATED_PHRASES =
  /increased FPY|reduced scrap cost|improved aircraft delivery rate|saved \$|owns first-pass yield|directly improved KPI|improved FPY|improved scrap|actual FPY|actual scrap|ROI|KPI delta/i;

const SAFE_GENERATED_PHRASES =
  /supports|contributes to|improves visibility into|helps reduce risk around|needs evidence|needs validation/i;

function inputFor(id: string, title: string, outcomeStatement: string, evidenceSummary: string) {
  const valueItem: IncrementalValueItem = {
    ...existingValueItem,
    id: `value-${id}`,
    title,
    outcomeStatement,
    technicalInputSummary: evidenceSummary,
    evidenceSummary,
    notes: 'Review in the manufacturing operating review.',
    kpiIds: [],
    linkedKPIs: [],
    contributionClaims: [],
  };
  return {
    initiative: {
      ...parentInitiativeBase,
      title: 'Manufacturing quality operating review',
      description: 'Review production quality risk without claiming enterprise KPI movement.',
    },
    program: {
      ...program,
      name: 'Manufacturing Quality Risk Review',
      objective: 'Improve visibility into quality/rework operating risk.',
    },
    area: businessArea,
    valueItems: [valueItem],
    categoryById: new Map([[valueCategory.id, valueCategory]]),
    subTypeById: new Map([[valueSubType.id, valueSubType]]),
  };
}

function genericInput(valueItem: IncrementalValueItem, programName: string) {
  return {
    initiative: {
      ...parentInitiativeBase,
      title: programName,
      description: 'Technical enablement and migration work.',
      beneficiarySummary: 'System users',
    },
    program: {
      ...program,
      name: programName,
      objective: 'Complete technical enablement work.',
      description: 'Technical migration and access readiness.',
    },
    area: businessArea,
    valueItems: [valueItem],
  };
}

function inputWithValueItem(valueItem: IncrementalValueItem) {
  return {
    initiative: {
      ...parentInitiativeBase,
      title: 'Manufacturing quality operating review',
      description: 'Review production quality risk without claiming enterprise KPI movement.',
    },
    program: {
      ...program,
      name: 'Manufacturing Quality Risk Review',
      objective: 'Improve visibility into quality/rework operating risk.',
    },
    area: businessArea,
    valueItems: [valueItem],
  };
}

function qualityValueItem(
  id: string,
  title: string,
  outcomeStatement: string,
  evidenceSummary: string,
  contributionClaims: ValueItemContributionClaim[],
): IncrementalValueItem {
  return {
    ...existingValueItem,
    id: `value-${id}`,
    title,
    outcomeStatement,
    technicalInputSummary: evidenceSummary,
    evidenceSummary,
    notes: 'Review in the manufacturing quality operating review.',
    kpiIds: [],
    linkedKPIs: [],
    contributionClaims,
  };
}

function genericValueItem(
  id: string,
  title: string,
  outcomeStatement: string,
  evidenceSummary: string,
  contributionClaims: ValueItemContributionClaim[] = [],
): IncrementalValueItem {
  return {
    ...existingValueItem,
    id: `value-${id}`,
    title,
    outcomeStatement,
    technicalInputSummary: 'Technical enablement, access setup, and migration support.',
    evidenceSummary,
    notes: 'No operating-review context is attached.',
    kpiIds: [],
    linkedKPIs: [],
    contributionClaims,
  };
}

function claimForReadiness(
  valueItemId: string,
  options: {
    realizationStatus: ValueItemContributionClaim['realizationStatus'];
    evidenceType: NonNullable<
      ValueItemContributionClaim['evidenceSignals']
    >[number]['evidenceType'];
  },
): ValueItemContributionClaim {
  return {
    ...scheduleContributionClaim,
    id: `claim-${valueItemId}`,
    valueItemId: `value-${valueItemId}`,
    outcomeMetricId: 'outcome-rework-scrap-reduction',
    leadingIndicatorIds: ['indicator-mrb-disposition-cycle-time'],
    contributionType: 'quality_improvement',
    realizationStatus: options.realizationStatus,
    confidence: 'medium',
    reviewOwner: 'Quality operations owner',
    leadershipInterpretation:
      'Use as contributing operational quality evidence, not direct KPI movement.',
    evidenceSignalIds: [`evidence-${valueItemId}`],
    evidenceSignals: [
      {
        ...evidenceSignal,
        id: `evidence-${valueItemId}`,
        valueItemId: `value-${valueItemId}`,
        evidenceType: options.evidenceType,
        signalName: 'MRB disposition aging proof',
        signalSummary:
          'MRB disposition aging proof shows nonconformance blockers under operating review.',
        relatedOutcomeMetricId: 'outcome-rework-scrap-reduction',
        relatedLeadingIndicatorId: 'indicator-mrb-disposition-cycle-time',
        sourceLabel: 'MRB disposition aging report',
        sourceSystem: 'MRB System',
        freshness: 'current',
        reviewOwner: 'Quality operations owner',
        nextProofStep: 'Validate freshness before executive briefing.',
        confidence: 'high',
        evidenceStrength: 'strong',
      },
    ],
  };
}

function claimWithSource(
  valueItemId: string,
  sourceSystem: NonNullable<
    NonNullable<ValueItemContributionClaim['evidenceSignals']>[number]['sourceSystem']
  >,
  sourceLabel: string,
): ValueItemContributionClaim {
  return {
    ...scheduleContributionClaim,
    id: `claim-${valueItemId}`,
    valueItemId: `value-${valueItemId}`,
    claimSummary: 'Technical source evidence is available for migration review.',
    valueHypothesis: 'Users can access the migrated module after cutover.',
    leadershipInterpretation: 'Treat as technical enablement until operational proof is attached.',
    evidenceSignals: [
      {
        ...evidenceSignal,
        id: `evidence-${valueItemId}`,
        valueItemId: `value-${valueItemId}`,
        signalName: 'Migration source record',
        signalSummary: 'Technical source evidence confirms migration completion.',
        sourceLabel,
        sourceSystem,
      },
    ],
  };
}

function expectPositiveSignal(
  rollup: ReturnType<typeof deriveQualityReworkReadiness>,
  signal: QualityReworkSignal,
) {
  const copy = generatedCopy(rollup);

  expect(rollup.isRelevant).toBe(true);
  expect(rollup.signals).toContain(signal);
  expect(copy).toMatch(SAFE_GENERATED_PHRASES);
  expect(copy).not.toMatch(FORBIDDEN_GENERATED_PHRASES);
}

function expectNoRelevance(rollup: ReturnType<typeof deriveQualityReworkReadiness>) {
  expect(rollup).toMatchObject({
    isRelevant: false,
    signals: [],
    readinessLabel: 'Needs evidence',
    relatedValueItemIds: [],
  });
}

function generatedCopy(rollup: ReturnType<typeof deriveQualityReworkReadiness>) {
  return [rollup.label, rollup.summary, rollup.evidenceNeed, ...rollup.matchedReasons].join(' ');
}
