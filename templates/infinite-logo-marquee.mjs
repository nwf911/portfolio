export function InfiniteLogoMarquee(lang, providers) {
  const { t, l } = lang;
  if (!providers.length) return '';
  return `
    <section class="logo-marquee" aria-labelledby="logo-marquee-heading" data-logo-marquee>
      <div class="wrap logo-marquee-header">
        <h2 id="logo-marquee-heading">${t('Learning & Certification Providers', 'جهات التعليم والتطوير المهني')}</h2>
        <button type="button" hidden data-marquee-toggle
          data-pause="${t('Pause logo movement', 'إيقاف حركة الشعارات مؤقتًا')}"
          data-resume="${t('Resume logo movement', 'استئناف حركة الشعارات')}"></button>
      </div>
      <div class="logo-marquee-window" dir="ltr" tabindex="0" role="group" aria-labelledby="logo-marquee-heading">
        <div class="logo-marquee-track">
          <ul class="logo-marquee-group" role="list">
            ${providers.map(({ name, image, size: [width, height], weight, tone }) => `
              <li class="logo-marquee-item" data-weight="${weight}"${tone ? ` data-tone="${tone}"` : ''}>
                <img src="${image}" alt="${l(name)}" width="${width}" height="${height}" decoding="async">
              </li>`).join('')}
          </ul>
        </div>
      </div>
    </section>`;
}
