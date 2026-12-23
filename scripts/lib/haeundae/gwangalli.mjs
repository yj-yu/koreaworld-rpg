// Gwangalli beach: the red lit greeting on the sand that faces the coast road, and straw parasols near the water.
// Letter shapes and sizes are traced by eye from a visitor photo, places from an aerial view (both reference only).
import { createLeveled, tube, GLOW } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

const { cos, sin, PI } = Math;
const RED = 0xf24e2a, RIM = 0x8a2114, K = .0104, DEEP = .14;
// Strokes in the units of the tracing: x to the right for a reader on the land side, y down, sand line near y = 218.
const BARS = [[163, 87, 183, 200], [183, 122, 210, 142], [68, 176, 86, 199], [68, 199, 183, 218],
  [230, 83, 250, 147], [230, 147, 322, 165], [350, 85, 369, 218], [322, 95, 350, 113], [322, 122, 350, 140],
  [497, 117, 583, 137], [563, 137, 583, 224], [600, 205, 711, 224], [643, 120, 664, 205], [729, 87, 750, 226], [750, 125, 778, 145],
  [1040, 90, 1062, 231], [1062, 128, 1091, 150], [1106, 123, 1126, 214], [1106, 214, 1202, 234],
  [1216, 124, 1315, 142], [1295, 142, 1315, 168], [1216, 168, 1315, 188], [1216, 188, 1235, 216], [1216, 216, 1315, 235], [1328, 95, 1355, 237]];
const RINGS = [[98, 133, 50, 31, 0, 2], [322, 219, 53, 34, 1, 2], [844, 172, 54, 34, 0, 2], [971, 176, 54, 34, 0, 2]];

export function gwangalli() {
  const L = createLeveled({ emissive: [.9, .075, .02], matte: { rough: .75, metal: .02 }, seed: 41, flat: true }), { b, d } = L;
  // u runs to the reader's right (south west along the shore), w towards the water.
  const F = frame([0, 0], [-.835, .55], [.55, .835]), X = x => (x - 707) * K, Y = (x, y) => (218 + (x - 60) * .0145 - y) * K;
  for (const [x0, y0, x1, y1] of BARS) {
    const u0 = X(x0), u1 = X(x1), v0 = Y(x0, y1), v1 = Y(x0, y0), e = .022;
    F.box(b, u0, u1, v0 < .06 ? -.7 : v0, v1, -DEEP, DEEP, RIM, 0, { bottom: RIM });
    for (const s of [-1, 1]) F.quad(b, [u0 + e, v0 + e, s * (DEEP + .012)], [u1 - e, v0 + e, s * (DEEP + .012)], [u1 - e, v1 - e, s * (DEEP + .012)], [u0 + e, v1 - e, s * (DEEP + .012)], RED, GLOW);
  }
  for (const [cx, cy, R, r, a0] of RINGS) {
    const n = a0 ? 9 : 18, at = (q, i, w) => { const a = (a0 ? 0 : -PI / 2) + (a0 ? PI : 2 * PI) * i / n; return F.at(X(cx + q * cos(a)), Y(cx, cy - q * sin(a)), w); };
    for (let i = 0; i < n; i++) {
      b.pushQuad(0, at(R, i, -DEEP), at(R, i, DEEP), at(R, i + 1, DEEP), at(R, i + 1, -DEEP), RIM); b.pushQuad(0, at(r, i, -DEEP), at(r, i + 1, -DEEP), at(r, i + 1, DEEP), at(r, i, DEEP), RIM);
      for (const s of [-1, 1]) { b.pushQuad(GLOW, at(R - 2, i, s * DEEP), at(R - 2, i + 1, s * DEEP), at(r + 2, i + 1, s * DEEP), at(r + 2, i, s * DEEP), RED); for (const [p, q] of [[R, R - 2], [r + 2, r]]) b.pushQuad(0, at(p, i, s * DEEP), at(p, i + 1, s * DEEP), at(q, i + 1, s * DEEP), at(q, i, s * DEEP), RIM); }
    }
  }
  // Comma: a disc and a tail.
  { const n = 10, p = (r, i, w) => F.at(X(418 + r * cos(i / n * 2 * PI)), Y(418, 194 + r * sin(i / n * 2 * PI)), w);
    for (let i = 0; i < n; i++) { b.pushQuad(0, p(17, i, -DEEP), p(17, i + 1, -DEEP), p(17, i + 1, DEEP), p(17, i, DEEP), RIM); for (const s of [-1, 1]) b.pushTri(GLOW, p(0, 0, s * DEEP), p(17, i, s * DEEP), p(17, i + 1, s * DEEP), RED); }
    const t = [[434, 197], [402, 222], [400, 216], [414, 204]]; for (const s of [-1, 1]) b.pushQuad(GLOW, ...t.map(([x, y]) => F.at(X(x), Y(418, y), s * DEEP)), RED); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = (k, w) => F.at(X(t[k][0]), Y(418, t[k][1]), w); b.pushQuad(0, q(i, -DEEP), q(j, -DEEP), q(j, DEEP), q(i, DEEP), RIM); } }
  // Thin post under the second letter, spikes into the sand under the raised strokes.
  F.box(b, X(245), X(250), -.5, Y(245, 165), -.03, .03, 0xc9c9c4); F.box(b, X(412), X(416), -.5, Y(412, 214), -.03, .03, 0x6a6a66);

  // Straw parasols: the four at the west end of the real row, where the game's ground is level enough. Ground offsets from the terrain model.
  [[-71, 60, -.15], [-66, 56, -.25], [-61.5, 52, -.05], [-56.5, 48, .9]].forEach(([x, z, y], k) => {
    tube(b, [[x, y - 1, z], [x, y + 2.75, z]], .055, 0x84694c, { sides: 5 });
    const n = 14, tier = (r0, y0, r1, y1, hex, q, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * 2 * PI, c = (i + 1 + off) / n * 2 * PI, j = (i * 5 + k * 3) % 4 * .03, P = (r, t, h) => [x + r * cos(t), y + h, z + r * sin(t)]; q.pushQuad(0, P(r0, a, y0 - j), P(r0, c, y0 - j), P(r1, c, y1), P(r1, a, y1), (i + k) % 3 ? hex : hex - 0x0a0a08); } };
    tier(1.38, 1.98, .74, 2.42, 0xb39a6b, b); tier(.82, 2.34, .06, 2.86, 0xbda676, b, .5); tier(1.38, 1.96, .05, 2.5, 0x6f5c3e, b);
    // Loose straw ends around both edges, ribs below.
    for (const [r, h, m] of [[1.36, 2, 40], [.8, 2.36, 24]]) for (let i = 0; i < m; i++) { const a = (i + .3 * ((i * 7) % 3)) / m * 2 * PI, e = .1 + ((i * 5 + k) % 4) * .04, w = .05; d.pushTri(0, [x + r * cos(a - w), y + h + .02, z + r * sin(a - w)], [x + r * cos(a + w), y + h + .02, z + r * sin(a + w)], [x + (r + .07) * cos(a), y + h - e, z + (r + .07) * sin(a)], i % 2 ? 0xa88f60 : 0xc4ae80); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; tube(d, [[x, y + 1.7, z], [x + .8 * cos(a), y + 2.12, z + .8 * sin(a)]], .02, 0x84694c, { sides: 3 }); }
  });

  return { L, coll: [{ pts: F.flat([[X(60), -.3], [X(1360), -.3], [X(1360), .3], [X(60), .3]]).map(p => p.map(v => +v.toFixed(1))), h: 1.4 }] };
}
