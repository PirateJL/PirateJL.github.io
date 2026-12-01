import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Global "pause animations" switch.
 * The inline script in index.html sets `<html data-motion>` before first paint
 * (from localStorage, else from prefers-reduced-motion). This service reads it and keeps it in sync.
 * global.css pauses every CSS animation when the value is `paused`.
 */
@Injectable({ providedIn: 'root' })
export class Motion {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly paused = signal(this.isBrowser && this.root.getAttribute('data-motion') === 'paused');

  toggle(): void {
    const paused = !this.paused();
    this.paused.set(paused);
    this.root.setAttribute('data-motion', paused ? 'paused' : 'running');
    if (!this.isBrowser) return;
    try {
      localStorage.setItem('motion', paused ? 'paused' : 'running');
    } catch {
      // Storage can be blocked; the choice then lasts until the next page load.
    }
  }
}
