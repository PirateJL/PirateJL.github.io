import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, PLATFORM_ID, Pipe, PipeTransform, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { Observable, tap } from 'rxjs';

import { LANGS, type Lang, isLang } from './locale';

/**
 * Current language. ngx-translate loads `public/i18n/<lang>.json` with the HTTP loader.
 * During pre-rendering the file is fetched at build time; the hydration HTTP transfer cache embeds it
 * in the page, so the browser does not fetch it again on first load.
 */
@Injectable({ providedIn: 'root' })
export class Language {
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly current = signal<Lang>('en');

  use(lang: Lang): Observable<unknown> {
    return this.translate.use(lang).pipe(
      tap(() => {
        this.current.set(lang);
        this.document.documentElement.setAttribute('lang', lang);
        if (!this.isBrowser) return;
        try {
          localStorage.setItem('lang', lang); // Read by the root redirect page.
        } catch {
          // Storage can be blocked; the browser language is used instead.
        }
      }),
    );
  }

  /** Language for the site root: last language visited, else the browser language, else English. */
  preferred(): Lang {
    if (!this.isBrowser) return 'en';
    try {
      const stored = localStorage.getItem('lang');
      if (isLang(stored)) return stored;
    } catch {
      // Ignore blocked storage.
    }
    for (const tag of navigator.languages ?? [navigator.language]) {
      const code = tag.slice(0, 2).toLowerCase();
      if (isLang(code)) return code;
    }
    return 'en';
  }
}

/**
 * Loads the translations of the route's language (`data.lang`) before the page renders,
 * so no untranslated key ever shows.
 */
export const languageResolver: ResolveFn<unknown> = (route: ActivatedRouteSnapshot) => {
  const lang = route.data['lang'];
  return inject(Language).use(isLang(lang) ? lang : LANGS[0]);
};

/** `'about/' | langPath` → `/en/about/` (or `/fr/about/`). Impure: follows language changes. */
@Pipe({ name: 'langPath', pure: false })
export class LangPathPipe implements PipeTransform {
  private readonly language = inject(Language);

  transform(path = ''): string {
    return `/${this.language.current()}/${path}`;
  }
}

/** Synchronous translator for TypeScript code. Use it once translations are loaded (pages, after the resolver). */
export function injectT(): (key: string, params?: Record<string, unknown>) => string {
  const translate = inject(TranslateService);
  return (key, params) => String(translate.instant(key, params));
}
