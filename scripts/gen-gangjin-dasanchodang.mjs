// Dasan Chodang, Gangjin: the exile study of Jeong Yakyong, rebuilt in 1958
// with a tiled roof. The Encyclopedia of Korean Culture gives a south-facing
// house of 5 by 2 bays, rooms behind, a board floor along the whole front, a
// pond with a stone islet beside it and a natural tea stone in the yard.
// All metric sizes are estimated.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, column, finishModel, jitter, latticeDoors, mulberry32, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1808), id = 'gangjin-dasanchodang', G = 1.5, rnd = mulberry32(58);
const X = 5.25, Z = 2.35, D = .95, F = G + .78, H = G + 2.95, bay = 2 * X / 5;   // column lines, room front, floor, column head
const wood = 0x7a5a40, dark = 0x59402d, stone = 0x857f74, moss = 0x5f6353, lime = 0xd6cfc0;

// Natural boulder: jittered ring, shoulder and a flat or domed top.
function rock(x, y, z, rx, h, rz, { n = 8, top = .72, dome = .12, hex = stone, turn = rnd() * 6 } = {}) {
  const r = Array.from({ length: n }, () => .86 + rnd() * .28), c = Math.cos(turn), s = Math.sin(turn);
  const ring = (k, v) => r.map((q, i) => { const a = -i / n * Math.PI * 2, u = Math.cos(a) * q * k * rx, w = Math.sin(a) * q * k * rz; return [x + u * c + w * s, y + v + (k < 1 ? (rnd() - .5) * h * .1 : 0), z - u * s + w * c]; });
  const A = ring(1, 0), B = ring(1.03, h * .55), C = ring(top, h * (1 - dome)), T = [x, y + h, z];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, q = jitter(b, hex, .12);
    addQuad(b, A[i], A[j], B[j], B[i], shade(hex, .8 + rnd() * .1)); addQuad(b, B[i], B[j], C[j], C[i], q); addTri(b, C[i], C[j], T, shade(hex, 1.08));
  }
}
// Rough stone terrace: a course of uneven boulders in front of an earth bed.
const TX = 6.15, TZ = 3.35, top = G + .34;
addBox(b, -TX + .12, TX - .12, 0, top, -TZ + .12, TZ - .12, 0x9a8c74);
for (const s of BOTH) {
  for (let u = -TX + .3; u < TX - .1; u += .62) rock(u + rnd() * .1, 0, s * (TZ - .12), .44, top + rnd() * .04, .27, { n: 7, top: .84, dome: .02, turn: rnd() * .4 });
  for (let u = -TZ + .5; u < TZ - .3; u += .62) rock(s * (TX - .12), 0, u, .27, top + rnd() * .04, .44, { n: 7, top: .84, dome: .02, turn: rnd() * .4 });
}
rock(0, 0, TZ + .32, .85, G + .19, .33, { n: 9, dome: .04, turn: 0 });

// Posts on natural stones: front row round, the room line and rear square.
const xs = Array.from({ length: 6 }, (_, i) => -X + i * bay);
for (const x of xs) {
  rock(x, top - .06, Z, .27, .2, .27, { n: 7, top: .85 });
  column(b, x, Z, top + .1, H, .115, { hex: wood, footH: .01, sides: 10 });
  for (const z of [D, -Z]) { rock(x, top - .06, z, .24, .18, .24, { n: 6 }); addBox(b, x - .1, x + .1, top + .1, H, z - .1, z + .1, wood); }
}
// Board floor along the front, on short stub posts, open underneath.
const boards = 36, bw = (2 * X + .3) / boards;
for (let i = 0; i < boards; i++) { const x = -X - .15 + i * bw; addQuad(b, [x + .008, F, Z + .12], [x + bw - .008, F, Z + .12], [x + bw - .008, F, D], [x + .008, F, D], jitter(b, 0x8a6a4a, .12)); }
addBox(b, -X - .15, X + .15, F - .16, F - .004, Z - .02, Z + .14, 0x76573d, 0, { bottom: true });
for (const s of BOTH) addBox(b, s * X - .08, s * X + .08, F - .16, F - .004, D, Z, 0x76573d, 0, { bottom: true });
for (let i = 0; i < 5; i++) { const x = xs[i] + bay / 2; addBox(b, x - .07, x + .07, top, F - .1, Z - .12, Z + .02, dark); }
addBox(b, -X, X, top, F - .02, D - .12, D - .02, 0xa3937b);
// Walls of the rooms.
const f = wallFrame('front', D), bk = wallFrame('back', Z), LT = G + 2.42;
for (const [w, U, n] of [[f, X, 5], [bk, X, 5]]) {
  panel(b, w, -U, U, F - .1, H, -.02, lime);
  for (const y of [F - .06, LT]) bar(b, w, -U, U, y, y + .13, -.02, .07, wood);
  bar(b, w, -U - .2, U + .2, H - .2, H, -.02, .1, dark);
}
panel(b, bk, -X, X, top, F - .1, .0, 0x94866f);
const door = (w, c, half, y0, y1, o = {}) => {
  for (const k of BOTH) bar(b, w, c + k * half - .05, c + k * half + .05, y0, y1, 0, .09, wood);
  latticeDoors(b, w, c - half + .05, c + half - .05, y0, y1, { solid: .24, vert: 6, horiz: 10, frame: 0x6f513a, lat: dark, d: .012, ...o });
};
for (let i = 0; i < 5; i++) {
  const c = xs[i] + bay / 2;
  if (i === 1 || i === 2 || i === 3) door(f, c, .78, F + .07, LT);
  else { door(f, c, .5, F + .07, LT, { leaves: 1, vert: 6 }); }
  if (i % 2 === 0) { door(bk, -c, .42, F + .5, LT, { leaves: 2, solid: 0, vert: 4, horiz: 7 }); bar(b, bk, -c - .5, -c + .5, F + .4, F + .5, 0, .1, wood); }
}
for (const side of ['left', 'right']) {
  // The room depth is behind the open floor: z from D to -Z.
  const w = wallFrame(side, X, 0, (D - Z) / 2), U = (D + Z) / 2;
  panel(b, w, -U, U, top, F - .05, .0, 0x94866f);
  panel(b, w, -U, U, F - .05, H, 0, lime);
  for (const y of [F - .06, G + 1.62, LT]) bar(b, w, -U, U, y, y + .12, 0, .07, wood);
  bar(b, w, -.06, .06, F, H, 0, .07, wood);
  bar(b, w, -U - .1, U + .1, H - .2, H, -.05, .1, dark);
  door(w, side === 'left' ? -.85 : .85, .4, F + .07, LT, { leaves: 1, solid: .3 });
  if (side === 'left') { bar(b, w, .25, 1.05, top, top + .5, 0, .12, 0x6d6558); panel(b, w, .42, .88, top + .03, top + .38, .13, 0x211c18); }
}
// Beams from the room wall to the front posts, purlin and gable ties.
for (const x of xs) addBox(b, x - .08, x + .08, H - .3, H - .08, D, Z + .25, wood, 0, { bottom: true });
const ff = wallFrame('front', Z);
bar(b, ff, -X - .3, X + .3, H - .16, H + .04, -.1, .1, wood);
bar(b, ff, -X - .3, X + .3, H + .1, H + .3, -.12, .12, dark);
for (const x of xs) bar(b, ff, x - .16, x + .16, H + .02, H + .12, -.1, .16, wood);
addQuad(b, [-X, H + .06, D], [X, H + .06, D], [X, H + .06, Z], [-X, H + .06, Z], 0x6a4e38);
// Unlettered name board over the middle bay, tilted by its hangers.
bar(b, ff, -.72, .72, H - .3, H + .18, .14, .2, 0x4a3626);
panel(b, ff, -.64, .64, H - .24, H + .12, .206, 0x2a2521);
// Pillar boards (juryeon), blank.
for (const x of xs) { panel(b, ff, x - .06, x + .06, F + .55, H - .42, .13, 0x4d4238); bar(b, ff, x - .072, x + .072, F + .5, H - .37, .1, .126, 0xb7a98b); }

tiledRoof(b, { X: 6.6, Z: 3.75, eave: H + .02, ridge: G + 4.72, gx: 4.65, zg: 1.55, lift: .42, sag: .32, pitch: .33, seg: 4, thick: .1, rollR: .075, ridgeH: .34, ridgeW: .26, gable: 0xcfc6b4, tile: 0x44484c, roll: 0x5c6165, rafters: { step: .36, r: .055, hex: wood, inset: 1.42, tip: 0xb39a76, flying: false } });

// Pond beside the house: dry stone lining, dark water, the piled islet.
const px = 9.9, pz = .3, hx = 2.35, hz = 2.6, W = G + .16;
addBox(b, px - hx, px + hx, 0, W, pz - hz, pz + hz, 0x3b4a40);
for (let i = 0; i < 8; i++) for (const s of BOTH) {
  const t = (i + .5) / 8 * 2 - 1;
  rock(px + t * hx, 0, pz + s * (hz + .05), .42, G + .3 + rnd() * .1, .29, { n: 7, top: .82, dome: .03, hex: i % 3 ? stone : moss, turn: rnd() * .6 });
  rock(px + s * (hx + .05), 0, pz + t * hz, .29, G + .3 + rnd() * .1, .45, { n: 7, top: .82, dome: .03, hex: i % 3 === 1 ? moss : stone, turn: rnd() * .6 });
}
for (const [dx, dz, r, h] of [[0, 0, .75, .55], [-.55, .3, .45, .4], [.5, .25, .5, .45], [.1, -.5, .5, .5], [-.35, -.4, .4, .42], [.55, -.3, .38, .4]]) rock(px + dx, W - .05, pz + dz, r, h, r * .85, { n: 7, hex: moss });
for (const [dx, dz, y, r, h] of [[-.3, .1, .3, .34, .55], [.22, -.1, .3, .38, .95], [.62, .12, .25, .24, .42], [-.08, -.32, .3, .3, .7], [-.62, -.12, .2, .22, .5], [.12, .38, .3, .24, .38]]) rock(px + dx, W + y, pz + dz, r, h, r * .8, { n: 6, top: .45, dome: .14, hex: 0x7c776d });
for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, d = 1.35 + rnd() * .75; addPolyFrustum(b, { cx: px + Math.cos(a) * d * .95, cz: pz + Math.sin(a) * d, y0: W + .005, y1: W + .02, r0: .16, r1: .15, sides: 7, hex: jitter(b, 0x5d7445, .15) }); }
// Bamboo pipe that feeds the pond from the slope behind.
addStrut(b, [px - .6, G + 1.05, pz - hz - 1.5], [px - .35, G + .72, pz - hz + .45], .05, 0x9c9358);
for (const [z, h] of [[-1.2, .98], [-.1, .8]]) for (const s of BOTH) addStrut(b, [px - .55 + s * .22, G - .3, pz - hz + z], [px - .5 - s * .06, G + h + .1, pz - hz + z], .025, 0x6d5a3c);
// The tea stone, stepping stones and the low planting at the edges.
rock(.6, G - .2, 5.75, .95, .58, .68, { n: 9, top: .9, dome: .05, hex: 0x6f7674, turn: .2 });
for (const [x, z] of [[-.1, 4.4], [-.35, 7.3], [-.2, 8.15], [-1.1, 5.2], [-1.2, 6.2]]) rock(x, G - .2, z, .34, .25, .27, { n: 7, top: .92, dome: .02 });
rock(-4.6, G - .3, -4.7, .7, .75, .5, { hex: moss }); rock(-3.7, G - .3, -4.9, .45, .6, .4);   // spring stones behind the house
let seed = 5;
for (const [x, z, r, h] of [[7.1, -3.6, .7, .8], [12.1, -3.3, .75, 1.0], [12.5, 2.6, .5, .55], [8.0, 3.9, .45, .45], [-7.4, -3.0, .75, .85], [-7.7, -1.2, .5, .55], [-2.2, -5.0, .6, .7], [2.6, -4.9, .75, .85], [11.7, 4.0, .5, .5]])
  for (const [dx, dz, k] of [[0, 0, 1], [.62, .28, .62], [-.55, .4, .7], [.1, -.6, .58]])
    addBlob(b, { x: x + dx * r, y: G + h * .42 * k, z: z + dz * r, rx: r * .78 * k, ry: h * .74 * k, rz: r * .74 * k, midHex: [0x46593a, 0x54663c, 0x3e5236][seed % 3], jit: .34, seed: seed += 7 });
addPolyFrustum(b, { cx: 4.3, cz: -3.05, y0: top - .1, y1: G + 1.75, r0: .24, r1: .19, sides: 8, hex: 0x8a7c66 });
addPolyFrustum(b, { cx: 4.3, cz: -3.05, y0: G + 1.75, y1: G + 1.9, r0: .3, r1: .26, sides: 8, hex: HUE.tile });
await finishModel(b, id, { skirt: { boxes: [[-5.6, 5.6, -2.8, 2.6]], depth: 2, hex: 0x8f887c } });
