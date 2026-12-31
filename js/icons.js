const icons = {
  home: '<path d="m3 10 8-7a1.5 1.5 0 0 1 2 0l8 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z"/>',
  heart: '<path d="M12 21C9 18.5 2 14 2 8.4 2 2.9 8 1.1 12 6c4-4.9 10-3.1 10 2.4C22 14 15 18.5 12 21Z"/>',
  trophy: '<path d="M7 4h10v4.5c0 4-2.2 6.5-5 6.5s-5-2.5-5-6.5V4Zm0 2H3v1.5c0 3 2.2 4.5 5.2 4.5M17 6h4v1.5c0 3-2.2 4.5-5.2 4.5M12 15v4m-4 1h8"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16 4a4 4 0 0 1 0 8m2 2a5 5 0 0 1 4 5v1"/>',
  gear: '<path d="M10 2h4l.8 2.5 2 .9L19 4.2l2.6 3.6-1.9 2v3.7l1.9 2-2.6 3.7-2.3-1-2 .9L14 22h-4l-.8-2.9-2-.9-2.3 1-2.6-3.7 1.9-2V9.8l-1.9-2L5 4.2l2.3 1.2 2-.9Z"/><circle cx="12" cy="12" r="3.4"/>',
  star: '<path fill="#ffcf28" stroke="#ffa913" stroke-width="1.7" d="M10.5 3c.8-1.6 2.2-1.6 3 0l2.2 4.4 5 .8c1.8.3 2.1 1.7.8 3l-3.6 3.5.8 5c.3 1.6-.8 2.4-2.3 1.6L12 19l-4.5 2.3C6 22 5 21.3 5.3 19.7l.8-5-3.6-3.5c-1.3-1.3-.9-2.7.8-3l5-.8Z"/><path d="m6 11 3-.5" stroke="#fff5b9" stroke-width="1.5"/>',
  play: '<path d="M5 4.9C5 2.7 6.9 2 8.6 3l11.1 7c1.8 1.1 1.8 2.9 0 4L8.6 21C6.9 22 5 21.3 5 19.1Z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="5"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.9 2.9 0 0 1 5.7.4c0 2.4-3 2.1-3 4.2M12 17h.01"/>',
  music:'<path d="M7.5 4.5 21 2a1.6 1.6 0 0 1 2 1.5v12c0 4.7-8.5 5.6-8.5.8 0-2.5 2.9-4.2 5.5-3.8V7L9 9.1V18c0 5.2-9 6.2-9 1.1 0-2.7 3.1-4.5 6-4.1V6.5q0-1.7 1.5-2Z" stroke="none" fill="currentColor"/>',
  search:'<circle cx="10" cy="10" r="7.4"/><path d="m16 16 5 5"/>',
  plus:'<path d="M4 12h16M12 4v16" stroke-width="3"/>',
  youtube:'<rect x="1" y="4" width="22" height="16" rx="5" stroke="none" fill="#f03649"/><path fill="white" stroke="none" d="M10 8.5v7l6-3.5Z"/>',
  level:'<path d="M5 19v-4m7 4V10m7 9V5" stroke-width="4.5"/>',
  trash:'<path d="M3 6h18m-12 0V3h6v3M5 6l1 15h12l1-15m-9 5v5m4 0v-5"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  folder:'<path d="M2 7V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v11H2Z"/>',
  copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H3V3h12v2"/>',
  back:'<path d="m11 5-7 7 7 7M4 12h16"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  camera:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4Z"/>',
  voice:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0q3 3 0 6m3-10q6 7 0 14"/>',
  person:'<circle cx="12" cy="7.5" r="4.5"/><path d="M4 21v-1c0-8 16-8 16 0v1"/>',
  photo:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>'
};

export function icon(key) {
  return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">' + icons[key] + '</svg>';
}

export function decorate(root) {
  root.querySelectorAll('[data-icon]').forEach(node => node.outerHTML = icon(node.dataset.icon));
}

export const robot = `<svg class="coach" viewBox="0 0 160 140" aria-hidden="true">
  <defs>
    <linearGradient id="cyan" x2="0" y2="1"><stop stop-color="#69f5ff"/><stop offset=".6" stop-color="#0aa6d7"/><stop offset="1" stop-color="#0064a0"/></linearGradient>
    <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#96aed8"/></linearGradient>
    <linearGradient id="jet" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#27deff" stop-opacity="0"/></linearGradient>
  </defs>
  <ellipse fill="#321366" opacity=".23" cx="80" cy="134" rx="34" ry="4"/>
  <g class="body" fill="url(#cyan)" stroke="#124584" stroke-width="2.5" stroke-linecap="round">
    <g class="arm left"><path d="M60 85H30" stroke-width="13"/><path d="M60 85H30" stroke="#b5d0e0" stroke-width="9"/><rect x="33" y="77" width="13" height="16" rx="4"/>
      <path d="M21 76a10 10 0 1 1 0 18" stroke="#e1eef6" stroke-width="6" fill="none"/></g>
    <g class="arm right"><path d="M100 85h30" stroke-width="13"/><path d="M100 85h30" stroke="#bfd8ef" stroke-width="9"/><rect x="114" y="77" width="13" height="16" rx="4"/>
      <path d="M139 76a10 10 0 1 0 0 18" stroke="#e1eef6" stroke-width="6" fill="none"/></g>
    <path d="M70 112h20l-10 25Z" fill="url(#jet)" stroke="none"/>
    <rect x="70" y="103" width="20" height="11" rx="4" fill="#174b9e"/>
    <rect x="51" y="69" width="58" height="39" rx="20"/>
    <rect x="51" y="74" width="58" height="23" rx="8" fill="url(#steel)"/>
    <rect x="60" y="76" width="40" height="19" rx="6"/><circle cx="70" cy="85" r="5" fill="#9dffff" stroke="white"/>
    <path d="M81 83h12m-12 5h9"/>
    <path d="M80 25V10" stroke="#57e5fa" stroke-width="4"/><circle cx="80" cy="9" r="6"/>
    <rect x="35" y="33" width="90" height="29" rx="11"/>
    <rect x="42" y="16" width="76" height="61" rx="30"/>
    <rect x="49" y="24" width="62" height="47" rx="23" fill="#101d42"/>
    <path d="M65 43v6m30-6v6" stroke="#70ffff" stroke-width="7"/>
    <path d="M58 54h3m38 0h3" stroke="#ff86b7" stroke-width="4"/>
    <path class="smile" d="M73 55q7 13 14 0Z" stroke="#73fef6" fill="#73fef6"/>
    <path d="M50 33Q47 15 80 16t30 17Q80 23 50 33Z" fill="#43c6dd" stroke="#ffc429" stroke-width="5" stroke-linejoin="round"/>
  </g></svg>`;
