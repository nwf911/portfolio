import assert from 'node:assert/strict';
import test from 'node:test';
import { reviseAssets } from '../tools/revise-assets.mjs';
import { registerRoute, validatePublicPath, validateTranslations } from '../tools/validate-build.mjs';
import { primaryLink } from '../templates/parts.mjs';
import { advance, locate } from '../public/js/journey/transition.js';

test('a transitive script change revises entry points and stylesheet URLs deterministically', () => {
  const build = value => {
    const assets = {
      '/': ['text/html', '<script src="/js/start.js"></script><link href="/css/a.css">'],
      '/js/start.js': ['text/javascript', 'import "./data.js?v=4";'],
      '/js/data.js': ['text/javascript', `export const data = ${value};`],
      '/css/a.css': ['text/css', 'div { background: url(/pic.svg) }'],
      '/pic.svg': ['image/svg+xml', '<svg/>'],
    };
    reviseAssets(assets);
    return assets;
  };
  const before = build(1);
  assert.deepEqual(before, build(1));
  const after = build(2);
  assert.notEqual(before['/'][1], after['/'][1]);
  assert.notEqual(before['/js/start.js'][1], after['/js/start.js'][1]);
  assert.notEqual(before['/css/a.css'][1], after['/css/a.css'][1]);
});

test('build boundaries reject private paths, duplicate routes and incomplete translations', () => {
  assert.doesNotThrow(() => validatePublicPath('images/credentials/jira.webp'));
  for (const path of ['.env', 'images/.git/config.txt', 'cert.pem', 'private/credentials.txt']) {
    assert.throws(() => validatePublicPath(path), /Unsafe public asset/);
  }
  const routes = {};
  registerRoute(routes, '/css/site.css', 'first');
  assert.throws(() => registerRoute(routes, '/css/site.css', 'second'), /Duplicate route/);
  assert.equal(routes['/css/site.css'], 'first');
  assert.throws(() => validateTranslations({ title: { en: 'Title' } }, 'fixture'), /missing ar translation/);
  assert.doesNotThrow(() => validateTranslations({ title: { en: 'Title', ar: null } }, 'fixture'));
  assert.equal(primaryLink('/work?a=1&b=2', '<Work>'), '<a class="action" href="/work?a=1&amp;b=2">&lt;Work&gt;</a>');
  assert.throws(() => primaryLink('//external.example', 'Work'), /Unsupported link/);
});

test('journey transitions interpolate between holds and settle exactly at either destination', () => {
  const holds = [[0, 1], [3, 4], [6, 7]];
  assert.deepEqual(locate(holds, 1), [0, 0, 0]);
  assert.deepEqual(locate(holds, 2), [0, 1, .5]);
  assert.deepEqual(locate(holds, 10), [2, 2, 0]);
  for (const [start, goal] of [[0, 2], [2, 0]]) {
    let position = start, speed = 0;
    for (let frame = 0; frame < 240; frame++) [position, speed] = advance(position, speed, goal, 1 / 60);
    assert.deepEqual([position, speed], [goal, 0]);
  }
});

test('Worker defers binary decoding until GET and reuses the decoded response', async () => {
  const original = globalThis.atob;
  let decodes = 0;
  globalThis.atob = value => { decodes++; return original(value); };
  try {
    const { default: worker } = await import('../dist/worker.mjs?lazy-binary-test');
    const get = (path, method = 'GET') => worker.fetch(new Request('https://example.test' + path, { method }));
    assert.equal(get('/').status, 200);
    assert.equal(get('/images/portrait.webp', 'HEAD').body, null);
    assert.equal(decodes, 0);
    const first = await get('/images/portrait.webp').arrayBuffer();
    const again = await get('/images/portrait.webp').arrayBuffer();
    assert.ok(first.byteLength > 0);
    assert.deepEqual(first, again);
    assert.equal(decodes, 1);
  } finally {
    globalThis.atob = original;
  }
});
