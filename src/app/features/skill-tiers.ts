import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LangPathPipe } from '../core/language';
import { skillTiers } from '../data/career';
import { projects } from '../data/projects';

/** Evidence for a skill: the projects whose stack uses it, in portfolio order. */
const tiers = skillTiers.map((tier) => ({
  ...tier,
  skills: tier.skills.map((name) => ({
    name,
    projects: projects.filter((project) => project.stack.includes(name)),
  })),
}));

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
              @if (skill.projects.length) {
                <span class="skill-proof">
                  {{ 'skills.usedIn' | translate }}
                  @for (project of skill.projects; track project.slug; let last = $last) {
                    <a [routerLink]="'projects/' + project.slug + '/' | langPath">{{ project.title }}</a>{{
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
  protected readonly tiers = tiers;
}
