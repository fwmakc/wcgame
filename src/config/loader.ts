import type { FullConfig } from './types';
import { DEFAULT_CONFIG } from './defaults';

const STORAGE_KEY = 'wcgame_config';

function deepMerge<T extends Record<string, unknown>>(base: T, override: Partial<T>): T {
  const result = { ...base } as Record<string, unknown>;
  for (const key of Object.keys(override)) {
    const bv = base[key];
    const ov = (override as Record<string, unknown>)[key];
    if (bv && ov && typeof bv === 'object' && typeof ov === 'object' && !Array.isArray(bv) && !Array.isArray(ov)) {
      result[key] = deepMerge(bv as Record<string, unknown>, ov as Record<string, unknown>);
    } else {
      result[key] = ov;
    }
  }
  return result as T;
}

async function fetchJson<T>(name: string): Promise<Partial<T> | null> {
  try {
    const resp = await fetch('config/' + name + '.json');
    if (!resp.ok) return null;
    return await resp.json() as Partial<T>;
  } catch {
    return null;
  }
}

function loadFromStorage(): Partial<FullConfig> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<FullConfig>;
  } catch {
    return null;
  }
}

export function saveToStorage(config: Partial<FullConfig>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch { /* ignore */ }
}

export function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* ignore */ }
}

export function exportConfig(config: FullConfig, section?: string): void {
  const data = section ? { [section]: config[section as keyof FullConfig] } : config;
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (section || 'config') + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

export async function loadConfigs(): Promise<FullConfig> {
  const files = await Promise.all([
    fetchJson<FullConfig['game']>('game'),
    fetchJson<FullConfig['units']>('units'),
    fetchJson<FullConfig['buildings']>('buildings'),
    fetchJson<FullConfig['resources']>('resources'),
    fetchJson<FullConfig['ai']>('ai'),
    fetchJson<FullConfig['controls']>('controls'),
  ]);

  let config: FullConfig = { ...DEFAULT_CONFIG };

  const keys: (keyof FullConfig)[] = ['game', 'units', 'buildings', 'resources', 'ai', 'controls'];
  for (let i = 0; i < keys.length; i++) {
    const fileData = files[i];
    if (fileData) {
      (config as unknown as Record<string, unknown>)[keys[i]] = deepMerge(
        config[keys[i]] as unknown as Record<string, unknown>,
        fileData as unknown as Record<string, unknown>,
      );
    }
  }

  const stored = loadFromStorage();
  if (stored) {
    for (const key of keys) {
      const section = stored[key];
      if (section) {
        (config as unknown as Record<string, unknown>)[key] = deepMerge(
          config[key] as unknown as Record<string, unknown>,
          section as unknown as Record<string, unknown>,
        );
      }
    }
  }

  return config;
}
