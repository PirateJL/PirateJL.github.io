/** Turns the letter into text, with each input replaced by what the visitor typed. */
function letterText(body: HTMLElement): string {
  const clone = body.cloneNode(true) as HTMLElement;
  const originals = body.querySelectorAll<HTMLInputElement>('input');
  clone.querySelectorAll('input').forEach((input, index) => {
    // Padded with spaces: HTML compression removes the whitespace around the inputs.
    input.replaceWith(document.createTextNode(` ${originals[index]?.value.trim() ?? ''} `));
  });
  return Array.from(clone.querySelectorAll('p'))
    .map((p) =>
      (p.textContent ?? '')
        .replace(/\s+/g, ' ')
        .replace(/\s+([,.])/g, '$1')
        .trim(),
    )
    .join('\n\n');
}

export function buildMailto(form: HTMLFormElement): string {
  const body = form.querySelector<HTMLElement>('[data-letter-body]');
  const data = new FormData(form);
  const project = String(data.get('project') ?? '').trim();
  const message = String(data.get('message') ?? '').trim();
  const subject = (form.dataset.subject ?? '{project}').replace('{project}', project);
  const text = [body ? letterText(body) : '', message].filter(Boolean).join('\n\n');
  return `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

export function initContactForm(): void {
  document.querySelectorAll<HTMLFormElement>('[data-contact-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const href = buildMailto(form);
      form.dataset.mailto = href; // Read by the end-to-end test.
      window.location.href = href;
    });
  });
}
