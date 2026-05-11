import {
  createContributionClaimDraft,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Initiative,
} from '@value-trak/types';
import { describe, expect, it } from 'vitest';
import {
  businessArea,
  existingValueItem,
  parentInitiativeBase,
  program,
} from '../testing/value-trak-test-fixtures';
import {
  buildExecutiveBriefingQueue,
  type ExecutiveBriefingQueueSource,
} from './executive-briefing-queue';

const strongEvidence: EvidenceSignal = {
  id: 'evidence-validated-shortage-warning',
  evidenceType: 'measured',
  signalName: 'Shortage warning proof',
  signalSummary: 'ERP shortage review shows earlier warning before work release.',
  displayValue: '12 days warning',
  timeWindow: '2026-06-15T00:00:00.000Z',
  sourceLabel: 'ERP shortage review',
  sourceSystem: 'ERP',
  confidence: 'high',
  evidenceStrength: 'strong',
  freshness: 'current',
};

function valueItemWithClaim(
  claimOverrides: Partial<ReturnType<typeof createContributionClaimDraft>> = {},
  evidenceSignals: EvidenceSignal[] = [strongEvidence],
): IncrementalValueItem {
  const claim = {
    ...createContributionClaimDraft({
      initiativeId: parentInitiativeBase.id,
      valueItemId: existingValueItem.id,
      outcomeMetricId: 'outcome-schedule-adherence',
      leadingIndicatorIds: ['indicator-shortage-warning-days'],
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
      realizationStatus: 'validated',
      confidence: 'high',
      reviewCadence: 'monthly',
      nextReviewDate: '2026-12-31',
      evidenceSignalIds: evidenceSignals.map((signal) => signal.id),
    }),
    ...claimOverrides,
    evidenceSignals,
  };
  return {
    ...existingValueItem,
    contributionClaims: [claim],
    evidenceSummary: evidenceSignals.length ? 'ERP evidence attached.' : '',
  };
}

function source(
  overrides: Partial<ExecutiveBriefingQueueSource> = {},
): ExecutiveBriefingQueueSource {
  return {
    initiative: parentInitiativeBase,
    programName: program.name,
    businessAreaName: businessArea.name,
    readinessState: 'readyToBrief',
    readinessLabel: 'Delivered',
    readinessSummary: 'Evidence, attribution, and review posture can support an executive readout.',
    valueItems: [valueItemWithClaim()],
    valueCoverageState: 'covered',
    valueCoverageLabel: '1 proof point with outcome, value-type, and evidence coverage',
    evidenceNeeded: false,
    sponsorAttentionNeeded: false,
    sponsorAttentionLabel: 'Supply Chain Sponsor: no sponsor escalation',
    attentionReasons: [],
    businessConsequence: 'Improves material readiness before work release',
    supportedOutcomeLabel: 'Schedule Adherence',
    businessOutcomeSummary: 'Shortage warning contributes to schedule adherence.',
    nextProofStep: 'Keep value proof current for the next review.',
    quarterlyReviewCue: 'Delivered value in the quarterly operating review.',
    reviewOwnerLabel: 'Program Owner',
    ...overrides,
  };
}

describe('executive briefing queue', () => {
  it('classifies evidence-backed value stories as delivered', () => {
    const queue = buildExecutiveBriefingQueue([source()]);

    expect(queue.items[0]).toMatchObject({
      primaryState: 'readyToBrief',
      stateLabel: 'Delivered',
      recommendedExecutiveAction: 'Use delivered value in leadership readout; keep evidence current.',
    });
    expect(queue.items[0].claimLanguage).toContain('Validated impact is ready for leadership');
    expect(queue.stateCards.find((card) => card.state === 'readyToBrief')?.count).toBe(1);
  });

  it('keeps forecast-only stories distinct from weak-evidence stories', () => {
    const forecastItem = valueItemWithClaim({
      realizationStatus: 'forecasted',
      confidence: 'medium',
    });
    const queue = buildExecutiveBriefingQueue([
      source({
        readinessState: 'forecast',
        readinessLabel: 'Forecast',
        readinessSummary: 'Expected value is described but should stay forecast-labeled.',
        valueItems: [forecastItem],
      }),
    ]);

    expect(queue.items[0]).toMatchObject({
      primaryState: 'forecastOnly',
      stateLabel: 'Upcoming',
      recommendedExecutiveAction: 'Brief as Upcoming; keep the validation path visible.',
    });
    expect(queue.items[0].claimLanguage).toContain('Upcoming');
  });

  it('marks proof gaps as needs evidence', () => {
    const queue = buildExecutiveBriefingQueue([
      source({
        readinessState: 'needsEvidence',
        readinessLabel: 'Missing value link',
        readinessSummary: 'Value claims need proof before they are board-ready.',
        valueItems: [valueItemWithClaim({}, [])],
        evidenceNeeded: true,
        valueCoverageState: 'low',
        valueCoverageLabel: '1 proof point needs evidence before review',
      }),
    ]);

    expect(queue.items[0].primaryState).toBe('needsEvidence');
    expect(queue.items[0].proofCue).toContain('Missing value link');
    expect(queue.items[0].recommendedExecutiveAction).toContain('next evidence step');
  });

  it('marks weak or stale proof as needs validation', () => {
    const weakEvidence: EvidenceSignal = {
      ...strongEvidence,
      id: 'evidence-weak-shortage-warning',
      confidence: 'low',
      evidenceStrength: 'weak',
      freshness: 'stale',
    };
    const queue = buildExecutiveBriefingQueue([
      source({
        readinessState: 'needsValidation',
        readinessLabel: 'Watch',
        readinessSummary: 'Source strength is not ready for leadership use.',
        valueItems: [valueItemWithClaim({ confidence: 'low' }, [weakEvidence])],
      }),
    ]);

    expect(queue.items[0].primaryState).toBe('needsValidation');
    expect(queue.items[0].states).toContain('needsValidation');
    expect(queue.items[0].reasons).toContain('Watch');
  });

  it('elevates sponsor-decision items without losing ready-to-brief context', () => {
    const queue = buildExecutiveBriefingQueue([
      source({
        sponsorAttentionNeeded: true,
        sponsorAttentionLabel: 'Supply Chain Sponsor: confirm board proof path',
        attentionReasons: ['Needle mover not brief-ready'],
      }),
    ]);

    expect(queue.items[0].primaryState).toBe('sponsorAttention');
    expect(queue.items[0].states).toContain('readyToBrief');
    expect(queue.stateCards.find((card) => card.state === 'sponsorAttention')?.count).toBe(1);
    expect(queue.stateCards.find((card) => card.state === 'readyToBrief')?.count).toBe(1);
  });

  it('keeps no-value initiatives out of claim language', () => {
    const queue = buildExecutiveBriefingQueue([
      source({
        readinessState: 'noValueStory',
        readinessLabel: 'No value story',
        readinessSummary: 'No incremental value items are attached yet.',
        valueItems: [],
        valueCoverageState: 'none',
        valueCoverageLabel: 'No value items attached',
      }),
    ]);

    expect(queue.items[0]).toMatchObject({
      primaryState: 'doNotClaimYet',
      stateLabel: 'Missing value link',
    });
    expect(queue.items[0].claimLanguage).toContain('Do not brief as delivered value');
  });

  it('prioritizes blocked or held initiatives as at risk before briefing', () => {
    const heldInitiative: Initiative = {
      ...parentInitiativeBase,
      status: 'on_hold',
    };
    const queue = buildExecutiveBriefingQueue([
      source({
        initiative: heldInitiative,
        readinessState: 'atRisk',
        readinessLabel: 'Needs decision',
        readinessSummary: 'Roadmap or value claim needs leadership review before briefing.',
        attentionReasons: ['Blocked high-severity proof path'],
      }),
    ]);

    expect(queue.items[0]).toMatchObject({
      primaryState: 'atRiskBlocked',
      stateLabel: 'Needs decision',
      recommendedExecutiveAction: 'Clarify unblock or recovery path before claiming value.',
    });
  });
});
