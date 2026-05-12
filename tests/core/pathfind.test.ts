import { describe, it, expect } from 'vitest';
import { findPath, findNearestFree } from '../../src/core/pathfind';
import { TileType } from '../../src/types';
import { createTestState, setTile, fillRect } from '../helpers';

describe('findPath', () => {
  it('returns direct path for adjacent tiles', () => {
    const gs = createTestState();
    const path = findPath(gs.map, gs.buildings, 5, 5, 6, 5);
    expect(path).not.toBeNull();
    expect(path!.length).toBeGreaterThanOrEqual(2);
    expect(path![0]).toEqual({ x: 5, y: 5 });
    expect(path![path!.length - 1]).toEqual({ x: 6, y: 5 });
  });

  it('returns null when start is surrounded by blocked tiles', () => {
    const gs = createTestState();
    fillRect(gs.map, 3, 3, 5, 5, TileType.Rock);
    setTile(gs.map, 4, 4, TileType.Grass);
    const path = findPath(gs.map, gs.buildings, 4, 4, 8, 8);
    expect(path).toBeNull();
  });

  it('returns same point when start equals end', () => {
    const gs = createTestState();
    const path = findPath(gs.map, gs.buildings, 5, 5, 5, 5);
    expect(path).toEqual([{ x: 5, y: 5 }]);
  });

  it('finds path around obstacle', () => {
    const gs = createTestState();
    fillRect(gs.map, 7, 3, 7, 7, TileType.Rock);
    const path = findPath(gs.map, gs.buildings, 5, 5, 9, 5);
    expect(path).not.toBeNull();
    expect(path![0]).toEqual({ x: 5, y: 5 });
    expect(path![path!.length - 1]).toEqual({ x: 9, y: 5 });
    for (const p of path!) {
      expect(gs.map[p.y][p.x]).not.toBe(TileType.Rock);
    }
  });

  it('returns null when no path exists (surrounded)', () => {
    const gs = createTestState();
    fillRect(gs.map, 3, 3, 5, 5, TileType.Rock);
    setTile(gs.map, 4, 4, TileType.Grass);
    const path = findPath(gs.map, gs.buildings, 4, 4, 8, 8);
    expect(path).toBeNull();
  });
});

describe('findNearestFree', () => {
  it('returns the target tile if free', () => {
    const gs = createTestState();
    const result = findNearestFree(gs.map, gs.buildings, 5, 5, 1);
    expect(result).toEqual({ tx: 5, ty: 5, x: 5, y: 5 });
  });

  it('returns adjacent free tile when target is blocked', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Forest);
    const result = findNearestFree(gs.map, gs.buildings, 5, 5, 1);
    expect(result).not.toBeNull();
    expect(result!.x).not.toBe(5);
    expect(gs.map[result!.y][result!.x]).toBe(TileType.Grass);
  });

  it('returns null when all tiles in range are blocked', () => {
    const gs = createTestState();
    fillRect(gs.map, 3, 3, 7, 7, TileType.Water);
    const result = findNearestFree(gs.map, gs.buildings, 5, 5, 1);
    expect(result).toBeNull();
  });

  it('finds free tile at edge of range', () => {
    const gs = createTestState();
    fillRect(gs.map, 4, 4, 6, 6, TileType.Rock);
    const result = findNearestFree(gs.map, gs.buildings, 5, 5, 3);
    expect(result).not.toBeNull();
    expect(gs.map[result!.y][result!.x]).toBe(TileType.Grass);
  });
});
