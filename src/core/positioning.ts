import type { Unit, TargetRect } from '../types';
import type { GameState } from '../state/game-state';
import type { TargetConfig } from '../constants';
import { TILE_SIZE } from '../constants';
import { tileAt, inBounds, tileBlocked } from '../map/utils';

export function countOccupants(
  gs: GameState,
  tx: number,
  ty: number,
  states: ReadonlySet<string>,
  exclude?: Unit,
): number {
  let count = 0;
  for (const u of gs.units) {
    if (exclude && u === exclude) continue;
    if (u.hp <= 0) continue;
    if (!states.has(u.state)) continue;
    if (u.path.length > 0) {
      const last = u.path[u.path.length - 1];
      if (last.x === tx && last.y === ty) count++;
    } else {
      const tt = tileAt(u.x, u.y);
      if (tt.tx === tx && tt.ty === ty) count++;
    }
  }
  return count;
}

export function findFreeNearCandidates(
  gs: GameState,
  rect: TargetRect,
  config: TargetConfig,
  states: ReadonlySet<string>,
): { x: number; y: number }[] {
  const taken = new Map<string, number>();
  for (const ou of gs.units) {
    if (ou.hp <= 0) continue;
    if (!states.has(ou.state)) continue;
    if (ou.path.length > 0) {
      const last = ou.path[ou.path.length - 1];
      const k = last.x + ',' + last.y;
      taken.set(k, (taken.get(k) || 0) + 1);
    } else {
      const tt = tileAt(ou.x, ou.y);
      const k = tt.tx + ',' + tt.ty;
      taken.set(k, (taken.get(k) || 0) + 1);
    }
  }

  const candidates: { x: number; y: number; d: number }[] = [];
  for (let dy = -1; dy <= rect.th; dy++) {
    for (let dx = -1; dx <= rect.tw; dx++) {
      if (dx >= 0 && dx < rect.tw && dy >= 0 && dy < rect.th) continue;
      const nx = rect.tx + dx;
      const ny = rect.ty + dy;
      if (!inBounds(nx, ny) || tileBlocked(gs.map, nx, ny, gs.buildings)) continue;
      const count = taken.get(nx + ',' + ny) || 0;
      if (count >= config.maxPerTile) continue;
      candidates.push({ x: nx, y: ny, d: Math.abs(dx) + Math.abs(dy) });
    }
  }
  candidates.sort((a, b) => a.d - b.d);
  return candidates;
}

export function findFreeNearTarget(
  gs: GameState,
  rect: TargetRect,
  config: TargetConfig,
  states: ReadonlySet<string>,
): { x: number; y: number } | null {
  const cands = findFreeNearCandidates(gs, rect, config, states);
  return cands.length > 0 ? cands[0] : null;
}

export function computeSlotPosition(
  u: Unit,
  targetTx: number,
  targetTy: number,
  gs: GameState,
  config: TargetConfig,
  activeState: string,
): { x: number; y: number } {
  const ut = tileAt(u.x, u.y);
  const sdx = Math.sign(targetTx - ut.tx);
  const sdy = Math.sign(targetTy - ut.ty);

  let slotIdx = 0;
  for (const ou of gs.units) {
    if (ou === u) break;
    if (ou.hp <= 0) continue;
    if (ou.state !== activeState) continue;
    const ot = tileAt(ou.x, ou.y);
    if (ot.tx === ut.tx && ot.ty === ut.ty) slotIdx++;
  }
  const slot = (slotIdx - (config.maxPerTile - 1) / 2) * 8;

  let tx: number, ty: number;
  if (sdx === 0) tx = ut.tx * TILE_SIZE + TILE_SIZE / 2 + slot;
  else tx = sdx > 0 ? (ut.tx + 1) * TILE_SIZE - config.edge : ut.tx * TILE_SIZE + config.edge;
  if (sdy === 0) ty = ut.ty * TILE_SIZE + TILE_SIZE / 2 + slot;
  else ty = sdy > 0 ? (ut.ty + 1) * TILE_SIZE - config.edge : ut.ty * TILE_SIZE + config.edge;
  if (sdx !== 0 && sdy !== 0) {
    tx += -sdy * slot;
    ty += sdx * slot;
  }
  return { x: tx, y: ty };
}

export function slideToward(u: Unit, target: { x: number; y: number }, speed: number): void {
  const dx = target.x - u.x;
  const dy = target.y - u.y;
  if (Math.abs(dx) > 1) u.x += Math.sign(dx) * Math.min(Math.abs(dx), speed);
  if (Math.abs(dy) > 1) u.y += Math.sign(dy) * Math.min(Math.abs(dy), speed);
}
