export interface ColorDef {
  primary: string;
  light: string;
  dark: string;
  minimap: string;
}

export interface GameConfig {
  locale: string;
  tileSize: number;
  mapW: number;
  mapH: number;
  cameraSpeed: number;
  separationDist: number;
  separationForce: number;
  attackCooldown: number;
  gatherTime: number;
  returnDist: number;
  maxGatherersPerTile: number;
  zoomMin: number;
  zoomMax: number;
  zoomStep: number;
  colors: { [color: string]: ColorDef };
}

export interface UnitConfig {
  name: string;
  hp: number;
  attack: number;
  range: number;
  speed: number;
  costGold: number;
  costWood: number;
  trainTime: number;
  food: number;
}

export interface UnitsConfig {
  [key: string]: UnitConfig;
}

export interface AnimationStage {
  progress: number;
  framerate: number;
  frames: { [color: string]: string[] };
}

export interface BuildingConfig {
  name: string;
  hp: number;
  width: number;
  height: number;
  costGold: number;
  costWood: number;
  produces: string[];
  food: number;
  buildTime: number;
  sprites?: { [state: string]: AnimationStage[] };
  spriteW?: number;
  spriteH?: number;
}

export interface BuildingsConfig {
  [key: string]: BuildingConfig;
}

export interface ResourceEntryConfig {
  carryType: string;
  gatherAmt: number;
  depleteAmt: number;
}

export interface ResourcesConfig {
  [tileType: string]: ResourceEntryConfig;
}

export interface AiConfig {
  tickInterval: number;
  maxBarracksPerTH: number;
  barracksNearRadius: number;
  maxBuildersPerSite: number;
  barracksGuardRadius: number;
  minGuardsPerBarracks: number;
  thSearchRadius: number;
  buildSearchRadius: number;
  farmSearchRadius: number;
  resourceSearchRadius: number;
  attackMinArmy: number;
  attackStartFrame: number;
  attackAggroRange: number;
  attackPatrolRange: number;
  peasantMin: number;
  militaryToPeasantRatio: number;
  peasantToMilitaryRatio: number;
  trainQueueMax: number;
}

export interface ControlsConfig {
  cameraUp: string;
  cameraDown: string;
  cameraLeft: string;
  cameraRight: string;
  cancel: string;
  dumpLog: string;
  settings: string;
}

export interface FullConfig {
  game: GameConfig;
  units: UnitsConfig;
  buildings: BuildingsConfig;
  resources: ResourcesConfig;
  ai: AiConfig;
  controls: ControlsConfig;
}
