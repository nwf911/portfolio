"""The KKU scene on /certificates (src/components/education/KKUWorld.tsx) in real browsers.

Run against a served build:  python test/browser/kku_world.py --base http://127.0.0.1:8800
Fluid Native Scroll: what is checked is what is rendered (element boxes, computed styles, SVG
attributes, screen pixels).
  - The architecture: the scene in the page's flow, nothing sticky or fixed, no runway, no snapping,
    no smooth-scrolling library on the page; content moves exactly as far as the page scrolls; the
    wheel and touch move the page at once.
  - The motion, element by element at its own place in the viewport: the green world's geometric
    edge, the logo's mask, scale and parallax, the heritage layers at their own speeds, the lines of
    text and their stagger, the network (triangles to points, links drawing), the years, the exit
    edge; the same state scrolling back; after rapid scrolling, the state for the position.
  - Every requested width (320 to 1920) in English and Arabic: no sideways scroll, no clipped text or
    geometry, the logo clear of the text; an orientation change; reduced motion; no script; a logo
    that fails to load; direct navigation and back; long animation frames, layout shifts and the
    animations left behind after rebuilds; no CSP or page errors; the marquee, Credential World,
    the menu and the routes.
"""
import argparse, asyncio, hashlib, re, struct, sys, zlib
from collections import Counter
from playwright.async_api import async_playwright

sys.stdout.reconfigure(encoding='utf-8')

GREEN = (0, 84, 48)      # #005430
WHITE = (255, 255, 255)
RATIO = 1911 / 1630      # the official logo's proportions
WIDTHS = [320, 375, 390, 430, 768, 1024, 1440, 1920]


class Run:
    def __init__(self):
        self.passed = 0
        self.failed = []

    def check(self, name, ok, detail=''):
        if ok:
            self.passed += 1
            print('PASS', name)
        else:
            self.failed.append(name)
            print('FAIL', name, '--', detail)


READY = "(() => { const s = document.querySelector('.kku-scene'); return !!s && !s.closest('astro-island')?.hasAttribute('ssr') && !!s.dataset.motion ? s.dataset.motion : ''; })()"
STATE = """(() => {
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const css = (e, p) => getComputedStyle(e)[p];
  const ty = e => new DOMMatrix(css(e, 'transform') === 'none' ? undefined : css(e, 'transform')).m42;
  const turn = e => { const m = new DOMMatrix(css(e, 'transform') === 'none' ? undefined : css(e, 'transform')); return Math.atan2(m.b, m.a) * 180 / Math.PI; };
  const firstY = e => { const m = /polygon\\(\\s*[-\\d.]+%\\s+([-\\d.]+)(px|%)/.exec(css(e, 'clipPath')); return m ? +m[1] : null; };
  const box = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; };
  const lines = qa('.kku-level .kku-line, .kku-major .kku-line, .kku-university .kku-line');
  return {
    scrollY, vh: innerHeight, vw: innerWidth, mode: q('.kku-scene').dataset.motion,
    world: firstY(q('.kku-world')), soft: firstY(q('.kku-soft')),
    reveal: +css(q('.kku-reveal'), 'opacity'), revealClip: css(q('.kku-reveal'), 'clipPath'), logo: box(q('.kku-logo')),
    mover: ty(q('.kku-mover')), near: ty(q('.kku-geo-near')), far: ty(q('.kku-geo-far')), nearTurn: turn(q('.kku-geo-near')),
    lines: lines.map(l => [+css(l, 'opacity'), ty(l)]), copy: box(q('.kku-copy')),
    points: qa('[data-node]').map(g => +g.lastElementChild.getAttribute('opacity')),
    drawn: qa('[data-link]').map(p => 1 - +p.getAttribute('stroke-dashoffset')),
    years: +q('[data-years]').getAttribute('x2'),
    start: +css(q('.kku-year-start .kku-line'), 'opacity'), end: +css(q('.kku-year-end .kku-line'), 'opacity'),
    exit: firstY(q('.kku-exit-white')), exitSoft: firstY(q('.kku-exit-soft')),
    pattern: ty(q('.kku-pattern')), hero: ty(q('.kku-hero-copy')),
  };
})()"""
# where an element's own layout puts it in the document (its transforms do not count)
DOC_TOP = "(s => { let y = 0; for (let e = document.querySelector(s); e; e = e.offsetParent) y += e.offsetTop; return y; })"

ERRORS = {}  # page -> the errors it reported


def png_pixels(data):
    """Decode a Playwright PNG screenshot (8-bit RGB/RGBA) into rows of (r, g, b)."""
    width, height, depth, kind = struct.unpack('>IIBB', data[16:26])
    channels = {2: 3, 6: 4}[kind]
    idat, rest = b'', data[8:]
    while rest:
        n = struct.unpack('>I', rest[:4])[0]
        if rest[4:8] == b'IDAT':
            idat += rest[8:8 + n]
        rest = rest[12 + n:]
    raw, stride, rows, prev, i = zlib.decompress(idat), width * channels, [], bytearray(width * channels), 0
    for _ in range(height):
        f, line = raw[i], bytearray(raw[i + 1:i + 1 + stride])
        i += 1 + stride
        for x in range(stride):
            a = line[x - channels] if x >= channels else 0
            b, c = prev[x], prev[x - channels] if x >= channels else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append([tuple(line[k:k + 3]) for k in range(0, stride, channels)])
        prev = line
    return rows


async def screenshot(page, **options):
    """A screenshot that does not count against the page: WebKit's screenshot adds a stylesheet of
    its own, which the site's CSP rightly refuses (one report per screenshot, none without)."""
    errors = ERRORS.get(page, [])
    n = len(errors)
    data = await page.screenshot(caret='initial', **options)
    errors[n:] = [e for e in errors[n:] if not e.startswith('Refused to apply a stylesheet')]
    return data


async def ground(page, x, y, size=12):
    """The colour that covers most of a small square (the pattern's thin lines do not count)."""
    shot = await screenshot(page, clip={'x': max(0, x), 'y': max(0, y), 'width': size, 'height': size}, scale='css')
    return Counter(px for row in png_pixels(shot) for px in row).most_common(1)[0][0]


def near(a, b, tol=3):
    return all(abs(x - y) <= tol for x, y in zip(a, b))


async def wait_ready(page, tries=80):
    for _ in range(tries):
        mode = await page.evaluate(READY)
        if mode:
            return mode
        await page.wait_for_timeout(100)
    return None


async def place(page, selector, fraction, settle=1100):
    """Scroll so the element's own top sits at `fraction` of the viewport's height, let it settle."""
    top = await page.evaluate(f"{DOC_TOP}('{selector}')")
    vh = await page.evaluate('innerHeight')
    await page.evaluate(f"scrollTo({{ top: {max(0, top - fraction * vh)}, behavior: 'instant' }})")
    await page.wait_for_timeout(settle)
    state = await page.evaluate(STATE)
    state['clamped'] = top - fraction * vh < 0  # already higher than that when the page opens
    return state


def same(a, b, tol=0.02):
    keys = ('world', 'reveal', 'mover', 'near', 'far', 'years', 'exit', 'start', 'end')
    ok = all(a[k] is None and b[k] is None or abs((a[k] or 0) - (b[k] or 0)) <= max(tol, 1 if k in ('mover', 'near', 'far', 'world', 'exit') else tol) for k in keys)
    return ok and all(abs(x - y) <= tol for x, y in zip(a['drawn'], b['drawn'])) and all(abs(x[0] - y[0]) <= tol for x, y in zip(a['lines'], b['lines']))


async def open_page(browser, base, lang, context):
    ctx = await browser.new_context(**context)
    page = await ctx.new_page()
    errors = ERRORS[page] = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.goto(base + ('/ar' if lang == 'ar' else '') + '/certificates')
    return ctx, page, errors


async def architecture(page, run, name):
    """The page's own scrolling: no runway, nothing pinned, content moving with the page."""
    info = await page.evaluate("""(() => {
      const s = document.querySelector('.kku-scene'), all = [s, ...s.querySelectorAll('*')];
      return { pinned: all.filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position)).length,
               tall: [...s.querySelectorAll('div, section')].filter(e => e.offsetHeight > innerHeight * 1.5 && e.children.length === 0 && getComputedStyle(e).position !== 'absolute').length,
               snap: getComputedStyle(document.documentElement).scrollSnapType, lenis: document.documentElement.className.includes('lenis'),
               scripts: [...document.scripts].map(x => x.src).filter(x => /lenis|smooth-scroll|kku-scroll/.test(x)),
               height: s.offsetHeight, vh: innerHeight };
    })()""")
    run.check(f'{name}: in the page\'s flow: nothing sticky or fixed, no empty spacer, no snapping, no smooth-scrolling library',
              info['pinned'] == 0 and info['tall'] == 0 and info['snap'] in ('none', '') and not info['lenis'] and not info['scripts'], info)
    # content moves exactly as far as the page scrolls (.kku-identity has no transform of its own)
    a = await page.evaluate("document.querySelector('.kku-identity').getBoundingClientRect().top")
    await page.evaluate("scrollBy({ top: 240, behavior: 'instant' })")
    await page.wait_for_timeout(60)
    b = await page.evaluate("document.querySelector('.kku-identity').getBoundingClientRect().top")
    run.check(f'{name}: content moves with the page, pixel for pixel', abs((a - b) - 240) <= 1, a - b)
    return info


async def journey(browser, run, base, lang, label, context, full=True):
    ctx, page, errors = await open_page(browser, base, lang, context)
    mode = await wait_ready(page)
    name = f'{lang} {label}'
    run.check(f'{name}: the scene runs in the page\'s flow', mode == 'flow', mode)
    await page.wait_for_timeout(1200)
    hero = await page.evaluate("[+getComputedStyle(document.querySelector('.kku-hero h1')).opacity, getComputedStyle(document.querySelector('.kku-hero h1')).animationName]")
    run.check(f'{name}: the page heading has risen into place on opening', hero[0] > .99 and hero[1] == 'kku-rise', hero)
    info = await architecture(page, run, name)
    vh, vw = info['vh'], await page.evaluate('innerWidth')
    states, shots = {}, []

    # the green world's edge, as the world enters
    s0 = await place(page, '.kku-world-wrap', 0.99, 800)
    s1 = await place(page, '.kku-world-wrap', 0.45, 800)
    if s0['clamped']:  # a short screen: the world is already in on opening, its edge in place
        run.check(f'{name}: the green world already in on opening, its edge in place', s0['world'] >= s1['world'] and s1['world'] <= 18.5, (s0['world'], s1['world']))
    else:
        run.check(f'{name}: the green world enters on a geometric edge (light green leading)', s0['world'] > s0['soft'] >= s1['soft'] and s1['world'] < s0['world'] and s1['world'] <= 18.5, (s0['soft'], s0['world'], s1['soft'], s1['world']))
    side = 6 if lang == 'en' else vw - 18
    if full:
        await page.evaluate(f"scrollTo({{ top: {await page.evaluate(DOC_TOP + '(\".kku-world-wrap\")')} - innerHeight * .3, behavior: 'instant' }})")
        await page.wait_for_timeout(800)
        above, below = await ground(page, side, int(vh * .15)), await ground(page, side, int(vh * .75))
        run.check(f'{name}: the page\'s white above, KKU green #005430 below', near(above, WHITE) and near(below, GREEN, 2), (above, below))

    # the logo: hidden below, revealed (mask, scale, opacity) as it rises, its proportions kept
    s0 = await place(page, '.kku-logo-box', 1.02)
    logo_on_open = await page.evaluate(f"{DOC_TOP}('.kku-identity')") < 0.88 * vh  # in its reveal zone on opening
    if logo_on_open:  # in view on opening (a phone): it rises through its mask as the page opens
        await page.reload()
        await wait_ready(page, 200)
        await page.wait_for_timeout(200)
        mid = await page.evaluate(STATE)
        await page.wait_for_timeout(1100)
        s1 = await page.evaluate(STATE)
    else:
        run.check(f'{name}: the logo waits below, masked', s0['reveal'] < .01, s0['reveal'])
        trigger = await page.evaluate(f"{DOC_TOP}('.kku-logo-box')")
        await page.evaluate(f"scrollTo({{ top: {trigger - 0.6 * vh}, behavior: 'instant' }})")
        await page.wait_for_timeout(260)
        mid = await page.evaluate(STATE)
        await page.wait_for_timeout(900)
        s1 = await page.evaluate(STATE)
    states['logo-in'] = s1
    run.check(f'{name}: the logo rises through its mask in under a second', 0 < mid['reveal'] < 1 and s1['reveal'] > .99 and 'inset(0' in s1['revealClip'].replace('0px', '0').replace('0%', '0'), (mid['reveal'], s1['reveal'], s1['revealClip']))
    run.check(f'{name}: the logo dominant and at its own proportions', abs(s1['logo'][2] / s1['logo'][3] - RATIO) < .01 and s1['logo'][2] >= min(0.6 * vw, 260), s1['logo'])
    run.check(f'{name}: the logo and the text clear of each other', not (s1['logo'][0] < s1['copy'][0] + s1['copy'][2] and s1['copy'][0] < s1['logo'][0] + s1['logo'][2] and s1['logo'][1] < s1['copy'][1] + s1['copy'][3] and s1['copy'][1] < s1['logo'][1] + s1['logo'][3]), (s1['logo'], s1['copy']))
    # parallax: the logo, and the two heritage layers at their own speeds and directions
    a = await place(page, '.kku-logo-box', 0.8, 800)
    b = await place(page, '.kku-logo-box', 0.1, 800)
    limit = 14 if vw < 900 else 40
    run.check(f'{name}: the logo drifts gently against the scroll (parallax, at most {limit}px)', a['mover'] > b['mover'] and max(abs(a['mover']), abs(b['mover'])) <= limit + .5, (a['mover'], b['mover']))
    run.check(f'{name}: the heritage layers move at their own speeds, the near one turning', (a['near'] - b['near']) > (a['mover'] - b['mover']) > 0 > (a['far'] - b['far']) and a['nearTurn'] < b['nearTurn'], (a['near'], b['near'], a['far'], b['far'], a['nearTurn'], b['nearTurn']))

    # the text, line by line
    s0 = await place(page, '.kku-copy', 1.02)
    run.check(f'{name}: the degree waits below', all(o < .01 for o, _ in s0['lines']), s0['lines'])
    trigger = await page.evaluate(f"{DOC_TOP}('.kku-copy')")
    await page.evaluate(f"scrollTo({{ top: {trigger - 0.6 * vh}, behavior: 'instant' }})")
    await page.wait_for_timeout(200)
    mid = await page.evaluate(STATE)
    await page.wait_for_timeout(1000)
    s1 = await page.evaluate(STATE)
    run.check(f'{name}: the degree rises line by line (staggered)', mid['lines'][0][0] > mid['lines'][2][0] and all(o > .99 and abs(y) < .5 for o, y in s1['lines']), (mid['lines'], s1['lines']))

    # the academic achievement: the GPA counts up once to 4.53 (a stable width), the honors just after
    GPA = "(() => { const v = document.querySelector('.kku-gpa-value'), h = document.querySelector('.kku-honors .kku-line'), g = document.querySelector('.kku-gpa .kku-line'); return [v.textContent, v.getBoundingClientRect().width, +getComputedStyle(g).opacity, +getComputedStyle(h).opacity]; })()"
    await page.evaluate('scrollTo({ top: 0, behavior: "instant" })')
    await page.reload()  # a fresh visit: the count plays once per visit
    await wait_ready(page)
    await page.wait_for_timeout(600)
    a0 = await place(page, '.kku-achievement', 1.02, 900)
    g0 = await page.evaluate(GPA)
    run.check(f'{name}: the GPA and the honors wait below', g0[2] < .01 and g0[3] < .01, g0)
    trigger = await page.evaluate(f"{DOC_TOP}('.kku-achievement')")
    await page.evaluate(f"scrollTo({{ top: {trigger - 0.6 * vh}, behavior: 'instant' }})")
    seen = []
    for _ in range(14):
        await page.wait_for_timeout(70)
        seen.append(await page.evaluate(GPA))
    values = [float(v) for v, *_ in seen]
    widths = {round(w) for _, w, *__ in seen}
    run.check(f'{name}: the GPA counts up to exactly 4.53, ease-out, its width steady', any(0 < v < 4.53 for v in values) and values == sorted(values) and seen[-1][0] == '4.53' and len(widths) == 1, ([v for v, *_ in seen], widths))
    run.check(f'{name}: the honors follow the GPA in, the same subtle rise', seen[-1][2] > .99 and seen[-1][3] > .99 and any(g > h for _, __, g, h in seen), [(round(g, 2), round(h, 2)) for _, __, g, h in seen[:6]])
    await place(page, '.kku-achievement', 1.02, 900)
    await page.evaluate(f"scrollTo({{ top: {trigger - 0.6 * vh}, behavior: 'instant' }})")
    again = []
    for _ in range(6):
        await page.wait_for_timeout(70)
        again.append((await page.evaluate(GPA))[0])
    run.check(f'{name}: scrolling back and in again does not count again', all(v == '4.53' for v in again), again)

    # heritage to intelligence, from the network's own place
    n0 = await place(page, '.kku-net-box', 0.97, 800)
    n1 = await place(page, '.kku-net-box', 0.62, 800)
    n2 = await place(page, '.kku-net-box', 0.28, 800)
    states.update({'net0': n0, 'net1': n1, 'net2': n2})
    run.check(f'{name}: the network below: triangles, no links', max(n0['points']) == 0 and sum(n0['drawn']) == 0, (max(n0['points']), sum(n0['drawn'])))
    run.check(f'{name}: the network assembling: some points, some links drawn', 0 < sum(n1['points']) < 25 and 0 < sum(n1['drawn']) < len(n1['drawn']), (sum(n1['points']), sum(n1['drawn'])))
    run.check(f'{name}: the network complete once it sits in the upper part', min(n2['points']) > .99 and min(n2['drawn']) > .99, (min(n2['points']), min(n2['drawn'])))

    # 2020, the line, 2024
    t0 = await place(page, '.kku-timeline', 0.98, 800)
    t1 = await place(page, '.kku-timeline', 0.78, 800)
    t2 = await place(page, '.kku-timeline', 0.5, 800)
    run.check(f'{name}: the years: 2020 first, the line drawing, then 2024', t0['years'] == 0 and t0['start'] < .01 and 0 < t1['years'] < 100 and t1['start'] > t1['end'] and t2['years'] == 100 and t2['start'] > .99 and t2['end'] > .99,
              (t0['years'], t1['years'], t1['start'], t1['end'], t2['years']))

    # the exit: green as the band arrives, white below a row of green triangles once it has risen
    e0 = await place(page, '.kku-exit', 1.0, 800)
    e1 = await place(page, '.kku-exit', 0.4, 800)
    run.check(f'{name}: the exit edge rises from green to the page\'s white on a row of triangles', e0['exit'] >= 100 and abs(e1['exit'] - 30) < .5 and e1['exitSoft'] <= 30.5, (e0['exit'], e1['exit'], e1['exitSoft']))
    if full:
        band = await page.evaluate("(() => { const b = document.querySelector('.kku-exit').getBoundingClientRect(); return [b.top, b.height]; })()")
        low = await ground(page, side, int(band[0] + band[1] * .8))
        run.check(f'{name}: below the exit edge, the page\'s white, then the credentials', near(low, WHITE), low)

    # scrolling back: the same states at the same places
    back = await place(page, '.kku-net-box', 0.62, 900)
    run.check(f'{name}: scrolling back gives the same state', same(back, n1), (sum(back['drawn']), sum(n1['drawn'])))
    back = await place(page, '.kku-logo-box', 1.02, 1100)
    if not logo_on_open:
        run.check(f'{name}: scrolling back below hides the logo again', back['reveal'] < .01, back['reveal'])

    # visibly different as the page moves
    await page.evaluate('scrollTo({ top: 0, behavior: "instant" })')
    end = await page.evaluate("document.querySelector('.logo-marquee').getBoundingClientRect().top + scrollY")
    y = 0
    while y < end:
        await page.evaluate(f'scrollTo({{ top: {y}, behavior: "instant" }})')
        await page.wait_for_timeout(250)
        shots.append(hashlib.sha1(await screenshot(page)).hexdigest())
        y += vh * .3
    run.check(f'{name}: every step down the page looks different', len(set(shots)) == len(shots), len(shots) - len(set(shots)))

    if full and context.get('has_touch'):
        # touch: the page's own scrolling, moving with the finger and carrying on after it
        await page.evaluate('scrollTo({ top: 0, behavior: "instant" })')
        cdp = await ctx.new_cdp_session(page)
        ys = []
        for _ in range(4):
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': vw / 2, 'y': vh * .75}]})
            for i in range(1, 7):
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': vw / 2, 'y': vh * .75 - i * vh * .07}]})
                await page.wait_for_timeout(16)
            during = await page.evaluate('scrollY')
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            await page.wait_for_timeout(500)
            ys.append((during, await page.evaluate('scrollY')))
        run.check(f'{name}: touch moves the page at once, swipe after swipe, never held', all(d > 0 for d, _ in ys[:1]) and all(b[1] > a[1] for a, b in zip(ys, ys[1:])), ys)
    elif full:
        # the wheel moves the page at once; rapid wheel turns reach the credentials without waiting
        await page.evaluate('scrollTo({ top: 0, behavior: "instant" })')
        await page.mouse.move(vw / 2, vh / 2)
        await page.mouse.wheel(0, 300)
        await page.wait_for_timeout(250)
        first = await page.evaluate('scrollY')
        run.check(f'{name}: one wheel turn moves the page at once', first > 200, first)
        for _ in range(int(end / 200) + 4):
            await page.mouse.wheel(0, 200)
            await page.wait_for_timeout(10)
        await page.wait_for_timeout(600)
        reached = await page.evaluate("document.querySelector('.logo-marquee').getBoundingClientRect().top < innerHeight")
        run.check(f'{name}: rapid scrolling reaches the credentials, nothing waits', reached, reached)
        # after rapid scrolling, each element is in the state for where it is
        a = await page.evaluate(STATE)
        await page.evaluate('scrollBy({ top: -500, behavior: "instant" })')
        await page.wait_for_timeout(700)
        await page.evaluate(f'scrollTo({{ top: {a["scrollY"]}, behavior: "instant" }})')
        await page.wait_for_timeout(1100)
        b = await page.evaluate(STATE)
        run.check(f'{name}: after rapid scrolling the state is the one for the position', same(a, b), (a['years'], b['years'], sum(a['drawn']), sum(b['drawn'])))

    over = await page.evaluate('document.documentElement.scrollWidth - innerWidth')
    run.check(f'{name}: no sideways scroll', over <= 0, over)
    run.check(f'{name}: no CSP violations or page errors', not errors, errors[:3])
    await ctx.close()


async def widths(browser, run, base, lang):
    """Every requested width: in place, nothing clipped, nothing overlapping, no sideways scroll."""
    for w in WIDTHS:
        phone = w < 900
        context = dict(viewport={'width': w, 'height': 800 if w >= 768 else 700}, is_mobile=phone, has_touch=phone)
        ctx, page, errors = await open_page(browser, base, lang, context)
        mode = await wait_ready(page)
        await page.wait_for_timeout(600)
        await page.evaluate("document.querySelector('.kku-timeline').scrollIntoView({ block: 'center', behavior: 'instant' })")
        await page.wait_for_timeout(600)
        await page.evaluate("document.querySelector('.kku-logo-box').scrollIntoView({ block: 'center', behavior: 'instant' })")
        await page.wait_for_timeout(1300)
        info = await page.evaluate("""(() => {
          const texts = [...document.querySelectorAll('.kku-hero h1, .kku-hero .lede, .kku-world-head span, .kku-level, .kku-major, .kku-university, .kku-gpa small, .kku-gpa-value, .kku-gpa-scale, .kku-honors, .kku-year small, .kku-year bdi')];
          const out = e => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); };
          const logo = document.querySelector('.kku-logo').getBoundingClientRect(), copy = document.querySelector('.kku-copy').getBoundingClientRect();
          return { clipped: texts.filter(t => out(t) || t.scrollWidth > t.clientWidth + 1).map(t => t.textContent),
                   geometry: [...document.querySelectorAll('.kku-geo polygon, .kku-hg polygon, .kku-net [data-node]')].filter(out).length,
                   overlap: logo.left < copy.right && copy.left < logo.right && logo.top < copy.bottom && copy.top < logo.bottom,
                   logo: [logo.width, logo.height], overflow: document.documentElement.scrollWidth - innerWidth };
        })()""")
        name = f'{lang} {w}px'
        run.check(f'{name}: flowing scene; no clipped text or geometry, logo clear of the text, no sideways scroll',
                  mode == 'flow' and not info['clipped'] and info['geometry'] == 0 and not info['overlap'] and info['overflow'] <= 0
                  and abs(info['logo'][0] / info['logo'][1] - RATIO) < .01, info)
        run.check(f'{name}: no page errors', not errors, errors[:3])
        await ctx.close()


async def orientation(browser, run, base, lang):
    ctx, page, errors = await open_page(browser, base, lang, dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True))
    await wait_ready(page)
    for w, h in ((844, 390), (390, 844)):
        await page.set_viewport_size({'width': w, 'height': h})
        await page.wait_for_timeout(500)
        s = await place(page, '.kku-net-box', 0.2, 900)
        over = await page.evaluate('document.documentElement.scrollWidth - innerWidth')
        run.check(f'{lang} turned to {w}x{h}: still flowing, the network complete in its place, no sideways scroll', s['mode'] == 'flow' and min(s['drawn']) > .99 and over <= 0, (s['mode'], min(s['drawn']), over))
    run.check(f'{lang} turned: no page errors', not errors, errors[:3])
    await ctx.close()


async def navigation(browser, run, base, lang):
    """Direct navigation, away and back: the scene starts again where the page is."""
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await open_page(browser, base, lang, dict(viewport={'width': 1440, 'height': 900}))
    await wait_ready(page)
    await place(page, '.kku-net-box', 0.3, 600)
    await page.goto(base + prefix + '/about')
    await page.wait_for_timeout(500)
    await page.go_back()
    mode = await wait_ready(page)
    await page.wait_for_timeout(1300)
    s = await page.evaluate(STATE)
    run.check(f'{lang}: away and back: the scene running, its state the one for where the page is', mode == 'flow' and s['reveal'] > .99 if s['scrollY'] > 0 else mode == 'flow', (mode, s['scrollY'], s['reveal']))
    run.check(f'{lang}: away and back: no page errors', not errors, errors[:3])
    await ctx.close()


async def performance(browser, run, base, lang):
    """Chromium: long animation frames and layout shifts while scrolling through; animations left
    behind after rebuilds (resizes)."""
    ctx, page, errors = await open_page(browser, base, lang, dict(viewport={'width': 1440, 'height': 900}))
    await page.add_init_script("""
      window.__loaf = []; window.__cls = 0;
      new PerformanceObserver(l => { for (const e of l.getEntries()) window.__loaf.push([e.duration, e.blockingDuration, e.scripts.reduce((n, x) => n + x.duration, 0)]); }).observe({ type: 'long-animation-frame', buffered: true });
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    """)
    await page.reload()
    await wait_ready(page)
    await page.wait_for_timeout(1000)
    await page.evaluate('window.__loaf = []')
    await page.mouse.move(700, 450)
    end = await page.evaluate("document.querySelector('.logo-marquee').getBoundingClientRect().top + scrollY")
    for _ in range(int(end / 100) + 2):
        await page.mouse.wheel(0, 100)
        await page.wait_for_timeout(32)
    await page.wait_for_timeout(800)
    loaf = await page.evaluate('window.__loaf')
    cls = await page.evaluate('window.__cls')
    # headless Chromium paints without a GPU: frames can run long in rendering; what the scene answers
    # for is script time, so no script blocking, and no frame anywhere near a stall
    run.check(f'{lang}: scrolling through: no script blocking a frame, no frame over 150ms ({len(loaf)} frames over 50ms)',
              all(b < 1 and js < 20 and d < 150 for d, b, js in loaf), loaf)
    run.check(f'{lang}: no layout shift from the scene (CLS {cls:.4f})', cls < 0.02, cls)
    count = lambda: page.evaluate("document.getAnimations().filter(a => a.effect?.target?.closest?.('.kku-scene') && !a.effect.target.closest('.kku-hero h1, .kku-hero .lede')).length")
    before = await count()
    for w in (1300, 1440, 1200, 1440, 1360):
        await page.set_viewport_size({'width': w, 'height': 900})
        await page.wait_for_timeout(250)
    after = await count()
    run.check(f'{lang}: rebuilds leave no animations behind ({before} before, {after} after)', after == before, (before, after))
    run.check(f'{lang}: no page errors', not errors, errors[:3])
    await ctx.close()


async def still(browser, run, base, lang, label, **options):
    """The complete scene, still: reduced motion, no script, a missing logo."""
    prefix = '/ar' if lang == 'ar' else ''
    js = options.pop('java_script_enabled', True)
    block_logo = options.pop('block_logo', False)
    ctx = await browser.new_context(java_script_enabled=js, **options)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    if block_logo:
        await page.route(re.compile(r'/images/education/kku/'), lambda route: route.abort())
    await page.goto(base + prefix + '/certificates')
    mode = await wait_ready(page) if js else 'no script'
    await page.wait_for_timeout(2800 if not js else 400)
    info = await page.evaluate("""(() => {
      const texts = [...document.querySelectorAll('.kku-hero h1, .kku-hero .lede, .kku-world-head span, .kku-level, .kku-major, .kku-university, .kku-gpa small, .kku-gpa-value, .kku-gpa-scale, .kku-honors, .kku-year small, .kku-year bdi')];
      const shown = t => { let e = t; while (e && e !== document.body) { if (+getComputedStyle(e).opacity < .99) return false; e = e.parentElement; } return true; };
      return { shown: texts.map(shown), texts: texts.length,
               clipped: texts.filter(t => { const b = t.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1 || t.scrollWidth > t.clientWidth + 1; }).map(t => t.textContent),
               fallback: [...document.querySelectorAll('.kku-mark-text')].map(t => t.textContent),
               points: [...document.querySelectorAll('[data-node]')].map(g => +g.lastElementChild.getAttribute('opacity')),
               drawn: [...document.querySelectorAll('[data-link]')].map(p => +p.getAttribute('stroke-dashoffset')),
               running: document.getAnimations().filter(a => a.effect?.target?.closest?.('.kku-scene')).length,
               years: document.querySelector('[data-years]').getAttribute('x2'),
               gpa: document.querySelector('.kku-gpa-value').textContent,
               overflow: document.documentElement.scrollWidth - innerWidth };
    })()""")
    name = f'{lang} {label}'
    run.check(f'{name}: the scene still ({mode}), every line shown', mode in ('still', 'no script') and info['texts'] == 15 and all(info['shown']), (mode, info['shown']))
    run.check(f'{name}: the GPA at its value, 4.53', info['gpa'] == '4.53', info['gpa'])
    run.check(f'{name}: the network complete, the years line full, nothing animating', min(info['points']) == 1 and max(info['drawn']) == 0 and float(info['years']) == 100 and (info['running'] == 0 or not js), info)
    run.check(f'{name}: no clipped text, no sideways scroll', not info['clipped'] and info['overflow'] <= 0, f"{info['clipped']} {info['overflow']}")
    if block_logo:
        run.check(f"{name}: a logo that fails to load leaves the university's name", len(info['fallback']) == 1 and info['fallback'][0], info['fallback'])
    run.check(f'{name}: no page errors', not errors, errors[:3])
    await ctx.close()


async def page_parts(browser, run, base, lang, context, label):
    """The page's own parts after the scene still work: marquee, viewer, menu and links."""
    prefix = '/ar' if lang == 'ar' else ''
    ctx = await browser.new_context(**context)
    page = await ctx.new_page()
    await page.goto(base + prefix + '/certificates')
    await wait_ready(page)
    marquee = page.locator('.logo-marquee')
    await marquee.scroll_into_view_if_needed()
    await page.wait_for_timeout(300)
    running = await page.evaluate("document.querySelector('.logo-marquee-track').getAnimations()[0]?.playState")
    run.check(f'{lang} {label}: the logo marquee runs after the scene', running == 'running', running)
    tiles = page.locator('.cw-tile')
    count = await tiles.count()
    run.check(f'{lang} {label}: six credentials', count == 6, count)
    await tiles.nth(2).scroll_into_view_if_needed()
    await tiles.nth(2).click()
    record = page.locator('#cw-professional-membership')
    await record.wait_for(state='visible', timeout=5000)
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(800)
    run.check(f'{lang} {label}: a credential opens and closes in place', not await record.is_visible())
    name = 'التعليم والمؤهلات' if lang == 'ar' else 'Education & Credentials'
    current = await page.evaluate(f"[...document.querySelectorAll('nav a[href=\"{prefix}/certificates\"]')].map(a => [a.textContent.trim(), a.getAttribute('aria-current')])")
    run.check(f'{lang} {label}: the menu names the page {name} and marks it', current and all(t == name for t, _ in current) and any(c == 'page' for _, c in current), current)
    response = await page.request.get(base + prefix + '/certificates')
    run.check(f'{lang} {label}: {prefix}/certificates answers', response.status == 200, response.status)
    for route in ('/education', '/courses'):
        response = await page.request.get(base + prefix + route, max_redirects=0)
        run.check(f'{lang} {label}: {prefix}{route} redirects to {prefix}/certificates', response.status == 301 and response.headers.get('location') == prefix + '/certificates', [response.status, response.headers.get('location')])
    await ctx.close()


DESKTOP = dict(viewport={'width': 1440, 'height': 900})
PHONE = dict(viewport={'width': 390, 'height': 664}, screen={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2)


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='http://127.0.0.1:8800')
    parser.add_argument('--engines', default='chromium,firefox,webkit')
    args = parser.parse_args()
    run = Run()
    async with async_playwright() as pw:
        for engine in args.engines.split(','):
            browser = await getattr(pw, engine).launch()
            print('==', engine)
            for lang in ('en', 'ar'):
                if engine == 'chromium':
                    await journey(browser, run, args.base, lang, 'desktop', DESKTOP)
                    await journey(browser, run, args.base, lang, 'phone', PHONE)
                    await widths(browser, run, args.base, lang)
                    await orientation(browser, run, args.base, lang)
                    await navigation(browser, run, args.base, lang)
                    await performance(browser, run, args.base, lang)
                    await page_parts(browser, run, args.base, lang, DESKTOP, 'desktop')
                    await page_parts(browser, run, args.base, lang, dict(viewport={'width': 390, 'height': 664}, is_mobile=True, has_touch=True), 'phone')
                    await still(browser, run, args.base, lang, 'reduced motion', viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
                    await still(browser, run, args.base, lang, 'phone, reduced motion', viewport={'width': 390, 'height': 664}, is_mobile=True, has_touch=True, reduced_motion='reduce')
                    await still(browser, run, args.base, lang, 'no script', viewport={'width': 1440, 'height': 900}, java_script_enabled=False)
                    await still(browser, run, args.base, lang, 'reduced motion, logo fails to load', viewport={'width': 390, 'height': 664}, reduced_motion='reduce', block_logo=True)
                else:
                    await journey(browser, run, args.base, lang, f'{engine} desktop', DESKTOP, full=False)
                    phone = dict(PHONE) if engine == 'webkit' else {'viewport': {'width': 390, 'height': 664}}
                    await journey(browser, run, args.base, lang, f'{engine} phone', phone, full=False)
                    await still(browser, run, args.base, lang, f'{engine} reduced motion', viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
            await browser.close()
    print(f'{run.passed} passed, {len(run.failed)} failed')
    sys.exit(1 if run.failed else 0)

asyncio.run(main())
