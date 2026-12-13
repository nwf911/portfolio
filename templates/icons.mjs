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
};

export function icon(name, className = '') {
  return `<svg class="icon icon-${name}${className ? ' ' + className : ''}" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
}
