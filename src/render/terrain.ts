import type { GameState } from '../state/game-state';
import { TileType } from '../types';
import { TILE_SIZE, MAP_W, MAP_H } from '../constants';

export function renderTerrain(ctx: CanvasRenderingContext2D, gs: GameState): void {
  const cw = ctx.canvas.width / gs.zoom;
  const ch = ctx.canvas.height / gs.zoom;
  const T = TILE_SIZE;
  const sx = Math.max(0, Math.floor(gs.cam.x / T));
  const sy = Math.max(0, Math.floor(gs.cam.y / T));
  const ex = Math.min(MAP_W, Math.ceil((gs.cam.x + cw) / T));
  const ey = Math.min(MAP_H, Math.ceil((gs.cam.y + ch) / T));
  for (let y = sy; y < ey; y++) {
    for (let x = sx; x < ex; x++) {
      const px = x * T - gs.cam.x;
      const py = y * T - gs.cam.y;
      const t = gs.map[y][x];
      if (t === TileType.Grass) {
        ctx.fillStyle = (x + y) % 2 ? '#4a7a2a' : '#4e7e2e';
        ctx.fillRect(px, py, T, T);
      } else if (t === TileType.Water) {
        const w = Math.sin(gs.frame * 0.05 + x * 0.5 + y * 0.3) * 10;
        ctx.fillStyle =
          'rgb(' +
          (40 + (w | 0)) +
          ',' +
          (80 + (w | 0)) +
          ',' +
          (160 + (w | 0)) +
          ')';
        ctx.fillRect(px, py, T, T);
      } else if (t === TileType.Forest) {
        ctx.fillStyle = '#3a6a1a';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#2d5a10';
        ctx.beginPath();
        ctx.arc(px + T / 2, py + T / 2, T * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a4a08';
        ctx.beginPath();
        ctx.arc(px + T / 2 - 3, py + T / 2 - 2, T * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (t === TileType.Gold) {
        ctx.fillStyle = '#8a7a3a';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#d4a832';
        ctx.fillRect(px + 4, py + 4, T - 8, T - 8);
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(px + 8, py + 8, T - 16, T - 16);
      } else if (t === TileType.Rock) {
        ctx.fillStyle = '#666';
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#888';
        ctx.fillRect(px + 4, py + 4, T - 8, T - 8);
      }
    }
  }
  if (gs.selectedTile) {
    const st = gs.selectedTile;
    const px = st.tx * T - gs.cam.x;
    const py = st.ty * T - gs.cam.y;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, T, T);
  }
}
