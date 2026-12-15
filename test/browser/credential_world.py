"""Credential World on /certificates (templates/credential-world.mjs) in real browsers.

Run against a served build:  python test/browser/credential_world.py --base http://127.0.0.1:8800
Everything is measured in the page (element boxes, computed styles, running animations, scroll
positions), never inferred:
  - the overview at every requested viewport in English and Arabic: six tiles, three columns from
    900px and two below, no sideways scroll, no clipped label, no inner scrollbar, targets >= 44px,
    and whether the whole overview fits one screen (reported per viewport);
  - each tile opens its own record and document in place, the stage keeps its height, focus moves
    to the record and back to its tile, the page does not move; Enter, Space, Escape, touch;
  - motion: the entrance once, the open sequence within 800ms, the brand motifs, reduced motion,
    rapid input, a resize and a turn mid-transition, no animation left behind;
  - no script (each tile links to its record), a direct link to a record, 200% zoom, large text,
    contrast, CSP and page errors, the marquee and its pause, native scrolling while a record is open.
"""
import argparse, asyncio, sys
from playwright.async_api import async_playwright

sys.stdout.reconfigure(encoding='utf-8')

VIEWPORTS = [(320, 568), (375, 667), (390, 844), (430, 932), (768, 1024), (1024, 768), (1440, 900), (1920, 1080)]
RECORDS = [  # tile order, record, document, public link
    ('jira-learning-path', '/images/credentials/jira.webp', None),
    ('tuwaiq-agile-scrum-master', '/images/credentials/tuwaiq.webp', None),
    ('professional-membership', None, None),
    ('ibm-technical-support', '/images/credentials/ibm-support.webp', 'https://www.coursera.org/account/accomplishments/verify/RDH2HA1OXY8R'),
    ('cisco-cybersecurity', '/images/credentials/cisco.webp', 'https://www.credly.com/badges/5a7a39a2-5c74-4c88-b3b0-9a21ac58a988'),
    ('ibm-data-fundamentals', '/images/credentials/ibm-data.webp', 'https://www.credly.com/badges/cde355bd-5100-4659-b873-31e57a35bfcb'),
]


class Run:
    def __init__(self):
        self.passed, self.failed = 0, []

    def check(self, name, ok, detail=''):
        if ok:
            self.passed += 1
            print('PASS', name)
        else:
            self.failed.append(name)
            print('FAIL', name, '--', detail)


GUARD = """window.__cw = { csp: [], errors: [] };
addEventListener('securitypolicyviolation', e => window.__cw.csp.push(e.violatedDirective + ' ' + e.blockedURI));"""

LAYOUT = """(() => {
  const q = s => document.querySelector(s), qa = (s, r = document) => [...r.querySelectorAll(s)];
  const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, b: b.bottom, r: b.right }; };
  const scene = q('.cw-scene'), tiles = qa('.cw-tile');
  // cut off: wider than its own box, or a tile's text past the tile's edges
  const within = (e, p) => { const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); return a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5; };
  const clipped = [
    ...qa('.cw-tile, .cw-tile-issuer, .cw-tile-title, .cw-bar, .cw-label, .cw-title, .cw-hint, .cw-extra', scene).filter(e => e.scrollWidth > e.clientWidth + 1),
    ...qa('.cw-tile-index, .cw-tile-mark, .cw-tile-issuer, .cw-tile-title', scene).filter(e => !within(e, e.closest('.cw-tile'))),
    ...qa('.cw-bar, .cw-label, .cw-title, .cw-stage, .cw-foot', scene).filter(e => !within(e, scene)),
  ].map(e => e.className + ':' + e.textContent.trim().slice(0, 24));
  const scrollers = qa('*', scene).filter(e => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowX + s.overflowY) && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1); }).map(e => e.className);
  const small = qa('.cw-tile, .cw-extra, .cw-close, .cw-verify, .cw-doc-open, .cw-tabs:not([hidden]) button', scene).filter(e => e.offsetParent).map(e => [e.className, box(e)]).filter(([, b]) => b.h < 44 - .5);
  const tileBoxes = tiles.map(box);
  const columns = new Set(tileBoxes.map(b => Math.round(b.x))).size;
  // each official mark centred in its tile's middle zone
  const centred = tiles.map(t => { const m = t.querySelector('.cw-tile-mark').getBoundingClientRect(), l = t.querySelector('.cw-tile-logo').getBoundingClientRect();
    return Math.max(Math.abs((l.left + l.width / 2) - (m.left + m.width / 2)), Math.abs((l.top + l.height / 2) - (m.top + m.height / 2))); });
  return {
    centred, vw: innerWidth, vh: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
    scene: box(scene), stage: box(q('.cw-stage')), tiles: tileBoxes, columns, clipped, scrollers, small,
    labelFont: Math.min(...qa('.cw-tile-issuer, .cw-tile-index, .cw-hint', scene).map(e => parseFloat(getComputedStyle(e).fontSize))),
    count: tiles.length, mast: q('.masthead')?.getBoundingClientRect().bottom ?? 0,
  };
})()"""

STATE = """(() => {
  const q = s => document.querySelector(s);
  const open = [...document.querySelectorAll('.cw-detail')].filter(d => getComputedStyle(d).display !== 'none');
  return {
    scrollY, phase: q('.cw-stage').dataset.phase || 'overview', open: open.map(d => d.id),
    stage: q('.cw-stage').getBoundingClientRect().height, inert: q('.cw-grid').inert,
    focus: document.activeElement?.id || document.activeElement?.className || '',
    // script animations only: hover transitions and the ambient aurora (CSS) are not the scene's state
    running: document.getAnimations().filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation) && a.playState === 'running' && a.effect?.target?.closest?.('.cw-scene')).length,
    held: document.getAnimations().filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation) && a.effect?.target?.closest?.('.cw-scene')).length,
    status: q('[data-cw-status]').textContent,
    bodyOverflow: getComputedStyle(document.body).overflow + '/' + getComputedStyle(document.documentElement).overflow,
  };
})()"""


async def new_page(browser, context, base, path, init=True):
    ctx = await browser.new_context(**context)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    if init:
        await page.add_init_script(GUARD)
    await page.goto(base + path)
    await page.wait_for_timeout(400)
    return ctx, page, errors


async def to_scene(page):
    # the site scrolls smoothly; a test jumps
    await page.evaluate("scrollTo({ top: document.querySelector('.cw-scene').getBoundingClientRect().top + scrollY, behavior: 'instant' })")
    await page.wait_for_timeout(1000)


async def settle(page, limit=4000):
    """Wait until an open or close has finished (phase at rest, no script animation running).
    Headless browsers render without a GPU here, where frames can take 100ms or more, so a fixed
    timer would measure the machine; the timings themselves are checked from the animations."""
    for _ in range(limit // 25):
        if await page.evaluate("""(() => { const p = document.querySelector('.cw-stage').dataset.phase || 'overview';
            return (p === 'overview' || p === 'detail') && !document.getAnimations().some(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation) && a.playState === 'running' && a.effect?.target?.closest?.('.cw-scene')); })()"""):
            return
        await page.wait_for_timeout(25)


async def hover_settled(page, limit=4000):
    """Wait until the tiles' hover transitions have finished."""
    for _ in range(limit // 25):
        if not await page.evaluate("document.getAnimations().some(a => a instanceof CSSTransition && a.playState === 'running' && a.effect?.target?.closest?.('.cw-grid'))"):
            return
        await page.wait_for_timeout(25)


async def overview(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    fits = []
    for w, h in VIEWPORTS:
        phone = w < 900
        context = dict(viewport={'width': w, 'height': h}, reduced_motion='reduce')
        if phone:
            context.update(is_mobile=True, has_touch=True)
        ctx, page, errors = await new_page(browser, context, base, prefix + '/certificates')
        await to_scene(page)
        m = await page.evaluate(LAYOUT)
        name = f'{lang} {w}x{h}'
        run.check(f'{name}: six tiles', m['count'] == 6, m['count'])
        run.check(f'{name}: {2 if w < 900 else 3} columns', m['columns'] == (2 if w < 900 else 3), m['columns'])
        run.check(f'{name}: no sideways scroll', m['overflow'] <= 0, m['overflow'])
        run.check(f'{name}: no clipped label', not m['clipped'], m['clipped'])
        run.check(f'{name}: no inner scrollbar', not m['scrollers'], m['scrollers'])
        run.check(f'{name}: targets at least 44px', not m['small'], m['small'])
        run.check(f'{name}: labels at least 12px', m['labelFont'] >= 12, m['labelFont'])
        run.check(f'{name}: tiles inside the scene width', all(t['x'] >= -0.5 and t['r'] <= m['vw'] + .5 for t in m['tiles']))
        run.check(f'{name}: six marks centred in their tiles (within 1px)', max(m['centred']) <= 1, m['centred'])
        bottom = max(t['b'] for t in m['tiles'])
        fits.append((w, h, round(m['scene']['h']), round(bottom), bottom <= m['vh']))
        run.check(f'{name}: no page errors', not errors and not await page.evaluate('window.__cw.csp.length'), errors)
        await ctx.close()
    print(f'MEASURE {lang} overview (viewport, scene height, last tile bottom with the scene at the top, all six in one screen):')
    for row in fits:
        print('   ', row)
    ordinary = [r for r in fits if (r[0], r[1]) in ((390, 844), (430, 932), (768, 1024), (1024, 768), (1440, 900), (1920, 1080))]
    run.check(f'{lang}: all six tiles in one screen at ordinary viewports', all(r[4] for r in ordinary), ordinary)


async def records(browser, run, base, lang, context, label):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, context, base, prefix + '/certificates')
    touch = context.get('has_touch')
    await to_scene(page)
    rest = await page.evaluate(STATE)
    for index, (rid, image, verify) in enumerate(RECORDS):
        tile = page.locator('.cw-tile').nth(index)
        title = (await tile.locator('.cw-tile-title').text_content()).strip()
        before = await page.evaluate('scrollY')
        if touch:
            await tile.tap()
        else:
            await tile.click()
        await settle(page)
        s = await page.evaluate(STATE)
        name = f'{lang} {label}: {rid}'
        run.check(f'{name} opens its own record', s['open'] == ['cw-' + rid] and s['phase'] == 'detail', s)
        detail = page.locator('#cw-' + rid)
        run.check(f'{name} shows the tile\'s title', (await detail.locator('.cw-name').text_content()).strip() == title)
        run.check(f'{name} focuses the record', s['focus'] == f'cw-{rid}-title', s['focus'])
        run.check(f'{name} announces it', title in s['status'], s['status'])
        run.check(f'{name} hides the tiles from focus', s['inert'] is True)
        run.check(f'{name} keeps the stage height', abs(s['stage'] - rest['stage']) <= 2, (rest['stage'], s['stage']))
        run.check(f'{name} does not move the page', abs(s['scrollY'] - before) <= 2, (before, s['scrollY']))
        run.check(f'{name} leaves no animation running', s['running'] == 0, s['running'])
        if image:
            await detail.locator('[data-cw-tab="document"]').evaluate('b => b.offsetParent && b.click()')
            await page.wait_for_timeout(150)
            img = await detail.locator('.cw-doc-image').evaluate("""i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, w: i.getBoundingClientRect().width, h: i.getBoundingClientRect().height, ratio: i.naturalWidth / i.naturalHeight, fit: getComputedStyle(i).objectFit, inside: (() => { const d = i.closest('.cw-detail').getBoundingClientRect(), b = i.getBoundingClientRect(); return b.top >= d.top - .5 && b.bottom <= d.bottom + .5 && b.left >= d.left - .5 && b.right <= d.right + .5; })() })""")
            run.check(f'{name} shows its own document', img['src'].split('?')[0] == image and img['ok'], img)
            run.check(f'{name} document keeps its proportions, unclipped', abs(img['w'] / img['h'] - img['ratio']) < .03 and img['inside'], img)
            await detail.locator('[data-cw-tab="details"]').evaluate('b => b.offsetParent && b.click()')
        else:
            run.check(f'{name} says plainly there is no document', await detail.locator('.cw-doc-missing').is_visible())
        links = await detail.locator('.cw-verify').evaluate_all('a => a.map(x => x.getAttribute("href"))')
        run.check(f'{name} keeps its own public link', links == ([verify] if verify else []), links)
        before = await page.evaluate('scrollY')
        if index % 2:
            await page.keyboard.press('Escape')
        else:
            await detail.locator('.cw-close').click()
        await settle(page)
        s = await page.evaluate(STATE)
        run.check(f'{name} closes back to the overview', s['phase'] == 'overview' and not s['open'] and not s['inert'], s)
        run.check(f'{name} returns focus to its tile', await tile.evaluate('t => document.activeElement === t'))
        run.check(f'{name} close does not move the page', abs(s['scrollY'] - before) <= 2, (before, s['scrollY']))
        run.check(f'{name} leaves nothing behind', s['held'] == 0, s['held'])
    # additional training: the same stage, everything not on a tile
    await page.locator('.cw-extra').click()
    await settle(page)
    s = await page.evaluate(STATE)
    text = await page.locator('#cw-additional').text_content()
    run.check(f'{lang} {label}: additional training opens in the same stage', s['open'] == ['cw-additional'] and abs(s['stage'] - rest['stage']) <= 2, s)
    run.check(f'{lang} {label}: additional training keeps Web3', 'Web3' in text and 'IT GEEK' in text)
    await page.keyboard.press('Escape')
    await settle(page)
    run.check(f'{lang} {label}: focus back on Additional training', await page.locator('.cw-extra').evaluate('t => document.activeElement === t'))
    run.check(f'{lang} {label}: no page or CSP errors', not errors and not await page.evaluate('window.__cw.csp'), (errors, await page.evaluate('window.__cw.csp')))
    await ctx.close()


async def keyboard(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}), base, prefix + '/certificates')
    await to_scene(page)
    tile = page.locator('.cw-tile').nth(4)
    await tile.focus()
    await page.keyboard.press('Enter')
    await settle(page)
    s = await page.evaluate(STATE)
    run.check(f'{lang} keyboard: Enter opens', s['open'] == ['cw-cisco-cybersecurity'], s)
    await page.keyboard.press('Shift+Tab')
    shift = await page.evaluate("document.activeElement.className")
    run.check(f'{lang} keyboard: the close control is next to the title', 'cw-close' in shift, shift)
    focusable_tiles = await page.evaluate("[...document.querySelectorAll('.cw-tile')].some(t => t.matches(':focus'))")
    run.check(f'{lang} keyboard: no focus in the hidden tiles', not focusable_tiles)
    await page.keyboard.press('Enter')  # on the close control
    await settle(page)
    run.check(f'{lang} keyboard: Enter on close returns to the tile', await tile.evaluate('t => document.activeElement === t'))
    y = await page.evaluate('scrollY')
    await page.keyboard.press(' ')
    await settle(page)
    s = await page.evaluate(STATE)
    run.check(f'{lang} keyboard: Space opens and does not scroll', s['open'] == ['cw-cisco-cybersecurity'] and abs(s['scrollY'] - y) <= 2, s)
    # the page still scrolls natively with a record open, and nothing locks it
    run.check(f'{lang} keyboard: no scroll lock while open', 'hidden' not in s['bodyOverflow'], s['bodyOverflow'])
    await page.mouse.move(700, 450)
    await page.mouse.wheel(0, 300)
    moved = 0
    for _ in range(120):  # the page scrolls smoothly; give a slow renderer time to move it
        await page.wait_for_timeout(25)
        moved = await page.evaluate('scrollY') - s['scrollY']
        if moved > 100: break
    run.check(f'{lang} keyboard: the wheel scrolls the page while a record is open', moved > 100, moved)
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(700)
    # hover, every tile: its own light on the border and glow, the mark scales ~1.05, one sweep,
    # the tile keeps its size and place
    await page.evaluate('document.activeElement?.blur()')  # keyboard focus lights a tile too
    await page.mouse.move(5, 5); await page.wait_for_timeout(500)
    lights = ['rgb(24, 104, 219)', 'rgb(103, 66, 167)', 'rgb(188, 151, 76)', 'rgb(15, 98, 254)', 'rgb(8, 126, 157)', 'rgb(22, 117, 108)']
    probe = "t => { const b = t.getBoundingClientRect(), s = getComputedStyle(t), l = t.querySelector('.cw-tile-logo, .cw-wordmark'); return { box: [b.left, b.top, b.width, b.height], border: s.borderTopColor, shadow: s.boxShadow, light: s.getPropertyValue('--cw-light').trim(), scale: new DOMMatrix(getComputedStyle(l).transform === 'none' ? undefined : getComputedStyle(l).transform).a, sweep: getComputedStyle(t, '::before').transform }; }"
    for index in range(6):
        tile = page.locator('.cw-tile').nth(index)
        await tile.evaluate("t => t.scrollIntoView({block: 'center', behavior: 'instant'})"); await page.wait_for_timeout(100)
        rest = await tile.evaluate(probe)
        await tile.hover()
        # the sweep is the reflection's transform transition on ::before; seen as the browser runs it,
        # which also holds where a frame takes longer than the sweep (no GPU)
        swept = False
        for _ in range(40):
            await page.wait_for_timeout(25)
            if await tile.evaluate("t => t.getAnimations({ subtree: true }).some(a => a.transitionProperty === 'transform' && a.effect?.pseudoElement === '::before')"):
                swept = True
                break
        await hover_settled(page)
        lit = await tile.evaluate(probe)
        label = f'{lang} hover {index + 1}'
        run.check(f'{label}: the tile keeps its size and place', all(abs(a - b) < .5 for a, b in zip(rest['box'], lit['box'])), (rest['box'], lit['box']))
        run.check(f'{label}: the border lights in the issuer colour', lit['border'] != rest['border'] and lit['shadow'].count('rgb') >= 2 and lit['shadow'] != rest['shadow'], (rest['border'], lit['border'], lit['shadow']))
        run.check(f'{label}: lit by its own brand', lit['light'].lower() in ('#1868db', '#6742a7', '#bc974c', '#0f62fe', '#087e9d', '#16756c'), lit['light'])
        run.check(f'{label}: the mark scales subtly (1.04-1.06)', 1.04 <= lit['scale'] <= 1.06, lit['scale'])
        run.check(f'{label}: one light sweep crosses the surface', swept and lit['sweep'] != rest['sweep'], (swept, rest['sweep'], lit['sweep']))
        await page.mouse.move(5, 5); await hover_settled(page)
    # rapid pointer movement across the tiles: nothing stays lit
    for index in [0, 4, 1, 5, 2, 3, 0, 5]:
        await page.locator('.cw-tile').nth(index).hover(); await page.wait_for_timeout(40)
    await page.mouse.move(5, 5); await hover_settled(page)
    scales = await page.evaluate("[...document.querySelectorAll('.cw-tile-logo, .cw-tile .cw-wordmark')].map(l => getComputedStyle(l).transform)")
    run.check(f'{lang} rapid hover: every tile back at rest', all(s in ('none', 'matrix(1, 0, 0, 1, 0, 0)') for s in scales), scales)
    # the aurora: three soft layers, decorative, moving slowly and continuously, even under the pointer
    aurora = await page.evaluate("""(() => { const a = document.querySelector('.cw-aurora');
      const list = [...a.children].flatMap(i => i.getAnimations()).map(x => [x.playState, x.effect.getTiming().duration, x.effect.getTiming().direction]);
      return { hidden: a.getAttribute('aria-hidden'), pointer: getComputedStyle(a).pointerEvents, list,
        filters: [...a.children].map(i => getComputedStyle(i).filter) }; })()""")
    run.check(f'{lang} aurora: three decorative layers, hidden from assistive technology', aurora['hidden'] == 'true' and aurora['pointer'] == 'none' and len(aurora['list']) == 3, aurora)
    run.check(f'{lang} aurora: running, 18-24s, alternate, no animated filter', all(s == 'running' and 18000 <= d <= 24000 and dr == 'alternate' for s, d, dr in aurora['list']) and all(f == 'none' for f in aurora['filters']), aurora)
    first = await page.evaluate("[...document.querySelectorAll('.cw-aurora i')].map(i => getComputedStyle(i).transform)")
    await page.locator('.cw-tile').nth(2).hover(); await page.wait_for_timeout(1500)
    later = await page.evaluate("[...document.querySelectorAll('.cw-aurora i')].map(i => getComputedStyle(i).transform)")
    run.check(f'{lang} aurora: visibly moving, also while a tile is hovered', all(a != b for a, b in zip(first, later)), (first, later))
    await page.mouse.move(5, 5)
    run.check(f'{lang} keyboard: no errors', not errors, errors)
    await ctx.close()


async def motion(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}), base, prefix + '/certificates')
    armed = await page.evaluate("document.querySelector('.cw-scene').hasAttribute('data-cw-armed')")
    run.check(f'{lang} motion: the entrance waits below the fold', armed)
    await page.evaluate("document.querySelector('.cw-grid').scrollIntoView({block: 'center', behavior: 'instant'})")
    await page.wait_for_timeout(80)
    entrance = await page.evaluate("""document.getAnimations().filter(a => a.effect.target.classList?.contains('cw-tile')).map(a => { const t = a.effect.getTiming(); return [t.delay, t.duration]; })""")
    run.check(f'{lang} motion: six tiles enter, 55ms apart, 450ms each, within 800ms',
              len(entrance) == 6 and [d for d, _ in entrance] == [i * 55 for i in range(6)] and all(d == 450 for _, d in entrance) and max(a + b for a, b in entrance) <= 800, entrance)
    await page.wait_for_timeout(900)
    run.check(f'{lang} motion: every tile visible after the entrance', await page.evaluate("[...document.querySelectorAll('.cw-tile')].every(t => getComputedStyle(t).opacity === '1')"))
    await page.evaluate("scrollBy(0, -400)"); await page.wait_for_timeout(300)
    await page.evaluate("document.querySelector('.cw-grid').scrollIntoView({block: 'center', behavior: 'instant'})"); await page.wait_for_timeout(80)
    again = await page.evaluate("document.getAnimations().filter(a => a.effect.target.classList?.contains('cw-tile')).length")
    run.check(f'{lang} motion: the entrance plays once', again == 0, again)
    for index, brand in enumerate(['atlassian', 'tuwaiq', 'sce', 'ibm', 'cisco', 'skillsbuild']):
        await page.locator('.cw-tile').nth(index).click()
        await page.wait_for_timeout(30)
        timing = await page.evaluate("""(() => {
          const d = document.querySelector('.cw-detail[data-open]');
          const list = document.getAnimations().filter(a => d.contains(a.effect.target)).map(a => { const t = a.effect.getTiming(); const k = a.effect.getKeyframes();
            return { on: a.effect.target === d ? 'detail' : a.effect.target.closest('.cw-motif') ? 'motif' : a.effect.target.className, delay: t.delay, duration: t.duration, props: Object.keys(k[0]).filter(p => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)), from: k[0] }; });
          return list; })()""")
        end = max(t['delay'] + t['duration'] for t in timing)
        geometry = [t for t in timing if t['on'] == 'detail' and 'clipPath' in t['props']]
        motifs = [t for t in timing if t['on'] == 'motif']
        doc = [t for t in timing if 'cw-doc' in str(t['on'])]
        run.check(f'{lang} motion {brand}: opens from the tile within 800ms', end <= 800 and geometry and geometry[0]['duration'] == 550, (end, geometry))
        run.check(f'{lang} motion {brand}: the brand motif plays once, 350-400ms', motifs and all(t['duration'] <= 400 for t in motifs) and max(t['delay'] + t['duration'] for t in motifs) <= 800, motifs)
        if brand != 'sce':
            run.check(f'{lang} motion {brand}: document rises 600ms from 180ms', doc and doc[0]['duration'] == 600 and doc[0]['delay'] == 180, doc)
        await settle(page)
        logo_intact = await page.evaluate("[...document.querySelectorAll('.cw-detail[data-open] .cw-meta-logo')].every(l => getComputedStyle(l).transform === 'none' && getComputedStyle(l).filter === 'none')")
        run.check(f'{lang} motion {brand}: the issuer mark is never altered', logo_intact)
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(30)
        closing = await page.evaluate("document.getAnimations().filter(a => a.effect.target.classList?.contains('cw-detail') && 'clipPath' in a.effect.getKeyframes()[0]).map(a => a.effect.getTiming().duration)")
        run.check(f'{lang} motion {brand}: closes back into the tile in 550ms', closing == [550], closing)
        await settle(page)
    # rapid input: open, escape mid-way, open another, open the extra, settle
    tiles = page.locator('.cw-tile')
    for step in range(6):
        await tiles.nth(step % 6).click(force=True, no_wait_after=True)
        await page.wait_for_timeout(90)
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(60)
    await tiles.nth(2).click(force=True)
    await page.wait_for_timeout(120)
    await page.locator('.cw-extra').click()
    await settle(page)
    s = await page.evaluate(STATE)
    run.check(f'{lang} rapid: settles on the last choice', s['open'] == ['cw-additional'] and s['phase'] == 'detail' and s['running'] == 0, s)
    await page.keyboard.press('Escape'); await settle(page)
    s = await page.evaluate(STATE)
    run.check(f'{lang} rapid: back to a clean overview', s['phase'] == 'overview' and not s['open'] and s['held'] == 0, s)
    # a resize mid-transition settles at once on the right final state
    await tiles.nth(3).click()
    await page.wait_for_timeout(150)
    await page.set_viewport_size({'width': 1024, 'height': 768})
    await page.wait_for_timeout(120)
    s = await page.evaluate(STATE)
    clip = await page.evaluate("getComputedStyle(document.querySelector('#cw-ibm-technical-support')).clipPath")
    run.check(f'{lang} resize mid-open: settled, whole', s['phase'] == 'detail' and s['running'] == 0 and clip == 'none', (s, clip))
    await page.keyboard.press('Escape'); await page.wait_for_timeout(100)
    await page.set_viewport_size({'width': 1440, 'height': 900}); await page.wait_for_timeout(200)
    s = await page.evaluate(STATE)
    run.check(f'{lang} resize mid-close: settled in the overview', s['phase'] == 'overview' and not s['open'], s)
    run.check(f'{lang} motion: no errors', not errors, errors)
    await ctx.close()


async def orientation(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True), base, prefix + '/certificates')
    await to_scene(page)
    await page.locator('.cw-tile').nth(1).tap()
    await page.wait_for_timeout(200)
    await page.set_viewport_size({'width': 844, 'height': 390})
    await page.wait_for_timeout(500)
    s = await page.evaluate(STATE)
    m = await page.evaluate(LAYOUT)
    run.check(f'{lang} turn: the record stays open and settled', s['open'] == ['cw-tuwaiq-agile-scrum-master'] and s['phase'] == 'detail' and s['running'] == 0, s)
    run.check(f'{lang} turn: no sideways scroll', m['overflow'] <= 0, m['overflow'])
    await page.set_viewport_size({'width': 390, 'height': 844}); await page.wait_for_timeout(400)
    tab = page.locator('#cw-tuwaiq-agile-scrum-master [data-cw-tab="document"]')
    run.check(f'{lang} phone: Details / Document tabs on a narrow screen', await tab.is_visible())
    await tab.tap(); await page.wait_for_timeout(200)
    shown = await page.evaluate("(() => { const d = document.querySelector('#cw-tuwaiq-agile-scrum-master'); return [getComputedStyle(d.querySelector('.cw-meta')).display, getComputedStyle(d.querySelector('.cw-doc')).display, d.querySelector('[data-cw-tab=document]').getAttribute('aria-pressed')]; })()")
    run.check(f'{lang} phone: the Document tab shows the document alone', shown == ['none', 'grid', 'true'], shown)
    await page.locator('#cw-tuwaiq-agile-scrum-master .cw-close').tap(); await settle(page)
    s = await page.evaluate(STATE)
    run.check(f'{lang} phone: closed by touch', s['phase'] == 'overview', s)
    run.check(f'{lang} turn: no errors', not errors, errors)
    await ctx.close()


async def reduced(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce'), base, prefix + '/certificates')
    run.check(f'{lang} reduced: no entrance', not await page.evaluate("document.querySelector('.cw-scene').hasAttribute('data-cw-armed')"))
    still = await page.evaluate("[[...document.querySelectorAll('.cw-aurora i')].flatMap(i => i.getAnimations()).length, getComputedStyle(document.querySelector('.cw-aurora i')).opacity, getComputedStyle(document.querySelector('.cw-tile'), '::before').display]")
    run.check(f'{lang} reduced: a still aurora, no sweep', still[0] == 0 and float(still[1]) > 0 and still[2] == 'none', still)
    await to_scene(page)
    await page.locator('.cw-tile').nth(0).click()
    await page.wait_for_timeout(20)
    kinds = await page.evaluate("document.getAnimations().filter(a => a.effect.target.closest?.('.cw-scene')).map(a => [a.effect.getTiming().duration, Object.keys(a.effect.getKeyframes()[0]).filter(p => !['offset', 'easing', 'composite', 'computedOffset'].includes(p))])")
    run.check(f'{lang} reduced: opacity only, 100ms at most', kinds and all(d <= 100 and props == ['opacity'] for d, props in kinds), kinds)
    await settle(page, 1500)
    s = await page.evaluate(STATE)
    run.check(f'{lang} reduced: open at once', s['phase'] == 'detail', s)
    await page.keyboard.press('Escape'); await settle(page, 1500)  # a 100ms fade, however slow the frames
    run.check(f'{lang} reduced: closed at once', (await page.evaluate(STATE))['phase'] == 'overview')
    run.check(f'{lang} reduced: no errors', not errors, errors)
    await ctx.close()


async def no_script(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}, java_script_enabled=False), base, prefix + '/certificates', init=False)
    visible = await page.locator('.cw-tile').evaluate_all("ts => ts.filter(t => getComputedStyle(t).opacity === '1' && t.getBoundingClientRect().height > 40).length")
    run.check(f'{lang} no script: six tiles shown', visible == 6, visible)
    await page.locator('.cw-tile').nth(3).click()
    await page.wait_for_timeout(300)
    shown = await page.evaluate("[...document.querySelectorAll('.cw-detail')].filter(d => getComputedStyle(d).display !== 'none').map(d => d.id)")
    run.check(f'{lang} no script: a tile shows its record in the stage', shown == ['cw-ibm-technical-support'], shown)
    run.check(f'{lang} no script: the document is there', await page.locator('#cw-ibm-technical-support .cw-doc-image').is_visible())
    await page.locator('#cw-ibm-technical-support .cw-close').click()
    await page.wait_for_timeout(300)
    shown = await page.evaluate("[...document.querySelectorAll('.cw-detail')].filter(d => getComputedStyle(d).display !== 'none').length")
    run.check(f'{lang} no script: close returns to the tiles', shown == 0, shown)
    await ctx.close()


async def direct(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}), base, prefix + '/certificates#cw-cisco-cybersecurity')
    await page.wait_for_timeout(600)
    s = await page.evaluate(STATE)
    run.check(f'{lang} direct link: opens that record in place', s['open'] == ['cw-cisco-cybersecurity'] and s['phase'] == 'detail', s)
    await page.keyboard.press('Escape'); await settle(page)
    await page.reload(); await page.wait_for_timeout(600)
    await page.goto(base + prefix + '/certificates'); await page.wait_for_timeout(500)
    run.check(f'{lang} reload: starts on the overview', (await page.evaluate(STATE))['phase'] == 'overview')
    # back and forward to the page: still one scene, working
    await page.goto(base + prefix + '/about'); await page.go_back(); await page.wait_for_timeout(600)
    await to_scene(page)
    await page.locator('.cw-tile').nth(5).click(); await settle(page)
    run.check(f'{lang} back to the page: tiles still open records', (await page.evaluate(STATE))['open'] == ['cw-ibm-data-fundamentals'])
    run.check(f'{lang} direct: no errors', not errors, errors)
    await ctx.close()


async def zoom_and_text(browser, run, base, lang):
    """200% zoom (half the CSS width at twice the pixels) and a 150% default text size."""
    prefix = '/ar' if lang == 'ar' else ''
    for label, context, text in (('200% zoom', dict(viewport={'width': 720, 'height': 450}, device_scale_factor=2), None),
                                 ('large text', dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True), '150%'),
                                 ('large text desktop', dict(viewport={'width': 1440, 'height': 900}), '150%')):
        ctx, page, errors = await new_page(browser, context, base, prefix + '/certificates')
        if text:
            await page.evaluate(f"document.documentElement.style.fontSize = '{text}'")
        await to_scene(page)
        m = await page.evaluate(LAYOUT)
        run.check(f'{lang} {label}: no sideways scroll', m['overflow'] <= 0, m['overflow'])
        run.check(f'{lang} {label}: no clipped label', not m['clipped'], m['clipped'])
        for index in (0, 2, 5):
            await page.locator('.cw-tile').nth(index).click(); await settle(page)
            inside = await page.evaluate("""(() => { const d = document.querySelector('.cw-detail[data-open]'), r = d.getBoundingClientRect();
              return [...d.querySelectorAll('.cw-meta > *, .cw-detail-head > *, .cw-doc')].filter(e => e.offsetParent).every(e => { const b = e.getBoundingClientRect(); return b.bottom <= r.bottom + .5 && b.right <= r.right + .5 && b.left >= r.left - .5; }); })()""")
            ov = await page.evaluate('document.documentElement.scrollWidth - innerWidth')
            run.check(f'{lang} {label}: record {index + 1} readable, nothing cut off', inside and ov <= 0, (inside, ov))
            await page.keyboard.press('Escape'); await settle(page)
        run.check(f'{lang} {label}: no errors', not errors, errors)
        await ctx.close()


CONTRAST = """(() => {
  const rgb = c => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
  const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const bg = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\\(.*,\\s*0\\)/.test(c) && c !== 'transparent') return c; } return 'rgb(255,255,255)'; };
  const out = [];
  for (const d of [null, ...document.querySelectorAll('.cw-detail')]) {
    if (d) d.dataset.open = '';
    const root = d || document.querySelector('.cw-grid').parentElement.parentElement;
    for (const e of root.querySelectorAll(d ? '.cw-kind, .cw-issuer, .cw-name, .cw-line, .cw-list span, .cw-list small, .cw-verify, .cw-doc-open, .cw-doc-missing p, .cw-list-label' : '.cw-bar, .cw-label, .cw-title, .cw-tile-issuer, .cw-tile-title, .cw-tile-index, .cw-hint, .cw-extra')) {
      if (!e.offsetParent) continue;
      const a = lum(getComputedStyle(e).color), b = lum(bg(e));
      out.push([(d ? d.id + ' ' : '') + e.className, Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 100) / 100]);
    }
    if (d) delete d.dataset.open;
  }
  return out;
})()"""


async def contrast(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce'), base, prefix + '/certificates')
    await page.evaluate("document.querySelector('.cw-stage').dataset.phase = 'detail'")
    pairs = await page.evaluate(CONTRAST)
    low = [p for p in pairs if p[1] < 4.5]
    run.check(f'{lang} contrast: every text at least 4.5:1 on its background ({len(pairs)} checked)', not low, low)
    print(f'MEASURE {lang} lowest contrast:', sorted(pairs, key=lambda p: p[1])[:3])
    await ctx.close()


async def page_parts(browser, run, base, lang):
    prefix = '/ar' if lang == 'ar' else ''
    ctx, page, errors = await new_page(browser, dict(viewport={'width': 1440, 'height': 900}), base, prefix + '/certificates')
    marquee = page.locator('.logo-marquee')
    await marquee.scroll_into_view_if_needed(); await page.wait_for_timeout(300)
    play = "document.querySelector('.logo-marquee-track').getAnimations()[0]?.playState"
    run.check(f'{lang} marquee: runs', await page.evaluate(play) == 'running')
    await marquee.locator('button').click(); await page.wait_for_timeout(100)
    paused = await page.evaluate(play)
    await marquee.locator('button').click(); await page.wait_for_timeout(100)
    run.check(f'{lang} marquee: pauses and resumes', paused == 'paused' and await page.evaluate(play) == 'running', paused)
    order = await page.evaluate("""(() => { const at = s => document.querySelector(s) ? [...document.querySelectorAll('main *')].indexOf(document.querySelector(s)) : -1;
      return [at('.kku-scene'), at('.logo-marquee'), at('.cw-scene'), at('.footer')]; })()""")
    run.check(f'{lang} page: KKU, marquee, Credential World in that order', order[0] < order[1] < order[2] and order[0] >= 0, order)
    lists = await page.evaluate("document.querySelectorAll('main .profile-feature, main .credential-list, main #courses').length")
    run.check(f'{lang} page: no second course list', lists == 0, lists)
    await page.evaluate("document.querySelector('.kku-achievement').scrollIntoView({block: 'center', behavior: 'instant'})")
    await page.wait_for_timeout(1500)  # the GPA counts up once it is in view
    kku = await page.evaluate("[document.querySelector('.kku-gpa-value')?.textContent, document.querySelector('.kku-honors')?.textContent.trim()]")
    run.check(f'{lang} page: the KKU GPA and honours as before', kku[0] == '4.53' and kku[1] in ('Graduated with Honors', 'التخرج بمرتبة الشرف'), kku)
    pinned = await page.evaluate("[...document.querySelectorAll('.cw-scene, .cw-scene *')].filter(e => /sticky|fixed/.test(getComputedStyle(e).position)).length")
    run.check(f'{lang} page: nothing pinned in Credential World', pinned == 0, pinned)
    snap = await page.evaluate("[getComputedStyle(document.documentElement).scrollSnapType, getComputedStyle(document.documentElement).scrollBehavior]")
    run.check(f'{lang} page: no snapping added', 'mandatory' not in snap[0] and 'proximity' not in snap[0], snap)
    run.check(f'{lang} page: no errors', not errors, errors)
    await ctx.close()


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='http://127.0.0.1:8800')
    parser.add_argument('--engines', default='chromium,firefox,webkit')
    args = parser.parse_args()
    run = Run()
    async with async_playwright() as pw:
        for engine in args.engines.split(','):
            browser = await getattr(pw, engine).launch()
            print('==', engine, browser.version)
            phone = dict(viewport={'width': 390, 'height': 844}, has_touch=True) if engine == 'firefox' else dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
            for lang in ('en', 'ar'):
                await overview(browser, run, args.base, lang)
                await records(browser, run, args.base, lang, dict(viewport={'width': 1440, 'height': 900}), f'{engine} desktop')
                await records(browser, run, args.base, lang, phone, f'{engine} phone')
                await keyboard(browser, run, args.base, lang)
                await reduced(browser, run, args.base, lang)
                await no_script(browser, run, args.base, lang)
                await direct(browser, run, args.base, lang)
                if engine == 'chromium':
                    await motion(browser, run, args.base, lang)
                    await orientation(browser, run, args.base, lang)
                    await zoom_and_text(browser, run, args.base, lang)
                    await contrast(browser, run, args.base, lang)
                    await page_parts(browser, run, args.base, lang)
            await browser.close()
    print(f'{run.passed} passed, {len(run.failed)} failed')
    sys.exit(1 if run.failed else 0)

asyncio.run(main())
