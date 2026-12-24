// Hulls of the floating buildings on the Han river: restaurants, marinas, rescue stations and boathouses stand on a pontoon moored to piles, with an
//   open deck and a rail round the walls and one or two gangways to the bank. The buildings themselves are ordinary buildings of the chunks.
// Spots and gangways: public/data/nature/river-floats.json (scripts/nature/river-floats.mjs). Colours, heights and piles are ESTIMATES, with the
//   pontoons of the river bus piers (public/hanriver/han-water.js) as the measure: deck 0.75 m above the river.
import { hash, tint } from './kit.js';
export const id = 'river-floats', R = 420, FINE = 90;
const { atan2, hypot, max, round, abs } = Math;
const WY = 3.55, UP = .75, RAIL = 1.1, GW = 1.1;
const HULL = [[.17, .22, .29], [.72, .73, .72], [.27, .3, .3], [.2, .3, .38]], DECK = [[.5, .4, .3], [.62, .6, .56], [.55, .46, .36]], RUB = [.1, .11, .12], STEEL = [.8, .82, .83], PILE = [.22, .24, .27], BAND = [.84, .68, .17], PLATE = [.5, .52, .53], LAMP = [1, .86, .62];

export async function load(env) { return (await env.json('nature/river-floats.json')).floats.map(([x, z, ux, uz, a, b, ways], i) => ({ k: 'f' + i, x, z, r: a + 8, ux, uz, a, b, ways })); }
export const sites = (D, x, z, r) => D.filter(s => hypot(s.x - x, s.z - z) < r + s.r);

export function* build(s, env, out) {
  const { a, b, ux, uz } = s, F = out.far, N = out.near, yaw = atan2(-uz, ux), top = WY + UP, h = i => hash(round(s.x), round(s.z), i);
  const hull = HULL[Math.floor(h(1) * 4)], deck = DECK[Math.floor(h(2) * 3)], at = (p, t) => [s.x + ux * p - uz * t, s.z + uz * p + ux * t];
  F.at(s.x, 0, s.z, yaw); N.at(s.x, 0, s.z, yaw);
  F.box(0, WY - .6, 0, a * 2, UP + .6, b * 2, hull, { top: deck }); F.box(0, top - .42, 0, a * 2 + .4, .24, b * 2 + .4, RUB); // hull with its rubbing strake
  // rail round the deck, open where a gangway lands
  const side = [[-a, -b, a, -b], [a, -b, a, b], [a, b, -a, b], [-a, b, -a, -b]], In = .12;
  for (const [s0, t0, s1, t1] of side) {
    const L = hypot(s1 - s0, t1 - t0), ds = (s1 - s0) / L, dt = (t1 - t0) / L, cuts = s.ways.filter(w => abs(-(w[0] - s0) * dt + (w[1] - t0) * ds) < .3).map(w => (w[0] - s0) * ds + (w[1] - t0) * dt).sort((p, q) => p - q);
    let from = In; for (const to of [...cuts.map(c => c - GW), L - In]) {
      const len = to - from; if (len > .4) {
        const m = (from + to) / 2, x = s0 + ds * m - dt * In, z = t0 + dt * m + ds * In, flat = abs(ds) > .5, bar = (S, y, w) => S.box(x, top + y, z, flat ? len : w, w, flat ? w : len, STEEL);
        bar(F, RAIL - .06, .06); bar(N, .62, .035); bar(N, .32, .035);
        const n = max(1, round(len / 2)); for (let i = 0; i <= n; i++) { const q = from + len * i / n; N.box(s0 + ds * q - dt * In, top, t0 + dt * q + ds * In, .05, RAIL - .05, .05, STEEL); }
        const [wx, wz] = at(s0 + ds * from - dt * In, t0 + dt * from + ds * In); out.path(wx, wz, top, yaw + atan2(-dt, ds), [[0, RAIL], [len, RAIL]], .05); // a low wall to a walker
      }
      from = to + GW * 2;
    }
    const [wx, wz] = at(s0 - dt, t0 + ds); out.path(wx, wz, top, yaw + atan2(-dt, ds), [[0, 0], [L, 0]], 1); yield; // the deck itself
  }
  // mooring piles on the two long sides: the hull rides up and down on them when the river rises
  const land = s.ways[0] && abs(s.ways[0][1]) > b - .3 ? Math.sign(s.ways[0][1]) : 0;
  for (const p of a > 14 ? [-a + 1.5, 0, a - 1.5] : [-a + 1.2, a - 1.2]) { const t = (land ? -land : 1) * (b + .62); F.bar([p, WY - 1.5, t], [p, top + 3, t], .34, .34, 8, PILE, 1); F.bar([p, top + 2.3, t], [p, top + 2.75, t], .36, .36, 8, BAND); }
  yield;
  for (const [p, t, bx, bz] of s.ways) {
    const [x, z] = at(p, t), L = hypot(bx - x, bz - z), y1 = env.H(bx, bz) + .06, w = atan2(-(bz - z) / L, (bx - x) / L), rise = y1 - top - .04, y = q => .04 + rise * q / L, n = max(2, round(L / 2));
    F.at(x, top, z, w); N.at(x, top, z, w);
    const beam = (S, c, y0, y1, hw, col) => { const P = (q, e, v) => [q, y(q) + v, c + e * hw]; S.quad(P(0, 1, y1), P(L, 1, y1), P(L, -1, y1), P(0, -1, y1), col); S.quad(P(0, 1, y0), P(L, 1, y0), P(L, 1, y1), P(0, 1, y1), col); S.quad(P(L, -1, y0), P(0, -1, y0), P(0, -1, y1), P(L, -1, y1), col); S.quad(P(0, -1, y0), P(L, -1, y0), P(L, 1, y0), P(0, 1, y0), tint(col, .7)); };
    beam(F, 0, -.12, 0, GW, PLATE); for (const e of [-1, 1]) { beam(F, e * GW, -.38, .06, .07, PILE); beam(F, e * GW, RAIL - .06, RAIL, .03, STEEL); beam(N, e * GW, .52, .56, .02, STEEL); for (let i = 0; i <= n; i++) N.box(L * i / n, y(L * i / n), e * GW, .05, RAIL - .05, .05, STEEL); }
    for (const e of [-1, 1]) { const c = e * (GW + .02); N.box(L, y(L), c, .12, 1.7, .12, PILE); N.mark(0, 1).box(L, y(L) + 1.7, c, .2, .2, .2, LAMP); N.mark(); } // lamp posts where it meets the bank
    out.path(x, z, top, w, Array.from({ length: n + 1 }, (_, i) => [L * i / n, y(L * i / n)]), GW - .04, RAIL); yield;
  }
}
