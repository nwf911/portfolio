import { localizedProjects, projectVisual } from './parts.mjs';

export function projectTrack(lang) {
  const { t, link } = lang;
  const projects = localizedProjects(lang);
  const number = index => String(index + 1).padStart(2, '0');
  const count = number(projects.length - 1);
  const modes = placement => `
    <div class="track-modes track-modes-${placement}" role="group" aria-label="${t('Browsing mode', 'طريقة العرض')}" hidden>
      <button type="button" data-track-mode="exhibition" aria-pressed="true">${t('Exhibition', 'المعرض')}</button>
      <button type="button" data-track-mode="index" aria-pressed="false">${t('Index', 'الفهرس')}</button>
    </div>`;
  return `
    <section id="projects" class="project-track" aria-labelledby="projects-heading">
      <div class="wrap project-track-frame">
        <header class="track-header">
          <div class="track-title"><h2 id="projects-heading">${t('Selected work', 'المشاريع المختارة')}<span class="period">.</span></h2></div>
          ${modes('header')}
        </header>
        <div class="track-runway">
          <div class="track-layout">
            <aside class="track-sidebar">
              <nav aria-label="${t('Project index', 'فهرس المشاريع')}">
                <p class="track-label">${t('Project index', 'فهرس المشاريع')} <bdi dir="ltr">— (${count})</bdi></p>
                <ol>${projects.map((project, index) => `<li><a href="#project-${project.slug}" data-track-select><bdi>${number(index)}</bdi><span>${project.name}</span></a></li>`).join('')}</ol>
              </nav>
              <div class="track-controls" hidden>
                <button type="button" data-track-step="-1">${t('Previous', 'السابق')}</button>
                <span class="track-count" dir="ltr"><span data-track-current>01</span> / ${count}</span>
                <button type="button" data-track-step="1">${t('Next', 'التالي')}</button>
              </div>
              ${modes('sidebar')}
            </aside>
            <div class="track-stage">${projects.map((project, index) => `
              <article class="track-project" id="project-${project.slug}" tabindex="-1">
                <a class="track-cover" href="${link('/work/' + project.slug)}" aria-label="${t('Explore', 'استكشف')} ${project.name}">
                  <div class="project-art ${project.slug}" data-project-art="${project.slug}" aria-hidden="true">
                    ${projectVisual(project)}
                    <span class="track-cover-number">${number(index)}</span>
                    <span class="track-cover-action">${t('Explore', 'استكشف')}</span>
                  </div>
                </a>
                <div class="track-caption">
                  <div class="track-identity">
                    <span class="track-number" aria-hidden="true">${number(index)}</span>
                    <div><h3>${project.name}</h3><p>${project.category}</p></div>
                  </div>
                  <p class="track-summary">${project.summary}</p>
                  <a class="track-explore" href="${link('/work/' + project.slug)}" aria-label="${t('Explore project', 'استكشف المشروع')}: ${project.name}">${t('Explore project', 'استكشف المشروع')}<span aria-hidden="true">↗</span></a>
                </div>
              </article>`).join('')}
            </div>
          </div>
          ${projects.slice(1).map(() => '<span class="track-stop" aria-hidden="true"></span>').join('')}
        </div>
      </div>
    </section>`;
}
