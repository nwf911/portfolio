// The home page's "Saudi Living Heritage" section (templates/heritage.mjs): a welcome and the
// selected projects, standing over a carved heritage wall. Only the words of the section live here;
// the projects themselves come from content/projects.
//
// The welcome tells the visitor what there is to discover, not the details themselves: those are
// on the pages its paths open.
export const heritage = {
  welcome: {
    title: { en: 'Welcome.', ar: 'أهلاً بك.' },
    body: {
      en: 'Here, stories unfold at their own pace. Keep going, and you’ll find where I’ve worked and what I’ve built, what I’ve learned and how I think, and the projects I’ve made. Choose where to begin.',
      ar: 'هنا قصص تُروى على مهل. تقدّم، وستعرف أين عملت وماذا بنيت، وما الذي تعلّمته وكيف أفكّر، والمشاريع التي صنعتها. اختر من أين تبدأ.',
    },
    label: { en: 'Choose your path', ar: 'اختر طريقك' },
    paths: [
      { label: { en: 'Professional experience', ar: 'الخبرة المهنية' }, path: '/experience' },
      { label: { en: 'Education & Credentials', ar: 'التعليم والمؤهلات' }, path: '/certificates' },
      { label: { en: 'Meet me', ar: 'تعرّف عليّ' }, path: '/about' },
    ],
  },
  projects: {
    title: { en: 'Selected projects', ar: 'مشاريع مختارة' },
    all: { en: 'View all projects', ar: 'عرض جميع المشاريع' },
    open: { en: 'View project', ar: 'عرض المشروع' },
    explore: { en: 'Explore', ar: 'استكشف' },
  },
};
