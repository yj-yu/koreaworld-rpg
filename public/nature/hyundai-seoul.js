// Forecourt of The Hyundai Seoul (Parc1, Yeouido) along Gukjegeumyung-ro: stone paving from the sidewalk to the glass front, raised planters with
// clipped evergreens and trees to sit at, bollards, bicycle stands and a free standing name in plain letters at each of the two canopies.
// SOURCED: outline of the store and the line of the sidewalk (OpenStreetMap, ODbL), planted public ground round the store (dezeen.com 2022/06/20).
// ESTIMATE: paving pattern, number, size and place of planters, benches, bollards and signs. No survey of them was found. The building is the model parc1,
//   its two canopies are read off that model. What happens inside is public/sights/hyundai-seoul.js.
import { hash, tint, mix } from './kit.js';
export const id = 'hyundai-seoul', R = 130, FINE = 55;
const { sin, cos, min, max, hypot, round, atan2 } = Math;
export const load = env => env.json('nature/hyundai-seoul.json');
/** point s metres along the front and d metres out from it */
export const spot = (D, env, s, d) => { const o = env.xz(...D.at), [fx, fz] = D.from, [ux, uz] = D.along; return [o[0] + fx + ux * s - uz * d, o[1] + fz + uz * s + ux * d]; };
export function sites(D, x, z, r, env) {
  const out = []; D.sites.forEach((q, i) => { const [a, b] = spot(D, env, (q[0] + q[1]) / 2, D.depth / 2), rr = hypot(q[1] - q[0], D.depth) / 2; if (hypot(a - x, b - z) - rr < r) out.push({ k: 'f' + i, i, D, x: a, z: b, r: rr }); }); return out;
}
const STONE = [.60, .585, .56], DARK = [.49, .48, .465], GRANITE = [.69, .68, .655], WOOD = [.50, .37, .25], STEEL = [.36, .37, .38], SOIL = [.27, .22, .17], BARK = [.42, .36, .31];
export function* build(site, env, out) {
  const D = site.D, [s0, s1] = D.sites[site.i], P = (s, d) => spot(D, env, s, d), yaw = atan2(-D.along[1], D.along[0]), F = out.far, N = out.near, bare = env.bare;
  // paving, laid on the ground cell by cell: pale stone with a dark band every fourth row and at the building
  const du = 2.4, dv = 2; F.at(0, 0, 0).mark(1);
  // a corner rises by what the ground swells between it and its neighbours, so no earth shows through a slab
  const top = (a, b, x, z) => { const h = env.H(x, z); let up = 0; for (const [m, n] of [[du, 0], [-du, 0], [0, dv], [0, -dv], [du, dv], [-du, -dv]]) up = max(up, env.H(...P(a + m / 2, b + n / 2)) - (h + env.H(...P(a + m, b + n))) / 2); return h + .05 + min(up, .16); };
  for (let s = s0; s < s1 - .01; s += du) {
    for (let d = .4, j = 0; d < D.depth - .1; d += dv, j++) {
      const e = min(s1, s + du), f = min(D.depth, d + dv), [mx, mz] = P((s + e) / 2, (d + f) / 2); if (env.road(mx, mz, .3) || !env.free(mx, mz, .15)) continue;
      const q = [[s, d], [s, f], [e, f], [e, d]].map(([a, b]) => { const [x, z] = P(a, b); return [x, top(a, b, x, z), z]; }), i = round(s / du), col = j % 4 === 0 || i % 6 === 0 ? DARK : tint(STONE, .93 + .14 * hash(i, j, 7)), up = [0, 1, 0];
      F.quad(q[0], q[1], q[2], q[3], col, [up, up, up, up]);
    }
    yield;
  }
  F.mark(0);
  const stand = (s, d, turn = 0) => { const [x, z] = P(s, d); return [x, env.H(x, z), z, yaw + turn]; }, clear = (s, d, r) => { const [x, z] = P(s, d); return !env.road(x, z, r) && env.free(x, z, r); };
  for (const [s, d, L, W, kind] of D.planters) { // box of granite, one long side with a timber seat
    if (s < s0 || s >= s1 || ![-L / 2, 0, L / 2].every(a => clear(s + a, d, W / 2 + .2))) continue;
    const [x, y, z, w] = stand(s, d), lo = min(...[-L / 2, 0, L / 2].flatMap(a => [-W / 2, W / 2].map(b => { const p = P(s + a, d + b); return env.H(...p); }))), h = .52; F.at(x, y, z, w); N.at(x, y, z, w);
    F.box(0, lo - y - .1, 0, L, h + y - lo + .1, W, GRANITE, { top: SOIL }); for (const e of [-1, 1]) { F.box(0, h, e * (W / 2 - .12), L, .07, .24, tint(GRANITE, 1.08)); F.box(e * (L / 2 - .12), h, 0, .24, .07, W - .48, tint(GRANITE, 1.08)); }
    N.box(0, h - .06, W / 2 + .24, L * .7, .07, .46, WOOD); for (const e of [-.3, 0, .3]) N.box(L * e, -.05, W / 2 + .22, .1, h, .36, STEEL);
    const n = round(L / 1.3); for (let i = 0; i < n; i++) for (const e of W > 2 ? [-.42, .42] : [0]) { const k = hash(i, round(s), e > 0 ? 1 : 2), g = mix([.16, .27, .13], [.27, .37, .17], k); F.rock((i - (n - 1) / 2) * 1.3, h - .02, e * (W - 1), .8, .38 + .1 * k, W > 2 ? .56 : .6, g, { seed: i + s, rough: .2, sunk: .2, sides: 6, rows: 2, smooth: true, top: tint(g, 1.25) }); }
    if (kind) for (const a of L > 7 ? [-L * .28, L * .28] : [0]) tree(F, N, a, h, round(s * 3 + a));
    for (let a = -L / 2 + W / 2; a <= L / 2 - W / 2 + .01; a += W * .8) { const [px, pz] = P(s + a, d); out.solid(px, pz, W * .46, y + h); } yield;
  }
  function tree(F, N, a, h, seed) { // a young tree, 6 m: bare from December to March
    const H = 5.6 + hash(seed, 3) * 1.4; F.bar([a, h - .1, 0], [a, h + H * .36, 0], .10, .075, 6, BARK);
    for (let i = 0; i < 6; i++) { const t = i * 1.05 + seed, r = H * (.2 + .05 * hash(seed, i)), y0 = h + H * (.3 + .05 * i), b = [a + cos(t) * r, y0 + H * .3, sin(t) * r]; F.bar([a, y0, 0], b, .045, .018, 4, BARK);
      for (let j = 0; j < 3; j++) { const u = t + (j - 1) * .8, m = [a + cos(t) * r * (.45 + .2 * j), y0 + H * .3 * (.45 + .2 * j), sin(t) * r * (.45 + .2 * j)]; N.bar(m, [m[0] + cos(u) * r * .5, m[1] + H * .13, m[2] + sin(u) * r * .5], .018, .006, 3, BARK); }
      if (!bare) { const g = mix([.25, .37, .15], [.38, .49, .22], hash(seed, i, 4)); F.rock(b[0], b[1] - .3, b[2], H * .19, H * .15, H * .19, g, { seed: seed + i, rough: .35, sunk: 0, sides: 7, rows: 3, top: tint(g, 1.25) }); } }
    F.bar([a, h + H * .36, 0], [a, h + H * .82, 0], .075, .02, 5, BARK);
  }
  for (let s = Math.ceil(s0 / 2.4) * 2.4; s < s1; s += 2.4) { const d = D.depth - .5; if (!clear(s, d, .15)) continue; const [x, y, z, w] = stand(s, d); N.at(x, y, z, w); N.bar([0, -.1, 0], [0, .82, 0], .075, .075, 8, STEEL, 1); N.bar([0, .7, 0], [0, .76, 0], .08, .08, 8, [.8, .8, .78]); out.solid(x, z, .09, y + .82); }
  yield;
  for (const [s, d] of D.names) { // the name as a low stone wall beside the way in
    if (s < s0 || s >= s1 || ![-1.8, 0, 1.8].every(a => clear(s + a, d, .4))) continue; const [x, y, z, w] = stand(s, d); F.at(x, y, z, w); F.box(0, -.2, 0, 4.4, 1.25, .34, [.16, .165, .17], { top: [.24, .245, .25] }); F.box(0, -.2, 0, 4.7, .32, .7, GRANITE);
    const n = [-D.along[1], D.along[0]]; out.text('THE HYUNDAI SEOUL', x + n[0] * .18, z + n[1] * .18, n[0], n[1], 1.95, y + .46, .36, [.95, .94, .9]); for (const a of [-1.8, -.9, 0, .9, 1.8]) { const [px, pz] = P(s + a, d); out.solid(px, pz, .42, y + 1.05); } yield;
  }
  for (const [s, d] of D.racks) for (let i = 0; i < 6; i++) { const a = s + (i - 2.5) * .8; if (s < s0 || s >= s1 || !clear(a, d, .3)) continue; const [x, y, z, w] = stand(a, d); N.at(x, y, z, w); for (const e of [-.35, .35]) N.bar([0, -.1, e], [0, .78, e], .024, .024, 6, [.62, .64, .65]); N.bar([0, .78, -.36], [0, .78, .36], .024, .024, 6, [.62, .64, .65]); out.solid(x, z, .2, y + .8); }
}
