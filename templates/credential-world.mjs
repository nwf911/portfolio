// Credential World on /certificates: six issuer tiles that open in place into one detail stage
// (styles/credential-world.css, public/js/credential-world.js). Every fact comes from
// content/qualifications.mjs; this file only chooses the six featured records, their order and
// the issuer marks. Without JavaScript each tile is a link to its detail (shown with :target).
import { credentials, courses, jiraCourses } from '../content/qualifications.mjs';

// Row-major order of the tiles. `brand` picks the stage colours and the decorative motif in the
// stylesheet; `logo` is the issuer's own file in public/images/logos, used as it is. IBM
// SkillsBuild has no official mark in the repository, so its tile shows the name as text.
const featured = [
  { id: 'jira-learning-path', brand: 'atlassian', logo: ['/images/logos/atlassian.svg', 48, 48], courses: jiraCourses },
  { id: 'tuwaiq-agile-scrum-master', brand: 'tuwaiq', logo: ['/images/logos/tuwaiq-lockup.webp', 1400, 281] },
  { id: 'professional-membership', brand: 'sce', logo: ['/images/logos/sce.svg', 110, 46] },
  { id: 'ibm-technical-support', brand: 'ibm', logo: ['/images/logos/ibm.svg', 50, 21] },
  { id: 'cisco-cybersecurity', brand: 'cisco', logo: ['/images/logos/cisco.svg', 40, 40] },
  { id: 'ibm-data-fundamentals', brand: 'skillsbuild', wordmark: 'IBM SkillsBuild' },
];

// Courses not represented by a tile (each tile's record is matched by its title).
const featuredCourses = ['Agile Scrum Master', 'Data Fundamentals', 'Cybersecurity', 'Technical Support', 'Get the most out of Jira'];
const additional = courses.filter(course => !featuredCourses.includes(course.title.en ?? course.title));

// The decorative motif drawn behind a detail: abstract shapes, never the issuer's mark.
const motifParts = { atlassian: 2, tuwaiq: 4, sce: 1, ibm: 4, cisco: 4, skillsbuild: 5 };
const motif = brand => motifParts[brand]
  ? `<span class="cw-motif" data-motif="${brand}" aria-hidden="true">${'<i></i>'.repeat(motifParts[brand])}</span>` : '';

const pad = n => String(n).padStart(2, '0');

export function credentialWorld({ t, l }) {
  const records = featured.map(item => ({ ...credentials.find(record => record.id === item.id), ...item }));
  if (records.some(record => !record.name)) throw new Error('credential-world: a featured record is missing from content/qualifications.mjs');
  const count = pad(records.length);
  const mark = (record, className) => record.logo
    ? `<img class="${className}" src="${record.logo[0]}" width="${record.logo[1]}" height="${record.logo[2]}" alt="" decoding="async">`
    : `<span class="${className} cw-wordmark">${record.wordmark}</span>`;

  const tile = (record, index) => `
        <li><a class="cw-tile" href="#cw-${record.id}" data-brand="${record.brand}" data-cw-open="${record.id}" tabindex="0">
          <span class="cw-tile-index"><bdi dir="ltr">${pad(index + 1)}</bdi><span class="cw-tile-arrow" aria-hidden="true"></span></span>
          <span class="cw-tile-mark">${mark(record, 'cw-tile-logo')}</span>
          <span class="cw-tile-text"><span class="cw-tile-issuer">${l(record.issuer)}</span><span class="cw-tile-title">${l(record.name)}</span></span>
        </a></li>`;

  const documentPane = record => record.image ? `
              <figure class="cw-doc">
                <img class="cw-doc-image" src="${record.image}" width="${record.size[0]}" height="${record.size[1]}" alt="${t('Document: ', 'الوثيقة: ')}${l(record.name)} · ${l(record.issuer)}" loading="lazy" decoding="async">
                <figcaption><a class="cw-doc-open" href="${record.image}">${t('Open full document', 'عرض الوثيقة كاملة')}<span class="cw-sr"> · ${l(record.name)}</span></a></figcaption>
              </figure>` : `
              <div class="cw-doc cw-doc-missing"><p>${t('No document preview is available for this record.', 'لا تتوفر معاينة لوثيقة هذا السجل.')}</p></div>`;

  const detail = (record, { kind, title, lines, list, listLabel, verify, docPane }) => `
        <section class="cw-detail" id="cw-${record.id}" data-brand="${record.brand}" data-tab="details" aria-labelledby="cw-${record.id}-title">
          ${motif(record.brand)}
          <div class="cw-detail-head">
            <span class="cw-kind">${kind}</span>
            <a class="cw-close" href="#cw-title" data-cw-close tabindex="0"><span aria-hidden="true">×</span><span class="cw-sr">${t('Close', 'إغلاق')} · ${title}</span></a>
          </div>
          <div class="cw-tabs" role="group" aria-label="${t('View', 'العرض')}" hidden>
            <button type="button" data-cw-tab="details" aria-pressed="true">${t('Details', 'التفاصيل')}</button>
            <button type="button" data-cw-tab="document" aria-pressed="false">${t('Document', 'الوثيقة')}</button>
          </div>
          <div class="cw-detail-body">
            <div class="cw-meta">
              ${record.logo || record.wordmark ? `<span class="cw-meta-mark">${mark(record, 'cw-meta-logo')}</span>` : ''}
              ${record.issuer ? `<p class="cw-issuer">${l(record.issuer)}</p>` : ''}
              <h3 class="cw-name" id="cw-${record.id}-title" tabindex="-1">${title}</h3>
              ${lines.map(line => `<p class="cw-line">${line}</p>`).join('')}
              ${list?.length ? `<h4 class="cw-list-label">${listLabel}</h4><ul class="cw-list" role="list">${list.map(item => `<li><span>${l(item.title)}</span><small>${l(item.detail)}</small></li>`).join('')}</ul>` : ''}
              ${verify ? `<a class="cw-verify" href="${verify}" target="_blank" rel="noopener">${t('View credential', 'عرض الاعتماد')}<span class="cw-sr"> · ${title} (${t('opens in a new tab', 'يفتح في علامة تبويب جديدة')})</span></a>` : ''}
            </div>
            ${docPane}
          </div>
        </section>`;

  const details = records.map(record => detail(record, {
    kind: l(record.category),
    title: l(record.name),
    lines: [l(record.detail)].filter(line => line !== l(record.category)),
    list: record.courses,
    listLabel: t('Courses in this path', 'دورات المسار'),
    verify: record.verify,
    docPane: documentPane(record),
  })).join('') + detail({ id: 'additional', brand: 'additional' }, {
    kind: t('Training', 'تدريب'),
    title: t('Additional training', 'دورات إضافية'),
    lines: [],
    list: additional,
    listLabel: t('Courses', 'الدورات'),
    docPane: `
              <div class="cw-doc cw-doc-missing"><p>${t('No document preview is available for these courses.', 'لا تتوفر معاينة لوثائق هذه الدورات.')}</p></div>`,
  });

  return `
<section class="cw-scene" id="credentials" aria-labelledby="cw-title">
  <div class="cw-aurora" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="cw-inner">
    <p class="cw-bar"><span>NA. / ${t('Credential world', 'عالم الاعتمادات')}</span><bdi dir="ltr" class="cw-count">${count}</bdi></p>
    <p class="cw-label">${t('02 / Continuous development', '02 / التطور المستمر')}</p>
    <h2 class="cw-title" id="cw-title" tabindex="-1">${t('Beyond the degree', 'ما بعد المؤهل')}<span aria-hidden="true">.</span></h2>
    <div class="cw-stage">
      <ol class="cw-grid" role="list" aria-label="${t('Featured credentials', 'الاعتمادات المختارة')}">${records.map(tile).join('')}
      </ol>${details}
    </div>
    <div class="cw-foot">
      <p class="cw-hint">${t('Select to explore', 'اختر للاستكشاف')} / <bdi dir="ltr">${count}</bdi></p>
      ${additional.length ? `<a class="cw-extra" href="#cw-additional" data-cw-open="additional" tabindex="0">${t('Additional training', 'دورات إضافية')}</a>` : ''}
    </div>
    <p class="cw-sr" aria-live="polite" data-cw-status></p>
  </div>
</section>`;
}
