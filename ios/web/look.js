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
const PLAIN = { theme: 'vigilia', accent: '', photo: false, blur: 4, dim: 45, shape: 'soft', size: 'regular', font: 'signal', who: 'spirit', sex: 'm', moving: false, weather: 'none', moves: 'slide', falls: 'notes', emoji: '🎉' };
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
// People without Plus can try anything on the Customise screen; it goes back when they leave.
const shownLook = () => (Native.plus || currentView() === 'look') ? look : PLAIN;
let trying = false;   // Philosophical, being tried on without Plus
const shownHome = () => currentView() === 'look' && trying ? 'philosophical' : ui.home === 'philosophical' && !Native.plus ? 'first' : ui.home;
const isScene = () => shownHome() === 'philosophical';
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
  root.dataset.shape = l.shape; root.dataset.size = l.size; root.dataset.font = isScene() && l.font === 'signal' ? 'sage' : l.font;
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
function saveLook() { if (Native.plus) Native.set(KEY_LOOK, JSON.stringify(look)); }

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
const swatchRow = (act, list, on, custom, id, label) => `<div class="swatches">${list.map(([v, bg, name]) => `<button type="button" class="swatch${bg ? '' : ' noswatch'}" data-action="${act}" data-v="${v}" ${bg ? `style="background:${bg}"` : ''} aria-label="${name}" aria-pressed="${on === v}"></button>`).join('')}
        <span class="swatch custom" aria-pressed="${!!custom}"><input type="color" id="${id}" value="${custom || '#4a7dff'}" aria-label="${label}"></span></div>`;
function viewLook() {
  const dark = isDark(), base = LOOKS.find(t => t.id === look.theme)[dark ? 'dark' : 'light'], kind = backKind(look), ink = patternInk(document.documentElement.dataset.over || 'dark');
  const pick = (key, list) => `<div class="picks" role="group">${list.map(([v, l]) => `<button type="button" class="chip" data-action="look-set" data-k="${key}" data-v="${v}" aria-pressed="${look[key] === v}">${l}</button>`).join('')}</div>`;
  const custom = look.accent && !ACCENTS.includes(look.accent) ? look.accent : '', bg = ui.bg, g = ui.glow[glowDay];
  const backs = [['look', { first: 'The sky', simple: 'Plain', philosophical: 'The summit' }[shownHome()]], ['colour', 'Colour'], ['photo', 'Photo']], on = kind === 'photo' ? 'photo' : kind === 'colour' ? 'colour' : 'look';
  const swatchPattern = id => { if (id === 'none') return ''; const u = id === 'mandala' ? mandalaSVG(ink) : patternTile(id, ink).svg, t = id === 'mandala' ? null : patternTile(id, ink), z = { stars: 0.34, contours: 0.3, shapes: 0.42, waves: 0.42, flower: 0.6, moons: 0.42, lotus: 0.44, soul: 0.32 }[id]; return ` style="background-image:url(&quot;${uri(u)}&quot;);background-size:${t ? `${t.w * z}px ${t.h * z}px` : '92px 92px'}"`; };
  return `<div class="backbar"><a class="iconbtn" href="#setup" aria-label="Back to Setup">${ICON_PREV}</a><h2 class="h">Customise</h2>
      <button type="button" class="btn sm" data-action="look-reset">Reset</button></div>
    ${tipCard('look')}
    ${lookSample()}
    ${Native.plus ? '' : `<section class="card unlock tight"><p>Try anything here. What’s marked Plus stays once you unlock Vigilia Plus; the rest is yours to keep.</p>
      <div><button type="button" class="btn primary" data-action="plus" data-why="look">${LOCK} Unlock with Vigilia Plus</button></div></section>`}
    <section class="card"><h3 class="h sm">Look</h3>${homePicker()}</section>
    ${isScene() ? figureCard() : ''}
    <section class="card"><div class="sechead"><h3 class="h sm">Colours</h3>${lockTag()}</div>
      <div class="themes">${LOOKS.map(t => { const c = t[dark ? 'dark' : 'light']; return `<button type="button" class="theme" data-action="look-theme" data-v="${t.id}" aria-pressed="${look.theme === t.id}" style="background:${c.bg};color:${c.ink};border-color:${c.line}">
        <span class="dots"><i style="background:${c.surface};border-color:${c.line}"></i><i style="background:${c.accent}"></i><i style="background:${c.ink}"></i></span>${t.name}</button>`; }).join('')}</div>
      <span class="lbl">Accent colour</span>
      ${swatchRow('look-accent', [['', base.accent, 'Theme colour'], ...ACCENTS.filter(c => c !== base.accent).map(c => [c, c, `Accent ${c}`])], look.accent, custom, 'look-accent', 'Your own accent colour')}</section>
    <section class="card"><h3 class="h sm">Background</h3>
      <div class="picks" role="group" aria-label="Background">${backs.map(([v, l]) => `<button type="button" class="chip" data-action="bg-mode" data-v="${v}" aria-pressed="${on === v}">${v === 'photo' && !Native.plus ? LOCK : ''}${l}</button>`).join('')}</div>
      ${on === 'colour' ? swatchRow('bg-colour', GROUNDS.map((c, i) => [c, c, `Background colour ${i + 1}`]), bg.colour, GROUNDS.includes(bg.colour) ? '' : bg.colour, 'look-ground', 'Your own background colour') : ''}
      ${on === 'photo' ? `<div class="slide"><label for="look-blur">Blur</label><input type="range" id="look-blur" min="0" max="20" value="${look.blur}"></div>
        <div class="slide"><label for="look-dim">Fade</label><input type="range" id="look-dim" min="0" max="85" value="${look.dim}"></div>
        <div class="tools"><button type="button" class="btn sm" data-action="look-photo">Change photo</button><button type="button" class="btn sm danger" data-action="look-photo-clear">Remove photo</button></div>` : ''}
      <span class="lbl">Pattern</span>
      <div class="patterns" role="group" aria-label="Pattern">${PATTERNS.map(([v, l]) => `<button type="button" class="pattern" data-action="bg-pattern" data-v="${v}" aria-pressed="${bg.pattern === v}"><i${swatchPattern(v)}></i><span>${l}</span></button>`).join('')}</div>
      ${bg.pattern === 'none' ? '' : `<div class="picks" role="group" aria-label="How strong the pattern is">${STRENGTHS.map(([v, l]) => `<button type="button" class="chip" data-action="bg-strength" data-v="${v}" aria-pressed="${bg.strength === v}">${l}</button>`).join('')}</div>
      <div class="sechead"><span class="grow" id="moving-lab"><strong>Moving pattern</strong> ${lockTag()}</span><button type="button" class="switch" role="switch" aria-checked="${look.moving}" aria-labelledby="moving-lab" data-action="look-flip" data-k="moving"><span></span></button></div>`}</section>
    <section class="card"><h3 class="h sm">Glow</h3>
      <div class="picks" role="group" aria-label="Which days glow">${GLOW_DAYS.map(([v, l]) => `<button type="button" class="chip" data-action="glow-day" data-v="${v}" aria-pressed="${glowDay === v}">${ui.glow[v] ? `<i class="gdot" style="background:${ui.glow[v] === 'auto' ? 'var(--good)' : ui.glow[v]}"></i>` : ''}${l}</button>`).join('')}</div>
      <p class="hint">${GLOW_DAYS.find(([v]) => v === glowDay)[2]}${glowDay === 'shared' && !Native.plus ? '. Needs a second person, with Vigilia Plus' : ''}.</p>
      ${swatchRow('glow-colour', [['', '', 'No glow'], ...GLOWS.map((c, i) => [i === 0 && glowDay === 'shared' ? 'auto' : c, i === 0 && glowDay === 'shared' ? 'var(--good)' : c, `Glow colour ${i + 1}`])], g, g && g !== 'auto' && !GLOWS.includes(g) ? g : '', 'look-glow', 'Your own glow colour')}</section>
    <section class="card"><h3 class="h sm">Animations</h3>
      <div class="sechead wrap"><span>Liveliness</span><span class="segmented" role="group" aria-label="Liveliness">${PACES.map(([v, l]) => `<button type="button" data-action="pace" data-v="${v}" aria-pressed="${shownPace() === v}">${v === 'lively' && !Native.plus ? LOCK : ''}${l}</button>`).join('')}</span></div>
      ${reduceMotion() ? '<p class="hint">Reduce Motion is on in your iPhone’s Settings, so Vigilia keeps still.</p>' : ''}
      <span class="lbl">Weather ${lockTag()}</span>${pick('weather', WEATHER)}
      <span class="lbl">Changing month or screen ${lockTag()}</span>${pick('moves', MOVES)}
      <span class="lbl">What falls on payday ${lockTag()}</span>${pick('falls', FALLS)}
      ${look.falls === 'emoji' ? `<div class="field"><label for="look-emoji">Your emoji</label><input class="input auto" id="look-emoji" maxlength="12" autocomplete="off" value="${esc(look.emoji)}"></div>` : ''}
      <div><button type="button" class="btn sm" data-action="pay-play">See it fall</button></div></section>
    <section class="card"><div class="sechead"><h3 class="h sm">Calendar</h3>${lockTag()}</div>
      <span class="lbl">Day squares</span>${pick('shape', SHAPES)}
      <span class="lbl">Size</span>${pick('size', SIZES)}
      <span class="lbl">Lettering</span>${pick('font', FONTS)}</section>
    <section class="card"><div class="sechead"><h3 class="h sm">App icon</h3>${lockTag()}</div>
      <div class="icons">${ICONS.map(([v, l]) => `<button type="button" class="icon" data-action="look-icon" data-v="${v}" aria-pressed="${Native.icon === v}"><img src="icons/${v || 'Night'}.png" alt="" width="58" height="58"><span>${l}</span></button>`).join('')}</div>
    </section>`;
}
// Two weeks in the current style: your own if you have a pattern, otherwise an example
function lookSample() {
  const pid = meId(), mine = pid && hasPattern(pid);
  const demo = [['D', '#2563c9', '0700'], ['D', '#2563c9', '0700'], ['A', '#d9911a', '1400'], ['A', '#d9911a', '1400'], ['N', '#6b42b8', '2100'], ['N', '#6b42b8', '2100'], null, null, null, null];
  const first = keyToNum(todayKey()), lead = (keyDate(todayKey()).getUTCDay() - state.settings.weekStart + 7) % 7;
  const cells = Array.from({ length: 14 }, (_, i) => {
    const k = numToKey(first - lead + i);
    const v = mine ? resolve(pid, k).val : null, t = mine ? (v && v !== 'off' ? typeById(v) : null) : null, d = mine ? null : demo[i % 10];
    const c = t ? t.color : d ? d[1] : null, lab = t ? labelOf(t) : d ? d[0] : '';
    const tm = t ? fmtTime(startFor(t, k)) : d ? d[2] : '';
    const glow = i % 14 === 13 || i % 14 === 12 ? glowColour('shared') : glowOf(k, mine ? v : d ? 'x' : 'off', false);
    return `<div class="cell ${c ? 'filled' : mine && v == null ? 'empty' : 'isoff'}${i === lead ? ' today' : ''}${glow ? ' glow' : ''}" style="${c ? `--c:${safeColor(c)};--t:${textOn(c)};` : ''}${glow ? `--g:${glow}` : ''}"><span class="dtop"><span class="dnum">${+k.slice(8)}</span></span><span class="lab${c && lab.length >= 4 ? ' long' : ''}">${esc(lab)}</span><span class="tm">${tm}</span></div>`;
  }).join('');
  return `<div class="board"><div class="grid sample" role="img" aria-label="Preview of your calendar">${dowHeader().map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div></div>`;
}
async function lookAction(a, el) {
  const v = el.dataset.v;
  if (a === 'look-theme') { look.theme = v; look.accent = ''; }
  else if (a === 'look-accent') look.accent = v;
  else if (a === 'look-set') look[el.dataset.k] = v;
  else if (a === 'look-flip') look[el.dataset.k] = !look[el.dataset.k];
  else if (a === 'look-reset') { look = { ...PLAIN }; trying = false; if (ui.home === 'philosophical') ui.home = 'first'; ui.bg = { ...FREE.bg }; ui.glow = { ...FREE.glow }; ui.pace = 'calm'; saveUI(); Native.send({ t: 'tick' }); if (Native.plus && Native.icon) setIcon(''); }
  else if (a === 'look-photo') { needPlus('look', choosePhoto); return; }
  else if (a === 'look-photo-clear') { look.photo = false; Native.photo = 0; Native.send({ t: 'photo-clear' }); }
  else if (a === 'look-icon') { needPlus('look', () => setIcon(v)); return; }
  saveLook(); applyLook(); render();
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
  else if (a === 'bg-pattern') ui.bg.pattern = v;
  else if (a === 'bg-strength') ui.bg.strength = +v;
  else if (a === 'glow-day') { glowDay = v; render(); return; }
  else if (a === 'glow-colour') ui.glow[glowDay] = v;
  else if (a === 'pace') ui.pace = v;
  Native.send({ t: 'tick' }); saveUI(); applyLook(); render();
}
// Your own colours, and the sliders. The page isn't redrawn while one is open: iOS closes its colour panel if the box it belongs to is replaced.
function lookInput(t, done) {
  const v = t.value;
  if (t.id === 'look-accent') look.accent = v.toLowerCase();
  if (t.id === 'look-ground') ui.bg.colour = v.toLowerCase();
  if (t.id === 'look-glow') { ui.glow[glowDay] = v.toLowerCase(); document.querySelectorAll('.sample .cell.glow').forEach(c => c.style.setProperty('--g', v)); }
  if (t.id === 'look-blur') look.blur = +v;
  if (t.id === 'look-dim') look.dim = +v;
  if (t.id === 'look-emoji') { const e = oneEmoji(v); if (e) look.emoji = e; if (!done) return; }
  if (t.type === 'color') pickedOwn(t);
  applyLook();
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
