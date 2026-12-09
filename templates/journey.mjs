// The journey on /experience: four chapters, each an organization. The markup is the
// whole content and reads in order without scripts: a still picture and the text of
// every chapter. public/js/journey/journey.js turns the pictures into one moving scene.
import { experience } from '../content/experience.mjs';
import { credentials } from '../content/qualifications.mjs';
import { journey, brandProfiles } from '../content/journey.mjs';
import { compose, grid, links, worlds } from '../public/js/journey/motifs.js';

const number = value => +value.toFixed(3);

// The chapter's picture as it stands when the scene holds still, drawn at build time.
function plate(key, label) {
  const size = grid(false);
  const marks = compose(key, size);
  const world = worlds[key];
  const shape = ({ x, y, r, color }) => {
    const [cx, cy] = [number(x), number(-y)];
    if (world.shape === 'triangle') return `<path fill="${color}" d="M${cx} ${number(cy - r)}L${number(cx + r * 0.9)} ${number(cy + r * 0.7)}H${number(cx - r * 0.9)}Z"/>`;
    if (world.shape === 'block') return `<rect fill="${color}" x="${number(cx - r)}" y="${number(cy - r)}" width="${number(2 * r)}" height="${number(2 * r)}" rx="${number(r * 0.28)}"/>`;
    return `<circle fill="${color}" cx="${cx}" cy="${cy}" r="${number(r)}"/>`;
  };
  const lines = key === 'ammn' ? links(size).map(([a, b, strong]) =>
    `<path d="M${number(marks[a].x)} ${number(-marks[a].y)}L${number(marks[b].x)} ${number(-marks[b].y)}" stroke="${strong ? world.lineStrong : world.line}"/>`).join('') : '';
  return `<svg class="journey-plate" viewBox="-1.2 -0.9 2.4 1.8" role="img" aria-label="${label}">
    <rect x="-1.2" y="-0.9" width="2.4" height="1.8" fill="${world.bg}"/>
    <g fill="none" stroke-width=".006">${lines}</g>${marks.filter(mark => mark.on).map(shape).join('')}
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
    const logo = brandProfiles[chapter.key].logo;
    return `<article class="journey-chapter" id="journey-${chapter.key}" data-chapter="${chapter.key}" aria-labelledby="journey-${chapter.key}-name">
        ${plate(chapter.key, l(chapter.picture))}
        <div class="journey-copy">
          <p class="journey-kind"><span>0${index + 1}</span> / ${l(journey.kinds[chapter.kind])} · ${l(chapter.theme)}</p>
          ${logo ? `<p class="journey-mark${logo.dark ? ' journey-mark-dark' : ''}"><img src="${logo.src}" alt="${t(`${chapter.name.en} logo`, `شعار ${chapter.name.ar}`)}" width="${logo.width}" height="${logo.height}" loading="lazy" decoding="async"></p>` : ''}
          <h2 id="journey-${chapter.key}-name">${l(chapter.name)}</h2>
          <p class="journey-role"><strong>${role}</strong><span>${employer}</span></p>
          <p class="journey-period">${period}</p>
          ${details.length ? `<ul>${details.map(item => `<li>${item}</li>`).join('')}</ul>` : ''}
          ${artifact ? `<figure class="journey-artifact"><img src="${artifact}" alt="${t('Agile Scrum Master certificate of attendance from Tuwaiq Academy', 'شهادة حضور دورة Agile Scrum Master من أكاديمية طويق')}" loading="lazy" decoding="async"></figure>` : ''}
        </div>
      </article>`;
  }).join('');

  return `<section class="journey" id="journey" data-journey aria-label="${l(journey.label)}">
      <div class="journey-stage"><canvas aria-hidden="true"></canvas></div>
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
