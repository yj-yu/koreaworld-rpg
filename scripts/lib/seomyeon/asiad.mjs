// Busan Asiad Main Stadium, Geoje-dong (2001).
// Facts: 53,000+ seats, 4 floors above ground, 48 pillars, 72 gateways, open ring deck
//   https://busan.go.kr/stadium_eng/sports0102
//   PTFE coated glass fibre membrane, round roof: https://architen.com/projects/pusan-stadium-south-korea
// Plan: field axis from OpenStreetMap; roof 286 m across its 48 tips with a 180 x 152 m opening, scalloped edge,
// ring of cable peaks and the 312 m wide deck compared by eye with public aerial views.
// Estimated: all heights, seat colours, stairs.
import { stands } from '../stand-seats.mjs';
import { footballGround } from '../football-ground.mjs';
import { createLeveled, GLASS, GLOW, MATTE, addBox, addStrut, ribbon, slab, surface, tube } from '../leveled-kit.mjs';
import { blend, hash, mix, turn } from './common.mjs';

const N = 48, TAU = Math.PI * 2, CONC = 0xc3c0b8, CONC2 = 0xa8a59d, MEMB = 0xd9d9d4, STEEL = 0xccd0d1;
export function build() {
  const L = createLeveled({ matte: { rough: .78, metal: .02 }, emissive: [1, .95, .84], seed: 7, flat: true }), { b, d } = L;
  const T = turn(-.2216);                                   // field axis from the map
  const P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };
  const oval = (a, rx, rz, e = 2) => { const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c / rx) ** e + Math.abs(s / rz) ** e) ** (-1 / e); return [c * k, s * k]; };
  const IN = a => oval(a, 50, 93, 2.7), OUT = a => oval(a, 111, 111);
  const at = (a, t) => { const i = IN(a), o = OUT(a); return [mix(i[0], o[0], t), mix(i[1], o[1], t)]; };
  const ring = (B, f0, y0, f1, y1, hex, { n = N, bucket = 0, from = 0, to = n } = {}) => {
    for (let k = from; k < to; k++) { const a = k / n * TAU, c = (k + 1) / n * TAU, h = typeof hex === 'function' ? hex(k) : hex, y = (f, q) => typeof f === 'function' ? f(q) : f;
      const p = f0(a), q = f0(c), r = f1(c), s = f1(a);
      if (h != null) B.pushQuad(bucket, P(p[0], y(y0, a), p[1]), P(q[0], y(y0, c), q[1]), P(r[0], y(y1, c), r[1]), P(s[0], y(y1, a), s[1]), h); }
  };
  const circle = r => a => [Math.cos(a) * r, Math.sin(a) * r];
  // Field: grass, eight lane track, apron.
  // The lane lines share the exact tangency points of both semicircles.
  const apron = Array.from({ length: N }, (_, i) => {
    const [x, z] = IN(i / N * TAU), p = P(x, 0, z);
    return [p[0], p[2]];
  });
  slab(b, apron, 0, 0xb5b4ad);
  const course = r => {
    const points = [];
    for (const s of [1, -1]) for (let j = 0; j <= 32; j++) {
      const a = j * Math.PI / 32;
      const [x, , z] = P(s * r * Math.cos(a), 0, s * (42.195 + r * Math.sin(a)));
      points.push([x, z]);
    }
    return points;
  };
  const lane = (B, r, width, y, color) => {
    const inner = course(r), outer = course(r + width);
    const lift = p => [p[0], y, p[1]];
    for (let k = 0; k < inner.length; k++) {
      const j = (k + 1) % inner.length;
      B.pushQuad(0, lift(inner[k]), lift(inner[j]), lift(outer[j]), lift(outer[k]), color, [0, 1, 0]);
    }
  };
  // Jogging and mowing share the pitch datum. Separate rings keep
  // runners grounded without laying coplanar triangles under the grass.
  const turf = [[-34,-52.5], [34,-52.5], [34,52.5], [-34,52.5]].map(([x,z]) => T(x,z));
  slab(b, course(46.5), .6, 0x2276ae, { holes: [course(36.5)] });
  slab(b, course(36.5), .6, 0xbfbcb3, { holes: [turf] });
  for (let k = 0; k <= 8; k++) lane(d, 36.46 + k * 1.22, .085, .637, 0xe1e8ea);
  for (let k = 0; k < 16; k++) {
    const left = -34 + k * 4.25, right = left + 4.25;
    b.pushQuad(0, P(left, .6, -52.5), P(right, .6, -52.5), P(right, .6, 52.5),
      P(left, .6, 52.5), k % 2 ? 0x528239 : 0x659544, [0, 1, 0]);
  }
  footballGround(L, P, .6);
  // Yellow and navy blocks in the lower bowl and the multicoloured upper tier.
  const upper = [0xc69236, 0x266759, 0xa7574b, 0x496f9a, 0x283e71, 0xe3ae3c];
  const seat = (t, r) => k => {
    const color = t === 2 && r >= 2 ? upper[k % upper.length]
      : (k + Math.floor(r / 2)) % 5 < 3 ? 0xeab73f : 0x284d83;
    return blend(color, 0xf5ead2, hash(k, r, t) * .16);
  };
  const block = stands(L);
  const row = (t0, t1, y0, y1, n, id) => {
    const edge = f => Array.from({ length: N }, (_, i) => {
      const [x, z] = at(i / N * TAU, mix(t0, t1, f));
      return P(x, mix(y0, y1, f), z);
    });
    for (let k = 0; k < n; k++) block(edge(k / n), edge((k + 1) / n), 7, seat(id, k), CONC);
  };
  ring(b, q => at(q, 0), 0, q => at(q, 0), 2, 0x4f7f9f); row(0, .5, 2, 11, 4, 1);
  ring(b, q => at(q, .5), 11, q => at(q, .57), 11, CONC2);
  ring(b, q => at(q, .57), 11, q => at(q, .57), 14.4, k => hash(k, 5) < .35 ? null : 0x4b6170, { bucket: GLASS });
  ring(b, q => at(q, .57), 11, q => at(q, .57), 14.4, k => hash(k, 5) < .35 ? 0x8a9da3 : null, { bucket: GLOW });
  ring(b, q => at(q, .53), 14.4, q => at(q, .53), 15.9, 0xd2d0c9); ring(b, q => at(q, .57), 14.4, q => at(q, .53), 14.4, CONC2);
  row(.53, 1, 15.9, 30, 4, 2);
  ring(b, q => at(q, 1), 30, q => at(q, 1), 31.4, CONC, { n: N }); ring(b, q => at(q, 1), 31.4, q => at(q, 1.025), 31.4, CONC, { n: N });
  // Close up rows, aisles, rails and tunnel mouths.
  for (let k = 0; k < N; k++) for (const [t, y] of [[.005, 2], [.53, 15.9]]) { const p = at(k / N * TAU, t), q = at((k + 1) / N * TAU, t); const g = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...g); ribbon(d, [P(p[0], y + 1, p[1]), P(q[0], y + 1, q[1])], .1, STEEL); ribbon(d, [P(p[0], y, p[1]), P(p[0], y + 1, p[1])], .1, STEEL, { across: P(g[0] / l, 0, g[1] / l) }); }
  for (let k = 1; k < N; k += 2) { const a = k / N * TAU, w = 1.7; const p = at(a, .22), q = at(a, .34), c = Math.cos(a), s = Math.sin(a); const m = (o, u, y) => P(o[0] - s * u, y, o[1] + c * u);
    d.pushQuad(0, m(p, -w, 5.6), m(p, w, 5.6), m(p, w, 8.6), m(p, -w, 8.6), 0x2f3335); d.pushQuad(0, m(p, -w, 8.6), m(p, w, 8.6), m(q, w, 8.6), m(q, -w, 8.6), CONC); for (const u of [-w, w]) d.pushQuad(0, m(p, u, 5), m(p, u, 8.6), m(q, u, 8.6), m(q, u, 5), CONC2); }
  // Glazed box fronts facing the pitch. Leave a slim
  // continuous cap above the bays and carry the posts down to the sill.
  const boxEdge = a => at(a, .565);
  for (const y of [11.16, 13.68, 14.16]) ring(d, boxEdge, y, boxEdge, y + .1, STEEL);
  for (let k = 0; k < N; k++) {
    const a = k * TAU / N, c = (k + 1) * TAU / N;
    const p = at(a, .567), q = at(c, .567);
    const post = (t, y) => P(mix(p[0], q[0], t), y, mix(p[1], q[1], t));
    for (let m = 0; m < 5; m++) {
      const t = m / 5;
      d.pushQuad(0, post(t, 11), post(t + .013, 11),
        post(t + .013, 14.4), post(t, 14.4), 0x303941);
    }
    const fascia = (t, y) => {
      const u = at(a, .528), v = at(c, .528);
      return P(mix(u[0], v[0], t), y, mix(u[1], v[1], t));
    };
    d.pushQuad(0, fascia(0, 14.48), fascia(1, 14.48), fascia(1, 15.39), fascia(0, 15.39), 0x30475e);
    for (const t of [.06, .54]) d.pushQuad(GLOW, fascia(t, 15.51), fascia(t + .39, 15.51),
      fascia(t + .39, 15.61), fascia(t, 15.61), 0xfff3d4);
  }
  // Raked underside of the upper tier with its 48 frames, glazed concourse on the deck.
  const DECK = 6.5, WY = a => 26 + 2 * Math.cos(2 * a);             // column heads, higher on the long sides
  const wr = a => Math.max(97, Math.hypot(...at(a, .57)) + .5), wall = a => circle(wr(a))(a);
  const wy = a => { const i = Math.hypot(...IN(a)), t = (wr(a) - i) / (111 - i); return 15.9 + (t - .53) / .47 * 14.1 - 3.4; };
  ring(b, circle(111.4), 29.2, wall, wy, 0xb4b1a9, { n: N });
  ring(b, wall, wy, wall, DECK, k => k % 4 === 0 || hash(k, 9) >= .3 ? 0x5a6f7b : null, { n: N, bucket: GLASS });
  ring(b, wall, wy, wall, DECK, k => k % 4 === 0 || hash(k, 9) >= .3 ? null : 0x8a9da3, { n: N, bucket: GLOW });
  ring(b, circle(97.3), 12.4, circle(97.3), 11.2, CONC, { n: N }); ring(b, circle(100.5), 12.4, circle(97.3), 12.4, CONC, { n: N }); ring(b, circle(100.5), 11.6, circle(100.5), 13.5, CONC, { n: N }); ring(b, circle(100.5), 11.6, circle(97.3), 11.2, CONC2, { n: N });
  for (let k = 0; k < N; k++) {
    const a = (k + .5) / N * TAU, c = Math.cos(a), s = Math.sin(a), q = (r, y, u = 0) => P(c * r - s * u, y, s * r + c * u), top = WY(a);
    // Leaning pillar: wide blade at the deck, narrow at the roof ring.
    const prof = [[121, DECK, 4.6], [131, 19, 3], [140.6, top, 1.5]];
    for (let j = 0; j < 2; j++) { const [r0, y0, w0] = prof[j], [r1, y1, w1] = prof[j + 1], h0 = .75, h1 = .6;
      for (const u of [-1, 1]) b.pushQuad(0, q(r0 - w0 / 2, y0, u * h0), q(r0 + w0 / 2, y0, u * h0), q(r1 + w1 / 2, y1, u * h1), q(r1 - w1 / 2, y1, u * h1), CONC, [-s * u * Math.cos(-.2216) - c * u * Math.sin(-.2216), 0, 0].map((v, i) => i === 0 ? P(-s * u, 0, c * u)[0] : i === 2 ? P(-s * u, 0, c * u)[2] : 0));
      for (const m of [-1, 1]) b.pushQuad(0, q(r0 + m * w0 / 2, y0, -h0), q(r0 + m * w0 / 2, y0, h0), q(r1 + m * w1 / 2, y1, h1), q(r1 + m * w1 / 2, y1, -h1), CONC); }
    addStrut(k % 2 ? d : b, q(111, 29.6), q(129.6, 18), .5, CONC2);
    ribbon(d, [q(111, 30.6), q(139, top - 1)], .5, STEEL, { across: P(-s, 0, c) });
    for (const u of [-3, 3]) d.pushQuad(0, q(97.12, DECK, u - .12), q(97.12, 17, u - .12), q(97.12, 17, u + .12), q(97.12, DECK, u + .12), STEEL);
  }
  // Compression ring, radial cable girders, flying masts and 48 arched membrane bays.
  const HI = a => oval(a, 76, 90), loop = (f, y, n = N) => Array.from({ length: n }, (_, k) => { const a = (k + .5) / n * TAU, p = f(a); return P(p[0], typeof y === 'function' ? y(a) : y, p[1]); });
  tube(b, loop(circle(127), a => WY(a) + .2), .7, 0xd4d5d2, { sides: 4, closed: true });
  const roofY = (a, t) => mix(WY(a) + .5, 45 + 1.2 * Math.cos(2 * a), Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) ** .95) - 2.2 * Math.max(0, t - .62);
  // u runs from column to column, v from the scalloped edge to the opening. Outside the ring of cable
  // peaks (v .54) the cloth sags between columns, inside it arches up between radial valleys.
  const PK = .54, sag = (u, v) => { const m = Math.sin(u * Math.PI); return v < PK ? -2.1 * m * Math.sin(v / PK * Math.PI) ** .8 + 1.9 * (1 - m) ** 2 * (v / PK) ** 3 : mix(1.9 * (1 - m) ** 2, 1.7 * m, Math.min(1, (v - PK) / .13)) * (v > .97 ? .6 : 1); };
  const roofP = (a, t, o = 0, cut = 0) => { const i = HI(a), r = circle(143.5 - cut)(a); return P(mix(r[0], i[0], t), roofY(a, t) + o, mix(r[1], i[1], t)); };
  const VS = [0, .14, .34, PK, .67, 1], US = [0, .12, .5, .88, 1];
  for (let k = 0; k < N; k++) surface(b, (q, v) => { const u = 1 - q, uu = u * 4, i = Math.min(4, Math.floor(v * 5)), t = mix(VS[i], VS[i + 1], v * 5 - i), j = Math.min(3, Math.floor(uu)), w = mix(US[j], US[j + 1], uu - j); return roofP((k + .5 + w) / N * TAU, t, sag(w, t), 16 * Math.sin(w * Math.PI) ** .7 * (1 - t) ** 2); }, 4, 5, (u, v) => blend(MEMB, 0xb9bec0, (u === 0 || u === 1 ? .5 : 0) + (v < .01 ? .2 : 0)));
  tube(b, loop(HI, a => roofY(a, 1)), .4, STEEL, { sides: 4, closed: true });
  const inner = loop(HI, a => roofY(a, 1) - 8); ribbon(b, [...inner, inner[0]], .8, STEEL);
  for (let k = 0; k < N; k++) {
    const a = (k + .5) / N * TAU, tip = roofP(a, 1), low = [tip[0], tip[1] - 8, tip[2]], out = roofP(a, .3, -1), mid = roofP(a, .6);
    addStrut(b, low, [tip[0], tip[1] + 2.6, tip[2]], .26, STEEL); ribbon(d, [out, low], .22, 0xaab0b2);
    ribbon(d, [mid, [mix(out[0], low[0], .5), mix(out[1], low[1], .5), mix(out[2], low[2], .5)]], .3, STEEL, { across: P(-Math.sin(a), 0, Math.cos(a)) });
    ribbon(d, [[tip[0], tip[1] + 2.5, tip[2]], roofP(a, .72, .2)], .12, 0xaab0b2);
    { const e = roofP(a, PK, 1.4); addStrut(b, e, [e[0], e[1] + 2.4, e[2]], .22, STEEL); } // peak cap
    if (k % 2 === 0 && Math.abs(Math.cos(a)) > .25) { const c = roofP((k + 1.5) / N * TAU, 1); addStrut(b, [tip[0], tip[1] - .9, tip[2]], [c[0], c[1] - .9, c[2]], .5, 0xf2efe4, GLOW); }
  }
  // Screens hung at both ends.
  for (const s of [-1, 1]) { const F = (x, y, z) => P(x, y, s * z);
    const box = (B, x0, x1, y0, y1, z0, z1, hex, bucket = 0) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; B.pushQuad(bucket, F(u[0], y0, u[1]), F(v[0], y0, v[1]), F(v[0], y1, v[1]), F(u[0], y1, u[1]), hex); } for (const y of [y0, y1]) B.pushQuad(bucket, F(x0, y, z0), F(x1, y, z0), F(x1, y, z1), F(x0, y, z1), hex); };
    box(b, -13, 13, 26, 36, 99, 101, 0x3b4145); box(b, -12.2, 12.2, 26.8, 35.2, 98.9, 98.95, 0x6b7c84, s > 0 ? GLOW : GLASS);
    for (const x of [-10, 10]) addStrut(b, F(x, 26, 100), F(x, 17, 100), .4, 0x6d7376); }
  // Ring deck: paving, parapet, and the arcade of gateways below it.
  const DR = 155, base = -9;
  ring(b, circle(97), DECK, circle(DR), DECK, k => k % 2 ? 0xb6b2a8 : 0xaeaaa0, { n: N });
  ring(b, circle(DR), DECK - 1.5, circle(DR), DECK + .5, CONC, { n: 48 });
  ring(b, circle(DR - 2.5), DECK - 1.4, circle(DR), DECK - 1.5, CONC2, { n: 48 });
  ring(b, circle(DR - 2.5), base, circle(DR - 2.5), DECK - 1.4, k => k % 2 ? 0x3d4a51 : 0x9b978e, { n: 48 });
  for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, c = Math.cos(a), s = Math.sin(a), q = (r, y, u) => P(c * r - s * u, y, s * r + c * u);
    for (const u of [-.6, .6]) b.pushQuad(0, q(DR - 2.5, base, u), q(DR - .1, base, u), q(DR - .1, DECK - 1.5, u), q(DR - 2.5, DECK - 1.5, u), CONC);
    b.pushQuad(0, q(DR - .1, base, -.6), q(DR - .1, base, .6), q(DR - .1, DECK - 1.5, .6), q(DR - .1, DECK - 1.5, -.6), CONC);
    const e = k => { const v = k / 48 * TAU; return [Math.cos(v) * (DR - .2), Math.sin(v) * (DR - .2)]; }, p0 = e(k), p1 = e(k + 1);
    ribbon(d, [P(p0[0], DECK + 1.25, p0[1]), P(p1[0], DECK + 1.25, p1[1])], .12, STEEL); ribbon(d, [P(p0[0], DECK + .4, p0[1]), P(p0[0], DECK + 1.25, p0[1])], .1, STEEL, { across: P(-s, 0, c) });
    if (k % 6 === 3) { const l = q(DR - 5, 0, 0); addStrut(d, [l[0], DECK, l[2]], [l[0], DECK + 6, l[2]], .1, 0x7c8488); addBox(d, l[0] - .35, l[0] + .35, DECK + 6, DECK + 6.35, l[2] - .35, l[2] + .35, 0xe9e2cf, GLOW, { bottom: true }); } }
  // Four broad outside stairs with landings.
  for (const a of [1.35, -.11, .24, -1.06, -1.74].map(v => v + .2216)) { const c = Math.cos(a), s = Math.sin(a), n = 11, w = 9, q = (r, y, u) => P(c * r - s * u, y, s * r + c * u);
    for (let k = 0; k < n; k++) { const y1 = DECK + .02 - k * 1.12, r = DR + k * 1.6 + (k >= 6 ? 2.4 : 0), r1 = r + 1.6 + (k === 5 ? 2.4 : 0), B = b; B.pushQuad(0, q(r, y1, -w), q(r1, y1, -w), q(r1, y1, w), q(r, y1, w), 0xb9b5ab, [0, 1, 0]); B.pushQuad(0, q(r1, y1 - 1.12, -w), q(r1, y1, -w), q(r1, y1, w), q(r1, y1 - 1.12, w), 0x9f9b92); }
    for (const u of [-w, 0, w]) { const y0 = DECK, r1 = DR + n * 1.6 + 2.4, ye = DECK - n * 1.12;
      if (u) b.pushQuad(0, q(DR, base, u * 1.02), q(DR, y0 + .3, u * 1.02), q(r1, ye + .3, u * 1.02), q(r1, base, u * 1.02), CONC);
      ribbon(d, [q(DR, y0 + 1, u), q(DR + 8.8, y0 - 5.2, u), q(DR + 11.2, y0 - 5.2, u), q(r1, ye + 1, u)], .12, STEEL); } }
  return L;
}
