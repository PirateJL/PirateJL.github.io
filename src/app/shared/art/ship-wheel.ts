import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Ship's wheel used as the site logo. With `monogram`, "JL" sits in the hub. */
@Component({
  selector: 'app-ship-wheel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'art' },
  template: `
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g fill="currentColor" stroke="currentColor">
        @for (angle of angles; track angle) {
          <g [attr.transform]="'rotate(' + angle + ' 50 50)'">
            <line x1="50" y1="50" x2="50" y2="9" stroke-width="5" stroke-linecap="round" />
            <circle cx="50" cy="7" r="5" stroke="none" />
          </g>
        }
        <circle cx="50" cy="50" r="31" fill="none" stroke-width="6" />
        <circle cx="50" cy="50" r="25" fill="none" stroke-width="1.5" />
        <circle cx="50" cy="50" [attr.r]="monogram() ? 16 : 10" stroke="none" />
      </g>
      @if (monogram()) {
        <text
          x="50"
          y="57"
          text-anchor="middle"
          font-family="'Pirata One', Georgia, serif"
          font-size="20"
          fill="#050f18"
        >
          JL
        </text>
      }
    </svg>
  `,
})
export class ShipWheel {
  readonly monogram = input(false);
  protected readonly angles = [0, 45, 90, 135, 180, 225, 270, 315];
}
