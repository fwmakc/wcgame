import type { Point, Resources, Unit, Building, TileCoord } from '../types';
import type { GameState } from '../state/game-state';
import { TILE_SIZE, UDEF, BDEF } from '../constants';
import { tileBlocked, inBounds, dist, tileAt } from '../map/utils';
import { logEvent } from './log';

export function nearestFreeAround(
  gs: GameState,
  tx: number,
  ty: number,
  w: number,
  h: number,
  fromX: number,
  fromY: number,
): TileCoord | null {
  const ft = tileAt(fromX, fromY);
  const unitTiles = new Set<string>();
  for (const ou of gs.units) {
    if (ou.hp <= 0) continue;
    const t = tileAt(ou.x, ou.y);
    unitTiles.add(t.tx + ',' + t.ty);
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r <= 4; r++) {
      let best: TileCoord | null = null;
      let bestD = Infinity;
      const checked = new Set<string>();
      for (let dy = -1 - r; dy <= h + r; dy++) {
        for (let dx = -1 - r; dx <= w + r; dx++) {
          if (r === 0) {
            if (dy >= 0 && dy < h && dx >= 0 && dx < w) continue;
          } else {
            if (dy >= -1 - (r - 1) && dy <= h + (r - 1) && dx >= -1 - (r - 1) && dx <= w + (r - 1)) continue;
          }
          const nx = tx + dx;
          const ny = ty + dy;
          const k = nx + ',' + ny;
          if (checked.has(k)) continue;
          checked.add(k);
          if (!inBounds(nx, ny) || tileBlocked(gs.map, nx, ny, gs.buildings)) continue;
          if (pass === 0 && unitTiles.has(k)) continue;
          const d = Math.abs(nx - ft.tx) + Math.abs(ny - ft.ty);
          if (d < bestD) { bestD = d; best = { tx: nx, ty: ny, x: nx, y: ny }; }
        }
      }
      if (best) return best;
    }
  }
  return null;
}

export function spawnUnit(
  gs: GameState,
  type: number,
  color: string,
  btx: number,
  bty: number,
  bw?: number,
  bh?: number,
): Unit | null {
  const w = bw || 1;
  const h = bh || 1;
  const sp = nearestFreeAround(gs, btx, bty, w, h, btx * TILE_SIZE, bty * TILE_SIZE);
  if (!sp) return null;
  const d = UDEF[type];
  const u: Unit = {
    type,
    color,
    x: sp.x * TILE_SIZE + TILE_SIZE / 2,
    y: sp.y * TILE_SIZE + TILE_SIZE / 2,
    hp: d.hp,
    maxHp: d.hp,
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
  };
  gs.units.push(u);
  logEvent(gs, u, 'spawned at=(' + sp.x + ',' + sp.y + ') color=' + color);
  return u;
}

export function isBuilt(b: Building): boolean {
  return b.buildProgress >= BDEF[b.type].buildTime;
}

function tileHasUnit(gs: GameState, tx: number, ty: number): boolean {
  for (const u of gs.units) {
    if (u.hp <= 0) continue;
    const ut = tileAt(u.x, u.y);
    if (ut.tx === tx && ut.ty === ty) return true;
  }
  return false;
}

export function placeBuilding(
  gs: GameState,
  type: number,
  color: string,
  tx: number,
  ty: number,
  complete?: boolean,
): Building | null {
  const d = BDEF[type];
  for (let dy = 0; dy < d.height; dy++) {
    for (let dx = 0; dx < d.width; dx++) {
      if (!inBounds(tx + dx, ty + dy) || tileBlocked(gs.map, tx + dx, ty + dy, gs.buildings)) {
        return null;
      }
      if (tileHasUnit(gs, tx + dx, ty + dy)) return null;
    }
  }
  const b: Building = {
    type,
    color,
    tx,
    ty,
    hp: 1,
    maxHp: d.hp,
    queue: [],
    trainTime: 0,
    buildProgress: complete ? d.buildTime : 0,
  };
  if (complete) b.hp = d.hp;
  gs.buildings.push(b);
  return b;
}

export function nearestBuilding(
  gs: GameState,
  px: number,
  py: number,
  color?: string,
  type?: number,
): Building | null {
  let best: Building | null = null;
  let bd = Infinity;
  for (const b of gs.buildings) {
    if (b.hp <= 0) continue;
    if (color !== undefined && b.color !== color) continue;
    if (type !== undefined && b.type !== type) continue;
    const d = BDEF[b.type];
    const bx = b.tx * TILE_SIZE + (d.width * TILE_SIZE) / 2;
    const by = b.ty * TILE_SIZE + (d.height * TILE_SIZE) / 2;
    const dd = Math.hypot(px - bx, py - by);
    if (dd < bd) {
      bd = dd;
      best = b;
    }
  }
  return best;
}

export function nearestEnemy(
  gs: GameState,
  px: number,
  py: number,
  color: string,
  rng: number,
): Unit | Building | null {
  let best: Unit | Building | null = null;
  let bd = Infinity;
  for (const u of gs.units) {
    if (u.color === color || u.hp <= 0) continue;
    const d2 = dist({ x: px, y: py }, { x: u.x, y: u.y });
    if (d2 < bd) {
      bd = d2;
      best = u;
    }
  }
  if (best && bd <= rng * TILE_SIZE) return best;
  for (const b of gs.buildings) {
    if (b.color === color || b.hp <= 0) continue;
    const def = BDEF[b.type];
    const bx = b.tx * TILE_SIZE + (def.width * TILE_SIZE) / 2;
    const by = b.ty * TILE_SIZE + (def.height * TILE_SIZE) / 2;
    const dd = Math.hypot(px - bx, py - by);
    if (dd < bd) {
      bd = dd;
      best = b;
    }
  }
  if (best && bd <= rng * TILE_SIZE) return best;
  return null;
}

export function getTargetPos(tgt: Unit | Building): Point {
  if ('x' in tgt) return { x: tgt.x, y: tgt.y };
  const d = BDEF[tgt.type];
  return {
    x: tgt.tx * TILE_SIZE + (d.width * TILE_SIZE) / 2,
    y: tgt.ty * TILE_SIZE + (d.height * TILE_SIZE) / 2,
  };
}

export function getResources(gs: GameState, color: string): Resources {
  return gs.players[color];
}

export function getFoodUsed(gs: GameState, color: string): number {
  let c = 0;
  for (const u of gs.units) {
    if (u.color === color && u.hp > 0) c++;
  }
  for (const b of gs.buildings) {
    if (b.color !== color || b.hp <= 0) continue;
    for (const ut of b.queue) {
      c += UDEF[ut].food;
    }
  }
  return c;
}

export function getFoodCap(gs: GameState, color: string): number {
  let c = 0;
  for (const b of gs.buildings) {
    if (b.color === color && b.hp > 0 && isBuilt(b)) c += BDEF[b.type].food || 0;
  }
  return c;
}
