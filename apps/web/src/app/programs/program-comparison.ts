import {
  classifyValueTiming,
  resolveStoryWindow,
  type IncrementalValueItem,
  type Initiative,
  type Program,
} from '@value-trak/types';
import { buildExecutiveValueItemRollup } from '../core/executive-value-rollups';
import {
  programHealthFromExecutiveRollup,
  type ProgramHealth,
} from '../core/program-health';

export type ProgramComparisonSort = 'readiness' | 'attention' | 'nearTerm';

export type ProgramComparisonRow = {
  program: Program;
  initiativeCount: number;
  valueItemCount: number;
  readyToBrief: number;
  needsEvidence: number;
  missingMetricLinks: number;
  missingMetricLinkInitiativeIds: string[];
  missingMetricLinkValueItemIds: string[];
  attentionNeeded: number;
  nearTermValueItems: number;
  readinessRatio: number;
  health: ProgramHealth;
  focusLabel: string;
  focusDetail: string;
};

export function buildProgramComparisonRows(
  programs: readonly Program[],
  initiatives: readonly Initiative[],
  valueItems: readonly IncrementalValueItem[],
): ProgramComparisonRow[] {
  const initiativesByProgram = new Map<string, Initiative[]>();
  const initiativeProgramIds = new Map<string, string>();

  for (const initiative of initiatives) {
    initiativeProgramIds.set(initiative.id, initiative.programId);
    const programInitiatives = initiativesByProgram.get(initiative.programId) ?? [];
    programInitiatives.push(initiative);
    initiativesByProgram.set(initiative.programId, programInitiatives);
  }

  const valueItemsByProgram = new Map<string, IncrementalValueItem[]>();
  for (const item of valueItems) {
    const programId = initiativeProgramIds.get(item.initiativeId);
    if (!programId) {
      continue;
    }
    const programItems = valueItemsByProgram.get(programId) ?? [];
    programItems.push(item);
    valueItemsByProgram.set(programId, programItems);
  }

  return programs.map((program) => {
    const programInitiatives = initiativesByProgram.get(program.id) ?? [];
    const programItems = valueItemsByProgram.get(program.id) ?? [];
    const attentionItemIds = new Set(
      programItems
        .filter((item) => {
          const initiative = programInitiatives.find(
            (candidate) => candidate.id === item.initiativeId,
          );
          return (
            item.confidenceLevel === 'low' ||
            initiative?.status === 'on_hold' ||
            initiative?.status === 'cancelled' ||
            program.status === 'at_risk' ||
            program.status === 'on_hold'
          );
        })
        .map((item) => item.id),
    );
    const rollup = buildExecutiveValueItemRollup(programItems, { attentionItemIds });
    const storyWindow = resolveStoryWindow();
    const nearTermValueItems = programItems.filter(
      (item) => classifyValueTiming(item.startDate, storyWindow) === 'upcoming',
    ).length;
    const missingMetricLinkItems = programItems.filter((item) => !hasKpiMetricLink(item));
    const missingMetricLinks = missingMetricLinkItems.length;
    const missingMetricLinkInitiativeIds = uniqueIds(
      missingMetricLinkItems.map((item) => item.initiativeId),
    );
    const missingMetricLinkValueItemIds = missingMetricLinkItems.map((item) => item.id);
    const upcomingHighImpactNotReady = programItems.filter(
      (item) =>
        classifyValueTiming(item.startDate, storyWindow) === 'upcoming' &&
        item.impactScore >= 7 &&
        !rollup.itemIds.readyToBrief.has(item.id),
    ).length;
    const readinessRatio = rollup.totalValueItems
      ? rollup.readyToBrief / rollup.totalValueItems
      : 0;
    const health = programHealthFromExecutiveRollup(rollup, {
      atRiskOrAttentionNeeded:
        rollup.atRiskOrAttentionNeeded + (program.status === 'at_risk' ? 1 : 0),
      upcomingHighImpactNotReady,
    });

    return {
      program,
      initiativeCount: programInitiatives.length,
      valueItemCount: rollup.totalValueItems,
      readyToBrief: rollup.readyToBrief,
      needsEvidence: rollup.needsEvidence,
      missingMetricLinks,
      missingMetricLinkInitiativeIds,
      missingMetricLinkValueItemIds,
      attentionNeeded: rollup.atRiskOrAttentionNeeded,
      nearTermValueItems,
      readinessRatio,
      health,
      ...programFocusCue({
        program,
        readyToBrief: rollup.readyToBrief,
        needsEvidence: rollup.needsEvidence,
        missingMetricLinks,
        attentionNeeded: rollup.atRiskOrAttentionNeeded,
        nearTermValueItems,
        valueItemCount: rollup.totalValueItems,
      }),
    };
  });
}

export function sortProgramComparisonRows(
  rows: readonly ProgramComparisonRow[],
  sort: ProgramComparisonSort,
): ProgramComparisonRow[] {
  const sorted = [...rows];
  sorted.sort((a, b) => {
    switch (sort) {
      case 'nearTerm':
        return (
          b.nearTermValueItems - a.nearTermValueItems ||
          b.attentionNeeded - a.attentionNeeded ||
          a.program.name.localeCompare(b.program.name)
        );
      case 'readiness':
        return (
          b.readyToBrief - a.readyToBrief ||
          b.readinessRatio - a.readinessRatio ||
          b.valueItemCount - a.valueItemCount ||
          a.program.name.localeCompare(b.program.name)
        );
      case 'attention':
      default:
        return (
          b.attentionNeeded - a.attentionNeeded ||
          b.missingMetricLinks - a.missingMetricLinks ||
          b.needsEvidence - a.needsEvidence ||
          b.nearTermValueItems - a.nearTermValueItems ||
          a.program.name.localeCompare(b.program.name)
        );
    }
  });
  return sorted;
}

function programFocusCue(input: {
  program: Program;
  readyToBrief: number;
  needsEvidence: number;
  missingMetricLinks: number;
  attentionNeeded: number;
  nearTermValueItems: number;
  valueItemCount: number;
}) {
  if (input.program.status === 'at_risk' || input.program.status === 'on_hold') {
    return {
      focusLabel: 'Leadership attention',
      focusDetail: 'Confirm unblock path before this value story is briefed.',
    };
  }
  if (input.attentionNeeded > 0) {
    return {
      focusLabel: 'Resolve blocker',
      focusDetail: `${input.attentionNeeded} ${plural(input.attentionNeeded, 'value item')} ${needsVerb(
        input.attentionNeeded,
      )} leadership attention.`,
    };
  }
  if (input.missingMetricLinks > 0) {
    return {
      focusLabel: 'Link KPI / Metric',
      focusDetail: `${input.missingMetricLinks} ${plural(input.missingMetricLinks, 'value item')} ${needsVerb(
        input.missingMetricLinks,
      )} source-owned KPI / Metric links before briefing.`,
    };
  }
  if (input.needsEvidence > 0) {
    return {
      focusLabel: 'Attach evidence',
      focusDetail: `${input.needsEvidence} ${plural(input.needsEvidence, 'value item')} ${needsVerb(
        input.needsEvidence,
      )} source proof before briefing.`,
    };
  }
  if (input.nearTermValueItems > 0) {
    return {
      focusLabel: 'Review near-term value',
      focusDetail: `${input.nearTermValueItems} ${plural(input.nearTermValueItems, 'value item')} land in the next operating window.`,
    };
  }
  if (input.readyToBrief > 0) {
    return {
      focusLabel: 'Delivered',
      focusDetail: `${input.readyToBrief} supported ${plural(input.readyToBrief, 'value item')} can anchor the program story.`,
    };
  }
  return {
    focusLabel: 'Build value story',
    focusDetail: input.valueItemCount
      ? 'Add KPI / Metric links and source proof before executive review.'
      : 'Add incremental value items to show what value lands over time.',
  };
}

function hasKpiMetricLink(item: IncrementalValueItem) {
  return Boolean(item.kpiIds.length || item.linkedKPIs?.length);
}

function plural(count: number, singular: string) {
  return count === 1 ? singular : `${singular}s`;
}

function needsVerb(count: number) {
  return count === 1 ? 'needs' : 'need';
}

function uniqueIds(ids: readonly string[]) {
  return Array.from(new Set(ids));
}
