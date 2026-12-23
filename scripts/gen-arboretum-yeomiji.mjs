// Yeomiji Botanical Garden greenhouse, Jungmun, Jeju (opened 1989). The mapped
// outline is a twelve-sided round plan about 130 m across. A central lookout
// tower of 38 m, 12,543 m2 and a sunflower-shaped structure are
// published. The vault profile, stepped dome, frames, tower cab, entrance and
// planting are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, hexToLinear, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(338, [.6, .5, .3]), id = 'arboretum-yeomiji', g = 4;   // real ground is y = 4
const N = 12, W = Math.PI / N, white = 0xd3d6d2, rib = 0xbfc5c3, stone = 0x6c6a66;
const mix = (a, c, t) => a + (c - a) * t, P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
const arch = t => Math.sqrt(Math.max(0, 1 - t * t * .94)), rf = t => 60.6 + 3.6 * Math.cos(t * Math.PI / 2);
const top = t => g + 4.6 + 5.6 * arch(t);
const q4 = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k);
const pick = a => a[Math.floor(b.rng() * a.length)];
// Glass tone: pale sky tint, drifting to a soft green where planting stands behind.
const sky = [0x86a0a4, 0x8ea6a9, 0x7e999f], glassAt = (a, h) => {
  const v = .5 + .3 * Math.sin(a * 11 + 1) + .3 * Math.sin(a * 23 + h * .7) - h * .13, k = Math.min(.8, Math.max(0, v));
  const p = hexToLinear(0x829ca1), q = hexToLinear(0x4e6a50); return shade(0xffffff, 1).map((_, i) => mix(p[i], q[i], k) * (.93 + b.rng() * .14));
};

// Glass front of one bay: a shallow bow under a segmental arch, plants behind.
const C = 12, tOf = i => -1 + 2 * i / C;
for (let n = 0; n < N; n++) {
  const c = n * 2 * W, F = (t, y, d = 0) => P(c + t * W, rf(t) + d, y);
  for (let i = 0; i < C; i++) {
    const t0 = tOf(i), t1 = tOf(i + 1), door = n === 0 && Math.abs(t0 + t1) < .7;
    q4(F(t0, 0, .35), F(t1, 0, .35), F(t1, 4.6, .35), F(t0, 4.6, .35), jitter(b, stone, .12));
    q4(F(t0, 4.6, .35), F(t1, 4.6, .35), F(t1, 4.6, -.02), F(t0, 4.6, -.02), shade(stone, 1.25));
    const ys = [4.6, 6.6, 8.6, 10.6, 12.6, 14.4];
    for (let j = 0; j < 5; j++) {
      const a0 = Math.min(ys[j + 1], top(t0)), a1 = Math.min(ys[j + 1], top(t1)), lo0 = Math.min(ys[j], top(t0)), lo1 = Math.min(ys[j], top(t1));
      if (Math.max(a0 - lo0, a1 - lo1) < .02 || door && j < 1) continue;
      const lit = b.rng() < .16, hex = glassAt(c + (t0 + t1) / 2 * W, j * 2);
      q4(F(t0, lo0), F(t1, lo1), F(t1, a1), F(t0, a0), hex, lit ? GLOW : 0);
      if (j && a0 - lo0 > .02 && a1 - lo1 > .02) q4(F(t0, lo0 - .06, .1), F(t1, lo1 - .06, .1), F(t1, lo1 + .06, .1), F(t0, lo0 + .06, .1), white);
    }
  }
  for (let i = 0; i <= C; i++) {   // mullions, heavier every third
    const t = tOf(i), w = (i % 3 ? .06 : .13) / 62 / W, d = i % 3 ? .12 : .3, y0 = 4.6, y1 = top(t);
    if (i === 0 || i === C) continue;
    q4(F(t - w, y0, d), F(t + w, y0, d), F(t + w, y1, d), F(t - w, y1, d), white);
    if (i % 3 === 0) { q4(F(t - w, y0, 0), F(t - w, y0, d), F(t - w, y1, d), F(t - w, y1, 0), rib); q4(F(t + w, y0, d), F(t + w, y0, 0), F(t + w, y1, 0), F(t + w, y1, d), rib); }
  }
  // Vaulted roof of the bay: panes, raised glazing bars, verge and valley.
  const K = 8, M = 6, R0 = 20.4;
  const S = (i, j, up = 0) => { const t = -1 + 2 * i / K, s = j / M, r = mix(rf(t) + .7, R0, s); return P(c + t * W, r, up + mix(g + 4.6, g + 13, s ** .85) + mix(5.6, 3, s) * arch(t) + .06); };
  for (let i = 0; i < K; i++) for (let j = 0; j < M; j++) q4(S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1), glassAt(c + (i / K * 2 - 1) * W + j, 3));
  for (let j = 1; j < M; j++) for (let i = 0; i < K; i++) { const o = .09 / 5; q4(S(i, j - o * 1.2, .07), S(i + 1, j - o * 1.2, .07), S(i + 1, j + o * 1.2, .07), S(i, j + o * 1.2, .07), rib); }
  for (let i = 1; i < K; i++) for (let j = 0; j < M; j++) { const o = i === K / 2 ? .055 : .025, k = 1 + j / M; q4(S(i - o * k, j, .1), S(i + o * k, j, .1), S(i + o * (k + .1), j + 1, .1), S(i - o * (k + .1), j + 1, .1), white); }
  for (let i = 0; i < K; i++) { const a = S(i, 0, .22), e = S(i + 1, 0, .22), l = v => [v[0], v[1] - .5, v[2]], m = S(i, .12, .22), o = S(i + 1, .12, .22); q4(l(a), l(e), e, a, white); q4(a, e, o, m, white); }
  for (let j = 0; j < M; j++) addStrut(b, S(0, j, .06), S(0, j + 1, .06), .3, 0xa9b0ae);   // valley gutter
  const v = P(c - W, rf(-1) + .1, 0); addPolyFrustum(b, { cx: v[0], cz: v[2], y0: 0, y1: g + 5, r0: .5, r1: .42, sides: 8, hex: white, capTop: false });
}
// Clerestory drum, dome and collar.
const ringOf = (n, r0, r1, y0, y1, hex, k = 0) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, e = (i + 1) / n * Math.PI * 2; q4(P(a, r0, y0), P(e, r0, y0), P(e, r1, y1), P(a, r1, y1), typeof hex === 'function' ? hex(i) : hex, k); } };
const D = 28, y0 = g + 12.6, y1 = g + 18.4;
ringOf(D, 20.5, 20.5, y0, y0 + .9, white);
for (let j = 0; j < 2; j++) for (let i = 0; i < D; i++) { const a = i / D * Math.PI * 2, e = (i + 1) / D * Math.PI * 2, l = b.rng() < .3, u = y0 + .9 + j * 2.45; q4(P(a, 20.4, u), P(e, 20.4, u), P(e, 20.4, u + 2.45), P(a, 20.4, u + 2.45), jitter(b, l ? 0x9fafa6 : pick(sky), .09), l ? GLOW : 0); }
for (let i = 0; i < D; i++) { const a = i / D * Math.PI * 2, w = .006; q4(P(a - w, 20.62, y0 + .6), P(a + w, 20.62, y0 + .6), P(a + w, 20.62, y1), P(a - w, 20.62, y1), white); }
ringOf(D, 20.65, 20.65, y0 + 3.25, y0 + 3.45, white); ringOf(D, 20.7, 21.5, y1 - .3, y1 - .1, rib); ringOf(D, 21.5, 21.5, y1 - .1, y1 + .35, white); ringOf(D, 21.5, 19.8, y1 + .35, y1 + .5, white);
const J = 5, dome = j => { const t = j / J * 1.32; return [20 * Math.cos(t) - .1, y1 + .4 + 8.6 * Math.sin(t)]; };
for (let j = 0; j < J; j++) { const [r0, h0] = dome(j), [r1, h1] = dome(j + 1), n = D;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, e = (i + 1) / n * Math.PI * 2, w = .0055 * 20 / r0, w1 = .0055 * 20 / r1, l = b.rng() < .1;
    q4(P(a, r0, h0), P(e, r0, h0), P(e, r1, h1), P(a, r1, h1), jitter(b, l ? 0x9fafa6 : pick(sky), .07), l ? GLOW : 0);
    if (!(i % 2) && j < 5) q4(P(a - w, r0 + .1, h0 + .06), P(a + w, r0 + .1, h0 + .06), P(a + w1, r1 + .1, h1 + .1), P(a - w1, r1 + .1, h1 + .1), white); }
  if (j) ringOf(n, r0 + .14, r0 + .02, h0 - .02, h0 + .2, rib);
}
// Lookout tower through the crown of the dome.
const T = g + 26, dk = 0x4d5f66;
addPolyFrustum(b, { y0: T - .6, y1: T + .5, r0: 5.4, r1: 4.6, sides: 24, hex: white });
addPolyFrustum(b, { y0: T + .5, y1: g + 31.2, r0: 3.1, r1: 3, sides: 20, hex: 0xc9c8c0, capTop: false });
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2; for (const y of [T + 1.3, T + 3.3]) q4(P(a - .1, 3.1, y), P(a + .1, 3.1, y), P(a + .1, 3.08, y + 1.3), P(a - .1, 3.08, y + 1.3), dk); }
ringOf(24, 3, 5.7, g + 30.4, g + 31.9, 0xbcbdb7); ringOf(24, 5.7, 5.7, g + 31.9, g + 32.5, white);
for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, e = (i + 1) / 24 * Math.PI * 2, w = .012; q4(P(a, 5.5, g + 32.5), P(e, 5.5, g + 32.5), P(e, 5.8, g + 34.9), P(a, 5.8, g + 34.9), jitter(b, i % 3 ? 0x50676f : 0x7d8a86, .1), i % 3 ? 0 : GLOW); q4(P(a - w, 5.62, g + 32.5), P(a + w, 5.62, g + 32.5), P(a + w, 5.92, g + 34.9), P(a - w, 5.92, g + 34.9), white); }
ringOf(24, 5.8, 6.7, g + 34.8, g + 34.95, rib); ringOf(24, 6.7, 6.7, g + 34.95, g + 35.45, white); ringOf(24, 6.7, 1, g + 35.45, g + 36.7, 0xa7adab);
addPolyFrustum(b, { y0: g + 36.6, y1: g + 37, r0: 1, r1: .8, sides: 12, hex: white }); addStrut(b, [0, g + 36.8, 0], [0, g + 38, 0], .09, rib);

// Entrance: glazed porch, thin canopy, paved court.
const Z = 64.2, E = 69.4, f = wallFrame('front', E);
addBox(b, -15, 15, 0, g + .12, 60, 77, 0x7d7a73); paving(b, -14.8, 14.8, 63, 76.8, g + .14, { size: 1.9, hex: 0x9a958a });
steps(b, { u: 0, w: 14, edge: 77, y0: g - 2, y1: g + .12, n: 11, tread: .36, hex: 0x9a958a, base: 0 });
curtainWall(b, f, -6.4, 6.4, g + .2, g + 4, { cols: 8, rows: 2, frame: white, glass: 0x5c7880, lit: .4, bar: .09 });
for (const s of BOTH) curtainWall(b, wallFrame(s > 0 ? 'right' : 'left', 6.4), s > 0 ? -E : 62, s > 0 ? -62 : E, g + .2, g + 4, { cols: 4, rows: 2, frame: white, glass: 0x5c7880, lit: .3, bar: .09 });
for (const u of [-1.6, 0]) { bar(b, f, u + .04, u + 1.56, g + .15, g + 2.5, .02, .1, 0x7f8a8c); panel(b, f, u + .14, u + 1.46, g + .3, g + 2.4, .115, 0x7f9294, GLOW); addStrut(b, f(u ? .22 : -.22, g + 1, .17), f(u ? .22 : -.22, g + 1.6, .17), .025, 0x5b6062); }
addBox(b, -7.6, 7.6, g + 4, g + 4.45, 61.5, 72.6, white, 0, { bottom: true }); addBox(b, -7.2, 7.2, g + 4.45, g + 4.6, 62, 72.2, 0x9aa19f);
for (const u of [-6.8, -2.3, 2.3, 6.8]) { addPolyFrustum(b, { cx: u, cz: 72, y0: g + .1, y1: g + 4, r0: .16, r1: .16, sides: 10, hex: white, capTop: false }); addBox(b, u - .2, u + .2, g + 3.93, g + 3.99, 70.4, 70.8, 0xe9d3a0, GLOW, { bottom: true }); }
bar(b, f, -3.2, 3.2, g + 4.7, g + 5.5, 3, 3.12, 0x7b8f7c);   // blank name panel

// Fan palms, cycads and beds beside the court.
function palm(x, z, h, s, y = g) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .3, y1: y + h * .3, r0: .3 * s, r1: .2 * s, sides: 7, hex: 0x786a58, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .3, y1: y + h, r0: .2 * s, r1: .17 * s, sides: 7, hex: 0x857560, capTop: false });
  for (let i = 0; i < 13; i++) { const a = i * 2.4, up = [.85, .35, -.15][i % 3], L = 2.3 * s, hex = jitter(b, i % 3 === 2 ? 0x66713f : 0x4d6b3c, .16);
    const R = (d, w, k) => [x + Math.cos(a) * d * L - Math.sin(a) * w, y + h + up * d * L - d * d * L * .75 + k, z + Math.sin(a) * d * L + Math.cos(a) * w];
    for (const [d, e, w, v] of [[.02 + i * .002, .5, .05, .42 * s], [.5, 1, .42 * s, .04]]) for (const m of BOTH) { const q = [R(d, 0, 0), R(e, 0, 0), R(e, m * v, -v * .35), R(d, m * w, -w * .35)]; q4(...q, hex); q4(...q.reverse(), hex); } }
}
for (const [x, z, h, s] of [[-12.4, 74, 6.2, 1.1], [12.4, 74, 6.6, 1.1], [-11, 68, 5, 1], [11.2, 68.2, 5.4, 1]]) { addBox(b, x - 1.3, x + 1.3, g, g + .55, z - 1.3, z + 1.3, stone); addBox(b, x - 1.1, x + 1.1, g + .55, g + .6, z - 1.1, z + 1.1, 0x59523f); palm(x, z, h, s, g + .5); for (let i = 0; i < 3; i++) addBlob(b, { x: x + Math.cos(i * 2.1) * .7, y: g + .75, z: z + Math.sin(i * 2.1) * .7, rx: .5, ry: .4, rz: .5, hex: [0x587345, 0x8d6a5c, 0x6d8049][i], sub: 0, seed: i + 5 }); }
for (const x of [-9.3, 9.3]) { addBox(b, x - 1, x + 1, g + .5, g + .58, 74.6, 75.1, 0x8b7354); for (const s of BOTH) addBox(b, x + s * .7 - .1, x + s * .7 + .1, g + .1, g + .5, 74.65, 75.05, stone); }
for (let n = 0; n < N; n++) for (let i = 0; i < 4; i++) { const a = (n * 2 + 1) * W + (i - 1.5) * .07, r = 62.4 + Math.abs(i - 1.5) * .6, p = P(a, r, 0), s = .8 + b.rng() * .5; if (n % 11 === 0 && Math.abs(p[0]) < 15) continue; addBlob(b, { x: p[0], y: g + .3, z: p[2], rx: s * 1.2, ry: s * (i % 3 ? .9 : 1.5), rz: s, hex: pick([0x4a653c, 0x587345, 0x3f5a38, 0x66804c]), jit: .2, sub: 0, seed: n * 9 + i }); }
for (let n = 0; n < N; n++) { const p = P((n * 2 + 1) * W, 62.6, 0); if (n % 11) palm(p[0], p[2], 4.6 + (n % 3) * .6, 1); }
await finishModel(b, id, { quantum: .004, fine: 2.2 });
