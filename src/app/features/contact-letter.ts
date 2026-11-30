import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

import { Language, injectT } from '../core/language';
import { profile } from '../data/profile';
import { Icon } from '../shared/icon';

/**
 * "Message in a bottle" letter. GitHub Pages has no backend, so sending opens the visitor's mail app
 * with a mailto: link. Before hydration (or without JavaScript), the native mailto form submit is used.
 */
@Component({
  selector: 'app-contact-letter',
  imports: [TranslatePipe, ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact-letter.html',
})
export class ContactLetter {
  protected readonly mailtoAction = `mailto:${profile.email}`;
  protected readonly lastMailto = signal<string | null>(null);

  private readonly language = inject(Language);
  private readonly t = injectT();

  /** Letter parts, shared by the template and the email body. Follow the language: the page is reused. */
  protected readonly text = computed(() => {
    this.language.current();
    return {
      hello: this.t('contact.letter.hello'),
      myNameIs: this.t('contact.letter.myNameIs'),
      yourName: this.t('contact.letter.yourName'),
      myEmailIs: this.t('contact.letter.myEmailIs'),
      yourEmail: this.t('contact.letter.yourEmail'),
      discuss: this.t('contact.letter.discuss'),
      thisProject: this.t('contact.letter.thisProject'),
    };
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    project: ['', Validators.required],
    message: [''],
  });

  protected send(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const href = this.buildMailto();
    this.lastMailto.set(href); // Read by the end-to-end test.
    window.location.href = href;
  }

  private buildMailto(): string {
    const { name, email, project, message } = this.form.getRawValue();
    const t = this.text();
    const subject = this.t('contact.subject', { project: project.trim() });
    const body = [
      `${t.hello},`,
      `${t.myNameIs} ${name.trim()}, ${t.myEmailIs} ${email.trim()} ${t.discuss} ${project.trim()}.`,
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n\n');
    return `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
}
