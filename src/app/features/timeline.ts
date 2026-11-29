import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { type Job, jobs } from '../data/career';
import { Icon } from '../shared/icon';

@Component({
  selector: 'ol[app-timeline]',
  imports: [TranslatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'timeline' },
  template: `
    @for (job of jobs; track job.title) {
      <li class="timeline-item parchment">
        <app-icon name="xMark" class="timeline-marker" />
        <h3>{{ job.title | translate }}</h3>
        <p class="timeline-meta">
          <span>{{ job.company }}</span>
          <span
            >{{ isKey(job.period) ? (job.period.key | translate) : job.period
            }}{{ job.current ? '–' + ('work.today' | translate) : '' }}</span
          >
        </p>
        <p class="timeline-missions">{{ job.missions | translate }}</p>
      </li>
    }
  `,
})
export class Timeline {
  protected readonly jobs = jobs;

  protected isKey(period: Job['period']): period is { key: string } {
    return typeof period !== 'string';
  }
}
