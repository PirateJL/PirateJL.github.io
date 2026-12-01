import { ChangeDetectionStrategy, Component } from '@angular/core';

interface Mast {
  x: number;
  top: number;
  /** Half width of the sails. */
  w: number;
}

const MASTS: Mast[] = [
  { x: 66, top: 34, w: 25 },
  { x: 102, top: 16, w: 30 },
  { x: 138, top: 30, w: 25 },
];

/** Two square sails per mast, bellied by the wind. */
function sails({ x, top, w }: Mast): string[] {
  const y1 = top + 8;
  const y2 = top + 40;
  return [
    `M${x - w} ${y1} Q${x} ${y1 + 8} ${x + w} ${y1} L${x + w - 3} ${y1 + 26} Q${x} ${y1 + 34} ${x - w + 3} ${y1 + 26} Z`,
    `M${x - w - 4} ${y2} Q${x} ${y2 + 9} ${x + w + 4} ${y2} L${x + w + 1} ${y2 + 32} Q${x} ${y2 + 41} ${x - w - 1} ${y2 + 32} Z`,
  ];
}

/** Moonlight on the right half of the lower sail. */
function moonlight({ x, top, w }: Mast): string {
  const y2 = top + 40;
  return `M${x} ${y2 + 4} Q${x + w / 2} ${y2 + 6} ${x + w} ${y2} L${x + w + 1} ${y2 + 32} Q${x + w / 2} ${y2 + 38} ${x} ${y2 + 37} Z`;
}

/** Three-masted ship silhouette. Fill follows `currentColor`. */
@Component({
  selector: 'app-ship',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'art' },
  template: `
    <svg viewBox="0 0 220 170" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d="M30 118 L2 96" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        <path d="M102 22 L8 100 L60 104 Z" opacity="0.92" />
        @for (mast of masts; track mast.x) {
          <rect
            [attr.x]="mast.x - 1.75"
            [attr.y]="mast.top"
            width="3.5"
            [attr.height]="124 - mast.top"
            rx="1"
          />
        }
        @for (d of sailPaths; track $index) {
          <path [attr.d]="d" />
        }
        <path d="M102 16 L102 4 L124 7 L118 10 L124 13 L102 13 Z" />
        <path d="M24 116 L196 116 L208 98 L170 98 L170 116 Z" />
        <path d="M22 116 L208 116 L190 146 Q114 158 40 146 Z" />
      </g>
      <g fill="#fff3cf" opacity="0.14">
        @for (d of lightPaths; track $index) {
          <path [attr.d]="d" />
        }
      </g>
      <g fill="#e8b84a" opacity="0.75">
        @for (x of gunPorts; track x) {
          <rect [attr.x]="x" y="125" width="7" height="5" rx="1" />
        }
      </g>
    </svg>
  `,
})
export class Ship {
  protected readonly masts = MASTS;
  protected readonly sailPaths = MASTS.flatMap(sails);
  protected readonly lightPaths = MASTS.map(moonlight);
  protected readonly gunPorts = [56, 80, 104, 128, 152];
}
