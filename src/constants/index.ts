export {
  TILE_SIZE, MAP_W, MAP_H, CAMERA_SPEED,
  SEPARATION_DIST, SEPARATION_FORCE,
  ATTACK_COOLDOWN, GATHER_TIME,
  GATHER_GOLD_AMT, GATHER_WOOD_AMT, RETURN_DIST,
  MAX_GATHERERS_PER_TILE,
  TARGET_CONFIG,
  RESOURCES,
  UnitType, BuildingType,
  RACE_WORKER, RACE_TOWNHALL, RACE_BARRACKS, RACE_FARM, RACE_ADVANCED,
  RACE_MILITARY, RACE_HEAVY,
  isWorker, buildingRace, unitRace,
} from './game';

export type { ResourceDef, TargetConfig } from './game';

export { UDEF } from './units';
export { BDEF } from './buildings';
