import type { MapData, Point, TileCoord } from '../types';
import { MAP_W, MAP_H, TILE_SIZE } from '../constants';
import { TileType } from '../types';
import type { Building } from '../types';
import { BDEF } from '../constants';

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < MAP_W && y >= 0 && y < MAP_H;
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function tileAt(px: number, py: number): TileCoord {
  const tx = Math.floor(px / TILE_SIZE);
  const ty = Math.floor(py / TILE_SIZE);
  return { tx, ty, x: tx, y: ty };
}

export function tileBlocked(map: MapData, tx: number, ty: number, buildings: Building[]): boolean {
  if (!inBounds(tx, ty)) return true;
  const t = map[ty][tx];
  if (t === TileType.Water || t === TileType.Rock) return true;
  if (t === TileType.Forest || t === TileType.Gold) return true;
  for (const b of buildings) {
    if (b.hp <= 0) continue;
    const d = BDEF[b.type];
    if (tx >= b.tx && tx < b.tx + d.width && ty >= b.ty && ty < b.ty + d.height) return true;
  }
  return false;
}
