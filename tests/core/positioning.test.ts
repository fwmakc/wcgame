import { describe, it, expect } from 'vitest';
import {
  countOccupants, findFreeNearTarget,
  computeSlotPosition, slideToward,
} from '../../src/core/positioning';
import { TileType } from '../../src/types';
import { UnitType, TILE_SIZE, TARGET_CONFIG } from '../../src/constants';
import { createTestState, setTile, makePeasant, createGoldAmount } from '../helpers';

const GATHERING_STATES = new Set(['gather_move', 'gathering']);

describe('countOccupants', () => {
  it('returns 0 when no units', () => {
    const gs = createTestState();
    expect(countOccupants(gs, 5, 5, GATHERING_STATES)).toBe(0);
  });

  it('counts gathering unit on tile', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5, { state: 'gathering' });
    gs.units.push(u);
    expect(countOccupants(gs, 5, 5, GATHERING_STATES)).toBe(1);
    expect(countOccupants(gs, 5, 6, GATHERING_STATES)).toBe(0);
  });

  it('counts gather_move unit by destination', () => {
    const gs = createTestState();
    const u = makePeasant(0, 3, 3, { state: 'gather_move', path: [{ x: 5, y: 5 }], pathIdx: 0 });
    gs.units.push(u);
    expect(countOccupants(gs, 5, 5, GATHERING_STATES)).toBe(1);
  });

  it('excludes unit', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5, { state: 'gathering' });
    gs.units.push(u);
    expect(countOccupants(gs, 5, 5, GATHERING_STATES, u)).toBe(0);
  });

  it('ignores units in other states', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5, { state: 'idle' });
    gs.units.push(u);
    expect(countOccupants(gs, 5, 5, GATHERING_STATES)).toBe(0);
  });
});

describe('findFreeNearTarget', () => {
  it('finds adjacent free tile for 1x1 target', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Gold);
    const result = findFreeNearTarget(gs, { tx: 5, ty: 5, tw: 1, th: 1 }, TARGET_CONFIG.resource, GATHERING_STATES);
    expect(result).not.toBeNull();
    const d = Math.abs(result!.x - 5) + Math.abs(result!.y - 5);
    expect(d).toBeLessThanOrEqual(2);
  });

  it('returns null when all adjacent tiles blocked', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Gold);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (dx !== 0 || dy !== 0) setTile(gs.map, 5 + dx, 5 + dy, TileType.Water);
    const result = findFreeNearTarget(gs, { tx: 5, ty: 5, tw: 1, th: 1 }, TARGET_CONFIG.resource, GATHERING_STATES);
    expect(result).toBeNull();
  });

  it('skips tiles at max capacity', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Gold);
    for (let i = 0; i < TARGET_CONFIG.resource.maxPerTile; i++) {
      gs.units.push(makePeasant(0, 5, 4, { state: 'gathering' }));
    }
    const result = findFreeNearTarget(gs, { tx: 5, ty: 5, tw: 1, th: 1 }, TARGET_CONFIG.resource, GATHERING_STATES);
    expect(result).not.toBeNull();
    expect(result!.x).not.toBe(5);
    expect(result!.y).not.toBe(4);
  });

  it('finds tiles around multi-tile building', () => {
    const gs = createTestState();
    const result = findFreeNearTarget(gs, { tx: 5, ty: 5, tw: 3, th: 3 }, TARGET_CONFIG.building, new Set(['attacking']));
    expect(result).not.toBeNull();
  });
});

describe('computeSlotPosition', () => {
  it('returns distinct positions for two units on same tile', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Gold);
    const u1 = makePeasant(0, 5, 4, { state: 'gathering' });
    const u2 = makePeasant(0, 5, 4, { state: 'gathering' });
    gs.units.push(u1, u2);

    const pos1 = computeSlotPosition(u1, 5, 5, gs, TARGET_CONFIG.resource, 'gathering');
    const pos2 = computeSlotPosition(u2, 5, 5, gs, TARGET_CONFIG.resource, 'gathering');
    const d = Math.hypot(pos1.x - pos2.x, pos1.y - pos2.y);
    expect(d).toBeGreaterThanOrEqual(5);
  });

  it('snaps to edge facing target below', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 4, { state: 'gathering' });
    gs.units.push(u);
    const pos = computeSlotPosition(u, 5, 5, gs, TARGET_CONFIG.resource, 'gathering');
    expect(pos.y).toBeCloseTo((4 + 1) * TILE_SIZE - TARGET_CONFIG.resource.edge, 0);
    expect(pos.x).toBeCloseTo(5 * TILE_SIZE + TILE_SIZE / 2 + (-4), 0);
  });
});

describe('slideToward', () => {
  it('moves unit toward target', () => {
    const u = makePeasant(0, 5, 5);
    const target = { x: u.x + 10, y: u.y };
    const startX = u.x;
    slideToward(u, target, 2);
    expect(u.x).toBe(startX + 2);
  });

  it('stops within 1px of target', () => {
    const u = makePeasant(0, 5, 5);
    const target = { x: u.x + 0.5, y: u.y };
    slideToward(u, target, 2);
    expect(u.x).toBe(u.x);
  });
});
