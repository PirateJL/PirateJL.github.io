import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { injectCurrentPath } from '../core/current-url';
import { LangPathPipe, Language } from '../core/language';
import { otherLang } from '../core/locale';
import { Motion } from '../core/motion';
import { Seo } from '../core/seo';
import { ShipWheel } from '../shared/art/ship-wheel';
import { Icon } from '../shared/icon';

@Component({
  selector: 'header[app-site-header]',
  imports: [RouterLink, TranslatePipe, LangPathPipe, ShipWheel, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.html',
  host: {
    class: 'site-header',
    '[attr.data-open]': 'open()',
    '(document:keydown.escape)': 'closeMenu()',
  },
})
export class SiteHeader {
  private readonly seo = inject(Seo);
  private readonly language = inject(Language);
  protected readonly motion = inject(Motion);
  protected readonly other = computed(() => otherLang(this.language.current()));
  protected readonly open = signal(false);
  private readonly path = injectCurrentPath();

  /** Same page in the other language: an in-app navigation, translations load on the fly. */
  protected readonly switchLink = computed(() => {
    const path = this.seo.path();
    return path === null ? null : `/${this.other()}/${path}`;
  });

  /** Current section, from a path like `/en/about`. */
  protected isCurrent(section: string): boolean {
    const path = this.path()
      .replace(/^\/(en|fr)(?=\/|$)/, '')
      .replace(/\/$/, '');
    if (section === '') return path === '';
    return path === `/${section}` || (section === 'portfolio' && path.startsWith('/projects/'));
  }

  protected toggleMenu(): void {
    this.open.update((open) => !open);
  }

  protected closeMenu(): void {
    this.open.set(false);
  }
}
