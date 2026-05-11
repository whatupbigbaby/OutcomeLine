import {
  contributionClaimReviewBadges,
  getBriefingReadiness,
  type ProgramDetailResponse,
  type TimelineInitiative,
  type TimelineMarker,
  type ValueItemContributionClaim,
} from '@value-trak/types';
import { buildExecutiveClaimRollup } from '../core/executive-value-rollups';

export type ProgramReviewTone = 'good' | 'upcoming' | 'attention';

export type ProgramContributionClaimRow = {
  initiative: TimelineInitiative;
  marker: TimelineMarker;
  claim: ValueItemContributionClaim;
};

export type ProgramReviewMetrics = {
  claims: number;
  ready: number;
  needsEvidence: number;
  needsValidation: number;
  needsRevision: number;
  stale: number;
  atRisk: number;
  realized: number;
  partiallyRealized: number;
  validated: number;
  forecast: number;
  unknownAttribution: number;
  claimsWithEvidence: number;
  attention: number;
  nextReviewDate?: string;
};

type ProgramRollupForReview = Pick<
  ProgramDetailResponse['rollup'],
  'incrementalValueItems' | 'upcomingValueItems' | 'deliveredValueItems' | 'atRiskValueItems'
>;

export function flattenProgramTimelineInitiatives(
  initiatives: TimelineInitiative[],
): TimelineInitiative[] {
  const rows: TimelineInitiative[] = [];
  for (const initiative of initiatives) {
    rows.push(initiative);
    rows.push(
      ...flattenProgramTimelineInitiatives(
        (initiative as TimelineInitiative & { children?: TimelineInitiative[] }).children ?? [],
      ),
    );
  }
  return rows;
}

export function collectProgramContributionClaims(
  initiatives: TimelineInitiative[],
  markerFilter: (marker: TimelineMarker, initiative: TimelineInitiative) => boolean = () => true,
): ProgramContributionClaimRow[] {
  return flattenProgramTimelineInitiatives(initiatives).flatMap((initiative) =>
    initiative.valueMarkers
      .filter((marker) => markerFilter(marker, initiative))
      .flatMap((marker) =>
        (marker.contributionClaims ?? []).map((claim) => ({
          initiative,
          marker,
          claim,
        })),
      ),
  );
}

export function programClaimNeedsAttention(claim: ValueItemContributionClaim) {
  const readiness = getBriefingReadiness(claim);
  const badges = contributionClaimReviewBadges(claim);
  return (
    claim.realizationStatus === 'at_risk' ||
    readiness === 'needs_evidence' ||
    readiness === 'needs_revision' ||
    readiness === 'at_risk' ||
    readiness === 'not_ready' ||
    badges.includes('stale_evidence') ||
    badges.includes('validation_needed')
  );
}

export function buildProgramReviewMetrics(
  claims: ProgramContributionClaimRow[],
): ProgramReviewMetrics {
  const executiveRollup = buildExecutiveClaimRollup(claims.map(({ claim }) => claim));
  return {
    claims: executiveRollup.claims,
    ready: executiveRollup.readyToBrief,
    needsEvidence: executiveRollup.needsEvidence,
    needsValidation: executiveRollup.needsValidation,
    needsRevision: executiveRollup.needsRevision,
    stale: executiveRollup.staleEvidence,
    atRisk: executiveRollup.atRisk,
    realized: executiveRollup.realized,
    partiallyRealized: executiveRollup.partiallyRealized,
    validated: executiveRollup.validated,
    forecast: executiveRollup.forecastReviewNeeded,
    unknownAttribution: executiveRollup.unknownAttribution,
    claimsWithEvidence: executiveRollup.claimsWithEvidence,
    attention: executiveRollup.attentionNeeded,
    nextReviewDate: executiveRollup.nextReviewDate,
  };
}

export function deriveProofPackageStatus(
  metrics: ProgramReviewMetrics,
  rollup: ProgramRollupForReview,
) {
  if (metrics.atRisk || rollup.atRiskValueItems) {
    return 'Needs decision';
  }
  if (!metrics.claims && rollup.incrementalValueItems) {
    return 'Missing value link';
  }
  if (!metrics.claims) {
    return 'Missing value link';
  }
  if (metrics.claims && !metrics.attention && metrics.ready) {
    return 'Delivered';
  }
  if (metrics.needsValidation || metrics.stale || metrics.attention) {
    return 'Watch';
  }
  if (metrics.claims || rollup.incrementalValueItems || rollup.upcomingValueItems) {
    return 'Upcoming';
  }
  return 'Watch';
}

export function deriveProofPackageTone(
  status: string,
): ProgramReviewTone | undefined {
  if (status === 'Delivered') {
    return 'good';
  }
  if (status === 'Upcoming') {
    return 'upcoming';
  }
  if (
    status === 'Watch' ||
    status === 'Needs decision' ||
    status === 'Missing value link'
  ) {
    return 'attention';
  }
  return undefined;
}

export function deriveProofPackageReadinessLine(
  status: string,
  metrics: ProgramReviewMetrics,
) {
  if (status === 'Missing value link') {
    return 'Proof points exist, but supported outcome links are needed before this is executive evidence.';
  }
  if (status === 'Delivered') {
    return `${metrics.ready} value claim${metrics.ready === 1 ? '' : 's'} are evidence ready for leadership review.`;
  }
  if (status === 'Needs decision') {
    return 'Review at-risk claims, stale evidence, or blocked workstreams before positioning this as realized value.';
  }
  if (status === 'Watch') {
    return 'Validate the proof package, attribution, and review date before using this in an executive readout.';
  }
  return 'Evidence is forming, but the proof package still needs validation before the value story is boardroom-ready.';
}

export function deriveProgramReviewDecision(
  metrics: ProgramReviewMetrics,
  rollup: ProgramRollupForReview,
  nextReviewLabel: string,
) {
  if (!metrics.claims && rollup.incrementalValueItems) {
    return {
      realizationPosture: 'Missing value link',
      realizationDetail:
        'Roadmap proof exists, but it is not yet tied to supported business outcomes.',
      realizationTone: 'attention' as ProgramReviewTone,
      recommendation: 'Link proof points to outcomes and assign review owner before LT readout.',
    };
  }
  if (!metrics.claims) {
    return {
      realizationPosture: 'Missing value link',
      realizationDetail: 'No contribution evidence path is established for this program yet.',
      realizationTone: 'attention' as ProgramReviewTone,
      recommendation: 'Define the first value proof point and next review date.',
    };
  }
  if (metrics.atRisk || rollup.atRiskValueItems) {
    return {
      realizationPosture: 'Needs decision',
      realizationDetail:
        'At-risk value claims or roadmap proof points need leadership attention.',
      realizationTone: 'attention' as ProgramReviewTone,
      recommendation: 'Review blockers and reset the claim before LT readout.',
    };
  }
  if (metrics.needsEvidence) {
    return {
      realizationPosture: 'Upcoming',
      realizationDetail:
        'One or more claims still need measured, observed, or qualitative proof.',
      realizationTone: 'attention' as ProgramReviewTone,
      recommendation: 'Assign validation owner before claiming realized value.',
    };
  }
  if (metrics.stale) {
    return {
      realizationPosture: 'Watch',
      realizationDetail: 'Evidence exists, but the review window is stale or overdue.',
      realizationTone: 'attention' as ProgramReviewTone,
      recommendation: 'Refresh evidence and confirm review date for the next proof moment.',
    };
  }
  if (metrics.needsValidation) {
    return {
      realizationPosture: 'Upcoming',
      realizationDetail:
        'Evidence is emerging and needs validation before executive positioning.',
      realizationTone: 'upcoming' as ProgramReviewTone,
      recommendation: 'Validate the proof claim with Operations and Finance before readout.',
    };
  }
  if (metrics.validated || metrics.realized || rollup.deliveredValueItems) {
    return {
      realizationPosture: 'Delivered',
      realizationDetail: nextReviewLabel
        ? `Delivered proof exists; next value review is ${nextReviewLabel}.`
        : 'Delivered proof exists; set the next value review before leadership readout.',
      realizationTone: 'good' as ProgramReviewTone,
      recommendation: nextReviewLabel
        ? 'Evidence package ready for executive readout.'
        : 'Set next value review before LT readout.',
    };
  }
  if (rollup.upcomingValueItems) {
    return {
      realizationPosture: 'Upcoming',
      realizationDetail: 'The value story depends on upcoming proof moments.',
      realizationTone: 'upcoming' as ProgramReviewTone,
      recommendation: 'Confirm review date for upcoming proof moment.',
    };
  }
  return {
    realizationPosture: 'Watch',
    realizationDetail: 'No validated proof path is established yet.',
    realizationTone: 'attention' as ProgramReviewTone,
    recommendation: 'Set next value review before LT readout.',
  };
}

export function deriveProgramReviewCue(
  metrics: ProgramReviewMetrics,
  roadmapAttention: number,
  nextReviewLabel: string,
) {
  if (metrics.atRisk) {
    return {
      headline: `${metrics.atRisk} need decision`,
      detail: 'Review blockers, assumptions, and leadership action before using these as proof.',
    };
  }
  if (metrics.needsEvidence) {
    return {
      headline: `${metrics.needsEvidence} missing value link`,
      detail: 'Add proof signals before positioning these as delivered value.',
    };
  }
  if (metrics.stale) {
    return {
      headline: `${metrics.stale} on Watch`,
      detail: 'Refresh evidence or review notes before the next leadership readout.',
    };
  }
  if (metrics.needsValidation) {
    return {
      headline: `${metrics.needsValidation} on Watch`,
      detail: 'Source proof is emerging; confirm attribution and realization status in review.',
    };
  }
  if (roadmapAttention) {
    return {
      headline: `${roadmapAttention} proof points need review`,
      detail: 'Review held workstreams, proof gaps, or validation cues before the readout.',
    };
  }
  if (nextReviewLabel) {
    return {
      headline: `Next review ${nextReviewLabel}`,
      detail: 'Use the roadmap briefing to confirm current proof and upcoming evidence.',
    };
  }
  return {
    headline: 'Evidence cadence not yet established',
    detail: 'Set next value review before LT readout.',
  };
}

export function deriveMarkerNeedsAttention(
  marker: TimelineMarker,
  initiativeAtRisk: boolean,
) {
  if (initiativeAtRisk) {
    return true;
  }
  return (marker.contributionClaims ?? []).some((claim) => programClaimNeedsAttention(claim));
}
