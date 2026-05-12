import type { Locale, TranslationDict } from './types';
import { EN } from './en';
import { RU } from './ru';

const DICTS: Record<Locale, TranslationDict> = { en: EN, ru: RU };

let currentLocale: Locale = 'en';
let dict: TranslationDict = EN;

export function setLocale(locale: Locale): void {
  currentLocale = locale;
  dict = DICTS[locale] || EN;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function t(key: string): string {
  return dict[key] || EN[key] || key;
}

export function tf(key: string, ...args: string[]): string {
  let s = t(key);
  for (let i = 0; i < args.length; i++) {
    s = s.replace('{' + i + '}', args[i]);
  }
  return s;
}

export function detectLocale(): Locale {
  try {
    const lang = navigator.language.slice(0, 2);
    if (lang === 'ru') return 'ru';
  } catch { /* ignore */ }
  return 'en';
}
