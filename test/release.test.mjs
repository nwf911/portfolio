// A production build (templates/release.mjs) is indexable on its own host only, with canonical and
// hreflang links on every page and a sitemap; the staging build (dist/worker.mjs) has none of that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import staging from '../dist/worker.mjs';
import { pages } from '../templates/index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://portfolio.example';
const built = spawnSync(process.execPath, ['build.mjs'], {
  cwd: root, encoding: 'utf8',
  env: { ...process.env, PORTFOLIO_PRODUCTION_ORIGIN: origin, BUILD_OUT: 'dist/test-production/worker.mjs' },
});
assert.equal(built.status, 0, built.stderr);
const { default: production } = await import(new URL('../dist/test-production/worker.mjs', import.meta.url));
const get = (worker, url) => worker.fetch(new Request(url));

test('a production build is indexable on its own host, with canonical and both languages on every page', async () => {
  assert.match(built.stdout, /production, indexable on https:\/\/portfolio\.example/);
  for (const path of Object.keys(pages)) {
    const response = get(production, origin + path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('X-Robots-Tag'), null, path);
    const page = await response.text();
    assert.doesNotMatch(page, /name="robots"|workers\.dev/, path);
    const english = path === '/ar' ? '/' : path.replace(/^\/ar\//, '/');
    const arabic = english === '/' ? '/ar' : '/ar' + english;
    assert.ok(page.includes(`<link rel="canonical" href="${origin}${path}">`), path);
    assert.ok(page.includes(`<link rel="alternate" hreflang="en" href="${origin}${english}">`), path);
    assert.ok(page.includes(`<link rel="alternate" hreflang="ar" href="${origin}${arabic}">`), path);
    assert.ok(page.includes(`<link rel="alternate" hreflang="x-default" href="${origin}${english}">`), path);
    assert.equal(page.match(/rel="canonical"/g).length, 1, path);
  }
  // another host the same Worker answers on stays out of search
  assert.equal(get(production, 'https://personal-portfolio.someone.workers.dev/').headers.get('X-Robots-Tag'), 'noindex, nofollow');
  // a missing page has no canonical address
  const missing = await get(production, origin + '/missing').text();
  assert.doesNotMatch(missing, /rel="canonical"|og:url/);
});

test('a production build lists every page in its sitemap, named in robots.txt', async () => {
  const sitemap = get(production, origin + '/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('Content-Type'), /^application\/xml/);
  const xml = await sitemap.text();
  const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]).sort();
  assert.deepEqual(listed, Object.keys(pages).map(path => origin + path).sort());
  assert.equal(xml.match(/hreflang="x-default"/g).length, listed.length);
  assert.match(await get(production, origin + '/robots.txt').text(), new RegExp(`Sitemap: ${origin}/sitemap\\.xml`));
});

test('the staging build stays out of search', async () => {
  for (const path of ['/', '/ar/experience', '/work/athar']) {
    const response = get(staging, 'https://personal-portfolio-staging.nf24-wordloop.workers.dev' + path);
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow', path);
    assert.match(await response.text(), /<meta name="robots" content="noindex, nofollow">/, path);
  }
  assert.equal(get(staging, 'https://personal-portfolio-staging.nf24-wordloop.workers.dev/sitemap.xml').status, 404);
  assert.doesNotMatch(await get(staging, 'https://personal-portfolio-staging.nf24-wordloop.workers.dev/robots.txt').text(), /Sitemap/);
});

test('a production address must be a plain https origin', () => {
  for (const bad of ['portfolio.example', 'http://portfolio.example', 'https://portfolio.example/en']) {
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./templates/release.mjs')"], {
      cwd: root, encoding: 'utf8', env: { ...process.env, PORTFOLIO_PRODUCTION_ORIGIN: bad },
    });
    assert.notEqual(run.status, 0, bad);
    assert.match(run.stderr, /PORTFOLIO_PRODUCTION_ORIGIN must be/, bad);
  }
});
