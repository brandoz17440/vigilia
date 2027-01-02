'use strict';

/* ---------- Constants and helpers ---------- */
const PRESETS = [
  ['#2563c9', 'Blue'], ['#d9911a', 'Amber'], ['#6b42b8', 'Purple'], ['#1f8a52', 'Green'],
  ['#c2410c', 'Rust'], ['#0f8b8d', 'Teal'], ['#b8235a', 'Raspberry'], ['#5b6472', 'Slate'],
  ['#8a5a2b', 'Brown'], ['#e3c21b', 'Yellow'], ['#38a3e6', 'Sky'], ['#1b1f27', 'Charcoal']
];
// Other sets to pick a shift's colour from
const COLOUR_SETS = [
  ['classic', 'Classic', PRESETS],
  ['pastel', 'Pastel', [['#a9c9f2', 'Pale blue'], ['#f7d9a0', 'Apricot'], ['#d0bdf0', 'Lilac'], ['#b4e0bf', 'Mint'], ['#f6bda6', 'Peach'], ['#a9e0dd', 'Aqua'], ['#f5b8cf', 'Blush'], ['#c9d0dc', 'Mist'], ['#dfc9b1', 'Oat'], ['#f6eda0', 'Lemon'], ['#bfe6f7', 'Ice'], ['#efd3ee', 'Orchid']]],
  ['bright', 'Bright', [['#1f6bff', 'Electric blue'], ['#ff9500', 'Bright orange'], ['#9d2bff', 'Violet'], ['#12d66a', 'Neon green'], ['#ff4b1f', 'Flame'], ['#00d5d0', 'Turquoise'], ['#ff1f8f', 'Hot pink'], ['#c6ff1a', 'Lime'], ['#ff2b3d', 'Scarlet'], ['#ffe600', 'Neon yellow'], ['#22c3ff', 'Cyan'], ['#e53bff', 'Magenta']]],
  ['earth', 'Earthy', [['#56707f', 'Storm'], ['#c2914a', 'Ochre'], ['#786077', 'Heather'], ['#6f8259', 'Olive'], ['#a8583c', 'Terracotta'], ['#5b857d', 'Eucalypt'], ['#9b5a5e', 'Clay rose'], ['#857e74', 'Stone'], ['#70513a', 'Bark'], ['#cdb97c', 'Sand'], ['#8fa6a8', 'Saltbush'], ['#453e39', 'Peat']]],
  ['jewel', 'Jewel', [['#123f9c', 'Sapphire'], ['#b06a00', 'Topaz'], ['#4b1a8a', 'Amethyst'], ['#04633f', 'Emerald'], ['#8f2410', 'Garnet'], ['#005f6b', 'Deep teal'], ['#8c0f45', 'Ruby'], ['#2f3b52', 'Slate blue'], ['#5c3317', 'Mahogany'], ['#a38900', 'Citrine'], ['#0b6ea8', 'Lapis'], ['#6e1470', 'Plum']]]
];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_MS = 86400000;
const KEY_DATA = 'roster';
const KEY_UI = 'ui';
const VIEWS = ['calendar', 'notes', 'compare', 'setup'], INNER = ['look', 'plus', 'guide', 'set-roster', 'set-payday', 'set-remind', 'set-calendar', 'set-cal', 'set-files', 'set-about'];   // the four tabs, and the screens that open from Setup
const MAX_SLOTS = 120;
const THEMES = [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']];
const MAX_RANGE = 366;
const ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const NOTE_MARK = '<svg class="notemark" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1h5.6L10 3.4V11H2z"/></svg>';
const SHARED_MARK = '<svg class="sharedmark" viewBox="0 0 15 11" aria-hidden="true"><circle cx="5" cy="5.5" r="3.8" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="5.5" r="3.8" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
const SPRING = 'cubic-bezier(0.22, 1.35, 0.36, 1)';
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const ICON_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const pad = n => String(n).padStart(2, '0');
const toKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const isKey = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
const keyToNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS); };
const numToKey = n => { const t = new Date(n * DAY_MS); return toKey(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); };
const todayKey = () => { const t = new Date(); return toKey(t.getFullYear(), t.getMonth(), t.getDate()); };
const keyDate = k => new Date(keyToNum(k) * DAY_MS);
const fmtShort = k => { const t = keyDate(k); return `${DOW[t.getUTCDay()]} ${t.getUTCDate()} ${MON[t.getUTCMonth()]}`; };
const fmtLong = k => `${fmtShort(k)} ${keyDate(k).getUTCFullYear()}`;
const fmtTime = t => (t && /^\d{2}:\d{2}$/.test(t)) ? t.replace(':', '') : '';
const safeColor = c => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ? c.toLowerCase() : '#5b6472';

function textOn(hex) {
  const c = safeColor(hex);
  const lin = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return L > 0.18 ? '#111418' : '#ffffff';
}
function autoLabel(name) {
  const n = String(name || '').trim();
  if (!n) return '';
  if (n.length <= 5) return n;
  const words = n.split(/\s+/).filter(Boolean);
  if (words.length > 1) return words.slice(0, 4).map(w => w[0].toUpperCase()).join('');
  return n.slice(0, 4);
}
function labelOf(t) {
  const l = String(t.label || '').trim();
  return l ? l.slice(0, 5) : autoLabel(t.name);
}

/* ---------- State ---------- */
function blankState() {
  return { v: 1, people: [], types: [], patterns: {}, filled: {}, overrides: {}, notes: {}, pics: {}, settings: { weekStart: 1 } };
}
const isPic = id => typeof id === 'string' && /^[a-z0-9]{8,40}$/.test(id);   // a note's picture, by name
// The web version had no leave setting: it went by the name
const isLeave = t => typeof t.leave === 'boolean' ? t.leave : /^(annual|long service) leave$/i.test(String(t.name || '').trim());
function normalise(raw) {
  const s = blankState();
  if (!raw || typeof raw !== 'object') return s;
  const d = JSON.parse(JSON.stringify(raw));
  if (Array.isArray(d.people)) s.people = d.people.filter(p => p && typeof p.id === 'string').map(p => ({ id: p.id, name: String(p.name || 'Unnamed').slice(0, 40) }));
  if (Array.isArray(d.types)) s.types = d.types.filter(t => t && typeof t.id === 'string').map(t => ({
    id: t.id, name: String(t.name || 'Shift').slice(0, 30), label: String(t.label || '').slice(0, 5),
    color: safeColor(t.color), start: /^\d{2}:\d{2}$/.test(t.start || '') ? t.start : '',
    off: !!t.off || isLeave(t), leave: isLeave(t),
    len: (typeof t.len === 'number' && t.len > 0 && t.len <= 24) ? t.len : null,
    brk: Number.isInteger(t.brk) && t.brk > 0 && t.brk <= 240 ? t.brk : 0,   // minutes of unpaid break
    rules: Array.isArray(t.rules) ? t.rules
      .filter(r => r && Array.isArray(r.days) && /^\d{2}:\d{2}$/.test(r.start || ''))
      .map(r => ({ days: [...new Set(r.days.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort(), start: r.start }))
      .filter(r => r.days.length).slice(0, 7) : []
  }));
  if (d.patterns && typeof d.patterns === 'object') {
    for (const pid of Object.keys(d.patterns)) {
      const list = Array.isArray(d.patterns[pid]) ? d.patterns[pid] : [];
      s.patterns[pid] = list.filter(x => x && isKey(x.start) && Array.isArray(x.slots))
        .map(x => ({ id: typeof x.id === 'string' ? x.id : newId(), start: x.start, slots: x.slots.filter(v => typeof v === 'string').slice(0, MAX_SLOTS) }))
        .sort((a, b) => a.start < b.start ? -1 : 1);
    }
  }
  for (const box of ['filled', 'overrides']) if (d[box] && typeof d[box] === 'object') {   // rosters filled in day by day, and single days changed on top of either kind
    for (const pid of Object.keys(d[box])) {
      const m = d[box][pid];
      if (!m || typeof m !== 'object') continue;
      const out = {};
      for (const k of Object.keys(m)) if (isKey(k) && typeof m[k] === 'string') out[k] = m[k];
      if (box === 'overrides' || Object.keys(out).length) s[box][pid] = out;
    }
  }
  if (d.notes && typeof d.notes === 'object') {
    for (const k of Object.keys(d.notes)) {
      if (isKey(k) && typeof d.notes[k] === 'string' && d.notes[k].trim()) s.notes[k] = d.notes[k].slice(0, 500);
    }
  }
  if (d.pics && typeof d.pics === 'object') {
    for (const k of Object.keys(d.pics)) {
      const list = isKey(k) && Array.isArray(d.pics[k]) ? [...new Set(d.pics[k].filter(isPic))].slice(0, 4) : [];
      if (list.length) s.pics[k] = list;
    }
  }
  if (d.settings && (d.settings.weekStart === 0 || d.settings.weekStart === 1)) s.settings.weekStart = d.settings.weekStart;
  if (d.settings && s.people.some(p => p.id === d.settings.me)) s.settings.me = d.settings.me;
  const pay = d.settings && cleanPay(d.settings.pay);
  if (pay) s.settings.pay = pay;
  return s;
}

let state = blankState();
const now = new Date();
const FREE = { bg: { mode: 'look', colour: '#1d3557', pattern: 'none', strength: 1, grad: { cols: ['#3a2a6c', '#c2567a', '#ffb56b'], move: 'drift' } }, glow: { shared: 'auto', off: '', leave: '', today: '' } };   // the free look settings, as they come
const ui = { hours: { on: false, span: 'week', cut: 1 }, cal: { on: false, leave: true, who: [] }, bg: { ...FREE.bg }, glow: { ...FREE.glow }, pace: 'calm', film: false, opening: false, tips: [], rained: '', payAsked: false, fillSpan: 14, fillFrom: '', person: null, a: null, b: null, patPerson: null, theme: 'auto', home: 'first', noteNext: true, noteLine: false, leavePanel: true, pvSmall: false, noteStyle: 'cards', remind: { on: false, lead: 120 }, y: now.getFullYear(), m: now.getMonth() };
let sheet = null;
let noteEdit = null; // { mode: 'add' | 'edit', key, text, err, prefilled } while the note card is open

const typeById = id => state.types.find(t => t.id === id);
const personById = id => state.people.find(p => p.id === id);
// The phone's owner: widgets, reminders and the free version follow this person.
const meId = () => { const m = state.settings.me; return m && personById(m) ? m : state.people.length ? state.people[0].id : null; };
// Everyone the app shows. The free version shows one person; anyone else stays saved, and comes back with Vigilia Plus.
const crew = () => Native.plus ? state.people : state.people.filter(p => p.id === meId());
const inCrew = id => crew().some(p => p.id === id);
// A roster is a repeating pattern, days filled in by hand, or both
const hasPattern = (pid, repeating = false) => (state.patterns[pid] || []).some(s => s.slots.length) || !repeating && Object.keys(state.filled[pid] || {}).length > 0;

/* ---------- Roster engine ---------- */
// A day filled in by hand counts first. Otherwise the pattern in force is the one with the latest start date on or before it.
function patternSlot(pid, key) {
  const f = (state.filled[pid] || {})[key];
  if (f !== undefined && (f === 'off' || typeById(f))) return f;
  let best = null;
  for (const seg of (state.patterns[pid] || [])) {
    if (seg.slots.length && seg.start <= key && (!best || seg.start > best.start)) best = seg;
  }
  if (!best) return null;
  const len = best.slots.length;
  const diff = keyToNum(key) - keyToNum(best.start);
  const v = best.slots[((diff % len) + len) % len];
  return (v === 'off' || typeById(v)) ? v : null;
}
// An override replaces the day; the pattern keeps counting underneath.
function resolve(pid, key) {
  const map = state.overrides[pid];
  const ov = map ? map[key] : undefined;
  const base = patternSlot(pid, key);
  const ovValid = ov !== undefined && (ov === 'off' || typeById(ov));
  return { val: ovValid ? ov : base, base, overridden: !!ovValid };
}
function isOff(val) {
  if (val == null) return false;
  if (val === 'off') return true;
  const t = typeById(val);
  return !!(t && t.off);
}
// Weekday rules on a shift type override its default start time. The length stays fixed, so the finish moves with the start.
function startFor(t, key) {
  if (key && t.rules && t.rules.length) {
    const wd = keyDate(key).getUTCDay();
    const r = t.rules.find(x => x.days.includes(wd));
    if (r) return r.start;
  }
  return t.start;
}
const toMin = t => (+t.slice(0, 2)) * 60 + (+t.slice(3, 5));
const fromMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + pad(m % 60); };
const fmtLen = h => `${+h.toFixed(2)} hr${h === 1 ? '' : 's'}`;
function timeRange(start, len) {
  if (!start) return len ? fmtLen(len) : '';
  return len ? `${fmtTime(start)}-${fromMin(toMin(start) + len * 60)}` : fmtTime(start);
}
function weekOrder() {
  const ws = state.settings.weekStart === 0 ? 0 : 1;
  return Array.from({ length: 7 }, (_, i) => (ws + i) % 7);
}
const daysText = days => weekOrder().filter(d => days.includes(d)).map(d => DOW[d]).join(', ');
function typeSummary(t) {
  const parts = [t.start ? timeRange(t.start, t.len) + (t.len ? `, ${fmtLen(t.len)}` : '') : (t.len ? fmtLen(t.len) : 'No start time')];
  if (t.brk) parts.push(`${t.brk} min unpaid break`);
  for (const r of t.rules) parts.push(`${daysText(r.days)} ${timeRange(r.start, t.len)}`);
  return parts.join(' · ');
}
function describe(val, key) {
  if (val == null) return 'No roster';
  if (val === 'off') return 'Off';
  const t = typeById(val);
  if (!t) return 'No roster';
  const tr = timeRange(startFor(t, key), t.len);
  return tr ? `${t.name} ${tr}` : t.name;
}
function blockHTML(val, size) {
  const cls = size ? ' ' + size : '';
  if (val == null) return `<span class="blk none${cls}" aria-hidden="true">&nbsp;</span>`;
  if (val === 'off') return `<span class="blk off${cls}">Off</span>`;
  const t = typeById(val);
  if (!t) return `<span class="blk none${cls}" aria-hidden="true">&nbsp;</span>`;
  const c = colourOf(t);
  const lab = labelOf(t);
  return `<span class="blk${cls}${lab.length >= 4 ? ' long' : ''}" style="background:${c};color:${textOn(c)}">${esc(lab)}</span>`;
}
function monthCells(y, m) {
  const firstNum = keyToNum(toKey(y, m, 1));
  const dow = new Date(firstNum * DAY_MS).getUTCDay();
  const ws = state.settings.weekStart === 0 ? 0 : 1;
  const lead = (dow - ws + 7) % 7;
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const total = Math.ceil((lead + days) / 7) * 7;
  const out = [];
  for (let i = 0; i < total; i++) {
    const k = numToKey(firstNum - lead + i);
    out.push({ key: k, d: +k.slice(8), inMonth: i >= lead && i < lead + days });
  }
  return out;
}
function dowHeader() {
  const ws = state.settings.weekStart === 0 ? 0 : 1;
  return Array.from({ length: 7 }, (_, i) => DOW[(ws + i) % 7]);
}
function sharedRuns(a, b, fromKey, days) {
  const runs = [];
  let cur = null;
  const start = keyToNum(fromKey);
  for (let n = start; n < start + days; n++) {
    const k = numToKey(n);
    if (isOff(resolve(a, k).val) && isOff(resolve(b, k).val)) {
      if (cur && cur.end === n - 1) cur.end = n;
      else { cur = { start: n, end: n }; runs.push(cur); }
    }
  }
  return runs;
}

/* ---------- Saving ---------- */
const hexed = c => /^#[0-9a-f]{6}$/i.test(c || '');
function cleanBg(b) {
  if (!b || typeof b !== 'object') b = {};
  const g = b.grad && Array.isArray(b.grad.cols) && b.grad.cols.length === 3 && b.grad.cols.every(hexed) ? b.grad : FREE.bg.grad;
  return { mode: ['colour', 'gradient'].includes(b.mode) ? b.mode : 'look', colour: hexed(b.colour) ? b.colour : FREE.bg.colour, pattern: PATTERNS.some(([v]) => v === b.pattern) ? b.pattern : 'none', strength: STRENGTHS.some(([v]) => v === b.strength) ? b.strength : 1, grad: { cols: [...g.cols], move: GRAD_MOVES.some(([v]) => v === g.move) ? g.move : 'drift' } };
}
function cleanGlow(g) {
  const out = { ...FREE.glow };
  if (g && typeof g === 'object') for (const k of Object.keys(out)) { const v = g[k]; if (v === '' || hexed(v) || v === 'auto' && k === 'shared') out[k] = v; }
  return out;
}
function loadUI() {
  try {
    const u = JSON.parse(Native.get(KEY_UI) || '{}');
    for (const k of ['person', 'a', 'b', 'patPerson']) if (typeof u[k] === 'string') ui[k] = u[k];
    if (THEMES.some(([v]) => v === u.theme)) ui.theme = u.theme;
    if (HOMES.some(([v]) => v === u.home)) ui.home = u.home;
    ui.bg = cleanBg(u.bg); ui.glow = cleanGlow(u.glow); ui.hours = cleanHours(u.hours); ui.cal = cleanCal(u.cal);
    if (PACES.some(([v]) => v === u.pace)) ui.pace = u.pace;
    if (Array.isArray(u.tips)) ui.tips = u.tips.filter(t => typeof t === 'string').slice(0, 20);
    if (isKey(u.rained)) ui.rained = u.rained;
    if (isKey(u.fillFrom)) ui.fillFrom = u.fillFrom;
    if ([7, 14, 0].includes(u.fillSpan)) ui.fillSpan = u.fillSpan;
    ui.payAsked = u.payAsked === true;
    if (isKey(u.lastBackup)) ui.lastBackup = u.lastBackup;
    for (const k of ['noteNext', 'noteLine', 'leavePanel', 'pvSmall', 'film', 'opening']) if (typeof u[k] === 'boolean') ui[k] = u[k];
    if (u.noteStyle === 'line') ui.noteStyle = 'line';
    if (typeof u.leaveCollapsed === 'boolean') ui.leaveCollapsed = u.leaveCollapsed;
    if (u.remind && LEADS.some(([v]) => v === u.remind.lead)) ui.remind = { on: !!u.remind.on, lead: u.remind.lead };
  } catch (_) { /* start with the defaults */ }
}
function saveUI() {
  const { person, a, b, patPerson, theme, remind, tips, rained, payAsked, fillSpan, fillFrom, film, opening } = ui, { home, bg, glow, pace } = mine();   // while someone else's look is on, yours is what's kept here
  if (worn) saveOwn();
  Native.set(KEY_UI, JSON.stringify({ hours: ui.hours, cal: ui.cal, person, a, b, patPerson, theme, home, remind, bg, glow, pace, tips, rained, payAsked, fillSpan, fillFrom, film, opening, lastBackup: ui.lastBackup || null, noteNext: ui.noteNext, noteLine: ui.noteLine, noteStyle: ui.noteStyle, leavePanel: ui.leavePanel, pvSmall: ui.pvSmall, leaveCollapsed: !!ui.leaveCollapsed }));
}
// Every change goes through commit(): it remembers the state before the change so the toast's Undo can put it back.
let lastSaved = null, undoSnap = null, toastTimer = null;
function persist() {
  Native.set(KEY_DATA, JSON.stringify(state));
  sendRoster();
}
function commit(msg) {
  const now = JSON.stringify(state);
  if (lastSaved !== null && now !== lastSaved) { undoSnap = lastSaved; showToast(msg || 'Saved', true); }
  lastSaved = now;
  render();
  persist();
}
function undo() {
  if (!undoSnap) return;
  state = normalise(JSON.parse(undoSnap));
  lastSaved = undoSnap; undoSnap = null; closeNote();
  render();
  if (sheet && (sheet.kind === 'day' || sheet.kind === 'cday')) renderSheet();
  persist();
  showToast('Undone', false);
}
function showToast(msg, withUndo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${withUndo ? '<button type="button" data-action="undo">Undo</button>' : ''}`;
  el.classList.toggle('solo', !withUndo);
  el.hidden = false;
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, withUndo ? 4500 : 2000);
}
function hideToast() {
  const el = $('#toast');
  el.classList.remove('show');
  setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 350);
}
function init() {
  loadUI();
  loadLook();
  const kept = Native.get(KEY_DATA);
  try {
    state = normalise(JSON.parse(kept || 'null'));
    if (kept) Native.send({ t: 'note-keep', ids: keptPics() });   // lets the app clear out pictures no note has used for a week
  } catch (_) { state = blankState(); }
  lastSaved = JSON.stringify(state);
  loadThemes();
  leftScreen();
  applyLook();
  if (!ui.payAsked && setupProgress().roster) ui.payAsked = true;   // already set up before paydays came along: it's in Setup when they want it
  render();
  sendRoster();
  if (!openingFilm()) payRain();
}

/* ---------- Rendering ---------- */
function currentView() {
  const h = location.hash.slice(1).split('/')[0];   // #look/themes opens Appearance on that tab
  if (h === 'set-look') return 'look';
  return VIEWS.includes(h) || INNER.includes(h) ? h : 'calendar';
}
function activePerson() {
  if (ui.person && inCrew(ui.person)) return ui.person;
  return meId();
}
function render() {
  if (dress()) applyLook();   // a roster with a look of its own
  const view = currentView();
  const tab = INNER.includes(view) ? 'setup' : view;
  document.querySelectorAll('.tab').forEach(a => {
    if (a.dataset.view === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('.tabs nav').style.setProperty('--i', VIEWS.indexOf(tab));
  $('#main').innerHTML = view === 'compare' ? viewCompare() : view === 'notes' ? viewNotes() : view === 'setup' ? viewSetup() : view === 'look' ? viewLook() : SECTIONS[view] ? viewSection(view) : view === 'plus' ? viewPlus() : view === 'guide' ? viewGuide() : viewCalendar();
  const on = $('.looktabs [aria-selected="true"]'); if (on) { const box = on.parentElement; box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; }   // the tab you're on stays in sight
  renderTop();
}
function monthBar() {
  const t = new Date();
  return `<div class="monthbar">
    <h2 class="month">${MONTH_FULL[ui.m]} <span>${ui.y}</span></h2>
    ${ui.y === t.getFullYear() && ui.m === t.getMonth() ? '' : '<button type="button" class="btn sm" data-action="today">Today</button>'}
    <button type="button" class="iconbtn" data-action="prev" aria-label="Previous month">${ICON_PREV}</button>
    <button type="button" class="iconbtn" data-action="next" aria-label="Next month">${ICON_NEXT}</button>
  </div>`;
}
function setupProgress() {
  const people = state.people.length > 0;
  const types = state.types.length > 0;
  const patterns = state.people.some(p => hasPattern(p.id));
  const roster = people && types && patterns, pay = !!state.settings.pay || ui.payAsked;
  return { people, types, patterns, roster, pay, done: roster && pay };
}
function setupCard(sp) {
  return `<section class="card">
    <div class="sechead"><h2 class="h">Set up your roster</h2><button type="button" class="btn sm" data-action="tour">See how it works</button></div>
    <ol class="steps">
      <li class="${sp.people ? 'done' : ''}"><div><strong>Add your name</strong><span>It heads your calendar and your roster pictures.</span></div>
        ${sp.people ? '' : '<button type="button" class="btn sm primary" data-action="add-person">Add name</button>'}</li>
      <li class="${sp.types ? 'done' : ''}"><div><strong>Create shift types</strong><span>Day, Night, Training, Annual Leave and so on.</span></div>
        <button type="button" class="btn sm${sp.people && !sp.types ? ' primary' : ''}" data-action="add-type">Add type</button></li>
      <li class="${sp.patterns ? 'done' : ''}"><div><strong>Add your roster</strong><span>Build a repeating pattern, or fill it in as each one comes out.</span></div>
        ${sp.patterns ? '' : `<span class="stack"><button type="button" class="btn sm${sp.people && sp.types ? ' primary' : ''}" data-action="add-pattern" data-pid="${esc(activePerson() || '')}" ${sp.people && sp.types ? '' : 'disabled'}>Add pattern</button>
        <button type="button" class="btn sm" data-action="fill" ${sp.people && sp.types ? '' : 'disabled'}>Fill it in</button></span>`}</li>
      <li class="${state.settings.pay ? 'done' : ''}"><div><strong>Set your payday</strong><span>Optional. It’s marked on your calendar.</span></div>
        ${state.settings.pay ? '' : `<span class="stack"><button type="button" class="btn sm${sp.roster ? ' primary' : ''}" data-action="pay">Set payday</button>${sp.roster ? '<button type="button" class="btn sm" data-action="pay-skip">Skip</button>' : ''}</span>`}</li>
    </ol>
  </section>
  <section class="card"><h2 class="h">Pick a look</h2>${homePicker()}<p class="hint">You can change this in Setup whenever you like.</p></section>`;
}
function viewCalendar() {
  const parts = [];
  const sp = setupProgress();
  if (!sp.done) parts.push(setupCard(sp)); else parts.push(tipCard('calendar'));
  if (!state.people.length) return parts.join('');
  const pid = activePerson();
  const person = personById(pid);
  const bar = monthBar();
  const tk = todayKey();
  const counts = new Map();
  const partner = partnerFor(pid);
  const partnerName = partner ? personById(partner).name : '';
  const cells = monthCells(ui.y, ui.m).map(c => {
    const r = resolve(pid, c.key);
    if (c.inMonth && r.val != null) counts.set(r.val, (counts.get(r.val) || 0) + 1);
    const t = r.val && r.val !== 'off' ? typeById(r.val) : null;
    const shared = !!partner && isOff(r.val) && isOff(resolve(partner, c.key).val);
    const cls = ['cell', t ? 'filled' : r.val === 'off' ? 'isoff' : 'empty'];
    if (!c.inMonth) cls.push('out');
    if (c.key === tk) cls.push('today');
    const moved = r.overridden && r.base != null;
    if (moved) cls.push('ov');
    if (shared) cls.push('shared');
    const paid = pid === meId() && isPayday(c.key), pl = paid ? payLook(state.settings.pay) : null, glow = c.inMonth ? pl && pl.glow || glowOf(c.key, r.val, shared) : '';
    if (pl && pl.cls) cls.push('paypic');
    if (glow) cls.push('glow');
    const note = hasNote(c.key);
    const label = `${fmtLong(c.key)}: ${describe(r.val, c.key)}${moved ? ', changed from your roster' : ''}${shared ? ', both off with ' + partnerName : ''}${paid ? ', payday' : ''}${note ? ', has a note' : ''}`;
    const st = t ? startFor(t, c.key) : '';
    const lab = t ? labelOf(t) : '';
    const style = t || glow || pl && pl.style ? ` style="${t ? `--c:${colourOf(t)};--t:${textOn(colourOf(t))};` : ''}${glow ? `--g:${glow};` : ''}${pl ? pl.style : ''}"` : '';
    return `<button type="button" class="${cls.join(' ')}"${style} data-action="day" data-key="${c.key}" aria-label="${esc(label)}">${pl ? pl.mark : ''}<span class="dtop"><span class="dnum">${c.d}</span><span class="marks">${note ? NOTE_MARK : ''}</span></span><span class="lab${t && lab.length >= 4 ? ' long' : ''}">${esc(lab)}</span><span class="tm">${st ? fmtTime(st) : shared ? SHARED_MARK : ''}</span></button>`;
  }).join('');
  parts.push(`<div class="board">${bar}<div class="grid">${dowHeader().map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div></div>`);
  if (!hasPattern(pid)) {
    if (sp.done) parts.push(`<div class="card note"><span>No roster for ${esc(person.name)} yet.</span>
      <span class="tools"><button type="button" class="btn sm primary" data-action="add-pattern" data-pid="${esc(pid)}" ${state.types.length ? '' : 'disabled'}>Build pattern</button><button type="button" class="btn sm" data-action="fill" ${state.types.length ? '' : 'disabled'}>Fill it in</button></span></div>`);
  }
  parts.push(fillNudge(pid));
  parts.push(daysOffCard(pid));
  parts.push(calendarNotes());
  parts.push(leavePanel(pid));
  parts.push(hoursCard(pid));
  const legend = [];
  for (const t of state.types) {
    const n = counts.get(t.id);
    if (n) legend.push(`<li><span class="sw" style="background:${colourOf(t)}"></span>${esc(t.name)} <b>${n}</b></li>`);
  }
  if (counts.get('off')) legend.push(`<li><span class="sw offsw"></span>Off <b>${counts.get('off')}</b></li>`);
  if (legend.length) parts.push(`<section class="card tight"><h3 class="h sm">${MONTH_FULL[ui.m]} totals</h3><ul class="legend">${legend.join('')}</ul></section>`);
  parts.push(`<p class="hint marklegend"><span>Tap a day to write a note. Hold it to change the shift or put leave on it. Swipe to change month.</span><span class="item">${NOTE_MARK}Has a note</span>${partner ? `<span class="item">${SHARED_MARK}Both off with ${esc(partnerName)}</span>` : ''}${state.settings.pay && pid === meId() ? `<span class="item"><span aria-hidden="true">${payTag(state.settings.pay)}</span>Payday</span>` : ''}</p>`);
  return parts.join('');
}
// Upcoming leave: blocks of consecutive days on shift types that count as leave, for the selected person.
// With Vigilia Plus each block is compared with every other person: days both on leave, and days they are otherwise off.
function leaveTypeIds() {
  return new Set(state.types.filter(t => t.leave).map(t => t.id));
}
function leaveBlocks(pid, ids) {
  if (!ids.size) return [];
  const isAL = n => ids.has(resolve(pid, numToKey(n)).val);
  const today = keyToNum(todayKey());
  let end = today + 730;
  for (const k of Object.keys(state.overrides[pid] || {})) {
    if (ids.has(state.overrides[pid][k])) end = Math.max(end, keyToNum(k));
  }
  let start = today;
  for (let i = 0; i < 366 && isAL(start - 1); i++) start--;
  const blocks = [];
  let cur = null;
  for (let n = start; n <= end; n++) {
    if (isAL(n)) {
      if (cur && cur.end === n - 1) cur.end = n;
      else { cur = { start: n, end: n }; blocks.push(cur); }
    }
  }
  return blocks.filter(b => b.end >= today);
}
function dayRuns(nums) {
  const runs = [];
  for (const n of nums) {
    const last = runs[runs.length - 1];
    if (last && last.end === n - 1) last.end = n; else runs.push({ start: n, end: n });
  }
  return runs.map(r => r.start === r.end ? fmtShort(numToKey(r.start)) : `${fmtShort(numToKey(r.start))} to ${fmtShort(numToKey(r.end))}`).join(', ');
}
function leaveCompare(block, other, ids) {
  const out = { both: [], off: [], work: [], none: [], cells: [] };
  for (let n = block.start; n <= block.end; n++) {
    const v = resolve(other, numToKey(n)).val;
    const kind = ids.has(v) ? 'both' : isOff(v) ? 'off' : v == null ? 'none' : 'work';
    out[kind].push(n);
    out.cells.push(kind);
  }
  return out;
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const leaveDay = n => { const k = numToKey(n); return +k.slice(0, 4) === new Date().getFullYear() ? fmtShort(k) : fmtLong(k); };
// One block of someone's leave, and how the other people line up with it
function leaveRow(b, others, ids, whose = '') {
  const len = b.end - b.start + 1, range = len === 1 ? leaveDay(b.start) : `${leaveDay(b.start)} to ${leaveDay(b.end)}`;
  const cmp = others.map(o => {
    const c = leaveCompare(b, o.id, ids);
    const name = esc(o.name);
    const summary = `${o.name}: ${plural(c.both.length, 'day')} both on leave, ${plural(c.off.length, 'day')} off, ${plural(c.work.length, 'day')} working${c.none.length ? ', ' + plural(c.none.length, 'day') + ' with no roster' : ''}.`;
    const lines = [];
    if (c.both.length) lines.push(`<span><span class="k both">Both on leave · ${plural(c.both.length, 'day')}</span> ${dayRuns(c.both)}</span>`);
    if (c.off.length) lines.push(`<span><span class="k">${name} off · ${plural(c.off.length, 'day')}</span> ${dayRuns(c.off)}</span>`);
    const rest = [];
    if (c.work.length) rest.push(`working ${plural(c.work.length, 'day')}`);
    if (c.none.length) rest.push(`no roster ${plural(c.none.length, 'day')}`);
    if (rest.length) lines.push(`<span class="muted">${name} ${rest.join(', ')}</span>`);
    return `<span class="lbcmp"><span class="lbname">${name}</span>
      <span class="lstrip" role="img" aria-label="${esc(summary)}">${c.cells.map(k => `<span class="sq ${k}"></span>`).join('')}</span>
      <span class="lbtext">${lines.join('')}</span></span>`;
  }).join('');
  return `<button type="button" class="leaveblk" data-action="jump" data-key="${numToKey(b.start)}">
    <span class="lbhead"><strong>${whose ? `<span class="lbwho">${esc(whose)}</span>` : ''}${range}</strong><span class="len">${plural(len, 'day')}</span>${b.start < keyToNum(todayKey()) ? '<span class="tag">Underway</span>' : ''}</span>
    ${cmp}</button>`;
}
const LEAVE_KEY = '<ul class="legend"><li><span class="sq both"></span>Both on leave</li><li><span class="sq off"></span>Off</li><li><span class="sq work"></span>Working</li></ul>';
function leavePanel(pid) {
  if (!ui.leavePanel) return '';
  const person = personById(pid);
  const ids = leaveTypeIds();
  const blocks = leaveBlocks(pid, ids);
  const open = !ui.leaveCollapsed;
  const head = `<div class="sechead">
      <button type="button" class="panelhead" data-action="leave-toggle" aria-expanded="${open}" aria-controls="leave-body">
        <span class="h sm">Upcoming leave</span><span class="count">${blocks.length}</span>
        <span class="fold${open ? ' open' : ''}" aria-hidden="true">${ICON_DOWN}</span>
      </button>
    </div>`;
  if (!open) return `<section class="card tight">${head}</section>`;
  if (!ids.size) {
    return `<section class="card tight">${head}<div class="panelbody" id="leave-panelbody"><p class="muted" style="margin:0">Tick “Counts as leave” on a shift type in Setup and its days show up here.</p></div></section>`;
  }
  const others = crew().filter(p => p.id !== pid), rows = blocks.map(b => leaveRow(b, others, ids)).join('');
  return `<section class="card tight">${head}<div class="panelbody" id="leave-panelbody">
    <div id="leave-body" class="leaves">${rows || `<p class="muted" style="margin:0">No upcoming leave${others.length ? ` for ${esc(person.name)}` : ''}.</p>`}</div>
    ${rows && others.length ? LEAVE_KEY : ''}
    ${Native.plus || !rows ? '' : lockedRow('leave', 'Compare your leave with someone else’s')}
    ${rows ? `<p class="hint">${others.length ? `${esc(person.name)}’s leave, picked at the top of the calendar. Each block shows how the other rosters line up. ` : ''}Tap a block to jump to it.</p>` : ''}
  </div></section>`;
}
// On Compare: both people's leave in date order. A block that falls wholly inside the first person's leave is already shown there
function pairLeave(a, b) {
  const ids = leaveTypeIds(); if (!ids.size) return '';
  const pa = personById(a), pb = personById(b), one = (p, o) => leaveBlocks(p.id, ids).map(x => ({ x, p, o }));
  const list = [...one(pa, pb), ...one(pb, pa).filter(({ x }) => leaveCompare(x, a, ids).both.length < x.end - x.start + 1)].sort((m, n) => m.x.start - n.x.start);
  return `<section class="card" id="pair-leave"><h3 class="h sm">Upcoming leave</h3>
      ${list.length ? `<div class="leaves">${list.map(({ x, p, o }) => leaveRow(x, [o], ids, p.name)).join('')}</div>${LEAVE_KEY}<p class="hint">Tap a block to jump to it.</p>` : `<p class="muted">No leave coming up for ${esc(pa.name)} or ${esc(pb.name)}.</p>`}
    </section>`;
}
// The person whose days off are matched on the Calendar: the other half of the Compare pair.
function partnerFor(pid) {
  if (crew().length < 2) return null;
  const [a, b] = comparePair();
  if (a === pid) return b;
  if (b === pid) return a;
  return crew().find(p => p.id !== pid).id;
}
function comparePair() {
  const list = crew();
  const a = inCrew(ui.a) ? ui.a : list[0].id;
  const b = (inCrew(ui.b) && ui.b !== a) ? ui.b : list.find(p => p.id !== a).id;
  return [a, b];
}
function viewCompare() {
  if (!Native.plus) return comparePreview();
  if (crew().length < 2) {
    return `<section class="card"><h2 class="h">Compare rosters</h2>
      <p>Add a second person, give them a pattern, and the days you’re both off show up here. You can also open a roster someone has sent you.</p>
      <div class="tools"><button type="button" class="btn primary" data-action="add-person">Add person</button><button type="button" class="btn" data-action="file-open">Open a roster file</button></div></section>`;
  }
  return tipCard('compare') + compareBody();
}
function compareBody() {
  const [a, b] = comparePair();
  const pa = personById(a), pb = personById(b);
  const opt = sel => crew().map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  const tk = todayKey();
  const cells = monthCells(ui.y, ui.m).map(c => {
    const ra = resolve(a, c.key), rb = resolve(b, c.key);
    const both = isOff(ra.val) && isOff(rb.val);
    const cls = ['ccell'];
    if (!c.inMonth) cls.push('out');
    if (c.key === tk) cls.push('today');
    if (both) cls.push('both');
    const note = hasNote(c.key);
    const label = `${fmtLong(c.key)}. ${pa.name}: ${describe(ra.val, c.key)}. ${pb.name}: ${describe(rb.val, c.key)}.${both ? ' Both off.' : ''}${note ? ' Has a note.' : ''}`;
    return `<button type="button" class="${cls.join(' ')}" data-action="cday" data-key="${c.key}" aria-label="${esc(label)}"><span class="dtop"><span class="dnum">${c.d}</span><span class="marks">${note ? NOTE_MARK : ''}</span></span>${blockHTML(ra.val, 'sm')}${blockHTML(rb.val, 'sm')}</button>`;
  }).join('');
  const runs = sharedRuns(a, b, tk, 182);
  const runRows = runs.slice(0, 24).map(r => {
    const s = numToKey(r.start), e = numToKey(r.end), len = r.end - r.start + 1;
    const range = len === 1 ? fmtShort(s) : `${fmtShort(s)} to ${fmtShort(e)}`;
    return `<button type="button" class="run" data-action="jump" data-key="${s}"><span>${range}</span><span class="len">${len} day${len === 1 ? '' : 's'}</span></button>`;
  }).join('');
  return `
    <div class="pair">
      <div class="field"><label for="cmp-a">Top row</label><select class="input" id="cmp-a">${opt(a)}</select></div>
      <span class="vs">and</span>
      <div class="field"><label for="cmp-b">Bottom row</label><select class="input" id="cmp-b">${opt(b)}</select></div>
    </div>
    <div class="board">${monthBar()}
    <div class="grid">${dowHeader().map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div></div>
    <ul class="legend"><li><span class="sw both"></span>Both off</li><li>${NOTE_MARK}Has a note</li><li class="muted">Leave types ticked as a day off count as off. Tap a day for details.</li></ul>
    <section class="card${runRows ? ' sharecard' : ''}">
      <h3 class="h sm">Upcoming shared days off</h3>
      ${runRows ? `<div class="runs">${runRows}</div><p class="hint">Next 26 weeks. Tap a row to jump to that month.</p>`
        : `<p class="muted">None in the next 26 weeks${hasPattern(a) && hasPattern(b) ? '' : '. Both people need a roster first'}.</p>`}
    </section>
    ${pairLeave(a, b)}`;
}
function setupRoster() {
  const people = crew().map(p => `<button type="button" class="row" data-action="edit-person" data-id="${esc(p.id)}">
      <span class="grow"><strong>${esc(p.name)}</strong><small>${hasPattern(p.id) ? rosterLine(p.id) : 'No roster yet'}</small></span>
      ${p.id === meId() ? '<span class="tag you">You</span>' : ''}
      <span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`).join('');
  const types = state.types.map(t => `<button type="button" class="row" data-action="edit-type" data-id="${esc(t.id)}">
      ${blockHTML(t.id)}
      <span class="grow"><strong>${esc(t.name)}</strong><small>${esc(typeSummary(t))}</small></span>
      ${t.leave ? '<span class="tag">Leave</span>' : t.off ? '<span class="tag">Day off</span>' : ''}
      <span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`).join('');

  let patternBlock = '<p class="muted">Add your name first.</p>';
  if (state.people.length) {
    const pp = (ui.patPerson && inCrew(ui.patPerson)) ? ui.patPerson : activePerson();
    const list = state.patterns[pp] || [];
    const segs = list.map((s, i) => {
      const next = list[i + 1];
      const until = next ? ` · until ${fmtLong(numToKey(keyToNum(next.start) - 1))}` : ' · ongoing';
      return `<button type="button" class="seg" data-action="edit-pattern" data-pid="${esc(pp)}" data-sid="${esc(s.id)}">
        <span class="meta"><strong>From ${fmtLong(s.start)}</strong><small>${s.slots.length}-day cycle${until}</small></span>
        <span class="minislots">${s.slots.map(v => blockHTML(v, 'sm')).join('')}</span></button>`;
    }).join('');
    patternBlock = `
      ${crew().length > 1 ? `<div class="chips" role="group" aria-label="Whose patterns">${crew().map(p =>
        `<button type="button" class="chip" data-action="pick-pat-person" data-id="${esc(p.id)}" aria-pressed="${p.id === pp}">${esc(p.name)}</button>`).join('')}</div>` : ''}
      ${segs || (state.filled[pp] ? '' : '<p class="muted">No roster yet.</p>')}
      ${filledRow(pp)}
      <div class="tools"><button type="button" class="btn primary" data-action="add-pattern" data-pid="${esc(pp)}" ${state.types.length ? '' : 'disabled'}>${list.length ? 'Add pattern change' : 'Add pattern'}</button>
        <button type="button" class="btn" data-action="fill" data-pid="${esc(pp)}" ${state.types.length ? '' : 'disabled'}>Fill in a roster</button></div>
      <p class="hint">${state.types.length ? 'A pattern repeats by itself. If your shifts don’t repeat, fill in each week, fortnight or month as it comes out. Leave and single changes stay on top of either.' : 'Create a shift type first.'}</p>`;
  }
  return `<section class="card">
      <div class="sechead"><h2 class="h sm">${Native.plus ? 'People' : 'You'}</h2>${Native.plus || !people ? `<button type="button" class="btn sm" data-action="add-person">${people ? 'Add person' : 'Add your name'}</button>` : ''}</div>
      ${people ? `<div class="rows">${people}</div>` : ''}
      ${people && !Native.plus ? lockedRow('people', 'Add someone else’s roster') : ''}
    </section>
    <section class="card">
      <div class="sechead"><h2 class="h sm">Shift types</h2><button type="button" class="btn sm" data-action="add-type">Add type</button></div>
      ${types ? `<div class="rows">${types}</div>` : '<p class="muted">No shift types yet. Add your rostered shifts plus extras like Training or Annual Leave.</p>'}
    </section>
    <section class="card">
      <h2 class="h sm">Roster</h2>
      ${patternBlock}
    </section>`;
}
function setupCalendar() {
  const ws = state.settings.weekStart;
  return `${noteChoices()}
    ${hoursSetup()}
    <section class="card"><h2 class="h sm">Upcoming leave</h2>
      <div class="sechead"><span class="grow" id="leavePanel-lab"><strong>Show it on the calendar</strong><small class="muted block">${Native.plus ? 'Leave for both people is always under Compare too.' : 'Your leave stays marked on its days either way.'}</small></span><button type="button" class="switch" role="switch" aria-checked="${ui.leavePanel}" aria-labelledby="leavePanel-lab" data-action="note-choice" data-k="leavePanel"><span></span></button></div></section>
    <section class="card"><h2 class="h sm">Week</h2>
      <div class="sechead wrap"><span>Week starts on</span>
        <span class="segmented" role="group" aria-label="Week starts on">
          <button type="button" data-action="week-start" data-v="1" aria-pressed="${ws === 1}">Monday</button>
          <button type="button" data-action="week-start" data-v="0" aria-pressed="${ws === 0}">Sunday</button>
        </span></div></section>`;
}
const setIcon24 = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Setup is a short menu; each part opens on a screen of its own. The name, its icon, what it says underneath, and its screen
const SECTIONS = {
  'set-roster': ['Rosters and shifts', '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', () => [crew().length > 1 ? plural(crew().length, 'person').replace('persons', 'people') : crew().length ? crew()[0].name : 'Start with your name', state.types.length ? plural(state.types.length, 'shift type') : ''], setupRoster],
  'set-payday': ['Payday', '<rect x="3" y="6.500" width="18" height="11" rx="2.500"/><circle cx="12" cy="12" r="2.600"/><path d="M6.500 12h.01M17.500 12h.01"/>', () => [state.settings.pay ? payRule(state.settings.pay) : 'Not set'], () => payCard()],
  'set-remind': ['Reminders', '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>', () => [ui.remind.on ? `${LEADS.find(([v]) => v === ui.remind.lead)[1]} before each shift` : 'Off'], () => remindCard()],
  'set-calendar': ['Calendar and notes', '<path d="M6.500 4h11A1.500 1.500 0 0 1 19 5.500V15l-5 5H6.500A1.500 1.500 0 0 1 5 18.500v-13A1.500 1.500 0 0 1 6.500 4zM14 20v-3.500a1.500 1.500 0 0 1 1.500-1.500H19M8.500 8.500h7M8.500 12h4"/>', () => ['What shows under your calendar'], setupCalendar],
  'look': ['Appearance', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>', () => [HOMES.find(([v]) => v === shownHome())[1], THEMES.find(([v]) => v === ui.theme)[1].toLowerCase()], null],   // on a screen of its own, in look.js
  'set-cal': ['Apple Calendar', '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2.200 2.200L15.500 13"/>', () => [ui.cal.on && Native.plus ? 'Kept up to date' : 'Off'], () => calCard()],
  'set-files': ['Share and back up', '<path d="M12 15V4M8.500 7L12 3.500 15.500 7"/><path d="M7 10.500H6A1.500 1.500 0 0 0 4.500 12v7A1.500 1.500 0 0 0 6 20.500h12a1.500 1.500 0 0 0 1.500-1.500v-7a1.500 1.500 0 0 0-1.500-1.500h-1"/>', () => [ui.lastBackup ? `Last backup ${fmtShort(ui.lastBackup)}` : 'Send a roster, or save everything'], () => filesCard()],
  'set-about': ['About', '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8h.01"/>', () => ['The guide, Vigilia Plus and help'], () => aboutCard()]
};
function viewSetup() {
  return `${tipCard('setup')}<nav class="card setmenu" aria-label="Setup">${Object.entries(SECTIONS).map(([id, [name, icon, about]]) => `<a class="row" href="#${id}"><span class="seticon">${setIcon24(icon)}</span><span class="grow"><strong>${name}</strong><small>${about().filter(Boolean).map(esc).join(', ')}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></a>`).join('')}</nav>`;
}
const backBar = (to, where, title, more = '') => `<div class="backbar"><a class="iconbtn" href="#${to}" aria-label="Back to ${where}">${ICON_PREV}</a><h2 class="h">${title}</h2>${more}</div>`;
const viewSection = id => backBar('setup', 'Setup', SECTIONS[id][0]) + SECTIONS[id][3]();

/* ---------- Sheets ---------- */
let sheetCloseTimer = null;
let pageAt = 0;   // where the page was before a popup opened. iOS can slide it along to make room for the keyboard, and doesn't always put it back
const pageBack = () => { if (Math.abs(window.scrollY - pageAt) > 1) window.scrollTo(0, pageAt); };
function openSheet(obj) {
  sheet = obj;
  if (obj.kind === 'type') delete pickedSet.type;
  clearTimeout(sheetCloseTimer);
  const wrap = $('#sheet'), panel = $('#sheet-panel');
  wrap.classList.remove('closing');
  panel.style.transform = '';
  renderSheet();
  if (wrap.hidden) { pageAt = window.scrollY; wrap.hidden = false; void panel.offsetHeight; }
  wrap.classList.add('open');
  document.body.style.overflow = 'hidden';
  const focusEl = obj.focus ? $(obj.focus) : null;
  (focusEl || panel).focus({ preventScroll: true });
}
function closeSheet(immediate) {
  sheet = null;
  const wrap = $('#sheet'), panel = $('#sheet-panel');
  if (wrap.hidden) return;
  const finish = () => {
    wrap.hidden = true;
    wrap.classList.remove('open', 'closing');
    panel.innerHTML = ''; panel.style.transform = '';
    document.body.style.overflow = '';
    pageBack();
  };
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  clearTimeout(sheetCloseTimer);
  if (immediate || reduceMotion()) { finish(); return; }
  panel.classList.remove('dragging');
  wrap.classList.remove('open');
  wrap.classList.add('closing');
  panel.style.transform = '';
  sheetCloseTimer = setTimeout(finish, 260);
}
function sheetHead(title, sub) {
  return `<div class="grabber" aria-hidden="true"></div><div class="sheethead"><div><h2 id="sheet-title" class="h">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
    <button type="button" class="iconbtn" data-action="sheet-close" aria-label="Close">${ICON_CLOSE}</button></div>`;
}
function renderSheet() {
  if (!sheet) return;
  const panel = $('#sheet-panel');
  const top = panel.scrollTop;
  const fn = { tour: sheetTour, chapter: sheetChapter, pay: sheetPay, fill: sheetFill, day: sheetDay, cday: sheetCDay, plus: sheetPlus, picture: sheetPicture, share: sheetShare, incoming: sheetIncoming, 'theme-share': sheetThemeShare, 'theme-in': sheetThemeIn, 'theme-save': sheetThemeSave, 'theme-paste': sheetThemePaste, type: sheetType, person: sheetPerson, pattern: sheetPattern, confirm: sheetConfirm }[sheet.kind];
  panel.innerHTML = fn(sheet);
  panel.scrollTop = top;
}
function cycleInfo(pid, key) {
  let best = null;
  for (const seg of (state.patterns[pid] || [])) {
    if (seg.slots.length && seg.start <= key && (!best || seg.start > best.start)) best = seg;
  }
  if (!best) return null;
  const len = best.slots.length;
  const diff = keyToNum(key) - keyToNum(best.start);
  return { day: ((diff % len) + len) % len + 1, len, slots: best.slots };
}
function cycleHTML(ci) {
  if (!ci || ci.len > 28) return '';
  return `<div class="cycle" role="img" aria-label="Day ${ci.day} of ${ci.len} in the cycle">${ci.slots.map((v, i) =>
    `<span class="cy${i === ci.day - 1 ? ' on' : ''}">${blockHTML(v, 'sm')}</span>`).join('')}</div>`;
}
function sheetDay(s) {
  const r = resolve(s.pid, s.key);
  const p = personById(s.pid);
  const ci = cycleInfo(s.pid, s.key);
  const opts = [{ val: '__roster', name: 'As rostered', sub: describe(r.base, s.key), sw: '<span class="sw roster"></span>' }];
  for (const t of state.types) opts.push({ val: t.id, name: t.name, sub: timeRange(startFor(t, s.key), t.len) || (t.off ? 'Day off' : ''), sw: `<span class="sw" style="background:${colourOf(t)}"></span>` });
  opts.push({ val: 'off', name: 'Off', sub: '', sw: '<span class="sw offsw"></span>' });
  const paid = s.pid === meId() && isPayday(s.key);
  return `${sheetHead(fmtLong(s.key), `${paid ? 'Payday · ' : ''}${esc(p.name)}${ci ? ` · Day ${ci.day} of ${ci.len}` : ''} · rostered: ${esc(describe(r.base, s.key))}`)}
    ${cycleHTML(ci)}
    <div class="opts">${opts.map(o => `<button type="button" class="opt" data-action="day-choose" data-val="${esc(o.val)}" aria-pressed="${s.choice === o.val}">${o.sw}<span class="optx"><span>${esc(o.name)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span></button>`).join('')}</div>
    ${state.types.length ? '' : '<p class="hint">Add shift types in Setup to see them here.</p>'}
    <div class="field">
      <label for="f-until">Through to (optional)</label>
      <input class="input" type="date" id="f-until" data-field="until" min="${s.key}" value="${esc(s.until || '')}">
      <small class="muted">Puts the same shift on every day up to this date. Handy for a block of leave.</small>
      ${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}
    </div>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="day-save">Save</button></div>`;
}
function sheetCDay(s) {
  const [a, b] = comparePair();
  const row = pid => {
    const r = resolve(pid, s.key);
    return `<div class="row static">${blockHTML(r.val)}<span class="grow"><strong>${esc(personById(pid).name)}</strong><small>${esc(describe(r.val, s.key))}</small></span></div>`;
  };
  const both = isOff(resolve(a, s.key).val) && isOff(resolve(b, s.key).val);
  return `${sheetHead(fmtLong(s.key), both ? 'Both off' : '')}
    <div class="rows">${row(a)}${row(b)}</div>
    ${noteRow(s.key)}
    <div class="actions"><button type="button" class="btn primary" data-action="sheet-close">Done</button></div>`;
}
function sheetType(s) {
  const d = s.draft;
  const c = safeColor(d.color);
  return `${sheetHead(d.id ? 'Edit shift type' : 'New shift type')}
    <div><span class="blk lg" id="type-prev" style="background:${c};color:${textOn(c)}">${esc(labelOf(d) || 'Label')}</span></div>
    <div class="field">
      <label for="f-name">Name</label>
      <input class="input" id="f-name" data-field="name" maxlength="30" autocomplete="off" placeholder="e.g. Court" value="${esc(d.name)}">
    </div>
    <div class="field">
      <label for="f-label">Calendar label</label>
      <input class="input" id="f-label" data-field="label" maxlength="5" autocomplete="off" placeholder="${esc(autoLabel(d.name) || 'Auto')}" value="${esc(d.label)}">
      <small class="muted">Up to 5 characters, shown in each calendar square. Leave blank to use the placeholder.</small>
    </div>
    <div class="field">
      <span class="lbl">Colour</span>
      ${colourPicker('type', c, { act: 'type-colour', attr: 'c', own: ['f-color', 'Custom colour', 'data-field="color"'] })}
    </div>
    <div class="twocol">
      <div class="field">
        <label for="f-start">Start time (optional)</label>
        <input class="input" type="time" id="f-start" data-field="start" value="${esc(d.start)}">
      </div>
      <div class="field">
        <label for="f-len">Length in hours (optional)</label>
        <input class="input" type="number" id="f-len" data-field="len" inputmode="decimal" min="0.25" max="24" step="0.25" placeholder="e.g. 10" value="${esc(d.len)}">
      </div>
    </div>
    <div class="field">
      <label for="f-brk">Unpaid break in minutes (optional)</label>
      <input class="input" type="number" id="f-brk" data-field="brk" inputmode="numeric" min="0" max="240" step="5" placeholder="e.g. 30" value="${esc(d.brk || '')}">
      <small class="muted">Taken off when Vigilia adds up your hours. The finish time doesn’t change.</small>
    </div>
    <div class="field">
      <span class="lbl">Start time rules</span>
      ${d.rules.map((r, i) => `<div class="rule">
        <div class="daychips" role="group" aria-label="Days for rule ${i + 1}">${weekOrder().map(wd =>
          `<button type="button" class="daychip" data-action="rule-day" data-i="${i}" data-d="${wd}" aria-pressed="${r.days.includes(wd)}">${DOW[wd]}</button>`).join('')}</div>
        <div class="rulerow">
          <label for="f-rs-${i}">Starts at</label>
          <input class="input" type="time" id="f-rs-${i}" data-field="rule-start" data-i="${i}" value="${esc(r.start)}">
          <button type="button" class="btn sm danger" data-action="rule-del" data-i="${i}">Remove</button>
        </div>
      </div>`).join('')}
      <div><button type="button" class="btn sm" data-action="rule-add">Add start time rule</button></div>
      <small class="muted">On the days you tick, the rule's start time replaces the default. The length stays the same, so the finish time moves too.</small>
    </div>
    <label class="check" for="f-off"><input type="checkbox" id="f-off" data-field="off" ${d.off ? 'checked' : ''}>
      <span><strong>Counts as a day off</strong><small>For rest days, leave and anything else that isn’t work.</small></span></label>
    <label class="check" for="f-leave"><input type="checkbox" id="f-leave" data-field="leave" ${d.leave ? 'checked' : ''}>
      <span><strong>Counts as leave</strong><small>Lists these days under Upcoming leave.</small></span></label>
    ${s.err ? `<p class="err" style="margin:0">${esc(s.err)}</p>` : ''}
    <div class="actions">${d.id ? '<button type="button" class="btn danger" data-action="type-delete">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="type-save">Save</button></div>`;
}
function sheetPerson(s) {
  const d = s.draft;
  return `${sheetHead(d.id ? 'Edit name' : state.people.length ? 'Add person' : 'Your name')}
    <div class="field">
      <label for="f-pname">Name</label>
      <input class="input" id="f-pname" data-field="name" maxlength="40" autocomplete="off" value="${esc(d.name)}">
      ${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}
    </div>
    ${d.id && crew().length > 1 ? `<label class="check" for="f-me"><input type="checkbox" id="f-me" ${d.me ? 'checked' : ''} ${d.id === meId() ? 'disabled' : ''}>
      <span><strong>This is me</strong><small>Widgets and reminders follow this person.</small></span></label>` : ''}
    <div class="actions">${d.id ? '<button type="button" class="btn danger" data-action="person-delete">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="person-save">Save</button></div>`;
}
function previewStrip(d) {
  if (!d.slots.length || !isKey(d.start)) return '<span class="muted">Add shifts to see the first two weeks.</span>';
  const s = keyToNum(d.start);
  return `<div class="strip">${Array.from({ length: 14 }, (_, i) => {
    const k = numToKey(s + i);
    const v = d.slots[i % d.slots.length];
    const t = v && v !== 'off' ? typeById(v) : null;
    const st = t ? startFor(t, k) : '';
    return `<div class="sday"><span>${DOW[keyDate(k).getUTCDay()]}</span><span class="d">${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}</span>${blockHTML(v, 'sm')}<span class="d">${st ? fmtTime(st) : ''}</span></div>`;
  }).join('')}</div>`;
}
function sheetPattern(s) {
  const d = s.draft;
  const p = personById(d.pid);
  const slots = d.slots.map((v, i) => `<button type="button" class="slot" data-action="pat-slot" data-i="${i}" aria-pressed="${s.sel === i}" aria-label="Slot ${i + 1}: ${esc(describe(v))}"><span class="idx">${i + 1}</span>${blockHTML(v, 'sm')}</button>`).join('');
  const palette = state.types.map(t => `<button type="button" data-action="pat-add" data-val="${esc(t.id)}"><span class="sw" style="background:${safeColor(t.color)}"></span>${esc(t.name)}</button>`).join('')
    + `<button type="button" data-action="pat-add" data-val="off"><span class="sw offsw"></span>Off</button>`;
  return `${sheetHead(d.sid ? 'Edit pattern' : 'New pattern', esc(p.name))}
    <div class="field">
      <label for="f-pstart">Start date</label>
      <input class="input" type="date" id="f-pstart" data-field="start" value="${esc(d.start)}">
      <small class="muted">Slot 1 falls on this date, then the cycle repeats.</small>
    </div>
    <div class="field">
      <span class="lbl">Cycle · ${d.slots.length} day${d.slots.length === 1 ? '' : 's'}</span>
      ${slots ? `<div class="slots">${slots}</div>` : '<p class="muted" style="margin:0">Tap shifts below in order to build the cycle.</p>'}
    </div>
    <div class="field">
      <span class="lbl">${s.sel != null ? `Replace slot ${s.sel + 1} with` : 'Add to the end'}</span>
      <div class="palette">${palette}</div>
      <div class="tools">
        ${s.sel != null ? `<button type="button" class="btn sm" data-action="pat-remove">Remove slot ${s.sel + 1}</button>` : ''}
        ${d.slots.length && s.sel == null ? '<button type="button" class="btn sm" data-action="pat-undo">Undo last</button>' : ''}
        ${d.slots.length ? '<button type="button" class="btn sm" data-action="pat-clear">Clear all</button>' : ''}
      </div>
      <small class="muted">Tap a slot to select it, then tap a shift to swap it in.</small>
    </div>
    <div class="field">
      <span class="lbl">First two weeks</span>
      <div class="strip-wrap" id="pat-prev">${previewStrip(d)}</div>
    </div>
    ${s.err ? `<p class="err" style="margin:0">${esc(s.err)}</p>` : ''}
    <div class="actions">${d.sid ? '<button type="button" class="btn danger" data-action="pat-delete">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="pat-save">Save</button></div>`;
}
function sheetConfirm(s) {
  return `${sheetHead(esc(s.title))}
    <p style="margin:0">${esc(s.body)}</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="confirm-yes" style="background:var(--danger);border-color:var(--danger);color:#fff">${esc(s.yes)}</button></div>`;
}

/* ---------- Actions ---------- */
function openDay(key) {
  const pid = activePerson();
  if (!pid) return;
  const r = resolve(pid, key);
  openSheet({ kind: 'day', pid, key, choice: r.overridden ? r.val : '__roster', until: '', err: '' });
}
function saveDay() {
  const s = sheet;
  let end = s.key;
  if (s.until) {
    if (!isKey(s.until) || s.until < s.key) { s.err = 'Pick a date on or after this day.'; renderSheet(); return; }
    if (keyToNum(s.until) - keyToNum(s.key) >= MAX_RANGE) { s.err = 'Keep a repeat to one year or less.'; renderSheet(); return; }
    end = s.until;
  }
  const map = state.overrides[s.pid] || (state.overrides[s.pid] = {});
  for (let n = keyToNum(s.key); n <= keyToNum(end); n++) {
    const k = numToKey(n);
    if (s.choice === '__roster' || patternSlot(s.pid, k) === s.choice) delete map[k];
    else map[k] = s.choice;
  }
  if (!Object.keys(map).length) delete state.overrides[s.pid];
  closeSheet();
  commit(end === s.key ? 'Day updated' : `${keyToNum(end) - keyToNum(s.key) + 1} days updated`);
}
function openType(id) {
  const t = id ? typeById(id) : null;
  const used = new Set(state.types.map(x => x.color));
  const fresh = (PRESETS.find(([c]) => !used.has(c)) || PRESETS[0])[0];
  openSheet({ kind: 'type', err: '',
    draft: t
      ? { ...t, len: t.len == null ? '' : String(t.len), rules: t.rules.map(r => ({ days: [...r.days], start: r.start })) }
      : { id: null, name: '', label: '', color: fresh, start: '', len: '', brk: '', rules: [], off: false, leave: false } });
}
function saveType() {
  const d = sheet.draft;
  const fail = msg => { sheet.err = msg; renderSheet(); };
  const name = d.name.trim();
  if (!name) return fail('Give the shift a name.');
  let len = null;
  const lenRaw = String(d.len == null ? '' : d.len).trim();
  if (lenRaw !== '') {
    len = Number(lenRaw);
    if (!(len > 0 && len <= 24)) return fail('Length must be more than 0 and no more than 24 hours.');
    len = Math.round(len * 100) / 100;
  }
  const brk = Number(String(d.brk || '').trim() || 0);
  if (!(Number.isInteger(brk) && brk >= 0 && brk <= 240)) return fail('A break is a whole number of minutes, up to 240.');
  if (brk && !len) return fail('Give the shift a length as well, so the break can come off it.');
  if (brk && brk >= len * 60) return fail('The break can’t be as long as the shift.');
  const seen = new Set();
  for (const r of d.rules) {
    if (!r.days.length) return fail('Tick at least one day in each start time rule.');
    if (!/^\d{2}:\d{2}$/.test(r.start)) return fail('Give each start time rule a start time.');
    for (const wd of r.days) {
      if (seen.has(wd)) return fail(`${DOW[wd]} appears in more than one rule. Each day can only have one.`);
      seen.add(wd);
    }
  }
  const clean = {
    name: name.slice(0, 30), label: d.label.trim().slice(0, 5), color: safeColor(d.color),
    start: /^\d{2}:\d{2}$/.test(d.start) ? d.start : '', off: !!d.off || !!d.leave, leave: !!d.leave, len, brk,
    rules: d.rules.map(r => ({ days: [...r.days].sort(), start: r.start }))
  };
  if (d.id) Object.assign(typeById(d.id), clean);
  else state.types.push({ id: newId(), ...clean });
  closeSheet();
  commit('Shift type saved');
}
function deleteType() {
  const id = sheet.draft.id;
  const t = typeById(id);
  let slots = 0, ovs = 0;
  for (const pid in state.filled) for (const k in state.filled[pid]) if (state.filled[pid][k] === id) slots++;
  for (const pid in state.patterns) for (const seg of state.patterns[pid]) for (const v of seg.slots) if (v === id) slots++;
  for (const pid in state.overrides) for (const k in state.overrides[pid]) if (state.overrides[pid][k] === id) ovs++;
  const bits = [];
  if (slots) bits.push(`${slots} rostered day${slots === 1 ? '' : 's'} will change to Off`);
  if (ovs) bits.push(`${ovs} calendar change${ovs === 1 ? '' : 's'} will go back to the rostered shift`);
  openSheet({ kind: 'confirm', title: `Delete ${t.name}?`, yes: 'Delete',
    body: bits.length ? `${bits.join(', and ')}.` : 'It isn\'t used anywhere yet.',
    onYes: () => {
      state.types = state.types.filter(x => x.id !== id);
      for (const pid in state.filled) for (const k in state.filled[pid]) if (state.filled[pid][k] === id) state.filled[pid][k] = 'off';
      for (const pid in state.patterns) for (const seg of state.patterns[pid]) seg.slots = seg.slots.map(v => v === id ? 'off' : v);
      for (const pid in state.overrides) {
        for (const k in state.overrides[pid]) if (state.overrides[pid][k] === id) delete state.overrides[pid][k];
        if (!Object.keys(state.overrides[pid]).length) delete state.overrides[pid];
      }
    } });
}
function openPerson(id) {
  if (!id && state.people.length && !Native.plus) { needPlus('people', () => openPerson(null)); return; }
  const p = id ? personById(id) : null;
  openSheet({ kind: 'person', err: '', draft: p ? { ...p, me: p.id === meId() } : { id: null, name: '' } });
}
function savePerson() {
  const d = sheet.draft;
  const name = d.name.trim();
  if (!name) { sheet.err = 'Enter a name.'; renderSheet(); return; }
  if (state.people.some(p => p.id !== d.id && p.name.toLowerCase() === name.toLowerCase())) { sheet.err = 'Someone already has that name.'; renderSheet(); return; }
  if (d.id) { personById(d.id).name = name.slice(0, 40); if (d.me) state.settings.me = d.id; }
  else {
    const id = newId();
    state.people.push({ id, name: name.slice(0, 40) });
    if (!ui.person) { ui.person = id; saveUI(); }
  }
  closeSheet();
  commit();
}
function deletePerson() {
  const p = personById(sheet.draft.id);
  openSheet({ kind: 'confirm', title: `Delete ${p.name}?`, yes: 'Delete',
    body: `This removes ${p.name}’s roster and calendar changes as well.`,
    onYes: () => {
      state.people = state.people.filter(x => x.id !== p.id);
      delete state.patterns[p.id];
      delete state.filled[p.id];
      delete state.overrides[p.id];
      if (state.settings.me === p.id) delete state.settings.me;
    } });
}
function openPattern(pid, sid) {
  if (!pid || !personById(pid)) return;
  const seg = sid ? (state.patterns[pid] || []).find(x => x.id === sid) : null;
  openSheet({ kind: 'pattern', sel: null, err: '',
    draft: { pid, sid: seg ? seg.id : null, start: seg ? seg.start : todayKey(), slots: seg ? [...seg.slots] : [] } });
}
function savePattern() {
  const d = sheet.draft;
  const p = personById(d.pid);
  if (!isKey(d.start)) { sheet.err = 'Pick a start date.'; renderSheet(); return; }
  if (!d.slots.length) { sheet.err = 'Add at least one shift to the cycle.'; renderSheet(); return; }
  const list = state.patterns[d.pid] || (state.patterns[d.pid] = []);
  if (list.some(x => x.id !== d.sid && x.start === d.start)) { sheet.err = `Another pattern for ${p.name} already starts on ${fmtLong(d.start)}.`; renderSheet(); return; }
  if (d.sid) { const seg = list.find(x => x.id === d.sid); seg.start = d.start; seg.slots = [...d.slots]; }
  else list.push({ id: newId(), start: d.start, slots: [...d.slots] });
  list.sort((x, y) => x.start < y.start ? -1 : 1);
  ui.patPerson = d.pid; saveUI();
  closeSheet();
  commit('Pattern saved');
}
function deletePattern() {
  const d = sheet.draft;
  const seg = (state.patterns[d.pid] || []).find(x => x.id === d.sid);
  openSheet({ kind: 'confirm', title: 'Delete this pattern?', yes: 'Delete',
    body: `The pattern starting ${fmtLong(seg.start)} will be removed. Any earlier pattern carries on in its place.`,
    onYes: () => {
      state.patterns[d.pid] = state.patterns[d.pid].filter(x => x.id !== d.sid);
      if (!state.patterns[d.pid].length) delete state.patterns[d.pid];
    } });
}
let monthBusy = false;
function changeMonth(delta) {
  let m = ui.m + delta, y = ui.y;
  while (m < 0) { m += 12; y--; }
  while (m > 11) { m -= 12; y++; }
  goMonth(y, m);
}
// Slide the grid out, swap the month, spring the new one in from the other side.
function goMonth(y, m) {
  const dir = Math.sign((y * 12 + m) - (ui.y * 12 + ui.m));
  const grid = $('#main .grid');
  if (!dir) { if (grid) grid.style.transform = ''; return; }
  if (monthBusy) return;
  Native.send({ t: 'tick' });
  const mv = moveFrames(shownLook().moves, dir, (grid && grid.style.transform) || 'translateX(0px)');
  if (reduceMotion() || !mv || !grid || !grid.animate) { ui.y = y; ui.m = m; render(); return; }
  monthBusy = true;
  grid.classList.add('dragging');
  const out = grid.animate(mv.out, { duration: mv.ms[0], easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  out.onfinish = () => {
    ui.y = y; ui.m = m;
    render();
    monthBusy = false;
    const g = $('#main .grid'), t = $('#main .month');
    if (g) g.animate(mv.in, { duration: mv.ms[1], easing: mv.ease });
    if (t) t.animate([{ transform: `translateX(${dir * 24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SPRING });
  };
}
// Minimise or open a panel with a height glide; the chevron turns with it.
function togglePanel(which) {
  const key = which + 'Collapsed';
  const set = collapsed => { ui[key] = collapsed; saveUI(); render(); };
  const body = document.getElementById(which + '-panelbody');
  const fold = document.querySelector(`[data-action="${which}-toggle"] .fold`);
  if (!ui[key]) {
    if (!body || reduceMotion() || !body.animate) { set(true); return; }
    if (fold) fold.classList.remove('open');
    body.style.overflow = 'hidden';
    const a = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 230, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    a.onfinish = () => set(true);
    return;
  }
  set(false);
  const nb = document.getElementById(which + '-panelbody');
  if (!nb || reduceMotion() || !nb.animate) return;
  const h = nb.offsetHeight;
  nb.style.overflow = 'hidden';
  const a = nb.animate([{ height: '0px', opacity: 0, transform: 'translateY(-8px)' }, { height: h + 'px', opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(0.2, 1.1, 0.3, 1)' });
  a.onfinish = () => { nb.style.overflow = ''; };
  const nf = document.querySelector(`[data-action="${which}-toggle"] .fold`);
  if (nf) nf.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], { duration: 420, easing: SPRING });
}
// Cards rise in one after another when a screen opens.
function animateIn() {
  const kind = shownLook().moves, mv = kind === 'slide' ? { in: [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], ms: [0, 460], ease: SPRING } : moveFrames(kind, 1, 'none');
  if (reduceMotion() || !mv) return;
  [...$('#main').children].slice(0, 8).forEach((el, i) => {
    if (el.animate) el.animate(mv.in, { duration: mv.ms[1], delay: i * 40, easing: mv.ease, fill: 'backwards' });
  });
}
function popGrid() {
  const g = $('#main .grid');
  if (g && g.animate && !reduceMotion()) g.animate([{ opacity: 0.2, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: SPRING });
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  if ((a === 'day' || a === 'cday') && performance.now() < suppressClickUntil) return;
  switch (a) {
    case 'prev': changeMonth(-1); break;
    case 'next': changeMonth(1); break;
    case 'today': { const t = new Date(); goMonth(t.getFullYear(), t.getMonth()); break; }
    case 'jump': { const k = el.dataset.key; window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); goMonth(+k.slice(0, 4), +k.slice(5, 7) - 1); break; }
    case 'undo': undo(); break;
    case 'tv': tvTap(); break;
    case 'opening': ui.opening = !ui.opening; saveUI(); render(); break;
    case 'home': setHome(el.dataset.v); break;
    case 'bg-mode': case 'bg-colour': case 'bg-pattern': case 'bg-strength': case 'grad-set': case 'grad-move': case 'grad-at': case 'grad-colour': case 'glow-day': case 'glow-colour': case 'pace': freeAction(a, el); break;
    case 'pay': case 'pay-every': case 'pay-icon': case 'pay-rain': case 'pay-play': case 'pay-save': case 'pay-remove': case 'pay-skip': case 'pay-rain-now': case 'pay-mark': case 'pay-glow': case 'pay-pic': case 'pay-photo': payAction(a, el); break;
    case 'fill': openFill(el.dataset.pid || activePerson()); break;
    case 'fill-span': case 'fill-step': case 'fill-day': case 'fill-put': case 'fill-copy': case 'fill-clear': case 'fill-save': fillAction(a, el); break;
    case 'hold-pick': case 'hold-more': case 'hold-close': case 'hold-first': holdAction(a, el); break;
    case 'chapter': openSheet({ kind: 'chapter', id: el.dataset.v, play: {} }); break;
    case 'chapter-go': case 'chapter-play': chapterAction(a, el); break;
    case 'tip-done': tipDone(el.dataset.v); render(); break;
    case 'pick-pat-person': ui.patPerson = el.dataset.id; saveUI(); render(); break;
    case 'day': openDayNote(el.dataset.key); break;
    case 'cday': openSheet({ kind: 'cday', key: el.dataset.key }); break;
    case 'add-person': openPerson(null); break;
    case 'edit-person': openPerson(el.dataset.id); break;
    case 'add-type': openType(null); break;
    case 'edit-type': openType(el.dataset.id); break;
    case 'add-pattern': openPattern(el.dataset.pid || activePerson(), null); break;
    case 'edit-pattern': openPattern(el.dataset.pid, el.dataset.sid); break;
    case 'leave-toggle': togglePanel('leave'); break;
    case 'note-add': case 'note-edit': case 'note-cancel': case 'note-save': case 'note-del': case 'note-pic-add': case 'note-pic-show': case 'note-pic-del': case 'note-past': case 'note-style': case 'note-choice': noteAction(a, el); break;
    case 'tester': Native.call({ t: 'tester', on: !Native.plus }).then(on => setPlus(on === true)).catch(() => {}); break;
    case 'tour': openTour(); break;
    case 'tour-next': case 'tour-back': case 'tour-add': case 'tour-fill': case 'tour-clear': case 'tour-day': case 'tour-end': tourAction(a, el); break;
    case 'plus': needPlus(el.dataset.why || 'compare'); break;
    case 'plus-buy': buyPlus(); break;
    case 'plus-restore': restorePlus(); break;
    case 'picture': openPicture(); break;
    case 'pic-range': case 'pic-step': case 'pic-person': case 'pic-share': case 'pic-look': pictureAction(a, el); break;
    case 'backup': shareBackup(); break;
    case 'hours-on': case 'hours-span': hoursAction(a, el); break;
    case 'cal-on': case 'cal-who': case 'cal-leave': case 'cal-settings': calAction(a, el); break;
    case 'look-tab': lookTabTo(el.dataset.v); break;
    case 'share-open': needPlus('backup', openShare); break;
    case 'share-person': shareRoster(el.dataset.id); break;
    case 'file-open': openFile(); break;
    case 'in-add': incomingAdd(); break;
    case 'in-replace': incomingReplace(); break;
    case 'in-me': incomingMe(el.dataset.id); break;
    case 'remind-toggle': toggleRemind(); break;
    case 'open-settings': Native.send({ t: 'settings' }); break;
    case 'theme-share': case 'theme-view': case 'theme-copy': case 'theme-file': case 'theme-save': case 'theme-keep': case 'theme-paste': case 'theme-read': case 'theme-show': case 'theme-for': case 'theme-tones': case 'theme-use': case 'theme-drop': case 'own-who': case 'own-look': themeAction(a, el); break;
    case 'look-theme': case 'look-accent': case 'look-set': case 'look-flip': case 'look-photo': case 'look-photo-clear': case 'look-icon': case 'look-tone': case 'look-reset': lookAction(a, el); break;
    case 'pv-fold': ui.pvSmall = !ui.pvSmall; saveUI(); render(); break;
    case 'theme': ui.theme = el.dataset.v; saveUI(); applyLook(); render(); break;
    case 'week-start': state.settings.weekStart = +el.dataset.v === 0 ? 0 : 1; commit(); break;
    case 'sheet-close': closeSheet(); break;
    case 'day-choose': sheet.choice = el.dataset.val; renderSheet(); break;
    case 'day-save': saveDay(); break;
    case 'type-colour': sheet.draft.color = el.dataset.c; renderSheet(); break;
    case 'pick-set': pickedSet[el.dataset.id] = el.dataset.v; Native.send({ t: 'tick' }); if (el.dataset.id === 'type') renderSheet(); else render(); { const b = $(`[data-action="pick-set"][data-id="${el.dataset.id}"][data-v="${el.dataset.v}"]`); if (b) b.focus({ preventScroll: true }); } break;
    case 'type-save': saveType(); break;
    case 'rule-add': if (sheet.draft.rules.length < 7) sheet.draft.rules.push({ days: [], start: '' }); sheet.err = ''; renderSheet(); break;
    case 'rule-del': sheet.draft.rules.splice(+el.dataset.i, 1); sheet.err = ''; renderSheet(); break;
    case 'rule-day': {
      sheet.err = '';
      const r = sheet.draft.rules[+el.dataset.i], wd = +el.dataset.d;
      r.days = r.days.includes(wd) ? r.days.filter(x => x !== wd) : [...r.days, wd];
      renderSheet(); break;
    }
    case 'type-delete': deleteType(); break;
    case 'person-save': savePerson(); break;
    case 'person-delete': deletePerson(); break;
    case 'pat-slot': { const i = +el.dataset.i; sheet.sel = sheet.sel === i ? null : i; renderSheet(); break; }
    case 'pat-add': {
      const v = el.dataset.val;
      if (sheet.sel != null) { sheet.draft.slots[sheet.sel] = v; sheet.sel = null; }
      else if (sheet.draft.slots.length < MAX_SLOTS) sheet.draft.slots.push(v);
      else sheet.err = `A cycle can hold up to ${MAX_SLOTS} days.`;
      renderSheet(); break;
    }
    case 'pat-remove': sheet.draft.slots.splice(sheet.sel, 1); sheet.sel = null; renderSheet(); break;
    case 'pat-undo': sheet.draft.slots.pop(); renderSheet(); break;
    case 'pat-clear': sheet.draft.slots = []; sheet.sel = null; renderSheet(); break;
    case 'pat-save': savePattern(); break;
    case 'pat-delete': deletePattern(); break;
    case 'confirm-yes': { const fn = sheet.onYes, msg = sheet.done || (sheet.yes === 'Replace' ? 'Backup restored' : 'Deleted'); closeSheet(); fn(); commit(msg); break; }
  }
});

document.addEventListener('input', e => {
  if (e.target.id && e.target.id.startsWith('look-')) { lookInput(e.target, false); return; }
  if (e.target.id === 'f-payglow' && sheet) { payGlowInput(e.target); return; }
  const f = e.target.dataset && e.target.dataset.field;
  if (f === 'ne-text' && noteEdit) { noteEdit.text = e.target.value; noteEdit.prefilled = false; return; }
  if (f === 'ne-date' && noteEdit) { noteDateChanged(e.target.value); return; }
  if (!f || !sheet) return;
  const v = e.target.value;
  if (sheet.kind === 'type') {
    if (f === 'off' || f === 'leave') return;
    if (f === 'rule-start') { const r = sheet.draft.rules[+e.target.dataset.i]; if (r) r.start = v; return; }
    sheet.draft[f] = v;
    const prev = $('#type-prev');
    if (prev) {
      const c = safeColor(sheet.draft.color);
      prev.style.background = c; prev.style.color = textOn(c);
      prev.textContent = labelOf(sheet.draft) || 'Label';
    }
    if (f === 'name') { const lab = $('#f-label'); if (lab) lab.placeholder = autoLabel(v) || 'Auto'; }
  } else if (sheet.kind === 'person') {
    sheet.draft.name = v;
  } else if (sheet.kind === 'incoming' && f === 'in-name') {
    sheet.name = v;
  } else if (sheet.kind === 'day' && f === 'until') {
    sheet.until = v;
  } else if (sheet.kind === 'pay') {
    payInput(f, e.target);
  } else if (sheet.kind === 'fill' && f === 'fill-from') {
    if (isKey(v)) fillFrom(v);
  } else if (sheet.kind === 'pattern' && f === 'start') {
    sheet.draft.start = v;
    const prev = $('#pat-prev');
    if (prev) prev.innerHTML = previewStrip(sheet.draft);
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cmp-a' || t.id === 'cmp-b') {
    const [a, b] = comparePair();
    if (t.id === 'cmp-a') { ui.a = t.value; ui.b = t.value === b ? a : b; }
    else { ui.b = t.value; ui.a = t.value === a ? b : a; }
    saveUI(); render();
    return;
  }
  if (t.id === 'remind-lead') { ui.remind.lead = +t.value; saveUI(); sendRoster(); return; }
  if (t.id && t.id.startsWith('look-')) { lookInput(t, true); return; }
  if (!sheet) return;
  if (sheet.kind === 'picture' && t.dataset.pic) { pictureAction('pic-tick', t); return; }
  if (sheet.kind === 'person' && t.id === 'f-me') sheet.draft.me = t.checked;
  if (sheet.kind === 'type' && t.dataset.field === 'off') { sheet.draft.off = t.checked; if (!t.checked) { sheet.draft.leave = false; renderSheet(); } }
  if (sheet.kind === 'type' && t.dataset.field === 'leave') { sheet.draft.leave = t.checked; if (t.checked) { sheet.draft.off = true; renderSheet(); } }
  if (sheet.kind === 'type' && t.dataset.field === 'color') { sheet.draft.color = t.value; pickedOwn(t); }   // not redrawn: that would close the colour panel
});

document.addEventListener('keydown', e => {
  if (noteEdit) { if (e.key === 'Escape') closeNote(); return; }
  if (!sheet) return;
  if (e.key === 'Escape') { closeSheet(); return; }
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') {
    e.preventDefault();
    if (sheet.kind === 'person') savePerson();
    else if (sheet.kind === 'type') saveType();
  }
});

window.addEventListener('hashchange', () => { closeSheet(true); closeNote(); closeHold(); leftScreen(); applyLook(); render(); window.scrollTo({ top: 0 }); animateIn(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyLook(); render(); });

/* ---------- Gestures ---------- */
// iOS only shows :active press styles when the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });

// Swipe the calendar left or right to change month; the grid follows your finger.
let swipe = null, suppressClickUntil = 0;
const mainEl = $('#main');
mainEl.addEventListener('touchstart', e => {
  const grid = e.target.closest('.grid');
  if (!grid || e.touches.length !== 1 || monthBusy) { swipe = null; return; }
  swipe = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, t0: performance.now(), grid, dx: 0, active: false, dead: false };
}, { passive: true });
mainEl.addEventListener('touchmove', e => {
  if (!swipe || swipe.dead) return;
  if (e.touches.length !== 1) { swipe.dead = true; return; }
  const dx = e.touches[0].clientX - swipe.x0, dy = e.touches[0].clientY - swipe.y0;
  if (!swipe.active) {
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { swipe.active = true; swipe.grid.classList.add('dragging'); }
    else if (Math.abs(dy) > 10) { swipe.dead = true; return; }
    else return;
  }
  swipe.dx = dx;
  if (!reduceMotion()) {
    swipe.grid.style.transform = `translateX(${dx}px)`;
    swipe.grid.style.opacity = String(Math.max(0.35, 1 - Math.abs(dx) / 500));
  }
  if (e.cancelable) e.preventDefault();
}, { passive: false });
function endSwipe(cancelled) {
  if (!swipe) return;
  const s = swipe; swipe = null;
  if (!s.active) return;
  suppressClickUntil = performance.now() + 400;
  const v = s.dx / Math.max(1, performance.now() - s.t0);
  s.grid.style.opacity = '';
  if (!cancelled && (Math.abs(s.dx) > 70 || Math.abs(v) > 0.5)) { changeMonth(s.dx < 0 ? 1 : -1); return; }
  s.grid.classList.remove('dragging');
  s.grid.style.transform = '';
}
mainEl.addEventListener('touchend', () => endSwipe(false));
mainEl.addEventListener('touchcancel', () => endSwipe(true));

// Behind the open note card the page stays put; only a long note scrolls, inside its own box.
$('#noted').addEventListener('touchmove', e => {
  const ta = e.target.closest('textarea');
  if (ta && ta.scrollHeight > ta.clientHeight + 1) return;
  if (e.cancelable) e.preventDefault();
}, { passive: false });

// Lock an open popup to up-and-down movement, and keep the page behind it still.
// The first movement decides the direction; anything sideways or past either end is cancelled.
let lock = null;
const sheetWrap = $('#sheet');
sheetWrap.addEventListener('touchstart', e => {
  lock = e.touches.length === 1 ? { x0: e.touches[0].clientX, y0: e.touches[0].clientY, axis: null } : null;
}, { passive: true, capture: true });
sheetWrap.addEventListener('touchmove', e => {
  if (!lock || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - lock.x0, dy = e.touches[0].clientY - lock.y0;
  if (!lock.axis) {
    if (!dx && !dy) return;
    lock.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  }
  const t = e.target, panel = t.closest('#sheet-panel');
  let allow = false;
  if (lock.axis === 'x') allow = t.matches('input[type="range"]');
  else if (panel) {
    const box = t.closest('textarea');
    const el = box && box.scrollHeight > box.clientHeight + 1 ? box : panel;
    allow = dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  }
  if (!allow && e.cancelable) e.preventDefault();
}, { passive: false, capture: true });

// Drag a popup down to close it.
const sheetPanel = $('#sheet-panel');
let drag = null;
sheetPanel.addEventListener('touchstart', e => {
  drag = null;
  if (!sheet || e.touches.length !== 1) return;
  if (e.target.closest('input, textarea, select')) return;
  const fromHead = e.target.closest('.sheethead, .grabber');
  if (sheetPanel.scrollTop > 0 && !fromHead) return;
  drag = { y0: e.touches[0].clientY, t0: performance.now(), dy: 0, active: false };
}, { passive: true });
sheetPanel.addEventListener('touchmove', e => {
  if (!drag) return;
  if (lock && lock.axis === 'x') { drag = null; return; }
  const dy = e.touches[0].clientY - drag.y0;
  if (!drag.active) {
    if (dy > 8) { drag.active = true; sheetPanel.classList.add('dragging'); }
    else if (dy < -4) { drag = null; return; }
    else return;
  }
  drag.dy = Math.max(0, dy);
  sheetPanel.style.transform = `translateY(${drag.dy}px)`;
  if (e.cancelable) e.preventDefault();
}, { passive: false });
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  sheetPanel.classList.remove('dragging');
  if (!d.active) return;
  const v = d.dy / Math.max(1, performance.now() - d.t0);
  if (d.dy > 110 || v > 0.6) closeSheet();
  else sheetPanel.style.transform = '';
}
sheetPanel.addEventListener('touchend', endDrag);
sheetPanel.addEventListener('touchcancel', endDrag);

// No zooming: the viewport setting covers most of it, and this catches the rest
['gesturestart', 'gesturechange', 'gestureend'].forEach(type => {
  document.addEventListener(type, e => e.preventDefault(), { passive: false });
});
document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
