// The words on the heritage wall (styles/heritage.css, "The words come out of the stone"): the page
// scrolls on as usual, the wall stays behind, and the welcome, the heading and every project sentence
// come out of the stone as they come into view: word by word, line by line from the top, each word rising out
// of a blur into sharp ink a beat after the one before it. Once out of sight they sink back, ready
// to come out again.
//
// The words are split here into whole words (never letters: Arabic letters must stay joined, and in
// a right-to-left line a number split apart would read backwards), and each word is told which line
// it sits on (--line) and its place on that line (--word), measured again whenever the lines may
// have changed. A screen reader reads the untouched sentence kept beside them; the split copy is
// hidden from it.
//
// As the welcome, the heading or a project crosses the middle of the screen it has arrived: the relief swells
// round it (onArrive), on the same clock as its words.
export const DURATION = 2450;

function split(element) {
  if (element.dataset.split !== undefined || element.children.length) return null; // plain text only
  const text = element.textContent.trim();
  const said = document.createElement('span');
  said.className = 'heritage-said';
  said.textContent = text;
  const shown = document.createElement('span');
  shown.className = 'heritage-words';
  shown.setAttribute('aria-hidden', 'true');
  const words = text.split(/\s+/).map((word, index) => {
    if (index) shown.append(' ');
    const box = document.createElement('span');
    box.className = 'heritage-word';
    box.textContent = word;
    shown.append(box);
    return box;
  });
  element.replaceChildren(said, shown);
  element.dataset.split = '';
  return words;
}

// which line each word sits on, counted from the top, and its place on that line
function measure(words) {
  let line = -1, top = -Infinity, place = 0;
  for (const word of words) {
    const at = word.offsetTop;
    if (at > top + 2) { line++; top = at; place = 0; }
    word.style.setProperty('--line', String(line));
    word.style.setProperty('--word', String(place++));
  }
}

export function createWords({ root, onArrive }) {
  const arrivals = [...root.querySelectorAll('[data-arrive]')];
  const pieces = [...root.querySelectorAll('[data-carve]')].map(element => ({ element, words: split(element) })).filter(p => p.words);
  const remeasure = () => pieces.forEach(p => measure(p.words));
  remeasure();
  document.fonts?.ready.then(remeasure);
  const lines = new ResizeObserver(remeasure);
  for (const p of pieces) lines.observe(p.element);

  // a piece is shown while it is inside the screen, short of its very edges
  const words = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('is-shown', entry.isIntersecting);
  }, { rootMargin: '-8% 0px -12% 0px' });
  for (const p of pieces) words.observe(p.element);

  let current = -1;
  // the heading or a project has arrived (the relief swells round it) when it crosses the middle of
  // the screen
  const arrival = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const index = arrivals.indexOf(entry.target);
      if (!entry.isIntersecting || index === current) continue;
      const direction = Math.sign(index - current) || 1;
      current = index;
      root.dataset.arrived = String(index);
      onArrive?.(index, direction, DURATION);
    }
  }, { rootMargin: '-45% 0px -45% 0px' });
  for (const item of arrivals) arrival.observe(item);
  root.classList.add('is-live');
  return { get current() { return current; }, destroy() { words.disconnect(); arrival.disconnect(); lines.disconnect(); } };
}
