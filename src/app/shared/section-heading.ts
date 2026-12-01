import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from './icon';
import { TitleText } from './title';

/** Eyebrow + big gold title. Extra content (a lead paragraph) is projected below the title. */
@Component({
  selector: 'header[app-section-heading]',
  imports: [Icon, TitleText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="eyebrow"><app-icon name="compass" />{{ eyebrow() }}</p>
    @if (level() === 'h1') {
      <h1 app-title class="section-title" [text]="title()" [attr.id]="titleId() ?? null"></h1>
    } @else {
      <h2 app-title class="section-title" [text]="title()" [attr.id]="titleId() ?? null"></h2>
    }
    <ng-content />
  `,
})
export class SectionHeading {
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
  readonly level = input<'h1' | 'h2'>('h2');
  readonly titleId = input<string>();
}
