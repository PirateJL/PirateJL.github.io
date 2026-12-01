import { RenderMode, ServerRoute } from '@angular/ssr';

import { LANGS } from './core/locale';
import { projects } from './data/projects';

const eachLang = async () => LANGS.map((lang) => ({ lang }));

/**
 * Every page becomes a static HTML file at build time (GitHub Pages has no server), once per language.
 * Other URLs get 404.html, the client-side app shell (`index.output` in angular.json).
 */
export const serverRoutes: ServerRoute[] = [
  ...[':lang', ':lang/about', ':lang/skills', ':lang/portfolio', ':lang/contact', ':lang/sail'].map(
    (path): ServerRoute => ({ path, renderMode: RenderMode.Prerender, getPrerenderParams: eachLang }),
  ),
  {
    path: ':lang/projects/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => LANGS.flatMap((lang) => projects.map((p) => ({ lang, slug: p.slug }))),
  },
  // Unknown pages inside a language: served by 404.html and rendered in the browser.
  { path: ':lang/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
