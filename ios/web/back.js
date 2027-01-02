'use strict';
/* What's behind everything: a sky or a mountain scene that fills the screen, or a colour or photo of your own, with a pattern and weather on top.
   Every part that moves is a small layer that only slides, turns or fades, so the phone's graphics chip does the work. */
const PACES = [['off', 'Off'], ['calm', 'Calm'], ['lively', 'Lively']];
const WEATHER = [['none', 'None'], ['rain', 'Rain'], ['snow', 'Snow'], ['stars', 'Shooting stars'], ['flies', 'Fireflies']];
const PATTERNS = [['none', 'None'], ['stars', 'Constellations'], ['contours', 'Contours'], ['shapes', 'Geometric'], ['waves', 'Waves'], ['mandala', 'Mandalas'], ['flower', 'Flower of Life'], ['moons', 'Moon phases'], ['lotus', 'Lotus'], ['soul', 'Soul']];
const STRENGTHS = [[0.6, 'Faint'], [1, 'Medium'], [1.8, 'Strong']];
const GROUNDS = ['#1d3557', '#0f5257', '#2f5d3a', '#7a2e4d', '#4b3a7a', '#8a4b2a', '#2b2f38', '#c9d8e8', '#d9e6d5', '#f1dcc9', '#ead4e2', '#f4efe3'];

const shownPace = () => ui.pace === 'lively' && !Native.plus && currentView() !== 'look' ? 'calm' : ui.pace;
const stillness = () => Native.still || reduceMotion() || shownPace() === 'off';
// What the screen's background is made of
function backKind(l = shownLook()) {
  if (l.photo && Native.plus && Native.photo > 0) return 'photo';
  if (ui.bg.mode !== 'look') return ui.bg.mode;
  return { first: 'sky', philosophical: 'scene', duty: 'duty', simple: 'plain' }[shownHome()] || 'drawn';
}
const uri = svg => `data:image/svg+xml,${encodeURIComponent(svg.replace(/\s*\n\s*/g, ''))}`;
// A picture's short address. Written out in full, the pictures on the Customise screen came to half a million letters, thrown away and built again on every tap
const shortly = new Map();
function short(data) {
  if (!data.startsWith('data:')) return data;
  let u = shortly.get(data); if (u) return u;
  const cut = data.indexOf(','), head = data.slice(5, cut), body = data.slice(cut + 1);
  u = URL.createObjectURL(new Blob([head.endsWith(';base64') ? Uint8Array.from(atob(body), c => c.charCodeAt(0)) : decodeURIComponent(body)], { type: head.split(';')[0] }));
  if (shortly.size > 90) { const [k, old] = shortly.entries().next().value; shortly.delete(k); URL.revokeObjectURL(old); }
  shortly.set(data, u); return u;
}
const fakeRandom = n => { const a = Math.sin(n * 127.1 + 11.7) * 43758.5453; return a - Math.floor(a); };

/* ---------- First light, across the whole screen ---------- */
const CLOUDS = [[7, 1.15, 74, 0.08, 0.9], [19, 0.7, 104, 0.62, 0.6], [33, 1.5, 88, 0.36, 0.75], [47, 0.9, 66, 0.8, 0.7], [60, 1.3, 96, 0.14, 0.8], [73, 0.8, 80, 0.52, 0.65], [84, 1.6, 112, 0.7, 0.7]];   // how far down, size, seconds to cross, where it starts, how solid
const cloudSVG = (top, foot) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 90"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${foot}" stop-opacity="0.12"/></linearGradient></defs><path fill="url(#g)" d="M30 78C12 78 4 68 8 57C11 48 22 44 32 47C33 31 48 21 64 25C72 9 94 3 111 13C124 5 143 9 150 23C165 17 182 25 185 41C201 37 219 44 222 58C224 70 214 78 200 78z"/></svg>`);
function starField(n, count, tall) {   // a third of the stars each, so they twinkle out of step
  return `<svg class="stars s${n}" viewBox="0 0 402 ${tall}" preserveAspectRatio="xMidYMin slice"><g fill="#fff">${Array.from({ length: count }, (_, i) => i).filter(i => i % 3 === n).map(i => `<circle cx="${(fakeRandom(i) * 402).toFixed(1)}" cy="${(fakeRandom(i + 500) ** 1.3 * tall).toFixed(1)}" r="${(0.55 + fakeRandom(i + 900) * 0.95).toFixed(2)}" opacity="${(0.4 + fakeRandom(i + 70) * 0.6).toFixed(2)}"/>`).join('')}</g></svg>`;
}
const SHOOTERS = n => Array.from({ length: n }, (_, i) => `<i class="shoot h${i}"></i>`).join('');
// A line of hills or mountains across the width, always the same for the same number
function ridge(y, rough, seed, foot, points = 22, sharp = false) {
  const p = Array.from({ length: points + 1 }, (_, i) => [402 * i / points, y - (Math.sin(i * 0.9 + seed) * 0.5 + Math.sin(i * 0.37 + seed * 2.3) + (fakeRandom(seed * 31 + i) - 0.5) * (sharp ? 1.5 : 0.25)) * rough]);
  if (sharp) return `M${p.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}V${foot}H0z`;
  let d = `M${p[0][0]} ${p[0][1].toFixed(1)}`;
  for (let i = 1; i < p.length; i++) { const m = (p[i - 1][0] + p[i][0]) / 2; d += `C${m.toFixed(1)} ${p[i - 1][1].toFixed(1)} ${m.toFixed(1)} ${p[i][1].toFixed(1)} ${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)}`; }
  return d + `V${foot}H0z`;
}
function skyFull(phase, c, h = Math.round(hourNow() * 2) / 2) {   // to the half hour, so the sky isn't started afresh every minute
  const night = phase === 'night', low = phase === 'dawn' || phase === 'dusk', from = night ? 19.5 : 5, span = night ? 9.5 : 14.5;
  const k = Math.min(1, Math.max(0, ((h - from + 24) % 24) / span)), x = Math.round(298 + k * 44) / 402 * 100, y = Math.round(70 - Math.sin(k * Math.PI) * 24 + (low ? 14 : 0));
  const light = night ? '#f6e6c0' : phase === 'day' ? '#fff2d6' : '#ffd9a6', cloud = night ? [mix(c[1], '#ffffff', 0.2), c[1]] : low ? [mix(c[2], '#ffffff', 0.45), c[2]] : ['#ffffff', '#ffffff'];
  const rays = night ? '' : `<svg class="rays" viewBox="-150 -150 300 300"><defs><radialGradient id="ry" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="138"><stop offset="0.2" stop-color="${light}" stop-opacity="0.42"/><stop offset="0.55" stop-color="${light}" stop-opacity="0.13"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient><radialGradient id="rz" href="#ry" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="96"/></defs><g>${Array.from({ length: 18 }, (_, i) => { const r = i % 3 === 0 ? 138 : i % 3 === 1 ? 92 : 96, w = r * (i % 3 === 0 ? 0.085 : 0.06); return `<path fill="url(#${i % 3 ? 'rz' : 'ry'})" transform="rotate(${i * 20})" d="M-1.5 -36L${-w} -${r}Q0 -${r + 8} ${w} -${r}L1.5 -36z"/>`; }).join('')}</g></svg>`;
  const disc = night ? `<path fill="${light}" transform="rotate(-35)" d="M13.6 -22.2A26 26 0 1 0 13.6 22.2A22.2 22.2 0 0 1 13.6 -22.2z"/>` : `<circle r="27" fill="${phase === 'day' ? '#fff2d6' : '#ffe2b8'}"/>`;
  const birds = night ? '' : `<div class="flock"><svg viewBox="0 0 90 46">${[[10, 24], [26, 14], [40, 22], [54, 8], [70, 18]].map(([a, b], i) => `<g transform="translate(${a} ${b})"><path class="wing w${i % 3}" fill="none" stroke="${mix(c[0], '#0a1230', 0.3)}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M-7 -3Q-3.500 -5.5 0 0Q3.500 -5.5 7 -3"/></g>`).join('')}</svg></div>`;
  return `${night ? starField(0, 150, 700) + starField(1, 150, 700) + starField(2, 150, 700) + SHOOTERS(2) : ''}
    <div class="lamp" style="left:${x.toFixed(1)}%;top:calc(var(--top) + ${y}px)"><i class="aura" style="background:radial-gradient(circle, ${light}${night ? '55' : '88'} 0%, ${light}22 42%, transparent 70%)"></i>${rays}<svg class="body" viewBox="-32 -32 64 64">${disc}</svg></div>
    ${CLOUDS.map(([top, size, secs, at, solid], i) => `<i class="cloud" style="top:${top}%;width:${Math.round(200 * size)}px;height:${Math.round(75 * size)}px;opacity:${(solid * (night ? 0.5 : phase === 'day' ? 0.62 : 0.55)).toFixed(2)};--secs:${secs}s;--at:${-at};background-image:url(&quot;${cloudSVG(...cloud)}&quot;)"></i>`).join('')}
    ${birds}
    <svg class="land" viewBox="0 0 402 300" preserveAspectRatio="xMidYMax slice"><path fill="${mix(c[3], c[2], 0.42)}" d="${ridge(96, 16, 2, 300)}"/><path fill="${c[3]}" d="${ridge(152, 20, 5, 300)}"/><path fill="${mix(c[3], c[4], 0.6)}" d="${ridge(206, 17, 9, 300)}"/><path fill="${c[4]}" d="${ridge(256, 13, 14, 300)}"/></svg>`;
}

/* ---------- Philosophical: a figure on a summit above rolling fog, across the whole screen ---------- */
const FOG_W = 640;
const fogSVG = (col, seed) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FOG_W} 170" preserveAspectRatio="none"><defs><radialGradient id="f"><stop offset="0" stop-color="${col}" stop-opacity="0.8"/><stop offset="0.55" stop-color="${col}" stop-opacity="0.36"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><g fill="url(#f)">${Array.from({ length: 7 }, (_, i) => { const x = i * FOG_W / 7 + fakeRandom(seed + i) * 60, y = 74 + fakeRandom(seed + i + 20) * 44, rx = 95 + fakeRandom(seed + i + 40) * 95, ry = 24 + fakeRandom(seed + i + 60) * 30; return [-FOG_W, 0, FOG_W].map(d => `<ellipse cx="${(x + d).toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}"/>`).join(''); }).join('')}</g></svg>`);
const bank = (c, seed, where, tall, secs, solid, back) => `<div class="bank${back ? ' back' : ''}" style="${where};height:${tall}px;opacity:${solid};--secs:${secs}s;--bob:${11 + seed % 7}s"><i style="background-image:url(&quot;${fogSVG(c[3], seed)}&quot;)"></i></div>`;
function sceneFull(phase, c, who, sex) {
  const night = phase === 'night', T = 900;
  const lay = (cls, inner) => `<svg class="frame ${cls}" viewBox="0 0 402 ${T}" preserveAspectRatio="xMidYMin slice">${inner}</svg>`;
  const fade = (id, col, y1, y2, a = 1) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="${mix(col, c[3], a)}"/></linearGradient>`;
  const RIDGES = SCENE_RIDGES.map(d => d.replace('V336H0z', `V${T}H0z`));
  const deep = [[352, 12, mix(c[5], c[6], 0.55), 0.7], [436, 15, c[6], 0.55], [532, 17, mix(c[6], c[7], 0.3), 0.42], [640, 18, mix(c[6], c[7], 0.55), 0.32], [752, 18, mix(c[6], c[7], 0.8), 0.24]];   // down into the valley, nearer and darker
  const rock = `<path fill="${c[7]}" d="M236 336L250 321L262 318L273 304L284 300L291 289L301 284L343 283L353 290L364 292L374 303L388 307L402 318V${T}H132L146 846L158 790L150 742L172 690L181 628L174 580L196 530L204 470L198 430L216 384z"/>`;
  return `${night ? starField(0, 90, 420) + starField(1, 90, 420) + starField(2, 90, 420) + SHOOTERS(1) : ''}
    ${lay('orb', `<defs><radialGradient id="sh"><stop offset=".3" stop-color="${c[9]}" stop-opacity=".5"/><stop offset="1" stop-color="${c[9]}" stop-opacity="0"/></radialGradient></defs><circle cx="330" cy="188" r="92" fill="url(#sh)"/><circle cx="330" cy="188" r="40" fill="${c[9]}" opacity=".93"/>`)}
    ${lay('', `<defs>${fade('fa', c[4], 226, 268)}${fade('fb', c[5], 242, 300)}</defs><path fill="url(#fa)" d="${RIDGES[0]}"/><path fill="url(#fb)" d="${RIDGES[1]}"/>`)}
    ${bank(c, 3, 'top:calc(var(--rim) - 118px)', 120, 74, 0.72)}
    ${lay('', `<defs>${fade('fc', c[6], 262, 344, 0.85)}${deep.map(([y, , col, a], i) => fade('d' + i, col, y - 20, y + 120, a)).join('')}</defs><path fill="url(#fc)" d="${RIDGES[2]}"/>${deep.map(([y, r], i) => `<path fill="url(#d${i})" d="${ridge(y, r, 3 + i * 4, T, 26, true)}"/>`).join('')}`)}
    ${bank(c, 9, 'top:calc(var(--rim) - 70px)', 150, 58, 0.6, true)}
    ${bank(c, 15, 'top:46%', 190, 92, 0.42)}
    ${lay('', `${rock}<path fill="${c[8]}" opacity=".55" d="M291 289L301 284L343 283L353 290L336 288L318 291L306 288zM273 304L284 300L291 303L280 309zM353 290L364 292L374 303L362 299zM216 384L236 336L246 341L230 392zM204 470L216 384L226 398L214 474zM174 580L196 530L208 540L190 588z"/>`)}
    ${lay('fig', `<g transform="translate(322 285.5) scale(1.1)">${Figures.draw(who, sex, c[10], c[11])}</g>`)}
    ${bank(c, 21, 'top:calc(var(--rim) - 74px)', 110, 46, 0.62)}
    ${bank(c, 27, 'top:62%', 210, 70, 0.4, true)}
    ${bank(c, 33, 'top:80%', 220, 54, 0.46)}`;
}

// Cuts each layer of the summit back to what's drawn in it. They all start as big as the screen, which takes a lot of memory
function trimScene() {
  for (const v of document.querySelectorAll('#sky .frame')) {
    v.classList.add('trimmed'); const b = v.getBBox(); if (!b.width) continue;
    const x = Math.max(-24, Math.floor(b.x) - 6), y = Math.floor(b.y) - 6, w = Math.min(426, Math.ceil(b.x + b.width) + 6) - x, h = Math.min(900, Math.ceil(b.y + b.height) + 6) - y, vw = n => `100vw * ${n} / 402`;
    v.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    v.style.cssText = `left:calc(${vw(x)});width:calc(${vw(w)});height:calc(${vw(h)});top:calc(var(--rim) + ${vw(y - 336)})`;
  }
}

/* ---------- Patterns: one tile each, in white or ink ---------- */
function contourLines(size, col) {   // a map's contour lines, joined up at the tile's edges
  const N = 40, s = size / N, w = 2 * Math.PI / size, f = (x, y) => Math.sin(x * w + 0.6) * Math.cos(y * w) + 0.62 * Math.sin(2 * x * w + 1.4 + Math.cos(y * w)) + 0.5 * Math.cos(2 * y * w + 0.8 + Math.sin(x * w)) + 0.24 * Math.sin(3 * (x + y) * w);
  let d = '';
  for (let l = -1.5; l <= 1.5; l += 0.3) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = i * s, y = j * s, v = [f(x, y), f(x + s, y), f(x + s, y + s), f(x, y + s)], P = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], cut = [];
    for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a > l) !== (b > l)) { const t = (l - a) / (b - a), p = P[e], q = P[(e + 1) % 4]; cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    for (let e = 0; e + 1 < cut.length; e += 2) d += `M${cut[e].map(n => n.toFixed(1)).join(' ')}L${cut[e + 1].map(n => n.toFixed(1)).join(' ')}`;
  }
  return `<path fill="none" stroke="${col}" stroke-width="1.2" stroke-linecap="round" d="${d}"/>`;
}
const turned = (n, inner) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 * i / n})">${inner}</g>`).join('');
const mandalaSVG = col => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400"><g fill="none" stroke="${col}" stroke-width="1.5">${[196, 158, 112, 66, 28].map(r => `<circle r="${r}"/>`).join('')}
  ${turned(24, '<path d="M0 -196C9 -184 9 -170 0 -158C-9 -170 -9 -184 0 -196z"/>')}${turned(16, '<path d="M0 -158C22 -144 20 -124 0 -112C-20 -124 -22 -144 0 -158z"/><circle cy="-134" r="3.500"/>')}
  ${turned(12, '<path d="M0 -112C20 -98 18 -78 0 -66C-18 -78 -20 -98 0 -112z"/><path d="M0 -100C9 -92 9 -82 0 -74C-9 -82 -9 -92 0 -100z"/>')}${turned(8, '<path d="M0 -66C17 -54 15 -38 0 -28C-15 -38 -17 -54 0 -66z"/>')}${turned(8, '<path d="M0 -28C9 -20 8 -8 0 0C-8 -8 -9 -20 0 -28z"/>')}</g></svg>`;
const tilesMade = {};
const patternTile = (id, col) => tilesMade[id + col] || (tilesMade[id + col] = makeTile(id, col));
function makeTile(id, col) {   // the tile's picture, its size, and which way it drifts
  const T = (w, h, inner, dx = 0, dy = 0, secs = 60) => ({ w, h, dx, dy, secs, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>` });
  const line = (d, w = 1.3, more = '') => `<path fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more} d="${d}"/>`;
  if (id === 'stars') {
    const S = [[38, 52], [86, 30], [128, 62], [176, 48], [214, 88], [70, 178], [112, 150], [150, 186], [132, 236], [78, 232], [252, 200], [292, 168], [330, 206], [306, 252], [258, 262], [286, 44], [334, 78], [40, 316], [92, 334], [148, 312], [212, 326], [338, 322]], sizes = [2.4, 1.7, 2, 1.6, 2.6];
    return T(360, 360, line('M38 52L86 30L128 62L176 48L214 88M70 178L112 150L150 186L132 236L78 232L70 178M252 200L292 168L330 206L306 252L258 262L252 200M286 44L334 78M40 316L92 334L148 312L212 326', 0.9, 'stroke-opacity="0.6"') + `<g fill="${col}">${S.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${sizes[i % 5]}"/>`).join('')}${Array.from({ length: 34 }, (_, i) => `<circle cx="${(fakeRandom(i + 200) * 360).toFixed(0)}" cy="${(fakeRandom(i + 300) * 360).toFixed(0)}" r="0.9" opacity="0.7"/>`).join('')}</g>`, -360, 0, 90);
  }
  if (id === 'contours') return T(380, 380, contourLines(380, col), 0, -380, 110);
  if (id === 'shapes') { const a = 34, h = a * Math.sqrt(3) / 2, W = 2 * h, H = 3 * a; const cube = (x, y) => `M${x} ${y}l${h} ${a / 2}v${a}l${-h} ${a / 2}l${-h} ${-a / 2}v${-a}zM${x - h} ${y + a / 2}l${h} ${a / 2}l${h} ${-a / 2}M${x} ${y + a}v${a}`; return T(+W.toFixed(3), H, line([[0, 0], [W, 0], [h, 1.5 * a], [h, -1.5 * a], [0, 3 * a], [W, 3 * a]].map(([x, y]) => cube(x, y)).join('')), 0, -H, 14); }
  if (id === 'waves') { const w = 200, rows = [14, 32, 50, 68]; return T(w, 72, rows.map((y, i) => line(`M-10 ${y}` + Array.from({ length: 23 }, (_, k) => { const x = (k + 1) * 10 - 10; return `L${x} ${(y + Math.sin(x / w * 2 * Math.PI + i * 0.8) * 7).toFixed(1)}`; }).join(''), 1.4, `stroke-opacity="${1 - i * 0.18}"`)).join(''), -w, 0, 18); }
  if (id === 'flower') { const r = 42, h = r * Math.sqrt(3); let s = ''; for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) s += `<circle cx="${i * r}" cy="${(j * h).toFixed(2)}" r="${r}"/><circle cx="${(i + 0.5) * r}" cy="${((j + 0.5) * h).toFixed(2)}" r="${r}"/>`; return T(r, +h.toFixed(3), `<g fill="none" stroke="${col}" stroke-width="1.1">${s}</g>`, 0, -h, 16); }
  if (id === 'moons') {
    const moon = (x, y, k) => { const r = 15, lit = [0, 0.3, 0.5, 0.8, 1, 0.8, 0.5, 0.3][k], left = k > 4, rx = Math.abs(1 - 2 * lit) * r; return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}" stroke-width="1.1" stroke-opacity="0.75"/>${lit === 0 ? '' : lit === 1 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` : `<path fill="${col}" d="M${x} ${y - r}A${r} ${r} 0 0 ${left ? 0 : 1} ${x} ${y + r}A${rx.toFixed(1)} ${r} 0 0 ${(lit > 0.5) !== left ? 1 : 0} ${x} ${y - r}z"/>`}`; };
    return T(400, 150, Array.from({ length: 8 }, (_, k) => moon(25 + k * 50, 38, k) + moon(25 + k * 50, 113, (k + 4) % 8)).join(''), -400, 0, 70);
  }
  if (id === 'lotus') {
    const lotus = (x, y) => `<g transform="translate(${x} ${y})">${line('M0 -34C13 -20 13 -2 0 10C-13 -2 -13 -20 0 -34zM-9 -20C-22 -22 -29 -16 -31 -11C-25 6 -13 11 0 10M9 -20C22 -22 29 -16 31 -11C25 6 13 11 0 10M-30 -7C-40 -6 -46 -1 -47 3C-37 14 -16 17 0 10M30 -7C40 -6 46 -1 47 3C37 14 16 17 0 10M-26 24C-14 28 14 28 26 24M-13 32C-6 34 6 34 13 32')}</g>`;
    return T(180, 190, lotus(45, 52) + lotus(135, 147), 0, -190, 50);
  }
  if (id === 'soul') {   // a flame at the centre, with rings of light round it
    const soul = (x, y, s, spin) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${col}" d="M0 -17C9 -7 11 0 9 6C7 12 3 14 0 14C-3 14 -7 12 -9 6C-11 0 -6 -5 0 -17z"/><path fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round" d="M0 -30C15 -13 19 -1 15 9C12 18 5 22 0 22C-5 22 -12 18 -15 9C-19 -1 -10 -10 0 -30z"/><g fill="none" stroke="${col}" stroke-linecap="round" transform="rotate(${spin})"><path stroke-width="2.6" stroke-opacity="0.8" d="M30.500 -28A41 41 0 1 1 9 -40"/><path stroke-width="1" stroke-opacity="0.6" d="M-52 4A52 52 0 0 1 36 -37.500M52 6A52 52 0 0 1 -30 42.500"/></g><g fill="${col}">${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, r = i % 2 ? 62 : 67; return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${i % 2 ? 1 : 1.8}" opacity="0.75"/>`; }).join('')}</g></g>`;
    const all = soul(78, 86, 1, 0) + soul(222, 276, 1, 140) + soul(226, 92, 0.46, 60) + soul(74, 270, 0.46, 220);
    return T(300, 380, all + `<g transform="translate(0 -380)">${all}</g>`, 0, -380, 44);
  }
  return null;
}
const patternInk = over => over === 'light' ? '#ffffff' : '#141922';
function patternHTML(id, over, strength, moving) {
  if (id === 'none') return '';
  const col = patternInk(over), a = Math.min(0.62, (over === 'light' ? 0.17 : 0.13) * strength).toFixed(3), on = moving ? ' go' : '';
  if (id === 'mandala') { const u = uri(mandalaSVG(col)); return `<i class="wheel${on}" style="opacity:${a};background-image:url(&quot;${u}&quot;)"></i><i class="wheel two${on}" style="opacity:${a};background-image:url(&quot;${u}&quot;)"></i>`; }
  const t = patternTile(id, col);
  return `<i class="tiles${on}" style="opacity:${a};width:calc(100% + ${Math.abs(t.dx)}px);height:calc(100% + ${Math.abs(t.dy).toFixed(2)}px);--dx:${t.dx}px;--dy:${t.dy.toFixed(3)}px;--secs:${t.secs}s;background-size:${t.w}px ${t.h}px;background-image:url(&quot;${uri(t.svg)}&quot;)"></i>`;
}

/* ---------- Weather ---------- */
const RAIN = (n, w, len, a) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}"><g stroke="#e4eefc" stroke-width="1.3" stroke-linecap="round" stroke-opacity="${a}">${Array.from({ length: n }, (_, i) => { const x = fakeRandom(i + n) * w, y = fakeRandom(i + n * 3) * w; return [0, -w].map(d => `<path d="M${x.toFixed(0)} ${(y + d).toFixed(0)}l-${(len * 0.18).toFixed(1)} ${len}"/>`).join(''); }).join('')}</g></svg>`);
const SNOW = (n, w, big) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}"><g fill="#fff">${Array.from({ length: n }, (_, i) => `<circle cx="${(6 + fakeRandom(i + n) * (w - 12)).toFixed(0)}" cy="${(6 + fakeRandom(i + n * 5) * (w - 12)).toFixed(0)}" r="${(big * (0.6 + fakeRandom(i) * 0.7)).toFixed(1)}" opacity="${(0.5 + fakeRandom(i + 9) * 0.45).toFixed(2)}"/>`).join('')}</g></svg>`);
function weatherHTML(kind) {
  const fall = (cls, w, u, secs) => `<div class="${cls}"><i class="fall" style="--w:${w}px;--secs:${secs}s;background-size:${w}px ${w}px;background-image:url(&quot;${u}&quot;)"></i></div>`;
  if (kind === 'rain') return fall('near', 260, RAIN(16, 260, 26, 0.55), 0.75) + fall('far', 200, RAIN(15, 200, 15, 0.34), 1.05);
  if (kind === 'snow') return fall('sway', 280, SNOW(15, 280, 2.9), 9) + fall('sway slow', 200, SNOW(17, 200, 1.6), 13);
  if (kind === 'stars') return SHOOTERS(5);
  if (kind === 'flies') return Array.from({ length: 22 }, (_, i) => `<i class="fly" style="left:${(4 + fakeRandom(i + 40) * 92).toFixed(0)}%;top:${(12 + fakeRandom(i + 80) * 82).toFixed(0)}%;--fx:${(fakeRandom(i) * 120 - 60).toFixed(0)}px;--fy:${(fakeRandom(i + 5) * 110 - 70).toFixed(0)}px;--secs:${(6 + fakeRandom(i + 12) * 8).toFixed(1)}s;--at:${(-fakeRandom(i + 31)).toFixed(2)}"></i>`).join('');
  return '';
}

/* ---------- Putting it on the screen ---------- */
let drawnBack = {}, ribbons = null;
// The wave is drawn a frame at a time, so it has to be started, and stopped when it goes
function ribbon(on) {
  const cv = on && $('#sky canvas'), key = cv && JSON.stringify([ui.bg.grad.cols, stillness(), shownPace()]);
  if (ribbons && (ribbons.cv !== cv || ribbons.key !== key)) { ribbons.stop(); ribbons = null; }
  if (cv && !ribbons) ribbons = { cv, key, stop: Gradient.waves(cv, ui.bg.grad.cols, stillness() ? 0 : shownPace() === 'lively' ? 2 : 1) };
}
const putIn = (sel, html) => { if (drawnBack[sel] !== html) { drawnBack[sel] = html; $(sel).innerHTML = html; } };
function renderBack() {
  const l = shownLook(), kind = backKind(l), root = document.documentElement, p = palette(l), phase = phaseNow(), dark = isDark(), pat = ui.bg.pattern;
  const c = kind === 'sky' || kind === 'scene' ? skyColours(phase, l, dark, kind === 'scene') : null;
  let over = dark ? 'light' : 'dark', top = p.bg, ground = '';
  if (c) {
    over = 'light'; top = c[0];
    ground = kind === 'scene' ? `linear-gradient(${c[0]} 0, ${c[1]} calc(var(--rim) * 0.62), ${c[2]} calc(var(--rim) * 0.9), ${c[3]} calc(var(--rim) + 40px))` : `linear-gradient(${c[0]} 0, ${c[1]} max(290px, 38%), ${mix(c[1], c[2], 0.55)} 66%, ${c[2]} 88%)`;
  } else if (kind === 'duty') {
    over = 'light'; ground = top = Duty.top(l.who, phase, l, dark);
  } else if (kind === 'drawn') {
    const e = Looks.ends(shownHome(), phase, drawnWith(l, dark)); over = 'light'; top = e[0]; ground = `linear-gradient(${e[0]} 0 50%, ${e[1]} 50%)`;
  } else if (kind === 'gradient') {
    const g = ui.bg.grad, cols = g.move === 'day' ? Gradient.forHour(g.cols, phase) : g.cols; over = textOn(mix(cols[0], cols[1], 0.35)) === '#ffffff' ? 'light' : 'dark'; top = cols[0]; ground = Gradient.fill(cols);
  } else if (kind === 'colour') {
    const g = safeColor(ui.bg.colour); over = textOn(g) === '#ffffff' ? 'light' : 'dark'; top = mix(g, '#ffffff', 0.05);
    ground = `linear-gradient(${top}, ${g} 45%, ${mix(g, '#000000', 0.12)})`;
  }
  root.dataset.back = kind; root.dataset.over = over; root.dataset.pace = stillness() ? 'off' : shownPace();
  root.toggleAttribute('data-float', kind !== 'plain' || pat !== 'none');
  root.style.setProperty('--topc', top);
  root.style.setProperty('--k', Math.round(innerWidth / 402 * 10000) / 10000);
  $('#sky').style.background = ground;
  putIn('#sky', kind === 'sky' ? skyFull(phase, c) : kind === 'scene' ? sceneFull(phase, c, l.who, l.sex) : kind === 'duty' ? Duty.full(l.who, l.sex, phase, l, dark) : kind === 'drawn' ? Looks.stage(shownHome(), phase, drawnWith(l, dark)) : kind === 'gradient' ? Gradient.html(ui.bg.grad.cols, ui.bg.grad.move, 180, phase) : '');
  if (kind === 'drawn' && !$('#sky .trimmed')) { Looks.trim($('#sky')); $('#sky .lkstage').classList.add('trimmed'); }
  if (kind === 'scene' && !$('#sky .trimmed')) trimScene();
  ribbon(kind === 'gradient' && ui.bg.grad.move === 'wave');
  putIn('#pat', patternHTML(pat, over, ui.bg.strength, l.moving));
  putIn('#fx', stillness() ? '' : weatherHTML(l.weather));
  return { over, top };
}

/* ---------- How screens and months move ---------- */
const MOVES = [['slide', 'Slide'], ['fade', 'Fade'], ['wipe', 'Wipe'], ['zoom', 'Zoom'], ['flip', 'Flip'], ['drop', 'Drop'], ['none', 'None']];
// Each gives the way out and the way in, for a step forwards (1) or back (-1)
function moveFrames(kind, dir, from) {
  const X = n => `translateX(${n * dir}%)`, still = { transform: 'none', opacity: 1 };
  return {
    slide: { out: [{ transform: from, opacity: 1 }, { transform: X(-55), opacity: 0 }], in: [{ transform: X(45), opacity: 0 }, still], ms: [140, 460], ease: SPRING },
    fade: { out: [{ opacity: 1 }, { opacity: 0 }], in: [{ opacity: 0 }, { opacity: 1 }], ms: [170, 420], ease: 'ease-out' },
    wipe: { out: [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }], in: [{ clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], ms: [220, 380], ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    zoom: { out: [{ transform: 'none', opacity: 1 }, { transform: `scale(${dir > 0 ? 1.14 : 0.84})`, opacity: 0 }], in: [{ transform: `scale(${dir > 0 ? 0.84 : 1.14})`, opacity: 0 }, still], ms: [150, 440], ease: SPRING },
    flip: { out: [{ transform: 'perspective(900px) rotateY(0deg)', opacity: 1 }, { transform: `perspective(900px) rotateY(${-88 * dir}deg)`, opacity: 0.3 }], in: [{ transform: `perspective(900px) rotateY(${88 * dir}deg)`, opacity: 0.3 }, { transform: 'perspective(900px) rotateY(0deg)', opacity: 1 }], ms: [190, 420], ease: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
    drop: { out: [{ transform: 'none', opacity: 1 }, { transform: 'translateY(40px)', opacity: 0 }], in: [{ transform: 'translateY(-60px)', opacity: 0 }, still], ms: [150, 480], ease: SPRING },
    none: null
  }[kind];
}
