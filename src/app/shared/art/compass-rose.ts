import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Decorative compass rose. Each point has a light and a dark half for a 3D look. */
@Component({
  selector: 'app-compass-rose',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'art' },
  template: `
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="96" stroke-width="2" />
        <circle cx="100" cy="100" r="88" stroke-width="1" stroke-dasharray="2 5" />
        <circle cx="100" cy="100" r="62" stroke-width="1.5" />
      </g>
      @for (angle of minor; track angle) {
        <g [attr.transform]="'rotate(' + angle + ' 100 100)'">
          <polygon points="100,30 107,100 100,100" fill="currentColor" opacity="0.55" />
          <polygon points="100,30 93,100 100,100" fill="currentColor" opacity="0.3" />
        </g>
      }
      @for (angle of main; track angle) {
        <g [attr.transform]="'rotate(' + angle + ' 100 100)'">
          <polygon points="100,6 111,100 100,100" fill="currentColor" />
          <polygon points="100,6 89,100 100,100" fill="currentColor" opacity="0.55" />
        </g>
      }
      <circle cx="100" cy="100" r="9" fill="currentColor" />
    </svg>
  `,
})
export class CompassRose {
  protected readonly main = [0, 90, 180, 270];
  protected readonly minor = [45, 135, 225, 315];
}
