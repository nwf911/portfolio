// Small monochrome line icons for the Experience page (the journey and Project Track), drawn in
// the text colour (currentColor) on a 20-unit grid with one stroke weight, so they read as one
// set beside the type. They replace arrow characters, which some systems draw as colour emoji.
// Each is decorative (aria-hidden): the control it sits in carries the words.
const paths = {
  'arrow-up-right': '<path d="M6 14 14 6M7.5 6H14v6.5"/>',
  'arrow-up': '<path d="M10 16V4M5 9l5-5 5 5"/>',
  'arrow-down': '<path d="M10 4v12M5 11l5 5 5-5"/>',
  'arrow-forward': '<path d="M4 10h12M11 5l5 5-5 5"/>', // mirrored in right-to-left text (journey.css)
  'chevron-back': '<path d="M12.5 4.5 7 10l5.5 5.5"/>',
  'chevron-forward': '<path d="M7.5 4.5 13 10l-5.5 5.5"/>',
  pause: '<path d="M7.5 5v10M12.5 5v10"/>',
  play: '<path d="M7 4.8v10.4L15.2 10z"/>',
  more: '<path d="M4.5 10h.01M10 10h.01M15.5 10h.01" stroke-width="2.6"/>',
  zoom: '<circle cx="8.8" cy="8.8" r="5"/><path d="m12.6 12.6 3.9 3.9M8.8 6.6v4.4M6.6 8.8H11"/>',
  fit: '<path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4"/>',
  close: '<path d="m5 5 10 10M15 5 5 15"/>',
  // the site's navigation (the floating island in templates/layout.mjs), one per destination
  home: '<path d="M3.8 9.2 10 4l6.2 5.2v6.3a1.5 1.5 0 0 1-1.5 1.5H5.3a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8 17v-4.2h4V17"/>',
  person: '<circle cx="10" cy="7" r="3.1"/><path d="M4.2 16.6c.7-3 3-4.6 5.8-4.6s5.1 1.6 5.8 4.6"/>',
  journey: '<rect x="3.2" y="6.4" width="13.6" height="10" rx="1.8"/><path d="M7.4 6.4V5a1.4 1.4 0 0 1 1.4-1.4h2.4A1.4 1.4 0 0 1 12.6 5v1.4M3.2 10.6h13.6"/>',
  credential: '<path d="M10 4.2 2.8 7.6 10 11l7.2-3.4z"/><path d="M5.6 9v3.6c1.1 1.3 2.6 2 4.4 2s3.3-.7 4.4-2V9M17.2 7.6v4.6"/>',
  mail: '<rect x="3" y="4.8" width="14" height="10.4" rx="1.8"/><path d="m3.6 6 6.4 5 6.4-5"/>',
  menu: '<path d="M4 7.2h12M6.5 12.8H16"/>',
};

export function icon(name, className = '') {
  return `<svg class="icon icon-${name}${className ? ' ' + className : ''}" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
}
