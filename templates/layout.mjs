// The frame around every page: <head>, header, menu and footer.
import { person, githubProfile, navigation, home as homeEntry } from '../content/site.mjs';
import { icon } from './icons.mjs';
import { education } from '../content/qualifications.mjs';
import * as copy from '../content/pages.mjs';
import { escapeHtml, language, languageLink, localized } from './parts.mjs';
import { absolute, release } from './release.mjs';

// Inline script on the home page that decides whether to play the welcome intro.
// build.mjs adds its hash to the Content-Security-Policy, so it must stay byte-identical to what is served.
export const welcomeInit = `(() => {
  const navigation = performance.getEntriesByType('navigation')[0];
  const fromThisSite = document.referrer.startsWith(location.origin + '/');
  if (location.hash || navigation?.type === 'back_forward' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (fromThisSite && navigation?.type !== 'reload')) return;

  const root = document.documentElement;
  root.setAttribute('data-welcome', '');
  setTimeout(() => {
    if (!document.querySelector('.welcome-screen:not([hidden])')) {
      root.removeAttribute('data-welcome');
    }
  }, 1400);
})();`;

const welcome = ar => `
  <section class="welcome-screen" aria-label="${ar ? 'ترحيب' : 'Welcome'}" hidden>
    <p class="welcome-signature" aria-hidden="true">${person.name.en}</p>
    <p class="welcome-word" aria-hidden="true" lang="ar" dir="rtl">أهلًا</p>
  </section>`;

// page: { title, description, body, notFound? }; path: the address, e.g. '/ar/work'.
export function layout(page, path) {
  const ar = path === '/ar' || path.startsWith('/ar/');
  const { t, l, link } = language(ar);
  const name = escapeHtml(l(person.name));
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const basePath = (ar ? path.slice(3) : path) || '/';
  const about = basePath === '/about';
  // every page has an English and an Arabic address; a missing page has neither
  const addresses = page.notFound ? null : { en: absolute(localized(basePath, false)), ar: absolute(localized(basePath, true)) };
  const home = basePath === '/';
  const contact = basePath === '/contact'; // its footer has no "Let's talk": the reader is already there
  const languageSwitch = languageLink(page.notFound ? '/' : basePath, ar);
  // one rule for which destination is the current page: the island and the menu both use it
  const isActive = href => basePath === href || (href !== '/' && basePath.startsWith(href + '/')) || (href === '/experience' && basePath.startsWith('/work/'));
  const current = href => (isActive(href) ? ' aria-current="page"' : '');
  const destinations = [homeEntry, ...navigation];
  const menuNav = destinations.map(({path: href, label}) => `<a href="${link(href)}"${current(href)}>${l(label)}</a>`).join('');
  // The floating island (styles/site/03-header.css, public/js/site.js): every destination as a native
  // link, its icon always shown, its label revealed when the island expands. The label is in the
  // link at every size, so the link is always named by its words.
  const islandNav = destinations.map(({path: href, label, icon: name}) => `<a class="nav-island-link" href="${link(href)}"${current(href)}><span class="nav-island-pill" aria-hidden="true"></span>${icon(name, 'nav-island-icon')}<span class="nav-island-label"><span>${l(label)}</span></span></a>`).join('');
  const structuredData = {
    '@context': 'https://schema.org', '@type': 'Person',
    name: person.name.en, alternateName: person.name.ar, url: absolute('/about'),
    alumniOf: {'@type': 'CollegeOrUniversity', name: education.university.en},
    sameAs: [githubProfile],
  };
  return `<!doctype html>
<html lang="${t('en','ar')}" dir="${t('ltr','rtl')}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1${page.journey ? ', viewport-fit=cover' : ''}">
${release.indexable ? '' : `  <meta name="robots" content="noindex, nofollow">
`}  <meta name="description" content="${description}">
  <meta property="og:title" content="${title} | ${name}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${name}">
  <meta property="og:locale" content="${t('en_US', 'ar_SA')}">${addresses ? `
  <meta property="og:url" content="${t(addresses.en, addresses.ar)}">
  <link rel="canonical" href="${t(addresses.en, addresses.ar)}">
  <link rel="alternate" hreflang="en" href="${addresses.en}">
  <link rel="alternate" hreflang="ar" href="${addresses.ar}">
  <link rel="alternate" hreflang="x-default" href="${addresses.en}">` : ''}
  <meta property="og:image" content="${absolute('/og-image.png')}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${t('Nawaf Alshehri, Product Owner, Riyadh', 'نواف الشهري، مالك منتج، الرياض')}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="${home || about ? '#1c1d20' : '#ffffff'}">
  <title>${title} | ${name}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  ${home ? `<script>${welcomeInit}</script>` : ''}
  <link rel="preload" href="/fonts/thmanyah-serif-text-300.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/thmanyah-serif-display-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/site.css">${about ? `
  <link rel="stylesheet" href="/css/about.css">
  <script type="application/ld+json">${JSON.stringify(structuredData).replaceAll('<', '\\u003c')}</script>` : ''}
  <script src="/js/site.js" defer></script>${about ? '<script src="/js/about.js" defer></script>' : ''}${page.journey ? `
  <link rel="stylesheet" href="/css/journey.css">
  <script type="module" src="/js/journey/journey.js"></script>
  <script type="module" src="/js/smooth-scroll.js"></script>
  <link rel="stylesheet" href="/css/project-track.css">` : ''}${page.logoMarquee ? `
  <link rel="stylesheet" href="/css/logo-marquee.css">
  <script type="module" src="/js/logo-marquee.js"></script>
  <link rel="stylesheet" href="/css/credential-world.css">
  <script type="module" src="/js/credential-world.js"></script>` : ''}${home ? '<script src="/js/home-scene.js" defer></script>' : ''}${home ? `
  <link rel="stylesheet" href="/css/proofread.css">
  <script src="/js/vendor/gsap.min.js" defer></script>
  <script src="/js/vendor/SplitText.min.js" defer></script>
  <script src="/js/vendor/Flip.min.js" defer></script>
  <script type="module" src="/js/proofread/home-intro.js"></script>
  <link rel="stylesheet" href="/css/heritage.css">
  <script type="module" src="/js/heritage/heritage.js"></script>` : ''}
</head>
<body${home ? ' class="portrait-home"' : about ? ' class="meet-page"' : contact ? ' class="contact-page"' : ''}>
  ${home ? welcome(ar) : ''}
  <div class="route-curtain" aria-hidden="true"><span>${home ? t('Home','الرئيسية') : page.title}</span></div>
  <a href="#main" class="skip">${t('Skip to content','انتقل إلى المحتوى')}</a>
  <header class="masthead">
    <div class="nav-island" data-nav-island data-state="compact">
      <button class="nav-island-dock" type="button" aria-expanded="false" hidden>${icon('menu', 'nav-island-icon')}<span class="menu-toggle-label">${t('Navigation','التنقل')}</span></button>
      <a class="brand" href="${link('/')}" aria-label="${home ? t(`NA. — ${name} home`, `NA. — ${name}، الرئيسية`) : t('NA. — Home', 'NA. — الرئيسية')}">NA<span>.</span></a>
      <nav class="nav-island-links" aria-label="${t('Main navigation','التنقل الرئيسي')}">${islandNav}</nav>${home ? '' : `
      <div class="nav-island-language">${languageSwitch}</div>`}
      <button class="menu-toggle" type="button" aria-haspopup="dialog" aria-controls="site-menu" hidden>${icon('menu', 'nav-island-icon')}<span class="menu-toggle-label">${t('Menu','القائمة')}</span></button>
    </div>
  </header>
  <dialog class="site-menu" id="site-menu" aria-labelledby="menu-heading">
    <div class="menu-panel">
      <div class="menu-heading"><h2 id="menu-heading">${t('Portfolio','الملف المهني')}</h2>
        <button class="menu-close" type="button" aria-label="${t('Close menu','إغلاق القائمة')}" autofocus><span aria-hidden="true">×</span></button></div>
      <nav aria-label="${t('Main navigation','التنقل الرئيسي')}">${menuNav}</nav>
      <div class="menu-footer"><p>${l(person.location)}</p>${languageSwitch}</div>
    </div>
  </dialog>
  <main id="main" tabindex="-1">${page.body}</main>
  ${page.footer || `<footer class="footer" data-reveal>${contact ? '' : `<div class="footer-cta"><p>${t('Have something in mind?','عندك فكرة؟')}</p><a href="${link('/contact')}">${l(copy.contact.heading)}</a></div>`}<div><p>${name} · ${l(person.city)}</p><a href="${githubProfile}">GitHub</a></div></footer>`}
</body>
</html>`;
}
