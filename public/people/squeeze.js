// Pictures packed the way graphics chips keep them: one byte a pixel instead of four, and nothing to unpack while drawing.
// The packing happens on the device, in a worker, so the download stays the small WebP file and every device gets the
// format its chip reads: BC7 and BC5 on PCs, ASTC and EAC on phones. A block is 4 x 4 pixels in 16 bytes.

// what the chip can read; null keeps plain pixels
export function kindOf(gl) {
  const has = n => !!gl.getExtension(n);
  if (has('EXT_texture_compression_bptc') && has('EXT_texture_compression_rgtc')) return 'bc';
  if (has('WEBGL_compressed_texture_astc') && has('WEBGL_compressed_texture_etc')) return 'astc';
  return null;
}
// three's numbers, and WebGL's for a direct upload: [colour, slopes]
export const FORMAT = { bc: { colour: 36492, slope: 36285, pair: 36285, gl: [0x8E8D, 0x8DBD] }, astc: { colour: 37808, slope: 37490, pair: 37490, gl: [0x93D0, 0x9272] } };

const px = new Uint8Array(64), P = new Float32Array(64), lo = new Float32Array(4), hi = new Float32Array(4), idx = new Uint8Array(16), axis = new Float32Array(4), mean = new Float32Array(4);

// ---- the straight line through 16 colours that loses least
function line(n) {
  mean.fill(0); for (let i = 0; i < 64; i++) { P[i] = px[i]; mean[i & 3] += px[i]; } for (let c = 0; c < 4; c++) mean[c] /= 16;
  let xx = 0, xy = 0, xz = 0, xw = 0, yy = 0, yz = 0, yw = 0, zz = 0, zw = 0, ww = 0;
  for (let i = 0; i < 64; i += 4) { const x = P[i] - mean[0], y = P[i + 1] - mean[1], z = P[i + 2] - mean[2], w = n > 3 ? P[i + 3] - mean[3] : 0; xx += x * x; xy += x * y; xz += x * z; xw += x * w; yy += y * y; yz += y * z; yw += y * w; zz += z * z; zw += z * w; ww += w * w; }
  // start from the channel that varies most, so the search never starts at a right angle to the answer
  let a, b, c, d; const most = Math.max(xx, yy, zz, ww); if (most === xx) { a = xx; b = xy; c = xz; d = xw; } else if (most === yy) { a = xy; b = yy; c = yz; d = yw; } else if (most === zz) { a = xz; b = yz; c = zz; d = zw; } else { a = xw; b = yw; c = zw; d = ww; }
  for (let k = 0; k < 4; k++) { const e = xx * a + xy * b + xz * c + xw * d, f = xy * a + yy * b + yz * c + yw * d, g = xz * a + yz * b + zz * c + zw * d, h = xw * a + yw * b + zw * c + ww * d, l = 1 / (Math.sqrt(e * e + f * f + g * g + h * h) || 1); a = e * l; b = f * l; c = g * l; d = h * l; }
  axis[0] = a; axis[1] = b; axis[2] = c; axis[3] = d; let s = 1e9, t = -1e9;
  for (let i = 0; i < 64; i += 4) { const q = (P[i] - mean[0]) * a + (P[i + 1] - mean[1]) * b + (P[i + 2] - mean[2]) * c + (n > 3 ? (P[i + 3] - mean[3]) * d : 0); if (q < s) s = q; if (q > t) t = q; }
  for (let k = 0; k < 4; k++) { lo[k] = clamp(mean[k] + axis[k] * s); hi[k] = clamp(mean[k] + axis[k] * t); }
  if (n < 4) lo[3] = hi[3] = 255;
}
const clamp = x => (x < 0 ? 0 : x > 255 ? 255 : x);
// nearest step for every pixel, then the ends that fit those steps best
function steps(n, W, last, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dw = n > 3 ? b[3] - a[3] : 0, k = dx * dx + dy * dy + dz * dz + dw * dw, f = k ? 1 / k : 0;
  for (let i = 0; i < 16; i++) { const o = i * 4, q = ((P[o] - a[0]) * dx + (P[o + 1] - a[1]) * dy + (P[o + 2] - a[2]) * dz + (n > 3 ? (P[o + 3] - a[3]) * dw : 0)) * f; let j = Math.round(q * last); j = j < 0 ? 0 : j > last ? last : j; if (j < last && Math.abs(q - W[j + 1]) < Math.abs(q - W[j])) j++; else if (j && Math.abs(q - W[j - 1]) < Math.abs(q - W[j])) j--; idx[i] = j; }
}
function refit(n, W) {
  let aa = 0, ab = 0, bb = 0; for (let i = 0; i < 16; i++) { const w = W[idx[i]], v = 1 - w; aa += v * v; ab += v * w; bb += w * w; } const det = aa * bb - ab * ab; if (det < 1e-3) return;
  for (let c = 0; c < n; c++) { let x = 0, y = 0; for (let i = 0; i < 16; i++) { const w = W[idx[i]], p = P[i * 4 + c]; x += p * (1 - w); y += p * w; } lo[c] = clamp((x * bb - y * ab) / det); hi[c] = clamp((y * aa - x * ab) / det); }
}

// ---- writing bits, lowest first
let out = null, base = 0, at = 0;
function bits(v, n) { while (n > 0) { const k = at & 7, take = Math.min(8 - k, n); out[base + (at >> 3)] |= (v & ((1 << take) - 1)) << k; v >>>= take; at += take; n -= take; } }

const W16 = Float32Array.from([0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64], x => x / 64), W8 = Float32Array.from([0, 9, 18, 27, 37, 46, 55, 64], x => x / 64), W4 = Float32Array.from([0, 21, 43, 64], x => x / 64);
const ea = new Float32Array(4), eb = new Float32Array(4), qa = new Uint8Array(4), qb = new Uint8Array(4);

// BC7 mode 6: both ends in 7 bits and a shared lowest one, 16 steps between them
function low(e, q, whole, r) { let best = 1e9, bit = 1; for (let p = whole ? 1 : 0; p < 2; p++) { let d = 0; for (let c = 0; c < 4; c++) { const v = Math.min(127, Math.max(0, Math.round((e[c] - p) / 2))) * 2 + p - e[c]; d += v * v; } if (d < best) { best = d; bit = p; } } for (let c = 0; c < 4; c++) { q[c] = Math.min(127, Math.max(0, Math.round((e[c] - bit) / 2))); r[c] = q[c] * 2 + bit; } return bit; }
function bc7(whole) {
  const n = whole ? 3 : 4; line(n); steps(n, W16, 15, lo, hi); refit(n, W16); let p0 = low(lo, qa, whole, ea), p1 = low(hi, qb, whole, eb), a = qa, b = qb; steps(n, W16, 15, ea, eb);
  const turn = idx[0] > 7; if (turn) { a = qb; b = qa; [p0, p1] = [p1, p0]; }          // the first step is stored without its top bit
  bits(64, 7); for (let c = 0; c < 4; c++) { bits(a[c], 7); bits(b[c], 7); } bits(p0, 1); bits(p1, 1); for (let i = 0; i < 16; i++) bits(turn ? 15 - idx[i] : idx[i], i ? 4 : 3);
}

// ASTC 4 x 4, one line: 8 steps for plain colours, 4 where the picture is see-through
function astc(whole) {
  let clear = false; if (!whole) for (let i = 3; i < 64; i += 4) if (px[i] < 255) { clear = true; break; } const n = clear ? 4 : 3, W = clear ? W4 : W8, last = clear ? 3 : 7;
  line(n); steps(n, W, last, lo, hi); refit(n, W); for (let c = 0; c < 4; c++) { ea[c] = Math.round(lo[c]); eb[c] = Math.round(hi[c]); } steps(n, W, last, ea, eb);
  const turn = ea[0] + ea[1] + ea[2] > eb[0] + eb[1] + eb[2], a = turn ? eb : ea, b = turn ? ea : eb;          // the darker end comes first
  bits(clear ? 0x42 : 0x53, 11); bits(0, 2); bits(clear ? 12 : 8, 4); for (let c = 0; c < n; c++) { bits(a[c], 8); bits(b[c], 8); }
  const size = clear ? 2 : 3; for (let i = 0; i < 16; i++) { const w = turn ? last - idx[i] : idx[i]; for (let k = 0; k < size; k++) if (w >> k & 1) { const o = 127 - i * size - k; out[base + (o >> 3)] |= 1 << (o & 7); } } // steps fill the block from its end
}

// One channel, BC4: two ends and six steps between
function bc4(c) {
  let a = 0, b = 255; for (let i = c; i < 64; i += 4) { const x = px[i]; if (x > a) a = x; if (x < b) b = x; } bits(a, 8); bits(b, 8); if (a === b) { at += 48; return; }
  const f = 7 / (a - b); for (let i = c; i < 64; i += 4) { const k = Math.round((a - px[i]) * f); bits(k === 0 ? 0 : k === 7 ? 1 : k + 1, 3); }
}

// One channel, EAC: a middle and a table of eight distances, stretched
const TABLE = [[-3, -5, -7, -9, 2, 4, 6, 8], [-3, -7, -10, -13, 2, 6, 9, 12], [-1, -2, -3, -10, 0, 1, 2, 9], [-2, -4, -6, -13, 1, 3, 5, 12], [-2, -5, -8, -10, 1, 4, 7, 9]], WHICH = [15, 1, 13, 3, 9], pick = new Uint8Array(16), chosen = new Uint8Array(16);
function eac(c) {
  let a = 0, b = 255; for (let i = c; i < 64; i += 4) { const x = px[i]; if (x > a) a = x; if (x < b) b = x; } let best = 1e12, B = 0, M = 1, T = 0;
  for (let t = 0; t < TABLE.length && best > 0; t++) {
    const tab = TABLE[t], span = tab[7] - tab[3], need = (a - b) / span, first = Math.max(1, Math.min(15, Math.floor(need)));
    for (let m = first; m <= Math.min(15, first + 1); m++) {
      const mid = Math.max(0, Math.min(255, Math.round((a + b - (tab[7] + tab[3]) * m) / 2))); let e = 0;
      for (let i = 0; i < 16 && e < best; i++) { const x = px[i * 4 + c]; let q = 1e9, w = 0; for (let k = 0; k < 8; k++) { const v = mid + tab[k] * m, d = (v < 0 ? 0 : v > 255 ? 255 : v) - x, dd = d * d; if (dd < q) { q = dd; w = k; } } e += q; pick[i] = w; }
      if (e < best) { best = e; B = mid; M = m; T = t; chosen.set(pick); }
    }
  }
  const o = base + (at >> 3); at += 64; out[o] = B; out[o + 1] = M << 4 | WHICH[T]; let v = 0, n = 0, k = o + 2; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { v = v << 3 | chosen[y * 4 + x]; n += 3; while (n >= 8) { n -= 8; out[k++] = v >> n & 255; } v &= (1 << n) - 1; }
}

// data: RGBA bytes. use: 'colour', 'slope' (a normal map, of which x and y are kept) or 'pair' (red and green, see second()). Edges repeat into unfinished blocks.
export function squeeze(kind, use, data, w, h) {
  const bw = Math.ceil(w / 4), bh = Math.ceil(h / 4); out = new Uint8Array(bw * bh * 16); let whole = true; if (use === 'colour') for (let i = 3; i < data.length; i += 4) if (data[i] < 255) { whole = false; break; }
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    for (let j = 0; j < 4; j++) { const r = Math.min(h - 1, y * 4 + j) * w; for (let i = 0; i < 4; i++) { const from = (r + Math.min(w - 1, x * 4 + i)) * 4, to = (j * 4 + i) * 4; px[to] = data[from]; px[to + 1] = data[from + 1]; px[to + 2] = data[from + 2]; px[to + 3] = data[from + 3]; } }
    base = (y * bw + x) * 16; at = 0; if (use !== 'colour') { if (kind === 'bc') { bc4(0); bc4(1); } else { eac(0); eac(1); } } else if (kind === 'bc') bc7(whole); else astc(whole);
  }
  const r = out; out = null; return r;
}

// A pair is red and green. A picture that keeps its second value in alpha, like the strands of hair, brings it over.
export function second(data) { let clear = false; for (let i = 3; i < data.length && !clear; i += 4) clear = data[i] < 255; if (clear) for (let i = 3; i < data.length; i += 4) { data[i - 2] = data[i]; data[i] = 255; } }

// the next smaller picture: the mean of every four pixels. Slopes stay as long as they were.
export function half(data, w, h, slope) {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), o = new Uint8ClampedArray(W * H * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0;
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) { const i = (y * 2 * w * (h > 1 ? 1 : 0) + x * (w > 1 ? 2 : 0)) * 4; for (let c = 0; c < 4; c++) o[k + c] = (data[i + c] + data[i + dx + c] + data[i + dy + c] + data[i + dx + dy + c]) / 4; if (slope) { const a = o[k] / 127.5 - 1, b = o[k + 1] / 127.5 - 1, l = a * a + b * b; if (l > 1) { const s = 1 / Math.sqrt(l); o[k] = (a * s + 1) * 127.5; o[k + 1] = (b * s + 1) * 127.5; } } }
  return { data: o, w: W, h: H };
}
