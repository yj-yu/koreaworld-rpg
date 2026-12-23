// Jangsaenggeo, the best known sluice of Byeokgolje in Gimje. The Encyclopedia
// of Korean Culture gives a dyke about 3 km long running north to south, 4.3 m
// high at its north end and 3.3 m at its south end when dug in 1975, sluice
// pillars 5.5 m long set 4.2 m apart, each with a groove 20 cm wide and 12 cm
// deep for sliding timber boards, and an outflow lined with large dressed
// blocks over a floor of flat stones. The aerial view shows the sluice as a short
// stone cut in the west face of a broad worn crest that runs on unbroken behind
// it. The bank follows our terrain, which falls to the south. Pillar width, splay of the channel, crest
// width, boards, path, rail and signs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(330), id = 'ancient-gimje-byeokgolje', rnd = (a, c) => a + (c - a) * b.rng();
const G = 3.6, F = G + .35, ZG = -1.5, BZ = -5.6, END = 36;        // yard in front, channel floor, gate line, closed back
const stone = 0x9a9285, old = 0x857c6d, straw = 0x857756, olive = 0x7d7353, soil = 0x7a6a52, wood = 0x65503c;
const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
// Half width of the channel, terrain under the bank, crest line, bank surface.
const W = z => 2.85 + 2.3 * smooth((z - 1) / 8);
const LAND = [[-45, 1.3], [-15, 1.3], [-5, 1], [0, .6], [5, .1], [15, -.9], [25, -2.1], [35, -2.8], [45, -3]];
const land = x => { let i = 0; x = clamp(x, -45, 44.9); while (LAND[i + 1][0] <= x) i++; const [a, p] = LAND[i], [c, q] = LAND[i + 1]; return G - .7 + p + (q - p) * (x - a) / (c - a); };
const crest = x => G + 3 - .05 * Math.max(0, x - 4) - .02 * Math.max(0, -x - 4);
const bank = (x, z) => {
  const s = z > 3.6 ? 1 - smooth((z - 3.6) / 9.2) : z < -9.5 ? 1 - smooth((-9.5 - z) / 8.5) : 1 - .0015 * (z + 3) ** 2, foot = land(x) - .5;
  return Math.max(0, foot + (crest(x) - foot) * s * smooth((END - Math.abs(x)) / 15));
};

// Grassed bank with a broad worn crest, the path passing behind the sluice.
const ZS = [-18, -16.6, -15.2, -13.8, -12.4, -11, -9.6, -8.6, -7.4, -6.4, -4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.4, 5.6, 6.8, 8, 9.2, 10.4, 11.6, 12.8];
for (const s of BOTH) {
  const NU = 17;
  const P = (i, k) => {                                     // i -1 closes the crest behind the pit
    const z = ZS[k], x0 = W(z) + .55, x = i < 0 ? 0 : x0 + (END - x0) * (i / NU) ** 1.12, n = i > 0 && i < NU ? .07 : 0;
    return [s * x, Math.max(0, bank(s * x, z) + n * Math.sin(i * 7.3 + k * 4.1 + s) + n * .6 * Math.sin(i * 2.1 - k * 9.7)), z];
  };
  for (let i = -1; i < NU; i++) for (let k = 0; k < ZS.length - 1; k++) {
    if (i < 0 && ZS[k + 1] > -6.4) continue;
    const q = [P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)]; if (s < 0) q.reverse();
    const z = (ZS[k] + ZS[k + 1]) / 2, top = z > -9.6 && z < 3.4, path = z > -8.7 && z < -6.3;
    const c = jitter(b, path ? soil : top ? (b.rng() < .4 ? 0x84755a : straw) : b.rng() < .4 ? olive : straw, .05);
    addTri(b, q[0], q[1], q[2], c); addTri(b, q[0], q[2], q[3], shade(c, .96 + b.rng() * .08));
  }
  // Winter grass tufts, mostly on the slopes.
  for (let i = 0; i < 420; i++) {
    const z = b.rng() < .75 ? rnd(3.4, 11.5) : rnd(-16, 3); if (z > -9 && z < -6) continue;
    const x = W(z) + .8 + b.rng() * (END - W(z) - 6), y = bank(s * x, z); if (y < land(s * x) + .1) continue;
    const a = rnd(0, 6.3), w = rnd(.06, .14), h = rnd(.12, .32), l = rnd(-.12, .12), hex = jitter(b, b.rng() < .7 ? 0x9c8a5a : 0x77704a, .16);
    const p = [s * x - Math.cos(a) * w, y - .05, z - Math.sin(a) * w], q = [s * x + Math.cos(a) * w, y - .05, z + Math.sin(a) * w], t = [s * x + l, y + h, z + l * .7];
    addTri(b, p, q, t, hex); addTri(b, q, p, t, hex);
  }
}

// Channel walls: large blocks in level courses, stepping down with the bank.
for (const s of BOTH) for (let j = 0; j < 6; j++) {
  const h = .56, y0 = F - .3 + j * h; let z = BZ;
  while (z < 9.4) {
    const l = rnd(.85, 1.9), z1 = Math.min(z + l, 9.6), m = (z + z1) / 2;
    if (y0 + h * .45 < bank(s * (W(m) + .6), m) + .1) {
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
// Dark core behind the joints, and the wall that closes the back of the pit.
for (const s of BOTH) for (let k = 0; k < 14; k++) {
  const z = BZ + k * 1.08, z1 = z + 1.08, y = Math.min(bank(s * (W(z) + .6), z), bank(s * (W(z1) + .6), z1)) - .02; if (y < F) continue;
  const v = [[s * (W(z1) + .16), F - .4, z1], [s * (W(z) + .16), F - .4, z], [s * (W(z) + .16), y, z], [s * (W(z1) + .16), y, z1]]; addQuad(b, ...(s < 0 ? v : v.reverse()), 0x544c40);
}
addBox(b, -3.6, 3.6, F - .3, crest(0) - .12, BZ - .9, BZ - .12, 0x544c40);
for (let j = 0; j < 5; j++) for (let x = -3 + (j % 2) * -.3; x < 2.9;) { const l = Math.min(rnd(.9, 1.7), 3 - x), y = F - .3 + j * .56; addBox(b, x + .015, x + l - .015, y + .015, Math.min(y + .545, crest(0) + .02), BZ - .85, BZ + rnd(-.03, .03), jitter(b, b.rng() < .3 ? old : stone, .13)); x += l; }

// Floor of broad flat stones, bed and front sill down to the park ground.
for (let k = 0; k < 8; k++) {
  const z0 = BZ + k * 1.95, z1 = z0 + 1.95, w = Math.min(W(z0), W(z1)) + .15, n = Math.max(3, Math.round(w * 2 / 1.7)); let x = -w;
  addBox(b, -w - .3, w + .3, 0, F - .05, z0, k === 7 ? z1 - .12 : z1, 0x7a7265);
  for (let i = 0; i < n; i++) { const e = i === n - 1 ? w : -w + (i + 1) * 2 * w / n + rnd(-.22, .22), r = rnd(-.02, .025); addBox(b, x + .02, e - .02, F - (k === 7 ? .5 : .2), F + r, z0 + .02, z1 - .02, jitter(b, b.rng() < .35 ? old : 0x8f887a, .1)); x = e; }
}
for (let i = 0; i < 9; i++) addBox(b, -5 + i * 1.12, -3.92 + i * 1.12, 0, F - .12 + rnd(-.05, .03), 9.98, 10.8 + rnd(-.1, .2), jitter(b, stone, .12));
for (let i = 0; i < 9; i++) addBox(b, -5.1 + i * 1.12, -4 + i * 1.12, 0, land(-4.5 + i * 1.12) + .3 + rnd(-.03, .03), 10.7, 11.6 + rnd(-.1, .3), jitter(b, old, .12));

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

// Timber steps up the west face, a rail round the pit.
const X = 11.5; for (let k = 0; k < 15; k++) { const z = 11.9 - k * .56, y = Math.max(bank(X, z), bank(X, z - .5)) + .05; addBox(b, X - .9, X + .9, y - .35, y, z - .5, z + .02, jitter(b, soil, .08)); addBox(b, X - .95, X + .95, y - .2, y + .03, z + .02, z + .13, jitter(b, wood, .12)); }
{
  const line = [[-4.4, 3.4], [-4.1, 1.4], [-3.95, -.7], [-3.95, -2.8], [-3.95, -4.9], [-3.95, -6.9], [-2, -6.9], [0, -6.9], [2, -6.9], [3.95, -6.9], [3.95, -4.9], [3.95, -2.8], [3.95, -.7], [4.1, 1.4], [4.4, 3.4]];
  line.forEach(([x, z], i) => { const y = bank(x, z), q = line[i + 1]; addPolyFrustum(b, { cx: x, cz: z, y0: y - .2, y1: y + 1, r0: .065, r1: .06, sides: 6, hex: jitter(b, wood, .1) }); if (q) for (const h of [.5, .92]) addStrut(b, [x, y + h, z], [q[0], bank(...q) + h, q[1]], .032, h > .6 ? wood : 0x5b4330); });
}

// Name stone and explanatory board on the park side.
{
  const x = -10.4, z = 14, G = land(x), f = wallFrame('front', .26, x, z);
  addBox(b, x - 1.6, x + 1.6, G - .6, G + .32, z - .6, z + .6, 0x7d766a);
  const ringS = (y, w, d) => [[x - w, y, z + d], [x + w, y, z + d], [x + w * .96, y, z - d], [x - w * .96, y, z - d]], L = [ringS(G + .3, 1.3, .26), ringS(G + 1.2, 1.36, .26), ringS(G + 1.62, 1.18, .24), ringS(G + 1.86, .66, .17)];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) addQuad(b, L[k][i], L[k][(i + 1) % 4], L[k + 1][(i + 1) % 4], L[k + 1][i], jitter(b, 0x8e877b, .06)); addQuad(b, ...L[3], 0x9a9386);
  signText(b, f, '벽골제', 0, G + .55, .62, { d: .012, hex: 0x2c2a27, gap: .3 });
}
{
  const u = 7.6, v = 13.6, G = land(u) + .1, g = wallFrame('front', .05, u, v); for (const s of BOTH) addBox(b, u + s * .95 - .05, u + s * .95 + .05, G - .7, G + 1.95, v - .05, v + .05, 0x4b4238);
  addBox(b, u - .9, u + .9, G + .85, G + 1.85, v - .03, v + .03, 0x5b4a39); panel(b, g, -.82, .82, G + .92, G + 1.78, -.01, 0xc9c1ae); signText(b, g, '장생거', 0, G + 1.42, .24, { d: 0, hex: 0x37322b, gap: .4 });
  signText(b, g, '돌기둥 두 개 사이로', 0, G + 1.22, .085, { d: 0, hex: 0x4c453c, gap: .3 }); signText(b, g, '널문을 올리고 내려', 0, G + 1.1, .085, { d: 0, hex: 0x4c453c, gap: .3 }); signText(b, g, '물을 대던 수문', 0, G + .98, .085, { d: 0, hex: 0x4c453c, gap: .3 });
  addBox(b, u - 1.05, u + 1.05, G + 1.95, G + 2.02, v - .22, v + .22, 0x4b4238);
}
// Low lamps by the channel mouth.
for (const s of BOTH) { const x = s * 6, z = 11.8, y = land(x); addBox(b, x - .1, x + .1, y - .5, y + .62, z - .1, z + .1, 0x4a4239); addBox(b, x - .08, x + .08, y + .62, y + .78, z - .08, z + .08, 0xffe2b0, GLOW); addBox(b, x - .12, x + .12, y + .78, y + .83, z - .12, z + .12, 0x4a4239); }
if (process.env.COLL) {
  const at = [], lv = (x, h) => { let a = null, c = null; for (let z = -18; z < 13; z += .1) if (bank(x, z) >= h) { a ??= z; c = z; } return a === null ? null : [a, c]; };
  for (let h = 1; h < crest(8) + .01; h += .3) for (const s of BOTH) {
    const z = lv(s * 10, h); if (!z) continue; let e = 3; while (e < END && bank(s * e, -7) >= h) e += .1; const w = W(Math.max(1, z[1] - 1));
    const t = +h.toFixed(2), p = Math.min(s * w, s * e), q = Math.max(s * w, s * e);
    if (land(s * 10) < h) at.push([p, q, z[0], z[1], t].map(v => +v.toFixed(2)));
  }
  const top = +crest(0).toFixed(2);
  at.push([-3.2, 3.2, -9.8, BZ, top]); for (const s of BOTH) at.push([Math.min(s * 2.1, s * 2.95), Math.max(s * 2.1, s * 2.95), ZG - .55, ZG + .55, +TOP.toFixed(2)]);
  at.push([-2.2, 2.2, ZG - .15, ZG + .15, F + 1.8], [-3, 3, BZ, 1, F], [-4.4, 4.4, 1, 10, F], [-5, 5, 9.98, 10.8, F - .12], [-11.7, -9.1, 13.7, 14.3, +(land(-10.4) + 1.8).toFixed(2)], [6.6, 8.6, 13.5, 13.7, +(land(7.6) + 2).toFixed(2)]);
  console.log('COLL ' + JSON.stringify(at));
}
await finishModel(b, id, { fine: .9, quantum: .002 });
