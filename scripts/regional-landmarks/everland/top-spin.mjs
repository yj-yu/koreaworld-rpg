// Double Rock Spin, the suspended top spin of 2003, over its rocky basin in Rock Ville.
import { sin, cos, WALL, LIT, GLASS, builder, groundOf, levelled, bar, lathe, pool, flat, box } from './kit.mjs';

export const id = 'everland-top-spin', lat = 37.29295, lon = 127.20197;
const g = groundOf(lat, lon);
export const HUB = 8.9, ARM = 7.2, HALF = 8.2; // pivot height, arm length, half the distance between the towers
const AT = [6, 2], TURN = -.97; // centre, and the direction of the long gondola in the satellite picture
const P = (u, y, w) => [AT[0] + u * cos(TURN) - w * sin(TURN), y, AT[1] + u * sin(TURN) + w * cos(TURN)];
const DARK = '#3b3f46', ROCK = ['#8f8a80', '#a39c8e', '#7d786f'];

const BASIN = [[-15, -8], [-8, -14.4], [1, -15.6], [9, -14], [15.4, -6], [14.4, 1.6], [8, 11], [1, 14.6], [-8, 12], [-14, 4]];

export function build() {
  const b = builder(2003), y0 = 0;
  // Basin with a painted rock edge.
  const O = BASIN;
  pool(b, O, y0 + .5, { hex: '#5fb0bd', rim: .5, rimHex: '#8f8a80', w: 1.2, depth: 7 });
  for (let i = 0; i < 46; i++) {
    const k = b.rng() * O.length, a = O[k | 0], c = O[((k | 0) + 1) % O.length], t = k % 1, s = i < 32 ? 1.04 : .6 + b.rng() * .25, x = (a[0] + (c[0] - a[0]) * t) * s, z = (a[1] + (c[1] - a[1]) * t) * s;
    if (i >= 32 && Math.hypot(x - AT[0], z - AT[1]) < 9.4) continue;
    const r = .7 + b.rng() * 1.1, h = .8 + b.rng() * 1.8;
    lathe(b, x, z, [[r, Math.min(g(x, z), y0) - 1.2], [r * .9, y0 + .5 + h * .5], [r * .35, y0 + .5 + h]], [ROCK[i % 3], ROCK[(i + 1) % 3]], { sides: 6, smooth: false });
  }
  const deck = y0 + .9;
  const D = [[-10.4, -5], [10.4, -5], [10.4, 5], [-10.4, 5]].map(([u, w]) => { const p = P(u, 0, w); return [p[0], p[2]]; });
  flat(b, D, deck, '#6b6f72'); for (let i = 0; i < 4; i++) { const a = D[i], c = D[(i + 1) % 4]; b.pushQuad(WALL, [c[0], y0 - 5, c[1]], [a[0], y0 - 5, a[1]], [a[0], deck, a[1]], [c[0], deck, c[1]], '#565a5d'); }
  // Joints between the plates of the deck.
  for (let i = 1; i < 14; i++) bar(b, P(-10.4 + 20.8 * i / 14, deck + .02, -4.9), P(-10.4 + 20.8 * i / 14, deck + .02, 4.9), .08, '#52565a', { r2: .03 });
  const hub = deck + HUB;
  for (const s of [-1, 1]) {
    for (const w of [-3.8, 3.8]) bar(b, P(s * (HALF + .9), deck, w), P(s * (HALF + .5), hub, w * .16), .42, DARK, { r2: .3 });
    for (const t of [.3, .6]) bar(b, P(s * (HALF + .8), deck + HUB * t, -3.8 * (1 - t * .84)), P(s * (HALF + .8), deck + HUB * t, 3.8 * (1 - t * .84)), .16, DARK);
    bar(b, P(s * (HALF + 1.2), hub, 0), P(s * (HALF - 1), hub, 0), .85, '#c8ccd0', { caps: true });
  }
  // Jets of the basin and the operator hut.
  for (let k = 0; k < 7; k++) { const p = P(-7.6 + k * 2.5, 0, 6.4); lathe(b, p[0], p[2], [[.22, y0 + .5], [.1, y0 + 2.2 + (k % 2)], [.24, y0 + 2.6 + (k % 2)], [.02, y0 + 2.9 + (k % 2)]], '#d9f0f2', { sides: 6, bucket: GLASS }); }
  const h = [-10.6, 9.4], hy = y0 + .4;
  box(b, h[0] - 1.5, h[0] + 1.5, hy - 5, hy + 2.8, h[1] - 1.3, h[1] + 1.3, '#7a5b46'); box(b, h[0] - 2, h[0] + 2, hy + 2.8, hy + 3.1, h[1] - 1.8, h[1] + 1.8, '#4d3a2e');
  b.pushQuad(LIT, [h[0] + 1.53, hy + 1, h[1] + 1], [h[0] + 1.53, hy + 1, h[1] - 1], [h[0] + 1.53, hy + 2.3, h[1] - 1], [h[0] + 1.53, hy + 2.3, h[1] + 1], '#e9cf96');
  return b;
}
export const site = () => ({
  id, name: '에버랜드 더블 락스핀', en: 'Everland Double Rock Spin', lat, lon, lines: true,
  footprint: [[-18, -9], [-9, -17], [1, -18], [11, -16], [18, -7], [17, 3], [10, 14], [1, 17], [-13, 14], [-17, 5]],
  pads: levelled(lat, lon, [[-21, -10], [-10, -20], [12, -20], [22, -8], [20, 5], [11, 18], [-10, 18], [-20, 6]]),
  coll: [{ pts: [[-10.4, -5], [10.4, -5], [10.4, 5], [-10.4, 5]].map(([u, w]) => { const p = P(u, 0, w); return [p[0], p[2]]; }), h: 6 }],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/top-spin.mjs, arms and gondola by movers.mjs in the same folder. The basin follows OpenStreetMap (ODbL) way 614535261 and the satellite picture (Esri World Imagery, viewed only), which shows a pale blue basin with rocks and one long purple red gondola at its east side. That this ride is the Double Rock Spin is an inference from that shape, because the map gives no name. Suspended top spin of December 2003 for 38 riders, as listed at https://coasterpedia.net/wiki/Double_Rock_Spin. Estimates: tower height, colours of the towers, rocks, jets, hut and lights. No logos or lettering.',
});
