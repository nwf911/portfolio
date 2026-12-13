// Text for the Meet Me page (/about), in the order the sections appear.
// Headings are lists of lines: each line slides in by itself.
// The Arabic is written for Arabic readers, not translated line by line, so the two
// languages can differ; a row with no Arabic subtitle shows its description alone.
// Latin words inside Arabic text are marked with en(), so they keep their own direction.
const en = word => `<span lang="en" dir="ltr">${word}</span>`;

// 01 — A little more
export const more = {
  label: { en: 'A little more', ar: 'نبذة أوسع' },
  heading: [
    { en: 'Different disciplines.', ar: 'تخصصات مختلفة.' },
    { en: 'One mindset.', ar: 'وعقلية واحدة.' },
  ],
  body: {
    en: 'My background in Computer Science gives me a technical perspective, while my experience in product ownership, project management, and Scrum shapes how I turn ideas into reality. I enjoy working at the intersection of business and technology, where understanding problems and building solutions come together.',
    ar: 'أجمع بين خلفيتي في علوم الحاسب وخبرتي في إدارة المنتجات والمشاريع. أعمل عند تقاطع الأعمال والتقنية، حيث تتحول الأفكار إلى حلول ومنتجات رقمية.',
  },
  // Small notes beside the paragraph.
  notes: [
    { label: { en: 'Foundation', ar: 'الأساس المعرفي' }, value: { en: 'Computer Science', ar: 'علوم الحاسب' } },
    { label: { en: 'Practice', ar: 'الممارسة المهنية' }, value: { en: 'Product ownership, project management, Scrum', ar: 'إدارة المنتجات والمشاريع' } },
    { label: { en: 'Where they meet', ar: 'نقطة الالتقاء' }, value: { en: 'Business × Technology', ar: 'الأعمال والتقنية' } },
  ],
};

// 02 — My disciplines (the rows that open and close)
export const disciplines = {
  label: { en: 'My disciplines', ar: 'مجالاتي' },
  heading: [{ en: 'What shapes my work.', ar: 'ما يشكّل طريقة عملي.' }],
  items: [
    {
      title: { en: 'Product Ownership', ar: 'إدارة المنتجات' },
      subtitle: { en: 'Connecting vision with execution.', ar: null },
      description: { en: 'Understanding needs, shaping priorities, and connecting business objectives with meaningful product decisions.', ar: 'فهم احتياجات المستخدم، وتحديد الأولويات، وربط قرارات المنتج بأهداف الأعمال.' },
    },
    {
      title: { en: 'Project Management & Scrum', ar: 'إدارة المشاريع' },
      subtitle: { en: 'Bringing structure to ideas.', ar: null },
      description: { en: 'Connecting planning, collaboration, execution, and continuous improvement through iterative ways of working.', ar: `تنظيم التنفيذ، وتنسيق الفرق، والعمل وفق منهجيات ${en('Agile')} و${en('Scrum')}.` },
    },
    {
      title: { en: 'Computer Science & IT', ar: 'علوم الحاسب وتقنية المعلومات' },
      subtitle: { en: 'The technical foundation.', ar: null },
      description: { en: 'Understanding systems, integrations, and the technology behind digital products.', ar: 'فهم الأنظمة والتكاملات والبنية التقنية للمنتجات الرقمية.' },
    },
    {
      title: { en: 'Artificial Intelligence', ar: 'الذكاء الاصطناعي' },
      subtitle: { en: 'Exploring intelligent possibilities.', ar: null },
      description: { en: 'Exploring intelligent systems, emerging technologies, and practical applications of artificial intelligence.', ar: 'استكشاف النماذج الذكية وإمكاناتها وتطبيقاتها العملية.' },
    },
  ],
};

// 03 — My perspective (the statement that darkens with the scroll)
export const perspective = {
  label: { en: 'My perspective', ar: 'وجهة نظري' },
  statement: [
    { en: 'Understand', ar: 'الفهم' },
    { en: 'before', ar: 'قبل' },
    { en: 'building.', ar: 'البناء.' },
  ],
  body: {
    en: 'I enjoy asking better questions, connecting different perspectives, and understanding the problem before deciding what to build. Technology is most valuable when it helps solve a meaningful problem.',
    ar: 'أؤمن بأهمية فهم المشكلة، وطرح الأسئلة الصحيحة، والربط بين وجهات النظر المختلفة قبل اتخاذ القرار.',
  },
};

// 04 — Currently exploring. `art` names the drawing in templates/about-art.mjs.
export const exploring = {
  label: { en: 'Currently exploring', ar: 'اهتماماتي الحالية' },
  heading: [{ en: 'Curiosity in motion.', ar: 'فضول مستمر.' }],
  hint: { en: 'Select an interest', ar: 'اختر اهتمامًا' },
  items: [
    {
      art: 'curves',
      title: { en: 'Artificial Intelligence', ar: 'الذكاء الاصطناعي' },
      status: { en: 'Exploring', ar: 'أستكشف' },
      description: { en: 'Exploring intelligent models, emerging capabilities, and their practical applications.', ar: 'استكشاف النماذج الذكية وقدراتها وتطبيقاتها العملية.' },
    },
    {
      art: 'network',
      title: { en: 'AI Agents & Automation', ar: 'الوكلاء الأذكياء والأتمتة' },
      status: { en: 'Experimenting', ar: 'أجرّب' },
      description: { en: 'Discovering how intelligent agents and automation can improve workflows and execution.', ar: 'استكشاف توظيف الوكلاء والأتمتة لتحسين سير العمل.' },
    },
    {
      art: 'layers',
      title: { en: 'Building Digital Products', ar: 'بناء المنتجات الرقمية' },
      status: { en: 'Building', ar: 'أبني' },
      description: { en: 'Experimenting with technology and turning ideas into tangible digital experiences.', ar: 'تجربة التقنيات وتحويل الأفكار إلى تجارب رقمية ملموسة.' },
    },
  ],
};

// 05 — Closing. The links come from contactLinks in site.mjs.
export const closing = {
  label: { en: 'Get in touch', ar: 'للتواصل' },
  statement: [
    { en: 'Still learning.', ar: 'ما زلت أتعلم.' },
    { en: 'Still building.', ar: 'وما زلت أبني.' },
  ],
  top: { en: 'Back to top', ar: 'العودة للأعلى' },
  home: { en: 'Back to home', ar: 'العودة إلى الرئيسية' },
};
