'use strict';
/* One colour picker for shifts, accent, background, gradients and glow: a set to pick from, and a slider that only moves the hue, so what you land on still belongs to the set. */
const TONES = { classic: [0.56, 0.155], pastel: [0.86, 0.07], bright: [0.72, 0.21], earth: [0.56, 0.062], jewel: [0.41, 0.135] };   // how light, and how strong
const fromLch = (L, C, H) => { const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
function toLch(h) {
  const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
// A hue at a set's lightness and strength, eased back where a screen can't show it that strong
function toneAt([L, C], h) { let c = C, v; do { v = fromLch(L, c, h); c -= 0.004; } while (c > 0 && v.some(x => x < -0.001 || x > 1.001)); return hex(v.map(x => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.max(0, x) ** (1 / 2.4) - 0.055))); }
const pickedSet = {};   // the set each picker is open at
const toneFor = (id, set, value) => TONES[set] || (() => { const [L, C] = toLch(value); return [Math.min(0.93, Math.max(0.3, L)), Math.max(0.05, C)]; })();   // the suggested colours slide at their own strength
const hueTrack = tone => `linear-gradient(90deg, ${Array.from({ length: 25 }, (_, i) => toneAt(tone, i * 15)).join(', ')})`;
// id names the picker. o: first = [name, swatches] shown before the sets, lead = swatches that stay put, act and attr = what a tap sends, own = the box that opens Apple's panel
function colourPicker(id, value, o) {
  const sets = [...(o.first ? [['first', ...o.first]] : []), ...COLOUR_SETS.map(([k, n, list]) => [k, n, list.map(([c, name]) => [c, c, name])])], real = /^#[0-9a-f]{6}$/i.test(value) ? value : o.fallback || '#4a7dff';
  const on = pickedSet[id] || (sets.find(([, , list]) => list.some(([v]) => v === value)) || sets.find(([k]) => TONES[k] && toneAt(TONES[k], toLch(real)[2]) === real.toLowerCase()) || sets[0])[0], set = sets.find(([k]) => k === on) || sets[0], tone = toneFor(id, set[0], real), hue = Math.round(toLch(real)[2]);
  const listed = [...(o.lead || []), ...set[2]].some(([v]) => v === value), attr = o.attr || 'v';
  return `<div class="cpick" data-pick="${id}">
      <div class="picks" role="group" aria-label="Colour set">${sets.map(([k, n, list]) => `<button type="button" class="chip setchip" data-action="pick-set" data-id="${id}" data-v="${k}" aria-pressed="${k === set[0]}"><i aria-hidden="true">${[0, 1, 3, 6].map(i => `<b style="background:${(list[i] || list[0])[1]}"></b>`).join('')}</i>${n}</button>`).join('')}</div>
      <div class="swatches">${[...(o.lead || []), ...set[2]].map(([v, bg, name]) => `<button type="button" class="swatch${bg ? '' : ' noswatch'}" data-action="${o.act}" data-${attr}="${v}" ${bg ? `style="background:${bg}"` : ''} aria-label="${name}" aria-pressed="${v === value}"></button>`).join('')}
        <span class="swatch custom" aria-pressed="${!listed && !!value}"><input type="color" id="${o.own[0]}" ${o.own[2] || ''} value="${real}" aria-label="${o.own[1]}"></span></div>
      <label class="huelab" for="hue-${id}">Slide to the shade you want</label>
      <input type="range" class="hue" id="hue-${id}" data-hue="${id}" min="0" max="360" value="${hue}" style="--track:${hueTrack(tone)};--now:${toneAt(tone, hue)}"></div>`;
}
document.addEventListener('input', e => { if (e.target.dataset.hue) slideHue(e.target, false); });
document.addEventListener('change', e => { if (e.target.dataset.hue) slideHue(e.target, true); });
function slideHue(t, done) {
  const id = t.dataset.hue, box = t.closest('.cpick'), set = box.querySelector('.setchip[aria-pressed="true"]').dataset.v, own = box.querySelector('input[type="color"]');
  if (!t.tone) t.tone = toneFor(id, set, own.value);
  const c = toneAt(t.tone, +t.value);
  pickedSet[id] = set; t.style.setProperty('--now', c); own.value = c; pickedOwn(own);
  if (own.id === 'f-color') typeColour(c); else lookInput(own, done);
}
function typeColour(c) { if (!sheet || sheet.kind !== 'type') return; sheet.draft.color = c; const p = $('#type-prev'); if (p) { p.style.background = c; p.style.color = textOn(c); } }
