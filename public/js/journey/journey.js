// The moving view of the journey on /experience. One WebGL scene, one camera and one
// set of fragments carry four organizations: discs (Ministry of Education) become
// triangles (SDAIA), blocks (Tuwaiq) and connected nodes (AMMN), then the dots of "NA.".
//
// How a chapter comes together (the "perspective shift"): each fragment of a chapter's
// picture is pushed some way along the line from that chapter's viewpoint through its
// place in the picture, and grown by the same amount. From the viewpoint that changes
// nothing, so the picture reads exactly; from anywhere else the fragments hang
// scattered in depth. The camera arriving at the viewpoint is what assembles it.
//
// Scrolling is the browser's own. The page position is read, eased a little, and turned
// into "holding chapter k" or "part-way from k to k+1"; everything on screen follows
// from that, so it runs backwards and from any position the same way.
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
function lab(hex) {
  const [r, g, b] = [1, 3, 5].map(at => toLinear(parseInt(hex.slice(at, at + 2), 16) / 255));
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
let holds = [], shown = null, frame = 0, live = false, ready = false;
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

// Where the picture sits on the screen, as [centre x, centre y, width, height] in the
// -1..1 box of the canvas, clear of the text and the controls.
function region() {
  if (compactScreen.matches) return [0, -0.22, 1.8, 1.42];
  const side = document.documentElement.dir === 'rtl' ? -1 : 1;
  return [side * 0.42, 0.03, 1.04, 1.44];
}

// Work out every fragment's place, size and colour in every state for this screen.
function arrange() {
  size = grid(compactScreen.matches);
  count = size.cols * size.rows;
  random = seeded(7);
  const aspect = canvas.width / canvas.height;
  const reach = DISTANCE * Math.tan(FIELD / 2); // half the height the camera sees at a picture
  const [cx, cy, width, height] = region();
  const fit = Math.min(width / 2 * reach * aspect / 1.04, height / 2 * reach / 0.82);
  const centred = Math.min(reach * aspect / 1.5, reach / 1.25);
  states = order.map((name, n) => {
    const pose = poses[n], world = worlds[name], whole = name === 'intro' || name === 'na';
    const marks = compose(name, size), unitSize = whole ? centred : fit;
    return {
      name, pose, form: forms[world.shape], bg: lab(world.bg), shift: whole ? [0, 0] : [cx, cy],
      fragments: marks.map(mark => {
        const depth = name === 'intro' ? 0.5 + random() * 1.5 : 0.62 + random() * 0.95;
        const onPlane = add(pose.centre, add(scale(pose.right, mark.x * unitSize), scale(pose.up, mark.y * unitSize)));
        // along the line of sight from this chapter's viewpoint, and larger by as much
        return { at: add(pose.eye, scale(sub(onPlane, pose.eye), depth)), size: mark.on ? mark.r * unitSize * depth : 0, colour: lab(mark.color) };
      }),
    };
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

// The page positions at which each state holds, as [from, to]; between two holds the scene is on its way.
function measure() {
  const view = innerHeight, top = element => element.getBoundingClientRect().top + scrollY;
  const start = top(root), end = start + root.offsetHeight;
  const compact = compactScreen.matches;
  const pin = compact ? stage.offsetHeight + view * 0.04 : view * 0.17;
  holds = [[start - view * 0.55, start - view * 0.55]];
  const bar = root.querySelector('.journey-nav').offsetHeight;
  for (const chapter of chapters) {
    // a long text on a short screen holds higher, so its last line stays clear of the bar below;
    // one longer than the screen scrolls until its end shows, and holds there
    const copy = chapter.querySelector('.journey-copy');
    const hold = compact ? pin : Math.min(pin, view - bar - 16 - copy.offsetHeight);
    if (compact) chapter.style.removeProperty('--journey-top'); else chapter.style.setProperty('--journey-top', hold + 'px');
    const from = top(chapter) - hold;
    const to = top(chapter) + chapter.offsetHeight - (compact ? view * 0.82 : hold + copy.offsetHeight);
    holds.push([from, Math.max(from + view * 0.25, to)]);
  }
  holds.push([end - view * 1.3, end - view]);
}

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

  const depths = [];
  for (let i = 0; i < count; i++) {
    const p = a.fragments[i], q = b.fragments[i];
    const e = from === to ? 0 : ease(clamp((travel - q.delay) / 0.42));
    const at = add(mix(p.at, q.at, e), scale(q.swing, Math.sin(Math.PI * e) * 1.5));
    positions[i] = at;
    depths[i] = dot(sub(at, eye), gaze);
  }
  order3.sort((i, j) => depths[j] - depths[i]); // far ones first

  let n = 0;
  for (const i of order3) {
    const p = a.fragments[i], q = b.fragments[i];
    const e = from === to ? 0 : ease(clamp((travel - q.delay) / 0.42));
    const right = unit(mix(a.pose.right, b.pose.right, e)), up = unit(mix(a.pose.up, b.pose.up, e)), normal = cross(right, up);
    const half = p.size + (q.size - p.size) * e;
    // a turn in its own plane, and a flip through edge-on, during which the outline changes
    const spin = Math.sin(Math.PI * e) * q.spin, c = Math.cos(spin), s = Math.sin(spin);
    const u = add(scale(right, c), scale(up, s)), flat = add(scale(right, -s), scale(up, c));
    const flip = Math.PI * e, sign = e > 0.5 ? -1 : 1;
    const v = scale(add(scale(flat, Math.cos(flip)), scale(normal, Math.sin(flip))), sign);
    const form = mix(a.form, b.form, smooth(0.42, 0.58, e));
    const colour = rgb(mix(p.colour, q.colour, e));
    const alpha = appear * smooth(0.5, 1.7, depths[i]);
    data.set([...positions[i], ...scale(u, half), ...scale(v, half), ...colour, alpha, ...form], n);
    n += 16;
  }

  // the lines of the network: there while AMMN holds, drawn in as its nodes settle
  const wired = order[from] === 'ammn' ? (from === to ? 1 : 1 - smooth(0, 0.1, travel)) : order[to] === 'ammn' ? smooth(0.72, 0.96, travel) : 0;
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

  // the page takes the scene's colour, the text whichever of dark or white reads on it
  const hex = '#' + ground.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  const light = 0.2126 * toLinear(ground[0]) + 0.7152 * toLinear(ground[1]) + 0.0722 * toLinear(ground[2]) > 0.3;
  root.style.setProperty('--journey-bg', hex);
  root.style.setProperty('--journey-ink', light ? '#1c1d20' : '#ffffff');
  root.style.setProperty('--journey-p', clamp((y - holds[0][0]) / (holds.at(-1)[1] - holds[0][0])).toFixed(4));
  const current = travel < 0.5 ? from : to;
  navLinks.forEach((link, k) => (k + 1 === current ? link.setAttribute('aria-current', 'step') : link.removeAttribute('aria-current')));
}

function tick(time) {
  frame = 0;
  if (!live || !ready) return;
  // follow the page a beat behind, so a jump of the wheel becomes a glide of the camera
  shown = shown === null ? scrollY : shown + (scrollY - shown) * 0.16;
  if (Math.abs(scrollY - shown) < 0.4) shown = scrollY;
  draw(shown);
  // on a device that cannot keep up, draw fewer pixels
  if (lastTime && time - lastTime > 26) slow++; else slow = Math.max(0, slow - 1);
  lastTime = time;
  if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slow = 0; resize(); }
  if (shown !== scrollY) schedule(); else lastTime = 0;
}
function schedule() { if (!frame && live) frame = requestAnimationFrame(tick); }

function layout() {
  if (!live) return;
  measure();
  if (ready) { ratio = Math.min(devicePixelRatio || 1, 2); resize(); }
  schedule();
}

// Still view: the markup as it is, with each chapter's picture.
function still() {
  live = false;
  root.classList.remove('is-live');
  for (const name of ['--journey-bg', '--journey-ink', '--journey-p']) root.style.removeProperty(name);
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
  const [from, to] = holds[at + 1];
  scrollTo(0, from + (to - from) * 0.12 + 2);
}

// The scene is built only when the journey is near the screen.
function build() {
  if (ready) return;
  try { ready = setUp(); } catch { ready = false; }
  if (!ready) { if (modeButton) modeButton.hidden = true; return still(); }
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

  // a chapter link goes to where that chapter holds
  navLinks.forEach((link, k) => link.addEventListener('click', event => {
    if (!live || !holds[k + 1]) return;
    event.preventDefault();
    const [from, to] = holds[k + 1];
    scrollTo({ top: from + (to - from) * 0.12 + 2, behavior: 'smooth' });
    chapters[k].querySelector('h2').focus?.({ preventScroll: true });
  }));
}
