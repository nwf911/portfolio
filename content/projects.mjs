// Projects, in the order they appear on the Work page.
// Each project gets a page at /work/<slug>. Use `role` for concepts you specified,
// or `problem` for built products. `link` and `technologies` are optional.
// The preview artwork for WordLoop and Atlas is in src/pages.mjs (projectVisuals).

export const projects = [
  {
    slug: 'khatwa',
    name: { en: 'Khatwa', ar: 'خطوة' },
    category: { en: 'Product concept · Guided learning', ar: 'تصوّر منتج · منصة تعلّم موجّه' },
    summary: {
      en: 'A bilingual platform concept for applying project management and business analysis through guided tasks.',
      ar: 'تصوّر لمنصة ثنائية اللغة تساعد المتعلّمين على تطبيق مهام إدارة المشاريع وتحليل الأعمال.',
    },
    role: {
      en: 'Defined the product requirements and documented user journeys and progress-tracking features.',
      ar: 'حدّدت متطلبات المنتج، ووثّقت رحلات المستخدم وخصائص متابعة التقدّم.',
    },
    approach: {
      en: 'Structured tasks around actionable checklists, examples and clear completion criteria.',
      ar: 'قسّمت المهام إلى خطوات قابلة للتنفيذ مع قوائم تحقق وأمثلة ومعايير واضحة للإتمام.',
    },
  },
  {
    slug: 'waf',
    name: 'WAF',
    category: { en: 'Product concept · Personal productivity', ar: 'تصوّر منتج · تطبيق إنتاجية شخصية' },
    summary: {
      en: 'A productivity app concept combining task prioritization, time blocking, focus sessions and meeting organization.',
      ar: 'تصوّر لتطبيق يجمع ترتيب الأولويات وتخصيص الوقت وجلسات التركيز وتنظيم الاجتماعات.',
    },
    role: {
      en: 'Defined the application features and documented task-management requirements and workflows.',
      ar: 'حدّدت وظائف المنتج، ووثّقت تدفقات الاستخدام ومتطلبات إدارة المهام.',
    },
    approach: {
      en: 'Specified priority-based scheduling, focus sessions, data backup and synchronization.',
      ar: 'شملت المتطلبات جدولة المهام وفق الأولوية، وتنظيم جلسات التركيز، والنسخ الاحتياطي ومزامنة البيانات.',
    },
  },
  {
    slug: 'wordloop',
    name: 'WordLoop',
    category: { en: 'Digital product · Language learning', ar: 'منتج رقمي · تعلّم اللغات' },
    summary: {
      en: 'A vocabulary practice app for learning and revisiting words over time.',
      ar: 'تطبيق لممارسة المفردات ومراجعتها بمرور الوقت.',
    },
    problem: {
      en: 'Keeping track of new vocabulary is easier than deciding when to review it.',
      ar: 'تسجيل مفردات جديدة أسهل من معرفة الوقت الأنسب لمراجعتها.',
    },
    approach: {
      en: 'WordLoop organizes vocabulary into decks and uses spaced repetition to schedule reviews. Reading and listening practice give learners another way to meet the words they study.',
      ar: 'ينظّم WordLoop المفردات في مجموعات ويجدول مراجعتها بالتكرار المتباعد. تساعد تمارين القراءة والاستماع على مراجعة المفردات في سياقها.',
    },
    technologies: 'Next.js, Supabase, FSRS',
    link: 'https://github.com/Nf24-AI/wordloop',
  },
  {
    slug: 'atlas',
    name: { en: 'Atlas Virtual Company', ar: 'أطلس للشركات الافتراضية' },
    category: { en: 'Prototype · Spatial collaboration', ar: 'نموذج أولي · تعاون في بيئة افتراضية' },
    summary: {
      en: 'An interactive prototype of a virtual office you can explore in a browser.',
      ar: 'نموذج تفاعلي لمكتب افتراضي يمكن استكشافه في المتصفح.',
    },
    problem: {
      en: 'A conversation list alone gives collaborators little sense of a shared workplace.',
      ar: 'قائمة المحادثات وحدها تعطي الفريق إحساسًا محدودًا بمكان عمل مشترك.',
    },
    approach: {
      en: 'Atlas explores an office map with rooms, movement, and a sense of place. The prototype uses collision boundaries and touch zoom to make the space navigable.',
      ar: 'يستكشف أطلس فكرة مكتب افتراضي بخريطة وغرف يمكن التنقل بينها. يتضمن النموذج حدودًا للحركة وتكبيرًا باللمس.',
    },
    technologies: { en: 'Browser-based 2D interface', ar: 'واجهة ثنائية الأبعاد تعمل في المتصفح' },
    link: 'https://github.com/Nf24-AI/Atlas-company-',
  },
];
