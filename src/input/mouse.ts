import type { GameState } from '../state/game-state';
import type { Unit, Building } from '../types';
import { TileType } from '../types';
import { TILE_SIZE, MAP_W, MAP_H, BDEF, isWorker } from '../constants';
import { dist, tileAt, inBounds, tileBlocked } from '../map/utils';
import { issueCommand } from '../core/combat';
import { placeBuilding, isBuilt } from '../core/entities';

export function initMouseHandlers(
  gc: HTMLCanvasElement,
  mm: HTMLCanvasElement,
  gs: GameState,
): void {
  gc.addEventListener('mousedown', function (e: MouseEvent): void {
    if (gs.gameOver) return;
    const rect = gc.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = mx / gs.zoom + gs.cam.x;
    const wy = my / gs.zoom + gs.cam.y;
    gs.mouseWorld = { x: wx, y: wy };

    if (e.button === 0) {
      if (gs.buildMode !== null) {
        const mt = tileAt(wx, wy);
        const d = BDEF[gs.buildMode];
        let canPlace = true;
        for (let dy = 0; dy < d.height; dy++) {
          for (let dx = 0; dx < d.width; dx++) {
            if (
              !inBounds(mt.x + dx, mt.y + dy) ||
              tileBlocked(gs.map, mt.x + dx, mt.y + dy, gs.buildings)
            ) {
              canPlace = false;
            }
          }
        }
        if (canPlace && gs.players[gs.playerColor].gold >= d.costGold && gs.players[gs.playerColor].wood >= d.costWood) {
          const nb = placeBuilding(gs, gs.buildMode, gs.playerColor, mt.x, mt.y);
          gs.players[gs.playerColor].gold -= d.costGold;
          gs.players[gs.playerColor].wood -= d.costWood;
          gs.buildMode = null;
          if (nb) {
            for (const s of gs.selected) {
              if ('x' in s) {
                const u = s as Unit;
                if (u.hp > 0 && u.color === gs.playerColor && isWorker(u.type)) {
                  issueCommand(gs, u, { type: 'build', target: nb });
                }
              }
            }
          }
        }
        return;
      }
      gs.selectionBox = { x1: wx, y1: wy, x2: wx, y2: wy };
    } else if (e.button === 2) {
      gs.buildMode = null;
      let clickedUnit: Unit | null = null;
      for (const u of gs.units) {
        if (u.hp <= 0) continue;
        if (dist({ x: wx, y: wy }, { x: u.x, y: u.y }) < 12) {
          clickedUnit = u;
          break;
        }
      }
      let clickedBuilding: Building | null = null;
      if (!clickedUnit) {
        const mt = tileAt(wx, wy);
        for (const b of gs.buildings) {
          if (b.hp <= 0) continue;
          const d = BDEF[b.type];
          if (
            mt.x >= b.tx &&
            mt.x < b.tx + d.width &&
            mt.y >= b.ty &&
            mt.y < b.ty + d.height
          ) {
            clickedBuilding = b;
            break;
          }
        }
      }
      for (const s of gs.selected) {
        if ('x' in s) {
          const u = s as Unit;
          if (u.hp <= 0 || u.color !== gs.playerColor) continue;
          if (clickedUnit && clickedUnit.color !== gs.playerColor) {
          } else if (clickedBuilding && clickedBuilding.color !== gs.playerColor) {
            issueCommand(gs, u, { type: 'attack', target: clickedBuilding });
          } else if (clickedBuilding && !isBuilt(clickedBuilding) && isWorker(u.type)) {
            issueCommand(gs, u, { type: 'build', target: clickedBuilding });
          } else {
            const mt = tileAt(wx, wy);
            const tile = gs.map[mt.ty] && gs.map[mt.ty][mt.tx];
            if (
              isWorker(u.type) &&
              (tile === TileType.Gold || tile === TileType.Forest)
            ) {
              issueCommand(gs, u, { type: 'gather', tx: mt.tx, ty: mt.ty });
            } else {
              issueCommand(gs, u, { type: 'move', px: wx, py: wy });
            }
          }
        }
      }
    }
  });

  gc.addEventListener('mousemove', function (e: MouseEvent): void {
    const rect = gc.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = mx / gs.zoom + gs.cam.x;
    const wy = my / gs.zoom + gs.cam.y;
    gs.mouseWorld = { x: wx, y: wy };
    if (gs.selectionBox) {
      gs.selectionBox.x2 = wx;
      gs.selectionBox.y2 = wy;
    }
  });

  gc.addEventListener('mouseup', function (e: MouseEvent): void {
    if (e.button === 0 && gs.selectionBox) {
      const x1 = Math.min(gs.selectionBox.x1, gs.selectionBox.x2);
      const y1 = Math.min(gs.selectionBox.y1, gs.selectionBox.y2);
      const x2 = Math.max(gs.selectionBox.x1, gs.selectionBox.x2);
      const y2 = Math.max(gs.selectionBox.y1, gs.selectionBox.y2);
      const boxW = x2 - x1;
      const boxH = y2 - y1;
      gs.selected = [];
      gs.selectedTile = null;
      if (boxW < 5 && boxH < 5) {
        const wx = x1;
        const wy = y1;
        const mt = tileAt(wx, wy);
        const tile = gs.map[mt.ty]?.[mt.tx];
        if (tile === TileType.Forest || tile === TileType.Gold) {
          gs.selectedTile = mt;
        } else {
          let found = false;
          for (const u of gs.units) {
            if (u.hp <= 0 || u.color !== gs.playerColor) continue;
            if (dist({ x: wx, y: wy }, { x: u.x, y: u.y }) < 12) {
              gs.selected = [u];
              found = true;
              break;
            }
          }
          if (!found) {
            for (const b of gs.buildings) {
              if (b.hp <= 0 || b.color !== gs.playerColor) continue;
              const d = BDEF[b.type];
              if (
                mt.x >= b.tx &&
                mt.x < b.tx + d.width &&
                mt.y >= b.ty &&
                mt.y < b.ty + d.height
              ) {
                gs.selected = [b];
                break;
              }
            }
          }
        }
      } else {
        for (const u of gs.units) {
          if (u.hp <= 0 || u.color !== gs.playerColor) continue;
          if (u.x >= x1 && u.x <= x2 && u.y >= y1 && u.y <= y2) {
            gs.selected.push(u);
          }
        }
      }
      gs.selectionBox = null;
    }
  });

  gc.addEventListener('contextmenu', function (e: MouseEvent): void {
    e.preventDefault();
  });

  gc.addEventListener('dblclick', function (e: MouseEvent): void {
    if (gs.gameOver) return;
    const rect = gc.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = mx / gs.zoom + gs.cam.x;
    const wy = my / gs.zoom + gs.cam.y;

    let clickedUnit: Unit | null = null;
    for (const u of gs.units) {
      if (u.hp <= 0 || u.color !== gs.playerColor) continue;
      if (dist({ x: wx, y: wy }, { x: u.x, y: u.y }) < 12) {
        clickedUnit = u;
        break;
      }
    }

    if (clickedUnit) {
      const type = clickedUnit.type;
      const vl = gs.cam.x;
      const vt = gs.cam.y;
      const vr = vl + gc.width / gs.zoom;
      const vb = vt + gc.height / gs.zoom;
      gs.selected = gs.units.filter((u) =>
        u.hp > 0 && u.color === gs.playerColor && u.type === type &&
        u.x >= vl && u.x <= vr && u.y >= vt && u.y <= vb,
      );
    } else {
      gs.cam.x = wx - gc.width / gs.zoom / 2;
      gs.cam.y = wy - gc.height / gs.zoom / 2;
    }
  });

  let mmDrag = false;
  const mmMove = (mx: number, my: number): void => {
    const vw = gc.width / gs.zoom;
    const vh = gc.height / gs.zoom;
    gs.cam.x = (mx / mm.width) * MAP_W * TILE_SIZE - vw / 2;
    gs.cam.y = (my / mm.height) * MAP_H * TILE_SIZE - vh / 2;
    gs.cam.x = Math.max(
      0,
      Math.min(MAP_W * TILE_SIZE - vw, gs.cam.x),
    );
    gs.cam.y = Math.max(
      0,
      Math.min(MAP_H * TILE_SIZE - vh, gs.cam.y),
    );
  };

  mm.addEventListener('mousedown', function (e: MouseEvent): void {
    mmDrag = true;
    const rect = mm.getBoundingClientRect();
    mmMove(e.clientX - rect.left, e.clientY - rect.top);
  });

  mm.addEventListener('mousemove', function (e: MouseEvent): void {
    if (!mmDrag) return;
    const rect = mm.getBoundingClientRect();
    mmMove(e.clientX - rect.left, e.clientY - rect.top);
  });

  window.addEventListener('mouseup', function (): void {
    mmDrag = false;
  });

  gc.addEventListener('wheel', function (e: WheelEvent): void {
    e.preventDefault();
    const oldZoom = gs.zoom;
    const step = gs.config.game.zoomStep;
    const delta = e.deltaY > 0 ? (1 - step) : (1 + step);
    const { zoomMin, zoomMax } = gs.config.game;
    gs.zoom = Math.max(zoomMin, Math.min(zoomMax, gs.zoom * delta));
    const rect = gc.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = mx / oldZoom + gs.cam.x;
    const wy = my / oldZoom + gs.cam.y;
    gs.cam.x = wx - mx / gs.zoom;
    gs.cam.y = wy - my / gs.zoom;
    const vw = gc.width / gs.zoom;
    const vh = gc.height / gs.zoom;
    gs.cam.x = Math.max(0, Math.min(MAP_W * TILE_SIZE - vw, gs.cam.x));
    gs.cam.y = Math.max(0, Math.min(MAP_H * TILE_SIZE - vh, gs.cam.y));
  }, { passive: false });
}
