/** Adds previous/next buttons, a counter and arrow keys to scroll-snap galleries. */
export function initCarousels(): void {
  document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector<HTMLElement>('.carousel-track');
    const prev = carousel.querySelector<HTMLButtonElement>('[data-prev]');
    const next = carousel.querySelector<HTMLButtonElement>('[data-next]');
    const counter = carousel.querySelector<HTMLElement>('[data-counter]');
    if (!track || !prev || !next) return;

    const slides = Array.from(track.children) as HTMLElement[];
    let current = 0;

    const update = () => {
      prev.disabled = current === 0;
      next.disabled = current === slides.length - 1;
      if (counter) counter.textContent = `${current + 1} / ${slides.length}`;
    };

    const goTo = (index: number) => {
      current = Math.max(0, Math.min(slides.length - 1, index));
      track.scrollTo({ left: slides[current].offsetLeft - track.offsetLeft });
      update();
    };

    prev.addEventListener('click', () => goTo(current - 1));
    next.addEventListener('click', () => goTo(current + 1));
    track.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goTo(current - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goTo(current + 1);
      }
    });

    // Keep the counter right when the user swipes or scrolls by hand.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            current = slides.indexOf(entry.target as HTMLElement);
            update();
          }
        }
      },
      { root: track, threshold: 0.6 },
    );
    slides.forEach((slide) => observer.observe(slide));
    update();
  });
}
