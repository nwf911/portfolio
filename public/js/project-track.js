// Project Track (templates/project-track.mjs). Exhibition on wide screens: the section pins and the
// page's scroll moves the projects along one track (render: the current one full size, the others
// smaller and fainter at its sides, the rail beneath filling as it goes); a click on a neighbour,
// the rail, the index, the arrows or the arrow keys go straight to a project. Index: the list.
// Phones and reduced motion keep the page's own scroll. The mode and project are kept for the way
// back from a project page. Switching mode is one View Transition: each project's name moves from
// where it was to where it is now.
const track = document.querySelector('.project-track');
if (track) initializeTrack(track);

function initializeTrack(section) {
  const panels = [...section.querySelectorAll('.track-project')];
  if (!panels.length) return;

  const runway = section.querySelector('.track-runway');
  const layout = section.querySelector('.track-layout');
  const indexLinks = [...section.querySelectorAll('[data-track-select]')];
  const modes = [...section.querySelectorAll('[data-track-mode]')];
  const steps = [...section.querySelectorAll('[data-track-step]')];
  const stops = [...section.querySelectorAll('[data-track-go]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pinned = matchMedia('(min-width: 900px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');
  const direction = document.documentElement.dir === 'rtl' ? -1 : 1;
  const storageKey = 'portfolio-project-track';
  let active = -1;
  let frame = 0;
  let nearTrack = true;
  let restoreIndex = -1;

  section.style.setProperty('--track-intervals', panels.length - 1);
  indexLinks.forEach((link, index) => link.parentElement.style.setProperty('--track-item', index));
  // where each project after the first rests in the pinned exhibition (see .track-stop)
  section.querySelectorAll('.track-stop').forEach((stop, index) => stop.style.setProperty('--track-stop', index + 1));
  section.dataset.mode = 'exhibition';
  section.querySelectorAll('.track-modes').forEach(group => { group.hidden = false; });
  section.querySelector('.track-controls').hidden = false;

  const isPinned = () => pinned.matches && section.dataset.mode === 'exhibition';
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const stepSize = () => (runway.offsetHeight - layout.offsetHeight) / Math.max(1, panels.length - 1);

  function select(index) {
    if (active === index) return;
    active = index;
    panels.forEach((panel, position) => panel.classList.toggle('is-track-current', position === index));
    indexLinks.forEach((link, position) => {
      if (index === position) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    stops.forEach((stop, position) => (position === index ? stop.setAttribute('aria-current', 'step') : stop.removeAttribute('aria-current')));
    // aria-disabled, not disabled: a disabled button drops keyboard focus to the page
    steps.forEach(button => {
      const destination = index + Number(button.dataset.trackStep);
      button.setAttribute('aria-disabled', String(destination < 0 || destination >= panels.length));
    });
  }

  function positionOnPage(index) {
    if (isPinned()) {
      const top = parseFloat(getComputedStyle(layout).insetBlockStart) || 0;
      return window.scrollY + runway.getBoundingClientRect().top - top + index * stepSize();
    }
    const panel = panels[index];
    const margin = parseFloat(getComputedStyle(panel).scrollMarginBlockStart) || 0;
    return window.scrollY + panel.getBoundingClientRect().top - margin;
  }

  function goTo(index, instant = false) {
    if (!panels[index]) return;
    if (section.dataset.mode === 'index') select(index);
    window.scrollTo({ top: positionOnPage(index), behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' });
    schedule();
  }

  function readProgress() {
    if (isPinned()) {
      return clamp((window.scrollY - positionOnPage(0)) / Math.max(1, stepSize()), 0, panels.length - 1);
    }
    const marker = Math.min(innerHeight * .3, 180);
    const positions = panels.map(panel => panel.getBoundingClientRect().top);
    if (positions.at(-1) < innerHeight * .45 && section.getBoundingClientRect().bottom <= innerHeight + 2) {
      return panels.length - 1;
    }
    const next = positions.findIndex(top => top > marker);
    if (next === -1) return panels.length - 1;
    if (next === 0) return 0;
    const previous = positions[next - 1];
    return next - 1 + (marker - previous) / Math.max(1, positions[next] - previous);
  }

  function render() {
    frame = 0;
    if (section.dataset.mode === 'index' && active >= 0) return;
    const progress = readProgress();
    const desktop = isPinned();
    section.style.setProperty('--track-progress', (progress / Math.max(1, panels.length - 1)).toFixed(4));
    select(desktop ? Math.round(progress) : Math.floor(progress + .001));
    panels.forEach((panel, index) => {
      const delta = index - progress;
      const distance = Math.abs(delta);
      const proximity = Math.min(distance, 1);
      panel.style.setProperty('--track-scale', 1 - proximity * (desktop ? .26 : .045));
      if (desktop) {
        // the neighbours stand close enough that the next one shows at the edge
        panel.style.setProperty('--track-offset', `${direction * delta * 86}%`);
        panel.style.setProperty('--track-emphasis', 1 - proximity * .5);
        panel.style.setProperty('--track-layer', index === active ? 2 : 1);
        panel.style.setProperty('--track-visibility', distance < 1.4 ? 'visible' : 'hidden');
      }
      panel.querySelector('.track-cover').tabIndex = desktop && index !== active ? -1 : 0;
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function setMode(mode, animate = true) {
    section.dataset.mode = mode;
    if (mode === 'index') panels.forEach(panel => { panel.querySelector('.track-cover').tabIndex = 0; });
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.trackMode === mode)));
    if (animate) {
      section.classList.remove('track-mode-changing');
      requestAnimationFrame(() => section.classList.add('track-mode-changing'));
    }
  }

  indexLinks.forEach((link, index) => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!isPinned()) panels[index].focus({ preventScroll: true });
    goTo(index);
  }));
  steps.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') !== 'true') goTo(active + Number(button.dataset.trackStep));
  }));
  stops.forEach((stop, index) => stop.addEventListener('click', () => goTo(index)));
  const titles = panels.map(panel => panel.querySelector('.track-caption h3'));
  // the mode a switch still under way is heading for: a second click compares with that, not with
  // the mode the page shows until the first switch's change has run
  let heading = null, switching = null;
  modes.forEach(button => button.addEventListener('click', () => {
    const mode = button.dataset.trackMode;
    if (mode === (heading ?? section.dataset.mode)) return;
    const previous = Math.max(0, active);
    const header = section.querySelector('.track-header');
    const change = animate => {
      setMode(mode, animate);
      if (previous === 0) header.scrollIntoView({ block: 'center', behavior: 'instant' });
      else goTo(previous, true);
      render();
    };
    if (reducedMotion.matches || typeof document.startViewTransition !== 'function') return change(true);
    // one View Transition: every project's name carries its own name across the change
    titles.forEach((title, index) => title.style.setProperty('view-transition-name', `track-title-${index}`));
    document.documentElement.dataset.localTransition = 'track';
    heading = mode;
    const transition = switching = document.startViewTransition(() => change(false));
    transition.ready.catch(() => {}); // a second switch mid-way skips this one: not an error
    transition.finished.catch(() => {}).finally(() => {
      if (switching !== transition) return; // a later switch took over and cleans up after itself
      switching = heading = null;
      titles.forEach(title => title.style.removeProperty('view-transition-name'));
      delete document.documentElement.dataset.localTransition;
    });
  }));

  // arrow keys: along the index, or along the track from a cover or the rail
  section.addEventListener('keydown', event => {
    const movement = { ArrowLeft: -direction, ArrowRight: direction, ArrowUp: -1, ArrowDown: 1 };
    if (!(event.key in movement)) return;
    const index = indexLinks.indexOf(event.target);
    if (index >= 0) {
      const next = clamp(index + movement[event.key], 0, panels.length - 1);
      event.preventDefault();
      indexLinks[next].focus({ preventScroll: true });
      goTo(next);
      return;
    }
    if (!isPinned() || !event.target.closest('.track-cover, .track-controls') || event.key === 'ArrowUp' || event.key === 'ArrowDown') return;
    const next = clamp(active + movement[event.key], 0, panels.length - 1);
    event.preventDefault();
    goTo(next);
    requestAnimationFrame(() => (event.target.closest('.track-controls') ? stops[next] : panels[next].querySelector('.track-cover')).focus({ preventScroll: true }));
  });

  function remember(path, index) {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        path, id: panels[index].id, mode: section.dataset.mode,
      }));
      return true;
    } catch {
      // Native scrolling and links remain available if storage is blocked.
      return false;
    }
  }

  panels.forEach((panel, index) => panel.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a');
    if (!link) return;
    if (link.matches('.track-cover') && isPinned() && index !== active) {
      event.preventDefault();
      goTo(index);
      return;
    }
    if (event.defaultPrevented || event.button !== 0 || link.target === '_blank') return;
    if (remember(location.pathname, index)) history.scrollRestoration = 'manual';
  }));

  document.querySelectorAll('.language-link').forEach(link => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = new URL(link.href);
    if (destination.hash) return;
    const bounds = section.getBoundingClientRect();
    if (bounds.top < innerHeight * .5 && bounds.bottom > innerHeight * .25) {
      remember(destination.pathname, Math.max(0, active));
    }
  }));

  function restore(fromCache = false) {
    try {
      const state = JSON.parse(sessionStorage.getItem(storageKey));
      const prior = new URL(document.referrer || location.href);
      const back = fromCache || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
      const translated = prior.origin === location.origin && prior.pathname !== location.pathname &&
        prior.pathname.replace(/^\/ar\//, '/') === location.pathname.replace(/^\/ar\//, '/');
      if (state?.path !== location.pathname || !(back || translated)) return false;
      const index = panels.findIndex(panel => panel.id === state.id);
      if (index < 0) return false;
      sessionStorage.removeItem(storageKey);
      setMode(state.mode, false);
      restoreIndex = index;
      goTo(index, true);
      return true;
    } catch {
      return false;
    }
  }

  const restored = restore();
  const deepLink = panels.findIndex(panel => '#' + panel.id === location.hash);
  if (!restored && deepLink >= 0) goTo(deepLink, true);
  render();

  if ('IntersectionObserver' in window) {
    const presence = new IntersectionObserver(([entry]) => {
      nearTrack = entry.isIntersecting;
      if (nearTrack) schedule();
    }, { rootMargin: '120px 0px' });
    presence.observe(section);
    if (!restored && !reducedMotion.matches) {
      const entrance = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        section.classList.add('track-entered');
        entrance.disconnect();
      }, { threshold: .12 });
      entrance.observe(section.querySelector('.track-header'));
    }
  }
  addEventListener('scroll', () => { if (nearTrack) schedule(); }, { passive: true });
  addEventListener('resize', schedule);
  pinned.addEventListener('change', () => {
    const bounds = section.getBoundingClientRect();
    if (section.dataset.mode === 'exhibition' && active > 0 && bounds.top <= 0 && bounds.bottom > 0) {
      goTo(active, true);
    }
  });
  addEventListener('pageshow', event => {
    if (event.persisted) restore(true);
    if (restoreIndex < 0) {
      if (history.scrollRestoration === 'manual') history.scrollRestoration = 'auto';
      return schedule();
    }
    requestAnimationFrame(() => {
      goTo(restoreIndex, true);
      restoreIndex = -1;
      history.scrollRestoration = 'auto';
    });
  });
  addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    frame = 0;
  });
  reducedMotion.addEventListener('change', schedule);
}
