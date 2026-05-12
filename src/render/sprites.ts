import type { FullConfig, BuildingConfig, AnimationStage } from '../config/types';
import { BuildingType } from '../constants';

const NAME_TO_TYPE: Record<string, number> = {
  TownHall: BuildingType.TownHall,
  Barracks: BuildingType.Barracks,
  Farm: BuildingType.Farm,
  Stables: BuildingType.Stables,
  GreatHall: BuildingType.GreatHall,
  OrcBarracks: BuildingType.OrcBarracks,
  PigFarm: BuildingType.PigFarm,
  Beastiary: BuildingType.Beastiary,
};

export type SpriteCache = Map<string, HTMLImageElement>;

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load sprite: ' + url));
    img.src = url;
  });
}

export async function loadSprites(config: FullConfig): Promise<SpriteCache> {
  const cache: SpriteCache = new Map();
  const promises: Promise<void>[] = [];

  for (const [name, bc] of Object.entries(config.buildings)) {
    const bcFull = bc as BuildingConfig;
    const typeNum = NAME_TO_TYPE[name];
    if (typeNum === undefined || !bcFull.sprites) continue;

    for (const [state, stages] of Object.entries(bcFull.sprites)) {
      const stageArr = stages as AnimationStage[];
      for (let si = 0; si < stageArr.length; si++) {
        const frameMap = stageArr[si].frames;
        for (const [color, urls] of Object.entries(frameMap)) {
          for (let fi = 0; fi < urls.length; fi++) {
            const key = typeNum + '_' + color + '_' + state + '_' + si + '_f' + fi;
            promises.push(
              loadImg(urls[fi]).then((img) => { cache.set(key, img); }),
            );
          }
        }
      }
    }
  }

  await Promise.all(promises);
  return cache;
}

export function getSpriteForState(
  cache: SpriteCache,
  buildingType: number,
  color: string,
  state: string,
  progress: number,
  gsFrame: number,
  stages: AnimationStage[],
): HTMLImageElement | null {
  if (stages.length === 0) return null;

  let stageIdx = 0;
  for (let i = stages.length - 1; i >= 0; i--) {
    if (progress >= stages[i].progress) {
      stageIdx = i;
      break;
    }
  }

  const stage = stages[stageIdx];
  const frameUrls = stage.frames[color];
  if (!frameUrls || frameUrls.length === 0) return null;

  let fi = 0;
  if (stage.framerate > 0 && frameUrls.length > 1) {
    fi = Math.floor(gsFrame * stage.framerate / 60) % frameUrls.length;
  }

  return cache.get(buildingType + '_' + color + '_' + state + '_' + stageIdx + '_f' + fi) || null;
}
