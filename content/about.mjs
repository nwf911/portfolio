// Text for the About page (/about), in the order the sections appear.
import { experience } from './experience.mjs';

export const introduction = {
  kicker: { en: 'About me', ar: 'عني' },
  headline: { en: 'I manage digital products and connect business with technology.', ar: 'أدير منتجات رقمية وأربط بين الأعمال والتقنية.' },
  summary: {
    en: 'I oversee the business and technical sides of AMN’s medical insurance product, from requirements to coordination with technical teams. I have a computer science background and an interest in AI and web development.',
    ar: 'أتولى مسؤولية منتج التأمين الطبي في «أمّن» من جانبَي الأعمال والتقنية، من تحديد المتطلبات إلى التنسيق مع الفرق التقنية. خلفيتي في علوم الحاسب، وأهتم بالذكاء الاصطناعي وتطوير المواقع.',
  },
};

// Small label + large heading above each section.
export const headings = {
  identity: { kicker: { en: 'My identity', ar: 'هويتي' }, title: { en: 'Different disciplines. One connected perspective.', ar: 'مجالات متعددة، برؤية مترابطة.' } },
  journey: { kicker: { en: 'My journey', ar: 'رحلتي' }, title: { en: 'From knowledge to real-world experience.', ar: 'رحلة من المعرفة إلى التطبيق.' } },
  capabilities: { kicker: { en: 'What I do', ar: 'ماذا أقدم؟' }, title: { en: 'Connecting ideas, technology, and execution.', ar: 'أربط بين الأفكار والتقنية والتنفيذ.' } },
  mindset: { kicker: { en: 'My mindset', ar: 'طريقة تفكيري' }, title: { en: 'Good solutions begin with understanding the problem.', ar: 'الحلول الجيدة تبدأ بفهم المشكلة.' } },
  interests: { kicker: { en: 'What I explore', ar: 'اهتماماتي التقنية' }, title: { en: 'How can technology be easier and more useful?', ar: 'كيف تصير التقنية أسهل وأكثر فائدة للناس؟' } },
  vision: { kicker: { en: 'My vision', ar: 'رؤيتي' }, title: { en: 'Start with the user’s needs.', ar: 'البداية من احتياج المستخدم.' } },
  connect: { kicker: { en: 'Get in touch', ar: 'لنتواصل' }, title: { en: 'Let’s talk about what’s next.', ar: 'خلّنا نتواصل.' } },
};

export const identity = [
  { title: { en: 'Computer Science', ar: 'علوم الحاسب' }, summary: { en: 'A foundation in systems, software, and computational thinking that shapes how I break down problems.', ar: 'أساس علمي في الأنظمة والبرمجيات والمنطق الحاسوبي يساعدني على تحليل المشكلات.' } },
  { title: { en: 'Information Technology', ar: 'تقنية المعلومات' }, summary: { en: 'I’m interested in infrastructure, systems, and integrations, and in how they support day-to-day business needs.', ar: 'أهتم بفهم الأنظمة والبنية التحتية والتكاملات الرقمية، وكيف تخدم التقنية احتياجات الأعمال.' } },
  { title: { en: 'Product & Project Management', ar: 'إدارة المنتجات والمشاريع' }, summary: { en: 'I connect business needs, users, and technical teams to make ideas and requirements actionable.', ar: 'أربط بين احتياجات الأعمال والمستخدمين والفرق التقنية لتحويل الأفكار والمتطلبات إلى عمل قابل للتنفيذ.' } },
  { title: { en: 'Artificial Intelligence', ar: 'الذكاء الاصطناعي' }, summary: { en: 'I explore intelligent models and their practical uses in products and operations.', ar: 'أستكشف النماذج الذكية وتطبيقاتها العملية في تطوير المنتجات وتحسين العمليات.' } },
];

// Timeline under "My journey". Roles, periods and details come from experience.mjs.
const [amn, sawtak, ministry] = experience;
export const journey = [
  {
    organization: amn.employer, logo: '/images/logos/ammn.webp', type: { en: 'Current role', ar: 'الدور الحالي' },
    title: { en: 'Medical Product Management', ar: 'إدارة منتج التأمين الطبي' },
    role: amn.role, period: amn.period, summary: amn.overview,
    details: [
      { en: 'Analyze business needs and translate them into product requirements.', ar: 'أحلّل احتياجات الأعمال وأحوّلها إلى متطلبات للمنتج.' },
      { en: 'Coordinate API integrations and user acceptance testing with insurers and technical teams.', ar: 'أنسّق تكامل واجهات API واختبارات قبول المستخدم مع شركات التأمين والفرق التقنية.' },
      { en: 'Follow up on delivery, stakeholders, and opportunities to improve how work is done.', ar: 'أتابع التنفيذ والتنسيق مع أصحاب المصلحة وفرص تحسين سير العمل.' },
    ],
  },
  {
    organization: { en: 'Tuwaiq Academy', ar: 'أكاديمية طويق' }, logo: '/images/logos/tuwaiq.webp', type: { en: 'Professional training', ar: 'تدريب مهني' },
    title: { en: 'Agile & Scrum', ar: 'أجايل وسكرم' }, period: { en: 'February 8–12, 2026', ar: '8–12 فبراير 2026' },
    summary: { en: 'The Agile Scrum Master program deepened my interest in managing products and projects and helped me understand how teams prioritize, collaborate, and adapt.', ar: 'عمّق برنامج Agile Scrum Master اهتمامي بإدارة المنتجات والمشاريع، وساعدني على فهم كيف ترتّب الفرق أولوياتها وتتعاون وتكيّف خططها.' },
    details: [
      { en: 'Learned how to organize work in short cycles, reviewing progress, and adapting plans as teams learn.', ar: 'تعلّمت تنظيم العمل في دورات قصيرة ومراجعة التقدّم وتكييف الخطة وفق ما يتعلّمه الفريق.' },
      { en: 'Certificate of attendance from Tuwaiq Academy.', ar: 'شهادة حضور من أكاديمية طويق.' },
    ],
  },
  {
    organization: { en: 'Sawtak Project · SDAIA', ar: 'مشروع «صوتك» التابع لسدايا' }, logo: '/images/logos/sdaia.webp',
    type: { en: 'Project experience', ar: 'تجربة ضمن مشروع' }, title: { en: 'Artificial Intelligence Experience', ar: 'تجربة في الذكاء الاصطناعي' },
    role: sawtak.role, period: sawtak.period, summary: sawtak.overview, details: sawtak.details,
  },
  {
    organization: ministry.employer, logo: '/images/logos/moe.svg', type: { en: 'Professional experience', ar: 'خبرة مهنية' },
    title: { en: 'Information Technology Experience', ar: 'تجربة في تقنية المعلومات' },
    role: ministry.role, period: ministry.period, summary: ministry.overview, details: ministry.details,
  },
];

export const capabilities = [
  { title: { en: 'Product Development', ar: 'تطوير المنتجات' }, summary: { en: 'Translate user and business needs into requirements and opportunities to improve the experience.', ar: 'أحلّل احتياجات المستخدم والأعمال وأحوّلها إلى متطلبات وفرص لتحسين التجربة.' } },
  { title: { en: 'Project Management', ar: 'إدارة المشاريع' }, summary: { en: 'Coordinate teams, track milestones and dependencies, and clarify next decisions.', ar: 'أنسّق بين الفرق وأتابع مراحل التنفيذ والاعتماديات وأوضّح القرارات المطلوبة.' } },
  { title: { en: 'Business & Technology', ar: 'الأعمال والتقنية' }, summary: { en: 'Connect business requirements with technical decisions and digital integrations.', ar: 'أربط متطلبات الأعمال بالقرارات التقنية والتكاملات الرقمية.' } },
  { title: { en: 'Process Improvement', ar: 'تحسين العمليات' }, summary: { en: 'Review workflows and identify changes that make everyday work more effective.', ar: 'أراجع سير العمل وأحدّد فرص التحسين لرفع كفاءته.' } },
  { title: { en: 'AI & Innovation', ar: 'الذكاء الاصطناعي والابتكار' }, summary: { en: 'Explore AI applications and test ideas through personal digital projects.', ar: 'أستكشف تطبيقات الذكاء الاصطناعي وأجرّب الأفكار عبر مشاريع رقمية شخصية.' } },
];

export const mindset = [
  { title: { en: 'Understand', ar: 'أفهم' }, summary: { en: 'Understand the problem, its context, and the intended outcome.', ar: 'أفهم المشكلة وسياقها والنتيجة المطلوبة.' } },
  { title: { en: 'Analyze', ar: 'أحلّل' }, summary: { en: 'Examine evidence, needs, constraints, and possible causes.', ar: 'أحلّل المعطيات والاحتياجات والقيود والأسباب المحتملة.' } },
  { title: { en: 'Design', ar: 'أصمّم' }, summary: { en: 'Consider alternatives and design a solution that fits the context.', ar: 'أقارن البدائل وأصمّم حلًا يناسب السياق.' } },
  { title: { en: 'Execute', ar: 'أنفّذ' }, summary: { en: 'Turn ideas into clear, actionable steps.', ar: 'أحوّل الأفكار إلى خطوات واضحة قابلة للتنفيذ.' } },
  { title: { en: 'Validate', ar: 'أتحقّق' }, summary: { en: 'Test the result against the original objective.', ar: 'أختبر النتيجة وأتحقّق من تحقيق الهدف.' } },
  { title: { en: 'Improve', ar: 'أحسّن' }, summary: { en: 'Learn from the outcome and refine the solution.', ar: 'أستفيد من النتائج وأحسّن الحل.' } },
];

export const interests = [
  {
    key: 'ai',
    title: { en: 'Artificial intelligence', ar: 'الذكاء الاصطناعي' },
    question: { en: 'When is AI actually useful to the user?', ar: 'متى يكون الذكاء الاصطناعي مفيدًا فعلًا للمستخدم؟' },
    summary: { en: 'I’m interested in how adding context to a request can turn a generic answer into something useful.', ar: 'أهتم بكيف يمكن لإضافة السياق إلى الطلب أن تحوّل إجابة عامة إلى إجابة مفيدة.' },
  },
  {
    key: 'web',
    title: { en: 'Web development', ar: 'تطوير المواقع' },
    question: { en: 'What makes a website easy to use?', ar: 'وش اللي يخلي الموقع أسهل في الاستخدام؟' },
    summary: { en: 'I pay attention to how layout, navigation, and transitions help users find their way on a phone or a laptop.', ar: 'أتابع كيف يساعد ترتيب العناصر والتنقّل والانتقالات الزائر على الوصول لما يحتاجه في الجوال واللابتوب.' },
  },
];

// The two example requests in the AI illustration.
export const aiExample = {
  caption: { en: 'Illustrative AI comparison', ar: 'مقارنة توضيحية بالذكاء الاصطناعي' },
  general: {
    label: { en: 'General request', ar: 'طلب عام' },
    request: { en: 'Help me prepare for a meeting.', ar: 'ساعدني أستعد لاجتماع.' },
    answer: { en: 'Set an agenda, review the materials, and note your questions.', ar: 'حدّد جدول الأعمال، وراجع المواد، وسجّل أسئلتك.' },
  },
  contextual: {
    label: { en: 'Request with context', ar: 'طلب مع سياق' },
    request: { en: 'Draft a 15-minute agenda to rank three feature requests.', ar: 'اقترح جدولًا من 15 دقيقة لترتيب ثلاثة طلبات تطوير.' },
    answer: { en: '3 min to state the goal, 7 to compare impact and effort, 5 to rank requests and record the decision.', ar: '3 دقائق لتحديد الهدف، و7 لمقارنة الأثر والجهد، و5 لترتيب الطلبات وتوثيق القرار.' },
  },
};

// Screenshots in the web-development illustration.
export const webExample = {
  wideAlt: { en: 'The portfolio About page on a laptop', ar: 'صفحة عني في البورتفوليو على اللابتوب' },
  phoneAlt: { en: 'The same page with a single-column phone layout', ar: 'الصفحة نفسها بتخطيط عمود واحد على الجوال' },
  caption: { en: 'From the portfolio · Laptop and phone', ar: 'من البورتفوليو · اللابتوب والجوال' },
};

export const vision = {
  en: 'I want to contribute to digital products shaped by users’ needs, business context, and technical execution. I’m interested in AI where it can solve a real problem or improve the user experience.',
  ar: 'أطمح إلى المساهمة في تطوير منتجات رقمية تبدأ من فهم احتياج المستخدم، وتجمع بين فهم الأعمال والتنفيذ التقني. وأهتم بتوظيف الذكاء الاصطناعي حيث يساعد في حل مشكلة فعلية أو تحسين تجربة المستخدم.',
};

export const connect = {
  en: 'Open to professional opportunities and collaboration in product and project management, web development, and exploring AI applications.',
  ar: 'منفتح على الفرص المهنية والتعاون في إدارة المنتجات والمشاريع الرقمية، وتطوير المواقع، واستكشاف تطبيقات الذكاء الاصطناعي.',
};
