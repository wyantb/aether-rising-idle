import { describe, expect, it } from 'vitest';
import { getResourcePanelOrder, getResourcePanelNeighbour } from '../useResourceTab.js';
import { RESOURCES } from '../../data/resources.js';
import type { ResourceEnum } from '../../data/resources.js';
import { RESOURCE_PANEL_GROUPS } from '../../data/resourcePanel.js';

const allVisible = (): boolean => true;

describe('resource panel order', () => {
  it('starts with population, then research, food, gold', () => {
    expect.assertions(1);
    expect(getResourcePanelOrder(allVisible, true, false).slice(0, 4)).toEqual(['population', 'research', 'food', 'gold']);
  });

  it('lists each resource once, in group order, skipping targets without a tab', () => {
    expect.assertions(2);

    const order = getResourcePanelOrder(allVisible, true, false);
    const grouped = RESOURCE_PANEL_GROUPS.flat();

    expect(new Set(order).size).toBe(order.length);
    expect(order.filter((key) => key !== 'population')).toEqual(
      grouped.filter((key) => order.includes(key)),
    );
  });

  it('puts the aether above population when its counter shows', () => {
    expect.assertions(3);

    const order = getResourcePanelOrder(allVisible, true, true);

    expect(order.slice(0, 2)).toEqual(['aether', 'population']);
    expect(getResourcePanelNeighbour(order, 'population', -1)).toBe('aether');
    expect(getResourcePanelNeighbour(order, 'aether', 1)).toBe('population');
  });

  it('leaves out hidden rows', () => {
    expect.assertions(2);

    const hidden: ResourceEnum = 'research';
    const order = getResourcePanelOrder((key) => key !== hidden, true, false);

    expect(order).not.toContain(hidden);
    expect(order.slice(1, 3)).toEqual(['food', 'gold']);
  });

  it('covers every catalog resource that has a tab when all are visible', () => {
    expect.assertions(1);

    const order = getResourcePanelOrder(allVisible, true, false);
    const listed = RESOURCE_PANEL_GROUPS.flat();

    expect(Object.keys(RESOURCES).filter((key) => listed.includes(key as ResourceEnum))).toEqual(
      expect.arrayContaining(order.filter((key) => key !== 'population')),
    );
  });
});

describe('resource panel neighbour', () => {
  const order = ['population', 'gold', 'food', 'wood'] as const;

  it('steps up and down', () => {
    expect.assertions(2);
    expect(getResourcePanelNeighbour(order, 'food', -1)).toBe('gold');
    expect(getResourcePanelNeighbour(order, 'food', 1)).toBe('wood');
  });

  it('stops at the ends', () => {
    expect.assertions(2);
    expect(getResourcePanelNeighbour(order, 'population', -1)).toBeNull();
    expect(getResourcePanelNeighbour(order, 'wood', 1)).toBeNull();
  });

  it('goes to the first row from an unlisted target or with no tab', () => {
    expect.assertions(3);
    expect(getResourcePanelNeighbour(order, 'aether', 1)).toBe('population');
    expect(getResourcePanelNeighbour(order, null, -1)).toBe('population');
    expect(getResourcePanelNeighbour([], null, 1)).toBeNull();
  });
});
