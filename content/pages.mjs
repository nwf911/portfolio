// Page titles, search descriptions and opening text.
// `title` is the browser tab and main heading, `description` is for search and link previews,
// `lede` is the paragraph under the heading.
import { person } from './site.mjs';

const { name } = person;

export const home = {
  title: { en: 'Technology, product & delivery', ar: 'التقنية والمنتجات وتسليم المشاريع' },
  description: { en: `${name.en}’s portfolio of technology, digital products and project delivery.`, ar: `ملف ${name.ar} المهني في التقنية والمنتجات الرقمية وتسليم المشاريع.` },
  portraitAlt: { en: `Portrait of ${name.en} in Saudi attire`, ar: `صورة ${name.ar} بالثوب والشماغ السعودي` },
  intro: { en: 'I’m a Product Owner with a builder’s mindset.', ar: 'أنا مالك منتج بعقلية البنّاء.' },
  // The home intro: a small label, big words with a round link to the About page at
  // their end, then the sofa scene beside the sentence above (broken into these
  // lines on screen), a short paragraph and three facts.
  introKicker: { en: `About me — ${name.en}`, ar: `نبذة عني — ${name.ar}` },
  introLines: {
    en: ['I’m a Product Owner', 'with a builder’s mindset.'],
    ar: ['أنا مالك منتج', 'بعقلية البنّاء.'],
  },
  introBody: {
    en: 'I’m passionate about technology, curious about AI, and experienced in project management and Scrum. I enjoy turning ideas into meaningful products and learning along the way.',
    ar: 'شغوف بالتقنية، وفضولي تجاه الذكاء الاصطناعي، ولدي خبرة في إدارة المشاريع وسكرم. أستمتع بتحويل الأفكار إلى منتجات لها معنى، وبالتعلّم على طول الطريق.',
  },
  introTitle: { en: 'About Nawaf', ar: 'عن نواف' },
  introMore: { en: 'Meet me', ar: 'تعرّف عليّ' },
  introFacts: [
    { en: 'Product Owner', ar: 'مالك منتج' },
    { en: 'Computer Science', ar: 'علوم الحاسب' },
    { en: 'Riyadh, Saudi Arabia', ar: 'الرياض، المملكة العربية السعودية' },
  ],
  // Not shown on any page yet.
  introDetail: { en: 'I currently lead a health insurance product at AMMN, connecting business needs with technical delivery.', ar: 'أتولى حاليًا مسؤولية منتج التأمين الطبي في «أمّن»، وأربط بين احتياجات الأعمال والتنفيذ التقني.' },
  // Slugs from projects.mjs shown under "Selected projects".
  featuredProjects: ['athar', 'wordloop'],
};

export const about = {
  title: { en: 'About Nawaf', ar: 'عن نواف' },
  description: { en: `Meet ${name.en} and explore his journey through computer science, IT, AI, and the work of connecting business and technology.`, ar: `تعرّف على ${name.ar} ورحلته في علوم الحاسب وتقنية المعلومات والذكاء الاصطناعي وإدارة المنتجات والمشاريع.` },
};

export const work = {
  title: { en: 'Selected work', ar: 'أعمال مختارة' },
  description: { en: 'Explore the Athar and WAF product concepts and the WordLoop vocabulary app.', ar: 'تعرّف على تصوّري أثر وWAF، وتطبيق WordLoop للمفردات.' },
  kicker: { en: 'Portfolio / Digital products', ar: 'الأعمال / منتجات رقمية' },
  lede: { en: 'Products and product concepts in learning and productivity.', ar: 'منتجات وتصوّرات منتجات في التعلّم والإنتاجية.' },
};

export const experience = {
  title: { en: 'Professional experience', ar: 'الخبرة المهنية' }, // the home page section
  pageTitle: { en: 'Experience & Projects', ar: 'الخبرات والمشاريع' }, // the /experience page
  lede: { en: 'Product ownership, applied AI and IT support.', ar: 'إدارة المنتجات والذكاء الاصطناعي التطبيقي والدعم التقني.' },
};

export const education = {
  title: { en: 'Qualifications', ar: 'المؤهلات' },
  lede: { en: 'Education, professional registration and training.', ar: 'التعليم والتسجيل المهني والتدريب.' },
};

export const certificates = {
  title: { en: 'Education & Credentials', ar: 'التعليم والمؤهلات' },
  description: { en: 'A computer science degree from King Khalid University, with selected training, course certificates and completed learning paths.', ar: 'بكالوريوس علوم الحاسب من جامعة الملك خالد، مع مختارات من شهادات التدريب والدورات ومسارات التعلّم.' },
  lede: { en: 'A computer science degree, then training and learning paths in product delivery, technology and data.', ar: 'بكالوريوس في علوم الحاسب، ثم تدريب ومسارات تعلّم في تسليم المنتجات والتقنية والبيانات.' },
};

export const courses = {
  title: { en: 'Courses', ar: 'الدورات' },
  description: { en: 'Training and course certificates across project delivery, data and technology.', ar: 'التدريب وشهادات الدورات في إدارة المشاريع والبيانات والتقنية.' },
  lede: { en: 'Training in project delivery, data and technology.', ar: 'تدريب في إدارة المشاريع والبيانات والتقنية.' },
};

export const contact = {
  title: { en: 'Contact', ar: 'التواصل' },
  description: { en: `Connect with ${name.en} in Riyadh about technology, product and project delivery.`, ar: `تواصل مع ${name.ar} في الرياض حول التقنية والمنتجات وتسليم المشاريع.` },
  heading: { en: 'Let’s talk', ar: 'خلّنا نتواصل' },
  lede: { en: 'I’m interested in technical project delivery, product work, and collaborations that bring business and engineering teams together.', ar: 'أهتم بتسليم المشاريع التقنية والعمل على المنتجات والتعاون الذي يجمع فرق الأعمال والهندسة.' },
};
