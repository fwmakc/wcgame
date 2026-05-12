import type { GameState } from '../state/game-state';
import type { FullConfig } from '../config/types';
import { saveToStorage, clearStorage, exportConfig } from '../config/loader';
import { t, setLocale } from '../i18n';

let onApplyCallback: (() => void) | null = null;

export function setOnApply(cb: () => void): void {
  onApplyCallback = cb;
}

let panelEl: HTMLElement | null = null;
let activeTab = 'game';

const TABS = ['game', 'units', 'buildings', 'resources', 'ai', 'controls'] as const;

function getLabels(section: string): Record<string, string> {
  if (section === 'game') {
    return {
      locale: 'Locale (en/ru)',
      tileSize: t('settings.tileSize'),
      mapW: t('settings.mapW'),
      mapH: t('settings.mapH'),
      cameraSpeed: t('settings.cameraSpeed'),
      separationDist: t('settings.separationDist'),
      separationForce: t('settings.separationForce'),
      attackCooldown: t('settings.attackCooldown'),
      gatherTime: t('settings.gatherTime'),
      returnDist: t('settings.returnDist'),
      maxGatherersPerTile: t('settings.maxGatherersPerTile'),
      zoomMin: t('settings.zoomMin'),
      zoomMax: t('settings.zoomMax'),
      zoomStep: t('settings.zoomStep'),
    };
  }
  if (section === 'ai') {
    return {
      tickInterval: t('ai.tickInterval'),
      maxBarracksPerTH: t('ai.maxBarracksPerTH'),
      barracksNearRadius: t('ai.barracksNearRadius'),
      maxBuildersPerSite: t('ai.maxBuildersPerSite'),
      barracksGuardRadius: t('ai.barracksGuardRadius'),
      minGuardsPerBarracks: t('ai.minGuardsPerBarracks'),
      thSearchRadius: t('ai.thSearchRadius'),
      buildSearchRadius: t('ai.buildSearchRadius'),
      farmSearchRadius: t('ai.farmSearchRadius'),
      resourceSearchRadius: t('ai.resourceSearchRadius'),
      attackMinArmy: t('ai.attackMinArmy'),
      attackStartFrame: t('ai.attackStartFrame'),
      attackAggroRange: t('ai.attackAggroRange'),
      attackPatrolRange: t('ai.attackPatrolRange'),
      peasantMin: t('ai.peasantMin'),
      militaryToPeasantRatio: t('ai.militaryToPeasantRatio'),
      peasantToMilitaryRatio: t('ai.peasantToMilitaryRatio'),
      trainQueueMax: t('ai.trainQueueMax'),
    };
  }
  if (section === 'controls') {
    return {
      cameraUp: t('controls.cameraUp'),
      cameraDown: t('controls.cameraDown'),
      cameraLeft: t('controls.cameraLeft'),
      cameraRight: t('controls.cameraRight'),
      cancel: t('controls.cancel'),
      dumpLog: t('controls.dumpLog'),
      settings: t('controls.settings'),
    };
  }
  return {};
}

function ensurePanel(): HTMLElement {
  if (panelEl) return panelEl;
  const el = document.createElement('div');
  el.id = 'settings-panel';
  el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:600px;max-height:80vh;background:#1a1a2e;color:#e0e0e0;border:1px solid #444;border-radius:8px;font-family:monospace;font-size:13px;z-index:1000;display:none;overflow:hidden;';
  document.body.appendChild(el);
  panelEl = el;
  return el;
}

function renderTabs(): string {
  const tabNames: Record<string, string> = {
    game: t('ui.game'), units: t('ui.units'), buildings: t('ui.buildings'),
    resources: t('ui.resources'), ai: t('ui.ai'), controls: t('ui.controls'),
  };
  return '<div style="display:flex;border-bottom:1px solid #444;">' +
    TABS.map((tab) =>
      '<button data-tab="' + tab + '" style="flex:1;padding:8px;background:' +
      (tab === activeTab ? '#2a2a4a' : 'transparent') +
      ';color:' + (tab === activeTab ? '#8af' : '#999') +
      ';border:none;cursor:pointer;font-family:inherit;font-size:12px;">' + (tabNames[tab] || tab.toUpperCase()) + '</button>'
    ).join('') +
    '</div>';
}

function renderSection(config: FullConfig, section: string): string {
  const data = config[section as keyof FullConfig];
  if (!data || typeof data !== 'object') return '<div style="padding:12px;color:#f88;">Unknown section</div>';

  const labels = getLabels(section);
  const entries = Object.entries(data as Record<string, unknown>);

  if (section === 'units' || section === 'buildings') {
    return renderEntitySection(data as unknown as Record<string, Record<string, unknown>>, section);
  }
  if (section === 'resources') {
    return renderResourcesSection(data as Record<string, unknown>);
  }

  let html = '<div style="padding:12px;overflow-y:auto;max-height:calc(80vh - 90px);">';
  for (const [key, val] of entries) {
    const label = labels[key] || key;
    if (key === 'locale') {
      const cur = String(val);
      html += '<div style="display:flex;align-items:center;margin-bottom:6px;">' +
        '<label style="width:180px;color:#aaa;">' + label + '</label>' +
        '<select data-section="' + section + '" data-key="' + key + '" ' +
        'style="flex:1;background:#0d0d1a;color:#e0e0e0;border:1px solid #444;padding:4px 8px;border-radius:4px;font-family:inherit;">' +
        '<option value="en"' + (cur === 'en' ? ' selected' : '') + '>English</option>' +
        '<option value="ru"' + (cur === 'ru' ? ' selected' : '') + '>Русский</option>' +
        '</select></div>';
    } else if (typeof val === 'number') {
      html += '<div style="display:flex;align-items:center;margin-bottom:6px;">' +
        '<label style="width:180px;color:#aaa;">' + label + '</label>' +
        '<input data-section="' + section + '" data-key="' + key + '" type="number" step="any" value="' + val + '" ' +
        'style="flex:1;background:#0d0d1a;color:#e0e0e0;border:1px solid #444;padding:4px 8px;border-radius:4px;font-family:inherit;" />' +
        '</div>';
    } else if (typeof val === 'string') {
      html += '<div style="display:flex;align-items:center;margin-bottom:6px;">' +
        '<label style="width:180px;color:#aaa;">' + label + '</label>' +
        '<input data-section="' + section + '" data-key="' + key + '" type="text" value="' + val + '" ' +
        'style="flex:1;background:#0d0d1a;color:#e0e0e0;border:1px solid #444;padding:4px 8px;border-radius:4px;font-family:inherit;" />' +
        '</div>';
    }
  }
  html += '</div>';
  return html;
}

function renderEntitySection(data: Record<string, Record<string, unknown>>, section: string): string {
  let html = '<div style="padding:12px;overflow-y:auto;max-height:calc(80vh - 90px);">';
  for (const [entityName, fields] of Object.entries(data)) {
    html += '<div style="margin-bottom:12px;padding:8px;background:#0d0d1a;border-radius:6px;">' +
      '<div style="color:#8af;font-weight:bold;margin-bottom:6px;">' + entityName + '</div>';
    for (const [key, val] of Object.entries(fields)) {
      if (key === 'name') continue;
      if (section === 'buildings' && key === 'produces') {
        html += '<div style="display:flex;align-items:center;margin-bottom:4px;">' +
          '<label style="width:160px;color:#aaa;">' + t('settings.produces') + '</label>' +
          '<span style="color:#8f8;">' + (val as string[]).join(', ') + '</span>' +
          '</div>';
        continue;
      }
      if (typeof val === 'number') {
        html += '<div style="display:flex;align-items:center;margin-bottom:4px;">' +
          '<label style="width:160px;color:#aaa;">' + key + '</label>' +
          '<input data-section="' + section + '" data-entity="' + entityName + '" data-key="' + key + '" type="number" step="any" value="' + val + '" ' +
          'style="flex:1;background:#111;color:#e0e0e0;border:1px solid #333;padding:3px 6px;border-radius:3px;font-family:inherit;" />' +
          '</div>';
      }
    }
    html += '</div>';
  }
  html += '</div>';
  return html;
}

function renderResourcesSection(data: Record<string, unknown>): string {
  let html = '<div style="padding:12px;overflow-y:auto;max-height:calc(80vh - 90px);">';
  for (const [tileKey, val] of Object.entries(data)) {
    const fields = val as Record<string, unknown>;
    html += '<div style="margin-bottom:12px;padding:8px;background:#0d0d1a;border-radius:6px;">' +
      '<div style="color:#fa8;font-weight:bold;margin-bottom:6px;">Tile Type: ' + tileKey + '</div>';
    for (const [key, v] of Object.entries(fields)) {
      if (typeof v === 'number') {
        html += '<div style="display:flex;align-items:center;margin-bottom:4px;">' +
          '<label style="width:160px;color:#aaa;">' + key + '</label>' +
          '<input data-section="resources" data-tile="' + tileKey + '" data-key="' + key + '" type="number" step="any" value="' + v + '" ' +
          'style="flex:1;background:#111;color:#e0e0e0;border:1px solid #333;padding:3px 6px;border-radius:3px;font-family:inherit;" />' +
          '</div>';
      } else if (typeof v === 'string') {
        html += '<div style="display:flex;align-items:center;margin-bottom:4px;">' +
          '<label style="width:160px;color:#aaa;">' + key + '</label>' +
          '<input data-section="resources" data-tile="' + tileKey + '" data-key="' + key + '" type="text" value="' + v + '" ' +
          'style="flex:1;background:#111;color:#e0e0e0;border:1px solid #333;padding:3px 6px;border-radius:3px;font-family:inherit;" />' +
          '</div>';
      }
    }
    html += '</div>';
  }
  html += '</div>';
  return html;
}

function renderFooter(): string {
  return '<div style="display:flex;gap:8px;padding:10px;border-top:1px solid #444;">' +
    '<button id="cfg-apply" style="flex:1;padding:6px;background:#2a4a2a;color:#8f8;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' + t('ui.apply') + '</button>' +
    '<button id="cfg-save" style="flex:1;padding:6px;background:#2a2a4a;color:#88f;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' + t('ui.save') + '</button>' +
    '<button id="cfg-reset" style="flex:1;padding:6px;background:#4a2a2a;color:#f88;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' + t('ui.reset') + '</button>' +
    '<button id="cfg-export" style="flex:1;padding:6px;background:#3a3a2a;color:#ff8;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' + t('ui.export') + '</button>' +
    '<button id="cfg-close" style="flex:1;padding:6px;background:#333;color:#aaa;border:none;border-radius:4px;cursor:pointer;font-family:inherit;">' + t('ui.close') + '</button>' +
    '</div>';
}

function applyFromInputs(gs: GameState): void {
  const panel = ensurePanel();
  const elements = panel.querySelectorAll('input[data-section], select[data-section]');
  for (const input of elements) {
    const el = input as HTMLInputElement;
    const section = el.dataset.section!;
    const entity = el.dataset.entity;
    const tile = el.dataset.tile;
    const key = el.dataset.key!;
    const sec = gs.config[section as keyof FullConfig] as Record<string, unknown>;
    if (entity) {
      const ent = sec[entity] as Record<string, unknown>;
      if (el.type === 'number') ent[key] = Number(el.value);
      else ent[key] = el.value;
    } else if (tile) {
      const t = sec[tile] as Record<string, unknown>;
      if (el.type === 'number') t[key] = Number(el.value);
      else t[key] = el.value;
    } else {
      if (el.type === 'number') sec[key] = Number(el.value);
      else sec[key] = el.value;
    }
  }
  if (gs.config.game.locale) {
    setLocale(gs.config.game.locale as 'en' | 'ru');
  }
  if (onApplyCallback) onApplyCallback();
}

function rebuildPanel(gs: GameState): void {
  const panel = ensurePanel();
  panel.innerHTML = renderTabs() + renderSection(gs.config, activeTab) + renderFooter();

  panel.querySelectorAll('button[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = (btn as HTMLElement).dataset.tab!;
      rebuildPanel(gs);
    });
  });

  const applyBtn = document.getElementById('cfg-apply');
  if (applyBtn) applyBtn.addEventListener('click', () => applyFromInputs(gs));

  const saveBtn = document.getElementById('cfg-save');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    applyFromInputs(gs);
    saveToStorage(gs.config);
  });

  const resetBtn = document.getElementById('cfg-reset');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    clearStorage();
    location.reload();
  });

  const exportBtn = document.getElementById('cfg-export');
  if (exportBtn) exportBtn.addEventListener('click', () => exportConfig(gs.config, activeTab));

  const closeBtn = document.getElementById('cfg-close');
  if (closeBtn) closeBtn.addEventListener('click', () => { gs.showSettings = false; });
}

export function renderSettings(gs: GameState): void {
  const panel = ensurePanel();
  if (gs.showSettings) {
    if (panel.style.display === 'none') rebuildPanel(gs);
    panel.style.display = 'block';
  } else {
    panel.style.display = 'none';
  }
}
