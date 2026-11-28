import en from "./dictionaries/en.json";
import es from "./dictionaries/es.json";

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

const dictionaries = { en, es };

export function getDictionary(locale: Locale) {
  return dictionaries[locale];
}
