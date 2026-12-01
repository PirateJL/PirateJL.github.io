// Writes dist/sitemap.xml from the pre-rendered pages, after `ng build`.
// Every dist/<lang>/**/index.html is a page. Each URL lists its other language versions (hreflang),
// like the <link rel="alternate"> tags in the pages. The 404 page and the root language chooser are left out.
import { readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

import { LANGS, pageUrl } from '../src/app/core/locale.ts';

const DIST = 'dist';

/** Page paths in one language, without the language prefix: '', 'about/', 'projects/pacman/'. */
async function pagePaths(lang) {
  const root = join(DIST, lang);
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name === 'index.html')
    .map((entry) => {
      const dir = relative(root, entry.parentPath).split('\\').join('/');
      return dir ? `${dir}/` : '';
    })
    .sort();
}

const pathsByLang = new Map(await Promise.all(LANGS.map(async (lang) => [lang, await pagePaths(lang)])));

const urls = LANGS.flatMap((lang) =>
  pathsByLang.get(lang).map((path) => {
    const alternates = LANGS.filter((other) => pathsByLang.get(other).includes(path));
    const links = [
      ...alternates.map((other) => [other, pageUrl(other, path)]),
      ...(alternates.includes('en') ? [['x-default', pageUrl('en', path)]] : []),
    ].map(([hreflang, href]) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`);
    return ['  <url>', `    <loc>${pageUrl(lang, path)}</loc>`, ...links, '  </url>'].join('\n');
  }),
);

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls,
  '</urlset>',
  '',
].join('\n');

await writeFile(join(DIST, 'sitemap.xml'), xml);
console.log(`Sitemap: ${urls.length} URLs.`);
