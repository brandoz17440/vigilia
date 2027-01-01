'use strict';
/* On duty (Vigilia Plus): each figure in a place of their own, at whatever time of day it is. Drawn on a stage 402 wide. People stand on about y=306, the words sit at the top left, and the calendar starts at about y=332.
   Each scene comes in two layers with a § between them: what keeps still, then what moves. n is night. No real livery, badge or logo. */
const Duty = (() => {
  const r = (x, y, w, h, f, rx = 0, o = 1, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`;
  const p = (d, f, o = 1, more = '') => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`;
  const l = (d, s, w = 1.5, o = 1, more = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''} ${more}/>`;
  const c = (x, y, q, f, o = 1) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
  const e = (x, y, a, b, f, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
  let uid = 0, tag = '';   // gradients are numbered afresh for each scene, so drawing one again gives the same page and nothing starts over
  const grad = (stops, v = true) => { const id = tag + (++uid); return [`<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, col, a = 1]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${a}"/>`).join('')}</linearGradient>`, `url(#${id})`]; };
  const glow = (x, y, q, col, a = 0.6) => { const id = tag + (++uid); return `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset=".45" stop-color="${col}" stop-opacity="${a * 0.35}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${q}" fill="url(#${id})"/>`; };
  const box = (x, y, w, h, stops, rx = 0, v = true) => { const [d, u] = grad(stops, v); return d + r(x, y, w, h, u, rx); };
  const rnd = n => { const a = Math.sin(n * 127.1 + 11.7) * 43758.5453; return a - Math.floor(a); };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const stars = (n, h = 200, o = 0.9, top = -66) => many(n, i => c((rnd(i) * 402).toFixed(1), (rnd(i + 50) * (h - top) + top).toFixed(1), (0.5 + rnd(i + 9) * 0.9).toFixed(2), '#fff', +(o * (0.3 + rnd(i + 77) * 0.7)).toFixed(2)));
  const who = (id, sex, x, y, s, shade, k) => e(x, y + 1, 22 * s, 3.2 * s, '#05070f', 0.35) + `<g class="fig" transform="translate(${x} ${y}) scale(${s})">${Figures.draw(id, sex, shade, k)}</g>`;
  const towers = (seed, x0, x1, base, lo, hi, col, lit, on) => { let s = '', x = x0, i = seed; while (x < x1) { const w = 20 + rnd(i) * 26, h = lo + rnd(i + 3) * (hi - lo); s += r(x.toFixed(1), (base - h).toFixed(1), (w + 0.6).toFixed(1), (h + 2).toFixed(1), col); if (rnd(i + 21) > 0.6) s += r((x + w / 2 - 0.7).toFixed(1), (base - h - 11).toFixed(1), 1.4, 12, col); for (let a = x + 4; a < x + w - 5; a += 6.5) for (let b = base - h + 6; b < base - 8; b += 8.5) if (rnd(a * 3.1 + b * 7.7) < on) s += r(a.toFixed(1), b.toFixed(1), 3.4, 4.4, lit, 0.5, 0.35 + rnd(a + b) * 0.6); x += w; i++; } return s; };

  const beacon = (inner, b) => `<g class="beacon${b ? ' b' : ''}">${inner}</g>`, trace = (d, col, w = 1.7) => l(d, col, w, 1, 'class="trace" pathLength="100"');

  const S = {};
  // ---------- Police officer: beside a patrol car in a quiet street
  S.police = (n, sex) => {
    const sky = n ? [[0, '#0b1230'], [0.55, '#1d2a57'], [1, '#3c4577']] : [[0, '#33587f'], [0.6, '#5d86a8'], [1, '#a9c3d0']], road = n ? '#171b2c' : '#3f4a57', far = n ? '#1a2349' : '#6f90a8', near = n ? '#101735' : '#4a6a84';
    const wheel = x => c(x, 297, 12.5, '#0c0f18') + c(x, 297, 7.5, '#8b95a5') + c(x, 297, 2.4, '#2a3040') + many(5, i => `<path d="M${x} 297L${(x + 7 * Math.cos(i * 1.257)).toFixed(1)} ${(297 + 7 * Math.sin(i * 1.257)).toFixed(1)}" stroke="#2a3040" stroke-width="1.6"/>`);
    return box(0, 0, 402, 300, sky) + (n ? stars(46, 150) + c(120, 250, 0, '#fff') : glow(286, 128, 84, '#fff3d0', 0.75) + c(286, 128, 15, '#fff6df')) + towers(3, -6, 402, 268, 40, 92, far, '#ffdf9c', n ? 0.34 : 0) + towers(40, -12, 402, 276, 14, 52, near, '#ffe9b5', n ? 0.3 : 0)
      + r(0, 274, 402, 12, n ? '#2a3050' : '#7c8c99') + box(0, 285, 402, 589, [[0, road], [1, n ? '#0a0d1a' : '#2a333e']]) + r(0, 284, 402, 2, n ? '#4b547c' : '#a8b6c0')
      + many(5, i => p(`M${i * 96 - 30} 330h46l-5 5h-46z`, '#e9edf2', n ? 0.35 : 0.5))
      + l('M374 286V104C374 92 366 88 352 88H342', n ? '#2c3352' : '#3a4a5a', 4) + p('M330 86H352V91H334z', n ? '#3b4468' : '#55687a') + (n ? glow(341, 93, 54, '#ffe2a0', 0.7) + p('M334 91H350L392 300H262z', '#ffe2a0', 0.1) + e(330, 302, 62, 6, '#ffe2a0', 0.13) : '')
      // the car
      + e(165, 309, 112, 5, '#05070f', 0.4) + (n ? p('M58 281L-20 268V314L58 296z', '#fff3cf', 0.28) : '')
      + p('M55 288C54 276 60 268 74 265L104 261L128 240C132 237 137 236 142 236H202C210 236 215 238 220 243L238 260L262 264C271 266 274 272 274 280V294C274 297 272 299 269 299H61C57 299 55 297 55 293z', n ? '#dfe5f0' : '#f6f8fa') + p('M55 284H274V294C274 297 272 299 269 299H61C57 299 55 297 55 293z', n ? '#aab4c8' : '#cfd6dd')
      + p('M112 261L132 243C134 241.500 137 241 140 241H166V261zM171 241H201C207 241 211 242.500 215 246L229 261H171z', n ? '#1a2340' : '#2b3b4c') + p('M119 258L134 244H143L128 258zM178 244H190L180 258H173z', '#fff', 0.16)
      + r(56, 268.500, 217, 8, '#1f4fa8') + many(18, i => r(58 + i * 12, i % 2 ? 268.500 : 272.500, 12, 4, '#e8eefc', 0, 0.9)) + l('M168.500 241V294M112 262C110 274 112 288 116 294M230 262C234 272 234 284 230 294', '#8a95aa', 0.9, 0.8) + r(150, 265, 10, 2.200, '#566', 1) + r(206, 265, 10, 2.200, '#566', 1)
      + p('M55 279C55 275 58 273 63 273L70 274V281H55z', n ? '#fff6d8' : '#e9eef2') + p('M274 275H266V282H274z', '#d8352f') + wheel(94) + wheel(236)
      + r(146, 229.500, 52, 6.500, '#232a3d', 3) + r(148, 230.500, 22, 4.500, '#3f7dff', 2) + r(174, 230.500, 22, 4.500, '#ff3b46', 2) + '§' + beacon(glow(158, 231, n ? 62 : 30, '#3f7dff', n ? 0.85 : 0.5) + (n ? e(140, 318, 46, 4, '#3f7dff', 0.28) : '')) + beacon(glow(186, 231, n ? 62 : 30, '#ff3b46', n ? 0.75 : 0.45) + (n ? e(212, 318, 46, 4, '#ff3b46', 0.24) : ''), 1) + who('police', sex, 320, 307, 1.36, n ? '#0a1128' : '#22354a', n ? 0.3 : 0.08);
  };
  // ---------- Firefighter: hosing down a burning house
  S.fire = (n, sex) => {
    const flame = (x, y, s, k = 0) => `<g class="flame" transform="translate(${x} ${y}) scale(${s})">${p('M0 0C-16 -3 -21 -17 -13 -30C-11 -24 -8 -22 -6 -23C-10 -38 0 -47 4 -60C7 -48 19 -39 18 -21C18 -8 10 0 0 0z', k ? '#ff8a24' : '#f4571f') + p('M1 -1C-9 -3 -12 -13 -7 -22C-5 -18 -3 -17 -1 -18C-3 -28 3 -33 5 -41C7 -33 13 -26 12 -14C12 -6 7 -1 1 -1z', '#ffb52e') + p('M1 -2C-4 -4 -5 -10 -2 -15C0 -12 1 -12 2 -14C2 -19 4 -21 5 -25C8 -19 9 -14 8 -8C7 -4 4 -2 1 -2z', '#fff0a8')}</g>`;
    const win = (x, y, w = 17, h = 21) => r(x - 2, y - 2, w + 4, h + 4, '#2a1620', 1) + r(x, y, w, h, '#ff9a2e', 1) + r(x, y + h * 0.45, w, h * 0.55, '#ffd25a', 1) + l(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`, '#2a1620', 1.6);
    const smoke = many(13, i => c((60 + rnd(i + 4) * 190).toFixed(0), (30 + i * 13 + rnd(i) * 14).toFixed(0), (44 - i * 1.5).toFixed(0), n ? '#1a1326' : '#4a3a48', 0.17));
    return box(0, 0, 402, 300, n ? [[0, '#120d22'], [0.5, '#3a1a33'], [0.85, '#8a3327'], [1, '#c9562a']] : [[0, '#4a4152'], [0.5, '#7f5a58'], [0.85, '#c07a4c'], [1, '#e0a25f']]) + (n ? stars(22, 90, 0.6) : '') + smoke + glow(140, 236, 170, '#ff7a24', n ? 0.75 : 0.6)
      + p('M0 262C40 250 60 262 90 256C150 244 250 262 300 254C340 246 380 256 402 250V300H0z', n ? '#1d1222' : '#4b3a3c') + many(7, i => e(288 + i * 19, 258 - (i % 3) * 7, 15, 18 + (i % 2) * 8, n ? '#170f1d' : '#3d3134'))
      + box(0, 286, 402, 588, [[0, n ? '#2a1a22' : '#5b4a42'], [1, n ? '#0e0911' : '#2e2624']]) + e(150, 300, 150, 10, '#ff8a2e', 0.2)
      + flame(92, 232, 0.95) + flame(150, 222, 1.05, 1) + flame(186, 238, 0.8)
      + p('M44 300V246H230V300z', n ? '#5a3038' : '#8d5f54') + many(6, i => l(`M46 ${253 + i * 8}H228`, '#2a1620', 0.8, 0.28)) + p('M32 249L70 212H148L160 226L170 216L198 213L244 249z', n ? '#26131d' : '#4a2f31') + p('M152 232C156 218 176 216 186 231L196 249H140z', '#ff9a2e') + flame(167, 246, 0.72, 1)
      + '§' + win(62, 262) + win(94, 262) + r(127, 259, 20, 41, '#26131d', 1) + r(129, 261, 16, 39, '#ff8a24', 1) + win(164, 262) + win(198, 262) + flame(70, 262, 0.42, 1) + flame(104, 262, 0.5) + flame(137, 262, 0.55, 1) + flame(207, 262, 0.45) + r(212, 204, 11, 24, n ? '#3b1e27' : '#6d4844')
      + many(3, g => `<g class="spark k${g}">${many(9, j => { const i = g * 9 + j; return c((40 + rnd(i) * 220).toFixed(0), (120 + rnd(i + 30) * 120).toFixed(0), (0.7 + rnd(i + 8) * 1.3).toFixed(1), i % 2 ? '#ffd25a' : '#ff8a2e', 0.85); })}</g>`)
      // the water
      + l('M306 247C284 218 236 204 184 222', '#dff3ff', 8, 0.28) + l('M306 246C284 216 236 203 186 220', '#f4fbff', 4, 0.75) + l('M306 246C282 219 238 211 196 228', '#dff3ff', 2, 0.6, 'class="flow" stroke-dasharray="9 6"') + many(14, i => c((166 + rnd(i) * 40).toFixed(0), (214 + rnd(i + 5) * 24).toFixed(0), (1.2 + rnd(i + 2) * 2.2).toFixed(1), '#eef9ff', 0.8)) + many(5, i => c(172 + i * 9, 212 - (i % 2) * 9, 11, '#f3eef0', 0.24))
      + l('M402 318C372 322 366 306 346 312C326 318 322 300 318 262', '#c9b04a', 5.5) + l('M402 318C372 322 366 306 346 312C326 318 322 300 318 262', '#8c7628', 1, 0.7, 'stroke-dasharray="2 5"')
      + e(326, 308, 30, 4, '#05070f', 0.4) + `<g class="fig" transform="translate(328 307) scale(1.38)">${Figures.draw('fire', sex, n ? '#2a0f14' : '#4a2c26', 0.1).replace(/<path fill="none" stroke="[^"]*" stroke-width="2.200"[\s\S]*$/, '')}</g></g>` + p('M322 228L306 243L310 249L330 240z', '#b8935b') + c(307, 246, 4, '#12151f') + l('M316 254L300 243', '#9aa3ad', 5) + l('M303 245L297 241', '#d5342f', 6);
  };
  // ---------- Security guard: a wall of camera screens
  S.guard = (n, sex) => {
    const scr = (x, y, w, h, i, inner) => r(x - 2.500, y - 2.500, w + 5, h + 5, '#05070f', 2.5) + `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice">${r(0, 0, 60, 40, ['#123c49', '#143a5a', '#1b3f3c', '#22375a', '#173f4f', '#1f4550'][i % 6])}${inner}${many(10, k => r(0, k * 4, 60, 1, '#000', 0, 0.16))}</svg>` + c(x + 4, y + 4, 1.300, '#7a2a33') + r(x + w - 15, y + 3, 11, 1.600, '#cfeaf2', 0.5, 0.7);
    const a = '#6fb5c4', d = '#0a2530', corridor = p('M0 0L22 12V28L0 40zM60 0L38 12V28L60 40z', a, 0.28) + r(22, 12, 16, 16, a, 0, 0.5) + l('M0 40L22 28H38L60 40M0 0L22 12H38L60 0', a, 0.8), park = many(5, k => l(`M${6 + k * 12} 40L${14 + k * 8} 22`, a, 0.9)) + r(12, 24, 13, 7, a, 2, 0.8) + r(35, 25, 13, 7, a, 2, 0.6) + r(0, 0, 60, 15, d, 0, 0.5), door = r(20, 8, 20, 32, a, 0, 0.5) + l('M30 8V40', d, 1.2) + c(27, 24, 1, d) + c(33, 24, 1, d) + r(4, 12, 9, 12, a, 0, 0.3), stairs = many(7, k => r(k * 8.6, 36 - k * 5, 60, 3.5, a, 0, 0.28 + k * 0.05)), person = corridor + c(30, 17, 2, '#e9fbff') + p('M27 20H33L32 30H28z', '#e9fbff'), yard = l('M0 26H60', a, 1) + many(9, k => l(`M${k * 7.5} 14V26`, a, 0.8)) + l('M0 16H60M0 21H60', a, 0.6) + c(48, 7, 3, '#e9fbff', 0.8), lift = r(14, 6, 14, 30, a, 0, 0.45) + r(32, 6, 14, 30, a, 0, 0.45) + r(26, 1, 8, 3, '#ffcf6b'), map = l('M6 8H26V20H42V34M26 20H10V34M42 20H54V8', a, 1.3) + c(42, 27, 2.4, '#ffcf6b');
    return box(0, 0, 402, 330, [[0, '#0b1526'], [0.7, '#14273a'], [1, '#1a3346']]) + (n ? '' : r(0, 0, 402, 330, '#3f6f88', 0, 0.22)) + glow(312, 130, 190, '#55c6dc', 0.3) + many(5, i => l(`M${i * 84} -80V330`, '#000', 1, 0.18))
      + scr(252, 66, 64, 42, 0, corridor) + scr(325, 66, 64, 42, 1, park) + scr(252, 117, 64, 42, 2, door) + scr(325, 117, 64, 42, 3, person) + scr(252, 168, 64, 42, 4, yard) + scr(325, 168, 64, 42, 5, lift) + scr(179, 216, 62, 40, 3, stairs) + scr(108, 216, 62, 40, 1, map) + scr(37, 216, 62, 40, 2, corridor + r(40, 22, 8, 9, '#ffcf6b', 1, 0.8))
      + box(-10, 268, 300, 12, [[0, '#3f5468'], [1, '#2b3c4e']], 3) + r(-10, 280, 288, 30, '#1b2939') + many(3, i => l(`M${62 + i * 78} 282V308`, '#0d1621', 1.2)) + p('M34 268L40 259H120L126 268z', '#22344a') + many(20, i => r(46 + (i % 10) * 7, 261 + Math.floor(i / 10) * 3.2, 5, 2, i % 7 === 3 ? '#ffcf6b' : '#7fa0b4', 0.6)) + l('M152 268V256L158 250', '#0d1621', 2.4) + c(159, 249, 2.6, '#0d1621') + p('M186 268V257C186 255 188 254 190 254H198C200 254 202 255 202 257V268z', '#d9e3e8') + l('M202 258C208 257 208 265 202 265', '#d9e3e8', 2) + l('M191 251C190 247 194 246 193 242M197 251C196 247 200 246 199 242', '#cfeaf2', 1, 0.5) + r(222, 262, 36, 6, '#e8e2cf', 1) + r(226, 258.500, 30, 4, '#8c3f46', 1)
      + box(0, 308, 402, 566, [[0, '#16222f'], [1, '#070d15']]) + e(312, 312, 90, 7, '#55c6dc', 0.13) + '§' + [[252, 66], [325, 66], [252, 117], [325, 117], [252, 168], [325, 168], [179, 216], [108, 216], [37, 216]].map(([x, y], i) => `<g class="blink k${i % 3}">${c(x + 4, y + 4, 1.500, '#ff4b4b')}</g>`).join('') + who('guard', sex, 334, 308, 1.38, '#0a1a28', n ? 0.2 : 0.1);
  };
  // ---------- Paramedic: an ambulance with its rear doors open
  S.paramedic = (n, sex) => {
    const sky = n ? [[0, '#0c1433'], [0.6, '#243364'], [1, '#55608f']] : [[0, '#35648c'], [0.6, '#6193b3'], [1, '#bdd5dc']];
    return box(0, 0, 402, 300, sky) + (n ? stars(40, 150) + glow(60, 236, 0, '#fff') : many(3, i => e([70, 180, 128][i], [226, 212, 236][i], [44, 30, 56][i], 9, '#fff', 0.35)))
      + towers(12, -8, 250, 280, 24, 64, n ? '#1b2750' : '#7ba0b6', '#ffdf9c', n ? 0.32 : 0) + r(14, 228, 108, 58, n ? '#26335e' : '#dfe8ea') + many(18, i => r(21 + (i % 6) * 16.5, 236 + Math.floor(i / 6) * 13, 10, 7, n ? (rnd(i) > 0.35 ? '#ffe3a3' : '#3a4a7a') : '#8fb3c4', 1)) + r(56, 212, 24, 16, n ? '#2d3c6b' : '#eef3f4') + l('M64.500 216V224.500M71.500 216V224.500M64.500 220.200H71.500', '#2f66a3', 2.200) + r(40, 276, 56, 4, n ? '#ffe3a3' : '#b9cdd6', 1, n ? 0.8 : 1)
      + r(0, 284, 402, 5, n ? '#4b547c' : '#a8b6c0') + box(0, 288, 402, 586, [[0, n ? '#1b2036' : '#4c5864'], [1, n ? '#0a0d1a' : '#2a333e']]) + l('M-10 318H120M150 318H260', '#e9edf2', 3, 0.35)
      // ambulance, from behind
      + e(330, 306, 96, 6, '#05070f', 0.45) + r(262, 290, 24, 16, '#0c0f18', 3) + r(374, 290, 24, 16, '#0c0f18', 3)
      + box(250, 108, 162, 186, [[0, n ? '#e6ebf3' : '#ffffff'], [1, n ? '#b9c3d4' : '#dfe5ea']], 9) + r(250, 284, 162, 11, '#2e3646', 3) + r(262, 120, 138, 7, '#d8e04a', 2)
      + r(266, 134, 130, 150, '#223044', 3) + box(269, 137, 124, 145, [[0, '#fff8e2'], [0.5, '#e8edea'], [1, '#b7c6c9']], 2) + r(273, 141, 116, 5, '#fffdf2', 2) + glow(331, 150, 74, '#fff3cf', 0.7)
      + r(273, 152, 34, 40, '#cfdcdc', 2) + l('M290 152V192M273 172H307', '#90a5a8', 1.2) + r(356, 152, 33, 62, '#cfdcdc', 2) + many(3, i => r(359, 156 + i * 19, 27, 15, ['#e5675c', '#4f97a6', '#e7b04a'][i], 2)) + r(312, 156, 38, 25, '#16303a', 2.5) + l('M315 169H322L325 162L329 176L332 169H347', '#5ef0a0', 1.6)
      + r(352, 226, 3.500, 50, '#6c7c86') + p('M304 250H392V260H304z', '#e8714f') + p('M308 240H336C340 240 342 243 342 250H304V244C304 241 306 240 308 240z', '#fff') + p('M342 242H392V250H342z', '#5ba3b4') + l('M310 260L322 280M384 260L372 280M312 280H384', '#55636d', 2.4) + c(318, 282, 3.4, '#1a2230') + c(378, 282, 3.4, '#1a2230')
      // doors
      + p('M266 132L236 122V296L266 286z', n ? '#cfd7e4' : '#eef2f5') + p('M261 140L241 133V182L261 185z', n ? '#31406a' : '#8fb3c4') + p('M266 206L236 205V221L266 220z', '#d8e04a') + p('M266 220L236 221V230L266 228z', '#1f7a5a') + l('M240 240V252', '#48566a', 2.4)
      + r(262, 99, 34, 9, '#2d3a5a', 3) + r(364, 99, 34, 9, '#2d3a5a', 3) + r(265, 101, 28, 5, '#4a86ff', 2) + r(367, 101, 28, 5, '#ff4650', 2) + r(300, 112, 62, 5, '#1f7a5a', 2)
      + (n ? p('M268 284H394L430 330H226z', '#fff1c4', 0.16) : '') + r(140, 290, 26, 17, '#e5675c', 3) + l('M147 290V286H159V290', '#8c2f2a', 2) + l('M144 299H149L151.500 294.500L154.500 303L156.500 299H162', '#fff', 1.500) + '§' + beacon(glow(279, 103, n ? 66 : 34, '#4a86ff', n ? 0.8 : 0.5)) + beacon(glow(381, 103, n ? 66 : 34, '#ff4650', n ? 0.7 : 0.45), 1) + trace('M315 169H322L325 162L329 176L332 169H347', '#d9ffe9') + who('paramedic', sex, 297, 308, 1.36, n ? '#0a1128' : '#22354a', n ? 0.2 : 0.05);
  };
  // ---------- Nurse: the nurses' station on a ward
  S.nurse = (n, sex) => {
    const wall = n ? ['#16263f', '#22385a'] : ['#3d7482', '#5d97a1'], bed = (x, s) => `<g transform="translate(${x} 300) scale(${s})">${l('M-38 -4V-46M38 -4V-32', '#c9d5dc', 3) + r(-38, -24, 76, 6, '#8fa3b0', 2) + p('M-36 -38C-36 -41 -34 -42 -31 -42H-16C-12 -42 -11 -38 -11 -34V-24H-36z', '#f6f9fa') + p('M-16 -33C4 -37 22 -35 37 -33V-22H-16z', n ? '#4f86a8' : '#8ccbd2') + p('M-16 -33C-12 -34 -8 -35 -4 -35V-22H-16z', '#f6f9fa') + l('M-28 -18L-24 -4M28 -18L24 -4', '#9aabb6', 2.4) + c(-30, -2, 3, '#2a3a4a') + c(30, -2, 3, '#2a3a4a')}</g>`;
    return box(0, 0, 402, 300, [[0, wall[0]], [1, wall[1]]]) + r(0, 246, 402, 5, n ? '#3c5a80' : '#8fc0c4', 0, 0.7)
      // window
      + r(10, 196, 92, 46, n ? '#0b142c' : '#cfe6ec', 2) + (n ? `<g transform="translate(10 196) scale(.229 .23)">${stars(30, 120, 0.9, 4)}</g>` + c(80, 210, 6, '#f6e6c0') + towers(7, 12, 100, 242, 6, 18, '#1b2a50', '#ffdf9c', 0.5) : e(40, 212, 15, 4, '#fff', 0.9) + e(74, 222, 18, 4, '#fff', 0.8) + towers(7, 12, 100, 242, 6, 18, '#9dbfcc', '#fff', 0)) + l('M10 196H102V242H10zM56 196V242', n ? '#8ea3c0' : '#eef6f7', 3)
      // curtain and bed
      + l('M108 190H232', '#a8bac6', 2.4) + p('M112 191C116 214 110 262 115 290H140C136 262 142 214 138 191z', n ? '#3d6f8f' : '#9fd6d6') + many(3, i => l(`M${119 + i * 7} 193C${121 + i * 7} 220 ${116 + i * 7} 262 ${121 + i * 7} 288`, '#1d3f55', 1, 0.28)) + bed(186, 1) + l('M228 298V200M222 200H236M221 298H237', '#b9c8d2', 2) + p('M230 203H242L240 219C239 222 233 222 232 219z', '#dff3f6', 0.9) + l('M236 221C236 240 212 244 210 262', '#dff3f6', 1, 0.7)
      // wall: clock, monitor, board
      + c(368, 92, 17, '#f4f7f7') + c(368, 92, 17, 'none') + l('M368 92V82M368 92L375 96', '#22323f', 2) + `<circle cx="368" cy="92" r="17" fill="none" stroke="${n ? '#8ea3c0' : '#dbe8ea'}" stroke-width="3"/>` + r(262, 78, 78, 50, '#0d1a24', 4) + r(265, 81, 72, 44, '#102c35', 2) + l('M268 95H278L281 87L286 103L290 95H300L303 87L308 103L312 95H334', '#5ef0a0', 1.7) + l('M268 113C274 106 278 120 284 113S294 106 300 113S310 120 316 113S326 106 334 113', '#5cc4e8', 1.5) + glow(301, 102, 62, '#5ef0c0', n ? 0.4 : 0.18)
      // floor and desk
      + box(0, 296, 402, 578, [[0, n ? '#2a3d58' : '#a9c7c9'], [1, n ? '#0e1728' : '#5f8a90']]) + e(330, 314, 90, 7, '#fff', n ? 0.05 : 0.2)
      + r(252, 232, 160, 9, n ? '#c9a77c' : '#e7c79b', 3) + box(258, 241, 150, 62, [[0, n ? '#35557a' : '#f2f7f7'], [1, n ? '#24405f' : '#cfe0e1']]) + r(258, 262, 150, 7, n ? '#4f9db0' : '#4fa9b0') + r(362, 204, 34, 24, '#0d1a24', 2.5) + r(364.500, 206.500, 29, 19, '#9fe0ea', 1) + r(376, 228, 6, 5, '#0d1a24') + l('M262 232V214L274 204', '#33424f', 2.4) + p('M268 198L284 206L278 213L264 205z', '#e7b04a') + (n ? glow(276, 214, 52, '#ffd98a', 0.75) : '') + r(284, 226, 24, 3, '#fff') + r(286, 223, 22, 3, '#e5675c') + r(284, 220, 24, 3, '#f4f7f7')
      + '§' + trace('M268 95H278L281 87L286 103L290 95H300L303 87L308 103L312 95H334', '#d9ffe9') + trace('M268 113C274 106 278 120 284 113S294 106 300 113S310 120 316 113S326 106 334 113', '#dff5ff', 1.4) + who('nurse', sex, 332, 309, 1.38, n ? '#0a1a30' : '#22454a', n ? 0.22 : 0.04);
  };
  // ---------- Doctor: an X-ray lightbox
  S.doctor = (n, sex) => {
    const ribs = many(6, i => l(`M0 ${-24 + i * 8}C${-9 - i * 1.4} ${-29 + i * 8} ${-18 - i} ${-22 + i * 8} ${-17 - i * 0.8} ${-14 + i * 8}M0 ${-24 + i * 8}C${9 + i * 1.4} ${-29 + i * 8} ${18 + i} ${-22 + i * 8} ${17 + i * 0.8} ${-14 + i * 8}`, '#e6f8ff', 2.1, 0.85)) + many(11, i => r(-2.4, -32 + i * 6, 4.8, 4.4, '#f4fcff', 1, 0.95)) + l('M-2 -31C-10 -36 -17 -34 -22 -30M2 -31C10 -36 17 -34 22 -30', '#f4fcff', 2.6) + p('M2 2C10 -4 16 4 10 13C6 18 2 14 2 2z', '#e6f8ff', 0.25);
    const fin = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${r(-1.9, -14, 3.8, 13, '#f4fcff', 1.8) + r(-1.7, -25, 3.4, 10, '#f4fcff', 1.6) + r(-1.5, -33, 3, 7, '#f4fcff', 1.5)}</g>`;
    const hand = fin(-11, 4, -14, 0.82) + fin(-4, 1, -4, 0.95) + fin(3.500, 1, 4, 0.9) + fin(10, 5, 14, 0.74) + fin(-16, 17, -48, 0.62) + many(4, i => l(`M${-3 + i * 2} 19L${-10.5 + i * 7} 5`, '#f4fcff', 2.6, 0.9)) + many(5, i => c(-5 + i * 2.6, 21 + (i % 2) * 3, 2, '#f4fcff', 0.9)) + r(-5, 27, 3.600, 13, '#f4fcff', 1.5, 0.9) + r(1, 27, 3.600, 13, '#f4fcff', 1.5, 0.9);
    const wall = n ? [[0, '#101a30'], [1, '#22344f']] : [[0, '#38576b'], [1, '#5d8290']], book = (x, w, h, f) => r(x, 262 - h, w, h, f, 1) + r(x, 262 - h + 4, w, 2, '#fff', 0, 0.4);
    return box(0, 0, 402, 300, wall) + (n ? '' : p('M0 120L120 196V300H0z', '#fff', 0.06)) + glow(312, 122, 170, '#bdeaff', n ? 0.5 : 0.3)
      + r(232, 68, 162, 108, '#dfe8ec', 6) + r(232, 168, 162, 10, '#a9b9c2', 4) + r(238, 74, 150, 92, '#eafaff', 2) + r(244, 78, 68, 84, '#123246', 2) + r(318, 78, 64, 84, '#123246', 2) + `<g transform="translate(278 124)">${ribs}</g><g transform="translate(350 118) scale(.98)">${hand}</g>` + r(262, 73, 8, 7, '#8fa3ae', 1) + r(286, 73, 8, 7, '#8fa3ae', 1) + r(346, 73, 8, 7, '#8fa3ae', 1) + c(380, 173, 2, '#2f7a56')
      // desk
      + box(0, 297, 402, 577, [[0, n ? '#2b3850' : '#8aa3a8'], [1, n ? '#0d1422' : '#4d6a72']]) + r(14, 262, 216, 7, n ? '#a87f57' : '#c99c6d', 2) + r(20, 269, 8, 33, '#6c4d33') + r(216, 269, 8, 33, '#6c4d33') + r(146, 269, 66, 30, n ? '#86613f' : '#a97d52', 2) + l('M150 284H208', '#5a3f29', 1.4) + c(179, 277, 1.6, '#e9d3b0') + c(179, 291, 1.6, '#e9d3b0')
      + book(26, 9, 30, '#b8475f') + book(36, 8, 34, '#2f66a3') + book(45, 11, 28, '#e7b04a') + book(57, 8, 32, '#3f8f78') + `<g transform="rotate(14 72 262)">${book(69, 8, 30, '#7a58b0')}</g>` + r(104, 226, 46, 30, '#0d1a24', 2.500) + r(106.500, 228.500, 41, 25, n ? '#9fd4ea' : '#cfeaf2', 1) + many(4, i => r(111, 233 + i * 4.600, [24, 30, 18, 27][i], 2, '#2f6f8f', 1, 0.7)) + r(124, 256, 6, 6, '#0d1a24') + l('M196 262V240L182 226', '#33424f', 2.400) + p('M176 218L192 230L184 238L170 228z', '#3f8f78') + (n ? glow(180, 240, 60, '#ffd98a', 0.7) : '') + p('M206 262C204 250 212 250 211 240C218 248 222 252 219 262z', '#5b9a58')
      + r(34, 206, 34, 20, '#f3f0e4', 1) + l('M34 206H68V226H34z', '#b9925f', 2) + many(3, i => r(40, 211 + i * 4, [22, 16, 20][i], 1.400, '#8a8a80', 0.5))
      + '§' + `<g class="blink">${c(380, 173, 2.200, '#7dffba')}</g>` + who('doctor', sex, 316, 308, 1.38, n ? '#0d1a30' : '#2c4854', n ? 0.2 : 0.06);
  };
  // ---------- Worker: an open-cut mine and a haul truck
  S.worker = (n, sex) => {
    const sky = n ? [[0, '#120f2c'], [0.5, '#3a2450'], [1, '#8a4a52']] : [[0, '#3a6a94'], [0.55, '#7aa0b4'], [1, '#e9c9a0']], rk = n ? ['#5a3140', '#472638', '#361d30', '#271527'] : ['#cf8a5a', '#b9683f', '#9c5030', '#7d3d27'];
    const tyre = (x, q) => c(x, 306 - q, q, '#15131a') + c(x, 306 - q, q * 0.56, n ? '#8a6a2c' : '#d9a72a') + c(x, 306 - q, q * 0.24, '#3a2f22') + many(6, i => c((x + q * 0.4 * Math.cos(i * 1.047)).toFixed(1), (306 - q + q * 0.4 * Math.sin(i * 1.047)).toFixed(1), 1.1, '#3a2f22'));
    const y = n ? '#c9952c' : '#f2b62e', y2 = n ? '#8f671c' : '#cf9219';
    return box(0, 0, 402, 300, sky) + (n ? stars(44, 140) : glow(330, 110, 110, '#fff0cc', 0.9) + c(330, 110, 19, '#fff6df'))
      + p('M0 232L60 222L120 226L190 214L260 222L330 212L402 220V300H0z', rk[0]) + p('M0 246H46L52 238H140L146 246H250L258 236H402V300H0z', rk[1]) + p('M0 262H34L42 252H206L214 262H300L310 250H402V300H0z', rk[2]) + p('M0 280H70L80 268H226L236 280H330L342 268H402V300H0z', rk[3]) + many(12, i => l(`M${i * 36 - 6} ${246 + (i % 3) * 12}v9`, '#000', 1, 0.14))
      // excavator on a bench, far off
      + `<g transform="translate(352 250) scale(.62)">${r(-22, -7, 44, 7, '#1a1720', 3) + r(-14, -22, 30, 15, y, 2) + r(-12, -32, 13, 12, '#22303c', 1.5) + l('M14 -18L36 -44L54 -28', y2, 5) + p('M48 -30L60 -26L56 -13L46 -18z', '#3a2f22')}</g>`
      + box(0, 292, 402, 582, [[0, n ? '#3a2130' : '#a4583a'], [1, n ? '#140b14' : '#5c2f22']]) + e(150, 308, 140, 6, '#000', 0.25) + (n ? '' : many(7, i => c(252 - i * 5, 296 - (i % 3) * 5, 9 + i, '#f0cfa8', 0.13)))
      // haul truck
      + p('M84 262L96 222L70 210H210C222 210 226 216 228 224L236 250L206 266H110z', y) + p('M84 262L96 222H232L236 250L206 266H110z', y2, 0.55) + many(5, i => l(`M${116 + i * 22} 224L${112 + i * 20} 262`, '#7d5a14', 2, 0.55)) + p('M100 211C116 198 134 204 148 199C168 192 186 202 204 211z', n ? '#4a2836' : '#a4583a')
      + p('M62 264H196V280H62z', '#2b2a33') + p('M50 262V238C50 235 52 233 55 233H88L82 264H50z', y) + p('M55 238H80L77 252H55z', n ? '#ffe3a3' : '#2b3b4c') + l('M60 233V226H84', y2, 2) + r(42, 262, 54, 12, y, 2) + r(44, 274, 30, 14, '#2b2a33', 2) + many(3, i => l(`M48 ${277 + i * 3.400}H70`, '#6b6672', 1)) + l('M46 262V252M52 262V252M40 252H60', '#d9dee4', 1.4) + c(48, 268, 3.200, '#fff6d8') + (n ? p('M46 266L-30 250V300L46 272z', '#fff3cf', 0.3) + glow(48, 268, 30, '#fff3cf', 0.7) : '')
      + tyre(88, 21) + tyre(188, 21) + r(86, 226, 3, 5, '#ff8a2e', 1) + '§' + beacon(glow(87, 228, n ? 26 : 16, '#ff8a2e', 0.85))
      + who('worker', sex, 318, 308, 1.38, n ? '#1a0f24' : '#3a2c28', n ? 0.22 : 0.04);
  };
  // ---------- Office worker: a high window over the city
  S.office = (n, sex) => {
    const sky = n ? [[0, '#0d1434'], [0.6, '#2b3a70'], [1, '#6a5f92']] : [[0, '#355f8c'], [0.6, '#6c98b8'], [1, '#cfdfe2']], frame = n ? '#1a2036' : '#39485a';
    return box(0, 0, 402, 292, sky) + (n ? stars(44, 150) + c(300, 96, 16, '#f6e6c0') + glow(300, 96, 70, '#f6e6c0', 0.5) : e(300, 104, 46, 9, '#fff', 0.5) + e(262, 124, 34, 7, '#fff', 0.4) + e(360, 140, 40, 7, '#fff', 0.35))
      + towers(21, -4, 402, 292, 50, 96, n ? '#26336a' : '#90b0c4', '#ffdf9c', n ? 0.4 : 0) + towers(60, 190, 402, 292, 70, 150, n ? '#1a2552' : '#6f95ae', '#ffe7ad', n ? 0.45 : 0) + towers(90, -14, 402, 292, 18, 58, n ? '#121b40' : '#4f7690', '#ffd98a', n ? 0.5 : 0)
      + many(4, i => r(-2 + i * 134, -80, 5, 372, frame)) + r(0, 56, 402, 4, frame, 0, 0.9) + p('M10 60L70 60L0 190V90z', '#fff', 0.05) + p('M150 60H196L140 200V90z', '#fff', 0.05) + r(0, 286, 402, 8, frame)
      + box(0, 293, 402, 581, [[0, n ? '#2f2a44' : '#8c7f74'], [1, n ? '#100e1c' : '#4a423c']]) + (n ? '' : p('M60 293H190L150 330H-10zM240 293H360L380 330H230z', '#fff', 0.12))
      // desk
      + r(10, 262, 190, 6, n ? '#8d6a4c' : '#b98b5f', 2) + l('M22 268L16 306M188 268L194 306', frame, 3.500) + r(140, 268, 46, 24, n ? '#3a4260' : '#dfe4e8', 2) + l('M156 276H170M156 285H170', '#7c8698', 1.600) + r(62, 222, 58, 34, '#12182a', 3) + r(64.500, 224.500, 53, 29, n ? '#a9d4f4' : '#dff0f8', 1) + many(6, i => r(70 + i * 7.400, 248 - [7, 12, 9, 16, 13, 19][i], 5, [7, 12, 9, 16, 13, 19][i], i === 5 ? '#e7733f' : '#3b78b0', 0.5)) + r(88, 256, 6, 6, '#12182a') + r(80, 260.500, 22, 2, '#12182a') + r(64, 258.500, 0, 0, '#fff') + r(132, 258, 24, 4, '#f4f1e6', 0.5) + r(134, 254.500, 22, 3.500, '#a43c5a', 0.5) + p('M166 262V252H176V262z', '#e9e4d6') + l('M176 254C180 254 180 260 176 260', '#e9e4d6', 1.600)
      + l('M34 262V244L46 234', '#39485a', 2.400) + p('M40 228L54 236L49 243L36 235z', '#e7b04a') + (n ? glow(46, 244, 50, '#ffd98a', 0.8) : '')
      + l('M96 306V290M82 306H110', '#1a2036', 3) + p('M74 262C74 274 78 284 84 288H110C114 284 116 274 116 270H82z', '#2b3350') + p('M72 288H118V293H72z', '#39436a')
      + p('M222 306L226 282H250L254 306z', '#d8cfc2') + many(7, i => p(`M238 283C${232 + i * 2} 268 ${212 + i * 8} ${262 - (i % 3) * 7} ${208 + i * 10} ${246 + Math.abs(i - 3) * 5}C${222 + i * 6} ${252 + Math.abs(i - 3) * 3} ${236 + i} 266 238 283z`, i % 2 ? '#3f7d58' : '#5b9a68', n ? 0.8 : 1))
      + '§' + `<g class="steam">${l('M169 249C167 245 172 243 170 239M173.500 249C171.500 245 176.500 243 174.500 239', '#fff', 1.100, 0.55)}</g>` + `<g class="plane">${c(0, 84, 1.300, n ? '#ff6b6b' : '#fff') + (n ? c(6, 84, 0.800, '#fff') : l('M-34 84H-4', '#fff', 1.200, 0.5))}</g>` + who('office', sex, 326, 308, 1.38, n ? '#11183a' : '#2a3a4c', n ? 0.25 : 0.05);
  };
  // ---------- Retail worker: a shop aisle
  S.retail = (n, sex) => {
    const cols = ['#d8563f', '#e7b04a', '#3f8f78', '#2f66a3', '#a43c5a', '#7a58b0', '#5bb0c0', '#e88a4a', '#f1efe6'], shade = n ? 0.5 : 0;
    // one shelf bay drawn flat, then leaned into the aisle
    const bay = (w, seed) => r(0, 0, w, 210, n ? '#223048' : '#e9e4d8') + many(5, s => { let x = 3, t = '', i = seed + s * 31; while (x < w - 6) { const q = 6 + rnd(i) * 8, h = 15 + rnd(i + 5) * 15; if (x + q > w - 2) break; t += r(x.toFixed(1), (38 + s * 42 - h).toFixed(1), q.toFixed(1), h.toFixed(1), cols[Math.floor(rnd(i + 11) * 9)], rnd(i + 2) > 0.6 ? 3 : 1) + r(x.toFixed(1), (38 + s * 42 - h * 0.62).toFixed(1), q.toFixed(1), (h * 0.24).toFixed(1), '#fff', 0, 0.55); x += q + 1.5; i++; } return t + r(0, 38 + s * 42, w, 4, n ? '#3d5070' : '#b9a98f') + many(Math.floor(w / 16), k => r(4 + k * 16, 38.600 + s * 42, 8, 3, k % 3 ? '#fff' : '#ffd24a', 0.5)); });
    return box(0, 0, 402, 300, n ? [[0, '#141d36'], [1, '#2a3a5c']] : [[0, '#3f6f78'], [0.7, '#6b9a98'], [1, '#a9c3b4']])
      + many(3, i => l(`M${60 + i * 120} -80V${[50, 40, 46][i]}`, '#1a2636', 1.600) + p(`M${44 + i * 120} ${[62, 52, 58][i]}C${46 + i * 120} ${[50, 40, 46][i]} ${74 + i * 120} ${[50, 40, 46][i]} ${76 + i * 120} ${[62, 52, 58][i]}z`, '#1f2d40') + (i ? glow(60 + i * 120, [64, 54, 60][i], n ? 60 : 46, '#ffe2a0', n ? 0.7 : 0.4) : ''))
      + `<g transform="matrix(.5 .09 0 .62 232 146)">${bay(130, 5)}</g><g transform="matrix(.64 -.34 0 1.02 300 118)">${bay(170, 70)}</g>`
      + `<path d="M232 146L297 158L300 118L409 60V330H232z" fill="#0b1226" opacity="${shade}"/>` + l('M250 92V104M300 92V104', '#1a2636', 1.500) + r(240, 104, 70, 21, n ? '#d9a63f' : '#f2c14e', 4) + p('M267 121C260 121 259 111 265 110C268 109 269 111 271 111C273 111 275 109 278 110C284 111 282 121 276 121C273 121 273 120 271.500 120C270 120 270 121 267 121z', '#7c2f3b') + l('M271.500 110C271.500 107 273 106 275 106', '#3b5a2c', 1.800)
      + box(0, 292, 402, 582, [[0, n ? '#31415f' : '#d9cfb9'], [1, n ? '#0f1728' : '#8f8468']]) + many(5, i => l(`M${120 + i * 50} 292L${60 + i * 76} 340`, '#fff', 1, 0.16))
      // fruit stand
      + p('M16 300L10 252H206L200 300z', n ? '#7a5636' : '#a9774a') + many(3, i => l(`M12 ${262 + i * 13}H${204 - i}`, '#5a3c22', 1.300, 0.6)) + [[14, '#c8452f', '#e5675c'], [62, '#e88a2e', '#ffb057'], [110, '#6fa043', '#96c266'], [158, '#e3c21b', '#f7e26a']].map(([x, a, b]) => many(11, i => { const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i - [0, 5, 9][row]; return c(x + 5 + row * 4.500 + k * 9, 249 - row * 7.500, 5.200, a) + c(x + 3.500 + row * 4.500 + k * 9, 247 - row * 7.500, 1.700, b); }) + r(x + 11, 255, 22, 11, '#1f2d33', 1.500) + l(`M${x + 15} 260.500H${x + 29}`, '#f4f1e6', 1.600)).join('')
      + p('M4 222H212L204 204H14z', '#a43c5a') + many(5, i => p(`M${26 + i * 40} 204H${45 + i * 40}L${47 + i * 41} 222H${25 + i * 41}z`, '#f4f1e6')) + many(10, i => `<path d="M${4 + i * 20.800} 222a10.400 7 0 0 0 20.800 0z" fill="${i % 2 ? '#f4f1e6' : '#a43c5a'}"/>`) + l('M14 222V254M202 222V254', '#5a3c22', 3)
      + '§' + who('retail', sex, 300, 308, 1.38, n ? '#11183a' : '#2c4244', n ? 0.22 : 0.03);
  };
  // ---------- Free Spirit: a campfire on the coast
  S.spirit = (n, sex) => {
    const sky = n ? [[0, '#0a1030'], [0.55, '#27306a'], [1, '#7a5a8c']] : [[0, '#33628c'], [0.55, '#7aa2b8'], [1, '#f0cfa6']], sea = n ? [[0, '#3a4580'], [1, '#141c44']] : [[0, '#8fb8c0'], [1, '#2f7686']];
    return box(0, 0, 402, 250, sky) + (n ? stars(70, 190) + glow(322, 112, 96, '#f6e6c0', 0.6) + c(322, 112, 24, '#f6e6c0') + c(314, 106, 4, '#dcc8a0', 0.5) + c(330, 119, 6, '#dcc8a0', 0.4) : glow(322, 150, 120, '#fff0cc', 0.95) + c(322, 150, 23, '#fff6df') + e(250, 120, 44, 7, '#fff', 0.35) + e(380, 104, 40, 7, '#fff', 0.3))
      + box(0, 232, 402, 60, sea) + many(11, i => r(322 - 8 - (i % 3) * 7 - i * 1.500, 235 + i * 4.600, 16 + (i % 3) * 14 + i * 3, 1.500, n ? '#f6e6c0' : '#fff6df', 1, 0.75 - i * 0.045)) + many(9, i => r(20 + rnd(i) * 250, 238 + rnd(i + 4) * 40, 22 + rnd(i + 8) * 30, 1.200, '#fff', 1, 0.2))
      + p('M0 214C30 206 52 212 70 222C92 226 104 232 128 234H0z', n ? '#1a2250' : '#56788a') + p('M0 226C40 220 74 228 96 235H0z', n ? '#121a40' : '#3f6376')
      + p('M0 276C60 268 130 282 210 278C290 274 350 284 402 276V284C340 290 290 282 210 286C130 290 60 278 0 284z', '#fff', n ? 0.35 : 0.75) + box(0, 281, 402, 593, [[0, n ? '#6a5470' : '#ecd2a6'], [0.12, n ? '#4a3a56' : '#d9b887'], [1, n ? '#171024' : '#8f6f4a']])
      // tent
      + e(84, 306, 74, 4, '#05070f', 0.3) + p('M18 306L82 226L150 306z', n ? '#c0643c' : '#e0793f') + p('M82 226L150 306H122z', n ? '#8a4229' : '#b85a2c') + p('M82 232L56 306H104z', n ? '#ffd98a' : '#5a3322') + (n ? glow(81, 284, 52, '#ffd98a', 0.75) : '') + p('M82 232L56 306H68L84 250z', n ? '#e8894f' : '#f09a5c') + l('M82 226V218M18 306L8 310M150 306L160 310', '#3a2a22', 1.600)
      // fire, its logs and sparks
      + '§' + glow(206, 290, n ? 104 : 46, '#ff9a3c', n ? 0.8 : 0.5) + e(206, 307, 30, 4, '#05070f', 0.35) + many(7, i => e(180 + i * 8.800, 306 + (i % 2), 5, 3.400, n ? '#4b4358' : '#8a8078')) + l('M188 304L224 296M188 296L224 304', '#5a3826', 6) + `<g class="flame" transform="translate(206 302) scale(.86)">${p('M0 0C-14 -3 -18 -15 -11 -27C-9 -21 -7 -20 -5 -21C-9 -34 0 -42 4 -54C6 -43 17 -35 16 -19C16 -7 9 0 0 0z', '#f4571f') + p('M1 -1C-8 -3 -10 -11 -6 -19C-4 -16 -2 -15 -1 -16C-3 -25 3 -30 5 -37C7 -29 12 -23 11 -12C11 -5 6 -1 1 -1z', '#ffb52e') + p('M1 -2C-3 -4 -4 -9 -1 -13C1 -11 1 -11 2 -12C2 -17 4 -19 5 -22C7 -17 8 -12 7 -7C6 -4 4 -2 1 -2z', '#fff0a8')}</g>` + many(3, g => `<g class="spark k${g}">${many(4, j => { const i = g * 4 + j; return c((188 + rnd(i) * 40).toFixed(0), (212 + rnd(i + 3) * 50).toFixed(0), (0.8 + rnd(i + 6)).toFixed(1), '#ffc35a', 0.85); })}</g>`) + l('M238 306C244 300 256 300 262 304', '#5a3826', 7) + e(239, 305, 3.500, 4, '#c79a6a')
      + who('spirit', sex, 318, 308, 1.38, n ? '#1a1230' : '#33405a', n ? 0.18 : 0.04);
  };

  /* ---------- Putting one together ---------- */
  // the colour at the very top, by night and by day
  const TOPS = { police: ['#0b1230', '#33587f'], fire: ['#120d22', '#4a4152'], guard: ['#0b1526', '#162a3c'], paramedic: ['#0c1433', '#35648c'], nurse: ['#16263f', '#3d7482'], doctor: ['#101a30', '#38576b'], worker: ['#120f2c', '#3a6a94'], office: ['#0d1434', '#355f8c'], retail: ['#141d36', '#3f6f78'], spirit: ['#0a1030', '#33628c'] };
  const OUTSIDE = ['police', 'paramedic', 'worker', 'office', 'spirit'];
  // What washes over the still layer: the light before sunrise or at sunset, the colour theme, and dark mode by day
  function washes(id, phase, l, dark) {
    const out = [], k = OUTSIDE.includes(id) ? 1 : id === 'fire' || id === 'guard' ? 0 : 0.45, tint = l && (l.accent || TINTS[l.theme]);
    if (phase === 'dawn' && k) out.push(['#5a3a78', 0.22 * k]);
    if (phase === 'dusk' && k) out.push(['#d8694a', 0.13 * k]);
    if (tint) out.push([tint, 0.2]);
    if (dark && phase !== 'night' && phase !== 'dusk') out.push(['#0a0f20', 0.26]);
    return out;
  }
  const plainGrey = v => { const y = rgb(v).reduce((t, x, j) => t + x * [0.3, 0.59, 0.11][j], 0); return hex([y, y, y]); };
  const late = phase => phase === 'night' || phase === 'dusk' ? 1 : 0;
  const top = (id, phase, l, dark) => washes(id, phase, l, dark).reduce((col, [w, a]) => mix(col, w, a), l && l.theme === 'ink' && !l.accent ? plainGrey(TOPS[id][1 - late(phase)]) : TOPS[id][1 - late(phase)]);
  function layers(id, sex, phase, l, dark) {
    const n = late(phase); uid = 0; tag = `${id.slice(0, 2)}${n}`;
    const [still, live] = S[id](n, sex).split('§'), grey = l && l.theme === 'ink' && !l.accent;
    const shade = n ? '' : `<defs><radialGradient id="${tag}w" gradientUnits="userSpaceOnUse" cx="96" cy="146" r="190" gradientTransform="translate(0 66) scale(1 .55)"><stop offset="0" stop-color="#0a1428" stop-opacity="${id === 'fire' ? 0.28 : 0.4}"/><stop offset=".55" stop-color="#0a1428" stop-opacity="${id === 'fire' ? 0.16 : 0.27}"/><stop offset="1" stop-color="#0a1428" stop-opacity="0"/></radialGradient></defs><rect y="40" width="402" height="230" fill="url(#${tag}w)"/>`;   // behind the words by day, so white reads on them
    return { still: still + (grey ? '<rect y="0" width="402" height="874" fill="#777" style="mix-blend-mode:saturation"/>' : '') + washes(id, phase, l, dark).map(([w, a]) => r(0, 0, 402, 874, w, 0, a)).join('') + shade, bare: still + (grey ? '<rect y="0" width="402" height="874" fill="#777" style="mix-blend-mode:saturation"/>' : '') + washes(id, phase, l, dark).map(([w, a]) => r(0, 0, 402, 874, w, 0, a)).join(''), live, plain: still };
  }
  // The whole screen
  const full = (id, sex, phase, l, dark) => { const y = layers(id, sex, phase, l, dark); return `<svg class="dscene" viewBox="0 0 402 874">${y.still}</svg><svg class="dscene live" viewBox="0 0 402 340">${y.live}</svg>`; };
  // For the widgets and the pickers, which don't move
  function picture(id, sex, phase, wide, l, dark) {
    const y = layers(id, sex, phase, l, dark), col = top(id, phase, l, dark), [w, h, view] = wide ? [1092, 276, '-402 113 804 203'] : [510, 510, '80 12 322 322'];
    const spread = y.bare.replace(/<rect x="0" (y="[^"]*") width="402"/g, '<rect x="-420" $1 width="822"').replace(/<rect y="([^"]*)" width="402"/g, '<rect x="-420" y="$1" width="822"');
    return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}" preserveAspectRatio="xMaxYMid slice"><rect x="-420" y="-90" width="830" height="964" fill="${col}"/>${wide ? spread : y.still}${wide ? `<defs><linearGradient id="calm"><stop offset=".8" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><rect x="-420" y="-90" width="520" height="964" fill="url(#calm)"/>` : ''}${y.live}</svg>` };
  }
  const made = {};
  // One figure and what's round them, for the picker
  const tile = (id, sex) => made[id + sex] || (made[id + sex] = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="172" height="244" viewBox="${id === 'retail' ? 232 : id === 'paramedic' ? 234 : 256} 122 142 201">${(y => y.plain + y.live)(layers(id, sex, ['police', 'guard', 'fire', 'spirit'].includes(id) ? 'night' : 'day', null, false))}</svg>`));
  const stage = (id, sex, phase = 'day') => { const k = [id, sex, phase, 's'].join(); return made[k] || (made[k] = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="402" height="270" viewBox="0 62 402 270">${(y => y.plain + y.live)(layers(id, sex, phase, null, false))}</svg>`)); };
  return { full, top, picture, tile, stage };
})();
