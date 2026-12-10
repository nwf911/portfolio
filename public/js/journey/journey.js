// The moving view of the journey on /experience. One WebGL scene, one camera and one
// set of fragments carry four organizations: discs (Ministry of Education) become
// triangles (SDAIA), blocks (Tuwaiq) and connected nodes (AMMN), then the dots of "NA.".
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
// track (travel to the chapter, line up on its mark, show the mark); scrolling back plays
// the same track backwards. Nothing is locked or snapped.
// Shapes: motifs.js. Markup: templates/journey.mjs. Styles: styles/journey.css.
import { order, worlds, grid, compose, links, seeded } from './motifs.js';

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
const facing = { intro: [30, 9], moe: [0, 0], sdaia: [-26, 5], tuwaiq: [22, -7], ammn: [-18, 4], na: [0, 0] };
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
const reveals = root ? Object.fromEntries([...root.querySelectorAll('[data-reveal]')].map(element => [element.dataset.reveal, element])) : {};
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
// Draw a logo file (or the site's own "NA." in its font) small and keep its pixels.
function read(name) {
  const element = reveals[name], board = document.createElement('canvas');
  const pen = board.getContext('2d', { willReadFrequently: true });
  try {
    if (name === 'na') {
      const style = getComputedStyle(element), dot = getComputedStyle(element.firstElementChild).color, tall = 150;
      const font = `${style.fontWeight} ${tall}px ${style.fontFamily}`, spacing = `${parseFloat(style.letterSpacing) / parseFloat(style.fontSize) * tall || 0}px`;
      const set = () => { pen.font = font; if ('letterSpacing' in pen) pen.letterSpacing = spacing; };
      set();
      const letters = pen.measureText('NA').width, all = pen.measureText('NA.');
      board.width = Math.ceil(all.width); board.height = tall;
      set(); // sizing the canvas clears its settings
      // where a line of height 1 puts the baseline, so the canvas and the page element agree
      const line = (tall - all.fontBoundingBoxAscent - all.fontBoundingBoxDescent) / 2 + all.fontBoundingBoxAscent;
      pen.fillStyle = style.color; pen.fillText('NA', 0, line);
      pen.fillStyle = dot; pen.fillText('.', letters, line);
      marks[name] = { emblem: [0, 0, 1, 1], align: 'mosaic', shape: 'block', tall };
    } else {
      if (!element.naturalWidth) return;
      board.width = 440; board.height = Math.round(440 * element.height / element.width);
      pen.drawImage(element, 0, 0, board.width, board.height);
      marks[name] = { emblem: element.dataset.emblem.split(',').map(Number), align: element.dataset.align, shape: element.dataset.shape };
    }
    Object.assign(marks[name], { width: board.width, height: board.height, pixels: pen.getImageData(0, 0, board.width, board.height).data, cells: {} });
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
// Phones: the middle of the band the canvas is in. The marks differ in shape and in how
// much of their box they fill, so each has its own size (`fit` in brandProfiles).
const fits = root ? Object.fromEntries([...root.querySelectorAll('[data-reveal]')].map(element => [element.dataset.reveal, JSON.parse(element.dataset.fit || '{}')])) : {};
function placeOf(name, n, across, down) {
  const whole = name === 'intro' || name === 'na';
  const mark = marks[name], fit = fits[name] || {}, ratio = mark ? mark.width / mark.height : 2;
  if (compactScreen.matches) {
    const w = whole ? Math.min(across * 0.6, down * 0.62 * ratio) : Math.min(across * (fit.phone || 0.6), down * 0.72 * ratio, fit.most || Infinity);
    return { x: across / 2, y: down / 2, w: across * 0.92, h: down * 0.86, mark: w };
  }
  if (whole) return { x: across / 2, y: down / 2, w: Math.min(across * 0.6, down * 1.2), h: down * 0.6, mark: Math.min(across * 0.4, down * 0.36 * ratio) };
  const box = root.querySelector('.journey-visual').getBoundingClientRect(), at = stage.getBoundingClientRect();
  const left = box.left - at.left, width = box.width;
  const w = Math.min(width * (fit.wide || 0.6), down * (fit.tall || 0.36) * ratio, fit.most || Infinity), h = w / ratio;
  // the middle of the text from its heading down to its last line on screen
  const copy = chapters[n - 1].querySelector('.journey-copy'), heading = copy.querySelector('h2');
  const top = holdTops[n - 1] ?? down * 0.17, bottom = Math.min(top + copy.offsetHeight, down - bar - 16);
  const y = clamp((top + heading.offsetTop + bottom) / 2, down * 0.1 + h / 2, down - bar - 24 - h / 2);
  return { x: left + width / 2, y, w: width * 0.92, h: Math.min(down * 0.62, Math.max(h * 1.5, down * 0.42)), mark: w };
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
      if (name === 'na') element.style.fontSize = (h * 150 / mark.height).toFixed(2) + 'px';
      else { element.style.width = w.toFixed(1) + 'px'; element.style.height = h.toFixed(1) + 'px'; }
      // on phones the other chapters' bands show the same file in the same box
      const band = slots[n];
      if (band && name !== 'na') {
        for (const [key, value] of [['--mark-x', left], ['--mark-y', top], ['--mark-w', w.toFixed(1) + 'px'], ['--mark-h', h.toFixed(1) + 'px'], ['--slot-bg', world.bg]]) band.style.setProperty(key, value);
      }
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
const PACE = 0.74; // track units a second: about 2.2 s from one chapter at rest to the next

// Where the chapters are on the page: `starts` are where each chapter (and the closing
// stretch) begins, `stops` the page positions that put each chapter's text in its place.
let starts = [], stops = [], line = 0, range = [0, 1], holdTops = [], bar = 0;
function measure() {
  const view = innerHeight, top = element => element.getBoundingClientRect().top + scrollY;
  const compact = compactScreen.matches;
  bar = root.querySelector('.journey-nav').offsetHeight;
  starts = []; stops = []; holdTops = [];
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
    for (const chapter of chapters) {
      // the text rests a little above the middle of the free height (optical centre), never
      // higher than 12% of the screen, and a long text on a short screen holds higher still so
      // its last line stays clear of the bar below
      const copy = chapter.querySelector('.journey-copy'), free = view - bar - copy.offsetHeight;
      const hold = Math.min(Math.max(view * 0.12, free * 0.42), free - 16);
      chapter.style.setProperty('--journey-top', hold + 'px');
      holdTops.push(hold); starts.push(top(chapter)); stops.push(top(chapter) - hold);
    }
    const end = top(root.querySelector('.journey-end'));
    starts.push(end); stops.push(end - view * 0.2);
  }
  range = [top(root) - view * 0.5, top(root) + root.offsetHeight - view];
}

// The state the page position y asks for: 0 before the first chapter, then one per chapter, then "NA.".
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

function camera(from, to, travel) {
  const a = states[from].pose, b = states[to].pose;
  if (from === to) return [a.eye, a.centre];
  const side = to % 2 ? 1 : -1, t = ease(travel);
  // leave by pushing on through the picture just held; arrive from one side of the next
  const leave = add(a.eye, add(scale(a.forward, DISTANCE * (from ? 0.8 : 0.2)), add(scale(a.right, side * 1.3), scale(a.up, 0.35))));
  const arrive = add(sub(b.centre, scale(turn(b.forward, side * 34), DISTANCE * 1.2)), scale(b.up, 0.55));
  const s = 1 - t;
  const eye = add(add(scale(a.eye, s * s * s), scale(leave, 3 * s * s * t)), add(scale(arrive, 3 * s * t * t), scale(b.eye, t * t * t)));
  return [eye, mix(a.centre, b.centre, smooth(0.06, 0.72, travel))];
}

function draw(y) {
  const [from, to, travel] = locate(y);
  const a = states[from], b = states[to];
  const [eye, target] = camera(from, to, travel);
  const view = multiply(perspective(canvas.width / canvas.height), lookAt(eye, target));
  const gaze = unit(sub(target, eye));
  const slide = smooth(0.15, 0.85, travel);
  const shift = [a.shift[0] + (b.shift[0] - a.shift[0]) * slide, a.shift[1] + (b.shift[1] - a.shift[1]) * slide];
  const ground = rgb(mix(a.bg, b.bg, smooth(0.3, 0.7, travel)));
  const appear = from === 0 ? (to === 0 ? 0 : smooth(0, 0.3, travel)) : 1;
  // While a chapter holds: its picture lines up on the mark (settle), the mark itself comes
  // in over the fragments (mark) and they clear (veil). Leaving, the fragments take over again.
  const held = from === to, span = holds[from][1] - holds[from][0];
  const lead = holds[from][2], d = held && from > 0 ? clamp(y - holds[from][0], 0, span) / lead : 0;
  const settle = a.logo && held ? smooth(0, 0.7, d) : 0;
  const mark = !a.logo ? 0 : held ? smooth(0.6, 0.97, d) : 1 - smooth(0.02, 0.1, travel);
  const veil = !a.logo ? 1 : held ? 1 - smooth(0.7, 1, d) : smooth(0.01, 0.09, travel);
  // beside the scene, a chapter's text waits for its mark; under it (phones) it simply arrives later
  chapters.forEach((chapter, k) => {
    const value = compactScreen.matches ? '' : k + 1 !== from ? '0' : held ? smooth(0.85, 1.15, d).toFixed(3) : (1 - smooth(0, 0.12, travel)).toFixed(3);
    if (wording[k] !== value) { wording[k] = value; if (value) chapter.style.setProperty('--journey-text', value); else chapter.style.removeProperty('--journey-text'); }
  });
  // one fragment now: where it starts from (its place on the mark once there is one) and how far along it is
  const leaving = held || !a.logo ? a.fragments : a.logo;
  const step = i => (held ? (a.logo ? ease(clamp(settle * 1.35 - a.fragments[i].delay)) : 0) : ease(clamp((travel - b.fragments[i].delay) / 0.42)));
  const goal = i => (held ? (a.logo ? a.logo[i] : a.fragments[i]) : b.fragments[i]);
  const formFrom = held || !a.logo ? a.form : a.logoForm, formTo = held ? a.logoForm || a.form : b.form;

  const depths = [];
  for (let i = 0; i < count; i++) {
    const p = leaving[i], q = goal(i), e = step(i);
    const at = held ? mix(p.at, q.at, e) : add(mix(p.at, q.at, e), scale(q.swing, Math.sin(Math.PI * e) * 1.5));
    positions[i] = at;
    depths[i] = dot(sub(at, eye), gaze);
  }
  order3.sort((i, j) => depths[j] - depths[i]); // far ones first

  let n = 0;
  for (const i of order3) {
    const p = leaving[i], q = goal(i), e = step(i), turnBy = held ? 0 : e; // lining up on the mark is a slide, not a flip
    const right = unit(mix(a.pose.right, b.pose.right, turnBy)), up = unit(mix(a.pose.up, b.pose.up, turnBy)), normal = cross(right, up);
    const half = p.size + (q.size - p.size) * e;
    // a turn in its own plane, and a flip through edge-on, during which the outline changes
    const spin = held ? 0 : Math.sin(Math.PI * e) * q.spin, c = Math.cos(spin), s = Math.sin(spin);
    const u = add(scale(right, c), scale(up, s)), flat = add(scale(right, -s), scale(up, c));
    const flip = Math.PI * turnBy, sign = turnBy > 0.5 ? -1 : 1;
    const v = scale(add(scale(flat, Math.cos(flip)), scale(normal, Math.sin(flip))), sign);
    const form = mix(formFrom, formTo, smooth(0.42, 0.58, e));
    const colour = rgb(mix(p.colour, q.colour, e));
    const alpha = appear * veil * smooth(0.5, 1.7, depths[i]);
    data.set([...positions[i], ...scale(u, half), ...scale(v, half), ...colour, alpha, ...form], n);
    n += 16;
  }

  // the lines of the network: there while AMMN holds, drawn in as its nodes settle
  const wired = order[from] === 'ammn' ? (held ? 1 - smooth(0, 0.35, settle) : a.logo ? 0 : 1 - smooth(0, 0.1, travel)) : order[to] === 'ammn' ? smooth(0.72, 0.96, travel) : 0;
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

  for (const name in reveals) {
    const value = name === a.name ? mark.toFixed(3) : '0';
    if (opacity[name] !== value) reveals[name].style.opacity = opacity[name] = value;
  }

  // the page takes the scene's colour, the text whichever of dark or white reads on it
  const hex = '#' + ground.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  const light = 0.2126 * toLinear(ground[0]) + 0.7152 * toLinear(ground[1]) + 0.0722 * toLinear(ground[2]) > 0.3;
  root.style.setProperty('--journey-bg', hex);
  root.style.setProperty('--journey-ink', light ? '#1c1d20' : '#ffffff');
  root.style.setProperty('--journey-p', clamp((scrollY - range[0]) / (range[1] - range[0])).toFixed(4));
  const current = chosen(scrollY); // the chapter the page is on, whether or not the scene has caught up
  if (current !== shownChapter) {
    shownChapter = current;
    // the other language opens on the same chapter
    const key = order[current], hash = current > 0 && current < order.length - 1 ? '#journey-' + key : '';
    for (const link of languageLinks) link.href = link.href.split('#')[0] + hash;
  }
  navLinks.forEach((link, k) => (k + 1 === current ? link.setAttribute('aria-current', 'step') : link.removeAttribute('aria-current')));
}

function tick(time) {
  frame = 0;
  if (!live || !ready) return;
  // play along the track towards the chapter the page has reached: up to speed gently, slowing
  // into rest, and faster when several chapters were passed at once
  const goal = rest(chosen(scrollY));
  if (dock() && resized()) resize();
  if (shown === null) { shown = chosen(scrollY) ? goal : 0; speed = 0; }
  const dt = Math.min(0.05, lastTime ? (time - lastTime) / 1000 : 0.016), gap = goal - shown, far = Math.abs(gap);
  const wanted = Math.sign(gap) * Math.min(PACE * Math.max(1, far / 1.7), Math.sqrt(2 * 2.2 * far) + 0.02);
  speed += (wanted - speed) * Math.min(1, dt * 7);
  shown = far < 0.002 || (gap > 0) !== (goal - (shown + speed * dt) > 0) ? goal : shown + speed * dt;
  if (shown === goal) speed = 0;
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
function dock() {
  const target = live && compactScreen.matches ? slots[Math.min(chosen(scrollY), slots.length - 1)] : root;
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

// Still view: the markup as it is, with each chapter's picture.
function still() {
  live = false;
  dock();
  root.classList.remove('is-live');
  for (const name of ['--journey-bg', '--journey-ink', '--journey-p']) root.style.removeProperty(name);
  chapters.forEach((chapter, k) => { chapter.style.removeProperty('--journey-text'); wording[k] = ''; });
  if (modeButton) modeButton.textContent = modeButton.dataset.moving;
}

function move() {
  live = true;
  root.classList.add('is-live');
  if (modeButton) modeButton.textContent = modeButton.dataset.still;
  shown = null;
  layout();
}

// Changing view changes the length of the page: stay with the chapter that was being read.
function swap(change, elsewhere = () => root.scrollIntoView()) {
  const at = navLinks.findIndex(link => link.hasAttribute('aria-current'));
  change();
  if (at < 0) return elsewhere();
  if (!live) return chapters[at].scrollIntoView();
  scrollTo(0, stops[at] + 2);
}

// The scene is built only when the journey is near the screen.
function build() {
  if (ready) return;
  try { ready = setUp(); } catch { ready = false; }
  if (!ready) { if (modeButton) modeButton.hidden = true; return still(); }
  for (const [name, element] of Object.entries(reveals)) {
    if (name === 'na') document.fonts?.ready.then(() => { read(name); layout(); });
    else if (element.complete) read(name);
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
  if (live && linked >= 0) addEventListener('load', () => scrollTo(0, stops[linked] + 2), { once: true });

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
    if (live && chosen(scrollY) !== k + 1 && stops[k] !== undefined) scrollTo(0, stops[k] + 2);
  }));
  // the bar's height decides how much of a long text fits above it
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(root.querySelector('.journey-nav'));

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
// link opens the image itself. Escape, the close button or a click outside closes it, and
// the page stays where it was, with focus back on the link.
const viewer = root?.querySelector('.journey-viewer');
if (viewer && typeof viewer.showModal === 'function') {
  const picture = viewer.querySelector('img'), caption = viewer.querySelector('figcaption');
  let opener = null, kept = 0;
  for (const link of root.querySelectorAll('[data-artifact]')) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link; kept = scrollY;
      picture.src = link.getAttribute('href');
      picture.alt = link.querySelector('strong').textContent;
      caption.textContent = [...link.querySelectorAll('.journey-artifact-caption > :not(.journey-artifact-open)')].map(part => part.textContent).join(' · ');
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    if (Math.abs(scrollY - kept) > 1) scrollTo(0, kept);
    opener?.focus({ preventScroll: true });
  });
}
