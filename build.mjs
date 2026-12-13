import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, missing, missingArabic, pages, welcomeInit } from './templates/index.mjs';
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

// Each record is [content type, body, isBase64].
const records = Object.fromEntries(Object.entries(pages).map(([path, page]) => [path, [html, layout(page, path)]]));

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

const runtime = await readFile(file('worker.mjs'), 'utf8');
const scriptHash = createHash('sha256').update(welcomeInit).digest('base64');
const reviseHtml = reviseAssets(records);
const worker = `const welcomeScriptHash = ${JSON.stringify(scriptHash)};\nconst responses = ${JSON.stringify(records)};\nconst arabicNotFound = ${JSON.stringify([html, reviseHtml(layout(missingArabic, '/ar/404'), '/ar/404')])};\nconst notFound = ${JSON.stringify([html, reviseHtml(layout(missing, '/404'), '/404')])};\n${runtime}`;
await mkdir(file('dist/'), { recursive: true });
await writeFile(file('dist/worker.mjs'), worker);
console.log(`Built ${Object.keys(pages).length} pages and ${Object.keys(records).length - Object.keys(pages).length} assets.`);
