// The stone columns of Seoseokdae and Ipseokdae on Mudeungsan (dacite with cooling joints), drawn with a mesh of their own (kit.js). Lines and heights: mudeung-ground.js.
// Sources: columns of 5 to 8 sides, about 2 m thick, some 10 m tall at Ipseokdae, standing free there and like a folding screen at Seoseokdae: Encyclopedia of
//   Korean Culture. ESTIMATED: where each column stands, how high it is, its cross joints, colours and the blocks at the foot.
import { hash, mix, tint } from './kit.js';
import { SITES, cliff, rise, sm } from './mudeung-ground.js';
export const id = 'mudeung-columns', R = 2400, FINE = 90, OWN = true;
const { hypot, min, max, floor, ceil } = Math;
const STONE = [.5, .5, .48], WARM = [.54, .52, .47], LICHEN = [.6, .61, .57], DARK = [.38, .37, .34], STEP = 2.02, F0 = -7, F1 = 8.5;
export const sites = (d, x, z, r) => z < 27e4 || z > 273e3 ? [] : SITES.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
/** The columns of a cliff: { x, z, top, L: [[x, z, neighbour], ...] } in metres from its middle. Cells of scattered points share their sides, as real cooling joints do */
export function columns(s) {
  const P = [], [a0, a1] = [s.edge[0][0], s.edge.at(-1)[0]], V = s.edge.map(e => e[1]), v0 = min(...V) + F0 - 4, n = ceil((a1 - a0 + 8) / STEP), m = ceil((max(...V) + F1 + 4 - v0) / STEP * 1.15);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const h = k => hash(i * 61 + k, j, s.k.length), a = a0 - 4 + (i + (j & 1) / 2 + .55 * (h(1) - .5)) * STEP, v = v0 + (j + .55 * (h(2) - .5)) * STEP / 1.15, e = cliff(s, a, v), d = e.d, [x, z] = s.at(a, v); if (d < F0 - 3 || d > F1 + 3) continue;
    const inside = !e.out && d > F0 && d < F1 && !(d < -1.5 && h(3) < s.gaps), full = rise(s, a, d) * (d < -1 ? .82 + .3 * h(4) : 1) * (.5 + .5 * sm(0, 9, min(a - a0, a1 - a) + 4 * h(8) + max(0, d)));
    P.push({ x, z, a, d, i, j, inside, foot: e.foot, top: e.foot + (e.rim - e.foot) * min(1, full) + .7 * (h(5) - .5), L: [], c: h(6), g: h(7) });
  }
  for (const p of P) if (p.inside) {
    let L = [[p.x - 1.9, p.z - 1.9, -1], [p.x + 1.9, p.z - 1.9, -1], [p.x + 1.9, p.z + 1.9, -1], [p.x - 1.9, p.z + 1.9, -1]];
    P.forEach((q, o) => {
      const nx = q.x - p.x, nz = q.z - p.z; if (q === p || nx * nx + nz * nz > 29) return; const c = (q.x * q.x + q.z * q.z - p.x * p.x - p.z * p.z) / 2, side = v => v[0] * nx + v[1] * nz - c, O = [];
      L.forEach((v, k) => { const w = L[(k + 1) % L.length], f = side(v), g = side(w); if (f <= 0) O.push(v); if (f * g < 0) { const t = f / (f - g); O.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t, f <= 0 ? o : v[2]]); } }); L = O;
    });
    p.L = L.filter((v, k) => { const w = L[(k + 1) % L.length]; return hypot(w[0] - v[0], w[1] - v[1]) > .03; });
  }
  return { P, list: P.filter(p => p.inside && p.L.length > 2) };
}
export function* build(s, env, out) {
  const { far, near } = out, { P, list } = columns(s); far.at(s.x, 0, s.z); near.at(s.x, 0, s.z); let n = 0;
  for (const p of list) {
    const c = tint(mix(mix(STONE, WARM, p.c), LICHEN, p.g > .7 ? .5 : 0), .9 + .17 * p.g), L = p.L, m = L.length;
    for (let i = 1; i < m - 1; i++) far.tri([L[0][0], p.top, L[0][1]], [L[i + 1][0], p.top, L[i + 1][1]], [L[i][0], p.top, L[i][1]], mix(c, LICHEN, .3));
    for (let i = 0; i < m; i++) {
      const v = L[i], w = L[(i + 1) % m], q = P[v[2]], lo = max(q?.inside ? q.top - .15 : -1e9, p.foot - 1.5), tall = p.top - lo; if (tall < .2) continue;
      const face = (o, y0, y1, col, k = 0) => { const e = [v, w].map(u => { const l = hypot(u[0] - p.x, u[1] - p.z) || 1; return [u[0] + (u[0] - p.x) / l * k, u[1] + (u[1] - p.z) / l * k]; }); o.quad([e[1][0], y0, e[1][1]], [e[0][0], y0, e[0][1]], [e[0][0], y1, e[0][1]], [e[1][0], y1, e[1][1]], col); };
      const f = .94 + .12 * hash(p.i, p.j, i); face(far, lo, p.top, tint(c, f));
      if (tall > 4 && p.d < 1) { const y = lo + tall * (.4 + .3 * p.c); face(near, y, y + tall * .22, tint(c, f * .94), .04); } // a block of the column that stands out
      if (p.d < 1) for (let y = p.top - 1.1 - 1.8 * p.g; y > lo + .4; y -= 2.2 + 1.6 * hash(p.i, p.j, floor(p.top - y))) face(near, y, y + .035, DARK, .055); // cross joints
    }
    if (++n % 6 === 0) yield;
  }
  // fallen blocks before the wall, and what stops a walker: the wall itself, from below and from above
  const [a0, a1] = [s.edge[0][0], s.edge.at(-1)[0]];
  for (let i = 0; i < (a1 - a0) / 3.4; i++) { const h = k => hash(i, k, 29), a = a0 + (i + h(1)) * 3.4, e = cliff(s, a, 0), [x, z] = s.at(a, -7.6 - 5 * h(2) * h(2) - e.d), r = .35 + .75 * h(3); far.rock(x, env.H(s.x + x, s.z + z), z, r, r * .8, r * 1.1, tint(STONE, .85 + .3 * h(4)), { seed: i, sides: 5, rows: 2, rough: .3 }); }
  yield;
  for (let a = a0 + 1; a < a1; a += 3.6) for (const d of [-3, 2.4]) { const e = cliff(s, a, 0), [x, z] = s.at(a, d - e.d); out.solid(s.x + x, s.z + z, 2.7, e.rim + 2); }
}
