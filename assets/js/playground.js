(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  function selectGroup(selector, selected) {
    document.querySelectorAll(selector).forEach(button => {
      button.setAttribute('aria-pressed', String(button === selected));
    });
  }
  const scanExamples = {
    clear: ['Ingredients: rice, barley, salt', 'Barley detected', 'Review the ingredient evidence. The demo does not assess whether food is safe.'],
    blur: ['Ingredients: r?ce, b?r?ey, sa?t', 'Unable to verify the label', 'The sample is ambiguous. Request a clearer image rather than guessing or declaring it safe.']
  };
  document.querySelectorAll('[data-kai]').forEach(button => button.addEventListener('click', () => {
    selectGroup('[data-kai]', button);
    const [label, status, note] = scanExamples[button.dataset.kai];
    $('kai-label').textContent = label;
    $('kai-status').textContent = status;
    $('kai-note').textContent = note;
  }));
  document.querySelectorAll('[data-card]').forEach(button => button.addEventListener('click', () => {
    selectGroup('[data-card]', button);
    const tilted = button.dataset.card === 'tilt';
    $('card-label').classList.toggle('foil', tilted);
    $('card-status').textContent = tilted ? 'Possible foil pattern' : 'Finish still uncertain';
    $('card-note').textContent = tilted ? 'Compare the surface reflection with catalogue variants, then manually confirm the print.' : 'Card number matches. A tilted view may help distinguish the foil pattern.';
  }));

  const steps = Array.from($('workflow-steps').children);
  const stepNotes = [
    'Check repository instructions and constraints first.',
    'Give separate agents the same context and ask for evidence.',
    'Check their assumptions against the code and requirements.',
    'Exercise the changed behaviour and relevant regressions.',
    'Inspect the final diff and approve before committing.'
  ];
  let step = 0;
  function renderWorkflow() {
    steps.forEach((item, index) => {
      item.classList.toggle('done', index < step);
      item.classList.toggle('active', index === step);
      if (index === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    $('workflow-result').textContent = 'Step ' + (step + 1) + ' of ' + steps.length + ' · ' + stepNotes[step];
    $('workflow-next').disabled = step === steps.length - 1;
  }
  $('workflow-next').addEventListener('click', () => {
    if (step < steps.length - 1) { step++; renderWorkflow(); }
  });
  $('workflow-reset').addEventListener('click', () => { step = 0; renderWorkflow(); });
  renderWorkflow();

  const scenarios = {
    healthy: { status:'200 OK', total:184, focus:'No fault detected', tone:'', spans:[
      ['API gateway',0,184,'OK','The request completed successfully. Start with the root span to see the full request duration.'],
      ['Application',18,146,'OK','The service handled the request. Its duration includes the nested database query.'],
      ['Database',43,52,'OK','The query completed normally in this synthetic example.'],
      ['Response',166,18,'OK','The response was returned to the caller.']
    ] },
    slow: { status:'200 OK · slow', total:1020, focus:'Database span', tone:'slow', spans:[
      ['API gateway',0,1020,'OK','The request succeeded, but total latency increased. Look for a long child span.'],
      ['Application',18,980,'OK','Most of the time spent in this service overlaps the database operation.'],
      ['Database',44,906,'SLOW','The synthetic database query accounts for most of the request latency. Investigate query execution and connection waits.', 'hot'],
      ['Response',998,22,'OK','The response was fast once the dependency finished.']
    ] },
    error: { status:'503 ERROR', total:372, focus:'Database connection', tone:'error', spans:[
      ['API gateway',0,372,'ERROR','The root span indicates the request failed. Inspect a child span for more context.','fault'],
      ['Application',19,332,'ERROR','The service could not complete the operation because a dependency failed.','fault'],
      ['Database',48,280,'ERROR','In this example a database connection times out. Check the failing dependency span and its error context.','fault'],
      ['Response',352,20,'503','The application returned a service-unavailable response.','fault']
    ] }
  };
  let scenario = 'healthy', selectedSpan = 0;
  const spanButtons = Array.from(document.querySelectorAll('[data-span]'));
  function renderSpan() {
    const [label, ,duration, status, explanation] = scenarios[scenario].spans[selectedSpan];
    $('span-title').textContent = label;
    $('span-duration').textContent = duration + ' ms';
    $('span-status').textContent = status;
    $('span-explanation').textContent = explanation;
    spanButtons.forEach((button, index) => {
      button.classList.toggle('selected',index === selectedSpan);
      button.setAttribute('aria-pressed',String(index === selectedSpan));
    });
  }
  function renderTrace() {
    const data = scenarios[scenario];
    $('trace-status').textContent = data.status;
    $('trace-status').className = data.tone;
    $('trace-duration').textContent = data.total + ' ms';
    $('trace-focus').textContent = data.focus;
    $('trace-scale').textContent = '0 – ' + data.total + ' ms';
    spanButtons.forEach((button, index) => {
      const [label,start,duration,status,,flag] = data.spans[index];
      const bar = button.querySelector('.span-bar');
      button.querySelector('small').textContent = duration + ' ms';
      button.classList.toggle('hot',flag === 'hot');
      button.classList.toggle('fault',flag === 'fault');
      button.setAttribute('aria-label',label + ', ' + duration + ' milliseconds, ' + status);
      bar.style.setProperty('--start', (start / data.total * 100) + '%');
      bar.style.setProperty('--len', (duration / data.total * 100) + '%');
    });
    renderSpan();
  }
  document.querySelectorAll('[data-scenario]').forEach(button => button.addEventListener('click', () => {
    selectGroup('[data-scenario]', button);
    scenario = button.dataset.scenario;
    selectedSpan = 0;
    renderTrace();
  }));
  spanButtons.forEach((button,index) => button.addEventListener('click', () => {
    selectedSpan = index;
    renderSpan();
  }));
  renderTrace();
  const reviewTrack = $('review-track');
  const reviewCards = Array.from(reviewTrack.children);
  const reviewPrev = $('review-prev');
  const reviewNext = $('review-next');
  let reviewUpdateTimer;

  function updateReviews() {
    const trackRect = reviewTrack.getBoundingClientRect();
    const visible = reviewCards.flatMap((card, index) => {
      const rect = card.getBoundingClientRect();
      return rect.left >= trackRect.left - 2 && rect.right <= trackRect.right + 2 ? [index + 1] : [];
    });
    if (visible.length) {
      const first = visible[0], last = visible[visible.length - 1];
      $('review-position').textContent = first === last
        ? first + ' of ' + reviewCards.length
        : first + '–' + last + ' of ' + reviewCards.length;
    }
    reviewPrev.setAttribute('aria-disabled', String(reviewTrack.scrollLeft <= 2));
    reviewNext.setAttribute('aria-disabled', String(
      reviewTrack.scrollLeft >= reviewTrack.scrollWidth - reviewTrack.clientWidth - 2
    ));
  }

  function moveReview(direction) {
    const button = direction < 0 ? reviewPrev : reviewNext;
    if (button.getAttribute('aria-disabled') === 'true') return;
    const step = reviewCards[1].offsetLeft - reviewCards[0].offsetLeft;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('motion-paused');
    reviewTrack.scrollBy({ left: direction * step, behavior: reduced ? 'auto' : 'smooth' });
  }

  reviewPrev.addEventListener('click', () => moveReview(-1));
  reviewNext.addEventListener('click', () => moveReview(1));
  reviewTrack.addEventListener('scroll', () => {
    clearTimeout(reviewUpdateTimer);
    reviewUpdateTimer = setTimeout(updateReviews, 120);
  }, { passive: true });
  reviewTrack.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    moveReview(event.key === 'ArrowLeft' ? -1 : 1);
  });
  window.addEventListener('resize', updateReviews);
  $('review-controls').hidden = false;
  updateReviews();

  $('cat-secret').addEventListener('click', () => {
    const visible = $('cat-reveal').hidden;
    $('cat-reveal').hidden = !visible;
    $('cat-secret').setAttribute('aria-expanded',String(visible));
  });
})();
