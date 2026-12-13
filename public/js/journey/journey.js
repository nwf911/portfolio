// The moving view of the journey on /experience. One WebGL scene, one camera and one
// set of fragments carry four organizations: discs (Ministry of Education) become
// triangles (SDAIA), blocks (Tuwaiq) and connected nodes (AMMN).
//
// Each chapter ends on the organization's own mark. The fragments first arrive as that
// chapter's picture (motifs.js), then line up on places read from the logo file itself,
// and the untouched file, laid over the canvas at the same spot, takes over from them.
// The mark is never redrawn or bent: the fragments are separate shapes that meet it.
//
// How a chapter comes together (the "perspective shift"): each fragment of a chapter's
// picture is pushed some way along the line from that chapter's viewpoint through its
// place in the picture, and grown by the same amount. From the viewpoint that changes
// nothing, so the picture reads exactly; from anywhere else the fragments hang
// scattered in depth. The camera arriving at the viewpoint is what assembles it.
//
// Scrolling is the browser's own and only chooses the chapter: the one whose text has come
// up the screen. The scene then plays to that chapter by itself, in time, along one fixed
// track (travel to the chapter, line up on its mark, show the mark). Nothing is locked.
//
// One clock: the scene's position on that track (`shown`) is the only thing that decides what
// is on screen. The page colour, each organization's mark and each chapter's text (on every
// screen size) are all read from it in draw(), so they can never disagree with each other:
// a chapter's text shows only on its own colour, and only next to its own mark.
// Shapes: motifs.js. Markup: templates/journey.mjs. Styles: styles/journey.css.
import { order, worlds, grid, compose, links, seeded } from './motifs.js?v=25'; // versioned with journey.js, so a change to the pictures is never served stale

const root = document.querySelector('[data-journey]');
const canvas = root?.querySelector('canvas');
const stage = root?.querySelector('.journey-stage');
const modeButton = root?.querySelector('[data-journey-mode]');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compactScreen = matchMedia('(max-width: 899.98px)');
const stillKey = 'journey-still';

const DISTANCE = 6; // from a chapter's viewpoint to its picture
const FIELD = 30 * Math.PI / 180; // the camera's vertical angle of view
const STRIDE = 11; // how far apart the chapters stand
// Which way each state's viewpoint faces, in degrees: the path turns between chapters.
const facing = { intro: [30, 9], moe: [0, 0], sdaia: [-26, 5], tuwaiq: [22, -7], ammn: [-18, 4] };
const forms = { disc: [1, 0, 0], triangle: [0, 1, 0], block: [0, 0, 1] };

// ---- small maths ----
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (from, to, value) => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t); };
const ease = t => t * t * t * (t * (t * 6 - 15) + 10); // starts and ends at rest
const turn = (vector, degrees) => { // about the vertical axis
  const angle = degrees * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  return [vector[0] * c + vector[2] * s, vector[1], vector[2] * c - vector[0] * s];
};

// Colours are mixed in OKLab, so a blend between two of them passes through clean tones.
const toLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const lab = hex => labOf([1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255));
function labOf(colour) { // red, green, blue from 0 to 1
  const [r, g, b] = colour.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function rgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(v => clamp(toGamma(clamp(v))));
}

function perspective(aspect) {
  const f = 1 / Math.tan(FIELD / 2), near = 0.1, far = 300;
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
}
function lookAt(eye, target) {
  const z = unit(sub(eye, target)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); // level horizon: no roll
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
function multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return out;
}

// ---- the path: a viewpoint and a picture plane for every state ----
const poses = (() => {
  const out = [];
  let centre = [0, 0, 0];
  order.forEach((name, n) => {
    const [yaw, pitch] = facing[name].map(v => v * Math.PI / 180);
    const forward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    const right = unit(cross(forward, [0, 1, 0]));
    const up = cross(right, forward);
    if (n > 1) centre = add(centre, add(scale(out[n - 1].forward, STRIDE / 2), scale(forward, STRIDE / 2)));
    const far = name === 'intro' ? 1.5 : 1; // the intro looks at the first picture from further off and to one side
    out.push({ name, forward, right, up, centre, eye: sub(centre, scale(forward, DISTANCE * far)) });
  });
  return out;
})();

// ---- shaders ----
const fragmentVertex = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec3 centre;
layout(location = 2) in vec3 axisU;
layout(location = 3) in vec3 axisV;
layout(location = 4) in vec4 tint;
layout(location = 5) in vec3 form;
uniform mat4 view;
uniform vec2 shift;
out vec2 uv; out vec4 colour; out vec3 weights;
void main() {
  uv = corner; colour = tint; weights = form;
  vec4 p = view * vec4(centre + axisU * corner.x + axisV * corner.y, 1.0);
  p.xy += shift * p.w; // slide the whole picture across the screen without changing its perspective
  gl_Position = p;
}`;
// One fragment is a square; the shape inside is a blend of three outlines, so a disc
// can turn into a triangle or a block without being swapped for another drawing.
const fragmentPixel = `#version 300 es
precision highp float;
in vec2 uv; in vec4 colour; in vec3 weights;
out vec4 result;
float disc(vec2 p) { return length(p) - 0.94; }
float triangle(vec2 p) {
  const float k = 1.7320508; const float r = 0.86;
  p.y += 0.25; p.x = abs(p.x) - r; p.y += r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
float block(vec2 p) { vec2 q = abs(p) - vec2(0.68); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.26; }
void main() {
  float d = dot(weights, vec3(disc(uv), triangle(uv), block(uv)));
  float edge = fwidth(d);
  float alpha = colour.a * smoothstep(edge, -edge, d);
  if (alpha < 0.004) discard;
  result = vec4(colour.rgb * alpha, alpha);
}`;
const lineVertex = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec3 start;
layout(location = 2) in vec3 finish;
layout(location = 3) in vec4 tint;
uniform mat4 view;
uniform vec2 shift;
uniform vec2 pixel;
out vec4 colour;
void main() {
  vec4 a = view * vec4(start, 1.0); vec4 b = view * vec4(finish, 1.0);
  a.xy += shift * a.w; b.xy += shift * b.w;
  vec2 along = normalize((b.xy / b.w - a.xy / a.w) / pixel + vec2(1e-5));
  vec4 p = mix(a, b, corner.x);
  p.xy += vec2(-along.y, along.x) * pixel * corner.y * p.w;
  colour = tint; gl_Position = p;
}`;
const linePixel = `#version 300 es
precision highp float;
in vec4 colour; out vec4 result;
void main() { result = vec4(colour.rgb * colour.a, colour.a); }`;

let gl, programs, buffers, size, count, states, wires, random;
let data, wireData, order3 = [], positions = [];
let shown = null, speed = 0, after = 0, frame = 0, live = false, ready = false;
const reveals = root ? Object.fromEntries([...root.querySelectorAll('[data-mark]')].map(element => [element.dataset.mark, element])) : {};
const marks = {}; // what was read from each logo file: its pixels and where its emblem is
const opacity = {}, wording = [];
const languageLinks = [...document.querySelectorAll('.language-link')];
let shownChapter = -1;
const slots = root ? [...root.querySelectorAll('.journey-slot')] : []; // the intro's, one per chapter, the close's
let ratio = 1, slow = 0, lastTime = 0;
const chapters = root ? [...root.querySelectorAll('.journey-chapter')] : [];
const navLinks = root ? [...root.querySelectorAll('.journey-nav [data-to]')] : [];

function program(vertex, pixel) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
  return { made, view: gl.getUniformLocation(made, 'view'), shift: gl.getUniformLocation(made, 'shift'), pixel: gl.getUniformLocation(made, 'pixel') };
}

// A square (or a line's strip) drawn once per fragment: `layout` lists [location, width] of each per-fragment value.
function instanced(corners, layout) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const stride = layout.reduce((sum, [, width]) => sum + width, 0) * 4;
  let offset = 0;
  for (const [location, width] of layout) {
    gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, width, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(location, 1); offset += width * 4;
  }
  gl.bindVertexArray(null);
  return { array, buffer };
}

function setUp() {
  gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  programs = { fragment: program(fragmentVertex, fragmentPixel), line: program(lineVertex, linePixel) };
  buffers = {
    fragment: instanced([-1, -1, 1, -1, -1, 1, 1, 1], [[1, 3], [2, 3], [3, 3], [4, 4], [5, 3]]),
    line: instanced([0, -1, 1, -1, 0, 1, 1, 1], [[1, 3], [2, 3], [3, 4]]),
  };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return true;
}

// ---- reading the marks ----
// Draw a logo file small and keep its pixels.
function read(name) {
  const element = reveals[name], board = document.createElement('canvas');
  const pen = board.getContext('2d', { willReadFrequently: true });
  try {
    if (!element.naturalWidth) return;
    board.width = 440; board.height = Math.round(440 * element.height / element.width);
    pen.drawImage(element, 0, 0, board.width, board.height);
    marks[name] = { emblem: element.dataset.emblem.split(',').map(Number), align: element.dataset.align, shape: element.dataset.shape };
    const pixels = pen.getImageData(0, 0, board.width, board.height).data;
    // the ink's centre of mass, as a share of the box: where the eye places the mark's middle
    let sx = 0, sy = 0, ink = 0;
    for (let y = 0; y < board.height; y++) for (let x = 0; x < board.width; x++) { const a = pixels[(y * board.width + x) * 4 + 3]; sx += a * x; sy += a * y; ink += a; }
    const centroid = ink ? [(sx / ink + 0.5) / board.width, (sy / ink + 0.5) / board.height] : [0.5, 0.5];
    // how much of its box the file inks (0 to 1): marks are sized by ink, not by box (measureMarks)
    const cover = Math.max(0.02, ink / 255 / (board.width * board.height));
    Object.assign(marks[name], { width: board.width, height: board.height, pixels, centroid, cover, cells: {} });
  } catch { delete marks[name]; } // a browser that will not draw or read the file: the chapter keeps its picture
}

// Places for up to `most` fragments on a mark's emblem, in the pixels of its small drawing:
// [{ x, y, r, colour }], left to right.
function cellsOf(mark, most) {
  if (mark.cells[most]) return mark.cells[most];
  const { width, height, pixels } = mark;
  const [x0, y0, x1, y1] = mark.emblem.map((value, n) => Math.round(value * (n % 2 ? height : width)));
  const inked = (x, y) => pixels[(y * width + x) * 4 + 3] > 127;
  const out = [];
  if (mark.align === 'blobs') {
    // every separate shape of the emblem is one fragment, at its own centre and size
    const seen = new Uint8Array(width * height);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (seen[y * width + x] || !inked(x, y)) continue;
      const queue = [[x, y]]; seen[y * width + x] = 1;
      let sx = 0, sy = 0, area = 0; const sum = [0, 0, 0];
      while (queue.length) {
        const [px, py] = queue.pop(), at = (py * width + px) * 4;
        sx += px; sy += py; area++; for (let c = 0; c < 3; c++) sum[c] += pixels[at + c];
        for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) {
          if (nx < x0 || nx >= x1 || ny < y0 || ny >= y1 || seen[ny * width + nx] || !inked(nx, ny)) continue;
          seen[ny * width + nx] = 1; queue.push([nx, ny]);
        }
      }
      if (area > 6) out.push({ x: sx / area + 0.5, y: sy / area + 0.5, r: Math.sqrt(area / Math.PI), colour: sum.map(v => v / area / 255), area });
    }
    out.sort((a, b) => b.area - a.area).splice(most);
  } else {
    // a grid over the emblem, as fine as the number of fragments allows; a square counts when it is mostly filled
    let filled = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inked(x, y)) filled++;
    for (let side = Math.sqrt(filled / most); !out.length || out.length > most; side *= 1.03) {
      out.length = 0;
      const cols = Math.ceil((x1 - x0) / side), rows = Math.ceil((y1 - y0) / side);
      const left = (x0 + x1 - cols * side) / 2, top = (y0 + y1 - rows * side) / 2;
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        let hit = 0, all = 0; const sum = [0, 0, 0];
        for (let y = Math.max(y0, Math.round(top + r * side)); y < Math.min(y1, Math.round(top + (r + 1) * side)); y++) {
          for (let x = Math.max(x0, Math.round(left + c * side)); x < Math.min(x1, Math.round(left + (c + 1) * side)); x++) {
            all++;
            if (inked(x, y)) { hit++; const at = (y * width + x) * 4; for (let k = 0; k < 3; k++) sum[k] += pixels[at + k]; }
          }
        }
        if (hit > all * 0.45) out.push({ x: left + (c + 0.5) * side, y: top + (r + 0.5) * side, r: side / 2, colour: sum.map(v => v / hit / 255) });
      }
      if (side > width) break;
    }
  }
  out.sort((a, b) => a.x - b.x || a.y - b.y);
  return (mark.cells[most] = out);
}

// Where each state's picture and mark sit, in CSS pixels of the stage:
// { x, y } the centre, { w, h } the picture's box, `mark` the width of the logo file.
// Wide screens: in the scene column of the 12-column frame (.journey-visual), level with
// the middle of the chapter's own text, so the mark and the text read as one spread.
// Phones: the middle of the band the canvas is in.
// Size: the four marks differ in shape and in how much of their box they ink (MOE's dots about
// 14%, Tuwaiq's lockup about a third), so equal boxes read as unequal weights. Every mark is
// drawn with the same area of ink, the largest that all four can take in the room this screen
// gives them (`fit.tall` and `fit.most` in brandProfiles cap a mark's height and a raster's width).
const fits = root ? Object.fromEntries([...root.querySelectorAll('[data-mark]')].map(element => [element.dataset.mark, JSON.parse(element.dataset.fit || '{}')])) : {};
const button = () => Math.min(76, Math.max(54, innerWidth * 0.06)); // the floating menu button (site.css)
// the widest each mark may be on this screen: { width, below, beside } (phones: under the menu
// button, or between its margins; wide screens: beside the text)
function room(name, across, down) {
  const mark = marks[name], fit = fits[name] || {}, ratio = mark.width / mark.height;
  if (compactScreen.matches) {
    // The floating menu button stands over a top corner of the band while it holds: the mark
    // keeps clear of it, either below it or between the two side margins it leaves, whichever
    // lets the mark be larger.
    const top = 17.6 + button(); // its top inset is max(1.1rem, safe area)
    const gutter = parseFloat(getComputedStyle(root.querySelector('.journey-chapters')).paddingInlineStart) || 18;
    const cap = Math.min(across - 2 * gutter, fit.most || Infinity);
    const below = Math.min(cap, (down - top - 14) * 0.9 * ratio), beside = Math.min(cap, across - 2 * (gutter + button() + 10), down * 0.72 * ratio);
    return { width: Math.max(below, beside), below, beside };
  }
  const column = root.querySelector('.journey-visual').getBoundingClientRect().width;
  const width = Math.min(column * 0.86, down * (fit.tall || 0.36) * ratio, fit.most || Infinity);
  return { width, below: -1, beside: width };
}
let sizes = {};
function measureMarks(across, down) {
  sizes = {};
  const names = order.filter(name => marks[name]);
  if (!names.length) return;
  const rooms = Object.fromEntries(names.map(name => [name, room(name, across, down)]));
  const inkAt = (name, w) => marks[name].cover * w * w * marks[name].height / marks[name].width;
  // what this screen would like (about a fifth of the scene column across, squared; a third of a
  // phone's band) and what the most cramped mark allows
  const wish = compactScreen.matches ? (across * 0.3) ** 2 : (root.querySelector('.journey-visual').getBoundingClientRect().width * 0.2) ** 2;
  const area = Math.min(wish, ...names.map(name => inkAt(name, rooms[name].width)));
  const widths = Object.fromEntries(names.map(name => [name, Math.sqrt(area * marks[name].width / marks[name].height / marks[name].cover)]));
  // on phones every mark takes the same level in its band: centred between the menu button's
  // margins if all fit there, else under the button if all fit there, else each where it fits
  const allFit = side => names.every(name => widths[name] <= rooms[name][side] + 0.5);
  const level = !compactScreen.matches || allFit('beside') ? 'beside' : allFit('below') ? 'below' : null;
  for (const name of names) sizes[name] = { w: widths[name], below: (level || (widths[name] <= rooms[name].beside + 0.5 ? 'beside' : 'below')) === 'below' };
}
function placeOf(name, n, across, down) {
  const whole = name === 'intro';
  const mark = marks[name], ratio = mark ? mark.width / mark.height : 2;
  if (whole) {
    if (compactScreen.matches) return { x: across / 2, y: down / 2, w: across * 0.92, h: down * 0.86 };
    return { x: across / 2, y: down / 2, w: Math.min(across * 0.6, down * 1.2), h: down * 0.6, mark: Math.min(across * 0.4, down * 0.36 * ratio) };
  }
  const sized = sizes[name] || { w: compactScreen.matches ? across * 0.6 : 300, below: false };
  if (compactScreen.matches) {
    const top = 17.6 + button();
    return { x: across / 2, y: sized.below ? (top + down) / 2 : down / 2, w: across * 0.92, h: down * 0.86, mark: sized.w };
  }
  const box = root.querySelector('.journey-visual').getBoundingClientRect(), at = stage.getBoundingClientRect();
  const left = box.left - at.left, width = box.width, w = sized.w, h = w / ratio;
  // one level for every chapter: the middle of the text area, from the shared heading line down
  // to the longest text's last line on screen, so marks and headings hold still between chapters
  const heading = chapters[n - 1].querySelector('h2');
  const top = anchor || down * 0.17, bottom = Math.min(top + tallest, down - bar - 16);
  // optical centring: a lockup whose ink sits to one side (SDAIA's emblem, AMMN's shield) moves
  // half of that offset back, so its visual middle, not its box, sits on the column's axis and
  // level with the text. The fragments and the file share this box, so the hand-over stays exact.
  const [cx, cy] = mark?.centroid || [0.5, 0.5], dx = (0.5 - cx) * w * 0.5, dy = (0.5 - cy) * h * 0.5;
  const y = clamp((top + heading.offsetTop + bottom) / 2 + dy, down * 0.1 + h / 2, down - bar - 24 - h / 2);
  return { x: left + width / 2 + dx, y, w: width * 0.92, h: Math.min(down * 0.62, Math.max(h * 1.5, down * 0.42)), mark: w };
}

// Work out every fragment's place, size and colour in every state for this screen.
function arrange() {
  size = grid(compactScreen.matches);
  count = size.cols * size.rows;
  random = seeded(7);
  const aspect = canvas.width / canvas.height;
  const reach = DISTANCE * Math.tan(FIELD / 2); // half the height the camera sees at a picture
  const across = stage.clientWidth, down = stage.clientHeight;
  const perPixel = reach * 2 / down; // picture-plane units per CSS pixel, at the picture
  measureMarks(across, down);
  states = order.map((name, n) => {
    const pose = poses[n], world = worlds[name];
    const spot = placeOf(name, n, across, down);
    // the motif fills the picture box as it always has (motifs.js draws about 2.08 x 1.64 units)
    const unitSize = Math.min(spot.w * perPixel / 2.08, spot.h * perPixel / 1.64);
    const picture = compose(name, size);
    const state = {
      name, pose, form: forms[world.shape], bg: lab(world.bg), spot,
      shift: [spot.x / across * 2 - 1, 1 - spot.y / down * 2],
      fragments: picture.map(mark => {
        const depth = name === 'intro' ? 0.5 + random() * 1.5 : 0.62 + random() * 0.95;
        const onPlane = add(pose.centre, add(scale(pose.right, mark.x * unitSize), scale(pose.up, mark.y * unitSize)));
        // along the line of sight from this chapter's viewpoint, and larger by as much
        return { depth, at: add(pose.eye, scale(sub(onPlane, pose.eye), depth)), size: mark.on ? mark.r * unitSize * depth : 0, colour: lab(mark.color) };
      }),
    };
    const mark = marks[name], element = reveals[name];
    if (mark && element) {
      // one box for the mark, in CSS pixels: the file is laid there, and the fragments line up
      // on the same box through the camera, so the hand-over from one to the other is exact
      const w = spot.mark, h = w * mark.height / mark.width, wide = w * perPixel / unitSize;
      const left = (spot.x - w / 2).toFixed(1) + 'px', top = (spot.y - h / 2).toFixed(1) + 'px';
      element.style.left = left; element.style.top = top;
      element.style.width = w.toFixed(1) + 'px'; element.style.height = h.toFixed(1) + 'px';
      // each fragment's place on the emblem, at the depth it already has
      const cells = cellsOf(mark, count), per = wide / mark.width;
      const grow = mark.shape === 'triangle' ? 1.12 : 1 / 0.94; // so discs keep their radius and blocks meet edge to edge
      const place = (cell, on) => {
        const onPlane = add(pose.centre, add(scale(pose.right, (cell.x - mark.width / 2) * per * unitSize), scale(pose.up, (mark.height / 2 - cell.y) * per * unitSize)));
        return fragment => ({ at: add(pose.eye, scale(sub(onPlane, pose.eye), fragment.depth)), size: on ? cell.r * per * unitSize * grow * fragment.depth : 0, colour: labOf(cell.colour) });
      };
      if (cells.length) {
        state.logo = state.fragments.map(fragment => place(cells[0], false)(fragment));
        cells.forEach((cell, n) => { const i = Math.floor(n * count / cells.length); state.logo[i] = place(cell, true)(state.fragments[i]); });
        for (let i = 1; i < count; i++) if (!state.logo[i].size) state.logo[i] = { ...state.logo[i - 1], size: 0 }; // spare ones fold into a neighbour
        state.logoForm = forms[mark.shape];
      }
    }
    return state;
  });
  // each fragment's own start, sideways swing and spin on the way between two states
  for (const state of states) state.fragments.forEach(fragment => Object.assign(fragment, { delay: 0.03 + random() * 0.27, swing: unit([random() - 0.5, random() - 0.5, random() - 0.5]), spin: (random() - 0.5) * 2.6 }));
  wires = links(size);
  data = new Float32Array(count * 16);
  wireData = new Float32Array(wires.length * 10);
  order3 = Array.from({ length: count }, (_, i) => i);
  positions = Array.from({ length: count }, () => [0, 0, 0]);
  // a different number of fragments (phone and wide grids) cannot continue from the last frame
  if (last && last.half.length !== count) { last = null; route = null; if (shown !== null) shown = rest(Math.max(0, aimed)); }
}

function resize() {
  const width = Math.max(1, Math.round(stage.clientWidth * ratio)), height = Math.max(1, Math.round(stage.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  arrange();
}

// The track the scene plays along, in its own units: every state has a stretch [from, to,
// lead] where it holds, one unit of travel apart. Over `lead` a chapter's picture lines up
// on its mark and the mark appears; a little further on the chapter is at rest.
const holds = (() => {
  const out = [[0, 0, 1]];
  for (let k = 1; k < order.length; k++) { const from = out[k - 1][1] + 1; out.push([from, from + 0.66, 0.5]); }
  return out;
})();
const rest = k => (k ? holds[k][0] + holds[k][2] * 1.25 : 0.3); // the intro rests with its dots just scattered into view
// track units a second: a little under 1 s from one chapter at rest to the next (the page moves in slides)
const PACE = 1.8, BRAKE = 5;
// Where on a stretch (0 to 1, the way the scene is going) the text leaving has cleared, the
// colour has turned and the text arriving is in: see draw().
const CUES = [0.1, 0.36, 0.52];

// Where the chapters are on the page: `starts` are where each chapter (and the closing
// stretch) begins, `stops` the page positions that put each chapter's text in its place.
let starts = [], stops = [], line = 0, range = [0, 1], anchor = 0, tallest = 0, bar = 0;
// The height the layout is built on: the small viewport (100svh, the screen with the browser's
// bars shown), the same unit the styles use, so a phone's address bar sliding in and out (which
// changes innerHeight but not svh) moves nothing.
const probe = root && Object.assign(document.createElement('div'), { className: 'journey-probe', ariaHidden: 'true' });
if (probe) root.append(probe);
const viewHeight = () => probe?.offsetHeight || innerHeight;
function measure() {
  const view = viewHeight(), top = element => element.getBoundingClientRect().top + scrollY;
  const compact = compactScreen.matches;
  bar = root.querySelector('.journey-nav').offsetHeight;
  starts = []; stops = []; anchor = 0; tallest = 0;
  // the line above a heading (number, kind, theme) wraps in some chapters and not others: space
  // above it makes up the difference, so every chapter's heading stands at the same height
  const lifts = chapters.map(chapter => {
    // from the pane's own top (a pane on its way in or out is shifted a little: see journey.css)
    const glass = chapter.querySelector('.journey-glass'), own = parseFloat(chapter.style.getPropertyValue('--journey-lift')) || 0;
    return glass.querySelector('h2').getBoundingClientRect().top - glass.getBoundingClientRect().top - own;
  });
  const highest = Math.max(...lifts);
  chapters.forEach((chapter, k) => chapter.style.setProperty('--journey-lift', (highest - lifts[k]).toFixed(1) + 'px'));
  if (compact) {
    // a chapter is chosen as its band comes up the screen; at rest the band holds to the
    // top and the text starts right under it
    // (once its band is past the middle, so a short text at rest never hands the scene on early)
    line = view * 0.55;
    for (const band of slots.slice(1)) {
      const scene = band.parentNode, run = scene.offsetHeight - band.offsetHeight;
      starts.push(top(scene)); stops.push(top(scene) + run - 1);
    }
    for (const chapter of chapters) chapter.style.removeProperty('--journey-top');
  } else {
    line = view * 0.6; // a chapter is chosen once its top has come this far up the screen
    // Every chapter's text holds at one line, so headings never shift between chapters: a little
    // above the middle of the free height (optical centre), never higher than 12% of the screen,
    // and as high as the longest text needs to end clear of the bar (shorter ones simply end
    // sooner). A text too long for the screen still starts there and runs on below.
    tallest = Math.max(...chapters.map(chapter => chapter.querySelector('.journey-copy').offsetHeight));
    const free = view - bar - tallest;
    anchor = Math.max(view * 0.06, Math.min(Math.max(view * 0.12, free * 0.42), free - 16));
    root.style.setProperty('--journey-anchor', anchor + 'px'); // the room under the last chapter at rest (journey.css)
    for (const chapter of chapters) {
      chapter.style.setProperty('--journey-top', anchor + 'px');
      starts.push(top(chapter)); stops.push(top(chapter) - anchor);
    }
  }
  range = [top(root) - view * 0.5, top(root) + root.offsetHeight - view];
}

// The state the page position y asks for: 0 before the first chapter, then one per chapter.
const chosen = y => starts.reduce((n, start) => n + (start - y <= line ? 1 : 0), 0);

// Which state the scene is in at page position y: [from, to, how far between them].
function locate(y) {
  for (let k = 0; k < holds.length; k++) {
    if (y <= holds[k][1]) {
      if (y >= holds[k][0] || k === 0) return [k, k, 0];
      return [k - 1, k, clamp((y - holds[k - 1][1]) / (holds[k][0] - holds[k - 1][1]))];
    }
  }
  return [holds.length - 1, holds.length - 1, 0];
}

// The camera between two ends of a stretch. An end that is a snapshot (see `route`) starts or
// finishes the path where the camera actually was, moving along its own line of sight.
function camera(from, to, travel, snapA, snapB) {
  const a = states[from].pose, b = states[to].pose;
  if (from === to) return [a.eye, a.centre];
  const side = to % 2 ? 1 : -1, t = ease(travel);
  const along = snap => add(snap.eye, scale(unit(sub(snap.target, snap.eye)), DISTANCE * 0.6));
  // leave by pushing on through the picture just held; arrive from one side of the next
  const startEye = snapA ? snapA.eye : a.eye, endEye = snapB ? snapB.eye : b.eye;
  const leave = snapA ? along(snapA) : add(a.eye, add(scale(a.forward, DISTANCE * (from ? 0.8 : 0.2)), add(scale(a.right, side * 1.3), scale(a.up, 0.35))));
  const arrive = snapB ? along(snapB) : add(sub(b.centre, scale(turn(b.forward, side * 34), DISTANCE * 1.2)), scale(b.up, 0.55));
  const s = 1 - t;
  const eye = add(add(scale(startEye, s * s * s), scale(leave, 3 * s * s * t)), add(scale(arrive, 3 * s * t * t), scale(endEye, t * t * t)));
  return [eye, mix(snapA ? snapA.target : a.centre, snapB ? snapB.target : b.centre, smooth(0.06, 0.72, travel))];
}

// What the last frame drew, fragment by fragment, so a change of course can start from it.
let last = null;
function remember(count) {
  last = { at: [], half: new Float32Array(count), colour: [], form: [], alpha: new Float32Array(count), u: [], v: [], eye: null, target: null, shift: null, bg: null, marks: {}, text: {}, wired: 0 };
}
const copyOf = frame => ({ ...frame, at: frame.at.map(p => [...p]), half: frame.half.slice(), colour: frame.colour.map(c => [...c]), form: frame.form.map(f => [...f]), alpha: frame.alpha.slice(), u: frame.u.map(p => [...p]), v: frame.v.map(p => [...p]), marks: { ...frame.marks }, text: { ...frame.text } });

// The chapter the page asks for and the one the scene presents are kept apart: the scene may
// still be leaving one organization while the reader has reached the next.
//   requested       the state the page position asks for (0 intro, 1-4 chapters)
//   presented       the state whose identity is on screen (the one held, or the nearer end of a stretch)
//   from, to        the stretch being travelled (equal while a state holds)
//   phase           arrival | formation | reveal | reading | departure | transit
//   visualProgress  where the scene is on its track; scrollProgress how far the page is through the journey
const journeyState = { requested: 0, presented: 0, from: 0, to: 0, phase: 'reading', visualProgress: 0, scrollProgress: 0 };

function draw(y) {
  const [from, to, travel] = locate(y);
  const held = from === to;
  // a change of course replaces one end of this stretch with what was on screen (see retarget)
  const routed = route && !held && from === route.k - 1 && to === route.k;
  const snapA = routed && route.end === 'from' ? route.snap : null, snapB = routed && route.end === 'to' ? route.snap : null;
  const a = states[from], b = states[to];
  const [eye, target] = camera(from, to, travel, snapA, snapB);
  const view = multiply(perspective(canvas.width / canvas.height), lookAt(eye, target));
  const gaze = unit(sub(target, eye));
  const slide = smooth(0.15, 0.85, travel);
  const shiftA = snapA ? snapA.shift : a.shift, shiftB = snapB ? snapB.shift : b.shift;
  const shift = [shiftA[0] + (shiftB[0] - shiftA[0]) * slide, shiftA[1] + (shiftB[1] - shiftA[1]) * slide];
  // One cue sheet for the stretch, read along the way the scene is going (a course changed
  // backwards runs its stretch from the far end): the text leaving clears first, then the colour
  // turns, then the text arriving comes in on its own colour. Nothing else times the page.
  const reverse = !!snapB, along = reverse ? 1 - travel : travel;
  const cueOut = 1 - smooth(0, CUES[0], along), cueTurn = smooth(CUES[0], CUES[1], along), cueIn = smooth(CUES[1], CUES[2], along);
  const groundLab = mix(snapA ? snapA.bg : a.bg, snapB ? snapB.bg : b.bg, reverse ? 1 - cueTurn : cueTurn);
  const ground = rgb(groundLab);
  const appear = snapA ? 1 : from === 0 ? (to === 0 ? 0 : smooth(0, 0.3, travel)) : 1;
  // While a chapter holds: its picture lines up on the mark (settle), the mark itself comes
  // in over the fragments (mark) and they clear (veil). Leaving, the fragments take over again.
  const span = holds[from][1] - holds[from][0];
  const lead = holds[from][2], d = held && from > 0 ? clamp(y - holds[from][0], 0, span) / lead : 0;
  const settle = a.logo && held ? smooth(0, 0.7, d) : 0;
  // how much of each organization's own file shows, and of each chapter's text (cues above)
  const marks = {}, text = {};
  const fade = (into, name, value) => { if (value > 0) into[name] = Math.max(into[name] || 0, value); };
  const away = smooth(0.02, 0.1, travel), back = smooth(0.9, 0.98, travel);
  const textOut = reverse ? cueIn : cueOut, textIn = reverse ? cueOut : cueIn; // the near end's text, the far end's
  if (held) {
    if (a.logo) fade(marks, a.name, smooth(0.6, 0.97, d));
    if (from > 0) fade(text, from, 1);
  } else {
    if (snapA) { for (const name in snapA.marks) fade(marks, name, snapA.marks[name] * (1 - away)); for (const k in snapA.text) fade(text, k, snapA.text[k] * textOut); }
    else { if (a.logo) fade(marks, a.name, 1 - away); if (from > 0) fade(text, from, textOut); }
    if (snapB) { for (const name in snapB.marks) fade(marks, name, snapB.marks[name] * back); for (const k in snapB.text) fade(text, k, snapB.text[k] * textIn); }
    else if (to > 0) fade(text, to, textIn);
  }
  // the same values on every screen: beside the scene (wide) or under it (phones)
  chapters.forEach((chapter, k) => {
    const value = (text[k + 1] || 0).toFixed(3);
    if (wording[k] !== value) {
      wording[k] = value; chapter.style.setProperty('--journey-text', value);
      chapter.toggleAttribute('data-unseen', value < 0.5); // text on its way out takes no clicks
    }
  });
  // one fragment now: where it starts from (its place on the mark once there is one) and how far along it is
  const leaving = held || !a.logo ? a.fragments : a.logo;
  const step = i => (held ? (a.logo ? ease(clamp(settle * 1.35 - a.fragments[i].delay)) : 0) : ease(clamp((travel - b.fragments[i].delay) / 0.42)));
  const goal = i => (held ? (a.logo ? a.logo[i] : a.fragments[i]) : b.fragments[i]);
  const formFrom = held || !a.logo ? a.form : a.logoForm, formTo = held ? a.logoForm || a.form : b.form;
  // fragments are hidden while an organization's file stands over them, and fade in as it goes
  const alphaA = i => (snapA ? snapA.alpha[i] : held ? 1 : a.logo ? 0 : 1), alphaB = i => (snapB ? snapB.alpha[i] : 1);
  const veil = held ? (a.logo ? 1 - smooth(0.7, 1, d) : 1) : null;
  // On a phone the stage may already be in the next chapter's band while the scene leaves the
  // last one: there the outgoing fragments stay hidden until they have scattered, so that band
  // never shows the shape of the organization above it.
  const leavingName = snapA ? order[snapA.presented] : a.name;
  const foreign = compactScreen.matches && !held && order[hostIndex()] !== leavingName;
  const [lo, hi] = foreign ? [0.3, 0.5] : [0.01, 0.09];
  const visibleOf = i => (held ? veil : travel < 0.5 ? alphaA(i) + (1 - alphaA(i)) * smooth(lo, hi, travel) : 1 + (alphaB(i) - 1) * back);
  const ends = i => {
    // the two ends of fragment i's path on this stretch: place, size, colour, outline, facing
    const p = snapA ? { at: snapA.at[i], size: snapA.half[i], colour: snapA.colour[i] } : leaving[i];
    const q = snapB ? { at: snapB.at[i], size: snapB.half[i], colour: snapB.colour[i], swing: b.fragments[i].swing, spin: 0 } : goal(i);
    return { p, q, formP: snapA ? snapA.form[i] : formFrom, formQ: snapB ? snapB.form[i] : formTo };
  };
  if (!last || last.half.length !== count) remember(count);

  const depths = [];
  for (let i = 0; i < count; i++) {
    const { p, q } = ends(i), e = step(i);
    const swing = q.swing || b.fragments[i].swing;
    const at = held ? mix(p.at, q.at, e) : add(mix(p.at, q.at, e), scale(swing, Math.sin(Math.PI * e) * 1.5));
    positions[i] = at;
    depths[i] = dot(sub(at, eye), gaze);
  }
  order3.sort((i, j) => depths[j] - depths[i]); // far ones first

  let n = 0;
  for (const i of order3) {
    const { p, q, formP, formQ } = ends(i), e = step(i), turnBy = held ? 0 : e; // lining up on the mark is a slide, not a flip
    let u, v;
    const half = p.size + (q.size - p.size) * e;
    if (snapA || snapB) {
      // from (or to) the facing a fragment actually had: a plain turn between the two
      u = unit(mix(snapA ? snapA.u[i] : a.pose.right, snapB ? snapB.u[i] : b.pose.right, e));
      v = unit(mix(snapA ? snapA.v[i] : a.pose.up, snapB ? snapB.v[i] : b.pose.up, e));
    } else {
      const right = unit(mix(a.pose.right, b.pose.right, turnBy)), up = unit(mix(a.pose.up, b.pose.up, turnBy)), normal = cross(right, up);
      // a turn in its own plane, and a flip through edge-on, during which the outline changes
      const spin = held ? 0 : Math.sin(Math.PI * e) * q.spin, c = Math.cos(spin), s = Math.sin(spin);
      u = add(scale(right, c), scale(up, s));
      const flat = add(scale(right, -s), scale(up, c));
      const flip = Math.PI * turnBy, sign = turnBy > 0.5 ? -1 : 1;
      v = scale(add(scale(flat, Math.cos(flip)), scale(normal, Math.sin(flip))), sign);
    }
    const form = mix(formP, formQ, smooth(0.42, 0.58, e));
    const colourLab = mix(p.colour, q.colour, e), colour = rgb(colourLab);
    const visible = appear * visibleOf(i);
    const alpha = visible * smooth(0.5, 1.7, depths[i]);
    data.set([...positions[i], ...scale(u, half), ...scale(v, half), ...colour, alpha, ...form], n);
    n += 16;
    last.at[i] = positions[i]; last.half[i] = half; last.colour[i] = colourLab; last.form[i] = form; last.alpha[i] = visible; last.u[i] = u; last.v[i] = unit(v);
  }

  // the lines of the network: there while AMMN holds, drawn in as its nodes settle
  let wired = order[from] === 'ammn' ? (held ? 1 - smooth(0, 0.35, settle) : a.logo ? 0 : 1 - smooth(0, 0.1, travel)) : order[to] === 'ammn' && !snapB ? smooth(0.72, 0.96, travel) : 0;
  if (snapA) wired = Math.max(order[to] === 'ammn' ? smooth(0.72, 0.96, travel) : 0, snapA.wired * (1 - smooth(0, 0.1, travel)));
  if (snapB) wired = Math.max(wired, snapB.wired * smooth(0.9, 1, travel));
  Object.assign(last, { eye, target, shift, bg: groundLab, marks, text, wired });
  if (wired) {
    const world = worlds.ammn, soft = rgb(lab(world.line)), strong = rgb(lab(world.lineStrong));
    wires.forEach(([i, j, main], k) => wireData.set([...positions[i], ...positions[j], ...(main ? strong : soft), depths[i] > 0.4 && depths[j] > 0.4 ? wired * 0.85 : 0], k * 10));
  }

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...ground, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  if (wired) {
    gl.useProgram(programs.line.made);
    gl.uniformMatrix4fv(programs.line.view, false, view); gl.uniform2fv(programs.line.shift, shift);
    gl.uniform2f(programs.line.pixel, 1.3 * ratio / canvas.width, 1.3 * ratio / canvas.height);
    gl.bindVertexArray(buffers.line.array); gl.bindBuffer(gl.ARRAY_BUFFER, buffers.line.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, wireData, gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, wires.length);
  }
  gl.useProgram(programs.fragment.made);
  gl.uniformMatrix4fv(programs.fragment.view, false, view); gl.uniform2fv(programs.fragment.shift, shift);
  gl.bindVertexArray(buffers.fragment.array); gl.bindBuffer(gl.ARRAY_BUFFER, buffers.fragment.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);

  // An organization's file shows only on its own stage: on phones the stage is the band at the
  // head of that chapter's text, so a mark never stands over another chapter's text.
  const host = compactScreen.matches ? order[hostIndex()] : null;
  for (const name in reveals) {
    const value = (host && host !== name ? 0 : marks[name] || 0).toFixed(3);
    if (opacity[name] !== value) reveals[name].style.opacity = opacity[name] = value;
  }
  // the shared state, also on the section for styles and tests
  const requested = chosen(scrollY);
  const phase = held ? (from === 0 ? 'arrival' : d < 0.6 ? 'formation' : d < 0.97 ? 'reveal' : 'reading') : travel < 0.12 ? 'departure' : travel > 0.72 ? 'arrival' : 'transit';
  const presented = held ? from : travel < 0.5 ? (snapA ? route.snap.presented : from) : (snapB ? route.snap.presented : to);
  Object.assign(journeyState, { requested, presented, from: snapA ? route.snap.presented : from, to: snapB ? route.snap.presented : to, phase, visualProgress: y, scrollProgress: clamp((scrollY - range[0]) / (range[1] - range[0])) });
  last.presented = presented;
  for (const key of ['requested', 'presented', 'phase']) if (root.dataset[key] !== String(journeyState[key])) root.dataset[key] = journeyState[key];

  // the page takes the scene's colour, the text whichever of dark or white reads on it
  const hex = '#' + ground.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  const light = 0.2126 * toLinear(ground[0]) + 0.7152 * toLinear(ground[1]) + 0.0722 * toLinear(ground[2]) > 0.3;
  root.style.setProperty('--journey-bg', hex);
  root.style.setProperty('--journey-ink', light ? '#1c1d20' : '#ffffff');
  root.style.setProperty('--journey-p', journeyState.scrollProgress.toFixed(4));
  // the chapter the page is on, whether or not the scene has caught up; none once the journey has
  // left the screen (Projects and below), so the other language does not open on the last chapter
  const past = root.getBoundingClientRect().bottom < innerHeight * 0.5;
  const current = past ? -1 : requested;
  if (current !== shownChapter) {
    shownChapter = current;
    // the other language opens on the same chapter
    const key = order[current], hash = current > 0 ? '#journey-' + key : '';
    for (const link of languageLinks) link.href = link.href.split('#')[0] + hash;
  }
  navLinks.forEach((link, k) => (k + 1 === current ? link.setAttribute('aria-current', 'step') : link.removeAttribute('aria-current')));
}

// A change of course. Playing the track through a chapter on the way to another would show
// that organization's mark while the reader is elsewhere, so when the goal is not next to where
// the scene is, when it lies behind (playing a mark's arrival backwards would keep it on screen
// over the previous chapter's colour), or when the scene is already on a changed course, it goes
// straight there:
// the stretch next to the goal is used with its far end replaced by what is on screen now
// (`route`), so nothing jumps and no outdated chapter is played.
let route = null, aimed = -1;
function retarget(goalState) {
  const [from, to] = locate(shown);
  const through = route || (from === to ? goalState < from || goalState - from > 1 : goalState > to || goalState < from);
  if (!through || !last?.eye) { route = null; return; }
  const snap = copyOf(last);
  const forward = rest(goalState) > shown;
  if (forward) { route = { k: goalState, end: 'from', snap }; shown = holds[goalState - 1][1] + 1e-6; }
  else { route = { k: goalState + 1, end: 'to', snap }; shown = holds[goalState + 1][0] - 1e-6; }
  speed = Math.sign(speed) === (forward ? 1 : -1) ? speed : 0;
}

function tick(time) {
  frame = 0;
  if (!live || !ready) return;
  // play along the track towards the chapter the page has reached: up to speed gently, slowing
  // into rest, and faster when several chapters were passed at once
  const want = chosen(scrollY), goal = rest(want);
  if (dock() && resized()) resize();
  if (shown === null) { shown = want ? goal : 0; speed = 0; route = null; aimed = want; }
  if (want !== aimed) { retarget(want); aimed = want; }
  const dt = Math.min(0.05, lastTime ? (time - lastTime) / 1000 : 0.016), gap = goal - shown, far = Math.abs(gap);
  const wanted = Math.sign(gap) * Math.min(PACE * Math.max(1, far / 1.7), Math.sqrt(2 * BRAKE * far) + 0.02);
  speed += (wanted - speed) * Math.min(1, dt * 16);
  shown = far < 0.002 || (gap > 0) !== (goal - (shown + speed * dt) > 0) ? goal : shown + speed * dt;
  if (shown === goal) speed = 0;
  // a changed course ends once the scene is back on the track proper
  if (route) { const [f, t] = locate(shown); if (f === t || f !== route.k - 1) route = null; }
  draw(shown);
  // on a device that cannot keep up, draw fewer pixels
  if (lastTime && time - lastTime > 26) slow++; else slow = Math.max(0, slow - 1);
  lastTime = time;
  if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slow = 0; resize(); }
  // a few frames more once at rest, so the last one is the one left on screen
  after = shown !== goal ? 4 : after - 1;
  if (after > 0) schedule(); else lastTime = 0;
}
function schedule() { if (!frame && live) frame = requestAnimationFrame(tick); }

// On phones the stage (canvas and marks) goes into the band of the chapter being read;
// elsewhere, and in the still view, it is the section's own backdrop.
const hostIndex = () => Math.min(chosen(scrollY), slots.length - 1); // the band of the chapter being read
function dock() {
  const target = live && compactScreen.matches ? slots[hostIndex()] : root;
  if (!target || stage.parentNode === target) return false;
  if (target === root) root.prepend(stage); else target.append(stage);
  return true;
}
const resized = () => canvas.width !== Math.max(1, Math.round(stage.clientWidth * ratio)) || canvas.height !== Math.max(1, Math.round(stage.clientHeight * ratio));

function layout() {
  if (!live) return;
  measure();
  dock();
  if (ready) { ratio = Math.min(devicePixelRatio || 1, 2); resize(); }
  after = Math.max(after, 1);
  schedule();
}

// The bar's view button names the view it switches to (its icon too: pause while moving, play while still).
function labelMode(moving) {
  if (!modeButton) return;
  const label = moving ? modeButton.dataset.still : modeButton.dataset.moving;
  modeButton.querySelector('.journey-mode-label').textContent = label;
  modeButton.setAttribute('aria-label', label);
  modeButton.dataset.view = moving ? 'moving' : 'still';
}

// Still view: the markup as it is, with each chapter's picture.
function still() {
  live = false;
  root.classList.add('is-decided');
  dock();
  root.classList.remove('is-live');
  for (const name of ['--journey-bg', '--journey-ink', '--journey-p', '--journey-anchor']) root.style.removeProperty(name);
  chapters.forEach((chapter, k) => { for (const name of ['--journey-text', '--journey-lift']) chapter.style.removeProperty(name); chapter.removeAttribute('data-unseen'); wording[k] = ''; });
  labelMode(false);
}

function move() {
  live = true;
  root.classList.add('is-decided');
  root.classList.add('is-live');
  labelMode(true);
  shown = null;
  layout();
}

// Jumps that only make up for a change of layout are instant: the site's smooth scrolling
// would still be running when the next change (or the next click) measures the page.
const jump = top => scrollTo({ top, behavior: 'instant' });

// Changing view changes the length of the page: stay with the chapter that was being read.
function swap(change, elsewhere = () => root.scrollIntoView({ behavior: 'instant' })) {
  const at = navLinks.findIndex(link => link.hasAttribute('aria-current'));
  change();
  if (at < 0) return elsewhere();
  if (!live) return chapters[at].scrollIntoView({ behavior: 'instant' });
  jump(stops[at] + 2);
}

// The scene is built only when the journey is near the screen.
function build() {
  if (ready) return;
  try { ready = setUp(); } catch { ready = false; }
  if (!ready) { if (modeButton) modeButton.hidden = true; return still(); }
  for (const [name, element] of Object.entries(reveals)) {
    if (element.complete) read(name);
    else element.addEventListener('load', () => { read(name); layout(); }, { once: true });
  }
  layout();
}

if (root && canvas && 'WebGL2RenderingContext' in window) {
  const wantsStill = () => { try { return sessionStorage.getItem(stillKey) === '1'; } catch { return false; } };
  if (modeButton) {
    modeButton.hidden = reduceMotion.matches;
    modeButton.addEventListener('click', () => {
      const toStill = live;
      try { sessionStorage.setItem(stillKey, toStill ? '1' : '0'); } catch { /* the choice just won't be remembered */ }
      swap(() => { if (toStill) still(); else { move(); build(); } });
    });
  }
  if (!reduceMotion.matches && !wantsStill()) move(); else still();
  // a link straight to a chapter opens on it at rest
  const linked = chapters.findIndex(chapter => '#' + chapter.id === location.hash);
  if (live && linked >= 0) addEventListener('load', () => jump(stops[linked] + 2), { once: true });

  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    if (live) build();
  }, { rootMargin: '100% 0px' }).observe(root);

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', layout);
  addEventListener('load', layout); // fonts and images in the text change where the chapters sit
  document.fonts?.ready.then(layout);
  // a logo or certificate that arrives late changes the height of its text
  if ('ResizeObserver' in window) { const watch = new ResizeObserver(layout); for (const chapter of chapters) watch.observe(chapter.querySelector('.journey-copy')); }
  compactScreen.addEventListener('change', () => { if (live) swap(layout, () => {}); }); // a turned phone or a narrowed window keeps its chapter
  reduceMotion.addEventListener('change', () => {
    if (modeButton) modeButton.hidden = reduceMotion.matches;
    if (reduceMotion.matches) still(); else if (!wantsStill()) { move(); build(); }
  });
  // if the graphics context is lost the still pictures take over; it rebuilds when it returns
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); ready = false; swap(still); });
  canvas.addEventListener('webglcontextrestored', () => { if (!reduceMotion.matches && !wantsStill()) swap(() => { move(); build(); }); });

  // keyboard focus landing in a chapter whose text is not on screen brings that chapter in
  chapters.forEach((chapter, k) => chapter.addEventListener('focusin', () => {
    if (live && chosen(scrollY) !== k + 1 && stops[k] !== undefined) jump(stops[k] + 2);
  }));
  // the bar's height decides how much of a long text fits above it
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(root.querySelector('.journey-nav'));

  // the bar's way back to the opening screen: the top of the page, with the address left plain
  root.querySelector('.journey-nav-intro a')?.addEventListener('click', event => {
    if (!live) return;
    event.preventDefault();
    scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    history.replaceState(history.state, '', location.pathname + location.search);
  });
  // a chapter link goes to where that chapter holds
  navLinks.forEach((link, k) => link.addEventListener('click', event => {
    if (!live || stops[k] === undefined) return;
    event.preventDefault();
    scrollTo({ top: stops[k] + 2, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    chapters[k].querySelector('h2').focus({ preventScroll: true });
    history.replaceState(history.state, '', '#' + chapters[k].id);
  }));
}

// Evidence with a chapter (a certificate) opens whole in a dialog; without scripts the
// link opens the image itself. The dialog's caption carries the full title, issuer and date (the
// card itself shows only what the chapter does not already say). The zoom button (or a tap on the
// picture) shows it at its own size, to pan; Escape, the close button or a click outside closes
// it, and the page stays where it was, with focus back on the link.
const viewer = root?.querySelector('.journey-viewer');
if (viewer && typeof viewer.showModal === 'function') {
  const picture = viewer.querySelector('img'), caption = viewer.querySelector('figcaption'), zoom = viewer.querySelector('[data-viewer-zoom]');
  let opener = null, kept = 0;
  const zoomTo = on => {
    viewer.classList.toggle('is-zoomed', on);
    if (!zoom) return;
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on ? zoom.dataset.out : zoom.dataset.in;
  };
  zoom?.addEventListener('click', () => zoomTo(!viewer.classList.contains('is-zoomed')));
  picture.addEventListener('click', () => zoomTo(!viewer.classList.contains('is-zoomed')));
  for (const link of root.querySelectorAll('[data-artifact]')) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link; kept = scrollY;
      picture.src = link.getAttribute('href');
      picture.alt = link.querySelector('strong').textContent;
      caption.textContent = link.dataset.caption || link.querySelector('strong').textContent;
      zoomTo(false);
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    if (Math.abs(scrollY - kept) > 1) jump(kept);
    opener?.focus({ preventScroll: true });
  });
}

// The opening screen (journeyCover in templates/journey.mjs). Its slices open once, by CSS;
// until the last one has settled they take no taps (its own animationend says when, so the
// timing lives only in the stylesheet), while "Explore the journey" works from the start. Every link on it goes the way the chapter list goes: in the moving view to the
// chapter's resting place, otherwise to the chapter itself.
const cover = document.querySelector('[data-journey-cover]');
if (cover) {
  const scene = cover.querySelector('.journey-cover-scene');
  if (scene && !reduceMotion.matches) {
    scene.dataset.playing = '';
    const settled = () => scene.removeAttribute('data-playing');
    const cards = scene.querySelectorAll('.journey-cover-card'), lastCard = cards[cards.length - 1];
    lastCard?.addEventListener('animationend', event => { if (event.target === lastCard) settled(); });
    setTimeout(settled, 2600); // in case no animation runs at all
  }
  cover.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#journey-"]');
    const chapterLink = link && navLinks.find(item => '#journey-' + item.dataset.to === link.getAttribute('href'));
    if (!chapterLink || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const card = link.closest('.journey-cover-card');
    if (card && handOff(navLinks.indexOf(chapterLink), card)) return;
    chapterLink.click();
  });
}

// From a card on the opening screen into its chapter, as one picture (a shared-element, or FLIP,
// hand-off): over the opening screen the card widens to fill it in its organization's colour while
// its mark, the same file, travels to the place the chapter's mark holds at rest (known from the
// scene's own layout, arrange). Once the colour covers the screen the page goes straight to the
// chapter and the scene is put at rest there (the scene's own clock: nothing is played twice); the
// layer then fades, leaving the identical picture with the text on it. Returns false where it does
// not apply (still view, reduced motion, the scene or its marks not ready), and the plain link runs.
let handing = null;
function handOff(k, card) {
  if (!live || !ready || reduceMotion.matches || stops[k] === undefined || handing || !('animate' in card)) return false;
  const name = order[k + 1], logo = card.querySelector('.journey-cover-logo'), mark = reveals[name];
  if (!logo || !mark || !mark.style.width) return false;
  // where the mark stands at rest: its place on the stage, which holds the top of the screen there
  const at = name => parseFloat(mark.style[name]);
  const to = { left: at('left') + (compactScreen.matches ? 0 : stage.getBoundingClientRect().left), top: at('top'), width: at('width'), height: at('height') };
  const box = card.getBoundingClientRect(), from = logo.getBoundingClientRect();
  const layer = handing = document.createElement('div');
  layer.className = 'journey-handoff'; layer.setAttribute('aria-hidden', 'true');
  layer.style.setProperty('--handoff-bg', worlds[name].bg);
  const flying = logo.cloneNode(); flying.removeAttribute('class');
  for (const key in to) flying.style.setProperty(key, to[key] + 'px');
  layer.append(flying);
  const start = `inset(${box.top}px ${innerWidth - box.right}px ${innerHeight - box.bottom}px ${box.left}px round ${getComputedStyle(card).borderTopLeftRadius})`;
  document.body.append(layer);
  const done = () => { layer.remove(); handing = null; };
  const timing = { duration: 560, easing: 'cubic-bezier(.22, .8, .24, 1)', fill: 'both' };
  const grow = layer.animate([{ clipPath: start, opacity: 0.86 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }], timing);
  flying.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` }, { transform: 'none' }], timing);
  grow.finished.then(() => {
    // the chapter, at rest, under the layer; then the layer goes
    jump(stops[k] + 2);
    shown = rest(k + 1); aimed = k + 1; route = null; speed = 0;
    history.replaceState(history.state, '', '#' + chapters[k].id);
    chapters[k].querySelector('h2').focus({ preventScroll: true });
    schedule();
    return new Promise(settle => requestAnimationFrame(() => requestAnimationFrame(settle)));
  }).then(() => layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished).then(done, done);
  return true;
}
