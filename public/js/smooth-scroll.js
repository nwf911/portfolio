// Smooth scrolling on the Experience page, wide screens with a mouse or touchpad only (an
// experiment, Lenis). Phones and touch screens keep the browser's own scrolling and snapping
// (journey.css); so does anyone who asks for less motion.
// Lenis cannot work with CSS scroll snapping, so while it runs the page's slides are kept here
// instead: the same resting points journey.css gives the browser (the cover, each chapter where
// its text holds, Projects, the footer). One wheel or touchpad gesture, or one key (Page Up/Down,
// Space, the arrows, Home, End), moves one slide, eased.
// The journey's own jumps (journey.js, holdSnap: a tap on a card, Back) stay instant: while one
// runs, snapping waits and Lenis takes the page where the jump left it.
// Lenis is fetched only when it is going to run, so phones and touch screens never download it.
let library = null;
const load = () => (library ??= Promise.all([import('./vendor/lenis.js'), import('./vendor/lenis-snap.js')])
  .then(([{ default: Lenis }, { default: Snap }]) => ({ Lenis, Snap })));

const wide = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const journey = document.querySelector('.journey');
const html = document.documentElement;
const live = () => journey?.classList.contains('is-live');
const ease = t => 1 - Math.pow(2, -10 * t); // easeOutExpo
const DURATION = 0.75;

let lenis = null, snap = null, points = [], removers = [], observer = null, viewWatch = null, jumpWatch = null;

function top(element) { return element.getBoundingClientRect().top + scrollY; }
function measure() {
  if (!live()) return [];
  const found = [0];
  for (const chapter of document.querySelectorAll('.journey-chapter')) found.push(top(chapter) - (parseFloat(getComputedStyle(chapter).scrollMarginTop) || 0));
  const projects = document.getElementById('projects');
  if (projects) found.push(top(projects));
  found.push(html.scrollHeight - innerHeight);
  const end = html.scrollHeight - innerHeight;
  return [...new Set(found.map(value => Math.round(Math.min(Math.max(value, 0), end))))].sort((a, b) => a - b);
}
function refresh() {
  if (!snap) return;
  for (const remove of removers) remove();
  points = measure();
  removers = points.map(value => snap.add(value));
  if (live()) snap.start(); else snap.stop();
}

function step(direction) {
  const at = lenis.targetScroll;
  const goal = direction > 0 ? points.find(p => p > at + 2) : points.findLast(p => p < at - 2);
  lenis.scrollTo(goal ?? (direction > 0 ? html.scrollHeight : 0), { duration: DURATION, easing: ease });
}
const keys = { PageDown: 1, PageUp: -1, ArrowDown: 1, ArrowUp: -1, ' ': 1 };
function onKey(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !live() || !points.length) return;
  const target = event.target;
  if (target.closest?.('input, textarea, select, [contenteditable], dialog, [role="tablist"]')) return;
  if (event.key === ' ' && target.closest?.('button, a, summary')) return;
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    lenis.scrollTo(event.key === 'Home' ? 0 : html.scrollHeight, { duration: DURATION, easing: ease });
    return;
  }
  const direction = keys[event.key];
  if (!direction) return;
  event.preventDefault();
  step(event.key === ' ' && event.shiftKey ? -1 : direction);
}

async function start() {
  if (lenis) return;
  let Lenis, Snap;
  try { ({ Lenis, Snap } = await load()); } catch { library = null; return; } // offline: the browser's own scrolling
  if (lenis || !wide.matches) return; // started meanwhile, or no longer wanted
  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.12,
    smoothWheel: true,
    syncTouch: false,
    anchors: false,
    // dialogs and anything that scrolls on its own keep their own wheel
    prevent: node => node.closest?.('dialog, [data-lenis-prevent]'),
  });
  // lock: each gesture moves one slide, however far it is (the chapters are a screen apart)
  snap = new Snap(lenis, { type: 'lock', duration: DURATION, easing: ease, debounce: 60, distanceThreshold: Number.POSITIVE_INFINITY });
  html.classList.add('has-smooth-scroll');
  refresh();
  observer = new ResizeObserver(refresh);
  observer.observe(document.body);
  viewWatch = new MutationObserver(refresh);
  viewWatch.observe(journey, { attributes: true, attributeFilter: ['class'] });
  // a jump of the journey's own: snapping waits, and Lenis starts again from where it landed
  jumpWatch = new MutationObserver(() => {
    if ('journeyJump' in html.dataset) {
      snap.stop();
      requestAnimationFrame(() => lenis?.scrollTo(scrollY, { immediate: true, force: true }));
    } else if (live()) snap.start();
  });
  jumpWatch.observe(html, { attributes: true, attributeFilter: ['data-journey-jump'] });
  addEventListener('keydown', onKey);
}
function stop() {
  if (!lenis) return;
  removeEventListener('keydown', onKey);
  observer?.disconnect(); viewWatch?.disconnect(); jumpWatch?.disconnect();
  snap.destroy(); lenis.destroy();
  lenis = snap = null; points = []; removers = [];
  html.classList.remove('has-smooth-scroll');
}

if (journey) {
  const apply = () => (wide.matches ? start() : stop());
  wide.addEventListener('change', apply);
  apply();
}
