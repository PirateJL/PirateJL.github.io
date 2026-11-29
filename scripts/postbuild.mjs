// Runs after `ng build`. Angular pre-renders every page under dist/en/ and dist/fr/;
// this script adds the files GitHub Pages needs at the root of dist/.
import { copyFile, rm, stat, writeFile } from 'node:fs/promises';

const DIST = 'dist';
const SITE = 'https://piratejl.github.io';
const LOCALES = ['en', 'fr'];

/** Old single-language pages (before 2026) and where they live now. */
const LEGACY_PAGES = {
  'about.html': 'about/',
  'skills.html': 'skills/',
  'portfolio.html': 'portfolio/',
  'contact.html': 'contact/',
};

/** Old `showcase-project.html#<title>` links: project title → slug. Frozen: these URLs no longer change. */
const LEGACY_PROJECTS = {
  'Maarch Courrier': 'maarch-courrier',
  'Maarch Parapheur': 'maarch-parapheur',
  'iSales Pro': 'isales-pro',
  iStock: 'istock',
  iInventaire: 'iinventaire',
  'iNetty Mobile': 'inetty-mobile',
  Pacman: 'pacman',
  'Archetype ECS Lib': 'archetype-ecs-lib',
  'Project T.A.': 'project-ta',
};

/**
 * Browser script that sends the visitor to `/<locale>/<path>`: last locale visited (localStorage),
 * else the browser language, else English. `pathExpression` is evaluated in the browser.
 */
function redirectScript(pathExpression) {
  return `(function () {
  var supported = ${JSON.stringify(LOCALES)};
  var locale = null;
  try { locale = localStorage.getItem('lang'); } catch (e) {}
  if (supported.indexOf(locale) === -1) {
    var langs = navigator.languages || [navigator.language || ''];
    locale = 'en';
    for (var i = 0; i < langs.length; i++) {
      var code = String(langs[i]).slice(0, 2).toLowerCase();
      if (supported.indexOf(code) !== -1) { locale = code; break; }
    }
  }
  location.replace('/' + locale + '/' + (${pathExpression}));
})();`;
}

/** Without JavaScript, the meta refresh goes to the English page. */
function redirectPage(pathExpression, fallbackPath, { title = 'Redirecting…', noindex = true } = {}) {
  const fallback = `/en/${fallbackPath}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<title>${title}</title>
<script>${redirectScript(pathExpression)}</script>
<meta http-equiv="refresh" content="0; url=${fallback}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${LOCALES.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}/${l}/${fallbackPath}">`).join('\n')}
<style>body{background:#0b2638;color:#e9f6f4;font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#e8b84a;margin:0 .5rem}</style>
</head>
<body><p><a href="/en/${fallbackPath}" hreflang="en">English</a> · <a href="/fr/${fallbackPath}" hreflang="fr" lang="fr">Français</a></p></body>
</html>
`;
}

for (const locale of LOCALES) {
  await stat(`${DIST}/${locale}/index.html`); // Fails loudly if the build layout changed.
}

// Site root: language redirect (replaces Angular's plain redirect to /en/).
await writeFile(
  `${DIST}/index.html`,
  redirectPage("''", '', { title: 'Jean-Laurent Duzant · Full-Stack Developer', noindex: false }),
);

// Old URLs.
for (const [file, path] of Object.entries(LEGACY_PAGES)) {
  await writeFile(`${DIST}/${file}`, redirectPage(JSON.stringify(path), path));
}
const projectPath = `(function () {
  var slugs = ${JSON.stringify(LEGACY_PROJECTS)};
  var slug = slugs[decodeURIComponent(location.hash.slice(1))];
  return slug ? 'projects/' + slug + '/' : 'portfolio/';
})()`;
await writeFile(`${DIST}/showcase-project.html`, redirectPage(projectPath, 'portfolio/'));

// GitHub Pages serves /404.html for unknown URLs; the app then boots on the `**` route (404 page).
await copyFile(`${DIST}/en/404/index.html`, `${DIST}/404.html`);

// Without .nojekyll, GitHub Pages runs Jekyll, which hides files starting with "_".
await writeFile(`${DIST}/.nojekyll`, '');

// Build metadata and the client-side-rendering fallback page: not used on GitHub Pages.
await rm(`${DIST}/prerendered-routes.json`, { force: true });
await rm(`${DIST}/index.csr.html`, { force: true });

// Static output needs no server bundle.
await rm(`${DIST}/server`, { recursive: true, force: true });

console.log('Postbuild: root redirect, 404.html and legacy redirects written.');
