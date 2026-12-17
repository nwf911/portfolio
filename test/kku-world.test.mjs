// The KKU scene on /certificates: its motion as pure functions (src/components/education/motion.mjs)
// and the page as served (the built Worker). The browser checks are in test/browser/kku_world.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../dist/worker.mjs';
import { enter, pass, parallax, revealed, RANGES, REVEAL, PARALLAX, edge, topEdge, worldEdges, exitEdges, nodeAt, linkAt, cells, links, timelineAt, follow, countAt } from '../src/components/education/motion.mjs';
import { education } from '../content/qualifications.mjs';

const fetch = path => worker.fetch(new Request('https://example.test' + path));

test('element progress: entering, passing, parallax, reveal with a margin', () => {
  assert.equal(enter(900, 900), 0);               // its top at the bottom of the viewport
  assert.equal(enter(495, 900), 1);               // risen to .55
  assert.ok(Math.abs(enter(697.5, 900) - 0.5) < 1e-9);
  assert.equal(enter(-4000, 900), 1);             // long passed: complete, however fast
  assert.equal(enter(5000, 900), 0);
  assert.equal(pass(900, 300, 900), 0);
  assert.equal(pass(-300, 300, 900), 1);
  assert.equal(pass(300, 300, 900), 0.5);
  assert.equal(parallax(0, 40), 40); assert.equal(parallax(0.5, 40), 0); assert.equal(parallax(1, 40), -40);
  assert.equal(revealed(800, 900, false), false); // not yet above .88
  assert.equal(revealed(780, 900, false), true);
  assert.equal(revealed(860, 900, true), true);   // shown: stays until below .97
  assert.equal(revealed(880, 900, true), false);
});

test('every window ends inside its element\'s own pass: nothing needs a runway', () => {
  for (const [name, [from, to]] of Object.entries(RANGES)) assert.ok(from <= 1 && to > 0 && from > to, name);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) for (const k of Object.keys(timelineAt(t))) assert.ok(timelineAt(t)[k] >= 0 && timelineAt(t)[k] <= 1);
  assert.deepEqual(timelineAt(0), { start: 0, line: 0, end: 0 });
  assert.deepEqual(timelineAt(1), { start: 1, line: 1, end: 1 });
  // the logo and the text: the brief's ranges
  assert.ok(REVEAL.logo >= 600 && REVEAL.logo <= 900 && REVEAL.line >= 450 && REVEAL.line <= 700 && REVEAL.stagger >= 60 && REVEAL.stagger <= 100);
  assert.ok(PARALLAX.logo[0] >= 30 && PARALLAX.logo[0] <= 50 && PARALLAX.logo[1] >= 10 && PARALLAX.logo[1] <= 20);
});

test('edges: rows of triangles; the world closes on its own edge, the exit on triangles', () => {
  assert.match(edge(100), /^polygon\(0% 107%, 6\.25% 100%, /);
  assert.equal(edge(100).match(/%/g).length, 2 * 19);
  assert.match(topEdge(0, 18), /^polygon\(0% 18px, 6\.25% 0px, /);
  assert.equal(worldEdges(1).green, topEdge(0, 18));
  assert.equal(worldEdges(0).green, topEdge(110, 58));
  assert.equal(exitEdges(0).white, edge(100, 30));    // the band is green as it arrives
  assert.equal(exitEdges(1).white, edge(0, 30));      // and white below a row of green triangles
});

test('network: scattered heritage triangles become a grid of points; links drawn once their ends arrive', () => {
  assert.equal(cells.length, 25);
  for (const c of cells) {
    const start = nodeAt(c.i, 0), end = nodeAt(c.i, 1);
    assert.equal(start.point, 0); assert.equal(start.triangle, 1);
    assert.ok(Math.hypot(start.x - c.x, start.y - c.y) > 0 || c.i === 0);
    assert.deepEqual([end.x, end.y, end.turn, end.point], [c.x, c.y, 0, 1]);
  }
  for (const [k, link] of links.entries()) {
    assert.equal(linkAt(k, 0), 0);
    assert.equal(linkAt(k, 1), 1);
    // a side is drawn only after both its ends have become points
    const t = link.diagonal ? 0.8 : 0.45;
    if (linkAt(k, t + 0.02) > 0) assert.ok(nodeAt(link.a, t).point > 0.5 || nodeAt(link.b, t).point > 0.5);
  }
  for (let t = 0; t <= 1; t += 0.05) for (const c of cells) assert.deepEqual(nodeAt(c.i, t), nodeAt(c.i, t)); // pure
});

test('desktop scrub eases towards the scroll and settles; phones follow it', () => {
  let v = 0;
  for (let i = 0; i < 30; i++) v = follow(v, 1, 1 / 60);
  assert.equal(v, 1, 'settled within half a second');
  assert.ok(follow(0, 1, 1 / 60) > 0 && follow(0, 1, 1 / 60) < 0.2);
  assert.equal(follow(0.3, 0.8, 1 / 60, 0), 0.8);
});

test('/certificates opens with the KKU scene, rendered before any script, in both languages', async () => {
  for (const [prefix, dir, title, university, major] of [
    ['', 'ltr', 'Education &amp; Credentials', 'King Khalid University', 'Computer Science'],
    ['/ar', 'rtl', 'التعليم والمؤهلات', 'جامعة الملك خالد', 'علوم الحاسب'],
  ]) {
    const response = fetch(prefix + '/certificates');
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal(html.match(/<h1(?:\s[^>]*)?>/g)?.length, 1);
    const scene = html.match(/<section class="kku-scene"[\s\S]*?<\/section>/)?.[0];
    assert.ok(scene, 'the scene is in the page');
    assert.match(scene, new RegExp(`dir="${dir}"`));
    assert.match(scene, new RegExp(`<h1 id="[^"]+-title">${title}<span class="period">\\.</span></h1>`));
    assert.match(scene, new RegExp(`<h2 class="kku-major"><span class="kku-line">${major}</span></h2>`));
    assert.match(scene, new RegExp(`class="kku-university"><span class="kku-line">${university}<`));
    // the years: shown, and as a sentence for screen readers
    assert.match(scene, /<bdi>2020<\/bdi>[\s\S]*<bdi>2024<\/bdi>/);
    assert.match(scene, /class="kku-sr">[^<]*2020[^<]*2024/);
    // the official logo, revisioned, at its own proportions, named; one image only
    assert.equal(scene.match(/<img /g).length, 1);
    assert.match(scene, new RegExp(`<img class="kku-logo" src="/images/education/kku/kku-logo-white-on-green\\.png\\?v=\\d+" alt="${university}" width="1911" height="1630"`));
    assert.doesNotMatch(scene, / style="/);
    // in the page's flow: no runway, no pinning, and no smooth-scrolling script on this page
    assert.doesNotMatch(scene, /kku-runway|kku-stage/);
    assert.doesNotMatch(html, /smooth-scroll\.js|kku-scroll\.js|lenis/i);
    // before the logo marquee and Credential World
    const at = name => html.indexOf(name);
    assert.ok(at('class="kku-scene"') < at('<section class="logo-marquee') && at('<section class="logo-marquee') < at('<section class="cw-scene"'));
    assert.match(html, /<astro-island[^>]*component-export="KKUWorld"[^>]* client="visible"/);
    assert.match(html, /<link rel="stylesheet" href="\/_astro\/islands\.[\w-]+\.css(\?v=\d+)?">/);
  }
});

test('the official logo files are served, and no source PDF is', async () => {
  for (const name of ['kku-logo-white-on-green']) {
    const response = fetch(`/images/education/kku/${name}.png`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Content-Type'), /^image\/png/);
    const bytes = new Uint8Array(await response.arrayBuffer());
    assert.deepEqual([...bytes.slice(1, 4)], [80, 78, 71]); // PNG
  }
  // the brand guides were only the source of the cut: neither is part of the site
  const built = await readFile(new URL('../dist/worker.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(built, /brand-guidline|Visual_identity/);
});

test('Education & Credentials in both menus; the old routes redirect to it', async () => {
  for (const [prefix, label] of [['', 'Education &amp; Credentials'], ['/ar', 'التعليم والمؤهلات']]) {
    const html = await fetch(prefix + '/').text();
    assert.match(html, new RegExp(`href="${prefix}/certificates"[^>]*>${label.replace('&amp;', '(?:&|&amp;)')}<`));
    assert.equal(fetch(prefix + '/certificates').status, 200);
    for (const route of ['/education', '/courses']) {
      const response = fetch(prefix + route);
      assert.equal(response.status, 301);
      assert.equal(response.headers.get('Location'), prefix + '/certificates');
    }
  }
});

test('the GPA counts up once, ease-out, to exactly its value, two decimals all the way', () => {
  assert.equal(countAt(0, '4.53'), '0.00');
  assert.equal(countAt(1, '4.53'), '4.53');
  assert.equal(countAt(2, '4.53'), '4.53');
  let previous = -1;
  for (let k = 0; k <= 20; k++) {
    const text = countAt(k / 20, '4.53');
    assert.match(text, /^\d\.\d\d$/); // the same width at every step
    assert.ok(Number(text) >= previous);
    previous = Number(text);
  }
  assert.ok(Number(countAt(.5, '4.53')) > 4.53 * .8, 'eases out: most of the way by the half');
  assert.ok(REVEAL.count >= 600 && REVEAL.count <= 800 && REVEAL.achievement >= 400 && REVEAL.achievement <= 600);
  assert.ok(REVEAL.achievementRise >= 8 && REVEAL.achievementRise <= 12);
});

test('the GPA and the honors only in the KKU scene, from the data; no graduation project anywhere', async () => {
  assert.deepEqual(education.gpa, { value: '4.53', scale: '5.00' });
  assert.equal(education.startYear, '2020');
  assert.equal(education.year, '2024');
  for (const [path, label, figure, scale, honors] of [
    ['/certificates', 'Cumulative GPA', '4.53', '/ 5.00', 'Graduated with Honors'],
    ['/ar/certificates', 'المعدل التراكمي', '4.53', 'من 5', 'التخرج بمرتبة الشرف'],
  ]) {
    const html = await fetch(path).text();
    const start = html.indexOf('<section class="kku-scene"');
    const scene = html.slice(start, html.indexOf('class="logo-marquee', start));
    const achievement = scene.slice(scene.indexOf('kku-achievement'), scene.indexOf('kku-foundation'));
    // after the university, before the years; the final value in the page itself (no script needed)
    assert.ok(scene.indexOf('kku-university') < scene.indexOf('kku-achievement') && scene.indexOf('kku-achievement') < scene.indexOf('kku-timeline'), path);
    for (const text of [label, `kku-gpa-value">${figure}<`, scale, honors]) assert.ok(achievement.includes(text), `${path}: ${text}`);
    assert.equal((achievement.match(/4\.53/g) || []).length, 2, `${path}: the figure and the sentence for screen readers`);
  }
  const { pages } = await import('../templates/index.mjs');
  for (const path of Object.keys(pages)) {
    const html = await fetch(path).text();
    assert.doesNotMatch(html, /graduation project|مشروع التخرج/i, path);
    if (!/\/certificates$/.test(path)) assert.doesNotMatch(html, /GPA|4\.53|المعدل التراكمي/i, path);
  }
});
