// Contact page (/contact).
import { person } from '../content/site.mjs';
import * as copy from '../content/pages.mjs';
import { contactActions } from './parts.mjs';

export function contactPage(lang) {
  const { l } = lang;
  return {
    title: l(copy.contact.title),
    description: l(copy.contact.description),
    body: `<section class="wrap inside contact"><p class="kicker">${l(copy.contact.title)} / ${l(person.city)}</p><h1>${l(copy.contact.heading)}<span class="period">.</span></h1><p class="lede">${l(copy.contact.lede)}</p>
      ${contactActions(lang)}
    </section>`,
  };
}
