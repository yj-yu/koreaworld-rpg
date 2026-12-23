// The Big-O show ring at the Yeosu Expo site: a steel O standing in the sea.
// The show designer gives 45 m of height, a lighting trade report 41 m by
// 35 m. The model keeps that proportion at 45.5 m above the water (y = 1.5).
// Truss layout, ribs, base, piles and fittings are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(2012, [.42, .62, .7]), id = 'yeosu-expo-big-o';
const SKIN = 0xa9b1b5, TUBE = 0x8b959b, DARK = 0x4b5459, CONC = 0x9a978e, SEA = 1.5, DECK = 4.3;
const CY = 25.7, N = 72, TAU = Math.PI * 2;
// Ring section: k in 0..1 from the inner to the outer edge, z across. The
// lower half is deeper than the crown, so the opening sits above centre.
const deep = a => 3.6 - 1.3 * Math.sin(a), half = a => 1.95 - .55 * Math.sin(a);
const P = (a, k, z) => {
  const d = (1 - k) * deep(a);
  return [Math.cos(a) * (19.4 - d), CY + Math.sin(a) * (21.1 - d), z];
};
const at = i => -Math.PI / 2 + i / N * TAU;
const rim = [[0, .52], [.26, 1], [.74, 1], [1, .5]]; // chamfered section, [k, share of half depth]
for (let i = 0; i < N; i++) {
  const a = at(i), c = at(i + 1), g = TAU / N * .018;
  for (const s of BOTH) {
    const ring = (q, m, t = 0) => P(q, rim[m][0], s * (rim[m][1] * half(q) + t));
    for (let m = 0; m < 3; m++) {
      if (m === 1) continue;
      const q = [ring(a + g, m), ring(c - g, m), ring(c - g, m + 1), ring(a + g, m + 1)];
      addQuad(b, ...(s > 0 ? q.reverse() : q), jitter(b, SKIN, .07));
    }
    // Open truss band between the clad edges: recessed back, chords and lacing.
    const w = (q, k, t) => P(q, k, s * (half(q) + t));
    const back = [w(a, .26, -.6), w(c, .26, -.6), w(c, .74, -.6), w(a, .74, -.6)];
    addQuad(b, ...(s > 0 ? back.reverse() : back), shade(DARK, i % 2 ? .8 : .95));
    for (const k of [.28, .72]) addStrut(b, w(a, k, .02), w(c, k, .02), .13, TUBE);
    addStrut(b, w(a, i % 2 ? .28 : .72, 0), w(c, i % 2 ? .72 : .28, 0), .085, TUBE);
    if (i % 2 === 0) addStrut(b, w(a, .28, .02), w(a, .72, .02), .075, TUBE);
    // Light line around both edges of the open band.
    const l = [w(a + g, .31, -.5), w(c - g, .31, -.5), w(c - g, .41, -.5), w(a + g, .41, -.5)];
    addQuad(b, ...(s > 0 ? l.reverse() : l), i % 8 < 6 ? 0x8fb8c2 : 0xb9a779, GLOW);
    // Moving heads on brackets: forty to a face.
    if (i % 9 < 5) {
      const m = (a + c) / 2, p = P(m, .5, s * half(m)), q = P(m, .5, s * (half(m) + .55));
      addStrut(b, p, q, .06, DARK);
      addBox(b, q[0] - .2, q[0] + .2, q[1] - .24, q[1] + .24, q[2] - .22, q[2] + .22, 0x2f3437);
      addQuad(b, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [q[0] + x * .13, q[1] + y * .13, q[2] + s * .23]), 0xaac3c8, GLOW);
    }
  }
  // Outer and inner skins, with standing ribs and the misting pipe.
  for (const [k, m] of [[1, 3], [0, 0]]) {
    const z = q => half(q) * rim[m][1], q = [P(a, k, z(a)), P(a, k, -z(a)), P(c, k, -z(c)), P(c, k, z(c))];
    addQuad(b, ...(k ? q : q.reverse()), jitter(b, k ? SKIN : 0x8d969b, .07));
    if (i % 2 === 0) { const r = k ? 1.02 : -.02; addStrut(b, P(a, r, z(a)), P(a, r, -z(a)), .09, k ? TUBE : DARK); }
  }
  // A light line on the inner face, between the misting pipes.
  addQuad(b, P(a, -.004, -.12), P(a, -.004, .12), P(c, -.004, .12), P(c, -.004, -.12), 0x8fb8c2, GLOW);
  for (const s of BOTH) addStrut(b, P(a, -.1, s * .55), P(c, -.1, s * .55), .06, 0x9aa5a8);
  if (i % 2) for (const s of BOTH) { const p = P(a, 0, s * .55), q = P(a, -.24, s * .55); addStrut(b, p, q, .045, DARK); }
}
// Curtain nozzle bar under the crown.
const crown = P(Math.PI / 2, 0, 0)[1];
for (const s of BOTH) addStrut(b, [-9, crown - 3.1, s * .5], [9, crown - 3.1, s * .5], .13, TUBE);
for (let x = -9; x <= 9.01; x += 1.5) {
  const a = Math.acos(Math.max(-1, Math.min(1, x / 17.4))), y = P(a, 0, 0)[1];
  for (const s of BOTH) { addStrut(b, [x, crown - 3.1, s * .5], [x, y + .1, s * .5], .05, DARK); addPolyFrustum(b, { cx: x, cz: s * .5, y0: crown - 3.5, y1: crown - 3.1, r0: .13, r1: .08, sides: 6, hex: DARK }); }
}
// Lightning rod and aircraft light at the crown.
addPolyFrustum(b, { cx: 0, cz: 0, y0: 46.7, y1: 46.85, r0: .3, r1: .3, sides: 8, hex: DARK });
addPolyFrustum(b, { cx: 0, cz: 0, y0: 46.85, y1: 47, r0: .16, r1: .1, sides: 8, hex: 0xa5483c, bucket: GLOW });

// Pile-supported platform standing in the sea.
const BX = 15.5, BZ = 6;
for (let x = -14; x <= 14.01; x += 4) for (const z of [-4.7, 0, 4.7]) {
  addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 3.2, r0: .48, r1: .48, sides: 10, hex: 0x6f6a60, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: SEA - .25, y1: SEA + .45, r0: .5, r1: .5, sides: 10, hex: 0x3f4438, capTop: false });
  addBox(b, x - .75, x + .75, 3, 3.45, z - .75, z + .75, CONC, 0, { bottom: true });
}
addBox(b, -BX, BX, 3.4, DECK, -BZ, BZ, CONC, 0, { bottom: true });
for (const s of BOTH) {
  for (let x = -14.5; x < 15; x += 2.6) { // rubber fenders and rust-stained drains
    addBox(b, x - .16, x + .16, 2.7, DECK - .12, s > 0 ? BZ : -BZ - .22, s > 0 ? BZ + .22 : -BZ, 0x2c2d2c, 0, { bottom: true });
    addQuad(b, [x + 1, 3.45, s * (BZ + .012)], [x + 1.14, 3.45, s * (BZ + .012)], [x + 1.14, 4, s * (BZ + .012)], [x + 1, 4, s * (BZ + .012)], 0x7a6a55);
  }
  addQuad(b, [-BX + .3, 4.12, s * (BZ + .02)], [BX - .3, 4.12, s * (BZ + .02)], [BX - .3, 4.2, s * (BZ + .02)], [-BX + .3, 4.2, s * (BZ + .02)], 0x8fb8c2, GLOW);
}
// Saddles that cradle the ring, with raking struts to the deck.
for (const s of BOTH) {
  for (const a of [-.38, .38, -.62, .62]) {
    const q = -Math.PI / 2 + a, p = P(q, .8, s * half(q));
    addStrut(b, [p[0] * 1.02, DECK, s * 4.3], p, .24, TUBE);
    addBox(b, p[0] * 1.02 - .55, p[0] * 1.02 + .55, DECK, DECK + .22, s * 4.3 - .5, s * 4.3 + .5, DARK);
  }
  // Raking props from the ends of the deck to the flanks.
  const q = -Math.PI / 2 + s * .98, p = P(q, 1, 0);
  for (const z of BOTH) addStrut(b, [s * 14.6, DECK, z * 3.6], [p[0], p[1], z * .8], .3, TUBE);
}
for (const x of [-8.6, -4.3, 0, 4.3, 8.6]) addBox(b, x - .5, x + .5, DECK, P(-Math.PI / 2 + Math.asin(x / 19.4), .9, 0)[1] + .2, -1.5, 1.5, shade(CONC, .85));
// Pump housings, nozzle robots and flame projectors.
for (const s of BOTH) {
  for (const x of [-12.2, 12.2]) {
    addBox(b, x - 1.5, x + 1.5, DECK, DECK + 1.7, s * 4.2 - .8, s * 4.2 + .8, 0x7f8886);
    for (let k = 0; k < 6; k++) addBox(b, x - 1.3, x + 1.3, DECK + .3 + k * .2, DECK + .38 + k * .2, s * 5.0 - .04, s * 5.0 + .04, DARK, 0, { bottom: true });
    addBox(b, x - 1.6, x + 1.6, DECK + 1.7, DECK + 1.82, s * 4.2 - .9, s * 4.2 + .9, DARK);
  }
  for (let i = 0; i < 6; i++) {
    const x = -7.5 + i * 3;
    addPolyFrustum(b, { cx: x, cz: s * 5.1, y0: DECK, y1: DECK + .3, r0: .42, r1: .36, sides: 10, hex: DARK });
    addStrut(b, [x, DECK + .3, s * 5.1], [x, DECK + .75, s * 5.1], .13, TUBE);
    addStrut(b, [x, DECK + .75, s * 5.1], [x + (i % 2 ? .28 : -.28), DECK + 1.35, s * 5.25], .09, 0xb4b9ba);
  }
  handrail(b, [[-BX + .12, DECK, 0], [-BX + .12, DECK, s * (BZ - .12)], [BX - .12, DECK, s * (BZ - .12)], [BX - .12, DECK, 0]], { step: 1.9, r: .03, hex: 0x9ba3a6 });
}
// Boat ladders from the deck to the water.
for (const s of BOTH) {
  const zz = s * (BZ + .3), x = s * 10.6;
  for (const k of BOTH) addStrut(b, [x + k * .24, .4, zz], [x + k * .24, DECK + 1, zz], .035, 0xa8874a);
  for (let y = .7; y < DECK; y += .32) addStrut(b, [x - .24, y, zz], [x + .24, y, zz], .02, 0xa8874a);
}
await finishModel(b, id, { quantum: .002, fine: .8 });
