import type { Point, TileCoord, MapData, PathNode } from '../types';
import type { Building } from '../types';
import { MAP_W, MAP_H } from '../constants';
import { tileBlocked, inBounds } from '../map/utils';

function octile(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

export function findPath(
  map: MapData,
  buildings: Building[],
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  maxIter?: number,
): Point[] | null {
  sx = Math.max(0, Math.min(MAP_W - 1, sx));
  sy = Math.max(0, Math.min(MAP_H - 1, sy));
  ex = Math.max(0, Math.min(MAP_W - 1, ex));
  ey = Math.max(0, Math.min(MAP_H - 1, ey));
  if (sx === ex && sy === ey) return [{ x: ex, y: ey }];

  const open: PathNode[] = [
    { x: sx, y: sy, g: 0, h: octile(sx, sy, ex, ey), f: 0, p: null },
  ];
  open[0].f = open[0].h;
  const closed = new Set<string>();
  const k = (x: number, y: number): string => x + ',' + y;
  let it = 0;
  const limit = maxIter || 3000;

  while (open.length > 0 && it++ < limit) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bi].f) bi = i;
    }
    const c = open.splice(bi, 1)[0];
    if (c.x === ex && c.y === ey) {
      const path: Point[] = [];
      let n: PathNode | null = c;
      while (n) {
        path.unshift({ x: n.x, y: n.y });
        n = n.p;
      }
      return path;
    }
    closed.add(k(c.x, c.y));
    const dirs: [number, number, number][] = [
      [0, -1, 1],
      [0, 1, 1],
      [-1, 0, 1],
      [1, 0, 1],
      [-1, -1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
      [1, -1, Math.SQRT2],
      [1, 1, Math.SQRT2],
    ];
    for (const [dx, dy, cost] of dirs) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      if (!inBounds(nx, ny) || closed.has(k(nx, ny))) continue;
      if (tileBlocked(map, nx, ny, buildings) && !(nx === ex && ny === ey)) continue;
      const g = c.g + cost;
      const existing = open.find((n) => n.x === nx && n.y === ny);
      if (existing) {
        if (g < existing.g) {
          existing.g = g;
          existing.f = g + existing.h;
          existing.p = c;
        }
      } else {
        const h = octile(nx, ny, ex, ey);
        open.push({ x: nx, y: ny, g, h, f: g + h, p: c });
      }
    }
  }
  return null;
}

export function findNearestFree(
  map: MapData,
  buildings: Building[],
  tx: number,
  ty: number,
  rng: number,
): TileCoord | null {
  for (let r = 0; r <= rng; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r && r > 0) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (inBounds(nx, ny) && !tileBlocked(map, nx, ny, buildings)) {
          return { tx: nx, ty: ny, x: nx, y: ny };
        }
      }
    }
  }
  return null;
}
