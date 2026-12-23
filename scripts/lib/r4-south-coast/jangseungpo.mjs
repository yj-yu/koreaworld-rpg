// Jangseungpo harbour, Geoje: excursion boat terminal on the shore road.
// Sources: address and position of the camellia island terminal, 56-22 Jangseungpo-ro (https://info.koreacharts.com/tour/2756617/contents.html);
// ground plan 8 x 23 m and height 5.5 m from OpenStreetMap (ODbL), taken to be the terminal.
// Aerial views show one flat green roof over the whole plan with a pale stair head. Estimated: facade and storeys.
import { createLeveled, addBox, addStrut, tube, slab, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, TAU } from './parts.mjs';

const WHITE = 0xd6d4cd, BLUE = 0x3f6f8f, RED = 0xb4483f, STEEL = 0xaab2b5, CONC = 0xb0aca1, DARK = 0x3e494f, PANE = 0x55707c;

export function jangseungpo() {
  const R = createLeveled({ seed: 72, flat: true }), L = placedL(R, { x: -6.4, z: -1.45, ry: .061 }), { b, d } = L;
  const X = 4, Z = 11.5, ring = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], up = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
  // Ground floor: glazed waiting hall toward the water, offices behind. Edge 1 looks east, edge 2 looks at the quay.
  walls(ring, (e, i) => {
    const n = i % 2 ? 7 : 2, w = e.len / n; e.quad(b, 0, e.len, -3, .4, .06, CONC); e.quad(b, 0, e.len, 2.95, 3.6, 0, WHITE);
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, s = a + .22, t = c - .22, hall = i === 2 || i === 1 && k > 2 || i === 3 && k < 4, door = i === 2 && k === 0 || i === 1 && k === 5, lo = hall ? .4 : 1.2, lit = hall && (k + i) % 2 === 0;
      e.quad(b, a, s, .4, 2.95, 0, WHITE); e.quad(b, t, c, .4, 2.95, 0, WHITE); if (!hall) e.quad(b, s, t, .4, lo, 0, WHITE);
      e.quad(b, s, t, lo, 2.95, -.16, lit ? 0xf1ddb2 : PANE, lit ? GLOW : GLASS); e.bar(b, s, t, lo - .05, lo + .04, -.16, .05, STEEL);
      for (const m of hall ? [.33, .67] : [.5]) e.bar(d, s + (t - s) * m - .03, s + (t - s) * m + .03, lo, 2.95, -.16, -.07, STEEL); e.bar(d, s, t, 2.3, 2.36, -.16, -.07, STEEL);
      if (door) { e.bar(b, s + (t - s) * .33, s + (t - s) * .67, .02, 2.36, -.1, .03, BLUE); e.quad(b, s + (t - s) * .36, s + (t - s) * .64, .15, 2.26, .04, 0x6d8792); for (const o of [.48, .52]) e.bar(d, s + (t - s) * o - .02, s + (t - s) * o + .02, .9, 1.5, .04, .1, STEEL); }
      if (i === 1 && (k === 3 || k === 4)) { e.bar(b, s + .5, t - .5, 1.05, 1.13, -.1, .35, WHITE); e.bar(d, s + .5, t - .5, 2.05, 2.28, -.1, .02, BLUE); } // ticket counters
    }
    e.bar(b, 0, e.len, 3.32, 3.62, 0, .14, BLUE);
  });
  slab(b, ring, 3.62, 0xa3a49e);
  walls(up, (e, i) => {
    const n = i % 2 ? 7 : 2, w = e.len / n;
    for (let k = 0; k < n; k++) { const s = k * w + .35, t = (k + 1) * w - .35, lit = i === 1 && k % 4 === 2; e.quad(b, k * w, s, 3.62, 6.1, 0, WHITE); e.quad(b, t, (k + 1) * w, 3.62, 6.1, 0, WHITE); e.quad(b, s, t, 3.62, 4.45, 0, WHITE); e.quad(b, s, t, 5.7, 6.1, 0, WHITE); e.quad(b, s, t, 4.45, 5.7, -.14, lit ? 0xf1ddb2 : PANE, lit ? GLOW : GLASS); e.bar(b, s - .05, t + .05, 4.37, 4.45, -.14, .07, STEEL); for (const m of [.33, .67]) e.bar(d, s + (t - s) * m - .03, s + (t - s) * m + .03, 4.45, 5.7, -.14, -.06, STEEL); }
  });
  addBox(b, -X - .55, X + .9, 6.1, 6.38, -Z - .45, Z + .45, 0xcbc9c1, 0, { bottom: true }); addBox(b, -X - .56, X + .91, 6.16, 6.26, -Z - .46, Z + .46, BLUE);
  slab(b, [[-X - .3, -Z - .2], [X + .65, -Z - .2], [X + .65, Z + .2], [-X - .3, Z + .2]], 6.4, 0x5f9f8c); addBox(b, -1, 2, 6.38, 8.7, -2.2, 2.2, WHITE); addBox(b, -1.2, 2.2, 8.7, 8.85, -2.4, 2.4, 0xcbc9c1, 0, { bottom: true }); addBox(d, 2, 2.05, 6.42, 8.4, -1.3, -.3, 0x6d8792);

  for (const [x, z] of [[-2, -9], [.6, -9], [-2, -5]]) { addBox(b, x - .5, x + .5, 6.38, 7.1, z - .35, z + .35, 0xb6b9b6); tube(d, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i / 8 * TAU) * .28, 6.75 + Math.sin(i / 8 * TAU) * .28, z + .37]), .02, DARK, { sides: 3, closed: true }); }
  // A red camellia, flower of the island the boats serve.
  addBox(b, -2.9, 2.9, 2.95, 4.6, Z + .15, Z + .28, WHITE, 0, { bottom: true });
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .3, c = [-2 + Math.cos(a) * .3, 3.8 + Math.sin(a) * .3]; for (let j = 0; j < 7; j++) { const q = m => [c[0] + Math.cos(m / 7 * TAU) * .29, c[1] + Math.sin(m / 7 * TAU) * .29, Z + .295 + k * .004]; b.pushTri(0, [c[0], c[1], Z + .33 + k * .004], q(j), q(j + 1), RED, [0, 0, 1]); } }
  addBox(b, -2.16, -1.84, 3.64, 3.96, Z + .3, Z + .4, 0xd3a94f); addBox(b, -1.1, 2.5, 3.7, 3.9, Z + .28, Z + .31, BLUE); addBox(b, -1.1, 1.6, 3.35, 3.47, Z + .28, Z + .31, 0x8b9496);
  addBox(b, X, X + 2.3, 3, 3.16, -1, 10.5, WHITE, 0, { bottom: true }); for (const z of [-.6, 4.7, 10.1]) addStrut(b, [X + 2.1, -2, z], [X + 2.1, 3, z], .07, STEEL);
  for (const z of [1, 7.5]) { addBox(b, X + .3, X + .8, .42, .48, z - 1, z + 1, 0x9b7f61, 0, { bottom: true }); addBox(d, X + .4, X + .7, 0, .42, z - .8, z - .7, DARK); addBox(d, X + .4, X + .7, 0, .42, z + .7, z + .8, DARK); }
  return R;
}
