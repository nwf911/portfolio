"""Browser tests for the Experience page beyond motion (Brand Worlds V7, phases 2 to 8), and a
regression pass over the rest of the site.

  layout      every heading on one line, every mark the same area of ink, marks clear of the
              text, the menu button and their band, nothing sideways (desktop and six phone sizes)
  long text   a chapter longer than its slide can be read to its end before the next one comes
  resize      a change of screen height keeps the chapter, its text and its mark
  load        no layout shift while fonts and pictures arrive
  bar         always on screen in the journey, current chapter marked, nothing in it moves,
              intro, still view, language and keyboard all work
  hand-off    a cover card opens its chapter with no blank and lands its mark where the
              chapter's mark is
  certificate larger, whole card a link, keyboard, zoom, Escape, focus back
  projects    AMMN to Projects, both modes, a project page and back
  regression  every page in both languages: loads, no script errors, nothing sideways

Run from the repository root after `node build.mjs`:

    python test/browser/journey_layout.py [--label NAME]

Results and screenshots go to docs/brand-worlds-v7/evidence/<label>/ (not committed).
Exit code 1 if any check fails.
"""
import argparse, asyncio, json, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs' / 'brand-worlds-v7' / 'evidence'
PORT = 8815
BASE = f'http://127.0.0.1:{PORT}'
KEYS = ['moe', 'sdaia', 'tuwaiq', 'ammn']
PHONES = [(320, 568), (360, 640), (375, 667), (390, 844), (430, 932), (768, 1024)]
GL = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

STATE = "(() => { const r = document.querySelector('[data-journey]'); return { req: +r.dataset.requested, pres: +r.dataset.presented, y: scrollY }; })()"

# Everything about one chapter at rest, measured in the page.
REST = r"""k => {
  const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const chapter = document.querySelector('#journey-' + k), copy = chapter.querySelector('.journey-copy');
  const mark = document.querySelector('.journey-reveal[data-mark=' + k + ']');
  const nav = document.querySelector('.journey-nav'), navBox = box(nav);
  const island = document.querySelector('[data-nav-island]');
  const compact = matchMedia('(max-width: 899.98px)').matches;
  const band = compact ? box(chapter.querySelector('.journey-slot')) : null;
  // the ink of the mark: the share of its box the file covers, times the box drawn
  const c = document.createElement('canvas'); c.width = 220; c.height = Math.max(1, Math.round(220 * mark.naturalHeight / mark.naturalWidth));
  const g = c.getContext('2d'); g.drawImage(mark, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data; let ink = 0;
  for (let i = 3; i < d.length; i += 4) ink += d[i];
  const m = box(mark);
  return {
    h2: box(copy.querySelector('h2')).t, glass: box(copy.querySelector('.journey-glass')), mark: m,
    markOpacity: +getComputedStyle(mark).opacity, text: +getComputedStyle(copy).opacity,
    ink: ink / 255 / (c.width * c.height) * m.w * m.h,
    band, nav: navBox, island: box(island),
    navItems: [...nav.querySelectorAll('a, button')].filter(e => e.offsetParent).map(e => Math.round(box(e).l)),
    navFits: nav.scrollWidth <= nav.clientWidth + 1,
    current: [...nav.querySelectorAll('[data-to]')].findIndex(a => a.hasAttribute('aria-current')) + 1,
    barLang: new URL(nav.querySelector('.journey-language').href).hash,
    ox: document.documentElement.scrollWidth - innerWidth, vh: innerHeight,
  };
}"""


def overlap(a, b, pad=0):
    return a and b and a['l'] < b['r'] - pad and b['l'] < a['r'] - pad and a['t'] < b['b'] - pad and b['t'] < a['b'] - pad


class Run:
    def __init__(self, label):
        self.label, self.results, self.errors = label, [], []
        (EVIDENCE / label).mkdir(parents=True, exist_ok=True)

    def check(self, name, ok, detail='', **data):
        self.results.append({'name': name, 'ok': bool(ok), 'problems': [] if ok else [detail], **data})
        print(f"  {'PASS' if ok else 'FAIL'}  {name}" + ('' if ok else f'\n        - {detail}'))

    async def open(self, browser, path, width, height, motion='no-preference', wait=2200):
        phone = width < 900
        context = await browser.new_context(viewport={'width': width, 'height': height}, is_mobile=phone, has_touch=phone, reduced_motion=motion)
        page = await context.new_page()
        page.on('pageerror', lambda error: self.errors.append(f'{path} {width}: {error}'))
        page.on('console', lambda m: self.errors.append(f'{path} {width} console: {m.text}') if m.type == 'error' else None)
        await page.goto(BASE + path)
        await page.wait_for_timeout(wait)
        if motion == 'no-preference' and path.split('#')[0].endswith('/experience'):
            await page.wait_for_function("() => document.querySelector('[data-journey]')?.hasAttribute('data-presented')")
        return context, page

    async def shot(self, page, name):
        await page.screenshot(path=str(EVIDENCE / self.label / f'{name}.jpg'), quality=62, type='jpeg')


async def to_chapter(page, k, phone):
    if phone:
        await page.evaluate(f"document.querySelector('#journey-{k} .journey-copy').scrollIntoView({{behavior:'instant'}})")
    else:
        await page.evaluate(f"document.querySelector('.journey-nav a[data-to={k}]').click()")
    await page.wait_for_timeout(2400)


async def layout(browser, run, lang, width, height):
    phone = width < 900
    tag = f'{lang} {width}x{height}'
    context, page = await run.open(browser, ('/ar' if lang == 'ar' else '') + '/experience', width, height)
    rests = {}
    for n, k in enumerate(KEYS, 1):
        await to_chapter(page, k, phone)
        rests[k] = await page.evaluate(REST, k)
        state = await page.evaluate(STATE)
        if width in (1600, 390, 320): await run.shot(page, f'rest-{lang}-{width}x{height}-{n}-{k}')
        r = rests[k]
        problems = []
        if state['req'] != n or state['pres'] != n: problems.append(f'state {state}')
        if r['text'] < 0.99 or r['markOpacity'] < 0.99: problems.append(f"text {r['text']} mark {r['markOpacity']}")
        if r['ox'] > 0: problems.append(f"sideways {r['ox']} px")
        if overlap(r['mark'], r['island'], 2): problems.append('mark under the navigation island')
        if not phone and overlap(r['mark'], r['glass'], 0): problems.append('mark over the text')
        if r['band'] and (r['mark']['t'] < r['band']['t'] - 1 or r['mark']['b'] > r['band']['b'] + 1): problems.append('mark clipped by its band')
        if not (r['nav']['h'] > 20 and r['nav']['b'] <= r['vh'] + 1 and r['nav']['t'] < r['vh']): problems.append(f"bar not on screen {r['nav']}")
        if not r['navFits']: problems.append('bar wider than the screen')
        if r['current'] != n: problems.append(f"bar marks chapter {r['current']}")
        if r['barLang'] != f'#journey-{k}': problems.append(f"bar language link {r['barLang']}")
        run.check(f'{tag} {k}: at rest, clear and in its place', not problems, '; '.join(problems))
    heads = [rests[k]['h2'] for k in KEYS]
    run.check(f'{tag}: every heading on one line', max(heads) - min(heads) <= 2, f'heading tops {[round(h) for h in heads]}', spread=round(max(heads) - min(heads), 1))
    inks = [rests[k]['ink'] for k in KEYS]
    run.check(f'{tag}: every mark the same area of ink (within 10%)', max(inks) / min(inks) <= 1.1, f'ink {[round(i) for i in inks]}', ratio=round(max(inks) / min(inks), 3))
    if phone and height < 1000:
        # the band takes the spare height: the chapter that sets it (the longest but one) ends close
        # to the bar, not far above it (V7: up to 280 px of empty screen)
        gaps = sorted((rests[k]['nav']['t'] - rests[k]['glass']['b'], k) for k in KEYS if rests[k]['glass']['b'] <= rests[k]['nav']['t'] + 1)
        tightest = gaps[0][0] if gaps else 0
        run.check(f'{tag}: the band takes the spare height (closest text end {tightest:.0f} px above the bar)', tightest <= 48, f'gaps {[(round(g), k) for g, k in gaps]}', gap=round(tightest))
    items = [tuple(rests[k]['navItems']) for k in KEYS]
    run.check(f'{tag}: nothing in the bar moves between chapters', len(set(items)) == 1, f'positions {items}')
    if phone:
        # where a chapter does not fit its slide, its end can still be read before the next one
        for n, k in enumerate(KEYS, 1):
            r = rests[k]
            if r['glass']['b'] <= r['nav']['t'] + 1: continue
            await to_chapter(page, k, phone)
            touch = await context.new_cdp_session(page)
            seen = False
            for _ in range(12):
                await touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': width / 2, 'y': height * 0.7}]})
                for i in range(1, 7):
                    await touch.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': width / 2, 'y': height * 0.7 - 120 * i / 6}]})
                    await asyncio.sleep(0.03)
                await touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                await page.wait_for_timeout(700)
                now = await page.evaluate(REST, k)
                state = await page.evaluate(STATE)
                if state['req'] != n: break
                if now['glass']['b'] <= now['nav']['t'] + 1: seen = True; break
            run.check(f'{tag} {k}: {round(r["glass"]["b"] - r["nav"]["t"])} px longer than its slide, read to its end by touch', seen, f'last glass bottom {round(now["glass"]["b"])}, bar top {round(now["nav"]["t"])}, chapter {state["req"]}', extends=round(r['glass']['b'] - r['nav']['t']))
    await context.close()


async def resize(browser, run):
    context, page = await run.open(browser, '/experience', 390, 844)
    await to_chapter(page, 'tuwaiq', True)
    before = await page.evaluate("document.querySelector('#journey-tuwaiq h2').getBoundingClientRect().top - document.querySelector('#journey-tuwaiq .journey-slot').getBoundingClientRect().bottom")
    probe = await page.evaluate("[document.querySelector('.journey-probe').offsetHeight, innerHeight]")
    run.check('the script measures the screen in svh, as the styles do', abs(probe[0] - probe[1]) <= 1, f'probe {probe}')
    for height in (760, 844):
        await page.set_viewport_size({'width': 390, 'height': height}); await page.wait_for_timeout(1200)
        state = await page.evaluate(STATE)
        r = await page.evaluate(REST, 'tuwaiq')
        after = await page.evaluate("document.querySelector('#journey-tuwaiq h2').getBoundingClientRect().top - document.querySelector('#journey-tuwaiq .journey-slot').getBoundingClientRect().bottom")
        ok = state['req'] == 3 and state['pres'] == 3 and r['text'] >= 0.99 and r['markOpacity'] >= 0.99 and abs(after - before) <= 2
        run.check(f'height to {height}: same chapter, text and mark, heading where it was under the band', ok, f'state {state}, text {r["text"]}, mark {r["markOpacity"]}, heading {before:.0f} -> {after:.0f}')
    await context.close()


async def load_shift(browser, run):
    for width, height in ((1600, 1000), (390, 844)):
        for lang in ('', '/ar'):
            context = await browser.new_context(viewport={'width': width, 'height': height}, is_mobile=width < 900, has_touch=width < 900)
            page = await context.new_page()
            await page.add_init_script("window.__cls = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });")
            await page.goto(BASE + lang + '/experience'); await page.wait_for_timeout(3000)
            cls = await page.evaluate('window.__cls')
            run.check(f'load {lang or "/en"} {width}: no layout shift (CLS {cls:.3f} under 0.05)', cls < 0.05, f'CLS {cls:.3f}', cls=round(cls, 4))
            await context.close()


async def bar(browser, run):
    for width, height in ((1600, 1000), (390, 844)):
        phone = width < 900
        context, page = await run.open(browser, '/ar/experience', width, height)
        await to_chapter(page, 'sdaia', phone)
        # the bar is out of sight (the user's request): invisible, and taps go through it to the page
        hidden = await page.evaluate("(() => { const n = document.querySelector('.journey-nav'), r = n.getBoundingClientRect(), x = innerWidth / 2, y = Math.min(innerHeight - 4, r.top + r.height / 2); return [getComputedStyle(n).opacity, !document.elementFromPoint(x, y)?.closest('.journey-nav')]; })()")
        run.check(f'bar {width}: out of sight and taps pass through it', hidden[0] == '0' and hidden[1], f'got {hidden}')
        # keyboard: Tab from the chapter heading reaches the bar, Enter on 03 goes to Tuwaiq
        await page.evaluate("document.querySelector('.journey-nav a[data-to=tuwaiq]').focus()")
        await page.keyboard.press('Enter'); await page.wait_for_timeout(2600)
        state = await page.evaluate(STATE)
        run.check(f'bar {width}: keyboard Enter on a chapter opens it', state['req'] == 3 and state['pres'] == 3, f'state {state}')
        # still view and back, keeping the chapter
        await page.evaluate("document.querySelector('[data-journey-mode]').click()"); await page.wait_for_timeout(900)
        still = await page.evaluate("[document.querySelector('[data-journey]').classList.contains('is-live'), (() => { const r = document.querySelector('#journey-tuwaiq').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })(), document.querySelector('[data-journey-mode]').dataset.view]")
        run.check(f'bar {width}: still view keeps the chapter on screen', still[0] is False and still[1] and still[2] == 'still', f'got {still}')
        await page.evaluate("document.querySelector('[data-journey-mode]').click()"); await page.wait_for_timeout(2600)
        state = await page.evaluate(STATE)
        run.check(f'bar {width}: back to the moving view on the same chapter', state['req'] == 3 and state['pres'] == 3, f'state {state}')
        # More: a small menu above the bar, with the language and the way back to the opening screen
        # by keyboard, the way the hidden bar is reached
        await page.focus('.journey-more-toggle'); await page.keyboard.press('Enter'); await page.wait_for_timeout(300)
        menu = await page.evaluate("(() => { const m = document.querySelector('#journey-more'), r = m.getBoundingClientRect(), b = document.querySelector('.journey-nav').getBoundingClientRect(); return [m.matches(':popover-open'), r.bottom <= b.top + 1 && r.top >= 0 && r.left >= 0 && r.right <= innerWidth, !!m.querySelector('.journey-language')]; })()")
        run.check(f'bar {width}: More opens a menu above the bar, on screen, with the language', all(menu), f'got {menu}')
        await page.focus('.journey-nav-intro a'); await page.keyboard.press('Enter'); await page.wait_for_timeout(2400)
        top = await page.evaluate("[scrollY, location.hash, document.querySelector('#journey-more').matches(':popover-open')]")
        run.check(f'bar {width}: intro goes back to the opening screen and closes the menu', top[0] <= 2 and top[1] == '' and not top[2], f'got {top}')
        await context.close()
    # the menu opens and closes over the journey
    context, page = await run.open(browser, '/experience', 390, 844)
    await to_chapter(page, 'moe', True)
    # down the page the navigation is docked as a circle: it opens into the bar, which holds the menu
    await page.click('.nav-island-dock'); await page.wait_for_timeout(600)
    await page.click('.menu-toggle'); await page.wait_for_timeout(500)
    opened = await page.evaluate("document.querySelector('#site-menu').open")
    await page.keyboard.press('Escape'); await page.wait_for_timeout(700)
    closed = await page.evaluate("!document.querySelector('#site-menu').open")
    run.check('menu opens and closes over the journey', opened and closed, f'open {opened} closed {closed}')
    await context.close()


# One sample per frame while a cover card hands over: the View Transition's state on <html>, the
# flying mark's group (its box), and the page-change curtain's name (which must be off).
HANDOFF_PROBE = """() => {
  const root = document.documentElement, curtain = document.querySelector('.route-curtain');
  window.__h = [];
  const loop = t => {
    const on = root.hasAttribute('data-handoff');
    let box = null;
    if (on) {
      const style = getComputedStyle(root, '::view-transition-group(journey-mark)');
      const width = parseFloat(style.width);
      if (Number.isFinite(width) && style.transform && style.transform !== 'none') {
        const m = new DOMMatrixReadOnly(style.transform);
        box = { x: m.e, y: m.f, width };
      }
    }
    window.__h.push({ t, on, box, curtain: curtain ? getComputedStyle(curtain).viewTransitionName : 'none' });
    if (window.__h.length < 120) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}"""
LEFTOVERS = "[document.documentElement.hasAttribute('data-handoff'), document.documentElement.hasAttribute('data-local-transition'), [...document.querySelectorAll('*')].filter(e => e.style.viewTransitionName).length]"


async def hand_off(browser, run):
    for width, height, lang, key in ((1600, 1000, 'en', 'tuwaiq'), (1600, 1000, 'ar', 'ammn'), (1024, 768, 'en', 'sdaia'), (390, 844, 'ar', 'sdaia'), (390, 844, 'en', 'moe'), (320, 568, 'en', 'ammn')):
        context, page = await run.open(browser, ('/ar' if lang == 'ar' else '') + '/experience', width, height, wait=2800)
        await page.evaluate(HANDOFF_PROBE)
        await page.click(f'[data-cover-to={key}]')
        await page.wait_for_timeout(1600)
        frames = await page.evaluate('window.__h')
        n = KEYS.index(key) + 1
        rest = await page.evaluate(REST, key)
        state = await page.evaluate(STATE)
        hash_ = await page.evaluate('location.hash')
        left = await page.evaluate(LEFTOVERS)
        live = [f for f in frames if f['on']]
        span = (live[-1]['t'] - live[0]['t']) if live else 0
        curtain = any(f['curtain'] != 'none' for f in live)
        # the flying mark's last box, against the chapter's own mark at rest
        land = next((f['box'] for f in reversed(live) if f['box']), None)
        miss = max(abs(land['x'] - rest['mark']['l']), abs(land['y'] - rest['mark']['t']), abs(land['width'] - rest['mark']['w'])) if land else None
        if width < 900:
            # touch: a tap names an exact destination, so the card goes straight to its chapter (no transition)
            ok = not live and state['req'] == n and state['pres'] == n and hash_ == f'#journey-{key}' and rest['text'] >= 0.99 and rest['markOpacity'] >= 0.99 and left == [False, False, 0]
            run.check(f'hand-off {lang} {width} card {key} (touch): straight to the chapter, at rest', ok, f'transition frames {len(live)}, state {state}, hash {hash_}, text {rest["text"]}, mark {rest["markOpacity"]}, leftovers {left}')
            await context.close()
            continue
        ok = (live and span < 1100 and not curtain and state['req'] == n and state['pres'] == n and hash_ == f'#journey-{key}'
              and rest['text'] >= 0.99 and rest['markOpacity'] >= 0.99 and left == [False, False, 0] and (miss is None or miss <= 4))
        run.check(f'hand-off {lang} {width} card {key}: one shared mark into the chapter, no curtain ({span:.0f} ms' + (f', mark lands within {miss:.0f} px)' if miss is not None else ')'), ok,
                  f'frames {len(live)}, span {span:.0f}, curtain {curtain}, state {state}, hash {hash_}, text {rest["text"]}, mark {rest["markOpacity"]}, leftovers {left}, miss {miss}', ms=round(span))
        if width == 1600 and lang == 'en':
            # Back returns to the cards, with nothing of the hand-off left on screen
            await page.go_back(); await page.wait_for_timeout(1800)
            back = await page.evaluate("[location.hash, Math.round(scrollY), (() => { const r = document.querySelector('[data-journey-cover]').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight * 0.25 && r.bottom > innerHeight * 0.5; })()]")
            run.check('hand-off then Back: the cards again, at the top', back[0] == '' and back[1] <= 2 and back[2], f'got {back}')
        await context.close()
    # repeated clicks, and a second card clicked mid-way: the first hand-off finishes, once
    context, page = await run.open(browser, '/experience', 1600, 1000, wait=2800)
    await page.evaluate(HANDOFF_PROBE)
    await page.evaluate("(() => { const a = document.querySelector('[data-cover-to=sdaia]'), b = document.querySelector('[data-cover-to=ammn]'); a.click(); a.click(); b.click(); })()")
    await page.wait_for_timeout(1800)
    state = await page.evaluate(STATE); hash_ = await page.evaluate('location.hash'); left = await page.evaluate(LEFTOVERS)
    frames = await page.evaluate('window.__h')
    starts = sum(1 for a, b in zip(frames, frames[1:]) if b['on'] and not a['on'])
    run.check('hand-off: clicks on the same and another card mid-way change nothing, one hand-off', state['req'] == 2 and state['pres'] == 2 and hash_ == '#journey-sdaia' and left == [False, False, 0] and starts <= 1, f'state {state}, hash {hash_}, leftovers {left}, starts {starts}')
    await context.close()
    # a key during the hand-off cuts it short: the chapter at once, nothing left behind
    context, page = await run.open(browser, '/experience', 1600, 1000, wait=2800)
    await page.click('[data-cover-to=moe]'); await page.wait_for_timeout(120)
    await page.keyboard.press('Shift'); await page.wait_for_timeout(300)
    on = await page.evaluate("document.documentElement.hasAttribute('data-handoff')")
    await page.wait_for_timeout(1200)
    state = await page.evaluate(STATE); left = await page.evaluate(LEFTOVERS)
    run.check('hand-off: a key cuts it short, on the chapter, nothing left behind', not on and state['req'] == 1 and state['pres'] == 1 and left == [False, False, 0], f'still on {on}, state {state}, leftovers {left}')
    await context.close()
    # reduced motion: no transition, the chapter at once
    context, page = await run.open(browser, '/experience', 1600, 1000, motion='reduce', wait=1500)
    await page.click('[data-cover-to=tuwaiq]'); await page.wait_for_timeout(600)
    info = await page.evaluate("[location.hash, (() => { const r = document.querySelector('#journey-tuwaiq').getBoundingClientRect(); return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; })(), document.documentElement.hasAttribute('data-handoff')]")
    run.check('hand-off, reduced motion: straight to the chapter, no transition', info[0] == '#journey-tuwaiq' and info[1] and not info[2], f'got {info}')
    await context.close()


async def certificate(browser, run):
    for width, height in ((1600, 1000), (390, 844)):
        phone = width < 900
        for lang in ('en', 'ar'):
            context, page = await run.open(browser, ('/ar' if lang == 'ar' else '') + '/experience', width, height)
            await to_chapter(page, 'tuwaiq', phone)
            thumb = await page.evaluate("document.querySelector('#journey-tuwaiq .credential-art').getBoundingClientRect().width")
            run.check(f'certificate {lang} {width}: thumbnail {thumb:.0f} px', thumb >= (240 if not phone else 130), f'{thumb:.0f} px', px=round(thumb))
            # the whole card is the link: a click on its caption (not the picture) opens the certificate
            caption = page.locator('#journey-tuwaiq .journey-artifact-caption')
            await caption.scroll_into_view_if_needed(); await page.wait_for_timeout(300)
            kept = await page.evaluate('scrollY')
            await caption.click(); await page.wait_for_timeout(500)
            info = await page.evaluate("[document.querySelector('.journey-viewer').open, document.querySelector('.journey-viewer figcaption').textContent]")
            run.check(f'certificate {lang} {width}: a click anywhere on the card opens it, with title, issuer and date', info[0] and ('2026' in info[1]) and ('Tuwaiq' in info[1] or 'طويق' in info[1]), f'got {info}')
            await run.shot(page, f'certificate-{lang}-{width}-open')
            await page.click('[data-viewer-zoom]'); await page.wait_for_timeout(300)
            zoomed = await page.evaluate("[document.querySelector('.journey-viewer').classList.contains('is-zoomed'), document.querySelector('[data-viewer-zoom]').getAttribute('aria-pressed'), document.querySelector('.journey-viewer img').getBoundingClientRect().width]")
            run.check(f'certificate {lang} {width}: zoom shows it at its own size', zoomed[0] and zoomed[1] == 'true' and zoomed[2] >= 899, f'got {zoomed}')
            await page.keyboard.press('Escape'); await page.wait_for_timeout(500)
            after = await page.evaluate("[document.querySelector('.journey-viewer').open, document.activeElement?.classList.contains('journey-artifact'), scrollY]")
            run.check(f'certificate {lang} {width}: Escape closes it, focus back on the card, page where it was', not after[0] and after[1] and abs(after[2] - kept) <= 2, f'got {after}, kept {kept}')
            # keyboard: Enter on the focused card opens it again
            await page.keyboard.press('Enter'); await page.wait_for_timeout(500)
            again = await page.evaluate("document.querySelector('.journey-viewer').open")
            await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
            run.check(f'certificate {lang} {width}: keyboard Enter opens it', again, 'did not open')
            await context.close()


async def projects(browser, run):
    for lang in ('en', 'ar'):
        prefix = '/ar' if lang == 'ar' else ''
        context, page = await run.open(browser, prefix + '/experience', 1600, 1000)
        await to_chapter(page, 'ammn', False)
        before = await page.evaluate("[document.getElementById('projects').classList.contains('is-bridged'), getComputedStyle(document.getElementById('projects')).getPropertyValue('--work-in')]")
        await page.keyboard.press('PageDown'); await page.wait_for_timeout(2200)
        after = await page.evaluate("getComputedStyle(document.getElementById('projects')).getPropertyValue('--work-in')")
        run.check(f'projects {lang}: the sheet from AMMN to Projects runs 0 to 1 with the page', before[0] and float(before[1] or 1) <= 0.05 and float(after or 0) >= 0.99, f'at AMMN {before}, on Projects {after}')
        top = await page.evaluate("Math.round(document.getElementById('projects').getBoundingClientRect().top)")
        bar_off = await page.evaluate("(() => { const b = document.querySelector('.journey-nav').getBoundingClientRect(); return b.bottom <= 1 || b.top >= innerHeight - 1; })()")
        run.check(f'projects {lang}: AMMN then one step lands on Projects, the journey bar gone', abs(top) <= 2 and bar_off, f'top {top}, bar off {bar_off}')
        await run.shot(page, f'projects-{lang}-1600')
        # the projects carousel (React island, src/components/ui/carousel-squeeze.tsx): woken in view
        await page.wait_for_function("document.querySelectorAll('#projects .sq-panel').length === 3 && !document.querySelector('#projects astro-island[ssr]')", timeout=8000)
        OPEN = "[...document.querySelectorAll('#projects .sq-panel')].findIndex(p => p.getAttribute('aria-selected') === 'true')"
        WIDTHS = "[...document.querySelectorAll('#projects .sq-panel')].map(p => Math.round(p.getBoundingClientRect().width))"
        first = await page.evaluate(f"[{OPEN}, {WIDTHS}]")
        run.check(f'projects {lang}: the carousel wakes with the first project open and widest', first[0] == 0 and first[1][0] > 2 * max(first[1][1:]), f'got {first}')
        # a closed panel opens on click, its copy and link shown, the others hidden from tab order
        await page.click('#projects .sq-panel >> nth=1'); await page.wait_for_timeout(1300)
        state = await page.evaluate(f"""[{OPEN}, {WIDTHS}, [...document.querySelectorAll('#projects .sq-text')].map(t => t.hasAttribute('data-shown')),
          [...document.querySelectorAll('#projects .sq-action')].map(a => a.tabIndex)]""")
        run.check(f'projects {lang}: a panel opens on click, with its copy and link', state[0] == 1 and state[1][1] > 2 * max(state[1][0], state[1][2]) and state[2] == [False, True, False] and state[3] == [-1, 0, -1], f'got {state}')
        # the arrows step on, the arrow keys step back (mirrored in Arabic), no error
        before_errors = len(run.errors)
        await page.click('#projects .sq-arrow:not([data-back])'); await page.wait_for_timeout(400)
        arrowed = await page.evaluate(OPEN)
        await page.focus('#projects .sq-panel[aria-selected="true"]'); await page.keyboard.press('ArrowLeft' if lang == 'en' else 'ArrowRight'); await page.wait_for_timeout(400)
        keyed = await page.evaluate(f"[{OPEN}, document.activeElement.getAttribute('aria-selected')]")
        run.check(f'projects {lang}: the arrow steps on and the arrow keys step back', arrowed == 2 and keyed == [1, 'true'] and len(run.errors) == before_errors, f'arrow {arrowed}, key {keyed}, errors {run.errors[before_errors:]}')
        links = await page.evaluate("[...document.querySelectorAll('#projects .sq-action')].map(a => a.getAttribute('href'))")
        statuses = []
        for href in links:
            response = await page.request.get(BASE + href)
            statuses.append(response.status)
        run.check(f'projects {lang}: every project page answers ({len(links)} projects)', len(links) == 3 and all(s == 200 for s in statuses), f'{list(zip(links, statuses))}')
        # a project page and back: Projects again, the journey quiet
        await page.click('#projects .sq-text[data-shown] .sq-action'); await page.wait_for_timeout(1800)
        url = page.url
        await page.go_back(); await page.wait_for_timeout(2200)
        state = await page.evaluate("[Math.round(document.getElementById('projects').getBoundingClientRect().top), location.pathname]")
        run.check(f'projects {lang}: a project page and back returns to Projects', '/work/waf' in url and abs(state[0]) <= 40 and state[1].endswith('/experience'), f'went to {url}, back at {state}')
        # Back to the journey: the last world again, at rest
        await page.click('#projects .track-back'); await page.wait_for_timeout(2600)
        state = await page.evaluate(STATE)
        run.check(f'projects {lang}: Back to the journey opens AMMN at rest', state['req'] == 4 and state['pres'] == 4, f'state {state}')
        await context.close()


async def reload_and_language(browser, run):
    context, page = await run.open(browser, '/experience#journey-sdaia', 1600, 1000, wait=3000)
    state = await page.evaluate(STATE)
    r = await page.evaluate(REST, 'sdaia')
    run.check('reload on a chapter opens it at rest', state['req'] == 2 and state['pres'] == 2 and r['text'] >= 0.99, f'state {state} text {r["text"]}')
    href = await page.evaluate("document.querySelector('.journey-nav .journey-language').href")
    await page.goto(href); await page.wait_for_timeout(3000)
    state = await page.evaluate(STATE)
    lang = await page.evaluate('document.documentElement.lang')
    run.check('the bar language link opens the other language on the same chapter', lang == 'ar' and state['req'] == 2 and state['pres'] == 2, f'lang {lang} state {state}')
    await context.close()


async def keyboard_into_chapter(browser, run):
    context, page = await run.open(browser, '/experience', 1600, 1000)
    await to_chapter(page, 'sdaia', False)
    await page.evaluate("document.querySelector('#journey-tuwaiq .journey-artifact').focus()"); await page.wait_for_timeout(2600)
    state = await page.evaluate(STATE)
    run.check('keyboard focus on a chapter off screen brings that chapter in', state['req'] == 3 and state['pres'] == 3, f'state {state}')
    await context.close()


# Phones: the text never waits for the scene. From AMMN straight to SDAIA's reading block (the
# 2026-12-13 iPhone diagnosis, 402 x 740 at 3x): in every frame while the scene catches up, the
# visible text is opaque and a tap on its heading reaches it. WebKit too, when installed.
TEXT_FRAMES = """k => new Promise(done => {
  document.querySelector('#journey-' + k + ' .journey-copy').scrollIntoView({ behavior: 'instant' });
  const out = [];
  const f = () => {
    const c = document.querySelector('#journey-' + k + ' .journey-copy'), h = c.querySelector('h2').getBoundingClientRect(), r = c.getBoundingClientRect();
    const hit = document.elementFromPoint(h.left + 10, h.top + h.height / 2);
    out.push({ opacity: +getComputedStyle(c).opacity, events: getComputedStyle(c).pointerEvents, hit: !!hit && c.contains(hit), seen: Math.round(Math.min(innerHeight, r.bottom) - Math.max(0, r.top)), presented: +document.querySelector('[data-journey]').dataset.presented });
    if (out.length < 12) requestAnimationFrame(f); else done(out);
  };
  requestAnimationFrame(f);
})"""


async def touch_reading(browser, run, p):
    engines = [('chromium', browser)]
    try:
        engines.append(('webkit', await p.webkit.launch()))
    except Exception:
        print('  (WebKit not installed: Chromium only)')
    for engine, b in engines:
        for lang in ('en', 'ar'):
            context = await b.new_context(viewport={'width': 402, 'height': 740}, is_mobile=engine == 'chromium', has_touch=True, device_scale_factor=3)
            page = await context.new_page()
            page.on('pageerror', lambda error: run.errors.append(f'touch experience {engine}: {error}'))
            await page.goto(BASE + ('/ar' if lang == 'ar' else '') + '/experience'); await page.wait_for_timeout(2500)
            for start, goal in (('ammn', 'sdaia'), ('moe', 'ammn'), ('sdaia', 'moe')):
                await page.evaluate(f"document.querySelector('#journey-{start} .journey-copy').scrollIntoView({{behavior:'instant'}})"); await page.wait_for_timeout(2200)
                frames = await page.evaluate(TEXT_FRAMES, goal)
                bad = [f for f in frames if f['seen'] > 0 and (f['opacity'] < 0.99 or f['events'] == 'none' or not f['hit'])]
                lag = sum(1 for f in frames if f['presented'] != KEYS.index(goal) + 1)
                run.check(f'touch {engine} {lang} {start} to {goal}: text readable and tappable in every frame ({lag} of {len(frames)} frames with the scene still elsewhere)', not bad, f'bad frames {bad[:2]}')
            # Projects: readable and tappable from its first lines (snapping off for the measurement only)
            await page.evaluate("document.documentElement.style.setProperty('scroll-snap-type', 'none', 'important'); scrollTo({ top: document.getElementById('projects').getBoundingClientRect().top + scrollY - innerHeight * 0.6, behavior: 'instant' })")
            await page.wait_for_timeout(150)
            proj = await page.evaluate("(() => { const f = document.querySelector('#projects .project-track-frame'), h = document.querySelector('#projects .track-title h2').getBoundingClientRect(); const hit = document.elementFromPoint(h.left + 10, h.top + h.height / 2); return [+getComputedStyle(f).opacity, !!hit && f.contains(hit), Math.round(h.top)]; })()")
            run.check(f'touch {engine} {lang}: Projects readable and tappable from its first lines', proj[0] >= 0.99 and proj[1], f'got {proj}')
            await context.close()
        if engine == 'webkit': await b.close()


PAGES = [
    route for route in json.loads(subprocess.check_output(['node', 'tools/list-routes.mjs'], cwd=ROOT))
    if route != '/ar' and not route.startswith('/ar/')
]


async def regression(browser, run):
    for path in PAGES:
        for prefix in ('', '/ar'):
            address = (prefix + path) if path != '/' else (prefix or '/')
            for width, height in ((1600, 1000), (390, 844)):
                context, page = await run.open(browser, address, width, height, wait=1800)
                before = len(run.errors)
                status = await page.evaluate("document.title.length > 0")
                ox = await page.evaluate("document.documentElement.scrollWidth - innerWidth")
                await page.evaluate("window.scrollTo(0, document.body.scrollHeight / 2)"); await page.wait_for_timeout(500)
                ox = max(ox, await page.evaluate("document.documentElement.scrollWidth - innerWidth"))
                if width == 390: await run.shot(page, f"page{address.replace('/', '-') or '-home'}-{width}")
                errors = run.errors[before:]
                run.check(f'page {address} {width}: loads, no script errors, nothing sideways', status and ox <= 0 and not errors, f'sideways {ox}, errors {errors[:2]}')
                await context.close()
    # the welcome intro still plays on a fresh visit to the home page
    context, page = await run.open(browser, '/', 1600, 1000, wait=300)
    welcome = await page.evaluate("document.documentElement.hasAttribute('data-welcome') || !!document.querySelector('.welcome-screen:not([hidden])')")
    run.check('home: the welcome intro starts on a fresh visit', welcome, 'no welcome')
    await context.close()
    # the header language switch on another page
    context, page = await run.open(browser, '/about', 1600, 1000)
    href = await page.evaluate("document.querySelector('.masthead .language-link').getAttribute('href')")
    run.check('about: the header language link leads to the Arabic page', href.startswith('/ar/about'), f'href {href}')
    await context.close()


GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--label', default='layout')
    parser.add_argument('--gpu', action='store_true', help="render on this machine's GPU instead of SwiftShader (timings closer to a real browser)")
    parser.add_argument('--base', default='', help='test a running site (e.g. staging) instead of starting the local worker')
    parser.add_argument('--only', default='', help='comma list: layout,touch,resize,load,bar,handoff,certificate,projects,reload,keyboard,regression')
    args = parser.parse_args()
    only = set(filter(None, args.only.split(',')))
    want = lambda name: not only or name in only
    run = Run(args.label)
    global BASE
    if args.base:
        BASE = args.base.rstrip('/')
    server = None if args.base else subprocess.Popen(['node', str(ROOT / 'tools' / 'serve-worker.mjs'), str(PORT)], stdout=subprocess.PIPE, text=True)
    try:
        if server:
            server.stdout.readline()
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=GPU if args.gpu else GL)
            if want('layout'):
                for lang in ('en', 'ar'):
                    for width, height in [(1920, 1080), (1600, 1000), (1440, 900), (1366, 640), (1280, 800), (1024, 768)] + PHONES:
                        print(f'\nlayout {lang} {width}x{height}')
                        await layout(browser, run, lang, width, height)
            if want('touch'):
                print('\ntouch')
                await touch_reading(browser, run, p)
            for name, job in (('resize', resize), ('load', load_shift), ('bar', bar), ('handoff', hand_off), ('certificate', certificate),
                              ('projects', projects), ('reload', reload_and_language), ('keyboard', keyboard_into_chapter), ('regression', regression)):
                if want(name):
                    print(f'\n{name}')
                    await job(browser, run)
            await browser.close()
    finally:
        if server:
            server.terminate()
    run.check('no script errors on the Experience page', not [e for e in run.errors if 'experience' in e], '; '.join(run.errors[:3]))
    failed = [r for r in run.results if not r['ok']]
    print(f"\n{len(run.results) - len(failed)} passed, {len(failed)} failed  (label: {args.label})")
    (EVIDENCE / args.label / 'results.json').write_text(json.dumps(run.results, indent=1, ensure_ascii=False), encoding='utf-8')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    asyncio.run(main())
