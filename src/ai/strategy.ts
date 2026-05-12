import type { GameState } from '../state/game-state';
import type { Unit } from '../types';
import { TileType } from '../types';
import {
  UDEF,
  BDEF,
  UnitType,
  BuildingType,
  TILE_SIZE,
  MAP_W,
  MAP_H,
  RESOURCES,
  RACE_WORKER,
  RACE_TOWNHALL,
  RACE_BARRACKS,
  RACE_FARM,
  RACE_MILITARY,
  isWorker,
} from '../constants';
import { inBounds, tileAt, tileBlocked } from '../map/utils';
import { issueCommand } from '../core/combat';
import {
  placeBuilding,
  nearestEnemy,
  getResources,
  getFoodUsed,
  getFoodCap,
  isBuilt,
} from '../core/entities';
import { findNearestFree, findPath } from '../core/pathfind';

function tileHasUnit(gs: GameState, tx: number, ty: number): boolean {
  for (const u of gs.units) {
    if (u.hp <= 0) continue;
    const ut = tileAt(u.x, u.y);
    if (ut.tx === tx && ut.ty === ty) return true;
  }
  return false;
}

function tooCloseToBuilding(
  gs: GameState,
  tx: number,
  ty: number,
  buildingType: number,
  farmType: BuildingType,
): boolean {
  for (const b of gs.buildings) {
    if (b.hp <= 0) continue;
    const bd = BDEF[b.type];
    const gap = (buildingType === farmType && b.type === farmType) ? 0 : 1;
    if (tx < b.tx - gap || tx >= b.tx + bd.width + gap) continue;
    if (ty < b.ty - gap || ty >= b.ty + bd.height + gap) continue;
    return true;
  }
  return false;
}

function findPlaceForBuilding(
  gs: GameState,
  nearX: number,
  nearY: number,
  w: number,
  h: number,
  maxR: number,
  buildingType: number,
  farmType: BuildingType,
): { tx: number; ty: number } | null {
  for (let r = 0; r < maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (r > 0 && Math.abs(dx) < r && Math.abs(dy) < r) continue;
        const tx = nearX + dx;
        const ty = nearY + dy;
        let fits = true;
        for (let by = 0; by < h && fits; by++) {
          for (let bx = 0; bx < w && fits; bx++) {
            if (!inBounds(tx + bx, ty + by) || tileBlocked(gs.map, tx + bx, ty + by, gs.buildings)) {
              fits = false;
            } else if (tileHasUnit(gs, tx + bx, ty + by)) {
              fits = false;
            } else if (tooCloseToBuilding(gs, tx + bx, ty + by, buildingType, farmType)) {
              fits = false;
            }
          }
        }
        if (fits) return { tx, ty };
      }
    }
  }
  return null;
}

function findNearbyResource(
  gs: GameState,
  fromX: number,
  fromY: number,
  tileType: TileType,
  maxR: number,
): { tx: number; ty: number } | null {
  const t = tileAt(fromX, fromY);
  for (let r = 1; r < maxR; r++) {
    const candidates: { tx: number; ty: number }[] = [];
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = t.tx + dx;
        const ny = t.ty + dy;
        if (inBounds(nx, ny) && gs.map[ny][nx] === tileType) {
          candidates.push({ tx: nx, ty: ny });
        }
      }
    }
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }
  return null;
}

function countGatherersByType(gs: GameState, color: string, tileType: number): number {
  let c = 0;
  const carryMatch = RESOURCES[tileType]?.carryType;
  for (const u of gs.units) {
    if (u.color !== color || u.hp <= 0) continue;
    if (u.state !== 'gather_move' && u.state !== 'gathering') continue;
    const gt = u.gatherTarget;
    if (gt && inBounds(gt.tx, gt.ty) && gs.map[gt.ty][gt.tx] === tileType) c++;
    else if (!gt && carryMatch && u.gatherType === carryMatch) c++;
  }
  return c;
}

function idlePeasant(aiP: Unit[], exclude: Set<Unit>): Unit | null {
  return aiP.find((p) => p.state === 'idle' && !p.carrying && !exclude.has(p)) || null;
}

function freePeasant(aiP: Unit[], exclude: Set<Unit>): Unit | null {
  const idle = aiP.find((p) => p.state === 'idle' && !p.carrying && !exclude.has(p));
  if (idle) return idle;
  return aiP.find((p) =>
    (p.state === 'gather_move' || p.state === 'gathering') && !exclude.has(p),
  ) || null;
}

export function updateAI(gs: GameState): void {
  const ai = gs.config.ai;
  if (gs.frame % ai.tickInterval !== 0) return;

  const workerType = RACE_WORKER[gs.aiRace];
  const thType = RACE_TOWNHALL[gs.aiRace];
  const barracksType = RACE_BARRACKS[gs.aiRace];
  const farmType = RACE_FARM[gs.aiRace];

  const aiB = gs.buildings.filter((b) => b.color === gs.aiColor && b.hp > 0);
  const ths = aiB.filter((b) => b.type === thType && isBuilt(b));
  if (ths.length === 0) return;
  const res = getResources(gs, gs.aiColor);
  const aiU = gs.units.filter((u) => u.color === gs.aiColor && u.hp > 0);
  const aiP = aiU.filter((u) => u.type === workerType);
  const aiM = aiU.filter((u) => !isWorker(u.type));
  const fCap = getFoodCap(gs, gs.aiColor);
  const fUsed = getFoodUsed(gs, gs.aiColor);
  const used = new Set<Unit>();

  const unfinished = aiB.filter((b) => !isBuilt(b));
  for (const ub of unfinished) {
    const hasBuilder = aiP.some((p) => p.state === 'building' && p.target === ub);
    if (hasBuilder) continue;
    const b = freePeasant(aiP, used);
    if (b) {
      issueCommand(gs, b, { type: 'build', target: ub });
      used.add(b);
    }
  }

  const builtBarracks = aiB.filter((b) => b.type === barracksType && isBuilt(b));
  const anyBarracks = aiB.filter((b) => b.type === barracksType);
  const builtFarms = aiB.filter((b) => b.type === farmType && isBuilt(b));
  const anyFarms = aiB.filter((b) => b.type === farmType);

  if (fUsed >= fCap && anyFarms.filter((b) => !isBuilt(b)).length === 0 && res.gold >= 200 && res.wood >= 200) {
    const sp = findPlaceForBuilding(gs, ths[0].tx, ths[0].ty + 4, 2, 2, ai.farmSearchRadius, farmType, farmType);
    if (sp) {
      const nb = placeBuilding(gs, farmType, gs.aiColor, sp.tx, sp.ty);
      if (nb) {
        res.gold -= 200;
        res.wood -= 200;
        const b = freePeasant(aiP, used);
        if (b) {
          issueCommand(gs, b, { type: 'build', target: nb });
          used.add(b);
        }
      }
    }
  }

  const targetBarracks = ths.length * ai.maxBarracksPerTH;
  if (anyBarracks.length < targetBarracks && res.gold >= 500 && res.wood >= 200) {
    const th = ths[Math.floor(Math.random() * ths.length)];
    const nearbyBarracks = anyBarracks.filter(
      (b) => Math.max(Math.abs(b.tx - th.tx), Math.abs(b.ty - th.ty)) <= ai.barracksNearRadius,
    ).length;
    if (nearbyBarracks < ai.maxBarracksPerTH) {
      const sp = findPlaceForBuilding(gs, th.tx + 4, th.ty, 3, 3, ai.buildSearchRadius, barracksType, farmType);
      if (sp) {
        const nb = placeBuilding(gs, barracksType, gs.aiColor, sp.tx, sp.ty);
        if (nb) {
          res.gold -= 500;
          res.wood -= 200;
          const b = freePeasant(aiP, used);
          if (b) {
            issueCommand(gs, b, { type: 'build', target: nb });
            used.add(b);
          }
        }
      }
    }
  }

  const allTH = aiB.filter((b) => b.type === thType);
  thSearch: for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (gs.map[y][x] !== TileType.Gold) continue;
      const tooClose = allTH.some(
        (th) => Math.abs(th.tx - x) <= 10 && Math.abs(th.ty - y) <= 10,
      );
      if (tooClose) continue;
      const sp = findPlaceForBuilding(gs, x, y, 3, 3, ai.thSearchRadius, thType, farmType);
      if (sp) {
        const nearestTH = ths.reduce((best, th) => {
          const d = Math.abs(th.tx - x) + Math.abs(th.ty - y);
          return d < best.d ? { th, d } : best;
        }, { th: ths[0], d: Infinity }).th;
        const reachable = findPath(gs.map, gs.buildings, nearestTH.tx, nearestTH.ty, sp.tx, sp.ty);
        if (!reachable) continue;
        const nb = placeBuilding(gs, thType, gs.aiColor, sp.tx, sp.ty);
        if (nb) {
          allTH.push(nb);
          const b = freePeasant(aiP, used);
          if (b) {
            issueCommand(gs, b, { type: 'build', target: nb });
            used.add(b);
          }
        }
      }
      break thSearch;
    }
  }

  const targetMilRatio = aiP.length * ai.militaryToPeasantRatio;
  const needMoreMilitary = aiM.length < targetMilRatio;
  const needPeasants = aiP.length * ai.peasantToMilitaryRatio <= aiM.length;

  let needBarracksGuard = false;
  for (const br of builtBarracks) {
    const nearby = aiM.filter(
      (m) => Math.max(Math.abs(tileAt(m.x, m.y).tx - br.tx), Math.abs(tileAt(m.x, m.y).ty - br.ty)) <= ai.barracksGuardRadius,
    ).length;
    if (nearby < ai.minGuardsPerBarracks) { needBarracksGuard = true; break; }
  }

  const militaryTypes = RACE_MILITARY[gs.aiRace];
  if (!needPeasants && builtBarracks.length > 0) {
    for (const br of builtBarracks) {
      if (br.queue.length >= ai.trainQueueMax) continue;
      if (fUsed >= fCap) break;
      if ((needMoreMilitary || needBarracksGuard) && res.gold >= 200) {
        br.queue.push(militaryTypes[Math.floor(Math.random() * militaryTypes.length)]);
        res.gold -= 200;
      }
    }
  }

  const unfinishedFarms = anyFarms.filter((b) => !isBuilt(b));
  const effectiveCap = fCap + unfinishedFarms.length * 4;
  const needP = needPeasants || aiP.length < ai.peasantMin;
  if (needP && fUsed < effectiveCap && res.gold >= 400) {
    for (const th of ths) {
      if (th.queue.length >= ai.trainQueueMax) continue;
      th.queue.push(workerType);
      res.gold -= 400;
      break;
    }
  }

  const resEntries = Object.entries(RESOURCES) as [string, { carryType: string }][];
  const resTileTypes = resEntries.map(([k]) => Number(k));

  for (const p of aiP) {
    if (used.has(p)) continue;
    if (p.state !== 'idle' || p.carrying) continue;
    let bestType: number | null = null;
    let bestCount = Infinity;
    for (const tt of resTileTypes) {
      const cnt = countGatherersByType(gs, gs.aiColor, tt);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestType = tt;
      }
    }
    if (bestType !== null) {
      const target = findNearbyResource(gs, p.x, p.y, bestType, ai.resourceSearchRadius);
      if (target) {
        issueCommand(gs, p, { type: 'gather', tx: target.tx, ty: target.ty });
      }
    }
  }

  if (aiM.length >= ai.attackMinArmy && gs.frame > ai.attackStartFrame) {
    for (const u of aiM) {
      if (u.state === 'idle') {
        const enemy = nearestEnemy(gs, u.x, u.y, gs.aiColor, ai.attackAggroRange);
        if (enemy) {
          issueCommand(gs, u, { type: 'attack', target: enemy });
        } else {
          const pth = gs.buildings.find((b) => b.color === gs.playerColor && b.hp > 0);
          if (pth) {
            const dd = BDEF[pth.type];
            issueCommand(gs, u, {
              type: 'move',
              px: pth.tx * TILE_SIZE + (dd.width * TILE_SIZE) / 2,
              py: pth.ty * TILE_SIZE + (dd.height * TILE_SIZE) / 2,
            });
          }
        }
      }
    }
  }
  if (aiM.length > 0 && gs.frame % 120 === 0) {
    for (const u of aiM) {
      if (u.state === 'idle') {
        const e = nearestEnemy(gs, u.x, u.y, gs.aiColor, ai.attackPatrolRange);
        if (e) issueCommand(gs, u, { type: 'attack', target: e });
      }
    }
  }
}

export function assignNewUnit(gs: GameState, u: Unit): void {
  if (isWorker(u.type)) {
    const target = findNearbyResource(gs, u.x, u.y, TileType.Gold, 15)
      || findNearbyResource(gs, u.x, u.y, TileType.Forest, 15);
    if (target) {
      issueCommand(gs, u, { type: 'gather', tx: target.tx, ty: target.ty });
    }
  }
}
