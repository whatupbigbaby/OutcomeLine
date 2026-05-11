export type PresentationCardCollisionInput<T> = {
  id: string;
  anchorLeft: number;
  priority: number;
  item: T;
  itemCount?: number;
};

export type PresentationCardPlacedItem<T> = {
  kind: 'placed';
  id: string;
  item: T;
  sourceItems: T[];
  sourceIds: string[];
  itemCount: number;
  anchorLeft: number;
  left: number;
  width: number;
  lane: number;
  top: number;
  compact: boolean;
  priority: number;
  connectorLeft: number;
  connectorWidth: number;
  connectorTop: number;
  anchorTop: number;
};

export type PresentationCardCollapsedItem<T> = Omit<
  PresentationCardPlacedItem<T>,
  'kind' | 'item'
> & {
  kind: 'collapsed';
};

export type PresentationCardLayoutItem<T> =
  | PresentationCardPlacedItem<T>
  | PresentationCardCollapsedItem<T>;

export type PresentationCardCollisionLayout<T> = {
  items: PresentationCardLayoutItem<T>[];
  compactModeUsed: boolean;
  collapsedItemCount: number;
  laneCount: number;
};

export type PresentationCardCollisionOptions = {
  regularCardWidthPercent: number;
  compactCardWidthPercent?: number;
  minLeftPercent?: number;
  maxRightPercent?: number;
  gapPercent?: number;
  maxShiftPercent?: number;
  maxRegularLanes?: number;
  maxCompactLanes?: number;
  regularTopPx?: number;
  regularLaneHeightPx?: number;
  regularCardHeightPx?: number;
  compactTopPx?: number;
  compactLaneHeightPx?: number;
  compactCardHeightPx?: number;
  connectorTopPx?: number;
  anchorTopPx?: number;
};

type ResolvedOptions = Required<PresentationCardCollisionOptions>;

type Candidate<T> = PresentationCardCollisionInput<T> & {
  anchorLeft: number;
  itemCount: number;
  sourceIds?: string[];
  sourceItems?: T[];
};

type Interval<T> = {
  input: Candidate<T>;
  left: number;
  right: number;
  lane: number;
};

type PlacedCandidate<T> = Interval<T> & {
  width: number;
  compact: boolean;
  top: number;
};

export function layoutPresentationCards<T>(
  items: Array<PresentationCardCollisionInput<T>>,
  options: PresentationCardCollisionOptions,
): PresentationCardCollisionLayout<T> {
  const resolved = resolveOptions(options);
  const candidates = items.map((item) => ({
    ...item,
    anchorLeft: clamp(item.anchorLeft, resolved.minLeftPercent, resolved.maxRightPercent),
    itemCount: Math.max(1, item.itemCount ?? 1),
  }));

  const regular = placeAll(candidates, {
    options: resolved,
    width: resolved.regularCardWidthPercent,
    compact: false,
    maxLanes: resolved.maxRegularLanes,
  });
  if (!regular.overflow.length) {
    return buildLayout(regular.placed, [], resolved, false);
  }

  const collapsed = collapseOverflow(regular.placed, regular.overflow, resolved);
  return buildLayout(collapsed.placed, collapsed.collapsed, resolved, true);
}

function placeAll<T>(
  inputs: Array<Candidate<T>>,
  config: {
    options: ResolvedOptions;
    width: number;
    compact: boolean;
    maxLanes: number;
  },
) {
  const lanes: Array<Array<Interval<T>>> = Array.from(
    { length: Math.max(1, config.maxLanes) },
    () => [],
  );
  const placed: Array<PlacedCandidate<T>> = [];
  const overflow: Array<Candidate<T>> = [];

  for (const input of [...inputs].sort(compareInputs)) {
    const candidate = placeOne(input, lanes, config);
    if (!candidate) {
      overflow.push(input);
      continue;
    }
    lanes[candidate.lane].push(candidate);
    lanes[candidate.lane].sort((a, b) => a.left - b.left || a.input.id.localeCompare(b.input.id));
    placed.push(candidate);
  }

  return { placed, overflow };
}

function placeOne<T>(
  input: Candidate<T>,
  lanes: Array<Array<Interval<T>>>,
  config: {
    options: ResolvedOptions;
    width: number;
    compact: boolean;
    maxLanes: number;
  },
): PlacedCandidate<T> | undefined {
  const { options, width } = config;
  const minLeft = options.minLeftPercent;
  const maxLeft = options.maxRightPercent - width;
  const desiredLeft = clamp(input.anchorLeft - width / 2, minLeft, maxLeft);
  let best:
    | {
        left: number;
        lane: number;
        score: number;
      }
    | undefined;

  for (let lane = 0; lane < lanes.length; lane += 1) {
    for (const left of candidateLefts(desiredLeft, lanes[lane], width, options)) {
      if (overlapsLane(left, width, lanes[lane], options.gapPercent)) {
        continue;
      }
      const center = left + width / 2;
      if (Math.abs(center - input.anchorLeft) > options.maxShiftPercent) {
        continue;
      }
      const score =
        Math.abs(left - desiredLeft) * 10 + Math.abs(center - input.anchorLeft) + lane * 0.1;
      if (
        !best ||
        score < best.score ||
        (score === best.score && (lane < best.lane || left < best.left))
      ) {
        best = { left, lane, score };
      }
    }
  }

  if (!best) {
    return undefined;
  }

  return {
    input,
    left: best.left,
    right: best.left + width,
    lane: best.lane,
    width,
    compact: config.compact,
    top: cardTop(best.lane, config.compact, options),
  };
}

function collapseOverflow<T>(
  placed: Array<PlacedCandidate<T>>,
  overflow: Array<Candidate<T>>,
  options: ResolvedOptions,
) {
  const retained = [...placed];
  const collapsed = [...overflow];

  while (collapsed.length) {
    const group = collapsedInput(collapsed);
    const lanes = intervalsFrom(retained, options.maxCompactLanes);
    const placement = placeOne(group, lanes, {
      options,
      width: options.compactCardWidthPercent,
      compact: true,
      maxLanes: options.maxCompactLanes,
    });
    if (placement) {
      return { placed: retained, collapsed: [placement] };
    }
    if (!retained.length) {
      const left = clamp(
        group.anchorLeft - options.compactCardWidthPercent / 2,
        options.minLeftPercent,
        options.maxRightPercent - options.compactCardWidthPercent,
      );
      return {
        placed: retained,
        collapsed: [
          {
            input: group,
            left,
            right: left + options.compactCardWidthPercent,
            lane: 0,
            width: options.compactCardWidthPercent,
            compact: true,
            top: cardTop(0, true, options),
          },
        ],
      };
    }

    const lowestPriority = retained
      .map((item, index) => ({ item, index }))
      .sort(
        (a, b) =>
          a.item.input.priority - b.item.input.priority ||
          b.item.input.itemCount - a.item.input.itemCount ||
          b.item.input.anchorLeft - a.item.input.anchorLeft ||
          b.item.input.id.localeCompare(a.item.input.id),
      )[0];
    retained.splice(lowestPriority.index, 1);
    collapsed.push(lowestPriority.item.input);
  }

  return { placed: retained, collapsed: [] };
}

function buildLayout<T>(
  placed: Array<PlacedCandidate<T>>,
  collapsed: Array<PlacedCandidate<T>>,
  options: ResolvedOptions,
  compactModeUsed: boolean,
): PresentationCardCollisionLayout<T> {
  const placedItems = placed.map((item): PresentationCardPlacedItem<T> => ({
    kind: 'placed',
    id: item.input.id,
    item: item.input.item,
    sourceItems: [item.input.item],
    sourceIds: [item.input.id],
    itemCount: item.input.itemCount,
    anchorLeft: item.input.anchorLeft,
    left: roundPercent(item.left),
    width: item.width,
    lane: item.lane,
    top: item.top,
    compact: item.compact,
    priority: item.input.priority,
    ...connector(item, options),
  }));
  const collapsedItems = collapsed.map((item): PresentationCardCollapsedItem<T> => ({
    kind: 'collapsed',
    id: item.input.id,
    sourceItems: sourceItems(item.input),
    sourceIds: sourceIds(item.input),
    itemCount: item.input.itemCount,
    anchorLeft: item.input.anchorLeft,
    left: roundPercent(item.left),
    width: item.width,
    lane: item.lane,
    top: item.top,
    compact: true,
    priority: item.input.priority,
    ...connector(item, options),
  }));
  const items = [...placedItems, ...collapsedItems].sort(
    (a, b) => a.lane - b.lane || a.left - b.left || b.priority - a.priority || a.id.localeCompare(b.id),
  );

  return {
    items,
    compactModeUsed,
    collapsedItemCount: collapsedItems.reduce((total, item) => total + item.itemCount, 0),
    laneCount: Math.max(1, ...items.map((item) => item.lane + 1)),
  };
}

function connector<T>(item: PlacedCandidate<T>, options: ResolvedOptions) {
  const center = item.left + item.width / 2;
  const cardHeight = item.compact ? options.compactCardHeightPx : options.regularCardHeightPx;
  const connectorTop = item.top + cardHeight / 2;
  return {
    connectorLeft: roundPercent(Math.min(item.input.anchorLeft, center)),
    connectorWidth: roundPercent(Math.abs(item.input.anchorLeft - center)),
    connectorTop: roundPx(connectorTop),
    anchorTop: roundPx(Math.max(0, connectorTop - 5)),
  };
}

function candidateLefts<T>(
  desiredLeft: number,
  lane: Array<Interval<T>>,
  width: number,
  options: ResolvedOptions,
) {
  const minLeft = options.minLeftPercent;
  const maxLeft = options.maxRightPercent - width;
  const values = [desiredLeft, minLeft, maxLeft];
  for (const existing of lane) {
    values.push(existing.right + options.gapPercent);
    values.push(existing.left - options.gapPercent - width);
  }
  return [...new Set(values.map((value) => roundPercent(clamp(value, minLeft, maxLeft))))].sort(
    (a, b) => Math.abs(a - desiredLeft) - Math.abs(b - desiredLeft) || a - b,
  );
}

function overlapsLane<T>(
  left: number,
  width: number,
  lane: Array<Interval<T>>,
  gapPercent: number,
) {
  const right = left + width;
  return lane.some((existing) => left < existing.right + gapPercent && right > existing.left - gapPercent);
}

function intervalsFrom<T>(placed: Array<PlacedCandidate<T>>, laneCount: number) {
  const lanes: Array<Array<Interval<T>>> = Array.from({ length: Math.max(1, laneCount) }, () => []);
  for (const item of placed) {
    lanes[item.lane].push(item);
  }
  return lanes;
}

function collapsedInput<T>(items: Array<Candidate<T>>): Candidate<T> {
  const sorted = [...items].sort((a, b) => a.anchorLeft - b.anchorLeft || compareInputs(a, b));
  const count = sorted.reduce((total, item) => total + item.itemCount, 0);
  const weightedAnchor =
    sorted.reduce((total, item) => total + item.anchorLeft * item.itemCount, 0) / Math.max(1, count);
  const priority = Math.max(...sorted.map((item) => item.priority)) + count * 0.01;
  return {
    id: `collapsed-${sorted.map((item) => item.id).join('-')}`,
    anchorLeft: roundPercent(weightedAnchor),
    priority,
    item: sorted.map((item) => item.item) as unknown as T,
    itemCount: count,
    sourceIds: sorted.flatMap((item) => sourceIds(item)),
    sourceItems: sorted.flatMap((item) => sourceItems(item)),
  };
}

function sourceItems<T>(input: Candidate<T>) {
  if (input.sourceItems) {
    return input.sourceItems;
  }
  return Array.isArray(input.item) ? (input.item as T[]) : [input.item];
}

function sourceIds<T>(input: Candidate<T>) {
  if (input.sourceIds) {
    return input.sourceIds;
  }
  return [input.id];
}

function compareInputs<T>(a: Candidate<T>, b: Candidate<T>) {
  return b.priority - a.priority || a.anchorLeft - b.anchorLeft || a.id.localeCompare(b.id);
}

function cardTop(lane: number, compact: boolean, options: ResolvedOptions) {
  return compact
    ? options.compactTopPx + lane * options.compactLaneHeightPx
    : options.regularTopPx + lane * options.regularLaneHeightPx;
}

function resolveOptions(options: PresentationCardCollisionOptions): ResolvedOptions {
  const regularCardWidthPercent = Math.max(4, options.regularCardWidthPercent);
  return {
    regularCardWidthPercent,
    compactCardWidthPercent:
      options.compactCardWidthPercent ?? Math.max(9, regularCardWidthPercent * 0.68),
    minLeftPercent: options.minLeftPercent ?? 0,
    maxRightPercent: options.maxRightPercent ?? 100,
    gapPercent: options.gapPercent ?? 1.1,
    maxShiftPercent: options.maxShiftPercent ?? Math.max(8, regularCardWidthPercent * 0.75),
    maxRegularLanes: Math.max(1, Math.min(2, options.maxRegularLanes ?? 1)),
    maxCompactLanes: Math.max(1, Math.min(2, options.maxCompactLanes ?? 2)),
    regularTopPx: options.regularTopPx ?? 2,
    regularLaneHeightPx: options.regularLaneHeightPx ?? 40,
    regularCardHeightPx: options.regularCardHeightPx ?? 42,
    compactTopPx: options.compactTopPx ?? 1,
    compactLaneHeightPx: options.compactLaneHeightPx ?? 22,
    compactCardHeightPx: options.compactCardHeightPx ?? 38,
    connectorTopPx: options.connectorTopPx ?? 31,
    anchorTopPx: options.anchorTopPx ?? 29,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function roundPercent(value: number) {
  return Math.round(value * 1000) / 1000;
}

function roundPx(value: number) {
  return Math.round(value * 10) / 10;
}
