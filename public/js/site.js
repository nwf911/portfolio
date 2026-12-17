// A refresh starts the page from its first screen, not from where it was left.
if (performance.getEntriesByType('navigation')[0]?.type === 'reload' && !location.hash) {
  // The browser puts the old position back around the load event, so go up again after it.
  const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' });
  toTop();
  window.addEventListener('load', () => { toTop(); requestAnimationFrame(toTop); setTimeout(toTop, 120); }, { once: true });
}

const canAnimatePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

for (const link of document.querySelectorAll('.action, .footer-cta > a')) {
  link.addEventListener('pointermove', event => {
    if (!canAnimatePointer.matches || event.pointerType !== 'mouse') return;
    const bounds = link.getBoundingClientRect();
    const x = (event.clientX - bounds.left - bounds.width / 2) * 0.11;
    const y = (event.clientY - bounds.top - bounds.height / 2) * 0.18;
    link.style.transform = `translate(${x}px, ${y}px)`;
  });
  for (const event of ['pointerleave', 'blur']) {
    link.addEventListener(event, () => { link.style.transform = ''; });
  }
  canAnimatePointer.addEventListener('change', () => { link.style.transform = ''; });
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('scroll-ready');
  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-visible');
      reveal.unobserve(target);
    }
  }, { threshold: 0.15 });
  for (const section of document.querySelectorAll('[data-reveal]')) reveal.observe(section);
}

const welcome = document.querySelector('.welcome-screen');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

if (reduceMotion.matches) root.removeAttribute('data-welcome');

if (welcome && root.hasAttribute('data-welcome')) {
  const frames = [
    { text: 'Hello', lang: 'en', dir: 'ltr' },
    { text: 'Bonjour', lang: 'fr', dir: 'ltr' },
    { text: 'Hola', lang: 'es', dir: 'ltr' },
    { text: 'Ciao', lang: 'it', dir: 'ltr' },
    { text: 'مرحبًا', lang: 'ar', dir: 'rtl' },
    { text: 'حيّاك', lang: 'ar', dir: 'rtl' },
  ];
  const firstFrameDuration = 900;
  const nextFrameDuration = 150;
  const finalFrameDuration = 350;
  const curtainDuration = 800;
  const content = [...document.querySelectorAll('body > :is(.skip, header, main, footer)')];
  const timers = [];
  let exitTimer;

  function finish() {
    if (welcome.hidden) return;
    timers.forEach(clearTimeout);
    clearTimeout(exitTimer);
    root.removeAttribute('data-welcome');
    welcome.hidden = true;
    for (const element of content) element.inert = false;
    window.removeEventListener('pagehide', finish);
    reduceMotion.removeEventListener('change', finish);
  }

  welcome.hidden = false;
  for (const element of content) element.inert = true;
  window.addEventListener('pagehide', finish, { once: true });
  reduceMotion.addEventListener('change', finish, { once: true });

  for (const [index, frame] of frames.entries()) {
    timers.push(setTimeout(() => {
      const word = welcome.querySelector('.welcome-word');
      const next = word.cloneNode();
      next.textContent = frame.text;
      next.lang = frame.lang;
      next.dir = frame.dir;
      word.replaceWith(next);
    }, firstFrameDuration + index * nextFrameDuration));
  }

  timers.push(setTimeout(() => {
    root.removeAttribute('data-welcome');
    welcome.classList.add('is-leaving');
    exitTimer = setTimeout(finish, curtainDuration);
  }, firstFrameDuration + (frames.length - 1) * nextFrameDuration + finalFrameDuration));
}


const menu = document.querySelector('.site-menu');
const menuToggle = document.querySelector('.menu-toggle');
let menuCloseTimer;

function resetMenu() {
  clearTimeout(menuCloseTimer);
  menu.classList.remove('is-closing');
  menu.close();
}

function closeMenu() {
  if (!menu.open || menu.classList.contains('is-closing')) return;
  if (reduceMotion.matches) {
    resetMenu();
    return;
  }
  menu.classList.add('is-closing');
  menuCloseTimer = setTimeout(resetMenu, 360);
}

menuToggle.hidden = false;
menuToggle.addEventListener('click', () => { menu.showModal(); });

// The navigation island: compact (icons) until a mouse rests on it or the keyboard moves into it,
// then its labels open in place. Where there is no room for them (or no mouse), the menu holds them.
const island = document.querySelector('[data-nav-island]');
if (island) {
  const labels = [...island.querySelectorAll('.nav-island-label')];
  const opensOnHover = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  const timing = { open: 420, close: 300, label: 180 };
  // A damped spring (about 2% overshoot, settled well before the end), sampled for linear().
  const spring = (() => {
    const damping = 0.78, frequency = 7, w = frequency * Math.sqrt(1 - damping * damping);
    const points = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const x = 1 - Math.exp(-damping * frequency * t) * (Math.cos(w * t) + damping * frequency / w * Math.sin(w * t));
      points.push(+(i === 48 ? 1 : x).toFixed(4));
    }
    const value = 'linear(' + points.join(', ') + ')';
    return CSS.supports('transition-timing-function', value) ? value : 'cubic-bezier(.2, .9, .25, 1.02)';
  })();
  const settle = 'cubic-bezier(.4, 0, .2, 1)';
  let expanded = false;
  let keyboard = false; // focus arrived by keyboard and is still inside
  let dismissed = false; // Escape closed it; the next keyboard step opens it again
  let closeTimer;

  island.dataset.ready = '';

  // A label's own width: its text's box, which keeps its size however narrow the label is.
  const natural = label => label.firstElementChild.getBoundingClientRect().width;
  // Opening in place must not push the island past the screen's edges. Measured from its parts,
  // not its box, which the screen's width caps.
  function fits() {
    const style = getComputedStyle(island), number = value => parseFloat(value) || 0;
    const parts = [...island.children].filter(child => child.getClientRects().length);
    const content = parts.reduce((sum, child) => {
      const own = getComputedStyle(child);
      return sum + child.getBoundingClientRect().width + number(own.marginLeft) + number(own.marginRight);
    }, number(style.columnGap) * (parts.length - 1) + number(style.paddingLeft) + number(style.paddingRight) + number(style.borderLeftWidth) + number(style.borderRightWidth));
    const extra = labels.reduce((sum, label) => sum + natural(label) - label.getBoundingClientRect().width, 0);
    return content + extra <= document.documentElement.clientWidth - 16;
  }

  function animateTo(next, instant) {
    // Each label owns its width, each label's text owns its opacity: nothing else moves.
    // Every measurement first, every change after, so the page is laid out once, not per label.
    const from = labels.map(label => ({
      width: label.getBoundingClientRect().width,
      opacity: getComputedStyle(label.firstElementChild).opacity,
      to: next ? natural(label) : 0,
    }));
    for (const label of labels) for (const animation of label.getAnimations({ subtree: true })) animation.cancel();
    island.dataset.state = next ? 'expanded' : 'compact';
    if (instant || reduceMotion.matches) return;
    labels.forEach((label, i) => {
      const width = from[i].to;
      if (Math.abs(width - from[i].width) < .5) return;
      label.animate({ inlineSize: [from[i].width + 'px', width + 'px'] },
        { duration: next ? timing.open : timing.close, easing: next ? spring : settle });
      label.firstElementChild.animate({ opacity: [from[i].opacity, next ? 1 : 0] }, next
        ? { duration: timing.label, delay: 90, easing: 'ease-out', fill: 'backwards' }
        : { duration: timing.label * .7, easing: 'ease-in' });
    });
  }

  function open() {
    clearTimeout(closeTimer);
    if (expanded || dismissed || !fits()) return;
    expanded = true;
    animateTo(true);
  }

  function close(instant = false) {
    clearTimeout(closeTimer);
    if (!expanded) return;
    expanded = false;
    animateTo(false, instant);
  }

  island.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && opensOnHover.matches) open();
  });
  island.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse' || keyboard) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(close, 120); // a brief grace, so grazing the edge does not snap it shut
  });
  island.addEventListener('focusin', event => {
    if (!event.target.matches(':focus-visible')) return;
    keyboard = true;
    open();
  });
  island.addEventListener('focusout', event => {
    if (island.contains(event.relatedTarget)) return;
    keyboard = false;
    dismissed = false;
    if (!(opensOnHover.matches && island.matches(':hover'))) close();
  });
  island.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) {
      event.stopPropagation();
      dismissed = true;
      close();
    } else if (event.key === 'Tab' || event.key.startsWith('Arrow')) {
      dismissed = false; // still moving through it: never shut under the keyboard
      // after the focus has moved: open only if it is still inside
      requestAnimationFrame(() => { if (keyboard && island.contains(document.activeElement)) open(); });
    }
  });
  document.addEventListener('pointerdown', event => {
    if (island.contains(event.target)) return;
    keyboard = false;
    close();
  });
  const reset = () => { keyboard = false; dismissed = false; close(true); };
  opensOnHover.addEventListener('change', reset);
  window.addEventListener('resize', () => { if (expanded && !fits()) close(true); });
  window.addEventListener('pagehide', reset);
}
menu.querySelector('.menu-close').addEventListener('click', closeMenu);
if (document.body.classList.contains('portrait-home')) {
  menu.querySelector('nav a[aria-current="page"]').addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (menu.classList.contains('is-closing')) return;
    menu.addEventListener('close', () => window.scrollTo({ top: 0 }), { once: true });
    closeMenu();
  });
}
menu.addEventListener('cancel', event => {
  event.preventDefault();
  closeMenu();
});
menu.addEventListener('click', event => {
  if (event.target === menu) closeMenu();
});
window.addEventListener('pagehide', resetMenu);

const routeCurtain = document.querySelector('.route-curtain');
const pageNavigation = performance.getEntriesByType('navigation')[0];
const isSiteNavigation = pageNavigation?.type === 'back_forward' ||
  (pageNavigation?.type === 'navigate' && document.referrer.startsWith(location.origin + '/'));

const readingSections = [...document.querySelectorAll('main > section, main > .project-detail, body > footer')];
const readingKey = 'portfolio-language-position';

function sectionTop(section) {
  let top = 0;
  for (let element = section; element; element = element.offsetParent) top += element.offsetTop;
  return top;
}

for (const link of document.querySelectorAll('.language-link')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = new URL(link.href);
    // Chapter links carry their own anchor.
    const ownsPosition = Boolean(destination.hash);
    const marker = Math.min(100, innerHeight * .22);
    const anchor = scrollY + marker;
    const index = readingSections.findIndex(section => sectionTop(section) + section.offsetHeight > anchor);
    const section = readingSections[index];
    const offset = section ? anchor - sectionTop(section) : 0;
    const progress = section?.offsetHeight ? offset / section.offsetHeight : 0;
    try {
      sessionStorage.setItem(readingKey, JSON.stringify({
        path: destination.pathname, index, offset, progress, top: scrollY < marker, ownsPosition,
      }));
    } catch {
      // Language links still work if session storage is unavailable.
    }
  });
}

function restoreReadingPosition() {
  try {
    const pending = sessionStorage.getItem(readingKey);
    if (!pending) return false;
    sessionStorage.removeItem(readingKey);
    const {path, index, offset, progress, top, ownsPosition} = JSON.parse(pending);
    if (pageNavigation?.type !== 'navigate' || path !== location.pathname || !document.referrer.startsWith(location.origin + '/')) return false;
    const section = readingSections[index];
    if (!top && !ownsPosition && !location.hash && section) {
      const marker = Math.min(100, innerHeight * .22);
      const localOffset = offset <= marker ? offset : section.offsetHeight * progress;
      window.scrollTo({top: sectionTop(section) + localOffset - marker, behavior: 'instant'});
    }
    return true;
  } catch {
    return false;
  }
}

const switchedLanguage = restoreReadingPosition();

function projectArtwork(from, to) {
  if (!from || !to) return null;
  const projectPath = /^\/(ar\/)?work\/([^/]+)\/?$/;
  const source = new URL(from).pathname;
  const target = new URL(to).pathname;
  const sourceProject = projectPath.exec(source);
  const targetProject = projectPath.exec(target);
  if (Boolean(sourceProject) === Boolean(targetProject)) return null;
  const [, language = '', slug] = sourceProject || targetProject;
  const listing = (sourceProject ? target : source).replace(/\/$/, '') || '/';
  const home = language ? '/' + language.slice(0, -1) : '/';
  if (listing === '/' + language + 'experience') {
    return document.querySelector('#projects .sq-panel[aria-selected="true"] [data-project-art="' + CSS.escape(slug) + '"]') ||
      (sourceProject ? null : document.querySelector('.project-detail [data-project-art="' + CSS.escape(slug) + '"]'));
  }
  if (listing !== home && listing !== '/' + language + 'work') return null;
  return document.querySelector('[data-project-art="' + CSS.escape(slug) + '"]');
}

function applyRouteMotion(transition, activation, languageSwitch = false) {
  const art = projectArtwork(activation?.from?.url, activation?.entry?.url);
  if (art) {
    art.classList.add('shares-project-art');
    root.classList.add('route-project');
  } else if (languageSwitch) {
    root.classList.add('route-language');
  } else {
    root.classList.add('route-has-label');
  }
  const reset = () => {
    art?.classList.remove('shares-project-art');
    root.classList.remove('route-project', 'route-language', 'route-has-label');
  };
  transition.finished.then(reset, reset);
}

function revealLanguage() {
  if (!reduceMotion.matches) root.classList.add('language-reveal');
}

document.querySelector('main').addEventListener('animationend', event => {
  if (event.animationName === 'language-in') root.classList.remove('language-reveal');
});

function showFallbackCurtain() {
  if (reduceMotion.matches) return;
  routeCurtain.classList.add('is-revealing');
}

function resetFallbackCurtain() {
  routeCurtain.classList.remove('is-revealing');
}

routeCurtain.addEventListener('animationend', resetFallbackCurtain);
reduceMotion.addEventListener('change', resetFallbackCurtain);
window.addEventListener('pagehide', resetFallbackCurtain);

if ('PageRevealEvent' in window && 'CSSViewTransitionRule' in window) {
  window.addEventListener('pageswap', event => {
    if (event.viewTransition && !reduceMotion.matches) applyRouteMotion(event.viewTransition, event.activation);
  });
  window.addEventListener('pagereveal', event => {
    if (reduceMotion.matches) return;
    const transition = event.viewTransition;
    if (!transition) {
      if (switchedLanguage) revealLanguage();
      else if (isSiteNavigation) showFallbackCurtain();
      return;
    }
    applyRouteMotion(transition, window.navigation?.activation, switchedLanguage);
  });
} else {
  if (switchedLanguage) revealLanguage();
  else if (isSiteNavigation) showFallbackCurtain();
  window.addEventListener('pageshow', event => {
    if (event.persisted) showFallbackCurtain();
  });
}

const projectLinks = document.querySelectorAll('.project-link, [data-pointer-preview]');
if (projectLinks.length) {
  const preview = document.createElement('div');
  preview.className = 'project-pointer-preview';
  preview.setAttribute('aria-hidden', 'true');
  preview.hidden = true;
  document.body.append(preview);

  let activeLink;

  function hidePreview() {
    preview.hidden = true;
    preview.classList.remove('is-leaving');
    activeLink = null;
  }

  function fadePreview() {
    if (preview.hidden || !canAnimatePointer.matches) return;
    preview.classList.add('is-leaving');
  }

  preview.addEventListener('animationend', event => {
    if (event.animationName === 'preview-out') hidePreview();
  });

  for (const link of projectLinks) {
    link.addEventListener('pointermove', event => {
      if (!canAnimatePointer.matches || event.pointerType !== 'mouse') return;
      if (activeLink !== link) {
        preview.replaceChildren(link.querySelector('.project-art').cloneNode(true));
        activeLink = link;
        preview.hidden = false;
      }
      preview.classList.remove('is-leaving');
      const gutter = 12;
      const x = Math.max(gutter, Math.min(event.clientX + 18, innerWidth - preview.offsetWidth - gutter));
      const y = Math.max(gutter, Math.min(event.clientY + 18, innerHeight - preview.offsetHeight - gutter));
      preview.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
    link.addEventListener('pointerleave', fadePreview);
    link.addEventListener('click', hidePreview);
  }

  window.addEventListener('scroll', hidePreview, { passive: true });
  window.addEventListener('resize', hidePreview);
  window.addEventListener('pagehide', hidePreview);
  canAnimatePointer.addEventListener('change', hidePreview);
}

const hero = document.querySelector('.hero');
if (hero) {
  const canMoveName = matchMedia('(prefers-reduced-motion: no-preference)');
  const syncMotion = () => hero.classList.toggle('motion-ready', canMoveName.matches);
  canMoveName.addEventListener('change', syncMotion);
  syncMotion();

  let frame = 0;
  function updateParallax() {
    frame = 0;
    const offset = canMoveName.matches ? Math.max(0, -hero.getBoundingClientRect().top) : 0;
    hero.style.setProperty('--portrait-drift', Math.min(52, offset * .10) + 'px');
    hero.style.setProperty('--name-drift', -Math.min(38, offset * .065) + 'px');
  }
  function scheduleParallax() {
    if (!frame) frame = requestAnimationFrame(updateParallax);
  }
  window.addEventListener('scroll', scheduleParallax, { passive: true });
  canMoveName.addEventListener('change', scheduleParallax);
  scheduleParallax();
}
