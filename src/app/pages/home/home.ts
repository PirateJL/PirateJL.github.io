import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LangPathPipe, injectT } from '../../core/language';
import { SITE_URL } from '../../core/locale';
import { Seo } from '../../core/seo';
import { jobs, skillTiers } from '../../data/career';
import { profile, socials } from '../../data/profile';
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
  protected readonly featured = projects.slice(projects.length - 6, projects.length).reverse();

  constructor() {
    const t = injectT();
    inject(Seo).update(() => ({
      path: '',
      title: t('meta.homeTitle'),
      description: t('meta.homeDescription'),
      // Tells search engines who the site is about, and links the profiles to the same person.
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: profile.name,
        url: `${SITE_URL}/`,
        jobTitle: t(jobs[0].title),
        worksFor: { '@type': 'Organization', name: jobs[0].company },
        knowsAbout: skillTiers.flatMap((tier) => tier.skills),
        sameAs: socials.map((social) => social.url),
      },
    }));
  }
}
