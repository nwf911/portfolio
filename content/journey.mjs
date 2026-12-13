// The journey on /experience: four organizations, oldest first, each with its own
// visual world. Roles, dates and duties come from experience.mjs and the Tuwaiq
// certificate from qualifications.mjs; nothing here adds a claim of its own.
// Shapes and scene colours are in public/js/journey/motifs.js.

export const journey = {
  lede: { en: 'Different environments. An evolving perspective.', ar: 'بيئات مختلفة، ومنظور يتطور باستمرار.' },
  label: { en: 'Experience journey', ar: 'رحلة الخبرات' },
  // the opening screen: the four organizations side by side, then the way into the first chapter
  coverLabel: { en: 'The four chapters', ar: 'الفصول الأربعة' },
  explore: { en: 'Explore the journey', ar: 'استكشف الرحلة' },
  skip: { en: 'Skip to projects', ar: 'انتقل إلى المشاريع' },
  skipShort: { en: 'Projects', ar: 'المشاريع' }, // the bar's label; the full one (skip) is its name for screen readers
  introLabel: { en: 'Back to the introduction', ar: 'العودة إلى المقدمة' }, // the bar's way back to the opening screen
  more: { en: 'More options', ar: 'خيارات أخرى' }, // the bar's small menu: the way back to the introduction and the other language
  backToJourney: { en: 'Back to the journey', ar: 'العودة إلى الرحلة' }, // from Projects to the last chapter
  still: { en: 'Still view', ar: 'عرض ثابت' },
  moving: { en: 'Moving view', ar: 'عرض متحرك' },
  // What each chapter is, so training and project work are never read as employment.
  kinds: {
    employment: { en: 'Employment', ar: 'خبرة عملية' },
    project: { en: 'Project experience', ar: 'خبرة في مشروع' },
    training: { en: 'Professional development', ar: 'تطوير مهني' },
  },
  // Each chapter's `artifacts` are evidence shown with it: `credential` is an `id` from
  // qualifications.mjs, so the image and title are not repeated here. Only items whose link
  // to the chapter is confirmed belong in a chapter; the Jira, IBM and Cisco credentials are
  // not tied to any of these organizations and stay on /certificates until the owner says so.
  artifactsLabel: { en: 'Supporting evidence', ar: 'ما يثبت ذلك' },
  artifactTypes: { certificate: { en: 'Certificate', ar: 'شهادة' } }, // the label above each item, by its `type`
  viewArtifact: { en: 'View certificate', ar: 'عرض الشهادة' },
  close: { en: 'Close', ar: 'إغلاق' },
  zoomIn: { en: 'Zoom in', ar: 'تكبير' },
  zoomOut: { en: 'Fit to screen', ar: 'ملاءمة الشاشة' },
  chapters: [
    {
      key: 'moe', kind: 'employment', artifacts: [],
      name: { en: 'Ministry of Education', ar: 'وزارة التعليم' },
      short: { en: 'MOE', ar: 'التعليم' },
      theme: { en: 'The Foundation', ar: 'الأساس' },
      picture: { en: 'Ministry of Education logo', ar: 'شعار وزارة التعليم' },
    },
    {
      key: 'sdaia', kind: 'project', artifacts: [],
      name: { en: 'SDAIA', ar: 'سدايا' },
      short: { en: 'SDAIA', ar: 'سدايا' },
      theme: { en: 'Intelligence in Formation', ar: 'ذكاء في طور التشكّل' },
      picture: { en: 'SDAIA logo', ar: 'شعار سدايا' },
    },
    {
      // the chapter's facts are this credential's; its certificate is the proof shown with it
      key: 'tuwaiq', kind: 'training', credential: 'tuwaiq-agile-scrum-master',
      artifacts: [{ id: 'tuwaiq-scrum-certificate', type: 'certificate', credential: 'tuwaiq-agile-scrum-master', approvedForDisplay: true }],
      name: { en: 'Tuwaiq Academy', ar: 'أكاديمية طويق' },
      short: { en: 'Tuwaiq', ar: 'طويق' },
      theme: { en: 'The Digital Mountain', ar: 'الجبل الرقمي' },
      picture: { en: 'Tuwaiq Academy symbol', ar: 'رمز أكاديمية طويق' },
    },
    {
      key: 'ammn', kind: 'employment', artifacts: [],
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
//   cells   how many fragments land on the emblem (the rest of the picture fades where it is):
//           every piece for an emblem made of pieces (blobs), else a mosaic about as coarse as
//           the emblem's own building blocks, so they land as pieces the eye can read
//   fit     limits on how large the mark is drawn. The size itself is not set by hand: the
//           four differ in shape and in how much of their box they ink (MOE about 14%, SDAIA 29%,
//           Tuwaiq 33%, AMMN 27%), so journey.js reads the ink of each file and draws all four
//           with the same area of ink, and centres each on its ink, not its box (measureMarks and
//           placeOf). `tall` is the most of the screen's height a mark may take on wide screens,
//           `most` an optional cap in CSS pixels for a raster that must not be blown up
// `sha256` is the first 16 hex digits of the file's checksum. Permission to show each mark
// on a personal portfolio has not been confirmed by its owner; see `status`.
export const brandProfiles = {
  moe: {
    logo: { src: '/images/logos/moe.svg', width: 54, height: 42, emblem: [0, 0, 1, 0.47], align: 'blobs', shape: 'disc', cells: 34, fit: { tall: 0.46 } },
    format: 'SVG', variant: 'White lockup (emblem, Arabic and English name), for dark backgrounds',
    source: 'https://www.moe.gov.sa/assets/logos/moe-logo-white.svg', retrieved: '2026-12-10', sha256: '8c7ee68b094d3b76',
    status: 'Official file from the ministry website. The identity guide (clear space, colour rules) could not be opened, so the dark teal behind it is a scene colour, not an official one.',
    references: ['https://www.moe.gov.sa/ar/mediacenter/PhotoLibrary/Documents/Visual-identity.pdf', 'https://www.moe.gov.sa/ar/updates-and-media/updates/hw-5478'],
  },
  sdaia: {
    logo: { src: '/images/logos/sdaia.svg', width: 173, height: 60, emblem: [0, 0, 0.34, 1], align: 'blobs', shape: 'triangle', cells: 64, fit: { tall: 0.26 } },
    format: 'SVG', variant: 'Corporate lockup with white wordmark, for dark backgrounds',
    source: 'https://sdaia.gov.sa/SDAIAAssets/assets/images/imgs/sdaia2.svg', retrieved: '2026-12-10', sha256: '6d1aaa90ebf7e5d0',
    status: 'Official file from the authority website (the corporate mark, not an event logo). No brand manual seen; the navy behind it is a scene colour.',
    references: ['https://sdaia.gov.sa/', 'https://upmgsa.com/work/sdaia-brand-identity'],
  },
  tuwaiq: {
    // the full lockup: Arabic and English wordmarks with the purple symbol; the fragments line up
    // on the symbol only (its right 28%)
    logo: { src: '/images/logos/tuwaiq-lockup.webp', width: 1400, height: 281, emblem: [0.723, 0.011, 0.998, 0.989], align: 'mosaic', shape: 'block', cells: 22, fit: { tall: 0.2 } },
    format: 'WebP raster with transparency, 1400 x 281', variant: 'Lockup: Arabic and English wordmarks in near-black with the purple symbol, for light backgrounds',
    source: 'Supplied by the site owner on 2026-12-12 (a 3038 x 1311 transparent PNG, sha256 0472c4b4e6619f55): only cropped to its ink and scaled down, colours untouched', retrieved: '2026-12-12', sha256: '1f138eb963435d06',
    status: 'The owner chose this lockup for every place the Tuwaiq mark appears (2026-12-12). It replaces the symbol-only file from the academy website (/images/logos/tuwaiq-symbol.webp, kept in the repository). A vector master is still preferable.',
    references: ['https://tuwaiq.edu.sa/', 'https://www.genebranding.com/tuwaiq/'],
  },
  ammn: {
    logo: { src: '/images/logos/ammn-lockup.svg', width: 115, height: 48, emblem: [0.55, 0, 1, 1], align: 'mosaic', shape: 'disc', cells: 46, fit: { tall: 0.27 } },
    format: 'SVG', variant: 'Lockup: English and Arabic wordmarks with the blue and green emblem, for light backgrounds',
    source: 'https://ammn.com.sa/assets/home/nav-logo.svg', retrieved: '2026-12-10', sha256: 'f7649772438f2369',
    status: 'Official file from the AMMN website. Internal brand rules not seen; the pale mint behind it is a scene colour.',
    references: ['https://ammn.com.sa/'],
  },
};
