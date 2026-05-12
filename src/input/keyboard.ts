import type { GameState } from '../state/game-state';
import { dumpLog, copyLog } from '../core/log';

export function initKeyboardHandlers(gs: GameState): void {
  document.addEventListener('keydown', function (e: KeyboardEvent): void {
    gs.keys[e.code] = true;
    const ctrl = gs.config.controls;
    if (e.code === ctrl.cancel && !gs.showSettings) gs.buildMode = null;
    if (e.code === ctrl.settings) {
      gs.showSettings = !gs.showSettings;
      e.preventDefault();
    }
    if (e.code === 'KeyL' && e.ctrlKey && e.shiftKey) {
      e.preventDefault();
      copyLog();
    } else if (e.code === ctrl.dumpLog && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      dumpLog();
    }
  });
  document.addEventListener('keyup', function (e: KeyboardEvent): void {
    gs.keys[e.code] = false;
  });
}
