// The list of pages. Each address is built in English and again under /ar in Arabic.
// To add a page: write a function in templates/ that returns { title, description, body },
// add it here, and (if it belongs in the menu) add it to navigation in content/site.mjs.
import { homePage } from './home.mjs';
import { aboutPage } from './about.mjs';
import { workPage, projectPages } from './work.mjs';
import { contactPage } from './contact.mjs';
import { experiencePage, educationPage, certificatesPage, coursesPage } from './profile.mjs';
import { language, localized } from './parts.mjs';

export { layout, welcomeInit } from './layout.mjs';
export { missing, missingArabic } from './errors.mjs';

function sitePages(lang) {
  return {
    '/': homePage(lang),
    '/about': aboutPage(lang),
    '/work': workPage(lang),
    '/contact': contactPage(lang),
    ...projectPages(lang),
    '/experience': experiencePage(lang),
    '/education': educationPage(lang),
    '/certificates': certificatesPage(lang),
    '/courses': coursesPage(lang),
  };
}

export const pages = {
  ...sitePages(language(false)),
  ...Object.fromEntries(Object.entries(sitePages(language(true))).map(([path, page]) => [localized(path, true), page])),
};
