import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import fr from '../src/i18n/fr.json' with { type: 'json' };

const locales = ['en', 'fr'] as const;
const pages = ['', 'about/', 'skills/', 'portfolio/', 'contact/', 'projects/isales-pro/'];

/** Collects console errors and uncaught exceptions for the page's lifetime. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('en.json and fr.json have the same keys', () => {
  expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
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

test.describe('old URLs keep working', () => {
  test.use({ locale: 'en-GB' });
  test('/about.html redirects to the new page', async ({ page }) => {
    await page.goto('/about.html');
    await expect(page).toHaveURL(/\/en\/about\/$/);
  });

  test('/showcase-project.html#<title> redirects to the project page', async ({ page }) => {
    await page.goto('/showcase-project.html#iSales%20Pro');
    await expect(page).toHaveURL(/\/en\/projects\/isales-pro\/$/);
  });
});

test('unknown URLs get the 404 page', async ({ page }) => {
  const response = await page.goto('/this/page/does/not/exist/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Lost at sea');
});

test('language switch keeps the current page', async ({ page }) => {
  await page.goto('/en/skills/');
  await page.getByRole('link', { name: 'Lire en français' }).click();
  await expect(page).toHaveURL(/\/fr\/skills\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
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
