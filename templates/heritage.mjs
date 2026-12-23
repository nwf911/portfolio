// The home page's "Saudi Living Heritage" world: a carved heritage wall that stays on screen behind
// a welcome (what there is to discover, and the paths to it) and the selected projects.
// Content: content/heritage.mjs. Styles: styles/heritage.css. Script: public/js/heritage/*.js.
//
// Without the script the welcome and the projects simply stand over the plain wall and every link
// works; the script reveals the words as they arrive, carves the wall where the pointer rests or
// passes and raises the relief around the welcome, the heading and each project as they arrive
// (data-arrive).
import { heritage } from '../content/heritage.mjs';
import { projectVisual } from './parts.mjs';

export function heritageWorld(lang, projects) {
  const { l, link } = lang;
  // A project is its picture and one sentence; its name is a small label, the details are on its page.
  const project = (item, index) => `
        <article class="heritage-project" data-shape="${index % 3}" data-arrive>
          <a class="heritage-project-art project-art ${item.slug}" href="${link('/work/' + item.slug)}" tabindex="-1" aria-hidden="true" data-heritage-art>${projectVisual(item)}<span class="heritage-cursor">${l(heritage.projects.explore)}</span></a>
          <div class="heritage-project-copy">
            <h3>${item.name}</h3>
            <p data-carve>${item.summary}</p>
            <a class="heritage-link" href="${link('/work/' + item.slug)}" aria-label="${l(heritage.projects.open)}: ${item.name}">${l(heritage.projects.open)}</a>
          </div>
        </article>`;
  const welcome = heritage.welcome;
  return `
      <div class="heritage" id="heritage" data-heritage>
        <div class="heritage-art" aria-hidden="true">
          <img class="heritage-wall" src="/images/heritage/wall.webp" alt="" width="1672" height="941" loading="lazy" decoding="async">
          <canvas class="heritage-sculpture" data-wide="/images/heritage/wide.webp" data-mobile="/images/heritage/mobile.webp"></canvas>
        </div>
        <section class="heritage-welcome" id="welcome" aria-labelledby="welcome-title" data-arrive>
          <h2 id="welcome-title" data-carve>${l(welcome.title)}</h2>
          <p data-carve>${l(welcome.body)}</p>
          <ul class="heritage-paths" aria-label="${l(welcome.label)}">${welcome.paths.map(item => `<li><a class="heritage-link" href="${link(item.path)}">${l(item.label)}</a></li>`).join('')}</ul>
        </section>
        <section class="heritage-projects" id="selected-work" aria-labelledby="selected">
          <div class="heritage-projects-head" data-arrive>
            <h2 id="selected" data-carve>${l(heritage.projects.title)}</h2>
            <a class="heritage-link" href="${link('/experience')}#projects">${l(heritage.projects.all)}</a>
          </div>${projects.map(project).join('')}
        </section>
      </div>`;
}
