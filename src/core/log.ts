import type { Unit } from '../types';
import type { GameState } from '../state/game-state';
import { UDEF } from '../constants';

const MAX_LOG = 500;
const buffer: string[] = [];
let pos = 0;

function pad(n: number, len: number): string {
  const s = String(n);
  return s.length >= len ? s : ' '.repeat(len - s.length) + s;
}

export function logEvent(gs: GameState, u: Unit, msg: string): void {
  const d = UDEF[u.type];
  const id = gs.units.indexOf(u);
  const line = '[' + pad(gs.frame, 5) + '] #' + pad(id, 2) + ' ' + d.name + ' ' + u.state + ' ' + msg;
  if (buffer.length < MAX_LOG) {
    buffer.push(line);
  } else {
    buffer[pos] = line;
    pos = (pos + 1) % MAX_LOG;
  }
}

export function logRaw(gs: GameState, msg: string): void {
  const line = '[' + pad(gs.frame, 5) + '] ' + msg;
  if (buffer.length < MAX_LOG) {
    buffer.push(line);
  } else {
    buffer[pos] = line;
    pos = (pos + 1) % MAX_LOG;
  }
}

export function dumpLog(): void {
  const ordered = buffer.length < MAX_LOG
    ? buffer.slice()
    : buffer.slice(pos).concat(buffer.slice(0, pos));
  console.log('=== GAME LOG (' + ordered.length + ' entries) ===');
  for (const line of ordered) console.log(line);
  console.log('=== END LOG ===');
}

export function copyLog(): void {
  const ordered = buffer.length < MAX_LOG
    ? buffer.slice()
    : buffer.slice(pos).concat(buffer.slice(0, pos));
  const text = ordered.join('\n');
  navigator.clipboard.writeText(text).then(
    () => console.log('Log copied to clipboard (' + ordered.length + ' lines)'),
    () => console.log('Copy failed, use dumpLog()'),
  );
}
