import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { profile } from '../data/profile';
import { Socials } from '../layout/socials';
import { TreasureMap } from '../shared/art/treasure-map';
import { Icon } from '../shared/icon';

@Component({
  selector: 'aside[app-contact-info]',
  imports: [TranslatePipe, Socials, TreasureMap, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'logbook', 'aria-labelledby': 'contact-info-title' },
  template: `
    <h2 id="contact-info-title">{{ 'contact.title' | translate }}</h2>
    <ul class="contact-list">
      <li>
        <app-icon name="phone" />
        <span>
          <small>{{ 'contact.phone' | translate }}</small>
          <a [href]="'tel:' + profile.phone">{{ profile.phoneDisplay }}</a>
        </span>
      </li>
      <li>
        <app-icon name="mail" />
        <span>
          <small>{{ 'contact.email' | translate }}</small>
          <a [href]="'mailto:' + profile.email">{{ profile.email }}</a>
        </span>
      </li>
      <li>
        <app-icon name="pin" />
        <span>
          <small>{{ 'contact.location' | translate }}</small>
          <span>{{ 'contact.inParis' | translate }}</span>
        </span>
      </li>
    </ul>
    <a class="treasure-map parchment" [href]="profile.mapUrl" target="_blank" rel="noopener">
      <app-treasure-map />
      <span
        ><span>{{ 'contact.xMarks' | translate }}</span> ·
        <span>{{ 'contact.mapLink' | translate }}</span></span
      >
    </a>
    <p class="eyebrow">{{ 'contact.findMe' | translate }}</p>
    <ul app-socials></ul>
  `,
})
export class ContactInfo {
  protected readonly profile = profile;
}
