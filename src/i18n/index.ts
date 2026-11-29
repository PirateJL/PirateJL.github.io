import en from './en.json';
import fr from './fr.json';

export const locales = ['en', 'fr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export type TranslationKey = keyof typeof en;

// Typed so that a key missing from fr.json fails `astro check`.
const dictionaries: Record<Locale, Record<TranslationKey, string>> = { en, fr };

export const htmlLang: Record<Locale, string> = { en: 'en', fr: 'fr' };
export const ogLocale: Record<Locale, string> = { en: 'en_GB', fr: 'fr_FR' };

export function isLocale(value: string | undefined): value is Locale {
  return locales.includes(value as Locale);
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'fr' : 'en';
}

/** `/en/` + `about/` → `/en/about/`. `path` has no leading slash and keeps its trailing slash. */
export function localePath(locale: Locale, path = ''): string {
  return `/${locale}/${path}`;
}

/**
 * Returns a translator for one locale.
 * `{base}` in a string becomes the locale root (e.g. `/fr`), so translated HTML can link to local pages.
 * `{name}` placeholders are replaced from `params`.
 */
export function useTranslations(locale: Locale) {
  return function t(key: TranslationKey, params: Record<string, string | number> = {}): string {
    let value = dictionaries[locale][key].replaceAll('{base}', `/${locale}`);
    for (const [name, replacement] of Object.entries(params)) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
    return value;
  };
}

/** `getStaticPaths` result for pages under `src/pages/[locale]/`. */
export function localeStaticPaths() {
  return locales.map((locale) => ({ params: { locale } }));
}
