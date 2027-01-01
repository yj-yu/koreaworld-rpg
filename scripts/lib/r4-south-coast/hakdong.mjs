// Hakdong black pebble beach, Geoje: timber deck beside the shore lane, pebble sculpture, pergola, shower hut and watch stand.
// Sources: beach 1.2 km long and 50 m wide (https://www.telltrip.com/domestic-travel/geoje-hakdong-mongdol-beach/), shore lane and house
// outlines from OpenStreetMap (ODbL). Estimated: size and place of the deck, the form of the sculpture, all fittings and colours.
import { createLeveled, addBox, addStrut, ribbon, tube, edge, GLOW } from '../leveled-kit.mjs';
import { placedL, rail, lampPost, facet, TAU } from './parts.mjs';
import { blob, sector } from './shapes.mjs';

const W0 = 0x9b7f61, W1 = 0x8d7257, WD = 0x6f5946, POST = 0x7a5f48, STEEL = 0x9aa3a6, WHITE = 0xd6d3ca, STONE = [0x35383b, 0x2b2e32, 0x44474a, 0x3a3c40];
export function hakdong() {
  const R = createLeveled({ seed: 71, flat: true }), L = placedL(R, { ry: 1.166 }), { b, d } = L, Y = .4, X = 22;
  // Deck in bays with a darker edge board, three broad steps toward the pebbles.
  for (let k = 0; k < 22; k++) b.pushQuad(0, [-X + k * 2, Y, -5], [-X + k * 2, Y, 5.4], [-X + k * 2 + 2, Y, 5.4], [-X + k * 2 + 2, Y, -5], k % 2 ? W0 : W1, [0, 1, 0]);
  for (let k = 1; k < 88; k++) ribbon(d, [[-X + k * .5, Y + .004, -5], [-X + k * .5, Y + .004, 5.4]], .022, WD, { across: [1, 0, 0] });
  addBox(b, -X, X, Y - .02, Y + .01, 5.4, 5.7, WD); addBox(b, -X, X, -2.5, Y, -5.12, -5, WD); addBox(b, -X - .12, -X, -2.5, Y, -5, 5.7, WD); addBox(b, X, X + .12, -2.5, Y, -5, 5.7, WD);
  for (let k = 0; k < 3; k++) { const z = 5.7 + k * .45, y = Y - .16 * k; addBox(b, -X, X, y - .16 * (k === 2 ? 14 : 1), y - .16 * 1 + .0, z, z + .45, k % 2 ? W1 : W0); b.pushQuad(0, [-X, y - .16, z], [X, y - .16, z], [X, y + (k ? 0 : .01), z], [-X, y + (k ? 0 : .01), z], WD, [0, 0, 1]); }
  for (let k = 0; k < 3; k++) ribbon(d, [[-X, Y - .155 - .16 * k, 6.1 + k * .45], [X, Y - .155 - .16 * k, 6.1 + k * .45]], .05, 0xc9bfa8, { across: [0, 0, 1] });
  // Black pebbles washed up against the steps and left on the deck edge.
  for (let k = 0; k < 180; k++) { const x = -21.5 + 43 * R.b.rng(), s = R.b.rng() ** 1.7, z = 7.3 + s * 3.6, r = .13 + .2 * R.b.rng(); blob(k % 3 ? d : b, [x, -.02 + r * .2, z], [r, r * .45, r * .75], STONE[k % 4], { nu: 5, nv: 3, turn: k }); }
  // Sculpture: five worn pebbles balanced on a round bed of small stones.
  sector(b, 0, 0, 0, 3.6, 0, TAU, Y + .03, 0x8f8f8a, 20); sector(b, 0, 0, 3.6, 3.95, 0, TAU, Y + .045, 0xb8b3a7, 20);
  for (let k = 0; k < 46; k++) { const a = k * 2.4, r = 1.7 + 1.7 * ((k * .618) % 1); blob(k % 2 ? b : d, [Math.cos(a) * r, Y + .1, Math.sin(a) * r], [.26, .13, .19], STONE[k % 4], { nu: 5, nv: 3, turn: a }); }
  for (const [x, y, z, a, h, c, t, i] of [[0, .72, 0, 1.75, .74, 1.3, .3, 0], [.18, 1.8, .06, 1.35, .46, 1.05, 1.1, 1], [-.12, 2.64, 0, 1.02, .44, .82, .2, 2], [.1, 3.38, .04, .74, .35, .6, .9, 3], [0, 3.98, 0, .47, .29, .42, .1, 1]]) { blob(b, [x, Y + y, z], [a, h, c], STONE[i], { nu: 16, nv: 9, turn: t, wob: .05, seed: i, shade: 0x232528 }); }
  // Pergola with slats and benches at the south end.
  const px = [-19.5, -15.5, -11.5, -7.5];
  for (const x of px) { for (const z of [-3.8, .2]) { addBox(b, x - .1, x + .1, Y, 3.05, z - .1, z + .1, POST); addBox(d, x - .17, x + .17, Y, Y + .22, z - .17, z + .17, STEEL); for (const s of [1, -1]) if (Math.abs(x + s * .6 + 13.5) < 6) addStrut(d, [x, 2.4, z], [x + s * .6, 3, z], .045, POST); } addBox(b, x - .07, x + .07, 3.2, 3.4, -4.5, .9, POST, 0, { bottom: true }); }
  for (const z of [-3.8, .2]) addBox(b, -20.2, -6.8, 3.02, 3.22, z - .07, z + .07, POST, 0, { bottom: true });
  for (let k = 0; k <= 24; k++) addBox(b, -20.2 + k * .55, -20.1 + k * .55, 3.4, 3.52, -4.6, 1, k % 2 ? 0x967a5e : W0, 0, { bottom: true });
  const bench = (x, z, w) => { for (let k = 0; k < 4; k++) addBox(b, x - w / 2, x + w / 2, Y + .42, Y + .47, z - .24 + k * .125, z - .14 + k * .125, W0, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, x + s * w * .4 - .05, x + s * w * .4 + .05, Y, Y + .42, z - .2, z + .22, 0x5e676b); };
  for (const x of [-17.5, -13.5, -9.5]) bench(x, -3.2, 2.4); for (const x of [-9, 8, 14]) bench(x, 3.6, 2.2);
  // Shower and changing hut: board walls, two doors, high windows, sloping roof.
  const h0 = [[10, -4.8], [20, -4.8], [20, -1], [10, -1]], top = z => 3.35 - (z + 4.8) * .11;
  for (let i = 0; i < 4; i++) {
    const e = edge(h0[i], h0[(i + 1) % 4], 1), za = h0[i][1], zb = h0[(i + 1) % 4][1];
    b.pushQuad(0, e.p(0, Y, 0), e.p(e.len, Y, 0), e.p(e.len, Y + top(zb) - .35, 0), e.p(0, Y + top(za) - .35, 0), i % 2 ? 0xa58a6c : 0xad9273, [e.dz, 0, -e.dx]);
    e.quad(b, 0, e.len, Y, Y + .3, .03, 0x9b978d);
    for (let s = .25; s < e.len; s += .25) e.quad(d, s - .012, s + .012, Y + .3, Y + (i === 0 ? 2.95 : 2.5), .008, 0x84694f);
    if (i === 2) { for (const [s, c] of [[2, 0x58747e], [6.8, 0x9b5f4e]]) { e.bar(b, s, s + 1.1, Y, Y + 2.15, 0, .05, 0xcfcbc0); e.quad(b, s + .08, s + 1.02, Y, Y + 2.07, .06, c); e.bar(d, s + .86, s + .9, Y + .95, Y + 1.25, .06, .12, STEEL); e.bar(d, s + .3, s + .8, Y + 1.5, Y + 1.8, .06, .075, WHITE); } for (const s of [3.8, 5, 8.4]) { e.bar(b, s, s + .9, Y + 1.7, Y + 2.2, 0, .05, 0xcfcbc0); e.quad(b, s + .07, s + .83, Y + 1.76, Y + 2.14, .06, 0xf0dcae, GLOW); } }
  }
  const rf = (x, y, z) => [x, Y + y + top(z) - .35, z]; for (const [y, n] of [[.18, 1], [.02, -1]]) b.pushQuad(0, rf(9.5, y, -5.2), rf(20.5, y, -5.2), rf(20.5, y, -.2), rf(9.5, y, -.2), n > 0 ? 0x737b7c : 0xb2a48d, [0, n, 0]);
  for (const [p, q, n] of [[[9.5, -5.2], [20.5, -5.2], [0, 0, -1]], [[20.5, -5.2], [20.5, -.2], [1, 0, 0]], [[20.5, -.2], [9.5, -.2], [0, 0, 1]], [[9.5, -.2], [9.5, -5.2], [-1, 0, 0]]]) b.pushQuad(0, rf(p[0], .02, p[1]), rf(q[0], .02, q[1]), rf(q[0], .18, q[1]), rf(p[0], .18, p[1]), 0x5f6768, n);
  // Foot wash: low stone trough with four taps.
  addBox(b, 11, 17, Y, Y + .28, .4, 1.2, 0xa9a59b); addBox(b, 11, 17, Y, Y + 1, .1, .4, 0xb8b4a9); for (let k = 0; k < 5; k++) { const x = 11.8 + k * 1.1; addStrut(d, [x, Y + .82, .4], [x, Y + .82, .66], .025, STEEL); addStrut(d, [x, Y + .82, .66], [x, Y + .72, .66], .025, STEEL); }
  // Watch stand with ladder, seat and sun roof.
  for (const [x, z] of [[-6, 2.4], [-4.4, 2.4], [-6, 4], [-4.4, 4]]) addStrut(b, [x + (x < -5 ? -.25 : .25), Y, z + (z < 3 ? -.2 : .2)], [x, Y + 4.1, z], .06, WHITE);
  addBox(b, -6.15, -4.25, Y + 1.95, Y + 2.05, 2.25, 4.15, W0, 0, { bottom: true }); addBox(b, -5.6, -4.8, Y + 2.05, Y + 2.5, 2.7, 3.2, 0xc4623f); addBox(b, -5.6, -4.8, Y + 2.5, Y + 3, 2.7, 2.78, 0xc4623f);
  facet(b, [[-6.4, Y + 4.1, 2], [-4, Y + 4.1, 2], [-5.2, Y + 4.7, 3.2]], [-5.2, 0, 3.2], 0xc4623f); facet(b, [[-4, Y + 4.1, 4.4], [-6.4, Y + 4.1, 4.4], [-5.2, Y + 4.7, 3.2]], [-5.2, 0, 3.2], 0xc4623f); facet(b, [[-4, Y + 4.1, 2], [-4, Y + 4.1, 4.4], [-5.2, Y + 4.7, 3.2]], [-5.2, 0, 3.2], 0xd6d3ca); facet(b, [[-6.4, Y + 4.1, 2], [-6.4, Y + 4.1, 4.4], [-5.2, Y + 4.7, 3.2]], [-5.2, 0, 3.2], 0xd6d3ca);
  for (let k = 1; k < 6; k++) addStrut(d, [-6.2, Y + k * .36, 2.32], [-4.2, Y + k * .36, 2.32], .025, STEEL); rail({ b: d, d }, [[-6.1, Y + 2.05, 4.1], [-4.3, Y + 2.05, 4.1]], { h: .8, gap: 1.8, hex: WHITE });
  // Life ring post, map board, rope rail on the lane side.
  addBox(b, 5.4, 5.5, Y, Y + 1.9, -4.6, -4.5, POST); addBox(b, 7.9, 8, Y, Y + 1.9, -4.6, -4.5, POST); addBox(b, 5.3, 8.1, Y + .8, Y + 2.1, -4.62, -4.54, 0x4d6a70, 0, { bottom: true }); addBox(d, 5.45, 7.95, Y + .9, Y + 2, -4.54, -4.52, 0xd2cfc4); addBox(d, 5.6, 6.7, Y + 1, Y + 1.9, -4.52, -4.51, 0x8fa9a5); addBox(b, 5.2, 8.2, Y + 2.1, Y + 2.18, -4.8, -4.3, POST, 0, { bottom: true });
  addBox(b, 21, 21.12, Y, Y + 1.8, 3, 3.12, WHITE); tube(b, Array.from({ length: 10 }, (_, i) => [21.06 + Math.cos(i / 10 * TAU) * .32, Y + 1.35 + Math.sin(i / 10 * TAU) * .32, 3.2]), .07, 0xc4623f, { sides: 5, closed: true });
  for (const [a, c] of [[-21.8, -7], [-5, 5], [9, 21.8]]) { const n = Math.round((c - a) / 2); for (let k = 0; k <= n; k++) { const x = a + (c - a) * k / n; addBox(b, x - .06, x + .06, Y, Y + .95, -4.96, -4.84, POST); if (k < n) for (const h of [.5, .85]) ribbon(b, [0, .5, 1].map(t => [x + (c - a) / n * t, Y + h - (t === .5 ? .07 : 0), -4.9]), .045, 0xc4b89c); } }
  for (const x of [-21, -6.2, 6.8, 21]) lampPost(L, x, -4.2, 3.8, Y);
  return R;
}
