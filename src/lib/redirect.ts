import { defaultLocale, locales } from '../i18n';

/**
 * Client-side script that sends the visitor to `/<locale>/<path>`.
 * The locale is the last one visited (localStorage), else the browser language, else English.
 * `pathExpression` is a JavaScript expression evaluated in the browser (e.g. a string literal).
 */
export function redirectScript(pathExpression: string): string {
  return `(function () {
  var supported = ${JSON.stringify(locales)};
  var locale = null;
  try { locale = localStorage.getItem('lang'); } catch (e) {}
  if (supported.indexOf(locale) === -1) {
    var langs = navigator.languages || [navigator.language || ''];
    locale = ${JSON.stringify(defaultLocale)};
    for (var i = 0; i < langs.length; i++) {
      var code = String(langs[i]).slice(0, 2).toLowerCase();
      if (supported.indexOf(code) !== -1) { locale = code; break; }
    }
  }
  location.replace('/' + locale + '/' + (${pathExpression}));
})();`;
}

/** Full HTML page for an old URL. Without JavaScript, the meta refresh goes to the English page. */
export function redirectPage(pathExpression: string, fallbackPath: string): string {
  const fallback = `/${defaultLocale}/${fallbackPath}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Redirecting…</title>
<script>${redirectScript(pathExpression)}</script>
<meta http-equiv="refresh" content="0; url=${fallback}">
<link rel="canonical" href="https://piratejl.github.io${fallback}">
</head>
<body><p><a href="${fallback}">Continue / Continuer</a></p></body>
</html>
`;
}
