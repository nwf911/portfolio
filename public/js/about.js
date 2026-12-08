const interests = document.querySelector('.about-interests');

if (interests) {
  const desktopMotion = matchMedia('(min-width: 900px) and (min-height: 580px) and (prefers-reduced-motion: no-preference)');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stories = [...interests.querySelectorAll('[data-interest]')];
  const slides = interests.querySelectorAll('[data-interest-slide]');
  let frame = 0;

  function syncStage() {
    frame = 0;
    const pivot = window.innerHeight * .5;
    const active = stories.find(story => story.getBoundingClientRect().bottom > pivot) || stories.at(-1);
    if (!active) return;
    for (const slide of slides) {
      slide.toggleAttribute('data-active', slide.dataset.interestSlide === active.dataset.interest);
    }
  }

  function onScroll() {
    if (!frame) frame = requestAnimationFrame(syncStage);
  }

  function configureStage() {
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(frame);
    frame = 0;
    interests.classList.toggle('has-interest-stage', desktopMotion.matches);
    if (desktopMotion.matches) {
      syncStage();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }

  desktopMotion.addEventListener('change', configureStage);
  configureStage();

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!desktopMotion.matches) entry.target.classList.add('is-revealed');
        reveal.unobserve(entry.target);
      }
    }, { threshold: .15 });
    interests.querySelectorAll('.interest-inline').forEach(visual => reveal.observe(visual));
  }
}
