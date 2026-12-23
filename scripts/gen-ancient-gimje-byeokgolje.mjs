// Jangsaenggeo, the best known sluice of Byeokgolje in Gimje. The Encyclopedia
// of Korean Culture gives a dyke about 3 km long running north to south, 4.3 m
// high at its north end and 3.3 m at its south end when dug in 1975, sluice
// pillars 5.5 m long set 4.2 m apart, each with a groove 20 cm wide and 12 cm
// deep for sliding timber boards, and an outflow lined with large dressed
// blocks over a floor of flat stones. Pillar width, splay of the channel, crest
// width, boards, path, rail and signs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(330), id = 'ancient-gimje-byeokgolje', rnd = (a, c) => a + (c - a) * b.rng();
const G = 1.2, F = G + .75, ZG = -3, END = 24.5, H = 3.5;        // park ground, channel floor, gate line
const stone = 0x9a9285, old = 0x857c6d, straw = 0x857756, olive = 0x786f50, soil = 0x7a6a52, wood = 0x65503c;
const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
// Half width of the channel, height of the bank.
const W = z => z > ZG ? 2.85 + 2.5 * smooth((z - ZG - 1) / 9) : 2.85 + 2 * smooth((ZG - 1 - z) / 8);
const bank = (x, z) => {
  const d = Math.abs(z - ZG), s = d < 3 ? 1 - d * .012 : .964 - .964 * smooth((d - 3) / 7.6) ** .92;
  return G - .5 + (H + 1.2) * s * smooth((END - Math.abs(x)) / 9);
};

// Grassed bank, a worn path along the crest.
for (const s of BOTH) {
  const NU = 20, NV = 24, Z = k => ZG - 10.6 + 21.2 * k / NV;
  const P = (i, k) => {
    const z = Z(k), x = W(z) + .55 + (END - W(z) - .55) * (i / NU) ** 1.12, n = i && i < NU ? .09 : 0;
    return [s * x, bank(x, z) + n * Math.sin(i * 7.3 + k * 4.1 + s) + n * .6 * Math.sin(i * 2.1 - k * 9.7), z];
  };
  for (let i = 0; i < NU; i++) for (let k = 0; k < NV; k++) {
    const q = [P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)]; if (s < 0) q.reverse();
    const z = Z(k + .5), path = Math.abs(z - ZG) < .95;
    const c = jitter(b, path ? soil : b.rng() < .35 ? olive : straw, .05);
    addTri(b, q[0], q[1], q[2], c); addTri(b, q[0], q[2], q[3], shade(path ? soil : straw, .95 + b.rng() * .1));
  }
  // Winter grass tufts.
  for (let i = 0; i < 620; i++) {
    const z = ZG + rnd(-10, 10); if (Math.abs(z - ZG) < 1.1) continue;
    const x = W(z) + .7 + b.rng() * (END - W(z) - 2), y = bank(x, z); if (y < G + .05) continue;
    const a = rnd(0, 6.3), w = rnd(.06, .14), h = rnd(.12, .34), l = rnd(-.12, .12), hex = jitter(b, b.rng() < .7 ? 0x9c8a5a : 0x77704a, .16);
    const p = [s * x - Math.cos(a) * w, y - .05, z - Math.sin(a) * w], q = [s * x + Math.cos(a) * w, y - .05, z + Math.sin(a) * w], t = [s * x + l, y + h, z + l * .7];
    addTri(b, p, q, t, hex); addTri(b, q, p, t, hex);
  }
}

// Channel walls: large blocks in level courses, stepping down with the bank.
for (const s of BOTH) for (let j = 0; j < 8; j++) {
  const h = .56, y0 = F - .3 + j * h; let z = ZG - 10.2 + (j % 2) * .6 + b.rng() * .3;
  while (z < ZG + 10.2) {
    const l = rnd(.85, 1.9), z1 = Math.min(z + l, ZG + 10.4), m = (z + z1) / 2;
    if (y0 + h * .45 < bank(W(m) + .6, m)) {
      const o = rnd(-.018, .018), a = W(z + .015) + o, c = W(z1 - .015) + o, g = .014, hex = jitter(b, b.rng() < .3 ? old : stone, .13);
      const t = y0 + h - g, B = .8;
      const q = (x, y, zz) => [s * x, y, zz], face = (...v) => addQuad(b, ...(s < 0 ? v : v.reverse()), hex);
      face(q(c, y0 + g, z1 - g), q(a, y0 + g, z + g), q(a, t, z + g), q(c, t, z1 - g));
      addQuad(b, ...(s > 0 ? [q(a, t, z + g), q(c, t, z1 - g), q(c + B, t, z1 - g), q(a + B, t, z + g)] : [q(a + B, t, z + g), q(c + B, t, z1 - g), q(c, t, z1 - g), q(a, t, z + g)]), shade(hex, 1.07));
      for (const [e, x] of [[z + g, a], [z1 - g, c]]) { const v = [q(x, y0, e), q(x + B, y0, e), q(x + B, t, e), q(x, t, e)]; addQuad(b, ...((e < m) === (s > 0) ? v.reverse() : v), shade(hex, .8)); }
    }
    z = z1;
  }
}
// Dark core behind the joints.
for (const s of BOTH) for (let k = 0; k < 20; k++) {
  const z = ZG - 10.4 + k * 1.04, z1 = z + 1.04, y = Math.min(bank(W(z) + .6, z), bank(W(z1) + .6, z1)) - .02; if (y < F) continue;
  const v = [[s * (W(z1) + .16), F - .4, z1], [s * (W(z) + .16), F - .4, z], [s * (W(z) + .16), y, z], [s * (W(z1) + .16), y, z1]]; addQuad(b, ...(s < 0 ? v : v.reverse()), 0x544c40);
}

// Floor of broad flat stones, bed and front sill down to the park ground.
for (let k = 0; k < 11; k++) {
  const z0 = ZG - 10.4 + k * 1.95, z1 = z0 + 1.95, w = Math.min(W(z0), W(z1)) + .15, n = Math.max(3, Math.round(w * 2 / 1.7)); let x = -w;
  addBox(b, -w - .3, w + .3, 0, F - .05, z0, k === 10 ? z1 - .12 : z1, 0x7a7265);
  for (let i = 0; i < n; i++) { const e = i === n - 1 ? w : -w + (i + 1) * 2 * w / n + rnd(-.22, .22), r = rnd(-.02, .025); addBox(b, x + .02, e - .02, F - (k === 10 ? .5 : .2), F + r, z0 + .02, z1 - .02, jitter(b, b.rng() < .35 ? old : 0x8f887a, .1)); x = e; }
}
for (let i = 0; i < 9; i++) addBox(b, -5 + i * 1.12, -3.92 + i * 1.12, 0, F - .3 + rnd(-.05, .03), ZG + 10.92, ZG + 11.75 + rnd(-.1, .2), jitter(b, stone, .12));
for (let i = 0; i < 9; i++) addBox(b, -5.1 + i * 1.12, -4 + i * 1.12, 0, G + .12 + rnd(-.03, .03), ZG + 11.6, ZG + 12.5 + rnd(-.1, .3), jitter(b, old, .12));

// Two sluice pillars: one block each, chamfered, grooved on the inner face.
const R = 8, TOP = F + 5.5;
for (const s of BOTH) {
  const sec = [[.0, -.46], [.0, -.1], [.12, -.1], [.12, .1], [.0, .1], [.0, .46], [.09, .55], [.72, .55], [.82, .44], [.82, -.44], [.72, -.55], [.09, -.55]];
  const ring = k => { const t = k / R, w = 1 - .13 * t - (k === R ? .07 : 0), y = F - .1 + 5.6 * t; return sec.map(([d, z], i) => { const g = i > 0 && i < 5 ? 0 : .022; const e = Math.sin(k * 5.1 + i * 3.7 + s) * g, D = i < 6 ? d + (i === 0 || i === 5 ? 0 : 0) : d * w; return [s * (2.1 + D + e * .4), y + (k === R ? -.1 * Math.abs(z) - .1 * d + (d > .5 ? .06 : 0) : 0), ZG + z * w + e]; }); };
  for (let k = 0; k < R; k++) { const A = ring(k), B = ring(k + 1); for (let i = 0; i < 12; i++) { const n = (i + 1) % 12, v = [A[i], A[n], B[n], B[i]]; if (s > 0) v.reverse(); const c = shade(i === 1 || i === 2 || i === 3 ? 0x5e574b : 0x9c9486, .9 + b.rng() * .2 - (k === 0 ? .14 : 0)); addTri(b, v[0], v[1], v[2], c); addTri(b, v[0], v[2], v[3], c); } }
  const T = ring(R), c = [s * 2.48, TOP + .03, ZG]; for (let i = 0; i < 12; i++) { const n = (i + 1) % 12; addTri(b, ...(s > 0 ? [T[n], T[i], c] : [T[i], T[n], c]), jitter(b, 0xa69e90, .08)); }
  // Footing stones clamping the pillar, cheek slab behind it.
  for (const k of BOTH) addBox(b, Math.min(s * 2.12, s * 2.95), Math.max(s * 2.12, s * 2.95), F - .1, F + .34 + b.rng() * .08, ZG + k * .98 - .4, ZG + k * .98 + .4, jitter(b, stone, .1));
}
// Threshold stone and the lower gate boards, slid down the grooves.
addBox(b, -2.12, 2.12, F - .1, F + .16, ZG - .34, ZG + .34, jitter(b, old, .06));
for (let k = 0; k < 4; k++) { const y = F + .16 + k * .4; addBox(b, -2.2, 2.2, y, y + .385, ZG - .055, ZG + .055, jitter(b, wood, .16)); }
for (const x of [-1.2, 1.2]) for (const k of BOTH) { addBox(b, x - .07, x + .07, F + .2, F + 1.7, ZG + k * .085 - .035, ZG + k * .085 + .035, 0x49372a); for (let j = 0; j < 4; j++) addBox(b, x - .025, x + .025, F + .33 + j * .4, F + .38 + j * .4, ZG + k * .125 - .012, ZG + k * .125 + .012, 0x34312e); }
for (const x of [-1.2, 1.2]) { addPolyFrustum(b, { cx: x, cz: ZG, y0: F + 1.76, y1: F + 1.82, r0: .1, r1: .1, sides: 8, hex: 0x34312e }); }

// Timber steps up the front of the north bank, rail along the crest edges.
const X = 11.5; for (let k = 0; k < 15; k++) { const z = ZG + 9.7 - k * .46, y = Math.max(bank(X, z), bank(X, z - .4)) + .05; addBox(b, X - .9, X + .9, y - .35, y, z - .4, z + .02, jitter(b, soil, .08)); addBox(b, X - .95, X + .95, y - .2, y + .03, z + .02, z + .13, jitter(b, wood, .12)); }
const post = (x, z, h = 1) => { const y = bank(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y - .2, y1: y + h, r0: .065, r1: .06, sides: 7, hex: jitter(b, wood, .1) }); return y; };
for (const s of BOTH) for (const e of BOTH) { const z = ZG + e * 2.2, pts = []; for (let x = 3.9; x < 18.5; x += 2.05) if (!(e > 0 && s > 0 && Math.abs(x - X) < 1.1)) pts.push([s * x, z]); else pts.push(null);
  pts.forEach((p, i) => { if (!p) return; const y = post(...p), q = pts[i + 1]; if (!q) return; const y1 = bank(...q); for (const h of [.5, .92]) addStrut(b, [p[0], y + h, p[1]], [q[0], y1 + h, q[1]], .032, h > .6 ? wood : 0x5b4330); }); }
for (const s of BOTH) { const y = post(s * 3.9, ZG), y1 = y; for (const e of BOTH) for (const h of [.5, .92]) addStrut(b, [s * 3.9, y + h, ZG], [s * 3.9, bank(3.9, ZG + e * 2.2) + h, ZG + e * 2.2], .032, wood); }

// Name stone and explanatory board on the park side.
{
  const x = -9.4, z = ZG + 10.8, f = wallFrame('front', .26, x, z);
  addBox(b, x - 1.6, x + 1.6, 0, G + .32, z - .6, z + .6, 0x7d766a);
  const ringS = (y, w, d) => [[x - w, y, z + d], [x + w, y, z + d], [x + w * .96, y, z - d], [x - w * .96, y, z - d]], L = [ringS(G + .3, 1.3, .26), ringS(G + 1.2, 1.36, .26), ringS(G + 1.62, 1.18, .24), ringS(G + 1.86, .66, .17)];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) addQuad(b, L[k][i], L[k][(i + 1) % 4], L[k + 1][(i + 1) % 4], L[k + 1][i], jitter(b, 0x8e877b, .06)); addQuad(b, ...L[3], 0x9a9386);
  signText(b, f, '벽골제', 0, G + .55, .62, { d: .012, hex: 0x2c2a27, gap: .3 });
  const u = 8, v = ZG + 11.2, g = wallFrame('front', .05, u, v); for (const s of BOTH) addBox(b, u + s * .95 - .05, u + s * .95 + .05, 0, G + 1.95, v - .05, v + .05, 0x4b4238);
  addBox(b, u - .9, u + .9, G + .85, G + 1.85, v - .03, v + .03, 0x5b4a39); panel(b, g, -.82, .82, G + .92, G + 1.78, -.01, 0xc9c1ae); signText(b, g, '장생거', 0, G + 1.42, .24, { d: 0, hex: 0x37322b, gap: .4 });
  signText(b, g, '돌기둥 두 개 사이로', 0, G + 1.22, .085, { d: 0, hex: 0x4c453c, gap: .3 }); signText(b, g, '널문을 올리고 내려', 0, G + 1.1, .085, { d: 0, hex: 0x4c453c, gap: .3 }); signText(b, g, '물을 대던 수문', 0, G + .98, .085, { d: 0, hex: 0x4c453c, gap: .3 });
  addBox(b, u - 1.05, u + 1.05, G + 1.95, G + 2.02, v - .22, v + .22, 0x4b4238);
}
// Low lamps by the channel mouth.
for (const s of BOTH) for (const z of [ZG + 11.5, ZG - 11]) { const x = s * 6.4, y = z < ZG ? G + .5 : G; addBox(b, x - .1, x + .1, 0, y + .62, z - .1, z + .1, 0x4a4239); addBox(b, x - .08, x + .08, y + .62, y + .78, z - .08, z + .08, 0xffe2b0, GLOW); addBox(b, x - .12, x + .12, y + .78, y + .83, z - .12, z + .12, 0x4a4239); }
await finishModel(b, id, { fine: .9 });
