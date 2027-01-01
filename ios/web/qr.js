'use strict';
/* Draws a QR code, offline. Bytes only, medium error correction, versions 1 to 20. */
const QR = (() => {
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];   // medium: check bytes a block, and how many blocks
  const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; };
  const room = v => Math.floor(raw(v) / 8) - EC[v] * BLOCKS[v];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const divisor = n => { const out = Array(n).fill(0); out[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { out[j] = mul(out[j], root); if (j + 1 < n) out[j] ^= out[j + 1]; } root = mul(root, 2); } return out; };
  const rest = (data, div) => { const out = div.map(() => 0); for (const b of data) { const f = b ^ out.shift(); out.push(0); div.forEach((c, i) => { out[i] ^= mul(c, f); }); } return out; };
  const spots = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, out = [6]; for (let p = v * 4 + 10; out.length < n; p -= step) out.splice(1, 0, p); return out; };
  function make(text) {
    const bytes = [...new TextEncoder().encode(text)]; let v = 1; while (v <= 20 && room(v) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) v++; if (v > 20) return null;
    const bits = [], push = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => push(b, 8)); const cap = room(v) * 8; push(0, Math.min(4, cap - bits.length)); push(0, (8 - bits.length % 8) % 8); for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) push(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    const nb = BLOCKS[v], ec = EC[v], total = Math.floor(raw(v) / 8), short = nb - total % nb, len = Math.floor(total / nb), div = divisor(ec), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + len - ec + (i < short ? 0 : 1)); k += d.length; const e = rest(d, div); if (i < short) d.push(null); blocks.push(d.concat(e)); }
    const all = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) all.push(b[i]);
    const S = v * 4 + 17, M = Array.from({ length: S }, () => Array(S).fill(0)), F = Array.from({ length: S }, () => Array(S).fill(false)), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < S && y < S) { M[y][x] = on ? 1 : 0; F[y][x] = true; } };
    for (let i = 0; i < S; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [S - 4, 3], [3, S - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
    const al = spots(v), n = al.length; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    const format = mask => { const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = (d << 10 | r) ^ 0x5412, bit = i => (b >>> i) & 1; for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(S - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, S - 15 + i, bit(i)); set(8, S - 8, 1); };
    format(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = S - 11 + i % 3, c = Math.floor(i / 3); set(a, c, (b >>> i) & 1); set(c, a, (b >>> i) & 1); } }
    let k = 0; for (let right = S - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let q = 0; q < S; q++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? S - 1 - q : q; if (!F[y][x] && k < all.length * 8) { M[y][x] = (all[k >>> 3] >>> (7 - (k & 7))) & 1; k++; } } }
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const flip = m => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!F[y][x] && MASK[m](x, y) === 0) M[y][x] ^= 1; };
    const score = () => { let s = 0, dark = 0; for (const g of [(a, b) => M[a][b], (a, b) => M[b][a]]) for (let a = 0; a < S; a++) { let run = 0, last = -1, line = ''; for (let b = 0; b < S; b++) { const c = g(a, b); line += c; if (c === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { run = 1; last = c; } } for (const pat of ['10111010000', '00001011101']) for (let i = line.indexOf(pat); i >= 0; i = line.indexOf(pat, i + 1)) s += 40; } for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { dark += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 - S * S * 10) / (S * S)) * 10; };
    let best = 0, low = Infinity; for (let m = 0; m < 8; m++) { format(m); flip(m); const s = score(); if (s < low) { low = s; best = m; } flip(m); } format(best); flip(best);
    return M;
  }
  const svg = (text, ink = '#10142e', paper = '#ffffff') => { const m = make(text); if (!m) return ''; const S = m.length; return `<svg viewBox="-3 -3 ${S + 6} ${S + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect x="-3" y="-3" width="${S + 6}" height="${S + 6}" fill="${paper}"/><path fill="${ink}" d="${m.map((row, y) => row.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };
  return { make, svg };
})();
