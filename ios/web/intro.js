'use strict';
/* The opening: the emblem draws itself, the name rises, and the page comes through the middle of it. About three seconds.
   Vigilia used to have a longer film here, with a watch from each age. It's in the history at 60f16af. */
const Intro = (() => {
  const { c, g, glow, lay, stars, many } = Ink;
  const arcs = (q, w, col, cls = '') => many(4, i => `<path class="arc a${i} ${cls}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${i * 90 - 90})" d="M${(q * Math.sin(0.16)).toFixed(2)} ${(-q * Math.cos(0.16)).toFixed(2)}A${q} ${q} 0 0 1 ${(q * Math.cos(0.16)).toFixed(2)} ${(-q * Math.sin(0.16)).toFixed(2)}"/>`);
  const mark = () => { Ink.n = 0; Ink.tag = 'in'; return stars(150, 874, 0.9) + lay('', glow(201, 372, 260, '#ffcf8a', 0.28)) + lay('', g('translate(201 372)', `<g class="popin">${glow(0, 0, 70, '#ffd98a', 0.8) + c(0, 0, 24, '#ffd98a')}</g>` + `<g class="arcspin">${arcs(70, 12, '#f4e4c0', 'draw')}</g><circle class="shock" r="70" fill="none" stroke="#ffd98a" stroke-width="3"/>`)) + `<div class="film-name">${[...'Vigilia'].map((x, i) => `<b style="--i:${i}">${x}</b>`).join('')}</div><div class="film-line"><span>Know your watch.</span> <span>Keep your watch.</span></div>`; };
  let box = null, timer = 0;
  function stop(done) { clearTimeout(timer); if (!box) return; const b = box; box = null; b.classList.add('over'); setTimeout(() => b.remove(), 700); if (done) done(); }
  // Someone who has asked their iPhone for less movement sees it standing still
  function play(where, done, still) {
    stop(); const b = box = document.createElement('div'); b.className = 'film' + (still ? ' still' : ''); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Vigilia. Know your watch. Keep your watch.');
    b.innerHTML = `<div class="film-cam">${mark()}</div><button type="button" class="film-skip">Skip</button>`; where.append(b); b.querySelector('.film-skip').onclick = () => stop(done);
    timer = setTimeout(() => stop(done), 3400);
  }
  return { play, stop };
})();

/* ---------- When it plays ---------- */
// Once for someone new, and once for anyone who had Vigilia before it did. After that, only if the switch in Setup is on
function openingFilm() {
  if (ui.film && !ui.opening) return false;
  if (!ui.film) { ui.film = true; saveUI(); }
  showLogo(); return true;
}
let filming = false;
function showLogo() {
  filming = true; Native.send({ t: 'bar', light: true, bg: '#070a20' });
  Intro.play(document.body, () => { filming = false; sentBar = ''; topBar(); payRain(); }, reduceMotion());
}
// The television in Setup, under About: three taps show the opening again
const TV_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="scr" x="3" y="7" width="18" height="12.500" rx="2.500"/><path d="M8 3.500L12 7l4-3.500"/></svg>';
const TV_HINTS = ['', 'Something flickered. Tap it again.', 'It’s warming up. Once more.'];
let tvTaps = 0, tvTimer = 0;
function tvTap() {
  tvTaps++; Native.send({ t: 'tick' }); clearTimeout(tvTimer); const again = () => { tvTaps = 0; if (currentView() === 'set-about') tvShow(); };
  if (tvTaps > 2) { again(); showLogo(); return; }
  tvShow(); tvTimer = setTimeout(again, 6000);
}
function tvShow() { const b = $('#tv'); if (b) { b.dataset.n = tvTaps; $('#tv-hint').textContent = TV_HINTS[tvTaps]; } }
