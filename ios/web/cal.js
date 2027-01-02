'use strict';
/* Apple Calendar, with Vigilia Plus. Vigilia makes a calendar of its own and keeps it the same as the roster. The iPhone side is RosterCalendar.swift.
   Notes never go: a calendar is often shared. */
let calState = '';   // what went wrong last time: 'denied', 'gone' or 'fail'
let calTimer = 0;
const calPeople = () => { const list = ui.cal.who.filter(inCrew); return list.length ? list : [meId()].filter(Boolean); };
function cleanCal(c) {
  const o = c && typeof c === 'object' ? c : {};
  return { on: o.on === true, leave: o.leave !== false, who: Array.isArray(o.who) ? o.who.filter(x => typeof x === 'string').slice(0, 20) : [] };
}
// Everything from today for 400 days. A shift without a length, or without a start time, goes in as an all-day entry
function calFeed() {
  const today = keyToNum(todayKey()), out = [], ids = calPeople();
  for (const pid of ids) {
    const lead = pid === meId() ? '' : personById(pid).name + ': ';
    for (let n = today; n < today + 400; n++) {
      const k = numToKey(n), v = resolve(pid, k).val, t = v && v !== 'off' ? typeById(v) : null; if (!t) continue;
      if (t.off) {
        if (!t.leave || !ui.cal.leave) continue;
        let a = n, b = n; const same = x => resolve(pid, numToKey(x)).val === v;
        if (n === today) while (a > today - 120 && same(a - 1)) a--;   // leave already under way keeps its first day
        while (b < today + 399 && same(b + 1)) b++;
        out.push({ n: lead + t.name, d: numToKey(a), e: numToKey(b), free: true }); n = b; continue;
      }
      const st = startFor(t, k), name = lead + shiftName(t);
      if (st && t.len) out.push({ n: name, d: k, s: st, m: Math.round(t.len * 60) }); else out.push({ n: st ? `${name}, starts ${fmtTime(st)}` : name, d: k, e: k });
    }
  }
  return out;
}
function sendCal(wait = 1500) {
  clearTimeout(calTimer); if (!ui.cal.on || !Native.plus) return;
  calTimer = setTimeout(async () => {
    let r = 'fail'; try { r = await Native.call({ t: 'cal', events: calFeed() }); } catch (_) { /* treated as a failure */ }
    const was = calState; calState = r === 'ok' ? '' : r;
    if (r === 'gone') { ui.cal.on = false; saveUI(); }   // they deleted the calendar, so leave it deleted
    if (was !== calState && currentView() === 'set-cal') render();
  }, wait);
}
function calCard() {
  const c = ui.cal, others = crew().length > 1, on = c.on && Native.plus;
  const trouble = { denied: 'Vigilia isn’t allowed to use your calendars. <button type="button" class="linkbtn" data-action="cal-settings">Open Settings</button>', gone: 'The Vigilia calendar was deleted, so this is switched off.', fail: 'Your iPhone wouldn’t save the calendar. Try switching this off and on.' }[calState];
  return `<section class="card">
      <div class="sechead"><span class="grow" id="cal-lab">${Native.plus ? '' : LOCK}<strong>Keep Apple Calendar up to date</strong><small class="muted block">Puts your shifts in a calendar called Vigilia, and changes them when your roster changes.</small></span><button type="button" class="switch" role="switch" aria-checked="${on}" aria-labelledby="cal-lab" data-action="cal-on"><span></span></button></div>
      ${trouble ? `<p class="err">${trouble}</p>` : ''}
      ${on && others ? `<div class="field"><span class="lbl">Whose shifts</span><div class="picks" role="group" aria-label="Whose shifts">${crew().map(p => `<button type="button" class="chip" data-action="cal-who" data-v="${esc(p.id)}" aria-pressed="${calPeople().includes(p.id)}">${esc(p.name)}</button>`).join('')}</div></div>` : ''}
      ${on ? `<div class="sechead"><span class="grow" id="cal-leave"><strong>Include leave</strong></span><button type="button" class="switch" role="switch" aria-checked="${c.leave}" aria-labelledby="cal-leave" data-action="cal-leave"><span></span></button></div>` : ''}
    </section>
    ${on ? `<section class="card"><h2 class="h sm">Share it with someone</h2><p>If your calendars are in iCloud, open the Calendar app, tap Calendars, then the info button beside Vigilia, and add a person. They’ll see your shifts on their own phone, without needing Vigilia.</p>
      <p class="hint">Covers the next year or so, and moves along each time you open Vigilia. Your notes stay here.</p></section>` : ''}`;
}
async function calAction(a, el) {
  const c = ui.cal;
  if (a === 'cal-settings') { Native.send({ t: 'app-settings' }); return; }
  if (a === 'cal-on') {
    if (!Native.plus) { needPlus('cal', () => calAction('cal-on', el)); return; }
    if (c.on) {
      openSheet({ kind: 'confirm', title: 'Stop updating Apple Calendar?', yes: 'Turn off and remove', body: 'The shifts Vigilia added come out of Apple Calendar. Anything you added to that calendar yourself stays.', onYes: () => { c.on = false; calState = ''; clearTimeout(calTimer); saveUI(); Native.send({ t: 'cal-off' }); render(); } });
      return;
    }
    let r = 'fail'; try { r = await Native.call({ t: 'cal-on' }); } catch (_) { /* treated as a failure */ }
    calState = r === 'ok' ? '' : r; c.on = r === 'ok'; saveUI(); render(); sendCal(0); if (c.on) showToast('Your shifts are in Apple Calendar', false); return;
  }
  Native.send({ t: 'tick' });
  if (a === 'cal-leave') c.leave = !c.leave;
  if (a === 'cal-who') { const now = calPeople(), v = el.dataset.v; c.who = now.includes(v) ? now.filter(x => x !== v) : [...now, v]; if (!c.who.length) c.who = now; }
  saveUI(); render(); sendCal(400);
}
