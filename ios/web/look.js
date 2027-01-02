'use strict';
/* Appearance. Free: light or dark, First light and Simple, background colours and patterns, glow colours, and stilling the animations. The rest is Vigilia Plus.
   Free choices live in `ui`, paid ones in `look`. */
const P = (bg, surface, ink, muted, line, accent) => ({ bg, surface, ink, muted, line, accent });
const LOOKS = [
  { id: 'vigilia', name: 'Vigilia', light: P('#eef1f4', '#ffffff', '#141922', '#5a6371', '#d5dae2', '#1d5b8c'), dark: P('#0e1116', '#171b22', '#e6e9ef', '#97a0ae', '#2a303b', '#72aee3') },
  { id: 'evening', name: 'Evening', light: P('#f3eef2', '#fffdfe', '#231724', '#6d5b6c', '#e0d5de', '#8a3b6b'), dark: P('#17101a', '#211826', '#f0e6ee', '#a996a8', '#392c3f', '#e08bb8') },
  { id: 'midnight', name: 'Midnight', light: P('#eceef3', '#ffffff', '#0f1730', '#545e7a', '#d3d8e4', '#7d5a10'), dark: P('#070b18', '#0f1529', '#e8ebf5', '#8f9abb', '#222b47', '#e0b55a') },
  { id: 'cockcrow', name: 'Cockcrow', light: P('#f8efe9', '#fffdfb', '#2b1a16', '#755b53', '#ead9cf', '#ad4126'), dark: P('#1a1210', '#251a17', '#f6e9e3', '#b39b92', '#40302b', '#f08a66') },
  { id: 'morning', name: 'Morning', light: P('#eaf3f3', '#ffffff', '#0f2326', '#4d686b', '#cfe0e1', '#0e6a73'), dark: P('#0a1516', '#122123', '#e2f1f1', '#8fabad', '#22383a', '#5cc4cd') },
  { id: 'gum', name: 'Gum leaf', light: P('#eef2ea', '#fdfefb', '#1a2318', '#56664f', '#d6dfd0', '#3a6632'), dark: P('#0f150e', '#182017', '#e7efe3', '#97a891', '#2b3728', '#8fc27f') },
  { id: 'ink', name: 'Ink', light: P('#f4f4f2', '#ffffff', '#111111', '#5d5d5a', '#dcdcd8', '#111111'), dark: P('#000000', '#0f0f0f', '#f2f2f0', '#9a9a96', '#2c2c2a', '#f2f2f0') }
];
const ACCENTS = ['#1d5b8c', '#0e6a73', '#3a6632', '#96610a', '#ad4126', '#b8235a', '#6b42b8', '#5b6472'];
const SHAPES = [['soft', 'Soft'], ['square', 'Square'], ['round', 'Round'], ['minimal', 'Minimal']];
const SIZES = [['compact', 'Compact'], ['regular', 'Regular'], ['tall', 'Tall']];
const FONTS = [['signal', 'Signal'], ['system', 'San Francisco'], ['rounded', 'Rounded'], ['serif', 'New York'], ['mono', 'Mono']];
const ICONS = [['', 'Night'], ['Dawn', 'Dawn'], ['Day', 'Day'], ['Dusk', 'Dusk'], ['Ink', 'Ink']];
const PLAIN = { theme: 'vigilia', accent: '', photo: false, blur: 4, dim: 45, shape: 'soft', size: 'regular', font: 'signal', who: 'spirit', sex: 'm', form: 'rise', soar: 'stay', moving: false, weather: 'none', moves: 'slide', falls: 'notes', emoji: '🎉' };
const FORMS = [['meditate', 'Meditating'], ['rise', 'Arms open'], ['flame', 'Flame spirit'], ['bodyflame', 'Flame with a body']], SOARS = [['stay', 'Floating'], ['drift', 'Drifting about'], ['rise', 'Rising forever'], ['both', 'Both']];
const KEY_LOOK = 'look';
let look = { ...PLAIN };

const has = (list, v) => list.some(([k]) => k === v);
function cleanLook(o) {
  const n = { ...PLAIN };
  if (!o || typeof o !== 'object') return n;
  if (LOOKS.some(t => t.id === o.theme)) n.theme = o.theme;
  if (/^#[0-9a-f]{6}$/i.test(o.accent || '')) n.accent = o.accent.toLowerCase();
  n.photo = o.photo === true;
  if (o.blur >= 0 && o.blur <= 20) n.blur = Math.round(o.blur);
  if (o.dim >= 0 && o.dim <= 85) n.dim = Math.round(o.dim);
  if (has(SHAPES, o.shape)) n.shape = o.shape;
  if (has(SIZES, o.size)) n.size = o.size;
  if (has(FONTS, o.font)) n.font = o.font;
  if (Object.keys(Figures.names).includes(o.who)) n.who = o.who;
  if (o.sex === 'f' || o.sex === 'm') n.sex = o.sex;
  if (has(FORMS, o.form)) n.form = o.form;
  if (has(SOARS, o.soar)) n.soar = o.soar;
  n.moving = o.moving === true;
  if (has(WEATHER, o.weather)) n.weather = o.weather;
  if (has(MOVES, o.moves)) n.moves = o.moves;
  if (has(FALLS, o.falls)) n.falls = o.falls;
  if (typeof o.emoji === 'string' && o.emoji.trim()) n.emoji = oneEmoji(o.emoji);
  return n;
}
function loadLook() {
  let kept = null;
  try { kept = JSON.parse(Native.get(KEY_LOOK) || 'null'); look = cleanLook(kept); } catch (_) { look = { ...PLAIN }; }
  if (kept && kept.theme === 'philosophical') { ui.home = 'philosophical'; saveUI(); Native.set(KEY_LOOK, JSON.stringify(look)); }   // it was a colour theme before it became a look of its own
}
// People without Plus can try anything under Appearance; it goes back when they leave.
const shownLook = () => (Native.plus || currentView() === 'look') ? look : PLAIN;
let trying = false;   // one of the Plus looks, being tried on without Plus
const shownHome = () => currentView() === 'look' && trying ? trying : PAID_HOMES.includes(ui.home) && !Native.plus ? 'first' : ui.home;
const isScene = () => shownHome() === 'philosophical', hasFigure = () => FIGURE_HOMES.includes(shownHome());
const isDark = () => ui.theme === 'dark' || (ui.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = rgb(h).map(v => v / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Nudges a colour towards the text colour until it can be read on the background
function readable(c, on, ink, want = 4.5) {
  let out = c;
  for (let i = 1; i <= 20 && contrast(out, on) < want; i++) { const a = rgb(c), b = rgb(ink), k = i / 20; out = hex(a.map((v, j) => v + (b[j] - v) * k)); }
  return out;
}
function palette(l = shownLook(), dark = isDark()) {
  const p = { ...LOOKS.find(t => t.id === l.theme)[dark ? 'dark' : 'light'] };
  if (l.accent) p.accent = readable(l.accent, p.surface, p.ink);
  p.accentInk = contrast(p.accent, '#ffffff') >= 4.5 ? '#ffffff' : '#0c1018';
  return p;
}
function applyLook() {
  const l = shownLook(), root = document.documentElement, p = palette(l);
  root.dataset.appTheme = isDark() ? 'dark' : 'light';
  for (const [k, v] of [['bg', p.bg], ['surface', p.surface], ['ink', p.ink], ['muted', p.muted], ['line', p.line], ['accent', p.accent], ['accent-ink', p.accentInk]]) root.style.setProperty('--' + k, v);
  root.style.setProperty('--page', p.bg); root.style.setProperty('--card', p.surface);
  root.dataset.shape = l.shape; root.dataset.size = l.size; root.dataset.font = hasFigure() && l.font === 'signal' ? 'sage' : l.font;
  const g = ui.glow.shared; root.style.setProperty('--gs', g && g !== 'auto' ? g : 'var(--good)'); root.toggleAttribute('data-noglow', g === '');
  const photo = backKind(l) === 'photo';
  root.classList.toggle('has-photo', photo);
  const el = $('#photo');
  el.style.backgroundImage = photo ? `url("photo.jpg?v=${Native.photo}")` : '';
  el.style.filter = photo && l.blur ? `blur(${l.blur}px)` : '';
  $('#photo-dim').style.opacity = photo ? l.dim / 100 : 0;
  renderBack();
  sendRoster();   // the widgets wear the same look
}
function saveLook() { if (worn) saveOwn(); else if (Native.plus) Native.set(KEY_LOOK, JSON.stringify(look)); }

const GLOWS = ['#1c9a5b', '#e0a21b', '#ef7d3c', '#e0457b', '#9b5de5', '#4a7dff', '#19b5c4', '#f4f1e6'];
const GLOW_DAYS = [['shared', 'Shared', 'Days you’re both off'], ['off', 'Days off', 'Your own rest days'], ['leave', 'Leave', 'Any leave you’ve booked'], ['today', 'Today', 'The day it is now']];
let glowDay = 'shared';
const glowColour = kind => { const g = ui.glow[kind]; return g === 'auto' ? 'var(--good)' : g; };
// The colour a day glows in, if it does. A shared day off counts first, then today, leave, and your own days off
function glowOf(key, val, shared) {
  const t = val && val !== 'off' ? typeById(val) : null;
  return shared && glowColour('shared') || key === todayKey() && glowColour('today') || t && t.leave && glowColour('leave') || isOff(val) && glowColour('off') || '';
}
const lockTag = () => Native.plus ? '' : `<span class="plustag">${LOCK}Plus</span>`;
function viewLook() {
  const dark = isDark(), base = LOOKS.find(t => t.id === look.theme)[dark ? 'dark' : 'light'], kind = backKind(look), ink = patternInk(document.documentElement.dataset.over || 'dark');
  const pick = (key, list) => `<div class="picks" role="group">${list.map(([v, l]) => `<button type="button" class="chip" data-action="look-set" data-k="${key}" data-v="${v}" aria-pressed="${look[key] === v}">${l}</button>`).join('')}</div>`;
  const bg = ui.bg, g = ui.glow[glowDay], gr = bg.grad, sky = { first: 'The sky', simple: 'Plain', philosophical: 'The summit', duty: 'The scene' }[shownHome()] || 'The scene';
  const backs = [['look', sky], ['colour', 'Colour'], ['gradient', 'Gradient'], ['photo', 'Photo']], on = ['photo', 'colour', 'gradient'].includes(kind) ? kind : 'look';
  const swatchPattern = id => { if (id === 'none') return ''; const u = id === 'mandala' ? mandalaSVG(ink) : patternTile(id, ink).svg, t = id === 'mandala' ? null : patternTile(id, ink), z = { stars: 0.34, contours: 0.3, shapes: 0.42, waves: 0.42, flower: 0.6, moons: 0.42, lotus: 0.44, soul: 0.32 }[id]; return ` style="background-image:url(&quot;${short(uri(u))}&quot;);background-size:${t ? `${t.w * z}px ${t.h * z}px` : '92px 92px'}"`; };
  const shut = plainCopy(), tabs = {   // a screen or so each
    look: () => `${whoseLook()}
    <section class="card"><h3 class="h sm">Look</h3>${homePicker()}${{ photo: '<p class="hint">Your background photo takes the place of the sky.</p>', colour: '<p class="hint">Your background colour takes the place of the sky.</p>', gradient: '<p class="hint">Your gradient takes the place of the sky.</p>' }[kind] || ''}</section>
    ${hasFigure() ? figureCard() : shownHome() === 'spiritual' ? soulCard() : ''}
    <section class="card"><div class="sechead"><h3 class="h sm">App icon</h3>${lockTag()}</div>
      <div class="icons">${ICONS.map(([v, l]) => `<button type="button" class="icon" data-action="look-icon" data-v="${v}" aria-pressed="${Native.icon === v}"><img src="icons/${v || 'Night'}.png" alt="" width="58" height="58"><span>${l}</span></button>`).join('')}</div>
    </section>`,
    colours: () => `
    <section class="card"><div class="sechead wrap"><h3 class="h sm">Light or dark</h3>
      <span class="segmented" role="group" aria-label="Light or dark">${THEMES.map(([v, l]) => `<button type="button" data-action="theme" data-v="${v}" aria-pressed="${ui.theme === v}">${l}</button>`).join('')}</span></div></section>
    ${tonesCard()}
    <section class="card"><div class="sechead"><h3 class="h sm">Colour theme</h3>${lockTag()}</div>
      <div class="themes">${LOOKS.map(t => { const c = t[dark ? 'dark' : 'light']; return `<button type="button" class="theme" data-action="look-theme" data-v="${t.id}" aria-pressed="${look.theme === t.id}" style="background:${c.bg};color:${c.ink};border-color:${c.line}">
        <span class="dots"><i style="background:${c.surface};border-color:${c.line}"></i><i style="background:${c.accent}"></i><i style="background:${c.ink}"></i></span>${t.name}</button>`; }).join('')}</div>
      <span class="lbl">Accent colour</span>
      ${colourPicker('accent', look.accent, { first: ['Suggested', ACCENTS.filter(c => c !== base.accent).map(c => [c, c, `Accent ${c}`])], lead: [['', base.accent, 'Theme colour']], fallback: base.accent, act: 'look-accent', own: ['look-accent', 'Your own accent colour'] })}</section>`,
    background: () => `
    <section class="card"><h3 class="h sm">Background</h3>
      <div class="picks" role="group" aria-label="Background">${backs.map(([v, l]) => `<button type="button" class="chip" data-action="bg-mode" data-v="${v}" aria-pressed="${on === v}">${v === 'photo' && !Native.plus ? LOCK : ''}${l}</button>`).join('')}</div>
      ${on === 'colour' ? colourPicker('ground', bg.colour, { first: ['Suggested', GROUNDS.map((c, i) => [c, c, `Background colour ${i + 1}`])], act: 'bg-colour', own: ['look-ground', 'Your own background colour'] }) : ''}
      ${on === 'gradient' ? `<div class="grads" role="group" aria-label="Ready-made gradients">${GRADIENTS.map(([v, l, cols]) => `<button type="button" class="pattern" data-action="grad-set" data-v="${v}" aria-pressed="${cols.join() === gr.cols.join()}"><i style="background:${Gradient.fill(cols)}"></i><span>${l}</span></button>`).join('')}</div>
      <span class="lbl">Your own colours</span><div class="picks" role="group" aria-label="Which colour">${['Top', 'Middle', 'Bottom'].map((l, i) => `<button type="button" class="chip" data-action="grad-at" data-v="${i}" aria-pressed="${gradAt === i}"><i class="gdot" style="background:${gr.cols[i]}"></i>${l}</button>`).join('')}</div>
      ${colourPicker('grad', gr.cols[gradAt], { act: 'grad-colour', own: ['look-grad', 'Your own gradient colour'] })}
      <span class="lbl">Movement</span><div class="picks" role="group" aria-label="Movement">${GRAD_MOVES.map(([v, l]) => `<button type="button" class="chip" data-action="grad-move" data-v="${v}" aria-pressed="${gr.move === v}">${l}</button>`).join('')}</div>` : ''}
      ${on === 'photo' ? `<div class="slide"><label for="look-blur">Blur</label><input type="range" id="look-blur" min="0" max="20" value="${look.blur}"></div>
        <div class="slide"><label for="look-dim">Fade</label><input type="range" id="look-dim" min="0" max="85" value="${look.dim}"></div>
        <div class="tools"><button type="button" class="btn sm" data-action="look-photo">Change photo</button><button type="button" class="btn sm danger" data-action="look-photo-clear">Remove photo</button></div>` : ''}
      <span class="lbl">Pattern</span>
      <div class="patterns" role="group" aria-label="Pattern">${PATTERNS.map(([v, l]) => `<button type="button" class="pattern" data-action="bg-pattern" data-v="${v}" aria-pressed="${bg.pattern === v}"><i${swatchPattern(v)}></i><span>${l}</span></button>`).join('')}</div>
      ${bg.pattern === 'none' ? '' : `<div class="picks" role="group" aria-label="How strong the pattern is">${STRENGTHS.map(([v, l]) => `<button type="button" class="chip" data-action="bg-strength" data-v="${v}" aria-pressed="${bg.strength === v}">${l}</button>`).join('')}</div>
      <div class="sechead"><span class="grow" id="moving-lab"><strong>Moving pattern</strong> ${lockTag()}</span><button type="button" class="switch" role="switch" aria-checked="${look.moving}" aria-labelledby="moving-lab" data-action="look-flip" data-k="moving"><span></span></button></div>`}</section>`,
    motion: () => `
    <section class="card"><h3 class="h sm">Motion</h3>
      <div class="sechead wrap"><span>Liveliness</span><span class="segmented" role="group" aria-label="Liveliness">${PACES.map(([v, l]) => `<button type="button" data-action="pace" data-v="${v}" aria-pressed="${shownPace() === v}">${v === 'lively' && !Native.plus ? LOCK : ''}${l}</button>`).join('')}</span></div>
      ${reduceMotion() ? '<p class="hint">Reduce Motion is on in your iPhone’s Settings, so Vigilia keeps still.</p>' : ''}
      <span class="lbl">Weather ${lockTag()}</span>${pick('weather', WEATHER)}
      <span class="lbl">Changing month or screen ${lockTag()}</span>${pick('moves', MOVES)}
      <span class="lbl">What falls on payday ${lockTag()}</span>${pick('falls', FALLS)}
      ${look.falls === 'emoji' ? `<div class="field"><label for="look-emoji">Your emoji</label><input class="input auto" id="look-emoji" data-swap maxlength="12" autocomplete="off" value="${esc(look.emoji)}"></div>` : ''}
      <div><button type="button" class="btn sm" data-action="pay-play">See it fall</button></div></section>`,
    calendar: () => `
    <section class="card"><div class="sechead"><h3 class="h sm">Calendar</h3>${lockTag()}</div>
      <span class="lbl">Day squares</span>${pick('shape', SHAPES)}
      <span class="lbl">Size</span>${pick('size', SIZES)}
      <span class="lbl">Lettering</span>${pick('font', FONTS)}</section>
    <section class="card"><h3 class="h sm">Glow</h3>
      <div class="picks" role="group" aria-label="Which days glow">${GLOW_DAYS.map(([v, l]) => `<button type="button" class="chip" data-action="glow-day" data-v="${v}" aria-pressed="${glowDay === v}">${ui.glow[v] ? `<i class="gdot" style="background:${ui.glow[v] === 'auto' ? 'var(--good)' : ui.glow[v]}"></i>` : ''}${l}</button>`).join('')}</div>
      <p class="hint">${GLOW_DAYS.find(([v]) => v === glowDay)[2]}${glowDay === 'shared' && !Native.plus ? '. Needs a second person, with Vigilia Plus' : ''}. Payday’s glow is in Setup, under Payday.</p>
      ${colourPicker('glow', g, { first: ['Suggested', GLOWS.map((c, i) => [i === 0 && glowDay === 'shared' ? 'auto' : c, i === 0 && glowDay === 'shared' ? 'var(--good)' : c, `Glow colour ${i + 1}`])], lead: [['', '', 'No glow']], fallback: '#1c9a5b', act: 'glow-colour', own: ['look-glow', 'Your own glow colour'] })}</section>`,
    themes: () => themesCard()
  };
  return `${backBar('setup', 'Setup', 'Appearance', '<button type="button" class="btn sm" data-action="look-reset">Reset</button>')}
    ${tipCard('look')}
    ${shut ? '' : pinned()}
    ${shut ? whoseLook() : `${Native.plus ? '' : `<section class="card unlock tight"><p>Try anything here. What’s marked Plus stays once you unlock Vigilia Plus; the rest is yours to keep.</p>
      <div><button type="button" class="btn primary" data-action="plus" data-why="look">${LOCK} Unlock with Vigilia Plus</button></div></section>`}${tabs[lookTab]()}`}`;
}
const LOOK_TABS = [['look', 'Look'], ['colours', 'Colours'], ['background', 'Background'], ['motion', 'Motion'], ['calendar', 'Calendar'], ['themes', 'Themes']];
let lookTab = 'look';
// Another tab. If the page has been scrolled, it starts again from just under the preview
function lookTabTo(v) {
  if (!LOOK_TABS.some(([x]) => x === v)) return;
  lookTab = v; Native.send({ t: 'tick' });
  const stuck = !!$('#pin.stuck'); render(); window.scrollTo({ top: stuck ? pinRest() : 0 });
  const b = $(`.looktabs [data-v="${v}"]`); if (b) b.focus({ preventScroll: true });
}
// How far down the page the preview comes to rest against the top
const pinRest = () => { const h = $('#main > .backbar'); return h ? Math.max(0, Math.round(h.getBoundingClientRect().bottom + window.scrollY + 12 - $('header.top').offsetHeight + 4)) : 0; }
// Spiritual: which figure, and how it moves
function soulCard() {
  const row = (k, list) => `<div class="picks" role="group">${list.map(([v, l]) => `<button type="button" class="chip" data-action="look-set" data-k="${k}" data-v="${v}" aria-pressed="${look[k] === v}">${l}</button>`).join('')}</div>`;
  return `<section class="card"><div class="sechead"><h3 class="h sm">Your figure</h3>${look.form === 'flame' ? '' : `<span class="segmented" role="group" aria-label="Female or male">${[['f', 'Female'], ['m', 'Male']].map(([v, l]) => `<button type="button" data-action="look-set" data-k="sex" data-v="${v}" aria-pressed="${look.sex === v}">${l}</button>`).join('')}</span>`}</div>
      ${row('form', FORMS)}<span class="lbl">How it moves</span>${row('soar', SOARS)}</section>`;
}
let gradAt = 0;
// Pinned to the top while you scroll: the whole screen in small, and a few days at full size
function previewHTML() {
  const l = shownLook(), kind = backKind(l), pid = meId(), W = Math.min(640, innerWidth), k = 112 / W, pay = state.settings.pay ? payLook(state.settings.pay) : payLook(cleanPay({ every: 7, date: todayKey() }));
  const mineT = t => t.id ? { ...t, color: colourOf(t) } : t, T = (label, color, start, leave) => ({ name: label, label, color, start, rules: [], leave }), work = state.types.filter(t => !t.off), demo = [T('D', '#2563c9', '07:00'), T('A', '#d9911a', '14:00'), T('N', '#6b42b8', '21:00')];
  let al = state.types.find(t => t.leave) || T('AL', '#1f8a52', '', true);
  const w = [0, 1, 2].map(i => (work[i] && mineT(work[i])) || demo.find(x => !work.some(y => y.color === x.color || labelOf(y) === x.label) && (demo.indexOf(x) >= i)) || demo[i]), at = lookTab === 'colours' && toneType();
  if (at && at.leave) al = at; else if (at && !w.some(x => x.id === at.id)) w[1] = mineT(at);   // the shift whose colour is being picked is always in view
  al = mineT(al);
  const cell = (d, t, o = {}) => { const lab = t ? labelOf(t) : '', st = t && t.start ? fmtTime(t.start) : ''; return `<div class="cell${t ? ' filled' : ' isoff'}${o.today ? ' today' : ''}${o.shared ? ' shared' : ''}${o.glow ? ' glow' : ''}${o.pay ? pay.cls : ''}" style="${t ? `--c:${safeColor(t.color)};--t:${textOn(t.color)};` : ''}${o.glow ? `--g:${o.glow};` : ''}${o.pay ? pay.style : ''}">${o.pay ? pay.mark : ''}<span class="dtop"><span class="dnum">${d}</span></span><span class="lab${lab.length >= 4 ? ' long' : ''}">${esc(lab)}</span><span class="tm">${st || (o.shared ? SHARED_MARK : '')}</span></div>`; };
  const off = glowColour('off');
  const days = [cell(5, w[0]), cell(6, w[1], { today: true, glow: glowColour('today') }), cell(7, w[2]), cell(8, null, { shared: true, glow: glowColour('shared') }), cell(9, null, { glow: off }), cell(10, al, { glow: glowColour('leave') }), cell(11, w[0], { pay: true, glow: pay.glow }), cell(12, null, { glow: off })];
  const month = Array.from({ length: 28 }, (_, i) => { const x = [0, 0, 1, 1, 2, 2, 9, 9, 9, 9][i % 10]; return i === 17 ? cell(i + 1, al, { glow: glowColour('leave') }) : cell(i + 1, x === 9 ? null : w[x], { today: i === 5, pay: i === 10, glow: x === 9 ? off : '' }); }).join('');
  const layer = (id, more = '') => `<div class="pvlayer ${id}" style="${more}">${$('#' + id).innerHTML}</div>`, pic = $('#photo').style;
  return `<div class="pvphone${kind === 'gradient' ? '' : ' still'}" aria-hidden="true"><div class="pvin" style="width:${W}px;height:${Math.round(186 / k)}px;transform:scale(${k.toFixed(4)})">
      <div class="pvback">${kind === 'photo' ? `<div class="pvlayer" style="background:center/cover ${pic.backgroundImage.replace(/"/g, '&quot;')};filter:${pic.filter}"></div><div class="pvlayer" style="background:var(--page);opacity:${$('#photo-dim').style.opacity}"></div>` : ''}${layer('sky', `background:${$('#sky').style.background}`)}${layer('pat')}${layer('fx')}</div>
      <div class="pvwords"><b>On now</b><strong>${esc(w[0].name.length > 1 ? w[0].name : 'Day')}</strong></div>
      <div class="board"><div class="grid">${month}</div></div></div></div>
    <div class="pvside"><div class="pvhead"><strong>Preview</strong><button type="button" class="tourlink" data-action="pv-fold" aria-expanded="${!ui.pvSmall}">${ui.pvSmall ? 'Bigger' : 'Smaller'}</button></div>
      <div class="pvgrid" role="img" aria-label="Preview of your calendar">${days.join('')}</div></div>`;
}
const pinned = () => `<div class="pin${ui.pvSmall ? ' small' : ''}" id="pin"><div class="pv" id="pv"></div>
    <div class="looktabs" role="tablist" aria-label="Appearance">${LOOK_TABS.map(([v, l]) => `<button type="button" role="tab" data-action="look-tab" data-v="${v}" aria-selected="${lookTab === v}">${l}</button>`).join('')}</div></div>`;
let pvWait = 0;
function drawPreview() { const el = $('#pv'); if (el) el.innerHTML = previewHTML(); }
const previewSoon = () => { if (!pvWait) pvWait = requestAnimationFrame(() => { pvWait = 0; drawPreview(); }); };
// Plays a way of changing month on the little calendar
function playMove(v, box) {
  const mv = moveFrames(v, 1, 'none'); if (!box || !mv || stillness()) return;
  box.animate(mv.out, { duration: mv.ms[0] * 1.6, easing: 'ease-in', fill: 'forwards' }).onfinish = e => { box.animate(mv.in, { duration: mv.ms[1] * 1.4, easing: mv.ease }); e.target.cancel(); };
}
/* ---------- Text size ---------- */
// Follows the size picked in the iPhone's own settings. The calendar's squares and the bars have less room to grow, so they're held back in app.css
function textSize() { const v = Math.min(1.7, Math.max(0.85, Native.text || 1)); document.documentElement.style.setProperty('--tsr', v); document.documentElement.toggleAttribute('data-big', v > 1.25); }
async function lookAction(a, el) {
  const v = el.dataset.v;
  if (a === 'look-theme') { look.theme = v; look.accent = ''; }
  else if (a === 'look-accent') look.accent = v;
  else if (a === 'look-set') look[el.dataset.k] = v;
  else if (a === 'look-tone') { if (v !== undefined) { toneAtType = v; delete pickedSet.tone; render(); return; } setTone(el.dataset.c, true); }
  else if (a === 'look-flip') look[el.dataset.k] = !look[el.dataset.k];
  else if (a === 'look-reset') { look = { ...PLAIN }; trying = false; if (PAID_HOMES.includes(ui.home)) ui.home = 'first'; ui.bg = copyOf(FREE.bg); ui.glow = { ...FREE.glow }; ui.pace = 'calm'; tones = {}; saveUI(); Native.send({ t: 'tick' }); if (Native.plus && Native.icon) setIcon(''); }
  else if (a === 'look-photo') { needPlus('look', choosePhoto); return; }
  else if (a === 'look-photo-clear') { look.photo = false; Native.photo = 0; Native.send({ t: 'photo-clear' }); }
  else if (a === 'look-icon') { needPlus('look', () => setIcon(v)); return; }
  saveLook(); applyLook(); render();
  if (a === 'look-set' && el.dataset.k === 'moves') document.querySelectorAll('#pv :is(.pvgrid, .grid)').forEach(g => playMove(v, g));
}
async function choosePhoto() {
  let v = 0;
  try { v = await Native.call({ t: 'photo' }); } catch (_) { v = 0; }
  if (v > 0) { Native.photo = v; look.photo = true; saveLook(); applyLook(); if (currentView() === 'look') render(); }
  else if (v < 0) showToast('That photo couldn’t be opened', false);
}
async function setIcon(v) {
  let ok = false;
  try { ok = await Native.call({ t: 'icon', name: v }) === true; } catch (_) { /* unchanged */ }
  if (ok) { Native.icon = v; if (currentView() === 'look') render(); }
}
// Free choices: they're kept straight away
function freeAction(a, el) {
  const v = el.dataset.v;
  if (a === 'bg-mode') {
    if (v === 'photo') { if (Native.plus && Native.photo > 0) { look.photo = true; saveLook(); } else { needPlus('look', choosePhoto); return; } }
    else { look.photo = false; saveLook(); ui.bg.mode = v; }
  }
  else if (a === 'bg-colour') ui.bg.colour = v;
  else if (a === 'grad-set') ui.bg.grad.cols = [...GRADIENTS.find(([x]) => x === v)[2]];
  else if (a === 'grad-move') ui.bg.grad.move = v;
  else if (a === 'grad-at') { gradAt = +v; delete pickedSet.grad; render(); return; }
  else if (a === 'grad-colour') ui.bg.grad.cols[gradAt] = v;
  else if (a === 'bg-pattern') ui.bg.pattern = v;
  else if (a === 'bg-strength') ui.bg.strength = +v;
  else if (a === 'glow-day') { glowDay = v; delete pickedSet.glow; render(); return; }
  else if (a === 'glow-colour') ui.glow[glowDay] = v;
  else if (a === 'pace') ui.pace = v;
  Native.send({ t: 'tick' }); saveUI(); applyLook(); render();
}
// Your own colours, and the sliders. The page isn't redrawn while one is open: iOS closes its colour panel if the box it belongs to is replaced.
function lookInput(t, done) {
  const v = t.value;
  if (t.id === 'look-accent') look.accent = v.toLowerCase();
  if (t.id === 'look-ground') ui.bg.colour = v.toLowerCase();
  if (t.id === 'look-glow') ui.glow[glowDay] = v.toLowerCase();
  if (t.id === 'look-grad') ui.bg.grad.cols[gradAt] = v.toLowerCase();
  if (t.id === 'look-tone') setTone(v.toLowerCase(), done);
  if (t.id === 'look-blur') look.blur = +v;
  if (t.id === 'look-dim') look.dim = +v;
  if (t.id === 'look-emoji') { const e = oneEmoji(v); if (e) { look.emoji = e; if (t.value !== e) t.value = e; saveLook(); } if (!done) return; }
  if (t.type === 'color') pickedOwn(t);
  applyLook(); previewSoon();
  if (done) { saveLook(); saveUI(); }
}
// Shows the person's own colour as the one that's picked, without redrawing
// If Apple's colour panel didn't come up, the box keeps the focus and iOS ignores every later tap on it. Letting go first gives the tap another go
document.addEventListener('pointerdown', e => { if (e.target.type === 'color' && document.activeElement === e.target) e.target.blur(); }, true);
function pickedOwn(input) {
  const own = input.parentElement;
  own.parentElement.querySelectorAll('.swatch').forEach(s => s.setAttribute('aria-pressed', String(s === own)));
  own.style.setProperty('--own', input.value);
}
