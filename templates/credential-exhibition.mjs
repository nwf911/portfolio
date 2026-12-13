import { credentials } from '../content/qualifications.mjs';

export function credentialExhibition({ t, l }) {
  const count = String(credentials.length).padStart(2, '0');
  return `
    <section class="wrap credential-exhibition" aria-labelledby="credential-heading">
      <header class="credential-index-heading">
        <h2 id="credential-heading">${t('Credentials', 'الشهادات والاعتمادات')}</h2><bdi>(${count})</bdi>
      </header>
      <div class="credential-exhibition-layout">
        <ol class="credential-list" role="list">${credentials.map(({ id, name, issuer, category, detail, image, size, verify }, index) => {
          const number = String(index + 1).padStart(2, '0');
          const title = l(name);
          const target = image || `#credential-${id}`;
          return `
            <li class="credential-card" id="credential-${id}">
              <div class="credential-trigger">
                <div class="credential-inline-art" aria-hidden="true">
                  <div class="credential-sheet">
                    ${image ? `<img class="tile-mark credential-image" src="${image}" width="${size[0]}" height="${size[1]}" alt="" ${index ? 'loading="lazy"' : ''} decoding="async">` : `
                    <div class="credential-text-sheet"><span>${l(issuer)}</span><strong>${title}</strong><p>${l(detail)}</p></div>`}
                  </div>
                </div>
                <div class="credential-row">
                  <bdi class="credential-number" aria-hidden="true">${number}</bdi>
                  <div class="credential-copy">
                    <h3><a class="credential-open" href="${target}">${title}</a></h3>
                    <p class="credential-issuer">${l(issuer)}</p>
                    <p class="credential-category">${l(category)}</p>
                    ${l(detail) === l(category) ? '' : `<p class="credential-detail">${l(detail)}</p>`}
                  </div>
                  <span class="credential-row-arrow" aria-hidden="true"></span>
                </div>
              </div>
              ${verify ? `<a class="credential-verify" href="${verify}">${t('View credential', 'عرض الاعتماد')}<span class="credential-link-context"> · ${title}</span></a>` : ''}
            </li>`;
        }).join('')}</ol>
        <aside class="credential-stage" hidden>
          <div class="credential-stage-header"><span>${t('Certificate preview', 'معاينة الشهادة')}</span><bdi dir="ltr"><span data-credential-current>01</span> / ${count}</bdi></div>
          <div class="credential-stage-frame">
            <div class="credential-pile" aria-hidden="true"></div>
            <button type="button" class="credential-stage-open" aria-haspopup="dialog" data-label="${t('Open full preview', 'افتح المعاينة الكاملة')}"></button>
          </div>
        </aside>
      </div>
      <dialog class="credential-dialog" aria-labelledby="credential-viewer-title">
        <header class="credential-dialog-bar">
          <div class="credential-viewer-navigation" aria-label="${t('Certificate navigation', 'التنقّل بين الشهادات')}">
            <button type="button" data-credential-step="-1">${t('Previous', 'السابق')}</button>
            <bdi dir="ltr"><span data-credential-dialog-current>01</span> / ${count}</bdi>
            <button type="button" data-credential-step="1">${t('Next', 'التالي')}</button>
          </div>
          <button type="button" data-credential-close autofocus>${t('Close', 'إغلاق')}</button>
        </header>
        <div class="credential-dialog-layout">
          <div class="credential-dialog-art"></div>
          <div class="credential-dialog-info" aria-live="polite">
            <h2 id="credential-viewer-title"></h2>
            <div data-credential-dialog-meta></div>
          </div>
        </div>
      </dialog>
    </section>`;
}
