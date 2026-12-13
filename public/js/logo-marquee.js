const marquee = document.querySelector('[data-logo-marquee]');
if (marquee && 'ResizeObserver' in window && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
  setupMarquee(marquee);
}

function setupMarquee(section) {
  const viewport = section.querySelector('.logo-marquee-window');
  const track = section.querySelector('.logo-marquee-track');
  const group = section.querySelector('.logo-marquee-group');
  const toggle = section.querySelector('[data-marquee-toggle]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 600px)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const copies = [];
  let animation;
  let distance = 0;
  let speed = 0;
  let paused = false;
  let hovered = false;
  let visible = true;

  function syncPlayback() {
    if (animation) {
      if (paused || hovered || !visible || document.hidden) animation.pause();
      else animation.play();
    }
    toggle.textContent = paused ? toggle.dataset.resume : toggle.dataset.pause;
  }

  function setCopies(count) {
    while (copies.length > count) copies.pop().remove();
    while (copies.length < count) {
      const copy = group.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('img').forEach(img => { img.alt = ''; });
      copies.push(copy);
      track.append(copy);
    }
  }

  function measure() {
    if (reduced.matches) {
      animation?.cancel();
      animation = undefined;
      setCopies(0);
      section.removeAttribute('data-moving');
      toggle.hidden = true;
      viewport.tabIndex = 0;
      return;
    }
    section.setAttribute('data-moving', '');
    toggle.hidden = false;
    viewport.tabIndex = -1;
    const nextDistance = group.getBoundingClientRect().width;
    const nextSpeed = compact.matches ? 36 : 45;
    if (!nextDistance) return;
    setCopies(Math.ceil(viewport.clientWidth / nextDistance));
    if (!animation || nextDistance !== distance || nextSpeed !== speed) {
      const offset = animation ? ((animation.currentTime / 1000 * speed) % distance) : 0;
      animation?.cancel();
      distance = nextDistance;
      speed = nextSpeed;
      animation = track.animate(
        [{ transform: 'translateX(0)' }, { transform: `translateX(-${distance}px)` }],
        { duration: distance / speed * 1000, iterations: Infinity, easing: 'linear' },
      );
      animation.currentTime = (offset % distance) / speed * 1000;
    }
    syncPlayback();
  }

  viewport.addEventListener('pointerenter', event => {
    hovered = pointer.matches && event.pointerType === 'mouse';
    syncPlayback();
  });
  viewport.addEventListener('pointerleave', () => { hovered = false; syncPlayback(); });
  toggle.addEventListener('click', () => { paused = !paused; syncPlayback(); });
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', measure);
  compact.addEventListener('change', measure);
  const resize = new ResizeObserver(measure);
  resize.observe(viewport);
  resize.observe(group);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  intersection.observe(section);
  addEventListener('pagehide', event => {
    if (event.persisted) return;
    resize.disconnect();
    intersection.disconnect();
    animation?.cancel();
  });
  measure();
}
