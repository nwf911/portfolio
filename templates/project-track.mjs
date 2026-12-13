// Project Track: the selected work at the foot of /experience, after the journey. Without scripts it
// is a list: every project's cover, name, kind, summary and link, one after another. With them
// (public/js/project-track.js) it has two modes: Exhibition, where on wide screens the projects
// stand on one track and the page's scroll moves along it (the current one large, its neighbours
// smaller at its sides, the next one showing at the edge), with a rail beneath showing the way;
// and Index, the names and summaries as a list. Phones keep the page's own scroll: one project
// after another, no sideways track. Each project's number is shown once: in the index on wide
// screens, beside its name on phones.
import { localizedProjects, projectVisual } from './parts.mjs';
import { journey } from '../content/journey.mjs';
import { icon } from './icons.mjs';

export function projectTrack(lang) {
  const { t, l, link } = lang;
  const projects = localizedProjects(lang);
  const number = index => String(index + 1).padStart(2, '0');
  const total = number(projects.length - 1);
  const last = journey.chapters[journey.chapters.length - 1];
  const modes = placement => `
    <div class="track-modes track-modes-${placement}" role="group" aria-label="${t('Browsing mode', 'طريقة العرض')}" hidden>
      <button type="button" data-track-mode="exhibition" aria-pressed="true">${t('Exhibition', 'المعرض')}</button>
      <button type="button" data-track-mode="index" aria-pressed="false">${t('Index', 'الفهرس')}</button>
    </div>`;
  return `
    <section id="projects" class="project-track" aria-labelledby="projects-heading">
      <div class="wrap project-track-frame">
        <header class="track-header">
          <a class="track-back" href="#journey-${last.key}">${icon('arrow-up')}<span>${l(journey.backToJourney)}</span></a>
          <div class="track-title"><h2 id="projects-heading">${t('Selected work', 'المشاريع المختارة')}<span class="period">.</span></h2></div>
          ${modes('header')}
        </header>
        <div class="track-runway">
          <div class="track-layout">
            <aside class="track-sidebar">
              <nav aria-label="${t('Project index', 'فهرس المشاريع')}">
                <p class="track-label">${t('Project index', 'فهرس المشاريع')} <bdi dir="ltr">(${total})</bdi></p>
                <ol>${projects.map((project, index) => `<li><a href="#project-${project.slug}" data-track-select><bdi>${number(index)}</bdi><span>${project.name}</span></a></li>`).join('')}</ol>
              </nav>
              ${modes('sidebar')}
            </aside>
            <div class="track-show">
              <div class="track-stage">${projects.map((project, index) => `
                <article class="track-project" id="project-${project.slug}" tabindex="-1">
                  <a class="track-cover" href="${link('/work/' + project.slug)}" aria-label="${t('Explore', 'استكشف')} ${project.name}">
                    <div class="project-art ${project.slug}" data-project-art="${project.slug}" aria-hidden="true">
                      ${projectVisual(project)}
                      <span class="track-cover-action">${t('Explore', 'استكشف')} ${icon('arrow-up-right')}</span>
                    </div>
                  </a>
                  <div class="track-caption">
                    <div class="track-identity">
                      <span class="track-number" aria-hidden="true">${number(index)}</span>
                      <div><h3>${project.name}</h3><p>${project.category}</p></div>
                    </div>
                    <p class="track-summary">${project.summary}</p>
                    <a class="track-explore" href="${link('/work/' + project.slug)}" aria-label="${t('Explore project', 'استكشف المشروع')}: ${project.name}">${t('Explore project', 'استكشف المشروع')}${icon('arrow-up-right')}</a>
                  </div>
                </article>`).join('')}
              </div>
              <div class="track-controls" hidden>
                <button type="button" class="track-step" data-track-step="-1" aria-label="${t('Previous project', 'المشروع السابق')}">${icon('chevron-back')}</button>
                <ol class="track-rail" aria-label="${t('Projects on the track', 'المشاريع على المسار')}">${projects.map((project, index) => `<li><button type="button" data-track-go="${index}" aria-label="${number(index)} ${project.name}"></button></li>`).join('')}</ol>
                <button type="button" class="track-step" data-track-step="1" aria-label="${t('Next project', 'المشروع التالي')}">${icon('chevron-forward')}</button>
              </div>
            </div>
          </div>
          ${projects.slice(1).map(() => '<span class="track-stop" aria-hidden="true"></span>').join('')}
        </div>
      </div>
    </section>`;
}
