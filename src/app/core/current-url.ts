import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

/** Current router path (inside the locale), without query string or fragment, e.g. `/about`. */
export function injectCurrentPath() {
  const router = inject(Router);
  const clean = (url: string) => url.split(/[?#]/)[0] || '/';
  return toSignal(
    router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => clean(event.urlAfterRedirects)),
    ),
    { initialValue: clean(router.url) },
  );
}
