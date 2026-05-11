import { describe, expect, it } from 'vitest';
import { type EvidenceSignal, type TimelineMarker } from '@value-trak/types';
import { scoreSearchDocument } from '../core/search/local-search';
import {
  childInitiative,
  evidenceSignal,
  parentInitiative,
  parentValueMarker,
  programDetail,
  scheduleContributionClaim,
} from '../testing/value-trak-test-fixtures';
import {
  buildProgramDetailInitiativeSearchDocument,
  buildProgramDetailMarkerSearchDocument,
  markerContributionOutcomeNames,
  type ProgramDetailSearchLabels,
} from './program-detail-search-model';
import {
  buildProgramReviewMetrics,
  collectProgramContributionClaims,
  deriveMarkerNeedsAttention,
  deriveProgramReviewDecision,
  deriveProofPackageReadinessLine,
  deriveProofPackageStatus,
  deriveProofPackageTone,
  flattenProgramTimelineInitiatives,
  programClaimNeedsAttention,
} from './program-detail-review-model';
import {
  buildTrendFocusContext,
  deriveTrendFocusEvidenceLabel,
  deriveTrendFocusEvidencePostureLabel,
  deriveTrendFocusEvidenceSummary,
  isProgramTrendFocusedMarker,
  parseProgramDetailIdSet,
} from './program-detail-trend-focus';

describe('Program Detail extracted view-model helpers', () => {
  it('derives review readiness without depending on the component instance', () => {
    const atRiskMarker: TimelineMarker = {
      ...parentValueMarker,
      contributionClaims: [
        {
          ...scheduleContributionClaim,
          realizationStatus: 'at_risk',
        },
      ],
    };
    const initiatives = [{ ...parentInitiative, valueMarkers: [atRiskMarker] }];
    const claimRows = collectProgramContributionClaims(initiatives);
    const metrics = buildProgramReviewMetrics(claimRows);

    expect(flattenProgramTimelineInitiatives(initiatives).map((initiative) => initiative.id)).toEqual([
      parentInitiative.id,
    ]);
    expect(programClaimNeedsAttention(claimRows[0].claim)).toBe(true);
    expect(deriveMarkerNeedsAttention(atRiskMarker, false)).toBe(true);
    expect(metrics).toMatchObject({
      claims: 1,
      atRisk: 1,
      attention: 1,
    });

    const status = deriveProofPackageStatus(metrics, {
      incrementalValueItems: 1,
      upcomingValueItems: 1,
      deliveredValueItems: 0,
      atRiskValueItems: 0,
    });
    expect(status).toBe('Needs decision');
    expect(deriveProofPackageTone(status)).toBe('attention');
    expect(deriveProofPackageReadinessLine(status, metrics)).toContain('Review at-risk claims');
    expect(
      deriveProgramReviewDecision(
        metrics,
        {
          incrementalValueItems: 1,
          upcomingValueItems: 1,
          deliveredValueItems: 0,
          atRiskValueItems: 0,
        },
        'Jun 30, 2026',
      ),
    ).toMatchObject({
      realizationPosture: 'Needs decision',
      recommendation: 'Review blockers and reset the claim before LT readout.',
    });
  });

  it('keeps Metric Trends source context honest and source-led', () => {
    const evidenceSignals = [evidenceSignal as EvidenceSignal];
    const focus = {
      valueItemIds: parseProgramDetailIdSet(`${parentValueMarker.id}, `),
      initiativeIds: parseProgramDetailIdSet(''),
      evidenceSignalIds: parseProgramDetailIdSet(evidenceSignal.id),
    };

    expect(isProgramTrendFocusedMarker(parentValueMarker, parentInitiative, focus, evidenceSignals)).toBe(
      true,
    );
    expect(deriveTrendFocusEvidenceLabel(evidenceSignals, 'Evidence: Emerging')).toBe(
      'Evidence source: ERP shortage review',
    );
    expect(
      deriveTrendFocusEvidenceSummary(parentValueMarker, evidenceSignals, evidenceSignals),
    ).toContain('11 days warning');
    expect(deriveTrendFocusEvidencePostureLabel(parentValueMarker, evidenceSignals)).toBe(
      'Strong source-backed evidence',
    );

    const context = buildTrendFocusContext([
      {
        valueItemId: parentValueMarker.id,
        title: parentValueMarker.title,
        initiativeTitle: parentInitiative.shortTitle ?? parentInitiative.title,
        dateLabel: 'May 15, 2026',
        evidenceLabel: 'Evidence source: ERP shortage review',
        evidenceSummary: '11 days warning: Material planners see shortage risk earlier.',
        evidenceSignalIds: [evidenceSignal.id],
        readinessLabel: 'Watch',
        evidencePostureLabel: 'Strong source-backed evidence',
      },
    ]);

    expect(context).toMatchObject({
      hasMatchedProof: true,
      valueItemCount: 1,
      evidenceCount: 1,
      readinessLabel: 'Watch',
      evidencePostureLabel: 'Strong source-backed evidence',
      primaryValueItemId: parentValueMarker.id,
    });
    expect(buildTrendFocusContext([]).hasMatchedProof).toBe(false);
  });

  it('builds manufacturing-aware search documents while preserving hierarchy context', () => {
    const labels = searchLabels();
    const initiativeDoc = buildProgramDetailInitiativeSearchDocument(
      parentInitiative,
      programDetail,
      labels,
    );
    const childDoc = buildProgramDetailInitiativeSearchDocument(childInitiative, programDetail, labels);
    const markerDoc = buildProgramDetailMarkerSearchDocument(parentValueMarker, parentInitiative, labels);

    expect(scoreSearchDocument('supplier shortage schedule adherence', initiativeDoc)).toBeGreaterThan(0);
    expect(scoreSearchDocument('parent initiative supplier visibility', childDoc)).toBeGreaterThan(0);
    expect(scoreSearchDocument('ERP shortage review final assembly', markerDoc)).toBeGreaterThan(0);
    expect(markerContributionOutcomeNames(parentValueMarker)).toContain('Schedule Adherence');
  });
});

function searchLabels(): ProgramDetailSearchLabels {
  return {
    areaName: () => 'Supply Chain',
    statusLabel: (status) =>
      ({
        in_progress: 'In progress',
        planned: 'Planned',
        completed: 'Completed',
        on_hold: 'On hold',
        cancelled: 'Cancelled',
      })[status ?? 'planned'] ?? String(status),
    typeLabel: (type) =>
      ({
        project: 'Project',
        enhancement: 'Enhancement',
        run_business: 'Run business',
        transformation: 'Transformation',
        pilot: 'Pilot',
      })[type],
    proofTimingLabel: (marker) => (marker.timing === 'recent' ? 'Delivered' : 'Upcoming'),
    markerTiming: (marker) => marker.timing ?? 'outside',
    markerEvidenceLabel: (marker) =>
      marker.contributionClaims?.length ? 'Evidence: Emerging' : 'Evidence: Needs signal',
    parentForInitiative: (initiativeId) =>
      initiativeId === childInitiative.id ? parentInitiative : undefined,
    childrenOf: (initiativeId) => (initiativeId === parentInitiative.id ? [childInitiative] : []),
    markersForInitiativeTree: (initiative) =>
      initiative.id === parentInitiative.id ? [parentValueMarker] : initiative.valueMarkers,
    markerNeedsAttention: (marker) =>
      (marker.contributionClaims ?? []).some((claim) => programClaimNeedsAttention(claim)),
  };
}
