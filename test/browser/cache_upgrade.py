"""Exercise a transitive module upgrade in the same warmed browser context."""
import asyncio
import subprocess
from pathlib import Path

from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
SERVER = r"""
import http from 'node:http';
import { reviseAssets } from './tools/revise-assets.mjs';
function build(value) {
  const records = {
    '/': ['text/html', '<script type="module" src="/entry.js"></script><link rel="stylesheet" href="/site.css">'],
    '/entry.js': ['text/javascript', 'import { version } from "./leaf.js"; document.body.textContent = version;'],
    '/leaf.js': ['text/javascript', 'export const version = "' + value + '";'],
    '/site.css': ['text/css', 'body { color: black }'],
  };
  reviseAssets(records);
  return records;
}
const builds = [build('A'), build('B')];
let version = 0;
const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  if (pathname === '/switch') {
    version = 1;
    response.writeHead(204).end();
    return;
  }
  const [type, body] = builds[version][pathname] ?? [];
  response.writeHead(type ? 200 : 404, {
    'Content-Type': type ?? 'text/plain',
    'Cache-Control': pathname === '/' ? 'no-store' : 'public, max-age=300',
  }).end(body);
});
server.listen(0, '127.0.0.1', () => console.log(server.address().port));
"""


async def main():
    server = subprocess.Popen(["node", "--input-type=module", "-e", SERVER], cwd=ROOT, stdout=subprocess.PIPE, text=True)
    try:
        base = "http://127.0.0.1:" + str(int(server.stdout.readline()))
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch()
            try:
                page = await browser.new_page()
                await page.goto(base)
                await expect(page.locator("body")).to_have_text("A")
                before = await page.locator("script").get_attribute("src")
                await page.goto(base + "/?warm")
                await expect(page.locator("body")).to_have_text("A")
                assert (await page.request.get(base + "/switch")).status == 204
                await page.goto(base + "/?upgrade")
                await expect(page.locator("body")).to_have_text("B")
                assert await page.locator("script").get_attribute("src") != before
                print("Warmed Chromium loaded build B after a change only in a transitive module")
            finally:
                await browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    asyncio.run(main())
