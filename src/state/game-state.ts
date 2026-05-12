import type { Point, Resources, Unit, Building, MapData, TileCoord } from '../types';
import type { FullConfig } from '../config/types';
import type { MapSelectState } from '../render/mapselect';
import type { SpriteCache } from '../render/sprites';

export interface GameState {
  map: MapData;
  woodAmount: number[][];
  goldAmount: number[][];
  units: Unit[];
  buildings: Building[];
  cam: Point;
  players: Record<string, Resources>;
  playerColor: string;
  aiColor: string;
  playerRace: string;
  aiRace: string;
  selected: (Unit | Building)[];
  selectedTile: TileCoord | null;
  selectionBox: { x1: number; y1: number; x2: number; y2: number } | null;
  buildMode: number | null;
  mouseWorld: Point;
  keys: Record<string, boolean>;
  frame: number;
  message: string;
  messageTimer: number;
  gameOver: boolean;
  zoom: number;
  config: FullConfig;
  showSettings: boolean;
  mapSelect: MapSelectState | null;
  gameStarted: boolean;
  sprites: SpriteCache;
}

export function createGameState(config: FullConfig): GameState {
  return {
    map: [],
    woodAmount: [],
    goldAmount: [],
    units: [],
    buildings: [],
    cam: { x: 0, y: 0 },
    players: {},
    playerColor: 'blue',
    aiColor: 'red',
    playerRace: 'human',
    aiRace: 'orc',
    selected: [],
    selectedTile: null,
    selectionBox: null,
    buildMode: null,
    mouseWorld: { x: 0, y: 0 },
    keys: {},
    frame: 0,
    message: '',
    messageTimer: 0,
    gameOver: false,
    zoom: 1,
    config,
    showSettings: false,
    mapSelect: null,
    gameStarted: false,
    sprites: new Map(),
  };
}
