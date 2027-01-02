'use strict';
// What the iPhone app calls: a purchase or refund, a file opened from Messages or Files, and coming back to the front.
let drawnOn = todayKey();
window.Vigilia = {
  plus: (on, price) => { if (price) Native.price = price; setPlus(on === true); },
  file: text => { closeNote(); incoming(text); },
  // Redraw only for a new day: redrawing under someone's finger would lose the tap
  theme: code => { closeNote(); const r = readTheme(code); if (r) openTheme(r, { code: String(code).trim().split('#').pop() }); else showToast('That theme link didn’t work', false); },
  text: size => { Native.text = +size || 1; textSize(); render(); },
  resume: () => { if (todayKey() !== drawnOn) { drawnOn = todayKey(); render(); } sendRoster(); payRain(); },
  // Redraw only if it changed: Apple's answer can come well after launch, and a redraw then loses a tap or shuts an open colour panel
  notify: ok => { const blocked = ui.remind.on && !ok; if (blocked === remindBlocked) return; remindBlocked = blocked; render(); }
};
try { textSize(); init(); } finally { document.documentElement.classList.remove('wait'); }
animateIn();
Native.send({ t: 'ready' });
