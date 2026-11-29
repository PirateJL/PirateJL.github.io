# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio published at https://piratejl.github.io (GitHub Pages, `gh-pages` branch). Static Astro 7 site in TypeScript, bilingual (English/French), with a "Caribbean Pirate" theme. There is no backend.

## Commands

- `npm run dev`: dev server on http://127.0.0.1:8000.
- `npm run build`: `astro check` (type check), then `astro build` into `dist/`. Image optimization makes a full build take about 40 s.
- `npm run preview`: serve `dist/` on port 8000.
- `npm run lint`: ESLint, then `prettier --check`. `npm run format` fixes both.
- `npm test`: build, then run the Playwright tests in `tests/` against `astro preview`. Run one test with `npx playwright test -g "contact form"` (it needs a fresh `dist/`). First run: `npx playwright install chromium`.
- `./deploy.sh`: runs `npm ci` and `npm run build`, then commits `dist/` to `gh-pages` and **pushes to `origin`**. Run it only when asked.

## Architecture

- **Routing.** `src/pages/[locale]/…` generates `/en/…` and `/fr/…` with `localeStaticPaths()`. Pages: home, `about/`, `skills/`, `portfolio/`, `contact/`, and `projects/[slug]/` (one page per project). `trailingSlash: 'always'`: always link with a trailing slash.
- **Redirects.** `src/pages/index.astro` (site root) sends the visitor to their language: the last locale visited (`localStorage.lang`, set in `Base.astro`), else the browser language, else English. `src/pages/[legacy].html.ts` generates the old URLs (`about.html`, `showcase-project.html#<title>`, …) as redirect pages, so existing links keep working. Both use `src/lib/redirect.ts`.
- **i18n.** All UI text lives in `src/i18n/en.json` and `src/i18n/fr.json`. Both files must have the same keys: `astro check` and a test enforce this. Use `useTranslations(locale)` from `src/i18n/index.ts`. Some values contain HTML (render them with `set:html`). In a value, `{base}` becomes `/en` or `/fr`, so translated HTML can link to local pages (`href="{base}/skills/"`). Other `{name}` placeholders come from the `params` argument.
- **Content data.** `src/data/projects.ts` (projects, images resolved from `src/assets/projects/<slug>/` with `import.meta.glob`; a wrong file name fails the build), `src/data/career.ts` (tag-sphere technologies, skill bars, jobs), `src/data/profile.ts` (contact details, social links). Text fields in these files hold translation keys, not text.
- **Images.** Project images go through `ProjectImage.astro` (AVIF with a WebP fallback, several widths; SVGs as they are). Put new images in `src/assets/projects/<slug>/`, not in `public/`. `public/` holds only files served as they are: favicon, `img/banner.png` (README and `og:image`), `vendor/tagcanvas.js`, and `.nojekyll` (without it, GitHub Pages hides the `_astro/` folder).
- **Client scripts.** All pages are static HTML. The small TypeScript modules in `src/scripts/` (header menu and animation switch, carousel, tag sphere, contact form) are imported from `<script>` tags in their components. Every feature must work, or degrade cleanly, without JavaScript: the `js` class on `<html>` gates the JS-only styles.
- **Motion.** `<html data-motion="running|paused">` is set before first paint by the inline script in `Base.astro`. It comes from `localStorage.motion`, or from `prefers-reduced-motion`. The header button toggles it and sends a `motionchange` event (the tag sphere listens to it). `global.css` pauses all CSS animations when the value is `paused`. Give entrance animations (such as `.skill-bar-fill`) `animation: none` in that state, or they freeze on their first frame.
- **Contact form.** There is no backend. `src/scripts/contact.ts` builds a `mailto:` URL from the letter text. Without JavaScript, the form uses a native `mailto:` submit. In `ContactLetter.astro`, the `<!-- prettier-ignore -->` paragraph must stay on one line around the inputs: a line break before "," or "." renders as a space.
- **Styling.** One global stylesheet, `src/styles/global.css`, with theme tokens on `:root` (sea, parchment, gold, rum red). The fonts (Pirata One, Alegreya) are self-hosted through `@fontsource`. Shared classes: `.parchment` (paper card), `.btn` / `.btn-ghost`, `.seal` (wax-seal tag), `.section`, `.container`. The decorative SVGs (ship, compass rose, ship's wheel logo, treasure map) are in `src/components/art/`.
- **Vendor code.** `public/vendor/tagcanvas.js` is TagCanvas 2.11 (LGPL). Keep it unmodified. Its `Start()` returns nothing and throws when it fails.
