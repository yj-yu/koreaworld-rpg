// Taejongdae observatory on the sea cliff of Yeongdo.
// Published: three floors and 1,736 square metres of floor. Plan (a drop shape with a round end) from the OSM
// footprint (ODbL), slope from the terrain model. Estimated: floor heights, glazing, decks, colours, roof.
import { createLeveled, addBox, addPolyFrustum, lathe, ribbon, slab } from '../leveled-kit.mjs';
import { tone, doors, GLASS, GLOW } from './kit.mjs';
import { edge } from '../leveled-kit.mjs';

const WH = 0xd3d2cb, GL = 0x4c6a77, FR = 0xb4babb, ST = 0x98948a, DK = 0xb3aea2;
export const PLAN = [[-23.9, 4.6], [-23.7, 1.8], [-8.7, -6.8], [-5.3, -7.7], [-2.4, -5.1], [2.9, -12.3], [13.1, -13.6], [17.5, -11.5], [22.3, -3.5], [20.8, 6.6], [16.2, 10.7], [9.7, 12.3], [-6.2, 10.8], [-17.5, 8.1]];
export function build() {
  const L = createLeveled({ seed: 62, emissive: [1, .84, .6], matte: { rough: .7, metal: .02 }, flat: true }), { b, d } = L;
  const G = 7.6, F2 = 12, F3 = 16.2;
  // Rounded outline: spline through the plan, clockwise from the bow, with straight runs kept sparse.
  const n = PLAN.length, ring = [];
  for (let i = 0; i < n; i++) {
    const p = [i - 1, i, i + 1, i + 2].map(k => PLAN[(k + n) % n]), len = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), m = Math.max(1, Math.round(len / 3.2));
    for (let k = 0; k < m; k++) { const t = k / m; ring.push([0, 1].map(q => { const [a, b1, c, e] = p.map(v => v[q]), s = .32; const m0 = (c - a) * s, m1 = (e - b1) * s; return (2 * t ** 3 - 3 * t * t + 1) * b1 + (t ** 3 - 2 * t * t + t) * m0 + (-2 * t ** 3 + 3 * t * t) * c + (t ** 3 - t * t) * m1; })); }
  }
  const off = (r, o) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], c = r[(i + 1) % r.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] + (c[1] - a[1]) / l * o, p[1] - (c[0] - a[0]) / l * o]; });
  const each = (r, fn) => r.forEach((p, i) => fn(edge(p, r[(i + 1) % r.length], 1), i));
  const wall = (r, y0, y1, hex, bucket = 0) => each(r, e => e.quad(b, 0, e.len, y0, y1, 0, hex, bucket));
  const zone = (r, t, y, hex, down) => { const q = off(r, -t); each(r, (e, i) => { const j = (i + 1) % r.length; b.pushQuad(0, [r[i][0], y, r[i][1]], [r[j][0], y, r[j][1]], [q[j][0], y, q[j][1]], [q[i][0], y, q[i][1]], hex, [0, down ? -1 : 1, 0]); }); };
  // Glass storey with posts, a solid lower strip and a rail at hand height.
  const glazed = (r, y0, y1, { lit, solidN = null, foot = .5 }) => each(r, (e, i) => {
    e.quad(b, 0, e.len, y0, y0 + foot, .03, WH); if (solidN?.(e, i)) { e.quad(b, 0, e.len, y0 + foot, y1, .03, WH); return; }
    const on = lit?.(i); e.quad(b, 0, e.len, y0 + foot, y1, 0, on ? 0x6f7d7c : GL, on ? GLOW : GLASS);
    e.bar(b, -.06, .06, y0 + foot, y1, 0, .1, FR); e.quad(d, 0, e.len, y0 + foot + .95, y0 + foot + 1.01, .05, FR); e.quad(d, 0, e.len, y1 - .62, y1 - .56, .05, FR); if (e.len > 2) e.bar(d, e.len / 2 - .035, e.len / 2 + .035, y0 + foot, y1, 0, .07, FR);
  });
  const railed = (r, y, skip) => { each(r, (e, i) => { if (skip?.(e, i)) return; for (const h of [.35, .7]) e.quad(d, 0, e.len, y + h - .02, y + h + .02, 0, FR); e.quad(b, 0, e.len, y + 1.06, y + 1.14, 0, FR); e.quad(b, 0, .07, y, y + 1.1, 0, FR); e.quad(d, e.len / 2, e.len / 2 + .05, y, y + 1.1, 0, FR); }); };
  // Stone faced base on the slope with courses, leaning outward a little at the bottom.
  const base = off(ring, .9), foot = off(ring, 1.7);
  base.forEach((p, i) => { const j = (i + 1) % base.length; b.pushQuad(0, [foot[i][0], -19.9, foot[i][1]], [foot[j][0], -19.9, foot[j][1]], [base[j][0], 2.7, base[j][1]], [p[0], 2.7, p[1]], i % 2 ? ST : tone(ST, .97)); });
  for (let y = -11; y < 2.2; y += 1.1) { const t = (2.7 - y) / 22.6, r = off(ring, .915 + .8 * t); each(r, e => e.quad(d, 0, e.len, y, y + .07, 0, tone(ST, .8))); }
  // Lower storey towards the sea.
  const low = off(ring, -1.1); zone(base, 2.4, 2.7, DK); wall(off(base, .06), 2.35, 2.72, WH); railed(off(base, -.1), 2.7, e => e.p(e.len / 2, 0)[2] < -2);
  glazed(low, 2.7, G - .5, { lit: i => i % 5 === 1, solidN: e => e.p(e.len / 2, 0)[2] < 1.5 });
  // Main floor: deep white deck edge, glass set back behind an open walk.
  const deck = off(ring, .9); wall(deck, G - .55, G + .08, WH); zone(deck, 2.8, G - .55, tone(WH, .86), true); zone(deck, 2.4, G, DK); railed(off(deck, -.08), G + .08, e => { const p = e.p(e.len / 2, 0); return p[2] < -4 && p[0] > -7 && p[0] < 5; });
  const main = off(ring, -1.1), isDoor = i => { const e = main[i]; return e[0] > -4.5 && e[0] < 1.5 && e[1] < -3; };
  glazed(main, G, F2 - .55, { lit: i => i % 4 === 0 && !isDoor(i), foot: .45 });
  { let best = 0; main.forEach((p, i) => { const q = main[(i + 1) % main.length], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, B = main[best]; if (Math.hypot(x + .6, z + 6) < Math.hypot((B[0] + main[(best + 1) % main.length][0]) / 2 + .6, (B[1] + main[(best + 1) % main.length][1]) / 2 + 6)) best = i; }); const e = edge(main[best], main[(best + 1) % main.length], 1); doors(L, e, e.len / 2, G, { w: 2, h: 2.5, o: .12 }); }
  // Forecourt linking the entrance notch with the road.
  { const q = [[-9, -7], [-2.2, -4.8], [4.4, -12.6], [1, -14.4], [-9.4, -9.3]]; slab(b, q, G + .02, DK); q.forEach((p, i) => { const e = edge(p, q[(i + 1) % 5], -1); e.quad(b, 0, e.len, 1, G + .02, 0, ST); }); }
  // Roof deck of the main floor and the round upper storey.
  const up = off(ring, 1.2); wall(up, F2 - .55, F2 + .1, WH); zone(up, 2.8, F2 - .55, tone(WH, .86), true); slab(b, up, F2, 0xa9a59a); railed(off(up, -.1), F2 + .1);
  each(up, e => { e.quad(b, 0, e.len, F2 - .3, F2 - .18, .015, 0x5f8391); });
  const C = [9.3, -.6], R = 9.4, N = 28, circ = r => Array.from({ length: N }, (_, i) => [C[0] + Math.cos(i / N * Math.PI * 2) * r, C[1] + Math.sin(i / N * Math.PI * 2) * r]).slice();
  glazed(circ(R), F2, F3 - .5, { lit: i => i % 5 === 2, solidN: (e, i) => i > 15 && i < 19 });
  lathe(b, ...C, [[R - .1, F3 - .5], [R + 1.7, F3 - .42], [R + 1.8, F3], [R + 1.5, F3 + .25], [R - 2, F3 + .55], [0, F3 + .7]], WH, { sides: 28 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = C[0] + Math.cos(a) * (R + 1.15), z = C[1] + Math.sin(a) * (R + 1.15); addPolyFrustum(b, { cx: x, cz: z, y0: F2, y1: F3 - .4, r0: .13, r1: .13, sides: 6, hex: WH }); }
  // Lantern, mast and the stair hood at the bow side.
  lathe(b, ...C, [[3, F3 + .4], [3, F3 + 1.7], [3.4, F3 + 1.75], [3.4, F3 + 2], [0, F3 + 2.5]], WH, { sides: 16 });
  for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[C[0], F3 + 2.4, C[1]], [C[0], F3 + 6.4, C[1]]], .13, 0xa9afb0, { across: a }); for (const y of [4.6, 5.4]) ribbon(d, [[C[0] - .7, F3 + y, C[1]], [C[0] + .7, F3 + y, C[1]]], .05, 0xa9afb0);
  // Benches and coin telescopes on the decks, sea side.
  for (const [x, z] of [[-19, 5.6], [-13, 7.6], [-6, 9.4]]) { addBox(d, x - .8, x + .8, F2 + .4, F2 + .48, z - 1.6, z - 1.15, 0x8b7357, 0, { bottom: true }); for (const s of [-.6, .6]) addBox(d, x + s - .05, x + s + .05, F2, F2 + .4, z - 1.55, z - 1.2, 0x74797a); }
  for (const [x, z] of [[-21, 5.4], [-15.5, 7.6], [-9.5, 9.2], [-3, 10]]) { addPolyFrustum(d, { cx: x, cz: z, y0: F2, y1: F2 + 1.15, r0: .09, r1: .06, sides: 6, hex: 0x5c6769 }); addBox(d, x - .13, x + .13, F2 + 1.15, F2 + 1.42, z - .2, z + .3, 0x3f6f8c, 0, { bottom: true }); }
  return L;
}
