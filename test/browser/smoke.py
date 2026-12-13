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
            await expect(page.locator("#projects .track-project")).to_have_count(3)
            assert not await page.locator(".journey").evaluate("el => el.classList.contains('is-live')")
            await page.locator('[data-track-mode="index"]:visible').click()
            if width >= 900:
                await page.locator('[data-track-select][href="#project-waf"]').click()
                await expect(page.locator("#projects .is-track-current")).to_have_attribute("id", "project-waf")
            await page.locator('#project-waf .track-explore').click()
            await page.wait_for_url("**/work/waf")
            await page.go_back()
            await expect(page.locator("#projects .is-track-current")).to_have_attribute("id", "project-waf")
            await page.goto(base + prefix + "/certificates")
            links = page.locator(".credential-open")
            await expect(links).to_have_count(6)
            await expect(page.locator(".logo-marquee-group")).to_have_count(1)
            await links.nth(3).scroll_into_view_if_needed()
            await links.nth(3).focus()
            position = await page.evaluate("scrollY")
            await links.nth(3).press("Enter")
            viewer = page.locator(".credential-dialog")
            await expect(viewer).to_be_visible()
            await expect(viewer.locator(".credential-verify")).to_have_attribute("href", await page.locator(".credential-list .credential-verify").first.get_attribute("href"))
            await page.keyboard.press("ArrowLeft" if prefix else "ArrowRight")
            await expect(viewer.locator("[data-credential-dialog-current]")).to_have_text("05")
            await page.keyboard.press("Escape")
            await expect(viewer).to_be_hidden()
            await expect(links.nth(3)).to_be_focused()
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
            await expect(page.locator(".credential-list .credential-verify")).to_have_count(3)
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
        await page.locator('[data-track-mode="index"]:visible').click()
        await expect(page.locator("#projects")).to_have_attribute("data-mode", "index")
        if await page.locator("html").get_attribute("data-track-transition") is not None:
            assert await page.locator(".route-curtain").evaluate("el => getComputedStyle(el).viewTransitionName") == "none"
        await page.wait_for_function("() => !document.documentElement.hasAttribute('data-track-transition')")
        await page.locator('[data-track-mode="exhibition"]:visible').click()
        await expect(page.locator("#projects")).to_have_attribute("data-mode", "exhibition")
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
        cards = page.locator(".credential-trigger")
        await cards.first.scroll_into_view_if_needed()
        for index in [1, 3, 5, 2, 4]:
            await cards.nth(index).dispatch_event("pointerenter", {"pointerType": "mouse"})
            assert await page.locator(".credential-pile > .credential-sheet").count() <= 3
        await expect(page.locator("[data-credential-current]")).to_have_text("05")
        await expect(page.locator(".credential-pile > .credential-sheet")).to_have_count(1)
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
        await page.locator(".credential-open").nth(3).tap()
        viewer = page.locator(".credential-dialog")
        await expect(viewer).to_be_visible()
        await viewer.locator("[data-credential-close]").tap()
        await expect(viewer).to_be_hidden()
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
