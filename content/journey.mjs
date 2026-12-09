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
      picture: { en: 'Ministry of Education logo', ar: 'شعار وزارة التعليم' },
    },
    {
      key: 'sdaia', kind: 'project',
      name: { en: 'SDAIA', ar: 'سدايا' },
      short: { en: 'SDAIA', ar: 'سدايا' },
      theme: { en: 'Intelligence in Formation', ar: 'ذكاء في طور التشكّل' },
      picture: { en: 'SDAIA logo', ar: 'شعار سدايا' },
    },
    {
      key: 'tuwaiq', kind: 'training',
      name: { en: 'Tuwaiq Academy', ar: 'أكاديمية طويق' },
      short: { en: 'Tuwaiq', ar: 'طويق' },
      theme: { en: 'The Digital Mountain', ar: 'الجبل الرقمي' },
      picture: { en: 'Tuwaiq Academy symbol', ar: 'رمز أكاديمية طويق' },
    },
    {
      key: 'ammn', kind: 'employment',
      name: { en: 'AMMN', ar: 'أمّن' },
      short: { en: 'AMMN', ar: 'أمّن' },
      theme: { en: 'The Connected Ecosystem', ar: 'منظومة مترابطة' },
      picture: { en: 'AMMN logo', ar: 'شعار أمّن' },
    },
  ],
};

// Asset manifest: the mark each chapter resolves into, and how sure we are of it.
// Every file is the organization's own, saved byte for byte from the address in `source`
// and never redrawn, recoloured, cropped or mirrored. In `logo`:
//   emblem  the part of the file the scene's fragments line up on, as [left, top, right,
//           bottom] fractions of the image (the wordmark appears only with the file itself)
//   align   how the fragments find their places: 'blobs' takes each separate shape of the
//           emblem as one fragment; 'mosaic' lays a grid of fragments over its filled area
//   shape   the outline the fragments take as they line up
// `sha256` is the first 16 hex digits of the file's checksum. Permission to show each mark
// on a personal portfolio has not been confirmed by its owner; see `status`.
export const brandProfiles = {
  moe: {
    logo: { src: '/images/logos/moe.svg', width: 54, height: 42, emblem: [0, 0, 1, 0.47], align: 'blobs', shape: 'disc' },
    format: 'SVG', variant: 'White lockup (emblem, Arabic and English name), for dark backgrounds',
    source: 'https://www.moe.gov.sa/assets/logos/moe-logo-white.svg', retrieved: '2026-12-10', sha256: '8c7ee68b094d3b76',
    status: 'Official file from the ministry website. The identity guide (clear space, colour rules) could not be opened, so the dark teal behind it is a scene colour, not an official one.',
    references: ['https://www.moe.gov.sa/ar/mediacenter/PhotoLibrary/Documents/Visual-identity.pdf', 'https://www.moe.gov.sa/ar/updates-and-media/updates/hw-5478'],
  },
  sdaia: {
    logo: { src: '/images/logos/sdaia.svg', width: 173, height: 60, emblem: [0, 0, 0.34, 1], align: 'mosaic', shape: 'triangle' },
    format: 'SVG', variant: 'Corporate lockup with white wordmark, for dark backgrounds',
    source: 'https://sdaia.gov.sa/SDAIAAssets/assets/images/imgs/sdaia2.svg', retrieved: '2026-12-10', sha256: '6d1aaa90ebf7e5d0',
    status: 'Official file from the authority website (the corporate mark, not an event logo). No brand manual seen; the navy behind it is a scene colour.',
    references: ['https://sdaia.gov.sa/', 'https://upmgsa.com/work/sdaia-brand-identity'],
  },
  tuwaiq: {
    logo: { src: '/images/logos/tuwaiq-symbol.webp', width: 296, height: 207, emblem: [0, 0, 1, 1], align: 'mosaic', shape: 'block' },
    format: 'WebP raster, 296 x 207', variant: 'Purple symbol without wordmark, for light backgrounds',
    source: 'https://tuwaiq.edu.sa/img/logo-v2/logo.webp', retrieved: '2026-12-10', sha256: 'd59c3714341c2cbe',
    status: 'Official file from the academy website, but a raster: a vector master is still needed. No white variant was found, so this chapter sits on a pale background instead of purple.',
    references: ['https://www.genebranding.com/tuwaiq/'],
  },
  ammn: {
    logo: { src: '/images/logos/ammn-lockup.svg', width: 115, height: 48, emblem: [0.55, 0, 1, 1], align: 'mosaic', shape: 'block' },
    format: 'SVG', variant: 'Lockup: English and Arabic wordmarks with the blue and green emblem, for light backgrounds',
    source: 'https://ammn.com.sa/assets/home/nav-logo.svg', retrieved: '2026-12-10', sha256: 'f7649772438f2369',
    status: 'Official file from the AMMN website. Internal brand rules not seen; the pale mint behind it is a scene colour.',
    references: ['https://ammn.com.sa/'],
  },
};
