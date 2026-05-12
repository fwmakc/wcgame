import type { Point, TileCoord } from './common';
import type { Building } from './building';

export type UnitState = 'idle' | 'moving' | 'attacking' | 'gather_move' | 'gathering' | 'returning' | 'building';
export type CarryType = 'gold' | 'wood';

export interface UnitDef {
  name: string; race: string; hp: number; attack: number; range: number; speed: number;
  costGold: number; costWood: number; trainTime: number; food: number;
  role: 'worker' | 'melee' | 'ranged' | 'heavy';
}

export interface Unit {
  type: number; color: string; x: number; y: number;
  hp: number; maxHp: number; state: UnitState;
  path: Point[]; pathIdx: number;
  target: Unit | Building | null; atkCd: number;
  gatherT: number; carrying: CarryType | null; carryAmt: number;
  gatherTarget: TileCoord | null;
  gatherType: CarryType | null;
}
