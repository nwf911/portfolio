// Education, professional registration, courses and certificates.

// Shown on the home page, /education, the About timeline, the KKU scene on /certificates and in
// search metadata. `year` is the graduation year, `startYear` the year the degree began.
// The GPA is shown only in the KKU scene on /certificates (owner's decision, 2026-12-14); no
// graduation project on any public page. `honors` is the short form in lists (home, /education),
// `honorsLine` the sentence in the KKU scene.
export const education = {
  degree: { en: 'Bachelor’s degree in Computer Science', ar: 'بكالوريوس علوم الحاسب' },
  level: { en: 'Bachelor’s degree', ar: 'بكالوريوس' },
  major: { en: 'Computer Science', ar: 'علوم الحاسب' },
  university: { en: 'King Khalid University', ar: 'جامعة الملك خالد' },
  startYear: '2020',
  year: '2024',
  honors: { en: 'Graduated with honors', ar: 'مرتبة الشرف' },
  honorsLine: { en: 'Graduated with Honors', ar: 'التخرج بمرتبة الشرف' },
  gpa: { value: '4.53', scale: '5.00' },
};

// Shown on /education and as a card on /certificates.
export const registration = {
  body: { en: 'Saudi Council of Engineers', ar: 'الهيئة السعودية للمهندسين' },
  title: { en: 'Computer Science Specialist', ar: 'أخصائي علوم حاسب' },
};

// Cards on /certificates. `id` is how other pages refer to a credential (the experience
// journey's chapter artifacts); keep it stable. `image` is optional (a text cover is drawn
// instead) and `size` is its width and height in pixels, so it can be shown at its own
// proportions; `verify` is an optional public link to the credential.
export const credentials = [
  {
    id: 'jira-learning-path',
    name: 'Get the most out of Jira',
    issuer: 'Atlassian',
    category: { en: 'Learning path', ar: 'مسار تعلّم' },
    detail: { en: 'Learning path completed November 18, 2026 · Learning summary', ar: 'إتمام المسار في 18 نوفمبر 2026 · ملخص التعلّم' },
    image: '/images/credentials/jira.webp', size: [694, 760],
  },
  {
    id: 'professional-membership',
    name: { en: 'Professional membership', ar: 'العضوية المهنية' },
    issuer: registration.body,
    category: { en: 'Professional registration', ar: 'تسجيل مهني' },
    detail: registration.title,
  },
  {
    id: 'tuwaiq-agile-scrum-master',
    name: 'Agile Scrum Master',
    issuer: { en: 'Tuwaiq Academy', ar: 'أكاديمية طويق' },
    category: { en: 'Certificate of attendance', ar: 'شهادة حضور' },
    detail: { en: 'Certificate of attendance · February 8–12, 2026', ar: 'شهادة حضور · 8–12 فبراير 2026' },
    image: '/images/credentials/tuwaiq.webp', size: [900, 623],
  },
  {
    id: 'ibm-technical-support',
    name: { en: 'Technical Support Basics', ar: 'أساسيات الدعم الفني' },
    issuer: 'IBM · Coursera',
    category: { en: 'Course certificate', ar: 'شهادة دورة' },
    detail: { en: 'Issued December 2024', ar: 'صدرت في ديسمبر 2024' },
    image: '/images/credentials/ibm-support.webp', size: [484, 374],
    verify: 'https://www.coursera.org/account/accomplishments/verify/RDH2HA1OXY8R',
  },
  {
    id: 'cisco-cybersecurity',
    name: { en: 'Introduction to Cybersecurity', ar: 'مقدمة في الأمن السيبراني' },
    issuer: { en: 'Cisco Networking Academy', ar: 'أكاديمية سيسكو للشبكات' },
    category: { en: 'Digital badge', ar: 'شارة رقمية' },
    detail: { en: 'Issued December 2024', ar: 'صدرت في ديسمبر 2024' },
    image: '/images/credentials/cisco.webp', size: [600, 600],
    verify: 'https://www.credly.com/badges/5a7a39a2-5c74-4c88-b3b0-9a21ac58a988',
  },
  {
    id: 'ibm-data-fundamentals',
    name: { en: 'Data Fundamentals', ar: 'أساسيات البيانات' },
    issuer: { en: 'IBM SkillsBuild · Student Ambassador Program', ar: 'IBM SkillsBuild · برنامج سفراء الطلاب' },
    category: { en: 'Digital badge', ar: 'شارة رقمية' },
    detail: { en: 'Issued November 2024', ar: 'صدرت في نوفمبر 2024' },
    image: '/images/credentials/ibm-data.webp', size: [600, 600],
    verify: 'https://www.credly.com/badges/cde355bd-5100-4659-b873-31e57a35bfcb',
  },
];

// Training and course certificates, shown in Credential World on /certificates.
export const courses = [
  { title: 'Agile Scrum Master', detail: { en: 'Tuwaiq Academy · Certificate of attendance', ar: 'أكاديمية طويق · شهادة حضور' } },
  { title: { en: 'Data Fundamentals', ar: 'أساسيات البيانات' }, detail: 'IBM' },
  { title: { en: 'Cybersecurity', ar: 'الأمن السيبراني' }, detail: { en: 'Cisco · Fundamentals', ar: 'Cisco · الأساسيات' } },
  { title: { en: 'Technical Support', ar: 'الدعم الفني' }, detail: 'IBM' },
  { title: 'Web3', detail: { en: 'IT GEEK · Introduction to blockchain and decentralized technologies', ar: 'IT GEEK · مقدمة في البلوك تشين والتقنيات اللامركزية' } },
  { title: 'Get the most out of Jira', detail: { en: 'Atlassian · Learning path completion · November 18, 2026', ar: 'Atlassian · شهادة إتمام المسار · 18 نوفمبر 2026' } },
];

// "Atlassian Jira courses" list on /courses.
export const jiraCourses = [
  { title: 'Get started quickly with Jira', detail: { en: 'Atlassian · November 15, 2026', ar: 'Atlassian · 15 نوفمبر 2026' } },
  { title: 'Track your work effectively in Jira', detail: { en: 'Atlassian · November 18, 2026', ar: 'Atlassian · 18 نوفمبر 2026' } },
  { title: 'Personalize how you work in Jira', detail: { en: 'Atlassian · November 18, 2026', ar: 'Atlassian · 18 نوفمبر 2026' } },
];

// Not shown on any page yet.
export const skills = [
  { title: { en: 'Business analysis', ar: 'تحليل الأعمال' }, detail: { en: 'Requirements, business cases, customer journeys and commercial analysis.', ar: 'تحليل المتطلبات، ودراسات الجدوى، ورحلات العملاء، والتحليل التجاري.' } },
  { title: { en: 'Product and project delivery', ar: 'إدارة المنتجات وتسليم المشاريع' }, detail: { en: 'Project coordination, progress reporting, dependency tracking and stakeholder management.', ar: 'تنسيق المشاريع، وإعداد تقارير التقدّم، ومتابعة الاعتماديات، وإدارة أصحاب المصلحة.' } },
  { title: { en: 'Systems integration', ar: 'تكامل الأنظمة' }, detail: { en: 'API and integration testing, Postman and launch preparation.', ar: 'اختبار واجهات API وتكامل الأنظمة، واستخدام Postman، والتحضير للإطلاق.' } },
  { title: { en: 'Programming and data', ar: 'البرمجة والبيانات' }, detail: { en: 'Python fundamentals, SQL and database concepts.', ar: 'أساسيات Python، ولغة SQL، ومفاهيم قواعد البيانات.' } },
  { title: { en: 'Tools and frameworks', ar: 'الأدوات وأطر العمل' }, detail: { en: 'Jira, Microsoft Excel, Agile and Scrum.', ar: 'Jira وMicrosoft Excel وAgile وScrum.' } },
];
