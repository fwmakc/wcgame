import type { GameState } from './state/game-state';
import { createGameState } from './state/game-state';
import { generateMap, generateWoodAmount, generateGoldAmount } from './map/generate';
import { placeBuilding, spawnUnit } from './core/entities';
import { updateUnit, updateBuildings, removeDead, separation } from './core/combat';
import { updateAI, assignNewUnit } from './ai/strategy';
import { renderTerrain } from './render/terrain';
import { renderBuildings } from './render/buildings';
import { renderUnits } from './render/units';
import { updateUI } from './render/ui';
import { renderMinimap } from './render/minimap';
import { initMouseHandlers } from './input/mouse';
import { initKeyboardHandlers } from './input/keyboard';
import { renderSettings, setOnApply } from './render/settings';
import { showMapSelect, updateMapSelect, hideMapSelect } from './render/mapselect';
import type { MapSelectState } from './render/mapselect';
import { fetchMapList, fetchMap, loadMapFromJSON } from './map/loader';
import type { MapPlayer } from './types';
import {
  TILE_SIZE,
  MAP_W,
  MAP_H,
  BDEF,
  RACE_WORKER,
  RACE_TOWNHALL,
  isWorker,
} from './constants';
import { tileAt, inBounds, tileBlocked } from './map/utils';
import { loadConfigs } from './config/loader';
import { loadSprites } from './render/sprites';
import { setLocale, detectLocale, t } from './i18n';

const gc = document.getElementById('gc') as HTMLCanvasElement;
const cx = gc.getContext('2d')!;
const mm = document.getElementById('mm') as HTMLCanvasElement;
const mx = mm.getContext('2d')!;
const vp = document.getElementById('viewport')!;

let gs: GameState;

function updateTopBar(): void {
  const rg = document.getElementById('rg');
  const rw = document.getElementById('rw');
  const rf = document.getElementById('rf');
  const hint = document.getElementById('hint');
  if (rg) rg.parentElement!.childNodes[0].textContent = t('res.gold') + ': ';
  if (rw) rw.parentElement!.childNodes[0].textContent = t('res.wood') + ': ';
  if (rf) rf.parentElement!.childNodes[0].textContent = t('res.food') + ': ';
  if (hint) hint.textContent = t('hint.controls');
}

function clampCam(gs: GameState): void {
  const vw = gc.width / gs.zoom;
  const vh = gc.height / gs.zoom;
  gs.cam.x = Math.max(0, Math.min(MAP_W * TILE_SIZE - vw, gs.cam.x));
  gs.cam.y = Math.max(0, Math.min(MAP_H * TILE_SIZE - vh, gs.cam.y));
}

function resize(): void {
  gc.width = vp.clientWidth;
  gc.height = vp.clientHeight;
}

function initGameWithPlayers(players: MapPlayer[], humanColor: string, aiColor: string): void {
  for (const p of players) {
    const [thx, thy] = p.townHall;
    const th = placeBuilding(gs, RACE_TOWNHALL[p.race], p.color, thx, thy, true);
    if (!th) {
      console.error('Cannot place Town Hall for ' + p.color + ' at (' + thx + ',' + thy + ')');
      continue;
    }
    gs.players[p.color] = { gold: 1000, wood: 500 };
    for (let i = 0; i < p.peasants; i++) {
      spawnUnit(gs, RACE_WORKER[p.race], p.color, th.tx, th.ty, 3, 3);
    }
    if (p.color === humanColor) {
      gs.playerColor = p.color;
      gs.playerRace = p.race;
      gs.cam.x = th.tx * TILE_SIZE - gc.width / 2 + TILE_SIZE * 1.5;
      gs.cam.y = th.ty * TILE_SIZE - gc.height / 2 + TILE_SIZE * 1.5;
      clampCam(gs);
    } else if (p.color === aiColor) {
      gs.aiColor = p.color;
      gs.aiRace = p.race;
    }
  }
}

function startRandomMap(playerColor: string, aiColor: string, playerRace: string, aiRace: string): void {
  gs.map = generateMap();
  gs.woodAmount = generateWoodAmount(gs.map);
  gs.goldAmount = generateGoldAmount(gs.map);
  initGameWithPlayers([
    { color: playerColor, race: playerRace, townHall: [6, 42], peasants: 3 },
    { color: aiColor, race: aiRace, townHall: [38, 7], peasants: 3 },
  ], playerColor, aiColor);
  gs.gameStarted = true;
  hideMapSelect();
}

async function startMap(mapName: string, playerColor: string, aiColor: string, playerRace: string, aiRace: string): Promise<void> {
  const mapFile = await fetchMap(mapName);
  if (!mapFile) {
    console.error('Failed to load map: ' + mapName);
    startRandomMap(playerColor, aiColor, playerRace, aiRace);
    return;
  }
  const loaded = loadMapFromJSON(mapFile);
  gs.map = loaded.map;
  gs.woodAmount = loaded.woodAmount;
  gs.goldAmount = loaded.goldAmount;
  initGameWithPlayers(loaded.players, playerColor, aiColor);
  gs.gameStarted = true;
  hideMapSelect();
}

function render(): void {
  const cw = gc.width;
  const ch = gc.height;
  cx.fillStyle = '#222';
  cx.fillRect(0, 0, cw, ch);
  if (!gs.gameStarted) return;
  cx.save();
  cx.scale(gs.zoom, gs.zoom);
  renderTerrain(cx, gs);
  renderBuildings(cx, gs);
  renderUnits(cx, gs);
  if (gs.buildMode !== null) {
    const mt = tileAt(gs.mouseWorld.x, gs.mouseWorld.y);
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
    const px = mt.x * TILE_SIZE - gs.cam.x;
    const py = mt.y * TILE_SIZE - gs.cam.y;
    cx.fillStyle = canPlace ? 'rgba(0,255,0,0.3)' : 'rgba(255,0,0,0.3)';
    cx.fillRect(px, py, d.width * TILE_SIZE, d.height * TILE_SIZE);
    cx.strokeStyle = canPlace ? '#0f0' : '#f00';
    cx.lineWidth = 2;
    cx.strokeRect(px, py, d.width * TILE_SIZE, d.height * TILE_SIZE);
  }
  if (gs.selectionBox) {
    cx.strokeStyle = '#0f0';
    cx.lineWidth = 1;
    cx.setLineDash([4, 4]);
    cx.strokeRect(
      gs.selectionBox.x1 - gs.cam.x,
      gs.selectionBox.y1 - gs.cam.y,
      gs.selectionBox.x2 - gs.selectionBox.x1,
      gs.selectionBox.y2 - gs.selectionBox.y1,
    );
    cx.setLineDash([]);
    cx.fillStyle = 'rgba(0,255,0,0.1)';
    cx.fillRect(
      gs.selectionBox.x1 - gs.cam.x,
      gs.selectionBox.y1 - gs.cam.y,
      gs.selectionBox.x2 - gs.selectionBox.x1,
      gs.selectionBox.y2 - gs.selectionBox.y1,
    );
  }
  cx.restore();
}

function gameLoop(): void {
  if (gs.gameStarted && !gs.gameOver && !gs.showSettings) {
    const ctrl = gs.config.controls;
    const cs = gs.config.game.cameraSpeed;
    if (gs.keys[ctrl.cameraUp] || gs.keys['ArrowUp']) gs.cam.y -= cs;
    if (gs.keys[ctrl.cameraDown] || gs.keys['ArrowDown']) gs.cam.y += cs;
    if (gs.keys[ctrl.cameraLeft] || gs.keys['ArrowLeft']) gs.cam.x -= cs;
    if (gs.keys[ctrl.cameraRight] || gs.keys['ArrowRight']) gs.cam.x += cs;
    clampCam(gs);
    for (const u of gs.units) updateUnit(gs, u);
    const prevLen = gs.units.length;
    updateBuildings(gs);
    for (let i = prevLen; i < gs.units.length; i++) {
      const u = gs.units[i];
      if (u.color === gs.aiColor) assignNewUnit(gs, u);
    }
    separation(gs);
    removeDead(gs);
    updateAI(gs);
    gs.frame++;
  }
  render();
  if (gs.gameStarted) {
    renderMinimap(mx, gs, gc.width, gc.height);
    updateUI(gs);
  }
  renderSettings(gs);
  const msgEl = document.getElementById('msg')!;
  if (gs.messageTimer > 0) {
    gs.messageTimer--;
    msgEl.textContent = gs.message;
    msgEl.style.opacity =
      gs.messageTimer > 30 ? '1' : String(gs.messageTimer / 30);
  } else {
    msgEl.style.opacity = '0';
  }
  requestAnimationFrame(gameLoop);
}

async function main(): Promise<void> {
  const config = await loadConfigs();
  setLocale((config.game.locale as 'en' | 'ru') || detectLocale());
  gs = createGameState(config);
  gs.sprites = await loadSprites(config);
  updateTopBar();
  setOnApply(updateTopBar);
  window.addEventListener('resize', resize);
  resize();
  initMouseHandlers(gc, mm, gs);
  initKeyboardHandlers(gs);
  gameLoop();

  const mapList = await fetchMapList();
  if (mapList === null) {
    startRandomMap('red', 'blue', 'human', 'orc');
    return;
  }

  const allColors = Object.keys(gs.config.game.colors);
  const defaultPlayerColor = 'red';
  const defaultAiColor = 'blue';
  const defaultPlayerRace = 'human';
  const defaultAiRace = 'orc';
  const mapNames = Object.keys(mapList);

  const onSelect = (mapName: string | null, playerColor: string, aiColor: string, playerRace: string, aiRace: string) => {
    if (mapName === null) {
      startRandomMap(playerColor, aiColor, playerRace, aiRace);
    } else {
      startMap(mapName, playerColor, aiColor, playerRace, aiRace);
    }
  };

  const mapInfo: Record<string, { width: number; height: number; players: number }> = {};
  for (const [name, info] of Object.entries(mapList)) {
    mapInfo[name] = { width: info.width, height: info.height, players: info.players };
  }

  const ms: MapSelectState = {
    availableMaps: mapNames,
    mapInfo,
    selectedMap: null,
    playerColor: defaultPlayerColor,
    aiColor: defaultAiColor,
    playerRace: defaultPlayerRace,
    aiRace: defaultAiRace,
    availableColors: allColors,
    loading: false,
    error: null,
    show: true,
    onStart: onSelect,
    onMapSelected: async (mapName: string) => {
      const mapFile = await fetchMap(mapName);
      if (mapFile) {
        const loaded = loadMapFromJSON(mapFile);
        const mapColors = loaded.players.map((p) => p.color);
        ms.availableColors = mapColors.length > 0 ? mapColors : allColors;
        if (!mapColors.includes(ms.playerColor)) ms.playerColor = mapColors[0] || defaultPlayerColor;
        if (!mapColors.includes(ms.aiColor) || ms.aiColor === ms.playerColor) {
          ms.aiColor = mapColors.find((c) => c !== ms.playerColor) || mapColors[1] || defaultAiColor;
        }
        updateMapSelect(ms);
      }
    },
  };
  gs.mapSelect = ms;
  showMapSelect(ms);
}

main();
