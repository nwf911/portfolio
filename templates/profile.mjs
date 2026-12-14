// Profile pages: /experience (with the projects), /education, /certificates (with the
// courses) and /courses.
import { journey } from '../content/journey.mjs';
import { journeyCover, journeySection } from './journey.mjs';
import { education, registration, jiraCourses } from '../content/qualifications.mjs';
import * as copy from '../content/pages.mjs';
import { courseSection, profileHeading, profileItems } from './parts.mjs';
import { projectTrack } from './project-track.mjs';
import { InfiniteLogoMarquee } from './infinite-logo-marquee.mjs';
import { learningProviders } from '../content/learning-providers.mjs';
import { credentialWorld } from './credential-world.mjs';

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
      <div><h2>${l(education.degree)}</h2><p>${[education.university, education.year, education.honors].map(l).join(' · ')}</p></div>
      <div><h2>${l(registration.body)}</h2><p>${t('Professional registration as a ', 'تسجيل مهني بصفة ')}${l(registration.title)}.</p></div>
    </section>` + courseSection(lang),
  };
}

// The King Khalid University scene (src/components/education/KKUWorld.tsx, an Astro island): the
// page's heading opens it. Facts from content/qualifications.mjs; the logos are the official
// variants cut from the university's brand guide (docs/kku-world.md), named here only once
// they are in public/images/education/kku.
const kkuLogos = {
  logo: '/images/education/kku/kku-logo-white-on-green.png',
  logoSize: [1911, 1630],
};

function kkuWorld(lang) {
  const { t, l, ar } = lang;
  const props = {
    dir: ar ? 'rtl' : 'ltr',
    title: l(copy.certificates.title),
    lede: l(copy.certificates.lede),
    label: t('01 / Academic foundation', '01 / الأساس الأكاديمي'),
    idea: t('From identity to intelligence', 'من الهوية إلى المعرفة'),
    university: l(education.university),
    level: l(education.level),
    major: l(education.major),
    startYear: education.startYear,
    endYear: education.year,
    startLabel: t('Started', 'بداية الدراسة'),
    endLabel: t('Graduated', 'التخرج'),
    gpaLabel: t('Cumulative GPA', 'المعدل التراكمي'),
    gpa: education.gpa.value,
    gpaScale: t(`/ ${education.gpa.scale}`, `من ${Number(education.gpa.scale)}`),
    gpaText: t(`Cumulative GPA ${education.gpa.value} out of ${education.gpa.scale}.`, `المعدل التراكمي ${education.gpa.value} من ${Number(education.gpa.scale)}.`),
    honors: l(education.honorsLine),
    period: t(`Studied from ${education.startYear} to ${education.year}.`, `الدراسة من ${education.startYear} إلى ${education.year}.`),
    ...kkuLogos,
  };
  return `<!--island:kku-world ${encodeURIComponent(JSON.stringify(props))}-->`;
}

export function certificatesPage(lang) {
  const { l } = lang;
  // the six credentials, the Jira courses and the other training are all in Credential World;
  // the page ends there (the link to /education was removed at the owner's request, 2026-12-14)
  return {
    title: l(copy.certificates.title),
    description: l(copy.certificates.description),
    logoMarquee: true,
    body: kkuWorld(lang) + InfiniteLogoMarquee(lang, learningProviders) + credentialWorld(lang),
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
