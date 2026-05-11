import { describe, expect, it } from 'vitest';
import { layoutPresentationCards, type PresentationCardLayoutItem } from './presentation-card-layout';

type TestCard = {
  label: string;
};

describe('layoutPresentationCards', () => {
  it('keeps dense same-quarter cards inside bounds with deterministic compact grouping', () => {
    const cards = [
      card('a', 48, 96),
      card('b', 48.6, 92),
      card('c', 49.1, 91),
      card('d', 49.4, 80),
      card('e', 49.8, 75),
      card('f', 50.2, 70),
    ];

    const layout = layoutPresentationCards(cards, {
      regularCardWidthPercent: 20,
      compactCardWidthPercent: 12,
      maxCompactLanes: 2,
      gapPercent: 1,
    });
    const repeated = layoutPresentationCards(cards, {
      regularCardWidthPercent: 20,
      compactCardWidthPercent: 12,
      maxCompactLanes: 2,
      gapPercent: 1,
    });

    expect(layout).toEqual(repeated);
    expect(layout.compactModeUsed).toBe(true);
    expect(layout.items.some((item) => item.kind === 'collapsed')).toBe(true);
    expect(representedSourceIds(layout.items).sort()).toEqual(cards.map((item) => item.id).sort());
    expect(layout.items.length).toBeLessThan(cards.length);
    expect(layout.laneCount).toBeLessThanOrEqual(2);
    assertInsideBounds(layout.items);
    assertNoLaneCollisions(layout.items, 1);
  });

  it('uses two dedicated callout lanes for colliding priority cards', () => {
    const cards = [card('recent-delivered', 50, 300), card('near-term-upcoming', 50.4, 260)];

    const layout = layoutPresentationCards(cards, {
      regularCardWidthPercent: 22,
      compactCardWidthPercent: 14,
      maxRegularLanes: 2,
      maxCompactLanes: 2,
      gapPercent: 1,
      maxShiftPercent: 8,
      regularTopPx: 2,
      regularLaneHeightPx: 40,
      regularCardHeightPx: 42,
    });

    expect(layout.compactModeUsed).toBe(false);
    expect(layout.laneCount).toBe(2);
    expect(layout.items).toHaveLength(2);
    expect(layout.items.map((item) => item.lane)).toEqual([0, 1]);
    expect(layout.items[1].top).toBeGreaterThan(layout.items[0].top);
    expect(layout.items[1].connectorTop).toBeGreaterThan(layout.items[0].connectorTop);
    assertInsideBounds(layout.items);
    assertNoLaneCollisions(layout.items, 1);
  });

  it('groups lower-priority collisions after the two callout lanes are full', () => {
    const cards = [
      card('recent-delivered', 30, 300),
      card('near-term-upcoming', 70, 260),
      card('lower-priority-a', 50, 60),
      card('lower-priority-b', 50.2, 55),
      card('lower-priority-c', 50.4, 50),
    ];

    const layout = layoutPresentationCards(cards, {
      regularCardWidthPercent: 24,
      compactCardWidthPercent: 14,
      maxRegularLanes: 2,
      maxCompactLanes: 2,
      gapPercent: 1,
      maxShiftPercent: 18,
    });
    const collapsed = layout.items.find((item) => item.kind === 'collapsed');

    expect(layout.compactModeUsed).toBe(true);
    expect(collapsed?.sourceIds).toEqual(
      expect.arrayContaining(['lower-priority-b', 'lower-priority-c']),
    );
    expect(collapsed?.sourceIds).not.toContain('recent-delivered');
    expect(collapsed?.sourceIds).not.toContain('near-term-upcoming');
    expect(representedSourceIds(layout.items).sort()).toEqual(cards.map((item) => item.id).sort());
    assertInsideBounds(layout.items);
    assertNoLaneCollisions(layout.items, 1);
  });

  it('clamps edge cards so boxes never leave the timeline canvas', () => {
    const layout = layoutPresentationCards(
      [card('left-edge', 1, 90), card('right-edge', 99, 88)],
      {
        regularCardWidthPercent: 18,
        compactCardWidthPercent: 12,
        maxCompactLanes: 2,
      },
    );

    expect(layout.compactModeUsed).toBe(false);
    expect(layout.items).toHaveLength(2);
    assertInsideBounds(layout.items);
    expect(layout.items.find((item) => item.id === 'left-edge')?.left).toBe(0);
    expect(layout.items.find((item) => item.id === 'right-edge')?.left).toBe(82);
  });

  it('uses aggressive all-programs style grouping when only one compact lane is available', () => {
    const cards = [
      card('a', 40, 90),
      card('b', 42, 89),
      card('c', 44, 88),
      card('d', 46, 87),
    ];

    const layout = layoutPresentationCards(cards, {
      regularCardWidthPercent: 22,
      compactCardWidthPercent: 12,
      maxCompactLanes: 1,
      gapPercent: 1,
    });

    expect(layout.laneCount).toBe(1);
    expect(layout.items.some((item) => item.kind === 'collapsed')).toBe(true);
    expect(representedSourceIds(layout.items).sort()).toEqual(cards.map((item) => item.id).sort());
    assertInsideBounds(layout.items);
    assertNoLaneCollisions(layout.items, 1);
  });

  it('preserves highest-priority value moments while grouping lower-priority overflow', () => {
    const cards = [
      card('recent-delivered', 30, 300),
      card('near-term-upcoming', 70, 260),
      card('future-low-a', 50, 40),
      card('future-low-b', 50.3, 35),
      card('future-low-c', 50.6, 30),
      card('future-low-d', 50.9, 25),
    ];

    const layout = layoutPresentationCards(cards, {
      regularCardWidthPercent: 24,
      compactCardWidthPercent: 18,
      maxCompactLanes: 2,
      gapPercent: 1,
      maxShiftPercent: 8,
    });
    const placedIds = layout.items
      .filter((item) => item.kind === 'placed')
      .flatMap((item) => item.sourceIds);
    const collapsed = layout.items.find((item) => item.kind === 'collapsed');

    expect(placedIds).toEqual(expect.arrayContaining(['recent-delivered', 'near-term-upcoming']));
    expect(collapsed?.sourceIds).toEqual(
      expect.arrayContaining(['future-low-c', 'future-low-d']),
    );
    expect(collapsed?.sourceIds).not.toContain('recent-delivered');
    expect(collapsed?.sourceIds).not.toContain('near-term-upcoming');
    assertInsideBounds(layout.items);
    assertNoLaneCollisions(layout.items, 1);
  });

  it('collapses overloaded one-lane rows without losing source-card accounting', () => {
    const cards = [
      card('sponsor-attention', 52, 320),
      card('recent-delivered', 48, 280),
      ...Array.from({ length: 8 }, (_item, index) =>
        card(`lower-priority-${index + 1}`, 49 + index * 0.25, 80 - index),
      ),
    ];

    const layout = layoutPresentationCards(cards, {
      regularCardWidthPercent: 24,
      compactCardWidthPercent: 12,
      maxCompactLanes: 1,
      gapPercent: 1,
      maxShiftPercent: 8,
    });
    const collapsed = layout.items.filter((item) => item.kind === 'collapsed');

    expect(layout.compactModeUsed).toBe(true);
    expect(layout.laneCount).toBe(1);
    expect(collapsed).toHaveLength(1);
    expect(layout.collapsedItemCount).toBe(collapsed[0].sourceIds.length);
    expect(collapsed[0].sourceIds).toEqual(
      expect.arrayContaining(['sponsor-attention', 'recent-delivered']),
    );
    expect(representedSourceIds(layout.items).sort()).toEqual(cards.map((item) => item.id).sort());
    assertInsideBounds(layout.items);
    assertNoLaneCollisions(layout.items, 1);
  });
});

function card(id: string, anchorLeft: number, priority: number) {
  return {
    id,
    anchorLeft,
    priority,
    item: { label: id },
  };
}

function representedSourceIds(items: Array<PresentationCardLayoutItem<TestCard>>) {
  return items.flatMap((item) => item.sourceIds);
}

function assertInsideBounds(items: Array<PresentationCardLayoutItem<TestCard>>) {
  for (const item of items) {
    expect(item.left).toBeGreaterThanOrEqual(0);
    expect(item.left + item.width).toBeLessThanOrEqual(100);
    expect(item.anchorLeft).toBeGreaterThanOrEqual(0);
    expect(item.anchorLeft).toBeLessThanOrEqual(100);
  }
}

function assertNoLaneCollisions(
  items: Array<PresentationCardLayoutItem<TestCard>>,
  gapPercent: number,
) {
  const byLane = new Map<number, Array<PresentationCardLayoutItem<TestCard>>>();
  for (const item of items) {
    byLane.set(item.lane, [...(byLane.get(item.lane) ?? []), item]);
  }
  for (const laneItems of byLane.values()) {
    const sorted = [...laneItems].sort((a, b) => a.left - b.left);
    for (let index = 1; index < sorted.length; index += 1) {
      const previous = sorted[index - 1];
      const current = sorted[index];
      expect(current.left).toBeGreaterThanOrEqual(previous.left + previous.width + gapPercent);
    }
  }
}
