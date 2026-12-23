// Sacheon sea cable car, Daebang station on its map outline: one mouth to the sea (south-west), one to Gaksan (north-north-east).
import { createLeveled, addBox, addStrut, tube, lathe, slab, walls, edge, windowGrid, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, plate, cabin, steps, lamp } from './kit.mjs';

export const RING = [[-14.7, .2], [-27.8, 12.5], [-8, 35], [12.5, 15.9], [18.8, 23], [28.1, 14.3], [13.7, -2], [23.2, -21.5], [6.3, -30.2], [.6, -18.5], [-6, -21.9], [-21.4, -7.5]];
const DECK = [[-14.7, .2], [-27.8, 12.5], [-8, 35], [12.5, 15.9], [13.7, -2], [23.2, -21.5], [6.3, -30.2], [.6, -18.5]];
const WHITE = 0xd0cec8, GREY = 0x8b9499, DARK = 0x4b555c, SEA = 0x3d8595, CONC = 0xa9a59b, STEEL = 0xc4c8c9, FL = 10, TOP = 14.4;

export function sacheonDaebang() {
  const L = createLeveled({ seed: 8 }), { b, d } = L;
  walls(RING, (e, i) => {
    const n = Math.max(2, Math.round(e.len / 3.1)), open = i === 1 || i === 2, curtain = i === 1 || i === 7 || i === 4;
    // Lower garage level, open bays toward the sea side where the ground drops.
    if (open) { e.quad(b, 0, e.len, -10, -4.2, 0, CONC); e.quad(b, 0, e.len, -.9, 0, 0, CONC); const m = Math.round(e.len / 5); for (let k = 0; k < m; k++) { const a = e.len / m * k, c = a + e.len / m; e.quad(b, a, a + .5, -4.2, -.9, 0, CONC); e.quad(b, c - .5, c, -4.2, -.9, 0, CONC); e.quad(b, a + .5, c - .5, -4.2, -.9, -1.6, 0x565b5d); for (const y of [-3.6, -3.1, -2.6]) e.bar(d, a + .5, c - .5, y, y + .08, -.2, -.1, STEEL); } }
    else e.quad(b, 0, e.len, -10, 0, 0, CONC);
    e.bar(b, 0, e.len, -.35, .15, 0, .22, GREY);
    // Ground floor: glass lobby with piers.
    e.quad(b, 0, e.len, .15, .7, 0, DARK); e.quad(b, 0, e.len, 4.3, 5, 0, WHITE);
    for (let k = 0; k < n; k++) { const a = e.len / n * k, c = a + e.len / n, lit = (k * 5 + i * 2) % 4 === 0; e.quad(b, a, a + .25, .7, 4.3, 0, WHITE); e.quad(b, c - .25, c, .7, 4.3, 0, WHITE); e.quad(b, a + .25, c - .25, .7, 4.3, -.15, lit ? 0xf0dcb0 : 0x466372, lit ? GLOW : GLASS); e.bar(d, (a + c) / 2 - .035, (a + c) / 2 + .035, .7, 4.3, -.15, -.05, STEEL); e.bar(d, a + .25, c - .25, 3.1, 3.18, -.15, -.05, STEEL); }
    e.bar(b, 0, e.len, 4.75, 5.05, 0, .5, SEA);
    // Second level: curtain wall on the mouths, window band elsewhere.
    if (curtain) { e.quad(b, 0, e.len, 5, 5.5, 0, WHITE); e.quad(b, .3, e.len - .3, 5.5, 9.4, .02, 0x4d7282, GLASS); e.quad(b, 0, .3, 5.5, 9.4, .02, WHITE); e.quad(b, e.len - .3, e.len, 5.5, 9.4, .02, WHITE); for (let s = 1.6; s < e.len - .5; s += 1.55) e.bar(s % 3.1 > 1.5 ? b : d, s - .05, s + .05, 5.5, 9.4, .02, .2, STEEL); for (const y of [6.7, 8]) e.bar(d, .3, e.len - .3, y, y + .07, .02, .12, STEEL); }
    else windowGrid(L, e, { y0: 5, y1: 9.4, rows: 1, cols: Math.max(2, Math.round(e.len / 2.6)), wall: WHITE, spandrel: .32, pierW: .2, glass: 0x4d6877, lit: c => (c * 3 + i) % 5 === 0 });
    e.bar(b, 0, e.len, 9.4, FL + .1, 0, .3, GREY);
    if (!curtain) for (let s = 1.3; s < e.len; s += 1.3) e.bar(d, s - .012, s + .012, 5.06, 6.4, 0, .012, 0x9aa0a0);
  });
  slab(b, RING, FL, 0xa5a39c);
  // Annex terraces.
  for (const p of [[[12.6, 16], [18.7, 22.8], [27.9, 14.3], [13.9, -1.6]], [[.5, -18.6], [-6, -21.7], [-21.2, -7.4], [-14.8, .1]]]) railing(d, p.map(([x, z]) => [x, FL, z]), { h: 1.2, gap: 1.9 });
  // Glazed sides of the boarding deck.
  walls(DECK, (e, i) => {
    if (i === 1 || i === 5) { for (const [a, c] of [[0, 5], [e.len - 5, e.len]]) { e.quad(b, a, c, FL, FL + 1.3, -.1, 0x7fa3b0, GLASS); e.bar(b, a, c, FL + 1.3, FL + 1.38, -.15, -.05, STEEL); } return; }
    e.quad(b, 0, e.len, FL, FL + .7, -.1, WHITE); e.quad(b, 0, e.len, FL + .7, TOP - .3, -.12, 0x6d95a5, GLASS); e.bar(b, 0, e.len, TOP - .3, TOP, -.3, .05, STEEL);
    const n = Math.round(e.len / 2); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .08, Math.max(.08, e.len * k / n)); e.bar(k % 3 ? d : b, s - .06, s + .06, FL + .7, TOP - .3, -.12, .02, STEEL); }
    e.bar(d, 0, e.len, 12.3, 12.38, -.12, -.02, STEEL);
  });
  const wing = (F, width, len, y, rise, cabins, colors) => { // F: +z out of the mouth, origin on the mouth edge
    const h = width / 2, roof = (x, z, lift = 0) => y + rise * Math.cos(x / h * 1.35) + 2.6 * Math.max(0, (z + 14) / 20) ** 2 + .9 * ((-z) / len) ** 2 + lift;
    plate(F.b, (u, v) => { const x = -h + width * u, z = 5.5 - (len + 5.5) * v; return [x, roof(x, z), z]; }, 12, 10, 0xcdd2d2, 0xcfcac0, .35);
    for (let k = 0; k <= 14; k++) { const x = (-h + width * k / 14) * .995; tube(F.d, [5.45, -2, -9, -len * .55, -len].map(z => [x, roof(x, z, .04), z]), .04, 0xb3babb, { sides: 3 }); }
    F.b.pushQuad(0, [-h, 0, 0], [-h, 0, 0], [h, 0, 0], [h, 0, 0], STEEL);
    for (const s of [1, -1]) for (let k = 0; k < Math.floor(len / 8.5); k++) { const z = -2 - k * 8.5, x = s * (h - 2.4), t = roof(x, z) - .4; tube(F.b, [[x, FL, z], [x, FL + 3.6, z]], .26, WHITE, { sides: 8 }); for (const [p, q] of [[1.9, 2.6], [1.9, -2.6], [-2.8, 0]]) addStrut(F.b, [x, FL + 3.5, z], [x + s * p * .9, roof(x + s * p * .9, z + q) - .35, z + q], .12, WHITE); void t; }
    // Rails, carrying ropes, platform edges and lights.
    for (const s of [1, -1]) { const x = s * 3.3; addBox(F.b, x - .4, x + .4, FL + 4.45, FL + 4.95, -len + 5, .5, 0xa9b0b2, 0, { bottom: true }); addStrut(F.b, [x, FL + 4.2, -len + 4], [x, FL + 4.2, 2], .09, DARK);
      for (let k = 0; k < 12; k++) addBox(F.d, x + s * .42, x + s * .54, FL + 4.15, FL + 4.6, -1 - k * 1.3, -.5 - k * 1.3, 0x2c3134);
      for (const z of [-3, -13]) addStrut(F.b, [x, FL + 4.9, z], [x, roof(x, z) - .3, z], .1, GREY);
      for (const o of [0, .5]) tube(F.b, [[x + o, FL + 4.5 + o * .7, 0], [x + o, FL + 5 + o * .7, 9]], .04, 0x3c4348, { sides: 4 });
      addBox(F.d, s * 4.7 - .15, s * 4.7 + .15, FL + .01, FL + .03, -len + 5, -.3, 0xc9a93c);
      for (let k = 0; k < 3; k++) addBox(F.b, s * 6 - .1, s * 6 + .1, FL + 4.6, FL + 4.7, -4 - k * 6, -1.5 - k * 6, 0xffe6b8, GLOW, { bottom: true }); }
    cabins.forEach(([s, z], i) => cabin(F, { x: s * 3.3, y: FL + 4.1, z, hex: colors[i % colors.length], w: 1.1, len: 1.25 }));
    // Steel lip around the roof mouth.
    tube(F.b, Array.from({ length: 13 }, (_, k) => { const x = -h + width * k / 12; return [x, roof(x, 5.5) - .17, 5.52]; }), .2, SEA, { sides: 6 });
  };
  const A = placedL(L, { x: -17.9, z: 23.75, ry: -.849 }), B = placedL(L, { x: 14.75, z: -25.85, ry: 2.666 });
  wing(B, 21, 40, 14.9, 1.3, [[1, -4], [-1, -9], [1, -16]], [0x3f78a0, 0xb8443c, 0xcfcdc6]);
  wing(A, 33, 33, 16.4, 2.4, [[1, -3], [-1, -6.5], [1, -10], [-1, -14]], [0xb8443c, 0xcfcdc6, 0x3f78a0]);
  for (const s of [1, -1]) addStrut(b, [-4.9 + s * 3.3 * .66, FL + 4.2, 12.3 + s * 3.3 * .75], [-4.9 - s * 3.3 * .889, FL + 4.2, 12.3 - s * 3.3 * .458], .09, DARK);
  // Main entrance on the south-east side: canopy, sign, steps from the car park.
  const E = placedL(L, { x: 2.25, z: 25.45, ry: .75 }); // +z south-east
  addBox(E.b, -9, 9, 3.9, 4.25, 0, 5.5, WHITE, 0, { bottom: true }); addBox(E.b, -9.1, 9.1, 3.75, 4.4, 5.4, 5.6, SEA); addBox(E.b, -5, 5, 4.4, 5.9, 4.9, 5.05, 0xd3d1ca);
  for (const x of [-8, -2.7, 2.7, 8]) tube(E.b, [[x, -8, 4.9], [x, 3.95, 4.9]], .2, STEEL, { sides: 8 });
  addBox(E.b, -9.5, 9.5, -10, 0, 0, 6, CONC); for (let k = 0; k < 5; k++) lamp(E, -7 + k * 3.5, 3.8, 2.6, 1.1, .08, .3);
  steps(E.b, { x: 0, y: -4.2, z: 13.35, n: 28, rise: .15, run: .2625, w: 8, foot: -10, hex: 0xb6b2a7 });
  for (const s of [1, -1]) { railing(d, [E.b.at([s * 4.1, -4.2, 13.3]), E.b.at([s * 4.1, 0, 6])], { h: 1, gap: 1.8, bars: 2 }); railing(d, [E.b.at([s * 4.2, 0, 5.9]), E.b.at([s * 9.4, 0, 5.9]), E.b.at([s * 9.4, 0, .4])], { h: 1.1, gap: 1.8 }); }
  addBox(E.b, -9.6, 9.6, -11, -4.2, 13.35, 15.5, CONC); 
  // Rooftop plant on the west annex.
  for (const [x, z] of [[-13, -9], [-9.6, -12.2], [-6.2, -15.4]]) { addBox(b, x - 1.1, x + 1.1, FL, FL + 1.7, z - 1.1, z + 1.1, 0xb7bab8); lathe(d, x, z, [[.7, FL + 1.72], [.7, FL + 1.85], [.1, FL + 1.85]], 0x50575c, { sides: 10 }); }
  for (const [x, z] of [[17, 8], [20, 13], [21.5, 17]]) { lathe(d, x, z, [[.6, FL + .74], [.6, FL + .78], [0, FL + .78]], 0x9b7a55, { sides: 8 }); tube(d, [[x, FL, z], [x, FL + 2.4, z]], .04, STEEL, { sides: 4 }); lathe(d, x, z, [[1.5, FL + 2.05], [.05, FL + 2.6]], 0xc8c2b2, { sides: 8, hard: true }); }
  return L;
}
