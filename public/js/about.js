// Meet me page (/about). The rows and the interest list work for everyone; the
// scroll effects run only when motion is allowed. Styles: styles/about.css.
(() => {
  const main = document.querySelector('.meet-page #main');
  if (!main) return;
  const body = document.body;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // 02 — rows: one open at a time; pressing the open one closes it.
  const rows = [...main.querySelectorAll('[data-accordion] .meet-row')];
  function setRow(row, open) {
    row.toggleAttribute('data-open', open);
    row.querySelector('button').setAttribute('aria-expanded', open);
  }
  for (const row of rows) {
    setRow(row, row.hasAttribute('data-open'));
    row.querySelector('button').addEventListener('click', () => {
      const open = !row.hasAttribute('data-open');
      for (const other of rows) setRow(other, other === row && open);
    });
  }

  // 04 — interests: the pressed one chooses the drawing and the description.
  const explore = main.querySelector('[data-explore]');
  const art = explore.querySelector('.meet-art');
  const choices = [...explore.querySelectorAll('[data-show]')];
  const stage = explore.closest('.meet-section');
  let shown = choices[0];
  function show(choice) {
    if (choice === shown) return;
    shown = choice;
    const name = choice.dataset.show;
    for (const other of choices) other.setAttribute('aria-pressed', other === choice);
    for (const drawing of art.children) drawing.toggleAttribute('data-active', drawing.dataset.art === name);
    for (const detail of explore.querySelectorAll('[data-detail]')) detail.toggleAttribute('data-active', detail.dataset.detail === name);
  }
  for (const [index, choice] of choices.entries()) {
    choice.addEventListener('click', () => {
      // While the section is held on screen the scroll chooses the interest, so a
      // press scrolls to that interest's share of the section instead.
      if (!stage.classList.contains('is-pinned')) return show(choice);
      const box = stage.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + (box.height - innerHeight) * (index + .5) / choices.length });
    });
  }
  body.classList.add('is-ready');

  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
  body.classList.add('meet-live');

  // Headings and paragraphs come in once, when they enter the screen.
  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-in');
      reveal.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const element of main.querySelectorAll('[data-meet-reveal]')) reveal.observe(element);

  // The drawing moves without end, but only while it is on screen. The network and
  // the plates loop in CSS; the strands are redrawn here, the same curve as in
  // templates/about-art.mjs with every strand's phase turning slowly, so the bundle
  // keeps rolling round itself.
  const curves = art.querySelector('[data-art="curves"]');
  const strands = [...curves.children];
  let rolling = 0;
  function roll(now) {
    rolling = requestAnimationFrame(roll);
    if (!curves.hasAttribute('data-active')) return;
    const turn = now / 2600;
    strands.forEach((strand, k) => {
      const phase = Math.PI * k / strands.length + turn;
      let d = '';
      for (let x = 0; x <= 600; x += 10) {
        const s = x / 600;
        const width = (46 + 190 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (1.5 * s + 0.08 + turn * 0.045)))) * Math.sin(Math.PI * s) ** 0.7;
        const y = 300 + width * Math.sin(phase + 2.6 * Math.PI * s) + 26 * Math.sin(2 * Math.PI * s + 0.6 + turn * 0.6);
        d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
      }
      strand.setAttribute('d', d);
    });
  }
  const watchArt = new IntersectionObserver(([entry]) => {
    const playing = entry.isIntersecting && !reduceMotion.matches;
    art.classList.toggle('is-playing', playing);
    cancelAnimationFrame(rolling);
    if (playing) rolling = requestAnimationFrame(roll);
  });
  watchArt.observe(art);

  // On scroll: the page takes the tone of the section crossing the middle of the
  // screen, and the perspective statement and its paragraph fill in.
  const sections = [...main.querySelectorAll('.meet-section')];
  const lines = [...main.querySelectorAll('[data-scroll-lines] .meet-statement-line')];
  const statement = main.querySelector('[data-scroll-lines]');
  const paragraph = main.querySelector('[data-scroll-words]');
  const words = [...paragraph.children];
  const clamp = value => Math.min(1, Math.max(0, value));
  let frame = 0;

  function update() {
    frame = 0;
    const height = innerHeight;
    let tone = sections[0].dataset.tone;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= height * .5) tone = section.dataset.tone;
    }
    if (main.dataset.tone !== tone) main.dataset.tone = tone;

    // the interests section stays on screen while the scroll walks through its three interests
    if (stage.classList.contains('is-pinned')) {
      const box = stage.getBoundingClientRect();
      const done = clamp(-box.top / (box.height - height));
      show(choices[Math.min(choices.length - 1, Math.floor(done * choices.length))]);
    }

    // the statement fills from when its top is 85% down the screen until its bottom is 45% down
    const box = statement.getBoundingClientRect();
    if (box.bottom > -height && box.top < height * 2) {
      const done = clamp((height * .85 - box.top) / (box.height + height * .4));
      lines.forEach((line, index) => line.style.setProperty('--fill', clamp(done * lines.length - index).toFixed(3)));
    }
    const text = paragraph.getBoundingClientRect();
    if (text.bottom > -height && text.top < height * 2) {
      const done = clamp((height * .9 - text.top) / (text.height + height * .3));
      words.forEach((word, index) => word.style.setProperty('--ink', (.2 + .8 * clamp(done * (words.length + 4) - index)).toFixed(2)));
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  // Hold the interests section only where all of it fits on the screen.
  function fit() {
    stage.classList.add('is-pinned');
    if (explore.scrollHeight > innerHeight + 1) stage.classList.remove('is-pinned');
    schedule();
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', fit);
  fit();
  update();

  // If the visitor turns motion off while the page is open, show everything as it is.
  reduceMotion.addEventListener('change', () => {
    if (!reduceMotion.matches) return;
    removeEventListener('scroll', schedule);
    removeEventListener('resize', fit);
    stage.classList.remove('is-pinned');
    watchArt.disconnect();
    cancelAnimationFrame(rolling);
    art.classList.remove('is-playing');
    body.classList.remove('meet-live');
    delete main.dataset.tone;
  });
})();
