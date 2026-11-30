import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LangPathPipe } from '../core/language';
import { TranslatePipe } from '@ngx-translate/core';

import { CompassRose } from '../shared/art/compass-rose';
import { Ship } from '../shared/art/ship';
import { Icon } from '../shared/icon';

@Component({
  selector: 'section[app-hero]',
  imports: [LangPathPipe, TranslatePipe, RouterLink, CompassRose, Ship, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hero', 'aria-labelledby': 'hero-title' },
  template: `
    <app-compass-rose class="hero-compass" />
    <div class="container hero-content">
      <p class="hero-ahoy">{{ 'hero.ahoy' | translate }}</p>
      <h1 id="hero-title">
        <span>{{ 'hero.iam' | translate }}</span><br />
        <span class="accent">{{ 'role.fullStack' | translate }}</span>
      </h1>
      <p class="hero-specialty">{{ 'hero.specialty' | translate }}</p>
      <div class="btn-row">
        <a class="btn" [routerLink]="'portfolio/' | langPath">{{ 'hero.ctaWork' | translate }}</a>
        <a class="btn btn-ghost" [routerLink]="'contact/' | langPath">
          <app-icon name="compass" />
          <span>{{ 'hero.ctaContact' | translate }}</span>
        </a>
      </div>
    </div>
    <app-ship class="hero-ship" />
    <div class="waves" aria-hidden="true">
      <div class="wave wave-back"></div>
      <div class="wave wave-mid"></div>
      <div class="wave wave-front"></div>
    </div>
    <a class="scroll-hint" [routerLink]="[]" [fragment]="nextId()">
      <span>{{ 'hero.scroll' | translate }}</span>
      <app-icon name="arrowDown" />
    </a>
  `,
})
export class Hero {
  /** Id of the section the scroll hint points to. */
  readonly nextId = input.required<string>();
}
