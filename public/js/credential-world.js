// Credential World (templates/credential-world.mjs): the six tiles open in place into one detail
// stage. One owner of state: { phase: overview | opening | detail | closing, id, trigger }.
// Every action cancels what is running and takes a new generation number, so a stale animation
// can never settle the scene. Native scrolling throughout: nothing here listens to wheel or touch.
const EASE = 'cubic-bezier(.22,1,.36,1)';
const MOTION = { enter: 450, stagger: 55, rise: 12, geometry: 550, colour: 400, meta: 300, metaDelay: 200, doc: 600, docDelay: 180, motifDelay: 250, quick: 100 };

const scene = document.querySelector('.cw-scene');
if (scene && typeof scene.animate === 'function') initCredentialWorld(scene);

function initCredentialWorld(scene) {
  const stage = scene.querySelector('.cw-stage');
  const grid = scene.querySelector('.cw-grid');
  const tiles = [...scene.querySelectorAll('.cw-tile')];
  const details = new Map([...scene.querySelectorAll('.cw-detail')].map(detail => [detail.id.slice(3), detail]));
  const status = scene.querySelector('[data-cw-status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let state = { phase: 'overview', id: null, trigger: null };
  let generation = 0;
  let running = [];

  scene.dataset.cwReady = '';
  // with the script they act in place, so they are buttons (Space too); without it, links.
  // tabindex="0" in the markup: Safari's Tab skips plain links by default.
  scene.querySelectorAll('[data-cw-open], [data-cw-close]').forEach(control => control.setAttribute('role', 'button'));
  for (const detail of details.values()) {
    if (detail.querySelector('.cw-doc-image')) {
      detail.dataset.hasDoc = '';
      detail.querySelector('.cw-tabs').hidden = false;
    }
  }

  // the aurora rests while the scene is far from view
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) delete scene.dataset.cwAway; else scene.dataset.cwAway = '';
    }, { rootMargin: '200px 0px' }).observe(scene);
  }

  // ---- Entrance: once, when the tiles first come into view; skipped if they already are ----
  const images = () => scene.querySelectorAll('.cw-doc-image[loading="lazy"]').forEach(image => { image.loading = 'eager'; });
  if (!reduced.matches && 'IntersectionObserver' in window && grid.getBoundingClientRect().top > innerHeight * .9) {
    scene.dataset.cwArmed = '';
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      delete scene.dataset.cwArmed;
      images();
      tiles.forEach((tile, index) => tile.animate(
        [{ opacity: 0, transform: `translateY(${MOTION.rise}px)` }, { opacity: 1, transform: 'none' }],
        { duration: MOTION.enter, delay: index * MOTION.stagger, easing: EASE, fill: 'backwards' }));
    }, { threshold: .12 });
    observer.observe(grid);
  } else {
    images();
  }

  // ---- Helpers ----
  const play = (element, frames, options) => {
    const animation = element.animate(frames, { easing: EASE, ...options });
    running.push(animation);
    return animation.finished.catch(() => null);
  };
  const stop = () => { const list = running; running = []; list.forEach(animation => animation.cancel()); };
  const triggerFor = id => scene.querySelector(`[data-cw-open="${id}"]`);
  // the trigger's box as an inset of the detail, so the detail can grow out of it
  const insetFrom = (element, detail) => {
    const d = detail.getBoundingClientRect();
    const r = element?.getBoundingClientRect();
    if (!r || !r.width) return 'inset(0)';
    const top = Math.min(Math.max(r.top - d.top, 0), d.height - 1);
    const bottom = Math.min(Math.max(d.bottom - r.bottom, 0), d.height - 1 - top);
    const left = Math.min(Math.max(r.left - d.left, 0), d.width - 1);
    const right = Math.min(Math.max(d.right - r.right, 0), d.width - 1 - left);
    return `inset(${top}px ${right}px ${bottom}px ${left}px)`;
  };
  const soft = detail => getComputedStyle(detail).getPropertyValue('--cw-soft').trim() || '#ffffff';

  function setTab(detail, tab) {
    detail.dataset.tab = tab;
    detail.querySelectorAll('[data-cw-tab]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cwTab === tab)));
  }
  function show(detail) { setTab(detail, 'details'); detail.dataset.open = ''; }
  function hide(detail) { delete detail.dataset.open; setTab(detail, 'details'); }

  function motif(detail, delay) {
    const shape = detail.querySelector('.cw-motif');
    if (!shape) return;
    const parts = [...shape.children];
    const rtl = getComputedStyle(scene).direction === 'rtl';
    const each = (frames, duration, stagger = 0, origin) => parts.forEach((part, index) =>
      play(part, frames.map(frame => origin ? { ...frame, transformOrigin: origin } : frame),
        { duration, delay: delay + index * stagger, fill: 'backwards' }));
    switch (shape.dataset.motif) {
      case 'atlassian': // two forms converge
        parts.forEach((part, index) => play(part, [{ opacity: 0, transform: `translateX(${index ? 40 : -40}%)` }, { opacity: 1, transform: 'none' }], { duration: 350, delay, fill: 'backwards' }));
        break;
      case 'tuwaiq': each([{ transform: 'scale(0)' }, { transform: 'none' }], 220, 60); break; // squares assemble
      case 'sce': each([{ transform: 'scaleX(0)' }, { transform: 'none' }], 400, 0, rtl ? 'right center' : 'left center'); break; // a gold line
      case 'ibm': each([{ transform: 'scaleX(0)' }, { transform: 'none' }], 200, 50, rtl ? 'right center' : 'left center'); break; // line wipe
      case 'cisco': each([{ transform: 'scaleY(0)' }, { transform: 'none' }], 220, 60, 'center bottom'); break; // signal bars rise
      case 'skillsbuild': each([{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 1, transform: 'none' }], 220, 45); break; // data blocks
    }
  }

  // ---- Open ----
  function open(id, trigger, { instant = false } = {}) {
    const detail = details.get(id);
    if (!detail) return;
    if (state.id === id && (state.phase === 'opening' || state.phase === 'detail')) return;
    const token = ++generation;
    const fromPhase = state.phase;
    const previous = state.id && details.get(state.id);
    stop();
    if (previous && previous !== detail) hide(previous);
    state = { phase: 'opening', id, trigger: trigger || triggerFor(id) };
    show(detail);
    stage.dataset.phase = 'opening';
    grid.inert = true;
    const title = detail.querySelector('.cw-name');
    status.textContent = [detail.querySelector('.cw-issuer')?.textContent, title.textContent].filter(Boolean).join(' — ');
    title.focus({ preventScroll: true });

    const settle = () => {
      if (token !== generation) return;
      state = { ...state, phase: 'detail' };
      stage.dataset.phase = 'detail';
    };
    if (instant) return settle();
    if (reduced.matches) {
      play(detail, [{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.quick, easing: 'linear' }).then(settle);
      return;
    }
    const head = detail.querySelector('.cw-detail-head');
    const meta = [head, detail.querySelector('.cw-tabs:not([hidden])'), detail.querySelector('.cw-meta')].filter(Boolean);
    const doc = detail.querySelector('.cw-doc');
    const steps = [];
    if (fromPhase === 'overview' || fromPhase === 'closing') {
      steps.push(play(detail, [{ clipPath: insetFrom(state.trigger, detail) }, { clipPath: 'inset(0)' }], { duration: MOTION.geometry }));
      steps.push(play(detail, [{ backgroundColor: '#ffffff' }, { backgroundColor: soft(detail) }], { duration: MOTION.colour }));
    } else {
      steps.push(play(detail, [{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.meta }));
    }
    meta.forEach(element => steps.push(play(element, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: MOTION.meta, delay: MOTION.metaDelay, fill: 'backwards' })));
    if (doc) steps.push(play(doc, [{ opacity: 0, transform: `translateY(${MOTION.rise}px) rotate(1.5deg)` }, { opacity: 1, transform: 'none' }], { duration: MOTION.doc, delay: MOTION.docDelay, fill: 'backwards' }));
    motif(detail, MOTION.motifDelay);
    Promise.all(steps).then(settle);
  }

  // ---- Close ----
  function close() {
    if (state.phase === 'overview' || state.phase === 'closing') return;
    const token = ++generation;
    const detail = details.get(state.id);
    const trigger = state.trigger || triggerFor(state.id);
    stop();
    state = { phase: 'closing', id: state.id, trigger };
    stage.dataset.phase = 'closing';
    grid.inert = false;
    status.textContent = '';
    trigger?.focus({ preventScroll: true });
    const settle = () => {
      if (token !== generation) return;
      stop(); // the closing animations hold their last frame until the detail is hidden
      hide(detail);
      delete stage.dataset.phase;
      state = { phase: 'overview', id: null, trigger };
    };
    if (reduced.matches) {
      play(detail, [{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.quick, easing: 'linear', fill: 'forwards' }).then(settle);
      return;
    }
    const content = [...detail.children].filter(child => !child.classList.contains('cw-motif'));
    content.forEach(element => play(element, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
    play(detail, [{ backgroundColor: soft(detail) }, { backgroundColor: '#ffffff' }], { duration: MOTION.colour, fill: 'forwards' });
    play(detail, [{ clipPath: 'inset(0)' }, { clipPath: insetFrom(trigger, detail) }], { duration: MOTION.geometry, fill: 'forwards' }).then(settle);
  }

  // ---- Input ----
  scene.addEventListener('click', event => {
    const opener = event.target.closest('[data-cw-open]');
    const closer = event.target.closest('[data-cw-close]');
    const tab = event.target.closest('[data-cw-tab]');
    if (opener) { event.preventDefault(); open(opener.dataset.cwOpen, opener); }
    else if (closer) { event.preventDefault(); close(); }
    else if (tab) setTab(tab.closest('.cw-detail'), tab.dataset.cwTab);
  });
  scene.addEventListener('keydown', event => {
    if (event.key !== ' ') return;
    const opener = event.target.closest?.('[data-cw-open]');
    const closer = event.target.closest?.('[data-cw-close]');
    if (opener) { event.preventDefault(); open(opener.dataset.cwOpen, opener); }
    else if (closer) { event.preventDefault(); close(); }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || state.phase === 'overview' || state.phase === 'closing') return;
    if (document.querySelector('dialog[open]')) return;
    event.preventDefault();
    close();
  });
  // a resize or turn mid-transition settles at once on the right final state; a phone's address
  // bar sliding in or out (the height alone changing) is not one, and lets the opening play on
  const settleNow = () => running.slice().forEach(animation => { try { animation.finish(); } catch { animation.cancel(); } });
  let wide = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; settleNow(); } });
  addEventListener('orientationchange', settleNow);
  // a link to a record (#cw-…) opens it in place, without animation
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1)).replace(/^cw-/, '');
    if (location.hash.startsWith('#cw-') && details.has(id)) open(id, triggerFor(id), { instant: true });
  };
  addEventListener('hashchange', fromHash);
  fromHash();
}
