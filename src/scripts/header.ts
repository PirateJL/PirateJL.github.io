/** Mobile menu toggle and the global "pause animations" switch. */
export function initHeader(): void {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;

  const menuButton = header.querySelector<HTMLButtonElement>('.menu-toggle');
  menuButton?.addEventListener('click', () => {
    const open = header.dataset.open !== 'true';
    header.dataset.open = String(open);
    menuButton.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.dataset.open === 'true') {
      header.dataset.open = 'false';
      menuButton?.setAttribute('aria-expanded', 'false');
      menuButton?.focus();
    }
  });

  const motionButton = header.querySelector<HTMLButtonElement>('.motion-toggle');
  if (!motionButton) return;

  const root = document.documentElement;
  const syncLabel = () => {
    const paused = root.dataset.motion === 'paused';
    const label = (paused ? motionButton.dataset.labelPlay : motionButton.dataset.labelPause) ?? '';
    motionButton.setAttribute('aria-label', label);
    motionButton.title = label;
  };

  syncLabel();
  motionButton.addEventListener('click', () => {
    root.dataset.motion = root.dataset.motion === 'paused' ? 'running' : 'paused';
    try {
      localStorage.setItem('motion', root.dataset.motion);
    } catch {
      // Storage can be blocked; the choice then lasts for this page only.
    }
    syncLabel();
    document.dispatchEvent(new CustomEvent('motionchange', { detail: root.dataset.motion }));
  });
}
