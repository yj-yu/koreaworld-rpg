// Mokpogu light, Haenam: on the tip of the Hwawon peninsula a 36 m round white
// concrete tower of 2003 with a red lantern roof, shaped like a sailing ship, with a
// two-storey office, and the round light of 1908 with its arched porch, dome and
// weather vane. Those facts are published. Seen from above, two white wall fins sweep
// from the tower down to the road and enclose a green court, and a curved hall with a
// brown roof deck and a pointed bow lies on the east side: plan sizes follow that
// view. Heights of the fins, openings and the old light's exact spot are estimated.
// x is east, +Z south (the road), y = 2 is sea level, T the roof deck at road level.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2003, [.8, .7, .48]), id = 'mokpo-mokpogu-lighthouse', T = 11, TAU = Math.PI * 2;
const white = 0xc3c4c0, cool = 0xafb3b3, conc = 0x96938b, steel = 0x8f979b, dark = 0x363e44, glass = 0x3d5462, red = 0x9c3027, LIT = 0x8f866a;
const mix = (a, c, t) => a + (c - a) * t;
const P = (cx, cz, y0, y1, r0, r1, hex, sides = 24, bucket = 0) => addPolyFrustum(b, { cx, cz, y0, y1, r0, r1, sides, hex, bucket });
// Wall frame between two plan points, drawn from left to right as seen outside.
const seg = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d], { l }); };
// Flat piece facing up through plan points, whichever way they run.
const flat = (y, hex, ...q) => { for (let i = 2; i < q.length; i++) { const [a, c, e] = [q[0], q[i - 1], q[i]], s = (c[0] - a[0]) * (e[1] - a[1]) - (c[1] - a[1]) * (e[0] - a[0]), v = [a, c, e].map(([x, z]) => [x, y, z]); addTri(b, ...(s < 0 ? v : v.reverse()), hex); } };

// The hall: two storeys under the roof deck, a curved front to the sea, bow east.
const rim = [[8.2, 8], [11.2, 8], [14, 7.4], [15.3, 3.6], [16.2, -1.6], [13.2, -4.2], [10.6, -6.2], [7.6, -8.1], [4.4, -9.6], [1, -10.7], [-2.6, -11.4]];
for (let i = 0; i + 1 < rim.length; i++) {
  const f = seg(rim[i], rim[i + 1]), l = f.l;
  for (const [y0, y1, d0, d1, c] of [[0, 3.2, .35, .35, 0x7a776f], [3.2, 6.7, 0, 0, white], [6.7, 7, .1, .1, cool], [7, 10.5, 0, 0, white], [10.5, T + .55, .16, .16, 0xcbcbc4]]) { addQuad(b, f(0, y0, d0), f(l, y0, d0), f(l, y1, d1), f(0, y1, d1), shade(c, .97 + b.rng() * .05)); if (d1) addQuad(b, f(0, y1, d1), f(l, y1, d1), f(l, y1, 0), f(0, y1, 0), shade(c, 1.04)); }
  addQuad(b, f(l, T, -.2), f(0, T, -.2), f(0, T + .55, -.2), f(l, T + .55, -.2), cool); addQuad(b, f(0, T + .55, .16), f(l, T + .55, .16), f(l, T + .55, -.2), f(0, T + .55, -.2), 0xcfcfc8);
  if (i < 2) continue;
  // Lower floor of paired panes, upper floor one long ribbon with thin mullions.
  bar(b, f, .25, l - .25, 4, 6.1, 0, .05, 0x7f878a); const n = 2; for (let k = 0; k < n; k++) { const lit = b.rng() < .3; panel(b, f, .33 + k * (l - .6) / n, .27 + (k + 1) * (l - .6) / n, 4.08, 6.02, .06, lit ? LIT : jitter(b, glass, .15), lit ? GLOW : 0); }
  bar(b, f, 0, l, 7.75, 10.05, 0, .05, 0x7f878a); for (let k = 0; k < 3; k++) { const lit = b.rng() < .35; panel(b, f, .05 + k * l / 3, (k + 1) * l / 3 - .05, 7.83, 9.97, .06, lit ? LIT : jitter(b, glass, .15), lit ? GLOW : 0); }
}
handrail(b, rim.slice(5).map(([x, z]) => [x, T + .55, z]), { h: .6, step: 2.6, hex: 0xaeb3b3, r: .03, rails: 2 });
// Bow: two raking white fins meet over the tip, with a lighter pair inside.
for (const [pts, h0, h1, c] of [[[[9.4, -7], [16.9, -2.1]], .7, 4.4, white], [[[14.2, 7.6], [16.9, -2.1]], .7, 4.4, white], [[[8.4, -5.2], [14.6, -1.2]], .4, 2.6, 0xcbcbc4], [[[12.6, 6.6], [14.6, -1.2]], .4, 2.6, 0xcbcbc4]]) {
  const [p, q] = pts, f = seg(p, q), l = f.l, h = u => T + mix(h0, h1, (u / l) ** 1.5), K = 6;
  for (let k = 0; k < K; k++) { const a = k * l / K, e = a + l / K; addQuad(b, f(a, T - .6, .14), f(e, T - .6, .14), f(e, h(e), .14), f(a, h(a), .14), c); addQuad(b, f(e, T - .6, -.14), f(a, T - .6, -.14), f(a, h(a), -.14), f(e, h(e), -.14), c); addQuad(b, f(a, h(a), .14), f(e, h(e), .14), f(e, h(e), -.14), f(a, h(a), -.14), shade(c, 1.05)); }
  addQuad(b, f(l, T - .6, .14), f(l, T - .6, -.14), f(l, h(l), -.14), f(l, h(l), .14), c);
}

// Two sail fins, from high on the tower down to the road, thin and hollow curved.
const H = t => T + 1 + 21.5 * (1 - t) ** 2.25, K = 18, west = t => [mix(-8.4, -3.7, t) - .9 * Math.sin(Math.PI * t) * (1 - t), mix(-12.2, 9.6, t)], east = t => [mix(-4, 8.2, t) + .5 * Math.sin(Math.PI * t), mix(-12.8, 8.2, t)], CUT = 8;
for (const [w, s, foot] of [[west, -1, 0], [east, 1, T - .3]]) for (let k = 0; k < K; k++) {
  const t = k / K, e = (k + 1) / K, f = s > 0 ? seg(w(e), w(t)) : seg(w(t), w(e)), l = f.l, [ha, hb] = s > 0 ? [H(e), H(t)] : [H(t), H(e)], c = shade(white, .98 + (k % 3 === 0) * .05);   // seg runs so that +d is the outer side
  for (const [y0, m] of [[foot, .8], [T, 1]]) if (y0 < T || foot === T - .3) { const top = y0 < T - 1 ? [T, T] : [ha, hb]; addQuad(b, f(0, y0, .3), f(l, y0, .3), f(l, top[1], .3), f(0, top[0], .3), shade(c, m)); }
  if (s < 0) addQuad(b, f(0, T, .3), f(l, T, .3), f(l, hb, .3), f(0, ha, .3), c);
  if (k >= CUT - 1) addQuad(b, f(l, T, -.3), f(0, T, -.3), f(0, ha, -.3), f(l, hb, -.3), shade(c, .96)); addQuad(b, f(0, ha, .3), f(l, hb, .3), f(l, hb, -.3), f(0, ha, -.3), 0xcfcfc8);
}
for (const [w, s] of [[west, -1], [east, 1]]) { const f = seg([w(1)[0] - .34, w(1)[1]], [w(1)[0] + .34, w(1)[1]]); addQuad(b, f(0, s < 0 ? 5 : T - .3), f(f.l, s < 0 ? 5 : T - .3), f(f.l, H(1)), f(0, H(1)), white); }
// White shell between the fins over the stair hall, glazed end facing the court.
for (let k = 0; k < CUT; k++) { const a = k / K, e = (k + 1) / K, n = 5, q = (t, u) => { const p = west(t), r = east(t); return [mix(p[0] + .25, r[0] - .25, u), H(t) - .45 + Math.sin(Math.PI * u) * .5, mix(p[1], r[1], u)]; }; for (let i = 0; i < n; i++) addQuad(b, q(e, i / n), q(e, (i + 1) / n), q(a, (i + 1) / n), q(a, i / n), shade(0xcbcbc4, .97 + b.rng() * .04)); }
{ const t = CUT / K, f = seg(west(t), east(t)), l = f.l, h = H(t) - .5, u = l / 4; addQuad(b, f(.2, T), f(l - .2, T), f(l - .2, h), f(.2, h), cool);
  bar(b, f, .5, l - .5, T, T + 4.3, 0, .12, 0x757d81); for (let i = 0; i < 4; i++) for (const [y0, y1] of [[.1, 2.5], [2.6, 4.2]]) panel(b, f, .58 + i * (l - 1.16) / 4, .52 + (i + 1) * (l - 1.16) / 4, T + y0, T + y1, .14, i % 2 ? glass : LIT, i % 2 ? 0 : GLOW);
  bar(b, f, .3, l - .3, T + 4.35, T + 4.6, 0, 1.5, 0xcbcbc4); signText(b, (v, y, d = 0) => f(l / 2 + v, y, d), '등대전시관', 0, T + 4.95, .72, { d: .06, hex: 0x27435c, bucket: 0 }); }
// Court: green floor inside a white kerb, planted corners, broad steps to the road.
{ const a = CUT / K, e = .87, w = t => [west(t)[0] + .3, west(t)[1]], r = t => [east(t)[0] - .3, east(t)[1]]; flat(T + .02, 0x5d7a64, w(a), r(a), r(.65), r(e), w(e), w(.65)); flat(T, 0x9b988e, w(e), r(e), r(1), w(1));
  const f = seg(w(e), r(e)); for (const [u0, u1] of [[0, f.l * .34], [f.l * .66, f.l]]) bar(b, f, u0, u1, T, T + .75, -.2, .2, white); P(-.2, 2.6, T, T + .3, .8, .8, white, 16); P(-.2, 2.6, T + .3, T + .45, .7, .4, 0x7fa39c, 16); }
flat(T + .01, 0x8c6a4e, ...[[-2.2, -10.4], [1, -10.4], [4.4, -9.3], [7.6, -7.9], [10.6, -6], [13.2, -4], [16, -1.6], [15.1, 3.6], [13.8, 7.2], [11.2, 7.8], [8.2, 7.8]]);
for (let z = -9; z < 7.6; z += 1.1) { const x0 = mix(-1.6, 8.1, (z + 9.5) / 17.3) + 1, x1 = z < -1.6 ? mix(5, 15.6, (z + 9.5) / 7.9) : mix(15.6, 13.8, (z + 1.6) / 9); if (x1 > x0 + 1) flat(T + .022, shade(0x745540, .95 + b.rng() * .1), [x0, z], [x1, z], [x1, z + .07], [x0, z + .07]); }
for (const [x, z] of [[4.6, -5.6], [8.6, -2.6], [10.6, 2.4]]) { addBox(b, x - 1, x + 1, T + .4, T + .48, z - .25, z + .25, 0x8c7350, 0); for (const s of BOTH) addBox(b, x + s * .7 - .07, x + s * .7 + .07, T, T + .4, z - .2, z + .2, dark, 0); }
// Forecourt that carries the road level out over the slope.
{ const z0 = 8.2, z1 = 14.8, x0 = -6.4, x1 = 14; paving(b, x0, x1, z0, z1, T - .02, { size: 2.1, hex: 0x8f8b81, joint: .012 }); for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x0, z0], [x0, z1]], [[x1, z0], [x0, z0]]]) { const f = seg(p, q); panel(b, f, 0, f.l, 4, T, 0, 0x85827a); }
  for (const [x, a] of [[x0, z0], [x1, z0]]) handrail(b, [[x, T, a], [x, T, 13.4]], { h: 1.05, step: 1.8, hex: steel, r: .03 }); }
for (const [x, z] of [[-5.6, 11], [13, 11], [15, 3]]) { addStrut(b, [x, T, z], [x, T + 3.6, z], .06, dark); addBox(b, x - .2, x + .2, T + 3.6, T + 3.95, z - .2, z + .2, 0xb9aa80, GLOW); addBox(b, x - .26, x + .26, T + 3.95, T + 4.02, z - .26, z + .26, dark, 0); }
P(-6, -12.6, 0, 5.02, 4.3, 3.6, 0x7a776f); P(-6, -12.6, 5, 5.3, 3.7, 3.6, cool);
{ const f = seg(rim[7], rim[5]).l && seg([7.9, -7.95], [1.4, -10.6]); signText(b, (u, y, d = 0) => f(f.l / 2 + u, y, d), '목포구등대', 0, T - .42, .85, { d: .62, hex: 0x27435c, bucket: 0 }); }

// Mast tower: 36 m from its foot on the shore to the vane, slim windows, corbelled gallery.
const TX = -6, TZ = -12.6, F = 5, R = y => mix(3.05, 2.2, y / 29), cuts = [0, 4, 8, 12, 16, 20, 24, 28];
for (let k = 1; k < cuts.length; k++) { P(TX, TZ, F + cuts[k - 1], F + cuts[k], R(cuts[k - 1]), R(cuts[k]), shade(white, .97 + (k % 2) * .05), 32); P(TX, TZ, F + cuts[k] - .05, F + cuts[k] + .03, R(cuts[k]) + .025, R(cuts[k]) + .025, 0xa3a7a6, 32); }
for (const [a, y] of [[-Math.PI / 2, 5], [-Math.PI / 2, 10], [-Math.PI / 2, 15], [-Math.PI / 2, 20], [-Math.PI / 2, 25], [Math.PI, 12], [Math.PI, 18], [Math.PI, 24]]) { const c = Math.cos(a), s = Math.sin(a), r = R(y + 1), f = (u, v, d = 0) => [TX + c * (r + d) - -s * u, v, TZ + s * (r + d) - c * u]; bar(b, f, -.42, .42, F + y, F + y + 1.9, -.1, .06, 0x8b9294); panel(b, f, -.3, .3, F + y + .12, F + y + 1.78, .07, y % 4 ? glass : LIT, y % 4 ? 0 : GLOW); }
P(TX, TZ, F + 28, F + 29.2, R(28), 3.35, cool, 32); P(TX, TZ, F + 29.2, F + 29.55, 3.5, 3.5, white, 32);
const D = F + 29.55; handrail(b, Array.from({ length: 19 }, (_, k) => [TX + Math.cos(k / 18 * TAU) * 3.35, D, TZ + Math.sin(k / 18 * TAU) * 3.35]), { h: 1.1, step: 1.2, hex: 0xa9afb0, r: .03 });
P(TX, TZ, D, D + 1.1, 1.75, 1.7, white); P(TX, TZ, D + 1.1, D + 1.2, 1.85, 1.85, cool);
for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, e = a + TAU / 16, q = (t, y, r = 1.6) => [TX + Math.cos(t) * r, y, TZ + Math.sin(t) * r]; addQuad(b, q(e, D + 1.2), q(a, D + 1.2), q(a, D + 3.5), q(e, D + 3.5), k % 2 ? 0x748d95 : 0xa79f80, k % 2 ? 0 : GLOW); addStrut(b, q(a, D + 1.2, 1.63), q(a, D + 3.5, 1.63), .04, white); addStrut(b, q(a, D + 2.35, 1.63), q(e, D + 2.35, 1.63), .025, white); }
P(TX, TZ, D + 3.5, D + 3.75, 2.05, 2.05, red); P(TX, TZ, D + 3.75, D + 4.5, 1.95, 1.45, red); P(TX, TZ, D + 4.5, D + 5.1, 1.45, .4, shade(red, 1.1)); P(TX, TZ, D + 5.1, D + 5.45, .28, .28, red, 12); addStrut(b, [TX, D + 5.4, TZ], [TX, F + 36, TZ], .04, dark);

// The light of 1908 at the end of its low keeper's house, with an arched porch, on
// a walled terrace cut into the slope east of the new light.
const OX = 83, OZ = 41, G = 24.4, ow = 0xbdb9ad, V = G + .55;
P(OX, OZ, G, V, 2.5, 2.45, 0x8d897f); P(OX, OZ, V, V + 3.3, 2.1, 1.98, ow); P(OX, OZ, V + 3.3, V + 3.5, 2.25, 2.4, 0xaaa69b); P(OX, OZ, V + 3.5, V + 3.65, 2.45, 2.45, ow);
handrail(b, Array.from({ length: 15 }, (_, k) => [OX + Math.cos(k / 14 * TAU) * 2.3, V + 3.65, OZ + Math.sin(k / 14 * TAU) * 2.3]), { h: .85, step: 1.1, hex: dark, r: .022, rails: 2 });
P(OX, OZ, V + 3.65, V + 4.55, 1.3, 1.28, ow, 20); P(OX, OZ, V + 4.55, V + 5.75, 1.15, 1.15, 0x5d757c, 14); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; addStrut(b, [OX + Math.cos(a) * 1.2, V + 4.55, OZ + Math.sin(a) * 1.2], [OX + Math.cos(a) * 1.2, V + 5.75, OZ + Math.sin(a) * 1.2], .03, ow); }
[[1.5, 5.75, 1.5, 5.85], [1.4, 5.85, 1.2, 6.25], [1.2, 6.25, .75, 6.6], [.75, 6.6, .15, 6.8]].forEach(([r, y, s, z]) => P(OX, OZ, V + y, V + z, r, s, 0x8f958f, 20));
addStrut(b, [OX, V + 6.75, OZ], [OX, V + 7.9, OZ], .025, dark); addStrut(b, [OX - .5, V + 7.5, OZ], [OX + .45, V + 7.5, OZ], .02, dark); addTri(b, [OX + .4, V + 7.35, OZ], [OX + .75, V + 7.5, OZ], [OX + .4, V + 7.65, OZ], dark); addTri(b, [OX + .4, V + 7.65, OZ], [OX + .75, V + 7.5, OZ], [OX + .4, V + 7.35, OZ], dark);
{ const N = 12, z0 = OZ + 1.7, z1 = OZ + 3.2, arch = (r, k) => [OX + Math.cos(Math.PI * k / N) * r, V + 1.75 + Math.sin(Math.PI * k / N) * r]; // porch vault
  for (let k = 0; k < N; k++) { const [ax, ay] = arch(1.25, k), [bx, by] = arch(1.25, k + 1), [cx, cy] = arch(.85, k), [dx, dy] = arch(.85, k + 1); addQuad(b, [ax, ay, z1], [ax, ay, z0], [bx, by, z0], [bx, by, z1], shade(ow, 1.03)); addQuad(b, [cx, cy, z1], [ax, ay, z1], [bx, by, z1], [dx, dy, z1], ow); addQuad(b, [cx, cy, z0], [cx, cy, z1], [dx, dy, z1], [dx, dy, z0], shade(ow, .8)); }
  for (const s of BOTH) addBox(b, OX + s * 1.05 - .2, OX + s * 1.05 + .2, G, V + 1.75, z0, z1, ow, 0); addBox(b, OX - .8, OX + .8, V, V + 2.5, OZ + 1.6, OZ + 2.08, 0x4c4238, 0);
  steps(b, { u: OX, w: 2.1, edge: z1, y0: G, y1: V, n: 2, hex: 0x9a968b, cheek: false });
  signText(b, (u, y, d = 0) => [OX + u, y, z1 + d], '구 등대', 0, V + 2.66, .24, { d: .02, hex: 0x3b3f40, bucket: 0 }); }
{ const x0 = OX + 1.4, x1 = OX + 7.6, z0 = OZ - 2.6, z1 = OZ + 1.6, h = 3; addBox(b, x0, x1, G, G + h, z0, z1, ow, 0); addBox(b, x0 - .08, x1 + .08, G, G + .4, z0 - .08, z1 + .08, 0x8d897f, 0); addBox(b, x0 - .25, x1 + .25, G + h, G + h + .24, z0 - .25, z1 + .25, 0xa6a297, 0);
  for (const [p, q, n] of [[[x0, z0], [x0, z1], 2], [[x1, z1], [x1, z0], 3], [[x1, z0], [x0, z0], 2]]) { const f = seg(p, q); for (let i = 0; i < n; i++) { const u = (i + .5) * f.l / n; if (p[0] === x0 && q[0] === x0) continue; bar(b, f, u - .55, u + .55, G + .95, G + 2.35, 0, .07, 0x8f8b80); for (const s of BOTH) panel(b, f, u + s * .24 - .2, u + s * .24 + .2, G + 1.03, G + 2.27, .08, glass); } } }
for (const [y0, y1, w, c] of [[13, G - .2, 0, 0x7f7b71], [G - .2, G, .12, 0xa5a299]]) addBox(b, OX - 4 - w, OX + 9 + w, y0, y1, OZ - 4 - w, OZ + 4.3 + w, c, 0);
handrail(b, [[OX - 3.9, G, OZ + 3], [OX - 3.9, G, OZ - 3.9], [OX + 8.9, G, OZ - 3.9], [OX + 8.9, G, OZ + 3]], { h: 1.05, step: 2.2, hex: steel, r: .03 });
await finishModel(b, id, { quantum: .004, fine: .8 });
