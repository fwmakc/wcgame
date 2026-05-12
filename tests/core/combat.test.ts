import { describe, it, expect } from 'vitest';
import {
  issueCommand, updateUnit, findAndGather, separation,
} from '../../src/core/combat';
import { TileType } from '../../src/types';
import { UnitType, BuildingType, TILE_SIZE, GATHER_TIME, GATHER_WOOD_AMT, GATHER_GOLD_AMT, MAX_GATHERERS_PER_TILE } from '../../src/constants';
import {
  createTestState, setTile, makePeasant, makeFootman,
  makeTownHall, tileCenter, createWoodAmount, createGoldAmount,
} from '../helpers';

describe('issueCommand gather', () => {
  it('sets state to gather_move and saves gatherTarget', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map);
    const u = makePeasant(0, 5, 5);
    gs.units.push(u);
    issueCommand(gs, u, { type: 'gather', tx: 8, ty: 5 });
    expect(u.state).toBe('gather_move');
    expect(u.gatherTarget).toEqual({ tx: 8, ty: 5, x: 8, y: 5 });
  });

  it('goes idle when no free tile near resource', () => {
    const gs = createTestState();
    setTile(gs.map, 5, 5, TileType.Forest);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (dx !== 0 || dy !== 0) setTile(gs.map, 5 + dx, 5 + dy, TileType.Water);
    gs.woodAmount = createWoodAmount(gs.map);
    const u = makePeasant(0, 3, 3);
    gs.units.push(u);
    issueCommand(gs, u, { type: 'gather', tx: 5, ty: 5 });
    expect(u.state).toBe('idle');
  });

  it('works for gold tile', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Gold);
    gs.goldAmount = createGoldAmount(gs.map);
    const u = makePeasant(0, 5, 5);
    gs.units.push(u);
    issueCommand(gs, u, { type: 'gather', tx: 8, ty: 5 });
    expect(u.state).toBe('gather_move');
  });
});

describe('handleGathering (via updateUnit)', () => {
  it('decrements wood amount and sets carrying', () => {
    const gs = createTestState();
    setTile(gs.map, 6, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map, 5);
    const u = makePeasant(0, 5, 5, {
      state: 'gathering',
      gatherT: 1,
      gatherTarget: { tx: 6, ty: 5, x: 6, y: 5 },
    });
    gs.units.push(u);
    gs.buildings.push(makeTownHall(0, 1, 1));
    updateUnit(gs, u);
    expect(gs.woodAmount[5][6]).toBe(4);
    expect(u.carrying).toBe('wood');
    expect(u.carryAmt).toBe(GATHER_WOOD_AMT);
    expect(u.state).toBe('returning');
  });

  it('converts forest to grass when wood depleted', () => {
    const gs = createTestState();
    setTile(gs.map, 6, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map, 1);
    const u = makePeasant(0, 5, 5, {
      state: 'gathering',
      gatherT: 1,
      gatherTarget: { tx: 6, ty: 5, x: 6, y: 5 },
    });
    gs.units.push(u);
    gs.buildings.push(makeTownHall(0, 1, 1));
    updateUnit(gs, u);
    expect(gs.map[5][6]).toBe(TileType.Grass);
    expect(gs.woodAmount[5][6]).toBe(0);
  });

  it('decrements gold amount and converts to grass when depleted', () => {
    const gs = createTestState();
    setTile(gs.map, 6, 5, TileType.Gold);
    gs.goldAmount = createGoldAmount(gs.map, 100);
    const u = makePeasant(0, 5, 5, {
      state: 'gathering',
      gatherT: 1,
      gatherTarget: { tx: 6, ty: 5, x: 6, y: 5 },
    });
    gs.units.push(u);
    gs.buildings.push(makeTownHall(0, 1, 1));
    updateUnit(gs, u);
    expect(gs.goldAmount[5][6]).toBe(100 - GATHER_GOLD_AMT);
    expect(u.carrying).toBe('gold');
  });
});

describe('handleReturning (via updateUnit)', () => {
  it('deposits resources at Town Hall', () => {
    const gs = createTestState();
    gs.buildings.push(makeTownHall(0, 2, 2));
    const thCenter = tileCenter(3, 3);
    const u = makePeasant(0, 3, 3, {
      state: 'returning',
      carrying: 'gold',
      carryAmt: 100,
    });
    u.x = thCenter.x;
    u.y = thCenter.y;
    gs.units.push(u);
    updateUnit(gs, u);
    expect(gs.player.gold).toBe(5100);
    expect(u.carrying).toBeNull();
    expect(u.carryAmt).toBe(0);
  });

  it('returns to same resource after deposit', () => {
    const gs = createTestState();
    setTile(gs.map, 10, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map);
    gs.buildings.push(makeTownHall(0, 2, 2));
    const u = makePeasant(0, 5, 3, {
      state: 'returning',
      carrying: 'wood',
      carryAmt: 80,
      gatherTarget: { tx: 10, ty: 5, x: 10, y: 5 },
    });
    gs.units.push(u);
    updateUnit(gs, u);
    expect(u.state).toBe('gather_move');
  });

  it('finds new resource when old one is depleted', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    setTile(gs.map, 12, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map);
    gs.buildings.push(makeTownHall(0, 2, 2));
    const u = makePeasant(0, 5, 3, {
      state: 'returning',
      carrying: 'wood',
      carryAmt: 80,
      gatherTarget: { tx: 8, ty: 5, x: 8, y: 5 },
    });
    gs.units.push(u);
    gs.map[5][8] = TileType.Grass;
    updateUnit(gs, u);
    expect(u.state).toBe('gather_move');
  });
});

describe('findAndGather', () => {
  it('finds nearest forest when lastCarry is wood', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    setTile(gs.map, 8, 8, TileType.Gold);
    gs.woodAmount = createWoodAmount(gs.map);
    gs.goldAmount = createGoldAmount(gs.map);
    const u = makePeasant(0, 5, 5, {
      gatherTarget: { tx: 7, ty: 5, x: 7, y: 5 },
    });
    gs.units.push(u);
    findAndGather(gs, u, 'wood');
    expect(u.state).toBe('gather_move');
    expect(u.gatherTarget!.tx).toBe(8);
    expect(u.gatherTarget!.ty).toBe(5);
  });

  it('does NOT switch to gold when looking for wood', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 8, TileType.Gold);
    gs.goldAmount = createGoldAmount(gs.map);
    const u = makePeasant(0, 5, 5, {
      gatherTarget: { tx: 7, ty: 5, x: 7, y: 5 },
    });
    gs.units.push(u);
    findAndGather(gs, u, 'wood');
    expect(u.state).toBe('idle');
  });

  it('finds nearest gold when lastCarry is gold', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Gold);
    gs.goldAmount = createGoldAmount(gs.map);
    const u = makePeasant(0, 5, 5, {
      gatherTarget: { tx: 7, ty: 5, x: 7, y: 5 },
    });
    gs.units.push(u);
    findAndGather(gs, u, 'gold');
    expect(u.state).toBe('gather_move');
    expect(u.gatherTarget!.tx).toBe(8);
    expect(u.gatherTarget!.ty).toBe(5);
  });

  it('goes idle when no resource of same type nearby', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5, {
      gatherTarget: { tx: 5, ty: 5, x: 5, y: 5 },
    });
    gs.units.push(u);
    findAndGather(gs, u, 'wood');
    expect(u.state).toBe('idle');
  });

  it('searches from gatherTarget position, not current position', () => {
    const gs = createTestState();
    setTile(gs.map, 15, 15, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map);
    const u = makePeasant(0, 2, 2, {
      gatherTarget: { tx: 14, ty: 14, x: 14, y: 14 },
    });
    gs.units.push(u);
    findAndGather(gs, u, 'wood');
    expect(u.state).toBe('gather_move');
    expect(u.gatherTarget!.tx).toBe(15);
    expect(u.gatherTarget!.ty).toBe(15);
  });
});

describe('issueCommand move', () => {
  it('sets state to moving and creates path', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5);
    gs.units.push(u);
    issueCommand(gs, u, { type: 'move', px: 10 * TILE_SIZE, py: 10 * TILE_SIZE });
    expect(u.state).toBe('moving');
    expect(u.path.length).toBeGreaterThan(0);
  });
});

describe('issueCommand attack', () => {
  it('sets state to attacking with target', () => {
    const gs = createTestState();
    const attacker = makeFootman(0, 5, 5);
    const target = makeFootman(1, 8, 8);
    gs.units.push(attacker, target);
    issueCommand(gs, attacker, { type: 'attack', target });
    expect(attacker.state).toBe('attacking');
    expect(attacker.target).toBe(target);
  });
});

describe('separation', () => {
  it('pushes apart units that are too close', () => {
    const gs = createTestState();
    const u1 = makePeasant(0, 5, 5);
    const u2 = makePeasant(0, 5, 5);
    u2.x += 2;
    gs.units.push(u1, u2);
    const distBefore = Math.hypot(u1.x - u2.x, u1.y - u2.y);
    separation(gs);
    const distAfter = Math.hypot(u1.x - u2.x, u1.y - u2.y);
    expect(distAfter).toBeGreaterThan(distBefore);
  });

  it('does not push units that are far apart', () => {
    const gs = createTestState();
    const u1 = makePeasant(0, 5, 5);
    const u2 = makePeasant(0, 10, 10);
    gs.units.push(u1, u2);
    const x1 = u1.x, y1 = u1.y;
    separation(gs);
    expect(u1.x).toBe(x1);
    expect(u1.y).toBe(y1);
  });
});

describe('idle peasant behavior', () => {
  it('returns resources when carrying', () => {
    const gs = createTestState();
    gs.buildings.push(makeTownHall(0, 2, 2));
    const u = makePeasant(0, 3, 3, {
      state: 'idle',
      carrying: 'wood',
      carryAmt: 80,
    });
    gs.units.push(u);
    updateUnit(gs, u);
    expect(u.state).toBe('returning');
  });

  it('stays idle when not carrying and no auto-gather', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map);
    const u = makePeasant(0, 5, 5, {
      state: 'idle',
    });
    gs.units.push(u);
    updateUnit(gs, u);
    expect(u.state).toBe('idle');
  });
});

describe('resource reservation', () => {
  it('allows gathering when resource has enough for all', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map, 5);
    const u1 = makePeasant(0, 5, 5);
    const u2 = makePeasant(0, 5, 6);
    gs.units.push(u1, u2);
    issueCommand(gs, u1, { type: 'gather', tx: 8, ty: 5 });
    issueCommand(gs, u2, { type: 'gather', tx: 8, ty: 5 });
    expect(u1.state).toBe('gather_move');
    expect(u2.state).toBe('gather_move');
  });

  it('redirects peasant when tile fully reserved', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    setTile(gs.map, 12, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map, 1);
    const u1 = makePeasant(0, 5, 5);
    const u2 = makePeasant(0, 5, 6);
    gs.units.push(u1, u2);
    issueCommand(gs, u1, { type: 'gather', tx: 8, ty: 5 });
    issueCommand(gs, u2, { type: 'gather', tx: 8, ty: 5 });
    expect(u1.state).toBe('gather_move');
    expect(u1.gatherTarget!.tx).toBe(8);
    expect(u2.state).toBe('gather_move');
    expect(u2.gatherTarget!.tx).toBe(12);
  });

  it('redirects when wood=1 and one peasant already gathering', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    setTile(gs.map, 8, 8, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map, 1);
    const u1 = makePeasant(0, 5, 5, {
      state: 'gathering',
      gatherTarget: { tx: 8, ty: 5, x: 8, y: 5 },
      gatherT: 50,
    });
    const u2 = makePeasant(0, 5, 6);
    gs.units.push(u1, u2);
    issueCommand(gs, u2, { type: 'gather', tx: 8, ty: 5 });
    expect(u2.state).toBe('gather_move');
    expect(u2.gatherTarget!.tx).toBe(8);
    expect(u2.gatherTarget!.ty).toBe(8);
  });

  it('releases reservation when peasant moves away', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map, 1);
    const u1 = makePeasant(0, 5, 5, {
      state: 'gather_move',
      gatherTarget: { tx: 8, ty: 5, x: 8, y: 5 },
    });
    gs.units.push(u1);
    issueCommand(gs, u1, { type: 'move', px: 5 * TILE_SIZE, py: 5 * TILE_SIZE });
    expect(u1.state).toBe('moving');
    expect(u1.gatherTarget).toBeNull();
    const u2 = makePeasant(0, 5, 6);
    gs.units.push(u2);
    issueCommand(gs, u2, { type: 'gather', tx: 8, ty: 5 });
    expect(u2.state).toBe('gather_move');
    expect(u2.gatherTarget!.tx).toBe(8);
  });
});

describe('issueCommand clears old state', () => {
  it('clears gatherTarget when issuing move', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5, {
      state: 'gather_move',
      gatherTarget: { tx: 8, ty: 5, x: 8, y: 5 },
    });
    gs.units.push(u);
    issueCommand(gs, u, { type: 'move', px: 10 * TILE_SIZE, py: 10 * TILE_SIZE });
    expect(u.gatherTarget).toBeNull();
    expect(u.state).toBe('moving');
  });

  it('clears target when issuing gather', () => {
    const gs = createTestState();
    setTile(gs.map, 8, 5, TileType.Forest);
    gs.woodAmount = createWoodAmount(gs.map);
    const target = makeFootman(1, 8, 8);
    gs.units.push(target);
    const u = makeFootman(0, 5, 5, {
      state: 'attacking',
      target,
    });
    gs.units.push(u);
    issueCommand(gs, u, { type: 'gather', tx: 8, ty: 5 });
    expect(u.target).toBeNull();
    expect(u.state).toBe('gather_move');
  });

  it('clears path when issuing stop', () => {
    const gs = createTestState();
    const u = makePeasant(0, 5, 5, {
      state: 'moving',
      path: [{ x: 6, y: 5 }, { x: 7, y: 5 }],
      pathIdx: 0,
    });
    gs.units.push(u);
    issueCommand(gs, u, { type: 'stop' });
    expect(u.state).toBe('idle');
    expect(u.path).toEqual([]);
  });
});

describe('5 peasants gathering same gold tile', () => {
  it('spreads peasants across multiple standing tiles', () => {
    const gs = createTestState();
    for (let x = 2; x <= 6; x++) setTile(gs.map, x, 2, TileType.Gold);
    gs.goldAmount = createGoldAmount(gs.map);
    gs.buildings.push(makeTownHall(0, 10, 10));

    const peasants = [];
    for (let i = 0; i < 5; i++) {
      const p = makePeasant(0, i, 0);
      gs.units.push(p);
      peasants.push(p);
    }

    for (const p of peasants) {
      issueCommand(gs, p, { type: 'gather', tx: 4, ty: 2 });
    }

    for (const p of peasants) expect(p.state).toBe('gather_move');

    const destCount = new Map<string, number>();
    for (const p of peasants) {
      expect(p.path.length).toBeGreaterThan(0);
      const last = p.path[p.path.length - 1];
      const k = `${last.x},${last.y}`;
      destCount.set(k, (destCount.get(k) || 0) + 1);
    }
    for (const [, count] of destCount) {
      expect(count).toBeLessThanOrEqual(MAX_GATHERERS_PER_TILE);
    }

    let allGatheringFrame = -1;
    for (let f = 0; f < 300; f++) {
      for (const p of peasants) updateUnit(gs, p);
      separation(gs);
      if (allGatheringFrame < 0 && peasants.every(p => p.state === 'gathering')) {
        allGatheringFrame = f;
        break;
      }
    }
    expect(allGatheringFrame).toBeGreaterThanOrEqual(0);

    for (const p of peasants) expect(p.state).toBe('gathering');

    for (let i = 0; i < peasants.length; i++) {
      for (let j = i + 1; j < peasants.length; j++) {
        const d = Math.hypot(peasants[i].x - peasants[j].x, peasants[i].y - peasants[j].y);
        console.log(`peasant ${i} vs ${j}: d=${d.toFixed(2)} pos=(${peasants[i].x.toFixed(1)},${peasants[i].y.toFixed(1)}) vs (${peasants[j].x.toFixed(1)},${peasants[j].y.toFixed(1)})`);
        expect(d).toBeGreaterThanOrEqual(5);
      }
    }

    const tileCount = new Map<string, number>();
    for (const p of peasants) {
      const tx = Math.floor(p.x / TILE_SIZE);
      const ty = Math.floor(p.y / TILE_SIZE);
      const k = `${tx},${ty}`;
      tileCount.set(k, (tileCount.get(k) || 0) + 1);
    }
    for (const [, count] of tileCount) {
      expect(count).toBeLessThanOrEqual(MAX_GATHERERS_PER_TILE);
    }
  });
});
