// Zigzag timber deck over the pond of Daegu Technopolis Central Park, Yuga-eup.
// Published: pond of 2013, renewed in June 2020 with a deck path over the water, an earth
// walk and a lit fountain (dailydgnews.com 80624); park of about 64,334 m2 with lighting along
// water and walks (ajunews.com 2026-03-24). Line of the deck, its three platforms and the five
// fountain heads: measured from aerial views (viewed only). Estimated: heights, rails, seats,
// lights, float shape, colours. The deck follows the terrain model, which is rougher than the
// real pond. Frame: true axes, x east, z south.
import { createLeveled, addPolyFrustum, addStrut, ribbon, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone, ramp } from './hanok.mjs';
import { rail, bench } from './site.mjs';

const WOOD = 0x9c8874, STEEL = 0x70777a, LIGHT = 0xe9dcc0;
// Terrain every 10 m, x from -58 to 52, z from -36 to 34, metres above the origin height of 49.8.
const GX = -58, GZ = -36, G = [[1.8, 2.5, 3.2, 3.8, 4.5, 4.9, 4.9, 4.2, 3, 1.7, 1.6, 2.1], [.6, 1.2, 1.8, 2.3, 2.8, 3.1, 3.3, 2.6, 1.3, .1, 0, .6], [-.6, 0, .4, .5, .6, .9, 1.4, 1.1, .1, -1.1, -1.4, -1], [-1.4, -1.2, -.9, -.9, -.6, -.1, .4, .1, -.6, -1.5, -1.8, -1.5], [-2.1, -1.9, -1.7, -1.5, -1, -.4, 0, -.1, -.6, -1.1, -1.4, -1.4], [-2.5, -2.2, -1.6, -1, -.4, .1, .2, .2, .1, 0, -.5, -.8], [-2.3, -1.5, -.5, .4, 1, 1.2, 1.2, 1.2, 1.2, 1.2, .7, .2], [-1.5, -.4, .9, 2.1, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2, 1.5]];
export const ground = (x, z) => { const u = Math.max(0, Math.min(10.99, (x - GX) / 10)), v = Math.max(0, Math.min(6.99, (z - GZ) / 10)), i = u | 0, j = v | 0, a = u - i, c = v - j; return (G[j][i] * (1 - a) + G[j][i + 1] * a) * (1 - c) + (G[j + 1][i] * (1 - a) + G[j + 1][i + 1] * a) * c; };
/** Deck walks: middle line [x, height, z] and the sides that carry a rail (1 is south). */
export const WALKS = [
  { pts: [[-28, 4.9, -34.5], [-14.5, 4.5, -30.5]] }, { pts: [[-14.5, 4.5, -30.5], [-10.9, 4.5, -29.5]], sides: [1] },
  { pts: [[-10.9, 4.5, -29.5], [-8.7, 4.1, -28.8], [-10, 3.4, -23.2], [-3.9, 3, -21.2]] },
  { pts: [[5.9, 3, -17.6], [16.1, 1.8, -14.6], [17.6, 1.2, -19.2], [24.2, .8, -17.2]] }, { pts: [[24.2, .8, -17.2], [30.4, .8, -15.1]], sides: [1] },
  { pts: [[30.4, .8, -15.1], [42.8, -1.3, -10.6]] }];
const TILT = .3;
/** Platforms: middle, half sizes, height, and rail parts in the turned frame. */
export const DECKS = [
  { x: -13.2, z: -32.1, X: 1.85, Z: 1.55, y: 4.5, rails: [[[-1.8, 1.5], [-1.8, -1.5], [1.8, -1.5], [1.8, 1.5]]] },
  { x: 1, z: -19.5, X: 5.1, Z: 3.7, y: 3, rails: [[[-5, -.85], [-5, -3.6], [5, -3.6], [5, -.95]], [[5, 1.05], [5, 3.6], [-5, 3.6], [-5, 1.05]]] },
  { x: 26.6, z: -18.4, X: 3.25, Z: 2, y: .8, rails: [[[-3.2, 1.9], [-3.2, -1.9], [3.2, -1.9], [3.2, 1.9]]] }];
const place = ({ x, z }, [u, v]) => [x + u * Math.cos(TILT) - v * Math.sin(TILT), z + u * Math.sin(TILT) + v * Math.cos(TILT)];
const FOUNTAINS = [[-15, -4.5], [2, 3], [21, 1.5], [-12, 11], [5.5, 14]];

function walk({ b, d }, pts, { w = .95, sides = [-1, 1] } = {}) {
  const n = pts.length, side = pts.map((p, i) => { const nor = (a, c) => { const l = Math.hypot(c[0] - a[0], c[2] - a[2]); return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l]; }, a = i ? nor(pts[i - 1], p) : nor(p, pts[1]), c = i < n - 1 ? nor(p, pts[i + 1]) : a, k = 1 + a[0] * c[0] + a[1] * c[1]; return [(a[0] + c[0]) / k, (a[1] + c[1]) / k]; }), P = (i, s, y = 0) => [pts[i][0] + side[i][0] * s, pts[i][1] + y, pts[i][2] + side[i][1] * s];
  for (let i = 0; i + 1 < n; i++) {
    b.pushQuad(0, P(i, -w), P(i, w), P(i + 1, w), P(i + 1, -w), WOOD, [0, 1, 0]); b.pushQuad(0, P(i, -w, -.28), P(i, w, -.28), P(i + 1, w, -.28), P(i + 1, -w, -.28), tone(WOOD, .55), [0, -1, 0]);
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]), mix = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t);
    for (const s of [-1, 1]) { b.pushQuad(0, P(i, s * w, -.28), P(i + 1, s * w, -.28), P(i + 1, s * w), P(i, s * w), tone(WOOD, .7), [side[i][0] * s, 0, side[i][1] * s]); b.pushQuad(GLOW, P(i, s * (w + .015), -.12), P(i + 1, s * (w + .015), -.12), P(i + 1, s * (w + .015), -.06), P(i, s * (w + .015), -.06), LIGHT, [side[i][0] * s, 0, side[i][1] * s]);
      for (let k = 0; k < l / 3.4; k++) { const p = mix(P(i, s * (w - .25), -.28), P(i + 1, s * (w - .25), -.28), (k + .5) / Math.ceil(l / 3.4)); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: ground(p[0], p[2]) - 1, y1: p[1], r0: .09, r1: .09, sides: 5, hex: STEEL, capTop: false }); } }
    for (let t = .5; t < l; t += .5) d.pushQuad(0, mix(P(i, -w, .006), P(i + 1, -w, .006), t / l), mix(P(i, w, .006), P(i + 1, w, .006), t / l), mix(P(i, w, .006), P(i + 1, w, .006), (t + .03) / l), mix(P(i, -w, .006), P(i + 1, -w, .006), (t + .03) / l), tone(WOOD, .6), [0, 1, 0]);
  }
  for (const s of sides) { const q = pts.map((_, i) => P(i, s * (w - .07))); rail({ pushQuad: (...a) => b.pushQuad(...a) }, q, { h: 1.1, gap: 2.6, hex: STEEL, bars: [1], r: .035 }); for (const h of [.3, .55, .8]) ribbon(d, q.map(p => [p[0], p[1] + h, p[2]]), .025, STEEL); }
}

export function technopolis() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .04 }, emissive: [1, .82, .56], seed: 46 }), { b, d } = L, rng = mulberry32(12), plat = [];
  for (const w of WALKS) walk(L, w.pts, w);
  for (const [k, D] of DECKS.entries()) {
    const { X, Z, y } = D, at = (u, v, h = y) => { const p = place(D, [u, v]); return [p[0], h, p[1]]; }, ring = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    b.pushQuad(0, ...ring.map(p => at(...p, y + .004)), tone(WOOD, 1.06), [0, 1, 0]); b.pushQuad(0, ...ring.map(p => at(...p, y - .32)), tone(WOOD, .5), [0, -1, 0]);
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4], m = at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), n = [m[0] - D.x, 0, m[2] - D.z]; b.pushQuad(0, at(...p, y - .32), at(...q, y - .32), at(...q), at(...p), tone(WOOD, .7), n); b.pushQuad(GLOW, ...[[p, -.14], [q, -.14], [q, -.07], [p, -.07]].map(([r, h]) => at(r[0] * 1.004, r[1] * 1.004, y + h)), LIGHT, n); });
    for (let v = -Z + .3; v < Z; v += .3) d.pushQuad(0, at(-X, v, y + .01), at(X, v, y + .01), at(X, v + .03, y + .01), at(-X, v + .03, y + .01), tone(WOOD, .65), [0, 1, 0]);
    for (let i = 0; i <= Math.ceil(X / 1.8); i++) for (const v of k === 1 ? [-Z + .3, 0, Z - .3] : [-Z + .3, Z - .3]) { const p = at(-X + .3 + (2 * X - .6) * i / Math.ceil(X / 1.8), v); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: ground(p[0], p[2]) - 1, y1: y - .3, r0: .12, r1: .12, sides: 5, hex: STEEL, capTop: false }); }
    for (const r of D.rails) { const q = r.map(p => at(...p)); rail(b, q, { h: 1.1, gap: 2, hex: STEEL, bars: [1], r: .035 }); for (const h of [.3, .55, .8]) ribbon(d, q.map(p => [p[0], p[1] + h, p[2]]), .025, STEEL); }
    plat.push({ pts: ring.map(p => place(D, p)), h: y });
  }
  for (const [u, v] of [[-2.6, -2.7], [2.6, -2.7], [-2.6, 2.7], [2.6, 2.7]]) { const p = place(DECKS[1], [u, v]); bench(L, p[0], p[1], 3, 1.6); }
  { const p = place(DECKS[2], [0, -1.2]); bench(L, p[0], p[1], .8, 1.6); }
  // Five fountain floats: a round float with a ring pipe, a middle nozzle and lamps.
  for (const [x, z] of FOUNTAINS) { const y = ground(x, z) + .25, at = (a, r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
    addPolyFrustum(b, { cx: x, cz: z, y0: y - .9, y1: y + .12, r0: 1.05, r1: .95, sides: 10, hex: 0x4a5053 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .12, y1: y + .75, r0: .22, r1: .09, sides: 6, hex: STEEL });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = a + Math.PI / 4; addStrut(d, at(a, .75, .28), at(c, .75, .28), .04, STEEL); addPolyFrustum(d, { cx: at(a, .75, 0)[0], cz: at(a, .75, 0)[2], y0: y + .1, y1: y + .5, r0: .05, r1: .03, sides: 5, hex: STEEL }); if (i % 2) b.pushQuad(GLOW, at(a - .16, .93, .125), at(a + .16, .93, .125), at(a + .16, .7, .13), at(a - .16, .7, .13), LIGHT, [0, 1, 0]); } }
  // Dry winter reeds at both ends of the deck.
  for (const [cx, cz] of [[-27.5, -31.8], [-23.5, -36], [-22, -30.4], [41, -13.8], [38.5, -8.8], [41.5, -7.6]]) for (let k = 0; k < 16; k++) { const u = cx + (rng() - .5) * 3, v = cz + (rng() - .5) * 2, h = .9 + rng() * .8, y = ground(u, v); (k % 3 ? d : b).pushTri(0, [u - .05, y - .2, v], [u + .05, y - .2, v + .03], [u + (rng() - .5) * .4, y + h, v + (rng() - .5) * .3], [0xa8946a, 0x97845c, 0xb5a27c][k % 3]); }
  for (const { pts } of WALKS) for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [-(q[2] - p[2]) / l, (q[0] - p[0]) / l], u = [(q[0] - p[0]) / l * .9, (q[2] - p[2]) / l * .9]; plat.push(ramp([[p[0] + n[0] - u[0], p[2] + n[1] - u[1]], [q[0] + n[0] + u[0], q[2] + n[1] + u[1]], [q[0] - n[0] + u[0], q[2] - n[1] + u[1]], [p[0] - n[0] - u[0], p[2] - n[1] - u[1]]], [p[0], p[2]], p[1], [q[0], q[2]], q[1])); }
  return { L, plat, coll: FOUNTAINS.map(([x, z]) => [x - .8, x + .8, z - .8, z + .8, .9]), poly: [[-29.5, -36.5], [-16, -34.6], [-10, -34], [-7, -29], [-7, -25], [7, -22], [15, -17], [17, -21.5], [31, -19], [44, -12.5], [43, -8.5], [15, -12.5], [4, -13.5], [-12, -21.5], [-29, -32]] };
}
