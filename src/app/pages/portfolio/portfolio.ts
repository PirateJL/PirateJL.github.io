import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { projects } from '../../data/projects';
import { ProjectGrid } from '../../features/project-grid';
import { SectionHeading } from '../../shared/section-heading';

@Component({
  selector: 'app-portfolio-page',
  imports: [TranslatePipe, ProjectGrid, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section page-header">
      <div class="container">
        <header
          app-section-heading
          level="h1"
          [eyebrow]="'portfolio.eyebrow' | translate"
          [title]="'portfolio.title' | translate"
        >
          <div class="lead" [innerHTML]="'portfolio.intro' | translate"></div>
        </header>
        <ul app-project-grid [projects]="projects" headingLevel="h2"></ul>
      </div>
    </section>
  `,
})
export class PortfolioPage {
  protected readonly projects = projects;

  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: 'portfolio/',
      title: t('meta.portfolioTitle'),
      description: t('meta.portfolioDescription'),
    }));
  }
}
