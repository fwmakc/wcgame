import { describe, it, expect } from 'vitest';
import {
  spawnUnit, placeBuilding, nearestFreeAround,
  getFoodUsed, getFoodCap, nearestBuilding, nearestEnemy,
} from '../../src/core/entities';
import { TileType } from '../../src/types';
import { BuildingType, UnitType, TILE_SIZE } from '../../src/constants';
import { createTestState, setTile, makeTownHall, makePeasant, makeFootman } from '../helpers';

describe('placeBuilding', () => {
  it('places building on free tiles', () => {
    const gs = createTestState();
    const b = placeBuilding(gs, BuildingType.TownHall, 0, 5, 5);
    expect(b).not.toBeNull();
    expect(b!.tx).toBe(5);
    expect(b!.ty).toBe(5);
    expect(b!.owner).toBe(0);
    expect(gs.buildings.length).toBe(1);
  });

  it('returns null when tile is blocked', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Water);
    const b = placeBuilding(gs, BuildingType.TownHall, 0, 5, 5);
    expect(b).toBeNull();
    expect(gs.buildings.length).toBe(0);
  });

  it('returns null when tile overlaps existing building', () => {
    const gs = createTestState();
    placeBuilding(gs, BuildingType.TownHall, 0, 5, 5);
    const b = placeBuilding(gs, BuildingType.Barracks, 0, 6, 6);
    expect(b).toBeNull();
  });
});

describe('spawnUnit', () => {
  it('spawns unit near given position', () => {
    const gs = createTestState();
    const u = spawnUnit(gs, UnitType.Peasant, 0, 5, 5);
    expect(u).not.toBeNull();
    expect(u!.owner).toBe(0);
    expect(gs.units.length).toBe(1);
  });

  it('spawns multiple units on different tiles', () => {
    const gs = createTestState();
    const u1 = spawnUnit(gs, UnitType.Peasant, 0, 5, 5, 1, 1);
    const u2 = spawnUnit(gs, UnitType.Peasant, 0, 5, 5, 1, 1);
    const u3 = spawnUnit(gs, UnitType.Peasant, 0, 5, 5, 1, 1);
    expect(u1).not.toBeNull();
    expect(u2).not.toBeNull();
    expect(u3).not.toBeNull();
    const tiles = [u1, u2, u3].map((u) => {
      const tx = Math.floor(u!.x / TILE_SIZE);
      const ty = Math.floor(u!.y / TILE_SIZE);
      return tx + ',' + ty;
    });
    const unique = new Set(tiles);
    expect(unique.size).toBe(3);
  });

  it('spawns around building perimeter', () => {
    const gs = createTestState();
    placeBuilding(gs, BuildingType.TownHall, 0, 5, 5);
    const u = spawnUnit(gs, UnitType.Peasant, 0, 5, 5, 3, 3);
    expect(u).not.toBeNull();
    const tx = Math.floor(u!.x / TILE_SIZE);
    const ty = Math.floor(u!.y / TILE_SIZE);
    expect(tx < 5 || tx >= 8 || ty < 5 || ty >= 8).toBe(true);
  });
});

describe('nearestFreeAround', () => {
  it('finds free tile around building perimeter', () => {
    const gs = createTestState();
    const result = nearestFreeAround(gs, 5, 5, 3, 3, 5 * TILE_SIZE, 5 * TILE_SIZE);
    expect(result).not.toBeNull();
    const t = result!;
    const inside = t.x >= 5 && t.x < 8 && t.y >= 5 && t.y < 8;
    expect(inside).toBe(false);
  });

  it('returns null when perimeter and surroundings are fully blocked', () => {
    const gs = createTestState();
    for (let dy = -5; dy <= 7; dy++)
      for (let dx = -5; dx <= 7; dx++)
        if (dy >= 0 && dx >= 0 && dy < 3 && dx < 3) continue;
        else setTile(gs.map, 5 + dx, 5 + dy, TileType.Water);
    const result = nearestFreeAround(gs, 5, 5, 3, 3, 5 * TILE_SIZE, 5 * TILE_SIZE);
    expect(result).toBeNull();
  });

  it('picks closest tile to reference point', () => {
    const gs = createTestState();
    const refX = 4 * TILE_SIZE;
    const refY = 5 * TILE_SIZE;
    const result = nearestFreeAround(gs, 5, 5, 3, 3, refX, refY);
    expect(result).not.toBeNull();
    expect(result!.x).toBe(4);
    expect(result!.y).toBe(5);
  });
});

describe('getFoodUsed / getFoodCap', () => {
  it('counts alive units as food used', () => {
    const gs = createTestState();
    gs.units.push(makePeasant(0, 1, 1));
    gs.units.push(makePeasant(0, 2, 2));
    expect(getFoodUsed(gs, 0)).toBe(2);
  });

  it('ignores dead units', () => {
    const gs = createTestState();
    const u = makePeasant(0, 1, 1);
    u.hp = 0;
    gs.units.push(u);
    gs.units.push(makePeasant(0, 2, 2));
    expect(getFoodUsed(gs, 0)).toBe(1);
  });

  it('counts food from buildings', () => {
    const gs = createTestState();
    placeBuilding(gs, BuildingType.TownHall, 0, 1, 1, true);
    placeBuilding(gs, BuildingType.Farm, 0, 5, 5, true);
    expect(getFoodCap(gs, 0)).toBe(5 + 4);
  });
});

describe('nearestBuilding', () => {
  it('finds closest building of correct type', () => {
    const gs = createTestState();
    gs.buildings.push(makeTownHall(0, 2, 2));
    gs.buildings.push(makeTownHall(0, 10, 10));
    const b = nearestBuilding(gs, 3 * TILE_SIZE, 3 * TILE_SIZE, 0, BuildingType.TownHall);
    expect(b).not.toBeNull();
    expect(b!.tx).toBe(2);
  });

  it('returns null for wrong owner', () => {
    const gs = createTestState();
    gs.buildings.push(makeTownHall(1, 2, 2));
    const b = nearestBuilding(gs, 3 * TILE_SIZE, 3 * TILE_SIZE, 0, BuildingType.TownHall);
    expect(b).toBeNull();
  });
});

describe('nearestEnemy', () => {
  it('finds enemy unit in range', () => {
    const gs = createTestState();
    const enemy = makeFootman(1, 5, 5);
    gs.units.push(enemy);
    const result = nearestEnemy(gs, 5 * TILE_SIZE, 5 * TILE_SIZE, 0, 3);
    expect(result).toBe(enemy);
  });

  it('ignores same owner units', () => {
    const gs = createTestState();
    gs.units.push(makeFootman(0, 5, 5));
    const result = nearestEnemy(gs, 5 * TILE_SIZE, 5 * TILE_SIZE, 0, 3);
    expect(result).toBeNull();
  });

  it('finds enemy building if no enemy unit', () => {
    const gs = createTestState();
    const th = makeTownHall(1, 5, 5);
    gs.buildings.push(th);
    const result = nearestEnemy(gs, 5 * TILE_SIZE, 5 * TILE_SIZE, 0, 20);
    expect(result).toBe(th);
  });
});
