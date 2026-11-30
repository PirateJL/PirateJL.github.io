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
}

/**
 * Sets the title, description, canonical, hreflang and Open Graph tags of the current page.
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
    this.meta.updateTag({ property: 'og:image', content: `${SITE_URL}/img/banner.png` });
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALE[lang] });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    this.document.head.querySelectorAll('link[data-seo]').forEach((link) => link.remove());
    if (alternates) {
      this.addLink('canonical', url);
      for (const alternate of LANGS) {
        this.addLink('alternate', pageUrl(alternate, page.path), alternate);
      }
      this.addLink('alternate', pageUrl('en', page.path), 'x-default');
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
