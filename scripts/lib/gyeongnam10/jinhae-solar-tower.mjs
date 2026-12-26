// Sail shaped tower over the exhibition hall. x east, z south, origin at the foot of the tower.
import { addBox, ribbon, edge, slab, lathe, walls } from '../leveled-kit.mjs';

const XE = 17, ZN = -8.7, ZS = 8.7, FOOT = -13;
// Outline seen from the north: metres west of the east edge, height.
const EAST = [[0, FOOT], [0, 61], [7.9, 69.5], [8.3, 128]], WEST = [[42.8, FOOT], [42.8, 8], [40, 16], [33.4, 34.5], [33.6, 78], [27, 96], [18, 120], [14.2, 128]];
const BANDS = [26, 41, 56, 70.7, 83, 95.7, 106.5, 116.5, 127.2];
const at = (line, h) => { for (let i = 0; i + 1 < line.length; i++) { const [a, y] = line[i], [c, z] = line[i + 1]; if (h <= z) return a + (c - a) * (h - y) / (z - y); } return line.at(-1)[0]; };

export function solarTower({ b, d }) {
  const rnd = b.rng, tone = (h, a = .05) => { const k = 1 - a + rnd() * a * 2; return [16, 8, 0].reduce((s, n) => s | Math.min(255, Math.round((h >> n & 255) * k)) << n, 0); };
  // Horizontal courses, cut at every corner of the outline and at the dark glazed bands.
  const cut = new Set([FOOT, 0, 5.2, 128]);
  for (const [, h] of [...EAST, ...WEST]) cut.add(h);
  for (const h of BANDS) { cut.add(h - .9); cut.add(Math.min(128, h + .9)); }
  const base = [...cut].sort((a, c) => a - c), rows = [];
  base.forEach((h, i) => { const q = base[i + 1]; if (q == null) return; const n = Math.max(1, Math.round((q - h) / 4.6)); for (let k = 0; k < n; k++) rows.push([h + (q - h) * k / n, h + (q - h) * (k + 1) / n]); });
  for (const [h0, h1] of rows) {
    const m = (h0 + h1) / 2, dark = BANDS.some(v => Math.abs(v - m) < .95), e0 = at(EAST, h0), e1 = at(EAST, h1), w0 = at(WEST, h0), w1 = at(WEST, h1);
    for (const [z, n] of [[ZN, -1], [ZS, 1]]) {
      const C = Math.max(1, Math.round((w0 - e0) / 6)), pv = n > 0 && m > 14 && !dark;
      for (let c = 0; c < C; c++) {
        const f = (e, w, t) => XE - (e + (w - e) * t), a = c / C, q = (c + 1) / C;
        const hex = dark ? tone(0x2c5a68, .06) : pv ? tone(0x24364f, .1) : m < 0 ? 0x8e8c86 : m < 5.2 && n < 0 ? tone(0x33474f, .1) : tone(0x6d93a4, .045);
        b.pushQuad(0, [f(e0, w0, a), h0, z], [f(e0, w0, q), h0, z], [f(e1, w1, q), h1, z], [f(e1, w1, a), h1, z], hex, [0, 0, n]);
        if (h0 >= 0) ribbon(d, [[f(e0, w0, a), h0, z + n * .03], [f(e1, w1, a), h1, z + n * .03]], .1, dark ? 0x1f434e : pv ? 0x9aa3a8 : 0x547786, { across: [1, 0, 0] });
      }
      if (h0 >= 0 && !dark) for (const t of pv ? [0, .33, .67] : [0, .5]) { const y = h0 + (h1 - h0) * t; ribbon(d, [[XE - at(EAST, y), y, z + n * .035], [XE - at(WEST, y), y, z + n * .035]], .09, pv ? 0x8d979d : 0x5a7d8c); }
    }
    // Narrow sides: pale metal sheets, brighter on the slopes.
    for (const [p, q, n, l] of [[e0, e1, 1, 0], [w0, w1, -1, 1]]) {
      const x0 = XE - p, x1 = XE - q; if (m < 0) { b.pushQuad(0, [x0, h0, ZN], [x0, h0, ZS], [x1, h1, ZS], [x1, h1, ZN], 0x8e8c86, [n, 0, 0]); continue; }
      const slope = [n * (h1 - h0), (q - p) * n * n * (l ? -1 : 1), 0];
      const S = 3; for (let c = 0; c < S; c++) { const za = ZN + (ZS - ZN) * c / S, zb = ZN + (ZS - ZN) * (c + 1) / S; b.pushQuad(0, [x0, h0, za], [x0, h0, zb], [x1, h1, zb], [x1, h1, za], dark ? 0x6b777b : tone(0xa3adaf, .03), slope); }
      ribbon(d, [[x0 + n * .03, h0, ZN], [x0 + n * .03, h0, ZS]], .1, 0x7d888c);
    }
  }
  // Slim light line in every glazed band (night lighting estimated).
  for (const h of BANDS) for (const [z, n] of [[ZN, -1], [ZS, 1]]) ribbon(b, [[XE - at(EAST, h) - .4, h, z + n * .06], [XE - at(WEST, h) + .4, h, z + n * .06]], .28, 0x7fb4c4, { bucket: 2 });
  slab(b, [[XE - 14.2, ZN], [XE - 8.3, ZN], [XE - 8.3, ZS], [XE - 14.2, ZS]], 128, 0x8d9699);
  // Open steel point over the roof.
  const mx = XE - 8.35;
  for (const z of [ZN + .2, ZS - .2, 0]) {
    const T = [mx, 136, 0], B = [mx, 128, z], W = [XE - 13.8, 128, z];
    for (const [p, q] of [[B, T], [W, T]]) for (const ac of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [p, q], .3, 0xb9c1c4, { across: ac });
    for (const t of [.25, .5, .75]) { const l = (p, q) => p.map((v, i) => v + (q[i] - v) * t); ribbon(b, [l(B, T), l(W, T)], .16, 0xb9c1c4); }
  }
  // Round lookout set across the east edge: red skin, blue glass discs, slim mullions.
  const cx = XE - 8.6, cy = 108, R = 8.7, N = 28, z0 = ZN - 1.6, z1 = ZS + 1.6, pt = (r, i, z) => { const a = i / N * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; };
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * Math.PI * 2, n = [Math.cos(a), Math.sin(a), 0], side = Math.abs(n[1]) < .5 && n[0] > 0;
    if (side) { // window strip on the outer flank
      for (const [p, q, h] of [[z0, z0 + 2, 0], [z1 - 2, z1, 0]]) b.pushQuad(0, pt(R, i, p), pt(R, i + 1, p), pt(R, i + 1, q), pt(R, i, q), tone(0xc2453d, .03 + h), n);
      b.pushQuad(1, pt(R - .15, i, z0 + 2), pt(R - .15, i + 1, z0 + 2), pt(R - .15, i + 1, z1 - 2), pt(R - .15, i, z1 - 2), 0x2f5f86, n);
      for (let k = 0; k <= 6; k++) { const z = z0 + 2 + (z1 - z0 - 4) * k / 6; ribbon(d, [pt(R + .02, i, z), pt(R + .02, i + 1, z)], .16, 0xa93a34, { across: [0, 0, 1] }); }
    } else b.pushQuad(0, pt(R, i, z0), pt(R, i + 1, z0), pt(R, i + 1, z1), pt(R, i, z1), tone(0xc2453d, .03), n);
    for (const [z, s] of [[z0, -1], [z1, 1]]) {
      b.pushQuad(0, pt(R, i, z), pt(R, i + 1, z), pt(R - .55, i + 1, z), pt(R - .55, i, z), 0x8f2f2f, [0, 0, s]);
      b.pushTri(1, [cx, cy, z - s * .3], pt(R - .5, i, z - s * .3), pt(R - .5, i + 1, z - s * .3), 0x23577f, [0, 0, s]);
    }
  }
  for (const [z, s] of [[z0, -1], [z1, 1]]) {
    for (const y of [-5.4, -2.7, 0, 2.7, 5.4]) { const w = Math.sqrt((R - .5) ** 2 - y * y); ribbon(b, [[cx - w, cy + y, z - s * .24], [cx + w, cy + y, z - s * .24]], y ? .16 : .5, y ? 0x1a4162 : 0x173a58); }
    for (const x of [-6, -4, -2, 0, 2, 4, 6]) { const w = Math.sqrt((R - .5) ** 2 - x * x); ribbon(d, [[cx + x, cy - w, z - s * .22], [cx + x, cy + w, z - s * .22]], .12, 0x1a4162, { across: [1, 0, 0] }); }
    ribbon(b, [[cx - 7, cy - 1.2, z - s * .2], [cx + 7, cy - 1.2, z - s * .2]], .28, 0xcfe2f0, { bucket: 2 });
  }
  // Entrance on the road side.
  addBox(b, XE - 26, XE - 12, 4.1, 4.7, ZN - 3.4, ZN, 0xd4d7d6, 0, { bottom: true });
  for (const x of [XE - 25, XE - 19, XE - 13]) lathe(b, x, ZN - 2.9, [[.2, -1.5], [.2, 4.1]], 0xb6bcbd, { sides: 8 });
  for (let i = 0; i <= 8; i++) ribbon(d, [[XE - 25 + i * 1.5, 0, ZN - .06], [XE - 25 + i * 1.5, 4.1, ZN - .06]], .14, 0xc5cbcc, { across: [1, 0, 0] });

  // Exhibition hall shaped like a hull. The ground falls to the south, so its lower floors show there.
  const drum = [[-3.4, ZS], [-26, ZS], [-31, 11], [-33.8, 17.9], [-32, 26], [-26, 33.2], [-20, 36.8], [-13.5, 38.1], [-3.4, 36.5]];
  const bar = [[-3.4, ZS], [17, ZS], [18.4, 13.5], [39.5, 4.5], [76.5, -.8], [83.7, 19.1], [50.8, 24.6], [15.8, 39.6], [-3.4, 40.3]];
  const top = p => 9.4 + Math.max(0, p[0] - 18) * .055;   // the prow rises to the east
  walls(drum, (e, i) => {
    if (i === 0 || i === drum.length - 1) return;
    e.quad(b, 0, e.len, -20, -1.2, 0, 0xc9c8c2); e.quad(b, 0, e.len, -7.6, -4.4, .03, tone(0x3d5058), 1); e.quad(b, 0, e.len, -1.2, 5.6, -.05, tone(0x3b5866, .06), 1); e.quad(b, 0, e.len, 5.6, 8.9, .15, 0xe0e0dc);
    b.pushQuad(0, e.p(0, 5.6, .15), e.p(e.len, 5.6, .15), e.p(e.len, 5.6, -.05), e.p(0, 5.6, -.05), 0xb0b0ac, [0, -1, 0]);
    const n = Math.max(2, Math.round(e.len / 1.6)); for (let k = 0; k < n; k++) e.quad(d, k * e.len / n - .05, k * e.len / n + .05, -1.2, 5.6, 0, 0xccd1d2);
    e.quad(d, 0, e.len, 2.1, 2.25, .01, 0xccd1d2);
  });
  slab(b, drum, 8.4, 0xd3d3cf); ribbon(d, [[-3.4, 8.45, 22], [-33, 8.45, 21]], .15, 0xa9a9a5, { across: [0, 0, 1] });
  walls(bar, (e, i) => {
    if (i === 0 || i === bar.length - 1) return;
    const P = bar[i], Q = bar[(i + 1) % bar.length], t0 = top(P), t1 = top(Q), south = i >= 5, q = (y0, y1, z0, z1, o, h, k = 0) => b.pushQuad(k, e.p(0, y0, o), e.p(0, y1, o), e.p(e.len, z1, o), e.p(e.len, z0, o), h, e.p(1, 0, 1).map((v, j) => v - e.p(1, 0, 0)[j]));
    q(-20, -3, -20, -3, 0, south ? 0xb9b6ad : 0xa5a39b); q(-3, t0 - 6.6, -3, t1 - 6.6, 0, 0xc3c6c4);
    q(t0 - 6.6, t0 - 2.4, t1 - 6.6, t1 - 2.4, -.05, 0x38606c, 1); q(t0 - 2.4, t0 + .5, t1 - 2.4, t1 + .5, .12, 0xd7dad8);
    const n = Math.max(2, Math.round(e.len / 2)), y = s => t0 + (t1 - t0) * s / e.len;
    for (let k = 1; k < n; k++) { const s = k * e.len / n; ribbon(d, [e.p(s, y(s) - 6.6, .02), e.p(s, y(s) - 2.4, .02)], .12, 0xc9cfd0, { across: [e.dx, 0, e.dz] }); if (k % 2) ribbon(d, [e.p(s, -3, .03), e.p(s, y(s) - 6.6, .03)], .06, 0x9da19f, { across: [e.dx, 0, e.dz] }); }
    if (south) for (let k = 0; k < Math.floor(e.len / 6); k++) for (const y of [-8.6, -13.4]) e.quad(b, k * 6 + 1.6, k * 6 + 4.6, y, y + 3.2, .03, tone(0x3d5058), 1);
  });
  // Green roof, tilted with the prow, carrying dark solar rows; a raised box with panels stands in the middle.
  const roof = (ring, up, h) => { const y = p => top(p) + up; for (let i = 1; i + 1 < ring.length; i++) b.pushTri(0, [ring[0][0], y(ring[0]), ring[0][1]], [ring[i][0], y(ring[i]), ring[i][1]], [ring[i + 1][0], y(ring[i + 1]), ring[i + 1][1]], h, [0, 1, 0]); };
  const G = 0x7fa35c, PV = 0x2b343c;
  roof([[-3.4, ZS], [17, ZS], [18.4, 13.5], [18.4, 38.5], [15.8, 39.6], [-3.4, 40.3]], 0, G); roof([[18.4, 13.5], [39.5, 4.5], [50.8, 24.6], [18.4, 38.5]], 0, G); roof([[39.5, 4.5], [76.5, -.8], [83.7, 19.1], [50.8, 24.6]], 0, G);
  const rows2 = (A, B, C, D, n) => { const l = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < n; i++) roof([l(A, D, i / n), l(B, C, i / n), l(B, C, (i + .78) / n), l(A, D, (i + .78) / n)], .22, tone(PV)); };
  rows2([-2, 26], [13, 26], [13, 38.4], [-2, 38.4], 5); rows2([31, 14.5], [43, 9.5], [48.5, 23.5], [34, 30], 5); rows2([51, 5], [80 - 3, 1.3], [81, 15.5], [55, 20], 6);
  const B = [[7.5, 20.5], [33.5, 9.2], [37, 17.6], [11, 31]];
  walls(B, (e, i) => { const c = B[i], q = B[(i + 1) % 4]; b.pushQuad(0, e.p(0, top(c) - .1, 0), e.p(0, 13.4, 0), e.p(e.len, 13.4, 0), e.p(e.len, top(q) - .1, 0), 0xdadcd8, e.p(1, 0, 1).map((v, j) => v - e.p(1, 0, 0)[j])); });
  slab(b, B, 13.1, 0x56635c);
  for (let i = 0; i < 6; i++) { const l = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = .08 + i * .145; slab(b, [l(B[0], B[3], a), l(B[1], B[2], a), l(B[1], B[2], a + .1), l(B[0], B[3], a + .1)], 13.45, tone(PV)); }
}
