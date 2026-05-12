import type { MapData, MapFile, MapPlayer } from '../types';
import { TileType } from '../types';
import { MAP_W, MAP_H } from '../constants';

export interface LoadedMap {
  name: string;
  map: MapData;
  woodAmount: number[][];
  goldAmount: number[][];
  players: MapPlayer[];
}

export function loadMapFromJSON(data: MapFile): LoadedMap {
  const h = data.height || MAP_H;
  const w = data.width || MAP_W;
  const map: MapData = [];
  for (let y = 0; y < h; y++) {
    map[y] = [];
    for (let x = 0; x < w; x++) {
      const tile = data.tiles[y]?.[x] ?? 0;
      map[y][x] = tile as TileType;
    }
  }

  const woodAmount: number[][] = [];
  const goldAmount: number[][] = [];
  for (let y = 0; y < h; y++) {
    woodAmount[y] = [];
    goldAmount[y] = [];
    for (let x = 0; x < w; x++) {
      if (map[y][x] === TileType.Forest) {
        woodAmount[y][x] = 3 + Math.floor(Math.random() * 8);
      } else {
        woodAmount[y][x] = 0;
      }
      if (map[y][x] === TileType.Gold) {
        goldAmount[y][x] = (20 + Math.floor(Math.random() * 31)) * 100;
      } else {
        goldAmount[y][x] = 0;
      }
    }
  }

  return {
    name: data.name,
    map,
    woodAmount,
    goldAmount,
    players: data.players || [],
  };
}

export interface MapListEntry {
  width: number;
  height: number;
  players: number;
}

export async function fetchMapList(): Promise<Record<string, MapListEntry> | null> {
  try {
    const resp = await fetch('maps/index.json');
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.maps as Record<string, MapListEntry>;
  } catch {
    return null;
  }
}

export async function fetchMap(name: string): Promise<MapFile | null> {
  try {
    const resp = await fetch('maps/' + name + '.json');
    if (!resp.ok) return null;
    return await resp.json() as MapFile;
  } catch {
    return null;
  }
}
