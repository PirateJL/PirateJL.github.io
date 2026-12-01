import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { injectCurrentPath } from './core/current-url';
import { SiteFooter } from './layout/footer';
import { SiteHeader } from './layout/header';

@Component({
  selector: 'app-root',
  imports: [TranslatePipe, RouterOutlet, SiteHeader, SiteFooter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" [href]="skipHref()" (click)="skipToContent($event)">{{ 'a11y.skip' | translate }}</a>
    <header app-site-header></header>
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <footer app-site-footer></footer>
  `,
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly path = injectCurrentPath();

  /**
   * With <base href="/en/">, a bare "#main" would point to the home page.
   * The full path keeps the link right without JavaScript; the click handler moves focus.
   */
  protected readonly skipHref = computed(() => `${this.path()}#main`);

  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.document.getElementById('main')?.focus();
  }
}
