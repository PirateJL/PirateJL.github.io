import { ChangeDetectionStrategy, Component } from '@angular/core';

import { socials } from '../data/profile';

@Component({
  selector: 'ul[app-socials]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'socials' },
  template: `
    @for (social of socials; track social.name) {
      <li>
        <a
          [href]="social.url"
          target="_blank"
          rel="noopener me"
          [attr.aria-label]="social.name"
          [title]="social.name"
        >
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
            <path [attr.d]="social.iconPath" />
          </svg>
        </a>
      </li>
    }
  `,
})
export class Socials {
  protected readonly socials = socials;
}
