// Seoseokdae and Ipseokdae on Mudeungsan, Gwangju: two cliffs of standing stone columns. The elevation model lays both down to an even slope. Pure functions
//   on world metres: korea-stream.js calls paint() for the terrain tile, mudeung-columns.js builds the columns on the same lines, so the two always fit.
// Sources: cliff lines and bare rock OpenStreetMap (ODbL); heights in front and behind from the game's elevation tiles, checked with Copernicus GLO-30 and by
//   eye with satellite pictures (none stored). ESTIMATED: that the whole rise stands upright at the mapped line, so the height of the columns too.
import { hash } from './kit.js';
const { min, max, floor, round } = Math;
export const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (L, a) => { if (a <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (a <= L[i][0]) { const [p, q] = [L[i - 1], L[i]]; return p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0] || 1); } return L.at(-1)[1]; };
// edge: the mapped cliff line as [metres along, metres uphill]; rim and foot: [metres along, height]
export const SITES = [
  { // looks west, along = south, uphill = east
    k: 'seoseokdae', x: 2108, z: 271332.7, r: 55, at: (a, v) => [v, a], to: (x, z) => [z, x],
    edge: [[-39.9, -22], [-36.9, -18.2], [-33.8, -18.2], [-31.4, -15.3], [-31.1, -11.2], [-27.1, -10.4], [-27, -7.7], [-25, -5], [-20.3, -5.3], [-19.3, -4], [-19.1, -1], [-18.3, 2.9], [-14.1, 6.3], [-9.7, 6.2], [-5.6, 2.4], [-2.7, 4.2], [.3, 3.6], [3.1, 4.4], [5.3, 5.9], [8, 5.2], [9.4, 7.6], [11.7, 5], [13.4, 8.7], [17.7, 7.3], [20.1, 8.7], [24.4, 10.2], [29.2, 9], [32.6, 10], [34.8, 7.6], [38.3, 4], [40.2, 5.2], [44.5, 1.9], [46.4, -.4]],
    rim: [[-40, 1072], [0, 1075], [47, 1070]], foot: [[-40, 1060], [0, 1055.5], [47, 1052.5]], gaps: .06,
  },
  { // looks south, along = east, uphill = north
    k: 'ipseokdae', x: 2141.5, z: 271701, r: 32, at: (a, v) => [a, -v], to: (x, z) => [x, -z],
    edge: [[-24.8, -1], [-21.8, -1.3], [-20.5, -3.1], [-17, -2.8], [-15, -4.5], [-13.3, -3.2], [-11.3, -2.6], [-11.2, 1.5], [-9.7, 3.8], [-5.9, 4.8], [-1.9, 5.7], [-.1, 3.8], [3, 4.3], [4, 2.4], [7.2, 1.4], [9.6, 0], [10.3, -2.5], [12.4, -2.1], [13.8, -3.8], [16.4, -5.2], [16.6, -7.6], [19.5, -9.4], [19.4, -12.2]].sort((p, q) => p[0] - q[0]),
    rim: [[-25, 983], [0, 985], [20, 984.5]], foot: [[-25, 972.5], [0, 973], [20, 974]], gaps: .3,
  },
];
/** Metres uphill of the cliff line, metres past its ends (0 between them), height of the edge and of the foot, for an offset along and uphill */
export function cliff(s, a, v) { const [a0, a1] = [s.edge[0][0], s.edge.at(-1)[0]]; return { d: v - line(s.edge, a), out: max(0, a0 - a, a - a1), rim: line(s.rim, a), foot: line(s.foot, a) }; }
/** Share of the full height at which a column stands: low ones in front, all at the edge behind; runs along the cliff in buttresses */
export function rise(s, a, d) {
  const n = i => hash(i, s.k.length, 17), t = a / 7, i = floor(t), w = n(i) + (n(i + 1) - n(i)) * sm(0, 1, t - i); // slow waves along the wall
  return .16 + .84 * sm(-6.6, -1.2, d + 2.6 * (w - .5));
}
/** Height of the ground, h: what the elevation model says. It steps up under the columns, which reach from 7 m before the line to 9 m behind it */
export function ground(s, x, z, h) {
  const [a, v] = s.to(x, z), { d, out, rim, foot } = cliff(s, a, v); if (out > 18 || d < -45 || d > 45) return h;
  const b = max(d - 5, min(d, cliff(s, a - 6, v).d, cliff(s, a + 6, v).d)); // where the line bends, the 10 m grid would show a spike of ground before the columns
  const g = d < 0 ? foot + (h - foot) * sm(-9, -34, d) : foot + (rim - foot) * sm(1, 8.5, b) + (h - rim) * sm(9, 45, b);
  return g + (h - g) * sm(0, 18, out);
}
/** heights and cover of a terrain tile, changed in place. Cover 12: bare ground without trees */
export function paint(x0, z0, n, cell, heights, cover) {
  for (const s of SITES) for (let j = max(0, floor((s.z - 110 - z0) / cell)); j < min(n, (s.z + 110 - z0) / cell); j++) for (let i = max(0, floor((s.x - 110 - x0) / cell)); i < min(n, (s.x + 110 - x0) / cell); i++) {
    const x = x0 + i * cell - s.x, z = z0 + j * cell - s.z, q = j * n + i, { d, out } = cliff(s, ...s.to(x, z)); heights[q] = ground(s, x, z, heights[q]);
    const w = 14 * hash(round(x / cell), round(z / cell), 5); // a ragged edge to the woods
    if (out < 4 + w && d > -34 - w && d < 24 + w && cover[q] !== 3) cover[q] = 12; // shrubs below and dry grass above in reality, no trees
  }
}
/** Tiles (1 km) that paint() changes */
export const near = (tx, tz) => (tx === 2 || tx === 1) && tz === 271;
