import type { GameState } from '../state/game-state';
import type { Unit } from '../types';
import { UDEF, BDEF, UnitType, BuildingType, isWorker, RACE_BARRACKS, RACE_FARM, RACE_ADVANCED } from '../constants';
import { TileType } from '../types';
import { getFoodUsed, getFoodCap, isBuilt } from '../core/entities';
import { showMessage } from '../core/combat';
import { t, tf } from '../i18n';

let prevInfo = '';
let prevActions = '';
let ipInited = false;

function unitName(type: number): string {
  const names: Record<number, string> = {
    [UnitType.Peasant]: t('unit.Peasant'),
    [UnitType.Footman]: t('unit.Footman'),
    [UnitType.Archer]: t('unit.Archer'),
    [UnitType.Knight]: t('unit.Knight'),
    [UnitType.Peon]: t('unit.Peon'),
    [UnitType.Grunt]: t('unit.Grunt'),
    [UnitType.Spearman]: t('unit.Spearman'),
    [UnitType.Raider]: t('unit.Raider'),
  };
  return names[type] || UDEF[type].name;
}

function buildingName(type: number): string {
  const names: Record<number, string> = {
    [BuildingType.TownHall]: t('building.TownHall'),
    [BuildingType.Barracks]: t('building.Barracks'),
    [BuildingType.Farm]: t('building.Farm'),
    [BuildingType.Stables]: t('building.Stables'),
    [BuildingType.GreatHall]: t('building.GreatHall'),
    [BuildingType.OrcBarracks]: t('building.OrcBarracks'),
    [BuildingType.PigFarm]: t('building.PigFarm'),
    [BuildingType.Beastiary]: t('building.Beastiary'),
  };
  return names[type] || BDEF[type].name;
}

export function updateUI(gs: GameState): void {
  const player = gs.players[gs.playerColor];
  document.getElementById('rg')!.textContent = String(player.gold);
  document.getElementById('rw')!.textContent = String(player.wood);
  document.getElementById('rf')!.textContent =
    getFoodUsed(gs, gs.playerColor) + '/' + getFoodCap(gs, gs.playerColor);

  const ip = document.getElementById('ip')!;
  const ap = document.getElementById('ap')!;

  if (!ipInited) {
    ipInited = true;
    ip.addEventListener('click', function (e) {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-qi]');
      if (!el) return;
      const sel = gs.selected.length === 1 ? gs.selected[0] : null;
      if (!sel || !('queue' in sel)) return;
      const idx = Number(el.dataset.qi);
      if (idx < 0 || idx >= sel.queue.length) return;
      const removed = sel.queue.splice(idx, 1)[0];
      const ud = UDEF[removed];
      player.gold += ud.costGold;
      player.wood += ud.costWood;
      if (idx === 0) sel.trainTime = 0;
    });
  }

  let info = '';
  let actions = '';

  if (gs.selected.length === 1) {
    const s = gs.selected[0];
    if ('queue' in s) {
      const bname = buildingName(s.type);
      const d = BDEF[s.type];
      const built = isBuilt(s);
      info = '<h3>' + bname + '</h3><p>HP: ' + Math.ceil(s.hp) + '/' + s.maxHp + '</p>';
      if (!built) {
        const pct = Math.floor((s.buildProgress / d.buildTime) * 100);
        info += '<p>' + t('ui.building') + ': ' + pct + '%</p>';
      }
      if (built && s.queue.length > 0) {
        info += '<div class="q">';
        for (let qi = 0; qi < s.queue.length; qi++) {
          const uname = unitName(s.queue[qi]);
          info += '<div class="qi' + (qi === 0 ? ' active' : '') + '" data-qi="' + qi + '"><span class="qp" data-qprog></span><span data-qname>' + uname + '</span></div>';
        }
        info += '</div>';
      }
      if (built) {
        for (const ut of d.produces) {
          const ud = UDEF[ut];
          actions +=
            '<button class="btn" data-train="' + ut + '"' +
            (player.gold < ud.costGold || player.wood < ud.costWood || getFoodUsed(gs, gs.playerColor) >= getFoodCap(gs, gs.playerColor) ? ' disabled' : '') +
            '>' + unitName(ut) + ' (' + ud.costGold + 'g' + (ud.costWood ? ',' + ud.costWood + 'w' : '') + ')</button>';
        }
        actions += '<button class="btn cancel-btn" data-cancel' +
          (s.queue.length === 0 ? ' disabled' : '') + '>' + t('ui.cancel') + '</button>';
        actions += '<button class="btn cancel-btn" data-cancel-all' +
          (s.queue.length === 0 ? ' disabled' : '') + '>' + t('ui.cancelAll') + '</button>';
      } else {
        actions += '<button class="btn cancel-btn" data-cancel-build>' + t('ui.cancelBuild') + '</button>';
      }
    } else {
      const d = UDEF[s.type];
      info =
        '<h3>' + unitName(s.type) + '</h3><p>HP: ' + Math.ceil(s.hp) + '/' + s.maxHp + '</p><p>State: ' + s.state + '</p>';
      if (s.carrying) {
        info += '<p>Carrying: ' + s.carrying + ' ' + s.carryAmt + '</p>';
      }
      if (isWorker(s.type) && s.color === gs.playerColor) {
        const raceBuildings = [RACE_BARRACKS[gs.playerRace], RACE_FARM[gs.playerRace], RACE_ADVANCED[gs.playerRace]];
        for (const bt of raceBuildings) {
          const bd = BDEF[bt];
          actions +=
            '<button class="btn" data-build="' + bt + '"' +
            (player.gold < bd.costGold || player.wood < bd.costWood ? ' disabled' : '') +
            '>' + t('ui.building') + ' ' + buildingName(bt) + ' (' + bd.costGold + 'g' + (bd.costWood ? ',' + bd.costWood + 'w' : '') + ')</button>';
        }
      }
    }
  } else if (gs.selectedTile) {
    const st = gs.selectedTile;
    const tile = gs.map[st.ty]?.[st.tx];
    info = '<h3>Tile (' + st.tx + ', ' + st.ty + ')</h3>';
    if (tile === TileType.Forest) {
      info += '<p>' + t('tile.forest') + '</p><p>' + t('tile.wood') + ': ' + gs.woodAmount[st.ty][st.tx] + '</p>';
    } else if (tile === TileType.Gold) {
      info += '<p>' + t('tile.goldMine') + '</p><p>' + t('tile.gold') + ': ' + gs.goldAmount[st.ty][st.tx] + '</p>';
    }
  } else if (gs.selected.length > 1) {
    const allPeasants = gs.selected.every(
      (s) => 'x' in s && isWorker((s as Unit).type) && (s as Unit).color === gs.playerColor,
    );
    info = '<h3>Selected: ' + gs.selected.length + '</h3>';
    if (allPeasants) {
      const raceBuildings = [RACE_BARRACKS[gs.playerRace], RACE_FARM[gs.playerRace], RACE_ADVANCED[gs.playerRace]];
      for (const bt of raceBuildings) {
        const bd = BDEF[bt];
        actions +=
          '<button class="btn" data-build="' + bt + '"' +
          (player.gold < bd.costGold || player.wood < bd.costWood ? ' disabled' : '') +
          '>' + t('ui.building') + ' ' + buildingName(bt) + ' (' + bd.costGold + 'g' + (bd.costWood ? ',' + bd.costWood + 'w' : '') + ')</button>';
      }
    }
  } else {
    info = '<h3>WarCraft 2</h3><p>' + tf('ui.clickToPlace', '...') + '</p>';
  }

  if (info !== prevInfo) {
    ip.innerHTML = info;
    prevInfo = info;
  }
  if (gs.selected.length === 1) {
    const s = gs.selected[0];
    if ('queue' in s && s.queue.length > 0) {
      const progEl = ip.querySelector<HTMLElement>('[data-qprog]');
      if (progEl) {
        const pct = Math.floor((s.trainTime / UDEF[s.queue[0]].trainTime) * 100);
        progEl.style.width = pct + '%';
      }
    }
  }
  if (actions !== prevActions) {
    ap.innerHTML = actions;
    prevActions = actions;
    const s = gs.selected.length === 1 ? gs.selected[0] : null;
    for (const btn of ap.querySelectorAll<HTMLButtonElement>('[data-train]')) {
      const ut = Number(btn.dataset.train);
      btn.onclick = function () {
        if (!s || !('queue' in s)) return;
        const ud = UDEF[ut];
        if (player.gold >= ud.costGold && player.wood >= ud.costWood && getFoodUsed(gs, gs.playerColor) < getFoodCap(gs, gs.playerColor)) {
          player.gold -= ud.costGold;
          player.wood -= ud.costWood;
          s.queue.push(ut);
        }
      };
    }
    for (const btn of ap.querySelectorAll<HTMLButtonElement>('[data-build]')) {
      const bt = Number(btn.dataset.build);
      btn.onclick = function () {
        const bd = BDEF[bt];
        if (player.gold >= bd.costGold && player.wood >= bd.costWood) {
          gs.buildMode = bt;
          showMessage(gs, tf('ui.clickToPlace', buildingName(bt)));
        }
      };
    }
    for (const btn of ap.querySelectorAll<HTMLButtonElement>('[data-cancel]')) {
      btn.onclick = function () {
        if (!s || !('queue' in s) || s.queue.length === 0) return;
        const last = s.queue.pop()!;
        const ud = UDEF[last];
        player.gold += ud.costGold;
        player.wood += ud.costWood;
        if (s.queue.length === 0) s.trainTime = 0;
      };
    }
    for (const btn of ap.querySelectorAll<HTMLButtonElement>('[data-cancel-all]')) {
      btn.onclick = function () {
        if (!s || !('queue' in s)) return;
        while (s.queue.length > 0) {
          const ut = s.queue.pop()!;
          player.gold += UDEF[ut].costGold;
          player.wood += UDEF[ut].costWood;
        }
        s.trainTime = 0;
      };
    }
    for (const btn of ap.querySelectorAll<HTMLButtonElement>('[data-cancel-build]')) {
      btn.onclick = function () {
        if (!s || !('queue' in s)) return;
        const bd = BDEF[s.type];
        player.gold += bd.costGold;
        player.wood += bd.costWood;
        s.hp = 0;
      };
    }
  }
}
