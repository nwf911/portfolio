// The journey on /experience: four chapters, each an organization. The markup is the
// whole content and reads in order without scripts: a still picture and the text of
// every chapter. public/js/journey/journey.js turns them into one moving scene that ends
// each chapter on the same mark. Each chapter's picture sits in a `.journey-slot`: on
// phones the moving scene is moved into the slot of the chapter being read, so it takes
// its own band of the page instead of covering the text.
import { experience } from '../content/experience.mjs';
import { credentials } from '../content/qualifications.mjs';
import { journey, brandProfiles } from '../content/journey.mjs';
import { worlds } from '../public/js/journey/motifs.js';
import { escapeHtml, localized } from './parts.mjs';
import { icon } from './icons.mjs';

// The chapter's picture when nothing moves: the organization's own mark, untouched, on the
// chapter's ground.
function plate(key, label) {
  const { src, width, height } = brandProfiles[key].logo;
  const wide = Math.min(1.7, 1.1 * width / height), tall = wide * height / width;
  return `<svg class="journey-plate" viewBox="-1.2 -0.9 2.4 1.8" role="img" aria-label="${label}">
    <rect x="-1.2" y="-0.9" width="2.4" height="1.8" fill="${worlds[key].bg}"/>
    <image href="${src}" x="${-wide / 2}" y="${-tall / 2}" width="${wide}" height="${tall}"/>
  </svg>`;
}

// The opening screen of /experience: the page heading, then the four organizations as cards,
// each its official mark on its own colour with its number and name and each a link to its
// chapter, over soft glows of their colours that rise out of the page's dark ground and fade into
// it (no frame, no edge); then the way into the first chapter. Without scripts or with reduced
// motion it is simply this final picture; otherwise the glows come up and the cards rise, once.
export function journeyCover(lang, { title, lede }) {
  const { l } = lang;
  const cards = journey.chapters.map((chapter, index) => {
    const { src, width, height } = brandProfiles[chapter.key].logo;
    const art = `<img class="journey-cover-logo" src="${src}" width="${width}" height="${height}" alt="" decoding="async">`;
    return `<li class="journey-cover-card" data-key="${chapter.key}"><a href="#journey-${chapter.key}" data-cover-to="${chapter.key}"><span class="journey-cover-art">${art}</span><span class="journey-cover-name"><span>0${index + 1}</span> ${l(chapter.name)}</span></a></li>`;
  }).join('');
  return `<section class="journey-cover" id="journey-start" aria-labelledby="journey-cover-title" data-journey-cover>
      <div class="wrap inside journey-cover-head"><h1 id="journey-cover-title">${l(title)}<span class="period">.</span></h1><p class="lede">${l(lede)}</p></div>
      <div class="wrap journey-cover-stage">
        <div class="journey-cover-glow" aria-hidden="true">${journey.chapters.map(({ key }) => `<span data-key="${key}"></span>`).join('')}</div>
        <ol class="journey-cover-scene" aria-label="${l(journey.coverLabel)}">${cards}</ol>
      </div>
      <p class="wrap journey-cover-go"><a class="journey-explore" href="#journey-${journey.chapters[0].key}" data-journey-explore>${l(journey.explore)} ${icon('arrow-down')}</a></p>
    </section>`;
}

export function journeySection(lang) {
  const { t, l } = lang;
  const credential = id => credentials.find(item => item.id === id);
  // What the page says about each chapter, from the existing content.
  const facts = chapter => {
    const job = experience.find(item => item.key === chapter.key);
    if (job) return { role: l(job.role), employer: l(job.employer), period: l(job.period), details: job.details.map(l) };
    const course = credential(chapter.credential);
    const [detail, period] = l(course.detail).split(' · ');
    return { role: l(course.name), employer: detail, period, details: [] };
  };
  // Proof shown with a chapter: zero, one or several approved items per chapter, each a
  // stable reference to a credential (content/qualifications.mjs). The thumbnail keeps the
  // classes /certificates uses (.project-art in a [data-pointer-preview] link), so the site's
  // own pointer preview (site.js) follows the mouse over it unchanged.
  const evidence = chapter => {
    const items = chapter.artifacts.filter(item => item.approvedForDisplay).map(item => ({ ...item, ...credential(item.credential) })).filter(item => item.image);
    if (!items.length) return '';
    return `<ul class="journey-artifacts" aria-label="${l(journey.artifactsLabel)}">${items.map((item, n) => `<li>
            <a class="journey-artifact" href="${item.image}" data-pointer-preview data-artifact aria-haspopup="dialog" aria-label="${l(journey.viewArtifact)}: ${l(item.name)}" data-name="${l(item.name)}" data-caption="${l(item.name)} · ${l(item.issuer)} · ${l(item.detail)}">
              <span class="project-art credential-art" data-credential-tone="${n % 3}"><img class="tile-mark credential-image" src="${item.image}"${item.size ? ` width="${item.size[0]}" height="${item.size[1]}"` : ''} alt="" decoding="async"></span>
              <span class="journey-artifact-caption"><span class="journey-artifact-kind">${l(journey.artifactTypes[item.type] || journey.artifactTypes.certificate)}</span><span class="journey-artifact-source">${l(item.issuer)}</span><span class="journey-artifact-open">${l(journey.viewArtifact)} ${icon('arrow-up-right')}</span></span>
            </a>
          </li>`).join('')}</ul>`;
  };

  const chapters = journey.chapters.map((chapter, index) => {
    const { role, employer, period, details } = facts(chapter);
    return `<article class="journey-chapter" id="journey-${chapter.key}" data-chapter="${chapter.key}" aria-labelledby="journey-${chapter.key}-name">
        <div class="journey-scene"><div class="journey-slot">${plate(chapter.key, l(chapter.picture))}</div></div>
        <div class="journey-copy"><div class="journey-glass">
          <p class="journey-kind"><span>0${index + 1}</span> / ${l(journey.kinds[chapter.kind])} · ${l(chapter.theme)}</p>
          <h2 id="journey-${chapter.key}-name" tabindex="-1">${l(chapter.name)}</h2>
          <p class="journey-role"><strong>${role}</strong><span>${employer}</span></p>
          <p class="journey-period">${period}</p>
          ${details.length ? `<ul>${details.map(item => `<li>${item}</li>`).join('')}</ul>` : ''}
          ${evidence(chapter)}
        </div></div>
      </article>`;
  }).join('');

  // The marks the moving scene resolves into: the same files, laid over the canvas by journey.js.
  const reveals = journey.chapters.map(({ key }) => {
    const { src, width, height, emblem, align, shape, cells, fit } = brandProfiles[key].logo;
    return `<img class="journey-reveal" data-mark="${key}" data-emblem="${emblem.join(',')}" data-align="${align}" data-shape="${shape}" data-cells="${cells}" data-fit='${JSON.stringify(fit)}' src="${src}" width="${width}" height="${height}" alt="" decoding="async">`;
  }).join('');

  return `<section class="journey" id="journey" data-journey aria-label="${l(journey.label)}">
      <div class="journey-stage">
        <div class="journey-frame" aria-hidden="true"><div class="journey-visual"></div></div>
        <canvas aria-hidden="true"></canvas>
        <div class="journey-reveals" aria-hidden="true">${reveals}</div>
      </div>
      <div class="journey-chapters">
        <div class="journey-lead" aria-hidden="true"><div class="journey-scene"><div class="journey-slot"></div></div></div>
        ${chapters}
      </div>
      <nav class="journey-nav" aria-label="${l(journey.label)}">
        <ol class="journey-stations">${journey.chapters.map((chapter, index) => {
          const number = String(index + 1).padStart(2, '0');
          const label = escapeHtml(l(chapter.short));
          return `<li><a href="#journey-${chapter.key}" data-to="${chapter.key}" aria-label="${escapeHtml(l(chapter.name))}"><span class="journey-nav-number" data-fit="${number}">${number}</span><span class="journey-nav-name" data-fit="${label}">${label}</span></a></li>`;
        }).join('')}</ol>
        <div class="journey-actions">
          <a class="journey-projects" href="#projects" aria-label="${l(journey.skip)}"><span>${l(journey.skipShort)}</span>${icon('arrow-forward')}</a>
          <button type="button" class="journey-mode" data-journey-mode hidden data-still="${l(journey.still)}" data-moving="${l(journey.moving)}" aria-label="${l(journey.still)}">${icon('pause', 'journey-mode-pause')}${icon('play', 'journey-mode-play')}<span class="journey-mode-label">${l(journey.still)}</span></button>
          <button type="button" class="journey-more-toggle" popovertarget="journey-more" aria-label="${l(journey.more)}">${icon('more')}</button>
        </div>
        <div class="journey-more" id="journey-more" popover>
          <ul>
            <li class="journey-nav-intro"><a href="#journey-start">${icon('arrow-up')}<span>${l(journey.introLabel)}</span></a></li>
            <li><a class="language-link journey-language" href="${localized('/experience', !lang.ar)}" hreflang="${lang.ar ? 'en' : 'ar'}" lang="${lang.ar ? 'en' : 'ar'}">${lang.ar ? 'English' : 'العربية'}</a></li>
          </ul>
        </div>
        <span class="journey-progress" aria-hidden="true"></span>
      </nav>
      <dialog class="journey-viewer" aria-labelledby="journey-viewer-title">
        <figure><img alt=""><figcaption id="journey-viewer-title"></figcaption></figure>
        <form method="dialog"><button type="button" data-viewer-zoom aria-pressed="false" data-in="${l(journey.zoomIn)}" data-out="${l(journey.zoomOut)}">${icon('zoom', 'viewer-zoom-in')}${icon('fit', 'viewer-zoom-out')}<span>${l(journey.zoomIn)}</span></button><button type="submit">${icon('close')}<span>${l(journey.close)}</span></button></form>
      </dialog>
    </section>`;
}
