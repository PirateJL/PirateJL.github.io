import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { TagSphere } from '../../features/tag-sphere';
import { SectionHeading } from '../../shared/section-heading';

@Component({
  selector: 'app-about-page',
  imports: [TranslatePipe, TagSphere, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section page-header">
      <div class="container split">
        <div>
          <header
            app-section-heading
            level="h1"
            [eyebrow]="'about.eyebrow' | translate"
            [title]="'about.title' | translate"
          ></header>
          <div class="prose" [innerHTML]="'about.body' | translate"></div>
        </div>
        <figure app-tag-sphere></figure>
      </div>
    </section>
  `,
})
export class AboutPage {
  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: 'about/',
      title: t('meta.aboutTitle'),
      description: t('meta.aboutDescription'),
    }));
  }
}
