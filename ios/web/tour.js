'use strict';
/* "See how it works": five optional steps, with a practice pattern that never touches the real roster */
const TOUR_TYPES = {
  D: { name: 'Day', label: 'D', color: '#2563c9', times: '0700-1500' },
  N: { name: 'Night', label: 'N', color: '#6b42b8', times: '2100-0700' },
  L: { name: 'Annual Leave', label: 'AL', color: '#1f8a52', times: 'Counts as leave' }
};
const TOUR_EXAMPLE = ['D', 'D', 'N', 'N', 'off', 'off', 'off', 'off'];
const TOUR_MAX = 28;
const TOUR = [
  { title: 'Start with your shifts', body: () => `
    <p>Make a shift type for each shift you work. Give it a name and a colour, then a start time and length if you like.</p>
    <div class="tourtypes">${Object.keys(TOUR_TYPES).map(k => `<div>${tourBlock(k)}<span><strong>${TOUR_TYPES[k].name}</strong><small class="muted">${TOUR_TYPES[k].times}</small></span></div>`).join('')}</div>
    <p class="muted">Leave gets a type too. Tick “Counts as leave” and Vigilia lists it for you.</p>` },
  { title: 'Tap out one cycle', body: s => `
    <p>A pattern is one full cycle, days off included. Vigilia repeats it for as long as you work it. No pattern? You can fill in each week, fortnight or month instead.</p>
    <div class="field"><div class="sechead"><span class="lbl">Try it: tap shifts in order</span><button type="button" class="tourlink" data-action="${s.cycle.length ? 'tour-clear' : 'tour-fill'}">${s.cycle.length ? 'Clear' : 'Show me one'}</button></div>
      <div class="palette">${['D', 'N', 'off'].map(v => `<button type="button" data-action="tour-add" data-val="${v}"><span class="sw${v === 'off' ? ' offsw' : ''}"${v === 'off' ? '' : ` style="background:${TOUR_TYPES[v].color}"`}></span>${tourName(v)}</button>`).join('')}</div></div>
    <p class="tourcount" role="status">${s.cycle.length ? `<strong>${s.cycle.length}-day cycle</strong>, repeated below` : 'Four weeks, waiting for a pattern'}</p>
    ${tourGrid(s, false)}
    <p class="muted">This is practice. Your own roster stays as it is.</p>` },
  { title: 'Change a day, keep the pattern', body: s => `
    <p>Swapped a shift or booked leave? Press and hold that day on your calendar and pick what it is now. The pattern carries on around it.</p>
    <p class="tourcount" role="status">${s.leave.size ? `<strong>${s.leave.size} day${s.leave.size === 1 ? '' : 's'} of leave.</strong> Tap one again to put the shift back` : '<strong>Try it:</strong> tap a day here to put leave on it'}</p>
    ${tourGrid(s, true)}
    <p class="muted">On your own calendar, a tap opens that day’s note, and holding a day can fill a whole block of leave at once.</p>` },
  { title: 'Let your iPhone keep watch', body: () => `
    <div class="tournote" role="img" aria-label="A reminder that reads: Night at 2100, starts in 2 hours"><img src="icons/Night.png" alt=""><span><strong>Night at 2100</strong><span>Starts in 2 hours</span></span></div>
    <ul class="tourlist">
      <li><strong>Reminders</strong><span>In Setup, under Reminders, turn them on and pick how early.</span></li>
      <li><strong>Widgets</strong><span>Hold an empty spot on your Home Screen, tap Edit or the plus sign, then search for Vigilia.</span></li>
      <li><strong>Pictures</strong><span>Tap the share button at the top to send someone your week, your month or your year.</span></li>
    </ul>` },
  { title: 'And there’s more', body: () => `
    ${VIS.looks()}
    <ul class="tourlist">
      <li><strong>Payday</strong><span>Marked your way on your calendar, with money rain on the day.</span></li>
      <li><strong>Backgrounds and glow</strong><span>Your own colours and patterns, in Setup under Appearance.</span></li>
      <li><strong>Vigilia Plus</strong><span>Compare rosters with someone, and unlock On duty, Philosophical, weather, themes and more.</span></li>
    </ul>
    <p class="muted">There’s a chapter on each part in the guide, in Setup under About.</p>` }
];
const tourName = v => v === 'off' ? 'Off' : TOUR_TYPES[v].name;
function tourBlock(k) { const t = TOUR_TYPES[k]; return `<span class="blk" style="background:${t.color};color:${textOn(t.color)}">${t.label}</span>`; }
function tourGrid(s, live) {
  const ws = state.settings.weekStart === 0 ? 0 : 1, now = keyToNum(todayKey());
  const from = now - (new Date(now * DAY_MS).getUTCDay() - ws + 7) % 7;
  const cyc = s.cycle.length ? s.cycle : live ? TOUR_EXAMPLE : [];
  const cells = Array.from({ length: 28 }, (_, i) => {
    const key = numToKey(from + i), v = live && s.leave.has(i) ? 'L' : cyc.length ? cyc[i % cyc.length] : null, t = TOUR_TYPES[v];
    const cls = `cell${t ? ' filled' : v ? ' isoff' : ' empty'}`, st = t ? ` style="--c:${t.color};--t:${textOn(t.color)}"` : '';
    const inner = `<span class="dtop"><span class="dnum">${+key.slice(8)}</span><span class="marks">${v === 'L' ? OV_MARK : ''}</span></span><span class="lab">${t ? t.label : v ? 'Off' : ''}</span>`;
    return live ? `<button type="button" class="${cls}"${st} data-action="tour-day" data-i="${i}" aria-label="${fmtLong(key)}: ${tourName(v)}">${inner}</button>` : `<div class="${cls}"${st}>${inner}</div>`;
  }).join('');
  return `<div class="tourgrid"${live ? '' : ' aria-hidden="true"'}>${dowHeader().map(d => `<div class="dow"${live ? ' aria-hidden="true"' : ''}>${d}</div>`).join('')}${cells}</div>`;
}
function openTour() { openSheet({ kind: 'tour', step: 0, cycle: [], leave: new Set() }); }
function sheetTour(s) {
  const last = s.step === TOUR.length - 1, done = setupProgress().done;
  return `${sheetHead(TOUR[s.step].title)}
    <div class="tourbar" role="img" aria-label="Step ${s.step + 1} of ${TOUR.length}">${TOUR.map((_, i) => `<i${i <= s.step ? ' class="on"' : ''}></i>`).join('')}</div>
    <div class="tour">${TOUR[s.step].body(s)}</div>
    <div class="actions">${last ? '' : '<button type="button" class="btn ghost" data-action="sheet-close">Skip</button>'}<span class="spacer"></span>
      ${s.step ? '<button type="button" class="btn" data-action="tour-back">Back</button>' : ''}
      <button type="button" class="btn primary" data-action="${last ? 'tour-end' : 'tour-next'}">${!last ? 'Next' : done ? 'Done' : 'Set up my roster'}</button></div>`;
}
function tourAction(a, el) {
  const s = sheet; if (!s || s.kind !== 'tour') return;
  if (a === 'tour-end') return tourEnd();
  if (a === 'tour-next' || a === 'tour-back') {
    s.step = Math.max(0, Math.min(TOUR.length - 1, s.step + (a === 'tour-next' ? 1 : -1)));
    renderSheet(); $('#sheet-panel').scrollTop = 0;
    const h = $('#sheet-title'); h.tabIndex = -1; h.focus({ preventScroll: true });   // VoiceOver reads the new step
    if (!reduceMotion()) $('.tour').animate([{ opacity: 0, transform: `translateX(${a === 'tour-next' ? 24 : -24}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: SPRING });
    return;
  }
  if (a === 'tour-day') { const i = +el.dataset.i; if (!s.leave.delete(i)) s.leave.add(i); renderSheet(); $(`.tourgrid [data-i="${i}"]`).focus({ preventScroll: true }); return; }
  if (a === 'tour-add') { if (s.cycle.length >= TOUR_MAX) { showToast('28 days is plenty for practice', false); return; } s.cycle.push(el.dataset.val); }
  if (a === 'tour-fill') s.cycle = [...TOUR_EXAMPLE];
  if (a === 'tour-clear') s.cycle = [];
  s.leave.clear(); renderSheet();
  const again = a === 'tour-add' ? $(`.tour [data-val="${el.dataset.val}"]`) : $('.tour .tourlink'); if (again) again.focus({ preventScroll: true });
  if (!reduceMotion()) document.querySelectorAll('.tourgrid .cell').forEach((c, i) => c.animate([{ opacity: 0.3, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: i * 9, easing: SPRING, fill: 'backwards' }));
}
// Ends on the first thing still missing, so the tour runs straight into setting up
function tourEnd() {
  const sp = setupProgress();
  if (!sp.people) openPerson(null); else if (!sp.types) openType(null); else if (!sp.patterns) openPattern(activePerson(), null); else closeSheet();
}
