(() => {
  'use strict';
  const portrait = document.querySelector('.portrait-card img');
  function showPortraitFallback() {
    portrait.hidden = true;
    portrait.parentElement.classList.add('fallback');
  }
  portrait.addEventListener('error', showPortraitFallback);
  if (portrait.complete && !portrait.naturalWidth) showPortraitFallback();

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.querySelector('.motion-toggle');
  const typed = document.querySelector('#typed-specialty');
  const labels = ['Backend engineering', 'AI platform engineering', 'Cloud development', 'Observability', 'Developer tooling', 'Mobile apps'];
  let paused = preference.matches;
  let timer;
  let word = 0, n = labels[0].length, deleting = true;
  function tick() {
    if (paused || document.hidden) return;
    const item = labels[word];
    n += deleting ? -1 : 1;
    typed.textContent = item.slice(0, n);
    if (deleting && n === 0) {
      deleting = false;
      word = (word + 1) % labels.length;
      timer = setTimeout(tick, 180);
    } else if (!deleting && n === item.length) {
      deleting = true;
      timer = setTimeout(tick, 2000);
    } else {
      timer = setTimeout(tick, deleting ? 37 : 65);
    }
  }
  function setPaused(value) {
    paused = value;
    clearTimeout(timer);
    document.documentElement.classList.toggle('motion-paused', paused);
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Resume motion' : 'Pause motion';
    button.title = button.textContent;
    if (paused) typed.textContent = labels[word];
    else { n = labels[word].length; deleting = true; timer = setTimeout(tick, 1500); }
  }
  button.addEventListener('click', () => setPaused(!paused));
  preference.addEventListener('change', event => setPaused(event.matches));
  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer);
    if (!paused && !document.hidden) timer = setTimeout(tick, 600);
  });
  setPaused(paused);
  if ('IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          reveals.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08 });
    for (const section of document.querySelectorAll('.section')) {
      const elements = section.querySelectorAll('.section-heading, .project, .experience-row');
      if (!elements.length) continue;
      section.classList.add('reveal-enabled');
      for (const element of elements) reveals.observe(element);
    }
    document.addEventListener('focusin', event => {
      event.target.closest('.project, .experience-row, .section-heading')?.classList.add('is-visible');
    });
  }
  const reading = document.querySelector('.reading-progress');
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  function updateScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    reading.style.width = max > 0 ? Math.min(100, 100 * window.scrollY / max) + '%' : '0%';
    let active = -1;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top <= window.innerHeight * 0.4) active = i;
    });
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  let queued = false;
  window.addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(() => { queued = false; updateScroll(); });
    queued = true;
  }, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();
})();
