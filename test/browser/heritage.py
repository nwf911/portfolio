"""Browser tests for the home page's Saudi Living Heritage (templates/heritage.mjs, styles/heritage.css,
public/js/heritage/).

  plain        the wall arrives plain: no relief on it while nothing touches it
  carve        a mouse resting on the wall holds the relief beneath it, in quiet colours; a quick
               stroke leaves its carving behind it for a moment; once the mouse leaves, the wall
               settles back to plain stone
  words        the page scrolls freely (nothing holds the wheel); the section is a welcome and the
               projects (a greeting, a paragraph and three paths, then a heading and the projects, no
               other titles); every heading and sentence comes out of a blur word by word and line by
               line as it comes into view, and sinks back as it leaves; the relief swells round the
               welcome, the heading and each project as they arrive
  reverse      scrolling back brings the earlier project's words out again
  touch        a finger scrolls the page as usual (Chromium, real touch events)
  layout       the welcome, the heading and every project sentence on screen when scrolled to, clear of the
               navigation, no sideways scroll, Arabic words whole and in order: EN and AR, desktop,
               tablet, phone portrait and landscape
  projects     the real projects, a picture and one sentence each, their links, the word that follows
               the mouse over a picture
  reduced      with reduced motion nothing is split or animated: every word readable, the wall still
  fallback     without WebGL the 2D canvas draws the relief
  no script    the welcome and its three paths, the heading, every project and its link are in the page
  history      "View all projects" opens its page; coming back works
  breathing    after a long quiet moment (and not before) a faint, near-white growth rises on the art
  shield       a mouse resting on the welcome's greeting carves the wall behind its words (the owner's
               choice: the pointer's own carving is not held back by the words' shield)
  lost context when WebGL's context is lost, the 2D canvas takes over and still draws the relief
  welcome      a key press skips the greeting: the page is usable at once
  shifts       no layout shift while the words come and go
  errors       no script errors or warnings from the page

Run from the repository root after `node build.mjs`:

    python test/browser/heritage.py [--shots DIR] [--engines chromium,firefox,webkit]
"""
import argparse, asyncio, io, json, statistics, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WEBGL = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

STATE = r"""() => {
  const root = document.querySelector('[data-heritage]');
  const pieces = [...root.querySelectorAll('[data-carve]')];
  const arrivals = [...root.querySelectorAll('[data-arrive]')];
  const island = document.querySelector('[data-nav-island]').getBoundingClientRect();
  const letters = c => [...c.querySelectorAll('.heritage-word')].map(l => +getComputedStyle(l).opacity);
  return {
    live: root.classList.contains('is-live'), arrived: root.dataset.arrived === undefined ? -1 : +root.dataset.arrived,
    mode: root.dataset.sculpture || null, y: scrollY, vh: innerHeight, vw: document.documentElement.clientWidth,
    shown: arrivals.map(a => [...a.querySelectorAll('[data-carve]')].every(c => c.classList.contains('is-shown'))),
    ink: arrivals.map(c => { const o = letters(c); return o.length ? o.reduce((a, b) => a + b, 0) / o.length : -1; }),
    readable: pieces.filter(c => getComputedStyle(c).visibility === 'visible' && [...c.querySelectorAll('.heritage-word')].every(w => getComputedStyle(w).opacity === '1')).length,
    pieces: pieces.length,
    pulses: +(root.querySelector('canvas')?.dataset.pulses || 0),
    island: island.bottom,
    overflow: document.documentElement.scrollWidth - innerWidth,
    still: !!root.querySelector('.heritage-still'),
    split: !!root.querySelector('.heritage-word'),
  };
}"""

# where the words of arrival `index` sit on screen (0 the welcome, 1 the heading, then each project)
WORDS = r"""index => {
  const parts = [...document.querySelectorAll('[data-heritage] [data-arrive]')[index].querySelectorAll('[data-carve]')].map(e => e.getBoundingClientRect());
  return { t: Math.min(...parts.map(b => b.top)), b: Math.max(...parts.map(b => b.bottom)),
           l: Math.min(...parts.map(b => b.left)), r: Math.max(...parts.map(b => b.right)) };
}"""

# what arrives, in order: the welcome, the heading, then each project
ARRIVE = ['.heritage-welcome', '.heritage-projects-head', '.heritage-project:nth-of-type(1)', '.heritage-project:nth-of-type(2)']
NAMES = ['the welcome', 'the heading', 'project 1', 'project 2']

SHIFTS = r"""() => { window.__shift = 0; if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: 'layout-shift' }); }"""


class Run:
    def __init__(self, base, shots):
        self.base, self.shots, self.passed, self.failed, self.errors = base, shots, 0, [], []

    def check(self, name, ok, detail=''):
        if ok: self.passed += 1
        else:
            self.failed.append(f'{name}: {detail}')
            print(f'FAIL {name}: {detail}', flush=True)

    async def open(self, browser, path='/', width=1440, height=900, touch=False, motion='no-preference', script=True):
        context = await browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch,
                                            is_mobile=touch and browser.browser_type.name != 'firefox',
                                            reduced_motion=motion, java_script_enabled=script)
        page = await context.new_page()
        tag = f'{path} {width}x{height}'
        page.on('pageerror', lambda error: self.errors.append(f'{tag}: {error}'))
        # GPU stall notes come from the test browser reading the canvas back for screenshots
        # the intro's sofa scene (home-scene.js) loses its WebGL context under the test browser's
        # software GL; it did so on main before this section existed, and it falls back to its still
        page.on('console', lambda m: m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'Refused to apply a stylesheet' not in m.text
                and 'CONTEXT_LOST_WEBGL: loseContext' not in m.text
                and self.errors.append(f'{tag} {m.type}: {m.text[:200]}'))
        await page.goto(self.base + path)
        if script:
            await page.wait_for_function("() => !document.documentElement.hasAttribute('data-welcome')", timeout=15000)
        return context, page

    async def shot(self, page, name):
        if not self.shots: return
        Path(self.shots).mkdir(parents=True, exist_ok=True)
        await page.screenshot(path=f'{self.shots}/{name}.png', caret='initial')


async def jump(page, selector, block='start'):
    await page.evaluate(f"() => document.querySelector({json.dumps(selector)}).scrollIntoView({{ behavior: 'instant', block: '{block}' }})")


async def calm(page):
    """Waits until the page has stopped scrolling (smooth scrolling eases on for a moment after the wheel)."""
    await page.evaluate("""() => new Promise(done => { let last = scrollY, still = 0;
      const tick = setInterval(() => { still = scrollY === last ? still + 1 : 0; last = scrollY; if (still >= 4) { clearInterval(tick); done(); } }, 80); })""")


async def arrive(page, relief=True):
    """Brings the heritage section to the top of the screen; with relief, waits for the wall's renderer."""
    await jump(page, '#heritage')
    await page.wait_for_timeout(400)
    if relief:
        await page.wait_for_function("() => document.querySelector('[data-heritage]').dataset.sculpture", timeout=15000)
    await page.wait_for_timeout(600)


async def settled(page, index, timeout=9000):
    """Waits until arrival `index` (0 the welcome, 1 the heading, then each project) has arrived and
    its words are all out."""
    try:
        await page.wait_for_function("""i => { if (document.querySelector('[data-heritage]').dataset.arrived !== String(i)) return false;
          const pieces = [...document.querySelectorAll('[data-heritage] [data-arrive]')[i].querySelectorAll('[data-carve]')];
          return pieces.every(c => c.classList.contains('is-shown')) && pieces.every(c => [...c.querySelectorAll('.heritage-word')].every(l => getComputedStyle(l).opacity === '1')); }""", arg=index, timeout=timeout)
    except Exception:
        pass


async def relief(page, box):
    """How much relief stands inside box (x, y, w, h): the spread of the screen's lightness there (the
    plain wall is nearly even; raised, lit plaster has highlights and shadows)."""
    image = Image.open(io.BytesIO(await page.screenshot(clip=dict(zip(('x', 'y', 'width', 'height'), box)), caret='initial')))
    return statistics.pstdev(image.convert('L').resize((box[2] // 4, box[3] // 4)).tobytes())


async def colour(page, box):
    """Saturation (0-255) of the most coloured twentieth of the screen inside box: the relief's colours
    are quiet (the art's, at about half strength)."""
    image = Image.open(io.BytesIO(await page.screenshot(clip=dict(zip(('x', 'y', 'width', 'height'), box)), caret='initial'))).convert('HSV')
    values = sorted(image.tobytes()[1::3])
    return values[int(len(values) * .95)]


async def plain_and_carve(browser, run, engine):
    context, page = await run.open(browser)
    await page.mouse.move(5, 5)
    await arrive(page)
    await page.wait_for_timeout(5500)  # any relief from an arrival settles
    s = await page.evaluate(STATE)
    run.check(f'{engine} plain: live, relief drawn by WebGL', s['live'] and s['mode'] == 'webgl', f"{s['live']} {s['mode']}")
    area = (900, 300, 460, 420)
    before = await relief(page, area)
    run.check(f'{engine} plain: the wall is plain while nothing touches it', before < 6, f'spread {before:.1f}')
    await run.shot(page, f'{engine}-plain')
    await page.mouse.move(950, 360)
    await page.mouse.move(1130, 510, steps=20)
    await page.wait_for_timeout(1600)
    held = await relief(page, area)
    run.check(f'{engine} carve: a mouse resting on the wall holds the relief beneath it', held > before + 4, f'{before:.1f} -> {held:.1f}')
    tint = await colour(page, area)
    run.check(f'{engine} carve: the relief keeps its colours quiet', tint < 90, f'saturation {tint}')
    await run.shot(page, f'{engine}-carve')
    # a quick stroke through the empty wall leaves its carving standing behind it for a moment
    await page.mouse.move(60, 880)
    await page.wait_for_timeout(2600)
    await page.mouse.move(905, 700)
    await page.mouse.move(1355, 305, steps=6)
    await page.mouse.move(1435, 240, steps=2)
    await page.wait_for_timeout(250)
    trail = await relief(page, area)
    run.check(f'{engine} carve: a quick stroke leaves its carving behind it for a moment', trail > before + 4, f'{before:.1f} -> {trail:.1f}')
    await run.shot(page, f'{engine}-trail')
    await page.mouse.move(60, 880)
    await page.wait_for_timeout(2600)
    after = await relief(page, area)
    run.check(f'{engine} carve: once the mouse leaves, the wall settles back to plain stone', after < before + 2, f'{before:.1f} -> {after:.1f}')
    await context.close()


async def words(browser, run, engine):
    context, page = await run.open(browser)
    await page.mouse.move(5, 5)
    await arrive(page, relief=engine == 'chromium')
    await page.evaluate(SHIFTS)
    s = await page.evaluate(STATE)
    titles = await page.evaluate("() => [...document.querySelectorAll('[data-heritage] :is(h2, h3)')].map(h => h.textContent.trim())")
    paths = await page.evaluate("() => [...document.querySelectorAll('.heritage-welcome .heritage-paths a')].map(a => a.getAttribute('href').split('?')[0])")
    run.check(f'{engine} words: the welcome has its three paths', [p.rstrip('/').split('/')[-1] for p in paths] == ['experience', 'certificates', 'about'], json.dumps(paths))
    run.check(f'{engine} words: the section is a welcome and the projects, no other titles', s['pieces'] == 5 and len(titles) == 4 and not await page.evaluate("() => !!document.querySelector('.heritage-chapter, [data-chapter]')"), json.dumps(titles, ensure_ascii=False))
    await jump(page, ARRIVE[0], 'center')
    await settled(page, 0)
    s = await page.evaluate(STATE)
    run.check(f'{engine} words: the welcome has arrived, every word out', s['arrived'] == 0 and s['shown'][0] and s['ink'][0] > .98, f"arrived {s['arrived']} shown {s['shown']} ink {s['ink']}")
    await run.shot(page, f'{engine}-welcome')
    for want in (1, 2, 3):
        before = s['pulses']
        await jump(page, ARRIVE[want], 'center')
        await settled(page, want)
        await page.wait_for_timeout(300)
        s = await page.evaluate(STATE)
        run.check(f'{engine} words: {NAMES[want]} arrives, its words out', s['arrived'] == want and s['shown'][want] and s['ink'][want] > .98, f"arrived {s['arrived']} ink {[round(i, 2) for i in s['ink']]}")
        if engine == 'chromium':
            run.check(f'{engine} sync: the relief swells as {NAMES[want]} arrives', s['pulses'] > before, f"pulses {before} -> {s['pulses']}")
        if want == 2: await run.shot(page, f'{engine}-words-project')
    run.check(f'{engine} words: the welcome sinks back once out of sight', not s['shown'][0] and s['ink'][0] < .2, f"shown {s['shown']} ink {[round(i, 2) for i in s['ink']]}")
    # reverse
    await page.mouse.move(700, 450)
    await jump(page, ARRIVE[2], 'center')
    await settled(page, 2)
    s = await page.evaluate(STATE)
    run.check(f'{engine} reverse: scrolling back brings the earlier project out again', s['arrived'] == 2 and s['ink'][2] > .98, f"arrived {s['arrived']} ink {[round(i, 2) for i in s['ink']]}")
    shift = await page.evaluate('window.__shift')
    run.check(f'{engine} shifts: none while the words come and go', shift < .001, f'{shift:.4f}')
    # the wheel scrolls the page itself: nothing holds it
    await page.mouse.wheel(0, 2)
    await calm(page)
    y0 = (await page.evaluate(STATE))['y']
    await page.mouse.wheel(0, 300)
    await page.wait_for_timeout(1200)
    y1 = (await page.evaluate(STATE))['y']
    run.check(f'{engine} words: the wheel scrolls the page freely', 200 < y1 - y0 < 420, f'{y0:.0f} -> {y1:.0f}')
    # word by word and line by line: from the top of the page straight to the first project, sampled
    # in the page itself 450 ms after its sentence is shown (a screenshot first would take longer)
    await page.evaluate("() => scrollTo({ top: 0, behavior: 'instant' })")
    await page.wait_for_timeout(1200)
    await jump(page, ARRIVE[2], 'center')
    partly = await page.evaluate("""() => new Promise(done => {
      const piece = document.querySelector('.heritage-project [data-carve]');
      const sample = () => setTimeout(() => done([...piece.querySelectorAll('.heritage-word')].map(w => [+w.style.getPropertyValue('--line'), +w.style.getPropertyValue('--word'), +getComputedStyle(w).opacity])), 450);
      if (piece.classList.contains('is-shown')) return sample();
      new MutationObserver((_, watch) => { if (piece.classList.contains('is-shown')) { watch.disconnect(); sample(); } })
        .observe(piece, { attributes: true, attributeFilter: ['class'] });
    })""")
    lines = max(line for line, _, _ in partly)
    starts = {line: o for line, word, o in partly if word == 0}
    row = [o for line, _, o in partly if line == 0]
    run.check(f'{engine} words: line by line, the first line out ahead of the last', lines >= 1 and starts[0] > starts[lines] + .04, json.dumps(partly))
    run.check(f'{engine} words: word by word, the first word of a line out ahead of its last', len(row) >= 3 and row[0] > row[-1] + .04, json.dumps(row))
    await context.close()


async def touch(browser, run, engine):
    if engine != 'chromium': return
    context, page = await run.open(browser, '/', 390, 844, touch=True)
    await arrive(page)
    cdp = await context.new_cdp_session(page)
    y0 = (await page.evaluate(STATE))['y']
    points = [(200, 650 - 400 * i / 12) for i in range(13)]
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': points[0][0], 'y': points[0][1]}]})
    for x, y in points[1:]:
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
        await page.wait_for_timeout(16)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await page.wait_for_timeout(1200)
    y1 = (await page.evaluate(STATE))['y']
    run.check(f'{engine} touch: a swipe scrolls the page as usual', y1 - y0 > 150, f'{y0:.0f} -> {y1:.0f}')
    await context.close()


async def layout(browser, run, engine):
    sizes = [(1440, 900, False), (1024, 768, False), (768, 1024, True), (390, 844, True), (844, 390, True), (320, 640, True)]
    if engine != 'chromium': sizes = [(1440, 900, False), (390, 844, True)]
    for path in ['/', '/ar']:
        for width, height, touch_ in sizes:
            name = f'{engine} layout {path} {width}x{height}'
            context, page = await run.open(browser, path, width, height, touch=touch_)
            await arrive(page, relief=False)
            for index in range(4):
                await jump(page, ARRIVE[index], 'center')
                await settled(page, index)
                s = await page.evaluate(STATE)
                b = await page.evaluate(WORDS, index)
                tall = b['b'] - b['t'] > s['vh'] - s['island']  # more words than the screen holds
                ok = b['l'] >= -1 and b['r'] <= s['vw'] + 1 and b['t'] >= s['island'] - 2 and (tall or b['b'] <= s['vh'] + 1) and s['overflow'] <= 0 and s['shown'][index]
                run.check(f'{name}: {NAMES[index]} on screen, clear of the navigation, its words out', ok, f"{b} island {s['island']:.0f} vh {s['vh']} overflow {s['overflow']} shown {s['shown']}")
                if index in (0, 2): await run.shot(page, f"{engine}-{path.strip('/') or 'en'}-{width}x{height}-{index}")
            if path == '/ar' and width == 1440:
                # Arabic comes out word by word, each word whole: split into letters, a number in a
                # right-to-left line would read backwards (2020 as 0202)
                said = await page.evaluate("() => [...document.querySelectorAll('[data-heritage] [data-carve]')].map(p => [p.querySelector('.heritage-said').textContent, [...p.querySelectorAll('.heritage-word')].map(w => w.textContent).join(' ')])")
                run.check(f'{name}: Arabic words whole and in order', len(said) == 5 and all(a == b for a, b in said), json.dumps(said, ensure_ascii=False)[:300])
            await context.close()


async def projects(browser, run, engine):
    for path, prefix in [('/', ''), ('/ar', '/ar')]:
        context, page = await run.open(browser, path)
        await jump(page, '#selected-work')
        await page.wait_for_timeout(600)
        info = await page.evaluate("""() => [...document.querySelectorAll('.heritage-project')].map(p => ({
          name: p.querySelector('h3').textContent, art: !!p.querySelector('.project-art .tile-mark'),
          sentences: p.querySelectorAll('.heritage-project-copy > p').length,
          links: [...p.querySelectorAll('a')].map(a => a.getAttribute('href').split('?')[0]) }))""")
        want = [prefix + '/work/athar', prefix + '/work/wordloop']
        run.check(f'{engine} projects {path}: the real projects, a picture and one sentence each, with their pages',
                  [i['links'][0] for i in info] == want and all(i['art'] and i['sentences'] == 1 and len(set(i['links'])) == 1 for i in info), json.dumps(info, ensure_ascii=False))
        # a touch of the wheel first: after a jump made by script, headless Firefox goes on aiming the
        # mouse at where the page was until it is scrolled by hand
        await page.mouse.move(700, 450)
        await page.mouse.wheel(0, 2)
        await page.wait_for_timeout(500)
        art = await page.evaluate("() => { const b = document.querySelector('.heritage-project-art').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }")
        x, y = art[0] + art[2] * .3, art[1] + art[3] * .4
        await page.mouse.move(x - 40, y - 40)
        await page.mouse.move(x, y, steps=4)
        await page.wait_for_timeout(450)
        label = await page.evaluate("() => { const c = document.querySelector('.heritage-cursor'), b = c.getBoundingClientRect(); return { o: +getComputedStyle(c).opacity, x: b.left + b.width / 2, y: b.top + b.height / 2 }; }")
        run.check(f'{engine} projects {path}: the word follows the mouse over a picture', label['o'] > .95 and abs(label['x'] - x) < 6 and abs(label['y'] - y) < 6, f"{label} mouse {x:.0f},{y:.0f}")
        await run.shot(page, f"{engine}-projects-{path.strip('/') or 'en'}")
        await page.click('.heritage-project .heritage-link')
        await page.wait_for_url(f'**{want[0]}')
        run.check(f'{engine} projects {path}: View project opens the case study', page.url.split('?')[0].endswith(want[0]), page.url)
        await context.close()


async def reduced(browser, run, engine):
    context, page = await run.open(browser, '/', motion='reduce')
    await jump(page, '#heritage')
    await page.wait_for_timeout(800)
    s = await page.evaluate(STATE)
    run.check(f'{engine} reduced: nothing split or live, every word readable, the wall still', not s['live'] and not s['split'] and s['readable'] == 5 and s['still'] and s['mode'] is None, f"live {s['live']} split {s['split']} readable {s['readable']} still {s['still']} mode {s['mode']}")
    animations = await page.evaluate("() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.target?.closest?.('[data-heritage]')).length")
    run.check(f'{engine} reduced: nothing in the section animates', animations == 0, str(animations))
    await run.shot(page, f'{engine}-reduced')
    await context.close()


async def fallback(pw, run, base):
    browser = await pw.chromium.launch(args=['--disable-webgl', '--disable-3d-apis'])
    try:
        context, page = await run.open(browser)
        await page.mouse.move(5, 5)
        await arrive(page)
        await page.wait_for_timeout(5500)
        s = await page.evaluate(STATE)
        run.check('fallback: without WebGL the 2D canvas draws the relief', s['mode'] == 'canvas', str(s['mode']))
        area = (900, 300, 460, 420)
        before = await relief(page, area)
        await page.mouse.move(950, 360)
        await page.mouse.move(1130, 510, steps=20)
        await page.wait_for_timeout(1200)
        held = await relief(page, area)
        run.check('fallback: a resting mouse still raises the relief', held > before + 4, f'{before:.1f} -> {held:.1f}')
        tint = await colour(page, area)
        run.check('fallback: its colours still quiet', tint < 90, f'saturation {tint}')
        await run.shot(page, 'fallback-canvas')
        await jump(page, ARRIVE[2], 'center')
        await settled(page, 2)
        s = await page.evaluate(STATE)
        run.check('fallback: the projects still arrive', s['arrived'] == 2 and s['ink'][2] > .98, f"{s['arrived']} {s['ink']}")
        await context.close()
    finally:
        await browser.close()


BREATHS = "() => +(document.querySelector('[data-heritage] canvas')?.dataset.breaths || 0)"


async def breathing(browser, run, engine):
    context, page = await run.open(browser)
    await arrive(page)  # the mouse never enters the page
    await page.wait_for_timeout(5000)
    early = await page.evaluate(BREATHS)
    run.check(f'{engine} breathing: nothing rises by itself in the first seconds', early == 0, str(early))
    try:
        await page.wait_for_function(BREATHS + " >= 1", timeout=16000)
    except Exception:
        pass
    count = await page.evaluate(BREATHS)
    run.check(f'{engine} breathing: after a long quiet moment the wall breathes once', count >= 1, str(count))
    await page.wait_for_timeout(1500)
    tint = await colour(page, (0, 0, 1440, 900))
    run.check(f'{engine} breathing: the breath is near-white, its colours dormant', tint < 60, f'saturation {tint}')
    await run.shot(page, f'{engine}-breathing')
    await context.close()


async def shield(browser, run, engine):
    context, page = await run.open(browser)
    await page.mouse.move(5, 5)
    await arrive(page)
    await jump(page, ARRIVE[0], 'center')
    await page.wait_for_timeout(5500)  # the welcome's relief settles
    box = await page.evaluate("""() => { const b = document.querySelector('.heritage-welcome h2').getBoundingClientRect();
      return [b.left, b.top, b.width, b.height].map(Math.round); }""")
    before = await relief(page, box)
    cx, cy = box[0] + box[2] * .5, box[1] + box[3] * .5
    await page.mouse.move(cx - 150, cy - 40)
    await page.mouse.move(cx, cy, steps=20)
    await page.wait_for_timeout(1600)
    held = await relief(page, box)
    run.check(f'{engine} shield: a mouse resting on the greeting carves the wall behind its words', held > before + 2, f'{before:.1f} -> {held:.1f}')
    await context.close()


async def lost_context(browser, run, engine):
    context, page = await run.open(browser)
    await page.mouse.move(5, 5)
    await arrive(page)
    await page.wait_for_timeout(5500)
    lost = await page.evaluate("""() => { const gl = document.querySelector('[data-heritage] canvas').getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_lose_context'); if (!ext) return false; ext.loseContext(); return true; }""")
    await page.wait_for_timeout(800)
    s = await page.evaluate(STATE)
    run.check(f'{engine} lost context: the 2D canvas takes over', lost and s['mode'] == 'canvas', f"lost {lost} mode {s['mode']}")
    area = (900, 300, 460, 420)
    before = await relief(page, area)
    await page.mouse.move(950, 360)
    await page.mouse.move(1130, 510, steps=20)
    await page.wait_for_timeout(1200)
    held = await relief(page, area)
    run.check(f'{engine} lost context: a resting mouse still raises the relief', held > before + 4, f'{before:.1f} -> {held:.1f}')
    await context.close()


async def welcome(browser, run, engine):
    context = await browser.new_context(viewport={'width': 1440, 'height': 900})
    page = await context.new_page()
    await page.goto(run.base + '/', wait_until='domcontentloaded')
    shown = await page.evaluate("() => document.documentElement.hasAttribute('data-welcome')")
    await page.wait_for_timeout(300)
    start = await page.evaluate('performance.now()')
    await page.keyboard.press('Shift')
    try:
        await page.wait_for_function("() => !document.documentElement.hasAttribute('data-welcome') && !document.querySelector('main').inert", timeout=3000)
    except Exception:
        pass
    took = await page.evaluate('performance.now()') - start
    run.check(f'{engine} welcome: a key press skips the greeting, the page usable at once', shown and took < 600, f'greeting {shown}, usable after {took:.0f} ms')
    await context.close()


async def no_script(browser, run, engine):
    context, page = await run.open(browser, '/', script=False)
    info = await page.evaluate("""() => ({ titles: [...document.querySelectorAll('[data-heritage] :is(h2, h3)')].map(h => h.textContent.trim()),
      links: [...document.querySelectorAll('[data-heritage] a')].map(a => a.getAttribute('href').split('?')[0]),
      visible: [...document.querySelectorAll('[data-heritage] [data-carve]')].filter(h => getComputedStyle(h).opacity === '1').length })""")
    run.check(f'{engine} no script: the welcome and its paths, the heading and the projects standing, every link', len(info['titles']) == 4 and info['visible'] == 5 and all(l in info['links'] for l in ('/experience', '/certificates', '/about', '/experience#projects', '/work/athar', '/work/wordloop')), json.dumps(info, ensure_ascii=False))
    await context.close()


async def history(browser, run, engine):
    context, page = await run.open(browser)
    await arrive(page, relief=False)
    await jump(page, ARRIVE[0], 'center')
    await settled(page, 0)
    await page.click('.heritage-projects-head .heritage-link')
    await page.wait_for_url('**/experience#projects')
    await page.wait_for_timeout(800)
    await page.go_back()
    await page.wait_for_url(run.base + '/')
    await jump(page, ARRIVE[2], 'center')
    await settled(page, 2)
    s = await page.evaluate(STATE)
    run.check(f'{engine} history: back on the home page, the section works', s['live'] and any(s['shown']) and max(s['ink']) > .98, f"live {s['live']} shown {s['shown']} ink {s['ink']}")
    await context.close()


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--shots')
    parser.add_argument('--engines', default='chromium,firefox,webkit')
    args = parser.parse_args()
    server = subprocess.Popen(['node', 'tools/serve-worker.mjs', '0'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
    try:
        address = server.stdout.readline().strip()
        assert address.startswith('serving on '), address
        base = 'http://127.0.0.1:' + address.split()[-1]
        totals = []
        async with async_playwright() as pw:
            for engine in args.engines.split(','):
                run = Run(base, args.shots)
                browser = await getattr(pw, engine).launch(args=WEBGL if engine == 'chromium' else [])
                try:
                    if engine == 'chromium':
                        await plain_and_carve(browser, run, engine)
                        await breathing(browser, run, engine)
                        await shield(browser, run, engine)
                        await lost_context(browser, run, engine)
                    await words(browser, run, engine)
                    await touch(browser, run, engine)
                    await layout(browser, run, engine)
                    await projects(browser, run, engine)
                    await reduced(browser, run, engine)
                    await no_script(browser, run, engine)
                    await welcome(browser, run, engine)
                    await history(browser, run, engine)
                finally:
                    await browser.close()
                if engine == 'chromium':
                    await fallback(pw, run, base)
                run.check(f'{engine} errors: none', not run.errors, '; '.join(run.errors[:5]))
                print(f'{engine}: {run.passed} passed, {len(run.failed)} failed', flush=True)
                totals.append(len(run.failed))
        sys.exit(1 if any(totals) else 0)
    finally:
        server.terminate()


if __name__ == '__main__':
    asyncio.run(main())
