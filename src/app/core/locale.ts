/** Supported languages. Each one has its own URL prefix: `/en/…`, `/fr/…`. */
export const LANGS = ['en', 'fr'] as const;
export type Lang = (typeof LANGS)[number];

export const SITE_URL = 'https://piratejl.github.io';

export const OG_LOCALE: Record<Lang, string> = { en: 'en_GB', fr: 'fr_FR' };

export function isLang(value: unknown): value is Lang {
  return LANGS.includes(value as Lang);
}

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'fr' : 'en';
}

/** Absolute URL of a page. `path` has no leading slash and keeps its trailing slash (`about/`). */
export function pageUrl(lang: Lang, path: string): string {
  return `${SITE_URL}/${lang}/${path}`;
}
