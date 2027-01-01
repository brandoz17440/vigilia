'use strict';
/* Gradient backgrounds, free for everyone: ready-made ones or two or three colours of your own, still or moving. */
const GRADIENTS = [['dawn', 'Dawn', ['#3a2a6c', '#c2567a', '#ffb56b']], ['ocean', 'Ocean', ['#07203f', '#14618a', '#4fc3c7']], ['aurora', 'Aurora', ['#071a2e', '#0f7a6c', '#8affc1']], ['dusk', 'Dusk', ['#1c1046', '#7a2f78', '#ff7e5f']], ['bush', 'Bush', ['#14271c', '#3f6b3c', '#c7c77a']], ['ember', 'Ember', ['#1d0d16', '#8a2432', '#ff9a3c']], ['violet', 'Violet', ['#140a3a', '#4b2fa0', '#c78bff']], ['steel', 'Steel', ['#0e1420', '#35485f', '#a4b8cc']], ['blossom', 'Blossom', ['#f6d5e5', '#e3c4f0', '#bcd4f6']], ['sand', 'Sand', ['#f7ead2', '#ecd0ab', '#d9b3a0']], ['mint', 'Mint', ['#e2f5ea', '#bfe3dc', '#a9cfe6']], ['midnight', 'Midnight', ['#05060f', '#141b45', '#3a4a92']]];
const GRAD_MOVES = [['none', 'Still'], ['drift', 'Slow drift'], ['breathe', 'Breathing'], ['aurora', 'Aurora'], ['wave', 'Wave'], ['day', 'Follows the day']];
const Gradient = (() => {
  // Your colours by the hour: darker at night, with the sun's warmth low down at dawn and sunset. It goes through plum, since orange over blue turns to mud
  const forHour = (cols, phase) => cols.map((x, i) => ({ night: [['#03061a', 0.55], ['#03061a', 0.6], ['#03061a', 0.62]], dawn: [['#4a3a78', 0.3], ['#b0688e', 0.45], ['#ffc69a', 0.85]], dusk: [['#1c1040', 0.45], ['#7a2f6c', 0.6], ['#ff8552', 0.88]] }[phase] || [])[i]).map((to, i) => to ? mix(cols[i], to[0], to[1]) : cols[i]);
  const fill = (cols, angle = 180) => `linear-gradient(${angle}deg, ${cols.join(', ')})`;
  const three = cols => cols.length > 2 ? cols : [cols[0], mix(cols[0], cols[1], 0.5), cols[1]];
  function html(cols, move, angle = 180, phase = 'day') {
    const [a, b, d] = three(move === 'day' ? forHour(three(cols), phase) : cols), base = `<div class="gr" style="background:${fill([a, b, d], angle)}"></div>`;
    if (move === 'drift') return `<div class="gr drift2" style="background:linear-gradient(112deg, ${[a, b, d, b, a].join(', ')})"></div>`;
    if (move === 'breathe') return base + `<i class="puff a" style="background:radial-gradient(circle, ${d}, transparent 68%)"></i><i class="puff b" style="background:radial-gradient(circle, ${b}, transparent 68%)"></i><i class="puff c" style="background:radial-gradient(circle, ${mix(d, '#ffffff', 0.25)}, transparent 66%)"></i>`;
    if (move === 'aurora') { const veil = (k, col, o) => `<svg class="veil v${k}" viewBox="0 0 900 420" preserveAspectRatio="none"><defs><linearGradient id="vl${k}${col.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".72" stop-color="${col}" stop-opacity="${o}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path fill="url(#vl${k}${col.slice(1)})" d="${[['M0 60C150 0 220 120 380 70S640 10 900 80V330C700 250 620 400 420 330S160 260 0 350z'], ['M0 110C120 170 260 30 430 110S700 160 900 60V300C740 380 600 270 440 320S170 380 0 290z'], ['M0 30C180 110 300 0 470 60S760 120 900 30V260C720 330 620 230 450 290S200 230 0 300z']][k]}"/></svg>`; return `<div class="gr" style="background:${fill([mix(a, '#02030c', 0.25), a, mix(a, b, 0.55)])}"></div>` + veil(0, d, 0.75) + veil(1, b, 0.95) + veil(2, mix(d, '#ffffff', 0.35), 0.5); }
    if (move === 'wave') return base + '<canvas class="gr ribbon"></canvas>';
    return base;
  }
  // Silk ribbons of light: fine lines that share a curve, drawn slowly enough to spare the battery
  function waves(canvas, cols, speed = 1) {   // at speed 0 it's drawn once and left
    const dark = textOn(three(cols)[1]) === '#ffffff', ctx = canvas.getContext('2d'); let on = true, last = 0, held = false;
    // The small phone on the Customise screen shows the same ribbon
    const copy = () => { const p = document.querySelector('.pvphone canvas'); if (!p || !canvas.width) return; if (p.width !== canvas.width) { p.width = canvas.width; p.height = canvas.height; } const x = p.getContext('2d'); x.clearRect(0, 0, p.width, p.height); x.drawImage(canvas, 0, 0); };
    const still = () => { if (!on || !canvas.isConnected) return; copy(); setTimeout(still, 600); };
    const draw = now => {
      if (!on || !canvas.isConnected) return; if (speed && !document.hidden) requestAnimationFrame(draw); else if (speed) setTimeout(() => requestAnimationFrame(draw), 900); if (now - last < 32 && last) return; last = now;
      const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; if (canvas.width !== Math.round(w * k)) { canvas.width = w * k; canvas.height = h * k; } ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      const t = speed ? now / 1000 * speed : 4, ink = dark ? '255,255,255' : '40,40,90';
      [[0.3, 62, 0.2, 0.34], [0.62, 84, 0.15, 0.3], [0.86, 52, 0.25, 0.22]].forEach(([mid, amp, pace, heavy], n) => {
        const y = (x, s) => h * mid + Math.sin(x * 0.0085 + t * pace * 2.1 + n * 2) * amp * (0.55 + s * 0.45) + Math.sin(x * 0.017 - t * pace * 1.4 + s * 2.6 + n) * amp * 0.42 * (1 - s * 0.5) + Math.sin(x * 0.004 + t * pace + s * 1.5) * amp * 0.5;
        const g = ctx.createLinearGradient(0, h * mid - amp * 1.6, 0, h * mid + amp * 1.8); g.addColorStop(0, `rgba(${ink},0)`); g.addColorStop(0.5, `rgba(${ink},${heavy * 0.42})`); g.addColorStop(1, `rgba(${ink},0)`);
        ctx.beginPath(); for (let x = -8; x <= w + 8; x += 8) ctx.lineTo(x, y(x, 0)); for (let x = w + 8; x >= -8; x -= 8) ctx.lineTo(x, y(x, 1)); ctx.fillStyle = g; ctx.fill();
        for (let i = 0; i <= 16; i++) { const s = i / 16; ctx.beginPath(); for (let x = -8; x <= w + 8; x += 8) ctx.lineTo(x, y(x, s)); ctx.strokeStyle = `rgba(${ink},${(heavy * (i === 0 || i === 16 ? 1 : 0.16 + 0.2 * Math.sin(s * Math.PI))).toFixed(3)})`; ctx.lineWidth = i === 0 || i === 16 ? 1.3 : 0.7; ctx.stroke(); }
      });
      if (speed) copy(); else if (!held) { held = true; still(); }
    };
    requestAnimationFrame(draw); return () => { on = false; };
  }
  return { html, waves, forHour, fill, three };
})();
