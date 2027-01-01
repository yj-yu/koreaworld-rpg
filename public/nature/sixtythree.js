// The ground round the 63 Building in Yeouido: museum entrance on the white annex, the naturalistic garden, name stone, flag poles, planters, taxi stop.
// Sourced (read December 2026): the annex reopened on 4 June 2026 as the Centre Pompidou Hanwha, white, with double translucent glass (design.co.kr,
//   newsis); visitors of the museum and of the observatory go in by the annex (trvlogue.com); a garden by Piet Oudolf lies at ground level beside it.
// ESTIMATES: every size, place, number of plants, the canopy, poles, stone and planters. No picture of the ground could be opened, and no work of art shown in the garden is copied.
// The tower itself (public/models/heroes/63-building.glb) is not touched.
import { hash, mix, tint } from './kit.js';
export const id = 'sixtythree', R = 260, FINE = 75;
const { cos, sin, hypot, max, min, PI, ceil } = Math;
const WHITE = [.86, .86, .84], STEEL = [.66, .68, .69], DARK = [.13, .14, .15], GLASS = [.42, .5, .53], MILK = [.8, .84, .84], GRANITE = [.55, .54, .52], PALE = [.68, .66, .62], SOIL = [.33, .27, .2], GOLD = [.72, .52, .24], WOOD = [.45, .33, .22];

export async function load(env) {
  const D = await env.json('nature/sixtythree.json'), [X, Z] = env.xz(D.lat, D.lon), c = cos(D.yaw), s = sin(D.yaw), at = (u, v) => [X + u * c + v * s, Z - u * s + v * c];
  const S = [['gate', D.gate.u + 3, D.gate.v, 11], ['front', 4, -27, 31], ...D.beds.map(b => [b.k, b.u, b.v, max(b.a, b.b) + 3])].map(([k, u, v, r]) => { const [x, z] = at(u, v); return { k, x, z, r, u, v }; });
  const layout = { D, X, Z, at, S };
  for (const s of S) layouts.set(s, layout);
  return layout;
}
const layouts = new WeakMap();
export const sites = (d, x, z, r) => d.S.filter(s => hypot(s.x - x, s.z - z) < r + s.r);

/** What stands in the garden in a month 1 to 12: straw and seed heads in winter, cut in March, green to June, in flower to October. */
export const gardenIn = m => (m === 12 || m <= 2 ? 'seed' : m === 3 ? 'cut' : m <= 5 ? 'green' : m <= 10 ? 'bloom' : 'seed');

export function* build(s, env, out) {
  const { D, X, Z, at } = layouts.get(s), F = out.far, N = out.near, H = (u, v) => env.H(...at(u, v)), base = env.H(X, Z), yaw = D.yaw;
  const nu = [cos(yaw), -sin(yaw)], nv = [sin(yaw), cos(yaw)]; // world directions of +u and +v
  const here = () => { F.at(X, 0, Z, yaw); N.at(X, 0, Z, yaw); }, solid = (u, v, r, top) => out.solid(...at(u, v), r, top), free = (u, v, r) => env.free(...at(u, v), r);
  here();
  if (s.k === 'gate') {
    const g = D.gate, y = base + g.floor, hw = g.half, u0 = -33.55, u1 = g.u, vA = g.v - hw, vB = g.v + hw, low = min(H(-28, vA), H(-28, vB), H(-30, vB)) - .3;
    // landing with three steps towards the forecourt
    F.slab([[u0, vA], [-29, vA], [-29, vB], [u0, vB]], low, y, tint(GRANITE, .9), { top: PALE });
    for (let i = 1; i < 4; i++) F.slab([[-29, vA], [-29 + i * .38, vA], [-29 + i * .38, vB], [-29, vB]], low, y - i * .15, GRANITE, { top: tint(PALE, 1 - i * .03) });
    { const [x, z] = at(-31, g.v), q = H(-27.4, g.v); out.path(x, z, y, yaw, [[0, 0], [2, 0], [3.2, -.45], [3.7, min(-.46, q - y)]], hw - .1, 0); }
    yield;
    // glazed lobby in front of the white wall, double skin of milky glass above the doors
    const ht = 4.3; F.box((u0 + u1) / 2, y + ht, g.v, u1 - u0, .5, hw * 2, WHITE, { bottom: true });
    for (let i = 0; i < 6; i++) { const v = vA + .12 + i * (hw * 2 - .24) / 5; F.box(u1, y, v, .12, ht, .12, WHITE); }
    F.mark(0, .32); F.quad([u1 - .05, y, vB], [u1 - .05, y, vA], [u1 - .05, y + 2.7, vA], [u1 - .05, y + 2.7, vB], tint(GLASS, .55));
    F.quad([u1 - .02, y + 2.75, vB], [u1 - .02, y + 2.75, vA], [u1 - .02, y + ht, vA], [u1 - .02, y + ht, vB], MILK); F.mark();
    for (const [v, e] of [[vA, -1], [vB, 1]]) { const a = [u0, y, v], b = [u1, y, v], c = [u1, y + ht, v], d = [u0, y + ht, v]; e > 0 ? F.quad(a, b, c, d, GLASS) : F.quad(b, a, d, c, GLASS); }
    F.box(u1 + .01, y + 2.68, g.v, .16, .1, hw * 2, WHITE);
    for (let i = 0; i < 4; i++) { const v = g.v - 2.7 + i * 1.8; N.box(u1 + .03, y, v, .07, 2.68, .05, STEEL); for (const e of [-.14, .14]) if (i < 3) N.bar([u1 + .1, y + .75, v + .9 + e], [u1 + .1, y + 1.55, v + .9 + e], .018, .018, 5, STEEL); }
    yield;
    // canopy: a thin white plate on four slim posts, lit from below
    const co = -26.7; F.box((u1 + co) / 2, y + 3.55, g.v, co - u1, .2, hw * 2 + 1.6, WHITE); F.mark(0, .55); F.quad([u1, y + 3.54, vA], [co, y + 3.54, vA], [co, y + 3.54, vB], [u1, y + 3.54, vB], [.9, .87, .8]); F.mark();
    for (const v of [vA - .3, vB + .3]) { const u = co + .45, f = H(u, v); F.bar([u, f - .2, v], [u, y + 3.56, v], .075, .075, 7, WHITE); solid(u, v, .12, y + 3.5); }
    // signs: the building's own names in plain letters
    { const [x, z] = at(co + .03, g.v); out.text('퐁피두센터 한화', x, z, ...nu, 1.9, y + 4.32 - .72, .5 * .42, [.12, .12, .13]); }
    N.box(-28.4, y - .45, vB + .85, .16, 2.35, .95, GOLD); solid(-28.4, vB + .85, .5, y + 2); { const [x, z] = at(-28.31, vB + .85); out.text('63 스카이피크닉', x, z, ...nu, .42, y + 1.35, .12, [.98, .97, .93]); out.text('매표, 60층 전망대', x, z, ...nu, .4, y + 1.12, .09, [.98, .97, .93]); }
    N.slab([[-30.7, g.v - 2.6], [-29.5, g.v - 2.6], [-29.5, g.v + 2.6], [-30.7, g.v + 2.6]], y, y + .015, DARK); // door mat
    return;
  }
  if (s.k === 'front') {
    // bands of pale granite across the grey setts, laid on the ground in short lengths
    F.mark(1, 0);
    for (const [ua, va, ub, vb] of D.bands) {
      const L = hypot(ub - ua, vb - va), n = ceil(L / 2.6), du = (ub - ua) / n, dv = (vb - va) / n, pu = -dv / (L / n) * .24, pv = du / (L / n) * .24;
      for (let i = 0; i < n; i++) { const u = ua + du * i, v = va + dv * i, q = [[u - pu, v - pv], [u + pu, v + pv], [u + du + pu, v + dv + pv], [u + du - pu, v + dv - pv]]; if (!free(u + du / 2, v + dv / 2, .2)) continue; const P = q.map(([a, b]) => [a, H(a, b) + .028, b]); F.quad(P[0], P[1], P[2], P[3], tint(PALE, .94 + .08 * hash(i, L * 9))); }
    }
    F.mark(); yield;
    for (const [u, v] of D.planters) { if (!free(u, v, 1.2)) continue; const y = H(u, v) - .15; F.box(u, y, v, 3.6, .72, 1.15, GRANITE, { top: SOIL }); for (let i = 0; i < 6; i++) F.rock(u - 1.4 + i * .56, y + .74, v + .1 * (hash(i, u) - .5), .36, .34, .4, tint([.16, .22, .12], .85 + .3 * hash(i, 4, u)), { seed: i + u, sides: 6, rows: 2, rough: .3, sunk: .25 }); for (const e of [-1.2, 0, 1.2]) solid(u + e, v, .62, y + .72); yield; }
    for (const [i, [u, v]] of D.poles.entries()) {
      if (!free(u, v, .5)) continue; const y = H(u, v); F.bar([u, y - .2, v], [u, y + .3, v], .3, .3, 10, GRANITE, 1); F.bar([u, y + .3, v], [u, y + 12, v], .075, .045, 8, WHITE, 1); solid(u, v, .3, y + 2.5);
      // cloth in four folds, hanging a little: plain colours, the middle one a white field with a red and blue disc
      const c = [GOLD, WHITE, [.85, .42, .12]][i], yT = y + 11.7; let a = [u + .06, v];
      for (let k = 1; k <= 5; k++) { const b = [u + .06 + k * .46, v + .16 * sin(k * 1.5 + i)], d = .07 * k, e = d - .07, P = [[a[0], yT - 1.55 - e, a[1]], [b[0], yT - 1.55 - d, b[1]], [b[0], yT - d, b[1]], [a[0], yT - e, a[1]]], t = tint(c, .88 + .12 * cos(k * 1.5 + i)); F.quad(...P, t); F.quad(P[1], P[0], P[3], P[2], t); a = b; }
      if (i === 1) for (const e of [-1, 1]) for (let k = 0; k < 8; k++) { const t0 = k / 8 * 2 * PI, t1 = (k + 1) / 8 * 2 * PI, q = t => [u + 1.2 + cos(t) * .38, yT - .95 + sin(t) * .38, v + e * .2], tri = [[u + 1.2, yT - .95, v + e * .2], q(t0), q(t1)]; F.tri(...(e > 0 ? tri : [tri[0], tri[2], tri[1]]), sin((t0 + t1) / 2) > 0 ? [.72, .1, .13] : [.05, .15, .42]); }
      yield;
    }
    { // name stone facing the street
      const [u, v] = D.stone; if (free(u, v, 1.6)) { const y = H(u, v) - .15; F.box(u, y, v, 4.2, .4, 1.3, tint(GRANITE, .8)); F.box(u, y + .4, v, 3.5, 1.35, .62, PALE, { taper: .97, top: tint(PALE, 1.08) }); for (const e of [-1.3, 0, 1.3]) solid(u + e, v, .65, y + 1.7); const [x, z] = at(u, v - .325); out.text('63빌딩', x, z, -nv[0], -nv[1], .95, y + .85, .5, GOLD.map(k => k * .72)); }
    }
    for (const [ua, ub, v, st] of D.bollards) for (let u = ua; u <= ub; u += st) { if (!free(u, v, .25)) continue; const y = H(u, v); N.bar([u, y - .1, v], [u, y + .82, v], .085, .085, 7, STEEL, 1); N.bar([u, y + .66, v], [u, y + .74, v], .09, .09, 7, GOLD); solid(u, v, .1, y + .82); }
    yield;
    { const [u, v] = D.taxi; if (free(u, v, .4)) { const y = H(u, v); F.bar([u, y - .1, v], [u, y + 2.7, v], .045, .045, 6, STEEL, 1); F.box(u, y + 2.05, v, .72, .62, .07, [.12, .3, .55]); const [x, z] = at(u, v - .04), [x1, z1] = at(u, v + .04); out.text('택시', x, z, -nv[0], -nv[1], .26, y + 2.22, .26, WHITE); out.text('택시', x1, z1, ...nv, .26, y + 2.22, .26, WHITE); solid(u, v, .08, y + 2.6); } }
    return;
  }
  // ---- garden bed: drifts of grasses and tall perennials that stand through the winter
  const b = D.beds.find(q => q.k === s.k), when = gardenIn(new Date(Date.now() + 324e5).getUTCMonth() + 1), edge = t => 1 - .13 * sin(t * 3 + b.seed) - .07 * sin(t * 5 + b.seed * 2), n = 22, ring = [];
  for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, k = edge(t); ring.push([b.u + cos(t) * b.a * k, b.v + sin(t) * b.b * k]); }
  const y0 = H(b.u, b.v) + .16;
  F.mark(1, 0); for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], m = r => [b.u + (r[0] - b.u) * .5, b.v + (r[1] - b.v) * .5], a = m(p), c = m(q), P = ([u, v], o) => [u, H(u, v) + o, v]; F.tri([b.u, y0, b.v], P(c, .15), P(a, .15), SOIL); F.quad(P(a, .15), P(c, .15), P(q, .07), P(p, .07), tint(SOIL, .92)); }
  F.mark(); for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], a = H(...p), c = H(...q); N.quad([q[0], c - .1, q[1]], [p[0], a - .1, p[1]], [p[0], a + .12, p[1]], [q[0], c + .12, q[1]], [.33, .2, .13]); } // steel edge gone brown
  yield;
  const STRAW = [[.66, .54, .34], [.58, .43, .26], [.7, .61, .43], [.47, .33, .2]], GREEN = [[.3, .4, .17], [.36, .43, .2], [.26, .36, .18], [.4, .44, .24]], BLOOM = [[.55, .27, .5], [.42, .3, .58], [.68, .4, .26], [.72, .64, .32]];
  let k = 0; const step = max(1.04, Math.sqrt(b.a * b.b) * .196);
  for (let u = b.u - b.a; u <= b.u + b.a; u += step) for (let v = b.v - b.b; v <= b.v + b.b; v += step) {
    k++; const x = u + (hash(k, b.seed) - .5) * .8, z = v + (hash(k, b.seed, 2) - .5) * .8, t = Math.atan2((z - b.v) / b.b, (x - b.u) / b.a), d = hypot((x - b.u) / b.a, (z - b.v) / b.b) / edge(t); if (d > .93) continue;
    const y = H(x, z) + .1, drift = Math.floor(2 + 1.5 * sin(x * .55 + b.seed) + 1.4 * sin(z * .7 + b.seed * 1.7)) & 3, h = (d > .7 ? .45 : .62 + .2 * drift) * (.8 + .4 * hash(k, 7)); if (hash(k, 3) < .07) continue;
    if (when === 'cut') { F.rock(x, y, z, .16, .12, .16, STRAW[drift], { seed: k, sides: 5, rows: 1, sunk: .2 }); continue; }
    const col = when === 'seed' ? STRAW[drift] : mix(GREEN[drift], STRAW[0], when === 'bloom' ? .18 : 0);
    if (drift & 1 || hash(k, 8) < .35) { const m = 10; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI + hash(k, i) * .9, r = .07 + .09 * hash(k, i, 5); (i < 6 ? F : N).blade(x + sin(a) * r, y - .04, z + cos(a) * r, h * (1.05 + .5 * hash(k, i, 9)), .055, a, h * (.28 + .3 * hash(k, i, 6)), tint(col, .82 + .36 * hash(k, i, 1))); } if (drift === 3) for (let i = 0; i < 3; i++) { const a = i * 2.1 + k; F.blade(x, y + h * .75, z, h * .55, .05, a, .12, when === 'seed' ? [.78, .7, .55] : [.7, .56, .5]); } }
    else { const m = 4, dark = when === 'seed' ? [.17, .11, .075] : BLOOM[drift]; for (let i = 0; i < m; i++) { const a = i * 1.7 + k, r = .13 + .16 * hash(k, i), qx = x + sin(a) * r, qz = z + cos(a) * r, T = h * (1 + .45 * hash(k, i, 4)); F.blade(qx, y - .04, qz, T + .02, .035, a + 1.2, .05, when === 'seed' ? [.32, .22, .14] : GREEN[drift]); if (when !== 'green') { const c = tint(dark, .8 + .5 * hash(k, i, 2)), px = qx + sin(a + 1.2) * .05, pz = qz + cos(a + 1.2) * .05, q = y + T - .02, r = when === 'seed' ? .045 : .075; F.tri([px - r, q, pz], [px + r * .5, q, pz + r * .87], [px + r * .5, q, pz - r * .87], c).tri([px - r, q, pz], [px, q - r * 1.3, pz], [px + r * .5, q, pz + r * .87], c).tri([px + r * .5, q, pz + r * .87], [px, q - r * 1.3, pz], [px + r * .5, q, pz - r * .87], c).tri([px + r * .5, q, pz - r * .87], [px, q - r * 1.3, pz], [px - r, q, pz], c); } } if (when !== 'seed') for (let i = 0; i < 3; i++) F.blade(x, y - .02, z, h * .55, .2, i * 2.1 + k, .2, GREEN[drift]); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + k * 1.3, r = .42 + .1 * hash(k, i, 12); F.blade(x + sin(a) * r, y - .05, z + cos(a) * r, .16 + .2 * hash(k, i, 13), .05, a, .13, tint(when === 'seed' ? mix(STRAW[(drift + 1) & 3], SOIL, .25) : GREEN[(drift + 1) & 3], .8 + .3 * hash(k, i, 14))); } // low cover between the clumps
    if (k % 14 === 0) yield;
  }
  for (const [u, v, w] of D.benches) { if (hypot(u - b.u, v - b.v) > max(b.a, b.b) + 3.2 || D.beds.find(q => hypot(q.u - u, q.v - v) < hypot(b.u - u, b.v - v)) || !free(u, v, .5)) continue; const y = H(u, v); F.box(u, y - .1, v, 2.2, .42, .42, GRANITE, { yaw: w }); F.box(u, y + .34, v, 2.4, .08, .52, WOOD, { yaw: w }); for (const e of [-.8, 0, .8]) solid(u + cos(w) * e, v - sin(w) * e, .28, y + .42); }
}
