(() => {
  'use strict';
  const track = document.getElementById('credential-track');
  if (!track) return;
  const cards = Array.from(track.children);
  const prev = document.getElementById('credential-prev');
  const next = document.getElementById('credential-next');
  const position = document.getElementById('credential-position');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let updateTimer;

  function update() {
    const bounds = track.getBoundingClientRect();
    const visible = cards.flatMap((card, index) => {
      const box = card.getBoundingClientRect();
      return box.left >= bounds.left - 2 && box.right <= bounds.right + 2 ? [index + 1] : [];
    });
    if (visible.length) {
      const first = visible[0], last = visible[visible.length - 1];
      position.textContent = (first === last ? first : first + '–' + last) + ' of ' + cards.length;
    }
    prev.setAttribute('aria-disabled', String(track.scrollLeft <= 2));
    next.setAttribute('aria-disabled', String(track.scrollLeft >= track.scrollWidth - track.clientWidth - 2));
  }

  function move(direction) {
    const button = direction < 0 ? prev : next;
    if (button.getAttribute('aria-disabled') === 'true') return;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    const distance = Math.max(step, Math.floor(track.clientWidth / step) * step);
    const paused = reduced.matches || document.documentElement.classList.contains('motion-paused');
    track.scrollBy({left: direction * distance, behavior: paused ? 'auto' : 'smooth'});
  }

  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', () => {
    clearTimeout(updateTimer);
    updateTimer = setTimeout(update, 120);
  }, {passive: true});
  track.addEventListener('keydown', event => {
    if (event.target !== track || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  window.addEventListener('resize', update);
  document.getElementById('credential-controls').hidden = false;
  update();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!reduced.matches && !document.documentElement.classList.contains('motion-paused')) {
          entry.target.classList.add('has-entered');
        }
        observer.unobserve(entry.target);
      }
    }, {threshold: .15});
    document.querySelectorAll('.recognition-reveal').forEach(element => observer.observe(element));
  }
})();
