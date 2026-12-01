import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { SailGame } from '../../features/sail-game';
import { SectionHeading } from '../../shared/section-heading';

/** "Trade Winds": a mini 3D sailing game, the demo of archetype-ecs-lib. */
@Component({
  selector: 'app-sail-page',
  imports: [TranslatePipe, SailGame, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section page-header">
      <div class="container">
        <header
          app-section-heading
          level="h1"
          [eyebrow]="'sail.eyebrow' | translate"
          [title]="'sail.title' | translate"
        >
          <p class="lead">{{ 'sail.lead' | translate }}</p>
        </header>
        <section app-sail-game></section>
        <div class="sail-help">
          <section class="parchment">
            <h2>{{ 'sail.help.title' | translate }}</h2>
            <ul class="sail-keys" [innerHTML]="'sail.help.keys' | translate"></ul>
            <p>{{ 'sail.help.wind' | translate }}</p>
            <p>{{ 'sail.help.trim' | translate }}</p>
            <p>{{ 'sail.help.gusts' | translate }}</p>
          </section>
          <section class="parchment">
            <h2>{{ 'sail.built.title' | translate }}</h2>
            <div [innerHTML]="'sail.built.body' | translate"></div>
          </section>
        </div>
      </div>
    </section>
  `,
})
export class SailPage {
  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: 'sail/',
      title: t('meta.sailTitle'),
      description: t('meta.sailDescription'),
    }));
  }
}
