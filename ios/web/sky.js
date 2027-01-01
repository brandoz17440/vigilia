'use strict';
/* The top of the app: the sky, what you're on now, and the emblem. First Light and Simple are free, and the rest come with Vigilia Plus; the choice is ui.home. back.js draws what's behind. */
const HOMES = [['first', 'First Light', 'A living sky that follows the time of day!'], ['simple', 'Simple', 'For one with a simpler taste. Pick your background and make it your own!'], ['philosophical', 'Philosophical', 'A summit above a rolling fog. Choose your figure to ponder the horizon ahead!'], ['duty', 'On Duty', 'Your chosen professional figure at work. Signify your role!'],
  ['spiritual', 'Spiritual', 'A figure of light, adrift among the stars.'], ['lighthouse', 'Lighthouse', 'A steady beam over the water, all night long.'], ['watchtower', 'The Watchtower', 'Stand guard on a Roman wall, from dusk to dawn.'], ['campfire', 'Campfire', 'Billy on, swag out, Southern Cross overhead.'], ['city', 'City', 'More windows light up while you’re on shift.'], ['cosmos', 'Cosmos', 'A slow galaxy, a long way from work.']];
const PAID_HOMES = HOMES.slice(2).map(([v]) => v), DRAWN = PAID_HOMES.slice(2), FIGURE_HOMES = ['philosophical', 'duty'];   // the drawn ones are in looks.js
const onShift = () => { const p = meId(); return !!p && /on now/i.test(nowFor(p).label); };
// What a drawn look needs to know: its own settings, the colour theme, and dark mode
const drawnWith = (l, dark) => ({ form: l.form, sex: l.sex, drift: l.soar === 'drift' || l.soar === 'both', rise: l.soar === 'rise' || l.soar === 'both', on: onShift(), tint: l.accent || TINTS[l.theme] || '', grey: l.theme === 'ink' && !l.accent, dark });
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };

const DAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* ---------- Time of day ---------- */
// The Romans split the night, sunset to sunrise, into four watches. Vigilia keeps them at 1800, 2100, 0000 and 0300.
const WATCHES = ['Evening', 'Midnight', 'Cockcrow', 'Morning'];
const hourNow = (d = new Date()) => d.getHours() + d.getMinutes() / 60;
const watchNow = (h = hourNow()) => h >= 21 ? 1 : h >= 18 ? 0 : h < 3 ? 2 : h < 6 ? 3 : -1;
const phaseNow = (h = hourNow()) => h < 5 || h >= 19.5 ? 'night' : h < 7.5 ? 'dawn' : h < 17 ? 'day' : 'dusk';

/* ---------- Colours ---------- */
const SKIES = {   // top, where the words sit, horizon, far hills, near hills
  dawn: ['#273a70', '#6f5a86', '#f3b98d', '#4b4a7c', '#2b3160'],
  day: ['#1c4a86', '#356fa8', '#c9d3da', '#3d6590', '#27486f'],
  dusk: ['#1d2457', '#74426f', '#f0a274', '#47386a', '#272a55'],
  night: ['#060a1c', '#141d4a', '#43366f', '#1b2350', '#111838']
};
const TINTS = { evening: '#7d2f66', midnight: '#1b2a63', cockcrow: '#9c3f24', morning: '#0b6670', gum: '#35602c', ink: '' };
function skyColours(phase = phaseNow(), l = shownLook(), dark = isDark(), scene = isScene()) {
  if (scene) return sceneColours(phase, dark, l);
  const tint = l.accent || TINTS[l.theme], grey = l.theme === 'ink' && !l.accent;
  let c = SKIES[phase].map((v, i) => {
    if (grey) { const y = rgb(v).reduce((s, n, j) => s + n * [0.3, 0.59, 0.11][j], 0); return hex([y, y, y]); }
    return tint ? mix(v, tint, [0.66, 0.6, 0.2, 0.6, 0.62][i]) : v;
  });
  if (dark && phase !== 'night') c = c.map(v => mix(v, '#060a18', 0.3));
  // White words have to read on the top two
  for (const i of [0, 1]) for (let k = 0; k < 14 && contrast(c[i], '#ffffff') < 5; k++) c[i] = mix(c[i], '#000000', 0.07);
  return c;
}
const skyCSS = c => `linear-gradient(${c[0]} 0%, ${c[1]} 70%, ${c[2]} 97%)`;
const STARS = Array.from({ length: 34 }, (_, i) => { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 47.3) * 12543.1; return [(a - Math.floor(a)) * 402, (b - Math.floor(b)) * 190 + 6, 0.6 + (i % 4) * 0.25, 0.35 + (i % 5) * 0.12]; });
// The sun crosses the right of the sky by day and the moon by night, clear of the words. Each part that moves is a layer of its own, so the phone's graphics chip does the work.
function skySVG(phase, c, small, h = hourNow(), spot = null) {   // spot: where to put the sun or moon, if not where the hour says
  const night = phase === 'night', low = phase === 'dawn' || phase === 'dusk', from = night ? 19.5 : 5, span = night ? 9.5 : 14.5;
  const k = Math.min(1, Math.max(0, ((h - from + 24) % 24) / span)), [x, y] = spot || [Math.round(298 + k * 44), Math.round(152 - Math.sin(k * Math.PI) * 26 + (low ? 14 : 0))];
  const lay = (cls, inner) => `<svg class="${cls}" viewBox="0 0 402 300" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
  const stars = n => lay('stars s' + n, `<g fill="#fff">${STARS.filter((_, i) => i % 3 === n).map(s => `<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="${s[2]}" opacity="${s[3].toFixed(2)}"/>`).join('')}</g>`);
  const glow = night ? '#f6e6c0' : phase === 'day' ? '#fff2d6' : '#ffd9a6';
  const halo = `<defs><radialGradient id="halo"><stop offset="${night ? 0.1 : 0.42}" stop-color="${glow}" stop-opacity="${night ? 0.3 : 0.42}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${night ? 58 : 62}" fill="url(#halo)"/>`;
  const orb = night ? `<path fill="#f6e6c0" transform="translate(${x} ${y}) rotate(-35)" d="M11.5 -18.8A22 22 0 1 0 11.5 18.8A18.8 18.8 0 0 1 11.5 -18.8z"/>` : `<circle cx="${x}" cy="${y}" r="24" fill="${phase === 'day' ? '#fff2d6' : '#ffe2b8'}"/>`;
  const wisp = `<defs><linearGradient id="wisp"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${night ? 0.1 : 0.26}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g fill="url(#wisp)"><path d="M196 172C232 164 262 170 300 166S372 160 396 168C360 175 330 172 296 176S226 178 196 172z"/></g>`;
  return `${night ? stars(0) + stars(1) + stars(2) : ''}${small ? '' : `<div class="orb">${lay('halo', halo)}${lay('disc', orb)}</div>`}${lay('wisp', wisp)}${lay('', `<path fill="${c[3]}" d="M-60 252C60 224 128 242 206 230S352 206 462 230V300H-60z"/><path fill="${c[4]}" d="M-60 272C84 250 158 268 238 254S372 246 462 258V300H-60z"/>`)}`;
}

/* ---------- Emblem: the four watches round a moon, or a sun by day, as on the app icon ---------- */
function markSVG(watch = watchNow()) {
  const arc = i => { const p = a => `${(20 + 15.5 * Math.cos(a)).toFixed(2)} ${(20 + 15.5 * Math.sin(a)).toFixed(2)}`, s = -Math.PI / 2 + i * Math.PI / 2, g = 0.27; return `<path d="M${p(s + g)}A15.5 15.5 0 0 1 ${p(s + Math.PI / 2 - g)}"${i === watch ? ' class="lit"' : ''}/>`; };
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><g class="arcs">${[0, 1, 2, 3].map(arc).join('')}</g>${watch < 0 ? '<circle class="core" cx="20" cy="20" r="6"/>' : '<path class="core" transform="translate(19.3 20.7) rotate(-35)" d="M2.9 -6.900A7.5 7.5 0 1 0 2.9 6.900A6.4 6.4 0 1 1 2.9 -6.900z"/>'}</svg>`;
}

/* ---------- What you're on now ---------- */
const clockNow = () => { const d = new Date(); return keyToNum(todayKey()) * 1440 + d.getHours() * 60 + d.getMinutes(); };
const lasts = m => { m = Math.max(1, m); const h = Math.floor(m / 60), r = m % 60; return [h ? h + ' h' : '', r ? r + ' min' : ''].filter(Boolean).join(' '); };
const shiftName = t => /^(day|night|afternoon|morning|evening|early|late|twilight)$/i.test(t.name.trim()) ? t.name.trim() + ' shift' : t.name;
function workOn(pid, num) {   // the shift that starts on a date, in minutes, or null for a day off
  const key = numToKey(num), v = resolve(pid, key).val, t = v && v !== 'off' ? typeById(v) : null;
  if (!t || t.off) return null;
  const st = startFor(t, key), from = st ? num * 1440 + +st.slice(0, 2) * 60 + +st.slice(3, 5) : null;
  return { t, num, st, from, to: st && t.len ? from + Math.round(t.len * 60) : null };
}
const clock = m => fmtTime(`${String(Math.floor(m % 1440 / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
function whenOn(num, today) {
  const k = numToKey(num), d = num - today;
  return d === 0 ? 'today' : d === 1 ? 'tomorrow' : d < 7 ? DAY_FULL[keyDate(k).getUTCDay()] : fmtShort(k);
}
function nextWork(pid, now, today) {
  for (let n = today; n < today + 400; n++) { const w = workOn(pid, n); if (w && (w.from === null ? n > today : w.from > now)) return w; }
  return null;
}
function nowFor(pid) {
  if (!pid) return { label: 'Welcome', title: 'Every shift, for years ahead', wide: true };
  const name = personById(pid).name, who = s => pid === meId() ? s : `${name}: ${s.charAt(0).toLowerCase()}${s.slice(1)}`;
  if (!hasPattern(pid)) return { label: 'Your roster', title: name, detail: 'No roster yet' };
  const now = clockNow(), today = keyToNum(todayKey()), next = nextWork(pid, now, today);
  const then = next ? `Next: ${shiftName(next.t)}, ${whenOn(next.num, today)}${next.st ? ' ' + fmtTime(next.st) : ''}` : 'Nothing rostered after this';
  for (const n of [today, today - 1]) {
    const w = workOn(pid, n);
    if (w && w.to && w.from <= now && now < w.to) return { label: who('On now'), title: shiftName(w.t), detail: `Until ${clock(w.to)}, ${lasts(w.to - now)} to go`, more: then };
  }
  const t = workOn(pid, today);
  if (t && t.from !== null && t.from > now) return { label: who(`Starts in ${lasts(t.from - now)}`), title: shiftName(t.t), detail: `Today ${timeRange(t.st, t.t.len).replace('-', ' to ')}` };
  if (t && !t.to) return { label: who('Today'), title: shiftName(t.t), detail: then };
  if (t) return next ? { label: who('Done for today, next up'), title: shiftName(next.t), detail: `${whenOn(next.num, today).replace(/^./, c => c.toUpperCase())}${next.st ? ' ' + timeRange(next.st, next.t.len).replace('-', ' to ') : ''}` } : { label: who('Today'), title: 'Done for today', detail: then };
  if (!next && !hasPattern(pid, true) && resolve(pid, todayKey()).val == null) return { label: who('Today'), title: 'Nothing set', detail: 'Fill in your next roster when it comes out' };
  const v = resolve(pid, todayKey()).val, off = v && v !== 'off' ? typeById(v) : null;
  return { label: who('Today'), title: off ? off.name : v === 'off' ? 'Day off' : 'Nothing set', detail: then };
}
function togetherNow() {
  const [a, b] = comparePair(), run = sharedRuns(a, b, todayKey(), 182)[0];
  const n = monthCells(ui.y, ui.m).filter(c => c.inMonth && isOff(resolve(a, c.key).val) && isOff(resolve(b, c.key).val)).length;
  return { label: `Off together in ${MONTH_FULL[ui.m]}`, title: `${n} day${n === 1 ? '' : 's'}`, detail: run ? `Next: ${fmtLong(numToKey(run.start))}` : 'None in the next 26 weeks' };
}
function heroFor(view) {
  if (view === 'notes') { const k = noteKeys().filter(x => x >= todayKey()); return k.length ? { label: 'Notes', title: `${k.length} coming up`, detail: `Next: ${whenOn(keyToNum(k[0]), keyToNum(todayKey()))}, ${whenNote(k[0])}`.replace(/: (today|tomorrow), .*/, ': $1') } : { label: 'Notes', title: 'Nothing coming up', wide: true }; }
  if (view === 'setup') return { title: 'Setup', small: true };
  if (INNER.includes(view)) return { title: '', small: true };   // these have a heading of their own
  if (view === 'compare') return Native.plus && crew().length > 1 ? togetherNow() : { label: 'Compare', title: 'See when you’re both off', wide: true };
  return nowFor(activePerson());
}

/* ---------- Drawing it ---------- */
let drawnNow = '', sentBar = '', backdrop = { over: 'dark', top: '#eef1f4' };
function renderTop() {
  const view = currentView(), n = heroFor(view), root = document.documentElement;
  backdrop = renderBack(); root.dataset.home = shownHome();
  const html = `${n.label ? `<p class="nl">${esc(n.label)}</p>` : ''}<h2 class="nt${n.wide ? ' wide' : ''}">${esc(n.title)}</h2>${n.detail ? `<p class="nd">${esc(n.detail)}</p>` : ''}${n.more ? `<p class="nd">${esc(n.more)}</p>` : ''}`;
  if (html !== drawnNow) { drawnNow = html; $('#now').innerHTML = html; $('#now').className = n.small ? 'small' : ''; }
  $('#mark').innerHTML = markSVG();
  const list = crew(), pick = view === 'calendar' && list.length > 1;
  $('#who').innerHTML = pick ? `<select id="who-pick" aria-label="Whose roster">${list.map(p => `<option value="${esc(p.id)}"${p.id === activePerson() ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : '';
  drawPreview();
  topBar();
}
// The bar at the very top is clear to begin with. It fills in over the first few points of a scroll, before any words reach it, and by degrees, so there's no switching to flicker
let barAt = -1;
function topBar() {
  const at = Math.round(Math.min(1, Math.max(0, window.scrollY / 12)) * 50) / 50, float = document.documentElement.hasAttribute('data-float') && document.documentElement.dataset.back !== 'photo';
  if (at !== barAt) { barAt = at; $('.barfill').style.opacity = at; }
  const pin = $('#pin'), stuck = !!pin && window.scrollY > 4 && pin.getBoundingClientRect().top <= $('header.top').offsetHeight + 3;
  if (pin) pin.classList.toggle('stuck', stuck);
  document.documentElement.classList.toggle('pinned', stuck);
  const bar = { t: 'bar', light: float ? backdrop.over === 'light' : isDark(), bg: float ? backdrop.top : palette().bg }, key = JSON.stringify(bar);
  if (key !== sentBar) { sentBar = key; Native.send(bar); }
}
window.addEventListener('scroll', topBar, { passive: true });
document.addEventListener('change', e => { if (e.target.id !== 'who-pick') return; ui.person = e.target.value; saveUI(); render(); popGrid(); });
setInterval(() => { if (!document.hidden && document.activeElement !== $('#who-pick')) renderTop(); }, 20000);

/* ---------- Choosing one ---------- */
// The drawings are far too detailed to draw ten at a time on every tap, so each is made into a small photograph once and that's shown from then on
const thumbs = new Map(), toShoot = new Map(), latest = {}; let shooting = false;
// What a picture depends on, and nothing else: a new font or weather shouldn't have them all drawn again
const thumbKey = (home, phase, l) => JSON.stringify([home, phase, l.theme, l.accent, isDark(), FIGURE_HOMES.includes(home) ? l.who + l.sex : home === 'spiritual' ? l.form + l.sex : '']);
function thumb(home, phase, l, slot = home) {
  const key = thumbKey(home, phase, l);
  if (!thumbs.has(key)) { toShoot.set(slot, { key, make: () => home === 'duty' ? Duty.stage(l.who, l.sex, phase) : uri(homeArt(home, phase, false, l).svg) }); shootThumbs(); }
  const src = thumbs.get(key) || latest[slot]; if (thumbs.has(key)) latest[slot] = src;   // the one from before stays up until the new one is ready
  return `<img data-th="${esc(key)}" ${src ? `src="${src}"` : ''} alt="">`;
}
async function shootThumbs() {
  if (shooting) return; shooting = true;
  while (toShoot.size) {
    await new Promise(r => setTimeout(r, 30));
    const [slot, { key, make }] = [...toShoot][0]; toShoot.delete(slot); let out = thumbs.get(key);
    if (!out) {
      const src = out = make();
      try {
        const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
        const cv = document.createElement('canvas'); cv.width = 420; cv.height = Math.round(img.naturalHeight * 420 / img.naturalWidth); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); out = cv.toDataURL('image/jpeg', 0.86);
      } catch (_) { /* the drawing itself, then */ }
      if (thumbs.size > 60) thumbs.delete(thumbs.keys().next().value);
      thumbs.set(key, out);
    }
    latest[slot] = out; document.querySelectorAll('img[data-th]').forEach(i => { if (i.dataset.th === key) i.src = out; });
  }
  shooting = false;
}
function homePicker() {
  const l = shownLook(), when = { first: 'day', philosophical: 'dawn', campfire: 'dusk', lighthouse: 'dusk' }, cells = 'dd..aann....dd'.split('').map(x => `<s class="${x === '.' ? '' : x}"></s>`).join('');
  const mini = v => `<span class="mini ${v}" aria-hidden="true">${v === 'simple' ? '' : thumb(v, when[v] || 'night', l)}<i class="mt"><b></b><b></b></i><i class="mg">${cells}</i></span>`;
  return `<div class="homes" role="group" aria-label="Look">${HOMES.map(([v, name, about]) => `<button type="button" class="home" data-action="home" data-v="${v}" aria-pressed="${shownHome() === v}">${mini(v)}<span><strong>${PAID_HOMES.includes(v) && !Native.plus ? LOCK : ''}${name}</strong><small>${about}</small></span></button>`).join('')}</div>`;
}
function setHome(v) {
  Native.send({ t: 'tick' });
  if (PAID_HOMES.includes(v) && !Native.plus) {   // tried on, on the Customise screen, and kept once unlocked
    trying = v;
    if (currentView() !== 'look') { location.hash = 'look'; return; }
  } else { trying = false; ui.home = v; if (ui.bg.mode !== 'look') ui.bg.mode = 'look'; saveUI(); }
  applyLook(); render();
  const b = $(`[data-action="home"][data-v="${shownHome()}"]`); if (b) b.focus({ preventScroll: true });
}

/* ---------- The next days off ---------- */
const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
function daysOffCard(pid) {
  if (!hasPattern(pid)) return '';
  const today = keyToNum(todayKey()), off = n => isOff(resolve(pid, numToKey(n)).val), now = clockNow();
  if (off(today)) return '';
  let s = today + 1, shifts = 0;
  while (s < today + 120 && !off(s)) { const w = workOn(pid, s); if (w) shifts++; s++; }
  const t = workOn(pid, today); if (t && t.from !== null && t.from > now) shifts++;
  if (s >= today + 120) return '';
  let e = s; while (e < s + 90 && off(e + 1)) e++;
  const n = e - s + 1, k = numToKey(s), day = x => DAY_FULL[keyDate(numToKey(x)).getUTCDay()];
  return `<button type="button" class="card offcard" data-action="jump" data-key="${k}"><span class="od"><b>${+k.slice(8)}</b>${MON[+k.slice(5, 7) - 1]}</span>
    <span class="ot"><strong>${COUNT[n] || n} day${n === 1 ? '' : 's'} off</strong><small>${n === 1 ? day(s) : n < 8 ? `${day(s)} to ${day(e)}` : `Until ${fmtShort(numToKey(e))}`}, ${shifts ? `after ${shifts} more shift${shifts === 1 ? '' : 's'}` : 'after this shift'}</small></span></button>`;
}
