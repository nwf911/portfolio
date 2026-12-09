// The journey on /experience: four organizations, oldest first, each with its own
// visual world. Roles, dates and duties come from experience.mjs and the Tuwaiq
// certificate from qualifications.mjs; nothing here adds a claim of its own.
// Shapes and scene colours are in public/js/journey/motifs.js.

export const journey = {
  lede: { en: 'Different environments. An evolving perspective.', ar: 'بيئات مختلفة، ومنظور يتطور باستمرار.' },
  label: { en: 'Experience journey', ar: 'رحلة الخبرات' },
  skip: { en: 'Skip to projects', ar: 'انتقل إلى المشاريع' },
  still: { en: 'Still view', ar: 'عرض ثابت' },
  moving: { en: 'Moving view', ar: 'عرض متحرك' },
  // What each chapter is, so training and project work are never read as employment.
  kinds: {
    employment: { en: 'Employment', ar: 'خبرة عملية' },
    project: { en: 'Project experience', ar: 'خبرة في مشروع' },
    training: { en: 'Professional development', ar: 'تطوير مهني' },
  },
  chapters: [
    {
      key: 'moe', kind: 'employment',
      name: { en: 'Ministry of Education', ar: 'وزارة التعليم' },
      short: { en: 'MOE', ar: 'التعليم' },
      theme: { en: 'The Foundation', ar: 'الأساس' },
      picture: { en: 'Illustration: rows of discs arranged like an open book', ar: 'رسمة: صفوف من الدوائر مرتبة ككتاب مفتوح' },
    },
    {
      key: 'sdaia', kind: 'project',
      name: { en: 'SDAIA', ar: 'سدايا' },
      short: { en: 'SDAIA', ar: 'سدايا' },
      theme: { en: 'Intelligence in Formation', ar: 'ذكاء في طور التشكّل' },
      picture: { en: 'Illustration: columns of triangles forming a sound wave', ar: 'رسمة: أعمدة من المثلثات تشكّل موجة صوتية' },
    },
    {
      key: 'tuwaiq', kind: 'training',
      name: { en: 'Tuwaiq Academy', ar: 'أكاديمية طويق' },
      short: { en: 'Tuwaiq', ar: 'طويق' },
      theme: { en: 'The Digital Mountain', ar: 'الجبل الرقمي' },
      picture: { en: 'Illustration: blocks stacked into a stepped mountain', ar: 'رسمة: مكعبات متراصة على هيئة جبل متدرّج' },
    },
    {
      key: 'ammn', kind: 'employment',
      name: { en: 'AMMN', ar: 'أمّن' },
      short: { en: 'AMMN', ar: 'أمّن' },
      theme: { en: 'The Connected Ecosystem', ar: 'منظومة مترابطة' },
      picture: { en: 'Illustration: nodes joined by lines into an ordered network', ar: 'رسمة: نقاط تربطها خطوط في شبكة منتظمة' },
    },
  ],
};

// Brand profile of each organization: what the page may show and how sure we are of it.
// `logo` is the file already in this repository, shown unaltered on a plain card (white,
// or dark for a white mark) with clear space around it. Scene colours are provisional until checked against each brand guide.
export const brandProfiles = {
  moe: {
    logo: { src: '/images/logos/moe.svg', width: 103, height: 80, dark: true }, // the file is the white version of the mark
    logoStatus: 'In repository; provenance and usage permission to be confirmed by the owner.',
    sceneColors: ['#07A869', '#3D7EB9', '#0DA9A6', '#15445A'],
    colorStatus: 'Provisional. The official identity guide could not be retrieved.',
    sources: ['https://www.moe.gov.sa/ar/mediacenter/PhotoLibrary/Documents/Visual-identity.pdf', 'https://www.moe.gov.sa/ar/updates-and-media/updates/hw-5478'],
  },
  sdaia: {
    logo: { src: '/images/logos/sdaia.webp', width: 226, height: 160 },
    logoStatus: 'In repository as a 226 x 160 raster; an official vector is needed for production.',
    sceneColors: ['#263B78', '#6653A3', '#25AD8C', '#F28B38'],
    colorStatus: 'Provisional. Taken from a public policy cover, not a brand manual.',
    sources: ['https://upmgsa.com/work/sdaia-brand-identity'],
  },
  tuwaiq: {
    logo: { src: '/images/logos/tuwaiq.webp', width: 245, height: 45 },
    logoStatus: 'In repository as a 245 x 45 raster; an official vector is needed for production.',
    sceneColors: ['#4728B5', '#724FD1', '#DCD2FA', '#50DAD0'],
    colorStatus: 'Provisional approximations from the agency case study.',
    sources: ['https://www.genebranding.com/tuwaiq/'],
  },
  ammn: {
    logo: { src: '/images/logos/ammn.webp', width: 100, height: 100 },
    logoStatus: 'In repository as a 100 x 100 raster; request the approved mark from marketing.',
    sceneColors: ['#2453BE', '#20D83C', '#56B8AB', '#F6F7F8'],
    colorStatus: 'Provisional. Internal brand rules not yet seen.',
    sources: ['https://ammn.com.sa/'],
  },
};
