// Yugok-ri and Durak-ri Tumuli, Namwon: earthen mounds of the late 5th and
// early 6th century on the ridge that runs west from Yeonbisan. About 40 are
// known. Tomb 32 is oval, about 21 m across, with its earth intact; it leads
// this sample. The other mounds, all heights, the path and signs are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, hexToLinear, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(542, [.62, .44, .22]), id = 'namwon-yugok-durak-tumuli', BURY = -1.6;
b.matteOpts.rough = .92;
const mix = (a, c, t) => a + (c - a) * t, noise = (x, z) => Math.sin(x * .83 + z * .41) * Math.cos(z * .77 - x * .29) * .6 + Math.sin(x * 2.3 - z * 1.9) * .25 + Math.sin(x * 5.1 + z * 4.4) * .15;

// Mounds: [x, z, half length, half width, height, turn, seed]
const MOUNDS = [[-8, -7.6, 10.5, 8.7, 3.9, .12, 1], [11.4, -11, 6.5, 5.8, 2.6, -.3, 2], [16.6, 1.6, 4.9, 4.5, 1.9, .5, 3], [-20.6, 7.6, 5.4, 4.8, 2.05, .2, 4], [2.6, -20, 3.7, 3.4, 1.2, 0, 5], [-21.4, -17.4, 4.4, 4, 1.55, -.4, 6]];
// Height of one mound: a dome that settles into a long foot, slightly uneven.
const rise = ([x, z, rx, rz, h, t, s], X, Z) => {
  const c = Math.cos(t), e = Math.sin(t), u = ((X - x) * c - (Z - z) * e) / rx, v = ((X - x) * e + (Z - z) * c) / rz, a = Math.atan2(v, u), r = Math.hypot(u, v) / (1 + .035 * Math.sin(a * 2 + s) + .025 * Math.sin(a * 3 - s * 2));
  if (r > 1.16) return -.3;
  const dome = r < 1 ? Math.max(0, 1 - r ** 2.25) ** .82 : 0, foot = .16 * Math.max(0, 1.16 - r) / .16;
  return h * dome * .96 + foot * h * .04 * 6 * .16 + (noise(X * .8 + s * 3, Z * .8) * .09 + noise(X * 2.1, Z * 2.3 + s) * .035) * Math.min(1, (1.1 - Math.min(1.1, r)) * 4) - (r > 1.02 ? (r - 1.02) * 1.6 : 0);
};
const base = [0x7a7350, 0x8a815c, 0x66664a, 0x978d69].map(hexToLinear);
for (const M of MOUNDS) {
  const [x, z, rx, rz, h, t, s] = M, big = rx > 8, seg = big ? 60 : rx > 5.5 ? 36 : 26, rings = big ? 19 : rx > 5.5 ? 12 : 8, c = Math.cos(t), e = Math.sin(t), pos = [], nor = [], col = [], idx = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
    const r = 1.13 * (1 - j / rings) ** .92, a = (i + (j % 2) * .5) / seg * 6.2832, u = Math.cos(a) * rx * r, v = Math.sin(a) * rz * r, X = x + u * c + v * e, Z = z - u * e + v * c, y = rise(M, X, Z), d = .3;
    const n = [rise(M, X - d, Z) - rise(M, X + d, Z), 2 * d, rise(M, X, Z - d) - rise(M, X, Z + d)], l = Math.hypot(...n);
    pos.push(X, j ? y : -.35, Z); nor.push(...n.map(q => q / l));
    // Winter turf: straw on the crown, olive moss in the shade, worn streaks.
    const w = noise(X * 1.4, Z * 1.4), g = Math.max(0, Math.min(1, .5 + w * .8)), sunny = Math.max(0, Math.min(1, y / h)), A = base[0], B = base[1], S = base[2], T = base[3], f = .82 + .22 * sunny + .12 * Math.sin(X * 3.7 + Z * 6.1);
    col.push(...[0, 1, 2].map(k => mix(mix(S[k], A[k], sunny), mix(B[k], T[k], sunny), g) * f));
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const o = (i + 1) % seg, p = j * seg, q = p + seg; if (j % 2) idx.push(p + i, q + o, p + o, p + i, q + i, q + o); else idx.push(p + i, q + i, p + o, p + o, q + i, q + o); }
  b.pushIndexedMesh(0, pos, nor, col, idx);
}
const surface = (X, Z) => Math.max(0, ...MOUNDS.map(M => rise(M, X, Z)));

// ---- footpath: straw matting between timber edges, from the south
const slab = (x0, x1, z0, z1, alongX) => {
  const n = Math.round((alongX ? x1 - x0 : z1 - z0) / 1.1);
  for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, X0 = alongX ? mix(x0, x1, p) : x0, X1 = alongX ? mix(x0, x1, q) : x1, Z0 = alongX ? z0 : mix(z0, z1, p), Z1 = alongX ? z1 : mix(z0, z1, q); addQuad(b, [X0, .05, Z1], [X1, .05, Z1], [X1, .05, Z0], [X0, .05, Z0], jitter(b, i % 2 ? 0x8f7f5c : 0x85764f, .07)); }
  for (const s of [0, 1]) { const a = alongX ? [x0, .04, s ? z1 : z0] : [s ? x1 : x0, .04, z0], c = alongX ? [x1, .04, s ? z1 : z0] : [s ? x1 : x0, .04, z1]; addStrut(b, a, c, .07, 0x5e4a34); }
};
slab(-3.1, -.7, 6.9, 17, false); slab(-14.5, 13.6, 4.5, 6.9, true);
for (const [x0, x1, z0, z1] of [[-3.1, -.7, 6.9, 17], [-14.5, 13.6, 4.5, 6.9]]) addBox(b, x0, x1, BURY, .03, z0, z1, 0x6e6448);
for (let i = 0; i < 4; i++) addBox(b, -3.2, -.6, BURY, .02 - i * .17, 17 + i * .42, 17.42 + i * .42, jitter(b, 0x65503a, .1));

// ---- low rope rail along the foot of Tomb 32
{
  const pts = []; for (let i = 0; i <= 11; i++) { const a = mix(2.72, .42, i / 11); pts.push([-8 + Math.cos(a) * 11.9, -7.6 + Math.sin(a) * 10.5]); }
  pts.forEach(([x, z], i) => { addPolyFrustum(b, { cx: x, cz: z, y0: -.5, y1: .8, r0: .07, r1: .055, sides: 6, hex: jitter(b, 0x6b5238, .12) }); if (i) { const [u, v] = pts[i - 1], m = [(x + u) / 2, .56, (z + v) / 2]; addStrut(b, [u, .7, v], m, .018, 0xa99c7e); addStrut(b, m, [x, .7, z], .018, 0xa99c7e); } });
}
// ---- signs: tomb marker, notice boards and the name stone
function marker(x, z, text) { const f = wallFrame('front', .13, x, z); addBox(b, x - .52, x + .52, -.4, .16, z - .26, z + .26, 0x7a756b); addBox(b, x - .42, x + .42, .14, .82, z - .12, z + .12, 0x928c80); signText(b, f, text, .15, .37, .22, { d: .012, hex: 0x37332c, gap: .1 });
  // The numerals 3 and 2: [left, right, low, high] strokes in a unit box.
  for (const [u, strokes] of [[-.31, [[0, 1, .88, 1], [0, 1, .44, .56], [0, 1, 0, .12], [.82, 1, 0, 1]]], [-.16, [[0, 1, .88, 1], [0, 1, .44, .56], [0, 1, 0, .12], [.82, 1, .5, 1], [0, .18, 0, .5]]]]) for (const [a, c, y, t] of strokes) panel(b, f, u + a * .11, u + c * .11, .385 + y * .19, .385 + t * .19, .012, 0x37332c); }
marker(-7.6, 3.75, '호분');
function board(x, z, title, w) {
  const f = wallFrame('front', .05, x, z); for (const s of BOTH) addBox(b, x + s * w / 2 - .06, x + s * w / 2 + .06, -.5, 2.05, z - .06, z + .06, 0x55483a);
  addBox(b, x - w / 2, x + w / 2, .75, 1.9, z - .04, z + .04, 0xb4ab95); bar(b, f, -w / 2 - .15, w / 2 + .15, 2, 2.12, -.3, .22, 0x4c4035); panel(b, f, -w / 2 + .1, w / 2 - .1, 1.5, 1.84, .008, 0x5a5a40);
  signText(b, f, title, 0, 1.57, .19, { d: .02, hex: 0xe0d8c2, gap: .12 });
  // A plan of the mounds on the left and lines of text on the right.
  panel(b, f, -w / 2 + .12, -.05, .84, 1.42, .008, 0x94986f); for (const [u, y, r] of [[-.75, 1.15, .11], [-.5, 1.22, .07], [-.35, 1.08, .055], [-.95, 1, .06], [-.6, .95, .045]]) for (let k = 0; k < 6; k++) { const p = a => f(u + Math.cos(a) * r, y + Math.sin(a) * r * .8, .014); addTri(b, f(u, y, .014), p(k * 1.0472), p((k + 1) * 1.0472), 0x5f6a3f); }
  for (let k = 0; k < 6; k++) panel(b, f, .08, w / 2 - (k % 3 === 2 ? .45 : .15), 1.36 - k * .09, 1.39 - k * .09, .008, 0x5f584a);
}
board(3.6, 9.6, '세계유산 가야고분군', 2.5);
{
  const x = -8.6, z = 12.6, f = wallFrame('front', .3, x, z);
  addBox(b, x - 3.1, x + 3.1, BURY, .32, z - .7, z + .7, 0x77726a); addBox(b, x - 2.9, x + 2.9, .3, .42, z - .58, z + .58, 0x948e83);
  addPolyFrustumBlock(x, z, 2.75, .3, .4, 1.62); signText(b, f, '유곡리와 두락리 고분군', 0, .78, .42, { d: .02, hex: 0x35322c, gap: .1 });
}
// Rough-topped slab: the top edge undulates as split granite does.
function addPolyFrustumBlock(x, z, w, d, y0, y1) {
  const n = 9, top = Array.from({ length: n + 1 }, (_, i) => y1 + (i === 0 || i === n ? -.3 : Math.sin(i * 1.9) * .08));
  for (let i = 0; i < n; i++) { const a = x - w + 2 * w * i / n, c = a + 2 * w / n, h = 0x9a9488; addQuad(b, [a, y0, z + d], [c, y0, z + d], [c, top[i + 1], z + d], [a, top[i], z + d], shade(h, .97 + (i % 3) * .03)); addQuad(b, [c, y0, z - d], [a, y0, z - d], [a, top[i], z - d], [c, top[i + 1], z - d], h); addQuad(b, [a, top[i], z + d], [c, top[i + 1], z + d], [c, top[i + 1], z - d], [a, top[i], z - d], shade(h, 1.1)); }
  for (const s of BOTH) { const X = x + s * w, q = [[X, y0, z + d], [X, y0, z - d], [X, y1 - .3, z - d], [X, y1 - .3, z + d]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x8b8579); }
}
// Path lamps, where the game's night wash for this site expects them.
for (const [x, z] of [[2.4, 7.6], [11.2, 7.6], [-4, 14.4], [.2, 14.4]]) { addBox(b, x - .06, x + .06, -.5, 1.22, z - .06, z + .06, 0x47423a); addBox(b, x - .1, x + .1, 1.22, 1.42, z - .1, z + .1, 0xb5a077, GLOW); addBox(b, x - .14, x + .14, 1.42, 1.48, z - .14, z + .14, 0x47423a); }
// A timber bench beside the path.
for (const s of BOTH) addBox(b, 8 + s * .7 - .06, 8 + s * .7 + .06, -.4, .42, 8, 8.4, 0x5b5348); for (let i = 0; i < 3; i++) addBox(b, 7, 9, .42, .48, 7.95 + i * .17, 8.09 + i * .17, jitter(b, 0x86683f, .1));

// ---- winter grass: dense along the feet of the mounds, sparse elsewhere
const tuft = (x, z, h) => { const y = surface(x, z) - .06, a = b.rng() * 6.28, w = .1 + b.rng() * .07, hex = shade([0xa09059, 0x8d8350, 0x77743f][b.rng() * 3 | 0], .75 + b.rng() * .45); for (const t of [0, 1.1, 2.2]) { const c = Math.cos(a + t) * w * .6, e = Math.sin(a + t) * w * .6; addTri(b, [x - c, y, z - e], [x + c, y, z + e], [x + c * 1.8, y + h * (1 - t * .15), z + e * 1.8], hex); } };
const path = (x, z) => (x > -3.5 && x < -.3 && z > 4) || (x > -15 && x < 14 && z > 4.1 && z < 7.3);
for (const M of MOUNDS) for (let i = 0; i < M[2] * 15; i++) { const a = b.rng() * 6.2832, r = 1.02 + b.rng() * .13, c = Math.cos(M[5]), e = Math.sin(M[5]), u = Math.cos(a) * M[2] * r, v = Math.sin(a) * M[3] * r, x = M[0] + u * c + v * e, z = M[1] - u * e + v * c; if (!path(x, z)) tuft(x, z, .2 + b.rng() * .3); }
for (let i = 0; i < 160; i++) { const a = b.rng() * 6.2832, r = Math.sqrt(b.rng()), x = -2 + Math.cos(a) * r * 23, z = -3 + Math.sin(a) * r * 18; if (!path(x, z)) tuft(x, z, .14 + b.rng() * .18); }
await finishModel(b, id, { quantum: .001, fine: 1 });
