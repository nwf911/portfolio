// "Page not found" pages. The Worker serves the Arabic one for unknown /ar/... addresses.
import { primaryLink } from './parts.mjs';

export const missing = {
  notFound: true,
  title: 'Page not found',
  description: 'The page you requested could not be found.',
  body: `<section class="wrap inside contact"><p class="kicker">404 / Page not found</p><h1>Page not found<span class="period">.</span></h1>${primaryLink('/', 'Back to home')}</section>`,
};

export const missingArabic = {
  notFound: true,
  title: 'الصفحة غير موجودة',
  description: 'لم نتمكن من العثور على الصفحة المطلوبة.',
  body: `<section class="wrap inside contact"><p class="kicker">404</p><h1>الصفحة غير موجودة</h1>${primaryLink('/ar', 'العودة إلى الرئيسية')}</section>`,
};
