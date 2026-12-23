// Upper station and roof lookout of the Geoje cable car on the Nojasan ridge.
// Sources: the line is 1.56 km long and climbs Nojasan, 565 m; the upper station holds the boarding hall, a cafe and
// rest rooms, with a timber deck path leading on (https://www.telltrip.com/domestic-travel/geoje-panorama-cable-car/,
// https://news-wa.com/article/travel/tour-korea/2026/10/26/20261026500014).
// Estimated: the building's plan, size, heights, facade and the exact spot on the ridge. It is not in OpenStreetMap yet.
import { createLeveled, addBox, addStrut, ribbon, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, loft, wheel, stairs, rail, lampPost, facet, TAU } from './parts.mjs';

const WHITE = 0xd6d5d0, PANEL = 0xc3c5c4, CONC = 0xa9a69e, STEEL = 0x6d767b, DARK = 0x3f474c, WOOD = 0x9a7a5a, GLAZE = 0x55717d, PANE = 0x86a3ac;

/** Eight seat cabin hanging from the rope at y. `floor` shows a pale glass floor. */
function cabin(L, x, y, z, hex) {
  const P = placedL(L, { x, y: y - 5.05, z }), r = (k, h, w = 1) => [[1.25, .5], [.8, 1.02], [-.8, 1.02], [-1.25, .5], [-1.25, -.5], [-.8, -1.02], [.8, -1.02], [1.25, -.5]].map(([a, c]) => [a * k, h, c * k * w]);
  loft(P.b, r(.8, 0), r(1, .3), DARK, { top: false, bottom: true }); loft(P.b, r(1, .3), r(1.02, .85), hex, { top: false }); loft(P.b, r(1.02, .85), r(.95, 1.95), 0x33464f, { top: false, bucket: GLASS }); loft(P.b, r(.95, 1.95), r(.72, 2.25), hex);
  for (const [a, c] of [[.8, 1.02], [-.8, 1.02], [-.8, -1.02], [.8, -1.02]]) addStrut(P.d, [a * 1.03, .85, c * 1.03], [a * .96, 1.96, c * .96], .035, 0xd8d6d0);
  addStrut(P.b, [0, 2.2, 0], [0, 4.6, .35], .06, STEEL); addStrut(P.b, [0, 4.6, .35], [0, 5.05, 0], .06, STEEL); addBox(P.b, -.35, .35, 4.95, 5.15, -.12, .12, DARK);
}

export function nojasan() {
  const L = createLeveled({ seed: 31, flat: true, emissive: [1, .87, .62], matte: { rough: .68 } }), S = placedL(L, { ry: -.445 }), { b, d } = S; // local +x looks down the line
  const F = 5.4, C = 11.2, W = 8.5;
  // Concrete lower storey on the slope, with a door and louvres, and round columns under the front.
  addBox(b, -9, 6.2, -9, F - .5, -7, 7, CONC);
  for (const s of [1, -1]) { for (let k = 0; k < 4; k++) { const x = -7.4 + k * 3.4; b.pushQuad(GLASS, [x, 2.2, s * 7.03], [x + 2.3, 2.2, s * 7.03], [x + 2.3, 3.9, s * 7.03], [x, 3.9, s * 7.03], GLAZE, [0, 0, s]); for (const q of [0, 1.15, 2.3]) addBox(d, x + q - .035, x + q + .035, 2.2, 3.9, s * 7.03, s * 7.1, 0xd0d0cb); addBox(d, x - .1, x + 2.4, 2.08, 2.2, s * 7, s * 7.2, 0xc5c2b9); } for (const y of [-6, -3, 0, 1.6]) ribbon(d, [[-9, y, s * 7.02], [6.2, y, s * 7.02]], .05, 0x8c897f); }
  addBox(b, 6.2, 6.26, -2.4, .2, -1.6, .2, STEEL); for (let k = 0; k < 7; k++) addBox(d, 6.2, 6.3, 1.4 + k * .28, 1.5 + k * .28, 1.6, 5.4, STEEL);
  for (const x of [9.2, 13.2]) for (const z of [-6.4, 0, 6.4]) { lathe(b, x, z, [[.5, -13], [.5, F - .5]], CONC, { sides: 10 }); }
  for (const x of [9.2, 13.2]) addBox(b, x - .35, x + .35, F - 1.1, F - .5, -7.4, 7.4, CONC, 0, { bottom: true });
  addBox(b, -14, 15, F - .5, F, -W, W, WHITE, 0, { bottom: true });

  // Boarding hall: white frame round a glazed box, open mouth toward the line.
  const bays = 8, x0 = -13.6, x1 = 10.4, w = (x1 - x0) / bays;
  for (const s of [1, -1]) {
    b.pushQuad(GLASS, [x0, F, s * (W - .5)], [x1, F, s * (W - .5)], [x1, C, s * (W - .5)], [x0, C, s * (W - .5)], PANE, [0, 0, s]);
    for (let k = 0; k <= bays; k++) addBox(b, x0 + k * w - .1, x0 + k * w + .1, F, C, s * (W - .52), s * (W - .2), WHITE);
    for (let k = 0; k < bays; k++) for (const q of [1 / 3, 2 / 3]) addBox(d, x0 + (k + q) * w - .035, x0 + (k + q) * w + .035, F, C, s * (W - .5), s * (W - .4), DARK);
    for (const y of [F + 1.1, F + 3.6]) addBox(b, x0, x1, y - .06, y + .06, s * (W - .5), s * (W - .36), DARK, 0, { bottom: true });
    // Slanted end fin and roof band that make the side frame.
    loft(b, [[x1, F - .5, s * W], [15, F - .5, s * W], [15, F - .5, s * (W - .55)], [x1, F - .5, s * (W - .55)]], [[x1, C, s * W], [17.4, C, s * W], [17.4, C, s * (W - .55)], [x1, C, s * (W - .55)]], WHITE);
    ribbon(d, [[13.4, F, s * (W + .02)], [15.2, C, s * (W + .02)]], .05, 0x9ea19f, { across: [1, 0, 0] });
  }
  loft(b, [[-14.2, C, W + .02], [17.4, C, W + .02], [17.4, C, -W - .02], [-14.2, C, -W - .02]], [[-14.2, C + .9, W + .02], [18.1, C + .9, W + .02], [18.1, C + .9, -W - .02], [-14.2, C + .9, -W - .02]], WHITE, { top: false, bottom: true });
  const R = C + .55;
  slab(b, [[-14, -W + .2], [17.8, -W + .2], [17.8, W - .2], [-14, W - .2]], R, WOOD);
  for (const q of [[[-14, W - .2], [17.8, W - .2]], [[17.8, W - .2], [17.8, -W + .2]], [[17.8, -W + .2], [-14, -W + .2]], [[-14, -W + .2], [-14, W - .2]]]) facet(b, [[q[0][0], R, q[0][1]], [q[1][0], R, q[1][1]], [q[1][0], C + .9, q[1][1]], [q[0][0], C + .9, q[0][1]]], [q[0][0] * 1.3, R, q[0][1] * 1.3], PANEL);
  for (let k = 1; k < 24; k++) ribbon(d, [[-13.9, R + .012, -W + .2 + k * .69], [17.7, R + .012, -W + .2 + k * .69]], .03, 0x77593f, { across: [0, 0, 1] });
  // Machinery and cabins seen through the mouth: big wheel, track beam, platform edge, lights.
  for (const s of [1, -1]) { addBox(b, -8, 16, C - .75, C - .45, s * 3.1 - .18, s * 3.1 + .18, STEEL, 0, { bottom: true }); for (let k = 0; k < 14; k++) lathe(d, -6.5 + k * 1.6, s * 3.1, [[.22, C - 1.0], [.22, C - .85]], DARK, { sides: 6 }); }
  lathe(b, -8, 0, [[3.1, C - .8], [3.3, C - .72], [3.3, C - .55], [3.1, C - .45], [2.7, C - .45]], 0xb5803a, { sides: 24 }); lathe(b, -8, 0, [[2.7, C - .8], [3.1, C - .8]], 0xb5803a, { sides: 24 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; addStrut(b, [-8, C - .62, 0], [-8 + Math.cos(a) * 2.8, C - .62, Math.sin(a) * 2.8], .1, 0xb5803a); } addStrut(b, [-8, F, 0], [-8, C, 0], .4, STEEL);
  addBox(b, -6, 13.5, F, F + .18, -1.7, 1.7, CONC); for (const s of [1, -1]) addBox(b, -6, 13.5, F + .18, F + .2, s * 1.45, s * 1.68, 0xc9a23f);
  addBox(b, -13, -11.6, F, C, -5.5, 5.5, PANEL); for (const z of [-3.6, 0, 3.6]) { addBox(b, -11.6, -11.55, F + .05, F + 2.3, z - .8, z + .8, GLAZE, GLASS); }
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) addBox(b, -4 + k * 6, -.6 + k * 6, C - .12, C - .03, s * 5.6 - .12, s * 5.6 + .12, 0xffe9c0, GLOW, { bottom: true });
  rail(S, [[15.0, F, -W + .6], [15.0, F, -4.6]], { hex: 0xb9bfc2 }); rail(S, [[15.0, F, 4.6], [15.0, F, W - .6]], { hex: 0xb9bfc2 });
  const rope = (z, h = 0) => [[-8, C - .62 + h, z], [16, C - .62 + h, z], [27.5, C + .55 + h, z]];
  for (const s of [1, -1]) ribbon(b, rope(s * 3.1), .07, DARK);
  cabin(S, -3.4, C - .62, -3.1, 0xb24a3c); cabin(S, 2.6, C - .62, 3.1, 0x3f7f94); cabin(S, 10.6, C - .62, -3.1, 0xd0cfc8); cabin(S, 22, C - .02, 3.1, 0xb24a3c);
  // First support mast on the slope below.
  lathe(b, 27.5, 0, [[1.4, -19], [1.4, -13.2]], CONC, { sides: 12 }); lathe(b, 27.5, 0, [[.85, -13.2], [.5, C + 1.3]], PANEL, { sides: 12 }); addBox(b, 27.2, 27.8, C + .95, C + 1.45, -4.1, 4.1, STEEL, 0, { bottom: true });
  for (const s of [1, -1]) { addBox(b, 25.6, 29.4, C + .72, C + .95, s * 3.1 - .1, s * 3.1 + .1, STEEL, 0, { bottom: true }); for (let k = 0; k < 6; k++) wheel(d, 25.9 + k * .64, C + .66, s * 3.1, s, [[.24, -.1, DARK], [.24, .12, DARK], [0, .14, STEEL]], 8); rail(S, [[25.7, C + .95, s * 3.75], [29.3, C + .95, s * 3.75]], { h: .9, hex: 0xb9bfc2, gap: 1.8 }); }
  for (let k = 0; k < 40; k++) ribbon(d, [[28.32 - k * .008, -12.6 + k * .62, -.24], [28.32 - k * .008, -12.6 + k * .62, .24]], .05, STEEL);

  // Roof: glazed cafe with a thin sail roof, stairs core, benches, telescopes, glass balustrade.
  const K = R + 3.1; addBox(b, -13.2, -4.2, R, R + .3, -5.6, 5.6, PANEL);
  const box = [[-13.2, -5.6], [-4.2, -5.6], [-4.2, 5.6], [-13.2, 5.6]];
  box.forEach((p, i) => { const q = box[(i + 1) % 4], c = [-8.7, R, 0]; facet(b, [[p[0], R + .3, p[1]], [q[0], R + .3, q[1]], [q[0], K, q[1]], [p[0], K, p[1]]], c, i === 3 ? PANEL : PANE, i === 3 ? 0 : GLASS); const n = i % 2 ? 7 : 6; for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; addBox(k % n ? d : b, x - .06, x + .06, R, K, z - .06, z + .06, DARK); } });
  loft(b, [[-14.4, K, 6.9], [-2.2, K + .5, 6.9], [-2.2, K + .5, -6.9], [-14.4, K, -6.9]], [[-14.4, K + .3, 6.9], [-2.2, K + .75, 6.9], [-2.2, K + .75, -6.9], [-14.4, K + .3, -6.9]], WHITE, { bottom: true });
  addBox(b, -4.14, -4.06, K - .42, K - .3, -5.2, 5.2, 0xffe9c0, GLOW, { bottom: true }); addBox(b, -4.19, -4.12, R + .1, R + 2.3, -1.1, 1.1, DARK); for (const z of [-3.6, 3.6]) addBox(b, -6, -4.6, K - .25, K - .15, z - .7, z + .7, 0xffe9c0, GLOW, { bottom: true });
  const pane = pts => { for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1], n = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.6), at = (t, y) => [p[0] + (q[0] - p[0]) * t, p[1] + y, p[2] + (q[2] - p[2]) * t]; ribbon(b, [at(0, 1.18), at(1, 1.18)], .07, 0xb9bfc2); ribbon(b, [at(0, .72), at(1, .72)], .8, 0xa9c2c8, { bucket: GLASS }); for (let k = 0; k <= n; k++) addStrut(d, at(k / n, 0), at(k / n, 1.2), .035, 0xb9bfc2); } };
  pane([[-14.1, C + .9, W - .15], [18, C + .9, W - .15], [18, C + .9, -W + .15], [-5.2, C + .9, -W + .15]]); pane([[-7, C + .9, -W + .15], [-14.1, C + .9, -W + .15]]);
  for (const [x, z] of [[2, 4.6], [8, 4.6], [2, -4.6], [8, -4.6]]) { addBox(b, x - 1.1, x + 1.1, R + .4, R + .5, z - .28, z + .28, 0xa8815b, 0, { bottom: true }); for (const e of [-.85, .85]) addBox(d, x + e - .06, x + e + .06, R, R + .4, z - .22, z + .22, STEEL); }
  for (const z of [-6, 0, 6]) { addStrut(b, [16.8, R, z], [16.8, R + 1.35, z], .07, STEEL); tube(b, [[16.55, R + 1.42, z], [17.2, R + 1.5, z]], .13, 0x3d5866, { sides: 7 }); }
  loft(b, [[11.2, R, 1.6], [12.2, R, 1.6], [12.2, R, -1.6], [11.2, R, -1.6]], [[11.2, R + .55, 1.6], [12.0, R + 1.0, 1.6], [12.0, R + 1.0, -1.6], [11.2, R + .55, -1.6]], STEEL); // panorama guide desk, blank
  // Outside stairs from the deck to the roof along the north side.
  stairs(b, { x: -14, y: F, z: -W - .85, ry: -Math.PI / 2, n: 24, rise: (C + .55 - F) / 24, run: .3, w: 1.5, hex: PANEL, foot: F });
  addBox(b, -14, -5.4, F - .4, F, -W - 1.6, -W, PANEL, 0, { bottom: true }); addBox(b, -6.8, -5.4, F, C + .55, -W - 1.6, -W - .04, PANEL);
  addStrut(b, [-14, F + 1.05, -W - 1.55], [-6.8, C + 1.6, -W - 1.55], .05, 0xb9bfc2); for (let k = 0; k <= 6; k++) addStrut(d, [-14 + k * 1.2, F + k * 1.0, -W - 1.55], [-14 + k * 1.2, F + 1.05 + k * 1.06, -W - 1.55], .035, 0xb9bfc2);

  // Timber arrival deck on the ridge side, reaching the path.
  const D = [[-14, -9.8], [-14, 8.6], [-17, 10.4], [-22.5, 7], [-22.5, -5.5], [-19, -9.8]];
  slab(b, D, F, WOOD); D.forEach((p, i) => { const q = D[(i + 1) % D.length]; facet(b, [[p[0], F, p[1]], [q[0], F, q[1]], [q[0], F - 2.4, q[1]], [p[0], F - 2.4, p[1]]], [-18, 0, 0], 0x735b44); });
  for (let k = 1; k < 26; k++) { const z = -9.6 + k * .74, e = z < -5.5 ? -19 - (z + 9.8) * .814 : z > 7 ? -22.5 + (z - 7) * 1.617 : -22.5; if (z < 8.6) ribbon(d, [[-14, F + .012, z], [e, F + .012, z]], .03, 0x77593f, { across: [0, 0, 1] }); }
  rail(S, [[-14, F, 8.6], [-17, F, 10.4], [-22.5, F, 7], [-22.5, F, 2]], { hex: 0x7d644c }); rail(S, [[-22.5, F, -2], [-22.5, F, -5.5], [-19, F, -9.8], [-14, F, -9.8]], { hex: 0x7d644c });
  // Back wall of the hall with the doors to the deck, under a deep canopy.
  b.pushQuad(0, [-14, F, -W], [-14, C, -W], [-14, C, W], [-14, F, W], PANEL, [-1, 0, 0]);
  b.pushQuad(GLASS, [-14.04, F, -4], [-14.04, F + 3.2, -4], [-14.04, F + 3.2, 4], [-14.04, F, 4], GLAZE, [-1, 0, 0]); for (let k = 0; k <= 6; k++) addBox(d, -14.12, -14.02, F, F + 3.2, -4 + k * 4 / 3 - .04, -4 + k * 4 / 3 + .04, 0xd0d0cb); addBox(d, -14.12, -14.02, F + 2.3, F + 2.38, -4, 4, 0xd0d0cb);
  for (const z of [-7.5, -6.3, 5.1, 6.3]) ribbon(d, [[-14.03, F, z], [-14.03, C, z]], .05, 0x9ea19f, { across: [0, 0, 1] });
  addBox(b, -16.8, -14, F + 3.4, F + 3.65, -5, 5, WHITE, 0, { bottom: true }); for (const z of [-3, 0, 3]) addBox(b, -16, -15, F + 3.34, F + 3.4, z - .5, z + .5, 0xffe9c0, GLOW, { bottom: true, top: false });
  addBox(b, -14.2, -14.05, F + 4.1, F + 5.2, -4.5, 4.5, 0x4d7a88); // blank sign panel
  for (const [x, z] of [[-21.8, 6.2], [-20.5, -7]]) { const p = b.at([x, 0, z]); lampPost(L, p[0], p[2], 3.4, F); }
  return L;
}
