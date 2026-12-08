// Site-wide details used on every page.
// Text format: { en, ar }. A plain string is shown as-is in both languages.

export const person = {
  name: { en: 'Nawaf Alshehri', ar: 'نواف الشهري' },
  location: { en: 'Riyadh, Saudi Arabia', ar: 'الرياض، السعودية' },
  city: { en: 'Riyadh', ar: 'الرياض' },
};

export const githubProfile = 'https://github.com/Nf24-AI';

// Order here is the order in the header and the menu.
export const navigation = [
  { path: '/about', label: { en: 'About', ar: 'عني' } },
  { path: '/work', label: { en: 'Work', ar: 'الأعمال' } },
  { path: '/experience', label: { en: 'Experience', ar: 'الخبرات' } },
  { path: '/certificates', label: { en: 'Certificates', ar: 'الشهادات' } },
  { path: '/courses', label: { en: 'Courses', ar: 'الدورات' } },
  { path: '/contact', label: { en: 'Contact', ar: 'التواصل' } },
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
