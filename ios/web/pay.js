'use strict';
/* Payday: marked on the calendar with a little picture of the person's choosing, and money falls the first time Vigilia opens that day. Free. */
const PAY_EVERY = [[7, 'Weekly'], [14, 'Fortnightly'], [0, 'Monthly']];
const PAY_ICONS = ['💰', '💵', '💸', '🤑', '🪙', '💳', '🏦', '🎉', '🥳', '⭐️'];
const FALLS = [['notes', 'Notes'], ['coins', 'Coins'], ['confetti', 'Confetti'], ['emoji', 'Your emoji']];
// The first whole character someone typed: an emoji can be several joined together
function oneEmoji(s) {
  const t = String(s || '').trim();
  try { const g = [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(t)]; return g.length ? g[g.length - 1].segment : ''; } catch (_) { return [...t].slice(-2).join(''); }
}
function cleanPay(p) {
  if (!p || typeof p !== 'object' || !isKey(p.date) || ![0, 7, 14].includes(p.every)) return null;
  return { every: p.every, date: p.date, icon: oneEmoji(p.icon) || PAY_ICONS[0], rain: p.rain !== false };
}
const lastOfMonth = key => new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7), 0)).getUTCDate();
function isPayday(key, p = state.settings.pay) {
  if (!p) return false;
  if (p.every) return (keyToNum(key) - keyToNum(p.date)) % p.every === 0;
  return +key.slice(8) === Math.min(+p.date.slice(8), lastOfMonth(key));   // the 31st means the last day of a shorter month
}
function nextPayday(p = state.settings.pay) { const t = keyToNum(todayKey()); for (let n = t; n < t + 63; n++) if (isPayday(numToKey(n), p)) return n; return null; }
const nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const payRule = p => p.every ? `${p.every === 7 ? 'Every' : 'Every second'} ${DAY_FULL[keyDate(p.date).getUTCDay()]}` : `The ${nth(+p.date.slice(8))} of each month${+p.date.slice(8) > 28 ? ', or the last day of a shorter one' : ''}`;

function payCard() {
  const p = state.settings.pay;
  if (!p) return `<section class="card"><div class="sechead"><h2 class="h">Payday</h2><button type="button" class="btn sm" data-action="pay">Set payday</button></div>
      <p class="hint">Mark it on your calendar, and have money rain down when it comes around.</p></section>`;
  const n = nextPayday(), t = keyToNum(todayKey());
  return `<section class="card"><h2 class="h">Payday</h2>
      <div class="rows"><button type="button" class="row" data-action="pay"><span class="payicon" aria-hidden="true">${esc(p.icon)}</span><span class="grow"><strong>${payRule(p)}</strong><small>${n === t ? 'That’s today' : `Next: ${n - t === 1 ? 'tomorrow' : fmtShort(numToKey(n))}`}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button></div>
      <div class="sechead"><span class="grow" id="rain-lab"><strong>Money rain</strong><small class="muted block">The first time you open Vigilia on payday.</small></span><button type="button" class="switch" role="switch" aria-checked="${p.rain}" aria-labelledby="rain-lab" data-action="pay-rain-now"><span></span></button></div></section>`;
}
function openPay() {
  const p = state.settings.pay;
  openSheet({ kind: 'pay', had: !!p, err: '', draft: p ? { ...p, date: p.every ? numToKey(nextPayday(p)) : p.date } : { every: 14, date: todayKey(), icon: PAY_ICONS[0], rain: true } });
}
const payHint = d => isKey(d.date) ? `${payRule(d)}.` : '';
function sheetPay(s) {
  const d = s.draft, own = PAY_ICONS.includes(d.icon) ? '' : d.icon;
  return `${sheetHead('Payday', 'Marked on your calendar')}
    <div class="field"><span class="lbl">How often</span><span class="segmented wide" role="group" aria-label="How often">${PAY_EVERY.map(([v, l]) => `<button type="button" data-action="pay-every" data-v="${v}" aria-pressed="${d.every === v}">${l}</button>`).join('')}</span></div>
    <div class="field"><label for="f-paydate">${d.every ? 'Any payday' : 'A date you’re paid on'}</label><input class="input" type="date" id="f-paydate" data-field="pay-date" value="${esc(d.date)}"><small class="muted" id="pay-hint">${payHint(d)}</small></div>
    <div class="field"><span class="lbl">Picture</span><div class="emojis" role="group" aria-label="Picture">${PAY_ICONS.map(e => `<button type="button" class="emoji" data-action="pay-icon" data-v="${e}" aria-pressed="${d.icon === e}">${e}</button>`).join('')}</div>
      <label class="ownemoji" for="f-payown"><span>Or your own</span><input class="input" id="f-payown" data-field="pay-own" maxlength="12" autocomplete="off" placeholder="🐷" value="${esc(own)}"></label></div>
    <div class="sechead"><span class="grow" id="rain-lab2"><strong>Money rain</strong><small class="muted block">Falls the first time you open Vigilia on payday.</small></span><button type="button" class="switch" role="switch" aria-checked="${d.rain}" aria-labelledby="rain-lab2" data-action="pay-rain"><span></span></button></div>
    <div><button type="button" class="btn sm" data-action="pay-play">See it fall</button></div>
    ${s.err ? `<p class="err" style="margin:0">${esc(s.err)}</p>` : ''}
    <div class="actions">${s.had ? '<button type="button" class="btn danger" data-action="pay-remove">Remove</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="pay-save">Save</button></div>`;
}
function payInput(f, el) {
  const d = sheet.draft;
  if (f === 'pay-date') { d.date = el.value; $('#pay-hint').textContent = payHint(d); }
  if (f === 'pay-own') { const e = oneEmoji(el.value); if (e) { d.icon = e; if (el.value !== e) el.value = e; document.querySelectorAll('.emoji').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === e))); } }
}
function payAction(a, el) {
  const v = el.dataset.v, p = state.settings.pay;
  if (a === 'pay') return openPay();
  if (a === 'pay-play') return moneyRain();
  if (a === 'pay-skip') { ui.payAsked = true; saveUI(); render(); return; }
  if (a === 'pay-rain-now') { p.rain = !p.rain; Native.send({ t: 'tick' }); commit(p.rain ? 'Money rain is on' : 'Money rain is off'); return; }
  if (a === 'pay-remove') { delete state.settings.pay; ui.payAsked = true; saveUI(); closeSheet(); commit('Payday removed'); return; }
  const d = sheet.draft;
  if (a === 'pay-every') d.every = +v;
  if (a === 'pay-icon') d.icon = v;
  if (a === 'pay-rain') d.rain = !d.rain;
  if (a === 'pay-save') {
    if (!isKey(d.date)) { sheet.err = 'Pick a date.'; renderSheet(); return; }
    state.settings.pay = cleanPay(d); ui.payAsked = true; saveUI();
    closeSheet(); commit('Payday saved'); return;
  }
  renderSheet();
}

/* ---------- Money rain ---------- */
// The first time the app is opened on a payday
function payRain() {
  const p = state.settings.pay;
  if (!p || !p.rain || !isPayday(todayKey()) || ui.rained === todayKey()) return;
  ui.rained = todayKey(); saveUI();
  setTimeout(() => { showToast(`${p.icon} It’s payday`, false); moneyRain(); }, 500);
}
const NOTE_INKS = [['#3f8f5f', '#d9f0de'], ['#c98a1b', '#fbeac2'], ['#b8475f', '#f9dbe1'], ['#3d74b5', '#d8e7f8'], ['#7a58b0', '#e8def7']];
const noteSVG = ([ink, paper]) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32"><rect x="0.500" y="0.500" width="63" height="31" rx="3" fill="${paper}" stroke="${ink}"/><rect x="4" y="4" width="56" height="24" rx="2" fill="none" stroke="${ink}" stroke-opacity="0.5"/><circle cx="32" cy="16" r="8.500" fill="${ink}" fill-opacity="0.2" stroke="${ink}"/><path fill="none" stroke="${ink}" stroke-width="1.700" stroke-linecap="round" d="M35 13.200C34 11.600 29.500 11.400 29.400 13.800C29.300 16.300 35 15.500 34.800 18.300C34.600 20.800 29.800 20.600 29 18.800M32 10.200V21.800"/><path fill="${ink}" fill-opacity="0.35" d="M9 10h9v3H9zM9 19h6v3H9zM46 19h9v3H46zM49 10h6v3H49z"/></svg>`);
const COIN = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#e2a81f"/><circle cx="16" cy="16" r="12" fill="#f6cf57"/><path fill="none" stroke="#a8740c" stroke-width="2.200" stroke-linecap="round" d="M19.800 12.300C18.500 10.200 12.500 10 12.400 13.200C12.300 16.600 19.900 15.500 19.700 19.200C19.500 22.500 13.200 22.200 12 19.800M16 8.300V23.700"/></svg>');
let raining = null;
function moneyRain() {
  if (raining) raining();
  if (reduceMotion()) { if (!state.settings.pay) showToast('Reduce Motion is on, so nothing falls', false); return; }
  Native.send({ t: 'tick' });
  const l = shownLook(), kind = l.falls, H = innerHeight, W = innerWidth, box = document.createElement('div'), n = kind === 'confetti' ? 110 : 64;
  box.className = 'rainbox'; box.setAttribute('aria-hidden', 'true');
  const inks = NOTE_INKS.map(noteSVG), bits = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f78c6b'], R = (a, b) => a + Math.random() * (b - a);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i'), coin = kind === 'coins' || kind === 'notes' && i % 5 === 4;
    let w, h;
    if (kind === 'emoji') { w = h = R(26, 44); el.textContent = l.emoji; el.style.fontSize = w * 0.86 + 'px'; }
    else if (kind === 'confetti') { w = R(7, 12); h = R(10, 18); el.style.background = bits[i % bits.length]; el.style.borderRadius = i % 4 ? '2px' : '50%'; }
    else if (coin) { w = h = R(20, 34); el.style.backgroundImage = `url("${COIN}")`; }
    else { w = R(54, 84); h = w / 2; el.style.backgroundImage = `url("${inks[i % inks.length]}")`; }
    const x = R(-20, W - w + 20), away = R(-70, 70), secs = (coin ? R(1700, 2700) : R(2600, 4600)), wait = R(0, 2600), z = R(-60, 60), spin = R(1, 2.5) * 360 * (Math.random() < 0.5 ? -1 : 1), steps = 6;
    Object.assign(el.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: -h - 20 + 'px' });
    box.append(el);
    el.animate(Array.from({ length: steps + 1 }, (_, s) => { const k = s / steps, sway = coin ? 0 : Math.sin(k * Math.PI * 3 + i) * 26; return { transform: `translate3d(${(away * k + sway).toFixed(1)}px, ${(k * (H + h + 50)).toFixed(1)}px, 0) rotateZ(${(z + spin * k * (coin ? 0.4 : 0.22)).toFixed(0)}deg) rotateX(${(kind === 'emoji' ? 0 : spin * k * 0.9).toFixed(0)}deg) rotateY(${(coin ? spin * k * 1.6 : 0).toFixed(0)}deg)` }; }), { duration: secs, delay: wait, easing: coin ? 'cubic-bezier(0.45, 0, 0.9, 0.9)' : 'linear', fill: 'both' });
    last = Math.max(last, secs + wait);
  }
  document.body.append(box);
  const done = () => { clearTimeout(timer); box.remove(); raining = null; }, timer = setTimeout(done, last + 80);
  raining = done;
}
