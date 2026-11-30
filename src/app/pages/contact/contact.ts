import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { profile, socials } from '../../data/profile';
import { SeaChart } from '../../features/sea-chart';
import { Icon } from '../../shared/icon';
import { SectionHeading } from '../../shared/section-heading';

/**
 * "Find me" page: where to find me, without a contact form (I am not taking freelance work for now).
 * The "message in a bottle" form is parked in `features/contact-letter.ts`: to bring it back, add
 * `<app-contact-letter />` here and re-enable the contact form tests.
 */
@Component({
  selector: 'app-contact-page',
  imports: [TranslatePipe, Icon, SeaChart, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section page-header">
      <div class="container">
        <header
          app-section-heading
          level="h1"
          [eyebrow]="'contact.eyebrow' | translate"
          [title]="'contact.title' | translate"
        >
          <p class="lead">{{ 'contact.lead' | translate }}</p>
        </header>
        <section app-sea-chart></section>
        
      </div>
    </section>
  `,
})
export class ContactPage {
  protected readonly profile = profile;
  protected readonly socials = socials;

  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: 'contact/',
      title: t('meta.contactTitle'),
      description: t('meta.contactDescription'),
    }));
  }
}
