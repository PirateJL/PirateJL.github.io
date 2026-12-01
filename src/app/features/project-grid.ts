import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LangPathPipe } from '../core/language';

import type { Project } from '../data/projects';
import { ProjectImage } from '../shared/project-image';

@Component({
  selector: 'ul[app-project-grid]',
  imports: [TranslatePipe, LangPathPipe, RouterLink, ProjectImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'project-grid' },
  template: `
    @for (project of projects(); track project.slug) {
      <li>
        <article class="project-card parchment">
          <div class="project-thumb">
            <app-project-image
              [image]="project.thumbnail"
              alt=""
              sizes="(min-width: 72rem) 20rem, (min-width: 40rem) 45vw, 90vw"
            />
          </div>
          @if (headingLevel() === 'h2') {
            <h2>
              <a [routerLink]="'projects/' + project.slug + '/' | langPath">{{ project.title }}</a>
            </h2>
          } @else {
            <h3>
              <a [routerLink]="'projects/' + project.slug + '/' | langPath">{{ project.title }}</a>
            </h3>
          }
          <p class="project-label">{{ project.label | translate }}</p>
          <ul class="seals">
            @for (tag of project.tags; track tag) {
              <li class="seal">{{ tag | translate }}</li>
            }
          </ul>
        </article>
      </li>
    }
  `,
})
export class ProjectGrid {
  readonly projects = input.required<Project[]>();
  readonly headingLevel = input<'h2' | 'h3'>('h3');
}
