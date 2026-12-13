// Selected work at the foot of /experience, after the journey: the heading, the way back to the
// journey's last chapter, and the projects in the squeeze carousel (src/components/ui/
// carousel-squeeze.tsx). The carousel is a React component that Astro renders into the page
// (src/pages/[...route].astro reads the island marker below); its HTML is in the page from the
// start, and it takes clicks, keys and swipes once its script has loaded.
import { localizedProjects, projectVisual } from './parts.mjs';
import { journey } from '../content/journey.mjs';
import { icon } from './icons.mjs';

export function projectTrack(lang) {
  const { t, l, link } = lang;
  const projects = localizedProjects(lang);
  const number = index => String(index + 1).padStart(2, '0');
  const last = journey.chapters[journey.chapters.length - 1];
  const props = {
    label: t('Selected work', 'المشاريع المختارة'),
    previousLabel: t('Previous project', 'المشروع السابق'),
    nextLabel: t('Next project', 'المشروع التالي'),
    dir: lang.ar ? 'rtl' : 'ltr',
    slides: projects.map((project, index) => ({
      id: project.slug,
      title: project.name,
      description: project.summary,
      artHtml: `<div class="project-art ${project.slug}" data-project-art="${project.slug}">${projectVisual(project)}</div>`,
      overlay: `${number(index)} · ${project.category}`,
      action: t('Explore project', 'استكشف المشروع'),
      href: link('/work/' + project.slug),
    })),
  };
  return `
    <section id="projects" class="project-track" aria-labelledby="projects-heading">
      <div class="wrap project-track-frame">
        <header class="track-header">
          <a class="track-back" href="#journey-${last.key}">${icon('arrow-up')}<span>${l(journey.backToJourney)}</span></a>
          <div class="track-title"><h2 id="projects-heading">${t('Selected work', 'المشاريع المختارة')}<span class="period">.</span></h2></div>
        </header>
        <div class="track-carousel"><!--island:projects-carousel ${encodeURIComponent(JSON.stringify(props))}--></div>
      </div>
    </section>`;
}
