import type { GameState } from '../state/game-state';
import type { AnimationStage } from '../config/types';
import { TILE_SIZE, UDEF, BDEF, BuildingType } from '../constants';
import { isBuilt } from '../core/entities';
import { getSpriteForState } from './sprites';

const TYPE_TO_CONFIG_NAME: Record<number, string> = {
  [BuildingType.TownHall]: 'TownHall',
  [BuildingType.Barracks]: 'Barracks',
  [BuildingType.Farm]: 'Farm',
  [BuildingType.Stables]: 'Stables',
  [BuildingType.GreatHall]: 'GreatHall',
  [BuildingType.OrcBarracks]: 'OrcBarracks',
  [BuildingType.PigFarm]: 'PigFarm',
  [BuildingType.Beastiary]: 'Beastiary',
};

function getStages(gs: GameState, buildingType: number, state: string): AnimationStage[] {
  const configName = TYPE_TO_CONFIG_NAME[buildingType];
  if (!configName) return [];
  const bc = gs.config.buildings[configName];
  if (!bc || !bc.sprites) return [];
  return bc.sprites[state] || [];
}

export function renderBuildings(ctx: CanvasRenderingContext2D, gs: GameState): void {
  const cw = ctx.canvas.width / gs.zoom;
  const ch = ctx.canvas.height / gs.zoom;
  const T = TILE_SIZE;
  for (const b of gs.buildings) {
    if (b.hp <= 0) continue;
    const d = BDEF[b.type];
    const px = b.tx * T - gs.cam.x;
    const py = b.ty * T - gs.cam.y;
    const pw = d.width * T;
    const ph = d.height * T;
    if (px + pw < 0 || py + ph < 0 || px > cw || py > ch) continue;
    const built = isBuilt(b);
    const prog = b.buildProgress / d.buildTime;

    ctx.save();
    if (!built) {
      const stages = getStages(gs, b.type, 'build');
      const frame = getSpriteForState(gs.sprites, b.type, b.color, 'build', prog, gs.frame, stages);
      if (frame) {
        ctx.drawImage(frame, px, py, pw, ph);
      } else {
        ctx.globalAlpha = 0.5;
        drawFallback(ctx, gs, b, px, py, pw, ph, d);
      }
    } else {
      const stages = getStages(gs, b.type, 'default');
      const frame = getSpriteForState(gs.sprites, b.type, b.color, 'default', 0, gs.frame, stages);
      if (frame) {
        ctx.drawImage(frame, px, py, pw, ph);
      } else {
        drawFallback(ctx, gs, b, px, py, pw, ph, d);
      }
    }
    ctx.restore();

    if (!built) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(px, py + ph - 6, pw, 6);
      ctx.fillStyle = '#ff0';
      ctx.fillRect(px, py + ph - 6, pw * prog, 6);
    } else if (b.queue.length > 0) {
      const prog2 = b.trainTime / UDEF[b.queue[0]].trainTime;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(px, py + ph - 6, pw, 6);
      ctx.fillStyle = '#0f0';
      ctx.fillRect(px, py + ph - 6, pw * prog2, 6);
    }
    if (built && b.hp < b.maxHp) {
      const bw = pw - 4;
      ctx.fillStyle = '#600';
      ctx.fillRect(px + 2, py - 6, bw, 4);
      ctx.fillStyle = '#0f0';
      ctx.fillRect(px + 2, py - 6, bw * (b.hp / b.maxHp), 4);
    }
    if (gs.selected.length === 1 && gs.selected[0] === b) {
      ctx.strokeStyle = '#0f0';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);
    }
  }
}

function drawFallback(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  b: { type: number; color: string },
  px: number, py: number, pw: number, ph: number,
  d: { name: string },
): void {
  const c = gs.config.game.colors[b.color];
  ctx.fillStyle = c.dark;
  ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
  ctx.fillStyle = c.primary;
  ctx.fillRect(px + 4, py + 4, pw - 8, ph - 8);
  ctx.strokeStyle = c.light;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(d.name, px + pw / 2, py + ph / 2 + 3);
}
