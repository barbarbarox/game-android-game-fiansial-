/**
 * icons.js — Clean inline SVG icon factory (Life Journey v7.7).
 * Replaces pure Unicode emojis across HUD, Smartphone OS, and modals
 * with crisp vector icons. 100% XSS-safe (createElementNS, no innerHTML).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  smartphone: [
    { tag: 'rect', attrs: { x: '6', y: '2', width: '12', height: '20', rx: '3' } },
    { tag: 'line', attrs: { x1: '10', y1: '18', x2: '14', y2: '18' } },
    { tag: 'circle', attrs: { cx: '12', cy: '5.5', r: '0.8', fill: 'currentColor', stroke: 'none' } }
  ],
  profile: [
    { tag: 'circle', attrs: { cx: '12', cy: '8', r: '4' } },
    { tag: 'path', attrs: { d: 'M4.5 20c1.4-3.8 4.4-5.5 7.5-5.5s6.1 1.7 7.5 5.5' } }
  ],
  contacts: [
    { tag: 'path', attrs: { d: 'M12 20.5s-7-4.4-7-9.6A4.3 4.3 0 0 1 9.3 6.5c1.2 0 2.2.6 2.7 1.5.5-.9 1.5-1.5 2.7-1.5A4.3 4.3 0 0 1 19 10.9c0 5.2-7 9.6-7 9.6z' } }
  ],
  wallet: [
    { tag: 'rect', attrs: { x: '3', y: '6', width: '18', height: '13', rx: '2.5' } },
    { tag: 'path', attrs: { d: 'M3 10h18' } },
    { tag: 'circle', attrs: { cx: '16.5', cy: '14.5', r: '1.2', fill: 'currentColor', stroke: 'none' } }
  ],
  budget: [
    { tag: 'path', attrs: { d: 'M4 19V5' } },
    { tag: 'path', attrs: { d: 'M4 19h16' } },
    { tag: 'rect', attrs: { x: '7', y: '12', width: '3', height: '7', rx: '0.8' } },
    { tag: 'rect', attrs: { x: '12', y: '8', width: '3', height: '11', rx: '0.8' } },
    { tag: 'rect', attrs: { x: '17', y: '5', width: '3', height: '14', rx: '0.8' } }
  ],
  career: [
    { tag: 'path', attrs: { d: 'M3 9l9-4 9 4-9 4-9-4z' } },
    { tag: 'path', attrs: { d: 'M6 11v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5' } },
    { tag: 'line', attrs: { x1: '21', y1: '9', x2: '21', y2: '15' } }
  ],
  settings: [
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '3' } },
    { tag: 'path', attrs: { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z' } }
  ],
  scooter: [
    { tag: 'circle', attrs: { cx: '6.5', cy: '17', r: '2.5' } },
    { tag: 'circle', attrs: { cx: '17.5', cy: '17', r: '2.5' } },
    { tag: 'path', attrs: { d: 'M9 17h6l2-7h-3' } },
    { tag: 'path', attrs: { d: 'M14 7h3l1.5 3' } },
    { tag: 'path', attrs: { d: 'M6.5 14.5L9 11h3.5' } }
  ],
  ojek: [
    { tag: 'circle', attrs: { cx: '6.5', cy: '17.5', r: '2.3' } },
    { tag: 'circle', attrs: { cx: '17.5', cy: '17.5', r: '2.3' } },
    { tag: 'path', attrs: { d: 'M8.8 17.5h6.4l1.8-6.5h-2.8' } },
    { tag: 'path', attrs: { d: 'M14.2 8h2.6l1.4 3' } },
    { tag: 'path', attrs: { d: 'M7 15l2.5-3.5h3.5' } },
    { tag: 'line', attrs: { x1: '2.5', y1: '8.5', x2: '7.5', y2: '8.5' } },
    { tag: 'line', attrs: { x1: '3.5', y1: '11.5', x2: '6.5', y2: '11.5' } }
  ],
  sun: [
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '4' } },
    { tag: 'path', attrs: { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' } }
  ],
  sunrise: [
    { tag: 'path', attrs: { d: 'M12 4v3M4.9 10.9l1.4 1.4M19.1 10.9l-1.4 1.4' } },
    { tag: 'path', attrs: { d: 'M7 17a5 5 0 0 1 10 0' } },
    { tag: 'line', attrs: { x1: '3', y1: '17', x2: '21', y2: '17' } }
  ],
  sunset: [
    { tag: 'path', attrs: { d: 'M7 15a5 5 0 0 1 10 0' } },
    { tag: 'line', attrs: { x1: '3', y1: '15', x2: '21', y2: '15' } },
    { tag: 'line', attrs: { x1: '6', y1: '19', x2: '18', y2: '19' } }
  ],
  moon: [
    { tag: 'path', attrs: { d: 'M20 14.5A8 8 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z' } }
  ],
  sparkle: [
    { tag: 'path', attrs: { d: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z' } }
  ],
  chat: [
    { tag: 'path', attrs: { d: 'M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.6 8.6 0 0 1-3.8-.9L3 20l1.2-4.4A8.3 8.3 0 0 1 3.5 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z' } }
  ],
  gift: [
    { tag: 'rect', attrs: { x: '3', y: '8', width: '18', height: '4', rx: '1' } },
    { tag: 'path', attrs: { d: 'M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8' } },
    { tag: 'line', attrs: { x1: '12', y1: '8', x2: '12', y2: '21' } },
    { tag: 'path', attrs: { d: 'M12 8H8.5a2 2 0 1 1 0-4C11 4 12 8 12 8zM12 8h3.5a2 2 0 1 0 0-4C13 4 12 8 12 8z' } }
  ],
  play: [
    { tag: 'polygon', attrs: { points: '6,4 20,12 6,20', fill: 'currentColor', stroke: 'none' } }
  ],
  skip: [
    { tag: 'polygon', attrs: { points: '5,5 14,12 5,19', fill: 'currentColor', stroke: 'none' } },
    { tag: 'line', attrs: { x1: '18', y1: '5', x2: '18', y2: '19' } }
  ],
  close: [
    { tag: 'line', attrs: { x1: '6', y1: '6', x2: '18', y2: '18' } },
    { tag: 'line', attrs: { x1: '18', y1: '6', x2: '6', y2: '18' } }
  ],
  film: [
    { tag: 'rect', attrs: { x: '3', y: '5', width: '18', height: '14', rx: '2' } },
    { tag: 'line', attrs: { x1: '7', y1: '5', x2: '7', y2: '19' } },
    { tag: 'line', attrs: { x1: '17', y1: '5', x2: '17', y2: '19' } },
    { tag: 'polygon', attrs: { points: '10.5,9.5 14.8,12 10.5,14.5', fill: 'currentColor', stroke: 'none' } }
  ],
  lock: [
    { tag: 'rect', attrs: { x: '5', y: '11', width: '14', height: '9', rx: '2' } },
    { tag: 'path', attrs: { d: 'M8 11V7a4 4 0 0 1 8 0v4' } }
  ],
  map: [
    { tag: 'polygon', attrs: { points: '3,6 9,3 15,6 21,3 21,18 15,21 9,18 3,21' } },
    { tag: 'line', attrs: { x1: '9', y1: '3', x2: '9', y2: '18' } },
    { tag: 'line', attrs: { x1: '15', y1: '6', x2: '15', y2: '21' } }
  ],
  mapPin: [
    { tag: 'path', attrs: { d: 'M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z' } },
    { tag: 'circle', attrs: { cx: '12', cy: '11', r: '2.2' } }
  ],
  bus: [
    { tag: 'rect', attrs: { x: '4', y: '4', width: '16', height: '14', rx: '3' } },
    { tag: 'line', attrs: { x1: '4', y1: '11', x2: '20', y2: '11' } },
    { tag: 'circle', attrs: { cx: '8', cy: '15', r: '1', fill: 'currentColor', stroke: 'none' } },
    { tag: 'circle', attrs: { cx: '16', cy: '15', r: '1', fill: 'currentColor', stroke: 'none' } },
    { tag: 'line', attrs: { x1: '7', y1: '18', x2: '7', y2: '21' } },
    { tag: 'line', attrs: { x1: '17', y1: '18', x2: '17', y2: '21' } }
  ],
  back: [
    { tag: 'polyline', attrs: { points: '15,18 9,12 15,6' } }
  ],
  fastForward: [
    { tag: 'polygon', attrs: { points: '4,6 12,12 4,18', fill: 'currentColor', stroke: 'none' } },
    { tag: 'polygon', attrs: { points: '12,6 20,12 12,18', fill: 'currentColor', stroke: 'none' } }
  ],
  mission: [
    { tag: 'path', attrs: { d: 'M5 3v18' } },
    { tag: 'path', attrs: { d: 'M5 4h11l-2.5 4.5L16 13H5' } }
  ],
  guide: [
    { tag: 'path', attrs: { d: 'M3 5.5A2.5 2.5 0 0 1 5.5 3H12v17H5.5A2.5 2.5 0 0 0 3 22V5.5z' } },
    { tag: 'path', attrs: { d: 'M21 5.5A2.5 2.5 0 0 0 18.5 3H12v17h6.5a2.5 2.5 0 0 1 2.5 2V5.5z' } }
  ],
  check: [
    { tag: 'polyline', attrs: { points: '5,12.5 9.8,17.2 19,7.5' } }
  ],
  warning: [
    { tag: 'path', attrs: { d: 'M12 3L2.5 20h19L12 3z' } },
    { tag: 'line', attrs: { x1: '12', y1: '9.5', x2: '12', y2: '14' } },
    { tag: 'circle', attrs: { cx: '12', cy: '17', r: '0.8', fill: 'currentColor', stroke: 'none' } }
  ],
  cloud: [
    { tag: 'path', attrs: { d: 'M18 18H7a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18.2 10.5 3.75 3.75 0 0 1 18 18z' } }
  ],
  rain: [
    { tag: 'path', attrs: { d: 'M18 14H7a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 17.5 7.5 3.5 3.5 0 0 1 18 14z' } },
    { tag: 'line', attrs: { x1: '8', y1: '17', x2: '7', y2: '20' } },
    { tag: 'line', attrs: { x1: '12', y1: '17', x2: '11', y2: '20' } },
    { tag: 'line', attrs: { x1: '16', y1: '17', x2: '15', y2: '20' } }
  ],
  trending: [
    { tag: 'polyline', attrs: { points: '3,17 9,11 13,15 21,7' } },
    { tag: 'polyline', attrs: { points: '15,7 21,7 21,13' } }
  ],
  phoneCall: [
    { tag: 'path', attrs: { d: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z' } }
  ],
  zoomIn: [
    { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
    { tag: 'line', attrs: { x1: '21', y1: '21', x2: '16.65', y2: '16.65' } },
    { tag: 'line', attrs: { x1: '11', y1: '8', x2: '11', y2: '14' } },
    { tag: 'line', attrs: { x1: '8', y1: '11', x2: '14', y2: '11' } }
  ],
  zoomOut: [
    { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } },
    { tag: 'line', attrs: { x1: '21', y1: '21', x2: '16.65', y2: '16.65' } },
    { tag: 'line', attrs: { x1: '8', y1: '11', x2: '14', y2: '11' } }
  ],
  resetView: [
    { tag: 'path', attrs: { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' } },
    { tag: 'polyline', attrs: { points: '3,3 3,8 8,8' } }
  ]
};

export function createSvgIcon(name, size = 16, extraClass = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `ui-svg-icon ${extraClass}`.trim());

  const shapes = ICON_PATHS[name] || ICON_PATHS.sparkle;
  for (const s of shapes) {
    const el = document.createElementNS(SVG_NS, s.tag);
    for (const [k, v] of Object.entries(s.attrs)) {
      el.setAttribute(k, v);
    }
    svg.appendChild(el);
  }
  return svg;
}
