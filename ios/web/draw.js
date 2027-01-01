'use strict';
/* Short names for drawing. Everything is flat shapes on a stage 402 wide and 874 tall, in layers that only slide, turn or fade. */
const Ink = {
  r: (x, y, w, h, f, rx = 0, o = 1, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`,
  p: (d, f, o = 1, more = '') => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`,
  l: (d, s, w = 1.5, o = 1, more = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`,
  c: (x, y, q, f, o = 1, more = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`,
  e: (x, y, a, b, f, o = 1, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`,
  g: (at, inner, cls = '') => `<g${cls ? ` class="${cls}"` : ''} transform="${at}">${inner}</g>`,
  many: (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''),
  rnd: n => { const a = Math.sin(n * 127.1 + 11.7) * 43758.5453; return a - Math.floor(a); },
  n: 0, tag: 'ik',   // each picture numbers its own gradients, so two on one page don't borrow each other's
  grad(stops, more = 'x1="0" y1="0" x2="0" y2="1"') { const id = Ink.tag + (++Ink.n); return [`<linearGradient id="${id}" ${more}>${stops.map(([o, col, a = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${a}"/>`).join('')}</linearGradient>`, `url(#${id})`]; },
  rad(stops, more = '') { const id = Ink.tag + (++Ink.n); return [`<radialGradient id="${id}" ${more}>${stops.map(([o, col, a = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${a}"/>`).join('')}</radialGradient>`, `url(#${id})`]; },
  box(x, y, w, h, stops, rx = 0) { const [d, u] = Ink.grad(stops); return d + Ink.r(x, y, w, h, u, rx); },
  glow(x, y, q, col, a = 0.6) { const [d, u] = Ink.rad([[0, col, a], [0.4, col, a * 0.38], [1, col, 0]]); return d + Ink.c(x, y, q, u); },
  blur(inner, by, o = 1) { const id = Ink.tag + (++Ink.n); return `<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${by}"/></filter><g filter="url(#${id})"${o < 1 ? ` opacity="${o}"` : ''}>${inner}</g>`; },
  flat: false,   // true while drawing a still picture: one SVG, with groups where the screen has layers
  lay: (cls, inner, style = '', view = '', fit = 'xMidYMin slice') => Ink.flat ? view ? `<svg x="${view.split(' ')[0]}" y="${view.split(' ')[1]}" width="${view.split(' ')[2]}" height="${view.split(' ')[3]}" viewBox="${view}">${inner}</svg>` : `<g>${inner}</g>` : `<svg class="lk ${cls}" viewBox="${view || '0 0 402 874'}" preserveAspectRatio="${fit}" style="${style}">${inner}</svg>`,
  // A layer that turns or slides about a point: a box on the screen, a moved group in a picture
  put: (cls, style, at, inner) => Ink.flat ? `<g transform="${at}">${inner}</g>` : `<div class="${cls}" style="${style}">${inner}</div>`,
  flame: (x, y, s, k = 0) => `<g class="flame" transform="translate(${x} ${y}) scale(${s})">${Ink.p('M0 0C-16 -3 -21 -17 -13 -30C-11 -24 -8 -22 -6 -23C-10 -38 0 -47 4 -60C7 -48 19 -39 18 -21C18 -8 10 0 0 0z', k ? '#ff8a24' : '#f4571f')}${Ink.p('M1 -1C-9 -3 -12 -13 -7 -22C-5 -18 -3 -17 -1 -18C-3 -28 3 -33 5 -41C7 -33 13 -26 12 -14C12 -6 7 -1 1 -1z', '#ffb52e')}${Ink.p('M1 -2C-4 -4 -5 -10 -2 -15C0 -12 1 -12 2 -14C2 -19 4 -21 5 -25C7 -19 8 -14 7 -8C6 -4 4 -2 1 -2z', '#ffe9a0')}</g>`,
  stars: (n, h = 420, o = 1, seed = 0) => [0, 1, 2].map(k => Ink.lay(k ? 'stars s' + k : '', `<g fill="#fff">${Ink.many(n, i => i % 3 === k ? Ink.c((Ink.rnd(i + seed) * 402).toFixed(1), (Ink.rnd(i + seed + 500) ** 1.2 * h).toFixed(1), (0.5 + Ink.rnd(i + seed + 900) * 0.95).toFixed(2), '#fff', +(o * (0.35 + Ink.rnd(i + seed + 70) * 0.65)).toFixed(2)) : '')}</g>`)).join('')
};
