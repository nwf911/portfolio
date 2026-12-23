// The selected projects on the heritage wall: each picture drifts a little slower than the page as
// it passes, leans a little towards a mouse resting on it, and carries the word "Explore" beside
// the mouse (.heritage-cursor). All of it is transforms only.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function projectMotion(root, reduceMotion) {
  const pictures = [...root.querySelectorAll('[data-heritage-art]')];
  if (!pictures.length) return;
  let queued = false;
  function drift() {
    queued = false;
    for (const picture of pictures) {
      const box = picture.getBoundingClientRect();
      const offset = clamp((box.top + box.height / 2 - innerHeight / 2) / innerHeight, -1, 1);
      picture.style.setProperty('--project-shift', reduceMotion.matches ? '0px' : `${(-offset * 85).toFixed(1)}px`);
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(drift); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  queue();
  for (const picture of pictures) {
    picture.addEventListener('pointermove', event => {
      if (reduceMotion.matches || event.pointerType !== 'mouse') return;
      const box = picture.getBoundingClientRect();
      picture.style.setProperty('--cx', `${(event.clientX - box.left).toFixed(0)}px`);
      picture.style.setProperty('--cy', `${(event.clientY - box.top).toFixed(0)}px`);
      picture.style.setProperty('--tilt-x', `${(((event.clientX - box.left) / box.width - .5) * -24).toFixed(1)}px`);
      picture.style.setProperty('--tilt-y', `${(((event.clientY - box.top) / box.height - .5) * -18).toFixed(1)}px`);
    });
    picture.addEventListener('pointerleave', () => {
      picture.style.setProperty('--tilt-x', '0px');
      picture.style.setProperty('--tilt-y', '0px');
    });
  }
}
