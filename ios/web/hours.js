'use strict';
/* Hours worked, by week, month or pay period. Free, and off until it's asked for.
   They come from each shift type's length, less its unpaid break. Days off and leave aren't counted. */
const HOUR_SPANS = [['week', 'Week'], ['month', 'Month'], ['pay', 'Pay period']];
const fmtHours = h => { const v = Math.round(h * 100) / 100; return `${v.toLocaleString('en-AU', { maximumFractionDigits: 2 })} ${v === 1 ? 'hr' : 'hrs'}`; };
// Adds up a run of days: the hours, how many are behind you, and any shift that can't be counted because it has no length
function hoursIn(pid, a, b) {
  const today = keyToNum(todayKey()), now = clockNow(), out = { all: 0, done: 0, shifts: 0, missing: new Set(), by: new Map() };
  for (let n = a; n <= b; n++) {
    const k = numToKey(n), v = resolve(pid, k).val, t = v && v !== 'off' ? typeById(v) : null;
    if (!t || t.off) continue;
    if (!t.len) { out.missing.add(t.name); continue; }
    const h = Math.max(0, t.len - (t.brk || 0) / 60), w = workOn(pid, n); out.all += h; out.shifts++;
    if (n < today - 1 || (w && w.to ? w.to <= now : n < today)) out.done += h;
    const by = out.by.get(t.id) || { t, n: 0, h: 0 }; by.n++; by.h += h; out.by.set(t.id, by);
  }
  return out;
}
// A pay period runs from one payday to the next, moved back by however many days before payday it closes
const PAY_CUTS = [[0, 'On payday'], [1, 'The day before payday'], ...Array.from({ length: 13 }, (_, i) => [i + 2, `${i + 2} days before payday`])];
function paySpans(first, last) {
  const p = state.settings.pay, out = []; let from = null; if (!p) return out;
  for (let n = first - 70; n <= last + 70; n++) if (isPayday(numToKey(n), p)) { const end = n - ui.hours.cut; if (from !== null && end >= first && from <= last) out.push([from, end]); from = end + 1; }
  return out;
}
function hourSpans(span, first, last) {
  if (span === 'month') return [[first, last]];
  if (span === 'pay') return paySpans(first, last);
  const ws = state.settings.weekStart === 0 ? 0 : 1, out = [];
  for (let n = first - (keyDate(numToKey(first)).getUTCDay() - ws + 7) % 7; n <= last; n += 7) out.push([n, n + 6]);
  return out;
}
const dayMonth = n => { const d = keyDate(numToKey(n)); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
function hoursCard(pid) {
  if (!ui.hours.on || !hasPattern(pid)) return '';
  const own = pid === meId() && !!state.settings.pay, span = ui.hours.span === 'pay' && pid !== meId() ? 'week' : ui.hours.span, first = keyToNum(toKey(ui.y, ui.m, 1)), last = first + new Date(Date.UTC(ui.y, ui.m + 1, 0)).getUTCDate() - 1, today = keyToNum(todayKey());
  const list = hourSpans(span, first, last).map(([a, b]) => ({ a, b, on: a <= today && today <= b, ...hoursIn(pid, a, b) })), most = Math.max(1, ...list.map(x => x.all)), missing = [...new Set(list.flatMap(x => [...x.missing]))];
  const bar = x => `<span class="hbar" aria-hidden="true"><i style="width:${(x.all / most * 100).toFixed(1)}%"><b style="width:${x.all ? (x.done / x.all * 100).toFixed(1) : 0}%"></b></i></span>`;
  const row = x => `<li class="${x.on ? 'on' : ''}"><span class="hrow1"><span class="grow">${span === 'month' ? `${MONTH_FULL[ui.m]}` : `${dayMonth(x.a)} to ${dayMonth(x.b)}`}${x.on ? `<small>${span === 'week' ? 'This week' : span === 'pay' ? 'This pay period' : 'This month'}</small>` : ''}</span><strong>${fmtHours(x.all)}</strong></span>${bar(x)}${x.on && x.all ? `<small class="muted">${fmtHours(x.done)} done, ${fmtHours(x.all - x.done)} to go</small>` : ''}</li>`;
  const by = span === 'month' ? [...list[0].by.values()].sort((p, q) => q.h - p.h).map(({ t, n, h }) => `<li><span class="sw" style="background:${colourOf(t)}"></span><span class="grow">${esc(t.name)}</span><span class="muted">${n} × ${fmtHours(h / n)}</span><b>${fmtHours(h)}</b></li>`).join('') : '';
  return `<section class="card" id="hours"><h3 class="h sm">Hours worked</h3>
      <span class="segmented wide" role="group" aria-label="Hours by">${HOUR_SPANS.filter(([v]) => v !== 'pay' || pid === meId()).map(([v, l]) => `<button type="button" data-action="hours-span" data-v="${v}" aria-pressed="${span === v}">${l}</button>`).join('')}</span>
      ${span === 'pay' && !own ? '<p class="hint">Set your payday and Vigilia can add up each pay period.</p><div><button type="button" class="btn sm" data-action="pay">Set payday</button></div>' : `<ul class="hlist">${list.map(row).join('')}</ul>${by ? `<ul class="hby">${by}</ul>` : ''}`}
      ${missing.length ? `<p class="hint">Not counted: ${missing.map(esc).join(', ')}. Add a length to ${missing.length > 1 ? 'them' : 'it'} in Setup, under Rosters and shifts.</p>` : ''}</section>`;
}
function hoursSetup() {
  const h = ui.hours, brk = state.types.some(t => t.brk);
  return `<section class="card"><h2 class="h sm">Hours worked</h2>
      <div class="sechead"><span class="grow" id="hours-lab"><strong>Show hours on the calendar</strong><small class="muted block">By week, month or pay period, under your leave.</small></span><button type="button" class="switch" role="switch" aria-checked="${h.on}" aria-labelledby="hours-lab" data-action="hours-on"><span></span></button></div>
      ${h.on && state.settings.pay ? `<div class="field"><label for="hours-cut">Each pay period ends</label><select class="input" id="hours-cut">${PAY_CUTS.filter(([v]) => !state.settings.pay.every || v < state.settings.pay.every).map(([v, l]) => `<option value="${v}"${v === h.cut ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
      ${h.on ? `<p class="hint">Hours come from the length of each shift type, and leave isn’t counted.${brk ? '' : ' If your breaks are unpaid, add a break length to the shift type and it’s taken off.'}</p>` : ''}</section>`;
}
function hoursAction(a, el) {
  Native.send({ t: 'tick' });
  if (a === 'hours-on') ui.hours.on = !ui.hours.on; else ui.hours.span = el.dataset.v;
  saveUI(); render();
}
document.addEventListener('change', e => { if (e.target.id === 'hours-cut') { ui.hours.cut = +e.target.value; saveUI(); render(); } });
function cleanHours(h) {
  const o = h && typeof h === 'object' ? h : {};
  return { on: o.on === true, span: HOUR_SPANS.some(([v]) => v === o.span) ? o.span : 'week', cut: Number.isInteger(o.cut) && o.cut >= 0 && o.cut <= 14 ? o.cut : 1 };
}
