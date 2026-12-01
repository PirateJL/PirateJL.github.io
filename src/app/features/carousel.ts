import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Language, injectT } from '../core/language';
import { imageEntry, isSvg } from '../data/images';
import { Icon } from '../shared/icon';
import { ProjectImage } from '../shared/project-image';

/**
 * Screenshot gallery. The pre-rendered HTML is a horizontal scroll-snap list that works without
 * JavaScript; once hydrated, previous/next buttons, a counter and arrow keys are available.
 */
@Component({
  selector: 'section[app-carousel]',
  imports: [TranslatePipe, Icon, ProjectImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'carousel', 'aria-roledescription': 'carousel', '[attr.aria-label]': 'galleryLabel()' },
  template: `
    <h2 class="sr-only">{{ 'project.gallery' | translate }}</h2>
    <ul
      #track
      class="carousel-track"
      tabindex="0"
      [attr.aria-label]="'project.gallery' | translate"
      (keydown.arrowLeft)="go(-1, $event)"
      (keydown.arrowRight)="go(1, $event)"
    >
      @for (slide of slides(); track slide.key) {
        <li aria-roledescription="slide" [attr.aria-label]="slide.n + ' / ' + slides().length">
          <a
            [href]="slide.full"
            target="_blank"
            rel="noopener"
            [title]="'project.openFull' | translate: { n: slide.n }"
          >
            <app-project-image
              [image]="slide.key"
              [alt]="'project.imageAlt' | translate: { title: title(), n: slide.n }"
              sizes="(min-width: 960px) 40rem, 92vw"
              [eager]="slide.n === 1"
            />
          </a>
        </li>
      }
    </ul>
    @if (slides().length > 1) {
      <div class="carousel-controls">
        <button
          class="icon-btn doubloon"
          type="button"
          [disabled]="current() === 0"
          (click)="go(-1)"
          [attr.aria-label]="'project.prev' | translate"
        >
          <app-icon name="chevronLeft" />
        </button>
        <span class="carousel-counter" aria-live="polite" data-counter
          >{{ current() + 1 }} / {{ slides().length }}</span
        >
        <button
          class="icon-btn doubloon"
          type="button"
          [disabled]="current() === slides().length - 1"
          (click)="go(1)"
          [attr.aria-label]="'project.next' | translate"
        >
          <app-icon name="chevronRight" />
        </button>
      </div>
    }
  `,
})
export class Carousel {
  readonly title = input.required<string>();
  /** Image keys: `<slug>/<file>`. */
  readonly images = input.required<string[]>();

  private readonly language = inject(Language);
  private readonly t = injectT();
  /** Follows the language: the page is reused when it changes. */
  protected readonly galleryLabel = computed(() => (this.language.current(), this.t('project.gallery')));
  protected readonly current = signal(0);
  protected readonly slides = computed(() =>
    this.images().map((key, index) => {
      const entry = imageEntry(key);
      return { key, n: index + 1, full: isSvg(entry) ? entry.svg : entry.full };
    }),
  );

  private readonly track = viewChild.required<ElementRef<HTMLUListElement>>('track');

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Keep the counter right when the visitor swipes or scrolls by hand.
    afterNextRender(() => {
      const track = this.track().nativeElement;
      const items = Array.from(track.children);
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) this.current.set(items.indexOf(entry.target));
          }
        },
        { root: track, threshold: 0.6 },
      );
      items.forEach((item) => observer.observe(item));
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected go(step: number, event?: Event): void {
    event?.preventDefault();
    const index = Math.max(0, Math.min(this.slides().length - 1, this.current() + step));
    const track = this.track().nativeElement;
    const slide = track.children[index] as HTMLElement | undefined;
    if (!slide) return;
    this.current.set(index);
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft });
  }
}
