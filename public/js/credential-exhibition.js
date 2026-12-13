import { createCredentialViewer } from './credential-viewer.js';

const exhibition = document.querySelector('.credential-exhibition');
if (exhibition && typeof exhibition.querySelector('dialog').showModal === 'function') {
  initializeExhibition(exhibition);
}

function initializeExhibition(section) {
  const cards = [...section.querySelectorAll('.credential-card')];
  const pile = section.querySelector('.credential-pile');
  const stageButton = section.querySelector('.credential-stage-open');
  const inline = cards.map(card => card.querySelector('.credential-inline-art'));
  const sheets = inline.map(art => art.querySelector('.credential-sheet'));
  const counter = section.querySelector('[data-credential-current]');
  const desktop = matchMedia('(min-width: 900px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const { signal } = events;
  let current = -1;
  let entrance;
  let clearLayers;
  let underlay;
  let frame = 0;
  let nearby = true;
  let focusSelected = false;

  section.dataset.ready = '';
  section.querySelector('.credential-stage').hidden = false;

  function cloneSheet(index) {
    const sheet = sheets[index].cloneNode(true);
    const image = sheet.querySelector('img');
    if (image) image.loading = 'eager';
    return sheet;
  }

  function clearMotion() {
    entrance?.cancel();
    clearTimeout(clearLayers);
    underlay?.remove();
    underlay = null;
  }

  function animateSheet(sheet, direction) {
    if (reduced.matches || !sheet.animate) return;
    entrance = sheet.animate([
      { transform: `translateY(9%) rotate(${direction * 6}deg) scale(.94)`, opacity: .1 },
      { transform: 'translateY(0) rotate(0) scale(1)', opacity: 1 },
    ], { duration: 550, easing: 'cubic-bezier(.18,.76,.24,1)' });
  }

  function show(index, animate = true) {
    if (index === current) return;
    const previous = current;
    current = index;
    if (cards[previous]) delete cards[previous].dataset.current;
    cards[index].dataset.current = '';
    counter.textContent = String(index + 1).padStart(2, '0');
    stageButton.setAttribute('aria-label', stageButton.dataset.label + ' · ' + cards[index].querySelector('.credential-open').textContent);
    clearMotion();
    if (desktop.matches) {
      const incoming = cloneSheet(index);
      if (!animate || reduced.matches) pile.replaceChildren(incoming);
      else {
        [...pile.children].slice(0, Math.max(0, pile.childElementCount - 2)).forEach(sheet => sheet.remove());
        [...pile.children].reverse().forEach((sheet, layer) => { sheet.dataset.depth = String(layer + 1); });
        pile.append(incoming);
        animateSheet(incoming, index > previous ? -1 : 1);
        clearLayers = setTimeout(() => pile.replaceChildren(incoming), 550);
      }
    } else if (previous >= 0 && animate && !reduced.matches) {
      underlay = cloneSheet(previous);
      underlay.dataset.underlay = '';
      inline[index].prepend(underlay);
      animateSheet(sheets[index], index > previous ? -1 : 1);
      clearLayers = setTimeout(() => { underlay?.remove(); underlay = null; }, 550);
    }
  }

  function previewRect(index) {
    const sheet = desktop.matches && index === current ? pile.lastElementChild : sheets[index];
    const art = sheet?.firstElementChild;
    return art?.getBoundingClientRect();
  }

  const viewer = createCredentialViewer(section.querySelector('.credential-dialog'), {
    cards, cloneSheet, previewRect, reduced, signal,
  });
  stageButton.addEventListener('click', () => viewer.show(current, stageButton), { signal });

  cards.forEach((card, index) => {
    const link = card.querySelector('.credential-open');
    link.setAttribute('aria-haspopup', 'dialog');
    const trigger = card.querySelector('.credential-trigger');
    trigger.addEventListener('pointerenter', event => {
      if (!focusSelected && desktop.matches && event.pointerType === 'mouse' && !viewer.open) show(index);
    }, { signal });
    trigger.addEventListener('pointermove', event => {
      if (focusSelected && desktop.matches && event.pointerType === 'mouse' &&
          (event.movementX || event.movementY) && !viewer.open) {
        focusSelected = false;
        show(index);
      }
    }, { signal });
    link.addEventListener('focus', () => {
      if (!viewer.open) {
        focusSelected = true;
        show(index);
      }
    }, { signal });
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
      viewer.show(index, link);
    }, { signal });
  });

  function followScroll() {
    frame = 0;
    if (desktop.matches || viewer.open || !nearby) return;
    const marker = innerHeight * .43;
    const index = cards.findIndex(card => {
      const bounds = card.getBoundingClientRect();
      return bounds.top <= marker && bounds.bottom > marker;
    });
    if (index >= 0) show(index);
  }

  function schedule() {
    if (!frame && nearby && !desktop.matches) frame = requestAnimationFrame(followScroll);
  }

  function resetLayout() {
    const index = current;
    delete cards[index].dataset.current;
    current = -1;
    pile.replaceChildren();
    show(index, false);
    schedule();
  }

  const visibility = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    schedule();
  }) : null;
  visibility?.observe(section);
  addEventListener('scroll', schedule, { passive: true, signal });
  addEventListener('resize', schedule, { signal });
  desktop.addEventListener('change', resetLayout, { signal });
  reduced.addEventListener('change', resetLayout, { signal });
  addEventListener('pagehide', event => {
    if (event.persisted) return;
    events.abort();
    visibility?.disconnect();
    cancelAnimationFrame(frame);
    clearMotion();
    viewer.dispose();
  }, { signal });
  show(0, false);
  schedule();
}
