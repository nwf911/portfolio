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
import argparse, asyncio, json, subprocess, sys, time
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
  const menu = document.querySelector('.menu-toggle');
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
    band, nav: navBox, menu: menu.hidden ? null : box(menu),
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
        if overlap(r['mark'], r['menu'], 2): problems.append('mark under the menu button')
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
        # the way back to the opening screen
        await page.evaluate("document.querySelector('.journey-nav-intro a').click()"); await page.wait_for_timeout(2400)
        top = await page.evaluate("[scrollY, location.hash]")
        run.check(f'bar {width}: intro goes back to the opening screen', top[0] <= 2 and top[1] == '', f'got {top}')
        await context.close()
    # the menu opens and closes over the journey
    context, page = await run.open(browser, '/experience', 390, 844)
    await to_chapter(page, 'moe', True)
    await page.click('.menu-toggle'); await page.wait_for_timeout(500)
    opened = await page.evaluate("document.querySelector('#site-menu').open")
    await page.keyboard.press('Escape'); await page.wait_for_timeout(700)
    closed = await page.evaluate("!document.querySelector('#site-menu').open")
    run.check('menu opens and closes over the journey', opened and closed, f'open {opened} closed {closed}')
    await context.close()


async def hand_off(browser, run):
    for width, height, lang, key in ((1600, 1000, 'en', 'tuwaiq'), (1600, 1000, 'ar', 'ammn'), (390, 844, 'ar', 'sdaia'), (390, 844, 'en', 'moe')):
        context, page = await run.open(browser, ('/ar' if lang == 'ar' else '') + '/experience', width, height, wait=2800)
        await page.evaluate("""() => { window.__h = []; const loop = t => { const layer = document.querySelector('.journey-handoff');
            const img = layer?.querySelector('img'); window.__h.push({ t, layer: !!layer, o: layer ? +getComputedStyle(layer).opacity : 0, img: img ? img.getBoundingClientRect().toJSON() : null });
            if (window.__h.length < 80) requestAnimationFrame(loop); }; requestAnimationFrame(loop); }""")
        began = time.monotonic()
        await page.click(f'[data-cover-to={key}]')
        await page.wait_for_timeout(1600)
        frames = await page.evaluate('window.__h')
        n = KEYS.index(key) + 1
        rest = await page.evaluate(REST, key)
        state = await page.evaluate(STATE)
        hash_ = await page.evaluate('location.hash')
        live = [f for f in frames if f['layer']]
        span = (live[-1]['t'] - live[0]['t']) if live else 0
        # the travelling mark's last place before the fade, against the chapter's own mark
        land = next((f['img'] for f in reversed(live) if f['img'] and f['o'] > 0.95), None)
        miss = max(abs(land['x'] - rest['mark']['l']), abs(land['y'] - rest['mark']['t']), abs(land['width'] - rest['mark']['w'])) if land else 99
        ok = live and span < 1100 and state['req'] == n and state['pres'] == n and hash_ == f'#journey-{key}' and rest['text'] >= 0.99 and rest['markOpacity'] >= 0.99 and not frames[-1]['layer'] and miss <= 4
        run.check(f'hand-off {lang} {width} card {key}: one picture into the chapter ({span:.0f} ms, mark lands within {miss:.0f} px)', ok,
                  f'frames {len(live)}, span {span:.0f}, state {state}, hash {hash_}, text {rest["text"]}, mark {rest["markOpacity"]}, miss {miss:.1f}', ms=round(span))
        await context.close()


async def certificate(browser, run):
    for width, height in ((1600, 1000), (390, 844)):
        phone = width < 900
        for lang in ('en', 'ar'):
            context, page = await run.open(browser, ('/ar' if lang == 'ar' else '') + '/experience', width, height)
            await to_chapter(page, 'tuwaiq', phone)
            thumb = await page.evaluate("document.querySelector('#journey-tuwaiq .credential-art').getBoundingClientRect().width")
            run.check(f'certificate {lang} {width}: thumbnail {thumb:.0f} px', thumb >= (240 if not phone else 130), f'{thumb:.0f} px', px=round(thumb))
            kept = await page.evaluate('scrollY')
            # the whole card is the link: a click on its title opens the certificate
            await page.click('#journey-tuwaiq .journey-artifact strong'); await page.wait_for_timeout(500)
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
        await page.keyboard.press('PageDown'); await page.wait_for_timeout(2200)
        top = await page.evaluate("Math.round(document.getElementById('projects').getBoundingClientRect().top)")
        bar_off = await page.evaluate("(() => { const b = document.querySelector('.journey-nav').getBoundingClientRect(); return b.bottom <= 1 || b.top >= innerHeight - 1; })()")
        run.check(f'projects {lang}: AMMN then one step lands on Projects, the journey bar gone', abs(top) <= 2 and bar_off, f'top {top}, bar off {bar_off}')
        await run.shot(page, f'projects-{lang}-1600')
        # index mode and back to exhibition
        await page.evaluate("document.querySelector('[data-track-mode=index]').click()"); await page.wait_for_timeout(700)
        mode = await page.evaluate("document.getElementById('projects').dataset.mode")
        await page.evaluate("document.querySelector('[data-track-mode=exhibition]').click()"); await page.wait_for_timeout(700)
        back = await page.evaluate("document.getElementById('projects').dataset.mode")
        run.check(f'projects {lang}: index mode and back to exhibition', mode == 'index' and back == 'exhibition', f'{mode} then {back}')
        links = await page.evaluate("[...document.querySelectorAll('#projects .track-explore')].map(a => a.getAttribute('href'))")
        statuses = []
        for href in links:
            response = await page.request.get(BASE + href)
            statuses.append(response.status)
        run.check(f'projects {lang}: every project page answers ({len(links)} projects)', links and all(s == 200 for s in statuses), f'{list(zip(links, statuses))}')
        # a project page and back: Projects again, the journey quiet
        await page.evaluate("document.querySelector('#projects .track-explore').click()"); await page.wait_for_timeout(1800)
        url = page.url
        await page.go_back(); await page.wait_for_timeout(2200)
        state = await page.evaluate("[Math.round(document.getElementById('projects').getBoundingClientRect().top), location.pathname]")
        run.check(f'projects {lang}: a project page and back returns to Projects', '/work/' in url and abs(state[0]) <= 40 and state[1].endswith('/experience'), f'went to {url}, back at {state}')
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


PAGES = ['/', '/about', '/experience', '/certificates', '/contact', '/education', '/courses', '/work/athar', '/work/waf', '/work/wordloop']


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


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--label', default='layout')
    parser.add_argument('--only', default='', help='comma list: layout,resize,load,bar,handoff,certificate,projects,reload,keyboard,regression')
    args = parser.parse_args()
    only = set(filter(None, args.only.split(',')))
    want = lambda name: not only or name in only
    run = Run(args.label)
    server = subprocess.Popen(['node', str(ROOT / 'tools' / 'serve-worker.mjs'), str(PORT)], stdout=subprocess.PIPE, text=True)
    try:
        server.stdout.readline()
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=GL)
            if want('layout'):
                for lang in ('en', 'ar'):
                    for width, height in [(1600, 1000), (1366, 640)] + PHONES:
                        print(f'\nlayout {lang} {width}x{height}')
                        await layout(browser, run, lang, width, height)
            for name, job in (('resize', resize), ('load', load_shift), ('bar', bar), ('handoff', hand_off), ('certificate', certificate),
                              ('projects', projects), ('reload', reload_and_language), ('keyboard', keyboard_into_chapter), ('regression', regression)):
                if want(name):
                    print(f'\n{name}')
                    await job(browser, run)
            await browser.close()
    finally:
        server.terminate()
    run.check('no script errors on the Experience page', not [e for e in run.errors if 'experience' in e], '; '.join(run.errors[:3]))
    failed = [r for r in run.results if not r['ok']]
    print(f"\n{len(run.results) - len(failed)} passed, {len(failed)} failed  (label: {args.label})")
    (EVIDENCE / args.label / 'results.json').write_text(json.dumps(run.results, indent=1, ensure_ascii=False), encoding='utf-8')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    asyncio.run(main())
