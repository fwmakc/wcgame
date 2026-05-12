import type { GameState } from '../state/game-state';
import { TILE_SIZE, UDEF, GATHER_TIME, isWorker } from '../constants';

export function renderUnits(ctx: CanvasRenderingContext2D, gs: GameState): void {
  const cw = ctx.canvas.width / gs.zoom;
  const ch = ctx.canvas.height / gs.zoom;
  const T = TILE_SIZE;
  const sorted = [...gs.units].sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    if (u.hp <= 0) continue;
    const px = u.x - gs.cam.x;
    const py = u.y - gs.cam.y;
    if (px < -T || py < -T || px > cw + T || py > ch + T) continue;
    const isSel = gs.selected.includes(u);
    const r = isWorker(u.type) ? 8 : 10;
    if (isSel) {
      ctx.strokeStyle = '#0f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    const c = gs.config.game.colors[u.color];
    ctx.fillStyle = c.primary;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.arc(px - 1, py - 1, r - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      UDEF[u.type].name.charAt(0),
      px,
      py + 3,
    );
    if (u.carrying) {
      ctx.fillStyle = u.carrying === 'gold' ? '#ffd700' : '#8b6914';
      ctx.fillRect(px - 3, py - r - 6, 6, 4);
    }
    if (u.state === 'gathering') {
      const prog = 1 - u.gatherT / GATHER_TIME;
      ctx.fillStyle = 'rgba(255,255,0,0.6)';
      ctx.fillRect(px - 8, py - r - 10, 16 * prog, 3);
    }
    if (u.hp < u.maxHp) {
      const bw = 16;
      ctx.fillStyle = '#600';
      ctx.fillRect(px - bw / 2, py - r - 4, bw, 2);
      ctx.fillStyle = '#0f0';
      ctx.fillRect(px - bw / 2, py - r - 4, bw * (u.hp / u.maxHp), 2);
    }
  }
}
