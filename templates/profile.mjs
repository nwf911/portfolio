// Profile pages: /experience (with the projects), /education, /certificates (with the
// courses) and /courses.
import { experience } from '../content/experience.mjs';
import { education, registration, credentials, jiraCourses } from '../content/qualifications.mjs';
import * as copy from '../content/pages.mjs';
import { courseSection, primaryLink, profileHeading, profileItems, projectList } from './parts.mjs';

export function experiencePage(lang) {
  const { t, l } = lang;
  return {
    title: l(copy.experience.pageTitle),
    description: l(copy.experience.lede),
    body: profileHeading(lang, { ...copy.experience, title: copy.experience.pageTitle }) + `
    <section class="wrap profile-detail" aria-label="${t('Work history', 'الخبرة العملية')}">
      ${experience.map(({role, employer, period, details}) => `<article class="profile-feature">
        <p class="kicker">${l(period)}</p>
        <h2>${l(role)}</h2>
        <p>${l(employer)}</p>
        <ul>${details.map(item => `<li>${l(item)}</li>`).join('')}</ul>
      </article>`).join('')}
    </section>
    <section class="wrap work-section" id="projects" aria-labelledby="projects-heading">
      <div class="section-head"><h2 id="projects-heading">${t('Projects', 'المشاريع')}</h2></div>
      ${projectList(lang, 'h3')}
    </section>`,
  };
}

export function educationPage(lang) {
  const { t, l } = lang;
  return {
    title: l(copy.education.title),
    description: l(copy.education.lede),
    body: profileHeading(lang, copy.education) + `
    <section class="wrap facts" aria-label="${t('Education and professional registration', 'التعليم والتسجيل المهني')}">
      <div><h2>${l(education.degree)}</h2><p>${[education.university, education.year, education.honors].map(l).join(' · ')}</p><p>${l(education.gpa)}</p></div>
      <div><h2>${l(registration.body)}</h2><p>${t('Professional registration as a ', 'تسجيل مهني بصفة ')}${l(registration.title)}.</p></div>
    </section>` + courseSection(lang),
  };
}

export function certificatesPage(lang) {
  const { t, l, link } = lang;
  const cards = `<section class="wrap work-section credential-grid" aria-label="${t('Certificates and professional learning', 'الشهادات والتعلّم المهني')}">
  ${credentials.map(({name, issuer, detail, image, verify}, index) => `<article class="credential-card" data-pointer-preview data-reveal>
    <div class="project-art credential-art" data-credential-tone="${index % 3}" aria-hidden="true">
      ${image ? `<img class="tile-mark credential-image" src="${image}" alt="" loading="lazy" decoding="async">` : `<div class="tile-mark credential-cover">
        <span>${l(issuer)}</span>
        <strong>${l(name)}</strong>
      </div>`}
    </div>
    <div class="credential-caption">
      <h2>${l(name)}</h2>
      <p>${l(issuer)}</p>
      <p>${l(detail)}</p>
      ${verify ? `<a class="credential-verify" href="${verify}">${t('View credential', 'عرض الاعتماد')}<span class="credential-link-context"> · ${l(name)}</span></a>` : ''}
    </div>
  </article>`).join('')}
</section>
${jiraSection(lang)}${courseSection(lang)}
<section class="wrap profile-detail">
  ${primaryLink(link('/education'), t('Academic and professional qualifications', 'المؤهلات الأكاديمية والمهنية'))}
</section>`;
  return {
    title: l(copy.certificates.title),
    description: l(copy.certificates.description),
    body: profileHeading(lang, copy.certificates) + cards,
  };
}

export function coursesPage(lang) {
  const { t, l } = lang;
  return {
    title: l(copy.courses.title),
    description: l(copy.courses.description),
    body: profileHeading(lang, copy.courses) + jiraSection(lang) + courseSection(lang),
  };
}

function jiraSection(lang) {
  return `<section class="wrap profile-detail" aria-labelledby="jira-courses-heading">
  <div class="section-head"><h2 id="jira-courses-heading">${lang.t('Atlassian Jira courses', 'دورات Jira من Atlassian')}</h2></div>
  ${profileItems(lang, jiraCourses)}
</section>`;
}
