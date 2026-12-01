import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'arrowDown'
  | 'arrowLeft'
  | 'chevronLeft'
  | 'chevronRight'
  | 'external'
  | 'pause'
  | 'play'
  | 'phone'
  | 'mail'
  | 'pin'
  | 'xMark'
  | 'menu'
  | 'compass'
  | 'plus'
  | 'minus'
  | 'bottle'
  | 'expand';

/** Small 24×24 stroke icons. Decorative by default; pass `label` to expose one to assistive technology. */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'icon' },
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
      [attr.aria-hidden]="label() ? null : 'true'"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label() ?? null"
    >
      @switch (name()) {
        @case ('arrowDown') {
          <path d="M12 4v16M5 13l7 7 7-7" />
        }
        @case ('arrowLeft') {
          <path d="M20 12H4M11 5l-7 7 7 7" />
        }
        @case ('chevronLeft') {
          <path d="M15 5l-7 7 7 7" />
        }
        @case ('chevronRight') {
          <path d="M9 5l7 7-7 7" />
        }
        @case ('external') {
          <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        }
        @case ('pause') {
          <path d="M9 5v14M15 5v14" stroke-width="3" />
        }
        @case ('play') {
          <path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor" />
        }
        @case ('phone') {
          <path
            d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"
          />
        }
        @case ('mail') {
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        }
        @case ('pin') {
          <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        }
        @case ('xMark') {
          <path d="M5 5l14 14M19 5L5 19" stroke-width="4" />
        }
        @case ('menu') {
          <path d="M4 7h16M4 12h16M4 17h16" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" stroke-width="2.5" />
        }
        @case ('minus') {
          <path d="M5 12h14" stroke-width="2.5" />
        }
        @case ('expand') {
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        }
        @case ('compass') {
          <circle cx="12" cy="12" r="9" />
          <path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor" />
        }
        @case ('bottle') {
          <path
            d="M10 2h4v3l1 2v2.5a3 3 0 0 1 1 2.2V20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-8.3a3 3 0 0 1 1-2.2V7l1-2z"
          />
          <path d="M10 14h4M10 17h4" />
        }
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly label = input<string>();
}
