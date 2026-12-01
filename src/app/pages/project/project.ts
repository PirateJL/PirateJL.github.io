import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LangPathPipe, injectT } from '../../core/language';
import { TranslatePipe } from '@ngx-translate/core';

import { Seo } from '../../core/seo';
import { linkLabel, projects, shareImage } from '../../data/projects';
import { services } from '../../data/technologies';
import { Carousel } from '../../features/carousel';
import { Icon } from '../../shared/icon';
import { TitleText } from '../../shared/title';

@Component({
  selector: 'app-project-page',
  imports: [LangPathPipe, TranslatePipe, RouterLink, Carousel, Icon, TitleText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = project();
    <section class="section page-header">
      <div class="container">
        <a class="back-link" [routerLink]="'portfolio/' | langPath">
          <app-icon name="arrowLeft" />
          <span>{{ 'project.back' | translate }}</span>
        </a>
        <div class="project-detail">
          <article class="project-info parchment">
            <h1 app-title [text]="p.title"></h1>
            <p class="project-label">{{ p.label | translate }}</p>
            <ul class="seals">
              @for (tag of p.tags; track tag) {
                <li class="seal">{{ tag | translate }}</li>
              }
            </ul>
            <div class="project-description" [innerHTML]="p.description | translate"></div>
            @if (p.stack.length) {
              <h2 class="project-stack-title">{{ 'project.stack' | translate }}</h2>
              <ul class="project-stack">
                @for (tech of p.stack; track tech) {
                  <li>{{ tech }}</li>
                }
              </ul>
            }
            @if (p.integrations; as integrations) {
              <h2 class="project-stack-title">{{ 'project.integrations' | translate }}</h2>
              <ul class="project-stack">
                @for (service of integrations; track service) {
                  <li>
                    <a [href]="services[service]" target="_blank" rel="noopener">{{ service }}</a>
                  </li>
                }
              </ul>
            }
            @if (!p.link) {
              <p class="project-label">{{ 'project.noLink' | translate }}</p>
            }
            @if (p.link || p.source || p.demo) {
              <div class="btn-row">
                @if (p.demo) {
                  <a class="btn" [routerLink]="p.demo | langPath">{{ 'project.playDemo' | translate }}</a>
                }
                @if (p.link) {
                  <a class="btn" [href]="p.link" target="_blank" rel="noopener">
                    {{ linkLabel[p.kind] | translate }}
                    <app-icon name="external" />
                  </a>
                }
                @if (p.source) {
                  <a class="btn btn-ghost" [href]="p.source" target="_blank" rel="noopener">
                    {{ 'project.viewSource' | translate }}
                    <app-icon name="external" />
                  </a>
                }
              </div>
            }
          </article>
          <section app-carousel [title]="p.title" [images]="p.gallery"></section>
        </div>
      </div>
    </section>
  `,
})
export class ProjectPage {
  /** Route parameter, bound by `withComponentInputBinding()`. The route only matches known slugs. */
  readonly slug = input.required<string>();

  protected readonly linkLabel = linkLabel;
  protected readonly services = services;
  protected readonly project = computed(() => {
    const project = projects.find((p) => p.slug === this.slug());
    if (!project) throw new Error(`Unknown project "${this.slug()}"`);
    return project;
  });

  constructor() {
    const t = injectT();
    // Re-run by Seo when the language or the project changes.
    inject(Seo).update(() => {
      const p = this.project();
      const text = t(p.description)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        path: `projects/${p.slug}/`,
        title: `${p.title} · Jean-Laurent Duzant`,
        description: text.length > 160 ? `${text.slice(0, 157)}…` : text,
        image: shareImage(p),
      };
    });
  }
}
