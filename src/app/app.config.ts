import { LocationStrategy, TrailingSlashPathLocationStrategy } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
    ),
    // Hydration also reuses the HTTP responses fetched while pre-rendering (the translation files).
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch()),
    // No fallback language: a test guarantees en.json and fr.json have the same keys, and a fallback
    // would embed both files in every page.
    provideTranslateService({
      loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json', failOnError: true }),
    }),
    // Pages are pre-rendered as <path>/index.html; GitHub Pages serves them at <path>/.
    { provide: LocationStrategy, useClass: TrailingSlashPathLocationStrategy },
  ],
};
