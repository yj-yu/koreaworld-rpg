// Artificial waterfall of Busan Citizens Park: 25 m steel lattice tower, hollow front, slab that throws the water clear.
// f = toward the viewer (south south west), y = 0 at the pool edge.
import { ribbon, slab } from '../leveled-kit.mjs';
import { toner, around, coping } from './util.mjs';

const STEEL = 0xa0978a, STEEL2 = 0x8d8578, SLAB = 0x9c968b, WATER = 0xbfcdd4;

export function waterfallTower(L) {
  const { b, d } = L, tone = toner(b.rng), K = Math.hypot(.4, .92), f = [-.4 / K, .92 / K], r = [-f[1], f[0]];
  const at = (x, y, z) => [r[0] * x + f[0] * z, y, r[1] * x + f[1] * z], H = 24.2, N = 11;
  // Depth of the front: wide foot, hollow at two thirds, out again under the slab.
  const key = [[0, 3.4], [4, 3.1], [8, 2.3], [12, 1.4], [15.4, 1], [18.6, 1.5], [21.6, 2.6], [24.2, 3.7]], front = y => { let i = 0; while (i < key.length - 2 && y > key[i + 1][0]) i++; const [a, p] = key[i], [c, q] = key[i + 1], t = (y - a) / (c - a); return p + (q - p) * t * t * (3 - 2 * t); };
  const plan = y => { const w = 3.45 - y * .018, z = front(y); return [[-w, -2.9], [-w, z * .42 - .9], [-1.35, z], [1.35, z], [w, z * .42 - .9], [w, -2.9], [0, -2.9]]; };
  const sub = (a, c) => a.map((v, k) => v - c[k]), len = a => Math.hypot(...a) || 1, unit = a => a.map(v => v / len(a)), cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const tube = (k, p, q, w, hex, n = 4) => { const t = unit(sub(q, p)), s = unit(cross(t, Math.abs(t[1]) > .9 ? [f[0], 0, f[1]] : [0, 1, 0])), u = cross(t, s), c = (o, a) => o.map((v, i) => v + w * (s[i] * Math.cos(a) + u[i] * Math.sin(a)));
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2, e = (i + 1.5) / n * Math.PI * 2, m = (a + e) / 2; k.pushQuad(0, c(p, a), c(q, a), c(q, e), c(p, e), hex, s.map((v, j) => v * Math.cos(m) + u[j] * Math.sin(m))); } };
  const P = [...Array(N + 1)].map((_, i) => plan(H * i / N).map(([x, z]) => at(x, H * i / N, z)));
  for (let i = 0; i <= N; i++) for (let j = 0; j < 7; j++) {
    const j2 = (j + 1) % 7, p = P[i][j], q = P[i][j2];
    if (i) tube(b, P[i - 1][j], p, j === 6 ? .13 : .2, tone(STEEL, .05));
    if (i) tube(b, p, q, .12, tone(STEEL2, .05), 3);
    if (i && j !== 2) { const [a, c] = (i + j) % 2 ? [P[i - 1][j], q] : [P[i - 1][j2], p]; tube(b, a, c, .075, STEEL2, 3); }
    if (i && j === 2) tube(d, P[i - 1][2], q, .05, STEEL2, 3);
    if (i && j < 6) { const m = p.map((v, k) => v), s = .3; for (const o of [[p, P[i][j2]]]) { const t = unit(sub(o[1], m)); d.pushQuad(0, sub(m, [0, .3, 0]), m.map((v, k) => v + [0, .3, 0][k]), m.map((v, k) => v + t[k] * s + [0, .3, 0][k]), m.map((v, k) => v + t[k] * s - [0, .3, 0][k]), STEEL); } }
  }
  // Inner ties across each level, stair landings every second one, supply pipes up the back.
  for (let i = 1; i <= N; i++) { tube(b, P[i][0], P[i][3], .06, STEEL2, 3); tube(d, P[i][5], P[i][2], .06, STEEL2, 3); if (i % 2) { const y = H * i / N; const g = [[-2.6, -2.5], [.2, -2.5], [.2, -1.3], [-2.6, -1.3]].map(([x, z]) => at(x, y, z)); b.pushQuad(0, ...g, 0x77736b, [0, 1, 0]); if (i + 2 <= N) ribbon(d, [at(-2.4, y, -1.9), at(0, y + 2 * H / N, -1.9)], .9, 0x77736b, { across: [f[0], 0, f[1]] }); } }
  for (const x of [1.2, 1.9]) tube(b, at(x, -2, -2.2), at(x, H, -2.2), .17, 0x6d7476, 5);
  // Top slab with a pointed front, upstand and a small derrick.
  { const o = [[-3.9, -3.6], [-4.3, 2.2], [-2.3, 6.3], [2.3, 6.3], [4.3, 2.2], [3.9, -3.6]].map(([x, z]) => at(x, 0, z)), ring = o.map(p => [p[0], p[2]]);
    around(ring, e => { e.quad(b, 0, e.len, H + .15, H + .95, 0, tone(SLAB)); e.quad(d, 0, e.len, H + .15, H + .27, .03, 0x7f796f); for (let s = 1.4; s < e.len - .4; s += 1.4) e.quad(d, s, s + .04, H + .27, H + .95, .02, 0x857f75); });
    slab(b, ring, H + .15, 0x827c72, { down: true }); slab(b, ring, H + .7, 0x8d887e); coping(b, ring, H + .95, H + .7, .35, 0xa8a297);
    for (const x of [-2.9, -1.45, 0, 1.45, 2.9]) tube(b, at(x, H + .1, -3.2), at(x * .9, H + .1, 4.6), .13, STEEL2, 3);
    tube(b, at(1.6, H + .7, -1.4), at(1.6, H + 2.3, -1.4), .09, 0x8f9496, 4); tube(b, at(1.6, H + 2.3, -1.4), at(2.9, H + 2.3, -1.2), .07, 0x8f9496, 4); for (const [x, z] of [[-3.4, -3.1], [3.4, -3.1], [-3.8, 2], [3.8, 2], [-2, 5.8], [2, 5.8]]) tube(d, at(x, H + .95, z), at(x, H + 1.95, z), .035, 0x9a9e9f, 3); }
  // Falling water in broken strings, thinning on the way down (a still picture of the running fall).
  for (let i = 0; i < 30; i++) { const x = -2.2 + i * .152, z = 5.35 + (b.rng() - .5) * 1; let y = H + .1 - b.rng() * 1.5; while (y > 1) { const l = 2.5 + b.rng() * 4.5, w = .035 + b.rng() * .06, e = Math.max(.25, y - l), k = b.rng() < .3 ? d : b, X = x + (b.rng() - .5) * .3, a = b.rng() * 3.14, c = Math.cos(a) * w, v = Math.sin(a) * w; k.pushQuad(0, at(X, y, z), at(X + c, (y * 2 + e) / 3, z + v), at(X + (b.rng() - .5) * .2, e, z + .2), at(X - c, (y * 2 + e) / 3, z - v), tone(WATER, .05), [f[0], .2, f[1]]); y = e + b.rng() * 1.2; } }
  // Basin around the foot: only the part of the pool nearest the tower.
  { const o = [[-6.6, -5.6], [-6.6, 6], [-3.4, 9.6], [3.4, 9.6], [6.6, 6], [6.6, -5.6]].map(([x, z]) => at(x, 0, z)), ring = o.map(p => [p[0], p[2]]);
    around(ring, e => { e.quad(b, 0, e.len, -4, .45, 0, tone(0x8f8a81)); for (let s = 1.5; s < e.len - .3; s += 1.5) e.quad(d, s, s + .03, -.4, .45, .012, 0x6f6b63); }); coping(b, ring, .45, .2, .4, 0xa7a298); slab(b, ring, .2, 0x47534f);
    for (let i = 0; i < 6; i++) { const [x, , z] = P[0][i]; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = a + Math.PI / 2, q = .55; b.pushQuad(0, [x + Math.cos(a) * q, .2, z + Math.sin(a) * q], [x + Math.cos(a) * q, .75, z + Math.sin(a) * q], [x + Math.cos(c) * q, .75, z + Math.sin(c) * q], [x + Math.cos(c) * q, .2, z + Math.sin(c) * q], 0x928d84, [Math.cos(a + .785), 0, Math.sin(a + .785)]); } b.pushQuad(0, [x + .55, .75, z], [x, .75, z + .55], [x - .55, .75, z], [x, .75, z - .55], 0xa09b91, [0, 1, 0]); }
    for (let i = 0; i < 12; i++) { const a = b.rng() * 6.283, q = b.rng() * 1.5, [x, , z] = at(Math.cos(a) * q * 1.6, 0, 6.6 + Math.sin(a) * q), w = .3 + b.rng() * .4; b.pushTri(0, [x - w, .22, z], [x + w, .22, z + .1], [x, .5 + b.rng() * .7, z], tone(0xd3dcdf, .04)); } }
}
