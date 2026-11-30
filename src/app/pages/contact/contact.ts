import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { ContactInfo } from '../../features/contact-info';
import { ContactLetter } from '../../features/contact-letter';
import { SectionHeading } from '../../shared/section-heading';

@Component({
  selector: 'app-contact-page',
  imports: [TranslatePipe, ContactInfo, ContactLetter, SectionHeading],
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
          <p class="lead">{{ 'contact.teaser' | translate }}</p>
        </header>
        <div class="contact-grid">
          <app-contact-letter />
          <aside app-contact-info></aside>
        </div>
      </div>
    </section>
  `,
})
export class ContactPage {
  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: 'contact/',
      title: t('meta.contactTitle'),
      description: t('meta.contactDescription'),
    }));
  }
}
