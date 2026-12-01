import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { ShipWheel } from '../../shared/art/ship-wheel';

/**
 * Pre-rendered as /en/404/ and /fr/404/; the English one is copied to /404.html, which GitHub Pages
 * serves for every unknown URL. Links are absolute so they work from any URL.
 */
@Component({
  selector: 'app-not-found-page',
  imports: [TranslatePipe, ShipWheel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="lost">
      <div class="container">
        <app-ship-wheel />
        <h1>{{ 'notFound.title' | translate }}</h1>
        <p class="lead">{{ 'notFound.text' | translate }}</p>
        <div class="btn-row">
          <a class="btn" href="/en/" hreflang="en" lang="en">Back to port</a>
          <a class="btn btn-ghost" href="/fr/" hreflang="fr" lang="fr">Retour au port</a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: '',
      alternates: false,
      title: t('notFound.pageTitle'),
      description: t('notFound.text'),
    }));
  }
}
