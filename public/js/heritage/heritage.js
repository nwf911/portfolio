// Saudi Living Heritage on the home page (templates/heritage.mjs): the words (words.js), the carved
// wall (sculpture.js, fetched as the section comes near) and the projects' motion (projects.js).
// With reduced motion the words stand as they are and the wall shows its whole relief, still.
import { createWords, DURATION } from './words.js';
import { projectMotion } from './projects.js';

const root = document.querySelector('[data-heritage]');
if (root) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = root.querySelector('.heritage-art');
  const canvas = root.querySelector('.heritage-sculpture');
  let sculpture = null;

  if (reduceMotion.matches) {
    const still = new Image();
    still.className = 'heritage-still';
    still.alt = '';
    still.decoding = 'async';
    still.src = matchMedia('(max-width: 700px) and (orientation: portrait)').matches ? canvas.dataset.mobile : canvas.dataset.wide;
    stage.append(still);
  } else {
    const words = createWords({ root, onArrive: (index, direction, duration) => sculpture?.pulse(index, direction, duration) });
    // The renderer and its art (about 400 KB) are fetched only as the wall comes near, and not
    // before the page itself has loaded (the hero's portrait first), unless the wall is already on
    // screen.
    const loaded = new Promise(done => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })));
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      const onScreen = root.getBoundingClientRect().top < innerHeight;
      if (!onScreen) await loaded;
      import('./sculpture.js').then(({ createSculpture }) => {
        sculpture = createSculpture({ stage, canvas, surface: root, reduceMotion });
        root.dataset.sculpture = sculpture.mode;
        // what arrived before the wall was ready still gets its relief
        if (words.current >= 0) sculpture.pulse(words.current, 1, DURATION);
      });
    }, { rootMargin: '60% 0px' });
    near.observe(root);
  }
  projectMotion(root, reduceMotion);

  // The page keeps the browser's own scrolling: immediate under the wheel, on every screen.
}
