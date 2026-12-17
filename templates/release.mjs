// Which release a build is, read once when the site is built.
//
// Staging (the default) stays out of search: every page says noindex (in its <head> and in the
// X-Robots-Tag header), and its links point at the staging host.
// Production: build with PORTFOLIO_PRODUCTION_ORIGIN set to the site's address, e.g.
//   PORTFOLIO_PRODUCTION_ORIGIN=https://example.com node build.mjs
// Pages are then indexable on that host (any other host the Worker answers on, such as its
// workers.dev address, still says noindex), and /sitemap.xml lists every page in both languages.
const stagingOrigin = 'https://personal-portfolio-staging.nf24-wordloop.workers.dev';

function originOf(value, name) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${name} must be a full address such as https://example.com, not "${value}"`); }
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username) {
    throw new Error(`${name} must be an https origin with no path, such as https://example.com, not "${value}"`);
  }
  return url.origin;
}

const production = process.env.PORTFOLIO_PRODUCTION_ORIGIN?.trim();

export const release = production
  ? { indexable: true, origin: originOf(production, 'PORTFOLIO_PRODUCTION_ORIGIN') }
  : { indexable: false, origin: originOf(process.env.PORTFOLIO_CANONICAL_ORIGIN?.trim() || stagingOrigin, 'PORTFOLIO_CANONICAL_ORIGIN') };

// The page's address on the release's host.
export const absolute = path => new URL(path, release.origin).href;
