// Joins the two picture sheets of the fish market and packs them for the graphics chip at half a byte a pixel, away from the frame:
// DXT1 where a PC reads it, ETC1 blocks (a part of ETC2) on phones. All smaller steps are made here too.
import { half } from '../../people/squeeze.js';
const P = new Float32Array(48), { min, max, round } = Math, clamp = (v, h) => v < 0 ? 0 : v > h ? h : v;
function load(d, w, h, x, y) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = (min(h - 1, y + j) * w + min(w - 1, x + i)) * 4, b = (j * 4 + i) * 3; P[b] = d[a]; P[b + 1] = d[a + 1]; P[b + 2] = d[a + 2]; } }

// ---- DXT1: two colours of 5, 6 and 5 bits and four steps between them
const A = new Float32Array(3), B = new Float32Array(3), Q = new Uint8Array(16), W4 = [0, 1, 1 / 3, 2 / 3];
const c565 = c => clamp(round(c[0] * 31 / 255), 31) << 11 | clamp(round(c[1] * 63 / 255), 63) << 5 | clamp(round(c[2] * 31 / 255), 31), open565 = (v, c) => { c[0] = (v >> 11) * 255 / 31; c[1] = (v >> 5 & 63) * 255 / 63; c[2] = (v & 31) * 255 / 31; };
function choose() {
  const x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], k = x * x + y * y + z * z; let e = 0;
  for (let i = 0; i < 16; i++) { const o = i * 3, q = k ? clamp(((P[o] - A[0]) * x + (P[o + 1] - A[1]) * y + (P[o + 2] - A[2]) * z) / k, 1) : 0, s = round(q * 3), t = s / 3; Q[i] = [0, 2, 3, 1][s]; e += (P[o] - A[0] - x * t) ** 2 + (P[o + 1] - A[1] - y * t) ** 2 + (P[o + 2] - A[2] - z * t) ** 2; }
  return e;
}
function dxt(out, at) {
  const m = [0, 0, 0], C = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 48; i++) m[i % 3] += P[i] / 16;
  for (let i = 0; i < 48; i += 3) { const a = P[i] - m[0], b = P[i + 1] - m[1], c = P[i + 2] - m[2]; C[0] += a * a; C[1] += a * b; C[2] += a * c; C[3] += b * b; C[4] += b * c; C[5] += c * c; }
  let v = C[0] > C[3] && C[0] > C[5] ? [C[0], C[1], C[2]] : C[3] > C[5] ? [C[1], C[3], C[4]] : [C[2], C[4], C[5]];
  for (let k = 0; k < 5; k++) { const a = C[0] * v[0] + C[1] * v[1] + C[2] * v[2], b = C[1] * v[0] + C[3] * v[1] + C[4] * v[2], c = C[2] * v[0] + C[4] * v[1] + C[5] * v[2], l = Math.hypot(a, b, c) || 1; v = [a / l, b / l, c / l]; }
  let s = 1e9, t = -1e9; for (let i = 0; i < 48; i += 3) { const q = (P[i] - m[0]) * v[0] + (P[i + 1] - m[1]) * v[1] + (P[i + 2] - m[2]) * v[2]; if (q < s) s = q; if (q > t) t = q; } const inset = (t - s) / 24; s += inset; t -= inset;
  let best = 1e18, a5 = 0, b5 = 0, keep = null; for (let c = 0; c < 3; c++) { A[c] = clamp(m[c] + v[c] * t, 255); B[c] = clamp(m[c] + v[c] * s, 255); }
  for (let turn = 0; turn < 2; turn++) {
    const a = c565(A), b = c565(B); open565(a, A); open565(b, B); const e = choose(); if (e < best) { best = e; a5 = a; b5 = b; keep = Q.slice(); }
    let aa = 0, ab = 0, bb = 0; const X = [0, 0, 0], Y = [0, 0, 0]; for (let i = 0; i < 16; i++) { const w = W4[Q[i]], u = 1 - w; aa += u * u; ab += u * w; bb += w * w; for (let c = 0; c < 3; c++) { X[c] += u * P[i * 3 + c]; Y[c] += w * P[i * 3 + c]; } }
    const det = aa * bb - ab * ab; if (det < 1e-3) break; for (let c = 0; c < 3; c++) { A[c] = clamp((X[c] * bb - Y[c] * ab) / det, 255); B[c] = clamp((Y[c] * aa - X[c] * ab) / det, 255); }
  }
  if (a5 < b5) { [a5, b5] = [b5, a5]; for (let i = 0; i < 16; i++) keep[i] ^= 1; } else if (a5 === b5) keep.fill(0);
  out[at] = a5 & 255; out[at + 1] = a5 >> 8; out[at + 2] = b5 & 255; out[at + 3] = b5 >> 8; for (let j = 0; j < 4; j++) out[at + 4 + j] = keep[j * 4] | keep[j * 4 + 1] << 2 | keep[j * 4 + 2] << 4 | keep[j * 4 + 3] << 6;
}

// ---- ETC1: two halves, each one colour and a table of four brightness steps
const TAB = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
function part(flip, second, base) { // best table and steps for the half of the block round a colour
  let best = 1e18, T = 0, pick = null; const list = []; for (let i = 0; i < 16; i++) { const x = i % 4, y = i >> 2; if ((flip ? y > 1 : x > 1) === second) list.push(i); }
  let far = 0; for (const i of list) far = max(far, Math.abs((P[i * 3] - base[0]) * .3 + (P[i * 3 + 1] - base[1]) * .59 + (P[i * 3 + 2] - base[2]) * .11)); let from = 0; while (from < 6 && TAB[from + 1][1] < far) from++; // only the tables about as strong as the contrast
  for (let t = max(0, from - 1); t < min(8, from + 2); t++) { let e = 0; const p = []; for (const i of list) { const o = i * 3; let b = 1e18, w = 0; for (let k = 0; k < 4; k++) { const d = (k > 1 ? -1 : 1) * TAB[t][k & 1]; let q = 0; for (let c = 0; c < 3; c++) q += (clamp(base[c] + d, 255) - P[o + c]) ** 2; if (q < b) { b = q; w = k; } } e += b; p.push(w); if (e > best) break; } if (e < best) { best = e; T = t; pick = p; } }
  return { e: best, T, pick, list };
}
function etc(out, at) {
  let best = null;
  for (const flip of [0, 1]) {
    const m = [[0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 16; i++) { const s = (flip ? i >> 2 : i % 4) > 1 ? 1 : 0; for (let c = 0; c < 3; c++) m[s][c] += P[i * 3 + c] / 8; }
    const a = m[0].map(v => round(v * 31 / 255)), d = m[1].map((v, c) => round(v * 31 / 255) - a[c]), near = d.every(v => v > -5 && v < 4);
    let one, two, head; if (near) { one = a.map(v => v << 3 | v >> 2); two = a.map((v, c) => { const q = v + d[c]; return q << 3 | q >> 2; }); head = a.map((v, c) => v << 3 | d[c] & 7); } else { const f = m[0].map(v => round(v / 17)), g = m[1].map(v => round(v / 17)); one = f.map(v => v * 17); two = g.map(v => v * 17); head = f.map((v, c) => v << 4 | g[c]); }
    const p = part(flip, false, one), q = part(flip, true, two); if (!best || p.e + q.e < best.e) best = { e: p.e + q.e, p, q, head, near, flip };
  }
  const { p, q, head, near, flip } = best; out[at] = head[0]; out[at + 1] = head[1]; out[at + 2] = head[2]; out[at + 3] = p.T << 5 | q.T << 2 | (near ? 2 : 0) | flip; let hi = 0, lo = 0;
  for (const h of [p, q]) h.list.forEach((i, k) => { const n = (i % 4) * 4 + (i >> 2), v = h.pick[k]; if (v > 1) hi |= 1 << n; if (v & 1) lo |= 1 << n; });
  out[at + 4] = hi >> 8; out[at + 5] = hi & 255; out[at + 6] = lo >> 8; out[at + 7] = lo & 255;
}
export function pack(kind, d, w, h) {
  if (!kind) { const o = new Uint16Array(w * h); for (let i = 0; i < w * h; i++) o[i] = d[i * 4] >> 3 << 11 | d[i * 4 + 1] >> 2 << 5 | d[i * 4 + 2] >> 3; return o; }
  const bw = max(1, w + 3 >> 2), bh = max(1, h + 3 >> 2), o = new Uint8Array(bw * bh * 8), f = kind === 'dxt' ? dxt : etc; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { load(d, w, h, x * 4, y * 4); f(o, (y * bw + x) * 8); } return o;
}
if (typeof self !== 'undefined' && typeof document === 'undefined' && self.postMessage) self.onmessage = async e => {
  try {
    const { files, w, h, kind } = e.data, c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); let y = 0;
    for (const u of files) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const b = await createImageBitmap(await r.blob()); x.drawImage(b, 0, y); y += b.height; b.close(); }
    let m = { data: x.getImageData(0, 0, w, h).data, w, h }; const mips = []; for (;;) { mips.push({ data: pack(kind, m.data, m.w, m.h), width: m.w, height: m.h }); if (m.w === 1 && m.h === 1) break; m = half(m.data, m.w, m.h); }
    self.postMessage({ mips }, mips.map(v => v.data.buffer));
  } catch (err) { self.postMessage({ error: String(err) }); }
};
