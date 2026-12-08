import { introduction, headings, identity, journey, capabilities, mindset, interests, aiExample, webExample, vision, connect } from '../content/about.mjs';
import { person } from '../content/site.mjs';
import { education } from '../content/qualifications.mjs';
import * as copy from '../content/pages.mjs';
import { contactActions } from './parts.mjs';

// About page (/about). Its own styles and script are public/css/about.css and public/js/about.js.
export function aboutPage(lang) {
  return {
    title: lang.l(copy.about.title),
    description: lang.l(copy.about.description),
    body: aboutBody(lang),
  };
}

function aboutBody(lang) {
  const { t, l, link } = lang;
  const actions = contactActions(lang);
  const number = index => String(index + 1).padStart(2, '0');
  const heading = (id, { kicker, title }) => `<header class="about-heading" data-reveal>
    <p class="kicker">${l(kicker)}</p>
    <h2 id="${id}">${l(title)}</h2>
  </header>`;

  function rows(items, className) {
    return `<ol class="${className}" role="list">${items.map(({ title, summary }, index) => `
      <li${className === 'about-process' ? ' data-reveal' : ''}><span class="about-number" aria-hidden="true">${number(index)}</span><h3>${l(title)}</h3><p>${l(summary)}</p></li>
    `).join('')}</ol>`;
  }

  function interestVisual(key) {
    if (key === 'ai') {
      const example = ({ label, request, answer }) => `<div>
            <p class="interest-example-label">${l(label)}</p>
            <p>${l(request)}</p>
            <p class="interest-example-answer">${l(answer)}</p>
          </div>`;
      return `<figure class="interest-visual interest-ai">
        <figcaption>${l(aiExample.caption)}</figcaption>
        <div class="interest-ai-examples">
          ${example(aiExample.general)}
          ${example(aiExample.contextual)}
        </div>
      </figure>`;
    }
    return `<figure class="interest-visual interest-web">
      <div class="interest-screens">
        <img class="interest-wide-screen" src="/images/screenshots/about-${t('en', 'ar')}-wide.webp" width="1000" height="628" loading="lazy" decoding="async" alt="${l(webExample.wideAlt)}">
        <img class="interest-phone-screen" src="/images/screenshots/about-${t('en', 'ar')}-phone.webp" width="390" height="780" loading="lazy" decoding="async" alt="${l(webExample.phoneAlt)}">
      </div>
      <figcaption>${l(webExample.caption)}</figcaption>
    </figure>`;
  }

  return `
    <section id="about-introduction" class="wrap about-section about-intro" aria-labelledby="about-title">
      <div class="about-intro-copy">
        <p class="kicker">${l(introduction.kicker)}</p>
        <p class="about-name">${l(person.name)}</p>
        <h1 id="about-title"><span class="about-sr-only">${l(introduction.headline)}</span><span class="about-proofread" data-proofread aria-hidden="true">${l(introduction.headline)}</span></h1>
        <p class="about-lede">${l(introduction.summary)}</p>
      </div>
    </section>
    <section id="about-identity" class="wrap about-section about-identity" aria-labelledby="about-identity-title">
      ${heading('about-identity-title', headings.identity)}
      ${rows(identity, 'about-identity-grid')}
    </section>
    <section id="about-journey" class="wrap about-section about-journey" aria-labelledby="about-journey-title">
      ${heading('about-journey-title', headings.journey)}
      <div class="about-degree">
        <p class="kicker">${t('Academic foundation', 'الأساس الأكاديمي')}</p>
        <h3>${l(education.degree)}</h3>
        <p>${[education.university, education.year, education.honors, education.gpa].map(l).join(' · ')}</p>
      </div>
      <ol class="about-timeline" role="list">${journey.map(({organization, type, title, role, period, summary, details, logo}, index) => `
        <li>
          <div class="about-station">
            <p class="about-station-meta${index === 0 ? ' about-current' : ''}">${l(type)}${period ? ` · ${l(period)}` : ''}</p>
            ${logo ? `<img src="${logo}" width="96" height="40" alt="" loading="lazy" decoding="async">` : ''}
            <h3>${l(organization)}</h3>
          </div>
          <div class="about-station-content">
            <p class="about-station-title">${l(title)}</p>
            <p>${l(summary)}</p>
            <details>
              <summary><span>${t('More details', 'مزيد من التفاصيل')}</span><span class="about-sr-only"> · ${l(organization)}</span></summary>
              <div class="about-station-details">
                ${role ? `<p><strong>${t(index === 0 ? 'CV role' : 'Role', index === 0 ? 'المسمى في السيرة' : 'الدور')} — </strong>${l(role)}</p>` : ''}
                <ul>${details.map(item => `<li>${l(item)}</li>`).join('')}</ul>
              </div>
            </details>
          </div>
        </li>`).join('')}</ol>
    </section>
    <section id="about-capabilities" class="wrap about-section" aria-labelledby="about-capabilities-title">
      ${heading('about-capabilities-title', headings.capabilities)}
      ${rows(capabilities, 'about-capability-list')}
    </section>
    <section id="about-mindset" class="wrap about-section about-mindset" aria-labelledby="about-mindset-title">
      ${heading('about-mindset-title', headings.mindset)}
      ${rows(mindset, 'about-process')}
    </section>
    <section id="about-interests" class="wrap about-section" aria-labelledby="about-interests-title">
      ${heading('about-interests-title', headings.interests)}
      <div class="about-interests">
        <div class="interest-stories">
          ${interests.map(({key,title,question,summary}) => `<article class="interest-story" data-interest="${key}">
            <div class="interest-copy"><h3>${l(title)}</h3><p class="interest-question">${l(question)}</p><p>${l(summary)}</p></div>
            <div class="interest-inline">${interestVisual(key)}</div>
          </article>`).join('')}
        </div>
        <div class="interest-stage" aria-hidden="true">
          ${interests.map(({key}, index) => `<div class="interest-slide" data-interest-slide="${key}"${index === 0 ? ' data-active' : ''}>${interestVisual(key)}</div>`).join('')}
        </div>
      </div>
    </section>
    <section id="about-vision" class="about-section about-vision" aria-labelledby="about-vision-title">
      <div class="wrap">
        ${heading('about-vision-title', headings.vision)}
        <p>${l(vision)}</p>
      </div>
    </section>
    <section id="about-connect" class="wrap about-section about-connect" aria-labelledby="about-connect-title">
      <div>
        ${heading('about-connect-title', headings.connect)}
        <p>${l(connect)}</p>
        ${actions}
      </div>
      <a class="action about-round" href="${link('/contact')}">${t('Contact me', 'تواصل معي')}</a>
    </section>`;
}
