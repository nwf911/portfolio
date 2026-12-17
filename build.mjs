import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, missing, missingArabic, pages } from './templates/index.mjs';
import { absolute, release } from './templates/release.mjs';
import { localized } from './templates/parts.mjs';
import { astroDir, astroFile } from './tools/astro-pages.mjs';
import { reviseAssets } from './tools/revise-assets.mjs';
import { registerRoute, validatePublicPath, validateTranslations } from './tools/validate-build.mjs';

const file = pathname => new URL(pathname, import.meta.url);
const html = 'text/html; charset=utf-8';
for (const name of (await readdir(file('content/'))).filter(name => name.endsWith('.mjs'))) {
  validateTranslations(await import(file(`content/${name}`).href), name);
}

// Every file in public/ is served at the same path, e.g. public/images/portrait.webp -> /images/portrait.webp.
const types = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
};
const isText = type => type.startsWith('text/') || type === 'image/svg+xml';

// Astro renders every page (src/pages; the templates render inside it) into dist/site.
const astro = spawnSync(process.execPath, [fileURLToPath(file('node_modules/astro/bin/astro.mjs')), 'build', '--silent'], { stdio: 'inherit' });
if (astro.status !== 0) throw new Error('astro build failed');

// Each record is [content type, body, isBase64].
const records = {};
for (const path of Object.keys(pages)) records[path] = [html, await readFile(file(astroFile(path)), 'utf8')];

// Stylesheets: a folder in styles/ is joined in file-name order into one file
// (styles/site/*.css -> /css/site.css); a single file is served as is (styles/about.css -> /css/about.css).
const stylesDir = file('styles/');
for (const entry of await readdir(stylesDir, { withFileTypes: true })) {
  if (entry.isDirectory()) {
    const parts = (await readdir(new URL(entry.name + '/', stylesDir))).filter(name => name.endsWith('.css')).sort();
    const css = await Promise.all(parts.map(name => readFile(new URL(`${entry.name}/${name}`, stylesDir), 'utf8')));
    registerRoute(records, `/css/${entry.name}.css`, [types['.css'], css.join('\n')]);
  } else if (entry.name.endsWith('.css')) {
    registerRoute(records, `/css/${entry.name}`, [types['.css'], await readFile(new URL(entry.name, stylesDir), 'utf8')]);
  }
}

const publicDir = file('public/');
const entries = await readdir(publicDir, { recursive: true, withFileTypes: true });
for (const entry of entries.filter(entry => entry.isFile())) {
  const relative = path.relative(fileURLToPath(publicDir), path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/');
  validatePublicPath(relative);
  const route = '/' + relative;
  const type = types[path.extname(entry.name).toLowerCase()];
  if (!type) throw new Error(`public/${relative}: unsupported file type. Add its extension to the types list in build.mjs.`);
  const bytes = await readFile(new URL(relative, publicDir));
  registerRoute(records, route, isText(type) ? [type, bytes.toString('utf8')] : [type, bytes.toString('base64'), true]);
}

// What Astro bundles for the pages (React components, Tailwind) is served at /_astro/.
const astroAssets = new URL(astroDir + '_astro/', import.meta.url);
for (const entry of await readdir(astroAssets, { recursive: true, withFileTypes: true }).catch(() => [])) {
  if (!entry.isFile()) continue;
  const relative = path.relative(fileURLToPath(astroAssets), path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/');
  const type = types[path.extname(entry.name).toLowerCase()];
  if (!type) throw new Error(`dist/site/_astro/${relative}: unsupported file type. Add its extension to the types list in build.mjs.`);
  const bytes = await readFile(new URL(relative, astroAssets));
  registerRoute(records, '/_astro/' + relative, isText(type) ? [type, bytes.toString('utf8')] : [type, bytes.toString('base64'), true]);
}

// Production only (templates/release.mjs): every page in both languages for search engines, each
// with its other language, and robots.txt pointing at the list. Staging has neither.
if (release.indexable) {
  const xml = text => text.replaceAll('&', '&amp;');
  const english = Object.keys(pages).filter(route => route !== '/ar' && !route.startsWith('/ar/'));
  const entries = english.flatMap(route => [route, localized(route, true)].map(own => `  <url>
    <loc>${xml(absolute(own))}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${xml(absolute(route))}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="${xml(absolute(localized(route, true)))}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${xml(absolute(route))}"/>
  </url>`));
  registerRoute(records, '/sitemap.xml', ['application/xml; charset=utf-8', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`]);
  records['/robots.txt'][1] = records['/robots.txt'][1].trimEnd() + `\n\nSitemap: ${absolute('/sitemap.xml')}\n`;
}

const runtime = await readFile(file('worker.mjs'), 'utf8');
// Inline scripts and styles a page carries (the welcome screen's, an Astro component's) are allowed
// by their own hash, never by 'unsafe-inline'.
const hashes = tag => [...new Set(Object.values(records).filter(([type]) => type === html)
  .flatMap(([, body]) => [...body.matchAll(new RegExp(`<${tag}(?![^>]*\\bsrc=)[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map(match => match[1]))
  .filter(Boolean).map(code => `'sha256-${createHash('sha256').update(code).digest('base64')}'`))].join(' ');
const reviseHtml = reviseAssets(records);
const worker = `const indexableHost = ${JSON.stringify(release.indexable ? new URL(release.origin).host : null)};\nconst inlineScripts = ${JSON.stringify(hashes('script'))};\nconst inlineStyles = ${JSON.stringify(hashes('style'))};\nconst responses = ${JSON.stringify(records)};\nconst arabicNotFound = ${JSON.stringify([html, reviseHtml(layout(missingArabic, '/ar/404'), '/ar/404')])};\nconst notFound = ${JSON.stringify([html, reviseHtml(layout(missing, '/404'), '/404')])};\n${runtime}`;
// BUILD_OUT writes the Worker somewhere else (say, to try a change while tests run on dist/)
const out = process.env.BUILD_OUT ? new URL(process.env.BUILD_OUT, file('./')) : file('dist/worker.mjs');
await mkdir(new URL('./', out), { recursive: true });
await writeFile(out, worker);
console.log(`Built ${Object.keys(pages).length} pages (${release.indexable ? 'production, indexable on ' + release.origin : 'staging, noindex'}) and ${Object.keys(records).length - Object.keys(pages).length} assets.`);
