'use strict';
/* The widgets' skies. The page draws them, so they always match the app: four times of day, square for the small widget and wide for the others. */
const ART_VERSION = 5, ART_HOURS = { dawn: 6.2, day: 11, dusk: 18.4, night: 23.5 };
const keptLook = () => Native.plus ? mine().look : PLAIN;                       // what's saved, not what's being tried on
const keptScene = () => Native.plus && PAID_HOMES.includes(mine().home) && mine().home;
const plainWidgets = () => mine().home === 'simple';
const homeArt = (home, phase, wide, l) => artSVG(phase, wide, l, false, home === 'first' || home === 'simple' ? false : home);
function artSVG(phase, wide, l = keptLook(), dark = isDark(), own = keptScene()) {
  if (own === 'duty') return Duty.picture(l.who, l.sex, phase, wide, l, dark);
  if (DRAWN.includes(own)) return Looks.picture(own, phase, wide, { ...drawnWith(l, dark), drift: false, rise: false, on: true });
  const c = skyColours(phase, l, dark, own), H = own ? 336 : 300, [mid, low] = own ? [0.62, 0.88] : [0.7, 0.97];
  const flat = (small, clear) => (own ? sceneSVG(phase, c, small, l.who, l.sex) : skySVG(phase, c, small, ART_HOURS[phase], wide ? null : [348, 180]))
    .replace(clear ? /<svg class="wisp"[\s\S]*?<\/svg>/ : '', '').replace(/<\/?div[^>]*>/g, '').replace(/<svg class="[^"]*" viewBox="[^"]*" preserveAspectRatio="[^"]*">/g, `<svg width="402" height="${H}" viewBox="0 0 402 ${H}">`);
  // The wide one runs on to the left: mountains as a mirror image, hills with a stretch of their own
  const box = wide ? `-402 ${own ? 130 : 90} 804 203` : own ? '66 0 336 336' : '102 0 300 300', [w, h] = wide ? [1092, 276] : [510, 510];
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}" preserveAspectRatio="xMaxYMid slice"><defs><linearGradient id="back" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="${c[0]}"/><stop offset="${mid}" stop-color="${c[1]}"/><stop offset="${low}" stop-color="${c[2]}"/></linearGradient></defs>
    <rect x="-410" y="-5" width="820" height="${H + 10}" fill="url(#back)"/>${wide ? `<g transform="translate(0.4 0) scale(-1 1)">${flat(true, true)}</g>${own ? '' : `<path fill="${c[3]}" d="M-410 234C-330 222 -250 238 -170 248S-50 249 1 240.7V301H-410z"/><path fill="${c[4]}" d="M-410 262C-320 250 -240 268 -160 274S-50 271.3 1 264.7V301H-410z"/>`}` : ''}${flat(false)}</svg>` };
}
// Turns a drawing into a small photograph. One at a time, and letting go of the drawing straight after: iOS keeps hold of each one it's shown, and they're big
let camera = Promise.resolve();
function photograph(svg, w, h, quality) {
  const take = async () => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), img = new Image(), cv = document.createElement('canvas');
    try {
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
      cv.width = w; cv.height = h || Math.round(img.naturalHeight * w / img.naturalWidth); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', quality);
    } finally { img.onload = img.onerror = null; img.removeAttribute('src'); URL.revokeObjectURL(url); cv.width = cv.height = 0; }
  };
  const shot = camera.then(take); camera = shot.catch(() => {}); return shot;
}
const artPicture = async (phase, wide) => { const a = artSVG(phase, wide); return (await photograph(a.svg, a.w, a.h, 0.88)).split(',')[1]; };
let drawingArt = false, artTimer = null;
const sendArtSoon = () => { clearTimeout(artTimer); artTimer = setTimeout(sendArt, currentView() === 'look' ? 9000 : 1200); };   // waits for someone to finish trying things
async function sendArt() {
  const l = keptLook(), key = JSON.stringify([ART_VERSION, keptScene(), l.theme, l.accent, l.who, l.sex, l.form, isDark()]);
  if (plainWidgets() || Native.art === key) return;
  if (drawingArt) { sendArtSoon(); return; }
  drawingArt = true;
  try {
    const pics = {};
    for (const phase of Object.keys(ART_HOURS)) for (const wide of [false, true]) {
      pics[`${phase}-${wide ? 'wide' : 'tall'}`] = await artPicture(phase, wide);
      await new Promise(ok => setTimeout(ok, 120));   // a breath between them, so a finger is answered straight away
    }
    if (await Native.call({ t: 'art', key, pics }) === true) Native.art = key;
  } catch (_) { /* the widgets keep the skies they have */ }
  drawingArt = false;
}
