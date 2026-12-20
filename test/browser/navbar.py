"""Browser tests for the floating navigation island (styles/site/03-header.css, public/js/site.js).

  entry        on screen and centred from the first frame, on every page, both languages, two widths;
               the old header is gone and the header keeps its height (the journey's snap point)
  states       compact (icons, current page marked) and expanded (labels) on a wide screen with a mouse
  motion       expansion, collapse and an interruption sampled frame by frame: timing, overshoot,
               centring, icons never resized, labels never scaled, no jump when reversed
  rapid hover  in and out faster than the motion: always ends where the pointer is, nothing left running
  keyboard     opens on focus, never shuts while tabbing, Escape shuts it and keeps focus, Tab reopens,
               leaving shuts it
  outside      a press outside the island shuts it
  touch        phones and touch screens: compact island, the menu dialog holds the words
  routes       every page marks the right destination (project pages mark Experience & Projects)
  destinations the island and the menu list the same five places, each one loads
  reduced      with reduced motion the island changes at once, nothing animates
  small        320 px and up: nothing clipped, nothing sideways, targets large enough
  resize/zoom  shrinking the window or zooming in drops the in-place labels for the menu
  history      back and forward land compact with the right page marked
  dock         past the top it shrinks to a circle and rolls to where reading starts (left in English,
               right in Arabic) and stays there; pressed (or Enter) it opens into the bar in place,
               a press outside or Escape folds it back; the top of the page brings it back centred;
               the roll is continuous, reduced motion docks at once
  language     the island's language link switches and keeps the reading position
  shifts       no layout shift while a page loads
  errors       no script errors anywhere

Run from the repository root after `node build.mjs`:

    python test/browser/navbar.py [--shots DIR] [--engines chromium,firefox,webkit]

Exit code 1 if any check fails.
"""
import argparse, asyncio, json, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
DESTINATIONS = ['/', '/about', '/experience', '/certificates', '/contact']


def group(route):
    """The destination a page belongs to, by the rule in templates/layout.mjs."""
    path = route[3:] if route.startswith('/ar/') else ('/' if route == '/ar' else route)
    if path.startswith('/work/'): return '/experience'
    return path


def prefix(route):
    return '/ar' if route == '/ar' or route.startswith('/ar/') else ''


class Run:
    def __init__(self, base, shots):
        self.base, self.shots, self.passed, self.failed, self.errors = base, shots, 0, [], []

    def check(self, name, ok, detail=''):
        if ok: self.passed += 1
        else:
            self.failed.append(f'{name}: {detail}')
            print(f'FAIL {name}: {detail}', flush=True)

    async def open(self, browser, path, width=1440, height=900, touch=False, motion='no-preference'):
        context = await browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch,
                                            is_mobile=touch and browser.browser_type.name != 'firefox',
                                            reduced_motion=motion)
        page = await context.new_page()
        page.on('pageerror', lambda error: self.errors.append(f'{path} {width}: {error}'))
        page.on('console', lambda message: message.type == 'error' and self.errors.append(f'{path} {width}: {message.text}'))
        await page.goto(self.base + path)
        # the home page's welcome words play first on a fresh visit
        await page.wait_for_function("() => document.querySelector('[data-nav-island]')?.hasAttribute('data-ready') && !document.documentElement.hasAttribute('data-welcome')", timeout=15000)
        return context, page

    async def shot(self, page, name, full=False):
        if not self.shots: return
        Path(self.shots).mkdir(parents=True, exist_ok=True)
        size = page.viewport_size
        before = len(self.errors)
        # caret='initial': hiding the caret injects a style, which the site's CSP refuses in WebKit
        await page.screenshot(path=f'{self.shots}/{name}.png', full_page=False, caret='initial',
                              clip=None if full else {'x': 0, 'y': 0, 'width': size['width'], 'height': 140})
        # Playwright styles the page for a screenshot; WebKit reports the site's CSP refusing it
        self.errors[before:] = [e for e in self.errors[before:] if 'Refused to apply a stylesheet' not in e]


ISLAND = r"""() => {
  const island = document.querySelector('[data-nav-island]'), r = island.getBoundingClientRect();
  const labels = [...island.querySelectorAll('.nav-island-label')];
  const links = [...island.querySelectorAll('.nav-island-link')];
  const shown = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0; };
  const toggle = island.querySelector('.menu-toggle'), language = island.querySelector('.nav-island-language');
  return {
    state: island.dataset.state, dock: island.dataset.dock || '', l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height,
    centre: r.left + r.width / 2, vw: document.documentElement.clientWidth, vh: innerHeight,
    opacity: +getComputedStyle(island).opacity, position: getComputedStyle(island).position,
    labels: labels.map(l => l.getBoundingClientRect().width), natural: labels.map(l => l.firstElementChild.getBoundingClientRect().width),
    text: labels.map(l => +getComputedStyle(l.firstElementChild).opacity),
    names: links.map(a => a.textContent.trim()), hrefs: links.map(a => a.getAttribute('href')),
    current: links.filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('href')),
    pill: links.map(a => +getComputedStyle(a.querySelector('.nav-island-pill')).opacity),
    targets: [...island.querySelectorAll('a, button')].filter(shown).map(e => { const b = e.getBoundingClientRect(); return [b.width, b.height]; }),
    clipped: [...island.querySelectorAll('a, button')].filter(shown).some(e => { const b = e.getBoundingClientRect(); return b.left < r.left - .5 || b.right > r.right + .5; }),
    toggle: shown(toggle), language: !!language && shown(language),
    animations: island.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length,
    focus: island.contains(document.activeElement) ? document.activeElement.className || document.activeElement.tagName : null,
    expandedAttr: island.querySelector('.nav-island-dock').getAttribute('aria-expanded'),
    gutter: parseFloat(getComputedStyle(island).insetInlineStart),
    visible: [...island.children].filter(shown).map(e => e.className),
    overflow: document.documentElement.scrollWidth - innerWidth,
    oldHeader: !!document.querySelector('.masthead-links, .masthead-actions, .brand-home-label'),
    masthead: document.querySelector('.masthead').getBoundingClientRect().height,
  };
}"""

# Samples the island every frame for `ms`, after `act` has run in the page.
SAMPLE = r"""async ms => {
  const island = document.querySelector('[data-nav-island]');
  const labels = [...island.querySelectorAll('.nav-island-label')];
  const icons = [...island.querySelectorAll('.nav-island-link .nav-island-icon')];
  const frames = [], start = performance.now();
  await new Promise(done => { const step = now => {
    // what is on screen: a move draws the island clipped (clip-path inset, top right bottom left)
    const b = island.getBoundingClientRect(), clip = getComputedStyle(island).clipPath;
    const sides = clip.startsWith('inset') ? (clip.split('round')[0].match(/-?[\d.]+/g) || []).map(Number) : [];
    const right = sides[1] ?? sides[0] ?? 0, left = sides[3] ?? right;
    const r = { left: b.left + left, width: b.width - left - right };
    frames.push({ t: now - start, centre: r.left + r.width / 2, w: r.width,
      labels: labels.map(l => l.getBoundingClientRect().width),
      icons: icons.map(i => { const b = i.getBoundingClientRect(); return [b.width, b.height]; }),
      scale: labels.map(l => getComputedStyle(l.firstElementChild).transform) });
    if (now - start < ms) requestAnimationFrame(step); else done();
  }; requestAnimationFrame(step); });
  return frames;
}"""

SHIFTS = r"""() => new Promise(done => {
  let total = 0;
  new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) total += e.value; })
    .observe({ type: 'layout-shift', buffered: true });
  setTimeout(() => done(total), 300);
})"""


async def settled(page):
    """Waits out the close grace and any motion still running."""
    await page.wait_for_timeout(300)
    await page.wait_for_function("""() => {
      const bar = document.querySelector('[data-nav-island]');
      return !bar.classList.contains('is-morphing') &&
        !bar.getAnimations({ subtree: true }).some(a => a.pending || a.playState === 'running');
    }""", timeout=3000)


async def hover(page, inside=True):
    box = await page.locator('[data-nav-island]').bounding_box()
    if inside: await page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    else: await page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] + 220)


async def entry(browser, run, routes, engine):
    for width, height, touch in [(1440, 900, False), (390, 844, True)]:
        for route in routes:
            context, page = await run.open(browser, route, width, height, touch)
            s = await page.evaluate(ISLAND)
            tag = f'{engine} entry {route} {width}'
            problems = []
            if s['position'] != 'fixed' or s['opacity'] < 1: problems.append(f"position {s['position']} opacity {s['opacity']}")
            if s['t'] < 0 or s['b'] > 90: problems.append(f"top {s['t']} bottom {s['b']}")
            if abs(s['centre'] - s['vw'] / 2) > 1: problems.append(f"centre {s['centre']} of {s['vw']}")
            if s['l'] < 0 or s['r'] > s['vw']: problems.append(f"edges {s['l']} {s['r']}")
            if s['state'] != 'compact' or max(s['labels']) > .5: problems.append(f"not compact {s['state']} {s['labels']}")
            if s['oldHeader']: problems.append('old header shown')
            if s['overflow'] > 0: problems.append(f"sideways {s['overflow']}")
            if s['clipped']: problems.append('a control is clipped')
            if s['current'] != [prefix(route) + group(route) if group(route) != '/' else (prefix(route) or '/')]:
                problems.append(f"current {s['current']}")
            if s['current'] and s['pill'][s['hrefs'].index(s['current'][0])] < .99: problems.append('current page not marked')
            if s['toggle'] != (width < 900): problems.append(f"menu button shown {s['toggle']}")
            # the header keeps the height the page was laid out with (home: no room taken)
            home = group(route) == '/'
            if not home and abs(s['masthead'] - 70.4) > 1: problems.append(f"header height {s['masthead']}")
            shifts = await page.evaluate(SHIFTS)
            if shifts > 0.01: problems.append(f'layout shift {shifts:.3f}')
            run.check(tag, not problems, '; '.join(problems))
            await context.close()


async def states_and_motion(browser, run, engine):
    for lang in ['', '/ar']:
        context, page = await run.open(browser, lang + '/about')
        await run.shot(page, f'{engine}-desktop{lang.replace("/", "-")}-compact')
        before = await page.evaluate(ISLAND)
        frames_task = asyncio.ensure_future(page.evaluate(SAMPLE, 700))
        await page.wait_for_timeout(30)
        await hover(page)
        frames = await frames_task
        after = await page.evaluate(ISLAND)
        await run.shot(page, f'{engine}-desktop{lang.replace("/", "-")}-expanded')
        tag = f'{engine} states {lang or "/en"}'
        run.check(f'{tag}: hover expands', after['state'] == 'expanded' and all(abs(a - n) < 1 for a, n in zip(after['labels'], after['natural'])) and min(after['text']) > .99, f"{after['state']} {after['labels']} {after['natural']}")
        run.check(f'{tag}: expanded stays centred and on screen', abs(after['centre'] - after['vw'] / 2) <= 1 and after['l'] >= 0 and after['r'] <= after['vw'], f"{after['l']} {after['r']}")
        run.check(f'{tag}: names are words', all(after['names']) and len(after['names']) == 5, f"{after['names']}")
        # motion: from the first frame that moved to the last, about 420 ms; at most a few % past the end
        total = [sum(f['labels']) for f in frames]
        end = sum(after['natural'])
        moving = [f['t'] for f, a, b in zip(frames[1:], total, total[1:]) if abs(b - a) > .2]
        took = moving[-1] - moving[0] if moving else 0
        overshoot = (max(total) - end) / end if end else 0
        drift = max(abs(f['centre'] - before['vw'] / 2) for f in frames)
        icons = {tuple(round(v, 2) for v in i) for f in frames for i in f['icons']}
        scaled = {s for f in frames for s in f['scale']} - {'none'}
        precise = engine == 'chromium'  # headless Firefox and WebKit deliver frames and input irregularly
        if precise: run.check(f'{tag}: expansion takes about 420 ms', 300 <= took <= 480, f'{took:.0f} ms')
        run.check(f'{tag}: expansion overshoots gently (<= 4%)', 0 <= overshoot <= .04, f'{overshoot:.3%}')
        run.check(f'{tag}: centred in every frame', drift <= 1, f'drift {drift:.2f}px')
        run.check(f'{tag}: icons never resized', len(icons) == 1, f'{icons}')
        run.check(f'{tag}: labels never scaled', not scaled, f'{scaled}')
        # collapse
        frames_task = asyncio.ensure_future(page.evaluate(SAMPLE, 650))
        await page.wait_for_timeout(30)
        await hover(page, False)
        frames = await frames_task
        done = await page.evaluate(ISLAND)
        total = [sum(f['labels']) for f in frames]
        moving = [f['t'] for f, a, b in zip(frames[1:], total, total[1:]) if abs(b - a) > .2]
        took = moving[-1] - moving[0] if moving else 0
        run.check(f'{tag}: leaving collapses', done['state'] == 'compact' and max(done['labels']) < .5 and done['animations'] == 0, f"{done['state']} {done['labels']}")
        run.check(f'{tag}: collapse takes about 300 ms, never past compact', (not precise or 200 <= took <= 360) and min(total) >= -.01 and max(total) <= end + 1.5, f'{took:.0f} ms, {min(total)}..{max(total)}')
        # an interruption reverses from where it is, without a jump
        frames_task = asyncio.ensure_future(page.evaluate(SAMPLE, 900))
        await hover(page)
        await page.wait_for_timeout(40)  # with the 120 ms grace, the collapse starts mid-expansion
        await hover(page, False)
        frames = await frames_task
        total = [sum(f['labels']) for f in frames]
        jump = max((abs(b - a) for a, b in zip(total, total[1:])), default=0)
        peak = total.index(max(total))
        run.check(f'{tag}: an interrupted expansion reverses smoothly', 0 < peak < len(total) - 1 and (not precise or jump < end * .2) and total[-1] < .5, f'peak {max(total):.0f}/{end:.0f} jump {jump:.1f} last {total[-1]:.1f}')
        # and the other way: a collapse caught halfway opens again from where it is
        await hover(page)
        await page.wait_for_timeout(600)
        frames_task = asyncio.ensure_future(page.evaluate(SAMPLE, 1000))
        await hover(page, False)
        await page.wait_for_timeout(120 + 110)
        await hover(page)
        frames = await frames_task
        total = [sum(f['labels']) for f in frames]
        jump = max((abs(b - a) for a, b in zip(total, total[1:])), default=0)
        run.check(f'{tag}: an interrupted collapse reopens from where it is', (not precise or end * .1 < min(total)) and min(total) < end * .95 and (not precise or jump < end * .2) and abs(total[-1] - end) < 1.5, f'trough {min(total):.0f}/{end:.0f} jump {jump:.1f} last {total[-1]:.1f}')
        await context.close()


async def rapid(browser, run, engine):
    context, page = await run.open(browser, '/experience')
    for i in range(12):
        await hover(page, i % 2 == 0)
        await page.wait_for_timeout(35)
    await hover(page, False)
    await settled(page)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} rapid hover: ends compact, nothing running', s['state'] == 'compact' and max(s['labels']) < .5 and s['animations'] == 0, f"{s['state']} {s['labels']} {s['animations']}")
    for i in range(9):
        await hover(page, i % 2 == 0)
        await page.wait_for_timeout(25)
    await settled(page)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} rapid hover: ends expanded under the pointer', s['state'] == 'expanded' and all(abs(a - n) < 1 for a, n in zip(s['labels'], s['natural'])) and s['animations'] == 0, f"{s['state']} {s['labels']}")
    await context.close()


async def keyboard(browser, run, engine):
    for lang in ['', '/ar']:
        context, page = await run.open(browser, lang + '/about')
        tag = f'{engine} keyboard {lang or "/en"}'
        tab, back = 'Tab', 'Shift+Tab'
        if engine == 'webkit':
            # WebKit's Tab reaches only form controls (on Windows Option+Tab does not help), so here
            # the focus is placed and the rest of the walk is left to Chromium and Firefox.
            await page.focus('.nav-island-link[href$="/experience"]')
            await page.wait_for_timeout(520)
            s = await page.evaluate(ISLAND)
            run.check(f'{tag}: focus opens it', s['state'] == 'expanded' and s['focus'], f"{s['state']} {s['focus']}")
            await page.keyboard.press('Escape')
            await page.wait_for_timeout(450)
            s = await page.evaluate(ISLAND)
            run.check(f'{tag}: Escape shuts it and keeps focus', s['state'] == 'compact' and s['focus'], f"{s['state']} {s['focus']}")
            await page.keyboard.press('Enter')
            await page.wait_for_url('**/experience')
            run.check(f'{tag}: Enter on a link goes there', page.url.endswith('/experience'), page.url)
            await context.close()
            continue
        await page.mouse.move(5, 600)
        # Tab from the top: the skip link, then the island
        for _ in range(8):
            await page.keyboard.press(tab)
            if await page.evaluate("!!document.activeElement.closest('[data-nav-island]')"): break
        await page.wait_for_timeout(520)
        s = await page.evaluate(ISLAND)
        run.check(f'{tag}: focus opens it', s['state'] == 'expanded' and s['focus'], f"{s['state']} {s['focus']}")
        if lang == '': await run.shot(page, f'{engine}-desktop-keyboard')
        states = []
        for _ in range(6):  # through every link, quickly, with the pointer leaving on the way
            await page.keyboard.press(tab)
            await page.wait_for_timeout(60)
            states.append(await page.evaluate("[document.querySelector('[data-nav-island]').dataset.state, !!document.activeElement.closest('[data-nav-island]')]"))
            await hover(page, len(states) % 2 == 0)
        await page.mouse.move(5, 600)  # the pointer gone too: only the keyboard holds it open now
        inside = [s for s in states if s[1]]
        run.check(f'{tag}: never shuts while tabbing through', inside and all(s[0] == 'expanded' for s in inside), f'{states}')
        # back into it, then Escape
        await page.keyboard.press(back)
        if not await page.evaluate("!!document.activeElement.closest('[data-nav-island]')"): await page.keyboard.press(back)
        await page.wait_for_timeout(400)
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(450)
        s = await page.evaluate(ISLAND)
        run.check(f'{tag}: Escape shuts it and keeps focus', s['state'] == 'compact' and s['focus'], f"{s['state']} {s['focus']}")
        await page.keyboard.press(back)
        await page.wait_for_timeout(520)
        s = await page.evaluate(ISLAND)
        run.check(f'{tag}: the next step reopens it', s['state'] == 'expanded', s['state'])
        # leave it for the page
        for _ in range(8):
            await page.keyboard.press(tab)
            if not await page.evaluate("!!document.activeElement.closest('[data-nav-island]')"): break
        await page.wait_for_timeout(450)
        s = await page.evaluate(ISLAND)
        run.check(f'{tag}: leaving shuts it', s['state'] == 'compact' and not s['focus'], f"{s['state']} {s['focus']}")
        # Enter follows the link
        await page.focus('.nav-island-link[href$="/experience"]')
        await page.keyboard.press('Enter')
        await page.wait_for_url('**/experience')
        run.check(f'{tag}: Enter on a link goes there', page.url.endswith('/experience'), page.url)
        await context.close()


async def outside(browser, run, engine):
    context, page = await run.open(browser, '/contact')
    await hover(page)
    await page.wait_for_timeout(500)
    await page.focus('.nav-island-link[href="/about"]')
    await page.mouse.click(700, 600)
    await page.wait_for_timeout(450)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} outside: a press outside shuts it', s['state'] == 'compact', s['state'])
    await context.close()


async def touch(browser, run, engine):
    for width, height in [(390, 844), (1024, 768)]:
        for lang in ['', '/ar']:
            context, page = await run.open(browser, lang + '/certificates', width, height, True)
            tag = f'{engine} touch {width} {lang or "/en"}'
            await page.tap('.nav-island .brand', trial=True)
            await page.dispatch_event('[data-nav-island]', 'pointerenter', {'pointerType': 'touch'})
            await page.wait_for_timeout(450)
            s = await page.evaluate(ISLAND)
            run.check(f'{tag}: a touch does not open it in place', s['state'] == 'compact' and s['toggle'] and not s['language'], f"{s['state']} toggle {s['toggle']} language {s['language']}")
            if width == 390: await run.shot(page, f'{engine}-phone{lang.replace("/", "-")}-compact')
            await page.tap('.menu-toggle')
            await page.wait_for_timeout(600)
            menu = await page.evaluate("""() => { const d = document.querySelector('#site-menu');
              return { open: d.open, hrefs: [...d.querySelectorAll('nav a')].map(a => a.getAttribute('href')),
                       current: d.querySelector('nav a[aria-current]')?.getAttribute('href'), modal: d.matches(':modal'),
                       language: !!d.querySelector('.language-link') }; }""")
            want = [lang or '/'] + [lang + p for p in DESTINATIONS[1:]]
            run.check(f'{tag}: the menu is the native dialog with every place', menu['open'] and menu['modal'] and menu['hrefs'] == want and menu['current'] == lang + '/certificates' and menu['language'], f'{menu}')
            if width == 390: await run.shot(page, f'{engine}-phone{lang.replace("/", "-")}-menu', full=True)
            await page.keyboard.press('Escape')
            await page.wait_for_timeout(600)
            run.check(f'{tag}: Escape closes the menu', not await page.evaluate("document.querySelector('#site-menu').open"))
            # a tap on an island link is a plain link
            await page.tap('.nav-island-link[href$="/about"]')
            await page.wait_for_url('**/about')
            run.check(f'{tag}: a tapped icon goes to its page', page.url.endswith(lang + '/about'), page.url)
            await context.close()


async def routes_and_destinations(browser, run, routes, engine):
    context, page = await run.open(browser, '/')
    for lang in ['', '/ar']:
        await page.goto(run.base + (lang or '/'))
        want = [lang or '/'] + [lang + p for p in DESTINATIONS[1:]]
        s = await page.evaluate(ISLAND)
        menu = await page.evaluate("[...document.querySelectorAll('#site-menu nav a')].map(a => a.getAttribute('href'))")
        run.check(f'{engine} destinations {lang or "/en"}: island and menu list the same five places', s['hrefs'] == want and menu == want, f"{s['hrefs']} {menu}")
        labels = await page.evaluate("[...document.querySelectorAll('.nav-island-link')].map(a => [a.textContent.trim(), a.querySelector('.nav-island-label').textContent.trim()])")
        run.check(f'{engine} destinations {lang or "/en"}: each link is named by its label', all(a == b and a for a, b in labels), f'{labels}')
        for href in want:
            response = await page.request.get(run.base + href)
            run.check(f'{engine} destination {href} loads', response.status == 200, str(response.status))
    await context.close()


async def reduced(browser, run, engine):
    context, page = await run.open(browser, '/about', motion='reduce')
    await hover(page)
    await page.wait_for_timeout(40)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} reduced motion: opens at once, nothing animates', s['state'] == 'expanded' and s['animations'] == 0 and all(abs(a - n) < 1 for a, n in zip(s['labels'], s['natural'])), f"{s['state']} {s['animations']} {s['labels']}")
    await hover(page, False)
    await page.wait_for_timeout(200)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} reduced motion: shuts at once', s['state'] == 'compact' and max(s['labels']) < .5 and s['animations'] == 0, f"{s['state']} {s['labels']}")
    await context.close()


async def small(browser, run, engine):
    for width, height in [(320, 568), (360, 640), (375, 667), (430, 932)]:
        for route in ['/about', '/ar/certificates', '/ar']:
            context, page = await run.open(browser, route, width, height, True)
            s = await page.evaluate(ISLAND)
            problems = []
            if s['l'] < 0 or s['r'] > s['vw']: problems.append(f"edges {s['l']:.1f} {s['r']:.1f} of {s['vw']}")
            if s['clipped']: problems.append('a control is clipped')
            if s['overflow'] > 0: problems.append(f"sideways {s['overflow']}")
            if min(min(t) for t in s['targets']) < 38: problems.append(f"small target {s['targets']}")
            run.check(f'{engine} small {width} {route}', not problems, '; '.join(problems))
            await context.close()


async def resize_and_zoom(browser, run, engine):
    context, page = await run.open(browser, '/experience')
    await hover(page)
    await page.wait_for_timeout(500)
    await page.set_viewport_size({'width': 820, 'height': 900})
    await page.wait_for_timeout(300)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} resize: narrower than the in-place labels drops them for the menu', s['state'] == 'compact' and s['toggle'] and abs(s['centre'] - s['vw'] / 2) <= 1 and s['overflow'] <= 0, f"{s['state']} toggle {s['toggle']} centre {s['centre']}")
    await page.set_viewport_size({'width': 1440, 'height': 900})
    await page.wait_for_timeout(300)
    await hover(page, False); await hover(page)
    await page.wait_for_timeout(500)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} resize: wide again, it opens in place again', s['state'] == 'expanded' and not s['toggle'], f"{s['state']} {s['toggle']}")
    await context.close()
    # zoom: 200% on a 1440 px window is a 720 px layout at twice the pixels
    for lang in ['', '/ar']:
        context = await browser.new_context(viewport={'width': 720, 'height': 450}, device_scale_factor=2)
        page = await context.new_page()
        await page.goto(run.base + lang + '/about')
        await page.wait_for_function("() => document.querySelector('[data-nav-island]')?.hasAttribute('data-ready')")
        s = await page.evaluate(ISLAND)
        run.check(f'{engine} zoom 200% {lang or "/en"}: whole and on screen', s['l'] >= 0 and s['r'] <= s['vw'] and not s['clipped'] and s['overflow'] <= 0 and s['toggle'], f"{s['l']} {s['r']} toggle {s['toggle']}")
        # 400%: a 360 px layout
        await page.set_viewport_size({'width': 360, 'height': 225})
        await page.wait_for_timeout(200)
        s = await page.evaluate(ISLAND)
        run.check(f'{engine} zoom 400% {lang or "/en"}: whole and on screen', s['l'] >= 0 and s['r'] <= s['vw'] and not s['clipped'] and s['overflow'] <= 0, f"{s['l']} {s['r']}")
        await context.close()


async def history(browser, run, engine):
    context, page = await run.open(browser, '/about')
    await hover(page)
    await page.wait_for_timeout(450)
    await page.click('.nav-island-link[href="/experience"]')
    await page.wait_for_url('**/experience')
    await page.wait_for_timeout(600)
    await page.go_back()
    await page.wait_for_url('**/about')
    await page.wait_for_timeout(700)
    await page.mouse.move(5, 700)
    await page.wait_for_timeout(500)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} back: compact, About marked', s['state'] == 'compact' and s['current'] == ['/about'] and max(s['labels']) < .5, f"{s['state']} {s['current']} {s['labels']}")
    await page.go_forward()
    await page.wait_for_url('**/experience')
    await page.wait_for_timeout(700)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} forward: compact, Experience marked', s['state'] == 'compact' and s['current'] == ['/experience'], f"{s['state']} {s['current']}")
    await context.close()


async def dock(browser, run, engine):
    cases = [('/certificates', 1440, 900, False), ('/ar/about', 1440, 900, False), ('/about', 390, 844, True), ('/ar', 390, 844, True)]
    for route, width, height, touch in cases:
        name = f'{engine} dock {route} {width}'
        rtl = route.startswith('/ar')
        context, page = await run.open(browser, route, width, height, touch)
        top = await page.evaluate(ISLAND)
        run.check(f'{name}: centred at the top', top['dock'] == '' and abs(top['centre'] - top['vw'] / 2) < 1.5, f"{top['dock']} {top['centre']}")
        frames = None
        if engine == 'chromium':
            sampler = asyncio.create_task(page.evaluate(SAMPLE, 900))
            await asyncio.sleep(0)
            await page.evaluate("window.scrollTo({top: 700, behavior: 'instant'})")
            frames = await sampler
        else:
            await page.evaluate("window.scrollTo({top: 700, behavior: 'instant'})")
        await settled(page)
        s = await page.evaluate(ISLAND)
        edge = s['vw'] - s['r'] if rtl else s['l']
        run.check(f'{name}: scrolled, a circle', s['dock'] == 'closed' and abs(s['w'] - s['h']) < 1 and s['visible'] == ['nav-island-dock'], f"{s['dock']} {s['w']}x{s['h']} {s['visible']}")
        run.check(f'{name}: at the reading start, as high as before', abs(edge - s['gutter']) < 1.5 and abs(s['t'] - top['t']) < .5, f"edge {edge} gutter {s['gutter']} top {top['t']} -> {s['t']}")
        if frames:
            # speed in px/ms between samples (the test browser drops frames, so not px per frame)
            speed = [abs(b['centre'] - a['centre']) / max(b['t'] - a['t'], 1) for a, b in zip(frames, frames[1:])]
            run.check(f'{name}: the roll is continuous', max(speed) < 6, f'top speed {max(speed):.2f}px/ms')
            round_at = next(i for i, f in enumerate(frames) if f['w'] <= s['w'] + .5)
            run.check(f'{name}: the roll starts from rest', max(speed[round_at:round_at + 2] or [0]) < 1.5, f'{speed[round_at:round_at + 2]}')
            narrow = min(f['w'] for f in frames)
            run.check(f'{name}: it shrinks before it rolls', abs(narrow - s['w']) < 1.5 and all(f['w'] >= s['w'] - 1 for f in frames), f'{narrow}')
        await page.evaluate("window.scrollTo({top: 2200, behavior: 'instant'})")
        await settled(page)
        again = await page.evaluate(ISLAND)
        run.check(f'{name}: further down it stays put', again['dock'] == 'closed' and abs(again['l'] - s['l']) < .5 and abs(again['t'] - s['t']) < .5, f"{again['dock']} {again['l']} {again['t']}")
        if touch: await page.tap('.nav-island-dock')
        else: await page.click('.nav-island-dock')
        await settled(page)
        o = await page.evaluate(ISLAND)
        open_edge = o['vw'] - o['r'] if rtl else o['l']
        run.check(f'{name}: pressed, the bar opens in place', o['dock'] == 'open' and o['w'] > 250 and abs(open_edge - s['gutter']) < 1.5 and 'brand' in o['visible'] and o['expandedAttr'] == 'true', f"{o['dock']} {o['w']} edge {open_edge} {o['visible']}")
        run.check(f'{name}: open, nothing clipped or sideways', not o['clipped'] and o['overflow'] <= 0 and o['r'] <= o['vw'] + .5 and o['l'] >= -.5, f"{o['clipped']} {o['overflow']} {o['l']}-{o['r']}")
        run.check(f'{name}: open, the focus is in the bar', o['focus'] == 'brand', str(o['focus']))
        if touch: await page.touchscreen.tap(width / 2, height * .7)
        else: await page.mouse.click(width / 2, height * .7)
        await settled(page)
        c = await page.evaluate(ISLAND)
        run.check(f'{name}: a press outside folds it', c['dock'] == 'closed' and abs(c['w'] - c['h']) < 1, f"{c['dock']} {c['w']}")
        if not touch:
            await page.focus('.nav-island-dock')
            await page.keyboard.press('Enter')
            await settled(page)
            k = await page.evaluate(ISLAND)
            await page.keyboard.press('Escape')
            await settled(page)
            e = await page.evaluate(ISLAND)
            run.check(f'{name}: Enter opens it, Escape folds it and keeps the focus', k['dock'] == 'open' and k['focus'] == 'brand' and e['dock'] == 'closed' and e['focus'] == 'nav-island-dock', f"{k['dock']} {k['focus']} / {e['dock']} {e['focus']}")
            await page.click('.nav-island-dock')
            await settled(page)
            await page.evaluate("window.scrollBy({top: 400, behavior: 'instant'})")
            await page.mouse.click(width / 2, height * .7)
            await settled(page)
        await page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
        await settled(page)
        b = await page.evaluate(ISLAND)
        run.check(f'{name}: back at the top, centred again', b['dock'] == '' and abs(b['centre'] - b['vw'] / 2) < 1.5 and abs(b['w'] - top['w']) < 1 and 'brand' in b['visible'], f"{b['dock']} {b['centre']} {b['w']}")
        await run.shot(page, f'{engine}-dock-{route.strip("/").replace("/", "-") or "home"}-{width}')
        await context.close()
    # reduced motion: docks and undocks at once
    context, page = await run.open(browser, '/about', motion='reduce')
    await page.evaluate("window.scrollTo({top: 700, behavior: 'instant'})")
    await page.wait_for_timeout(120)
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} dock reduced: at once, nothing moves', s['dock'] == 'closed' and s['animations'] == 0 and abs(s['w'] - s['h']) < 1, f"{s['dock']} {s['animations']} {s['w']}")
    await context.close()


async def journey(browser, run, engine):
    for width, height, touch in [(1440, 900, False), (390, 844, True)]:
        context, page = await run.open(browser, '/experience', width, height, touch)
        await page.wait_for_timeout(1200)
        s = await page.evaluate("""() => ({ snap: getComputedStyle(document.querySelector('.masthead')).scrollSnapAlign,
          live: document.querySelector('.journey').classList.contains('is-live'),
          cover: document.querySelector('.journey h1')?.getBoundingClientRect().top,
          island: document.querySelector('[data-nav-island]').getBoundingClientRect().bottom })""")
        run.check(f'{engine} journey {width}: the header is still a snap point', not s['live'] or s['snap'] == 'start', f'{s}')
        run.check(f'{engine} journey {width}: the cover title sits clear of the island', s['cover'] is None or s['cover'] >= s['island'], f'{s}')
        await context.close()


async def language(browser, run, engine):
    context, page = await run.open(browser, '/about')
    await page.evaluate("window.scrollTo({top: document.documentElement.scrollHeight / 2, behavior: 'instant'})")
    await page.wait_for_timeout(400)
    await page.click('.nav-island-dock')  # docked part-way down: the circle opens into the bar
    await settled(page)
    section = await page.evaluate("""() => { const all = [...document.querySelectorAll('main > section, body > footer')];
      return all.findIndex(s => s.getBoundingClientRect().bottom > Math.min(100, innerHeight * .22)); }""")
    await hover(page)
    await page.wait_for_timeout(450)
    links = await page.locator('.language-link').count()
    await page.click('.nav-island .language-link')
    await page.wait_for_url('**/ar/about')
    await page.wait_for_timeout(900)
    after = await page.evaluate("""() => { const all = [...document.querySelectorAll('main > section, body > footer')];
      return [scrollY, all.findIndex(s => s.getBoundingClientRect().bottom > Math.min(100, innerHeight * .22)), document.documentElement.dir]; }""")
    s = await page.evaluate(ISLAND)
    run.check(f'{engine} language: one switch in the island, one in the menu', links == 2, str(links))
    run.check(f'{engine} language: switches and keeps the reading position', after[2] == 'rtl' and after[0] > 0 and after[1] == section, f'{after} wanted section {section}')
    run.check(f'{engine} language: the new page starts compact, About marked', s['state'] == 'compact' and s['current'] == ['/ar/about'], f"{s['state']} {s['current']}")
    run.check(f'{engine} language: the new page, part-way down, starts docked', s['dock'] == 'closed', s['dock'])
    await context.close()


async def no_script(browser, run, engine):
    context = await browser.new_context(viewport={'width': 1440, 'height': 900}, java_script_enabled=False)
    page = await context.new_page()
    await page.goto(run.base + '/about')
    box = await page.locator('[data-nav-island]').bounding_box()
    await page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    await page.wait_for_timeout(200)
    open_box = await page.locator('[data-nav-island]').bounding_box()
    visible = await page.locator('.nav-island-link').count()
    run.check(f'{engine} no script: five links, labels open on hover', visible == 5 and open_box['width'] > box['width'] + 200, f"{visible} {box['width']} -> {open_box['width']}")
    await context.close()


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--shots')
    parser.add_argument('--engines', default='chromium,firefox,webkit')
    args = parser.parse_args()
    routes = json.loads(subprocess.check_output(['node', 'tools/list-routes.mjs'], cwd=ROOT))
    server = subprocess.Popen(['node', 'tools/serve-worker.mjs', '0'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
    try:
        address = server.stdout.readline().strip()
        assert address.startswith('serving on '), address
        base = 'http://127.0.0.1:' + address.split()[-1]
        totals = []
        async with async_playwright() as pw:
            for engine in args.engines.split(','):
                run = Run(base, args.shots)
                browser = await getattr(pw, engine).launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] if engine == 'chromium' else [])
                try:
                    full = engine == 'chromium'
                    await entry(browser, run, routes if full else ['/', '/about', '/ar/experience', '/ar/work/waf'], engine)
                    await states_and_motion(browser, run, engine)
                    await rapid(browser, run, engine)
                    await keyboard(browser, run, engine)
                    await outside(browser, run, engine)
                    await touch(browser, run, engine)
                    await routes_and_destinations(browser, run, routes, engine)
                    await reduced(browser, run, engine)
                    await small(browser, run, engine)
                    await resize_and_zoom(browser, run, engine)
                    await history(browser, run, engine)
                    await dock(browser, run, engine)
                    await journey(browser, run, engine)
                    await language(browser, run, engine)
                    await no_script(browser, run, engine)
                finally:
                    await browser.close()
                run.check(f'{engine} errors: none on any page', not run.errors, '; '.join(run.errors[:5]))
                print(f'{engine}: {run.passed} passed, {len(run.failed)} failed', flush=True)
                totals.append(len(run.failed))
        sys.exit(1 if any(totals) else 0)
    finally:
        server.terminate()


if __name__ == '__main__':
    asyncio.run(main())
