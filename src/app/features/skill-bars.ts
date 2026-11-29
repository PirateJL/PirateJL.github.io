import { ChangeDetectionStrategy, Component } from '@angular/core';

import { skillLevels } from '../data/career';

@Component({
  selector: 'ul[app-skill-bars]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'skill-bars parchment' },
  template: `
    @for (skill of skills; track skill.name) {
      <li>
        <div class="skill-bar-head">
          <span>{{ skill.name }}</span>
          <span>{{ skill.level }}%</span>
        </div>
        <div
          class="skill-bar-track"
          role="meter"
          [attr.aria-label]="skill.name"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="skill.level"
        >
          <div class="skill-bar-fill" [style.--level]="skill.level + '%'"></div>
        </div>
      </li>
    }
  `,
})
export class SkillBars {
  protected readonly skills = skillLevels;
}
