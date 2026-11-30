import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LangPathPipe } from '../core/language';
import { skillTiers } from '../data/career';
import { projects } from '../data/projects';

const projectTitles = new Map(projects.map((project) => [project.slug, project.title]));

// Fail at build time (pre-rendering) when a skill points to an unknown project.
for (const skill of skillTiers.flatMap((tier) => tier.skills)) {
  for (const slug of skill.projects ?? []) {
    if (!projectTitles.has(slug)) throw new Error(`Skill "${skill.name}": unknown project "${slug}"`);
  }
}

@Component({
  selector: 'div[app-skill-tiers]',
  imports: [RouterLink, TranslatePipe, LangPathPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'skill-tiers parchment' },
  template: `
    @for (tier of tiers; track tier.title; let i = $index) {
      <section class="skill-tier" [style.--i]="i">
        <h3>{{ tier.title | translate }}</h3>
        <p class="skill-tier-meaning">{{ tier.meaning | translate }}</p>
        <ul class="skill-list">
          @for (skill of tier.skills; track skill.name) {
            <li>
              <span class="skill-name">{{ skill.name }}</span>
              @if (skill.projects; as slugs) {
                <span class="skill-proof">
                  {{ 'skills.usedIn' | translate }}
                  @for (slug of slugs; track slug; let last = $last) {
                    <a [routerLink]="'projects/' + slug + '/' | langPath">{{ titles.get(slug) }}</a>{{
                      last ? '' : ','
                    }}
                  }
                </span>
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class SkillTiers {
  protected readonly tiers = skillTiers;
  protected readonly titles = projectTitles;
}
