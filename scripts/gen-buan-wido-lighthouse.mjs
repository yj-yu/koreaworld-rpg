// Wido south point light, Buan: the list of the Gunsan maritime office gives a
// round yellow tower of glass fibre, 6 m high, its light 22 m above the sea, one
// white flash every 4 s. It stands on a grassy knoll at the end of the island
// road. The square base, panel joints, gallery, solar mast, rocks and rope
// fence are estimated. The model ground is y = 3; +Z looks back at the road.
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2234, [.8, .72, .5]), id = 'buan-wido-lighthouse', G = 3, TAU = Math.PI * 2;
const yellow = 0xc08f1e, conc = 0x98948a, steel = 0x8f9698, dark = 0x363c40, straw = 0x877b50;
const P = (y0, y1, r0, r1, hex, sides = 28, bucket = 0, cx = 0, cz = 0) => addPolyFrustum(b, { cx, cz, y0, y1, r0, r1, sides, hex, bucket });

// Knoll: uneven winter grass sinking into the slope all round.
const rim = Array.from({ length: 33 }, (_, k) => .92 + .14 * Math.sin(k * 5 / 32 * TAU) + .05 * Math.sin(k * 11 / 32 * TAU));
const kn = (k, j) => { const a = (k % 32) / 32 * TAU, r = [2.3, 4.2, 6.2, 8.4][j] * (j ? rim[k % 32] : 1); return [Math.cos(a) * r, [G + .1, G + .07, G - .35, 0][j] + (j && j < 3 ? .16 * Math.sin((k % 32) * 2.7 + j) : 0), Math.sin(a) * r]; };
for (let k = 0; k < 32; k++) for (let j = 0; j < 3; j++) addQuad(b, kn(k + 1, j), kn(k, j), kn(k, j + 1), kn(k + 1, j + 1), jitter(b, [0x807650, straw, 0x6d6748][j], .16));
// Square concrete base cast in two lifts, stained at the joint, chamfered top.
const block = (h, y0, y1, hex) => { addBox(b, -h, h, y0, y1, -h, h, hex, 0); };
block(2.25, G - 1.4, G + .28, 0x827e75); block(1.72, G + .28, G + .82, conc); block(1.7, G + .82, G + .86, 0x6b675f); block(1.72, G + .86, G + 1.36, 0xa29e94);
for (const s of [-1, 1]) for (const t of [-1, 1]) for (const y of [.5, 1.1]) { addBox(b, s * 1.05 - .035, s * 1.05 + .035, G + y, G + y + .07, t * 1.722 - .01, t * 1.722 + .01, 0x55514a, 0); addBox(b, t * 1.722 - .01, t * 1.722 + .01, G + y, G + y + .07, s * 1.05 - .035, s * 1.05 + .035, 0x55514a, 0); }
for (let k = 0; k < 4; k++) addBox(b, -.62, .62, G + .28 + k * 0, G + 1.36 - (k + 1) * .22, 1.72 + k * .28, 2 + k * .28, jitter(b, conc, .08), 0);
// Tower, 6 m from its foot: three bolted shells, door, gallery, lantern.
const F = G + 1.36, R = y => 1.12 - .24 * (y - F) / 4.2, ring = (y, r, h = .09) => { P(y, y + h, r, r, shade(yellow, .84)); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; addBox(b, Math.cos(a) * (r - .05) - .03, Math.cos(a) * (r - .05) + .03, y + h, y + h + .05, Math.sin(a) * (r - .05) - .03, Math.sin(a) * (r - .05) + .03, steel, 0); } };
ring(F, 1.3, .07); P(F + .07, F + .3, 1.2, 1.12, yellow);
for (let k = 0; k < 3; k++) { const a = F + .3 + k * 1.3, e = a + 1.3; P(a, e, R(a), R(e), shade(yellow, .96 + k * .05)); if (k < 2) ring(e - .05, R(e) + .1); }
for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + .26, y = F + .3; if (Math.abs(a - Math.PI / 2) < .5) continue; addStrut(b, [Math.cos(a) * (R(y) + .01), y, Math.sin(a) * (R(y) + .01)], [Math.cos(a) * (R(F + 4.1) + .01), F + 4.1, Math.sin(a) * (R(F + 4.1) + .01)], .025, shade(yellow, .9), 0); }
P(F + 4.2, F + 4.36, .92, 1.4, shade(yellow, .88)); P(F + 4.36, F + 4.44, 1.46, 1.46, shade(yellow, 1.03));
const D = F + 4.44;
for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, e = a + TAU / 14, q = (t, y) => [Math.cos(t) * 1.38, y, Math.sin(t) * 1.38]; addStrut(b, q(a, D), q(a, D + .9), .022, steel, 0); for (const y of [.32, .62, .9]) addStrut(b, q(a, D + y), q(e, D + y), y > .8 ? .026 : .014, steel, 0); }
P(D, D + .5, .5, .44, yellow, 20); P(D + .5, D + .58, .5, .5, dark, 20); P(D + .58, D + 1.02, .3, .3, 0xb8a676, 16, GLOW);
for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = Math.cos(a) * .35, z = Math.sin(a) * .35; addStrut(b, [x, D + .58, z], [x, D + 1.02, z], .018, dark, 0); }
P(D + 1.02, D + 1.1, .44, .44, dark, 20); P(D + 1.1, D + 1.28, .42, .12, shade(yellow, .95), 20); addStrut(b, [0, D + 1.25, 0], [0, F + 6, 0], .018, steel, 0);
// Door, vent and name plate towards the path; caged ladder on the lee side.
addBox(b, -.45, .45, F + .12, F + 2.05, .9, 1.16, shade(yellow, .8), 0); addBox(b, -.37, .37, F + .18, F + 1.98, 1, 1.19, shade(yellow, 1.06), 0);
for (let k = 0; k < 5; k++) addBox(b, -.2, .2, F + 1.4 + k * .09, F + 1.45 + k * .09, 1.19, 1.21, dark, 0);
addBox(b, .22, .28, F + .95, F + 1.12, 1.19, 1.25, steel, 0); for (const y of [.4, 1.7]) addBox(b, -.47, -.38, F + y, F + y + .14, 1.14, 1.22, steel, 0);
addBox(b, -.78, .78, F + 2.45, F + 2.92, .8, 1.13, 0xd0cdc2, 0); signText(b, (u, y, d = 0) => [u, y, 1.13 + d], '위도 등대', 0, F + 2.54, .28, { d: .018, hex: 0x2d3b46, bucket: 0 });
for (const x of [-.22, .22]) addStrut(b, [x, F, -1.42], [x, D + .95, -1.2 - .22], .025, steel, 0);
for (let k = 0; k < 17; k++) addStrut(b, [-.22, F + .25 + k * .3, -1.42], [.22, F + .25 + k * .3, -1.42], .016, steel, 0);
for (let k = 0; k < 4; k++) { const y = F + 2.3 + k * .62, q = j => [Math.cos(Math.PI + j * Math.PI / 6) * .36, y, -1.42 + Math.sin(Math.PI + j * Math.PI / 6) * .62]; for (let j = 0; j < 6; j++) addStrut(b, q(j), q(j + 1), .014, steel, 0); }
// Solar panels on a galvanised frame and a battery cabinet beside the base.
for (const x of [2.75, 4.05]) { const q = (u, v, d) => [x + u * .58, G + 1.25 + v * .95 + d * .6, .7 - v * 1.05 + d * .55]; addQuad(b, q(-1, 0, 0), q(1, 0, 0), q(1, 1, 0), q(-1, 1, 0), 0x223247);
  addQuad(b, q(1, 0, -.05), q(-1, 0, -.05), q(-1, 1, -.05), q(1, 1, -.05), 0x9a9d9c); for (let k = 0; k <= 4; k++) addStrut(b, q(-1 + k / 2, 0, .01), q(-1 + k / 2, 1, .01), k % 4 ? .008 : .022, steel, 0); for (const v of [0, .33, .66, 1]) addStrut(b, q(-1, v, .01), q(1, v, .01), v % 1 ? .008 : .022, steel, 0); }
for (const x of [2.3, 3.4, 4.5]) { addStrut(b, [x, G - .7, .62], [x, G + 1.28, .62], .035, steel, 0); addStrut(b, [x, G - .7, -.3], [x, G + 2.16, -.3], .035, steel, 0); addStrut(b, [x, G + .2, .62], [x, G + 1.9, -.3], .022, steel, 0); }
addBox(b, 2.5, 3.2, G - .3, G + .75, -1.3, -.75, 0x8b9290, 0); addBox(b, 2.46, 3.24, G + .75, G + .8, -1.34, -.71, 0x737a79, 0); addBox(b, 2.55, 3.15, G + .1, G + .7, -.75, -.735, 0x9ea4a2, 0);
// Path of half-buried logs and a rope fence down to the road; bedded rocks.
for (let k = 0; k < 9; k++) addBox(b, -.75 + b.rng() * .1, .7 + b.rng() * .1, G - .75 - k * .1, G + .1 - k * .13, 2.95 + k * .55, 3.12 + k * .55, jitter(b, 0x64513c, .16), 0);
for (const s of [-1, 1]) { let q = null; for (let k = 0; k < 5; k++) { const z = 3.1 + k * 1.15, y = G - .1 - k * .24, x = s * 1.15; addStrut(b, [x, y - .7, z], [x, y + .95, z], .055, 0x6d5a43, 0); for (const h of [.5, .85]) if (q) { const m = [x, (q + y) / 2 + h - .09, z - .575]; addStrut(b, [x, q + h, z - 1.15], m, .016, 0xa39a80, 0); addStrut(b, m, [x, y + h, z], .016, 0xa39a80, 0); } q = y; } }
for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 3.5 + (i / 46) * 3.6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 1.5 && z > 0 || x > 1.8 && x < 5 && Math.abs(z) < 1.7) continue; const rock = i % 3 === 0, s = rock ? .3 + b.rng() * .5 : .16 + b.rng() * .24;
  addBlob(b, { x, y: G - .1 - (r > 4.6 ? (r - 4.6) * .5 : 0), z, rx: s * 1.3, ry: s * (rock ? .8 : 1.1), rz: s, hex: rock ? [0x726a60, 0x7c7166][i % 2] : [0x877a4e, 0x6f6d45, 0x7b6c47][i % 3], jit: .22, sub: rock ? 1 : 0, seed: 60 + i }); }
await finishModel(b, id, {});
