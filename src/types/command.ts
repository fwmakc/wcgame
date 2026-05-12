import type { Unit } from './unit';
import type { Building } from './building';

export type Command =
  | { type: 'move'; px: number; py: number }
  | { type: 'attack'; target: Unit | Building }
  | { type: 'gather'; tx: number; ty: number }
  | { type: 'return' }
  | { type: 'stop' }
  | { type: 'build'; target: Building };
