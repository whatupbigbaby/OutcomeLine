import {
  getBriefingReadiness,
  type IncrementalValueItem,
  type Initiative,
  type Program,
} from '@value-trak/types';
import { buildExecutiveValueItemRollup } from './executive-value-rollups';

export type RoadmapNarrativeBriefInput = {
  name: string;
  businessOutcome: string;
  timing: string;
  readiness: string;
  evidenceCaveat?: string;
  programName?: string;
  initiativeName?: string;
};

export function buildRoadmapNarrativeBrief(input: RoadmapNarrativeBriefInput) {
  const context = [input.programName, input.initiativeName].filter(Boolean).join(' / ');
  const parts = [
    `${cleanSentence(input.name)} ${cleanSentence(input.businessOutcome)}`,
    context ? `Context: ${context}.` : '',
    `Timing: ${cleanSentence(input.timing)}`,
    `Readiness: ${cleanSentence(input.readiness)}`,
    input.evidenceCaveat ? `Caveat: ${cleanSentence(input.evidenceCaveat)}` : '',
  ].filter(Boolean);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function buildValueItemNarrativeBrief(
  item: IncrementalValueItem,
  context: { program?: Program; initiative?: Initiative } = {},
) {
  const rollup = buildExecutiveValueItemRollup([item]);
  return buildRoadmapNarrativeBrief({
    name: item.title,
    businessOutcome: item.outcomeStatement,
    timing: item.startDate,
    readiness: readinessLabel(item),
    evidenceCaveat:
      rollup.needsEvidence || rollup.needsValidation || rollup.forecastReviewNeeded
        ? evidenceCaveat(item)
        : undefined,
    programName: context.program?.name,
    initiativeName: context.initiative?.title,
  });
}

export function readinessLabel(item: IncrementalValueItem) {
  const rollup = buildExecutiveValueItemRollup([item]);
  if (rollup.readyToBrief) {
    return 'Delivered';
  }
  if (rollup.needsEvidence) {
    return 'Missing value link';
  }
  if (rollup.needsValidation) {
    return 'Watch';
  }
  if (rollup.forecastReviewNeeded) {
    return 'Upcoming';
  }
  return 'Upcoming';
}

function evidenceCaveat(item: IncrementalValueItem) {
  const claims = item.contributionClaims ?? [];
  if (!claims.length) {
    return 'Add a supported outcome link and evidence before briefing.';
  }
  if (claims.some((claim) => getBriefingReadiness(claim) === 'needs_evidence')) {
    return 'Attach source evidence before briefing.';
  }
  if (claims.some((claim) => getBriefingReadiness(claim) === 'needs_validation')) {
    return 'Validate the forecast or evidence posture before treating it as briefable.';
  }
  return 'Keep forecast or evidence caveats visible until review is complete.';
}

function cleanSentence(value: string) {
  const text = value.replace(/\s+/g, ' ').trim();
  if (!text) {
    return '';
  }
  return /[.!?]$/.test(text) ? text : `${text}.`;
}
