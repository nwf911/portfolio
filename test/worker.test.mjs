import { createHash } from 'node:crypto';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/worker.mjs';

const fetch = (path, method = 'GET') => worker.fetch(new Request('https://example.test' + path, { method }));

for (const [path, expected] of [
  ['/', 'Nawaf'],
  ['/about', 'About Nawaf'],
  ['/work', 'Selected work'],
  ['/work/wordloop', 'WordLoop'],
  ['/work/atlas', 'Atlas Virtual Company'],
  ['/contact', 'Let’s talk'],
]) {
  test(path + ' serves an accessible staging document', async () => {
    const response = fetch(path);
    const document = await response.text();
    assert.equal(response.status, 200);
    assert.match(document, new RegExp(expected));
    assert.match(document, /<title>.+<\/title>/);
    assert.match(document, /name="description"/);
    assert.equal(document.match(/<h1(?:\s[^>]*)?>/g)?.length, 1);
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    assert.match(response.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
    assert.equal(fetch(path, 'HEAD').body, null);
  });
}

test('assets have suitable content types and can be fetched', () => {
  for (const [path, type] of [
    ['/css/site.css', 'text/css'], ['/js/site.js', 'text/javascript'], ['/favicon.svg', 'image/svg+xml'], ['/robots.txt', 'text/plain'],
  ]) {
    const response = fetch(path);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('Content-Type').startsWith(type));
  }
});

test('every local file a page links to exists', async () => {
  const pages = ['/', '/about', '/work', '/experience', '/education', '/certificates', '/courses', '/contact', '/work/wordloop', '/work/khatwa'];
  for (const page of pages.flatMap(path => [path, '/ar' + (path === '/' ? '' : path)])) {
    const html = await fetch(page).text();
    for (const [, file] of html.matchAll(/(?:src|href)="(\/[^"#?]+\.[a-z0-9]+)"/g)) {
      assert.equal(fetch(file).status, 200, `${page} links to missing ${file}`);
    }
  }
  const css = await fetch('/css/site.css').text();
  for (const [, file] of css.matchAll(/url\("?(\/[^")]+)"?\)/g)) {
    assert.equal(fetch(file).status, 200, `site.css links to missing ${file}`);
  }
});

test('missing paths return a real 404 and home link', async () => {
  const response = fetch('/missing');
  assert.equal(response.status, 404);
  assert.match(await response.text(), /Back to home/);
});

test('only navigation methods are accepted, with trailing slash support', () => {
  assert.equal(fetch('/work/').status, 200);
  const response = fetch('/', 'POST');
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'GET, HEAD');
});

test('welcome intro is home-only and hidden until progressively enabled', async () => {
  const response = fetch('/');
  const home = await response.text();
  const script = home.match(/<script>([\s\S]+?)<\/script>/)?.[1];
  assert.ok(script);
  assert.ok(home.indexOf(script) < home.indexOf('rel="stylesheet"'));
  const hash = createHash('sha256').update(script).digest('base64');
  assert.ok(response.headers.get('Content-Security-Policy').includes(`'sha256-${hash}'`));
  assert.match(home, /class="welcome-screen" aria-label="Welcome" hidden/);
  assert.match(home, /lang="ar" dir="rtl">أهلًا/);
  assert.doesNotMatch(home, /Skip intro/);
  assert.doesNotMatch(await fetch('/about').text(), /class="welcome-screen"/);
});

test('welcome plays on a fresh visit but not when navigating browser history', async () => {
  for (const path of ['/', '/ar']) {
    const home = await fetch(path).text();
    const script = home.match(/<script>([\s\S]*?)<\/script>/)[1];
    for (const [type, referrer, expected] of [
      ['navigate', '', true],
      ['navigate', 'https://example.test/about', false],
      ['reload', 'https://example.test/about', true],
      ['back_forward', '', false],
    ]) {
      let shown = false;
      runInNewContext(script, {
        performance: { getEntriesByType: () => [{ type }] },
        document: { referrer, documentElement: { setAttribute: () => { shown = true; } } },
        location: { hash: '', origin: 'https://example.test' },
        matchMedia: () => ({ matches: false }),
        setTimeout: () => {},
      });
      assert.equal(shown, expected, path + ' ' + type);
    }
  }
});

test('both home pages use the same WebP portrait for compact and wide layouts', async () => {
  for (const path of ['/', '/ar']) {
    const document = await fetch(path).text();
    assert.match(document, /<body class="portrait-home">/);
    assert.match(document, /<img[^>]+\/images\/portrait\.webp/);
    assert.doesNotMatch(document, /portrait-(?:desktop|cutout)\.webp/);
  }
  const response = fetch('/images/portrait.webp');
  assert.equal(response.headers.get('Content-Type'), 'image/webp');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
});

test('retired hero photos are no longer served', () => {
  for (const path of ['/riyadh.webp', '/portrait-desktop.webp', '/portrait-cutout.webp']) {
    assert.equal(fetch(path).status, 404);
  }
});

test('profile sections and the corresponding Arabic pages are served', async () => {
  for (const [route, english, arabic] of [
    ['/experience', 'Professional experience', 'الخبرة المهنية'],
    ['/education', 'Qualifications', 'المؤهلات'],
    ['/courses', 'Courses', 'الدورات'],
    ['/work/atlas', 'Atlas Virtual Company', 'أطلس للشركات الافتراضية'],
  ]) {
    const en = fetch(route);
    const ar = fetch('/ar' + route);
    assert.equal(en.status, 200);
    assert.equal(ar.status, 200);
    assert.match(await en.text(), new RegExp(english));
    const body = await ar.text();
    assert.match(body, /<html lang="ar" dir="rtl">/);
    assert.match(body, new RegExp(arabic));
    assert.ok(body.includes('href="' + route + '" hreflang="en"'));
  }
});

test('language controls and accessible dialog are on both home pages', async () => {
  for (const route of ['/', '/ar']) {
    const home = await fetch(route).text();
    assert.match(home, /<dialog class="site-menu"/);
    assert.equal(home.includes('Pause name animation'), false);
    assert.ok(home.includes('href="' + (route === '/' ? '/ar' : '/') + '" hreflang='));
  }
  const missing = fetch('/ar/missing');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /الصفحة غير موجودة/);
});

test('Arabic web fonts are served as WOFF2 and allowed by CSP', async () => {
  for (const weight of [400, 500]) {
    const response = fetch('/fonts/plex-arabic-' + weight + '.woff2');
    assert.equal(response.headers.get('Content-Type'), 'font/woff2');
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii', 0, 4), 'wOF2');
  }
  assert.match(fetch('/ar').headers.get('Content-Security-Policy'), /font-src 'self'/);
});

test('opening pairs the location with an animated language globe', async () => {
  for (const [route, location, languageRoute] of [
    ['/', 'Riyadh, Saudi Arabia', '/ar'],
    ['/ar', 'الرياض، السعودية', '/'],
  ]) {
    const page = await fetch(route).text();
    const details = page.match(/<div class="hero-details">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(details);
    assert.ok(details.includes(location));
    assert.ok(details.includes('href="' + languageRoute + '"'));
    assert.match(details, /class="globe-meridian"/);
    assert.doesNotMatch(details, /hero-work-link|Technology|التقنية/);
  }
});

test('About pages maintain the approved eight-section order in both languages', async () => {
  const sections = ['introduction', 'identity', 'journey', 'capabilities', 'mindset', 'interests', 'vision', 'connect'];
  for (const path of ['/about', '/ar/about']) {
    const page = await fetch(path).text();
    assert.deepEqual([...page.matchAll(/<section id="about-([^"]+)"/g)].map(match => match[1]), sections);
    assert.doesNotMatch(page, /about-portrait|og:image/);
    assert.equal((page.match(/<details>/g) || []).length, 4);
    assert.match(page, /hreflang="en" href="https:/);
    assert.match(page, /hreflang="ar" href="https:/);
    assert.match(page, /href="\/nawaf-resume\.pdf"/);
  }
  assert.equal(fetch('/about-portrait-360.webp').status, 404);
  assert.equal(fetch('/about-portrait-720.webp').status, 404);
  const resume = fetch('/nawaf-resume.pdf');
  assert.equal(resume.status, 200);
  assert.equal(resume.headers.get('content-type'), 'application/pdf');
  assert.equal(new TextDecoder().decode((await resume.bytes()).subarray(0, 5)), '%PDF-');
});

test('About shows two technical interests with localized visuals only', async () => {
  for (const [route, lang] of [['/about', 'en'], ['/ar/about', 'ar']]) {
    const html = await fetch(route).text();
    assert.deepEqual([...html.matchAll(/data-interest="([^"]+)"/g)].map(match => match[1]), ['ai', 'web']);
    assert.match(html, new RegExp('/images/screenshots/about-' + lang + '-wide\\.webp'));
    assert.match(html, new RegExp('/images/screenshots/about-' + lang + '-phone\\.webp'));
    assert.match(html, /src="\/js\/about\.js"/);
    assert.doesNotMatch(html, /about-(?:swimming|portrait)/);
    assert.equal(fetch('/images/screenshots/about-' + lang + '-wide.webp').status, 200);
    assert.equal(fetch('/images/screenshots/about-' + lang + '-phone.webp').status, 200);
  }
  assert.doesNotMatch(await fetch('/').text(), /src="\/js\/about\.js"/);
  assert.equal(fetch('/about-swimming.webp').status, 404);
});

test('About and Contact share the same prioritized contact links', async () => {
  for (const prefix of ['', '/ar']) {
    const [about, contact] = await Promise.all([fetch(prefix + '/about').text(), fetch(prefix + '/contact').text()]);
    for (const group of ['primary', 'secondary']) {
      const getLinks = html => [...html.match(new RegExp('<div class="contact-' + group + '">([\\s\\S]*?)</div>'))[1].matchAll(/href="([^"]+)"/g)].map(match => match[1]);
      assert.deepEqual(getLinks(about), getLinks(contact));
      const [first, second] = getLinks(contact);
      if (group === 'primary') {
        assert.match(first, /^https:\/\/www\.linkedin\.com\/in\//);
        assert.match(second, /^mailto:/);
      } else {
        assert.match(first, /^https:\/\/github\.com\//);
        assert.equal(second, '/nawaf-resume.pdf');
      }
    }
    const homeURL = prefix || '/';
    assert.match(about, new RegExp('class="brand" href="' + homeURL + '"[^>]*>[^\n]*class="brand-home-label"'));
    assert.ok(about.includes('class="footer-home" href="' + homeURL + '"'));
  }
});

test('certificates and courses are reachable from both language menus', async () => {
  for (const prefix of ['', '/ar']) {
    const html = await fetch(prefix + '/certificates').text();
    assert.equal((html.match(/class="credential-card"/g) || []).length, 6);
    const menu = html.match(/<dialog[\s\S]*?<nav[^>]*>([\s\S]*?)<\/nav>/)[1];
    assert.deepEqual([...menu.matchAll(/href="([^"]+)"/g)].map(m => m[1]),
      [prefix || '/', ...['/about', '/work', '/experience', '/certificates', '/courses', '/contact'].map(route => prefix + route)]);
    const about = await fetch(prefix + '/about').text();
    assert.match(about, /\/images\/logos\/ammn\.webp/);
    assert.doesNotMatch(about, /Building meaningful solutions|وأبني حلولًا/);
  }
  assert.equal(fetch('/images/logos/ammn.webp').headers.get('content-type'), 'image/webp');
});

test('the gallery includes the verified LinkedIn entries and public issuer links', async () => {
  for (const prefix of ['', '/ar']) {
    const page = await fetch(prefix + '/certificates').text();
    assert.equal((page.match(/class="credential-verify"/g) || []).length, 3);
    assert.equal((page.match(/class="tile-mark credential-image"/g) || []).length, 5);
    assert.match(page, /Saudi Council of Engineers|الهيئة السعودية للمهندسين/);
    assert.doesNotMatch(page, /IT GEEK/);
    const about = await fetch(prefix + '/about').text();
    assert.match(about, /February 8–12, 2026|8–12 فبراير 2026/);
  }
  for (const name of ['jira', 'tuwaiq', 'ibm-support', 'cisco', 'ibm-data']) {
    assert.equal(fetch('/images/credentials/' + name + '.webp').headers.get('content-type'), 'image/webp');
  }
});
