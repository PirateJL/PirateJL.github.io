import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Small hand-drawn style map: an island, a dashed route and an X. */
@Component({
  selector: 'app-treasure-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'art' },
  template: `
    <svg viewBox="0 0 240 140" aria-hidden="true" focusable="false">
      <path
        d="M40 70 C40 40 80 22 120 28 C160 22 205 42 200 72 C210 100 170 120 128 114 C90 124 48 104 40 70 Z"
        fill="#cdb27a"
        stroke="#5a3e22"
        stroke-width="2"
      />
      <path d="M70 60 q8 -10 16 0 q8 -10 16 0" fill="none" stroke="#5a3e22" stroke-width="2" />
      <path d="M140 92 l6 -12 l6 12 z" fill="#3f6b3a" />
      <path d="M154 94 l5 -10 l5 10 z" fill="#3f6b3a" />
      <path
        d="M8 120 C40 130 60 96 84 88 S120 70 146 66"
        fill="none"
        stroke="#8e2420"
        stroke-width="2.5"
        stroke-dasharray="6 6"
        stroke-linecap="round"
      />
      <path d="M140 58 l16 16 M156 58 l-16 16" stroke="#8e2420" stroke-width="4" stroke-linecap="round" />
      <g transform="translate(212 26)" fill="none" stroke="#5a3e22" stroke-width="1.5">
        <circle r="14" />
        <path d="M0 -18 L3 0 L0 18 L-3 0 Z" fill="#5a3e22" />
      </g>
    </svg>
  `,
})
export class TreasureMap {}
