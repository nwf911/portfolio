// The shapes of the Experience journey, shared by the page build (templates/journey.mjs
// draws each chapter's still picture from them) and by the live scene (journey.js).
//
// Every state arranges the same fragments, so fragment 37 is a disc in the Ministry of
// Education chapter, a triangle in SDAIA's, a block in Tuwaiq's and a node in AMMN's.
// Positions are on a flat "picture plane", x to the right and y up, roughly -1 to 1 wide.
// These are the pictures the fragments pass through on the way; each chapter ends on the
// organization's own mark (see brandProfiles in content/journey.mjs and journey.js).
// Colours are scene colours chosen for this page; they are not certified brand colours.

export const order = ['intro', 'moe', 'sdaia', 'tuwaiq', 'ammn', 'na'];

export const worlds = {
  intro: { bg: '#ffffff', shape: 'disc', colors: ['#07a869', '#3d7eb9', '#0da9a6', '#15445a'] },
  moe: { bg: '#15445a', shape: 'disc', colors: ['#3fc79a', '#7fb6e6', '#39c6c2', '#ffffff'] }, // dark, for the white mark
  sdaia: { bg: '#0f173b', shape: 'triangle', colors: ['#3a55a8', '#7c66c4', '#25ad8c', '#f28b38'] },
  tuwaiq: { bg: '#f4f1fd', shape: 'block', colors: ['#4931af', '#8a68e6', '#7adbd1'] }, // pale, for the purple mark
  ammn: { bg: '#eef6f6', shape: 'disc', colors: ['#2453be', '#20d83c', '#56b8ab', '#ffffff'], line: '#56b8ab', lineStrong: '#2453be' },
  na: { bg: '#ffffff', shape: 'block', ink: '#1c1d20', accent: '#455ce9' },
};

// Fewer fragments on small screens.
export const grid = compact => (compact ? { cols: 12, rows: 7 } : { cols: 16, rows: 9 });

// The same "random" numbers on every visit and in the build.
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const glyphs = {
  N: ['X...X', 'XX..X', 'X.X.X', 'X.X.X', 'X..XX', 'X...X', 'X...X'],
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
};

// How many blocks each column of the Tuwaiq mountain gets: two peaks, stepped, adding up to `total`.
function mountain(cols, total) {
  const peak = (x, at, half) => Math.max(0, 1 - Math.abs(x - at) / half);
  const shape = Array.from({ length: cols }, (_, c) => {
    const x = c / (cols - 1);
    return 0.16 + Math.max(peak(x, 0.4, 0.46), 0.86 * peak(x, 0.72, 0.3));
  });
  const sum = shape.reduce((a, b) => a + b, 0);
  const heights = shape.map(value => Math.max(1, Math.floor(value / sum * total)));
  // hand the blocks lost to rounding to the tallest columns, so the peaks stay peaks
  const byHeight = shape.map((value, c) => [value, c]).sort((a, b) => b[0] - a[0]);
  for (let left = total - heights.reduce((a, b) => a + b, 0), n = 0; left > 0; left--, n++) heights[byHeight[n % cols][1]]++;
  return heights;
}

// One state: a list with an entry per fragment, { x, y, r, color, on }.
// r is half the fragment's width; `on: false` fragments are folded away (drawn at no size).
export function compose(name, { cols, rows }) {
  const count = cols * rows;
  const pitch = 1.8 / (cols - 1);
  const rise = pitch * 0.78;
  const column = i => Math.floor(i / rows);
  const row = i => i % rows;
  const across = c => (c - (cols - 1) / 2) * pitch;
  const up = r => (r - (rows - 1) / 2) * rise;
  const world = worlds[name];

  if (name === 'intro') {
    const random = seeded(11);
    return Array.from({ length: count }, (_, i) => ({
      x: (random() - 0.5) * 3.4, y: (random() - 0.5) * 2.2, r: pitch * (0.1 + random() * 0.16),
      color: world.colors[column(i) % 4], on: true,
    }));
  }

  if (name === 'moe') {
    // rows of discs on two pages that rise from the spine, like an open book
    return Array.from({ length: count }, (_, i) => {
      const x = across(column(i));
      return { x, y: up(row(i)) + 0.24 * Math.abs(x) ** 1.35 - 0.09, r: pitch * 0.29, color: world.colors[column(i) % 4], on: true };
    });
  }

  if (name === 'sdaia') {
    // columns of triangles riding a sound wave
    return Array.from({ length: count }, (_, i) => {
      const c = column(i);
      const wave = 0.2 * Math.sin(c * 0.86 + 0.5) + 0.1 * Math.sin(c * 2.2 + 1.2);
      return { x: across(c), y: up(row(i)) + wave, r: pitch * 0.34, color: world.colors[c % 4], on: true };
    });
  }

  if (name === 'tuwaiq') {
    // blocks stacked into a stepped mountain
    const heights = mountain(cols, count);
    const cell = Math.min(pitch, 1.46 / Math.max(...heights));
    const out = [];
    heights.forEach((height, c) => {
      for (let level = 0; level < height; level++) {
        out.push({
          x: (c - (cols - 1) / 2) * cell, y: -0.73 + (level + 0.5) * cell, r: cell * 0.43,
          color: level === height - 1 && height > 2 ? world.colors[2] : world.colors[(c + level) % 5 === 0 ? 1 : 0], on: true,
        });
      }
    });
    return out;
  }

  if (name === 'ammn') {
    // groups of four columns: three coloured nodes and a white one where each row's line ends
    const groups = cols / 4;
    return Array.from({ length: count }, (_, i) => {
      const c = column(i);
      const group = Math.floor(c / 4);
      return {
        x: across(c) * 0.9 + (group - (groups - 1) / 2) * pitch * 0.55, y: up(row(i)) * 1.08,
        r: pitch * (c % 4 === 3 ? 0.13 : 0.21), color: world.colors[c % 4], on: true,
      };
    });
  }

  // 'na': the letters N and A in dots and a blue full stop; every other fragment folds into the stop.
  const step = 0.125;
  const cells = [];
  [glyphs.N, glyphs.A].forEach((glyph, letter) => glyph.forEach((line, r) => [...line].forEach((mark, c) => {
    if (mark === 'X') cells.push({ x: (letter * 6 + c - 6) * step, y: (3 - r) * step, r: step * 0.36, color: world.ink, on: true });
  })));
  const stop = { x: 5.25 * step, y: -3 * step, r: step * 0.46, color: world.accent };
  const out = Array.from({ length: count }, () => ({ ...stop, r: step * 0.2, on: false }));
  cells.forEach((cell, n) => { out[Math.floor(n * (count - 1) / cells.length)] = cell; });
  out[count - 1] = { ...stop, on: true };
  return out;
}

// The lines of the AMMN network, as pairs of fragment numbers: along each row inside
// a group, and down the first column of each group.
export function links({ cols, rows }) {
  const out = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const i = c * rows + r;
      if (c % 4 !== 3) out.push([i, i + rows, false]);
      if (c % 4 === 0 && r < rows - 1) out.push([i, i + 1, true]);
    }
  }
  return out;
}
