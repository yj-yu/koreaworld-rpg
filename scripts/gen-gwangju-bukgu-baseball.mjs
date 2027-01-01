// Gwangju ballpark (2014). Published: octagonal plan, home plate facing
// north-east, 99 m foul lines and 121 m centre, two storeys below and five
// above ground, cantilevered upper stand, open concourse, about 37 percent of
// the seats under the roof, red seats and a 36 x 20.2 m scoreboard. The stand,
// scoreboard and outfield sheds follow the open map outlines. The game terrain
// rises 10 m towards the outfield and cannot be cut, so the pitch stands at that
// level on the two lower storeys. Heights, facade, roof and lights are estimates.
import { GLOW, HUE, addQuad, addStrut, finishModel, jitter, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(2014, [.8, .76, .66]), id = 'gwangju-bukgu-baseball';
const P = 15, DECK = P + 9, SOFFIT = DECK + 4.4;       // pitch, open concourse, underside of the upper stand (pivot ground is y = 5)
const A = 55 * Math.PI / 180, HOME = [-36, 38];        // bearing of the field axis, home plate (metres east, south of the pivot)
const S = -Math.sin(A), C = Math.cos(A), W = (x, y, z) => [x * C - z * S, y, x * S + z * C]; // the side behind home plate becomes +Z
const mix = (a, c, t) => a + (c - a) * t, mx = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), clamp = t => Math.min(1, Math.max(0, t));
const sub = (p, q) => p.map((v, i) => v - q[i]);
function face(pts, to, hex, bucket = 0) {
  const q = pts.map(p => W(...p)), u = sub(q[2], q[0]), v = sub(q[3], q[1]), d = W(...to);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  addQuad(b, ...(n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0 ? q.reverse() : q), hex, bucket);
}
const rod = (p, q, r, hex) => addStrut(b, W(...p), W(...q), r, hex);
const prism = (pts, y0, y1, hex, top = hex, bucket = 0) => {
  const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], n = [q[1] - p[1], 0, p[0] - q[0]], s = n[0] * (p[0] - c[0]) + n[2] * (p[1] - c[1]) < 0 ? -1 : 1;
    face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], n.map(v => v * s), hex, bucket); });
  for (let i = 1; i < pts.length - 1; i += 2) { const t = [pts[0], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]]; face(t.map(p => [p[0], y1, p[1]]), [0, 1, 0], top); }
};

// Paired inner and outer corners of the faceted stand, from left field round to right field.
const I = [[-23.2, -58], [-35.7, -9.3], [-51.4, 7.8], [-54.7, 43.5], [-43.2, 54.4], [4.8, 50.9], [53.6, 59.1], [66.5, 68]];
const O = [[-61.9, -53.5], [-87.6, -12.3], [-97.4, 32], [-93.5, 64.3], [-79.4, 85.4], [.8, 105.7], [49.6, 93.9], [72.1, 77]];
const segs = []; // { p0, p1 (inner), o0, o1 (outer), f: facet, u0, u1 }
for (let f = 0; f < 7; f++) { const n = Math.max(2, Math.round(Math.hypot(...sub(O[f + 1], O[f])) / 6.4));
  for (let k = 0; k < n; k++) segs.push({ f, n, k, i0: mx(I[f], I[f + 1], k / n), i1: mx(I[f], I[f + 1], (k + 1) / n), o0: mx(O[f], O[f + 1], k / n), o1: mx(O[f], O[f + 1], (k + 1) / n) }); }
const seat = [0x7e2d28, 0x8a3530, 0x742824], conc = 0xa9a69e, white = 0xc9cbc8, steel = 0xb4b8b9, dark = 0x3b4146;

const upper = s => s.f < 6 && !(s.f === 0 && s.k < 2);
const rng = b.rng;
segs.forEach((s, i) => {
  const at = (t, u, y, d = 0) => { const p = mx(s.i0, s.i1, u), q = mx(s.o0, s.o1, u), l = Math.hypot(...sub(q, p)) || 1; return [mix(p[0], q[0], t) + (q[0] - p[0]) / l * d, y, mix(p[1], q[1], t) + (q[1] - p[1]) / l * d]; };
  const e = sub(s.o1, s.o0), l = Math.hypot(...e), out = [-e[1] / l, 0, e[0] / l], up = [0, 1, 0], c = at(1, .5, 0), m = at(0, .5, 0);
  if (out[0] * (c[0] - m[0]) + out[2] * (c[2] - m[2]) < 0) { out[0] *= -1; out[2] *= -1; }
  const back = out.map(v => -v);
  const g = (u, y, d = 0) => { const p = mx(s.o0, s.o1, u); return [p[0] + out[0] * d, y, p[1] + out[2] * d]; };
  const strip = (u0, u1, y0, y1, d, hex, k = 0) => face([g(u0, y0, d), g(u1, y0, d), g(u1, y1, d), g(u0, y1, d)], out, hex, k);
  const slab = (u0, u1, y0, y1, d0, d1, hex) => { strip(u0, u1, y0, y1, d1, hex); face([g(u0, y1, d0), g(u1, y1, d0), g(u1, y1, d1), g(u0, y1, d1)], up, hex); face([g(u0, y0, d0), g(u1, y0, d0), g(u1, y0, d1), g(u0, y0, d1)], [0, -1, 0], shade(hex, .8)); };
  const end = s.f === 6, L1 = end ? .8 : .5, y1 = end ? mix(DECK, P + 3.4, (s.k + 1) / s.n) : DECK, y0 = end ? mix(DECK, P + 3.4, s.k / s.n) : DECK;
  const tier = (rows, t0, t1, a0, a1, b0, b1, off = 0) => {
    // A plain slope under the rows is what stays in view from far away.
    face([at(t0, 0, a0 - 1), at(t0, 1, a1 - 1), at(t1, 1, b1 - 1), at(t1, 0, b0 - 1)], [back[0], 1, back[2]], seat[i % 3]);
    for (let j = 0; j < rows; j++) {
    const v = j / rows, w = (j + 1) / rows, ta = mix(t0, t1, v) + .0006, tb = mix(t0, t1, w), h = (r, n) => n ? mix(a1, b1, r) : mix(a0, b0, r);
    const aisle = i % 2 === off;
    const [q0, q1] = aisle ? [.17, .998] : [.002, .998], col = shade(seat[(i + j * 2) % 3], .88 + rng() * .24);
    face([at(ta, q0, h(v, 0)), at(ta, q1, h(v, 1)), at(ta, q1, h(w, 1)), at(ta, q0, h(w, 0))], back, col);
    if (aisle) face([at(ta, .002, h(v, 0)), at(ta, q0, h(v, 0)), at(ta, q0, h(w, 0)), at(ta, .002, h(w, 0))], back, 0xb5b2a9);
    // Seat backs and pans fill each tread; the stair aisle stays concrete.
    face([at(ta, q0, h(w, 0)), at(ta, q1, h(w, 1)), at(tb, q1, h(w, 1)), at(tb, q0, h(w, 0))], up, shade(col, .82));
    if (aisle) face([at(ta, .002, h(w, 0)), at(ta, q0, h(w, 0)), at(tb, q0, h(w, 0)), at(tb, .002, h(w, 0))], up, 0x9d9a92);
  } };
  // Field wall, lower stand, open concourse with lit counters at its back.
  face([at(0, 0, P), at(0, 1, P), at(0, 1, P + 1.2), at(0, 0, P + 1.2)], back, 0x2c4a42);
  tier(10, 0, L1, P + 1.2, P + 1.2, y0, y1);
  face([at(L1, 0, y0), at(L1, 1, y1), at(1, 1, y1), at(1, 0, y0)], up, i % 2 ? 0x8f8c85 : 0x97948c);
  if (end) { strip(0, 1, 0, y1, 0, conc); strip(.04, .96, P - 4, P - .6, .06, 0x465c66); slab(0, 1, y1, Math.max(y0, y1) + 1, -.3, .1, white); return; }
  if (upper(s)) {
    const T = .8;
    face([at(T, 0, DECK), at(T, 1, DECK), at(T, 1, SOFFIT), at(T, 0, SOFFIT)], back, 0x7d7a74);
    face([at(T, .1, DECK + 1, -.05), at(T, .9, DECK + 1, -.05), at(T, .9, DECK + 2.9, -.05), at(T, .1, DECK + 2.9, -.05)], back, [0xc2a878, 0x93a7a8, 0xb58c66][i % 3], GLOW);
    // Upper stand: soffit, glazed suite front, seats and rim.
    const U0 = .4, U1 = .93, R = SOFFIT + 9.2;
    face([at(U0, 0, SOFFIT), at(U0, 1, SOFFIT), at(1, 1, SOFFIT), at(1, 0, SOFFIT)], [0, -1, 0], 0x86847e);
    face([at(U0, 0, SOFFIT), at(U0, 1, SOFFIT), at(U0, 1, SOFFIT + 1.3), at(U0, 0, SOFFIT + 1.3)], back, i % 4 ? white : 0x7e2d28);
    face([at(U0, 0, SOFFIT + 1.3, .1), at(U0, 1, SOFFIT + 1.3, .1), at(U0, 1, SOFFIT + 2, .1), at(U0, 0, SOFFIT + 2, .1)], back, 0x7f959c);
    tier(9, U0 + .02, U1, SOFFIT + 1.3, SOFFIT + 1.3, R, R, 1);
    face([at(U1, 0, R), at(U1, 1, R), at(1, 1, R), at(1, 0, R)], up, 0x8f8c85);
    if (i % 2 === 0) rod(at(.62, 0, DECK), at(.62, 0, SOFFIT), .4, conc);
    // Roof: a thin white canopy on a tapering truss, folded at the corners.
    const YB = R + 3.2, YF = R + 6.4, rt = (t, u, d = 0) => at(t, u, mix(YF, YB, (t - .52) / .52) + d);
    face([rt(.52, 0, .5), rt(.52, 1, .5), rt(1.04, 1, .5), rt(1.04, 0, .5)], up, i % 2 ? 0xc6c8c4 : 0xbdc0bd);
    face([rt(.52, 0), rt(.52, 1), rt(1.04, 1), rt(1.04, 0)], [0, -1, 0], 0x9da2a3);
    face([rt(.52, 0, -.25), rt(.52, 1, -.25), rt(.52, 1, .6), rt(.52, 0, .6)], back, white);
    face([rt(1.04, 0, -.35), rt(1.04, 1, -.35), rt(1.04, 1, .6), rt(1.04, 0, .6)], out, white);
    if (i % 2 === 0) { const f = at(1, 0, R - 5, .4), top = rt(1.0, 0, -.2), low = rt(.84, 0, -2.1), tip = rt(.54, 0, -.3), mid = rt(.7, 0, -.1);
      rod(f, top, .32, steel); rod(at(.93, 0, R), low, .24, steel); rod(top, low, .18, steel); rod(low, tip, .2, steel); rod(low, mid, .13, steel); rod(rt(.84, 0, -.1), low, .13, steel); }
    if (i % 2) face([rt(.6, .2, -.12), rt(.6, .8, -.12), rt(.63, .8, -.14), rt(.63, .2, -.14)], [0, -1, 0], 0xe8e2d0, GLOW);
    // Outer screen of upright white fins over a dark recess, with a red band.
    strip(0, 1, SOFFIT, R, -.5, 0x7d8386);
    for (let k = 0; k < 6; k++) { const u = (k + .5) / 6; face([g(u - .035, SOFFIT + .4, .25), g(u + .035, SOFFIT + .4, .25), g(u + .035, R + 1, .75), g(u - .035, R + 1, .75)], out, k % 2 ? white : 0xb3b7b6);
      face([g(u - .035, SOFFIT + .4, -.4), g(u - .035, SOFFIT + .4, .25), g(u - .035, R + 1, .75), g(u - .035, R + 1, -.4)], [-e[0], 0, -e[1]], 0x8f9596); }
    slab(0, 1, SOFFIT - .5, SOFFIT + .4, -.5, .5, white); slab(0, 1, R + .8, R + 1.3, -1, .85, white); strip(0, 1, SOFFIT + 5, SOFFIT + 5.25, .56, 0x7e2d28);
  } else if (s.f === 0) face([at(.5, 0, DECK), at(.5, 1, DECK), at(.5, 1, DECK + 1), at(.5, 0, DECK + 1)], back, 0x8fa0a5);
  // Lower storeys: stone base, two glazed floors between columns, open concourse rail.
  strip(0, 1, 0, 9, 0, 0x7f7a70);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) strip(k / 2 + .008, (k + 1) / 2 - .008, 3.6 + j * 1.8, 5.35 + j * 1.8, .05, jitter(b, 0x8b867b, .09));
  for (const [a, h] of [[9, 13.6], [14.4, DECK - 5], [DECK - 4.2, DECK - .6]]) {
    slab(0, 1, a - .1, a + .5, -1, .35, conc); strip(0, 1, a + .5, h + .95, -.35, 0x4a5358);
    for (let k = 0; k < 4; k++) { const lit = (i * 3 + k * 5 + Math.round(a)) % 9 < 2; strip(k / 4 + .012, (k + 1) / 4 - .012, a + .6, h, -.3, lit ? 0x77705e : jitter(b, 0x40606d, .16), lit ? GLOW : 0); }
  }
  slab(0, 1, DECK - .6, DECK + .25, -1, .5, white);
  strip(0, 1, DECK + .25, DECK + 1.15, .3, 0x82969c); slab(0, 1, DECK + 1.15, DECK + 1.25, .22, .36, steel);
  const col = s.k === 0 ? .5 : .32, gate = s.f === 3;
  if (i % 2 === 0 || s.k === 0) { // buttress column to the upper stand
    const w = col / 3.2, hi = upper(s) ? SOFFIT : DECK;
    face([g(-w * .5 + .02, 0, 1.5), g(w * .5 + .02, 0, 1.5), g(w * .5 + .02, hi, .9), g(-w * .5 + .02, hi, .9)], out, conc);
    for (const q of [-1, 1]) face([g(q * w * .5 + .02, 0, -.2), g(q * w * .5 + .02, 0, 1.5), g(q * w * .5 + .02, hi, .9), g(q * w * .5 + .02, hi, -.2)], [e[0] * q, 0, e[1] * q], shade(conc, .82));
  }
  if (gate) { // main gate behind home plate; the ground stands at about y = 8 here
    strip(.06, .94, 7.6, 12.6, .3, 0x6f8a92, GLOW); for (const u of [.06, .28, .5, .72, .94]) strip(u - .012, u + .012, 7.6, 12.6, .36, dark); strip(.06, .94, 10.2, 10.4, .37, dark);
    slab(0, 1, 12.8, 13.5, 0, 5.5, white); slab(0, 1, 0, 7.6, 0, 4.4, 0x98938a); for (let j = 1; j < 8; j++) slab(0, 1, 0, 7.6 - j * .42, 0, 4.4 + j * .45, j % 2 ? 0xa39e94 : 0x938e84);
    rod(g(.5, 7.5, 5), g(.5, 12.8, 5), .16, steel);
  }
});
// End walls of the stand, so the section is closed.
for (const [i, o, to] of [[I[0], O[0], [.3, 0, -1]], [I[7], O[7], [1, 0, .2]]]) {
  const full = to[2] < 0; face([[i[0], 0, i[1]], [o[0], 0, o[1]], [o[0], full ? DECK : P + 3.4, o[1]], [i[0], P + 1.2, i[1]]], to, conc);
}
for (const n of [segs.findIndex(upper), segs.findLastIndex(upper) + 1]) {
  const s = segs[n], p = t => mx(s.i0, s.o0, t), a = p(.4), m = p(.93), o = p(1), R = SOFFIT + 9.2, to = n < 9 ? [.2, 0, -1] : [1, 0, .1];
  face([[a[0], SOFFIT, a[1]], [o[0], SOFFIT, o[1]], [m[0], R, m[1]], [a[0], SOFFIT + 1.3, a[1]]], to, 0xb6b4ac); face([[o[0], SOFFIT, o[1]], [o[0], R, o[1]], [m[0], R, m[1]], [m[0], R, m[1]]], to, 0xb6b4ac);
}
// Covered escalators climb the long south and west facades to the concourse.
for (const f of [1, 4]) {
  const e = sub(O[f + 1], O[f]), l = Math.hypot(...e), n = [-e[1] / l, e[0] / l], s = n[0] * O[f][0] + n[1] * O[f][1] < 0 ? -1 : 1, q = (d, w, y) => [O[f][0] + e[0] / l * d + n[0] * s * w, y, O[f][1] + e[1] / l * d + n[1] * s * w];
  const D0 = l * (f === 4 ? .22 : .12), D1 = D0 + 27, Y0 = 4, N = 9, to = [n[0] * s, 0, n[1] * s];
  for (let k = 0; k < N; k++) { const d0 = mix(D0, D1, k / N), d1 = mix(D0, D1, (k + 1) / N), h0 = mix(Y0, DECK, k / N), h1 = mix(Y0, DECK, (k + 1) / N), Q = (d, w, y) => q(d, w, y);
    face([Q(d0, 5.2, h0 - 1), Q(d1, 5.2, h1 - 1), Q(d1, 5.2, h1 + .9), Q(d0, 5.2, h0 + .9)], to, 0x9ba0a1);
    face([Q(d0, 5.2, h0 + 1), Q(d1, 5.2, h1 + 1), Q(d1, 5.2, h1 + 3), Q(d0, 5.2, h0 + 3)], to, k % 3 === 1 ? 0x9a977f : jitter(b, 0x5b7985, .1), k % 3 === 1 ? GLOW : 0);
    face([Q(d0, 1.6, h0 + 3.2), Q(d1, 1.6, h1 + 3.2), Q(d1, 5.5, h1 + 3.2), Q(d0, 5.5, h0 + 3.2)], [0, 1, 0], white);
    face([Q(d0, 1.6, h0 - 1), Q(d1, 1.6, h1 - 1), Q(d1, 5.2, h1 - 1), Q(d0, 5.2, h0 - 1)], [0, -1, 0], 0x85878a);
    face([Q(d0, 5.5, h0 + 2.95), Q(d1, 5.5, h1 + 2.95), Q(d1, 5.5, h1 + 3.2), Q(d0, 5.5, h0 + 3.2)], to, white);
    if (k % 3 === 2) { rod(Q(d1, 5, h1 - 1), Q(d1, 5, 0), .3, conc); rod(Q(d1, 2, h1 - 1), Q(d1, 2, 0), .3, conc); } }
  prism([q(D0 - 5, 1.2, 0), q(D0, 1.2, 0), q(D0, 5.6, 0), q(D0 - 5, 5.6, 0)].map(p => [p[0], p[2]]), 0, Y0 + 3.2, 0x5c747d, white);
  prism([q(D1, 0, 0), q(D1 + 4, 0, 0), q(D1 + 4, 5.5, 0), q(D1, 5.5, 0)].map(p => [p[0], p[2]]), DECK - .6, DECK + .1, white); rod(q(D1 + 3.5, 5, 0), q(D1 + 3.5, 5, DECK), .35, conc);
}

// Field in polar form about home plate: th = 0 left foul line, 90 right foul line.
const T0 = 10 * Math.PI / 180, dir = th => [Math.sin(T0 + th), -Math.cos(T0 + th)], q90 = Math.PI / 2;
const fence = th => 99 + 22 * Math.sin(2 * th), fp = (th, r, y) => { const d = dir(th); return [HOME[0] + d[0] * r, y, HOME[1] + d[1] * r]; };
const flat = (pts, y, hex) => face(pts.map(p => [p[0], y, p[2] ?? p[1]]), [0, 1, 0], hex), turf = [0x486a36, 0x55763f], clay = 0x8d5e40;
// Foul ground to the stands, then warning track, mown outfield and infield.
const ring = [...segs.map(s => s.i0), segs.at(-1).i1], hub = [HOME[0], P - .06, HOME[1]];
for (let i = 1; i < ring.length; i++) { const p = [ring[i - 1][0], P - .06, ring[i - 1][1]], q = [ring[i][0], P - .06, ring[i][1]]; const a = mx(hub, p, .86), c = mx(hub, q, .86);
  face([hub, a, c, c], [0, 1, 0], turf[0]); face([a, p, q, c], [0, 1, 0], clay); }
{ const a = [I[0][0], P - .06, I[0][1]], c = [I[7][0], P - .06, I[7][1]]; face([hub, a, fp(0, fence(0), P - .06), fp(0, 40, P - .06)], [0, 1, 0], turf[0]); face([hub, c, fp(q90, fence(q90), P - .06), fp(q90, 40, P - .06)], [0, 1, 0], turf[0]); }
const TH = 20, arc = th => 29 + 9 * Math.sin(2 * th);
for (let i = 0; i < TH; i++) { const a = i / TH * q90, c = (i + 1) / TH * q90;
  for (let k = 0; k < 8; k++) { const r = (th, n) => mix(arc(th), fence(th) - 5, n / 8); face([fp(a, r(a, k), P), fp(c, r(c, k), P), fp(c, r(c, k + 1), P), fp(a, r(a, k + 1), P)], [0, 1, 0], turf[(k + (i >> 1)) % 2]); }
  face([fp(a, fence(a) - 5, P), fp(c, fence(c) - 5, P), fp(c, fence(c), P), fp(a, fence(a), P)], [0, 1, 0], 0x7d5340);
  face([hub, fp(a, arc(a), P - .03), fp(c, arc(c), P - .03), hub].map((p, j) => j % 3 ? p : [p[0], P - .03, p[2]]), [0, 1, 0], clay);
  // Padded fence with a yellow line, then the grass bank and its crest path.
  const F = (th, d, y) => fp(th, fence(th) + d, y), in_ = dir((a + c) / 2 + 0).map(v => -v), to = [in_[0], 0, in_[1]];
  face([F(a, 0, P), F(c, 0, P), F(c, 0, P + 2.5), F(a, 0, P + 2.5)], to, i % 5 === 2 ? 0x31566a : 0x24483f); face([F(a, -.02, P + 2.36), F(c, -.02, P + 2.36), F(c, -.02, P + 2.5), F(a, -.02, P + 2.5)], to, 0xb59a3c);
  const edge = th => th < .12 || th > q90 - .12 ? .55 : 1, w = [[0, P + 2.5], [1.2, P + 2.6], [11, P + 5], [17, P + 5], [25, P + 1.5], [32, 0]];
  for (let k = 1; k < w.length; k++) face([F(a, w[k - 1][0] * edge(a), w[k - 1][1]), F(c, w[k - 1][0] * edge(c), w[k - 1][1]), F(c, w[k][0] * edge(c), w[k][1]), F(a, w[k][0] * edge(a), w[k][1])], [-to[0] * (k > 3), 1, -to[2] * (k > 3)], k === 1 || k === 3 ? 0x9a958a : k === 5 ? 0x5d6b44 : jitter(b, 0x55743c, .07));
}
for (const th of [0, q90]) { const o = dir(th === 0 ? -.03 : q90 + .03), w = [[0, P + 2.5], [6, P + 5], [9.4, P + 5], [17.6, 0]], z = fp(th, fence(th), 0); face([[z[0], 0, z[2]], ...[fp(th, fence(th) + 17.6, 0), fp(th, fence(th) + 9.4, P + 5), fp(th, fence(th), P + 2.5)]], [o[0] - dir(th)[0], 0, o[1] - dir(th)[1]], 0x817c72);
  rod(fp(th, fence(th), P), fp(th, fence(th), P + 13), .14, 0xc2a13c); }
// Infield grass, base paths, plate circle, mound, lines and bases.
const base = (u, v, y) => { const l = dir(0), r = dir(q90); return [HOME[0] + l[0] * u + r[0] * v, y, HOME[1] + l[1] * u + r[1] * v]; };
for (let k = 0; k < 5; k++) { const a = 2.6 + k * 4.45, c = a + 4.45; face([base(a, 2.6, P), base(c, 2.6, P), base(c, 24.85, P), base(a, 24.85, P)], [0, 1, 0], turf[k % 2]); }
const disc = (u, v, r, y, hex, n = 14) => { for (let i = 0; i < n; i += 2) { const q = j => base(u + Math.cos(j / n * 6.2832) * r, v + Math.sin(j / n * 6.2832) * r, y); face([base(u, v, y), q(i), q(i + 1), q(i + 2)], [0, 1, 0], hex); } };
disc(0, 0, 4.2, P + .02, clay); disc(13, 13, 2.75, P + .16, 0x9a6a49); for (let i = 0; i < 14; i++) { const q = (j, r, y) => base(13 + Math.cos(j / 14 * 6.2832) * r, 13 + Math.sin(j / 14 * 6.2832) * r, y); face([q(i, 2.75, P + .16), q(i + 1, 2.75, P + .16), q(i + 1, 3.6, P), q(i, 3.6, P)], [0, 1, 0], 0x8f6143); }
for (const [u0, u1, v0, v1] of [[1, 98.6, -.08, .08], [-.08, .08, 1, 98.6], [-.9, 1, 1, 1.12], [-.9, 1, -1.12, -1], [-.9, 1, 2.2, 2.32], [-.9, 1, -2.32, -2.2]]) face([base(u0, v0, P + .04), base(u1, v0, P + .04), base(u1, v1, P + .04), base(u0, v1, P + .04)], [0, 1, 0], 0xd0cec2);
for (const [u, v] of [[0, 0], [27.4, 0], [0, 27.4], [27.4, 27.4], [13, 13]]) face([base(u - .3, v - .3, P + .2), base(u + .3, v - .3, P + .2), base(u + .3, v + .3, P + .2), base(u - .3, v + .3, P + .2)], [0, 1, 0], 0xd6d4ca);
// Dugouts, and the net behind home plate on slim posts.
for (const [p, q] of [[mx(I[1], I[2], .35), mx(I[2], I[3], .3)], [mx(I[4], I[5], .15), mx(I[4], I[5], .55)]]) { const n = mx(HOME, mx(p, q, .5), 1), d = sub(HOME, n), l = Math.hypot(...d), k = d.map(v => v / l * 2.8), Q = [p, q, [q[0] + k[0], q[1] + k[1]], [p[0] + k[0], p[1] + k[1]]];
  face(Q.map(v => [v[0], P + 2.3, v[1]]), [0, 1, 0], 0x55626a); face([[Q[3][0], P + 1.9, Q[3][1]], [Q[2][0], P + 1.9, Q[2][1]], [Q[2][0], P + 2.3, Q[2][1]], [Q[3][0], P + 2.3, Q[3][1]]], [k[0], 0, k[1]], 0x7e2d28); face([[p[0] + k[0] * .1, P, p[1] + k[1] * .1], [q[0] + k[0] * .1, P, q[1] + k[1] * .1], [q[0] + k[0] * .1, P + 2.3, q[1] + k[1] * .1], [p[0] + k[0] * .1, P + 2.3, p[1] + k[1] * .1]], [k[0], 0, k[1]], 0x2f3a40); for (const v of [Q[2], Q[3], mx(Q[2], Q[3], .5)]) rod([v[0], P, v[1]], [v[0], P + 2, v[1]], .07, steel); }
const net = [mx(I[2], I[3], .55), I[3], I[4], mx(I[4], I[5], .3)];
net.forEach((p, i) => { rod([p[0], P, p[1]], [p[0], P + 11, p[1]], .13, dark); if (i) { const q = net[i - 1]; for (const h of [4, 7.5, 11]) rod([q[0], P + h, q[1]], [p[0], P + h, p[1]], .035, 0x59605f); } });

// Scoreboard on its mapped 35 m line behind centre field, blank panels only.
{ const p = [69.3, -54.2], q = [89, -25.4], d = mx(p, q, .5), n0 = sub(HOME, d), ln = Math.hypot(...n0), n = n0.map(v => v / ln), Y = P + 8.6, H = 20.2;
  const at = (u, y, o) => { const v = mx(p, q, u); return [v[0] + n[0] * o, y, v[1] + n[1] * o]; }, plate = (u0, u1, y0, y1, o, hex, k = 0) => face([at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o)], [n[0], 0, n[1]], hex, k);
  const box = (u0, u1, y0, y1, hex) => prism([at(u0, 0, -1), at(u1, 0, -1), at(u1, 0, 1), at(u0, 0, 1)].map(v => [v[0], v[2]]), y0, y1, hex);
  box(0, 1, Y, Y + H, 0x30363a); box(.12, .88, P + 1, Y, 0x24403a);
  for (const u of [.04, .35, .65, .96]) { rod(at(u, 0, -1.3), at(u, Y + H, -1.3), .45, steel); rod(at(u, P - 3, -7), at(u, Y + H * .7, -1.3), .28, steel); }
  for (let k = 0; k < 6; k++) rod(at(.04, Y + k * 4, -1.35), at(.96, Y + k * 4, -1.35), .16, steel);
  plate(.02, .98, Y + .6, Y + H - .6, 1.03, 0x1f2a31);
  plate(.27, .73, Y + 5.4, Y + H - 1.6, 1.06, 0x3b5a66, GLOW);
  for (const s of [0, 1]) for (let k = 0; k < 9; k++) { const u = s ? .76 : .045, y = Y + 5.6 + k * 1.42; plate(u, u + .135, y, y + .85, 1.06, k === 8 ? 0x7e4b3c : 0x4d5a5c, k % 2 ? 0 : GLOW); plate(u + .15, u + .185, y, y + .85, 1.06, 0x8c7f58, GLOW); }
  for (let k = 0; k < 14; k++) for (const j of [0, 1]) plate(.06 + k * .063, .1 + k * .063, Y + 1.3 + j * 1.8, Y + 2.5 + j * 1.8, 1.06, k ? 0x46525a : 0x8a5448, (k + j) % 3 ? 0 : GLOW);
  for (const [u, y] of [[-.035, Y + H * .55], [.5, Y + H + 1.7], [1.035, Y + H * .55]]) face([at(u - .045, y, 1), at(u, y - 1.55, 1), at(u + .045, y, 1), at(u, y + 1.55, 1)], [n[0], 0, n[1]], 0xa98f4e, GLOW); // base lamps
}
// Mapped outfield sheds: concession rows with open counters under flat roofs.
for (const [pts, y] of [[[[6, -72.2], [5.8, -62.9], [17.1, -61.6], [22.7, -59.9], [26.6, -75.6], [7, -77.8]], P + 7.6], [[[-24.3, -73.9], [-22.6, -68.8], [-7.7, -72], [6, -72.2], [7, -77.8], [-8.7, -77.6]], P + 7], [[[60, -58.2], [55.2, -63.2], [44.4, -69.3], [41.2, -63.6], [50.2, -57.9], [55.6, -52.9]], P + 8]]) {
  const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), big = pts.map(p => mx(c, p, 1.05));
  prism(pts, 4, y, 0x8d8a83); prism(big, y, y + .5, white, 0xaeb0ad);
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(...sub(q, p)); if (l < 6) return; let n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; if (n[0] * (p[0] - c[0]) + n[1] * (p[1] - c[1]) < 0) n = n.map(v => -v);
    const k = Math.round(l / 3.6); for (let j = 0; j < k; j++) { const a = mx(p, q, (j + .1) / k), e = mx(p, q, (j + .9) / k), o = v => [v[0] + n[0] * .06, v[1] + n[1] * .06], A1 = o(a), E1 = o(e); face([[A1[0], y - 2, A1[1]], [E1[0], y - 2, E1[1]], [E1[0], y - .5, E1[1]], [A1[0], y - .5, A1[1]]], [n[0], 0, n[1]], j % 3 ? 0x47585f : 0xb39b70, j % 3 ? 0 : GLOW); } });
}
// Six floodlight masts: four behind the stand, two in the outfield.
for (const [x, z, y0, y1] of [[-79, -37, 0, 48], [-101, 30, 0, 51.6], [-79, 91, 0, 51.6], [6, 109, 0, 51.6], [63, 88, 0, 48], [33, -85, 0, 48]].slice(0, 6)) {
  const t = Math.atan2(20 - x, -5 - z), f = [Math.sin(t), Math.cos(t)], r = [f[1], -f[0]], p = (u, y, d) => [x + r[0] * u + f[0] * d, y, z + r[1] * u + f[1] * d];
  for (const u of [-1.1, 1.1]) rod(p(u, y0, 0), p(u * .7, y1 - 7, 0), .26, white);
  const n = Math.round((y1 - y0 - 8) / 5); for (let k = 0; k < n; k++) { const h = v => mix(y0 + 2, y1 - 8, v / n); rod(p(k % 2 ? 1 : -1, h(k), 0), p(k % 2 ? -.95 : .95, h(k + 1), 0), .1, steel); }
  for (let k = 0; k < 5; k++) { const y = y1 - 7.6 + k * 1.6; rod(p(-4, y - .1, -.1), p(4, y - .1, -.1), .1, steel); for (let j = 0; j < 7; j++) { const u = -3.6 + j * 1.2; face([p(u - .45, y, .35), p(u + .45, y, .35), p(u + .45, y + .85, .05), p(u - .45, y + .85, .05)], [f[0], -.3, f[1]], 0xd7d5c8, GLOW); } }
  face([p(-4.1, y1 - 7.8, -.05), p(4.1, y1 - 7.8, -.05), p(4.1, y1, -.05), p(-4.1, y1, -.05)], [-f[0], 0, -f[1]], 0x6b7072); face([p(-4.1, y1 - 7.8, -.03), p(4.1, y1 - 7.8, -.03), p(4.1, y1, -.03), p(-4.1, y1, -.03)], [f[0], 0, f[1]], 0x5a5f61);
}
await finishModel(b, id, { quantum: .004, fine: 2 });
