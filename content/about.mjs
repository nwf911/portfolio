// Text for the Meet Me page (/about), in the order the sections appear.
// Headings are lists of lines: each line slides in by itself.

// 01 — A little more
export const more = {
  label: { en: 'A little more', ar: 'نبذة أوسع' },
  heading: [
    { en: 'Different disciplines.', ar: 'تخصصات مختلفة.' },
    { en: 'One mindset.', ar: 'وعقلية واحدة.' },
  ],
  body: {
    en: 'My background in Computer Science gives me a technical perspective, while my experience in product ownership, project management, and Scrum shapes how I turn ideas into reality. I enjoy working at the intersection of business and technology, where understanding problems and building solutions come together.',
    ar: 'تمنحني خلفيتي في علوم الحاسب منظورًا تقنيًا، بينما تشكّل خبرتي في إدارة المنتجات والمشاريع ومنهجية Scrum طريقتي في تحويل الأفكار إلى واقع. أستمتع بالعمل في المساحة التي تجمع بين الأعمال والتقنية، حيث يلتقي فهم المشكلات ببناء الحلول.',
  },
  // Small notes beside the paragraph.
  notes: [
    { label: { en: 'Foundation', ar: 'الأساس' }, value: { en: 'Computer Science', ar: 'علوم الحاسب' } },
    { label: { en: 'Practice', ar: 'الممارسة' }, value: { en: 'Product ownership, project management, Scrum', ar: 'إدارة المنتجات والمشاريع ومنهجية Scrum' } },
    { label: { en: 'Where they meet', ar: 'نقطة الالتقاء' }, value: { en: 'Business × Technology', ar: 'الأعمال × التقنية' } },
  ],
};

// 02 — My disciplines (the rows that open and close)
export const disciplines = {
  label: { en: 'My disciplines', ar: 'مجالاتي' },
  heading: [{ en: 'What shapes my work.', ar: 'ما يشكّل طريقة عملي.' }],
  items: [
    {
      title: { en: 'Product Ownership', ar: 'إدارة المنتجات' },
      subtitle: { en: 'Connecting vision with execution.', ar: 'الربط بين الرؤية والتنفيذ.' },
      description: { en: 'Understanding needs, shaping priorities, and connecting business objectives with meaningful product decisions.', ar: 'فهم الاحتياجات، وتحديد الأولويات، وربط أهداف الأعمال بقرارات المنتج.' },
    },
    {
      title: { en: 'Project Management & Scrum', ar: 'إدارة المشاريع ومنهجية Scrum' },
      subtitle: { en: 'Bringing structure to ideas.', ar: 'تحويل الأفكار إلى عمل منظم.' },
      description: { en: 'Connecting planning, collaboration, execution, and continuous improvement through iterative ways of working.', ar: 'الربط بين التخطيط والتعاون والتنفيذ والتحسين المستمر من خلال العمل التكراري.' },
    },
    {
      title: { en: 'Computer Science & IT', ar: 'علوم الحاسب وتقنية المعلومات' },
      subtitle: { en: 'The technical foundation.', ar: 'الأساس التقني.' },
      description: { en: 'Understanding systems, integrations, and the technology behind digital products.', ar: 'فهم الأنظمة والتكاملات والتقنيات التي تقوم عليها المنتجات الرقمية.' },
    },
    {
      title: { en: 'Artificial Intelligence', ar: 'الذكاء الاصطناعي' },
      subtitle: { en: 'Exploring intelligent possibilities.', ar: 'استكشاف الإمكانات الذكية.' },
      description: { en: 'Exploring intelligent systems, emerging technologies, and practical applications of artificial intelligence.', ar: 'استكشاف الأنظمة الذكية والتقنيات الناشئة والتطبيقات العملية للذكاء الاصطناعي.' },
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
    ar: 'أستمتع بطرح الأسئلة، والربط بين وجهات النظر المختلفة، وفهم المشكلة قبل اتخاذ قرار حول ما يجب بناؤه. تظهر قيمة التقنية عندما تساهم في حل مشكلة حقيقية.',
  },
};

// 04 — Currently exploring. `art` names the drawing in templates/about-art.mjs.
export const exploring = {
  label: { en: 'Currently exploring', ar: 'أستكشف حاليًا' },
  heading: [{ en: 'Curiosity in motion.', ar: 'فضول مستمر.' }],
  hint: { en: 'Select an interest', ar: 'اختر اهتمامًا' },
  items: [
    {
      art: 'curves',
      title: { en: 'Artificial Intelligence', ar: 'الذكاء الاصطناعي' },
      status: { en: 'Exploring', ar: 'أستكشف' },
      description: { en: 'Exploring intelligent models, emerging capabilities, and their practical applications.', ar: 'استكشاف النماذج الذكية وقدراتها الناشئة وتطبيقاتها العملية.' },
    },
    {
      art: 'network',
      title: { en: 'AI Agents & Automation', ar: 'الوكلاء الأذكياء والأتمتة' },
      status: { en: 'Experimenting', ar: 'أجرّب' },
      description: { en: 'Discovering how intelligent agents and automation can improve workflows and execution.', ar: 'استكشاف كيفية توظيف الوكلاء الأذكياء والأتمتة لتحسين سير العمل والتنفيذ.' },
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
