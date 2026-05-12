import type { BuildingDef } from '../types';
import { UnitType } from './game';
import { BuildingType as B } from './game';

export const BDEF: Record<number, BuildingDef> = {
  [B.TownHall]: { name: 'Town Hall', race: 'human', hp: 500, width: 3, height: 3, costGold: 0, costWood: 0, produces: [UnitType.Peasant], food: 5, buildTime: 600 },
  [B.Barracks]: { name: 'Barracks', race: 'human', hp: 400, width: 3, height: 3, costGold: 500, costWood: 200, produces: [UnitType.Footman, UnitType.Archer], food: 0, buildTime: 450 },
  [B.Farm]: { name: 'Farm', race: 'human', hp: 200, width: 2, height: 2, costGold: 200, costWood: 200, produces: [], food: 4, buildTime: 300 },
  [B.Stables]: { name: 'Stables', race: 'human', hp: 500, width: 3, height: 3, costGold: 600, costWood: 300, produces: [UnitType.Knight], food: 0, buildTime: 500 },
  [B.GreatHall]: { name: 'Great Hall', race: 'orc', hp: 500, width: 3, height: 3, costGold: 0, costWood: 0, produces: [UnitType.Peon], food: 5, buildTime: 600 },
  [B.OrcBarracks]: { name: 'War Mill', race: 'orc', hp: 400, width: 3, height: 3, costGold: 500, costWood: 200, produces: [UnitType.Grunt, UnitType.Spearman], food: 0, buildTime: 450 },
  [B.PigFarm]: { name: 'Pig Farm', race: 'orc', hp: 200, width: 2, height: 2, costGold: 200, costWood: 200, produces: [], food: 4, buildTime: 300 },
  [B.Beastiary]: { name: 'Beastiary', race: 'orc', hp: 500, width: 3, height: 3, costGold: 600, costWood: 300, produces: [UnitType.Raider], food: 0, buildTime: 500 },
};
