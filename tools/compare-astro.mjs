// Checks that Astro's page output is the template's own output, page by page. A page that
// carries an Astro component (a template's <!--island:NAME PROPS--> marker) must match the
// template everywhere outside its components, in order; only the island stylesheet link is added.
import { readFile } from 'node:fs/promises';
import { layout, pages } from '../templates/index.mjs';
import { astroFile } from './astro-pages.mjs';

const marker = /<!--island:[a-z-]+ [^ ]*?-->/;
let same = 0, islands = 0;
const differ = [];
for (const path of Object.keys(pages)) {
  const built = await readFile(new URL('../' + astroFile(path), import.meta.url), 'utf8');
  const html = layout(pages[path], path);
  if (!marker.test(html)) {
    if (built === html) same += 1; else differ.push(path);
    continue;
  }
  const withLink = built.replace(/  <link rel="stylesheet" href="\/_astro\/islands\.[\w-]+\.css">\n<\/head>/, '</head>');
  let at = 0, ok = withLink !== built;
  for (const part of html.split(new RegExp(marker.source, 'g'))) {
    const found = withLink.indexOf(part, at);
    if (found < 0 || (at === 0 && found !== 0)) { ok = false; break; }
    at = found + part.length;
  }
  if (ok && at === withLink.length) islands += 1; else differ.push(path);
}
console.log(`${same} pages identical, ${islands} with components identical around them, of ${Object.keys(pages).length}${differ.length ? '; different: ' + differ.join(', ') : ''}`);
if (differ.length && !process.argv.includes('--report')) process.exitCode = 1;
