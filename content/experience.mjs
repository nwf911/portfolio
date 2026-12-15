// Work history, newest first. Shown on /experience; the About page timeline reuses it.
// `highlight` on the current role is the one-line summary on the home page.
// `key` ties a role to its chapter of the journey on /experience (content/journey.mjs).

export const experience = [
  {
    key: 'ammn',
    role: { en: 'Health Insurance Product Owner', ar: 'مالك منتج التأمين الطبي' },
    employer: { en: 'National Insurance Brokers (AMMN)', ar: 'الشركة الوطنية لوساطة التأمين (أمّن)' },
    period: { en: 'July 2026 – Present', ar: 'يوليو 2026 – الآن' },
    current: true,
    highlight: {
      en: 'Since July 2026 · Product requirements, insurer integrations and launch preparation.',
      ar: 'منذ يوليو 2026 · متطلبات المنتجات، والربط مع شركات التأمين، والتحضير للإطلاق.',
    },
    overview: {
      en: 'I own the business and technical sides of the product. I define requirements, coordinate integrations and testing with technical teams and insurers, and manage related projects through launch preparation.',
      ar: 'أتولى مسؤولية المنتج من جانبَي الأعمال والتقنية. أحدّد متطلباته، وأنسّق الربط والاختبارات مع الفرق التقنية وشركات التأمين، وأتابع تنفيذ المشاريع المرتبطة به حتى الجاهزية للإطلاق.',
    },
    details: [
      { en: 'Translate business needs into product requirements, customer journeys and implementation plans for digital insurance.', ar: 'أحوّل احتياجات الأعمال إلى متطلبات للمنتج، ورحلات للعميل، وخطط تنفيذ لمبادرات التأمين الرقمي.' },
      { en: 'Coordinate insurer integrations with business and technical teams through testing and launch preparation.', ar: 'أنسّق أعمال الربط مع شركات التأمين ومع فرق الأعمال والتقنية خلال الاختبار والتحضير للإطلاق.' },
      { en: 'Track milestones, dependencies and blockers and report progress and decisions needed to management.', ar: 'أتابع مراحل المشاريع والاعتماديات والعوائق، وأرفع للإدارة تقدم العمل والقرارات المطلوبة.' },
      { en: 'Develop business cases and evaluate partnership costs, commission margins and commercial viability.', ar: 'أعدّ دراسات الجدوى وأقيّم تكاليف الشراكات وهوامش العمولات وجدواها التجارية.' },
    ],
  },
  {
    key: 'sdaia',
    role: { en: 'AI Engineer', ar: 'مهندس ذكاء اصطناعي' },
    employer: { en: 'Sawtak project · SDAIA', ar: 'مشروع «صوتك» التابع لسدايا' },
    period: { en: 'September 2024 – January 2025', ar: 'سبتمبر 2024 – يناير 2025' },
    overview: {
      en: 'I analyzed data and explored speech AI applications. This work deepened my interest in applying AI to products and services.',
      ar: 'حلّلت البيانات واستكشفت تطبيقات تقنيات الكلام. ومن هذه التجربة تعمّق اهتمامي بتطبيق الذكاء الاصطناعي في المنتجات والخدمات.',
    },
    details: [
      { en: 'Explored speech AI technologies and their potential applications in services.', ar: 'استكشفت تقنيات الذكاء الاصطناعي المرتبطة بالكلام وتطبيقاتها المحتملة في الخدمات.' },
      { en: 'Analyzed data to identify improvements and worked with multidisciplinary teams to align technical work with user needs.', ar: 'حلّلت البيانات لتحديد فرص التحسين، وتعاونت مع فرق متعددة التخصصات لمواءمة العمل التقني مع احتياجات المستخدمين.' },
    ],
  },
  {
    key: 'moe',
    role: { en: 'IT Specialist', ar: 'أخصائي تقنية معلومات' },
    employer: { en: 'Ministry of Education', ar: 'وزارة التعليم' },
    period: { en: 'May 2023 – August 2023', ar: 'مايو 2023 – أغسطس 2023' },
    overview: {
      en: 'I upgraded computer hardware, improved reporting with Excel, and supported systems integration with the Maintenance Department.',
      ar: 'عملت على ترقية أجهزة الحاسب، وتحسين إعداد التقارير باستخدام Excel، ودعم ربط الأنظمة مع إدارة الصيانة.',
    },
    details: [
      { en: 'Upgraded computer hardware and streamlined departmental reporting using Microsoft Excel.', ar: 'طوّرت أجهزة الحاسب وحسّنت إعداد تقارير الإدارة باستخدام Microsoft Excel.' },
      { en: 'Supported technical system integration with the Maintenance Department.', ar: 'دعمت ربط الأنظمة التقنية مع إدارة الصيانة.' },
    ],
  },
];
