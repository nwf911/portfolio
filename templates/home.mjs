// Home page (/ and /ar).
import { person } from '../content/site.mjs';
import { experience } from '../content/experience.mjs';
import { education } from '../content/qualifications.mjs';
import * as copy from '../content/pages.mjs';
import { languageLink, localizedProjects, projectList } from './parts.mjs';

export function homePage(lang) {
  const { ar, t, l, link } = lang;
  const currentRole = experience.find(job => job.current) || experience[0];
  const projects = localizedProjects(lang);
  const featured = copy.home.featuredProjects.map(slug => projects.find(project => project.slug === slug));
  return {
    title: l(copy.home.title),
    description: l(copy.home.description),
    body: `
      <section class="hero" aria-labelledby="hero-title">
        <picture class="hero-media">
          <img src="/images/portrait.webp" alt="${l(copy.home.portraitAlt)}" width="941" height="1672" fetchpriority="high">
        </picture>
        <div class="hero-copy">
          <h1 id="hero-title">${l(person.name)}<span class="period">.</span></h1>
        </div>
        <div class="hero-marquee" aria-hidden="true">
          <div class="hero-name-track">
            ${Array.from({length: 3}, () => `<span>${l(person.name)} <i></i></span>`).join('')}
          </div>
        </div>
        <div class="hero-details">
          <p class="hero-location"><span class="hero-role">${l(person.role)}</span><span class="hero-sep" aria-hidden="true"> ·</span> <span class="hero-place">${l(person.location)}</span></p>
          ${languageLink('/', ar, false)}
        </div>
      </section>
      <section class="wrap intro" id="intro" aria-labelledby="intro-heading" data-reveal>
        <div class="intro-track" data-sit-track>
          <div class="intro-pin">
            <p class="intro-kicker">${l(copy.home.introKicker)}</p>
            <div class="intro-big">
              <h2 id="intro-heading"><span class="proofread-sr-only">${l(copy.home.introTitle)}</span><span class="intro-proofread" data-proofread aria-hidden="true"><span data-line>${l(copy.home.introTitle)}</span></span></h2>
              <a class="intro-more" href="${link('/about')}" aria-label="${t('More about Nawaf', 'المزيد عن نواف')}"><span>${l(copy.home.introMore)}</span><svg class="intro-more-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5l7-7M4 2.5h5.5V8"/></svg></a>
            </div>
            <div class="intro-columns">
              <div class="intro-scene" data-sit-scene role="img" aria-label="${t('Illustration: Nawaf stands, then sits down on a sofa', 'رسمة: نواف واقف ثم يجلس على الكنبة')}">
                <div class="intro-scene-stage">
                  <div class="intro-scene-art">
                    <img class="intro-scene-sofa" src="/images/about/sofa.webp?v=5" alt="" width="2054" height="938" loading="lazy" decoding="async">
                    <img class="intro-scene-seated" src="/images/about/seated.webp?v=5" alt="" width="644" height="986" loading="lazy" decoding="async">
                    <canvas data-standing="/images/about/standing.webp?v=5" data-seated="/images/about/seated.webp?v=5"></canvas>
                  </div>
                </div>
              </div>
              <div class="intro-side">
                <p class="intro-text"><span class="proofread-sr-only">${l(copy.home.intro)}</span><span class="intro-proofread" data-proofread aria-hidden="true">${l(copy.home.introLines).map(line => `<span data-line>${line}</span>`).join('')}</span></p>
                <p class="intro-body">${l(copy.home.introBody)}</p>
                <ul class="intro-facts">${copy.home.introFacts.map(fact => `<li>${l(fact)}</li>`).join('')}</ul>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="wrap work-section" id="experience" aria-labelledby="experience-heading" data-reveal>
        <div class="section-head"><h2 id="experience-heading">${l(copy.experience.title)}</h2><a href="${link('/experience')}">${t('View experience', 'عرض الخبرة')}</a></div>
        <div class="profile-feature"><h3>${l(currentRole.role)} · ${l(currentRole.employer)}</h3><p>${l(currentRole.highlight)}</p></div>
      </section>
      <section class="wrap work-section" id="selected-work" aria-labelledby="selected"><div class="section-head" data-reveal><h2 id="selected">${t('Selected projects', 'مشاريع مختارة')}</h2><a href="${link('/experience')}#projects">${t('View all projects', 'عرض جميع المشاريع')}</a></div>${projectList(lang, 'h3', featured)}</section>
      <section class="wrap work-section" id="qualifications" aria-labelledby="qualifications-heading" data-reveal>
        <div class="section-head"><h2 id="qualifications-heading">${t('Qualifications & learning', 'المؤهلات والتعلّم')}</h2><a href="${link('/certificates')}">${t('View qualifications', 'عرض المؤهلات')}</a></div>
        <div class="profile-feature"><h3>${l(education.degree)}</h3><p>${[education.university, education.year, education.honors].map(l).join(' · ')}</p></div>
      </section>`,
  };
}
