'use strict';
/* Backups and shared rosters. Backing up and restoring are free, and so is importing from the older web version.
   Sending a roster and adding someone else's are Vigilia Plus; anyone can open one to see what's in it. */
const fileName = s => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Roster';

function filesCard() {
  return `<section class="card">
      <div class="rows">
        <button type="button" class="row" data-action="share-open">${Native.plus ? '' : LOCK}<span class="grow">Send a roster to someone<small>They can open it in Vigilia and compare.</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
        <button type="button" class="row" data-action="backup"><span class="grow">Back up everything<small>${ui.lastBackup ? 'Last backup ' + fmtLong(ui.lastBackup) : 'Rosters, notes, pictures, looks and settings in one file'}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
        <button type="button" class="row" data-action="file-open"><span class="grow">Open a roster, backup or theme<small>From Files, Messages or an email.</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>
      </div>
      <p class="hint">Your roster is also part of your iPhone’s own iCloud backup, if you have that switched on.</p>
    </section>`;
}
// How Vigilia looks and is set up, for a backup. Put back through the same checks as anything else that comes in
function looksFile() {
  const { look: l, home, bg, glow, pace, tones: t } = mine();
  return { mine: { look: l, home, bg, glow, pace, tones: t }, own: worn ? { ...OWN, [worn]: nowWorn() } : OWN, themes, theme: ui.theme, remind: ui.remind, hours: ui.hours, cal: { ...ui.cal, on: false }, noteNext: ui.noteNext, noteLine: ui.noteLine, noteStyle: ui.noteStyle, leavePanel: ui.leavePanel };
}
async function wearLooks(f) {
  const o = f.looks; if (!o || typeof o !== 'object') return;   // a backup from before they were part of it
  const old = themeCode('Before the restore', mine()), d = cleanDesign(o.mine); let photo = false;
  if (f.photo) { let v = 0; try { v = await Native.call({ t: 'photo-set', data: f.photo }); } catch (_) { v = 0; } if (v > 0) { Native.photo = v; photo = true; } }
  d.look.photo = photo; worn = ''; mineKept = null; lookFor = ''; OWN = {};
  for (const [p, x] of Object.entries(o.own && typeof o.own === 'object' ? o.own : {}).slice(0, 60)) if (personById(p)) OWN[p] = cleanDesign(x);
  putOn(d);
  themes = [...(Array.isArray(o.themes) ? o.themes : []).filter(t => t && typeof t.n === 'string' && readTheme(t.code)).map(t => ({ n: t.n.slice(0, 30), code: t.code })), ...themes].filter((t, i, all) => all.findIndex(x => x.code === t.code) === i).slice(0, 23);
  keepTheme('Before the restore', old);
  if (THEMES.some(([v]) => v === o.theme)) ui.theme = o.theme;
  ui.hours = cleanHours(o.hours); ui.cal = { ...cleanCal(o.cal), on: ui.cal.on };
  for (const k of ['noteNext', 'noteLine', 'leavePanel']) if (typeof o[k] === 'boolean') ui[k] = o[k];
  ui.noteStyle = o.noteStyle === 'line' ? 'line' : 'cards';
  if (o.remind && LEADS.some(([v]) => v === o.remind.lead)) { ui.remind.lead = o.remind.lead; if (o.remind.on === true && !ui.remind.on) { let ok = false; try { ok = await Native.call({ t: 'notify' }) === true; } catch (_) { /* stays off */ } ui.remind.on = ok; } }
  Native.set(KEY_LOOK, JSON.stringify(look)); saveOwn(); saveUI(); applyLook(); render(); sendRoster();
}
async function shareBackup() {
  const o = { app: 'vigilia', kind: 'backup', version: 1, exported: new Date().toISOString(), looks: looksFile(), data: state };
  if (Native.photo > 0 && mine().look.photo) try { o.photo = await photoData(); } catch (_) { /* the rest still goes */ }
  const json = JSON.stringify(o);
  let ok = false;
  try { ok = await Native.call({ t: 'backup', name: `Vigilia backup ${todayKey()}.vigilia`, text: json, ids: keptPics() }) === true; } catch (_) { /* nothing was shared */ }
  if (ok) { ui.lastBackup = todayKey(); saveUI(); render(); showToast('Backup shared', false); }
}
function openShare() {
  if (!state.people.length) { showToast('Add your name first', false); return; }
  if (state.people.length === 1) { shareRoster(state.people[0].id); return; }
  openSheet({ kind: 'share' });
}
function sheetShare() {
  return `${sheetHead('Send a roster', 'Whose roster?')}
    <div class="rows">${state.people.map(p => `<button type="button" class="row" data-action="share-person" data-id="${esc(p.id)}"><span class="grow"><strong>${esc(p.name)}</strong><small>${hasPattern(p.id) ? 'Roster and changed days' : 'No roster yet'}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`).join('')}</div>
    <p class="hint">Sends the roster, changed days and shift types. Your notes stay with you.</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button></div>`;
}
function rosterFile(pid) {
  const used = new Set();
  const patterns = state.patterns[pid] || [], overrides = state.overrides[pid] || {}, filled = state.filled[pid] || {};
  for (const s of patterns) for (const v of s.slots) used.add(v);
  for (const k in overrides) used.add(overrides[k]);
  for (const k in filled) used.add(filled[k]);
  return { app: 'vigilia', kind: 'roster', version: 1, exported: new Date().toISOString(), person: personById(pid).name, types: state.types.filter(t => used.has(t.id)), patterns, overrides, filled };
}
async function shareRoster(pid) {
  const name = personById(pid).name;
  closeSheet();
  try { await Native.call({ t: 'file', name: fileName(name + ' roster') + '.vigilia', text: JSON.stringify(rosterFile(pid)) }); } catch (_) { showToast('The roster couldn’t be shared', false); }
}

// Reads a shared roster, a Vigilia backup, or a backup from the older web version
function readFile(text) {
  const o = JSON.parse(text);
  if (!o || typeof o !== 'object') throw new Error('empty');
  const when = isKey(String(o.exported || '').slice(0, 10)) ? String(o.exported).slice(0, 10) : null;
  if (o.app === 'vigilia' && o.kind === 'roster') {
    const s = normalise({ people: [{ id: 'x', name: o.person }], types: o.types, patterns: { x: o.patterns }, overrides: { x: o.overrides }, filled: { x: o.filled } });
    if (!s.people.length || !(s.patterns.x || []).length && !Object.keys(s.overrides.x || {}).length && !s.filled.x) throw new Error('no roster');
    return { kind: 'roster', data: s, when };
  }
  if (o.app === 'vigilia' && o.kind === 'theme') { const theme = readTheme(o.theme); if (!theme) throw new Error('not a theme'); return { kind: 'theme', theme, code: o.theme, photo: typeof o.photo === 'string' && /^[A-Za-z0-9+/=]{100,8000000}$/.test(o.photo) ? o.photo : '' }; }
  const d = o.data && (o.app === 'vigilia' || o.app === 'shift-roster') ? o.data : o;
  if (!Array.isArray(d.people) || !Array.isArray(d.types)) throw new Error('not a roster');
  const data = normalise(d), web = o.app === 'shift-roster';
  // The web version never recorded whose phone it was on. Start with the first person and let them say.
  if (web && !data.settings.me && data.people.length) data.settings.me = data.people[0].id;
  return { kind: 'backup', web, data, when, looks: web ? null : o.looks, photo: typeof o.photo === 'string' && /^[A-Za-z0-9+/=]{100,8000000}$/.test(o.photo) ? o.photo : '' };
}
async function openFile() {
  let r = null;
  try { r = await Native.call({ t: 'open' }); } catch (_) { r = ''; }
  if (r == null) return;              // closed without choosing
  incoming(r);
}
function incoming(text) {
  let f;
  try { f = readFile(text); } catch (_) { closeSheet(true); showToast('That isn’t a roster file', false); return; }
  if (f.kind === 'theme') { openTheme(f.theme, { code: f.code, photo: Native.plus ? f.photo : '' }); return; }
  openSheet({ kind: 'incoming', file: f, name: f.kind === 'roster' ? f.data.people[0].name : '', err: '' });
}
function sheetIncoming(s) {
  const f = s.file, real = state;
  const pid = f.kind === 'roster' ? 'x' : (f.data.settings.me || (f.data.people[0] || {}).id);
  let strip = '', types = '';
  try {                               // draw with the file's own shift types
    state = f.data;
    types = state.types.map(t => `<span class="tchip">${blockHTML(t.id, 'sm')}${esc(t.name)}</span>`).join('');
    if (pid) strip = weekStrip(pid);
  } finally { state = real; }
  const n = f.data.people.length, notes = new Set([...Object.keys(f.data.notes), ...Object.keys(f.data.pics)]).size, photos = Object.values(f.data.pics).flat().length;
  const changed = Object.values(f.data.overrides).reduce((sum, m) => sum + Object.keys(m).length, 0);
  const sub = f.when ? `Saved ${fmtLong(f.when)}` : '';
  const head = f.kind === 'roster' ? sheetHead(`${esc(f.data.people[0].name)}’s roster`, sub) : sheetHead(f.web ? 'Backup from the web version' : 'Vigilia backup', sub);
  const facts = f.kind === 'roster' ? '' : `<p style="margin:0">${n} ${n === 1 ? 'person' : 'people'}, ${plural(f.data.types.length, 'shift type')}, ${plural(changed, 'changed day')}, ${plural(notes, 'note')}${photos ? `, ${plural(photos, 'picture')}` : ''}.</p>`;
  const who = !f.web || n < 2 ? '' : `<div class="field"><span class="lbl">Which one is you?</span>
      <div class="chips" role="group" aria-label="Which one is you?">${f.data.people.map(p => `<button type="button" class="chip" data-action="in-me" data-id="${esc(p.id)}" aria-pressed="${p.id === pid}">${esc(p.name)}</button>`).join('')}</div>
      <small class="muted">Widgets and reminders follow this person.${Native.plus ? '' : ' Everyone else comes across too, and shows once you unlock Vigilia Plus.'}</small></div>`;
  const clash = f.kind === 'roster' && Native.plus && state.people.some(p => p.name.toLowerCase() === s.name.trim().toLowerCase());
  const body = `${facts}${who}${strip ? `<div class="field"><span class="lbl">Next two weeks${f.kind === 'backup' ? ` · ${esc(f.data.people.find(p => p.id === pid).name)}` : ''}</span><div class="strip-wrap">${strip}</div></div>` : ''}
    ${types ? `<div class="tchips">${types}</div>` : ''}`;
  if (!Native.plus && f.kind === 'roster') return `${head}${body}
    <p class="hint">Unlock Vigilia Plus to add this roster and compare it with yours.</p>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Not now</button><button type="button" class="btn primary" data-action="in-add">${LOCK} Unlock</button></div>`;
  if (f.kind === 'roster') return `${head}${body}
    <div class="field"><label for="in-name">Add as</label><input class="input" id="in-name" data-field="in-name" maxlength="40" autocomplete="off" value="${esc(s.name)}">
      ${clash ? '<small class="muted">You already have someone with this name. Adding replaces their roster with this one.</small>' : ''}${s.err ? `<small class="err">${esc(s.err)}</small>` : ''}</div>
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="in-add">${clash ? 'Replace roster' : 'Add to my rosters'}</button></div>`;
  return `${head}${body}
    ${!f.web && !Native.plus && n > 1 ? '<p class="hint">Everyone else comes back too, and shows once you unlock Vigilia Plus.</p>' : ''}
    ${isBlank() ? '' : `<p class="hint">${f.web ? 'Importing' : 'Restoring'} replaces everything in Vigilia on this iPhone.</p>`}
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="in-replace">${f.web ? 'Import' : 'Restore'}</button></div>`;
}
function weekStrip(pid) {
  const s = keyToNum(todayKey());
  return `<div class="strip">${Array.from({ length: 14 }, (_, i) => {
    const k = numToKey(s + i), v = resolve(pid, k).val, t = v && v !== 'off' ? typeById(v) : null, st = t ? startFor(t, k) : '';
    return `<div class="sday"><span>${DOW[keyDate(k).getUTCDay()]}</span><span class="d">${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}</span>${blockHTML(v, 'sm')}<span class="d">${st ? fmtTime(st) : ''}</span></div>`;
  }).join('')}</div>`;
}
function incomingAdd() {
  const s = sheet;
  if (!Native.plus) { needPlus('compare', () => openSheet(s)); return; }
  const name = s.name.trim().slice(0, 40);
  if (!name) { s.err = 'Enter a name.'; renderSheet(); return; }
  const d = s.file.data, map = new Map([['off', 'off']]);
  // Reuse a shift type when it matches one you have in every way; otherwise bring it in
  const same = t => JSON.stringify([t.name.toLowerCase(), t.label, t.color, t.start, t.len, t.brk, t.off, t.leave, t.rules]);
  for (const t of d.types) {
    const mine = state.types.find(m => same(m) === same(t));
    if (mine) map.set(t.id, mine.id);
    else { const id = newId(); map.set(t.id, id); state.types.push({ ...t, id }); }
  }
  const there = state.people.find(p => p.name.toLowerCase() === name.toLowerCase());
  const id = there ? there.id : newId();
  if (!there) state.people.push({ id, name });
  state.patterns[id] = (d.patterns.x || []).map(p => ({ id: newId(), start: p.start, slots: p.slots.map(v => map.get(v) || 'off') }));
  const ov = {};
  for (const k in d.overrides.x || {}) { const v = map.get(d.overrides.x[k]); if (v) ov[k] = v; }
  if (Object.keys(ov).length) state.overrides[id] = ov; else delete state.overrides[id];
  const fl = {};
  for (const k in d.filled.x || {}) { const v = map.get(d.filled.x[k]); if (v) fl[k] = v; }
  if (Object.keys(fl).length) state.filled[id] = fl; else delete state.filled[id];
  if (id !== meId()) { ui.a = meId(); ui.b = id; saveUI(); }
  closeSheet();
  commit(there ? `${name} updated` : `${name} added`);
  if (crew().length > 1) location.hash = 'compare';
}
const isBlank = () => !state.people.length && !state.types.length && !noteKeys().length;
function incomingMe(id) {
  sheet.file.data.settings.me = id;
  renderSheet();
}
function importWeb(data) {
  state = data;
  Object.assign(ui, { person: null, patPerson: null, a: meId(), b: null });
  saveUI();
  location.hash = 'calendar';
}
function incomingReplace() {
  const s = sheet;
  if (s.file.web) {
    const go = () => importWeb(s.file.data);
    if (isBlank()) { closeSheet(); go(); commit('Roster imported'); return; }
    openSheet({ kind: 'confirm', title: 'Replace everything?', yes: 'Replace', done: 'Roster imported', body: 'The rosters, shift types and notes in Vigilia on this iPhone will be replaced with the ones from the web version.', onYes: go });
    return;
  }
  const back = () => { state = s.file.data; wearLooks(s.file); };
  if (isBlank()) { closeSheet(); back(); commit('Backup restored'); return; }
  openSheet({ kind: 'confirm', title: 'Replace everything?', yes: 'Replace', body: 'The rosters, notes, looks and settings in Vigilia on this iPhone will be replaced with this backup.',
    onYes: back });
}
