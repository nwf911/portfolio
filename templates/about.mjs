import { more, disciplines, perspective, exploring, closing } from '../content/about.mjs';
import { contactLinks, person } from '../content/site.mjs';
import * as copy from '../content/pages.mjs';
import { artwork } from './about-art.mjs';

// Meet me page (/about): five sections, each presented its own way.
// Its styles and script are styles/about.css and public/js/about.js.
export function aboutPage(lang) {
  return {
    title: lang.l(copy.about.title),
    description: lang.l(copy.about.description),
    body: aboutBody(lang),
    footer: aboutFooter(lang),
  };
}

// The page closes on its own darker footer: name and the way back home.
function aboutFooter({ l, link }) {
  return `<footer class="footer meet-footer"><div><p>${l(person.name)} · ${l(person.city)}</p><a class="footer-home" href="${link('/')}">${l(closing.home)}</a></div></footer>`;
}

function aboutBody({ l }) {
  const number = index => String(index + 1).padStart(2, '0');
  const label = (index, text) => `<p class="meet-label"><span dir="ltr">${number(index)}</span><span aria-hidden="true"> / </span>${l(text)}</p>`;
  // Each line sits in a mask and rises into it (about.js adds .is-in to the heading).
  const lines = list => list.map(line => `<span class="meet-mask"><span class="meet-line">${l(line)}</span></span>`).join(' ');
  // One span per word, so about.js can bring the words in as the page scrolls.
  const words = text => l(text).split(' ').map(word => `<span>${word}</span>`).join(' ');
  const [linkedin, email] = contactLinks.primary;
  const [github] = contactLinks.secondary;

  return `
    <section id="about-more" class="meet-section meet-more" data-tone="dark" aria-labelledby="about-title">
      <div class="wrap">
        ${label(0, more.label)}
        <h1 id="about-title" class="meet-display" data-meet-reveal>${lines(more.heading)}</h1>
        <div class="meet-more-grid">
          <dl class="meet-notes" data-meet-reveal>${more.notes.map(note => `<div><dt>${l(note.label)}</dt><dd>${l(note.value)}</dd></div>`).join('')}</dl>
          <p class="meet-copy" data-meet-reveal>${l(more.body)}</p>
        </div>
      </div>
    </section>
    <section id="about-disciplines" class="meet-section meet-disciplines" data-tone="light" aria-labelledby="about-disciplines-title">
      <div class="wrap meet-disciplines-grid">
        <header>
          ${label(1, disciplines.label)}
          <h2 id="about-disciplines-title" class="meet-heading" data-meet-reveal>${lines(disciplines.heading)}</h2>
        </header>
        <div class="meet-accordion" data-accordion>${disciplines.items.map((item, index) => `
          <div class="meet-row"${index === 0 ? ' data-open' : ''}>
            <h3><button type="button" id="discipline-${index + 1}" aria-expanded="true" aria-controls="discipline-${index + 1}-panel">
              <span class="meet-row-number" dir="ltr" aria-hidden="true">${number(index)}</span>
              <span class="meet-row-title">${l(item.title)}</span>
              <span class="meet-row-sign" aria-hidden="true"></span>
            </button></h3>
            <div class="meet-row-panel" id="discipline-${index + 1}-panel" role="region" aria-labelledby="discipline-${index + 1}">
              <div><div class="meet-row-text">${l(item.subtitle) ? `<p class="meet-row-subtitle">${l(item.subtitle)}</p>` : ''}<p>${l(item.description)}</p></div></div>
            </div>
          </div>`).join('')}
        </div>
      </div>
    </section>
    <section id="about-perspective" class="meet-section meet-perspective" data-tone="light" aria-labelledby="about-perspective-title">
      <div class="wrap">
        ${label(2, perspective.label)}
        <h2 id="about-perspective-title" class="meet-statement" data-scroll-lines>${perspective.statement.map(line => `<span class="meet-statement-line"><span>${l(line)}</span></span>`).join(' ')}</h2>
        <p class="meet-copy meet-perspective-copy" data-scroll-words>${words(perspective.body)}</p>
      </div>
    </section>
    <section id="about-exploring" class="meet-section meet-exploring" data-tone="dark" aria-labelledby="about-exploring-title">
      <div class="wrap meet-exploring-grid" data-explore>
        <header>
          ${label(3, exploring.label)}
          <h2 id="about-exploring-title" class="meet-heading" data-meet-reveal>${lines(exploring.heading)}</h2>
        </header>
        <div class="meet-art-frame">${artwork(exploring.items.map(item => item.art), exploring.items[0].art)}</div>
        <div class="meet-explore">
          <p class="meet-explore-hint">${l(exploring.hint)}</p>
          <ul class="meet-explore-list" role="list">${exploring.items.map((item, index) => `
            <li><button type="button" data-show="${item.art}" aria-pressed="${index === 0}" aria-controls="explore-detail">
              <span class="meet-row-number" dir="ltr" aria-hidden="true">${number(index)}</span>
              <span class="meet-explore-title">${l(item.title)}</span>
              <span class="meet-explore-dot" aria-hidden="true"></span>
            </button></li>`).join('')}
          </ul>
          <div class="meet-explore-detail" id="explore-detail" aria-live="polite">${exploring.items.map((item, index) => `
            <div data-detail="${item.art}"${index === 0 ? ' data-active' : ''}>
              <p class="meet-explore-status">${l(item.status)}</p>
              <p>${l(item.description)}</p>
            </div>`).join('')}
          </div>
        </div>
      </div>
    </section>
    <section id="about-closing" class="meet-section meet-closing" data-tone="deep" aria-labelledby="about-closing-title">
      <div class="wrap">
        ${label(4, closing.label)}
        <h2 id="about-closing-title" class="meet-display" data-meet-reveal>${lines(closing.statement)}</h2>
        <nav class="meet-links" data-meet-reveal aria-label="${l(closing.label)}">
          <a href="${linkedin.href}">${l(linkedin.label)}</a>
          <a href="${github.href}">${l(github.label)}</a>
          <a href="${email.href}">${l(email.label)}</a>
          <a class="meet-top" href="#main">${l(closing.top)}<span aria-hidden="true">↑</span></a>
        </nav>
      </div>
    </section>`;
}
