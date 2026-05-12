import type { UnitDef } from '../types';
import { UnitType as U } from './game';

export const UDEF: Record<number, UnitDef> = {
  [U.Peasant]: { name: 'Peasant', race: 'human', hp: 30, attack: 2, range: 1.3, speed: 1.5, costGold: 400, costWood: 0, trainTime: 180, food: 1, role: 'worker' },
  [U.Footman]: { name: 'Footman', race: 'human', hp: 60, attack: 8, range: 1.3, speed: 2, costGold: 200, costWood: 0, trainTime: 120, food: 1, role: 'melee' },
  [U.Archer]: { name: 'Archer', race: 'human', hp: 40, attack: 6, range: 5.5, speed: 1.8, costGold: 250, costWood: 50, trainTime: 150, food: 1, role: 'ranged' },
  [U.Knight]: { name: 'Knight', race: 'human', hp: 90, attack: 12, range: 1.3, speed: 2.5, costGold: 400, costWood: 100, trainTime: 240, food: 2, role: 'heavy' },
  [U.Peon]: { name: 'Peon', race: 'orc', hp: 30, attack: 2, range: 1.3, speed: 1.5, costGold: 400, costWood: 0, trainTime: 180, food: 1, role: 'worker' },
  [U.Grunt]: { name: 'Grunt', race: 'orc', hp: 70, attack: 9, range: 1.3, speed: 1.8, costGold: 200, costWood: 0, trainTime: 120, food: 1, role: 'melee' },
  [U.Spearman]: { name: 'Spearman', race: 'orc', hp: 45, attack: 7, range: 5.0, speed: 1.7, costGold: 250, costWood: 50, trainTime: 150, food: 1, role: 'ranged' },
  [U.Raider]: { name: 'Raider', race: 'orc', hp: 100, attack: 14, range: 1.3, speed: 2.8, costGold: 400, costWood: 100, trainTime: 240, food: 2, role: 'heavy' },
};
