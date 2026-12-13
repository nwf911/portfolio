// Small building blocks shared by several pages.
import { contactLinks } from '../content/site.mjs';
import { projects } from '../content/projects.mjs';
import { courses } from '../content/qualifications.mjs';

// Content text is { en, ar } or a plain string used for both languages.
export const localize = (text, ar) => text == null || typeof text === 'string' ? text : ar ? text.ar : text.en;
export const localized = (path, ar) => ar ? '/ar' + (path === '/' ? '' : path) : path;
const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => htmlEntities[character]);

function escapeLink(path) {
  if (!/^(?:\/(?![\/\\])|#|https:\/\/|mailto:)/i.test(path) || /[\u0000-\u0020\\]/.test(path)) {
    throw new Error(`Unsupported link: ${path}`);
  }
  return escapeHtml(path);
}

// Everything a template needs to know about the current language:
// t(en, ar) for interface labels, l({ en, ar }) for content, link(path) for internal links.
export function language(ar) {
  return {
    ar,
    t: (en, arabic) => ar ? arabic : en,
    l: text => localize(text, ar),
    link: path => localized(path, ar),
  };
}

export function primaryLink(path, label) {
  return `<a class="action" href="${escapeLink(path)}">${escapeHtml(label)}</a>`;
}

export function languageLink(path, ar, showLabel = true) {
  return `<a class="language-link" href="${localized(path, !ar)}" hreflang="${ar ? 'en' : 'ar'}"
    aria-label="${ar ? 'عرض الموقع باللغة الإنجليزية' : 'View site in Arabic'}">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4">
      <circle cx="12" cy="12" r="9"/>
      <ellipse class="globe-meridian" cx="12" cy="12" rx="4" ry="9" vector-effect="non-scaling-stroke"/>
      <path d="M3 12h18M5 7.5h14M5 16.5h14"/>
    </svg>${showLabel ? `<span lang="${ar ? 'en' : 'ar'}">${ar ? 'EN' : 'عربي'}</span>` : ''}</a>`;
}

// LinkedIn / Email buttons and GitHub / Resume links (Contact and About pages).
export function contactActions({ l }) {
  return `<div class="contact-primary">
    ${contactLinks.primary.map(({href, label}) => primaryLink(href, l(label))).join('')}
  </div>
  <div class="contact-secondary">
    ${contactLinks.secondary.map(({href, label}) => `<a href="${escapeLink(href)}">${escapeHtml(l(label))}</a>`).join('')}
  </div>`;
}

// Page heading used by Experience, Qualifications, Certificates and Courses.
export function profileHeading({ l }, { title, lede }) {
  return `<section class="wrap inside"><h1>${l(title)}<span class="period">.</span></h1><p class="lede">${l(lede)}</p></section>`;
}

export function profileItems({ l }, items) {
  return items.map(({title, detail}) =>
    `<div class="profile-feature"><h3>${l(title)}</h3><p>${l(detail)}</p></div>`).join('');
}

// "Training & course certificates" list (Qualifications and Courses pages).
export function courseSection(lang) {
  return `<section class="wrap profile-detail" id="courses" aria-labelledby="courses-heading">
  <div class="section-head"><h2 id="courses-heading">${lang.t('Training & course certificates', 'التدريب وشهادات الدورات')}</h2></div>
  ${profileItems(lang, courses)}
</section>`;
}

// ---- Projects ----

// Preview artwork for projects that have one; others show their name as a title card.
const projectVisuals = {
  wordloop: `<div class="tile-mark wordloop-preview">
      <div class="wordloop-screen">
        <div class="screen-top"><strong>WordLoop</strong><span>English</span></div>
        <div class="wordloop-progress"><span></span></div>
        <div class="vocab-card"><small>Vocabulary review</small><strong>oversee</strong><span>Show meaning</span></div>
        <div class="study-controls"><span>Again</span><span>Hard</span><span>Good</span><span>Easy</span></div>
      </div>
    </div>`,
};

// Projects with every text field already in the current language.
export function localizedProjects({ l }) {
  return projects.map(project => Object.fromEntries(Object.entries(project).map(([key, value]) => [key, l(value)])));
}

export function projectVisual(project) {
  return projectVisuals[project.slug] || `<div class="tile-mark concept-title" dir="auto">${project.name}</div>`;
}

export function projectList(lang, heading = 'h3', visibleProjects = localizedProjects(lang)) {
  return '<div class="projects">' + visibleProjects.map(p => `
    <article class="project" data-reveal><a href="${lang.link('/work/' + p.slug)}" class="project-link">
      <div class="project-art ${p.slug}" data-project-art="${p.slug}" aria-hidden="true">${projectVisual(p)}</div>
      <div class="project-caption"><div><${heading}>${p.name}</${heading}><p>${p.category}</p></div></div>
      <p class="project-description">${p.summary}</p>
    </a></article>`).join('') + '</div>';
}
