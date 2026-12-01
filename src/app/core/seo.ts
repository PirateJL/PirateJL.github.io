import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { Language } from './language';
import { LANGS, OG_LOCALE, SITE_URL, pageUrl } from './locale';

export interface PageMeta {
  title: string;
  description: string;
  /** Page path without the language prefix, with a trailing slash (`about/`, `` for home). */
  path: string;
  /** False for pages that exist in one version only (404): no canonical, no hreflang, no language switch. */
  alternates?: boolean;
  /** Share image (og:image): a JPEG or PNG path relative to the site root. Default: the site banner. */
  image?: string;
  /** Structured data (schema.org), written as a JSON-LD script in <head>. */
  jsonLd?: Record<string, unknown>;
}

/**
 * Sets the title, description, canonical, hreflang, Open Graph tags and JSON-LD of the current page.
 * Pages call `update(() => ({ … }))` in their constructor. The function runs again when the language
 * changes (pages are reused across languages) or when a signal it reads changes.
 * Pre-rendering writes the tags into the static HTML.
 */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly language = inject(Language);

  /** Current page path, read by the header's language switch. `null` hides the switch. */
  readonly path = signal<string | null>('');

  private readonly page = signal<(() => PageMeta) | null>(null);

  constructor() {
    effect(() => {
      const page = this.page();
      this.language.current(); // Re-apply when the language changes.
      if (page) this.apply(page());
    });
  }

  update(page: () => PageMeta): void {
    this.page.set(page);
  }

  private apply(page: PageMeta): void {
    const lang = this.language.current();
    const alternates = page.alternates ?? true;
    const url = pageUrl(lang, page.path);
    this.path.set(alternates ? page.path : null);

    this.title.setTitle(page.title);
    this.meta.updateTag({ name: 'description', content: page.description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: 'Jean-Laurent Duzant' });
    this.meta.updateTag({ property: 'og:title', content: page.title });
    this.meta.updateTag({ property: 'og:description', content: page.description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: `${SITE_URL}/${page.image ?? 'img/banner.png'}` });
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALE[lang] });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    this.document.head.querySelectorAll('[data-seo]').forEach((element) => element.remove());
    if (alternates) {
      this.addLink('canonical', url);
      for (const alternate of LANGS) {
        this.addLink('alternate', pageUrl(alternate, page.path), alternate);
      }
      this.addLink('alternate', pageUrl('en', page.path), 'x-default');
    }
    if (page.jsonLd) {
      const script = this.document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.setAttribute('data-seo', '');
      // Escape "<" so a text value can never close the script element.
      script.textContent = JSON.stringify(page.jsonLd).replace(/</g, '\\u003c');
      this.document.head.appendChild(script);
    }
  }

  private addLink(rel: string, href: string, hreflang?: string): void {
    const link = this.document.createElement('link');
    link.setAttribute('rel', rel);
    link.setAttribute('href', href);
    if (hreflang) link.setAttribute('hreflang', hreflang);
    link.setAttribute('data-seo', '');
    this.document.head.appendChild(link);
  }
}
