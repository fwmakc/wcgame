import type { Unit, Building, Point, CarryType, Command, TileCoord } from '../types';
import { TileType } from '../types';
import type { GameState } from '../state/game-state';
import type { ResourceDef } from '../constants';
import {
  TILE_SIZE, UDEF, BDEF,
  ATTACK_COOLDOWN, GATHER_TIME,
  RESOURCES,
  RETURN_DIST, SEPARATION_DIST, SEPARATION_FORCE,
  MAX_GATHERERS_PER_TILE, TARGET_CONFIG,
  BuildingType, isWorker,
} from '../constants';
import { tileAt, dist, inBounds, tileBlocked } from '../map/utils';
import { findPath, findNearestFree } from './pathfind';
import {
  spawnUnit, nearestBuilding, nearestEnemy,
  nearestFreeAround, getTargetPos, getResources,
  isBuilt,
} from './entities';
import { logEvent } from './log';
import { t } from '../i18n';
import {
  countOccupants, findFreeNearTarget, findFreeNearCandidates,
  computeSlotPosition, slideToward,
} from './positioning';

const GATHERING_STATES: ReadonlySet<string> = new Set(['gather_move', 'gathering']);
const BUILDING_STATES: ReadonlySet<string> = new Set(['building']);

function setPath(gs: GameState, u: Unit, dest: { x: number; y: number }): void {
  const ut = tileAt(u.x, u.y);
  const path = findPath(gs.map, gs.buildings, ut.tx, ut.ty, dest.x, dest.y);
  if (path) { u.path = path; u.pathIdx = 0; }
}

function countGatherers(gs: GameState, tx: number, ty: number, exclude?: Unit): number {
  let count = 0;
  for (const u of gs.units) {
    if (exclude && u === exclude) continue;
    if (u.hp <= 0) continue;
    if (u.state !== 'gather_move' && u.state !== 'gathering') continue;
    if (u.gatherTarget && u.gatherTarget.tx === tx && u.gatherTarget.ty === ty) count++;
  }
  return count;
}

function getAmount(gs: GameState, tx: number, ty: number): number {
  const tile = gs.map[ty][tx];
  if (tile === TileType.Forest) return gs.woodAmount[ty][tx];
  if (tile === TileType.Gold) return gs.goldAmount[ty][tx];
  return 0;
}

function setAmount(gs: GameState, tx: number, ty: number, tile: number, val: number): void {
  if (tile === TileType.Forest) gs.woodAmount[ty][tx] = val;
  else if (tile === TileType.Gold) gs.goldAmount[ty][tx] = val;
}

function depositResource(gs: GameState, color: string, carry: CarryType, amt: number): void {
  const res = getResources(gs, color);
  if (carry === 'gold') res.gold += amt;
  else res.wood += amt;
}

function carryToTileType(carry: CarryType): number {
  return carry === 'wood' ? TileType.Forest : TileType.Gold;
}

function tileAvailable(gs: GameState, tx: number, ty: number, exclude?: Unit): number {
  return getAmount(gs, tx, ty) - countGatherers(gs, tx, ty, exclude);
}

function findFreeNearResource(
  gs: GameState, gtx: number, gty: number, u: Unit,
): { x: number; y: number } | null {
  const candidates = findFreeNearCandidates(
    gs,
    { tx: gtx, ty: gty, tw: 1, th: 1 },
    TARGET_CONFIG.resource,
    GATHERING_STATES,
  );
  const ut = tileAt(u.x, u.y);
  for (const c of candidates) {
    const path = findPath(gs.map, gs.buildings, ut.tx, ut.ty, c.x, c.y);
    if (path) return c;
  }
  return null;
}

function resolveDestination(
  gs: GameState, u: Unit, cmd: Command,
): { x: number; y: number } | null {
  switch (cmd.type) {
    case 'move': {
      const t = tileAt(cmd.px, cmd.py);
      return findNearestFree(gs.map, gs.buildings, t.tx, t.ty, 2);
    }
    case 'gather': {
      return findFreeNearResource(gs, cmd.tx, cmd.ty, u);
    }
    case 'return': {
      const th = nearestBuilding(gs, u.x, u.y, u.color, BuildingType.TownHall)
        || nearestBuilding(gs, u.x, u.y, u.color, BuildingType.GreatHall);
      if (!th) return null;
      const thDef = th ? BDEF[th.type] : BDEF[BuildingType.TownHall];
      return nearestFreeAround(gs, th.tx, th.ty, thDef.width, thDef.height, u.x, u.y);
    }
    case 'build': {
      const b = cmd.target;
      const bd = BDEF[b.type];
      const candidates = findFreeNearCandidates(
        gs,
        { tx: b.tx, ty: b.ty, tw: bd.width, th: bd.height },
        TARGET_CONFIG.building,
        BUILDING_STATES,
      );
      const ut = tileAt(u.x, u.y);
      for (const c of candidates) {
        const path = findPath(gs.map, gs.buildings, ut.tx, ut.ty, c.x, c.y);
        if (path) return c;
      }
      return null;
    }
    default:
      return null;
  }
}

export function issueCommand(gs: GameState, u: Unit, cmd: Command, depth: number = 0): void {
  if (depth > 4) { u.state = 'idle'; return; }
  u.target = null;
  if (cmd.type !== 'return') {
    u.gatherTarget = null;
    u.gatherType = null;
  }
  u.path = [];
  u.pathIdx = 0;

  switch (cmd.type) {
    case 'stop': {
      u.state = 'idle';
      break;
    }
    case 'move': {
      u.state = 'moving';
      const dest = resolveDestination(gs, u, cmd);
      if (dest) setPath(gs, u, dest);
      break;
    }
    case 'attack': {
      u.state = 'attacking';
      u.target = cmd.target;
      break;
    }
    case 'gather': {
      const tile = gs.map[cmd.ty][cmd.tx];
      const info = RESOURCES[tile];
      u.gatherType = info ? info.carryType : null;
      const avail = tileAvailable(gs, cmd.tx, cmd.ty, u);
      if (avail <= 0) {
        if (info) {
          logEvent(gs, u, 'cmdGather ' + info.carryType + ' RESERVED (' + cmd.tx + ',' + cmd.ty + ') avail=' + avail);
          findAndGather(gs, u, info.carryType, depth + 1);
        } else {
          u.state = 'idle';
        }
        return;
      }
      u.state = 'gather_move';
      u.gatherTarget = { tx: cmd.tx, ty: cmd.ty, x: cmd.tx, y: cmd.ty };
      const dest = resolveDestination(gs, u, cmd);
      if (dest) {
        setPath(gs, u, dest);
        logEvent(gs, u, 'cmdGather ' + (info ? info.carryType : '?') + ' target=(' + cmd.tx + ',' + cmd.ty + ') dest=(' + dest.x + ',' + dest.y + ') avail=' + avail);
      } else {
        logEvent(gs, u, 'FAIL cmdGather no_free_tile near=(' + cmd.tx + ',' + cmd.ty + ')');
        if (u.gatherType) {
          const targetType = carryToTileType(u.gatherType);
          const origin = tileAt(u.x, u.y);
          let best: { tx: number; ty: number } | null = null;
          let bestD = Infinity;
          for (let dy = -8; dy <= 8; dy++) {
            for (let dx = -8; dx <= 8; dx++) {
              const nx = origin.tx + dx;
              const ny = origin.ty + dy;
              if (!inBounds(nx, ny) || gs.map[ny][nx] !== targetType) continue;
              if (nx === cmd.tx && ny === cmd.ty) continue;
              if (tileAvailable(gs, nx, ny, u) <= 0) continue;
              const d = Math.abs(dx) + Math.abs(dy);
              if (d < bestD) { bestD = d; best = { tx: nx, ty: ny }; }
            }
          }
          if (best) {
            logEvent(gs, u, 'redirect (' + cmd.tx + ',' + cmd.ty + ')→(' + best.tx + ',' + best.ty + ')');
            issueCommand(gs, u, { type: 'gather', tx: best.tx, ty: best.ty }, depth + 1);
          } else {
            u.state = 'idle';
          }
        } else {
          u.state = 'idle';
        }
      }
      break;
    }
    case 'return': {
      u.state = 'returning';
      const dest = resolveDestination(gs, u, cmd);
      if (dest) {
        setPath(gs, u, dest);
      } else {
        u.state = 'idle';
        logEvent(gs, u, 'FAIL cmdReturn no_town_hall');
      }
      break;
    }
    case 'build': {
      const b = cmd.target;
      if (b.hp <= 0 || isBuilt(b)) { u.state = 'idle'; break; }
      u.state = 'building';
      u.target = b;
      const dest = resolveDestination(gs, u, cmd);
      if (dest) setPath(gs, u, dest);
      break;
    }
  }
}

function moveAlongPath(gs: GameState, u: Unit): void {
  const d = UDEF[u.type];
  if (u.path.length === 0 || u.pathIdx >= u.path.length) return;
  const wp = u.path[u.pathIdx];
  const wx = wp.x * TILE_SIZE + TILE_SIZE / 2;
  const wy = wp.y * TILE_SIZE + TILE_SIZE / 2;
  const dx = wx - u.x;
  const dy = wy - u.y;
  const dd = Math.hypot(dx, dy);
  if (dd < d.speed) {
    u.x = wx;
    u.y = wy;
    u.pathIdx++;
  } else {
    u.x += (dx / dd) * d.speed;
    u.y += (dy / dd) * d.speed;
  }
}

function hasActivePath(u: Unit): boolean {
  return u.path.length > 0 && u.pathIdx < u.path.length;
}

function handleIdle(gs: GameState, u: Unit): void {
  if (isWorker(u.type) && u.carrying) {
    issueCommand(gs, u, { type: 'return' });
    return;
  }
  if (!isWorker(u.type)) {
    const d = UDEF[u.type];
    const enemy = nearestEnemy(gs, u.x, u.y, u.color, d.range + 3);
    if (enemy) issueCommand(gs, u, { type: 'attack', target: enemy });
  }
}

function handleAttacking(gs: GameState, u: Unit): void {
  const tgt = u.target;
  if (!tgt || tgt.hp <= 0) { u.state = 'idle'; u.target = null; return; }
  const d = UDEF[u.type];
  const pos = getTargetPos(tgt);
  if (dist(u as Point, pos) <= d.range * TILE_SIZE) {
    if (u.atkCd <= 0) {
      tgt.hp -= d.attack;
      u.atkCd = ATTACK_COOLDOWN;
      if (tgt.hp <= 0) { u.state = 'idle'; u.target = null; }
    }
    return;
  }
  if (!hasActivePath(u)) {
    let dest: { x: number; y: number } | null = null;
    if ('tx' in tgt) {
      const td = BDEF[tgt.type];
      dest = nearestFreeAround(gs, tgt.tx, tgt.ty, td.width, td.height, u.x, u.y);
    } else {
      const tt = tileAt(tgt.x, tgt.y);
      const df = findNearestFree(gs.map, gs.buildings, tt.tx, tt.ty, 2);
      if (df) dest = { x: df.x, y: df.y };
    }
    if (dest) setPath(gs, u, dest);
  }
  moveAlongPath(gs, u);
}

function handleGatherMove(gs: GameState, u: Unit): void {
  const gt = u.gatherTarget;
  if (!gt) { u.state = 'idle'; return; }
  const ut = tileAt(u.x, u.y);
  const tileDist = Math.max(Math.abs(ut.tx - gt.tx), Math.abs(ut.ty - gt.ty));
  if (tileDist <= 1) {
    u.state = 'gathering';
    u.gatherT = GATHER_TIME;
    return;
  }
  const dd = Math.hypot(
    u.x - (gt.tx * TILE_SIZE + TILE_SIZE / 2),
    u.y - (gt.ty * TILE_SIZE + TILE_SIZE / 2),
  );
  const tile = inBounds(gt.tx, gt.ty) ? gs.map[gt.ty][gt.tx] : 0;
  const info = RESOURCES[tile];
  if (info) {
    logEvent(gs, u, 'gather_move retry tileDist=' + tileDist + ' px=' + dd.toFixed(0));
    findAndGather(gs, u, info.carryType);
  } else {
    logEvent(gs, u, 'FAIL gather_move tileDist=' + tileDist + ' tile_gone');
    if (u.gatherType) findAndGather(gs, u, u.gatherType);
    else u.state = 'idle';
  }
}

function handleGathering(gs: GameState, u: Unit): void {
  const gt = u.gatherTarget;
  if (gt) {
    if (!inBounds(gt.tx, gt.ty) || !RESOURCES[gs.map[gt.ty][gt.tx]]) {
      logEvent(gs, u, 'gathered NOTHING tile_depleted at=(' + gt.tx + ',' + gt.ty + ')');
      if (u.gatherType) findAndGather(gs, u, u.gatherType);
      else u.state = 'idle';
      return;
    }
    const cfg = TARGET_CONFIG.resource;
    const slotPos = computeSlotPosition(u, gt.tx, gt.ty, gs, cfg, 'gathering');
    slideToward(u, slotPos, cfg.slideSpeed);
  }
  u.gatherT--;
  if (u.gatherT > 0) return;
  if (!gt || !inBounds(gt.tx, gt.ty)) { u.state = 'idle'; return; }
  const tile = gs.map[gt.ty][gt.tx];
  const info = RESOURCES[tile];
  if (!info) {
    logEvent(gs, u, 'gathered NOTHING tile_empty at=(' + gt.tx + ',' + gt.ty + ')');
    if (u.gatherType) findAndGather(gs, u, u.gatherType);
    else u.state = 'idle';
    return;
  }
  u.carrying = info.carryType;
  u.carryAmt = info.gatherAmt;
  const remaining = getAmount(gs, gt.tx, gt.ty) - info.depleteAmt;
  setAmount(gs, gt.tx, gt.ty, tile, Math.max(0, remaining));
  const depleted = remaining <= 0;
  if (depleted) gs.map[gt.ty][gt.tx] = TileType.Grass;
  logEvent(gs, u, 'gathered ' + u.carrying + ' ' + u.carryAmt + (depleted ? ' DEPLETED' : '') + ' at=(' + gt.tx + ',' + gt.ty + ')');
  issueCommand(gs, u, { type: 'return' });
}

function handleReturning(gs: GameState, u: Unit): void {
  const th = nearestBuilding(gs, u.x, u.y, u.color, BuildingType.TownHall)
    || nearestBuilding(gs, u.x, u.y, u.color, BuildingType.GreatHall);
  if (!th) { u.state = 'idle'; return; }
  const thDef = th ? BDEF[th.type] : BDEF[BuildingType.TownHall];
  const bx = th.tx * TILE_SIZE + (thDef.width * TILE_SIZE) / 2;
  const by = th.ty * TILE_SIZE + (thDef.height * TILE_SIZE) / 2;
  if (dist(u as Point, { x: bx, y: by }) >= TILE_SIZE * RETURN_DIST) return;

  if (u.carrying) depositResource(gs, u.color, u.carrying, u.carryAmt);
  logEvent(gs, u, 'deposit ' + u.carrying + ' ' + u.carryAmt + ' gold=' + getResources(gs, u.color).gold + ' wood=' + getResources(gs, u.color).wood);

  const lastCarry: CarryType | null = u.carrying;
  u.carrying = null;
  u.carryAmt = 0;

  const gt = u.gatherTarget && inBounds(u.gatherTarget.tx, u.gatherTarget.ty)
    ? u.gatherTarget : null;
  if (gt && (gs.map[gt.ty][gt.tx] === TileType.Gold || gs.map[gt.ty][gt.tx] === TileType.Forest)) {
    if (tileAvailable(gs, gt.tx, gt.ty, u) > 0) {
      logEvent(gs, u, 'return→gather same=(' + gt.tx + ',' + gt.ty + ')');
      issueCommand(gs, u, { type: 'gather', tx: gt.tx, ty: gt.ty });
      return;
    }
    logEvent(gs, u, 'return→gather same RESERVED (' + gt.tx + ',' + gt.ty + ')');
    findAndGather(gs, u, lastCarry);
    return;
  }
  findAndGather(gs, u, lastCarry);
}

function handleMoving(_gs: GameState, u: Unit): void {
  u.state = 'idle';
}

function handleBuilding(gs: GameState, u: Unit): void {
  const b = u.target as Building | null;
  if (!b || b.hp <= 0 || isBuilt(b)) { u.state = 'idle'; u.target = null; return; }
  const bd = BDEF[b.type];
  const ut = tileAt(u.x, u.y);
  const dx = Math.max(b.tx - ut.tx, 0, ut.tx - (b.tx + bd.width - 1));
  const dy = Math.max(b.ty - ut.ty, 0, ut.ty - (b.ty + bd.height - 1));
  const tileDist = Math.max(dx, dy);
  if (tileDist > 1) {
    if (!hasActivePath(u)) {
      const dest = nearestFreeAround(gs, b.tx, b.ty, bd.width, bd.height, u.x, u.y);
      if (dest) setPath(gs, u, dest);
    }
    return;
  }
  const builders = countBuilders(gs, b);
  const cfg = TARGET_CONFIG.building;
  const slotPos = computeSlotPosition(u, b.tx + Math.floor(bd.width / 2), b.ty + Math.floor(bd.height / 2), gs, cfg, 'building');
  slideToward(u, slotPos, cfg.slideSpeed);
  b.buildProgress += builders;
  if (isBuilt(b)) {
    b.hp = b.maxHp;
    u.state = 'idle';
    u.target = null;
  }
}

function countBuilders(gs: GameState, b: Building): number {
  let c = 0;
  for (const u of gs.units) {
    if (u.hp <= 0) continue;
    if (u.state !== 'building') continue;
    if (u.target === b) c++;
  }
  return c;
}

const MOVING_STATES: ReadonlySet<string> = new Set([
  'moving', 'gather_move', 'returning', 'building',
]);

export function updateUnit(gs: GameState, u: Unit): void {
  if (u.hp <= 0) return;
  if (u.atkCd > 0) u.atkCd--;

  if (u.state === 'attacking') {
    handleAttacking(gs, u);
    return;
  }

  if (MOVING_STATES.has(u.state) && hasActivePath(u)) {
    moveAlongPath(gs, u);
    return;
  }

  switch (u.state) {
    case 'idle': handleIdle(gs, u); break;
    case 'moving': handleMoving(gs, u); break;
    case 'gather_move': handleGatherMove(gs, u); break;
    case 'gathering': handleGathering(gs, u); break;
    case 'returning': handleReturning(gs, u); break;
    case 'building': handleBuilding(gs, u); break;
  }
}

export function updateBuildings(gs: GameState): void {
  for (const b of gs.buildings) {
    if (b.hp <= 0) continue;
    if (!isBuilt(b)) continue;
    if (b.queue.length === 0) continue;
    const utype = b.queue[0];
    const ud = UDEF[utype];
    b.trainTime++;
    if (b.trainTime < ud.trainTime) continue;
    b.trainTime = 0;
    b.queue.shift();
    const bd = BDEF[b.type];
    const nu = spawnUnit(gs, utype, b.color, b.tx, b.ty, bd.width, bd.height);
    if (!nu) b.queue.unshift(utype);
  }
}

export function removeDead(gs: GameState): void {
  gs.units = gs.units.filter((u) => {
    if (u.hp <= 0) {
      gs.selected = gs.selected.filter((s) => s !== u);
      return false;
    }
    return true;
  });
  gs.buildings = gs.buildings.filter((b) => {
    if (b.hp <= 0) {
      if (b.type === BuildingType.TownHall || b.type === BuildingType.GreatHall) {
        gs.gameOver = true;
        showMessage(gs, b.color === gs.playerColor ? t('msg.townHallDestroyed') : t('msg.enemyTownHallDestroyed'));
      }
      return false;
    }
    return true;
  });
}

function isBusy(u: Unit): boolean {
  if (hasActivePath(u)) return true;
  if (u.state === 'gathering') return true;
  if (u.state === 'attacking') return true;
  if (u.state === 'building') return true;
  return false;
}

export function separation(gs: GameState): void {
  for (let i = 0; i < gs.units.length; i++) {
    const a = gs.units[i];
    if (a.hp <= 0) continue;
    if (isBusy(a)) continue;
    let sx = 0;
    let sy = 0;
    for (let j = 0; j < gs.units.length; j++) {
      if (i === j) continue;
      const b = gs.units[j];
      if (b.hp <= 0) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dd = Math.hypot(dx, dy);
      if (dd < SEPARATION_DIST && dd > 0) {
        sx += (dx / dd) * SEPARATION_FORCE;
        sy += (dy / dd) * SEPARATION_FORCE;
      }
    }
    if (sx === 0 && sy === 0) continue;
    const nx = a.x + sx;
    const ny = a.y + sy;
    const nt = tileAt(nx, ny);
    if (inBounds(nt.tx, nt.ty) && !tileBlocked(gs.map, nt.tx, nt.ty, gs.buildings)) {
      a.x = nx;
      a.y = ny;
    }
  }
}

export function showMessage(gs: GameState, s: string): void {
  gs.message = s;
  gs.messageTimer = 180;
}

export function findAndGather(gs: GameState, u: Unit, lastCarry: CarryType | null, depth: number = 0): void {
  if (!lastCarry) { u.state = 'idle'; return; }
  const origin = (u.gatherTarget && inBounds(u.gatherTarget.tx, u.gatherTarget.ty))
    ? u.gatherTarget
    : tileAt(u.x, u.y);
  const targetType = carryToTileType(lastCarry);
  let best: { tx: number; ty: number } | null = null;
  let bestD = Infinity;
  for (let dy = -8; dy <= 8; dy++) {
    for (let dx = -8; dx <= 8; dx++) {
      const nx = origin.tx + dx;
      const ny = origin.ty + dy;
      if (!inBounds(nx, ny) || gs.map[ny][nx] !== targetType) continue;
      if (tileAvailable(gs, nx, ny, u) <= 0) continue;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < bestD) { bestD = d; best = { tx: nx, ty: ny }; }
    }
  }
  if (best) {
    logEvent(gs, u, 'findAndGather ' + lastCarry + ' found=(' + best.tx + ',' + best.ty + ') dist=' + bestD);
    issueCommand(gs, u, { type: 'gather', tx: best.tx, ty: best.ty }, depth + 1);
    return;
  }
  u.state = 'idle';
  logEvent(gs, u, 'FAIL findAndGather ' + lastCarry + ' nothing_found');
}
