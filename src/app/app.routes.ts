import { Routes, UrlSegment } from '@angular/router';

import { langMatcher, languageResolver } from './core/language';
import { projects } from './data/projects';
import { NotFoundPage } from './pages/not-found/not-found';
import { HomePage } from './pages/home/home';
import { AboutPage } from './pages/about/about';
import { SkillsPage } from './pages/skills/skills';
import { ContactPage } from './pages/contact/contact';
import { PortfolioPage } from './pages/portfolio/portfolio';
import { ProjectPage } from './pages/project/project';
import { RootPage } from './pages/root/root';
import { SailPage } from './pages/sail/sail';

/** Matches `projects/:slug` only for known projects; other slugs fall through to the 404 page. */
function knownProject(_route: unknown, segments: UrlSegment[]): boolean {
  return projects.some((project) => project.slug === segments[1]?.path);
}

//const notFound = () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage);
const notFound = () => NotFoundPage;

/** Pages, mounted under `/:lang/` (`/en/`, `/fr/`). */
const pages: Routes = [
  { path: '', loadComponent: () => HomePage },
  { path: 'about', loadComponent: () => AboutPage },
  { path: 'skills', loadComponent: () => SkillsPage },
  {
    path: 'portfolio',
    loadComponent: () => PortfolioPage,
  },
  { path: 'contact', loadComponent: () => ContactPage },
  // Lazy: the game page is the only one most visitors never open.
  { path: 'sail', loadComponent: () => SailPage },
  {
    path: 'projects/:slug',
    canMatch: [knownProject],
    loadComponent: () => ProjectPage,
  },
  { path: '**', loadComponent: notFound },
];

/** The site root and the 404 page load English but must not overwrite the visitor's saved language. */
const neutralEnglish = { data: { lang: 'en', remember: false }, resolve: { i18n: languageResolver } };

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    ...neutralEnglish,
    loadComponent: () => RootPage,
  },
  // One route for every language. Switching language only changes `:lang`: Angular reuses the pages,
  // the resolver loads the other translations and the texts update in place (scroll and form input are kept).
  {
    path: ':lang',
    canMatch: [langMatcher],
    resolve: { i18n: languageResolver },
    children: pages,
  },
  { path: '**', ...neutralEnglish, loadComponent: notFound },
];
