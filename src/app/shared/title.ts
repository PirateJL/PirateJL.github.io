import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Heading whose letters wobble on hover. Use it on a heading element: `<h2 app-title [text]="…">`.
 * Screen readers get the plain text; the letter spans are aria-hidden. Words never break.
 */
@Component({
  selector: 'h1[app-title], h2[app-title], h3[app-title]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="sr-only">{{ text() }}</span>
    <span class="title-letters" aria-hidden="true">
      @for (word of words(); track $index; let last = $last) {
        <span class="word">
          @for (char of word; track $index) {
            <span class="glyph">{{ char }}</span>
          }
        </span>
        @if (!last) {
          <span class="space"></span>
        }
      }
    </span>
  `,
})
export class TitleText {
  readonly text = input.required<string>();
  protected readonly words = computed(() =>
    this.text()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => [...word]),
  );
}
