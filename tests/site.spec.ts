import { expect, test, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const locales = ['en', 'fr'] as const;
const pages = ['', 'about/', 'skills/', 'portfolio/', 'contact/', 'sail/', 'projects/isales-pro/'];

/** Collects console errors and uncaught exceptions for the page's lifetime. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** `{ a: { b: 'x' } }` → `{ 'a.b': 'x' }` */
function flatten(object: Record<string, unknown>, prefix = ''): Record<string, string> {
  return Object.entries(object).reduce<Record<string, string>>((flat, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && value !== null
      ? { ...flat, ...flatten(value as Record<string, unknown>, path) }
      : { ...flat, [path]: String(value) };
  }, {});
}

const translations = Object.fromEntries(
  locales.map((lang) => [lang, flatten(JSON.parse(readFileSync(`public/i18n/${lang}.json`, 'utf8')))]),
) as Record<(typeof locales)[number], Record<string, string>>;

/**
 * Every single-quoted string in src/app that looks like a translation key (`'nav.home'`).
 * Keys are always single-quoted (Prettier); double quotes are template expressions such as "project.title".
 */
function keysUsedInCode(): Set<string> {
  const roots = Object.keys(JSON.parse(readFileSync('public/i18n/en.json', 'utf8')));
  const pattern = new RegExp(`'((?:${roots.join('|')})\\.[\\w.]+)'`, 'g');
  const files = (readdirSync('src/app', { recursive: true }) as string[]).filter((f) =>
    /\.(ts|html)$/.test(f),
  );
  const used = new Set<string>();
  for (const file of files) {
    for (const match of readFileSync(join('src/app', file), 'utf8').matchAll(pattern)) used.add(match[1]);
  }
  return used;
}

test.describe('translation files', () => {
  test('en.json and fr.json have the same keys', () => {
    expect(Object.keys(translations.fr).sort()).toEqual(Object.keys(translations.en).sort());
  });

  test('fr.json uses the same placeholders as en.json', () => {
    for (const [key, english] of Object.entries(translations.en)) {
      const placeholders = (text: string) => (text.match(/{{\s*\w+\s*}}/g) ?? []).sort();
      expect(placeholders(translations.fr[key] ?? ''), key).toEqual(placeholders(english));
    }
  });

  test('every key used in the code exists, and every key is used', () => {
    const used = keysUsedInCode();
    const defined = new Set(Object.keys(translations.en));
    expect(
      [...used].filter((key) => !defined.has(key)),
      'missing from en.json',
    ).toEqual([]);
    expect(
      [...defined].filter((key) => !used.has(key)),
      'unused in the code',
    ).toEqual([]);
  });
});

test('each language build is translated', async ({ page }) => {
  await page.goto('/fr/');
  await expect(page.getByRole('heading', { name: 'Le coffre au trésor' })).toBeVisible();
  await page.goto('/en/');
  await expect(page.getByRole('heading', { name: 'The Treasure Chest' })).toBeVisible();
});

for (const locale of locales) {
  for (const path of pages) {
    test(`/${locale}/${path} renders translated, without errors`, async ({ page }) => {
      const errors = trackErrors(page);
      const response = await page.goto(`/${locale}/${path}`);
      expect(response?.status()).toBe(200);

      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(
        page.locator(`link[rel="alternate"][hreflang="${locale === 'en' ? 'fr' : 'en'}"]`),
      ).toHaveCount(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S{10,}/);

      const text = await page.locator('body').innerText();
      expect(text).not.toContain('{{');
      expect(text).not.toMatch(/\b(?:nav|hero|project|contact|tag)\.[a-z]+[A-Z]?\w*/);

      // Every image has an alt attribute (empty is allowed for decorative ones).
      expect(await page.locator('img:not([alt])').count()).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}

test('internal links all resolve', async ({ page, request }) => {
  const hrefs = new Set<string>();
  for (const locale of locales) {
    for (const path of pages) {
      await page.goto(`/${locale}/${path}`);
      for (const href of await page
        .locator('a[href^="/"]')
        .evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
        if (href) hrefs.add(href.split('#')[0]);
      }
    }
  }
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test.describe('root redirect follows the browser language', () => {
  test.use({ locale: 'fr-FR' });
  test('French browser goes to /fr/', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/fr\/$/);
  });
});

test.describe('root redirect falls back to English', () => {
  test.use({ locale: 'de-DE' });
  test('German browser goes to /en/', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/en\/$/);
  });
});

test('unknown URLs get the 404 page', async ({ page }) => {
  const errors = trackErrors(page);
  const response = await page.goto('/this/page/does/not/exist/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Lost at sea');
  // The 404 response itself is the only expected console error.
  expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
});

test('unknown URLs inside /fr/ get the French 404 page', async ({ page }) => {
  const response = await page.goto('/fr/cette-page-n-existe-pas/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Perdu en mer');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});

test.describe('the saved language wins over the browser language', () => {
  test.use({ locale: 'en-US' });
  test('a visit to /fr/ is remembered by the site root, and the root does not overwrite it', async ({
    page,
  }) => {
    await page.goto('/fr/about/');
    await page.goto('/');
    await expect(page).toHaveURL(/\/fr\/$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/fr\/$/);
  });
});

test('language switch keeps the current page, without a full reload', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/en/skills/');
  await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));
  await page.getByRole('link', { name: 'Lire en français' }).click();
  await expect(page).toHaveURL(/\/fr\/skills\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1, name: 'Compétences & Expérience' })).toBeVisible();
  await expect(page).toHaveTitle('Compétences · Jean-Laurent Duzant');
  expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(true);
  await page.getByRole('link', { name: 'Read in English' }).click();
  await expect(page).toHaveURL(/\/en\/skills\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Skills & Experience' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('animation switch is remembered', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'running');
  await page.getByRole('button', { name: 'Pause animations' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
  await expect(page.getByRole('button', { name: 'Play animations' })).toBeVisible();
});

test('reduced-motion users start with animations paused', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
});

test.describe('mobile menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('opens and closes', async ({ page }) => {
    await page.goto('/en/');
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    const toggle = page.getByRole('button', { name: 'Menu' });
    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
  });
});

test('project gallery moves with the buttons', async ({ page }) => {
  await page.goto('/en/projects/isales-pro/');
  const counter = page.locator('[data-counter]');
  await expect(counter).toHaveText('1 / 9');
  await expect(page.getByRole('button', { name: 'Previous image' })).toBeDisabled();
  await page.getByRole('button', { name: 'Next image' }).click();
  await expect(counter).toHaveText('2 / 9');
});

test('tag sphere starts', async ({ page }) => {
  await page.goto('/en/about/');
  await expect(page.locator('[data-tag-sphere]')).toHaveAttribute('data-ready', 'true');
});

test('the Skills page groups skills in tiers, with project links as evidence and no scores', async ({
  page,
}) => {
  await page.goto('/en/skills/');
  for (const name of ['Daily weapons', 'Trusted tools', 'Charted waters']) {
    await expect(page.getByRole('heading', { level: 3, name })).toBeVisible();
  }
  await expect(page.getByRole('meter')).toHaveCount(0);
  await page.locator('.skill-tiers').getByRole('link', { name: 'Maarch Parapheur' }).first().click();
  await expect(page).toHaveURL(/\/en\/projects\/maarch-parapheur\/$/);

  await page.goto('/fr/skills/');
  await expect(page.getByRole('heading', { level: 3, name: 'Armes du quotidien' })).toBeVisible();
});

test('the tag sphere sizes tags by project count, and project pages list their stack', async ({ page }) => {
  await page.goto('/en/about/');
  const list = page.locator('#tag-sphere-list');
  // JavaScript is in 5 projects (weight 6), Ionic in Maarch Parapheur only (weight 2), Docker in none (weight 1).
  await expect(list.locator('a', { hasText: /^JavaScript$/ })).toHaveAttribute('data-weight', '6');
  await expect(list.locator('a', { hasText: /^Ionic$/ })).toHaveAttribute('data-weight', '2');
  await expect(list.locator('a', { hasText: /^Docker$/ })).toHaveAttribute('data-weight', '1');
  await expect(list.locator('a', { hasText: /^JSON$/ })).toHaveCount(0);

  await page.goto('/en/projects/maarch-parapheur/');
  await expect(page.getByRole('heading', { level: 2, name: 'Built with' })).toBeVisible();
  await expect(page.locator('.project-stack li').first()).toHaveText('PHP');
  await expect(page.locator('.project-stack li', { hasText: 'Ionic' })).toHaveCount(1);

  // Vendors are integrations, not technologies: on the project page, not in the sphere.
  await expect(page.getByRole('heading', { level: 2, name: 'Connected to' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Yousign', exact: true })).toHaveAttribute(
    'href',
    'https://yousign.com/',
  );
  await expect(page.getByRole('link', { name: 'View the source code' })).toHaveAttribute(
    'href',
    'https://labs.maarch.org/maarch/MaarchParapheur',
  );
  await page.goto('/en/about/');
  await expect(list.locator('a', { hasText: /^Yousign$/ })).toHaveCount(0);
});

test('robots.txt and the sitemap list every page in both languages', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap: https://piratejl.github.io/sitemap.xml');

  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  const sitemap = await response.text();
  for (const lang of locales) {
    for (const path of [...pages, 'projects/pacman/']) {
      expect(sitemap).toContain(`<loc>https://piratejl.github.io/${lang}/${path}</loc>`);
    }
  }
  expect(sitemap).toContain('hreflang="x-default" href="https://piratejl.github.io/en/about/"');
  expect(sitemap).not.toContain('404');
});

test('project pages share their own image, and the home page describes the person', async ({
  page,
  request,
}) => {
  await page.goto('/en/projects/maarch-courrier/');
  // The thumbnail is an SVG, so the share image is the first raster image of the gallery.
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe(
    'https://piratejl.github.io/img/projects/maarch-courrier/maarch-courrier-admin-share.jpg',
  );
  const file = await request.get(image!.replace('https://piratejl.github.io', ''));
  expect(file.headers()['content-type']).toContain('image/jpeg');

  await page.goto('/en/about/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://piratejl.github.io/img/banner.png',
  );
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);

  await page.goto('/fr/');
  const person = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(person['@type']).toBe('Person');
  expect(person.jobTitle).toBe('Développeur back-end');
  expect(person.sameAs).toContain('https://github.com/PirateJL');
});

test('the Find me page lists the profiles and the email, without a phone number', async ({ page }) => {
  await page.goto('/en/contact/');
  await expect(page.getByRole('heading', { level: 1, name: 'Where to find me' })).toBeVisible();
  const main = page.getByRole('main');
  for (const name of ['LinkedIn', 'GitHub', 'CodePen', 'Instagram']) {
    await expect(main.getByRole('link', { name, exact: true })).toHaveAttribute('href', /^https:\/\//);
  }
  await expect(main.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute('href', /^mailto:/);
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);

  await page.getByRole('link', { name: 'Lire en français' }).click();
  await expect(page).toHaveURL(/\/fr\/contact\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Où me trouver' })).toBeVisible();
  await expect(page).toHaveTitle('Me trouver · Jean-Laurent Duzant');
});

test('the sea chart zooms and opens a port card', async ({ page }) => {
  await page.goto('/en/contact/');
  const chart = page.locator('svg.chart');
  await expect(chart).toHaveAttribute('viewBox', '0 0 1000 600');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(chart).not.toHaveAttribute('viewBox', '0 0 1000 600');
  await page.getByRole('button', { name: 'Show the whole chart' }).click();
  await expect(chart).toHaveAttribute('viewBox', '0 0 1000 600');

  await page.getByRole('button', { name: "Kraken's Hub, port of GitHub" }).click();
  const card = page.locator('.chart-panel');
  await expect(card.getByRole('heading', { name: "Kraken's Hub" })).toBeVisible();
  await expect(card.getByRole('link', { name: 'Set sail' })).toHaveAttribute(
    'href',
    'https://github.com/PirateJL',
  );
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
});

test('menu links navigate inside the app without a full reload', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Skills' })
    .click();
  await expect(page).toHaveURL(/\/en\/skills\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Skills & Experience' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(true);
  await expect(page).toHaveTitle('Skills · Jean-Laurent Duzant');
});

// The contact form is parked while I am not taking freelance work (see pages/contact/contact.ts).
// Re-enable these tests when `<app-contact-letter />` is back on the page.
test.describe.skip('contact form', () => {
  test('contact form builds a mailto link with the letter', async ({ page }) => {
    await page.goto('/en/contact/');
    await page.getByLabel('your name').fill('Anne Bonny');
    await page.getByLabel('your email').fill('anne@example.com');
    await page.getByLabel('this project').fill('a new ship');
    await page.getByLabel('Your message').fill('Ahoy!');
    await page.getByRole('button', { name: 'Send the bottle' }).click();

    const mailto = await page.locator('[data-contact-form]').getAttribute('data-mailto');
    expect(mailto).toMatch(/^mailto:[^?]+@outlook\.com\?subject=/);
    const url = new URL(mailto!);
    expect(url.searchParams.get('subject')).toBe('Portfolio: a new ship');
    const body = url.searchParams.get('body') ?? '';
    expect(body).toContain('My name is Anne Bonny, my e-mail address is anne@example.com');
    expect(body).toContain('a new ship.');
    expect(body).toContain('Ahoy!');
  });

  test('switching language keeps the page: typed text stays, texts change', async ({ page }) => {
    await page.goto('/en/contact/');
    await page.getByLabel('your name').fill('Anne Bonny');
    await page.getByRole('link', { name: 'Lire en français' }).click();
    await expect(page).toHaveURL(/\/fr\/contact\/$/);
    await expect(page.getByLabel('votre nom')).toHaveValue('Anne Bonny');
    await expect(page.getByLabel('votre e-mail')).toHaveAttribute('placeholder', 'votre e-mail');
    await expect(page.getByRole('button', { name: 'Envoyer la bouteille' })).toBeVisible();
  });
});

test('on a project page, the title and gallery label follow the language', async ({ page }) => {
  await page.goto('/en/projects/isales-pro/');
  await expect(page.locator('section.carousel')).toHaveAttribute('aria-label', 'Screenshots');
  await page.getByRole('link', { name: 'Lire en français' }).click();
  await expect(page).toHaveURL(/\/fr\/projects\/isales-pro\/$/);
  await expect(page.locator('section.carousel')).toHaveAttribute('aria-label', "Captures d'écran");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /iSales Pro est/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://piratejl.github.io/fr/projects/isales-pro/',
  );
});

test('the sailing game loads on click, sails, steers and pauses', async ({ page }) => {
  const errors = trackErrors(page);
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto('/en/projects/archetype-ecs-lib/');
  await page.getByRole('link', { name: 'Play the demo' }).click();
  await expect(page).toHaveURL(/\/en\/sail\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Trade Winds' })).toBeVisible();

  // three.js and the game are a separate chunk, fetched only on "Set sail".
  const before = scripts.length;
  await page.getByRole('button', { name: 'Set sail' }).click();
  await expect(page.getByText('Sail through the gold gate to start the clock')).toBeVisible();
  expect(scripts.length).toBeGreaterThan(before);

  const stage = page.locator('.sail-stage');
  const hud = async () => JSON.parse((await stage.getAttribute('data-hud')) ?? 'null');
  // The boat starts on a beam reach, so it picks up speed on its own.
  await expect.poll(async () => (await hud())?.knots ?? 0, { timeout: 15_000 }).toBeGreaterThan(3);

  // Steering to port turns the bow, so the wind comes from further to starboard.
  const windBefore = (await hud()).windAngle;
  await page.keyboard.down('ArrowLeft');
  await expect
    .poll(async () => windBefore - (await hud()).windAngle, { timeout: 15_000 })
    .toBeGreaterThan(10);
  await page.keyboard.up('ArrowLeft');

  await page.keyboard.press('Escape');
  const overlay = page.locator('.sail-overlay');
  await expect(overlay.getByText('Paused')).toBeVisible();
  await overlay.getByRole('button', { name: 'Resume' }).click();
  await expect(overlay).toHaveCount(0);
  expect(errors).toEqual([]);
});
