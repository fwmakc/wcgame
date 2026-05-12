export const TILE_SIZE = 32;
export const MAP_W = 48;
export const MAP_H = 48;
export const CAMERA_SPEED = 6;
export const SEPARATION_DIST = 14;
export const SEPARATION_FORCE = 0.4;
export const ATTACK_COOLDOWN = 30;
export const GATHER_TIME = 120;
export const GATHER_GOLD_AMT = 100;
export const GATHER_WOOD_AMT = 80;
export const RETURN_DIST = 3;
export const MAX_GATHERERS_PER_TILE = 2;

export interface TargetConfig {
  maxPerTile: number;
  slideSpeed: number;
  edge: number;
}

export const TARGET_CONFIG: Record<string, TargetConfig> = {
  resource: { maxPerTile: MAX_GATHERERS_PER_TILE, slideSpeed: 2, edge: 5 },
  building: { maxPerTile: 3, slideSpeed: 2, edge: 5 },
  unit: { maxPerTile: 1, slideSpeed: 0, edge: 0 },
};

export interface ResourceDef {
  carryType: 'gold' | 'wood';
  gatherAmt: number;
  depleteAmt: number;
}

export const RESOURCES: Record<number, ResourceDef> = {
  2: { carryType: 'wood', gatherAmt: GATHER_WOOD_AMT, depleteAmt: 1 },
  3: { carryType: 'gold', gatherAmt: GATHER_GOLD_AMT, depleteAmt: GATHER_GOLD_AMT },
};

export enum UnitType { Peasant, Footman, Archer, Knight, Peon, Grunt, Spearman, Raider }
export enum BuildingType { TownHall = 10, Barracks, Farm, Stables, GreatHall = 20, OrcBarracks, PigFarm, Beastiary }

export const RACE_WORKER: Record<string, UnitType> = { human: UnitType.Peasant, orc: UnitType.Peon };
export const RACE_TOWNHALL: Record<string, BuildingType> = { human: BuildingType.TownHall, orc: BuildingType.GreatHall };
export const RACE_BARRACKS: Record<string, BuildingType> = { human: BuildingType.Barracks, orc: BuildingType.OrcBarracks };
export const RACE_FARM: Record<string, BuildingType> = { human: BuildingType.Farm, orc: BuildingType.PigFarm };
export const RACE_ADVANCED: Record<string, BuildingType> = { human: BuildingType.Stables, orc: BuildingType.Beastiary };
export const RACE_MILITARY: Record<string, UnitType[]> = {
  human: [UnitType.Footman, UnitType.Archer],
  orc: [UnitType.Grunt, UnitType.Spearman],
};
export const RACE_HEAVY: Record<string, UnitType> = { human: UnitType.Knight, orc: UnitType.Raider };

export function isWorker(type: UnitType): boolean {
  return type === UnitType.Peasant || type === UnitType.Peon;
}

export function buildingRace(type: BuildingType): string {
  if (type >= BuildingType.GreatHall) return 'orc';
  return 'human';
}

export function unitRace(type: UnitType): string {
  if (type >= UnitType.Peon) return 'orc';
  return 'human';
}
