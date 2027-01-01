// Pictures packed to four bits a texel before they reach the graphics card: BC1 for computers, ETC1 (read as ETC2) for phones. Half of what
// lib/tex-pack.js needs, so the sheet of Jungbu market can be twice as fine for the same memory. Runs as a worker: { url, kind } in,
// { levels: [{ data, width, height }] } out. bc1() and etc1() are plain functions for the test (tests/market-jungbu.mjs).
const { min, max, abs, round } = Math;
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v;
/** a block of 16 texels at o in D (four bytes each, w wide) into B: 48 numbers */
function take(D, w, h, x, y, B) { for (let j = 0, k = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const o = (min(h - 1, y + j) * w + min(w - 1, x + i)) * 4; B[k++] = D[o]; B[k++] = D[o + 1]; B[k++] = D[o + 2]; } }
const to565 = (r, g, b) => round(clamp(r) * 31 / 255) << 11 | round(clamp(g) * 63 / 255) << 5 | round(clamp(b) * 31 / 255);
const from565 = (c, o, P) => { const r = c >> 11, g = c >> 5 & 63, b = c & 31; P[o] = r << 3 | r >> 2; P[o + 1] = g << 2 | g >> 4; P[o + 2] = b << 3 | b >> 2; };
const P = new Float32Array(12), IX = new Uint8Array(16);
function index1(B, c0, c1) { // four colours of the block and which texel takes which; returns the error
  from565(c0, 0, P); from565(c1, 3, P); for (let k = 0; k < 3; k++) { P[6 + k] = (2 * P[k] + P[3 + k]) / 3; P[9 + k] = (P[k] + 2 * P[3 + k]) / 3; }
  let err = 0; for (let i = 0; i < 16; i++) { let b = 1e9; for (let q = 0; q < 4; q++) { const r = B[i * 3] - P[q * 3], g = B[i * 3 + 1] - P[q * 3 + 1], u = B[i * 3 + 2] - P[q * 3 + 2], e = r * r * .8 + g * g * 1.4 + u * u * .8; if (e < b) { b = e; IX[i] = q; } } err += b; } return err;
}
export function bc1(D, w, h) {
  const bw = (w + 3) >> 2, bh = (h + 3) >> 2, out = new Uint8Array(bw * bh * 8), V = new DataView(out.buffer), B = new Float32Array(48), best = new Uint8Array(16);
  for (let by = 0, at = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++, at += 8) {
    take(D, w, h, bx * 4, by * 4, B); let mr = 0, mg = 0, mb = 0; for (let i = 0; i < 48; i += 3) { mr += B[i]; mg += B[i + 1]; mb += B[i + 2]; } mr /= 16; mg /= 16; mb /= 16;
    let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let i = 0; i < 48; i += 3) { const r = B[i] - mr, g = B[i + 1] - mg, b = B[i + 2] - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; }
    let x = rr >= gg && rr >= bb ? 1 : .4, y = gg > rr ? 1 : .4, z = bb > rr && bb > gg ? 1 : .4; for (let k = 0; k < 5; k++) { const a = rr * x + rg * y + rb * z, b = rg * x + gg * y + gb * z, c = rb * x + gb * y + bb * z, l = max(abs(a), abs(b), abs(c)) || 1; x = a / l; y = b / l; z = c / l; } const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n; // the direction in which the block varies most
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 48; i += 3) { const t = (B[i] - mr) * x + (B[i + 1] - mg) * y + (B[i + 2] - mb) * z; if (t < lo) lo = t; if (t > hi) hi = t; } const inset = (hi - lo) / 32; lo += inset; hi -= inset;
    let c0 = to565(mr + x * hi, mg + y * hi, mb + z * hi), c1 = to565(mr + x * lo, mg + y * lo, mb + z * lo), e0 = index1(B, c0, c1), k0 = c0, k1 = c1; best.set(IX);
    for (let turn = 0; turn < 2 && e0 > 40; turn++) { // ends that fit the chosen shares best (least squares)
      let aa = 0, ab = 0, bb2 = 0; const S = [0, 0, 0], T = [0, 0, 0]; for (let i = 0; i < 16; i++) { const u = [1, 0, 2 / 3, 1 / 3][best[i]], v = 1 - u; aa += u * u; ab += u * v; bb2 += v * v; for (let q = 0; q < 3; q++) { S[q] += u * B[i * 3 + q]; T[q] += v * B[i * 3 + q]; } }
      const d = aa * bb2 - ab * ab; if (abs(d) < 1e-4) break; const f = q => (S[q] * bb2 - T[q] * ab) / d, g = q => (T[q] * aa - S[q] * ab) / d; c0 = to565(f(0), f(1), f(2)); c1 = to565(g(0), g(1), g(2)); const e = index1(B, c0, c1); if (e >= e0) break; e0 = e; k0 = c0; k1 = c1; best.set(IX);
    }
    let bits = 0; if (k0 === k1) best.fill(0); const flip = k0 < k1; for (let i = 15; i >= 0; i--) bits = (bits << 2 | (flip ? best[i] ^ 1 : best[i])) >>> 0; // the larger end first: four colours, no hole
    V.setUint16(at, flip ? k1 : k0, true); V.setUint16(at + 2, flip ? k0 : k1, true); V.setUint32(at + 4, bits, true);
  }
  return out;
}
const MOD = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]], CODE = [3, 2, 0, 1]; // from the darkest to the lightest shade
const HALF = [[0, 1, 4, 5, 8, 9, 12, 13], [2, 3, 6, 7, 10, 11, 14, 15], [0, 1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14, 15]];
export function etc1(D, w, h) {
  const bw = (w + 3) >> 2, bh = (h + 3) >> 2, out = new Uint8Array(bw * bh * 8), B = new Float32Array(48), pick = new Uint8Array(16), q8 = new Uint8Array(8), keep = [{}, {}, {}, {}];
  // the best table for half a block round one colour: its error, table and shades
  const half = (H, c, out) => { let be = 1e12; for (let t = 0; t < 8; t++) { const [a, b] = MOD[t]; let e = 0; for (let i = 0; i < 8 && e < be; i++) { const o = H[i] * 3; let m = 1e9; for (let s = 0; s < 4; s++) { const d = s === 0 ? -b : s === 1 ? -a : s === 2 ? a : b, r = B[o] - clamp(c[0] + d), g = B[o + 1] - clamp(c[1] + d), u = B[o + 2] - clamp(c[2] + d), k = r * r * .8 + g * g * 1.4 + u * u * .8; if (k < m) { m = k; q8[i] = s; } } e += m; } if (e < be) { be = e; out.t = t; out.s = q8.slice(); } } out.e = be; return out; };
  for (let by = 0, at = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++, at += 8) {
    take(D, w, h, bx * 4, by * 4, B); let top = null, be = 1e12;
    for (let flip = 0; flip < 2; flip++) {
      const H0 = HALF[flip * 2], H1 = HALF[flip * 2 + 1], mean = H => { const m = [0, 0, 0]; for (const i of H) for (let q = 0; q < 3; q++) m[q] += B[i * 3 + q] / 8; return m; }, a = mean(H0), b = mean(H1);
      const a5 = a.map(v => round(v * 31 / 255)), b5 = b.map(v => round(v * 31 / 255)), d = b5.map((v, q) => v - a5[q]); let A, C, near = d.every(v => v >= -4 && v <= 3), k0, k1;
      if (near) { k0 = a5; k1 = d; A = a5.map(v => v << 3 | v >> 2); C = b5.map(v => v << 3 | v >> 2); } else { k0 = a.map(v => round(v / 17)); k1 = b.map(v => round(v / 17)); A = k0.map(v => v * 17); C = k1.map(v => v * 17); }
      const u = half(H0, A, keep[flip * 2]), v = half(H1, C, keep[flip * 2 + 1]); if (u.e + v.e < be) { be = u.e + v.e; top = { flip, near, k0, k1, u, v, H0, H1 }; }
    }
    for (let q = 0; q < 3; q++) out[at + q] = top.near ? top.k0[q] << 3 | top.k1[q] & 7 : top.k0[q] << 4 | top.k1[q];
    out[at + 3] = top.u.t << 5 | top.v.t << 2 | (top.near ? 2 : 0) | top.flip; for (let i = 0; i < 8; i++) { pick[top.H0[i]] = CODE[top.u.s[i]]; pick[top.H1[i]] = CODE[top.v.s[i]]; }
    let hi = 0, lo = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const c = pick[y * 4 + x], n = x * 4 + y; hi |= (c >> 1) << n; lo |= (c & 1) << n; } out[at + 4] = hi >> 8; out[at + 5] = hi & 255; out[at + 6] = lo >> 8; out[at + 7] = lo & 255;
  }
  return out;
}
export function smaller(D, w, h) { const W = max(1, w >> 1), H = max(1, h >> 1), o = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let q = 0; q < 4; q++) { const a = min(h - 1, y * 2) * w, b = min(h - 1, y * 2 + 1) * w, c = min(w - 1, x * 2), d = min(w - 1, x * 2 + 1); o[(y * W + x) * 4 + q] = (D[(a + c) * 4 + q] + D[(a + d) * 4 + q] + D[(b + c) * 4 + q] + D[(b + d) * 4 + q] + 2) >> 2; } return o; }
export function levels(D, w, h, kind) { const f = kind === 'bc1' ? bc1 : etc1, out = []; for (;;) { out.push({ data: f(D, w, h), width: w, height: h }); if (w === 1 && h === 1) return out; D = smaller(D, w, h); w = max(1, w >> 1); h = max(1, h >> 1); } }
export async function read(url) { const r = await fetch(url); if (!r.ok) throw new Error('sheet ' + r.status); const b = await createImageBitmap(await r.blob()), c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(b.width, b.height) : Object.assign(document.createElement('canvas'), { width: b.width, height: b.height }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); return x.getImageData(0, 0, c.width, c.height); }
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) onmessage = async e => { try { const a = await read(e.data.url), L = levels(a.data, a.width, a.height, e.data.kind); postMessage({ levels: L }, L.map(l => l.data.buffer)); } catch (q) { postMessage({ error: String(q) }); } };
