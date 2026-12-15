"""Browser tests for the Experience journey (Brand Worlds V7, phase 0).

They record the page's own state about every 40 ms while a chapter changes and check that
the scene, the background, the organizations' marks and the chapter text stay in step:

  A  own world      a chapter's text or mark is only visible on that chapter's background
  B  one identity   never the text of one chapter with the mark of another, nor two texts
  C  no stale mark  once the page asks for a chapter, other marks are gone within 250 ms
                    and other texts within 400 ms
     (phones: the text is ordinary page content on its own colour, readable wherever the page
     is, so B and C apply to the marks there; A still checks every text against what it stands on)
  D  short gap      the moment with neither text nor mark visible lasts at most 500 ms
  E  settles        it ends with the page, the scene, the text and the mark on the same chapter
  F  page           no script errors, no sideways scrolling

plus checks that existing features still work (cover links, still view, certificate dialog,
AMMN to Projects, language links, Project Track).

Needs Python with Playwright and its Chromium (pip install playwright; playwright install
chromium). Run from the repository root after `node build.mjs`:

    python test/browser/journey_motion.py [--label NAME] [--quick]

Results and screenshots go to docs/brand-worlds-v7/evidence/ (not committed).
Exit code 1 if any check fails.
"""
import argparse, asyncio, json, re, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs' / 'brand-worlds-v7' / 'evidence'
PORT = 8812
BASE = f'http://127.0.0.1:{PORT}'
KEYS = ['moe', 'sdaia', 'tuwaiq', 'ammn']
# each chapter's ground, read from the scene's own description so the tests follow it
WORLDS = dict(re.findall(r"(\w+): \{ bg: '(#[0-9a-f]{6})'", (ROOT / 'public/js/journey/motifs.js').read_text(encoding='utf-8')))

RECORDER = r"""() => {
  const probe = () => {
    const root = document.querySelector('[data-journey]');
    const compact = matchMedia('(max-width: 899.98px)').matches;
    // on phones the band holds the top of the screen: text under it is not seen
    const limit = compact ? (document.querySelector('.journey-slot')?.getBoundingClientRect().height || 0) : 0;
    const hex = c => { const v = c.match(/[\d.]+/g) || []; return v.length >= 3 && (v.length < 4 || +v[3] > 0.5) ? '#' + v.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : null; };
    const page = getComputedStyle(root).getPropertyValue('--journey-bg').trim();
    // the colour a text actually stands on: its own block's paint where it has one (phones), else the page's
    const text = {}, marks = {}, under = {};
    for (const chapter of document.querySelectorAll('.journey-chapter')) {
      const copy = chapter.querySelector('.journey-copy'), box = copy.getBoundingClientRect();
      const seen = box.bottom > limit + 40 && box.top < innerHeight - 40;
      text[chapter.dataset.chapter] = seen ? +getComputedStyle(copy).opacity : 0;
      under[chapter.dataset.chapter] = hex(getComputedStyle(copy).backgroundColor) || page;
    }
    for (const mark of document.querySelectorAll('.journey-reveal')) marks[mark.dataset.mark] = +getComputedStyle(mark).opacity;
    return { t: performance.now(), y: scrollY, flow: compact, req: +root.dataset.requested, pres: +root.dataset.presented,
      phase: root.dataset.phase, bg: page, under, text, marks,
      ox: document.documentElement.scrollWidth - innerWidth };
  };
  window.__journey = { probe, samples: [], on: false,
    start() { this.samples = []; this.on = true; let last = 0;
      const loop = t => { if (!this.on) return; if (t - last >= 40) { last = t; this.samples.push(probe()); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop); },
    stop() { this.on = false; return this.samples; } };
}"""


def rgb(hex_):
    hex_ = hex_.lstrip('#')
    return [int(hex_[i:i + 2], 16) for i in (0, 2, 4)] if len(hex_) == 6 else [0, 0, 0]


def near(a, b, tolerance=12):
    return max(abs(x - y) for x, y in zip(rgb(a), rgb(b))) <= tolerance


def analyse(samples, target, quiet=()):
    """Check rules A-F on one recorded transition. `target` is the chapter key it should end on;
    `quiet` lists chapters whose mark must never show (passed over by a fast jump). A target of
    None means "wherever the page came to rest" (rapid keys: the browser's smooth scroll restarts
    on each press, so how far it goes is the browser's choice, not the scene's)."""
    problems, seen = [], 0.05
    if target is None and samples: target = KEYS[samples[-1]['req'] - 1]
    # the moment the page last turned to the target (a change of mind asks for it twice)
    start, k = None, KEYS.index(target) + 1
    for before, s in zip([None] + samples, samples):
        if s['req'] == k and (before is None or before['req'] != k): start = s['t']
    blank, longest, blank_from = False, 0, 0
    for s in samples:
        texts = [k for k, v in s['text'].items() if v > seen]
        marks = [k for k, v in s['marks'].items() if v > seen]
        for k, ground in [(k, s['under'][k]) for k in texts] + [(k, s['bg']) for k in marks]:  # A
            if not near(ground, WORLDS[k]):
                problems.append(f"A {k} visible on {ground} (its ground is {WORLDS[k]}) at +{s['t'] - samples[0]['t']:.0f} ms")
        if s.get('flow'):  # B, phones: one mark at a time
            if len(set(marks)) > 1: problems.append(f"B marks {marks} at +{s['t'] - samples[0]['t']:.0f} ms")
        elif len(set(texts)) > 1 or any(m not in texts for m in marks if texts):  # B
            problems.append(f"B text {texts} with marks {marks} at +{s['t'] - samples[0]['t']:.0f} ms")
        for k in quiet:
            if s['marks'].get(k, 0) > seen:
                problems.append(f"B passed-over chapter {k} showed its mark at +{s['t'] - samples[0]['t']:.0f} ms")
        if start is not None and s['t'] >= start:  # C
            late = s['t'] - start
            for k in marks:
                if k != target and late > 250: problems.append(f"C stale mark {k} {late:.0f} ms after the request")
            for k in ([] if s.get('flow') else texts):
                if k != target and late > 400: problems.append(f"C stale text {k} {late:.0f} ms after the request")
            empty = not texts and not marks  # D
            if empty and not blank: blank, blank_from = True, s['t']
            if not empty and blank: blank = False; longest = max(longest, s['t'] - blank_from)
        if s['ox'] > 0: problems.append(f"F page scrolls sideways by {s['ox']} px")
    if blank: longest = max(longest, samples[-1]['t'] - blank_from)
    if longest > 500: problems.append(f"D nothing readable for {longest:.0f} ms")
    if not samples:
        return {'ok': False, 'problems': ['No browser animation frames were captured']}
    end = samples[-1]  # E
    k = KEYS.index(target) + 1
    if not (end['req'] == k and end['pres'] == k and end['text'].get(target, 0) >= 0.99 and end['marks'].get(target, 0) >= 0.99):
        problems.append(f"E ended on requested {end['req']} presented {end['pres']} text {end['text'].get(target)} mark {end['marks'].get(target)}")
    # the first sample where the target's text is readable, after the request
    shown = next((s['t'] - start for s in samples if start is not None and s['t'] >= start and s['text'].get(target, 0) >= 0.99), None)
    mark = next((s['t'] - start for s in samples if start is not None and s['t'] >= start and s['marks'].get(target, 0) >= 0.99), None)
    unique = list(dict.fromkeys(problems))
    return {'ok': not unique, 'problems': unique[:8], 'more': max(0, len(unique) - 8),
            'gap_ms': round(longest), 'text_ms': round(shown) if shown is not None else None, 'mark_ms': round(mark) if mark is not None else None}


class Run:
    def __init__(self, label, quick):
        self.label, self.quick, self.results, self.errors = label, quick, [], []
        (EVIDENCE / label).mkdir(parents=True, exist_ok=True)

    def record(self, name, outcome):
        self.results.append({'name': name, **outcome})
        mark = 'PASS' if outcome['ok'] else 'FAIL'
        extra = ''.join(f"  {k}={outcome[k]}" for k in ('gap_ms', 'text_ms', 'mark_ms') if outcome.get(k) is not None)
        print(f"  {mark}  {name}{extra}")
        for p in outcome.get('problems', []): print(f"        - {p}")
        if outcome.get('more'): print(f"        - and {outcome['more']} more")

    async def transition(self, page, name, act, target, wait=2600, quiet=(), shots=(), moves=None):
        """`moves`: how many chapters the page must end up from where it started (forward
        positive), when the gesture itself decides where it lands (wheel, touch); None to skip."""
        before = await page.evaluate("+document.querySelector('[data-journey]').dataset.requested")
        await page.evaluate('window.__journey.start()')
        await page.wait_for_function('() => window.__journey.samples.length > 0')
        began = time.monotonic()
        await act()
        for at in shots:
            delay = at / 1000 - (time.monotonic() - began)
            if delay > 0: await asyncio.sleep(delay)
            await page.screenshot(path=str(EVIDENCE / self.label / f"{name.replace(' ', '_')}-{at}ms.jpg"), quality=60, type='jpeg')
        rest = wait / 1000 - (time.monotonic() - began)
        if rest > 0: await asyncio.sleep(rest)
        samples = await page.evaluate('window.__journey.stop()')
        if shots: await page.screenshot(path=str(EVIDENCE / self.label / f"{name.replace(' ', '_')}-rest.jpg"), quality=60, type='jpeg')
        outcome = analyse(samples, target, quiet)
        after = samples[-1]['req'] if samples else before
        if moves is not None and (after - before != moves if moves else after != before):
            outcome['ok'] = False; outcome['problems'].append(f'G the page went from chapter {before} to {after}, expected a move of {moves}')
        self.record(name, outcome)

    def check(self, name, ok, detail=''):
        self.record(name, {'ok': bool(ok), 'problems': [] if ok else [detail]})


async def open_page(browser, run, path, width, height, phone, motion='no-preference'):
    context = await browser.new_context(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone, reduced_motion=motion)
    page = await context.new_page()
    page.on('pageerror', lambda error: run.errors.append(f'{path} {width}: {error}'))
    await page.goto(BASE + path)
    await page.wait_for_timeout(2200)
    if motion == 'no-preference':
        await page.wait_for_function("() => document.querySelector('[data-journey]')?.hasAttribute('data-presented')")
    await page.evaluate(RECORDER)
    return context, page


async def desktop(browser, run, lang):
    tag = f'desktop-{lang}'
    print(f'\n{tag} 1600x1000')
    context, page = await open_page(browser, run, ('/ar' if lang == 'ar' else '') + '/experience', 1600, 1000, False)
    nav = lambda key: lambda: page.evaluate(f"document.querySelector('.journey-nav a[data-to={key}]').click()")
    key = lambda name: lambda: page.keyboard.press(name)
    await run.transition(page, f'{tag} cover to MOE (Explore)', lambda: page.evaluate("document.querySelector('[data-journey-explore]').click()"), 'moe', wait=3200)
    await run.transition(page, f'{tag} forward MOE-SDAIA', key('PageDown'), 'sdaia', shots=(250, 500) if lang == 'en' else ())
    await run.transition(page, f'{tag} forward SDAIA-Tuwaiq', key('PageDown'), 'tuwaiq')
    await run.transition(page, f'{tag} back Tuwaiq-SDAIA', key('PageUp'), 'sdaia', shots=(250, 500) if lang == 'en' else ())
    await run.transition(page, f'{tag} back SDAIA-MOE', key('PageUp'), 'moe')
    await run.transition(page, f'{tag} jump MOE-AMMN', nav('ammn'), 'ammn', wait=3000, quiet=('sdaia', 'tuwaiq'))

    async def rapid():
        for _ in range(3):
            await page.keyboard.press('PageUp'); await page.wait_for_timeout(120)
    await run.transition(page, f'{tag} rapid back from AMMN (3 keys, ends where the page rests)', rapid, None, wait=3400)
    # back to MOE at rest, then a slow wheel (small steps, as a trackpad gives) and a change of mind
    await nav('moe')(); await page.wait_for_timeout(2600)
    await page.mouse.move(800, 500)

    # (synthetic wheel events arrive as separate gestures, each snapped back on its own, unlike a
    # real wheel or trackpad, so the slow step is the arrow key: the smallest step the page takes)
    await run.transition(page, f'{tag} arrow key forward one chapter', key('ArrowDown'), None, wait=3200, moves=1)

    async def change_of_mind():
        await page.keyboard.press('PageDown'); await page.wait_for_timeout(260)
        await page.keyboard.press('PageUp')
    here = await page.evaluate("+document.querySelector('[data-journey]').dataset.requested")
    await run.transition(page, f'{tag} turn back mid-way (returns to {KEYS[here - 1]})', change_of_mind, KEYS[here - 1], wait=3200, moves=0)
    await context.close()


async def phone(browser, run, lang):
    tag = f'phone-{lang}'
    print(f'\n{tag} 390x844')
    context, page = await open_page(browser, run, ('/ar' if lang == 'ar' else '') + '/experience', 390, 844, True)
    go = lambda key: lambda: page.evaluate(f"document.querySelector('#journey-{key} .journey-copy').scrollIntoView({{behavior:'instant'}})")
    await run.transition(page, f'{tag} cover to MOE (Explore)', lambda: page.evaluate("document.querySelector('[data-journey-explore]').click()"), 'moe', wait=3200)
    await run.transition(page, f'{tag} forward MOE-SDAIA', go('sdaia'), 'sdaia', shots=(250, 500) if lang == 'ar' else ())
    await run.transition(page, f'{tag} forward SDAIA-Tuwaiq', go('tuwaiq'), 'tuwaiq')
    await run.transition(page, f'{tag} back Tuwaiq-SDAIA', go('sdaia'), 'sdaia', shots=(250,) if lang == 'ar' else ())
    await run.transition(page, f'{tag} back SDAIA-MOE', go('moe'), 'moe')
    await run.transition(page, f'{tag} jump MOE-AMMN', go('ammn'), 'ammn', wait=3000, quiet=('sdaia', 'tuwaiq'))

    async def rapid():
        for key in ('tuwaiq', 'sdaia', 'moe'):
            await go(key)(); await page.wait_for_timeout(120)
    await run.transition(page, f'{tag} rapid back AMMN-MOE', rapid, 'moe', wait=3400)
    # real touch: a slow drag, a fast fling and a change of mind, with the browser's own snapping
    touch = await context.new_cdp_session(page)

    async def swipe(distance, steps, pause):
        # a finger on the screen: down, moved in `steps` over steps * pause seconds, lifted
        y0 = 700 if distance > 0 else 150
        await touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': y0}]})
        for i in range(1, steps + 1):
            await touch.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 195, 'y': y0 - distance * i / steps}]})
            await asyncio.sleep(pause)
        await touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await run.transition(page, f'{tag} slow touch drag forward one chapter', lambda: swipe(550, 30, 0.03), None, wait=3400, moves=1)
    await run.transition(page, f'{tag} quick swipe forward one chapter', lambda: swipe(520, 8, 0.012), None, wait=3400, moves=1)

    async def change_of_mind():
        await swipe(550, 10, 0.012); await page.wait_for_timeout(150); await swipe(-550, 10, 0.012)
    await run.transition(page, f'{tag} swipe then swipe back', change_of_mind, None, wait=3600, moves=0)
    await context.close()


async def features(browser, run):
    print('\nexisting features')
    # a cover card goes to its chapter
    context, page = await open_page(browser, run, '/experience', 1600, 1000, False)
    await page.wait_for_timeout(600)
    await page.evaluate("document.querySelector('[data-cover-to=tuwaiq]').click()"); await page.wait_for_timeout(3200)
    state = await page.evaluate("[location.hash, +document.querySelector('[data-journey]').dataset.presented]")
    run.check('cover card Tuwaiq opens its chapter', state == ['#journey-tuwaiq', 3], f'got {state}')
    links = await page.evaluate("[...document.querySelectorAll('.language-link')].map(a => new URL(a.href).hash)")
    run.check('language link keeps the chapter', all(h == '#journey-tuwaiq' for h in links), f'got {links}')
    # the certificate opens in its dialog and closes again
    await page.evaluate("document.querySelector('#journey-tuwaiq [data-artifact]').click()"); await page.wait_for_timeout(500)
    opened = await page.evaluate("document.querySelector('.journey-viewer').open")
    await page.keyboard.press('Escape'); await page.wait_for_timeout(400)
    closed = await page.evaluate("!document.querySelector('.journey-viewer').open")
    run.check('certificate dialog opens and closes', opened and closed, f'open {opened}, closed {closed}')
    # from AMMN one step lands on Projects, and the language link drops the chapter there
    await page.evaluate("document.querySelector('.journey-nav a[data-to=ammn]').click()"); await page.wait_for_timeout(3000)
    await page.keyboard.press('PageDown'); await page.wait_for_timeout(2200)
    top = await page.evaluate("Math.round(document.getElementById('projects').getBoundingClientRect().top)")
    run.check('AMMN then one step lands on Projects', abs(top) <= 2, f'Projects top {top}')
    links = await page.evaluate("[...document.querySelectorAll('.language-link')].map(a => new URL(a.href).hash)")
    run.check('language link has no chapter past the journey', all(h == '' for h in links), f'got {links}')
    await page.wait_for_function("!document.querySelector('#projects astro-island[ssr]')", timeout=8000)
    await page.evaluate("document.querySelector('#projects .sq-arrow:not([data-back])').click()"); await page.wait_for_timeout(600)
    active = await page.evaluate("[...document.querySelectorAll('#projects .sq-panel')].findIndex(p => p.getAttribute('aria-selected') === 'true')")
    run.check('projects carousel Next moves to the second project', active == 1, f'active {active}')
    await context.close()
    # still view with reduced motion: every chapter readable, no motion state
    for width, height, is_phone in ((1600, 1000, False), (390, 844, True)):
        context, page = await open_page(browser, run, '/ar/experience', width, height, is_phone, motion='reduce')
        state = await page.evaluate("""[document.querySelector('[data-journey]').classList.contains('is-live'),
          [...document.querySelectorAll('.journey-copy')].map(c => +getComputedStyle(c).opacity),
          document.querySelector('.journey-cover-scene').hasAttribute('data-playing')]""")
        run.check(f'reduced motion {width}: still view, all text shown', state[0] is False and all(o == 1 for o in state[1]) and not state[2], f'got {state}')
        await context.close()
    # phones: bursts of fast scrolling down and back up, then straight to the end and the top again.
    # Heading back to the opening screen from just short of its rest once read past the first stretch.
    for lang in ('', '/ar'):
        context, page = await open_page(browser, run, lang + '/experience', 390, 844, True)
        before = len(run.errors)
        for i in range(40):
            await page.mouse.wheel(0, 900 if (i // 5) % 2 == 0 else -700); await page.wait_for_timeout(60)
        for key in ['PageDown', 'PageDown', 'End', 'Home', 'PageDown', 'ArrowDown', 'PageUp', 'End', 'Home']:
            await page.keyboard.press(key); await page.wait_for_timeout(120)
        await page.wait_for_timeout(2500)
        run.check(f'phone{lang or "-en"} rapid scrolling back to the opening: no script errors', len(run.errors) == before, '; '.join(run.errors[before:before + 2]))
        await context.close()


GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--label', default='latest')
    parser.add_argument('--gpu', action='store_true', help="render on this machine's GPU instead of SwiftShader (timings closer to a real browser)")
    parser.add_argument('--base', default='', help='test a running site (e.g. staging) instead of starting the local worker')
    parser.add_argument('--quick', action='store_true', help='English desktop and Arabic phone only')
    args = parser.parse_args()
    run = Run(args.label, args.quick)
    global BASE
    if args.base:
        BASE = args.base.rstrip('/')
    server = None if args.base else subprocess.Popen(['node', str(ROOT / 'tools' / 'serve-worker.mjs'), str(PORT)], stdout=subprocess.PIPE, text=True)
    try:
        if server:
            server.stdout.readline()  # "serving on ..."
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=GPU if args.gpu else ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            await desktop(browser, run, 'en')
            await phone(browser, run, 'ar')
            if not args.quick:
                await desktop(browser, run, 'ar')
                await phone(browser, run, 'en')
                await features(browser, run)
            await browser.close()
    finally:
        if server:
            server.terminate()
    run.check('no script errors', not run.errors, '; '.join(run.errors[:3]))
    failed = [r for r in run.results if not r['ok']]
    print(f"\n{len(run.results) - len(failed)} passed, {len(failed)} failed  (label: {args.label})")
    (EVIDENCE / args.label / 'results.json').write_text(json.dumps(run.results, indent=1, ensure_ascii=False), encoding='utf-8')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    asyncio.run(main())
