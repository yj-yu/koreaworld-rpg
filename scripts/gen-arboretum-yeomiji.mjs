// Yeomiji Botanical Garden greenhouse, Jungmun, Jeju (1989). A round tent of 36
// folded glass bays, tips on a 66 m radius, rises to a white lookout tower with
// four window bands and a glass dome (38 m, published). Four hipped glass bays
// and a dark portal between each make the entrance, behind a long pipe frame and
// a round stepped fountain. Bay count, axis and plan follow the aerial picture,
// the front follows visitor photos; ridge heights and plinth are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, hexToLinear, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(338, [.6, .5, .3]), id = 'arboretum-yeomiji', g = 6;   // entrance floor is y = 6
const D = Math.PI / 180, white = 0xd3d6d2, rib = 0xb4bdbc, stone = 0x6c6a66, dark = 0x2f3436, pave = 0x8f8a80, lava = 0x3f3d3c;
const mix = (a, c, t) => a + (c - a) * t, P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const q4 = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k), pick = a => a[Math.floor(b.rng() * a.length)];
const up = (p, d) => [p[0], p[1] + d, p[2]];
// Pale sky tint, drifting to green where planting stands behind the glass.
const glass = (low, gain = 1) => { const k = Math.min(.75, low * .42 + b.rng() * .25), p = hexToLinear(0x8fabb3), q = hexToLinear(0x5a7670); return p.map((v, i) => mix(v, q[i], k) * gain * (.92 + b.rng() * .16)); };
const ridgeH = r => g + (r > 30 ? mix(15, 10.4, (r - 30) / 36) : mix(20.8, 15, (r - 7) / 23));
const valleyH = r => g + (r > 30 ? mix(12.4, 4.8, (r - 30) / 30) : mix(20.4, 12.4, (r - 7) / 23));

const M = 7;
for (let n = 0; n < 36; n++) {
  const deg = 5 + n * 10 - (n > 17 ? 360 : 0), a = deg * D, front = Math.abs(deg) < 16, R = front ? 57 : 66, RV = front ? 57.5 : 60;
  const ridge = s => { const r = mix(R, 6.4, s); return P(a, r, front && s < .2 ? mix(g + 9, ridgeH(r), s / .2) : ridgeH(r)); };
  for (const m of BOTH) {
    const v = s => { const r = mix(RV, 6.4, s); return P(a + m * 5 * D, r, valleyH(r)); };
    const face = (p, q, r, s, hex, k) => m > 0 ? q4(p, q, r, s, hex, k) : q4(q, p, s, r, hex, k);
    for (let j = 0; j < M; j++) {
      const s0 = (j / M) ** .9, s1 = ((j + 1) / M) ** .9, A = ridge(s0), B = v(s0), C = v(s1), E = ridge(s1);
      const tone = m > 0 ? 1.07 : .9;
      face(A, B, C, E, glass(1 - s0, tone), b.rng() < .06 ? GLOW : 0);
      // purlins and one glazing bar down the middle of the slope
      const w = .09 / Math.hypot(E[0] - A[0], E[2] - A[2]);
      for (const t of j < 3 ? [.33, .66, 1] : j < 4 ? [.5, 1] : [1]) { const c = (x, u) => up(lerp(lerp(A, E, t + x), lerp(B, C, t + x), u), .06); face(c(-w, .02), c(-w, .98), c(w, .98), c(w, .02), rib); }
      if (j < 4) { const h = t => up(lerp(A, B, t), .09), l = t => up(lerp(E, C, t), .09); for (const c of j < 2 ? [.33, .67] : [.5]) face(h(c - .014), h(c + .014), l(c + .014), l(c - .014), white); }
    }
    // end wall of the fold, from valley to tip
    if (!front) {
      const T = P(a, 66, 0), V = P(a + m * 5 * D, 60, 0), at = (t, y, d = 0) => { const p = lerp(T, V, t), k = 1 + d / 63; return [p[0] * k, y, p[2] * k]; }, top = t => mix(ridgeH(66), valleyH(60), t);
      const w = (t0, t1, y0, y1, y2, y3, hex, d, k) => face(at(t0, y0, d), at(t1, y1, d), at(t1, y2, d), at(t0, y3, d), hex, k);
      w(0, 1, 0, 0, g + 1.1, g + 1.1, jitter(b, stone, .1), .2); face(at(0, g + 1.1, .2), at(1, g + 1.1, .2), at(1, g + 1.1), at(0, g + 1.1), shade(stone, 1.3));
      for (let i = 0; i < 3; i++) { const t0 = i / 3, t1 = (i + 1) / 3, c = g + 3.2; w(t0, t1, g + 1.1, g + 1.1, c, c, glass(1, .8), 0); w(t0, t1, c, c, top(t1), top(t0), glass(.7, .9), 0, b.rng() < .14 ? GLOW : 0); if (i) w(t0 - .012, t0 + .012, g + 1.1, g + 1.1, top(t0), top(t0), white, .1); }
      w(.03, .97, g + 3.1, g + 3.1, g + 3.3, g + 3.3, white, .1); w(0, 1, top(0) - .3, top(1) - .3, top(1) + .15, top(0) + .15, white, .3);
      face(at(0, top(0) + .15, .3), at(1, top(1) + .15, .3), at(1, top(1) + .15, -1), at(0, top(0) + .15, -1), white);
    }
  }
  // ridge and valley tubes
  for (let j = 0; j < 2; j++) addStrut(b, up(ridge([0, .59][j]), .08), up(ridge([.59, 1][j]), .08), .2, white);
  const v0 = s => { const r = mix(RV, 6.4, s); return P(a + 5 * D, r, valleyH(r) + .16); }; const e = a + 5 * D, z = p => [Math.cos(e) * .2, 0, -Math.sin(e) * .2].map((o, i) => p[i] + o), y = p => [Math.cos(e) * -.2, 0, Math.sin(e) * .2].map((o, i) => p[i] + o); for (const [s, t] of [[0, .555], [.555, 1]]) q4(y(v0(s)), z(v0(s)), z(v0(t)), y(v0(t)), rib);
  if (!front) { const p = P(a, 66.1, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + 1, y1: ridgeH(66), r0: .14, r1: .14, sides: 4, hex: white, capTop: false }); }
  else {   // hipped glass end over the entrance
    const A = P(a, 57, g + 9), c = Math.sin(a) * 64, L = [c - 4.4, g + 3.9, 64.6], Q = [c + 4.4, g + 3.9, 64.6], VL = P(a - 5 * D, 57.5, valleyH(57.5)), VR = P(a + 5 * D, 57.5, valleyH(57.5));
    for (const [p, q] of [[L, Q], [VL, L], [Q, VR]]) for (let j = 0; j < 3; j++) { const a0 = j / 3, a1 = (j + 1) / 3; q4(lerp(p, A, a0), lerp(q, A, a0), lerp(q, A, a1), lerp(p, A, a1), glass(.25, p === L ? 1.12 : .95), j === 1 && p === L ? GLOW : 0); if (j) addStrut(b, lerp(p, A, a0), lerp(q, A, a0), .06, white); }
    for (const p of [L, Q, VL, VR]) addStrut(b, p, A, .13, white); addStrut(b, L, Q, .13, white);
    addStrut(b, lerp(L, Q, .5), A, .07, white);
  }
}
// Low entrance front: flat canopy, glazed screen, three dark portals.
const f = wallFrame('front', 63.4), X = 22.4;
addBox(b, -X, X, g + 3.4, g + 3.85, 54, 65.2, 0xb9bebb, 0, { bottom: true });
for (let i = 0; i < 28; i++) { const u = -21.4 + i * 42.8 / 28, w = 42.8 / 28, door = [-11.2, 0, 11.2].some(d => Math.abs(u + w / 2 - d) < 3.1); if (door) continue; panel(b, f, u, u + w, g, g + .5, 0, stone); panel(b, f, u, u + w, g + .5, g + 3.4, 0, glass(.9, .6), i % 5 === 1 ? GLOW : 0); bar(b, f, u - .05, u + .05, g + .4, g + 3.4, 0, .1, white); }
for (const u of [-11.2, 0, 11.2]) {
  addBox(b, u - 3.5, u - 2.9, g, g + 3.4, 61, 64.8, dark); addBox(b, u + 2.9, u + 3.5, g, g + 3.4, 61, 64.8, dark); addBox(b, u - 3.5, u + 3.5, g + 2.75, g + 3.4, 61, 64.9, dark, 0, { bottom: true });
  for (let i = 0; i < 4; i++) { panel(b, f, u - 2.9 + i * 1.45, u - 1.45 + i * 1.45, g + .05, g + 2.75, -1, i % 3 ? 0x7d9092 : 0x4b5d63, i % 3 ? GLOW : 0); bar(b, f, u - 2.94 + i * 1.45, u - 2.86 + i * 1.45, g, g + 2.75, -1, -.92, rib); }
}
for (const s of BOTH) q4(...(s > 0 ? [[X - .4, g, 63.4], [X - .4, g, 54], [X - .4, g + 3.4, 54], [X - .4, g + 3.4, 63.4]] : [[.4 - X, g, 54], [.4 - X, g, 63.4], [.4 - X, g + 3.4, 63.4], [.4 - X, g + 3.4, 54]]), glass(.9, .6));
// Terrace, pipe frame, steps, plaza with the round stepped fountain.
const PY = g - 2, pz = 91;
addBox(b, -24, 24, 0, g, 50, 69, 0x7d7a73); addBox(b, -23.8, 23.8, g, g + .03, 63, 68.8, pave);
steps(b, { u: 0, w: 36, edge: 69, y0: PY, y1: g, n: 11, tread: .34, hex: 0x86827a, base: 0 });
for (const y of [g + 6, g + 3.6]) addStrut(b, [-29, y, 68], [29, y, 68], .15, 0x9db0ac);
for (let i = 0; i <= 12; i++) { const u = -28.8 + i * 4.8; if (i % 2 && Math.abs(u) < 26) addStrut(b, [u, g + 3.6, 68], [u, g + 6, 68], .1, 0x9db0ac); else addStrut(b, [u, Math.abs(u) < 24 ? g : 1, 68], [u, g + 6, 68], .15, 0x9db0ac); }
addBox(b, -20, 20, 0, PY, 69, pz, 0x6f6b64);
for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const x = -20 + i * 5, z = 73 + j * 6; q4([x + .04, PY + .02, z + 5.96], [x + 4.96, PY + .02, z + 5.96], [x + 4.96, PY + .02, z + .04], [x + .04, PY + .02, z + .04], jitter(b, pave, .05)); }
steps(b, { u: 0, w: 16, edge: pz, y0: PY - 2.8, y1: PY, n: 15, tread: .34, hex: 0x86827a, base: 0 });
const F = [0, 82.2], disc = (r, y0, y1, hex, n = 28) => addPolyFrustum(b, { cx: F[0], cz: F[1], y0, y1, r0: r, r1: r, sides: n, hex });
[[7.6, .16], [7.1, .32], [6.6, .48], [6.1, .64]].forEach(([r, h], i) => disc(r, PY - .1, PY + h, i % 2 ? 0x77736b : 0x858178)); disc(5.7, PY, PY + .7, 0x4c4b3c); disc(3.9, PY, PY + .95, 0x55585a); disc(3.6, PY, PY + .97, 0x47656c);
for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: F[0], cz: F[1], y0: PY + .9, y1: PY + 3.6 - i * .7, r0: .1 + i * .13, r1: .02, sides: 6, hex: 0xc3cfd1 });
for (let i = 0; i < 10; i++) { const a = i * 36 * D; addBlob(b, { x: F[0] + Math.sin(a) * 4.9, y: PY + .85, z: F[1] + Math.cos(a) * 4.9, rx: 1.1, ry: i % 3 ? .4 : .8, rz: .9, hex: pick([0x566a44, 0x77734a, 0x665c44, 0x4a6040]), sub: 0, seed: i }); }
for (const [x, z, s] of [[-5.4, 88, 1.3], [-7.6, 86, .9], [-2.4, 89.2, .7], [5.6, 87.6, .9], [7.4, 84.6, 1.1], [-17, 72.6, 1.2], [17.4, 73, 1]]) addBlob(b, { x, y: PY + s * .45, z, rx: s * 1.15, ry: s * .8, rz: s * .9, hex: lava, jit: .3, sub: 0, seed: x * 7 + 90 });

// Lookout tower: white rings, four window bands, glass dome and mast.
const ring = (n, r0, r1, y0, y1, hex, k = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, e = (i + 1) / n * 2 * Math.PI; q4(P(a, r0, y0), P(e, r0, y0), P(e, r1, y1), P(a, r1, y1), typeof hex === 'function' ? hex(i) : hex, typeof k === 'function' ? k(i) : k); } };
const N = 20, T = g + 20;
ring(N, 8, 6.6, T - .2, T + .9, white);
for (let k = 0; k < 4; k++) { const y = T + .8 + k * 2.75;
  ring(N, 5.75, 5.75, y, y + 1.75, i => i % 4 ? jitter(b, 0x42565e, .15) : white, i => i % 4 === 2 && k % 2 ? GLOW : 0);
  for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI; if (i % 4 > 1) q4(P(a - .008, 5.8, y), P(a + .008, 5.8, y), P(a + .008, 5.8, y + 1.75), P(a - .008, 5.8, y + 1.75), rib); }
  ring(N, 5.75, 6.25, y + 1.72, y + 1.75, rib); ring(N, 6.25, 6.25, y + 1.75, y + 2.75, white); ring(N, 6.25, 5.75, y + 2.75, y + 2.78, white);
}
const y0 = T + 11.8, dome = j => { const t = -.25 + j / 6 * (Math.PI / 2 + .25 - .12); return [6.15 * Math.cos(t), y0 + 1.4 + 4.8 * Math.sin(t)]; };
for (let j = 0; j < 6; j++) { const [r0, h0] = dome(j), [r1, h1] = dome(j + 1); ring(N, r0, r1, h0, h1, () => jitter(b, j < 2 ? 0x53707a : pick([0x7b989f, 0x8dabb2, 0x6a8890]), .1), i => i % 7 === 3 && j < 3 ? GLOW : 0);
  ring(N, r0 + .1, r0 + .06, h0 - .07, h0 + .07, white);
  for (let i = 0; i < N; i += j > 3 ? 2 : 1) { const a = i / N * 2 * Math.PI, w = .07 / r0, w1 = .07 / r1; q4(P(a - w, r0 + .08, h0), P(a + w, r0 + .08, h0), P(a + w1, r1 + .08, h1 + .05), P(a - w1, r1 + .08, h1 + .05), white); } }
const [rt, yt] = dome(6); addPolyFrustum(b, { y0: yt - .1, y1: yt + .3, r0: rt + .15, r1: .3, sides: 12, hex: white }); addStrut(b, [0, yt, 0], [0, g + 40.4, 0], .1, 0x555b5e);

// Shrubs in the folds.
for (let n = 0; n < 36; n += 2) { const a = n * 10 * D; if (Math.abs(Math.sin(a) * 63) < 27 && Math.cos(a) > 0) continue; const s = .9 + b.rng() * .6, p = P(a, 63.6, 0); addBlob(b, { x: p[0], y: g - .9, z: p[2], rx: s * 1.7, ry: s * 2.2, rz: s * 1.1, hex: pick([0x4a653c, 0x587345, 0x3f5a38, 0x5f7348]), jit: .2, sub: 0, seed: n }); }
await finishModel(b, id, { quantum: .004, fine: 1.25 });
