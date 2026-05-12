import type { MapData } from '../types';
import { MAP_W, MAP_H } from '../constants';
import { TileType } from '../types';
import { inBounds } from './utils';
import type { MapFile } from '../types';

export function generateMap(): MapData {
  const map: MapData = [];
  for (let y = 0; y < MAP_H; y++) { map[y] = []; for (let x = 0; x < MAP_W; x++) map[y][x] = TileType.Grass; }
  let ry = 24;
  for (let x = 0; x < MAP_W; x++) {
    ry += Math.random() < .5 ? 1 : Math.random() < .5 ? -1 : 0;
    ry = Math.max(8, Math.min(MAP_H - 9, ry));
    for (let dy = -1; dy <= 1; dy++) if (inBounds(x, ry + dy)) map[ry + dy][x] = TileType.Water;
  }
  for (let i = 0; i < 20; i++) {
    const fx = Math.floor(Math.random() * MAP_W), fy = Math.floor(Math.random() * MAP_H);
    const sz = 2 + Math.floor(Math.random() * 4);
    for (let dy = -sz; dy <= sz; dy++) for (let dx = -sz; dx <= sz; dx++) {
      if (Math.random() < .55 && inBounds(fx + dx, fy + dy) && map[fy + dy][fx + dx] === TileType.Grass)
        map[fy + dy][fx + dx] = TileType.Forest;
    }
  }
  const clearArea = (x1: number, y1: number, x2: number, y2: number) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) if (inBounds(x, y)) map[y][x] = TileType.Grass;
  };
  clearArea(4, 38, 14, 46); clearArea(34, 3, 44, 12);
  const placeGold = (cx: number, cy: number) => {
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as [number, number][])
      if (inBounds(cx + dx, cy + dy)) map[cy + dy][cx + dx] = TileType.Gold;
  };
  placeGold(7, 42); placeGold(41, 8); placeGold(24, 24);
  return map;
}

export function generateWoodAmount(map: MapData): number[][] {
  const wa: number[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    wa[y] = [];
    for (let x = 0; x < MAP_W; x++) {
      wa[y][x] = map[y][x] === TileType.Forest ? 3 + Math.floor(Math.random() * 8) : 0;
    }
  }
  return wa;
}

export function generateGoldAmount(map: MapData): number[][] {
  const ga: number[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    ga[y] = [];
    for (let x = 0; x < MAP_W; x++) {
      ga[y][x] = map[y][x] === TileType.Gold ? (20 + Math.floor(Math.random() * 31)) * 100 : 0;
    }
  }
  return ga;
}

export function exportMapFile(
  map: MapData,
  name: string,
  players: { color: string; race: string; townHall: [number, number]; peasants: number }[],
): MapFile {
  return {
    name,
    width: MAP_W,
    height: MAP_H,
    tiles: map.map((row) => row.map((t) => t as number)),
    players,
  };
}
