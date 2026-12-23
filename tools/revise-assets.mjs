import { createHash } from 'node:crypto';

export function reviseAssets(records) {
  const digest = createHash('sha256');
  const assets = new Set();
  for (const route of Object.keys(records).sort()) {
    const [type, body] = records[route];
    if (type.startsWith('text/html')) continue;
    assets.add(route);
    digest.update(JSON.stringify([route, type, body]));
  }
  // One graph revision also invalidates importers when a transitive dependency changes.
  const revision = BigInt('0x' + digest.digest('hex').slice(0, 20)).toString();

  function revise(value, from, link = false) {
    if (!/^(?:\/(?!\/)|\.\.?\/)/.test(value)) return value;
    const url = new URL(value, 'https://portfolio.invalid' + from);
    if (!assets.has(url.pathname) || (link && !/\.(?:css|js|woff2?)$/.test(url.pathname))) return value;
    url.searchParams.set('v', revision);
    return value.split(/[?#]/, 1)[0] + url.search + url.hash;
  }

  function html(body, route) {
    // an image preload (React adds one for an <img> it renders) must name the same address as the
    // image itself, revision included, or the browser fetches the file twice and the preload is wasted
    body = body.replace(/<link\b[^>]*\bas=(["'])image\1[^>]*>/g, tag =>
      tag.replace(/(\shref=)(["'])([^"'\s]+)\2/, (_, name, quote, value) => name + quote + revise(value, route) + quote));
    return body.replace(/(\s)(href|src|data-standing|data-seated|data-wide|data-mobile)=(["'])([^"'\s]+)\3/g,
      (_, space, name, quote, value) => space + name + '=' + quote + revise(value, route, name === 'href') + quote);
  }

  for (const [route, asset] of Object.entries(records)) {
    const [type, body] = asset;
    if (type.startsWith('text/html')) asset[1] = html(body, route);
    else if (type.startsWith('text/javascript') && !route.startsWith('/js/vendor/')) {
      asset[1] = body.replace(/(["'])((?:\/(?!\/)|\.\.?\/)[^"'\s]+)\1/g,
        (_, quote, value) => quote + revise(value, route) + quote);
    } else if (type.startsWith('text/css')) {
      asset[1] = body.replace(/url\(\s*(["']?)([^"'()\s]+)\1\s*\)/g,
        (_, quote, value) => `url(${quote}${revise(value, route)}${quote})`);
    }
  }
  return html;
}
