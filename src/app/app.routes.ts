import { inject } from '@angular/core';
import { Router, Routes, UrlSegment } from '@angular/router';

import { Language, languageResolver } from './core/language';
import { LANGS } from './core/locale';
import { projects } from './data/projects';

/** Matches `projects/:slug` only for known projects; other slugs fall through to the 404 page. */
function knownProject(_route: unknown, segments: UrlSegment[]): boolean {
  return projects.some((project) => project.slug === segments[1]?.path);
}

const notFound = () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage);

/** Pages of one language, mounted under `/en/` and `/fr/`. */
const pages: Routes = [
  { path: '', loadComponent: () => import('./pages/home/home').then((m) => m.HomePage) },
  { path: 'about', loadComponent: () => import('./pages/about/about').then((m) => m.AboutPage) },
  { path: 'skills', loadComponent: () => import('./pages/skills/skills').then((m) => m.SkillsPage) },
  {
    path: 'portfolio',
    loadComponent: () => import('./pages/portfolio/portfolio').then((m) => m.PortfolioPage),
  },
  { path: 'contact', loadComponent: () => import('./pages/contact/contact').then((m) => m.ContactPage) },
  {
    path: 'projects/:slug',
    canMatch: [knownProject],
    loadComponent: () => import('./pages/project/project').then((m) => m.ProjectPage),
  },
  // /en/404/ is pre-rendered and copied to /404.html, which GitHub Pages serves for unknown URLs.
  { path: '404', loadComponent: notFound },
  { path: '**', loadComponent: notFound },
];

export const routes: Routes = [
  // Site root: last language visited, else the browser language. Rendered in the browser
  // (see app.routes.server.ts); the deployed /index.html does the same check.
  {
    path: '',
    pathMatch: 'full',
    children: [],
    canActivate: [() => inject(Router).parseUrl(`/${inject(Language).preferred()}/`)],
  },
  // Each language is a separate route tree, so switching language re-creates the pages.
  ...LANGS.map((lang) => ({
    path: lang,
    data: { lang },
    resolve: { i18n: languageResolver },
    children: pages,
  })),
  { path: '**', data: { lang: 'en' }, resolve: { i18n: languageResolver }, loadComponent: notFound },
];
