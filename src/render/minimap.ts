import type { GameState } from '../state/game-state';
import { TileType } from '../types';
import { TILE_SIZE, MAP_W, MAP_H, BDEF } from '../constants';

export function renderMinimap(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  canvasWidth: number,
  canvasHeight: number,
): void {
  const mw = ctx.canvas.width;
  const mh = ctx.canvas.height;
  const sx = mw / MAP_W;
  const sy = mh / MAP_H;
  const T = TILE_SIZE;
  ctx.fillStyle = '#222';
  ctx.fillRect(0, 0, mw, mh);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = gs.map[y][x];
      if (t === TileType.Grass) ctx.fillStyle = '#4a7a2a';
      else if (t === TileType.Water) ctx.fillStyle = '#3366aa';
      else if (t === TileType.Forest) ctx.fillStyle = '#2d5a10';
      else if (t === TileType.Gold) ctx.fillStyle = '#d4a832';
      else ctx.fillStyle = '#666';
      ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
    }
  }
  for (const b of gs.buildings) {
    if (b.hp <= 0) continue;
    const d = BDEF[b.type];
    ctx.fillStyle = gs.config.game.colors[b.color]?.minimap || '#888';
    ctx.fillRect(b.tx * sx, b.ty * sy, d.width * sx, d.height * sy);
  }
  for (const u of gs.units) {
    if (u.hp <= 0) continue;
    ctx.fillStyle = gs.config.game.colors[u.color]?.minimap || '#888';
    ctx.fillRect((u.x / T) * sx - 1, (u.y / T) * sy - 1, 3, 3);
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    (gs.cam.x / T) * sx,
    (gs.cam.y / T) * sy,
    (canvasWidth / gs.zoom / T) * sx,
    (canvasHeight / gs.zoom / T) * sy,
  );
}
