// The journey on /experience: four chapters, each an organization. The markup is the
// whole content and reads in order without scripts: a still picture and the text of
// every chapter. public/js/journey/journey.js turns them into one moving scene that ends
// each chapter on the same mark.
import { experience } from '../content/experience.mjs';
import { credentials } from '../content/qualifications.mjs';
import { journey, brandProfiles } from '../content/journey.mjs';
import { worlds } from '../public/js/journey/motifs.js';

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

export function journeySection(lang) {
  const { t, l } = lang;
  const tuwaiq = credentials.find(item => item.issuer?.en === 'Tuwaiq Academy');
  // What the page says about each chapter, from the existing content.
  const facts = key => {
    const job = experience.find(item => item.key === key);
    if (job) return { role: l(job.role), employer: l(job.employer), period: l(job.period), details: job.details.map(l) };
    const [detail, period] = l(tuwaiq.detail).split(' · ');
    return { role: l(tuwaiq.name), employer: detail, period, details: [], artifact: tuwaiq.image };
  };

  const chapters = journey.chapters.map((chapter, index) => {
    const { role, employer, period, details, artifact } = facts(chapter.key);
    return `<article class="journey-chapter" id="journey-${chapter.key}" data-chapter="${chapter.key}" aria-labelledby="journey-${chapter.key}-name">
        ${plate(chapter.key, l(chapter.picture))}
        <div class="journey-copy">
          <p class="journey-kind"><span>0${index + 1}</span> / ${l(journey.kinds[chapter.kind])} · ${l(chapter.theme)}</p>
          <h2 id="journey-${chapter.key}-name">${l(chapter.name)}</h2>
          <p class="journey-role"><strong>${role}</strong><span>${employer}</span></p>
          <p class="journey-period">${period}</p>
          ${details.length ? `<ul>${details.map(item => `<li>${item}</li>`).join('')}</ul>` : ''}
          ${artifact ? `<figure class="journey-artifact"><img src="${artifact}" alt="${t('Agile Scrum Master certificate of attendance from Tuwaiq Academy', 'شهادة حضور دورة Agile Scrum Master من أكاديمية طويق')}" loading="lazy" decoding="async"></figure>` : ''}
        </div>
      </article>`;
  }).join('');

  // The marks the moving scene resolves into: the same files, laid over the canvas by journey.js.
  const reveals = journey.chapters.map(({ key }) => {
    const { src, width, height, emblem, align, shape } = brandProfiles[key].logo;
    return `<img class="journey-reveal" data-reveal="${key}" data-emblem="${emblem.join(',')}" data-align="${align}" data-shape="${shape}" src="${src}" width="${width}" height="${height}" alt="" decoding="async">`;
  }).join('');

  return `<section class="journey" id="journey" data-journey aria-label="${l(journey.label)}">
      <div class="journey-stage">
        <canvas aria-hidden="true"></canvas>
        <div class="journey-reveals" aria-hidden="true">${reveals}<span class="journey-reveal journey-reveal-na brand" data-reveal="na">NA<span>.</span></span></div>
      </div>
      <div class="journey-chapters">
        <div class="journey-lead" aria-hidden="true"></div>
        ${chapters}
        <div class="journey-end" aria-hidden="true"></div>
      </div>
      <nav class="journey-nav" aria-label="${l(journey.label)}">
        <ol>${journey.chapters.map((chapter, index) => `<li><a href="#journey-${chapter.key}" data-to="${chapter.key}"><span>0${index + 1}</span> <span class="journey-nav-name">${l(chapter.short)}</span></a></li>`).join('')}</ol>
        <p><button type="button" data-journey-mode hidden data-still="${l(journey.still)}" data-moving="${l(journey.moving)}">${l(journey.still)}</button><a href="#projects">${l(journey.skip)}</a></p>
        <span class="journey-progress" aria-hidden="true"></span>
      </nav>
    </section>`;
}
