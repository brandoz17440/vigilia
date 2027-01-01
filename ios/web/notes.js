'use strict';
/* Notes: a tab of their own, what the calendar shows of them, the card you write them on, and their pictures.
   A day has one note: words in state.notes, picture names in state.pics. The pictures themselves are files the iPhone app keeps. */
const MAX_PICS = 4;
const pics = k => state.pics[k] || [];
const hasNote = k => !!state.notes[k] || pics(k).length > 0;
const noteKeys = () => [...new Set([...Object.keys(state.notes), ...Object.keys(state.pics)])].sort();
const picWord = n => n === 1 ? 'Picture' : `${n} pictures`;
const noteWords = k => state.notes[k] || picWord(pics(k).length);
const picHTML = id => `<img src="note/${id}.jpg" alt="" loading="lazy" draggable="false">`;
const ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const ICON_FIND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
const ICON_PIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.5-4 3 2.5L15.5 11l5 4.5"/></svg>';
const ICON_NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 4h11A1.5 1.5 0 0 1 19 5.5V15l-5 5H6.5A1.5 1.5 0 0 1 5 18.5v-13A1.5 1.5 0 0 1 6.5 4z"/><path d="M14 20v-3.5A1.5 1.5 0 0 1 15.5 15H19M8.5 8.5h7M8.5 12h4"/></svg>';
let noteFind = '', notePast = false;

function whenNote(k) {
  const d = keyToNum(k) - keyToNum(todayKey());
  return d === 0 ? 'today' : d === 1 ? 'tomorrow' : d > 1 ? `in ${d} days` : d === -1 ? 'yesterday' : `${-d} days ago`;
}
// The shift the phone's owner works that day, so a note says what else is on
function noteShift(k) {
  const v = meId() ? resolve(meId(), k).val : null, t = v && v !== 'off' ? typeById(v) : null, st = t ? startFor(t, k) : '';
  return { color: t ? safeColor(t.color) : '', ink: t ? textOn(t.color) : '', words: t ? `${t.name}${st ? ' ' + fmtTime(st) : ''}` : v === 'off' ? 'Day off' : '' };
}
const noteDate = k => k.slice(0, 4) === todayKey().slice(0, 4) || keyToNum(k) - keyToNum(todayKey()) < 90 && k >= todayKey() ? fmtShort(k) : fmtLong(k);
const noteLabel = k => esc(`${fmtLong(k)}: ${noteWords(k)}${state.notes[k] && pics(k).length ? `, ${picWord(pics(k).length).toLowerCase()}` : ''}. Edit note`);
const shiftDot = s => s.words ? `${s.color ? `<i class="dot" style="background:${s.color}"></i>` : ''}${esc(s.words)}` : '';
function dayBadge(k) {
  const s = noteShift(k);
  return `<span class="daybadge"${s.color ? ` style="background:${s.color};color:${s.ink};box-shadow:none"` : ''}>${DOW[keyDate(k).getUTCDay()]}<b>${+k.slice(8)}</b></span>`;
}

/* ---------- On the calendar: any mix of the next note and a timeline, or neither ---------- */
function calendarNotes() {
  const coming = noteKeys().filter(k => k >= todayKey()), out = [];
  if (ui.noteNext) {
    const k = coming[0], more = coming.length - 1;
    out.push(`<section class="card nextnote">${k ? `<button type="button" class="nnmain" data-action="note-edit" data-key="${k}" data-note="${k}" aria-label="${noteLabel(k)}">${dayBadge(k)}<span class="nntext"><strong>${esc(noteWords(k))}</strong><small>${fmtShort(k)}, ${whenNote(k)}</small></span>${pics(k).length ? `<span class="thumb">${picHTML(pics(k)[0])}</span>` : ''}</button>` : ''}
      <div class="nnacts"><a href="#notes">${more > 0 ? plural(more, 'more note') : 'All notes'}</a><button type="button" data-action="note-add">${ICON_PLUS}Add note</button></div></section>`);
  }
  if (ui.noteLine) {
    const list = ui.noteNext ? coming.slice(1, 6) : coming.slice(0, 5);
    if (list.length || !ui.noteNext) out.push(`<section class="card"><div class="sechead"><h2 class="h sm">${ui.noteNext ? 'After that' : 'Notes'}</h2>${ui.noteNext ? '' : `<button type="button" class="btn sm" data-action="note-add">Add note</button>`}</div>
      ${list.length ? timeline(list) : '<p class="muted">Nothing coming up.</p>'}${ui.noteNext ? '' : '<a class="lockrow" href="#notes"><span>All notes</span><span class="chev" aria-hidden="true">' + ICON_NEXT + '</span></a>'}</section>`);
  }
  return out.join('');
}
function noteChoices() {
  const row = (k, name, about) => `<div class="sechead"><span class="grow" id="${k}-lab"><strong>${name}</strong><small class="muted block">${about}</small></span><button type="button" class="switch" role="switch" aria-checked="${!!ui[k]}" aria-labelledby="${k}-lab" data-action="note-choice" data-k="${k}"><span></span></button></div>`;
  return `<section class="card"><h2 class="h sm">Notes on your calendar</h2>
    ${row('noteNext', 'Next note', 'The next one coming up, on a card.')}${row('noteLine', 'Timeline', 'Your next few notes, in order.')}
    <p class="hint">Turn on either, both or neither. Every note is always in the Notes tab.</p></section>`;
}

/* ---------- The Notes tab ---------- */
function viewNotes() {
  if (!noteKeys().length) return `<section class="card emptynotes"><span class="papericon" aria-hidden="true">${ICON_NOTE}</span><h2 class="h">No notes yet</h2><p>Put a swap, an appointment or a reminder on any day, with pictures if they help.</p><div><button type="button" class="btn primary" data-action="note-add">${ICON_PLUS}Add note</button></div></section>`;
  return `${tipCard('notes')}<div class="notebar"><label class="find">${ICON_FIND}<input type="search" id="note-find" placeholder="Search your notes" aria-label="Search your notes" autocomplete="off" value="${esc(noteFind)}"></label>
      <button type="button" class="addnote" data-action="note-add" aria-label="Add note">${ICON_PLUS}</button></div>
    <div class="sechead"><h2 class="month" id="notes-head">${noteFind.trim() ? 'Found' : 'Coming up'}</h2>
      <span class="segmented" role="group" aria-label="Show notes as">${[['cards', 'Cards'], ['line', 'Timeline']].map(([v, l]) => `<button type="button" data-action="note-style" data-v="${v}" aria-pressed="${ui.noteStyle === v}">${l}</button>`).join('')}</span></div>
    <div id="notelist">${noteList()}</div>`;
}
function noteList() {
  const q = noteFind.trim().toLowerCase(), all = noteKeys(), tk = todayKey(), show = l => ui.noteStyle === 'line' ? `<section class="card">${timeline(l)}</section>` : papers(l);
  if (q) {
    const hit = all.filter(k => `${state.notes[k] || ''} ${fmtLong(k)} ${MONTH_FULL[+k.slice(5, 7) - 1]} ${noteShift(k).words}`.toLowerCase().includes(q));
    const found = [...hit.filter(k => k >= tk), ...hit.filter(k => k < tk).reverse()];
    return found.length ? show(found.slice(0, 100)) : `<p class="muted nonotes">No notes match “${esc(noteFind.trim())}”.</p>`;
  }
  const next = all.filter(k => k >= tk), past = all.filter(k => k < tk).reverse();
  return `${next.length ? show(next) : '<p class="muted nonotes">Nothing coming up.</p>'}
    ${past.length ? `<button type="button" class="lockrow" data-action="note-past" aria-expanded="${notePast}"><span>${plural(past.length, 'past note')}</span><span class="chev${notePast ? ' open' : ''}" aria-hidden="true">${ICON_DOWN}</span></button>${notePast ? show(past.slice(0, 200)) : ''}` : ''}`;
}
// Little sheets of paper with the folded corner that marks a note on the calendar
function papers(list) {
  return `<div class="papers">${list.map((k, i) => {
    const s = noteShift(k), p = pics(k), wide = i === 0 && list.length !== 2;
    return `<button type="button" class="paper${wide ? ' wide' : ''}${p.length ? ' haspic' : ''}" data-action="note-edit" data-key="${k}" data-note="${k}" aria-label="${noteLabel(k)}">
      ${p.length ? `<span class="cover">${picHTML(p[0])}${p.length > 1 ? `<span class="more">+${p.length - 1}</span>` : ''}</span>` : ''}
      ${state.notes[k] ? `<span class="ptext">${esc(state.notes[k])}</span>` : ''}<span class="pfoot"><strong>${noteDate(k)}${wide ? ', ' + whenNote(k) : ''}</strong><span>${shiftDot(s)}</span></span></button>`;
  }).join('')}</div>`;
}
function timeline(list) {
  return `<div class="tline">${list.map(k => {
    const s = noteShift(k), p = pics(k);
    return `<button type="button" class="stop" data-action="note-edit" data-key="${k}" data-note="${k}" aria-label="${noteLabel(k)}"><span class="bead"${s.color ? ` style="background:${s.color};color:${s.ink};box-shadow:none"` : ''}>${+k.slice(8)}</span>
      <span class="stext"><span>${esc(noteWords(k))}</span><small>${noteDate(k)}, ${whenNote(k)}</small>${s.words ? `<small>${esc(s.words)}</small>` : ''}</span>${p.length ? `<span class="thumb">${picHTML(p[0])}${p.length > 1 ? `<span class="more">+${p.length - 1}</span>` : ''}</span>` : ''}</button>`;
  }).join('')}</div>`;
}
document.addEventListener('input', e => {
  if (e.target.id !== 'note-find') return;
  noteFind = e.target.value; $('#notelist').innerHTML = noteList(); $('#notes-head').textContent = noteFind.trim() ? 'Found' : 'Coming up';
});
// A picture that didn't come with a backup leaves a plain tile, not a broken one
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && /note\//.test(e.target.getAttribute('src') || '')) e.target.classList.add('gone'); }, true);

/* ---------- Writing one ---------- */
const noteClash = k => `This date already has a note. Saving replaces its words${pics(k).length ? ' and keeps its pictures' : ' with the ones above'}.`;
function notePics(ne) {
  return `${ne.pics.map((id, i) => `<span class="npic"><button type="button" class="npshow" data-action="note-pic-show" data-i="${i}" aria-label="Open picture ${i + 1}">${picHTML(id)}</button><button type="button" class="npx" data-action="note-pic-del" data-i="${i}" aria-label="Remove picture ${i + 1}">${ICON_CLOSE}</button></span>`).join('')}
    ${ne.busy ? '<span class="npadd busy" role="status">Adding…</span>' : ne.pics.length < MAX_PICS ? `<button type="button" class="npadd" data-action="note-pic-add">${ICON_PIC}${ne.pics.length ? 'Add' : 'Add pictures'}</button>` : ''}`;
}
function noteCardHTML(ne) {
  const isAdd = ne.mode === 'add', had = !isAdd && hasNote(ne.key);
  return `<div class="nchead"><h2 class="h sm">${ne.about ? fmtLong(ne.key) : had ? 'Edit note' : 'Add note'}</h2>${isAdd || ne.about ? '' : `<span>${fmtLong(ne.key)}</span>`}</div>${ne.about ? `<p class="ncday">${ne.about}</p>` : ''}
    ${isAdd ? `<input class="input" type="date" id="ne-date" data-field="ne-date" aria-label="Date" min="${todayKey()}" value="${esc(ne.key || '')}">` : ''}
    <textarea class="input" id="ne-text" data-field="ne-text" rows="3" maxlength="500" aria-label="Note" placeholder="e.g. Swap with Sam, start 0800">${esc(ne.text || '')}</textarea>
    <div class="npics" id="ne-pics">${notePics(ne)}</div>
    <small class="muted" id="ne-hint">${isAdd && isKey(ne.key) && hasNote(ne.key) ? noteClash(ne.key) : ''}</small>
    <p class="err" id="ne-err" role="alert" style="margin:0"></p>
    <div class="actions">${had ? '<button type="button" class="btn danger" data-action="note-del">Delete</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="note-cancel">Cancel</button><button type="button" class="btn primary" data-action="note-save">Save</button></div>`;
}
// The note card sits at the top of the screen, clear of the keyboard, so nothing on the page has to scroll.
let noteCloseTimer = null;
function openNote(ne) {
  noteEdit = { ...ne, pics: [...(ne.pics || [])] };
  clearTimeout(noteCloseTimer);
  const wrap = $('#noted');
  $('#notecard').innerHTML = noteCardHTML(noteEdit);
  wrap.classList.remove('out');
  wrap.hidden = false;
  wrap.classList.add('in');
  const ta = $('#ne-text');
  // Focus inside the tap so the keyboard opens
  try { ta.focus({ preventScroll: true }); } catch (_) { ta.focus(); }
  try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (_) { /* ignore */ }
}
function closeNote() {
  noteEdit = null;
  const wrap = $('#noted'), card = $('#notecard');
  if (wrap.hidden) return;
  if (card.contains(document.activeElement)) document.activeElement.blur();
  wrap.classList.remove('in');
  wrap.classList.add('out');
  clearTimeout(noteCloseTimer);
  noteCloseTimer = setTimeout(() => { wrap.hidden = true; wrap.classList.remove('out'); card.innerHTML = ''; }, reduceMotion() ? 0 : 170);
}
function setNote(key, text, list) {
  const t = String(text || '').trim().slice(0, 500);
  if (t) state.notes[key] = t; else delete state.notes[key];
  if (list.length) state.pics[key] = list.slice(0, MAX_PICS); else delete state.pics[key];
}
function finishNote(key, text, list) {
  const had = hasNote(key);
  setNote(key, text, list);
  closeNote();
  if (!hasNote(key) && !had) return;
  commit(hasNote(key) ? 'Note saved' : 'Note removed');
  if (sheet && (sheet.kind === 'day' || sheet.kind === 'cday')) renderSheet();
  const row = $(`main [data-note="${key}"]`);
  if (row && hasNote(key) && !reduceMotion()) { row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1500); }
}
function saveNoteEdit() {
  const ne = noteEdit, text = String(ne.text || '').trim(), fail = msg => { $('#ne-err').textContent = msg; };
  if (ne.busy) return fail('Your pictures are still being added.');
  if (ne.mode === 'add') {
    if (!isKey(ne.key)) return fail('Pick a date.');
    if (ne.key < todayKey()) return fail('Pick today or a later date. Tap a past day on the calendar to note it.');
    if (!text && !ne.pics.length) return fail('Type a note or add a picture first.');
  }
  // Writing over a day that already has a note keeps that day's pictures
  const list = ne.mode === 'add' && !ne.prefilled ? [...new Set([...pics(ne.key), ...ne.pics])] : ne.pics;
  finishNote(ne.key, text, list);
}
// Picking a date that already has a note brings that note up, unless something new has been typed
function noteDateChanged(v) {
  const ne = noteEdit, ta = $('#ne-text'), taken = isKey(v) && hasNote(v);
  ne.key = v; $('#ne-err').textContent = '';
  const untouched = !String(ne.text || '').trim() && !ne.pics.length || ne.prefilled;
  if (untouched) { ne.prefilled = taken; ne.text = taken ? state.notes[v] || '' : ''; ne.pics = taken ? [...pics(v)] : []; ta.value = ne.text; $('#ne-pics').innerHTML = notePics(ne); }
  $('#ne-hint').textContent = taken ? noteClash(v) : '';
}
async function addNotePics() {
  const ne = noteEdit; if (!ne || ne.busy) return;
  if (document.activeElement) document.activeElement.blur();
  ne.busy = true; $('#ne-pics').innerHTML = notePics(ne);
  let r = null;
  try { r = await Native.call({ t: 'note-pick', max: MAX_PICS - ne.pics.length }); } catch (_) { r = null; }
  ne.busy = false;
  const got = r && Array.isArray(r.ids) ? r.ids.filter(isPic) : [];
  if (noteEdit !== ne) return;        // the card was closed meanwhile
  if (got.length) { ne.pics = [...ne.pics, ...got].slice(0, MAX_PICS); }
  $('#ne-err').textContent = r && r.failed ? `${r.failed === 1 ? 'A picture' : r.failed + ' pictures'} couldn’t be opened.` : '';
  $('#ne-pics').innerHTML = notePics(ne);
}
function noteAction(a, el) {
  const k = el.dataset.key, i = +el.dataset.i;
  if (a === 'note-add') { const t = todayKey(), there = hasNote(t); openNote({ mode: 'add', key: t, text: state.notes[t] || '', pics: pics(t), prefilled: there }); }
  else if (a === 'note-edit') openNote({ mode: 'edit', key: k, text: state.notes[k] || '', pics: pics(k) });
  else if (a === 'note-cancel') closeNote();
  else if (a === 'note-save') saveNoteEdit();
  else if (a === 'note-del') finishNote(noteEdit.key, '', []);
  else if (a === 'note-pic-add') addNotePics();
  else if (a === 'note-pic-show') Native.send({ t: 'note-show', ids: noteEdit.pics, i });
  else if (a === 'note-pic-del') { noteEdit.pics.splice(i, 1); $('#ne-pics').innerHTML = notePics(noteEdit); }
  else if (a === 'note-past') { notePast = !notePast; $('#notelist').innerHTML = noteList(); }
  else if (a === 'note-style') { ui.noteStyle = el.dataset.v; saveUI(); render(); }
  else if (a === 'note-choice') { ui[el.dataset.k] = !ui[el.dataset.k]; saveUI(); Native.send({ t: 'tick' }); render(); const b = $(`[data-action="note-choice"][data-k="${el.dataset.k}"]`); if (b) b.focus({ preventScroll: true }); }
}
// Tapping a day on the calendar. The shift is changed by holding the day instead
function openDayNote(key) {
  const pid = activePerson(); if (!pid) return;
  const v = resolve(pid, key).val, t = v && v !== 'off' ? typeById(v) : null;
  openNote({ mode: 'edit', key, text: state.notes[key] || '', pics: pics(key), about: `${t ? `<i class="dot" style="background:${safeColor(t.color)}"></i>` : ''}${esc(describe(v, key))}${pid === meId() && isPayday(key) ? ', payday' : ''}` });
}
// The note inside a day's popup
function noteRow(key) {
  const n = hasNote(key), p = pics(key);
  return `<button type="button" class="daynote" data-action="note-edit" data-key="${key}">${NOTE_MARK}<span class="nt${n ? '' : ' muted'}">${n ? esc(noteWords(key)) : 'Add a note for this date'}</span>${p.length ? `<span class="thumb">${picHTML(p[0])}${p.length > 1 ? `<span class="more">+${p.length - 1}</span>` : ''}</span>` : ''}<span class="pen" aria-hidden="true">${ICON_EDIT}</span></button>`;
}
