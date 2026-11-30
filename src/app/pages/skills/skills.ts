import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { SkillTiers } from '../../features/skill-tiers';
import { Timeline } from '../../features/timeline';
import { SectionHeading } from '../../shared/section-heading';

@Component({
  selector: 'app-skills-page',
  imports: [TranslatePipe, SkillTiers, Timeline, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section page-header">
      <div class="container split">
        <div>
          <header
            app-section-heading
            level="h1"
            [eyebrow]="'skills.eyebrow' | translate"
            [title]="'skills.title' | translate"
          ></header>
          <div class="prose" [innerHTML]="'skills.body' | translate"></div>
        </div>
        <div>
          <h2 class="sr-only">{{ 'skills.toolsTitle' | translate }}</h2>
          <div app-skill-tiers></div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="log-title">
      <div class="container">
        <header
          app-section-heading
          [eyebrow]="'skills.logEyebrow' | translate"
          [title]="'skills.logTitle' | translate"
          titleId="log-title"
        ></header>
        <ol app-timeline></ol>
      </div>
    </section>
  `,
})
export class SkillsPage {
  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: 'skills/',
      title: t('meta.skillsTitle'),
      description: t('meta.skillsDescription'),
    }));
  }
}
