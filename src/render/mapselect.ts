import { t } from '../i18n';

export interface MapInfo {
  width: number;
  height: number;
  players: number;
}

export interface MapSelectState {
  availableMaps: string[];
  mapInfo: Record<string, MapInfo>;
  selectedMap: string | null;
  playerColor: string;
  aiColor: string;
  playerRace: string;
  aiRace: string;
  availableColors: string[];
  loading: boolean;
  error: string | null;
  show: boolean;
  onStart: (mapName: string | null, playerColor: string, aiColor: string, playerRace: string, aiRace: string) => void;
  onMapSelected?: (mapName: string) => void;
}

let panelEl: HTMLElement | null = null;
let state: MapSelectState | null = null;

function ensurePanel(): HTMLElement {
  if (panelEl) return panelEl;
  const el = document.createElement('div');
  el.id = 'mapselect-panel';
  el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:420px;background:#1a1a2e;color:#e0e0e0;border:1px solid #444;border-radius:8px;font-family:monospace;font-size:13px;z-index:1001;overflow:hidden;';
  document.body.appendChild(el);
  panelEl = el;
  return el;
}

function colorLabel(c: string): string {
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function rebuild(): void {
  if (!state || !state.show) {
    if (panelEl) panelEl.style.display = 'none';
    return;
  }
  const panel = ensurePanel();
  panel.style.display = 'block';

  let html = '<div style="padding:16px 20px;border-bottom:1px solid #444;text-align:center;">' +
    '<div style="font-size:18px;color:#ffd700;font-weight:bold;">' + t('ui.selectMap') + '</div></div>';

  if (state.loading) {
    html += '<div style="padding:20px;text-align:center;color:#888;">' + t('ui.loading') + '</div>';
  } else if (state.error) {
    html += '<div style="padding:20px;text-align:center;color:#f88;">' + state.error + '</div>';
  } else {
    html += '<div style="padding:12px;max-height:240px;overflow-y:auto;">';
    if (state.availableMaps.length === 0) {
      html += '<div style="padding:12px;text-align:center;color:#888;">' + t('ui.noMaps') + '</div>';
    } else {
      for (const name of state.availableMaps) {
        const isSelected = state.selectedMap === name;
        const info = state.mapInfo[name];
        const subtitle = info ? info.width + 'x' + info.height + ' \u00B7 ' + info.players + 'P' : '';
        html += '<button data-map="' + name + '" style="display:block;width:100%;padding:10px;margin-bottom:4px;background:' +
          (isSelected ? '#2a4a2a' : '#0d0d1a') + ';color:' + (isSelected ? '#8f8' : '#ccc') +
          ';border:1px solid ' + (isSelected ? '#4a8a4a' : '#333') +
          ';border-radius:4px;cursor:pointer;font-family:inherit;font-size:13px;text-align:left;">' +
          name.charAt(0).toUpperCase() + name.slice(1) +
          (subtitle ? '<span style="float:right;font-size:11px;color:#888;">' + subtitle + '</span>' : '') +
          '</button>';
      }
    }
    html += '</div>';

    html += '<div style="padding:12px;border-top:1px solid #444;display:flex;gap:12px;">';
    html += buildColorSelect('player', state.playerColor, state.availableColors);
    html += buildColorSelect('ai', state.aiColor, state.availableColors);
    html += '</div>';
  }

  html += '<div style="display:flex;gap:8px;padding:12px;border-top:1px solid #444;">' +
    '<button id="ms-random" style="flex:1;padding:8px;background:#2a2a4a;color:#88f;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' + t('ui.randomMap') + '</button>' +
    '<button id="ms-start" style="flex:1;padding:8px;background:#2a4a2a;color:#8f8;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' +
    t('ui.start') + '</button></div>';

  panel.innerHTML = html;

  panel.querySelectorAll('button[data-map]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state) {
        state.selectedMap = (btn as HTMLElement).dataset.map!;
        if (state.onMapSelected) state.onMapSelected(state.selectedMap);
        rebuild();
      }
    });
  });

  const playerSelect = document.getElementById('ms-color-player') as HTMLSelectElement | null;
  if (playerSelect) playerSelect.addEventListener('change', () => {
    if (state) {
      const s = state;
      s.playerColor = playerSelect.value;
      if (s.aiColor === s.playerColor) {
        s.aiColor = s.availableColors.find((c) => c !== s.playerColor) || s.availableColors[0];
      }
      rebuild();
    }
  });

  const aiSelect = document.getElementById('ms-color-ai') as HTMLSelectElement | null;
  if (aiSelect) aiSelect.addEventListener('change', () => {
    if (state) {
      const s = state;
      s.aiColor = aiSelect.value;
      if (s.playerColor === s.aiColor) {
        s.playerColor = s.availableColors.find((c) => c !== s.aiColor) || s.availableColors[0];
      }
      rebuild();
    }
  });

  const randomBtn = document.getElementById('ms-random');
  if (randomBtn) randomBtn.addEventListener('click', () => {
    if (state) state.onStart(null, state.playerColor, state.aiColor, state.playerRace, state.aiRace);
  });

  const startBtn = document.getElementById('ms-start');
  if (startBtn) startBtn.addEventListener('click', () => {
    if (state) state.onStart(state.selectedMap, state.playerColor, state.aiColor, state.playerRace, state.aiRace);
  });
}

function buildColorSelect(id: string, selected: string, colors: string[]): string {
  const label = id === 'player' ? t('ui.yourColor') : t('ui.aiColor');
  let html = '<div style="flex:1;">' +
    '<div style="font-size:11px;color:#888;margin-bottom:4px;">' + label + '</div>' +
    '<select id="ms-color-' + id + '" style="width:100%;padding:6px;background:#0d0d1a;color:#e0e0e0;border:1px solid #444;border-radius:4px;font-family:inherit;font-size:12px;">';
  for (const c of colors) {
    html += '<option value="' + c + '"' + (c === selected ? ' selected' : '') +
      ' style="color:' + c + '">' + colorLabel(c) + '</option>';
  }
  html += '</select></div>';
  return html;
}

export function showMapSelect(s: MapSelectState): void {
  state = s;
  state.show = true;
  rebuild();
}

export function updateMapSelect(s: MapSelectState): void {
  state = s;
  rebuild();
}

export function hideMapSelect(): void {
  if (state) state.show = false;
  if (panelEl) panelEl.style.display = 'none';
}
