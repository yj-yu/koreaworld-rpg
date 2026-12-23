// Jeju World Cup Stadium, Seogwipo. The plan follows the open map outline: a
// covered crescent stand on the west and a straight open stand on the east.
// Published: 48.5 m high, six masts, a boat-net sail roof over one side and a
// pitch 14 m below grade. Terrain cannot be cut here, so the bowl is drawn as
// a low oreum with its pitch just above the uphill ground. The rest is estimated.
import { GLOW, HUE, addPolyFrustum, addQuad, addStrut, finishModel, jitter, mulberry32, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(2002, [.8, .74, .6]), id = 'jeju-worldcup-stadium', rng = mulberry32(46);
const G = 7, P = 11.6, TOP = 55.5;          // pivot ground, pitch, mast tips (model y)
const CX = 15, A = 41.5, B = 61;            // pitch centre (metres east of the pivot) and inner bowl half axes
const mix = (a, c, t) => a + (c - a) * t, clamp = t => Math.min(1, Math.max(0, t));
const ease = (a, c, t) => { t = clamp((t - a) / (c - a)); return t * t * (3 - 2 * t); };
// East, up, south to model axes: the west facade is the front (+Z).
const W = (x, y, z) => [z, y, -x];
const sub = (p, q) => p.map((v, i) => v - q[i]);
// Quad in map axes, turned to face `to` (a direction in map axes).
function face(pts, to, hex, bucket = 0) {
  const q = pts.map(p => W(...p)), u = sub(q[2], q[0]), v = sub(q[3], q[1]), d = W(...to);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  addQuad(b, ...(n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0 ? q.reverse() : q), hex, bucket);
}
const rod = (p, q, r, hex) => addStrut(b, W(...p), W(...q), r, hex);
const block = (x0, x1, y0, y1, z0, z1, hex, bucket = 0) => {
  const m = [(x0 + x1) / 2, 0, (z0 + z1) / 2], c = (x, y, z) => [x, y, z];
  for (const x of [x0, x1]) face([c(x, y0, z0), c(x, y0, z1), c(x, y1, z1), c(x, y1, z0)], [x - m[0], 0, 0], hex, bucket);
  for (const z of [z0, z1]) face([c(x0, y0, z), c(x1, y0, z), c(x1, y1, z), c(x0, y1, z)], [0, 0, z - m[2]], hex, bucket);
  face([c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, z1), c(x0, y1, z1)], [0, 1, 0], hex, bucket);
};

// Plan of the bowl. a = 0 east, 90 degrees south, 180 west.
const N = 108, ang = i => i / N * Math.PI * 2;
const power = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
const inner = a => [CX + A * power(Math.cos(a), 5), B * power(Math.sin(a), 5)];
const west = a => ease(-.12, .3, -Math.cos(a));
const outer = a => { const c = Math.cos(a), s = Math.sin(a), k = west(a);
  return [CX + mix(75, 124, ease(-.1, .5, -c)) * power(c, mix(3.2, 2.25, k)), mix(89, 107, k) * power(s, mix(3.2, 2.25, k))]; };
const at = (a, t) => { const p = inner(a), q = outer(a); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
const low = a => P + 1.2 + mix(5.6, 9.4, Math.abs(Math.cos(a)) ** 1.5);
const high = a => Math.max(low(a) + .1, mix(low(a), 29.8, ease(.02, .75, -Math.cos(a))));
const lowT = a => mix(.72, .4, west(a));
const seat = [0xa8643c, 0xb27648, 0xb48f58, 0x9c5c3c];

// Seat rows as real steps. The aisles are pale concrete.
function tier(i, rows, t0, t1, y0, y1, colour) {
  const a = ang(i), c = ang(i + 1), dir = [CX - at(a, .5)[0], 0, -at(a, .5)[1]];
  for (let j = 0; j < rows; j++) {
    const f = j / rows, g = (j + 1) / rows, hex = colour(j);
    const [p, q] = [at(a, mix(t0(a), t1(a), f)), at(c, mix(t0(c), t1(c), f))], [r, s] = [at(a, mix(t0(a), t1(a), g)), at(c, mix(t0(c), t1(c), g))];
    const ya = mix(y0(a), y1(a), f), yc = mix(y0(c), y1(c), f), za = mix(y0(a), y1(a), g), zc = mix(y0(c), y1(c), g);
    face([[p[0], ya, p[1]], [q[0], yc, q[1]], [q[0], zc, q[1]], [p[0], za, p[1]]], dir, hex);
    face([[p[0], za, p[1]], [q[0], zc, q[1]], [s[0], zc, s[1]], [r[0], za, r[1]]], [0, 1, 0], shade(0x9a978f, .85 + rng() * .15));
  }
}
const wall = (i, t0, t1, y0, y1, side, hex, bucket = 0) => {
  const a = ang(i), c = ang(i + 1), p = at(a, t0(a)), q = at(c, t0(c)), r = at(a, t1(a)), s = at(c, t1(c));
  const o = [p[0] - CX, 0, p[1]].map(v => v * side);
  face([[p[0], y0(a), p[1]], [q[0], y0(c), q[1]], [s[0], y1(c), s[1]], [r[0], y1(a), r[1]]], side ? o : [0, 1, 0], hex, bucket);
};
const one = () => 1, zero = () => 0, k = v => () => v;
for (let i = 0; i < N; i++) {
  const a = ang(i + .5), w = west(a), aisle = i % 6 === 0;
  wall(i, zero, zero, k(P - .2), k(P + 1.2), -1, 0x55585c);
  const pick = j => aisle ? 0x8f8c84 : shade(seat[(Math.floor(i / 6) * 2 + Math.floor(rng() * 1.5) + (j > 6 ? 1 : 0)) % 4], .85 + rng() * .3);
  tier(i, 10, zero, lowT, k(P + 1.2), low, pick);
  if (w > .02) {
    // Suite level between the tiers, then the upper stand.
    const y2 = c => mix(low(c), low(c) + 3.4, west(c)), t2 = c => lowT(c) + .05;
    wall(i, lowT, t2, low, low, 0, 0x8a8881);
    wall(i, t2, t2, low, y2, -1, i % 3 ? 0x36505e : 0x8f8b82, i % 3 === 1 ? GLOW : 0);
    tier(i, 9, t2, k(.95), y2, c => Math.max(y2(c), high(c)), pick);
    wall(i, k(.95), one, high, high, 0, 0x9b9890);
  } else {
    // Rim promenade behind the open stands.
    wall(i, lowT, one, low, low, 0, i % 2 ? 0x8f8a80 : 0x98938a);
  }
  // Parapet.
  const rim = c => Math.max(high(c), low(c));
  wall(i, one, one, rim, c => rim(c) + 1, 1, 0xaaa69c);
  const p = at(a, 1), n = [p[0] - CX, 0, p[1] * 1.1], l = Math.hypot(n[0], n[2]), o = [n[0] / l, 0, n[2] / l];
  const e0 = at(ang(i), 1), e1 = at(ang(i + 1), 1);
  const strip = (d0, d1, u0, u1, y0, y1, hex, bucket = 0, to = o) => { // facade strip along this segment, d outwards
    const g = (u, d) => [mix(e0[0], e1[0], u) + o[0] * d, mix(e0[1], e1[1], u) + o[2] * d], A0 = g(u0, d0), B0 = g(u1, d0), A1 = g(u0, d1), B1 = g(u1, d1);
    const h = (v, u) => typeof v === 'number' ? v : mix(v[0], v[1], u); // level, or a height at each end
    face([[A0[0], h(y0, u0), A0[1]], [B0[0], h(y0, u1), B0[1]], [B1[0], h(y1, u1), B1[1]], [A1[0], h(y1, u0), A1[1]]], to, hex, bucket);
  };
  const y = rim(a);
  if (w > .25) {
    // West facade: basalt ground floor, two glazed concourses, raking frames.
    const grade = G - e0[1] * .06;         // the site falls about six percent to the south
    strip(0, 0, 0, 1, 0, grade + 1, 0x3d3e40);
    const f1 = 14.4, f2 = Math.min(y, 18.4), f3 = Math.min(y, 22.4), rows = Math.max(1, Math.round((f1 - grade - 1) / 1.3));
    strip(-.05, -.05, 0, 1, grade + 1, f1, 0x2b2c2e);
    for (let m = 0; m < 3; m++) for (let r = 0; r < rows; r++) strip(0, 0, m / 3 + .008, (m + 1) / 3 - .008, mix(grade + 1, f1, r / rows) + .03, mix(grade + 1, f1, (r + 1) / rows) - .03, jitter(b, HUE.basalt, .22));
    if (i % 4 === 1) { strip(.1, .1, .14, .86, grade - .6, grade + 3.2, 0x5b7480, GLOW); strip(.15, 1.8, .06, .94, grade + 3.4, grade + 3.5, 0x9a9b98, 0, [0, 1, 0]); for (const u of [.32, .5, .68]) strip(.14, .14, u - .01, u + .01, grade - .6, grade + 3.2, 0x44494d); }
    for (const [lo, hi] of [[f1, f2], [f2, f3]]) if (hi - lo > 1) {
      strip(.3, .3, 0, 1, lo, lo + .55, 0xa9a59b); strip(-.9, .3, 0, 1, lo + .55, lo + .55, 0x8f8b82, 0, [0, 1, 0]);
      strip(.25, .25, 0, 1, lo + 1.5, lo + 1.58, 0x9da2a3);
      strip(-1, -1, 0, 1, lo - .1, hi + .6, 0x565b5e);
      for (let m = 0; m < 3; m++) strip(-.9, -.9, m / 3 + .012, (m + 1) / 3 - .012, lo + .62, hi - .1, jitter(b, 0x3a525f, .2), rng() < .3 ? GLOW : 0);
    }
    if (y - f3 > .5) { // louvred screen under the rim
      const n = 6, ends = [rim(ang(i)) + 1, rim(ang(i + 1)) + 1], lift = t => ends.map(v => mix(Math.min(f3, v - .2), v, t));
      strip(-.3, -.3, 0, 1, f3 - .4, ends, 0x54575a);
      for (let r = 0; r < n; r++) strip(.55, .05, 0, 1, lift(r / n), lift((r + .72) / n), r === n - 1 ? 0xb8b4aa : 0x999a94);
    }
    if (i % 2 === 0) { // raking frame
      const g = d => [e0[0] + o[0] * d, e0[1] + o[2] * d], q0 = g(2.6), q1 = g(1.5);
      const side = [-o[2], 0, o[0]], hw = .35, col = 0xb0aca2, h = Math.max(f2, y + .6), c = (q, y1, s) => [q[0] + side[0] * hw * s, y1, q[1] + side[2] * hw * s], back = g(.1);
      face([c(q0, 0, -1), c(q0, 0, 1), c(q1, h, 1), c(q1, h, -1)], o, col);
      for (const s of [-1, 1]) face([c(q0, 0, s), c(back, 0, s), c(back, h, s), c(q1, h, s)], side.map(v => v * s), shade(col, .85));
      face([c(q1, h, -1), c(q1, h, 1), c(back, h, 1), c(back, h, -1)], [0, 1, 0], col);
    }
  } else {
    // Grassed crater slope with a basalt retaining wall and gate openings.
    const mid = y - 3.6, gate = i % 9 === 4;
    strip(0, 0, 0, 1, mid, y, shade(HUE.basalt, .75));
    for (let r = 0; r < 4; r++) for (let m = 0; m < 3; m++) strip(.06, .06, clamp(m / 3 + (r % 2 ? .1 : 0)) + .01, clamp((m + 1) / 3 + (r % 2 && m < 2 ? .1 : 0)) - .01, mix(mid, y, r / 4) + .04, mix(mid, y, (r + 1) / 4) - .04, jitter(b, HUE.basalt, .25));
    if (gate) { strip(.1, .1, .22, .78, mid, mid + 2.7, 0x4c5d63, GLOW); strip(.12, .12, .18, .82, mid + 2.7, mid + 3.1, 0xa5a197); }
    const wob = v => 1 + .35 * Math.sin(v * 9.7), row = [[0, mid + .05], [2.2, mid - .1], [7, mix(mid, 0, .42)], [12, mix(mid, 0, .75)], [16, 0]];
    for (let r = 1; r < row.length; r++) {
      // Shared points keep neighbouring segments closed.
      const pt = (v, [d, h]) => { const e = at(ang(v), 1), q = [e[0] - CX, e[1] * 1.1], m = Math.hypot(...q), z = d + (d > 3 && d < 15 ? wob(v) : 0); const top = Math.max(high(ang(v)), low(ang(v))) - 3.6; return [e[0] + q[0] / m * z, h * top / mid, e[1] + q[1] / m * z]; };
      if (west(ang(i - .5)) > .25 || west(ang(i + 1.5)) > .25) { // basalt cheek wall where the slope meets the stand
        const v = west(ang(i - .5)) > .25 ? i : i + 1, p0 = pt(v, row[r - 1]), p1 = pt(v, row[r]);
        face([[p0[0], 0, p0[2]], [p1[0], 0, p1[2]], [p1[0], p1[1] + .5, p1[2]], [p0[0], p0[1] + .5, p0[2]]], [-1, 0, 0], HUE.basalt);
      }
      const path = gate && r > 1;
      face([pt(i, row[r - 1]), pt(i + 1, row[r - 1]), pt(i + 1, row[r]), pt(i, row[r])], [o[0], .8, o[2]], r === 1 ? 0x8f8a80 : jitter(b, r % 2 ? 0x566a38 : 0x4d6234, .12));
      if (path) { // stair flight laid on the slope
        const A0 = pt(i, row[r - 1]), B0 = pt(i + 1, row[r - 1]), A1 = pt(i, row[r]), B1 = pt(i + 1, row[r]), L = (m, n, u) => m.map((v, j) => mix(v, n[j], u));
        const U0 = [L(A0, B0, .25), L(A0, B0, .75)], U1 = [L(A1, B1, .25), L(A1, B1, .75)], S = 7;
        for (let s = 0; s < S; s++) { const c = (u, q, up) => { const v = L(U0[q], U1[q], u); return [v[0], v[1] + up, v[2]]; }, dy = (U0[0][1] - U1[0][1]) / S;
          face([c(s / S, 0, .15), c(s / S, 1, .15), c((s + 1) / S, 1, .15 + dy), c((s + 1) / S, 0, .15 + dy)], [0, 1, 0], 0x9b978d);
          face([c((s + 1) / S, 0, .15 + dy), c((s + 1) / S, 1, .15 + dy), c((s + 1) / S, 1, .15), c((s + 1) / S, 0, .15)], o, 0x7d7a72); }
      }
    }
  }
}

// Pitch: mown bands, lines and goals.
const X0 = CX - A + .2, X1 = CX + A - .2;
for (let i = 0; i < 18; i++) { const z = -B + i * 2 * B / 18; face([[X0, P, z], [X1, P, z], [X1, P, z + 2 * B / 18], [X0, P, z + 2 * B / 18]], [0, 1, 0], i % 2 ? 0x4d7a36 : 0x588741); }
const line = (x0, x1, z0, z1) => face([[x0, P + .03, z0], [x1, P + .03, z0], [x1, P + .03, z1], [x0, P + .03, z1]], [0, 1, 0], 0xd2d4c8);
const rect = (x0, x1, z0, z1, t = .16) => { line(x0, x1, z0, z0 + t); line(x0, x1, z1 - t, z1); line(x0, x0 + t, z0, z1); line(x1 - t, x1, z0, z1); };
rect(CX - 34, CX + 34, -52.5, 52.5); line(CX - 34, CX + 34, -.08, .08);
for (const s of [-1, 1]) {
  const z = s * 52.5, span = d => [Math.min(z, z - s * d), Math.max(z, z - s * d)];
  rect(CX - 20.16, CX + 20.16, ...span(16.5)); rect(CX - 9.16, CX + 9.16, ...span(5.5));
  for (const x of [CX - 3.66, CX + 3.66]) { rod([x, P, z], [x, P + 2.44, z], .08, 0xd9d9d4); rod([x, P + 2.44, z], [x, P, z + s * 1.9], .04, 0xb5b7b5); }
  rod([CX - 3.66, P + 2.44, z], [CX + 3.66, P + 2.44, z], .08, 0xd9d9d4);
}
for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI, c = (i + 1) / 28 * 2 * Math.PI, q = (v, r) => [CX + Math.cos(v) * r, P + .035, Math.sin(v) * r]; face([q(a, 9.07), q(c, 9.07), q(c, 9.23), q(a, 9.23)], [0, 1, 0], 0xd2d4c8); }
// Team benches on the west touchline and the board above the north end.
for (const s of [-1, 1]) { const z = s * 13; face([[X0 + 1, P + 2.2, z - 5], [X0 + 1, P + 2.2, z + 5], [X0 + 3, P + 2.4, z + 5], [X0 + 3, P + 2.4, z - 5]], [0, 1, 0], 0x7f949d); face([[X0 + 1, P, z - 5], [X0 + 1, P, z + 5], [X0 + 1, P + 2.2, z + 5], [X0 + 1, P + 2.2, z - 5]], [1, 0, 0], 0x6d8089); block(X0 + 1.4, X0 + 2, P, P + .5, z - 4.6, z + 4.6, 0x3d4a52); }
for (const x of [CX + 14, CX + 28]) rod([x, 9, -83], [x, 31, -83], .5, 0x8b8f91);
block(CX + 9, CX + 33, 24, 33, -84.2, -82.4, 0x34383c); face([[CX + 10, 25, -82.35], [CX + 32, 25, -82.35], [CX + 32, 32, -82.35], [CX + 10, 32, -82.35]], [0, 0, 1], 0x2f4654, GLOW);

// Sail roof: a crescent of ridge and valley bays, higher at the front edge.
const H = Math.PI / 2, back = s => [2 - 111 * Math.cos(s * H), 108.5 * Math.sin(s * H)], front = s => [2 - 53 * Math.cos(s * H), 95 * Math.sin(s * H)];
const RIDGE = 20, yB = s => 21.5 + 10.8 * Math.cos(s * H) ** .8, yF = s => 26 + 20 * Math.cos(s * H) ** .8;
const roof = (s, v, up = 0) => { const p = back(s), q = front(s), bay = Math.abs(Math.sin((s + 1) / 2 * RIDGE * Math.PI));
  return [mix(p[0], q[0], v), mix(yB(s), yF(s), v) + 4.2 * Math.sin(v * Math.PI * .86) * Math.cos(s * H * .85) + (bay - .5) * 1.7 * (.45 + .55 * Math.sin(v * Math.PI)) + up, mix(p[1], q[1], v)]; };
const S = RIDGE * 4, V = 5;
for (let i = 0; i < S; i++) for (let j = 0; j < V; j++) {
  const s0 = -1 + 2 * i / S, s1 = -1 + 2 * (i + 1) / S, v0 = j / V, v1 = (j + 1) / V, tone = i % 4 === 0 || i % 4 === 3 ? .93 : 1;
  face([roof(s0, v0), roof(s1, v0), roof(s1, v1), roof(s0, v1)], [0, 1, 0], shade(0xd0d0c8, tone));
}
// Curved steel under the membrane: truss arches at every valley, and edges.
const steel = 0xb9bdbd;
for (let i = 0; i <= RIDGE; i++) {
  const s = -1 + 2 * i / RIDGE, main = i % 2 === 0, d = main ? 2.1 : .5, F = main ? 5 : 3;
  for (let j = 0; j < F; j++) {
    const p = roof(s, j / F, -.15), q = roof(s, (j + 1) / F, -.15), deep = v => d * (.35 + .65 * Math.sin(Math.PI * (.12 + .76 * v)));
    rod([p[0], p[1] - deep(j / F), p[2]], [q[0], q[1] - deep((j + 1) / F), q[2]], .19, steel);
    if (main) { rod(p, q, .15, steel); rod(p, [q[0], q[1] - deep((j + 1) / F), q[2]], .09, steel); }
  }
}
for (let i = 0; i < 40; i++) for (const v of [0, 1]) {
  const s = -1 + i / 20, e = s + 1 / 20, p = roof(s, v, -.5), q = roof(e, v, -.5);
  rod([p[0], mix(yB(s), yF(s), v) - .8, p[2]], [q[0], mix(yB(e), yF(e), v) - .8, q[2]], .3, steel);
}
// Lamps along the front edge.
for (let i = 1; i < 20; i++) { const s = -1 + i / 10, p = roof(s, .97); const y = yF(s) - 1.7; block(p[0] - .25, p[0] + .25, y, y + .7, p[2] - 1.1, p[2] + 1.1, 0xd8d6cb, GLOW); }

// Six masts of tapered steel lattice, with forestays to the roof and backstays.
for (let m = 0; m < 6; m++) {
  const s = (m - 2.5) * .29, e = back(s), n = [Math.cos(s * H), Math.sin(s * H)], tip = TOP - .4 - Math.abs(m - 2.5) ** 1.6 * 1.25;
  const foot = [e[0] - n[0] * 3.4, 0, e[1] + n[1] * 3.4], head = [e[0] - n[0] * 7, tip, e[1] + n[1] * 7];
  const axis = t => foot.map((v, j) => mix(v, head[j], t)), rad = t => .22 + 1.25 * Math.sin(Math.PI * clamp(t * .92 + .04)) ** .8;
  const ring = t => [0, 1, 2].map(j => { const a = j * 2.0944 + s, c = axis(t); return [c[0] + Math.cos(a) * rad(t), c[1], c[2] + Math.sin(a) * rad(t)]; });
  const D = 6, white = 0xd2d3cd;
  for (let j = 0; j < D; j++) { const p = ring(j / D), q = ring((j + 1) / D); for (let c = 0; c < 3; c++) { rod(p[c], q[c], .2, white); rod(p[c], q[(c + 1) % 3], .07, white); if (j) rod(p[c], p[(c + 1) % 3], .07, white); } }
  const c = W(...foot); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: 0, y1: G - e[1] * .06 + 1, r0: 2.3, r1: 1.9, sides: 8, hex: HUE.graniteDark });
  const cap = W(...head); addPolyFrustum(b, { cx: cap[0], cz: cap[2], y0: tip - .5, y1: tip + .4, r0: .45, r1: .3, sides: 8, hex: white, capBot: true });
  for (const [ds, v] of [[-.1, 1], [0, 1], [.1, 1], [-.05, .5], [.05, .5]]) rod(head, roof(Math.max(-.98, Math.min(.98, s + ds)), v), .1, 0xaeb2b3);
  for (const d of [-.05, .05]) { const q = back(s + d), a = (s + d) * H; const end = [q[0] - Math.cos(a) * 10, G - q[1] * .06 + .3, q[1] + Math.sin(a) * 10]; rod(head, end, .12, 0xaeb2b3); block(end[0] - .8, end[0] + .8, 0, end[1] + .5, end[2] - .8, end[2] + .8, HUE.concrete); }
}
await finishModel(b, id, { quantum: .004 });
