import { createHash } from 'node:crypto';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import worker from '../dist/worker.mjs';
import { pages } from '../templates/index.mjs';

const fetch = (path, method = 'GET') => worker.fetch(new Request('https://example.test' + path, { method }));

for (const [path, expected] of [
  ['/', 'Nawaf'],
  ['/about', 'About Nawaf'],
  ['/experience', 'Experience & Projects'],
  ['/certificates', 'Education & Credentials'],
  ['/work/wordloop', 'WordLoop'],
  ['/work/athar', 'Athar'],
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
    assert.match(response.headers.get('Content-Security-Policy'), /script-src 'self' https:\/\/static\.cloudflareinsights\.com[ ;]/);
    assert.match(response.headers.get('Content-Security-Policy'), /connect-src 'self' https:\/\/cloudflareinsights\.com;/);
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
  for (const page of Object.keys(pages)) {
    const html = await fetch(page).text();
    for (const [, file] of html.matchAll(/(?:src|href)="(\/[^"#?]+\.[a-z0-9]+(?:\?[^"#]+)?)"/g)) {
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
  assert.equal(fetch('/work/athar/').status, 200);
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

test('retired pages redirect permanently to the pages that replaced them, in both languages', async () => {
  for (const [route, target] of [['/work', '/experience#projects'], ['/education', '/certificates'], ['/courses', '/certificates']]) {
    for (const prefix of ['', '/ar']) {
      for (const path of [prefix + route, prefix + route + '/']) {
        const response = fetch(path);
        assert.equal(response.status, 301, path);
        assert.equal(response.headers.get('Location'), prefix + target, path);
        assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow', path);
      }
      assert.equal(fetch(prefix + route, 'HEAD').status, 301);
    }
    assert.ok(!Object.hasOwn(pages, route) && !Object.hasOwn(pages, '/ar' + route), route + ' is no longer built');
  }
  // no page links to a retired address any more
  for (const path of Object.keys(pages)) {
    const html = await fetch(path).text();
    assert.doesNotMatch(html, /href="(?:\/ar)?\/(?:work|education|courses)["#?]/, path);
  }
});

test('profile sections and the corresponding Arabic pages are served', async () => {
  for (const [route, english, arabic] of [
    ['/experience', 'Experience & Projects', 'الخبرات والمشاريع'],
    ['/certificates', 'Education & Credentials', 'التعليم والمؤهلات'],
    ['/work/athar', 'Athar', 'أثر'],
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
  for (const weight of [400, 500, 600]) {
    const response = fetch('/fonts/plex-arabic-' + weight + '.woff2');
    assert.equal(response.headers.get('Content-Type'), 'font/woff2');
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii', 0, 4), 'wOF2');
  }
  assert.match(fetch('/ar').headers.get('Content-Security-Policy'), /font-src 'self'/);
});

test('opening pairs the location with an animated language globe', async () => {
  for (const [route, location, languageRoute, role] of [
    ['/', 'Riyadh, Saudi Arabia', '/ar', 'Product Owner'],
    ['/ar', 'الرياض، السعودية', '/', 'مالك منتج'],
  ]) {
    const page = await fetch(route).text();
    const details = page.match(/<div class="hero-details">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(details);
    assert.ok(details.includes(location));
    assert.ok(details.includes('<span class="hero-role">' + role + '</span>'));
    assert.ok(details.includes('href="' + languageRoute + '"'));
    assert.match(details, /class="globe-meridian"/);
    assert.doesNotMatch(details, /hero-work-link|Technology|التقنية/);
  }
});

test('every page carries a share card: the name card, never a portrait', async () => {
  for (const path of ['/', '/ar', '/about', '/ar/about', '/experience', '/ar/certificates', '/work/wordloop', '/contact']) {
    const page = await fetch(path).text();
    const image = page.match(/<meta property="og:image" content="([^"]+)">/)?.[1];
    assert.ok(image, path);
    assert.equal(new URL(image).pathname, '/og-image.png', path);
    assert.equal(page.match(/property="og:image"/g).length, 1, path);
    assert.match(page, /<meta name="twitter:card" content="summary_large_image">/, path);
    assert.equal(new URL(page.match(/<meta property="og:url" content="([^"]+)">/)[1]).pathname, path, path);
    assert.equal(page.match(/property="og:url"/g).length, 1, path);
  }
  const card = fetch('/og-image.png');
  assert.equal(card.status, 200);
  assert.ok(card.headers.get('content-type').startsWith('image/png'));
});

test('Meet me pages keep the five-section order and tone sequence in both languages', async () => {
  const sections = [['more', 'dark'], ['disciplines', 'light'], ['perspective', 'light'], ['exploring', 'dark'], ['closing', 'deep']];
  for (const path of ['/about', '/ar/about']) {
    const page = await fetch(path).text();
    assert.deepEqual([...page.matchAll(/<section id="about-([^"]+)"[^>]*data-tone="([^"]+)"/g)].map(match => [match[1], match[2]]), sections);
    assert.doesNotMatch(page, /about-portrait|<img/);
    assert.match(page, /<meta property="og:image" content="https:\/\/[^"]+\/og-image\.png">/);
    assert.match(page, /<body class="meet-page">/);
    assert.match(page, /hreflang="en" href="https:/);
    assert.match(page, /hreflang="ar" href="https:/);
    assert.match(page, /src="\/js\/about\.js/);
    assert.doesNotMatch(page, /gsap|proofread/);
  }
  assert.doesNotMatch(await fetch('/').text(), /src="\/js\/about\.js/);
  assert.equal(fetch('/about-portrait-360.webp').status, 404);
  const resume = fetch('/nawaf-resume.pdf');
  assert.equal(resume.status, 200);
  assert.equal(resume.headers.get('content-type'), 'application/pdf');
  assert.equal(new TextDecoder().decode((await resume.bytes()).subarray(0, 5)), '%PDF-');
});

test('Meet me rows and interests are operable controls with one drawing each', async () => {
  for (const route of ['/about', '/ar/about']) {
    const html = await fetch(route).text();
    const rows = [...html.matchAll(/<button type="button" id="(discipline-\d)" aria-expanded="true" aria-controls="([^"]+)"/g)];
    assert.equal(rows.length, 4);
    for (const [, id, panel] of rows) {
      assert.ok(html.includes('id="' + panel + '" role="region" aria-labelledby="' + id + '"'));
    }
    const interests = [...html.matchAll(/data-show="([^"]+)" aria-pressed="(true|false)"/g)].map(match => [match[1], match[2]]);
    assert.deepEqual(interests, [['curves', 'true'], ['network', 'false'], ['layers', 'false']]);
    assert.deepEqual([...html.matchAll(/<g (data-active )?data-art="([^"]+)"/g)].map(match => [match[2], Boolean(match[1])]),
      [['curves', true], ['network', false], ['layers', false]]);
    assert.deepEqual([...html.matchAll(/data-detail="([^"]+)"/g)].map(match => match[1]), ['curves', 'network', 'layers']);
  }
});

test('Meet me closes with the verified contact links and the way home', async () => {
  for (const prefix of ['', '/ar']) {
    const [about, contact] = await Promise.all([fetch(prefix + '/about').text(), fetch(prefix + '/contact').text()]);
    const links = [...about.match(/<nav class="meet-links"[\s\S]*?<\/nav>/)[0].matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    assert.equal(links.length, 4);
    assert.match(links[0], /^https:\/\/www\.linkedin\.com\/in\//);
    assert.match(links[1], /^https:\/\/github\.com\//);
    assert.match(links[2], /^mailto:/);
    assert.equal(links[3], '#main');
    for (const link of links.slice(0, 3)) assert.ok(contact.includes('href="' + link + '"'), link + ' is also on the Contact page');
    const homeURL = prefix || '/';
    assert.match(about, new RegExp('class="brand" href="' + homeURL + '"'));
    assert.match(about, new RegExp('class="nav-island-link" href="' + homeURL + '"'));
    assert.ok(about.includes('class="footer-home" href="' + homeURL + '"'));
  }
});

test('certificates and courses are reachable from both language menus', async () => {
  for (const prefix of ['', '/ar']) {
    const html = await fetch(prefix + '/certificates').text();
    assert.equal((html.match(/class="cw-tile"/g) || []).length, 6);
    const menu = html.match(/<dialog[\s\S]*?<nav[^>]*>([\s\S]*?)<\/nav>/)[1];
    assert.deepEqual([...menu.matchAll(/href="([^"]+)"/g)].map(m => m[1]),
      [prefix || '/', ...['/about', '/experience', '/certificates', '/contact'].map(route => prefix + route)]);
  }
  assert.equal(fetch('/images/logos/ammn-lockup.svg').headers.get('content-type'), 'image/svg+xml');
});

test('Credential World holds every credential, course, document and public link once', async () => {
  const { credentials, courses, jiraCourses } = await import('../content/qualifications.mjs');
  for (const prefix of ['', '/ar']) {
    const page = await fetch(prefix + '/certificates').text();
    const scene = page.match(/<section class="cw-scene"[\s\S]*?<p class="cw-sr" aria-live="polite" data-cw-status><\/p>\s*<\/div>\s*<\/section>/)[0];
    const detail = id => scene.match(new RegExp(`<section class="cw-detail" id="cw-${id}"[\\s\\S]*?\\n        </section>`))[0];
    // six tiles in the approved order, each a link to its own record in the same stage
    assert.deepEqual([...scene.matchAll(/<a class="cw-tile" href="#cw-([\w-]+)" data-brand="(\w+)"/g)].map(m => m[2]),
      ['atlassian', 'tuwaiq', 'sce', 'ibm', 'cisco', 'skillsbuild']);
    // every credential has its record; the documents and public links are the originals
    for (const { id, image, verify } of credentials) {
      const record = detail(id);
      if (image) assert.match(record, new RegExp(`<img class="cw-doc-image" src="${image}\\?v=\\d+"`));
      else assert.match(record, /cw-doc-missing/);
      if (verify) assert.ok(record.includes(`<a class="cw-verify" href="${verify}" target="_blank" rel="noopener">`), id);
      else assert.doesNotMatch(record, /cw-verify/);
    }
    assert.equal((scene.match(/class="cw-verify"/g) || []).length, 3);
    assert.equal((scene.match(/class="cw-doc-image"/g) || []).length, 5);
    assert.match(scene, /Saudi Council of Engineers|الهيئة السعودية للمهندسين/);
    // the Jira courses in the Atlassian record; the courses without a tile under Additional training
    for (const course of jiraCourses) assert.ok(detail('jira-learning-path').includes(course.title), course.title);
    assert.match(detail('additional'), /Web3[\s\S]*IT GEEK/);
    assert.equal((page.match(/IT GEEK/g) || []).length, 1);
    assert.equal(courses.length, 6); // five of them are a tile's record, Web3 is the sixth
    // one presentation only: no second course list on the page, no inline styles (CSP)
    assert.doesNotMatch(page, /class="profile-feature"|id="courses"|credential-list|credential-exhibition/);
    assert.doesNotMatch(scene, /\sstyle="/);
    assert.match(page, /\/css\/credential-world\.css\?v=\d+/);
    assert.match(page, /<script type="module" src="\/js\/credential-world\.js\?v=\d+"/);
  }
  for (const name of ['jira', 'tuwaiq', 'ibm-support', 'cisco', 'ibm-data']) {
    assert.equal(fetch('/images/credentials/' + name + '.webp').headers.get('content-type'), 'image/webp');
  }
});

test('the experience journey is readable markup with four chapters in both languages', async () => {
  for (const prefix of ['', '/ar']) {
    const html = await fetch(prefix + '/experience').text();
    const section = html.match(/<section class="journey"[\s\S]*?<\/section>/)[0];
    assert.deepEqual([...section.matchAll(/<article class="journey-chapter" id="journey-(\w+)"/g)].map(m => m[1]),
      ['moe', 'sdaia', 'tuwaiq', 'ammn']);
    assert.equal((section.match(/<h2/g) || []).length, 4);
    assert.equal((section.match(/<svg class="journey-plate"/g) || []).length, 4); // the still mark of each chapter
    assert.match(section, /<canvas[^>]*aria-hidden="true"/);
    // every chapter ends on the organization's own file, in the still picture and over the moving scene
    for (const file of ['moe.svg', 'sdaia.svg', 'tuwaiq-lockup.webp', 'ammn-lockup.svg']) {
      assert.match(section, new RegExp(`<image href="/images/logos/${file}"`));
      assert.match(section, new RegExp(`<img class="journey-reveal"[^>]*src="/images/logos/${file}\\?v=\\d+"`));
      assert.equal(fetch('/images/logos/' + file).status, 200);
    }
    assert.match(section, /href="#projects"/);
    assert.doesNotMatch(section, /\sstyle="/); // the CSP allows no inline styles
    assert.match(html, /id="projects"/);
    assert.match(html, /\/css\/journey\.css\?v=\d+/);
    assert.match(html, /<script type="module" src="\/js\/journey\/journey\.js\?v=\d+"/);
  }
  assert.match(await fetch('/experience').text(), /Sawtak project · SDAIA[\s\S]*Agile Scrum Master/);
  assert.doesNotMatch(await fetch('/').text(), /journey\.(css|js)/);
  for (const file of ['/js/journey/journey.js', '/js/journey/motifs.js', '/css/journey.css']) assert.equal(fetch(file).status, 200);
});

test('journey chapters have focusable headings, a band each and only approved evidence', async () => {
  for (const prefix of ['', '/ar']) {
    const html = await fetch(prefix + '/experience').text();
    const section = html.match(/<section class="journey"[\s\S]*?<\/section>/)[0];
    assert.equal((section.match(/<h2[^>]*tabindex="-1"/g) || []).length, 4); // the chapter nav moves focus here
    assert.equal((section.match(/<div class="journey-slot">/g) || []).length, 5); // intro and four chapters: the journey ends on AMMN
    // the one artifact shown is Tuwaiq's certificate; nothing unconfirmed is attached to a chapter
    const artifacts = [...section.matchAll(/<a class="journey-artifact" href="([^"]+)"[^>]*data-pointer-preview[^>]*data-artifact/g)].map(m => m[1]);
    assert.deepEqual(artifacts, ['/images/credentials/tuwaiq.webp']);
    assert.match(section.match(/<article class="journey-chapter" id="journey-tuwaiq"[\s\S]*?<\/article>/)[0], /journey-artifact/);
    assert.match(html, /<dialog class="journey-viewer" aria-labelledby="journey-viewer-title">/);
    assert.match(html, /<form method="dialog"><button/);
    // the certificate keeps its own proportions and the classes the site's pointer preview uses
    const artifact = section.match(/<a class="journey-artifact"[\s\S]*?<\/a>/)[0];
    assert.match(artifact, /<span class="project-art credential-art"[^>]*><img class="tile-mark credential-image" src="\/images\/credentials\/tuwaiq\.webp\?v=\d+" width="900" height="623"/);
    assert.match(artifact, /class="journey-artifact-kind">(Certificate|شهادة)</);
  }
});

test('Selected work on /experience: the carousel is in the page before any script, every project linked', async () => {
  for (const prefix of ['', '/ar']) {
    const html = await fetch(prefix + '/experience').text();
    const section = html.match(/<section id="projects" class="project-track"[\s\S]*?<\/section>/)[0];
    // rendered on the server: three panels, the first open, each with its project art and link
    assert.equal((section.match(/role="tab"/g) || []).length, 3);
    assert.equal((section.match(/aria-selected="true"/g) || []).length, 1);
    for (const slug of ['athar', 'waf', 'wordloop']) {
      assert.match(section, new RegExp(`data-project-art="${slug}"`));
      assert.match(section, new RegExp(`class="sq-action" href="${prefix}/work/${slug}"`));
    }
    assert.match(section, new RegExp(`dir="${prefix ? 'rtl' : 'ltr'}"`));
    assert.doesNotMatch(section, / style="/);
    assert.match(html, /<astro-island[^>]* client="visible"/);
    assert.match(html, /\/css\/project-track\.css\?v=\d+/);
    assert.match(html, /<link rel="stylesheet" href="\/_astro\/islands\.[\w-]+\.css(\?v=\d+)?">/);
    assert.doesNotMatch(html, /project-track\.js/);
  }
});

test('one brand, one stage: each organization file appears once in the moving scene', async () => {
  for (const prefix of ['', '/ar']) {
    const section = (await fetch(prefix + '/experience').text()).match(/<section class="journey"[\s\S]*?<\/section>/)[0];
    // no static copy of a mark in the phone bands: only the stage, moved between bands, shows one
    assert.doesNotMatch(section, /journey-slot-mark/);
    for (const file of ['moe.svg', 'sdaia.svg', 'tuwaiq-lockup.webp', 'ammn-lockup.svg']) {
      assert.equal((section.match(new RegExp(`<img[^>]*src="/images/logos/${file}\\?v=\\d+"`, 'g')) || []).length, 1, file);
    }
    // the overlays are kept out of the site's scroll-reveal observer, which would offset them
    assert.doesNotMatch(section.match(/<div class="journey-reveals"[\s\S]*?<\/div>/)[0], /data-reveal/);
    assert.equal((section.match(/data-mark="(moe|sdaia|tuwaiq|ammn)"/g) || []).length, 4);
    assert.doesNotMatch(section, /journey-end|data-mark="na"/);
  }
});

test('each journey picture uses every fragment once, so one set can pass through all of them', async () => {
  const { order, grid, compose } = await import('../public/js/journey/motifs.js');
  for (const compact of [false, true]) {
    const size = grid(compact);
    for (const name of order) assert.equal(compose(name, size).length, size.cols * size.rows, name);
  }
});

test('logo files keep their own styles and still cannot run scripts', () => {
  const policy = fetch('/images/logos/sdaia.svg').headers.get('Content-Security-Policy');
  assert.match(policy, /default-src 'none'/);
  assert.match(policy, /style-src 'unsafe-inline'/);
  assert.doesNotMatch(policy, /script-src/);
  assert.doesNotMatch(fetch('/experience').headers.get('Content-Security-Policy'), /unsafe-inline/);
});

test('links that show a word are named starting with it (label in name)', async () => {
  for (const [path, brand, language] of [
    ['/', 'NA. — Nawaf Alshehri home', null],
    ['/contact', 'NA. — Home', 'عربي — View site in Arabic'],
    ['/ar/contact', 'NA. — الرئيسية', 'EN — عرض الموقع باللغة الإنجليزية'],
    ['/ar', 'NA. — نواف الشهري، الرئيسية', null],
  ]) {
    const page = await fetch(path).text();
    assert.ok(page.includes(`class="brand" href="${path.startsWith('/ar') ? '/ar' : '/'}" aria-label="${brand}"`), path);
    if (language) assert.ok(page.includes(`aria-label="${language}"`), path);
  }
  // the home hero's globe shows no word, so its name is only what it does
  assert.match(await fetch('/').text(), /<div class="hero-details">[\s\S]*?aria-label="View site in Arabic"/);
});

test('the contact page ends on its footer, without a link back to itself', async () => {
  for (const path of ['/contact', '/ar/contact']) {
    const page = await fetch(path).text();
    assert.match(page, /<body class="contact-page">/);
    assert.doesNotMatch(page, /footer-cta/);
  }
  for (const path of ['/', '/about', '/experience', '/ar/certificates']) assert.match(await fetch(path).text(), /footer-cta|class="meet-footer|<footer/, path);
  assert.match(await fetch('/experience').text(), /class="footer-cta"/);
  assert.match(await fetch('/css/site.css').text(), /body\.contact-page \{ display: flex;/);
});

test('an image preload names the image as it is served, revision included', async () => {
  const page = await fetch('/certificates').text();
  const preloads = [...page.matchAll(/<link[^>]*as="image"[^>]*href="([^"]+)"/g)].map(match => match[1]);
  assert.ok(preloads.length);
  for (const href of preloads) {
    assert.match(href, /\?v=\d+$/);
    assert.ok(page.includes(`src="${href}"`), href + ' is not an image on the page');
  }
});

test('Lenis is fetched only where smooth scrolling runs', async () => {
  const script = await fetch('/js/smooth-scroll.js').text();
  assert.doesNotMatch(script, /^import /m);
  assert.match(script, /import\('\.\/vendor\/lenis\.js\?v=\d+'\)/);
  assert.doesNotMatch(await fetch('/experience').text(), /lenis/i);
});
