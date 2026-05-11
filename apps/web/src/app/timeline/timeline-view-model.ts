export type TimelineInitiativeRow<TInitiative> = {
  initiative: TInitiative;
  depth: number;
  childCount: number;
};

type TimelineInitiativeLike = {
  id: string;
  parentInitiativeId?: string | null;
  startDate: string;
  title: string;
};

export function flattenTimelineInitiatives<TInitiative extends TimelineInitiativeLike>(
  initiatives: readonly TInitiative[],
): TimelineInitiativeRow<TInitiative>[] {
  const childrenByParent = new Map<string, TInitiative[]>();
  const roots: TInitiative[] = [];
  const byId = new Map(initiatives.map((initiative) => [initiative.id, initiative]));

  for (const initiative of initiatives) {
    if (initiative.parentInitiativeId && byId.has(initiative.parentInitiativeId)) {
      const bucket = childrenByParent.get(initiative.parentInitiativeId) ?? [];
      bucket.push(initiative);
      childrenByParent.set(initiative.parentInitiativeId, bucket);
    } else {
      roots.push(initiative);
    }
  }

  roots.sort(sortTimelineInitiatives);
  for (const bucket of childrenByParent.values()) {
    bucket.sort(sortTimelineInitiatives);
  }

  const rows: TimelineInitiativeRow<TInitiative>[] = [];
  const visited = new Set<string>();
  const walk = (initiative: TInitiative, depth: number) => {
    if (visited.has(initiative.id)) {
      return;
    }
    visited.add(initiative.id);
    rows.push({
      initiative,
      depth,
      childCount: childrenByParent.get(initiative.id)?.length ?? 0,
    });
    for (const child of childrenByParent.get(initiative.id) ?? []) {
      walk(child, depth + 1);
    }
  };

  for (const initiative of roots) {
    walk(initiative, 0);
  }
  for (const initiative of initiatives) {
    if (!visited.has(initiative.id)) {
      walk(initiative, 0);
    }
  }
  return rows;
}

function sortTimelineInitiatives<TInitiative extends TimelineInitiativeLike>(
  a: TInitiative,
  b: TInitiative,
) {
  return a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title);
}
