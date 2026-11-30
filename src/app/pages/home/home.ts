import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LangPathPipe, injectT } from '../../core/language';
import { Seo } from '../../core/seo';
import { projects } from '../../data/projects';
import { Hero } from '../../features/hero';
import { ProjectGrid } from '../../features/project-grid';
import { TagSphere } from '../../features/tag-sphere';
import { SectionHeading } from '../../shared/section-heading';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, TranslatePipe, LangPathPipe, Hero, ProjectGrid, TagSphere, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class HomePage {
  protected readonly featured = projects.slice((projects.length - 6),  projects.length).reverse();

  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: '',
      title: t('meta.homeTitle'),
      description: t('meta.homeDescription'),
    }));
  }
}
