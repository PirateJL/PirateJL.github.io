import type { APIRoute, GetStaticPaths } from 'astro';
import { slugByTitle } from '../data/projects';
import { redirectPage } from '../lib/redirect';

/** Old single-language URLs (`/about.html`, …) redirect to the new localized pages. */
const legacyPages: Record<string, string> = {
  about: 'about/',
  skills: 'skills/',
  portfolio: 'portfolio/',
  contact: 'contact/',
};

export const getStaticPaths = (() => [
  ...Object.keys(legacyPages).map((legacy) => ({ params: { legacy } })),
  { params: { legacy: 'showcase-project' } },
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const legacy = String(params.legacy);
  let html: string;

  if (legacy === 'showcase-project') {
    // Old links look like `showcase-project.html#iSales Pro`.
    const pathExpression = `(function () {
      var slugs = ${JSON.stringify(slugByTitle)};
      var slug = slugs[decodeURIComponent(location.hash.slice(1))];
      return slug ? 'projects/' + slug + '/' : 'portfolio/';
    })()`;
    html = redirectPage(pathExpression, 'portfolio/');
  } else {
    const path = legacyPages[legacy];
    html = redirectPage(JSON.stringify(path), path);
  }

  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
