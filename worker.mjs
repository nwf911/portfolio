// Binary files are embedded as base64 by build.mjs (third field is true).
for (const asset of Object.values(responses)) {
  if (asset[2]) {
    asset[1] = Uint8Array.from(atob(asset[1]), character => character.charCodeAt(0));
  }
}

const securityHeaders = {
  'Content-Security-Policy': `default-src 'none'; script-src 'self' 'sha256-${welcomeScriptHash}'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Robots-Tag': 'noindex, nofollow',
};

export default {
  fetch(request) {
    const headers = new Headers(securityHeaders);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      headers.set('Allow', 'GET, HEAD');
      return new Response(null, { status: 405, headers });
    }

    const pathname = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
    const found = Object.hasOwn(responses, pathname);
    // Let crawlers see the noindex directive while keeping the staging URL out of search.
    const [type, body] = found ? responses[pathname] : pathname.startsWith('/ar/') ? arabicNotFound : notFound;
    headers.set('Content-Type', type);
    // an organization's logo may carry its own <style>; an SVG shown as an image runs no scripts
    if (type === 'image/svg+xml') headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
    headers.set('Cache-Control', type.startsWith('text/html') ? 'no-store' : 'public, max-age=300');
    const payload = request.method === 'HEAD' ? null : body;
    return new Response(payload, { status: found ? 200 : 404, headers });
  },
};
