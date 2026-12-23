// The carved wall (styles/heritage.css, "The wall"): a plain plaster surface out of which the
// heritage relief rises: under the pointer (a broad, eased brush whose carving lingers behind it and
// is held while a mouse rests), around the heading and each project as they arrive (pulse()), now and then as the page scrolls, and, after a long quiet moment,
// faintly by itself. Then it settles back into the plain stone.
//
// A coarse field (FW x FH) holds, for every cell, how high the relief stands (level), how far its
// colour has come up (tint) and which way the stroke moved it (vx, vy). Every input is laid into the
// field along a path: the eased pointer's segment since the last frame, or the head of a "growth"
// that travels from where it starts towards a direction, so neighbouring reveals join into one
// carving instead of standing apart as round patches. Each cell takes a stamp in proportion to how
// much carving the art has there (shape, measured once from the art), so the relief comes up along
// the buildings, palms and bands first and the art's empty plaster last. The words on screen are
// shielded: nothing rises behind them.
//
// Colour: a cell's colour follows its height a little later and leaves it a little earlier, so the
// relief rises near-white, warms to the art's own (quietened) colours while it is held, and turns
// back to plaster before it sinks. Ambient growths stay almost white.
//
// The field is drawn by WebGL (the art itself, sharp, lit as a height field from its softened light
// and shade, its outline led by the art's own forms) or, without WebGL, by a 2D canvas that masks a
// quietened copy of the art. Nothing is drawn, and no frame is requested, while the field is empty.
const FW = 160, FH = 112, N = FW * FH;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = q => q * q * (3 - 2 * q);

// The grain of the stone: smooth value noise over the field, three octaves, fixed for the page.
// It breaks every outline a little, the same way in the same place.
const GRAIN = (() => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const grain = new Float32Array(N);
  for (const [cells, weight] of [[7, .55], [17, .3], [41, .15]]) {
    const lattice = Array.from({ length: (cells + 1) * (cells + 1) }, random);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const gx = x / FW * cells, gy = y / FH * cells, ix = Math.floor(gx), iy = Math.floor(gy);
      const fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (cx, cy) => lattice[cy * (cells + 1) + cx];
      const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
      const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
      grain[y * FW + x] += (top + (bottom - top) * sy) * weight;
    }
  }
  return grain;
})();

// Arrival pulses: two of the carving's buildings for the welcome, the heading and each project, away
// from their words. The first grows
// towards the second and the second back towards the first, so the two meet as one carving
// (wide: the hilltop fort top right, the mountain village bottom right, the mud fort in the middle,
// the houses with wooden windows top left, the arches bottom left).
const PULSES = {
  wide: [[[.83, .2], [.76, .7]], [[.6, .45], [.84, .22]], [[.2, .28], [.15, .76]], [[.14, .74], [.84, .22]]],
  tall: [[[.71, .2], [.4, .78]], [[.66, .7], [.36, .84]], [[.34, .2], [.7, .32]], [[.68, .22], [.36, .76]]],
};

// Timing (ms). The pointer is eased (EASE) so a quick flick carries on gracefully and stops softly,
// without the brush trailing far behind the hand.
// The brush's carving stays at full height for TRAIL ms behind it, then sinks.
const EASE = 150, SINK = 900, COOL = 560, WARM = 420, IDLE = 9000, SWELL = 150, HEADS = 90, TRAIL = 650;

const VERTEX = `attribute vec2 position;varying vec2 uv;
void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position,0.,1.);}`;

// The relief. Its outline is led by the art: where the art has carving (the forms' blue) the relief rises
// at a lower height of the field than where the art is bare plaster, and the art's fine light and
// shade breaks the edge further, so a building comes up along its own walls. It is lit as a height
// field from the art's softened depth at two scales (fine detail and broad masses), with a soft
// occlusion in the broad hollows and a thin shadow under the rising rim. The colour is the art's,
// quietened, and only as strong as the field's tint lets it be.
const FRAGMENT = `precision mediump float;
varying vec2 uv;
uniform sampler2D art,flow,forms;
uniform vec2 imageSize,screenSize,fieldSize;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec2 fit(vec2 size){return vec2(min(1.,screenSize.x/screenSize.y*size.y/size.x),min(1.,screenSize.y/screenSize.x*size.x/size.y));}
vec2 artAt(vec2 p){vec2 r=fit(imageSize);return (p-.5)*r+.5;}
// forms: red the fine depth, green the broad masses, blue the carving, alpha the fine detail (+.5),
// one texture so a point of relief reads the art's forms in one fetch
float rise(vec2 p){
  float field=texture2D(flow,p).b;
  vec4 m=texture2D(forms,artAt(p));
  float t=field*(.7+.6*m.b)+(m.r-.5)*.3*field+(m.a-.5)*.6*field;
  return smoothstep(.13,.45,t);
}
void main(){
  vec4 f=texture2D(flow,uv);
  float height=rise(uv);
  if(height<.002){gl_FragColor=vec4(0.);return;}
  vec2 cell=1./fieldSize;
  vec2 lift=vec2(rise(uv+vec2(cell.x,0.))-rise(uv-vec2(cell.x,0.)),rise(uv+vec2(0.,cell.y))-rise(uv-vec2(0.,cell.y)));
  vec2 v=(f.rg-.5)*2.;
  vec2 coord=artAt(uv);
  coord-=v*fit(imageSize)*.01*height*(1.-height); // the stroke drags the rising edge a little
  vec2 d=vec2(3.)/imageSize;
  vec4 e=texture2D(forms,coord+vec2(d.x,0.)), w=texture2D(forms,coord-vec2(d.x,0.));
  vec4 s=texture2D(forms,coord+vec2(0.,d.y)), o=texture2D(forms,coord-vec2(0.,d.y));
  float dx=e.r-w.r, dy=s.r-o.r;
  float bx=(e.g-w.g)*3.3, by=(s.g-o.g)*3.3; // the broad slope, read over the same short step
  vec3 n=normalize(vec3(-dx*6.5-bx*6.-lift.x*3.2,-dy*6.5-by*6.-lift.y*3.2,1.));
  vec3 light=normalize(vec3(-.5,-.6,.8));
  float lit=clamp(dot(n,light)-light.z,-.42,.28);
  vec3 c=texture2D(art,coord).rgb;
  vec3 plaster=vec3(.82,.822,.815);
  vec3 quiet=mix(vec3(luma(c)),c,mix(.08,.5,f.a));  // colour comes up with the tint
  vec3 relief=mix(plaster,quiet,.62)*1.08+lit*.62; // plaster first, the art's tones beneath
  relief*=.86+.14*smoothstep(.2,.6,(e.g+w.g+s.g+o.g)*.25); // occlusion in the broad hollows
  float rim=smoothstep(0.,.3,height)*(1.-smoothstep(.3,.75,height));
  relief*=1.-rim*.16;                                // the shadow under the rising edge
  gl_FragColor=vec4(clamp(relief,0.,1.),smoothstep(0.,.45,height)); // the edge melts into the wall
}`;

function cover(ctx, image, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  ctx.drawImage(image, (w - image.width * scale) / 2, (h - image.height * scale) / 2, image.width * scale, image.height * scale);
}

// How much carving the art has at each point (0 bare plaster, 1 carved), at a coarse size: where
// its light and shade varies (edges, windows, fronds) and where it has colour. Measured once per
// image, smoothed, and scaled so the busiest tenth of the art reads 1.
function measureShape(image) {
  const w = 256, h = Math.max(1, Math.round(256 * image.height / image.width));
  const work = document.createElement('canvas');
  work.width = w; work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h), raw = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    lum[i] = (r * .299 + g * .587 + b * .114) / 255;
    raw[i] = (Math.max(r, g, b) - Math.min(r, g, b)) / 255 * .8; // colour
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    raw[i] += (Math.abs(lum[i + 1] - lum[i - 1]) + Math.abs(lum[i + w] - lum[i - w])) * 1.6; // edges
  }
  // smooth twice (box 5x5), so a building reads as one mass
  let a = raw, b = new Float32Array(w * h);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sum = 0, n = 0;
      for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
        const yy = y + j, xx = x + k;
        if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue;
        sum += a[yy * w + xx]; n++;
      }
      b[y * w + x] = sum / n;
    }
    [a, b] = [b, a];
  }
  const sorted = Float32Array.from(a).sort();
  const low = sorted[Math.floor(sorted.length * .25)], high = sorted[Math.floor(sorted.length * .9)] || 1;
  const shape = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) shape[i] = clamp((a[i] - low) / Math.max(1e-3, high - low), 0, 1);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const out = canvas.getContext('2d');
  const data = out.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = Math.round(shape[i] * 255);
    data.data[i * 4] = data.data[i * 4 + 1] = data.data[i * 4 + 2] = v;
    data.data[i * 4 + 3] = 255;
  }
  out.putImageData(data, 0, 0);
  return { w, h, values: shape, canvas };
}

function gpuRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (type, code) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
  } catch (error) {
    console.warn('Heritage relief: drawing without WebGL', error);
    return null;
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const name of ['art', 'flow', 'forms', 'imageSize', 'screenSize', 'fieldSize']) u[name] = gl.getUniformLocation(program, name);
  const texture = unit => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return t;
  };
  const art = texture(0), flow = texture(1), forms = texture(2);
  gl.uniform1i(u.art, 0);
  gl.uniform1i(u.flow, 1);
  gl.uniform1i(u.forms, 2);
  gl.uniform2f(u.fieldSize, FW, FH);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, flow);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(N * 4));
  gl.clearColor(0, 0, 0, 0);
  return {
    mode: 'webgl',
    resize(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(u.screenSize, w, h); },
    setArt(image, shape) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, art);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.uniform2f(u.imageSize, image.width, image.height);
      // the art's forms, in one texture: the art in grey softened so only its forms remain (red:
      // fine, green: broad masses), where it is carved (blue, from the shape map), and its fine
      // detail, the grey less its softened self (alpha, around a half)
      // made at most 1000px across (the forms are soft, so little is lost), with the blurs scaled to
      // match: the same softness, in the art's own pixels, for a fraction of the work
      const k = Math.min(1, 1000 / Math.max(image.width, image.height));
      const drawn = (source, filter = 'none') => {
        const c = document.createElement('canvas');
        c.width = Math.round(image.width * k); c.height = Math.round(image.height * k);
        const x = c.getContext('2d', { willReadFrequently: true });
        x.filter = filter;
        x.drawImage(source, 0, 0, c.width, c.height); // the shape map is scaled up, smoothly, here
        return x.getImageData(0, 0, c.width, c.height);
      };
      const fine = drawn(image, `grayscale(1) blur(${3 * k}px)`), broad = drawn(image, `grayscale(1) blur(${14 * k}px)`).data;
      const grey = drawn(image, 'grayscale(1)').data, carved = drawn(shape.canvas).data, out = fine.data;
      for (let i = 0; i < out.length; i += 4) {
        out[i + 3] = Math.min(255, Math.max(1, grey[i] - out[i] + 128));
        out[i + 1] = broad[i];
        out[i + 2] = carved[i];
      }
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, forms);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fine);
    },
    draw(field) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, flow);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, field);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    clear() { gl.clear(gl.COLOR_BUFFER_BIT); },
    destroy() {
      for (const t of [art, flow, forms]) gl.deleteTexture(t);
      gl.deleteBuffer(buffer); gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

// Without WebGL: a quietened copy of the art (its colours at about half strength) where the relief
// stands, its outline from the same field.
function canvasRenderer(stage) {
  const output = document.createElement('canvas');
  output.className = 'heritage-sculpture is-ready';
  stage.append(output);
  const ctx = output.getContext('2d');
  const layer = document.createElement('canvas'), draw = layer.getContext('2d');
  const mask = document.createElement('canvas'), m = mask.getContext('2d');
  mask.width = FW; mask.height = FH;
  const maskImage = m.createImageData(FW, FH);
  let art = null;
  return {
    mode: 'canvas',
    resize(w, h) { output.width = layer.width = w; output.height = layer.height = h; },
    setArt(image) { art = image; },
    draw(field) {
      if (!art) return;
      for (let i = 0; i < N; i++) {
        const j = i * 4, k = clamp((field[j + 2] / 255 - .14) / .4, 0, 1);
        maskImage.data[j] = maskImage.data[j + 1] = maskImage.data[j + 2] = 255;
        maskImage.data[j + 3] = Math.round(k * k * (3 - 2 * k) * 255);
      }
      m.putImageData(maskImage, 0, 0);
      const w = output.width, h = output.height;
      draw.globalCompositeOperation = 'source-over';
      draw.clearRect(0, 0, w, h);
      draw.filter = 'saturate(.6) contrast(1.05) brightness(1.04)';
      cover(draw, art, w, h);
      draw.filter = 'none';
      draw.globalCompositeOperation = 'destination-in';
      draw.drawImage(mask, 0, 0, w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(layer, 0, 0);
    },
    clear() { ctx.clearRect(0, 0, output.width, output.height); },
    destroy() { output.remove(); },
  };
}

export function createSculpture({ stage, canvas, surface, reduceMotion, forceCanvas = false }) {
  const portrait = matchMedia('(max-width: 700px) and (orientation: portrait)');
  const vx = new Float32Array(N), vy = new Float32Array(N), level = new Float32Array(N);
  const heat = new Float32Array(N), tint = new Float32Array(N), shield = new Float32Array(N);
  const carving = new Float32Array(N).fill(.5); // how much carving the art has under each cell
  const spread = new Float32Array(N), spreadHeat = new Float32Array(N); // last frame's field, for the swelling
  const hold = new Float32Array(N); // ms a nerve's line stays at full height before it starts to sink
  let holding = 0; // how long the stamps being laid now hold
  const field = new Uint8Array(N * 4);
  let renderer = (!forceCanvas && gpuRenderer(canvas)) || canvasRenderer(stage);
  let art = null, shape = null, ready = false, visible = true, raf = 0, lastFrame = 0, lastInput = -1e6;
  let pointer = null, eased = null, resting = false, heads = [], shown = false, travelled = 0, lastSprout = -1e6;
  let lastWake = -1e6, lastShield = -1e6, loading = 0, quiet = 0, quality = 1, slow = [];
  stage.dataset.renderer = renderer.mode;
  if (renderer.mode === 'webgl') canvas.classList.add('is-ready');

  const still = () => reduceMotion.matches;
  const request = () => { if (!raf && ready && visible && !still()) raf = requestAnimationFrame(frame); };
  function clear() {
    vx.fill(0); vy.fill(0); level.fill(0); heat.fill(0); tint.fill(0); hold.fill(0);
    heads = []; pointer = null; eased = null; resting = false;
    renderer.clear();
    shown = false;
  }
  function size() {
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const scale = Math.min(devicePixelRatio || 1, 1.45, 1700 / box.width, 1400 / box.height) * (portrait.matches ? .85 : 1) * quality;
    renderer.resize(Math.max(1, Math.round(box.width * scale)), Math.max(1, Math.round(box.height * scale)));
    measureCarving();
    if (shown) renderer.draw(field);
  }
  // the art's carving under each cell of the field (the art covers the stage, as the shader places it)
  function measureCarving() {
    if (!shape || !art) return;
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const rx = Math.min(1, box.width / box.height * art.height / art.width), ry = Math.min(1, box.height / box.width * art.width / art.height);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const ax = ((x + .5) / FW - .5) * rx + .5, ay = ((y + .5) / FH - .5) * ry + .5;
      carving[y * FW + x] = shape.values[clamp(Math.floor(ay * shape.h), 0, shape.h - 1) * shape.w + clamp(Math.floor(ax * shape.w), 0, shape.w - 1)];
    }
  }

  // The words on screen, which the relief keeps clear of: the welcome, the heading, the projects'
  // words and pictures.
  function wordBoxes() {
    return [...surface.querySelectorAll('[data-carve].is-shown, .heritage-welcome > *, .heritage-projects-head, .heritage-project-copy, [data-heritage-art]')]
      .map(e => e.getBoundingClientRect()).filter(r => r.width && r.bottom > 0 && r.top < innerHeight);
  }
  // the shield over the field: 1 on the words and a margin round them, easing to 0 beyond it
  function updateShield(now) {
    if (now - lastShield < 90) return;
    lastShield = now;
    shield.fill(0);
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const margin = Math.min(box.width, box.height) * .035, soft = margin * 2;
    for (const r of wordBoxes()) {
      const x0 = clamp(Math.floor((r.left - margin - soft - box.left) / box.width * FW), 0, FW - 1);
      const x1 = clamp(Math.ceil((r.right + margin + soft - box.left) / box.width * FW), 0, FW - 1);
      const y0 = clamp(Math.floor((r.top - margin - soft - box.top) / box.height * FH), 0, FH - 1);
      const y1 = clamp(Math.ceil((r.bottom + margin + soft - box.top) / box.height * FH), 0, FH - 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = box.left + (x + .5) / FW * box.width, py = box.top + (y + .5) / FH * box.height;
        const dx = Math.max(r.left - margin - px, 0, px - r.right - margin), dy = Math.max(r.top - margin - py, 0, py - r.bottom - margin);
        const s = 1 - clamp(Math.hypot(dx, dy) / soft, 0, 1);
        const i = y * FW + x;
        if (s > shield[i]) shield[i] = s;
      }
    }
  }

  // Raise the field around (x, y): a soft dome, `radius` tall (in screen heights), stronger where the
  // art has carving and nothing behind the words. `warmth` is how much colour it brings.
  // guard: how far the words' shield holds this stamp back (the pointer's own carving reaches them)
  function stamp(x, y, radius, power, warmth, dx = 0, dy = 0, guard = 1) {
    const aspect = stage.clientWidth / Math.max(1, stage.clientHeight);
    const rx = radius / aspect, ry = radius;
    const x0 = clamp(Math.floor((x - rx) * FW), 0, FW - 1), x1 = clamp(Math.ceil((x + rx) * FW), 0, FW - 1);
    const y0 = clamp(Math.floor((y - ry) * FH), 0, FH - 1), y1 = clamp(Math.ceil((y + ry) * FH), 0, FH - 1);
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const i = yy * FW + xx;
      const u = (xx / FW - x) / rx, v = (yy / FH - y) / ry;
      // the outline: the stone's grain and the art's own carving decide how far it reaches here
      const reach = .52 + .26 * GRAIN[i] + .32 * carving[i];
      const d = (u * u + v * v) / (reach * reach);
      if (d >= 1) continue;
      const soft = (1 - d) * (1 - d) * power * (1 - shield[i] * guard);
      if (soft <= 0) continue;
      if (soft > level[i]) level[i] = soft;
      if (holding * soft > hold[i]) hold[i] = holding * soft;
      if (soft * warmth > heat[i]) heat[i] = soft * warmth;
      vx[i] = vx[i] * (1 - soft) + dx * soft;
      vy[i] = vy[i] * (1 - soft) + dy * soft;
    }
  }
  const core = () => (portrait.matches ? .1 : .13); // the brush, in screen heights
  const cellAt = (x, y) => clamp(Math.floor(y * FH), 0, FH - 1) * FW + clamp(Math.floor(x * FW), 0, FW - 1);

  function input(event) {
    if (still() || !ready) return;
    const box = stage.getBoundingClientRect(), now = performance.now();
    // over a project's picture the wall is hidden: nothing to carve there
    if (event.clientY < box.top || event.clientY > box.bottom || event.target?.closest?.('[data-heritage-art]')) { pointer = null; resting = false; return; }
    const p = { x: clamp((event.clientX - box.left) / box.width, 0, 1), y: clamp((event.clientY - box.top) / box.height, 0, 1) };
    if (!eased || now - lastInput > 400) eased = { ...p };
    pointer = p; lastInput = now; quiet = now;
    resting = event.pointerType === 'mouse'; // a mouse left still holds the relief; a finger lifts
    request();
  }

  // A growth is a few nerves: thin heads that set out from (x, y) along a direction, wander, lean
  // towards where the art is carved, and branch as they go, laying a fine line of relief behind
  // them. The swelling (in frame()) then thickens those lines into the carving round them.
  function sprout(x, y, a, { life = 900, speed = .0004, width = .016, power = .9, warmth = .8, guard = 1, depth = 0, delay = 0, keep = 0 } = {}) {
    if (heads.length >= HEADS) return;
    heads.push({ x, y, a, life, total: life, speed, width, power, warmth, guard, depth, keep, start: performance.now() + delay });
  }
  function grow(x, y, dirX, dirY, { length = .22, radius = .3, duration = 3600, delay = 0, power = .97, warmth = .8 } = {}) {
    const roots = radius > .15 ? 4 : 2, base = Math.atan2(dirY, dirX), life = duration * .45;
    for (let k = 0; k < roots; k++) {
      sprout(x, y, base + (k - (roots - 1) / 2) * .5 + (Math.random() - .5) * .3, {
        life: life * (.8 + Math.random() * .3), speed: length * (1 + radius) / life, width: .014 + radius * .025,
        power, warmth, delay: delay + k * 90, keep: duration * .25 });
    }
    request();
  }
  // carving ahead of a head, less the words' shield (which a head turns away from)
  function lean(h, a) {
    const aspect = stage.clientWidth / Math.max(1, stage.clientHeight), look = .035;
    const x = h.x + Math.cos(a) * look / aspect, y = h.y + Math.sin(a) * look;
    if (x < 0 || x > 1 || y < 0 || y > 1) return -1;
    const i = cellAt(x, y);
    return carving[i] - shield[i] * h.guard * 2;
  }
  function nerves(now, dt) {
    const aspect = stage.clientWidth / Math.max(1, stage.clientHeight);
    for (let n = heads.length - 1; n >= 0; n--) {
      const h = heads[n];
      if (now < h.start) continue;
      h.life -= dt;
      if (h.life <= 0) { heads.splice(n, 1); continue; }
      // it leans towards the carving and wanders a little, never turning sharply (whatever the frame rate)
      h.a += clamp((lean(h, h.a + .5) - lean(h, h.a - .5)) * .004 * dt + (Math.random() - .5) * .0025 * dt, -.12, .12);
      const step = h.speed * dt, fromX = h.x, fromY = h.y;
      h.x += Math.cos(h.a) * step / aspect;
      h.y += Math.sin(h.a) * step;
      const i = cellAt(h.x, h.y);
      if (h.x < 0 || h.x > 1 || h.y < 0 || h.y > 1 || shield[i] * h.guard > .8) { heads.splice(n, 1); continue; }
      const left = h.life / h.total, age = (h.total - h.life);
      const width = h.width * (.55 + .45 * left), power = h.power * Math.min(1, age / 120);
      const steps = clamp(Math.ceil(Math.hypot((h.x - fromX) * FW, (h.y - fromY) * FH)), 1, 6);
      holding = h.keep;
      for (let k = 1; k <= steps; k++) {
        stamp(fromX + (h.x - fromX) * k / steps, fromY + (h.y - fromY) * k / steps, width, power, h.warmth, Math.cos(h.a) * .3, Math.sin(h.a) * .3, h.guard);
      }
      // branching: often near the root, rarer further out, at most three deep
      if (h.depth < 3 && Math.random() < dt / (230 + h.depth * 160)) {
        const side = Math.random() < .5 ? -1 : 1;
        sprout(h.x, h.y, h.a + side * (.45 + Math.random() * .5), {
          life: h.life * (.55 + Math.random() * .2), speed: h.speed * .9, width: h.width * .78,
          power: h.power * .95, warmth: h.warmth, guard: h.guard, depth: h.depth + 1, keep: h.keep * .8 });
      }
    }
  }
  // The swelling: every cell rises towards its highest neighbour, a little less each cell away, and
  // further where the art is carved, so the nerves thicken into the carving's own forms; as the
  // field sinks the swelling goes first and the nerves last. It stays off the words.
  function swell(dt) {
    spread.set(level); spreadHeat.set(heat);
    const rate = 1 - Math.exp(-dt / SWELL);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const i = y * FW + x;
      let m = 0, mh = 0;
      if (x > 0) { m = spread[i - 1]; mh = spreadHeat[i - 1]; }
      if (x < FW - 1) { if (spread[i + 1] > m) m = spread[i + 1]; if (spreadHeat[i + 1] > mh) mh = spreadHeat[i + 1]; }
      if (y > 0) { if (spread[i - FW] > m) m = spread[i - FW]; if (spreadHeat[i - FW] > mh) mh = spreadHeat[i - FW]; }
      if (y < FH - 1) { if (spread[i + FW] > m) m = spread[i + FW]; if (spreadHeat[i + FW] > mh) mh = spreadHeat[i + FW]; }
      if (m < .02) continue;
      const keep = (.8 + .17 * carving[i] + .02 * GRAIN[i]) * (1 - shield[i] * .85);
      const target = m * keep, warmTarget = mh * keep;
      if (target > level[i]) level[i] += (target - level[i]) * rate;
      if (warmTarget > heat[i]) heat[i] += (warmTarget - heat[i]) * rate;
    }
  }

  function frame(now) {
    raf = 0;
    if (!ready || !visible || still()) return;
    const dt = clamp(now - (lastFrame || now - 16), 1, 65);
    lastFrame = now;
    updateShield(now);
    const sink = Math.exp(-dt / SINK), cool = Math.exp(-dt / COOL), drag = Math.exp(-dt / 150), warm = 1 - Math.exp(-dt / WARM);
    for (let i = 0; i < N; i++) {
      if (hold[i] > 0) hold[i] -= dt; else { level[i] *= sink; heat[i] *= cool; }
      vx[i] *= drag; vy[i] *= drag;
      // colour follows the heat: up a little later, down a little earlier than the height
      tint[i] += (Math.min(heat[i], level[i]) - tint[i]) * warm;
    }
    // the eased pointer: a broad brush laid along its path, its carving lingering a moment behind it
    // (TRAIL), and nerves sent out from it as it moves (and now and then while a mouse rests, so its
    // carving stays alive) that the swelling thickens into the art's forms
    if (pointer && eased && (resting || now - lastInput < 160)) {
      const k = 1 - Math.exp(-dt / EASE);
      const from = { ...eased };
      eased.x += (pointer.x - eased.x) * k;
      eased.y += (pointer.y - eased.y) * k;
      const box = stage.getBoundingClientRect();
      const dist = Math.hypot((eased.x - from.x) * box.width, (eased.y - from.y) * box.height);
      const velX = clamp((eased.x - from.x) * 40, -1, 1), velY = clamp((eased.y - from.y) * 40, -1, 1);
      const steps = clamp(Math.ceil(dist / 10), 1, 30);
      holding = TRAIL;
      for (let s = 1; s <= steps; s++) stamp(from.x + (eased.x - from.x) * s / steps, from.y + (eased.y - from.y) * s / steps, core(), 1, 1, velX, velY, 0);
      holding = 0;
      travelled += dist;
      const a = dist > .5 ? Math.atan2((eased.y - from.y) * box.height, (eased.x - from.x) * box.width) : Math.random() * Math.PI * 2;
      if (travelled > 45 || (resting && now - lastSprout > 420)) {
        travelled = 0; lastSprout = now;
        sprout(eased.x, eased.y, a + (Math.random() - .5) * 1.6, { life: 700 + Math.random() * 500, speed: .00038, width: .03, power: .9, warmth: 1, depth: 1, keep: 300 });
      }
      // a mouse left resting holds its relief but is not activity: the wall may still breathe
      if (dist > 1) quiet = now;
    }
    nerves(now, dt);
    swell(dt);
    let peak = 0;
    for (let i = 0; i < N; i++) {
      const j = i * 4;
      field[j] = Math.round((clamp(vx[i], -1, 1) * .5 + .5) * 255);
      field[j + 1] = Math.round((clamp(vy[i], -1, 1) * .5 + .5) * 255);
      field[j + 2] = Math.round(clamp(level[i], 0, 1) * 255);
      field[j + 3] = Math.round(clamp(tint[i], 0, 1) * 255);
      if (level[i] > peak) peak = level[i];
    }
    if (peak > .006 || heads.length) {
      renderer.draw(field);
      shown = true;
      adapt(dt);
      raf = requestAnimationFrame(frame);
    } else if (shown) {
      renderer.clear();
      shown = false;
      lastFrame = 0;
    }
  }

  // Adaptive quality: if drawing keeps the frames long (a slow GPU), draw at a smaller size, at most
  // twice. The field and the motion stay the same; only the picture gets softer.
  function adapt(dt) {
    if (quality <= .64) return;
    slow.push(dt);
    if (slow.length < 90) return;
    const sorted = slow.sort((a, b) => a - b), median = sorted[45];
    slow = [];
    if (median > 30) { quality *= .8; size(); }
  }

  // After a long quiet moment the wall breathes: a faint, almost white growth somewhere on the art's
  // carving, clear of the words. One at a time, only while the wall is on screen.
  let ambientTimer = 0;
  function ambient() {
    clearTimeout(ambientTimer);
    ambientTimer = setTimeout(() => {
      if (!ready || !visible || still() || document.hidden) return;
      const now = performance.now();
      if (now - quiet < IDLE || heads.length) return ambient();
      const boxes = wordBoxes();
      for (let tries = 0; tries < 12; tries++) {
        const x = .08 + Math.random() * .84, y = .1 + Math.random() * .8;
        const cell = clamp(Math.floor(y * FH), 0, FH - 1) * FW + clamp(Math.floor(x * FW), 0, FW - 1);
        if (carving[cell] < .45 || !clearOf(boxes, x, y, .24)) continue;
        const a = Math.random() * Math.PI * 2;
        grow(x, y, Math.cos(a), Math.sin(a), { length: .12, radius: .2, duration: 5200, power: .62, warmth: .12 });
        canvas.dataset.breaths = String((Number(canvas.dataset.breaths) || 0) + 1); // read by the tests
        quiet = now;
        break;
      }
      ambient();
    }, 2500 + Math.random() * 2000);
  }

  async function load() {
    const id = ++loading;
    ready = false;
    clear();
    const image = new Image();
    image.decoding = 'async';
    image.src = portrait.matches ? canvas.dataset.mobile : canvas.dataset.wide;
    try { await image.decode(); } catch (error) { console.warn('Heritage relief: the art could not load', error); return; }
    if (id !== loading) return;
    art = image;
    shape = measureShape(art);
    renderer.setArt(art, shape);
    ready = true;
    size();
    quiet = performance.now();
    ambient();
    request();
  }

  function clearOf(boxes, x, y, radius) {
    const box = stage.getBoundingClientRect();
    const px = box.left + x * box.width, py = box.top + y * box.height, reach = radius * box.height * .8;
    return !boxes.some(r => px > r.left - reach && px < r.right + reach && py > r.top - reach && py < r.bottom + reach);
  }
  // As the page scrolls, now and then the carving spreads on: from the relief already standing
  // (so it grows as one carving), or else from somewhere on the art's carving, clear of the words.
  function wake() {
    if (still() || !ready || !visible) return;
    const now = performance.now();
    quiet = now;
    if (now - lastWake < 900) return;
    lastWake = now;
    const boxes = wordBoxes();
    let best = -1, bestLevel = .25;
    for (let i = 0; i < N; i += 7) if (level[i] > bestLevel) { bestLevel = level[i]; best = i; }
    for (let tries = 0; tries < 8; tries++) {
      let x, y;
      if (best >= 0 && tries < 4) {
        x = clamp((best % FW) / FW + (Math.random() - .5) * .25, .06, .94);
        y = clamp(Math.floor(best / FW) / FH + (Math.random() - .5) * .25, .08, .92);
      } else {
        x = .1 + Math.random() * .8; y = .12 + Math.random() * .76;
      }
      const cell = clamp(Math.floor(y * FH), 0, FH - 1) * FW + clamp(Math.floor(x * FW), 0, FW - 1);
      const radius = .2 + Math.random() * .14;
      if (carving[cell] < .3 || !clearOf(boxes, x, y, radius * .7)) continue;
      const a = best >= 0 ? Math.atan2(y - Math.floor(best / FW) / FH, x - (best % FW) / FW) : Math.random() * Math.PI * 2;
      grow(x, y, Math.cos(a), Math.sin(a), { length: .2, radius, duration: 4200, power: .9, warmth: .55 });
      return;
    }
  }

  // the field only follows the pointer while it is over the wall (the whole heritage world)
  const listeners = [
    [surface, 'pointermove', input],
    [surface, 'pointerdown', input],
    [surface, 'pointerleave', () => { pointer = null; resting = false; }],
    [surface, 'touchend', () => { resting = false; }],
    [window, 'scroll', wake],
    // a finger that scrolls stops sending pointer events, so touches are read directly too
    [surface, 'touchmove', event => { if (event.touches.length === 1) input(event.touches[0]); }],
  ];
  for (const [target, type, handler] of listeners) target.addEventListener(type, handler, { passive: true });
  const resize = new ResizeObserver(size);
  resize.observe(stage);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { quiet = performance.now(); ambient(); request(); } else { clear(); clearTimeout(ambientTimer); }
  });
  seen.observe(stage);
  const hidden = () => { if (document.hidden) { clear(); clearTimeout(ambientTimer); } else { quiet = performance.now(); ambient(); } };
  document.addEventListener('visibilitychange', hidden);
  portrait.addEventListener('change', load);
  const calm = () => { if (still()) { clear(); clearTimeout(ambientTimer); } else ambient(); };
  reduceMotion.addEventListener('change', calm);
  canvas.addEventListener('webglcontextlost', event => {
    // carry on without WebGL: the same field, drawn by the 2D canvas
    event.preventDefault();
    canvas.classList.remove('is-ready');
    renderer = canvasRenderer(stage);
    stage.dataset.renderer = renderer.mode;
    if (surface.dataset.sculpture) surface.dataset.sculpture = renderer.mode;
    if (art) renderer.setArt(art, shape);
    size();
    request();
  });
  load();

  return {
    get mode() { return renderer.mode; },
    get ready() { return ready; },
    // the heading or a project arrives: the relief grows from two places towards each other,
    // starting with its words (`duration` is their clock) and lingering a while after them
    pulse(index, direction, duration) {
      if (still() || !ready) return;
      quiet = performance.now();
      const all = PULSES[portrait.matches ? 'tall' : 'wide'];
      const places = all[index % all.length];
      const reach = portrait.matches ? .3 : .42;
      const boxes = wordBoxes();
      canvas.dataset.pulses = String((Number(canvas.dataset.pulses) || 0) + 1); // read by the tests
      // the carving left behind before settles where the new words land
      heads = heads.filter(h => clearOf(boxes, h.x, h.y, .08));
      let grown = 0;
      places.forEach(([x, y], i) => {
        const [ox, oy] = places[1 - i] || [x, y + .1];
        const len = Math.hypot(ox - x, oy - y) || 1;
        // a place that would rise behind the words (on a small screen they can meet) is shrunk
        // until it clears them, or left in the stone
        for (let radius = reach * (i === 0 ? 1 : .8); radius > .08; radius *= .7) {
          if (clearOf(boxes, x, y, radius * .55)) {
            grown++;
            return grow(x, y, (ox - x) / len, (oy - y) / len, { length: Math.min(.3, len * .45), radius, duration: duration * 1.5, delay: i * duration * .18, power: .97, warmth: .75 });
          }
        }
      });
      // neither place is clear of these words: the carving spreads on somewhere that is
      if (!grown) { lastWake = 0; wake(); }
    },
    destroy() {
      cancelAnimationFrame(raf);
      clearTimeout(ambientTimer);
      for (const [target, type, handler] of listeners) target.removeEventListener(type, handler);
      resize.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', hidden);
      portrait.removeEventListener('change', load);
      reduceMotion.removeEventListener('change', calm);
      renderer.destroy();
    },
  };
}
