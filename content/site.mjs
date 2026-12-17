// Site-wide details used on every page.
// Text format: { en, ar }. A plain string is shown as-is in both languages.

export const person = {
  name: { en: 'Nawaf Alshehri', ar: 'نواف الشهري' },
  location: { en: 'Riyadh, Saudi Arabia', ar: 'الرياض، السعودية' },
  city: { en: 'Riyadh', ar: 'الرياض' },
  role: { en: 'Product Owner', ar: 'مالك منتج' },
};

export const githubProfile = 'https://github.com/Nf24-AI';

// Order here is the order in the header and the menu. `icon` names its line icon (templates/icons.mjs).
export const home = { path: '/', label: { en: 'Home', ar: 'الرئيسية' }, icon: 'home' };
export const navigation = [
  { path: '/about', label: { en: 'About', ar: 'نبذة عني' }, icon: 'person' },
  // /experience also lists the projects; /certificates also lists the courses
  { path: '/experience', label: { en: 'Experience & Projects', ar: 'الخبرات والمشاريع' }, icon: 'journey' },
  { path: '/certificates', label: { en: 'Education & Credentials', ar: 'التعليم والمؤهلات' }, icon: 'credential' },
  { path: '/contact', label: { en: 'Contact', ar: 'التواصل' }, icon: 'mail' },
];

// Shown on the Contact page and at the end of the About page.
export const contactLinks = {
  primary: [
    { href: 'https://www.linkedin.com/in/nawaf-alshehri-pm', label: 'LinkedIn' },
    { href: 'mailto:nawaf2100aa@gmail.com', label: { en: 'Email', ar: 'البريد الإلكتروني' } },
  ],
  secondary: [
    { href: githubProfile, label: 'GitHub' },
    { href: '/nawaf-resume.pdf', label: { en: 'Resume (PDF)', ar: 'السيرة الذاتية (PDF)' } },
  ],
};
