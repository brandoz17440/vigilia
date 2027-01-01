'use strict';
/* Two quick ways to change days: press and hold one to change its shift or put leave on it, and fill in a week, fortnight or month at a time for people whose shifts don't repeat. */

/* ---------- Press and hold ---------- */
let heldAt = 0, holding = null, held = null, heldNew = false;   // a finger that's down, the day whose menu is open, and whether that finger is the last one to have touched the screen
document.addEventListener('pointerdown', () => { heldNew = false; }, true);
mainEl.addEventListener('touchstart', e => {
  clearTimeout(holding && holding.timer); holding = null;
  if (suppressClickUntil === Infinity) suppressClickUntil = 0;   // the last finger's lift never arrived
  const cell = e.target.closest('.cell[data-action="day"]');
  if (!cell || e.touches.length !== 1 || monthBusy) return;
  holding = { cell, x: e.touches[0].clientX, y: e.touches[0].clientY, timer: setTimeout(() => { const c = holding && holding.cell; holding = null; if (c && c.isConnected && !(swipe && swipe.active)) { swipe = null; suppressClickUntil = Infinity; openHold(c); } }, 430) };
}, { passive: true });
mainEl.addEventListener('touchmove', e => { if (holding && Math.hypot(e.touches[0].clientX - holding.x, e.touches[0].clientY - holding.y) > 9) { clearTimeout(holding.timer); holding = null; } }, { passive: true });
['touchend', 'touchcancel'].forEach(t => mainEl.addEventListener(t, e => {
  if (holding) { clearTimeout(holding.timer); holding = null; }
  if (suppressClickUntil === Infinity) { suppressClickUntil = performance.now() + 350; if (e.cancelable) e.preventDefault(); }   // the finger that opened the menu mustn't also press the day
}, { passive: false }));
document.addEventListener('contextmenu', e => { const c = e.target.closest('.cell[data-action="day"]'); if (c) { e.preventDefault(); if (!held) openHold(c); } });

function openHold(cell) {
  const key = cell.dataset.key, pid = activePerson(), r = resolve(pid, key), leaves = state.types.filter(t => t.leave), shifts = state.types.filter(t => !t.leave), box = $('#hold');
  Native.send({ t: 'tick' }); held = key; heldNew = true; heldAt = performance.now();
  const row = (id, name, sw, tm) => `<button type="button" class="hrow" role="menuitemradio" aria-checked="${r.val === id}" data-action="hold-pick" data-v="${esc(id)}"><span class="sw${sw ? '' : ' offsw'}"${sw ? ` style="background:${sw}"` : ''}></span><span class="grow">${esc(name)}</span>${tm ? `<small aria-hidden="true">${tm}</small>` : ''}${r.val === id ? TICK : ''}</button>`;
  const of = t => row(t.id, t.name, safeColor(t.color), fmtTime(startFor(t, key)));
  box.innerHTML = `<div class="holdback" data-action="hold-close"></div><div class="holdmenu" role="menu" aria-label="${esc(fmtLong(key))}">
      <p>${fmtShort(key)}<small>${esc(describe(r.val, key))}</small></p>
      <div class="holdlist"><h3>Leave</h3>${leaves.map(of).join('') || '<button type="button" class="hrow" role="menuitem" data-action="hold-first"><span class="sw" style="background:#1f8a52"></span><span class="grow">Annual Leave</span></button>'}
      <h3>Shifts</h3>${shifts.map(of).join('')}${row('off', 'Off', '', '')}</div>
      ${r.overridden ? `<button type="button" class="hrow" role="menuitem" data-action="hold-pick" data-v="__roster"><span class="sw roster"></span><span class="grow">${r.base == null ? 'Clear this day' : `Back to ${esc(r.base === 'off' ? 'Off' : typeById(r.base).name)}`}</span></button>` : ''}
      <button type="button" class="hrow hmore" role="menuitem" data-action="hold-more"><span class="grow">More than one day</span>${ICON_NEXT}</button></div>`;
  box.hidden = false;
  const list = box.querySelector('.holdlist'), m = box.querySelector('.holdmenu'), c = cell.getBoundingClientRect(), room = Math.max(c.top - 70, innerHeight - c.bottom - 100);
  list.style.maxHeight = `${Math.max(168, room - (m.offsetHeight - list.offsetHeight))}px`;   // the longer side of the day, so the menu doesn't cover it
  const W = innerWidth, w = m.offsetWidth, h = m.offsetHeight, left = Math.min(W - w - 12, Math.max(12, c.left + c.width / 2 - w / 2)), below = c.bottom + 10 + h < innerHeight - 86, above = c.top - 10 - h > 56, top = below ? c.bottom + 10 : above ? c.top - h - 10 : Math.max(60, (innerHeight - 40 - h) / 2);
  m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.transformOrigin = `${c.left + c.width / 2 - left}px ${below ? 0 : h}px`;
  cell.classList.add('held');
  const on = list.querySelector('[aria-checked="true"]'); if (on) list.scrollTop = Math.max(0, on.offsetTop - list.offsetHeight + 70);
  if (!reduceMotion()) m.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: SPRING });
  tipDone('hold');
}
$('#hold').addEventListener('touchmove', e => { const l = e.target.closest('.holdlist'); if ((!l || l.scrollHeight <= l.clientHeight + 1) && e.cancelable) e.preventDefault(); }, { passive: false });   // the page behind keeps still
function closeHold() {
  if (!held) return;
  held = null; $('#hold').hidden = true; $('#hold').innerHTML = '';
  document.querySelectorAll('.cell.held').forEach(c => c.classList.remove('held'));
}
function setDay(pid, key, v) {
  const map = state.overrides[pid] || (state.overrides[pid] = {});
  if (v === '__roster' || patternSlot(pid, key) === v) delete map[key]; else map[key] = v;
  if (!Object.keys(map).length) delete state.overrides[pid];
}
function holdAction(a, el) {
  const key = held, pid = activePerson();
  if (heldNew && performance.now() - heldAt < 1500) return;   // and that tap mustn't pick whatever the menu has under the finger
  if (a === 'hold-close') { if (!heldNew) closeHold(); return; }   // iOS can turn the lift that follows a hold into a tap on whatever is there now, up to a second later
  if (a === 'hold-more') { closeHold(); openDay(key); return; }
  let v = el.dataset.v;
  if (a === 'hold-first') { v = newId(); state.types.push({ id: v, name: 'Annual Leave', label: 'AL', color: '#1f8a52', start: '', off: true, leave: true, len: null, rules: [] }); }
  if (v !== '__roster' && resolve(pid, key).val === v) v = '__roster';   // the one that's on already: take it off
  setDay(pid, key, v); closeHold();
  commit(v === '__roster' ? `${fmtShort(key)} put back` : `${v === 'off' ? 'Off' : typeById(v).name}, ${fmtShort(key)}`);
}

/* ---------- Rosters that don't repeat ---------- */
const SPANS = [[7, 'Week'], [14, 'Two weeks'], [0, 'Month']];
const weekStartNum = n => n - (new Date(n * DAY_MS).getUTCDay() - state.settings.weekStart + 7) % 7;
const lastFilled = pid => Object.keys(state.filled[pid] || {}).sort().pop() || '';
const spanName = s => s === 7 ? 'week' : s === 14 ? 'two weeks' : 'month';
// The dates in the week, fortnight or month being filled in
function fillDays(s) {
  if (s.span) return Array.from({ length: s.span }, (_, i) => s.from + i);
  const k = numToKey(s.from), first = keyToNum(k.slice(0, 8) + '01');
  return Array.from({ length: lastOfMonth(k) }, (_, i) => first + i);
}
function openFill(pid) {
  if (!pid) return;
  const last = lastFilled(pid), span = ui.fillSpan, anchor = isKey(ui.fillFrom) ? keyToNum(ui.fillFrom) : weekStartNum(keyToNum(todayKey()));
  // Start on the first stretch that still has room in it
  let from = weekStartNum(keyToNum(todayKey()));
  if (span) { const aim = last && last >= todayKey() ? keyToNum(last) + 1 : keyToNum(todayKey()); from = anchor + Math.floor((aim - anchor) / span) * span; }
  else if (last && last >= todayKey()) from = keyToNum(last) + 1;
  openSheet({ kind: 'fill', pid, span, from, sel: null, set: {}, err: '' });
}
const fillVal = (s, n) => { const k = numToKey(n); return k in s.set ? s.set[k] : (state.filled[s.pid] || {})[k] ?? null; };
function sheetFill(s) {
  const p = personById(s.pid), days = fillDays(s), done = days.filter(n => fillVal(s, n) != null).length, a = days[0], b = days[days.length - 1];
  if (s.sel == null || !days.includes(s.sel)) s.sel = days.find(n => fillVal(s, n) == null) ?? null;
  const lead = s.span ? 0 : (new Date(a * DAY_MS).getUTCDay() - state.settings.weekStart + 7) % 7, heads = Array.from({ length: 7 }, (_, i) => DOW[new Date((a - lead + i) * DAY_MS).getUTCDay()]);
  const cells = days.map(n => {
    const k = numToKey(n), v = fillVal(s, n), t = v && v !== 'off' ? typeById(v) : null, lab = t ? labelOf(t) : v === 'off' ? 'Off' : '', st = t ? startFor(t, k) : '';
    return `<button type="button" class="cell${t ? ' filled' : v ? ' isoff' : ' empty'}${n === s.sel ? ' sel' : ''}"${t ? ` style="--c:${safeColor(t.color)};--t:${textOn(t.color)}"` : ''} data-action="fill-day" data-n="${n}" aria-pressed="${n === s.sel}" aria-label="${esc(fmtLong(k))}: ${v == null ? 'blank' : esc(describe(v, k))}"><span class="dtop"><span class="dnum">${+k.slice(8)}</span></span><span class="lab${t && lab.length >= 4 ? ' long' : ''}">${esc(lab)}</span><span class="tm">${st ? fmtTime(st) : ''}</span></button>`;
  }).join('');
  const back = s.span || 28, copy = days.slice(0, back).some(n => fillVal(s, n - back) != null), title = s.span ? `${fmtShort(numToKey(a))} to ${fmtShort(numToKey(b))}` : `${MONTH_FULL[+numToKey(a).slice(5, 7) - 1]} ${numToKey(a).slice(0, 4)}`;
  return `${sheetHead('Fill in a roster', crew().length > 1 ? esc(p.name) : 'For shifts that don’t repeat')}
    <span class="segmented wide" role="group" aria-label="How much at a time">${SPANS.map(([v, l]) => `<button type="button" data-action="fill-span" data-v="${v}" aria-pressed="${s.span === v}">${l}</button>`).join('')}</span>
    <div class="fillbar"><button type="button" class="iconbtn" data-action="fill-step" data-v="-1" aria-label="Earlier">${ICON_PREV}</button><strong>${title}<small>${done === days.length ? 'All filled in' : `${done} of ${days.length} days filled in`}</small></strong><button type="button" class="iconbtn" data-action="fill-step" data-v="1" aria-label="Later">${ICON_NEXT}</button></div>
    <div class="fillgrid">${heads.map(d => `<div class="dow">${d}</div>`).join('')}${'<span></span>'.repeat(lead)}${cells}</div>
    <div class="field"><span class="lbl">${s.sel == null ? 'Tap a day to change it' : `Tap the shift for ${fmtShort(numToKey(s.sel))}`}</span>
      <div class="palette">${state.types.map(t => `<button type="button" data-action="fill-put" data-val="${esc(t.id)}" ${s.sel == null ? 'disabled' : ''}><span class="sw" style="background:${safeColor(t.color)}"></span>${esc(t.name)}</button>`).join('')}<button type="button" data-action="fill-put" data-val="off" ${s.sel == null ? 'disabled' : ''}><span class="sw offsw"></span>Off</button><button type="button" data-action="fill-put" data-val="" ${s.sel == null ? 'disabled' : ''}>Blank</button></div></div>
    <div class="tools"><button type="button" class="btn sm" data-action="fill-copy" ${copy ? '' : 'disabled'}>Copy last ${spanName(s.span)}</button>${done ? `<button type="button" class="btn sm" data-action="fill-clear">Clear ${s.span === 14 ? 'these' : 'this'} ${spanName(s.span)}</button>` : ''}</div>
    ${s.span ? `<div class="field"><label for="f-from">Starts on</label><input class="input" type="date" id="f-from" data-field="fill-from" value="${numToKey(a)}"></div>` : '<p class="hint">Copy last month lines up the days of the week, from four weeks earlier.</p>'}
    <div class="actions"><button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="fill-save">Save</button></div>`;
}
function fillFrom(key) { sheet.from = keyToNum(key); sheet.sel = null; ui.fillFrom = key; saveUI(); renderSheet(); }
function fillAction(a, el) {
  const s = sheet; if (!s || s.kind !== 'fill') return;
  const days = fillDays(s);
  if (a === 'fill-span') { s.span = +el.dataset.v; ui.fillSpan = s.span; if (s.span) { s.from = weekStartNum(s.from); ui.fillFrom = numToKey(s.from); } s.sel = null; saveUI(); }
  if (a === 'fill-step') { const d = +el.dataset.v; s.from = s.span ? s.from + d * s.span : d > 0 ? days[days.length - 1] + 1 : days[0] - 1; s.sel = null; Native.send({ t: 'tick' }); }
  if (a === 'fill-day') s.sel = +el.dataset.n;
  if (a === 'fill-put') {
    s.set[numToKey(s.sel)] = el.dataset.val || null;
    const i = days.indexOf(s.sel); s.sel = days.slice(i + 1).find(n => fillVal(s, n) == null) ?? (i + 1 < days.length && el.dataset.val ? days[i + 1] : s.sel);   // on to the next blank day
    if (days.every(n => fillVal(s, n) != null) && i === days.length - 1) s.sel = days[i];
  }
  if (a === 'fill-copy') { const back = s.span || 28; for (const n of days) { const v = fillVal(s, n - back); if (v != null) s.set[numToKey(n)] = v; } s.sel = null; }
  if (a === 'fill-clear') { for (const n of days) s.set[numToKey(n)] = null; s.sel = null; }
  if (a === 'fill-save') {
    const map = { ...(state.filled[s.pid] || {}) }; let n = 0;
    for (const k in s.set) { if ((map[k] ?? null) !== s.set[k]) n++; if (s.set[k] == null) delete map[k]; else map[k] = s.set[k]; }
    if (Object.keys(map).length) state.filled[s.pid] = map; else delete state.filled[s.pid];
    if (s.span) { ui.fillFrom = numToKey(s.from); saveUI(); }
    ui.patPerson = s.pid; closeSheet(); commit(n ? `${plural(n, 'day')} saved` : 'Saved'); return;
  }
  renderSheet();
}
// In Setup: how far the filled-in roster goes
function rosterLine(pid) {
  const n = (state.patterns[pid] || []).length, last = lastFilled(pid);
  return [n ? plural(n, 'pattern') : '', last ? `filled in to ${fmtShort(last)}` : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase());
}
function filledRow(pid) {
  const map = state.filled[pid]; if (!map) return '';
  const from = keyToNum(todayKey()), days = Array.from({ length: 14 }, (_, i) => map[numToKey(from + i)]);
  return `<button type="button" class="seg" data-action="fill" data-pid="${esc(pid)}"><span class="meta"><strong>Filled in by hand</strong><small>Up to ${fmtLong(lastFilled(pid))}</small></span><span class="minislots">${days.map(v => blockHTML(v === undefined ? null : v, 'sm')).join('')}</span></button>`;
}
// On the calendar, when a filled-in roster is about to run out
function fillNudge(pid) {
  const last = lastFilled(pid), t = keyToNum(todayKey());
  if (!last || hasPattern(pid, true)) return '';
  const left = keyToNum(last) - t;
  if (left >= 7) return '';
  return `<div class="card note nudge"><span><strong>${left < 0 ? 'Your roster has run out' : `Your roster ends ${left === 0 ? 'today' : left === 1 ? 'tomorrow' : 'on ' + DAY_FULL[keyDate(last).getUTCDay()]}`}</strong><small class="muted block">Fill in the next one when it comes out.</small></span><button type="button" class="btn sm primary" data-action="fill" data-pid="${esc(pid)}">Fill it in</button></div>`;
}
