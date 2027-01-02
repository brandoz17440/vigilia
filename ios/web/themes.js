'use strict';
/* Themes: everything that makes up a look, kept together so it can be saved, sent to someone, or worn by one roster only.
   A theme never holds shifts, notes or names. Shift colours travel by the hour a shift starts, so they land on the other person's own. */
const KEY_OWN = 'own', KEY_THEMES = 'themes', THEME_PAGE = 'https://brandoz17440.github.io/vigilia/theme.html#';
let OWN = {};           // looks that belong to one roster, by person
let worn = '';          // whose own look is on, or '' for yours
let mineKept = null;    // yours, while someone else's is on
let tones = {};         // shift colours that go with a roster's own look, by shift type
let themes = [];        // saved ones: { n, code }
let lookFor = '';       // whose look the Customise screen is changing, or '' for yours

const copyOf = o => JSON.parse(JSON.stringify(o));
const nowWorn = () => ({ look: { ...look }, home: ui.home, bg: copyOf(ui.bg), glow: { ...ui.glow }, pace: ui.pace, tones: { ...tones } });
const mine = () => worn ? mineKept : nowWorn();
const colourOf = t => safeColor(tones[t.id] || t.color);
function cleanDesign(o) {
  const d = o && typeof o === 'object' ? o : {}, t = {};
  for (const [k, v] of Object.entries(d.tones && typeof d.tones === 'object' ? d.tones : {}).slice(0, 60)) if (hexed(v)) t[k] = v;
  return { look: cleanLook(d.look), home: HOMES.some(([v]) => v === d.home) ? d.home : 'first', bg: cleanBg(d.bg), glow: cleanGlow(d.glow), pace: PACES.some(([v]) => v === d.pace) ? d.pace : 'calm', tones: t };
}
function putOn(d) { look = { ...d.look }; ui.home = d.home; ui.bg = copyOf(d.bg); ui.glow = { ...d.glow }; ui.pace = d.pace; tones = { ...d.tones }; }
// Who the screen should be dressed for: the roster on the calendar, if it has a look of its own. Every other screen is yours, and so are the widgets
function wearer() {
  const v = currentView(), p = !Native.plus ? '' : v === 'look' ? lookFor : v === 'calendar' ? ui.person : '';
  return p && p !== meId() && OWN[p] && inCrew(p) ? p : '';
}
function dress() {
  const to = wearer(); if (to === worn) return false;
  if (worn) OWN[worn] = nowWorn(); else mineKept = nowWorn();
  worn = to; putOn(to ? OWN[to] : mineKept);
  return true;
}
const saveOwn = () => { if (worn) OWN[worn] = nowWorn(); Native.set(KEY_OWN, JSON.stringify(OWN)); };
const saveThemes = () => Native.set(KEY_THEMES, JSON.stringify(themes));
function loadThemes() {
  try { for (const [p, d] of Object.entries(JSON.parse(Native.get(KEY_OWN) || '{}')).slice(0, 60)) if (personById(p)) OWN[p] = cleanDesign(d); } catch (_) { OWN = {}; }
  try { themes = JSON.parse(Native.get(KEY_THEMES) || '[]').filter(t => t && typeof t.n === 'string' && readTheme(t.code)).slice(0, 24).map(t => ({ n: t.n.slice(0, 30), code: t.code })); } catch (_) { themes = []; }
}

/* ---------- Into a short code, and back ---------- */
// Only what's different from the way Vigilia comes, so the code stays short enough for a QR code
function unlike(o, base) { const out = {}; for (const k of Object.keys(o)) if (JSON.stringify(o[k]) !== JSON.stringify(base[k])) out[k] = o[k]; return out; }
const startHour = t => /^\d\d:/.test(t.start) ? +t.start.slice(0, 2) + t.start.slice(3, 5) / 60 : null;
function themeCode(name, d = nowWorn()) {
  const l = unlike(d.look, PLAIN), b = unlike(d.bg, FREE.bg), g = unlike(d.glow, FREE.glow), of = t => safeColor(d.tones[t.id] || t.color); delete l.photo;
  const c = state.types.filter(t => !t.off && startHour(t) !== null).slice(0, 8).map(t => [Math.round(startHour(t)), of(t)]), lv = state.types.find(t => t.leave);
  const o = { v: 1, n: name.slice(0, 30), h: d.home, l, b, g, p: d.pace, c }; if (lv) o.a = of(lv);
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function readTheme(code) {
  try {
    const m = String(code || '').trim().split('#').pop().replace(/\s+/g, ''); if (!m || m.length > 6000) return null;
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)))); if (!o || o.v !== 1 || typeof o.n !== 'string') return null;
    const d = cleanDesign({ look: { ...PLAIN, ...(o.l || {}), photo: false }, home: o.h, bg: { ...FREE.bg, ...(o.b || {}) }, glow: { ...FREE.glow, ...(o.g || {}) }, pace: o.p });
    return { n: o.n.trim().slice(0, 30) || 'Theme', d, c: (Array.isArray(o.c) ? o.c : []).filter(x => Array.isArray(x) && x[0] >= 0 && x[0] <= 24 && hexed(x[1])).slice(0, 8), a: hexed(o.a) ? o.a : '' };
  } catch (_) { return null; }
}
// Each of your shifts takes the colour of the one that starts nearest to it
function tonesFrom(theme) {
  const out = {}, gap = (a, b) => { const x = Math.abs(a - b) % 24; return Math.min(x, 24 - x); };
  for (const t of state.types) { const h = startHour(t); if (t.leave) { if (theme.a) out[t.id] = theme.a; } else if (!t.off && h !== null && theme.c.length) { const near = [...theme.c].sort((x, y) => gap(x[0], h) - gap(y[0], h))[0]; if (gap(near[0], h) <= 4) out[t.id] = near[1]; } }
  return out;
}
const paidParts = d => [PAID_HOMES.includes(d.home) && `the ${HOMES.find(([v]) => v === d.home)[1]} look`, d.look.theme !== 'vigilia' && 'the colour theme', d.look.accent && 'the accent', d.look.weather !== 'none' && 'the weather', (d.look.shape !== 'soft' || d.look.font !== 'signal' || d.look.size !== 'regular') && 'the calendar style', d.look.moving && d.bg.pattern !== 'none' && 'the moving pattern', d.pace === 'lively' && 'the livelier animations'].filter(Boolean);

/* ---------- Small pictures of a theme ---------- */
function themePic(d, c = []) {
  const phase = phaseNow(), bg = d.bg, mode = bg.mode, pic = mode === 'look' && d.home !== 'simple' ? thumb(d.home, phase, d.look, 'theme' + JSON.stringify(d).length + d.home) : '';
  const back = mode === 'colour' ? bg.colour : mode === 'gradient' ? Gradient.fill(bg.grad.cols) : '', cols = [6, 13, 21].map((h, i) => { const near = [...c].sort((x, y) => Math.abs(x[0] - h) - Math.abs(y[0] - h))[0]; return near ? near[1] : ['#2563c9', '#d9911a', '#6b42b8'][i]; });
  return `<span class="mini${mode === 'look' && d.home === 'simple' ? ' simple' : d.home === 'duty' && mode === 'look' ? ' duty' : ''}" aria-hidden="true" ${back ? `style="background:${back}"` : ''}>${pic}<i class="mt"><b></b><b></b></i><i class="mg">${'dd..aann....dd'.split('').map(x => `<s${x === '.' ? '' : ` style="background:${cols['dan'.indexOf(x)]}"`}></s>`).join('')}</i></span>`;
}

/* ---------- Under Appearance ---------- */
function whoseLook() {
  if (!Native.plus || crew().length < 2) return '';
  const p = lookFor && inCrew(lookFor) && lookFor !== meId() ? lookFor : '', name = p && esc(personById(p).name);
  return `<section class="card"><h3 class="h sm">Whose look</h3>
      <div class="picks" role="group" aria-label="Whose look">${crew().map(x => `<button type="button" class="chip" data-action="own-who" data-v="${x.id === meId() ? '' : esc(x.id)}" aria-pressed="${(x.id === meId() ? '' : x.id) === p}">${esc(x.name)}</button>`).join('')}</div>
      ${p ? `<span class="segmented wide" role="group" aria-label="${name}’s look"><button type="button" data-action="own-look" data-v="" aria-pressed="${!OWN[p]}">Same as mine</button><button type="button" data-action="own-look" data-v="own" aria-pressed="${!!OWN[p]}">Its own look</button></span>
      <p class="hint">${OWN[p] ? `Everything below changes ${name}’s roster only.` : `${name}’s roster wears your look. Give it one of its own to change it.`}</p>` : '<p class="hint">Pick someone else to give their calendar a look of its own. Every other screen, and your widgets, wear yours.</p>'}</section>`;
}
const plainCopy = () => !!lookFor && lookFor !== meId() && inCrew(lookFor) && !OWN[lookFor];   // a roster that wears yours: nothing of its own to change
// Shift colours, beside the preview. Yours change the shift types themselves; a roster with its own look keeps its own
const toneType = () => state.types.find(t => t.id === toneAtType) || state.types[0];
function tonesCard() {
  const t = toneType(); if (!t) return worn ? '' : `<section class="card"><h3 class="h sm">Shift colours</h3><p class="muted">Add your shift types first, then pick their colours here.</p><div><a class="btn sm" href="#set-roster">Rosters and shifts</a></div></section>`;
  const others = crew().length > 1, who = worn && personById(worn);
  return `<section class="card" id="tones"><h3 class="h sm">Shift colours</h3>${who ? `<p class="hint">These change on ${esc(who.name)}’s calendar only.</p>` : others ? '<p class="hint">Everyone’s calendar uses these, unless a roster has shift colours of its own.</p>' : ''}
      <div class="picks" role="group" aria-label="Which shift">${state.types.map(x => { const c = colourOf(x); return `<button type="button" class="chip tone" data-action="look-tone" data-v="${esc(x.id)}" aria-pressed="${x === t}"><i aria-hidden="true" style="background:${c};color:${textOn(c)}">${esc(labelOf(x))}</i>${esc(x.name)}</button>`; }).join('')}</div>
      ${colourPicker('tone', colourOf(t), { act: 'look-tone', attr: 'c', own: ['look-tone', `Your own colour for ${esc(t.name)}`] })}
      <div><button type="button" class="tourlink" data-action="edit-type" data-id="${esc(t.id)}">Change ${esc(t.name)}’s label, times or break</button></div></section>`;
}
function setTone(c, done) {
  const t = toneType(); if (!t) return;
  if (worn) tones[t.id] = c; else { t.color = c; if (done) { undoSnap = null; lastSaved = JSON.stringify(state); persist(); } }
  const i = $('#tones .tone[aria-pressed="true"] i'); if (i) { i.style.background = c; i.style.color = textOn(c); }
}
let toneAtType = '';
function themesCard() {
  return `<section class="card"><h3 class="h sm">Themes</h3><p class="hint">A theme is all of your look in one: colours, background and animations. Your shifts, notes and names aren’t part of it.</p>
      <div class="tools"><button type="button" class="btn sm" data-action="theme-share">Share this look</button><button type="button" class="btn sm" data-action="theme-save">Save this look</button><button type="button" class="btn sm" data-action="theme-paste">Add a theme</button></div>
      ${themes.length ? `<div class="rows">${themes.map((t, i) => { const r = readTheme(t.code); return `<button type="button" class="row themerow" data-action="theme-show" data-i="${i}">${themePic(r.d, r.c)}<span class="grow">${esc(t.n)}</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`; }).join('')}</div>` : ''}</section>`;
}

/* ---------- Sharing one ---------- */
function sheetThemeShare(s) {
  const code = themeCode(s.name), r = readTheme(code), back = '<button type="button" class="btn" data-action="theme-view" data-v="">Back</button>';
  if (s.view === 'qr') return `${sheetHead('Scan to get this theme', 'Point another iPhone’s camera at it, then tap the link.')}<div class="qrbox">${QR.svg(THEME_PAGE + code)}</div><div class="actions">${back}<span class="spacer"></span><button type="button" class="btn primary" data-action="sheet-close">Done</button></div>`;
  if (s.view === 'code') return `${sheetHead('Theme code', 'Paste it into a message. In Vigilia they tap “Add a theme” in Setup, under Appearance, Themes.')}<p class="codebox" id="theme-code">${code}</p><div class="actions">${back}<span class="spacer"></span><button type="button" class="btn primary" data-action="theme-copy">${s.copied ? 'Copied' : 'Copy'}</button></div>`;
  return `${sheetHead('Share this look', 'Only the look goes. Your shifts, notes and names stay with you.')}
    <div class="themehead">${themePic(r.d, r.c)}<div class="field grow"><label for="th-name">Name it</label><input class="input" id="th-name" maxlength="30" autocomplete="off" value="${esc(s.name)}"></div></div>
    <div class="rows"><button type="button" class="row" data-action="theme-file"><span class="grow">Send a file<small>By Messages, AirDrop or email.${look.photo && Native.plus && Native.photo ? ' Your background photo goes with it.' : ''}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
      <button type="button" class="row" data-action="theme-view" data-v="qr"><span class="grow">Show a QR code<small>For someone beside you.</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
      <button type="button" class="row" data-action="theme-view" data-v="code"><span class="grow">Copy a code<small>A line of text to paste anywhere.</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button></div>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button></div>`;
}
// A theme someone sent, or one of your own
function sheetThemeIn(s) {
  const t = s.theme, paid = Native.plus ? [] : paidParts(t.d), others = Native.plus && crew().length > 1;
  return `${sheetHead(esc(t.n), s.saved == null ? 'Someone sent you this theme' : 'One of your saved themes')}
    <div class="themehead">${themePic(t.d, t.c)}<p>${esc(HOMES.find(([v]) => v === t.d.home)[1])}${t.d.bg.mode === 'gradient' ? ' with a gradient background' : t.d.bg.mode === 'colour' ? ' with a background colour' : ''}${s.photo ? ', with a photo' : ''}.${paid.length ? ` Needs Vigilia Plus for ${paid.length > 1 ? paid.slice(0, -1).join(', ') + ' and ' + paid.at(-1) : paid[0]}. You can try it first.` : ''}</p></div>
    ${others ? `<div class="field"><span class="lbl">Use it for</span><div class="picks" role="group" aria-label="Use it for">${[...crew().map(p => [p.id === meId() ? '' : p.id, p.name]), ['all', 'Every roster']].map(([v, n]) => `<button type="button" class="chip" data-action="theme-for" data-v="${esc(v)}" aria-pressed="${s.for === v}">${esc(n)}</button>`).join('')}</div></div>` : ''}
    ${t.c.length || t.a ? `<div class="sechead"><span class="grow" id="th-tones">Use its shift colours too</span><button type="button" class="switch" role="switch" aria-checked="${s.tones}" aria-labelledby="th-tones" data-action="theme-tones"><span></span></button></div>` : ''}
    <div class="actions">${s.saved == null ? '<button type="button" class="btn" data-action="theme-keep">Save for later</button>' : '<button type="button" class="btn danger" data-action="theme-drop">Delete</button>'}<span class="spacer"></span><button type="button" class="btn primary" data-action="theme-use">${paid.length ? 'Try it' : 'Use this theme'}</button></div>`;
}
const sheetThemeSave = s => `${sheetHead('Save this look')}<div class="field"><label for="th-name">Name</label><input class="input" id="th-name" maxlength="30" autocomplete="off" value="${esc(s.name)}"></div><div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="theme-keep">Save</button></div>`;
const sheetThemePaste = s => `${sheetHead('Add a theme', 'Paste the code someone sent you. A theme file opens by itself when you tap it in Messages.')}<div class="field"><label for="th-code">Theme code</label><textarea class="input" id="th-code" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(s.text || '')}</textarea>${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}</div><div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="theme-read">Next</button></div>`;
const openTheme = (theme, more = {}) => openSheet({ kind: 'theme-in', theme, for: '', tones: true, ...more });
const lookName = () => `${ui.bg.mode === 'gradient' ? 'Gradient' : HOMES.find(([v]) => v === shownHome())[1]} theme`;
function keepTheme(name, code) { themes = [{ n: name.trim().slice(0, 30) || 'My theme', code }, ...themes.filter(t => t.code !== code)].slice(0, 24); saveThemes(); }
async function photoData() {   // the background photo, small enough to send
  const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = `photo.jpg?v=${Native.photo}`; });
  const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', 0.8).split(',')[1];
}
async function useTheme(s) {
  const t = s.theme, map = s.tones ? tonesFrom(t) : {};
  closeSheet();
  if (!Native.plus) {   // the free parts stay; the rest can be looked at under Appearance
    keepTheme(`Before ${t.n}`, themeCode(`Before ${t.n}`, mine()));
    ui.bg = copyOf(t.d.bg); ui.glow = { ...t.d.glow }; ui.pace = t.d.pace === 'lively' ? 'calm' : t.d.pace; if (!PAID_HOMES.includes(t.d.home)) ui.home = t.d.home;
    for (const x of state.types) if (map[x.id]) x.color = map[x.id];
    saveUI(); look = { ...t.d.look };
    if (paidParts(t.d).length) { location.hash = 'look'; setTimeout(() => { trying = PAID_HOMES.includes(t.d.home) ? t.d.home : false; look = { ...t.d.look }; applyLook(); render(); }, 60); }
    applyLook(); commit(`${t.n} is on`); showToast(`${t.n} is on. Your old look is saved under Themes`, false); return;
  }
  keepTheme(`Before ${t.n}`, themeCode(`Before ${t.n}`, s.for && s.for !== 'all' && OWN[s.for] ? OWN[s.for] : mine()));
  let photo = false;
  if (s.photo) { let v = 0; try { v = await Native.call({ t: 'photo-set', data: s.photo }); } catch (_) { v = 0; } if (v > 0) { Native.photo = v; photo = true; } }
  const d = copyOf(t.d); d.look.photo = photo; d.tones = {};
  if (s.for && s.for !== 'all') { d.tones = map; if (worn === s.for) putOn(d); OWN[s.for] = d; Native.set(KEY_OWN, JSON.stringify(OWN)); ui.person = s.for; lookFor = s.for; }
  else {
    if (s.for === 'all') OWN = {};
    if (worn) { if (s.for !== 'all') OWN[worn] = nowWorn(); worn = ''; }
    putOn(d); mineKept = null; lookFor = ''; ui.person = meId(); for (const x of state.types) if (map[x.id]) x.color = map[x.id];
    Native.set(KEY_OWN, JSON.stringify(OWN)); saveLook();
  }
  saveUI(); dress(); applyLook(); commit(`${t.n} is on`); showToast(`${t.n} is on. Your old look is saved under Themes`, false);
}
async function themeAction(a, el) {
  const s = sheet, v = el.dataset.v;
  if (a === 'own-who') { lookFor = v; if (dress()) applyLook(); render(); return; }
  if (a === 'own-look') {
    Native.send({ t: 'tick' });
    if (v === 'own') { if (!OWN[lookFor]) OWN[lookFor] = copyOf(mine()); dress(); saveOwn(); }
    else if (OWN[lookFor]) { const p = lookFor, kept = nowWorn(); keepTheme(`${personById(p).name}’s look`.slice(0, 30), themeCode(`${personById(p).name}’s look`, kept)); if (worn === p) { worn = ''; putOn(mineKept); } delete OWN[p]; saveOwn(); showToast('That look is saved under Themes', false); }
    applyLook(); render(); return;
  }
  if (a === 'theme-share') { openSheet({ kind: 'theme-share', name: lookName(), view: '' }); return; }
  if (a === 'theme-save') { openSheet({ kind: 'theme-save', name: lookName() }); return; }
  if (a === 'theme-paste') { openSheet({ kind: 'theme-paste', text: '', focus: '#th-code' }); return; }
  if (a === 'theme-show') { const t = themes[+el.dataset.i], r = t && readTheme(t.code); if (r) openTheme({ ...r, n: t.n }, { saved: +el.dataset.i, for: worn }); return; }
  if (!s) return;
  if (a === 'theme-view') { s.view = v; s.copied = false; renderSheet(); }
  else if (a === 'theme-copy') { try { await navigator.clipboard.writeText(themeCode(s.name)); s.copied = true; renderSheet(); } catch (_) { getSelection().selectAllChildren($('#theme-code')); } }
  else if (a === 'theme-file') {
    const o = { app: 'vigilia', kind: 'theme', version: 1, theme: themeCode(s.name) }; if (look.photo && Native.plus && Native.photo > 0) try { o.photo = await photoData(); } catch (_) { /* goes without it */ }
    closeSheet(); try { await Native.call({ t: 'file', name: fileName(s.name) + '.vigilia', text: JSON.stringify(o) }); } catch (_) { showToast('The theme couldn’t be shared', false); }
  }
  else if (a === 'theme-keep') { const name = s.kind === 'theme-in' ? s.theme.n : s.name, code = s.kind === 'theme-in' ? s.code : themeCode(s.name); keepTheme(name, code); closeSheet(); render(); showToast('Saved under Themes', false); }
  else if (a === 'theme-drop') { themes.splice(s.saved, 1); saveThemes(); closeSheet(); render(); showToast('Theme deleted', false); }
  else if (a === 'theme-read') { const r = readTheme($('#th-code').value); if (r) openTheme(r, { code: $('#th-code').value.trim().split('#').pop().replace(/\s+/g, '') }); else { s.text = $('#th-code').value; s.err = 'That isn’t a theme code. Copy the whole line and try again.'; renderSheet(); } }
  else if (a === 'theme-for') { s.for = v; renderSheet(); }
  else if (a === 'theme-tones') { s.tones = !s.tones; renderSheet(); }
  else if (a === 'theme-use') useTheme(s);
}
document.addEventListener('input', e => { if (e.target.id === 'th-name' && sheet) sheet.name = e.target.value; });
