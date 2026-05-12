export interface BuildingDef {
  name: string; race: string; hp: number; width: number; height: number;
  costGold: number; costWood: number; produces: number[]; food: number;
  buildTime: number;
}

export interface Building {
  type: number; color: string; tx: number; ty: number;
  hp: number; maxHp: number; queue: number[]; trainTime: number;
  buildProgress: number;
}
