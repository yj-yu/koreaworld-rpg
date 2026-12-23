// The Big-O show ring at the Yeosu Expo site: a steel O standing in the expo
// basin on a small drop-shaped island, with three curved rows of fountain
// nozzles in the water in front of it. Bearing, island outline and the rows
// follow aerial views. The front (+Z) faces the floating stage to the west.
// The show designer gives 45 m of height, a lighting trade report 41 m by
// 35 m. The model keeps that proportion at 45.5 m above the water (y = 1.5).
// Truss layout, ribs, colours and fittings are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(2012, [.42, .62, .7]), id = 'yeosu-expo-big-o';
const SKIN = 0x999084, TUBE = 0x827a72, DARK = 0x4a443f, CONC = 0x9a978e, ROCK = 0x6d6257, SEA = 1.5, DECK = 4.3;
const CY = 25.7, N = 64, TAU = Math.PI * 2;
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
    if (i % 8 < 4) {
      const m = (a + c) / 2, p = P(m, .5, s * half(m)), q = P(m, .5, s * (half(m) + .55));
      addStrut(b, p, q, .06, DARK);
      addBox(b, q[0] - .2, q[0] + .2, q[1] - .24, q[1] + .24, q[2] - .22, q[2] + .22, 0x2f3437);
      addQuad(b, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [q[0] + x * .13, q[1] + y * .13, q[2] + s * .23]), 0xaac3c8, GLOW);
    }
  }
  // Outer and inner skins, with standing ribs and the misting pipe.
  for (const [k, m] of [[1, 3], [0, 0]]) {
    const z = q => half(q) * rim[m][1], q = [P(a, k, z(a)), P(a, k, -z(a)), P(c, k, -z(c)), P(c, k, z(c))];
    addQuad(b, ...(k ? q : q.reverse()), jitter(b, k ? SKIN : 0x8a7a6a, .07));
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

// Drop-shaped island: round end at +X (south), tail at -X (north). Battered
// stone sides rise from the sea bed to a paved deck.
const HW = [[-29.5, 1.6], [-27, 3.4], [-22, 4.6], [-16, 5.3], [-10, 6.6], [-5, 8.7], [0, 10.4], [4, 10.8], [8, 9.9], [11.5, 7.7], [14, 4.4], [15, 1.2]];
const CZ = -1.4; // the ring stands a little west of the island's middle
const edge = [...HW.map(([x, w]) => [x, CZ + w]), ...HW.slice().reverse().map(([x, w]) => [x, CZ - w])];
const out = ([x, z], d) => { const h = Math.hypot(x, z) || 1; return [x + x / h * d, z + z / h * d]; };
const STEP = [[0, 2.2], [1.7, 1.4], [3, .7], [DECK - .3, .15]];
edge.forEach((p, i) => {
  const q = edge[(i + 1) % edge.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.4));
  for (let k = 0; k < n; k++) {
    const m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], A = m(k / n), B = m((k + 1) / n);
    for (let j = 0; j < 3; j++) {
      const v = (c, l) => { const e = out(c, STEP[l][1]); return [e[0], STEP[l][0], e[1]]; };
      addQuad(b, v(A, j), v(B, j), v(B, j + 1), v(A, j + 1), jitter(b, j ? ROCK : 0x4c4a3f, .2));
    }
  }
  // Pale kerb round the deck.
  const o = (c, d, y) => { const e = out(c, d); return [e[0], y, e[1]]; };
  addQuad(b, o(p, .3, DECK - .35), o(q, .3, DECK - .35), o(q, .3, DECK + .12), o(p, .3, DECK + .12), 0xa9a294);
  addQuad(b, o(p, .3, DECK + .12), o(q, .3, DECK + .12), o(q, -.35, DECK + .12), o(p, -.35, DECK + .12), 0xb4ad9f);
});
for (let i = 0; i + 1 < HW.length; i++) {
  const [x0, w0] = HW[i], [x1, w1] = HW[i + 1];
  for (const [a, c] of [[-1, -.4], [-.4, .4], [.4, 1]]) addQuad(b, [x0, DECK, CZ + c * w0], [x1, DECK, CZ + c * w1], [x1, DECK, CZ + a * w1], [x0, DECK, CZ + a * w0], jitter(b, a === -.4 ? 0x5b524a : 0x7f7265, .06));
}
// Saddles that cradle the ring, with raking struts to the deck.
for (const s of BOTH) for (const a of [-.38, .38, -.62, .62]) {
  const q = -Math.PI / 2 + a, p = P(q, .8, s * half(q));
  addStrut(b, [p[0] * 1.02, DECK, s * 4.3], p, .24, TUBE);
  addBox(b, p[0] * 1.02 - .55, p[0] * 1.02 + .55, DECK, DECK + .22, s * 4.3 - .5, s * 4.3 + .5, DARK);
}
for (const x of [-8.6, -4.3, 0, 4.3, 8.6]) addBox(b, x - .5, x + .5, DECK, P(-Math.PI / 2 + Math.asin(x / 19.4), .9, 0)[1] + .2, -1.5, 1.5, shade(CONC, .85));
// Raking props to the flanks.
for (const s of BOTH) { const p = P(-Math.PI / 2 + s * .9, 1, 0), x = s > 0 ? 12.6 : -16; for (const z of BOTH) addStrut(b, [x, DECK, z * 3.4], [p[0], p[1], z * .8], .3, TUBE); }
// Pump houses on the tail and nozzle robots along the front.
for (const [x, z] of [[-21, .8], [-21, -3.4], [5, -8.2]]) {
  addBox(b, x - 1.7, x + 1.7, DECK, DECK + 1.9, z - 1, z + 1, 0x8b8377);
  addBox(b, x - 1.85, x + 1.85, DECK + 1.9, DECK + 2.03, z - 1.15, z + 1.15, DARK);
  for (const s of BOTH) for (let k = 0; k < 4; k++) addQuad(b, ...(q => s > 0 ? q : q.reverse())([[x - 1.4, DECK + .4 + k * .32, z + s * 1.012], [x + 1.4, DECK + .4 + k * .32, z + s * 1.012], [x + 1.4, DECK + .56 + k * .32, z + s * 1.012], [x - 1.4, DECK + .56 + k * .32, z + s * 1.012]]), DARK);
}
for (const s of BOTH) for (let i = 0; i < 6; i++) {
  const x = -8 + i * 3.2, z = s * 6.3;
  addPolyFrustum(b, { cx: x, cz: z, y0: DECK, y1: DECK + .3, r0: .42, r1: .36, sides: 8, hex: DARK });
  addStrut(b, [x, DECK + .3, z], [x + (i % 2 ? .25 : -.25), DECK + 1.3, z + s * .15], .1, 0xa9a59c);
}
handrail(b, [...edge.map(([x, z]) => [x * .985, DECK + .1, CZ + (z - CZ) * .95]), [edge[0][0] * .985, DECK + .1, CZ + (edge[0][1] - CZ) * .95]], { step: 2.6, r: .03, rails: 2, hex: 0x8f8a82 });
// Three rows of fountain nozzles floating in the basin, world metres from the
// pivot (x east, z south) turned into the model frame.
const RY = -1.195, rc = Math.cos(RY), rs = Math.sin(RY), loc = ([x, z]) => [x * rc - z * rs, x * rs + z * rc];
for (const row of [
  [[-41, -17], [-43.3, -2], [-41.6, 14.6], [-35.7, 31.2], [-24, 45.4], [-9.7, 57], [4.5, 64.8]],
  [[-6.9, -52.7], [-15.6, -41], [-28.6, -23], [-32.6, -9], [-31.4, 7.6], [-26.2, 24], [-14.4, 38.3], [-.2, 47.8], [12.8, 57]],
  [[-6, -47], [-13.2, -31.4], [-22.7, -18.4], [-25.5, -4], [-22.7, 12.3], [-13.2, 27.7]],
]) {
  const p = row.map(loc);
  for (let i = 1; i < p.length; i++) {
    const [a, c] = [p[i - 1], p[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (const y of [1.6]) addStrut(b, [a[0], y, a[1]], [c[0], y, c[1]], .32, 0x33393d);
    for (let k = 0, n = Math.round(l / 5); k < n; k++) { const t = (k + .5) / n; addPolyFrustum(b, { cx: a[0] + (c[0] - a[0]) * t, cz: a[1] + (c[1] - a[1]) * t, y0: 1.7, y1: 2.35, r0: .3, r1: .14, sides: 6, hex: 0x59636a }); }
  }
}
await finishModel(b, id, { quantum: .004, fine: .8 });
