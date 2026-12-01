import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core';
import { Router } from '@angular/router';

import { Language } from '../../core/language';
import { Seo } from '../../core/seo';
import { ShipWheel } from '../../shared/art/ship-wheel';

/**
 * Site root. Pre-rendered as /index.html (HTTP 200, two language links without JavaScript);
 * in the browser it moves on to the last language visited, else the browser language.
 */
@Component({
  selector: 'app-root-page',
  imports: [ShipWheel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="lost">
      <div class="container">
        <app-ship-wheel />
        <h1>Jean-Laurent Duzant</h1>
        <div class="btn-row">
          <a class="btn" href="/en/" hreflang="en" lang="en">English</a>
          <a class="btn btn-ghost" href="/fr/" hreflang="fr" lang="fr">Français</a>
        </div>
      </div>
    </section>
  `,
})
export class RootPage {
  constructor() {
    inject(Seo).update(() => ({
      path: '',
      title: 'Jean-Laurent Duzant · Full-Stack Developer',
      description: 'Portfolio of Jean-Laurent Duzant, full-stack developer in Paris.',
    }));
    const language = inject(Language);
    const router = inject(Router);
    afterNextRender(() => {
      void router.navigateByUrl(`/${language.preferred()}`, { replaceUrl: true });
    });
  }
}
