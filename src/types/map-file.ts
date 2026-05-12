export interface MapPlayer {
  color: string;
  race: string;
  townHall: [number, number];
  peasants: number;
}

export interface MapFile {
  name: string;
  width: number;
  height: number;
  tiles: number[][];
  players: MapPlayer[];
}
