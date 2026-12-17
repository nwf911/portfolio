// The King Khalid University scene at the top of /certificates (templates/profile.mjs passes the
// props from content/qualifications.mjs). Motion contract: docs/kku-world.md.
//
// Fluid Native Scroll: the scene is part of the page and scrolls with it, nothing pinned, nothing
// waiting. Each element animates from its own place in the viewport (motion.mjs):
//   - reveals (the logo, the lines of text) play forward as an element rises into view and back
//     as it leaves below, a short eased animation, never holding the scroll;
//   - scrubbed layers (the green world's geometric edge, parallax, heritage triangles becoming a
//     network, the years, the exit edge) are drawn from the element's position, so they follow the
//     scroll both ways and sit where they belong however fast the page moves. With a mouse their
//     drawn value eases towards the scroll (settled within .5s); on touch screens it follows the finger.
// The browser scrolls the page: no Lenis here, no snapping, no wheel or touch handling.
// Reduced motion or no script: the complete scene, still.
//
// The site's CSP takes stylesheets only, so nothing here writes a style attribute: layers move
// with the Web Animations API (paused and set from progress, or played) and SVG attributes. No
// React state changes while scrolling.
import { useEffect, useId, useRef, useState } from 'react';
import {
  cells, countAt, enter, exitEdges, follow, linkAt, links, nodeAt, parallax, pass, PARALLAX, RANGES, REVEAL, revealed,
  segment, timelineAt, worldEdges,
} from './motion.mjs';

export type KKUWorldProps = {
  dir: 'ltr' | 'rtl';
  title: string;
  lede: string;
  label: string;
  idea: string;
  university: string;
  level: string;
  major: string;
  startYear: string;
  endYear: string;
  startLabel: string;
  endLabel: string;
  period: string;
  gpaLabel: string;
  gpa: string;
  gpaScale: string;
  gpaText: string;
  honors: string;
  logo?: string;
  logoSize?: [number, number];
};

const STILL = '(prefers-reduced-motion: reduce)';
const PHONE = '(max-width: 899.98px)';
const FINE = '(hover: hover) and (pointer: fine)';
const TIME = 1000; // scrubbed animations run 0 to 1000 ms; progress sets the time

// An official logo, or the university's name in its place if the file does not load (also when
// it failed before the component woke up, so before its error handler was there).
function Mark({ src, size, alt, fallback, className }: { src?: string; size?: [number, number]; alt: string; fallback: string; className: string }) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    setFailed(Boolean(element && element.complete && element.naturalWidth === 0));
  }, [src]);
  if (!src || failed) return <span className={`${className} kku-mark-text`}>{fallback}</span>;
  return <img ref={image} className={className} src={src} alt={alt} width={size?.[0]} height={size?.[1]} decoding="async" draggable={false} onError={() => setFailed(true)} />;
}

// Heritage triangles round the logo, in the logo box's own units (120 by 102, its proportions):
// [x, y, size, turn]. A near layer (larger, moving faster) and a far one (smaller, slower, against).
const NEAR: Array<[number, number, number, number]> = [[9, 12, 8, 0], [118, 22, 7, 180], [124, 78, 10, 0], [8, 92, 6, 180], [62, -10, 5, 0], [40, 112, 7, 180]];
const FAR: Array<[number, number, number, number]> = [[10, -6, 4, 180], [102, -4, 3.5, 0], [132, 50, 4, 180], [96, 110, 3.5, 0], [5, 56, 4, 0], [16, 110, 3, 180], [76, 116, 3, 0], [6, 32, 2.5, 180]];
const triangle = (x: number, y: number, s: number) => `${x - s},${y + s * 0.8} ${x},${y - s} ${x + s},${y + s * 0.8}`;
// the page heading's own few triangles
const HERO: Array<[number, number, number]> = [[30, 26, 18], [70, 60, 11], [42, 82, 7]];

type Layer = [Element | null, Keyframe[], (t: number) => number];
type Scrub = { trigger: Element; kind: 'enter' | 'pass'; range?: [number, number]; draw: (t: number) => void; top: number; height: number; target: number; value: number };
type Reveal = { trigger: Element; animations: Animation[]; on: boolean | null; top: number; first?: (passed: boolean) => void };

export function KKUWorld(props: KKUWorldProps) {
  const { dir, title, lede, label, idea, university, level, major, startYear, endYear, startLabel, endLabel, period, gpaLabel, gpa, gpaScale, gpaText, honors, logo, logoSize } = props;
  const id = useId();
  const pattern = `kku-pattern-${id.replace(/[^a-zA-Z0-9]/g, '')}`;
  const scene = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = scene.current;
    if (!root) return;
    const still = matchMedia(STILL), phone = matchMedia(PHONE), fine = matchMedia(FINE);
    const $ = <T extends Element>(selector: string) => root.querySelector<T>(selector);
    const $$ = <T extends Element>(selector: string) => [...root.querySelectorAll<T>(selector)];
    let scrubs: Scrub[] = [], reveals: Reveal[] = [], made: Animation[] = [];
    let frame = 0, last = 0, mode: 'flow' | 'still' = 'still';
    // what was already revealed when the scene is rebuilt (a phone turned, the screen resized)
    // stays revealed, instead of playing in again
    let shown = new Set<Element>();
    // the GPA counts up once per visit (not again on scrolling back, a resize or a rebuild)
    const figure = $('.kku-gpa-value');
    let counted = false, countStart = 0;
    const showGpa = () => { countStart = 0; if (figure) figure.textContent = gpa; };

    // where an element sits in the document, its own layout (transforms do not count)
    const docTop = (element: Element) => { let y = 0; for (let e = element as HTMLElement | null; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; return y; };
    function measure() {
      for (const s of scrubs) { s.top = docTop(s.trigger); s.height = (s.trigger as HTMLElement).offsetHeight; }
      for (const r of reveals) r.top = docTop(r.trigger);
    }
    function animate(target: Element | null, keyframes: Keyframe[], options: KeyframeAnimationOptions = { duration: TIME, easing: 'linear' }) {
      if (!target) return null;
      const animation = target.animate(keyframes, { fill: 'both', ...options });
      animation.pause();
      made.push(animation);
      return animation;
    }
    // a scrubbed layer: keyframes from 0 to 1, its time set from the progress through `value`
    function scrub(trigger: Element | null, kind: 'enter' | 'pass', range: [number, number] | undefined, layers: Layer[], extra?: (t: number) => void) {
      if (!trigger) return;
      const animations = layers.map(([target, keyframes, value]) => [animate(target, keyframes), value] as const);
      scrubs.push({ trigger, kind, range, top: 0, height: 0, target: -1, value: -1, draw: t => {
        for (const [animation, value] of animations) if (animation) animation.currentTime = TIME * value(t);
        extra?.(t);
      } });
    }
    // a reveal: played forward as it rises into view, back as it leaves below
    function reveal(trigger: Element | null, items: Array<[Element | null, Keyframe[], number?]>, duration = REVEAL.line, first?: Reveal['first']) {
      if (!trigger) return;
      const animations = items.map(([target, keyframes, delay = 0]) => animate(target, keyframes, { duration, delay, easing: REVEAL.ease })).filter(Boolean) as Animation[];
      const entry: Reveal = { trigger, animations, on: null, top: 0, first };
      if (shown.has(trigger)) { for (const a of animations) a.finish(); entry.on = true; }
      reveals.push(entry);
    }
    const rise = (y: number): Keyframe[] => [
      { clipPath: 'inset(100% -6% -40% -6%)', transform: `translateY(${y}px)`, opacity: 0 },
      { clipPath: 'inset(-25% -6% -40% -6%)', transform: 'translateY(0px)', opacity: 1 },
    ];

    function paint(now: number) {
      frame = 0;
      if (mode !== 'flow') return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1;
      last = now;
      const y = scrollY, vh = innerHeight, ease = fine.matches;
      let moving = false;
      for (const s of scrubs) {
        const top = s.top - y;
        s.target = s.kind === 'pass' ? pass(top, s.height, vh) : enter(top, vh, ...(s.range as [number, number]));
        const value = s.value < 0 || !ease ? s.target : follow(s.value, s.target, dt);
        if (value !== s.value) { s.value = value; s.draw(value); }
        if (value !== s.target) moving = true;
      }
      for (const r of reveals) {
        const on = revealed(r.top - y, vh, Boolean(r.on));
        if (on === r.on) continue;
        const passed = r.on === null && on && r.top - y < 0;
        if (passed) for (const a of r.animations) a.finish(); // already passed (a reload mid-page): in place
        else for (const a of r.animations) { a.playbackRate = on ? 1 : -1; a.play(); }
        if (on) r.first?.(passed);
        r.on = on;
      }
      if (countStart && figure) {
        const t = (now - countStart) / REVEAL.count;
        figure.textContent = countAt(t, gpa);
        if (t < 1) moving = true; else countStart = 0;
      }
      if (moving) schedule(); else last = 0;
    }
    function schedule() { if (!frame && mode === 'flow') frame = requestAnimationFrame(paint); }

    function teardown() {
      cancelAnimationFrame(frame); frame = 0; last = 0;
      if (countStart) showGpa();
      shown = new Set(reveals.filter(r => r.on).map(r => r.trigger));
      for (const a of made) a.cancel();
      made = []; scrubs = []; reveals = [];
    }
    function setUp() {
      teardown();
      mode = still.matches || !('animate' in Element.prototype) ? 'still' : 'flow';
      root!.dataset.motion = mode;
      if (mode === 'still') return;
      const k = phone.matches ? 1 : 0;
      const px = (name: keyof typeof PARALLAX) => PARALLAX[name][k];
      const each = (t: number) => t;

      // the page heading: it and its triangles drift at their own speeds as it scrolls away
      scrub($('.kku-hero'), 'pass', undefined, [
        [$('.kku-hero-copy'), [{ transform: `translateY(${px('hero') * 0.2}px)` }, { transform: `translateY(${-px('hero')}px)` }], each],
        ...$$('.kku-hg').map((g, i): Layer => [g, [
          { transform: `translateY(${px('hero') * (i + 1) * 0.6}px) rotate(${-6 * (i + 1)}deg)` },
          { transform: `translateY(${-px('hero') * (i + 1) * 1.4}px) rotate(${6 * (i + 1)}deg)` },
        ], each]),
      ]);
      // the green world enters on a geometric edge, a light green one leading
      const world = $('.kku-world-wrap'), size = phone.matches ? 0.6 : 1;
      const from = worldEdges(0, size), to = worldEdges(1, size);
      scrub(world, 'enter', RANGES.world, [
        [$('.kku-soft'), [{ clipPath: from.soft }, { clipPath: to.soft }], t => segment(t, 0, 0.8)],
        [$('.kku-world'), [{ clipPath: from.green }, { clipPath: to.green }], t => segment(t, 0.15, 1)],
      ]);
      scrub(world, 'pass', undefined, [[$('.kku-pattern'), [{ transform: `translateY(${px('pattern')}px)` }, { transform: `translateY(${-px('pattern')}px)` }], each]]);
      // the logo, dominant: a rising mask and a controlled scale, then a gentle parallax; the
      // heritage triangles round it at their own speeds, the near ones turning a little
      const identity = $('.kku-logo-box');
      reveal(identity, [
        [$('.kku-reveal'), [{ clipPath: 'inset(100% 0% 0% 0%)', transform: 'scale(.92)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0%)', transform: 'scale(1)', opacity: 1 }]],
        [$('.kku-geo-near g'), [{ opacity: 0 }, { opacity: 1 }], 120],
        [$('.kku-geo-far g'), [{ opacity: 0 }, { opacity: 1 }], 220],
      ], REVEAL.logo);
      scrub(identity, 'pass', undefined, [
        [$('.kku-mover'), [{ transform: `translateY(${parallax(0, px('logo'))}px)` }, { transform: `translateY(${parallax(1, px('logo'))}px)` }], each],
        [$('.kku-geo-near'), [{ transform: `translateY(${px('geometryNear')}px) rotate(-5deg)` }, { transform: `translateY(${-px('geometryNear')}px) rotate(5deg)` }], each],
        [$('.kku-geo-far'), [{ transform: `translateY(${px('geometryFar')}px)` }, { transform: `translateY(${-px('geometryFar')}px)` }], each],
      ]);
      // the scene's heading line and the degree, line by line
      reveal($('.kku-world-head'), $$('.kku-world-head > span').map((span, i) => [span, rise(14), i * REVEAL.stagger] as [Element, Keyframe[], number]));
      reveal($('.kku-copy'), $$('.kku-level .kku-line, .kku-major .kku-line, .kku-university .kku-line').map((line, i) => [line, rise(phone.matches ? 18 : 28), i * REVEAL.stagger] as [Element, Keyframe[], number]));
      // the academic achievement: the GPA rises and counts up to its value once, the honors just after
      reveal($('.kku-achievement'), [
        [$('.kku-gpa .kku-line'), rise(REVEAL.achievementRise)],
        [$('.kku-honors .kku-line'), rise(REVEAL.achievementRise), REVEAL.honorsDelay],
      ], REVEAL.achievement, passed => {
        if (counted) return;
        counted = true;
        if (passed || !figure) return showGpa();
        figure.textContent = countAt(0, gpa);
        countStart = performance.now();
      });
      // heritage to intelligence: the triangles settle into the grid and become points, the links
      // draw themselves once both their ends have arrived
      const nodes = $$<SVGGElement>('[data-node]'), paths = $$<SVGPathElement>('[data-link]');
      scrub($('.kku-net-box'), 'enter', RANGES.network, [], t => {
        for (const element of nodes) {
          const n = nodeAt(Number(element.dataset.node), t);
          element.setAttribute('transform', `translate(${n.x.toFixed(2)} ${n.y.toFixed(2)}) rotate(${n.turn.toFixed(2)}) scale(${n.scale.toFixed(3)})`);
          element.firstElementChild?.setAttribute('opacity', n.triangle.toFixed(3));
          element.lastElementChild?.setAttribute('opacity', n.point.toFixed(3));
        }
        for (const element of paths) element.setAttribute('stroke-dashoffset', (1 - linkAt(Number(element.dataset.link), t)).toFixed(4));
      });
      // 2020, the line, 2024
      scrub($('.kku-timeline'), 'enter', RANGES.timeline, [
        [$('.kku-year-start .kku-line'), rise(16), t => timelineAt(t).start],
        [$('.kku-year-end .kku-line'), rise(16), t => timelineAt(t).end],
      ], t => $('[data-years]')?.setAttribute('x2', (100 * timelineAt(t).line).toFixed(2)));
      // the way out: light green, then white, rising on a row of triangles into the credentials
      const out0 = exitEdges(0), out1 = exitEdges(1);
      scrub($('.kku-exit'), 'enter', RANGES.exit, [
        [$('.kku-exit-soft'), [{ clipPath: out0.soft }, { clipPath: out1.soft }], t => segment(t, 0, 0.75)],
        [$('.kku-exit-white'), [{ clipPath: out0.white }, { clipPath: out1.white }], t => segment(t, 0.2, 1)],
      ]);
      measure();
      paint(performance.now());
    }

    // fonts, images and the window move things: measured again, never on every frame
    let settle = 0;
    const remeasure = () => { cancelAnimationFrame(settle); settle = requestAnimationFrame(() => { measure(); for (const s of scrubs) s.value = -1; schedule(); }); };
    let width = innerWidth;
    const onResize = () => { if (innerWidth !== width) { width = innerWidth; setUp(); } else remeasure(); };
    const resized = new ResizeObserver(remeasure);
    resized.observe(document.body);

    setUp();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', onResize, { passive: true });
    for (const query of [still, phone]) query.addEventListener('change', setUp);
    return () => {
      teardown(); cancelAnimationFrame(settle);
      resized.disconnect();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', onResize);
      for (const query of [still, phone]) query.removeEventListener('change', setUp);
      delete root.dataset.motion;
    };
  }, [dir, logo]);

  return (
    <section className="kku-scene" ref={scene} dir={dir} aria-labelledby={`${id}-title`}>
      <div className="kku-hero">
        <div className="wrap inside kku-hero-copy">
          <h1 id={`${id}-title`}>{title}<span className="period">.</span></h1>
          <p className="lede">{lede}</p>
        </div>
        <svg className="kku-hero-geo" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          {HERO.map(([x, y, s], i) => <g key={i} className="kku-hg"><polygon points={triangle(x, y, s)} /></g>)}
        </svg>
      </div>

      <div className="kku-world-wrap">
        <div className="kku-soft" aria-hidden="true" />
        <div className="kku-world">
          <div className="kku-pattern-box" aria-hidden="true">
            <svg className="kku-pattern" focusable="false">
              <defs>
                <pattern id={pattern} width="72" height="62" patternUnits="userSpaceOnUse">
                  <path d="M0 62L36 0L72 62Z M18 62L36 31L54 62" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#${pattern})`} />
            </svg>
          </div>

          <div className="wrap kku-content">
            <p className="kku-world-head"><span>{label}</span><span>{idea}</span></p>
            <div className="kku-identity">
              <div className="kku-logo-box">
                <svg className="kku-geo kku-geo-far" viewBox="0 0 120 102" aria-hidden="true" focusable="false">
                  <g>{FAR.map(([x, y, s], i) => <polygon key={i} points={triangle(x, y, s)} />)}</g>
                </svg>
                <div className="kku-mover">
                  <div className="kku-reveal">
                    <Mark className="kku-logo" src={logo} size={logoSize} alt={university} fallback={university} />
                  </div>
                </div>
                <svg className="kku-geo kku-geo-near" viewBox="0 0 120 102" aria-hidden="true" focusable="false">
                  <g>{NEAR.map(([x, y, s, turn], i) => <polygon key={i} points={triangle(x, y, s)} transform={turn ? `rotate(${turn} ${x} ${y})` : undefined} />)}</g>
                </svg>
              </div>
              <div className="kku-copy">
                <p className="kku-level"><span className="kku-line">{level}</span></p>
                <h2 className="kku-major"><span className="kku-line">{major}</span></h2>
                <p className="kku-university"><span className="kku-line">{university}</span></p>
                <div className="kku-achievement">
                  <p className="kku-gpa"><span className="kku-line"><small>{gpaLabel}</small><span className="kku-gpa-figure" aria-hidden="true"><bdi className="kku-gpa-value">{gpa}</bdi><span className="kku-gpa-scale">{gpaScale}</span></span></span></p>
                  <p className="kku-sr">{gpaText}</p>
                  <p className="kku-honors"><span className="kku-line">{honors}</span></p>
                </div>
              </div>
            </div>

            <div className="kku-foundation">
              <div className="kku-net-box">
                <svg className="kku-net" viewBox="0 0 300 300" aria-hidden="true" focusable="false">
                  <g className="kku-links">
                    {links.map((link, k) => {
                      const a = cells[link.a], b = cells[link.b];
                      return <path key={k} data-link={k} className={link.diagonal ? 'kku-diagonal' : undefined} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={0} />;
                    })}
                  </g>
                  {cells.map(c => (
                    <g key={c.i} data-node={c.i} transform={`translate(${c.x} ${c.y}) rotate(0) scale(0.9)`}>
                      <polygon className="kku-triangle" points="-12,9 0,-12 12,9" opacity="0.15" />
                      <circle className="kku-point" r="3.4" opacity="1" />
                    </g>
                  ))}
                </svg>
              </div>
              <div className="kku-timeline">
                <p className="kku-year kku-year-start"><span className="kku-line"><small>{startLabel}</small><bdi>{startYear}</bdi></span></p>
                <svg className="kku-years-line" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <path className="kku-years-track" d="M0 2H100" />
                  <line data-years="" className="kku-years-done" x1="0" y1="2" x2="100" y2="2" />
                </svg>
                <p className="kku-year kku-year-end"><span className="kku-line"><small>{endLabel}</small><bdi>{endYear}</bdi></span></p>
                <p className="kku-sr">{period}</p>
              </div>
            </div>
          </div>

          <div className="kku-exit" aria-hidden="true">
            <div className="kku-exit-soft" />
            <div className="kku-exit-white" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default KKUWorld;
