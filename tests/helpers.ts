import type { Unit, Building } from '../src/types';
import type { GameState } from '../src/state/game-state';
import { TileType } from '../src/types';
import { UnitType, BuildingType, TILE_SIZE, BDEF } from '../src/constants';

export const TEST_MAP_W = 48;
export const TEST_MAP_H = 48;

export function createMap(
  w: number,
  h: number,
  fill: TileType = TileType.Grass,
): number[][] {
  const map: number[][] = [];
  for (let y = 0; y < h; y++) {
    map[y] = [];
    for (let x = 0; x < w; x++) map[y][x] = fill;
  }
  return map;
}

export function createWoodAmount(map: number[][], amt: number = 5): number[][] {
  const wa: number[][] = [];
  for (let y = 0; y < map.length; y++) {
    wa[y] = [];
    for (let x = 0; x < map[0].length; x++) {
      wa[y][x] = map[y][x] === TileType.Forest ? amt : 0;
    }
  }
  return wa;
}

export function createGoldAmount(map: number[][], amt: number = 5000): number[][] {
  const ga: number[][] = [];
  for (let y = 0; y < map.length; y++) {
    ga[y] = [];
    for (let x = 0; x < map[0].length; x++) {
      ga[y][x] = map[y][x] === TileType.Gold ? amt : 0;
    }
  }
  return ga;
}

export function createTestState(overrides?: Partial<GameState>): GameState {
  const map = createMap(TEST_MAP_W, TEST_MAP_H);
  return {
    map,
    woodAmount: createWoodAmount(map),
    goldAmount: createGoldAmount(map),
    units: [],
    buildings: [],
    cam: { x: 0, y: 0 },
    player: { gold: 5000, wood: 5000 },
    aiPlayer: { gold: 5000, wood: 5000 },
    selected: [],
    selectedTile: null,
    selectionBox: null,
    buildMode: null,
    mouseWorld: { x: 0, y: 0 },
    keys: {},
    frame: 0,
    message: '',
    messageTimer: 0,
    gameOver: false,
    zoom: 1,
    ...overrides,
  };
}

export function makeUnit(
  overrides: Partial<Unit> & { type: number; owner: number },
): Unit {
  return {
    x: 0,
    y: 0,
    hp: 30,
    maxHp: 30,
    state: 'idle',
    path: [],
    pathIdx: 0,
    target: null,
    atkCd: 0,
    gatherT: 0,
    carrying: null,
    carryAmt: 0,
    gatherTarget: null,
    gatherType: null,
    ...overrides,
  };
}

export function makePeasant(
  owner: number,
  tileX: number,
  tileY: number,
  overrides?: Partial<Unit>,
): Unit {
  return makeUnit({
    type: UnitType.Peasant,
    owner,
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: tileY * TILE_SIZE + TILE_SIZE / 2,
    ...overrides,
  });
}

export function makeFootman(
  owner: number,
  tileX: number,
  tileY: number,
  overrides?: Partial<Unit>,
): Unit {
  return makeUnit({
    type: UnitType.Footman,
    owner,
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: tileY * TILE_SIZE + TILE_SIZE / 2,
    hp: 60,
    maxHp: 60,
    ...overrides,
  });
}

export function makeBuilding(
  type: number,
  owner: number,
  tx: number,
  ty: number,
  overrides?: Partial<Building>,
): Building {
  return {
    type,
    owner,
    tx,
    ty,
    hp: BDEF[type].hp,
    maxHp: BDEF[type].hp,
    queue: [],
    trainTime: 0,
    buildProgress: BDEF[type].buildTime,
    ...overrides,
  };
}

export function makeTownHall(owner: number, tx: number, ty: number): Building {
  return makeBuilding(BuildingType.TownHall, owner, tx, ty);
}

export function setTile(map: number[][], x: number, y: number, tile: TileType): void {
  map[y][x] = tile;
}

export function fillRect(
  map: number[][],
  x1: number, y1: number, x2: number, y2: number, tile: TileType,
): void {
  for (let y = y1; y <= y2; y++)
    for (let x = x1; x <= x2; x++)
      map[y][x] = tile;
}

export function tileCenter(tx: number, ty: number): { x: number; y: number } {
  return { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 };
}
