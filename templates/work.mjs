// Work list (/work) and one page per project (/work/<slug>).
import * as copy from '../content/pages.mjs';
import { localizedProjects, primaryLink, projectList, projectVisual } from './parts.mjs';

export function workPage(lang) {
  const { t, l } = lang;
  return {
    title: l(copy.work.title),
    description: l(copy.work.description),
    body: `<section class="wrap inside"><p class="kicker">${l(copy.work.kicker)}</p><h1>${l(copy.work.title)}<span class="period">.</span></h1><p class="lede">${l(copy.work.lede)}</p></section><section class="wrap work-section" aria-label="${t('Projects', 'المشاريع')}">${projectList(lang, 'h2')}</section>`,
  };
}

// Returns { '/work/<slug>': page, ... }.
export function projectPages(lang) {
  const { t, l, link } = lang;
  const projects = localizedProjects(lang);
  const slugs = new Set();
  for (const { slug } of projects) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slugs.has(slug)) {
      throw new Error(`Invalid or duplicate project slug: ${slug}`);
    }
    slugs.add(slug);
  }
  return Object.fromEntries(projects.map(p => ['/work/' + p.slug, {
    title: p.name,
    description: p.summary,
    body: `<section class="wrap inside"><a class="kicker" href="${link('/experience')}#projects">${l(copy.work.title)}</a><h1>${p.name}<span class="period">.</span></h1><p class="lede">${p.summary}</p></section>
      <div class="wrap project-detail"><div class="project-art ${p.slug}" data-project-art="${p.slug}" aria-hidden="true">${projectVisual(p)}</div></div>
      <section class="wrap facts" aria-label="${t('Project overview', 'نظرة على المشروع')}">
        <div><h2>${p.role ? t('My role', 'دوري') : t('The problem', 'المشكلة')}</h2><p>${p.role || p.problem}</p></div>
        <div><h2>${t('The approach', 'النهج')}</h2><p>${p.approach}</p></div>
        ${p.link ? `<div><h2>${t('Technology', 'التقنيات')}</h2><p>${p.technologies}</p>${primaryLink(p.link, t('View source on GitHub', 'عرض الشيفرة على GitHub'))}</div>` : ''}
      </section>`,
  }]));
}
