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
// A box that holds one emoji or letter empties itself when it's tapped, and shows what it had if nothing's typed
document.addEventListener('focusin', e => { const t = e.target; if (!t.dataset || !('swap' in t.dataset)) return; if (!('hint' in t.dataset)) t.dataset.hint = t.placeholder; t.dataset.was = t.value; if (t.value) t.placeholder = t.value; t.value = ''; });
document.addEventListener('focusout', e => { const t = e.target; if (!t.dataset || t.dataset.was === undefined) return; if (!t.value.trim()) t.value = t.dataset.was; t.placeholder = t.dataset.hint; delete t.dataset.was; });

const PAY_MARKS = [['emoji', 'Emoji'], ['letter', 'Letter'], ['none', 'Neither']];
const PAY_PICS = [['notes', 'Banknotes'], ['coins', 'Coins'], ['piggy', 'Piggy bank'], ['gold', 'Gold bars'], ['jar', 'Savings jar'], ['party', 'Confetti']];   // each name is too short to be mistaken for a photo's
const twoLetters = s => { try { return [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(String(s || '').trim())].slice(0, 2).map(g => g.segment).join('').toUpperCase(); } catch (_) { return String(s || '').trim().slice(0, 2).toUpperCase(); } };
function cleanPay(p) {
  if (!p || typeof p !== 'object' || !isKey(p.date) || ![0, 7, 14].includes(p.every)) return null;
  const pic = PAY_PICS.some(([v]) => v === p.pic) || isPic(p.pic) ? p.pic : '', glow = /^#[0-9a-f]{6}$/i.test(p.glow || '') ? p.glow.toLowerCase() : '';
  let mark = PAY_MARKS.some(([v]) => v === p.mark) ? p.mark : 'emoji';
  if (mark === 'none' && !pic && !glow) mark = 'emoji';
  return { every: p.every, date: p.date, icon: oneEmoji(p.icon) || PAY_ICONS[0], rain: p.rain !== false, mark, letter: twoLetters(p.letter) || 'P', glow, pic };
}
// Every picture the app should hold on to: the ones on notes, and a payday photo
const keptPics = () => [...Object.values(state.pics).flat(), ...(state.settings.pay && isPic(state.settings.pay.pic) ? [state.settings.pay.pic] : [])];
const payArt = (() => {
  const wrap = (bg, inner) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 66" preserveAspectRatio="xMidYMid slice"><rect width="60" height="66" fill="${bg}"/>${inner}</svg>`);
  const coin = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#c98a12"/><circle r="${r * 0.8}" fill="#f2c53d"/><path fill="none" stroke="#a8740c" stroke-width="${r * 0.16}" stroke-linecap="round" d="M${r * 0.26} ${-r * 0.24}C${r * 0.16} ${-r * 0.42} ${-r * 0.28} ${-r * 0.4} ${-r * 0.28} ${-r * 0.16}C${-r * 0.28} ${r * 0.1} ${r * 0.28} 0 ${r * 0.26} ${r * 0.22}C${r * 0.24} ${r * 0.44} ${-r * 0.2} ${r * 0.42} ${-r * 0.3} ${r * 0.24}M0 ${-r * 0.56}V${r * 0.58}"/></g>`;
  const note = (x, y, a, c, p) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-19" y="-10" width="38" height="20" rx="2" fill="${p}" stroke="${c}"/><circle r="5.500" fill="${c}" fill-opacity=".35" stroke="${c}"/><path stroke="${c}" stroke-width="1.500" d="M-15 -5h5M10 5h5"/></g>`;
  const bar = (x, y) => `<g transform="translate(${x} ${y})"><path fill="#ffe48a" d="M-9 -5H9L12 0H-12z"/><path fill="#e6ac23" d="M-12 0H12L14 9H-14z"/><path fill="#b87d0d" d="M-14 9H14V10.500H-14z"/></g>`;
  const made = {
    notes: wrap('#2f6f52', note(12, 12, -24, '#2f7d55', '#cfeccf') + note(46, 20, 18, '#a86f12', '#f7e2b0') + note(18, 38, 12, '#9c3c55', '#f5cfd8') + note(46, 48, -16, '#2f66a3', '#cfe2f6') + note(14, 62, -8, '#2f7d55', '#cfeccf')),
    coins: wrap('#5d3b12', coin(12, 12, 12) + coin(44, 9, 10) + coin(30, 30, 13) + coin(6, 42, 11) + coin(54, 36, 12) + coin(22, 57, 12) + coin(48, 62, 11)),
    piggy: wrap('#3b5f86', `<path fill="#f4a3b5" d="M12 37C12 25 22 19 32 19C38 19 42 21 45 24L51 21L50 29C52 31 53 33 54 35H57V44H53C51 48 48 50 46 51V58H38V54H27V58H19V51C15 48 12 43 12 37z"/><path fill="#d97a92" d="M26 22C30 20.500 35 20.500 38 22L37 24.500C34 23.500 30 23.500 27 24.500z"/><circle cx="46" cy="33" r="1.800" fill="#3a1d28"/><path fill="none" stroke="#d97a92" stroke-width="2.200" stroke-linecap="round" d="M12 35C8 35 6 31 9 29"/>` + `<g transform="translate(32 9)">${coin(0, 0, 7)}</g>`),
    gold: wrap('#3a2a55', [[16, 54], [46, 54], [31, 42], [16, 30], [46, 30], [31, 18], [1, 42], [61, 42]].map(([x, y]) => bar(x, y)).join('')),
    jar: wrap('#1f6670', `<path fill="#d7eef0" fill-opacity=".35" stroke="#e7f6f7" stroke-width="1.800" d="M18 17H42C42 22 49 24 49 31V55C49 59 46 61 43 61H17C14 61 11 59 11 55V31C11 24 18 22 18 17z"/><rect x="16" y="9" width="28" height="8" rx="2.500" fill="#e7b04a"/>${coin(20, 53, 7)}${coin(33, 54, 7)}${coin(42, 50, 6)}${coin(26, 43, 7)}${coin(38, 41, 6)}`),
    party: wrap('#402a78', Array.from({ length: 34 }, (_, i) => `<rect x="${(fakeRandom(i + 3) * 58).toFixed(1)}" y="${(fakeRandom(i + 60) * 64).toFixed(1)}" width="${i % 3 ? 3.5 : 5}" height="${i % 3 ? 6 : 5}" rx="${i % 3 ? 0.8 : 2.5}" fill="${['#ef476f', '#ffd166', '#06d6a0', '#4ec3f0', '#ff9f5a', '#f4f1ff'][i % 6]}" transform="rotate(${(fakeRandom(i + 9) * 180).toFixed(0)} ${(fakeRandom(i + 3) * 58).toFixed(1)} ${(fakeRandom(i + 60) * 64).toFixed(1)})"/>`).join(''))
  };
  return made;
});
let payMade = null;
const payPicURL = pic => isPic(pic) ? `note/${pic}.jpg` : (payMade || (payMade = payArt()))[pic] || '';
// What payday puts on its day: a mark in the corner, a picture behind, and the class and style that go with it
function payLook(p) {
  return { mark: p.mark === 'none' ? '' : `<span class="paymark${p.mark === 'letter' ? ' letter' : ''}" aria-hidden="true">${esc(p.mark === 'letter' ? p.letter : p.icon)}</span>`, cls: p.pic ? ' paypic' : '', style: p.pic ? `--pic:url(&quot;${payPicURL(p.pic)}&quot;);` : '', glow: p.glow };
}
const payTag = p => p.mark === 'letter' ? `<b class="paylet">${esc(p.letter)}</b>` : p.mark === 'none' ? p.pic ? `<i class="paythumb" style="background-image:url(&quot;${payPicURL(p.pic)}&quot;)"></i>` : `<i class="gdot" style="background:${p.glow}"></i>` : esc(p.icon);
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
  if (!p) return `<section class="card"><div class="sechead"><h2 class="h sm">Not set yet</h2><button type="button" class="btn sm" data-action="pay">Set payday</button></div>
      <p class="hint">Mark it on your calendar, and have money rain down when it comes around.</p></section>`;
  const n = nextPayday(), t = keyToNum(todayKey());
  return `<section class="card">
      <div class="rows"><button type="button" class="row" data-action="pay"><span class="payicon" aria-hidden="true">${payTag(p)}</span><span class="grow"><strong>${payRule(p)}</strong><small>${n === t ? 'That’s today' : `Next: ${n - t === 1 ? 'tomorrow' : fmtShort(numToKey(n))}`}</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button></div>
      <div class="sechead"><span class="grow" id="rain-lab"><strong>Money rain</strong><small class="muted block">The first time you open Vigilia on payday.</small></span><button type="button" class="switch" role="switch" aria-checked="${p.rain}" aria-labelledby="rain-lab" data-action="pay-rain-now"><span></span></button></div></section>`;
}
function openPay() {
  const p = state.settings.pay;
  openSheet({ kind: 'pay', had: !!p, err: '', draft: p ? { ...p, date: p.every ? numToKey(nextPayday(p)) : p.date } : { every: 14, date: todayKey(), icon: PAY_ICONS[0], rain: true, mark: 'emoji', letter: 'P', glow: '', pic: '' } });
}
const payHint = d => isKey(d.date) ? `${payRule(d)}.` : '';
function sheetPay(s) {
  const d = s.draft, own = PAY_ICONS.includes(d.icon) ? '' : d.icon;
  return `${sheetHead('Payday', 'Marked on your calendar')}
    ${paySample(d)}
    <div class="field"><span class="lbl">How often</span><span class="segmented wide" role="group" aria-label="How often">${PAY_EVERY.map(([v, l]) => `<button type="button" data-action="pay-every" data-v="${v}" aria-pressed="${d.every === v}">${l}</button>`).join('')}</span></div>
    <div class="field"><label for="f-paydate">${d.every ? 'Any payday' : 'A date you’re paid on'}</label><input class="input" type="date" id="f-paydate" data-field="pay-date" value="${esc(d.date)}"><small class="muted" id="pay-hint">${payHint(d)}</small></div>
    <div class="field"><span class="lbl">Mark</span><span class="segmented wide" role="group" aria-label="Mark">${PAY_MARKS.map(([v, l]) => `<button type="button" data-action="pay-mark" data-v="${v}" aria-pressed="${d.mark === v}">${l}</button>`).join('')}</span>
      ${d.mark === 'emoji' ? `<div class="emojis" role="group" aria-label="Emoji">${PAY_ICONS.map(e => `<button type="button" class="emoji" data-action="pay-icon" data-v="${e}" aria-pressed="${d.icon === e}">${e}</button>`).join('')}</div>
      <label class="ownemoji" for="f-payown"><span>Or your own</span><input class="input" id="f-payown" data-field="pay-own" data-swap maxlength="12" autocomplete="off" placeholder="🐷" value="${esc(own)}"></label>` : ''}
      ${d.mark === 'letter' ? `<label class="ownemoji" for="f-paylet"><span>One or two characters</span><input class="input" id="f-paylet" data-field="pay-letter" data-swap maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="P" value="${esc(d.letter)}"></label>` : ''}</div>
    <div class="field"><span class="lbl">Glow</span>${swatchRow('pay-glow', [['', '', 'No glow'], ...GLOWS.map((c, n) => [c, c, `Glow colour ${n + 1}`])], d.glow, d.glow && !GLOWS.includes(d.glow) ? d.glow : '', 'f-payglow', 'Your own glow colour')}</div>
    <div class="field"><span class="lbl">Picture behind the day</span><div class="paypics" role="group" aria-label="Picture behind the day">${[['', 'None'], ...PAY_PICS].map(([v, l]) => `<button type="button" class="pattern" data-action="pay-pic" data-v="${v}" aria-pressed="${d.pic === v}"><i${v ? ` style="background-image:url(&quot;${payPicURL(v)}&quot;)"` : ''}></i><span>${l}</span></button>`).join('')}
      <button type="button" class="pattern" data-action="pay-photo" aria-pressed="${isPic(d.pic)}"><i${isPic(d.pic) ? ` style="background-image:url(&quot;${payPicURL(d.pic)}&quot;)"` : ' class="addpic"'}>${isPic(d.pic) ? '' : ICON_PIC}</i><span>Your photo</span></button></div></div>
    <div class="sechead"><span class="grow" id="rain-lab2"><strong>Money rain</strong><small class="muted block">Falls the first time you open Vigilia on payday.</small></span><button type="button" class="switch" role="switch" aria-checked="${d.rain}" aria-labelledby="rain-lab2" data-action="pay-rain"><span></span></button></div>
    <div><button type="button" class="btn sm" data-action="pay-play">See it fall</button></div>
    ${s.err ? `<p class="err" style="margin:0">${esc(s.err)}</p>` : ''}
    <div class="actions">${s.had ? '<button type="button" class="btn danger" data-action="pay-remove">Remove</button><span class="spacer"></span>' : ''}
      <button type="button" class="btn" data-action="sheet-close">Cancel</button><button type="button" class="btn primary" data-action="pay-save">Save</button></div>`;
}
// The payday beside two ordinary days, as it'll look
function paySample(d) {
  const t = state.types.find(x => !x.off) || { name: 'Day', label: 'D', color: '#2563c9', start: '07:00', rules: [] }, k = isKey(d.date) ? d.date : todayKey(), n = keyToNum(k), L = payLook(d);
  const cell = (x, on, work) => `<div class="cell${work ? ' filled' : ' isoff'}${on && L.glow ? ' glow' : ''}${on ? L.cls : ''}" style="${work ? `--c:${safeColor(t.color)};--t:${textOn(t.color)};` : ''}${on && L.glow ? `--g:${L.glow};` : ''}${on ? L.style : ''}">${on ? L.mark : ''}<span class="dtop"><span class="dnum">${+numToKey(x).slice(8)}</span></span><span class="lab">${work ? esc(labelOf(t)) : ''}</span><span class="tm">${work ? fmtTime(startFor(t, '')) : ''}</span></div>`;
  return `<div class="paysample" id="pay-sample" role="img" aria-label="How payday will look">${cell(n - 1, false, true)}${cell(n, true, true)}${cell(n + 13, false, false)}${cell(n + 14, true, false)}<span>On a shift</span><span>On a day off</span></div>`;
}
const paySampleNow = () => { const el = $('#pay-sample'); if (el) el.outerHTML = paySample(sheet.draft); };
function payInput(f, el) {
  const d = sheet.draft;
  if (f === 'pay-date') { d.date = el.value; $('#pay-hint').textContent = payHint(d); }
  if (f === 'pay-own') { const e = oneEmoji(el.value); if (e) { d.icon = e; if (el.value !== e) el.value = e; document.querySelectorAll('.emoji').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === e))); paySampleNow(); } }
  if (f === 'pay-letter') { const v = twoLetters(el.value); if (v) d.letter = v; if (el.value !== v) el.value = v; paySampleNow(); }
}
function payGlowInput(t) { sheet.draft.glow = t.value.toLowerCase(); pickedOwn(t); paySampleNow(); }   // not redrawn: that would close the colour panel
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
  if (a === 'pay-mark') d.mark = v;
  if (a === 'pay-glow') d.glow = v;
  if (a === 'pay-pic') d.pic = v;
  if (a === 'pay-photo') { payPhoto(); return; }
  if (a === 'pay-rain') d.rain = !d.rain;
  if (a === 'pay-save') {
    if (!isKey(d.date)) { sheet.err = 'Pick a date.'; renderSheet(); return; }
    if (d.mark === 'none' && !d.glow && !d.pic) { sheet.err = 'Pick a mark, a glow or a picture, so payday shows.'; renderSheet(); return; }
    state.settings.pay = cleanPay(d); ui.payAsked = true; saveUI();
    closeSheet(); commit('Payday saved'); return;
  }
  renderSheet();
}

async function payPhoto() {
  const s = sheet; let r = null;
  try { r = await Native.call({ t: 'note-pick', max: 1 }); } catch (_) { r = null; }
  if (sheet !== s) return;   // closed meanwhile
  const id = r && Array.isArray(r.ids) ? r.ids.find(isPic) : '';
  if (id) s.draft.pic = id; else if (r && r.failed) s.err = 'That photo couldn’t be opened.';
  renderSheet();
}

/* ---------- Money rain ---------- */
// The first time the app is opened on a payday
function payRain() {
  if (filming) return;   // after the opening film
  const p = state.settings.pay;
  if (!p || !p.rain || !isPayday(todayKey()) || ui.rained === todayKey()) return;
  ui.rained = todayKey(); saveUI();
  setTimeout(() => { showToast(`${p.mark === 'emoji' ? p.icon + ' ' : ''}It’s payday`, false); moneyRain(); }, 500);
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
