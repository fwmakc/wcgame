export interface Point { x: number; y: number }
export interface TileCoord { tx: number; ty: number; x: number; y: number }
export interface Resources { gold: number; wood: number }
export interface PathNode { x: number; y: number; g: number; h: number; f: number; p: PathNode | null }
export interface TargetRect { tx: number; ty: number; tw: number; th: number }
