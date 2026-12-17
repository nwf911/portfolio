"""Short browser release gate. Run after node build.mjs."""
import asyncio
import json
import re
import subprocess
from pathlib import Path

from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[2]


async def exercise(browser, base, routes):
    for width, height in [(1440, 900), (390, 844)]:
        page = await browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        for route in routes:
            response = await page.goto(base + route)
            assert response.status == 200, route
            assert await page.title(), route
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), route
            expected = "rtl" if route == "/ar" or route.startswith("/ar/") else "ltr"
            await expect(page.locator("html")).to_have_attribute("dir", expected)
        for prefix in ["", "/ar"]:
            await page.goto(base + prefix + "/experience#projects")
            await expect(page.locator("#projects .sq-panel")).to_have_count(3)
            assert not await page.locator(".journey").evaluate("el => el.classList.contains('is-live')")
            await expect(page.locator("#projects astro-island[ssr]")).to_have_count(0)
            await page.locator("#projects .sq-panel").nth(1).click()
            await expect(page.locator("#projects .sq-panel").nth(1)).to_have_attribute("aria-selected", "true")
            await page.locator("#projects .sq-text[data-shown] .sq-action").click()
            await page.wait_for_url("**/work/waf")
            await page.go_back()
            await expect(page.locator("#projects .sq-panel")).to_have_count(3)
            await page.goto(base + prefix + "/certificates")
            tiles = page.locator(".cw-tile")
            await expect(tiles).to_have_count(6)
            await expect(page.locator(".logo-marquee-group")).to_have_count(1)
            await tiles.nth(3).scroll_into_view_if_needed()
            await tiles.nth(3).focus()
            position = await page.evaluate("scrollY")
            await tiles.nth(3).press("Enter")
            record = page.locator("#cw-ibm-technical-support")
            await expect(record).to_be_visible()
            await expect(record.locator(".cw-verify")).to_have_attribute("href", "https://www.coursera.org/account/accomplishments/verify/RDH2HA1OXY8R")
            await page.keyboard.press("Escape")
            await expect(record).to_be_hidden()
            await expect(tiles.nth(3)).to_be_focused()
            await page.wait_for_function("y => Math.abs(scrollY - y) <= 2", arg=position)
        assert not errors, errors
        await page.close()


async def progressive(browser, base):
    for javascript in [False, True]:
        page = await browser.new_page(java_script_enabled=javascript)
        if javascript:
            await page.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
              HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                return type.startsWith('webgl') ? null : get.call(this, type, ...args);
              };""")
        for prefix in ["", "/ar"]:
            await page.goto(base + prefix + "/experience")
            await expect(page.locator(".journey-chapter h2")).to_have_count(4)
            assert not await page.locator(".journey").evaluate("el => el.classList.contains('is-live')")
            await page.goto(base + prefix + "/certificates")
            await expect(page.locator(".cw-detail .cw-verify")).to_have_count(3)
            await expect(page.locator(".cw-tile")).to_have_count(6)
        await page.close()


async def motion(browser, base):
    page = await browser.new_page(viewport={"width": 1440, "height": 900})
    for prefix in ["", "/ar"]:
        await page.goto(base + prefix + "/experience")
        journey = page.locator(".journey")
        await expect(journey).to_have_class(re.compile(r"\bis-live\b"))
        await page.evaluate("""() => {
          document.querySelector('.journey-nav a[data-to=moe]').click();
          document.querySelector('.journey-nav a[data-to=sdaia]').click();
        }""")
        await expect(journey).to_have_attribute("data-presented", "2", timeout=8000)
        await page.locator("[data-journey-mode]").evaluate("button => button.click()")
        await expect(journey).not_to_have_class(re.compile(r"\bis-live\b"))
        await page.locator("[data-journey-mode]").evaluate("button => button.click()")
        await expect(journey).to_have_class(re.compile(r"\bis-live\b"))
        await page.goto(base + prefix + "/experience#projects")
        await expect(page.locator("#projects astro-island[ssr]")).to_have_count(0)
        await page.locator("#projects .sq-arrow:not([data-back])").click()
        await expect(page.locator("#projects .sq-panel").nth(1)).to_have_attribute("aria-selected", "true")
        await page.goto(base + prefix + "/certificates")
        marquee = page.locator(".logo-marquee")
        await marquee.scroll_into_view_if_needed()
        await page.wait_for_function("() => document.querySelector('.logo-marquee-track').getAnimations()[0]?.playState === 'running'")
        await marquee.locator("button").click()
        await page.wait_for_function("() => document.querySelector('.logo-marquee-track').getAnimations()[0]?.playState === 'paused'")
        await marquee.locator("button").click()
        await page.wait_for_function("() => document.querySelector('.logo-marquee-track').getAnimations()[0]?.playState === 'running'")
        assert await marquee.evaluate("""el => {
          const track = el.querySelector('.logo-marquee-track'), [first, copy] = track.children;
          const animation = track.getAnimations()[0], duration = animation.effect.getTiming().duration;
          const saved = animation.currentTime;
          animation.currentTime = duration - .01;
          const before = copy.getBoundingClientRect().left;
          animation.currentTime = duration + .01;
          const seam = Math.abs(first.getBoundingClientRect().left - before);
          animation.currentTime = saved;
          return seam < .02;
        }""")
        tiles = page.locator(".cw-tile")
        await tiles.first.scroll_into_view_if_needed()
        for index in [1, 3, 5, 2, 4]:
            await tiles.nth(index).click()
            await page.keyboard.press("Escape")
        await tiles.nth(4).click()
        await expect(page.locator(".cw-detail[data-open]")).to_have_count(1)
        await expect(page.locator("#cw-cisco-cybersecurity")).to_be_visible()
        await page.keyboard.press("Escape")
        await expect(page.locator(".cw-detail[data-open]")).to_have_count(0)
    await page.close()


async def projects_link(browser, base):
    """Each project page's "Selected work" link lands on Projects in the moving view, not a
    screen short on the last chapter (Firefox did, before the journey measured itself again)."""
    page = await browser.new_page(viewport={"width": 1280, "height": 800})
    for prefix in ["", "/ar"]:
        await page.goto(base + prefix + "/work/wordloop")
        await page.locator("a.kicker").click()
        await page.wait_for_url("**/experience#projects")
        await expect(page.locator(".journey")).to_have_class(re.compile(r"\bis-live\b"))
        await page.wait_for_load_state("load")
        await page.wait_for_function("() => { const top = document.getElementById('projects').getBoundingClientRect().top; return top > -40 && top < 80; }", timeout=8000)
        await page.wait_for_timeout(1000)  # and it stays there
        top = await page.evaluate("document.getElementById('projects').getBoundingClientRect().top")
        assert -40 < top < 80, f"{prefix or '/'}: Projects starts at {top}px"
    await page.close()


async def mobile_touch(browser, base):
    page = await browser.new_page(viewport={"width": 402, "height": 874},
                                  is_mobile=True, has_touch=True, device_scale_factor=3)
    for prefix in ["", "/ar"]:
        await page.goto(base + prefix + "/experience")
        card = page.locator('.journey-cover-card[data-key="sdaia"] a')
        assert await card.evaluate("""el => {
            const scene = el.closest('.journey-cover-scene');
            scene.dataset.playing = '';
            const canTap = getComputedStyle(el).pointerEvents !== 'none';
            scene.removeAttribute('data-playing');
            return canTap;
        }""")
        await card.tap(timeout=7000)
        await expect(page.locator("#journey-sdaia")).to_be_in_viewport(timeout=8000)
        journey = page.locator(".journey")
        if "is-live" in (await journey.get_attribute("class")).split():
            await expect(journey).to_have_attribute("data-presented", "2")
            # the journey bar is hidden at the owner's request: it must not catch taps, and the
            # chapters and Projects are reached through the page itself
            bar = await page.evaluate("""() => { const n = document.querySelector('.journey-nav'), r = n.getBoundingClientRect();
                return getComputedStyle(n).opacity === '0' && !document.elementFromPoint(innerWidth / 2, Math.min(innerHeight - 4, r.top + r.height / 2))?.closest('.journey-nav'); }""")
            assert bar, "the hidden journey bar catches taps"
            await page.evaluate("document.querySelector('.journey-stations [data-to=\"ammn\"]').click()")
            await expect(journey).to_have_attribute("data-presented", "4")
            await page.evaluate("document.querySelector('.journey-projects').click()")
            await expect(page.locator("#projects .track-header")).to_be_in_viewport()
            await page.locator(".track-back").tap()
            await expect(journey).to_have_attribute("data-presented", "4")
            await expect(page.locator("#journey-ammn h2")).to_be_in_viewport()
        await page.goto(base + prefix + "/certificates")
        await page.locator(".cw-tile").nth(3).tap()
        record = page.locator("#cw-ibm-technical-support")
        await expect(record).to_be_visible()
        await record.locator("[data-cw-close]").tap()
        await expect(record).to_be_hidden()
    await page.close()


async def main():
    routes = json.loads(subprocess.check_output(["node", "tools/list-routes.mjs"], cwd=ROOT))
    server = subprocess.Popen(["node", "tools/serve-worker.mjs", "0"], cwd=ROOT, stdout=subprocess.PIPE, text=True)
    try:
        address = server.stdout.readline().strip()
        assert address.startswith("serving on "), address
        base = "http://127.0.0.1:" + address.split()[-1]
        async with async_playwright() as playwright:
            for name in ["chromium", "firefox", "webkit"]:
                args = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] if name == "chromium" else []
                browser = await getattr(playwright, name).launch(args=args)
                try:
                    await exercise(browser, base, routes)
                    await projects_link(browser, base)
                    if name in {"webkit", "chromium"}:
                        await mobile_touch(browser, base)
                    if name == "chromium":
                        await progressive(browser, base)
                        await motion(browser, base)
                    print(f"{name}: {len(routes)} routes at two widths and bilingual interactions passed", flush=True)
                finally:
                    await browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    asyncio.run(main())
