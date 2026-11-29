import { RenderMode, ServerRoute } from '@angular/ssr';

import { LANGS } from './core/locale';
import { projects } from './data/projects';

/** Every route becomes a static HTML file at build time (GitHub Pages has no server). */
export const serverRoutes: ServerRoute[] = [
  ...LANGS.map((lang): ServerRoute => ({
    path: `${lang}/projects/:slug`,
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => projects.map((project) => ({ slug: project.slug })),
  })),
  // Site root: rendered in the browser so its guard can read the stored and browser languages.
  // The deployed /index.html is the static redirect page written by scripts/postbuild.mjs.
  { path: '', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
