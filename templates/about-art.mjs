// The three line drawings in "Currently exploring" on the Meet me page, computed
// here so they are part of the page itself. Each is a <g data-art="name"> inside one
// 600 by 600 viewport; styles/about.css draws, fades and animates them.

const n = value => +value.toFixed(1);

// Artificial intelligence: strands of one bundle that twist round each other,
// pinch together and open again. Every strand is the same curve at a different phase.
function curves() {
  const strands = 22;
  const paths = [];
  for (let k = 0; k < strands; k++) {
    const phase = Math.PI * k / strands;
    const points = [];
    for (let x = 0; x <= 600; x += 10) {
      const s = x / 600;
      // the bundle pinches and opens, and closes to a single thread at both ends
      const width = (46 + 190 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (1.5 * s + 0.08)))) * Math.sin(Math.PI * s) ** 0.7;
      const y = 300 + width * Math.sin(phase + 2.6 * Math.PI * s) + 26 * Math.sin(2 * Math.PI * s + 0.6);
      points.push(`${x} ${n(y)}`);
    }
    paths.push(`<path${k % 7 === 3 ? ' class="art-signal"' : ''} pathLength="1" d="M${points.join('L')}"/>`);
  }
  return `<g data-art="curves" transform="rotate(-16 300 300)">${paths.join('')}</g>`;
}

// Agents and automation: nodes in four ranks joined by right-angled routes.
// A dot travels along some routes, one rank to the next.
function network() {
  const ranks = [3, 4, 4, 3].map((count, rank) =>
    Array.from({ length: count }, (_, row) => ({ x: 84 + rank * 144, y: 300 + (row - (count - 1) / 2) * 118 })));
  const routes = [];
  const signals = [];
  ranks.slice(0, -1).forEach((nodes, rank) => {
    const next = ranks[rank + 1];
    nodes.forEach((from, row) => {
      // each node feeds the two nearest nodes of the next rank
      const targets = next.map((to, index) => ({ to, index, gap: Math.abs(to.y - from.y) })).sort((a, b) => a.gap - b.gap || a.index - b.index).slice(0, 2);
      targets.forEach(({ to }, pick) => {
        const middle = from.x + 48 + pick * 48;
        const turn = Math.min(12, Math.abs(to.y - from.y) / 2);
        const dir = Math.sign(to.y - from.y);
        const d = dir === 0
          ? `M${from.x} ${from.y}H${to.x}`
          : `M${from.x} ${from.y}H${middle - turn}Q${middle} ${from.y} ${middle} ${from.y + dir * turn}V${to.y - dir * turn}Q${middle} ${to.y} ${middle + turn} ${to.y}H${to.x}`;
        routes.push(`<path pathLength="1" d="${d}"/>`);
        if ((rank + row + pick) % 3 === 0) signals.push(`<path class="art-signal" pathLength="1" d="${d}"/>`);
      });
    });
  });
  const nodes = ranks.flat().map(({ x, y }, index) =>
    `<circle class="art-node" cx="${x}" cy="${y}" r="7"/>${index % 3 === 0 ? `<circle class="art-core" cx="${x}" cy="${y}" r="2.4"/>` : ''}`);
  return `<g data-art="network">${routes.join('')}${signals.join('')}${nodes.join('')}</g>`;
}

// Building digital products: gridded plates, seen from above at an angle, that
// stack into one structure. Each plate is its own group so it can settle into place.
function layers() {
  const at = (x, y, z) => `${n(300 + (x - y) * 0.866 * 62)} ${n(372 + (x + y) * 0.5 * 62 - z * 62)}`;
  const plates = [[3.4, 4], [3.4, 4], [2.5, 3], [2.5, 3], [1.6, 2], [0.8, 1]];
  const height = 0.62;
  return `<g data-art="layers">${plates.map(([side, cells], level) => {
    const h = side / 2;
    const z = level * height;
    const corners = [[-h, -h], [h, -h], [h, h], [-h, h]];
    const outline = `M${corners.map(([x, y]) => at(x, y, z)).join('L')}Z`;
    let grid = '';
    for (let cell = 1; cell < cells; cell++) {
      const offset = -h + side * cell / cells;
      grid += `M${at(offset, -h, z)}L${at(offset, h, z)}M${at(-h, offset, z)}L${at(h, offset, z)}`;
    }
    // the three edges that drop to the plate below, on the sides facing the viewer
    const drops = [[h, -h], [h, h], [-h, h]].map(([x, y]) => `M${at(x, y, z)}L${at(x, y, z - height * 0.38)}`).join('');
    const skirt = `M${at(h, -h, z - height * 0.38)}L${at(h, h, z - height * 0.38)}L${at(-h, h, z - height * 0.38)}`;
    return `<g class="art-plate"><path class="art-face" d="${outline}"/><path class="art-grid" d="${grid}"/><path d="${drops}${skirt}"/></g>`;
  }).join('')}</g>`;
}

const drawings = { curves, network, layers };

// `active` is the drawing shown first.
export function artwork(names, active) {
  return `<svg class="meet-art" viewBox="0 0 600 600" aria-hidden="true" focusable="false">${names.map(name =>
    drawings[name]().replace('<g ', `<g ${name === active ? 'data-active ' : ''}`)).join('')}</svg>`;
}
