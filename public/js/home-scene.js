// Sofa scene on the home page: he stands in front of the sofa, sits down once the
// page has scrolled a little way through the intro, and stands again when it
// scrolls back up. The move always plays through, so it never stops half-way.
//
// There are only two drawings, standing and seated. Instead of fading one over
// the other, this morphs between them: `points` pairs the same spot of the body
// in both drawings (an eye, a cuff, a knee), a thin-plate spline spreads those
// pairs into a smooth bend for every corner of a grid, and WebGL draws the grid
// part-way between the two poses while blending the two drawings on it. So the
// head, hands and knees travel to their new places rather than ghosting.
// Styles: "Sofa scene" in styles/site/06-sections.css.
(() => {
  const scene = document.querySelector('[data-sit-scene]');
  const track = document.querySelector('[data-sit-track]');
  const art = scene?.querySelector('.intro-scene-art');
  const canvas = scene?.querySelector('canvas');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!canvas || reduceMotion.matches) return;

  // The figure's box, in the art's own units (the standing drawing is 1511 tall).
  const box = {width: 800, height: 1511};
  // Where each drawing sits in that box: [left, top, width, height].
  const standing = [135, 0, 510, 1511];
  const seated = [97, 525, 644, 986];
  const timing = {
    at: 0.12,      // share of the scroll through the intro at which he sits
    seconds: 0.26, // how long sitting down (or standing up) takes: quick, so the half-way shapes pass unseen
  };

  // Matching spots: [x, y] standing, then [x, y] seated.
  const points = [
    // head: top, band, eyes, nose, mouth, chin, scarf sides
    [400, 2, 400, 530], [305, 45, 307, 573], [497, 45, 492, 573], [367, 121, 370, 647], [430, 121, 432, 647],
    [400, 155, 402, 678], [400, 186, 402, 709], [400, 197, 402, 720], [275, 122, 275, 648], [510, 122, 505, 648],
    [280, 180, 282, 705], [510, 180, 505, 705], [495, 265, 485, 795],
    // collar and shoulders
    [400, 235, 402, 765], [400, 288, 402, 802], [345, 250, 340, 765], [465, 250, 465, 770], [150, 352, 158, 905], [585, 325, 590, 845],
    // headscarf tail, pocket, placket
    [255, 668, 285, 1050], [318, 400, 330, 880],
    [447, 388, 452, 922], [537, 388, 530, 922], [447, 497, 455, 1025], [537, 497, 528, 1025], [412, 622, 405, 1040],
    // left arm (as seen): outer and inner edge
    [145, 450, 135, 960], [143, 560, 122, 1040], [150, 680, 160, 1105], [215, 570, 215, 1010], [228, 690, 225, 1050],
    // right arm: outer and inner edge
    [600, 400, 640, 900], [640, 570, 716, 990], [628, 690, 650, 1065], [570, 570, 610, 990],
    // lap and knees
    [400, 700, 400, 1045], [250, 1000, 200, 1110], [510, 1000, 480, 1115], [190, 1000, 122, 1120], [570, 1000, 545, 1130],
    [178, 1130, 120, 1150], [380, 1130, 350, 1170], [575, 1130, 560, 1160],
    // shins, hem and shoes
    [165, 1250, 118, 1270], [580, 1250, 575, 1270], [150, 1450, 100, 1450], [590, 1440, 582, 1440], [370, 1470, 330, 1478],
    [165, 1500, 112, 1500], [270, 1490, 232, 1495], [450, 1492, 392, 1495], [545, 1500, 532, 1500],
  ];

  // Cuff and hand, each side: cuff corners, wrist, fingertips, thumb. A hand turns
  // as it comes to rest on the knee, so these swing round as one piece instead of
  // sliding straight across, which would squash the hand half-way.
  const hands = [
    [[168, 818, 232, 1108], [232, 800, 245, 1068], [200, 805, 240, 1085], [232, 915, 335, 1060], [255, 880, 290, 1056]],
    [[605, 815, 570, 1085], [548, 800, 513, 1005], [577, 805, 540, 1020], [535, 918, 518, 1118], [528, 885, 485, 1060]],
  ];

  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = (from, to, value) => {
    const t = clamp((value - from) / (to - from));
    return t * t * (3 - 2 * t);
  };

  // Thin-plate spline through the pairs: returns a function standing -> seated.
  function spline(pairs) {
    const n = pairs.length;
    const size = n + 3;
    const kernel = (dx, dy) => { const r = dx * dx + dy * dy; return r ? r * Math.log(r) : 0; };
    const rows = Array.from({length: size}, () => new Float64Array(size + 2));
    for (let i = 0; i < n; i++) {
      const [x, y, u, v] = pairs[i];
      for (let j = 0; j < n; j++) rows[i][j] = kernel(x - pairs[j][0], y - pairs[j][1]);
      rows[i][n] = rows[n][i] = 1;
      rows[i][n + 1] = rows[n + 1][i] = x;
      rows[i][n + 2] = rows[n + 2][i] = y;
      rows[i][size] = u;
      rows[i][size + 1] = v;
    }
    for (let c = 0; c < size; c++) { // Gaussian elimination with pivoting
      let pivot = c;
      for (let r = c + 1; r < size; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r;
      [rows[c], rows[pivot]] = [rows[pivot], rows[c]];
      for (let r = 0; r < size; r++) {
        if (r === c) continue;
        const f = rows[r][c] / rows[c][c];
        if (f) for (let k = c; k < size + 2; k++) rows[r][k] -= f * rows[c][k];
      }
    }
    const wx = rows.map((row, i) => row[size] / row[i]);
    const wy = rows.map((row, i) => row[size + 1] / row[i]);
    return (x, y) => {
      let u = wx[n] + wx[n + 1] * x + wx[n + 2] * y;
      let v = wy[n] + wy[n + 1] * x + wy[n + 2] * y;
      for (let i = 0; i < n; i++) {
        const k = kernel(x - pairs[i][0], y - pairs[i][1]);
        u += wx[i] * k;
        v += wy[i] * k;
      }
      return [u, v];
    };
  }

  // Where a turning group is half-way: its middle half-way across, turned by half
  // the angle. Returned as the bend point of a curve that passes through there.
  function bends(group) {
    const middle = index => group.reduce((sum, pair) => sum + pair[index], 0) / group.length;
    const [ax, ay, bx, by] = [0, 1, 2, 3].map(middle);
    let re = 0, im = 0, spread = 0;
    for (const [x, y, u, v] of group) {
      const dx = x - ax, dy = y - ay, du = u - bx, dv = v - by;
      re += dx * du + dy * dv;
      im += dx * dv - dy * du;
      spread += dx * dx + dy * dy;
    }
    const angle = Math.atan2(im, re) / 2, size = Math.sqrt(Math.hypot(re, im) / spread);
    const cos = Math.cos(angle) * size, sin = Math.sin(angle) * size;
    return group.map(([x, y, u, v]) => {
      const dx = x - ax, dy = y - ay;
      const halfX = (ax + bx) / 2 + dx * cos - dy * sin, halfY = (ay + by) / 2 + dx * sin + dy * cos;
      return [x, y, 2 * halfX - (x + u) / 2, 2 * halfY - (y + v) / 2];
    });
  }

  const vertexSource = `
    attribute vec2 standingAt, bendAt, seatedAt;
    uniform float sit;
    uniform vec2 box;
    uniform vec4 standingRect, seatedRect;
    varying vec2 standingUv, seatedUv;
    void main() {
      vec2 at = mix(mix(standingAt, bendAt, sit), mix(bendAt, seatedAt, sit), sit);
      standingUv = (standingAt - standingRect.xy) / standingRect.zw;
      seatedUv = (seatedAt - seatedRect.xy) / seatedRect.zw;
      gl_Position = vec4(at.x / box.x * 2.0 - 1.0, 1.0 - at.y / box.y * 2.0, 0.0, 1.0);
    }`;
  const fragmentSource = `
    precision mediump float;
    uniform sampler2D standingImage, seatedImage;
    uniform float blend;
    varying vec2 standingUv, seatedUv;
    vec4 pick(sampler2D image, vec2 uv) {
      vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      return texture2D(image, uv) * inside.x * inside.y;
    }
    void main() {
      // both images are premultiplied, so this blend keeps edges free of dark fringes
      vec4 from = pick(standingImage, standingUv), to = pick(seatedImage, seatedUv);
      vec4 color = mix(from, to, blend);
      // half-way the outline is both outlines together, so he stays solid; the
      // threshold keeps that edge clean while the leftover of each one goes. At
      // rest the drawing keeps its own soft edge.
      float cover = from.a * min(1.0, 2.0 - 2.0 * blend) + to.a * min(1.0, 2.0 * blend);
      float alpha = mix(min(cover, 1.0), smoothstep(0.3, 0.7, cover), 4.0 * blend * (1.0 - blend));
      gl_FragColor = vec4(color.rgb / max(color.a, 0.001) * alpha, alpha);
    }`;

  function load(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }

  // Set up in steps, giving the page back to the browser between them (shaders, the bend,
  // the grid a slice at a time, each drawing's texture): in one go it held a phone's main
  // thread long enough that the first tap or scroll on the page went unanswered.
  const pause = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(done => setTimeout(done, 0)));
  // Turned off for good (the WebGL context lost, or reduced motion turned on while the page is
  // open): the seated picture shows, at its own size, and scrolling no longer moves anything.
  let stopped = false;
  const stops = [];
  function stop() {
    if (stopped) return;
    stopped = true;
    for (const undo of stops) undo();
    art.classList.remove('is-live');
    art.style.transform = '';
    track?.classList.remove('is-scrub');
  }
  canvas.addEventListener('webglcontextlost', stop);
  reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) stop(); });

  async function start() {
    const gl = canvas.getContext('webgl2', {premultipliedAlpha: true, antialias: true})
      || canvas.getContext('webgl', {premultipliedAlpha: true, antialias: true});
    if (!gl) return;
    const images = await Promise.all([load(canvas.dataset.standing), load(canvas.dataset.seated)]);
    await pause();
    if (stopped) return;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return;
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    await pause();
    if (stopped) return;

    // A grid over the box: each corner knows where it is standing, half-way and seated.
    const all = [...points, ...hands.flat()];
    const toSeated = spline(all);
    const toBend = spline([...points.map(([x, y, u, v]) => [x, y, (x + u) / 2, (y + v) / 2]), ...hands.flatMap(bends)]);
    const columns = 48, rows = 90;
    const corners = [];
    for (let r = 0; r <= rows; r++) {
      if (r % 10 === 0) { await pause(); if (stopped) return; }
      for (let c = 0; c <= columns; c++) {
        const x = c / columns * box.width, y = r / rows * box.height;
        corners.push(x, y, ...toBend(x, y), ...toSeated(x, y));
      }
    }
    const triangles = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const i = r * (columns + 1) + c;
        triangles.push(i, i + 1, i + columns + 1, i + 1, i + columns + 2, i + columns + 1);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
    for (const [name, offset] of [['standingAt', 0], ['bendAt', 8], ['seatedAt', 16]]) {
      const where = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, 2, gl.FLOAT, false, 24, offset);
    }

    const mipmaps = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [unit, image] of images.entries()) {
      await pause();
      if (stopped) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    }
    const uniform = name => gl.getUniformLocation(program, name);
    gl.uniform1i(uniform('standingImage'), 0);
    gl.uniform1i(uniform('seatedImage'), 1);
    gl.uniform2f(uniform('box'), box.width, box.height);
    gl.uniform4f(uniform('standingRect'), ...standing);
    gl.uniform4f(uniform('seatedRect'), ...seated);
    const sitAt = uniform('sit'), blendAt = uniform('blend');
    gl.clearColor(0, 0, 0, 0);
    await pause();
    if (stopped) return;

    // 1 once the page has scrolled far enough through the intro, else 0.
    function wanted() {
      const block = track || scene; // the intro, which the styles keep on screen
      const area = block.getBoundingClientRect();
      if (area.height <= innerHeight) return area.top + area.height / 2 < innerHeight * 0.6 ? 1 : 0;
      return clamp(-area.top / (area.height - innerHeight)) > timing.at ? 1 : 0;
    }

    // How much the scene grows as he sits, since seated he is shorter: --zoom in the styles.
    let zoom = 1;
    const measure = () => { zoom = parseFloat(getComputedStyle(art).getPropertyValue('--zoom')) || 1; };

    function draw(sit) {
      // drawn sharp enough for the zoomed size
      const scale = Math.min(devicePixelRatio || 1, 2) * zoom;
      const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      art.style.transform = `scale(${(1 + (zoom - 1) * sit).toFixed(4)})`;
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(sitAt, sit);
      gl.uniform1f(blendAt, smooth(0.3, 0.7, sit));
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
    }

    // slow away from each pose and slow into the other, with no sudden start or stop
    const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
    let moved = 0, goal = 0, last = 0, running = false;
    function step(now) {
      if (stopped) return;
      const passed = Math.min(0.034, (now - last) / 1000);
      last = now;
      moved = clamp(moved + (goal > moved ? 1 : -1) * passed / timing.seconds);
      draw(ease(moved));
      if (moved === goal) running = false;
      else requestAnimationFrame(step);
    }
    function check() {
      if (stopped) return;
      goal = wanted();
      if (goal === moved || running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(step);
    }

    track?.classList.add('is-scrub');
    art.classList.add('is-live');
    measure();
    moved = goal = wanted();
    draw(moved);
    const resized = () => { if (stopped) return; measure(); check(); if (!running) requestAnimationFrame(() => { if (!stopped) draw(ease(moved)); }); };
    addEventListener('scroll', check, {passive: true});
    addEventListener('resize', resized);
    stops.push(() => { removeEventListener('scroll', check); removeEventListener('resize', resized); });
  }

  start().catch(() => {});
})();
