// The KKU scene's motion (KKUWorld.tsx): Fluid Native Scroll. The page scrolls as the browser
// scrolls it; nothing is pinned, nothing waits. Every animated element reads its own position in
// the viewport (pure functions below), so its state follows the scroll both ways and lands where it
// belongs however fast the page moves. Contract: docs/kku-world.md.
export const clamp = x => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const segment = (t, a, b) => smooth((t - a) / (b - a));
export const mix = (a, b, t) => a + (b - a) * t;

// An element entering: 0 while its top is below `from` (a fraction of the viewport's height from
// the top), 1 once its top has risen to `to`.
export function enter(top, viewport, from = 1, to = 0.55) {
  return viewport > 0 ? clamp((viewport * from - top) / (viewport * (from - to))) : 1;
}
// An element's whole pass: 0 as its top meets the bottom of the viewport, 1 as its bottom leaves the top.
export function pass(top, height, viewport) {
  return viewport + height > 0 ? clamp((viewport - top) / (viewport + height)) : 1;
}
// Parallax from a pass: +amount px below the middle, -amount above it (0 when centred).
export const parallax = (t, amount) => amount * (1 - 2 * clamp(t));

// Revealed once its top is above `on` of the viewport; hidden again only below `off` (a margin so
// it does not flicker at the line).
export function revealed(top, viewport, was, on = 0.88, off = 0.97) {
  return was ? top < viewport * off : top < viewport * on;
}

// The windows, in each element's own progress. The scene and the tests read these.
export const RANGES = {
  world: [1, 0.55],      // the green world's geometric edge, as it enters
  network: [0.95, 0.3],  // heritage triangles to network, as the network box rises
  timeline: [0.95, 0.6], // 2020, the line, 2024
  exit: [1, 0.45],       // white rising on a row of triangles into the credentials
};
export const REVEAL = { logo: 800, line: 600, stagger: 80, ease: 'cubic-bezier(.2,.7,.2,1)', achievement: 500, achievementRise: 10, honorsDelay: 150, count: 700 };

// The GPA counting up once as it first comes into view: an ease-out over REVEAL.count, two
// decimals all the way (a stable width with tabular figures), ending on the value exactly as written.
export function countAt(t, value) {
  if (t >= 1) return value;
  const k = clamp(t), places = (value.split('.')[1] || '').length;
  return (Number(value) * (1 - (1 - k) ** 3)).toFixed(places);
}
export const PARALLAX = { logo: [40, 14], geometryNear: [70, 24], geometryFar: [-30, -10], pattern: [60, 24], hero: [36, 12] }; // [desktop, phone] px

// A row of triangles across a horizontal line `at` % down a box; what lies below it is covered.
// edge(100) covers nothing, edge(-depth) covers everything.
export function edge(at, depth = 7, teeth = 8) {
  const points = [];
  for (let i = 0; i <= teeth * 2; i++) points.push(`${+((i * 100) / (teeth * 2)).toFixed(3)}% ${+(at + (i % 2 ? 0 : depth)).toFixed(3)}%`);
  return `polygon(${points.join(', ')}, 100% 110%, 0% 110%)`;
}
// The same, in pixels from the top of a tall box (its height varies, the edge should not).
export function topEdge(offset, depth, teeth = 8) {
  const points = [];
  for (let i = 0; i <= teeth * 2; i++) points.push(`${+((i * 100) / (teeth * 2)).toFixed(3)}% ${+(offset + (i % 2 ? 0 : depth)).toFixed(2)}px`);
  return `polygon(${points.join(', ')}, 100% 100%, 0% 100%)`;
}
// The green world entering at progress t: a light green edge leads, the KKU green follows.
export function worldEdges(t, size = 1) {
  const lead = segment(t, 0, 0.8), follow = segment(t, 0.15, 1);
  return {
    soft: topEdge((1 - lead) * 110 * size, (18 + 40 * (1 - lead)) * size),
    green: topEdge((1 - follow) * 110 * size, (18 + 40 * (1 - follow)) * size),
  };
}
// The way out at progress t: light green, then white, rising through a short band; the white
// stops on a row of triangles, so the green ends on the university's geometry, not a straight line.
export function exitEdges(t) {
  return { soft: edge(mix(100, 0, segment(t, 0, 0.75)), 30), white: edge(mix(100, 0, segment(t, 0.2, 1)), 30) };
}

// Heritage triangles to a computational network: a 5 by 5 grid in a 300 by 300 box, growing from
// the start corner (the right-to-left page mirrors the box).
export const COUNT = 25;
export const cells = Array.from({ length: COUNT }, (_, i) => ({ i, c: i % 5, r: Math.floor(i / 5), x: 38 + (i % 5) * 56, y: 38 + Math.floor(i / 5) * 56 }));
const order = i => (cells[i].c + cells[i].r) / 8;
export const scatter = i => ({ x: Math.sin(i * 1.7) * 30, y: Math.cos(i * 2.3) * 26, turn: ((i * 37) % 120) - 60 });

export const links = [];
for (const { i, c, r } of cells) {
  if (c < 4) links.push({ a: i, b: i + 1, diagonal: false });
  if (r < 4) links.push({ a: i, b: i + 5, diagonal: false });
}
for (const { i, c, r } of cells) if (c < 4 && r < 4 && (i + r) % 3 === 0) links.push({ a: i, b: i + 6, diagonal: true });

// one triangle at the network's progress t: where it is, how it turns, triangle or point
export function nodeAt(i, t) {
  const c = cells[i], s = scatter(i), o = order(i);
  const b = segment(t, 0.25 * o, 0.45 + 0.25 * o);
  const a = 1 - b;
  return { x: c.x + s.x * a, y: c.y + s.y * a, turn: s.turn * a + 0, scale: mix(1.35, 0.9, b), triangle: 1 - 0.85 * b, point: b };
}
// how much of a link is drawn: the grid's sides once both ends have arrived, the diagonals last
export function linkAt(k, t) {
  const { a, b, diagonal } = links[k], o = Math.max(order(a), order(b));
  return diagonal ? segment(t, 0.8 + 0.1 * o, 0.9 + 0.1 * o) : segment(t, 0.45 + 0.25 * o, 0.55 + 0.25 * o);
}

// the years: 2020, the line between them, 2024, from the timeline's progress t
export const timelineAt = t => ({ start: segment(t, 0, 0.35), line: segment(t, 0.15, 0.85), end: segment(t, 0.65, 1) });

// Desktop scrub: the drawn value eases towards the scroll's value (95% in a quarter second, settled
// within half a second); phones follow the finger directly.
export function follow(current, target, dt, tau = 0.08) {
  if (tau <= 0) return target;
  const next = current + (target - current) * (1 - Math.exp(-dt / tau));
  return Math.abs(target - next) < 0.002 ? target : next;
}
