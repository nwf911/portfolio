export function createCredentialViewer(dialog, { cards, cloneSheet, previewRect, reduced, signal }) {
  const art = dialog.querySelector('.credential-dialog-art');
  const title = dialog.querySelector('#credential-viewer-title');
  const meta = dialog.querySelector('[data-credential-dialog-meta]');
  const counter = dialog.querySelector('[data-credential-dialog-current]');
  const steps = [...dialog.querySelectorAll('[data-credential-step]')];
  const close = dialog.querySelector('[data-credential-close]');
  const rtl = document.documentElement.dir === 'rtl';
  let current;
  let original;
  let opener;
  let originScroll;
  let motion;
  let closing = false;

  function render(index) {
    const card = cards[index];
    title.textContent = card.querySelector('.credential-open').textContent;
    counter.textContent = String(index + 1).padStart(2, '0');
    const details = card.querySelectorAll('.credential-issuer, .credential-category, .credential-detail, .credential-verify');
    meta.replaceChildren(...[...details].map(element => element.cloneNode(true)));
    const sheet = cloneSheet(index);
    const image = sheet.querySelector('img');
    if (image) image.alt = title.textContent;
    art.replaceChildren(sheet);
    current = index;
    for (const button of steps) {
      const next = index + Number(button.dataset.credentialStep);
      const disabled = next < 0 || next >= cards.length;
      if (disabled && button === document.activeElement) close.focus({ preventScroll: true });
      button.disabled = disabled;
    }
  }

  function fly(element, rect, reverse = false) {
    const destination = element.getBoundingClientRect();
    const visible = rect?.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
    const keyframes = visible && destination.width && destination.height ? [
      { transform: `translate(${rect.left - destination.left}px, ${rect.top - destination.top}px) scale(${rect.width / destination.width}, ${rect.height / destination.height})`, opacity: .65 },
      { transform: 'none', opacity: 1 },
    ] : [{ opacity: 0 }, { opacity: 1 }];
    return element.animate(reverse ? keyframes.reverse() : keyframes, {
      duration: reverse ? 310 : 420,
      easing: 'cubic-bezier(.18,.76,.24,1)',
    });
  }

  function show(index, link) {
    const origin = previewRect(index);
    original = index;
    opener = link;
    originScroll = { left: scrollX, top: scrollY };
    render(index);
    dialog.showModal();
    const element = art.querySelector('.credential-sheet').firstElementChild;
    if (!reduced.matches && element.animate) motion = fly(element, origin);
  }

  function turn(delta) {
    if (closing || !cards[current + delta]) return;
    motion?.cancel();
    render(current + delta);
  }

  function dismiss() {
    if (closing) return;
    closing = true;
    motion?.cancel();
    const element = art.querySelector('.credential-sheet').firstElementChild;
    if (reduced.matches || !element.animate) dialog.close();
    else {
      motion = fly(element, current === original ? previewRect(original) : null, true);
      motion.finished.then(() => dialog.close(), () => {});
    }
  }

  close.addEventListener('click', dismiss, { signal });
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); }, { signal });
  dialog.addEventListener('close', () => {
    closing = false;
    opener?.focus({ preventScroll: true });
    window.scrollTo({ ...originScroll, behavior: 'instant' });
    art.replaceChildren();
  }, { signal });
  steps.forEach(button => button.addEventListener('click', () => turn(Number(button.dataset.credentialStep)), { signal }));
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn((event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1));
  }, { signal });
  return { show, get open() { return dialog.open; }, dispose() { motion?.cancel(); } };
}
