// The Okgye, the brook between the market street and the houses of Seonbichon, Yeongju, with its two footbridges.
// Line of the water: OpenStreetMap (ODbL), checked against the guide map of the city's barrier-free leaflet (www.yeongju.go.kr/open_content/tour/
// page.do?mnu_uid=11915, for reference only), which also names and places the bridges: Okgye 1 bridge by the Jukgyeru pavilion, Okgye bridge at the way in.
// ESTIMATED: depth and width of the water, stones along it, the look and height of both bridges (timber decks with rails).
// The bed itself is cut into the ground by public/nature/sosu-ground.js. Metres of the place: x east, z south of 36.9275 N, 128.5822 E.
import { createLeveled, addBox } from '../leveled-kit.mjs';
import { site, solids as made, ramp } from '../yeongju-houses.mjs';
import { LINE } from '../../../public/nature/sosu-ground.js';

export const S = site('ok', 5, 0);
const { hypot, min, max, round } = Math, STEP = 2.5, HALF = 1.75;
/** Runs of open water between the culverts: [[x, z, height of the water], ...] down the stream */
export const RUNS = [[-112, 88], [99, 165]].map(([z0, z1]) => {
  const P = []; for (let i = 1; i < LINE.length; i++) { const [a, b] = LINE[i - 1], [c, e] = LINE[i], n = max(1, round(hypot(c - a, e - b) / STEP)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const q = [a + (c - a) * k / n, b + (e - b) * k / n]; if (q[1] >= z0 && q[1] <= z1) P.push(q); } }
  const N = P.map((q, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  let y = -1e9; const W = P.map((q, i) => max(...[-1, -.5, 0, .5, 1].map(k => S.y(q[0] + N[i][0] * k * HALF, q[1] + N[i][1] * k * HALF))));
  // the ends lie under the road: the water goes on level into the mouth
  const bed = P.map(q => S.y(...q)), lo = [...bed]; for (let i = 1; i < lo.length; i++) lo[i] = min(lo[i], lo[i - 1] + .001); for (let i = lo.length - 2; i >= 0; i--) if (bed[i] > lo[i + 1] + 1.2) lo[i] = lo[i + 1];
  const open = W.map((w, i) => w < lo[i] + .8), out = []; for (let i = P.length - 1; i >= 0; i--) { y = max(y, open[i] ? W[i] + .16 : -1e9); out.unshift([...P[i], y, ...N[i]]); }
  return out.filter(q => q[2] > -1e8);
});
/** Bridges: middle, direction, length, width, rise of the middle over the straight line between the banks */
export const BRIDGES = [{ name: 'Okgye 1', x: -21.6, z: -5.8, ux: 1, uz: .02, l: 25, w: 2.2, rise: .75 }, { name: 'Okgye', x: -39.9, z: 77.6, ux: .974, uz: .227, l: 25, w: 4.4, rise: .25 }];
const X = x => x - S.ox, Z = z => z - S.oz;

export function build() {
  const L = createLeveled({ seed: 5, matte: { rough: .9, metal: 0 }, glass: { rough: .14, metal: .2 } }), { b, d } = L; L.solid = [];
  const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(77), tint = (hex, k) => [16, 8, 0].reduce((a, s) => a | min(255, round((hex >> s & 255) * k)) << s, 0);
  for (const R of RUNS) {
    R.forEach((q, i) => { if (!i) return; const p = R[i - 1], e = [p, q].map(([x, z, y, nx, nz]) => k => [X(x + nx * k), y, Z(z + nz * k)]), w = HALF + .25;
      for (const [k, m, hex] of [[-w, -.6, 0x4d5f57], [-.6, .6, 0x3f5552], [.6, w, 0x4a5c55]]) b.pushQuad(1, e[0](k), e[1](k), e[1](m), e[0](m), hex, [0, 1, 0]); });
    // field stones along both edges
    for (const side of [-1, 1]) for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], n = 2; for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, y = max(p[2], q[2]), nx = p[3], nz = p[4], o = side * (HALF + .3 + rnd() * .25), a = .5 + rnd() * .25, w = .26 + rnd() * .16, h = .16 + rnd() * .3, ux = -nz, uz = nx, hex = tint(0x746e64, .8 + rnd() * .35);
      const at = (s, u, v) => [X(x + nx * (o + u * w) + ux * s * a), v, Z(z + nz * (o + u * w) + uz * s * a)], A = [[-1, -1], [1, -1], [1, 1], [-1, 1]], T = A.map(([s, u]) => at(s * .72, u * .7, y + h)), B = A.map(([s, u]) => at(s, u, y - .45));
      b.pushQuad(0, ...T, hex, [0, 1, 0]); for (const j of [0, 1, 2, 3]) { const m = (j + 1) % 4, [s, u] = [[0, -1], [1, 0], [0, 1], [-1, 0]][j]; (j === 0 || j === 2 ? b : d).pushQuad(0, B[j], B[m], T[m], T[j], tint(hex, .86), [nx * u + ux * s, .3, nz * u + uz * s]); } } }
  }
  // stone mouths of the culverts, looking along the water
  for (const [r, i] of [[0, 0], [0, -1], [1, 0]]) { const R = RUNS[r], [x, z, y, nx, nz] = R.at(i), g = S.y(x, z), top = max(y + 1.7, min(g + .3, y + 3)), o = i ? -1 : 1, ux = -nz * o, uz = nx * o, at = (k, v, f = 0) => [X(x + nx * k - ux * f), v, Z(z + nz * k - uz * f)], q = (a, c, u, v, hex, f = 0) => b.pushQuad(0, at(a, u, f), at(c, u, f), at(c, v, f), at(a, v, f), hex, [-ux, 0, -uz]);
    q(-4.2, -1.5, y - .8, top, 0x857e72); q(1.5, 4.2, y - .8, top, 0x857e72); q(-1.5, 1.5, y + 1.15, top, 0x90897c); q(-1.5, 1.5, y - .8, y + 1.15, 0x15191a, -.4); b.pushQuad(0, at(-4.3, top, .1), at(4.3, top, .1), at(4.3, top, -.6), at(-4.3, top, -.6), 0x9c958a, [0, 1, 0]);
    L.solid.push([[at(-4.2, 0, .1), at(4.2, 0, .1), at(4.2, 0, -.4), at(-4.2, 0, -.4)].map(p => [p[0], y - 1, p[2]]), top - y + 1]); }
  // the two bridges: beams on two trestles, planks, a rail on each side
  const WOOD = 0x7a5f45;
  for (const B of BRIDGES) {
    const l = hypot(B.ux, B.uz), ux = B.ux / l, uz = B.uz / l, h = B.l / 2, at = (s, t) => [B.x + ux * s - uz * t, B.z + uz * s + ux * t], ends = [-h, h].map(s => S.y(...at(s, 0)) + .08), line = s => ends[0] + (ends[1] - ends[0]) * (s + h) / B.l, Y = s => line(s) + B.rise * (Math.abs(s) < 4 ? 1 : (h - Math.abs(s)) / (h - 4)), K = [-h, -4, 4, h], P = (s, t, y) => { const [x, z] = at(s, t); return [X(x), y, Z(z)]; }, w = B.w / 2;
    for (let i = 1; i < 4; i++) { const [a, c] = [K[i - 1], K[i]]; (L.floors ??= []).push(ramp(P(a, 0, 0).filter((_, j) => j !== 1), P(c, 0, 0).filter((_, j) => j !== 1), B.w, Y(a), Y(c)));
      b.pushQuad(0, P(a, -w, Y(a)), P(c, -w, Y(c)), P(c, w, Y(c)), P(a, w, Y(a)), WOOD, [0, 1, 0]); b.pushQuad(0, P(a, -w, Y(a) - .32), P(c, -w, Y(c) - .32), P(c, w, Y(c) - .32), P(a, w, Y(a) - .32), 0x4b3a2c, [0, -1, 0]);
      for (const t of [-w, w]) { b.pushQuad(0, P(a, t, Y(a) - .32), P(c, t, Y(c) - .32), P(c, t, Y(c)), P(a, t, Y(a)), 0x644d38, [-uz * Math.sign(t), 0, ux * Math.sign(t)]);
        for (const [y0, y1] of [[.5, .58], [.95, 1.05]]) for (const o of [-.05, .05]) b.pushQuad(0, P(a, t * .96 + o, Y(a) + y0), P(c, t * .96 + o, Y(c) + y0), P(c, t * .96 + o, Y(c) + y1), P(a, t * .96 + o, Y(a) + y1), 0x6d543d, [-uz * Math.sign(o), 0, ux * Math.sign(o)]);
        const n = i === 2 ? 2 : 3; for (let k = 0; k < n; k++) { const s = a + (c - a) * k / n, e = a + (c - a) * (k + 1) / n, q = [[s, -.08], [e, -.08], [e, .08], [s, .08]].map(([m, o]) => P(m, t * .96 + o, 0)); (L.walls ??= []).push([q, max(Y(s), Y(e)) + 1.05]); } } }
    for (let s = -h + .3; s < h; s += .6) d.pushQuad(0, P(s, -w, Y(s) + .012), P(s + .05, -w, Y(s + .05) + .012), P(s + .05, w, Y(s + .05) + .012), P(s, w, Y(s) + .012), 0x56432f, [0, 1, 0]);
    for (let k = 0; k <= 8; k++) { const s = -h + .1 + (B.l - .2) * k / 8; for (const t of [-w, w]) { const p = P(s, t * .96, 0); addBox(b, p[0] - .06, p[0] + .06, Y(s) - .1, Y(s) + 1.12, p[2] - .06, p[2] + .06, 0x5f4833); } }
    for (const s of [-3.6, 3.6]) { for (const t of [-w * .75, w * .75]) { const p = P(s, t, 0), g = S.y(...at(s, t)); addBox(b, p[0] - .14, p[0] + .14, g - .6, Y(s) - .3, p[2] - .14, p[2] + .14, 0x5f4833); } }
  }
  L.fineMargin = 25; // plain from the academy, 200 m away
  return L;
}
// the rails are solid only over their own deck: somebody down in the bed walks under the bridge
export const solids = () => { const s = made(build()); for (const c of s.coll) if (c.h > -90) { const m = c.pts.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); if (BRIDGES.some(B => hypot(m[0] + S.ox - B.x, m[1] + S.oz - B.z) < B.l / 2 + .2 && Math.abs(c.pts[1][0] - c.pts[0][0]) + Math.abs(c.pts[1][1] - c.pts[0][1]) > .5) && s.plat.length && !c.low) c.low = +(c.h - 1.5).toFixed(2); } return s; };
/** Nothing of the map is taken away here: a spot in the water */
export const EDGE = [[-25, -9], [-18, -9], [-18, -2], [-25, -2]];
