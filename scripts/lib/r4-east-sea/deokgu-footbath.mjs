// Deokgu hot spring foot bath, Uljin. Published: water of about 43 C wells up from the rock in the valley and an
// open air foot bath stands beside the source, with forest round it (https://news-wa.com/article/travel/tour-korea/2026/12/02/20261202500007).
// The real source is about 4 km up a path the map lacks, so its fountain and bath are shown by the resort where the
// walk begins. Estimated: this placing, plan, sizes, stone fountain, shelter, terrace walls, paving and colours.
import { createLeveled, addBox, addPolyFrustum, addStrut, addBlob, createHeritageBuilder, ribbon, slab, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, rail, south, north, east, west, plate, lamp, write, hash, mix } from './common.mjs';

const STONE = [0x8f8c84, 0xa19d93, 0x7a7770, 0x98907f], GR = 0xb3aea4, GR2 = 0x98938a, WATER = 0x7d9f98, PAVE = 0xa8a297, LOG = 0x86684c, LOG2 = 0x644c39, ST = 0x7b8588;
const SH = [0x6b6259, 0x776e64, 0x5e564e, 0x82786d];
function rock(b, o) {
  const t = createHeritageBuilder({}); addBlob(t, { jit: .2, sub: 1, flattenBottom: 1, ...o }); const { pos, idx } = t.buckets[0], at = i => pos.slice(i * 3, i * 3 + 3);
  for (let i = 0; i < idx.length; i += 3) { const p = [at(idx[i]), at(idx[i + 1]), at(idx[i + 2])], m = [0, 1, 2].map(k => p[0][k] + p[1][k] + p[2][k] - 3 * [o.x, o.y, o.z][k]), v = hash(i, o.seed); b.pushTri(0, ...p, mix(STONE[o.seed % 4], v > .5 ? 0xc0bcb1 : 0x66635c, .1 + Math.abs(v - .5) * .45), m.map((q, k) => q / [o.rx, o.ry, o.rz][k])); }
}
/** Bath with a wide granite seat round it and boards on the seat. */
function bath({ b, d }, x0, x1, z0, z1, boards) {
  const o = .5, t = .5, w = .24; plate(b, x0 - o, x1 + o, 0, t, z0 - o, z0, GR, false); plate(b, x0 - o, x1 + o, 0, t, z1, z1 + o, GR, false); plate(b, x0 - o, x0, 0, t, z0, z1, GR, false); plate(b, x1, x1 + o, 0, t, z0, z1, GR, false);
  b.pushQuad(0, [x0, w, z0], [x1, w, z0], [x1, w, z1], [x0, w, z1], WATER, [0, 1, 0]);
  for (let k = 0; k < 12; k++) { const x = x0 + .3 + hash(k, x0) * (x1 - x0 - 1), z = z0 + .15 + hash(k, z0, 3) * (z1 - z0 - .3); d.pushQuad(0, [x, w + .008, z], [x + .5, w + .008, z + .03], [x + .55, w + .008, z + .07], [x + .1, w + .008, z + .05], 0xa9c2ba, [0, 1, 0]); }
  for (let x = x0 - o + 1.2; x < x1 + o - .2; x += 1.2) for (const z of [z0 - o - .004, z1 + o + .004]) d.pushQuad(0, [x, 0, z], [x + .025, 0, z], [x + .025, t, z], [x, t, z], 0x7c776e, [0, 0, z > z1 ? 1 : -1]);
  if (boards) for (const [a, c] of [[z0 - .46, z0 - .1], [z1 + .1, z1 + .46]]) for (let x = x0; x < x1 - 1; x += 2.1) { plate(b, x, x + 1.8, t, t + .06, a, c, 0x9a7b5b); d.pushQuad(0, [x, t + .063, (a + c) / 2 - .012], [x + 1.8, t + .063, (a + c) / 2 - .012], [x + 1.8, t + .063, (a + c) / 2 + .012], [x, t + .063, (a + c) / 2 + .012], LOG2, [0, 1, 0]); }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .82, .52], seed: 15 }), { b, d } = L;
  // Terrace cut into the slope with a dry stone wall on the valley side.
  const X0 = -13.5, X1 = 12.5, Z0 = -4.6, Z1 = 8, ring = [[X0, Z0], [X1, Z0], [X1, 5], [7, Z1], [-9, Z1], [X0, 5]];
  slab(b, ring, .02, PAVE);
  for (const [e, h] of [[south(-9, 7, Z1), -5.4], [west(Z0, 5, X0), -5], [east(Z0, 5, X1), -5], [north(X0, X1, Z0), -1.5]]) stone(b, e, h);
  for (const [p, q] of [[[X0, 5], [-9, Z1]], [[7, Z1], [X1, 5]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(-(q[1] - p[1])) / l * 1, (q[0] - p[0]) / l]; for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { const f = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t]; b.pushQuad(0, f(k / 5, -5.4 * (r + 1) / 5), f((k + 1) / 5, -5.4 * (r + 1) / 5), f((k + 1) / 5, -5.4 * r / 5), f(k / 5, -5.4 * r / 5), mix(STONE[Math.floor(hash(k, r, l) * 4)], 0x66635c, .2), [n[0], 0, n[1]]); } }
  for (let x = X0 + .9; x < X1; x += .9) d.pushQuad(0, [x, .032, Z0], [x + .025, .032, Z0], [x + .025, .032, 5], [x, .032, 5], 0x8a857b, [0, 1, 0]); for (let z = Z0 + .9; z < 5; z += .9) d.pushQuad(0, [X0, .032, z], [X1, .032, z], [X1, .032, z + .025], [X0, .032, z + .025], 0x8a857b, [0, 1, 0]);
  rail(L, [[X0 + .15, .02, -1], [X0 + .15, .02, 5], [-9, .02, Z1 - .15], [7, .02, Z1 - .15], [X1 - .15, .02, 5], [X1 - .15, .02, 1.5]], { h: 1.05, hex: LOG, wide: .12, post: .12, gap: 1.9 });
  // Source: a cairn of river stones in a round basin, water running down from the spout stone.
  place(L, { x: -8.6, z: .6 }, () => {
    addPolyFrustum(b, { cx: 0, cz: 0, y0: 0, y1: .55, r0: 2.75, r1: 2.7, sides: 20, hex: GR2, capTop: false });
    for (let i = 0; i < 20; i++) { const a = i / 10 * Math.PI, c = (i + 1) / 10 * Math.PI, p = (r, q, y) => [Math.cos(q) * r, y, Math.sin(q) * r]; b.pushQuad(0, p(2.75, a, .55), p(2.75, c, .55), p(2.3, c, .55), p(2.3, a, .55), i % 2 ? GR : 0xbdb8ad, [0, 1, 0]); b.pushQuad(0, p(2.3, a, .55), p(2.3, c, .55), p(2.3, c, .3), p(2.3, a, .3), GR2, [-Math.cos(a), 0, -Math.sin(a)]); b.pushTri(0, [0, .34, 0], p(2.3, a, .34), p(2.3, c, .34), WATER, [0, 1, 0]); }
    let s = 2; for (const [n, r, y, k] of [[8, 1.25, .5, .52], [7, .98, 1.05, .46], [6, .7, 1.6, .42], [4, .42, 2.1, .38], [1, 0, 2.55, .46]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + y * 3; rock(b, { x: Math.cos(a) * r, y, z: Math.sin(a) * r, rx: k * (.9 + hash(i, y) * .3), ry: k * .68, rz: k, seed: s++, sub: y < 2 ? 0 : 1 }); }
    addBox(b, -.32, .32, 2.7, 2.92, -.32, .32, 0x5f5a50);
    for (const a of [.5, 1.9, 3.3, 4.9]) { const w = [-Math.sin(a) * .11, Math.cos(a) * .11], f = (r, y, q) => [Math.cos(a) * r + w[0] * q, y, Math.sin(a) * r + w[1] * q]; for (const [r0, y0, r1, y1] of [[.3, 2.88, .78, 2.62], [.78, 2.62, 1.15, 1.75], [1.15, 1.75, 1.5, 1.05], [1.5, 1.05, 1.85, .35]]) b.pushQuad(0, f(r0, y0, -1), f(r0, y0, 1), f(r1, y1, 1.3), f(r1, y1, -1.3), 0xb4c6c1, [Math.cos(a), .4, Math.sin(a)]); }
    for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI; d.pushQuad(0, ...[[-.012, .03], [.012, .03], [.012, .5], [-.012, .5]].map(([q, y]) => [Math.cos(a) * 2.77 - Math.sin(a) * q, y, Math.sin(a) * 2.77 + Math.cos(a) * q]), 0x6f6a61, [Math.cos(a), 0, Math.sin(a)]); }
    write(b, south(-1, 1, 2.72), '원탕', { s: .42, y: .08, size: .42, gap: .75, o: .1, hex: 0x4c463d, w: .07 }); addBox(b, -1.1, 1.1, .03, .52, 2.6, 2.8, 0xc3beb2);
  });
  // Stone channel feeding the bath.
  plate(b, -5.9, -3.7, .02, .42, .45, .95, GR2, false); b.pushQuad(0, [-5.9, .43, .56], [-3.7, .43, .56], [-3.7, .43, .84], [-5.9, .43, .84], WATER, [0, 1, 0]);
  // Long bath under an open timber shelter with a shingle roof.
  bath(L, -3.2, 8.2, -.4, 1.8, true);
  for (const x of [-4.4, -.1, 5.1, 9.4]) for (const z of [-2.2, 3.6]) {
    addPolyFrustum(b, { cx: x, cz: z, y0: -.2, y1: .32, r0: .32, r1: .26, sides: 8, hex: STONE[1] }); addStrut(b, [x, .3, z], [x, 3.02, z], .14, LOG);
    const g = Math.sign(z - .7); addStrut(b, [x, 2.3, z], [x, 2.95, z - g * .75], .07, LOG2); for (const s of [1, -1]) if (Math.abs(x + s) < 9.4) addStrut(d, [x, 2.4, z], [x + s * .65, 2.95, z], .06, LOG2);
  }
  for (const z of [-2.2, 3.6]) addStrut(b, [-5, 3.05, z], [10, 3.05, z], .14, LOG); for (const x of [-4.4, -.1, 5.1, 9.4]) { addStrut(b, [x, 3.02, -2.7], [x, 3.02, 4.1], .12, LOG); addStrut(b, [x, 3.05, .7], [x, 4.7, .7], .09, LOG2); addStrut(d, [x, 3.1, -.9], [x, 4.2, .4], .06, LOG2); addStrut(d, [x, 3.1, 2.3], [x, 4.2, 1], .06, LOG2); }
  const RX0 = -5.5, RX1 = 10.5, ZC = .7, RZ = 4, y0 = 3.1, y1 = 4.95, rows = 7, cols = 20;
  for (const s of [1, -1]) {
    for (let r = 0; r < rows; r++) { const f = t => [y0 + (y1 - y0) * t, ZC + s * RZ * (1 - t)], [ya, za] = f(r / rows), [yb, zb] = f(Math.min(1, (r + 1) / rows + .02)); for (let c = 0; c < cols; c++) { const j = k => k && k < cols ? (hash(k, r, 8) - .5) * .4 : 0, xa = RX0 + 16 * (c + j(c)) / cols, xb = RX0 + 16 * (c + 1 + j(c + 1)) / cols, hex = SH[Math.floor(hash(c, r, 5) * 4)]; b.pushQuad(0, [xa, ya + .13, za], [xb, ya + .13, za], [xb, yb + .06, zb], [xa, yb + .06, zb], hex, [0, RZ, s * (y1 - y0)]); } b.pushQuad(0, [RX0, ya + .13, za], [RX1, ya + .13, za], [RX1, ya + .02, za], [RX0, ya + .02, za], 0x3f3932, [0, 0, s]); }
    b.pushQuad(0, [RX0, y0, ZC + s * RZ], [RX1, y0, ZC + s * RZ], [RX1, y1, ZC], [RX0, y1, ZC], 0x84694f, [0, -RZ, -s * (y1 - y0)]);
    for (const x of [RX0, RX1]) addStrut(b, [x, y0 + .02, ZC + s * RZ], [x, y1 + .04, ZC], .1, LOG2);
    for (let x = RX0 + .8; x < RX1; x += .8) d.pushQuad(0, [x, y0 - .06, ZC + s * RZ], [x + .08, y0 - .06, ZC + s * RZ], [x + .08, y1 - .06, ZC], [x, y1 - .06, ZC], LOG2, [0, -RZ, -s * (y1 - y0)]);
  }
  addStrut(b, [RX0, y1 + .14, ZC], [RX1, y1 + .14, ZC], .14, LOG2);
  for (const x of [-2.2, 2.5, 7.2]) { addStrut(d, [x, 2.62, ZC], [x, 4.7, ZC], .025, 0x3a3733); addBox(b, x - .17, x + .17, 2.24, 2.62, ZC - .17, ZC + .17, 0xb99f6d, GLOW); for (const [q, w] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) addBox(d, x + q * .17 - .02, x + q * .17 + .02, 2.2, 2.66, ZC + w * .17 - .02, ZC + w * .17 + .02, 0x3a3733); addBox(b, x - .22, x + .22, 2.62, 2.7, ZC - .22, ZC + .22, 0x3a3733); }
  // Name board on the front beam.
  addBox(b, .9, 4.1, 2.12, 2.86, 3.76, 3.84, 0x54402f); write(b, south(.9, 4.1, 3.84), '덕구원탕', { s: .28, y: 2.24, size: .52, gap: .38, o: .02, hex: 0xd6cfbd, w: .07 }); for (const x of [1.3, 3.7]) addStrut(d, [x, 2.86, 3.8], [x, 3.05, 3.65], .03, 0x3a3733);
  // Second small open bath of boulders, a towel stand, shoe shelf, foot wash and benches.
  for (let k = 0; k < 11; k++) { const a = k / 11 * 2 * Math.PI; rock(b, { x: -4.9 + Math.cos(a) * 1.75, y: .15, z: 5.6 + Math.sin(a) * 1.25, rx: .5 + hash(k) * .15, ry: .38, rz: .45, seed: 60 + k, sub: 0 }); } { const n = 12; for (let i = 0; i < n; i++) { const p = j => [-4.9 + Math.cos(j / n * 2 * Math.PI) * 1.7, .24, 5.6 + Math.sin(j / n * 2 * Math.PI) * 1.2]; b.pushTri(0, [-4.9, .24, 5.6], p(i), p(i + 1), WATER, [0, 1, 0]); } }
  { const x = 11.2, z = -3.4; for (const q of [0, 1.9]) addBox(b, x - .25, x + .25, 0, 1.75, z + q, z + q + .08, LOG2); for (const y of [.25, .75, 1.25, 1.7]) plate(b, x - .27, x + .27, y, y + .05, z, z + 1.98, 0x9a7b5b); for (let k = 0; k < 9; k++) addBox(k % 3 ? d : b, x - .2, x + .18, .8 + (k > 4 ? .5 : 0), 1.02 + (k > 4 ? .5 : 0), z + .15 + (k % 5) * .36, z + .43 + (k % 5) * .36, k % 2 ? 0xc9c4b6 : 0xb08d63); }
  for (const x of [1.5, 5.2]) { plate(b, x, x + 2, .42, .5, 5.6, 6.05, 0x9a7b5b); for (const q of [.15, 1.7]) addBox(b, x + q, x + q + .15, 0, .42, 5.65, 6, STONE[2]); }
  // Steps up from the road side, stone lanterns, low planting.
  for (let k = 0; k < 14; k++) plate(b, X1 + k * .3, X1 + (k + 1) * .3, -5.4, .02 - (k + 1) * .165, -1.6, 1.2, k % 2 ? GR2 : GR, false);
  for (const z of [-1.5, 1.1]) rail(L, [[X1, .02, z], [X1 + 4.2, -2.29, z]], { h: 1, hex: LOG, wide: .1, post: .1 });
  for (const [x, z] of [[X1 - .7, 1.9], [X1 - .7, -2.2 + 7.2 - 7.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: .2, r0: .3, r1: .26, sides: 6, hex: STONE[1] }); addPolyFrustum(b, { cx: x, cz: z, y0: .2, y1: .75, r0: .12, r1: .12, sides: 6, hex: STONE[1] }); addBox(b, x - .19, x + .19, .75, .84, z - .19, z + .19, STONE[1]); lamp(b, x, 1, z, 0xb99f6d, .13); for (const [q, w] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) addBox(b, x + q * .15 - .03, x + q * .15 + .03, .84, 1.16, z + w * .15 - .03, z + w * .15 + .03, STONE[1]); addPolyFrustum(b, { cx: x, cz: z, y0: 1.14, y1: 1.4, r0: .36, r1: .08, sides: 6, hex: STONE[0], capBot: true }); }
  for (let k = 0; k < 13; k++) { const x = -12.6 + k * 1.9; addBlob(b, { x, y: .28, z: -4 + hash(k) * .3, rx: .75, ry: .5 + hash(k, 2) * .3, rz: .5, hex: [0x545c3e, 0x636641, 0x706a48][k % 3], jit: .2, sub: 0, seed: k + 9 }); }
  return L;
}
function stone(b, e, h) { const n = Math.ceil(e.len / 1.1), rows = 5; for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) { const o = (r % 2) * .5, a = Math.max(0, (k - o) * e.len / n), c = k === n - 1 ? e.len : (k + 1 - o) * e.len / n; e.quad(b, a, c, h * (r + 1) / rows, h * r / rows, 0, mix(STONE[Math.floor(hash(k, r, e.len) * 4)], 0x66635c, .2)); } e.bar(b, 0, e.len, -.12, .1, -.35, .08, GR); }
