// Decode only binaries requested by GET and discard the encoded copy for that route.
function responseBody(record) {
  if (record[2]) {
    record[1] = Uint8Array.from(atob(record[1]), character => character.charCodeAt(0));
    record[2] = false;
  }
  return record[1];
}

// Cloudflare Web Analytics: the edge injects its beacon on the live domain, loaded from
// static.cloudflareinsights.com and reporting to /cdn-cgi/rum or cloudflareinsights.com.
const analytics = { script: 'https://static.cloudflareinsights.com', report: "'self' https://cloudflareinsights.com" };

const securityHeaders = {
  'Content-Security-Policy': `default-src 'none'; script-src 'self' ${analytics.script}${inlineScripts ? ' ' + inlineScripts : ''}; connect-src ${analytics.report}; style-src 'self'${inlineStyles ? ' ' + inlineStyles : ''}; font-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Retired addresses, each now part of a page that replaced it; old links keep working.
const redirects = {
  '/work': '/experience#projects',
  '/education': '/certificates',
  '/courses': '/certificates',
};

export default {
  fetch(request) {
    const headers = new Headers(securityHeaders);
    // Staging is kept out of search everywhere; a production build only on its own host
    // (its workers.dev address, say, stays out). See templates/release.mjs.
    if (new URL(request.url).host !== indexableHost) headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      headers.set('Allow', 'GET, HEAD');
      return new Response(null, { status: 405, headers });
    }

    const pathname = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
    const arabic = pathname.startsWith('/ar/');
    const retired = redirects[arabic ? pathname.slice(3) : pathname];
    if (retired) {
      headers.set('Location', (arabic ? '/ar' : '') + retired);
      headers.set('Cache-Control', 'public, max-age=3600');
      return new Response(null, { status: 301, headers });
    }
    const found = Object.hasOwn(responses, pathname);
    const record = found ? responses[pathname] : arabic ? arabicNotFound : notFound;
    const [type] = record;
    headers.set('Content-Type', type);
    // an organization's logo may carry its own <style>; an SVG shown as an image runs no scripts
    if (type === 'image/svg+xml') headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
    headers.set('Cache-Control', type.startsWith('text/html') ? 'no-store' : 'public, max-age=300');
    const payload = request.method === 'HEAD' ? null : responseBody(record);
    return new Response(payload, { status: found ? 200 : 404, headers });
  },
};
