'use strict';
// What the iPhone app calls: a purchase or refund, a file opened from Messages or Files, and coming back to the front.
let drawnOn = todayKey();
window.Vigilia = {
  plus: (on, price) => { if (price) Native.price = price; setPlus(on === true); },
  file: text => { closeNote(); incoming(text); },
  // Redraw only for a new day: redrawing under someone's finger would lose the tap
  resume: () => { if (todayKey() !== drawnOn) { drawnOn = todayKey(); render(); } sendRoster(); payRain(); },
  // Redraw only if it changed: Apple's answer can come well after launch, and a redraw then loses a tap or shuts an open colour panel
  notify: ok => { const blocked = ui.remind.on && !ok; if (blocked === remindBlocked) return; remindBlocked = blocked; render(); }
};
try { init(); } finally { document.documentElement.classList.remove('wait'); }
animateIn();
Native.send({ t: 'ready' });
{ const L = [], m = document.createElement('p'); m.style.cssText = 'position:fixed;left:4px;right:4px;top:120px;z-index:99;background:#fff;color:#000;font:11px monospace;pointer-events:none;margin:0'; document.body.append(m);
  const put = x => { L.push(x + ' ' + Math.round(performance.now())); m.textContent = 'LOG ' + L.join(' / '); }; put('on');
  for (const t of ['touchstart', 'touchend', 'touchcancel', 'click', 'focusin', 'focusout', 'input', 'change']) document.addEventListener(t, e => put(t + ' ' + String(e.target.className || e.target.id || e.target.nodeName).slice(0, 12)), true);
  new MutationObserver(() => put('REDRAWN')).observe($('#main'), { childList: true });
  addEventListener('blur', () => put('winblur')); addEventListener('focus', () => put('winfocus'));
  let last = performance.now(); setInterval(() => { const n = performance.now(); if (n - last > 500) put('STALL ' + Math.round(last)); last = n; }, 100); }
