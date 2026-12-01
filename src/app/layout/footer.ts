import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Socials } from './socials';

@Component({
  selector: 'footer[app-site-footer]',
  imports: [TranslatePipe, Socials],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'site-footer' },
  template: `
    <div class="container">
      <p>
        © {{ year }} · <span>{{ 'footer.madeBy' | translate }}</span> ·
        <span>{{ 'footer.builtWith' | translate }}</span>
      </p>
      <ul app-socials></ul>
    </div>
  `,
})
export class SiteFooter {
  protected readonly year = new Date().getFullYear();
}
