// Profile pages: /experience (with the projects), /education, /certificates (with the
// courses) and /courses.
import { journey } from '../content/journey.mjs';
import { journeyCover, journeySection } from './journey.mjs';
import { education, registration, jiraCourses } from '../content/qualifications.mjs';
import * as copy from '../content/pages.mjs';
import { courseSection, primaryLink, profileHeading, profileItems } from './parts.mjs';
import { projectTrack } from './project-track.mjs';
import { InfiniteLogoMarquee } from './infinite-logo-marquee.mjs';
import { learningProviders } from '../content/learning-providers.mjs';
import { credentialExhibition } from './credential-exhibition.mjs';

export function experiencePage(lang) {
  const { l } = lang;
  return {
    title: l(copy.experience.pageTitle),
    description: l(copy.experience.lede),
    journey: true, // layout.mjs adds the journey's stylesheet and script
    body: journeyCover(lang, { title: copy.experience.pageTitle, lede: journey.lede }) + journeySection(lang) + projectTrack(lang),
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
  const listings = `
${jiraSection(lang)}${courseSection(lang)}
<section class="wrap profile-detail">
  ${primaryLink(link('/education'), t('Academic and professional qualifications', 'المؤهلات الأكاديمية والمهنية'))}
</section>`;
  return {
    title: l(copy.certificates.title),
    description: l(copy.certificates.description),
    logoMarquee: true,
    body: profileHeading(lang, copy.certificates) + InfiniteLogoMarquee(lang, learningProviders) + credentialExhibition(lang) + listings,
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
