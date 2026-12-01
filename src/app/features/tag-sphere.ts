import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  afterNextRender,
  effect,
  inject,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Motion } from '../core/motion';
import { projects } from '../data/projects';
import { type Technology, technologies } from '../data/technologies';

interface TagCanvasApi {
  /** Returns nothing; throws when the canvas cannot be used. */
  Start(canvasId: string, listId: string, options: Record<string, unknown>): void;
  Pause(canvasId: string): void;
  Resume(canvasId: string): void;
}

declare global {
  interface Window {
    TagCanvas?: TagCanvasApi;
  }
}

const CANVAS_ID = 'tag-sphere-canvas';
const LIST_ID = 'tag-sphere-list';

/** Tag size = number of projects built with the technology (a count, not a self-rating). */
const tags = (Object.entries(technologies) as [Technology, string][]).map(([name, url]) => ({
  name,
  url,
  projects: projects.filter((project) => project.stack.includes(name)).length,
}));

/**
 * 3D tag sphere (TagCanvas, LGPL, served from vendor/). The list is real HTML:
 * it shows as chips when the canvas cannot start or JavaScript is off.
 */
@Component({
  selector: 'figure[app-tag-sphere]',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tag-sphere', '[attr.data-ready]': 'ready()', 'data-tag-sphere': '' },
  template: `
    <canvas [id]="canvasId" width="500" height="500" aria-hidden="true"></canvas>
    <ul class="tag-list" [id]="listId">
      @for (tag of tags; track tag.name) {
        <li>
          <!-- TagCanvas maps the weights to sizes: + 1 keeps the technologies used in no project visible. -->
          <a [href]="tag.url" target="_blank" rel="noopener" [attr.data-weight]="tag.projects + 1">{{
            tag.name
          }}</a>
        </li>
      }
    </ul>
    <figcaption class="tag-sphere-hint">
      <span>{{ 'about.sphereTitle' | translate }}</span> ·
      <span>{{ 'about.sphereScale' | translate }}</span>
      <span>{{ 'about.sphereHint' | translate }}</span>
    </figcaption>
  `,
})
export class TagSphere {
  private readonly document = inject(DOCUMENT);
  private readonly motion = inject(Motion);

  protected readonly tags = tags;
  protected readonly canvasId = CANVAS_ID;
  protected readonly listId = LIST_ID;
  protected readonly ready = signal(false);
  private readonly started = signal(false);

  constructor() {
    afterNextRender(() => void this.start());

    effect(() => {
      const paused = this.motion.paused();
      if (!this.started()) return;
      if (paused) window.TagCanvas?.Pause(CANVAS_ID);
      else window.TagCanvas?.Resume(CANVAS_ID);
    });
  }

  private async start(): Promise<void> {
    try {
      await this.loadScript('vendor/tagcanvas.js');
    } catch {
      return; // The list stays visible as chips.
    }
    const tagCanvas = window.TagCanvas;
    if (!tagCanvas) return;

    // Tags are drawn on the canvas: wait for Alegreya so they do not use the fallback font.
    await this.document.fonts.ready;

    // The canvas must be visible before TagCanvas measures it.
    this.ready.set(true);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    try {
      tagCanvas.Start(CANVAS_ID, LIST_ID, {
        textColour: '#e8b84a',
        textFont: "'Alegreya Variable', Georgia, serif",
        outlineColour: '#6fdccf',
        outlineMethod: 'colour',
        reverse: true,
        depth: 0.8,
        maxSpeed: 0.05,
        weight: true,
        weightFrom: 'data-weight',
        weightSizeMin: 14,
        weightSizeMax: 30,
        wheelZoom: false,
      });
    } catch {
      this.ready.set(false);
      return;
    }
    // Pausing before the first frame leaves the canvas blank: let it draw once first.
    setTimeout(() => this.started.set(true), 300);
  }

  private loadScript(src: string): Promise<void> {
    if (window.TagCanvas) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = this.document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Cannot load ${src}`));
      this.document.head.append(script);
    });
  }
}
